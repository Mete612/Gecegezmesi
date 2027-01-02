/* ================= GERÇEKÇİ İNSANLAR =================
   Modeller: Microsoft Rocketbox Avatar Library (MIT). Her kişi tek parça, dokulu, 28 kemikli.
   Kemikler tek bir dokuya yazılır; aynı kişiden kaç tane olursa olsun tek çizimde çizilir (çizim sayısı az kalsın, ısıtmasın).
   Yakın/orta/uzak için 4 ayrı ayrıntı seviyesi vardır. Yüklenene kadar eski model çizilir. */
const IMODEL=window.IMODEL=(()=>{const T=window.THREE,KS=28,TX=KS*3+6,YOL='insan/',YUK={},kuyruk=[];let calisan=0;const KUC=(()=>{try{return matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=4}catch(e){return false}})();
const NB=(f)=>new T.DataTexture(f,TX,96,T.RGBAFormat,T.FloatType);
/* ---- yükleme: aynı anda en çok 3 dosya ---- */
const sur=()=>{while(calisan<3&&kuyruk.length){const f=kuyruk.shift();calisan++;f().catch(()=>{}).then(()=>{calisan--;sur()})}};
const V_='?v=a6990554';
const resim=(u,srgb,hazir)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{let g=i;if(KUC){g=document.createElement('canvas');g.width=i.width>>1;g.height=i.height>>1;g.getContext('2d').drawImage(i,0,0,g.width,g.height)}const t=new T.Texture(g);t.encoding=srgb?T.sRGBEncoding:T.LinearEncoding;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=srgb?4:1;t.needsUpdate=true;ok(t)};i.onerror=no;i.src=YOL+u+V_});
const coz=(b)=>{const n=new DataView(b).getUint32(0,true),m=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o0=4+n;m.geo=m.lod.map(l=>{let o=o0+l.o;const N=l.n,q=new Uint16Array(b.slice(o,o+N*8));o+=N*8;const nr=new Int8Array(b.slice(o,o+N*4));o+=N*4;const uv=new Uint16Array(b.slice(o,o+N*4));o+=N*4;const ki=new Uint8Array(b.slice(o,o+N*4));o+=N*4;const ka=new Uint8Array(b.slice(o,o+N*4));o+=N*4;const ix=new Uint16Array(b.slice(o,o+l.i*2));
  const p=new Float32Array(N*4);for(let i=0;i<N;i++){for(let j=0;j<3;j++)p[i*4+j]=l.mn[j]+q[i*4+j]/65535*(l.mx[j]-l.mn[j]);p[i*4+3]=q[i*4+3]}
  return{pos:new T.BufferAttribute(p,4),normal:new T.BufferAttribute(nr,4,true),uv:new T.BufferAttribute(uv,2,true),kI:new T.BufferAttribute(ki,4),kA:new T.BufferAttribute(ka,4,true),ix:new T.BufferAttribute(ix,1)}});
 // dinlenme pozundan sabitler
 const J=m.j,v=k=>new T.Vector3().fromArray(J[k]),son={};for(const k in J)son[k]=v(k);m.J=son;m.R={};const R=m.R,yon=(a,b)=>son[b].clone().sub(son[a]),L=(a,b)=>son[a].distanceTo(son[b]);
 m.goz=son.eL.clone().add(son.eR).multiplyScalar(.5);m.mer=m.goz.y-.027;
 for(const s of'LR'){const u=yon('sh'+s,'el'+s),f=yon('el'+s,'ha'+s),el=son['kn'+s].clone().add(son['kp'+s]).multiplyScalar(.5).sub(son['ha'+s]),t=yon('hi'+s,'ne'+s),c=yon('ne'+s,'an'+s);R['lu'+s]=u.length();R['lf'+s]=f.length();R['lt'+s]=t.length();R['lc'+s]=c.length();R['hu'+s]=u.clone().cross(f).normalize();R['ht'+s]=new T.Vector3(1,0,0).addScaledVector(t,-t.x/t.lengthSq()).normalize();R['u'+s]=u.normalize();R['f'+s]=f.normalize();R['e'+s]=el.normalize();R['t'+s]=t.normalize();R['c'+s]=c.normalize();
  const k=yon('kn'+s,'kp'+s).normalize();R['kx'+s]=k;R['tx'+s]=yon('th'+s,'tt'+s).cross(el).normalize();
  // elin dinlenme çerçevesi: Y parmak yönü, X başparmaktan serçeye, Z avuç dışı
  const Y=R['e'+s].clone(),X=k.clone().addScaledVector(Y,-k.dot(Y)).normalize(),Z=X.clone().cross(Y);R['hq'+s]=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)).invert()}
 return m};
const yukle=(k,once)=>{let y=YUK[k];if(y)return y;y=YUK[k]={st:0,kod:k};const is=async()=>{const[b,a,n,m]=await Promise.all([fetch(YOL+k+'.bin'+V_).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}),resim(k+'.webp',1),resim(k+'_n.webp',0),resim(k+'_m.webp',0)]);Object.assign(y,coz(b),{map:a,nor:n,mas:m,st:1})};once?kuyruk.unshift(is):kuyruk.push(is);sur();return y};
/* ---- ortak leke dokusu: R damar/kir, G kan sıçraması, B ince pürüz ---- */
let leke=null;const LEKE=()=>{if(leke)return leke;const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),I=x.createImageData(N,N),h=(i,j,p)=>{i=((i%p)+p)%p;j=((j%p)+p)%p;const s=Math.sin(i*127.1+j*311.7+p*17.3)*43758.5453;return s-Math.floor(s)},n=(u,v,p)=>{u*=p;v*=p;const i=Math.floor(u),j=Math.floor(v);let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return(h(i,j,p)*(1-a)+h(i+1,j,p)*a)*(1-b)+(h(i,j+1,p)*(1-a)+h(i+1,j+1,p)*a)*b},f=(u,v,p)=>(n(u,v,p)*.5+n(u,v,p*2)*.27+n(u,v,p*4)*.15+n(u,v,p*8)*.08);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=i/N,v=j/N,a=f(u,v,5),d=Math.abs(n(u,v,7)+.5*n(u,v,14)-.75),k=f(u+.37,v+.11,4),s=n(u,v,40),o=(j*N+i)*4;I.data[o]=255*Math.min(1,Math.max(0,.5*a+.6*Math.max(0,1-d*9)));I.data[o+1]=255*Math.min(1,Math.max(0,k+(s-.5)*.16));I.data[o+2]=255*n(u,v,90);I.data[o+3]=255}
 x.putImageData(I,0,0);leke=new T.CanvasTexture(c);leke.wrapS=leke.wrapT=T.RepeatWrapping;return leke};
/* ---- gölgelendirici ---- */
const VB=`attribute vec4 pos;attribute vec4 kI;attribute vec4 kA;attribute float sira;uniform highp sampler2D kT;
mat4 kB(float b,int y){int x=int(b+.5)*3;vec4 a=texelFetch(kT,ivec2(x,y),0),c=texelFetch(kT,ivec2(x+1,y),0),d=texelFetch(kT,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
`,VS=`int kY=int(sira+.5);mat4 kM=kA.x*kB(kI.x,kY);if(kA.y>0.)kM+=kA.y*kB(kI.y,kY);if(kA.z>0.)kM+=kA.z*kB(kI.z,kY);if(kA.w>0.)kM+=kA.w*kB(kI.w,kY);vec4 kP=texelFetch(kT,ivec2(${KS*3+4},kY),0);`;
const yama=(m,y,gi)=>{m.onBeforeCompile=s=>{s.uniforms.kT=gi.kT;s.uniforms.kMs={value:y.mas};s.uniforms.kG={value:LEKE()};s.uniforms.kO={value:new T.Vector4().fromArray(y.ort)};
 s.vertexShader=VB+'flat varying vec4 v0;flat varying vec4 v1;flat varying vec4 v2;flat varying vec4 v3;flat varying vec4 v4;flat varying vec4 v5;varying float vKy,kW;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',VS+'v0=texelFetch(kT,ivec2('+KS*3+',kY),0);v1=texelFetch(kT,ivec2('+(KS*3+1)+',kY),0);v2=texelFetch(kT,ivec2('+(KS*3+2)+',kY),0);v3=texelFetch(kT,ivec2('+(KS*3+3)+',kY),0);v4=kP;v5=texelFetch(kT,ivec2('+(KS*3+5)+',kY),0);vKy=pos.y;vec3 objectNormal=mat3(kM)*normal;').replace('#include <begin_vertex>','vec3 transformed=(kM*vec4(pos.xyz,1.)).xyz;kW=pos.w;if(pos.w>1.5?v5.a<.5:pos.w>.5&&kP.w>.5)transformed=vec3(0.,-999.,0.);');
 s.fragmentShader='flat varying vec4 v0;flat varying vec4 v1;flat varying vec4 v2;flat varying vec4 v3;flat varying vec4 v4;flat varying vec4 v5;varying float vKy,kW;uniform sampler2D kMs,kG;uniform vec4 kO;float kIs;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec4 tc=texture2D(map,vUv);bool cn=kW>1.5;if(!cn&&kW>.5&&tc.a<.42)discard;vec3 q=mapTexelToLinear(tc).rgb;kIs=0.;
if(cn){vec2 w=vUv*90.;float d=.82+.18*sin(w.x*6.283)*sin(w.y*6.283)*(1.-smoothstep(.10,.32,fwidth(w.x)+fwidth(w.y)));q=mix(vec3(dot(v5.rgb,vec3(.3,.6,.1))),v5.rgb,.72)*d*(.34+.34*texture2D(kG,vUv*4.).g);}else{vec4 mk=texture2D(kMs,vUv);float L=dot(q,vec3(.2126,.7152,.0722));
q=mix(q,v0.rgb*clamp(L/kO.x,0.,2.2),mk.r*v0.a);q=mix(q,v1.rgb*clamp(L/kO.y,0.,2.4),mk.g*v1.a);q=mix(q,v2.rgb*clamp(L/kO.z,0.,2.4),mk.b*v2.a);q=mix(q,v3.rgb*clamp(L/kO.w,0.,2.6),mk.a*v3.a);
if(v4.x>0.||v4.z>0.){vec3 g=texture2D(kG,vUv*2.6+v4.y).rgb,g2=texture2D(kG,vUv.yx*1.3+v4.y*1.7).rgb;L=dot(q,vec3(.2126,.7152,.0722));
vec3 z=mix(vec3(.60,.68,.46),vec3(.56,.60,.60),fract(v4.y*3.7))*L*1.25;z*=mix(1.05,.34,smoothstep(.35,.85,g.r));q=mix(q,z,mk.r*v4.x);
q*=mix(vec3(1.),mix(vec3(.66,.58,.46),vec3(.22,.19,.15),g2.r),(1.-mk.r)*v4.x*.75);
if(v4.z>0.){vec3 g3=texture2D(kG,vUv*5.3+v4.y*2.3).rgb;float s=g2.g*.72+g3.g*.34+v4.z*.10,b=smoothstep(.655,.70,s),e=smoothstep(.60,.655,s);q=mix(q,q*vec3(.62,.30,.27),e*.7);q=mix(q,mix(vec3(.13,.007,.006),vec3(.035,.003,.003),g3.b*.6+g.r*.4),b*.9);kIs=b*.55;}}}
diffuseColor.rgb*=q;`).replace('#include <alphatest_fragment>','').replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness;').replace('#include <normal_fragment_maps>',`#ifdef USE_NORMALMAP
vec3 mN=texture2D(normalMap,vUv).xyz;roughnessFactor=kW>1.5?.9:mix(.95,.42,clamp(mN.z*1.15,0.,1.));mN.xy=(mN.xy*2.-1.)*normalScale;mN.z=sqrt(max(0.,1.-dot(mN.xy,mN.xy)));if(!(kW>1.5))normal=perturbNormal2Arb(-vViewPosition,normal,mN,faceDirection);
#endif
if(kW>.5&&kW<1.5){vec3 vY=normalize(vViewPosition);float nv=dot(normal,vY);if(nv<0.)normal=-normal;normal=normalize(normal+vY*.35);roughnessFactor=max(roughnessFactor,.78);}
roughnessFactor=mix(roughnessFactor,.28,kIs);`)};m.customProgramCacheKey=()=>'insan'+(m.normalMap?1:0);return m};
const golge=(gi)=>{const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.onBeforeCompile=s=>{s.uniforms.kT=gi.kT;s.vertexShader=VB+s.vertexShader.replace('#include <begin_vertex>',VS+'vec3 transformed=(kM*vec4(pos.xyz,1.)).xyz;if(pos.w>1.5?texelFetch(kT,ivec2('+(KS*3+5)+',kY),0).a<.5:pos.w>.5&&kP.w>.5)transformed=vec3(0.,-999.,0.);')};m.customProgramCacheKey=()=>'insang';return m};
/* ================= sahneye bağlı çizici ================= */
const kur=(sc,o={})=>{const F=new Float32Array(TX*96*4),tex=NB(F),gi={kT:{value:tex}};tex.needsUpdate=true;const KAP=96,gr={},dep=golge(gi);let n=0;
 const grup=(y,l)=>{const k=y.kod+l;let g=gr[k];if(g)return g;const G=new T.InstancedBufferGeometry(),a=y.geo[l];G.setAttribute('pos',a.pos);G.setAttribute('position',a.pos);G.setAttribute('normal',a.normal);G.setAttribute('uv',a.uv);G.setAttribute('kI',a.kI);G.setAttribute('kA',a.kA);G.setIndex(a.ix);const s=new T.InstancedBufferAttribute(new Float32Array(KAP),1);s.setUsage(T.DynamicDrawUsage);G.setAttribute('sira',s);G.instanceCount=0;
  const mk='m'+(l<2?1:0);let m=y['_'+mk+gi.no];if(!m)m=y['_'+mk+gi.no]=yama(new T.MeshStandardMaterial({map:y.map,normalMap:l<2?y.nor:null,roughness:.84,metalness:0,normalScale:new T.Vector2(1,1)}),y,gi);const M=new T.Mesh(G,m);M.customDepthMaterial=dep;M.frustumCulled=false;M.castShadow=M.receiveShadow=true;M.matrixAutoUpdate=false;sc.add(M);return gr[k]={M,G,s,k:0}};
 gi.no=kur.n=(kur.n||0)+1;
 /* ---- matematik ---- */
 const v=()=>new T.Vector3(),q=()=>new T.Quaternion(),X=v(),Y=v(),Z=v(),a=v(),b=v(),c=v(),d=v(),e=v(),mt=new T.Matrix4(),Qt=q(),Qp=q(),Qm=q(),Qh=q(),Qn=q(),Q1=q(),Q2=q(),Q3=q(),Q4=q(),Q5=q(),QT=q(),pe=v(),p1=v(),p2=v(),p3=v(),p4=v(),p5=v(),sh=v(),el=v(),wr=v(),tg=v(),hi=v(),kn=v(),an=v(),n1=v(),n2=v(),n3=v();
 const taban=(Q,x,y,z)=>Q.setFromRotationMatrix(mt.makeBasis(x,y,z));
 // kemik satırı: dünya = p + Q*S*(x-r)
 const yaz=(o,i,Q,S,r,p)=>{const x=Q.x,y=Q.y,z=Q.z,w=Q.w,x2=x+x,y2=y+y,z2=z+z,xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2,A=(1-(yy+zz))*S,B=(xy-wz)*S,C=(xz+wy)*S,D=(xy+wz)*S,E=(1-(xx+zz))*S,G=(yz-wx)*S,H=(xz-wy)*S,I=(yz+wx)*S,K=(1-(xx+yy))*S,k=o+i*12;F[k]=A;F[k+1]=B;F[k+2]=C;F[k+3]=p.x-(A*r.x+B*r.y+C*r.z);F[k+4]=D;F[k+5]=E;F[k+6]=G;F[k+7]=p.y-(D*r.x+E*r.y+G*r.z);F[k+8]=H;F[k+9]=I;F[k+10]=K;F[k+11]=p.z-(H*r.x+I*r.y+K*r.z)};
 const ote=(out,p,Q,S,r0,r1)=>out.subVectors(r1,r0).multiplyScalar(S).applyQuaternion(Q).add(p);
 // ebeveynin dönüşünden başlayıp dinlenme yönünü hedefe en kısa yoldan çevir
 const cevir=(out,ust,rd,yon)=>{n1.copy(rd).applyQuaternion(ust);QT.setFromUnitVectors(n1,yon);return out.multiplyQuaternions(QT,ust)};
 // mafsal ekseni: kol/bacak büküldüğünde kas yönü doğru dursun
 const burk=(Q,yon,h0,gercek,guc)=>{const s=gercek.length();if(s<.06)return;n2.copy(h0).applyQuaternion(Q);n3.copy(gercek).multiplyScalar(1/s);n2.addScaledVector(yon,-n2.dot(yon)).normalize();let t=Math.atan2(n1.crossVectors(n2,n3).dot(yon),n2.dot(n3));const k=Math.min(1,Math.max(0,(s-.06)/.3))*guc;t*=k;QT.setFromAxisAngle(yon,t);Q.premultiply(QT)};
 // iki kemik: kök, hedef, kutup noktası -> orta nokta ve uç
 const ik=(r,t,pol,l1,l2,om)=>{a.subVectors(t,r);let L=a.length()||1e-4;a.multiplyScalar(1/L);const mx=(l1+l2)*.9995,mn=Math.abs(l1-l2)*1.02+.01;if(L>mx)L=mx;else if(L<mn)L=mn;t.copy(r).addScaledVector(a,L);const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x));b.subVectors(pol,r);b.addScaledVector(a,-b.dot(a));if(b.lengthSq()<1e-7)b.set(0,-1,.2).addScaledVector(a,a.y-.2*a.z);b.normalize();om.copy(r).addScaledVector(a,x).addScaledVector(b,h)};
 const renk=(o,i,C_,g)=>{const k=o+(KS*3+i)*4;if(C_){F[k]=C_.r;F[k+1]=C_.g;F[k+2]=C_.b;F[k+3]=g===undefined?1:g}else F[k+3]=0};
 const BAS={b:{L:{s:v(),e:v(),h:v(),k:v(),d:v(),a:v()},R:{s:v(),e:v(),h:v(),k:v(),d:v(),a:v()}},hx:.1,o:v(),u:v(),f:v(),eL:v(),eR:v(),S:1};
 /* c: karakter, P: eklem noktaları, D: eklem sıraları, N: {kod,boy,uz,F,ten,ust,alt,sac,zom,toh,kan,kafasiz,cene,goz,silah,kel} */
 const koy=(P,D,N)=>{const y=yukle(N.kod,N.acil);if(y.st!=1||n>=KAP)return null;const J=y.J,R=y.R,h=N.boy,S=h*1.62/y.mer,i0=n*TX*4,S1=S;
  // gövde
  Y.subVectors(P[D.CH],P[D.PE]).normalize();Z.copy(N.F).addScaledVector(Y,-N.F.dot(Y)).normalize();X.crossVectors(Y,Z);taban(Qt,X,Y,Z);
  a.subVectors(P[D.QL],P[D.QR]);a.addScaledVector(Y,-a.dot(Y)*.6).normalize();c.crossVectors(a,Y).normalize();d.crossVectors(c,a).normalize();taban(Qp,a,d,c);
  pe.copy(P[D.PE]).addScaledVector(Y,.72*h-(y.mer-J.pel.y)*S);
  const Sg=N.dar?S*.84:S;yaz(i0,0,Qp,N.dar?S*.93:S,J.pel,pe);Qm.slerpQuaternions?Qm.slerpQuaternions(Qp,Qt,.5):Qm.copy(Qp).slerp(Qt,.5);ote(p1,pe,Qm,S,J.pel,J.spi);yaz(i0,1,Qm,Sg,J.spi,p1);ote(p2,p1,Qm,S,J.spi,J.che);yaz(i0,2,Qt,Sg,J.che,p2);
  // kafa
  Y.subVectors(P[D.HE],P[D.NK]).normalize();Z.subVectors(P[D.NO],P[D.HE]);Z.addScaledVector(Y,-Z.dot(Y)).normalize();X.crossVectors(Y,Z);taban(Qh,X,Y,Z);Qn.copy(Qt).slerp(Qh,.5);
  ote(p3,p2,Qt,S,J.che,J.nek);ote(p4,p3,Qn,S,J.nek,J.hea);yaz(i0,3,Qn,S,J.nek,p3);const Sk=N.kafasiz?.0001:S;yaz(i0,4,Qh,Sk,J.hea,p4);
  BAS.S=S;BAS.hx=y.hx*S;BAS.u.copy(Y);BAS.f.copy(Z);ote(BAS.eL,p4,Qh,S,J.hea,J.eL);ote(BAS.eR,p4,Qh,S,J.hea,J.eR);BAS.o.addVectors(BAS.eL,BAS.eR).multiplyScalar(.5);
  n1.set(1,0,0);Q1.setFromAxisAngle(n1,(N.cene||0)*.38);Q2.multiplyQuaternions(Qh,Q1);ote(p5,p4,Qh,Sk,J.hea,J.jaw);yaz(i0,5,Q2,Sk,J.jaw,p5);
  Q1.setFromAxisAngle(n1,(N.goz||0)*.72);Q2.multiplyQuaternions(Qh,Q1);for(const[i,k]of[[6,'eL'],[7,'eR']]){ote(p5,p4,Qh,Sk,J.hea,J[k]);yaz(i0,i,Q2,Sk,J[k],p5)}
  // kollar
  for(const s of'LR'){const sg=s=='L',B=sg?8:15,K=sg?D.L:D.R,sl=N.silah&&(sg?N.silah.L:N.silah.R);tg.copy(sl?sl.p:P[K.H]);
   // omuz: kol yukarı kalkınca köprücük de kalkar
   ote(p5,p2,Qt,S,J.che,J['cl'+s]);ote(sh,p2,Qt,S,J.che,J['sh'+s]);c.subVectors(tg,sh);const kz=c.length()||1;c.multiplyScalar(1/kz);e.subVectors(sh,p5).normalize();n3.set(0,1,0).applyQuaternion(Qt);const up=Math.max(0,c.dot(n3)+.25)*.34,il=Math.max(0,n2.set(0,0,1).applyQuaternion(Qt).dot(c))*.16*Math.min(1,kz/(.5*h));
   e.addScaledVector(n3,up).addScaledVector(n2,il).normalize();n1.subVectors(J['sh'+s],J['cl'+s]).normalize();cevir(Q1,Qt,n1,e);yaz(i0,B,Q1,S,J['cl'+s],p5);ote(sh,p5,Q1,S,J['cl'+s],J['sh'+s]);
   if(sl){c.subVectors(tg,sh);const u=c.length(),fz=u-(R['lu'+s]+R['lf'+s])*S*.97;if(fz>0)sh.addScaledVector(c,(N.kafasiz?fz:Math.min(fz,.07*h))/u)}
   ik(sh,tg,P[K.E],R['lu'+s]*S,R['lf'+s]*S,el);c.subVectors(el,sh).normalize();d.subVectors(tg,el).normalize();e.crossVectors(c,d);
   cevir(Q2,Q1,R['u'+s],c);burk(Q2,c,R['hu'+s],e,.85);yaz(i0,B+1,Q2,S,J['sh'+s],sh);cevir(Q3,Q2,R['f'+s],d);
   if(sl){Q4.copy(sl.q).multiply(R['hq'+s]);
    // bilek dönüşünün yarısı ön kola biner
    Q5.copy(Q3).invert().premultiply(Q4);const w=Q5.x*d.x+Q5.y*d.y+Q5.z*d.z;let t=2*Math.atan2(w,Q5.w);if(t>Math.PI)t-=2*Math.PI;if(t<-Math.PI)t+=2*Math.PI;QT.setFromAxisAngle(d,Math.max(-1.3,Math.min(1.3,t*.55)));Q3.premultiply(QT)}
   else{c.subVectors(P[K.P],P[K.H]).normalize();if(c.lengthSq()<.5)c.copy(d);const o=c.dot(d);if(o<.5)c.addScaledVector(d,.5-o).normalize();const av=N.avuc&&N.avuc[s];if(av){Z.copy(av).addScaledVector(c,-av.dot(c)).normalize();X.crossVectors(c,Z);taban(Q4,X,c,Z);Q4.multiply(R['hq'+s]);Q5.copy(Q3).invert().premultiply(Q4);const w=Q5.x*d.x+Q5.y*d.y+Q5.z*d.z;let t=2*Math.atan2(w,Q5.w);if(t>Math.PI)t-=2*Math.PI;if(t<-Math.PI)t+=2*Math.PI;QT.setFromAxisAngle(d,Math.max(-1.3,Math.min(1.3,t*.55)));Q3.premultiply(QT)}else cevir(Q4,Q3,R['e'+s],c)}
   yaz(i0,B+2,Q3,S,J['el'+s],el);{const w=BAS.b[s];w.s.copy(sh);w.e.copy(el);w.h.copy(tg)}yaz(i0,B+3,Q4,S,J['ha'+s],tg);
   const kv=sl?sl.k:N.pence?[.55,.75,.1]:N.tut?[.85,1.05,.4]:N.yumruk?[1.25,1.5,.7]:[.30,.42,.15],yn=sg?-1:1;ote(p5,tg,Q4,S,J['ha'+s],J['f1'+s]);Q1.setFromAxisAngle(R['kx'+s],kv[0]*yn*KV);Q5.multiplyQuaternions(Q4,Q1);yaz(i0,B+4,Q5,S,J['f1'+s],p5);ote(a,p5,Q5,S,J['f1'+s],J['f2'+s]);Q1.setFromAxisAngle(R['kx'+s],(kv[0]+kv[1])*yn*KV);Q5.multiplyQuaternions(Q4,Q1);yaz(i0,B+5,Q5,S,J['f2'+s],a);
   ote(p5,tg,Q4,S,J['ha'+s],J['th'+s]);Q1.setFromAxisAngle(R['tx'+s],kv[2]);Q5.multiplyQuaternions(Q4,Q1);yaz(i0,B+6,Q5,S,J['th'+s],p5)}
  // bacaklar
  for(const s of'LR'){const sg=s=='L',B=sg?22:25,K=sg?D.L:D.R;ote(hi,pe,Qp,S,J.pel,J['hi'+s]);c.subVectors(P[K.T],P[K.F]).normalize();d.subVectors(P[K.N],P[K.F]).normalize();d.addScaledVector(c,-d.dot(c)).normalize();c.addScaledVector(d,.13).normalize();d.addScaledVector(c,-d.dot(c)).normalize();
   an.copy(P[K.F]).addScaledVector(d,J['an'+s].y*S-.045*h);X.crossVectors(d,c);taban(Q3,X,d,c);ik(hi,an,P[K.N],R['lt'+s]*S,R['lc'+s]*S,kn);
   c.subVectors(kn,hi).normalize();d.subVectors(an,kn).normalize();e.crossVectors(c,d);cevir(Q1,Qp,R['t'+s],c);burk(Q1,c,R['ht'+s],e,1);yaz(i0,B,Q1,S,J['hi'+s],hi);cevir(Q2,Q1,R['c'+s],d);yaz(i0,B+1,Q2,S,J['ne'+s],kn);{const w=BAS.b[s];w.k.copy(hi);w.d.copy(kn);w.a.copy(an)}yaz(i0,B+2,Q3,S,J['an'+s],an)}
  renk(i0,0,N.ten);renk(i0,1,N.ust);renk(i0,2,N.alt);renk(i0,3,N.sac);renk(i0,5,N.canta);const k=i0+(KS*3+4)*4;F[k]=N.zom||0;F[k+1]=N.toh||0;F[k+2]=N.kan||0;F[k+3]=N.kel||N.kafasiz?1:0;
  const m=N.uz,l=Math.min(3,(m<LD[0]?0:m<LD[1]?1:m<LD[2]?2:3)),g=grup(y,l);if(g.k<KAP)g.s.array[g.k++]=n;n++;return BAS};
 const KV=-1;let LD=[4.5,13,30];
 return{koy,basla(){n=0;for(const k in gr)gr[k].k=0},bitir(){for(const k in gr){const g=gr[k];g.G.instanceCount=g.k;g.M.visible=g.k>0;if(g.k)g.s.needsUpdate=true}if(n)tex.needsUpdate=true},yukle,hazir:k=>!!YUK[k]&&YUK[k].st==1,uzak(z){LD=z},golgele(x){for(const k in gr)gr[k].M.castShadow=x},get say(){return n},gr}};
return{kur,yukle,YUK}})();

/* ================= GERÇEK DOKULAR =================
   Poly Haven ve ambientCG fotoğraf dokuları (CC0). 24 doku tek bir dizi dokuda durur: bina, zemin, kaya, yol hep aynı dokuyu kullanır,
   ekran kartı doku değiştirmez. Kaplama yüzeyin yönüne göre gölgelendiricide hesaplanır, modelde UV gerekmez. */
const DOKU=window.DOKU=(()=>{const T=window.THREE,N=24,V_='?v=a6990554',kucuk=(()=>{try{return matchMedia('(pointer:coarse)').matches}catch(e){return false}})(),B=kucuk?256:512;
const ORT=[[.4902,.4902,.4902],[.4147,.3731,.3577],[.1544,.0968,.0797],[.2589,.1886,.13],[.3343,.3089,.2574],[.1201,.0717,.0408],[.2713,.2411,.1632],[.0883,.0642,.0449],[.188,.1584,.0917],[.2356,.1456,.0812],[.1386,.0869,.0505],[.2067,.171,.156],[.1085,.1051,.0959],[.2934,.2676,.2412],[.3794,.3015,.2061],[.6396,.5052,.3633],[.2953,.1769,.0515],[.2391,.2201,.0747],[.107,.1053,.0927],[.2768,.2687,.2435],[.1267,.1029,.0599],[.0983,.0966,.0808],[.1033,.0761,.036],[.243,.2266,.2144]],
 OZ=[0,.1,.72,.68,.12,.4,.3,.2,.75,.45,.65,.6,.55,.2,.7,.5,.5,.55,.3,.75,.65,.3,.6,.3],OL=[.5,.4,.62,.6,.55,.5,.33,.5,.5,.33,.8,.6,.5,1.6,.4,.33,.30,.33,.28,.42,.7,.6,.3,.3];
const bos=(r)=>{const t=new T.DataTexture2DArray(new Uint8Array(4*N).map((_,i)=>i%4==3?255:r?[128,128,210][i%4]:Math.round(Math.pow(ORT[i>>2][i%4],1/2.2)*255)),1,1,N);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.needsUpdate=true;return t};
const U={dkA:{value:bos(0)},dkN:{value:bos(1)},dkO:{value:ORT.map((a,i)=>new T.Vector4(a[0],a[1],a[2],OZ[i]))},dkS:{value:OL},dkV:{value:1},dkKar:{value:0},dkKc:{value:1}};
const yuk=(u,k)=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=B*4;c.height=B*6;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,c.width,c.height);const D=new Uint8Array(B*B*4*N);let n=0;const ad=()=>{for(let j=0;j<4&&n<N;j++,n++)D.set(g.getImageData(n%4*B,(n/4|0)*B,B,B).data,n*B*B*4);if(n<N)return setTimeout(ad,12);const t=new T.DataTexture2DArray(D,B,B,N);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=k=='dkA'&&!kucuk?4:1;t.unpackAlignment=4;t.needsUpdate=true;const e=U[k].value;U[k].value=t;setTimeout(()=>e.dispose(),500)};ad()};i.src='doku/'+u+V_};
yuk('renk.webp','dkA');yuk('kabart.webp','dkN');
// gölgelendirici parçası
const G=`uniform highp sampler2DArray dkA,dkN;uniform vec4 dkO[${N}];uniform float dkS[${N}];uniform float dkV,dkKar,dkKc;uniform mat3 normalMatrix;float dkG=0.;vec3 dkM=vec3(0.,0.,1.),dkX,dkY;
vec3 dok(float k,vec3 P,vec3 n,vec3 vc,float gc){int L=int(k+.5);if(abs(n.y)>.985){dkX=vec3(1.,0.,0.);dkY=vec3(0.,0.,-1.);}else{dkX=normalize(vec3(n.z,0.,-n.x));dkY=cross(n,dkX);}
float s=dkS[L];vec3 a=dFdx(P)*s,b=dFdy(P)*s;vec2 u=vec2(dot(P,dkX),dot(P,dkY))*s,ux=vec2(dot(a,dkX),dot(a,dkY)),uy=vec2(dot(b,dkX),dot(b,dkY));
vec3 t=textureGrad(dkA,vec3(u,k),ux,uy).rgb;t*=t*(.78+.22*t);vec4 o=dkO[L];float lv=dot(vc,vec3(.3,.6,.1)),lo=dot(o.rgb,vec3(.3,.6,.1));
if(dkV>.5){vec3 m=textureGrad(dkN,vec3(u,k),ux,uy).xyz;dkM=vec3((m.xy*2.-1.)*gc,1.);dkG=m.z;}
vec3 r=mix(vc*mix(vec3(1.),t/o.rgb,.85),t*clamp(lv/lo,.30,1.7),o.w);
if(dkKar>.01&&n.y>.45&&(L==3||L==9||L==10||L==12||L==14||L==21||(L>=16&&L<=20)||L==23)){float q=texture(dkN,vec3(u*.31+.17,16.)).z*.6+dkG*.4,yl=(L==18||L==23)?.80:1.;float w=smoothstep(.45,.80,n.y)*smoothstep(0.,.32,dkKar*1.25*yl-q*.62);r=mix(r,vec3(.45,.50,.60)*dkKc*(.86+.22*q),w*.94);dkM.xy*=1.-.75*w;dkG=mix(dkG,.72,w);}
return r;}
`,NR=`#include <normal_fragment_maps>
if(dkG>0.)normal=normalize(normal*dkM.z+normalize(normalMatrix*dkX)*dkM.x+normalize(normalMatrix*dkY)*dkM.y);`,RG=`#include <roughnessmap_fragment>
if(dkG>0.)roughnessFactor=clamp(roughnessFactor*(.45+.72*dkG),.06,1.);`;
const bagla=s=>{for(const k in U)s.uniforms[k]=U[k]};
/* tek katmanlı malzeme: {k:katman, gc:kabartma gücü, dunya:1 -> konum dünya uzayında ve yüzey yukarı bakar, k2: ikinci katman (gürültüyle karışır)} */
const kapla=(m,o={})=>{const{k=6,gc=1,dunya=0,k2=0}=o,e=m.onBeforeCompile,c=m.customProgramCacheKey,F=v=>Number(v).toFixed(3);m.onBeforeCompile=(s,g)=>{e&&e.call(m,s,g);bagla(s);
 s.vertexShader='varying vec3 dkP,dkQ;\n'+s.vertexShader.replace('#include <begin_vertex>',dunya?'#include <begin_vertex>\ndkP=(modelMatrix*vec4(transformed,1.)).xyz;dkQ=vec3(0.,1.,0.);':'#include <begin_vertex>\ndkP=transformed;dkQ=normal;');
 s.fragmentShader='varying vec3 dkP,dkQ;\n'+G+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 v=diffuseColor.rgb,n=normalize(dkQ);${k2?`float w=texture2D(tGr,dkP.xz*.021).g*.7+texture2D(tGr,dkP.xz*.11).g*.3;w=smoothstep(.40,.58,w);diffuseColor.rgb=w>.5?dok(${F(k2)},dkP,n,v,${F(gc)}):dok(${F(k)},dkP,n,v,${F(gc)});if(w>.02&&w<.98){vec3 x=dkM;float y=dkG;vec3 z=w>.5?dok(${F(k)},dkP,n,v,${F(gc)}):dok(${F(k2)},dkP,n,v,${F(gc)});float h=w>.5?1.-w:w;diffuseColor.rgb=mix(diffuseColor.rgb,z,h);dkM=mix(x,dkM,h);dkG=mix(y,dkG,h);}diffuseColor.rgb*=.78+.44*texture2D(tGr,dkP.xz*.0073).g;`:`diffuseColor.rgb=dok(${F(k)},dkP,n,v,${F(gc)});`}}`).replace('#include <normal_fragment_maps>',NR).replace('#include <roughnessmap_fragment>',RG);
 if(k2){s.uniforms.tGr={value:o.gr};s.fragmentShader='uniform sampler2D tGr;\n'+s.fragmentShader}};m.customProgramCacheKey=()=>'dk'+[k,gc,dunya,k2]+(c?c.call(m):'');return m};
return{U,G,NR,RG,bagla,kapla,kalite(v){U.dkV.value=v>0?1:0}}})();

window.IMV='?v=a6990554';