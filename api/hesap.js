// Hesap sunucusu: kayıt, giriş ve ilerleme kaydı. Şifreler asla düz yazı olarak saklanmaz (scrypt + tuz).
const { scrypt, randomBytes, timingSafeEqual, createHash } = require('node:crypto');
const { promisify } = require('node:util');
const sc = promisify(scrypt);
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const ANAHTAR = ['gg-ilerleme', 'gg-eglence', 'gg-magaza'];
const GUN = 86400, OTURUM = 180 * GUN;

const db = async (...k) => {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOK }, body: JSON.stringify(k.map(String)) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error('db ' + (j.error || r.status));
  return j.result;
};
const ozet = s => createHash('sha256').update(s).digest('hex');
// Mete = mete = METE, İlko = ilko = Ilko
const sade = ad => ad.normalize('NFC').toLocaleLowerCase('tr').replace(/ı/g, 'i');
const hata = (kod, mesaj) => Object.assign(new Error(mesaj), { kod });
const sinir = async (k, en, sn) => {
  const n = await db('INCR', k);
  if (n === 1) await db('EXPIRE', k, sn);
  if (n > en) throw hata(429, 'Çok fazla deneme oldu. Biraz bekleyip tekrar dene.');
};
const oturumAc = async id => {
  const t = randomBytes(32).toString('base64url');
  await db('SET', 'o:' + ozet(t), id, 'EX', OTURUM);
  return t;
};
const kimlik = async t => {
  const id = typeof t === 'string' && t.length < 100 ? await db('GET', 'o:' + ozet(t)) : null;
  if (!id) throw hata(401, 'Oturumun kapanmış. Tekrar giriş yap.');
  return id;
};
const kayitOku = async id => {
  const [v, d] = await db('HMGET', 'k:' + id, 'v', 'd');
  return { v: +v || 0, d: d ? JSON.parse(d) : {} };
};
const temizle = d => {
  const c = {};
  for (const k of ANAHTAR) {
    const s = d && d[k];
    if (s == null) continue;
    if (typeof s !== 'string' || s.length > 6000) throw hata(400, 'Kayıt bozuk.');
    try { const o = JSON.parse(s); if (!o || typeof o !== 'object') throw 0; } catch { throw hata(400, 'Kayıt bozuk.'); }
    c[k] = s;
  }
  return c;
};
// Sürüm tutuyorsa ya da son yazan aynı oturumsa kaydeder; yoksa başka cihazın kaydını ezmez.
const YAZ = `local v=redis.call('HGET',KEYS[1],'v') or '0'
if v~=ARGV[1] and redis.call('HGET',KEYS[1],'s')~=ARGV[2] then return -1 end
redis.call('HSET',KEYS[1],'v',v+1,'d',ARGV[3],'s',ARGV[2]) return v+1`;

const isler = {
  async kayit({ ad, sifre, d }, ip) {
    ad = String(ad || '').normalize('NFC').trim();
    if (!/^[A-Za-z0-9çğıöşüÇĞİÖŞÜ_]{3,14}$/.test(ad)) throw hata(400, 'Kullanıcı adı 3-14 karakter olsun. Harf, rakam ve _ kullanabilirsin.');
    if (typeof sifre !== 'string' || sifre.length < 6 || sifre.length > 64) throw hata(400, 'Şifre 6-64 karakter olsun.');
    d = temizle(d);
    await sinir('r:k:' + ip, 20, 3600);
    const id = sade(ad), tuz = randomBytes(16).toString('hex');
    const h = JSON.stringify({ ad, tuz, h: (await sc(sifre, tuz, 32)).toString('hex'), t: Date.now() });
    if (await db('SET', 'h:' + id, h, 'NX') !== 'OK') throw hata(409, 'Bu kullanıcı adı alınmış. Başka bir ad dene.');
    const t = await oturumAc(id);
    const v = await db('EVAL', YAZ, 1, 'k:' + id, 0, ozet(t).slice(0, 16), JSON.stringify(d));
    return { ad, t, v, d };
  },
  async giris({ ad, sifre }, ip) {
    const id = sade(String(ad || '').trim()).slice(0, 20);
    if (!id || typeof sifre !== 'string' || !sifre || sifre.length > 64) throw hata(401, 'Kullanıcı adı ya da şifre yanlış.');
    await sinir('r:g:' + id + ':' + ip, 10, 600);
    await sinir('r:g:' + id, 60, 3600);
    const h = JSON.parse(await db('GET', 'h:' + id) || 'null');
    const o = await sc(sifre, h ? h.tuz : 'yok', 32);
    if (!h || !timingSafeEqual(o, Buffer.from(h.h, 'hex'))) throw hata(401, 'Kullanıcı adı ya da şifre yanlış.');
    await db('DEL', 'r:g:' + id + ':' + ip);
    return { ad: h.ad, t: await oturumAc(id), ...await kayitOku(id) };
  },
  async oku({ t }) {
    const id = await kimlik(t);
    await db('EXPIRE', 'o:' + ozet(t), OTURUM);
    return kayitOku(id);
  },
  async yaz({ t, v, d }) {
    const id = await kimlik(t);
    const y = await db('EVAL', YAZ, 1, 'k:' + id, v | 0, ozet(t).slice(0, 16), JSON.stringify(temizle(d)));
    if (y < 0) throw hata(409, 'Kayıt başka cihazda değişmiş.');
    return { v: y };
  },
  async cikis({ t }) { await db('DEL', 'o:' + ozet(String(t))); return {}; }
};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method !== 'POST') throw hata(405, 'Sadece POST.');
    if (!URL_ || !TOK) throw hata(503, 'Hesap sunucusu hazır değil.');
    const g = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const is = g && Object.hasOwn(isler, g.is) && isler[g.is];
    if (!is) throw hata(400, 'Bilinmeyen istek.');
    const ip = ozet(String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0]).slice(0, 16);
    res.status(200).json(await is(g, ip));
  } catch (e) {
    if (!e.kod) console.error(e);
    res.status(e.kod || 500).json({ hata: e.kod ? e.message : 'Hesap sunucusunda sorun çıktı.' });
  }
};
