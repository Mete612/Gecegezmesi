// Hesap sunucusu: kayıt, giriş ve ilerleme kaydı. Şifreler asla düz yazı olarak saklanmaz (scrypt + tuz).
const { scrypt, randomBytes, timingSafeEqual, createHash } = require('node:crypto');
const { promisify } = require('node:util');
const sc = promisify(scrypt);
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const ANAHTAR = ['gg-ilerleme', 'gg-eglence', 'gg-magaza', 'gg-profil', 'gg-sezon'];
const ADMIN = ['mete', 'doruk']; // hesap adları, sade() halleriyle
const GUN = 86400, OTURUM = 180 * GUN;

const db = async (...k) => {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOK }, body: JSON.stringify(k.map(String)) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error('db ' + (j.error || r.status));
  return j.result;
};
// Birden çok komutu tek istekte yollar.
const toplu = async (...L) => {
  const r = await fetch(URL_ + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + TOK }, body: JSON.stringify(L.map(k => k.map(String))) });
  const j = await r.json();
  const e = Array.isArray(j) ? j.find(x => x.error) : j;
  if (!r.ok || e) throw new Error('db ' + (e && e.error || r.status));
  return j.map(x => x.result);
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

// Liderlik tablosu: her kategori bir sıralı küme (L:<kategori>), adlar L:ad içinde. Hepsi tek komutta yazılır.
const KATEGORI = ['zombi', 'dalga', 'hikaye', 'vs', 'basarim', 'sure', 'yol', 'yeni'];
const PUAN = `redis.call('HSET',KEYS[1],ARGV[1],ARGV[2])
for i=2,#KEYS do redis.call('ZADD',KEYS[i],ARGV[i+1],ARGV[1]) end return 1`;
const puanlar = d => {
  const js = k => { try { return JSON.parse(d[k] || '{}') || {}; } catch { return {}; } };
  const p = js('gg-profil'), st = p.st || {}, n = (x, en = 1e7) => Math.max(0, Math.min(en, Math.floor(+x) || 0));
  return [n(st.o), n(st.d, 60), st.f ? 22 : n(js('gg-ilerleme').ac, 22), n(st.vg), n(new Set(Array.isArray(p.b) ? p.b : []).size, 31), n(st.t), n(st.m)];
};
const puanYaz = (id, ad, d, z) => {
  const P = puanlar(d), K = KATEGORI.slice(0, P.length); if (z) { K.push('yeni'); P.push(z); }
  return ['EVAL', PUAN, K.length + 1, 'L:ad', ...K.map(k => 'L:' + k), id, ad, ...P];
};
// Tablo gelmeden önce açılmış hesapları bir kereliğine ekler.
const eskileriEkle = async () => {
  if (await db('SET', 'L:kur', '1', 'NX', 'EX', 60) !== 'OK') return;
  let c = '0';
  do {
    const [n, K] = await db('SCAN', c, 'MATCH', 'h:*', 'COUNT', 200); c = String(n);
    if (K.length) {
      const L = await toplu(...K.flatMap(k => [['GET', k], ['HGET', 'k:' + k.slice(2), 'd']]));
      const Y = K.map((k, i) => { const h = JSON.parse(L[i * 2] || 'null'); let d = {}; try { d = JSON.parse(L[i * 2 + 1] || '{}'); } catch {} return h && puanYaz(k.slice(2), h.ad, d, h.t || 1); }).filter(Boolean);
      if (Y.length) await toplu(...Y);
    }
  } while (c !== '0');
  await db('SET', 'L:tamam', '1');
};
const tablo = {}; // kısa süreli önbellek: herkes aynı anda açsa da veri tabanı yorulmaz

// Arkadaşların görebildiği profil: simge, renk, ünvan, söz, başarımlar, sayılar
// Admin simgesi, rengi ve ünvanı başkasının profilinden ayıklanır.
const vitrin = (d, kim) => {
  const am = ADMIN.includes(kim), oz = x => /^adm/.test(x) && !am ? '' : x;
  const js = k => { try { return JSON.parse(d[k] || '{}'); } catch { return {}; } };
  const p = js('gg-profil'), st = p.st || {}, id = x => typeof x === 'string' && /^[a-z0-9]{1,10}$/.test(x) ? x : '', n = x => Math.max(0, Math.min(1e9, Math.floor(+x) || 0));
  return JSON.stringify({ s: oz(id(p.s)) || 'bas', r: n(p.r) % (am ? 10 : 8), u: oz(id(p.u)), z: String(p.z || '').slice(0, 40), b: (Array.isArray(p.b) ? p.b : []).map(id).filter(Boolean).slice(0, 60), n: [n(st.o), st.f ? 22 : n(js('gg-ilerleme').ac), n(st.d)] });
};
// a:<id> = { arkadaşId: '1|Ad' (arkadaş) ya da '0|Ad' (gelen istek) }
const liste = async h => {
  const L = Array.isArray(h) ? h : Object.entries(h || {}).flat(), A = [], I = [];
  for (let i = 0; i < L.length; i += 2) (L[i + 1][0] === '1' ? A : I).push({ id: L[i], ad: L[i + 1].slice(2) });
  if (A.length) (await db('MGET', ...A.map(x => 'p:' + x.id), ...A.map(x => 'q:' + x.id))).forEach((s, i) => { if (s) A[i % A.length][i < A.length ? 'p' : 'q'] = JSON.parse(s); });
  return { A, I };
};
const oda = (a, b) => 'm:' + [a, b].sort().join('/');
const kodAl = async id => {
  for (let i = 0; i < 6; i++) {
    const v = await db('GET', 'f:' + id);
    if (v) return v;
    const k = [...randomBytes(6)].map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b & 31]).join('');
    if (await db('SET', 'c:' + k, id, 'NX') === 'OK' && await db('SET', 'f:' + id, k, 'NX') !== 'OK') await db('DEL', 'c:' + k);
  }
  throw new Error('kod uretilemedi');
};

const BUZ = { t: 0, d: [] };
const isler = {
  // Yılbaşı ağacı saati buradan okur; bilgisayarın saatini ileri almak hediye açmaz.
  // Aktarma sunucusu bilgisi (Cloudflare TURN). Anahtarlar Vercel ayarlarında durur; yoksa boş döner ve oyun yedek sunucuyu kullanır.
  async buz(_, ip) {
    const id = process.env.TURN_KEY_ID, tok = process.env.TURN_KEY_API_TOKEN;
    if (!id || !tok) return { ice: [] };
    if (Date.now() - BUZ.t > 36e5) {
      await sinir('sn:buz:' + ip, 60, 3600);
      const r = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + encodeURIComponent(id) + '/credentials/generate-ice-servers', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: '{"ttl":28800}' });
      if (!r.ok) { console.error('turn', r.status); return { ice: [] }; }
      const j = await r.json();
      BUZ.d = [].concat(j.iceServers || []).map(s => ({ ...s, urls: [].concat(s.urls).filter(u => !/:53(\?|$)/.test(u)) })).filter(s => s.username);
      BUZ.t = Date.now();
    }
    return { ice: BUZ.d };
  },
  async saat() { return { z: Date.now() }; },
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
    await toplu(['SET', 'q:' + id, vitrin(d, id)], puanYaz(id, ad, d, Date.now()));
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
    const y = await db('EVAL', YAZ, 1, 'k:' + id, v | 0, ozet(t).slice(0, 16), JSON.stringify(d = temizle(d)));
    if (y < 0) throw hata(409, 'Kayıt başka cihazda değişmiş.');
    const ad = await db('HGET', 'L:ad', id) || JSON.parse(await db('GET', 'h:' + id)).ad;
    await toplu(['SET', 'q:' + id, vitrin(d, id)], puanYaz(id, ad, d));
    return { v: y };
  },
  // Son Durak kaydı ayrı durur (sd:<id>), İLKO'nun kaydına dokunmaz.
  async sdoku({ t }) {
    const id = await kimlik(t);
    await db('EXPIRE', 'o:' + ozet(t), OTURUM);
    const [v, d] = await db('HMGET', 'sd:' + id, 'v', 'd');
    return { v: +v || 0, d: d ? JSON.parse(d) : null };
  },
  async sdyaz({ t, v, d }) {
    const id = await kimlik(t), nesne = x => x && typeof x === 'object' && !Array.isArray(x);
    if (!nesne(d) || !['h', 'r', 'm'].every(k => nesne(d[k]))) throw hata(400, 'Kayıt bozuk.');
    const s = JSON.stringify({ h: d.h, r: d.r, m: d.m });
    if (s.length > 20000) throw hata(400, 'Kayıt çok büyük.');
    const y = await db('EVAL', YAZ, 1, 'sd:' + id, v | 0, ozet(t).slice(0, 16), s);
    if (y < 0) throw hata(409, 'Kayıt başka cihazda değişmiş.');
    return { v: y };
  },
  async cikis({ t }) {
    const o = 'o:' + ozet(String(t)), id = await db('GET', o);
    await db('DEL', o, ...(id ? ['p:' + id] : []));
    return {};
  },
  // Durumunu bildirir, arkadaş listesini ve kimin aktif olduğunu alır.
  async sosyal({ t, p, kodum, kapat }) {
    const id = await kimlik(t);
    if (kapat) { await toplu(['DEL', 'p:' + id], ['ZREM', 'L:acik', id]); return {}; }
    p = p && typeof p === 'object' ? p : {};
    const ben = { d: ['menu', 'hikaye', 'eglence', 'vs', 'sondurak'].includes(p.d) ? p.d : 'menu' };
    if (/^[A-Z2-9]{5}$/.test(p.k)) Object.assign(ben, { k: p.k, n: Math.min(6, Math.max(1, p.n | 0)), x: p.x === 6 ? 6 : 4, o: p.o ? 1 : 0 });
    // Son Durak lobisi ayrı alanda: İLKO yanlışlıkla kendi lobisi sanmasın
    if (ben.d === 'sondurak' && /^[A-Z2-9]{5}$/.test(p.sk)) Object.assign(ben, { sk: p.sk, sn: Math.min(4, Math.max(1, p.sn | 0)) });
    const [, h, o, , c] = await toplu(['SET', 'p:' + id, JSON.stringify(ben), 'EX', 150], ['HGETALL', 'a:' + id], ['HGETALL', 'n:' + id], ['ZADD', 'L:acik', Date.now(), id], ['GET', 'c:n:' + id]);
    const r = await liste(h), O = Array.isArray(o) ? o : Object.entries(o || {}).flat();
    r.M = {}; // okunmamış mesaj sayıları
    for (let i = 0; i < O.length; i += 2) r.M[O[i]] = +O[i + 1];
    if (+c > 0) r.C = +c; // okunmamış bildirim sayısı
    if (kodum) r.kodum = await kodAl(id);
    if (ADMIN.includes(id)) { const [n, g] = await db('MGET', 'b:no', 'b:g:' + id); r.B = Math.max(0, (+n || 0) - (+g || 0)); }
    return r;
  },
  // Liderlik tablosu: ilk 100 kişi, toplam oyuncu, şu an oyunda olan sayısı ve isteyenin kendi sırası.
  async sirala({ t, k }) {
    const id = await kimlik(t);
    if (!KATEGORI.includes(k)) throw hata(400, 'Böyle bir kategori yok.');
    if (!tablo.tamam) { if (!await db('GET', 'L:tamam')) await eskileriEkle(); tablo.tamam = 1; }
    let s = tablo[k];
    if (!s || Date.now() - s.z > 12000) {
      const [R, n, , a] = await toplu(['ZREVRANGE', 'L:' + k, 0, 99, 'WITHSCORES'], ['ZCARD', 'L:' + k], ['ZREMRANGEBYSCORE', 'L:acik', 0, Date.now() - 150000], ['ZCARD', 'L:acik']);
      const L = [], F = R.flat(); for (let i = 0; i < F.length; i += 2) L.push({ id: String(F[i]), n: +F[i + 1] });
      if (L.length) {
        const [ad, q] = await toplu(['HMGET', 'L:ad', ...L.map(x => x.id)], ['MGET', ...L.map(x => 'q:' + x.id)]);
        L.forEach((x, i) => { x.ad = ad[i] || x.id; const p = JSON.parse(q[i] || '{}'); x.s = p.s || 'bas'; x.r = p.r || 0; x.u = p.u || ''; });
      }
      s = tablo[k] = { L, n, a, z: Date.now() };
    }
    const r = { L: s.L.map(x => ({ ad: x.ad, n: x.n, s: x.s, r: x.r, u: x.u, b: x.id === id ? 1 : 0 })), n: s.n, a: s.a };
    if (!r.L.some(x => x.b)) { const [i, n] = await toplu(['ZREVRANK', 'L:' + k, id], ['ZSCORE', 'L:' + k, id]); if (i != null) r.ben = { i: i + 1, n: +n }; }
    return r;
  },
  // Hata bildirimi: adminlerin mesaj kutusuna düşer, en fazla 300 tane tutulur.
  async bildir({ t, m, b }) {
    const id = await kimlik(t), sil = s => String(s || '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e]/g, ' ').trim();
    m = sil(m).slice(0, 500);
    if (m.length < 10) throw hata(400, 'Biraz daha anlat: nerede oldu, ne yapıyordun?');
    await sinir('r:b:' + id, 6, 3600);
    const ad = JSON.parse(await db('GET', 'h:' + id)).ad, no = await db('INCR', 'b:no');
    await toplu(['HSET', 'b:h', no, JSON.stringify({ no, id, ad, m, b: sil(b).slice(0, 120), z: Date.now() })], ['HDEL', 'b:h', no - 300]);
    return {};
  },
  // Oyuncunun kendi bildirimleri (çözülen hataları). ok verilirse okundu sayılır.
  async kutum({ t, ok }) {
    const id = await kimlik(t), [L, n] = await toplu(['LRANGE', 'c:' + id, 0, 29], ok ? ['DEL', 'c:n:' + id] : ['GET', 'c:n:' + id]);
    return { L: L.map(x => JSON.parse(x)), n: ok ? 0 : +n || 0 };
  },
  // Sadece adminler: açık hatalar. sil verilirse o hata çözüldü sayılıp silinir ve yazan kişiye haber gider.
  async hatalar({ t, sil }) {
    const id = await kimlik(t);
    if (!ADMIN.includes(id)) throw hata(403, 'Bunu sadece adminler görebilir.');
    if (sil) {
      const x = JSON.parse(await db('HGET', 'b:h', sil | 0) || 'null');
      // iki admin aynı anda basarsa haber bir kere gider
      if (x && +await db('HDEL', 'b:h', sil | 0) === 1) {
        const k = x.id || sade(x.ad);
        await toplu(['LPUSH', 'c:' + k, JSON.stringify({ no: x.no, m: x.m, z: Date.now() })], ['LTRIM', 'c:' + k, 0, 29], ['EXPIRE', 'c:' + k, 90 * GUN], ['INCR', 'c:n:' + k], ['EXPIRE', 'c:n:' + k, 90 * GUN]);
      }
    }
    const [no, L] = await toplu(['GET', 'b:no'], ['HVALS', 'b:h']);
    await db('SET', 'b:g:' + id, +no || 0);
    return { H: L.map(x => JSON.parse(x)).sort((a, b) => b.no - a.no).map(({ id, ...x }) => x) };
  },
  // Özel mesaj: m varsa gönderir, her durumda konuşmayı döndürür. Sadece arkadaşlar yazışabilir.
  async mesaj({ t, kim, m }) {
    const id = await kimlik(t); kim = String(kim);
    const s = await db('HGET', 'a:' + id, kim);
    if (!s || s[0] !== '1') throw hata(403, 'Sadece arkadaşlarınla mesajlaşabilirsin.');
    const o = oda(id, kim);
    if (m != null) {
      m = String(m).replace(/[\u0000-\u001f\u007f\u202a-\u202e]/g, ' ').trim().slice(0, 200);
      if (!m) throw hata(400, 'Mesaj boş.');
      await sinir('r:m:' + id, 25, 60);
      await toplu(['LPUSH', o, JSON.stringify([id, m, Date.now()])], ['LTRIM', o, 0, 59], ['EXPIRE', o, 30 * GUN], ['HINCRBY', 'n:' + kim, id, 1], ['EXPIRE', 'n:' + kim, 30 * GUN]);
    }
    const [L] = await toplu(['LRANGE', o, 0, 59], ['HDEL', 'n:' + id, kim]);
    return { L: L.reverse().map(x => { const [k, y, z] = JSON.parse(x); return { b: k === id ? 1 : 0, m: y, z }; }) };
  },
  async ekle({ t, kod }) {
    const id = await kimlik(t);
    kod = String(kod || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (kod.length !== 6) throw hata(400, 'Arkadaş kodu 6 karakter olmalı.');
    await sinir('r:e:' + id, 30, 600);
    const o = await db('GET', 'c:' + kod);
    if (!o) throw hata(404, 'Bu kodla kimse yok. Kodu kontrol et.');
    if (o === id) throw hata(400, 'Bu senin kodun. Arkadaşınınkini yaz.');
    const [bende, onda, n, h1, h2] = await toplu(['HGET', 'a:' + id, o], ['HGET', 'a:' + o, id], ['HLEN', 'a:' + o], ['GET', 'h:' + id], ['GET', 'h:' + o]);
    const adim = JSON.parse(h1).ad, adi = JSON.parse(h2).ad;
    if (bende && bende[0] === '1') return { m: adi + ' zaten arkadaşın.' };
    if (bende) return isler.kabul({ t, kim: o });
    if (onda && onda[0] === '0') return { m: adi + ' isteğini zaten aldı, kabul etmesi lazım.' };
    if (n >= 100) throw hata(400, adi + ' için arkadaş listesi dolu.');
    await db('HSET', 'a:' + o, id, '0|' + adim);
    return { m: adi + ' kişisine istek gitti. Kabul edince listende çıkar.' };
  },
  async kabul({ t, kim }) {
    const id = await kimlik(t); kim = String(kim);
    const [s, h, n] = await toplu(['HGET', 'a:' + id, kim], ['GET', 'h:' + id], ['HLEN', 'a:' + kim]);
    if (!s) throw hata(404, 'Bu istek artık yok.');
    if (n >= 200) throw hata(400, 'Onun arkadaş listesi dolu.');
    await toplu(['HSET', 'a:' + id, kim, '1|' + s.slice(2)], ['HSET', 'a:' + kim, id, '1|' + JSON.parse(h).ad]);
    return { m: s.slice(2) + ' artık arkadaşın.' };
  },
  async sil({ t, kim }) {
    const id = await kimlik(t); kim = String(kim);
    const s = await db('HGET', 'a:' + id, kim);
    if (s) await toplu(['HDEL', 'a:' + id, kim], ...(s[0] === '1' ? [['HDEL', 'a:' + kim, id], ['DEL', oda(id, kim)], ['HDEL', 'n:' + id, kim], ['HDEL', 'n:' + kim, id]] : []));
    return {};
  }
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
