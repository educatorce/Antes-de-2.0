// ---- Puerta (pared derecha de la sala de la espiral) hacia la habitación de los stems ----
const dxor = makeDoor(0, 1);   // ahora en el centro de la pared izquierda, arriba de la escalera; abre hacia -x (sala de los stems)
dxor.g.position.set(-8, LAND_Y, ZC + 0.8); dxor.base = Math.PI / 2; dxor.cx = -8; dxor.cz = ZC; dxor.ax = 'x';
dxor.box = { x0: -8.1, x1: -7.9, z0: ZC - 0.8, z1: ZC + 0.8 };

// ---- Habitación de los stems (x 4..16, z -46.1..-36.1) ----
const stems = (function () {
var OX = 20, OZ = ZC, touch = TOUCH;
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function hex(c) { return '#' + c.toString(16).padStart(6, '0'); }
var DEF = [
 {id:'drums',label:'la Batería',color:0xff5a5f,p:[OX-7.2,OZ-3.8],geo:function(){return new THREE.BoxGeometry(1.1,1.1,1.1)}},
 {id:'bass',label:'el Bajo',color:0xa98bff,p:[OX-7.2,OZ+3.8],geo:function(){return new THREE.OctahedronGeometry(.8)}},
 {id:'other',label:'Guitarras/Teclas',color:0xffb938,p:[OX+7.2,OZ-3.8],geo:function(){return new THREE.TorusKnotGeometry(.5,.18,100,14)}},
 {id:'vocals',label:'la Voz',color:0x3dd9eb,p:[OX+7.2,OZ+3.8],geo:function(){return new THREE.IcosahedronGeometry(.75,1)}}
];
function planks(){
  var c=document.createElement('canvas');c.width=c.height=512;var g=c.getContext('2d');
  for(var i=0;i<8;i++){
    g.fillStyle='hsl(25,'+(18+Math.random()*6)+'%,'+(13+Math.random()*5)+'%)';g.fillRect(0,i*64,512,64);
    g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,i*64,512,2);g.fillRect(Math.random()*512,i*64,2,64);
  }
  var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(6,5);t.encoding=THREE.sRGBEncoding;return t;
}
function pl(w,h,mat,x,y,z,rx,ry){var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(OX+x,y,OZ+z);m.rotation.set(rx||0,ry||0,0);annex.add(m)}
var wallM=new THREE.MeshStandardMaterial({color:0x2a2f3d,roughness:.95,side:THREE.DoubleSide});
pl(24,20,new THREE.MeshStandardMaterial({map:planks(),roughness:.7}),0,.012,0,-Math.PI/2);
pl(24,20,new THREE.MeshStandardMaterial({color:0x171a23,roughness:1,side:THREE.DoubleSide}),0,4.2,0,Math.PI/2);
pl(24,4.2,wallM,0,2.1,-10);pl(24,4.2,wallM,0,2.1,10,0,Math.PI);// Pared de salida sólida: cara interior en x=32, hueco de 1.6 x 2.4.
function exitWall(w,h,y,z){var m=new THREE.Mesh(new THREE.BoxGeometry(.2,h,w),wallM);m.position.set(OX+12.1,y,OZ+z);m.userData.roomMask=96;annex.add(m);}
exitWall(9.2,4.2,2.1,-5.4);exitWall(9.2,4.2,2.1,5.4);exitWall(1.6,1.8,3.3,0);
pl(9.2,4.2,wallM,-11.83,2.1,-5.4,0,Math.PI/2);pl(9.2,4.2,wallM,-11.83,2.1,5.4,0,Math.PI/2);pl(1.6,1.8,wallM,-11.83,3.3,0,0,Math.PI/2);
[[8,32.1,OZ-10.2,OZ-10],[8,32.1,OZ+10,OZ+10.2],[31.9,32.1,OZ-10.2,OZ-0.8],[31.9,32.1,OZ+0.8,OZ+10.2],[7.85,8.15,OZ-10.2,OZ-0.8],[7.85,8.15,OZ+0.8,OZ+10.2]].forEach(function(c){acolliders.push({x0:c[0],x1:c[1],z0:c[2],z1:c[3]})});
var ambL=new THREE.AmbientLight(0x9098b8,0);annex.add(ambL);
var lampL=new THREE.PointLight(0xffe2b8,0,28);lampL.position.set(OX,3.9,OZ);annex.add(lampL);

var targets=[];
var items=DEF.map(function(d,i){
  var mat=new THREE.MeshStandardMaterial({color:0x2a2e3a,roughness:.4,metalness:.25,emissive:d.color,emissiveIntensity:.05});
  var mesh=new THREE.Mesh(d.geo(),mat);mesh.position.set(d.p[0],1.8,d.p[1]);mesh.userData.i=i;annex.add(mesh);
  var ped=new THREE.Mesh(new THREE.CylinderGeometry(.5,.62,.95,28),new THREE.MeshStandardMaterial({color:0x1b1e28,roughness:.7}));
  ped.position.set(d.p[0],.475,d.p[1]);ped.userData.i=i;annex.add(ped);
  var disc=new THREE.Mesh(new THREE.CylinderGeometry(.52,.52,.03,28),new THREE.MeshBasicMaterial({color:d.color,transparent:true,opacity:.2}));
  disc.position.set(d.p[0],.965,d.p[1]);annex.add(disc);
  var light=new THREE.PointLight(d.color,0,12);light.position.set(d.p[0],2.3,d.p[1]);annex.add(light);
  var hit=new THREE.Mesh(new THREE.SphereGeometry(1.15,8,6),new THREE.MeshBasicMaterial({visible:false}));
  hit.position.set(d.p[0],1.8,d.p[1]);hit.userData.i=i;annex.add(hit);
  targets.push(mesh,ped,hit);
  acolliders.push({x0:d.p[0]-.8,x1:d.p[0]+.8,z0:d.p[1]-.8,z1:d.p[1]+.8});
  return {d:d,mesh:mesh,mat:mat,disc:disc,light:light,on:false,k:0,h:0,e:0,raw:0,lo:0,pk:.04,en:0,sl:0,last:-9};
});

/* ---------- Cuadro: aparece en la pared al activar los 4 stems ---------- */
var painting=(function(){
  var g=new THREE.Group();g.visible=false;annex.add(g);
  g.position.set(OX+12,0,OZ);g.rotation.y=-Math.PI/2;   // luz del cuadro frente a la puerta de salida (el cuadro en sí es la hoja de esa puerta: ver junto a dkey)
  var tex=new THREE.TextureLoader().load(recursosAntesDeEscena["sala-stems-1"]);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=touch?4:8;
  var cy=1.4;
  var glow=new THREE.PointLight(0x9fd8d0,0,10);glow.position.set(0,cy,2.4);g.add(glow);
  var done=false,k=0;
  return {
    update:function(inK){
      if(!done&&items.every(function(it){return it.on}))done=true;   // se activan los 4 stems a la vez: aparece el cuadro y se desbloquea la puerta
      k+=((done?1:0)-k)*.035;g.visible=k>.005;glow.intensity=1.6*k*inK;
    },
    isDone:function(){return done},
    k:function(){return k},tex:tex,
    reset:function(){done=false}
  };
})();

/* ---------- Paredes audio-reactivas ---------- */
var PN=10,PA=[],PB=[],PL=[],pIdx=0,wLast=0;
for(var q=0;q<PN;q++){PA.push(new THREE.Vector4(0,0,1,0));PB.push(new THREE.Vector4(0,0,0,0));PL.push({t0:0,life:1,vel:0})}
var wU={uT:{value:0},uE:{value:new THREE.Vector4()},uK:{value:new THREE.Vector4()},uPa:{value:PA},uPb:{value:PB}};
var wVert='uniform vec3 uMap;varying vec2 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 l=vec3(-w.x,w.y-('+LAND_Y.toFixed(2)+'),2.*('+ZC.toFixed(2)+')-w.z);vP=vec2(uMap.x+uMap.y*(l.x-('+OX.toFixed(1)+'))+uMap.z*(l.z-('+OZ.toFixed(1)+')),l.y);gl_Position=projectionMatrix*viewMatrix*w;}';
var wFrag=[
'precision highp float;',
'uniform float uT;uniform vec4 uE;uniform vec4 uK;uniform vec4 uPa['+PN+'];uniform vec4 uPb['+PN+'];varying vec2 vP;',
'const vec3 C0=vec3(1.,.353,.373);const vec3 C1=vec3(.663,.545,1.);const vec3 C2=vec3(1.,.725,.22);const vec3 C3=vec3(.239,.851,.922);',
'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
'float pn(vec2 p,float P){return mix(vn(p),vn(p-vec2(P,0.)),p.x/P);}',
'float pfbm(vec2 p,float s){vec2 q=p*s;float P=44.*s,a=.5,r=0.;for(int i=0;i<3;i++){r+=a*pn(q,P);q*=2.;P*=2.;a*=.5;q.y+=7.3;}return r;}',
'void main(){',
' float T=uT,u=mod(vP.x,44.),v=vP.y,W=6.2831853/44.;vec3 col=vec3(0.);',
' float ed=uE.x,eb=uE.y,eo=uE.z,ev=uE.w,kd=uK.x,kb=uK.y,ko=uK.z,kv=uK.w;',
/* bateria: mosaico de rombos que se encienden con los golpes */
' if(kd>.01){float s=44./72.;float pa=(u+v)/s,pb=(u-v)/s;vec2 id=vec2(floor(pa),floor(pb));vec2 f=vec2(fract(pa),fract(pb));',
'  float ed2=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float ln=1.-smoothstep(0.,.07,ed2);',
'  float h=hash(id+floor(T*7.)*vec2(1.7,3.1));float lit=step(1.-ed*.3,h);float h2=hash(id*1.37+floor(T*3.5));float lit2=step(.93,h2)*ed;',
'  col+=C0*((lit*.38+lit2*.3)*(1.-.5*ln)+ln*(lit*.7+.05))*kd*(.35+.65*ed);}',
/* bajo: manchas que respiran y avanzan por la pared */
' if(kb>.01){float n=pfbm(vec2(mod(u+T*.22,44.),v+T*.05),.27);float th=.67-.24*eb;float m=smoothstep(th,th+.09,n);',
'  float rim=1.-smoothstep(0.,.05,abs(n-(th+.09)));col+=C1*(m*.16+rim*.5)*kb*(.25+.75*eb);}',
/* otros: curvas de nivel de color que recorren las paredes */
' if(ko>.01){float n=pfbm(vec2(mod(u-T*.35,44.),v-T*.03),.2);float l=abs(fract(n*7.)-.5);float w=.02+.035*eo;float ln=1.-smoothstep(w,w+.03,l);',
'  float win=.2+.8*pow(.5+.5*sin(u*W*3.-T*.7),2.);col+=C2*ln*win*ko*(.2+.55*eo);}',
/* voz: cintas onduladas que viajan */
' if(kv>.01){for(int i=0;i<3;i++){float fi=float(i);float y=1.0+fi*1.0+.2*sin(T*.5+fi);float a=.12+.5*ev;',
'   float y1=y+a*sin(u*W*(7.+3.*fi)-T*(1.6+.7*fi)+fi*2.)+.09*sin(u*W*29.+T*2.3);float d=abs(v-y1);',
'   col+=C3*((1.-smoothstep(0.,.035,d))*.9+exp(-d*8.)*.35)*kv*(.2+.9*ev);}}',
/* golpes: formas que nacen en cada ataque */
' for(int i=0;i<'+PN+';i++){vec4 a=uPa[i],b=uPb[i];float age=a.z;if(age>=1.)continue;',
'  vec2 d=vec2(mod(u-a.x+22.,44.)-22.,v-a.y);float R=b.z*(1.-pow(1.-age,2.5));float fd=pow(1.-age,1.5)*b.x;float ty=a.w;',
'  if(ty<.5){float r=max(abs(d.x),abs(d.y));float w=.035+.05*(1.-age);',
'   col+=C0*((1.-smoothstep(w*.5,w,abs(r-R)))+.5*(1.-smoothstep(w*.5,w,abs(r-R*.62))))*fd*1.5;}',
'  else if(ty<1.5){float r=length(d)+(vn(d*2.1+b.y)-.5)*R*.7;float m=smoothstep(R,R*.5,r);float rim=1.-smoothstep(0.,.05+.06*R,abs(r-R*.85));',
'   col+=C1*(m*.5+rim*.9)*fd*step(.001,R);}',
'  else if(ty<2.5){float an=atan(d.y,d.x);float a01=(an+3.14159)/6.28318;float p=clamp(age*2.4,0.,1.);float mk=smoothstep(p,p-.04,a01);',
'   float rc=R*(.55+.4*cos(b.y*an+b.w));float ln=1.-smoothstep(.012,.05,abs(length(d)-rc));float hd=exp(-abs(a01-p)*40.)*step(p,.99);',
'   col+=C2*(ln*mk+ln*hd*1.5)*fd*1.7;}',
'  else{float r=length(d);float an=atan(d.y,d.x);float rw=R*(1.+.06*sin(an*6.+uT*4.));',
'   col+=C3*((1.-smoothstep(.015,.055,abs(r-rw)))+.6*(1.-smoothstep(.015,.055,abs(r-rw*.7)))+.35*(1.-smoothstep(.015,.055,abs(r-rw*.4))))*fd*1.3;}',
' }',
' col=1.-exp(-col*.85);gl_FragColor=vec4(col,1.);}'
].join('\n');
var wMats=[];
function ov(w,h,x,y,z,ry,off,ax,az){
  var m=new THREE.ShaderMaterial({uniforms:Object.assign({uMap:{value:new THREE.Vector3(off,ax,az)}},wU),vertexShader:wVert,fragmentShader:wFrag,
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  var mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);mesh.position.set(OX+x,y,OZ+z);mesh.rotation.set(0,ry||0,0);mesh.translateZ(.012);mesh.renderOrder=5;annex.add(mesh);wMats.push(m);
}
// perímetro 88 m (el patrón se repite cada 44): fondo 0-24, derecha 24-44, frente 44-68, izquierda 68-88 (continuo en las esquinas)
ov(24,4.2,0,2.1,-10,0,12,1,0);
ov(9.2,4.2,12,2.1,-5.4,-Math.PI/2,34,0,1);ov(9.2,4.2,12,2.1,5.4,-Math.PI/2,34,0,1);ov(1.6,1.8,12,3.3,0,-Math.PI/2,34,0,1);
ov(24,4.2,0,2.1,10,Math.PI,56,-1,0);
ov(9.2,4.2,-11.83,2.1,-5.4,Math.PI/2,78,0,-1);ov(9.2,4.2,-11.83,2.1,5.4,Math.PI/2,78,0,-1);ov(1.6,1.8,-11.83,3.3,0,Math.PI/2,78,0,-1);
var COOL=[.16,.4,.3,.45],LIFE=[1.5,3.2,2.6,2.3],SIZE=[1.5,2.6,1.4,1.8];
function spawn(i,s,t){
  pIdx=(pIdx+1)%PN;var a=PA[pIdx],b=PB[pIdx],p=PL[pIdx];
  a.set(Math.random()*44,.8+Math.random()*2.7,0,i);
  b.set(.45+.55*s,3+Math.floor(Math.random()*4),SIZE[i]*(.7+.6*Math.random())*(.8+.4*s),Math.random()*6.28);
  p.t0=t;p.life=LIFE[i];p.vel=i===0?0:(Math.random()-.5)*(i===1?.5:1.4);
}
function wallFx(t,inK){
  var dt=Math.min(.1,Math.max(0,t-wLast));wLast=t;var tot=0;
  items.forEach(function(it,i){
    var x=i<2?it.lo:it.raw;
    it.pk=Math.max(it.pk*.998,x,.04);var xn=x/it.pk;
    it.en+=(xn-it.en)*(xn>it.en?.55:.1);it.sl+=(xn-it.sl)*.05;
    if(it.on&&it.k>.5&&xn>.45&&xn>it.sl*1.3+.1&&t-it.last>COOL[i]){it.last=t;spawn(i,xn,t)}
    wU.uE.value.setComponent(i,it.en);wU.uK.value.setComponent(i,it.k*inK);tot+=it.k;
  });
  for(var j=0;j<PN;j++){var p=PL[j],age=(t-p.t0)/p.life;PA[j].z=age>=1?1:age;if(age<1)PA[j].x=(PA[j].x+p.vel*dt+44)%44}
  wU.uT.value=t;
  var vis=tot*inK>.02;for(var m=0;m<wMats.length;m++)wMats[m].visible=vis;
}

/* ---------- Audio ---------- */
var AC=window.AudioContext||window.webkitAudioContext,ctx=null;
var dec=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,44100,44100);
var buffers=[],nodes=[],audioOn=false,stemsReady=false,master=null,silent=false;   // silent: sin stems.js (o si falla la decodificación) los objetos se activan igual, solo que sin sonido
var resolveVocals;
const vocals = new Promise(resolve => { resolveVocals = resolve; });
const vocalIndex = DEF.findIndex(stem => stem.id === 'vocals');
const decodeOrder = [vocalIndex, ...DEF.map((_, i) => i).filter(i => i !== vocalIndex)];
function b64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer}
function toMono(buf){
  var m=dec.createBuffer(1,buf.length,buf.sampleRate),o=m.getChannelData(0),l=buf.getChannelData(0),r=buf.numberOfChannels>1?buf.getChannelData(1):l;
  for(var i=0;i<o.length;i++)o[i]=(l[i]+r[i])*.5;return m;
}
function goSilent(){resolveVocals(null);silent=true;stemsReady=true}
function next(step){
  if(step>=decodeOrder.length){stemsReady=true;return}
  const i = decodeOrder[step];
  try{
    dec.decodeAudioData(b64(window.STEMS[DEF[i].id])).then(function(b){
      buffers[i]=touch?toMono(b):b;
      if (i === vocalIndex) resolveVocals(b);
      window.STEMS[DEF[i].id]=null;setTimeout(function(){next(step+1)},250);
    }).catch(goSilent);
  }catch(_){goSilent()}
}
setTimeout(function(){if(!window.STEMS)goSilent();else next(0)},1200);

function startAll(){
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(_){}
  try{if(/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){var sa=new Audio(recursosAntesDeEscena["sala-stems-2"]);sa.loop=true;sa.play().catch(function(){})}}catch(_){}
  try{ctx=trackAudio(new AC({sampleRate:buffers[0].sampleRate}))}catch(_){ctx=trackAudio(new AC())}
  try{var u=ctx.createBufferSource();u.buffer=ctx.createBuffer(1,1,22050);u.connect(ctx.destination);u.start(0)}catch(_){}
  ctx.resume();
  var t0=ctx.currentTime+.25;
  var dur=Math.min.apply(null,buffers.map(function(b){return b.duration}));
  master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
  nodes=buffers.map(function(buf){
    var s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=0;s.loopEnd=dur;
    var g=ctx.createGain();g.gain.value=0;
    var an=ctx.createAnalyser();an.fftSize=256;
    s.connect(g);g.connect(an);an.connect(master);s.start(t0);
    return {gain:g,an:an,data:new Uint8Array(an.frequencyBinCount)};
  });
}
function toggle(i){
  if(i<0||!stemsReady)return;
  if(silent){items[i].on=!items[i].on;return}   // sin audio: solo cambia el estado
  if(!audioOn){startAll();audioOn=true}
  if(ctx.state!=='running')ctx.resume();
  var it=items[i];it.on=!it.on;
  var gp=nodes[i].gain.gain,now=ctx.currentTime;gp.cancelScheduledValues(now);gp.setValueAtTime(gp.value,now);gp.linearRampToValueAtTime(it.on?0.6:0,now+.06);
}


var ray=new THREE.Raycaster();ray.far=14;
function nearest(){
  var px=-player.x,pz=2*ZC-player.z;if(px<8.2||(px>30.6&&Math.abs(pz-OZ)<1.4))return -1;
  var b=-1,bd=2.6;
  items.forEach(function(it,i){var d=Math.hypot(px-it.d.p[0],pz-it.d.p[1]);if(d<bd){bd=d;b=i}});
  return b;
}
function pick(cx,cy){
  if(-player.x<8.2)return -1;
  ray.setFromCamera({x:cx/innerWidth*2-1,y:-(cy/innerHeight)*2+1},camera);
  var h=ray.intersectObjects(targets)[0];return h?h.object.userData.i:-1;
}
function prompt(){
  var i=nearest();if(i<0)return '';
  if(!stemsReady)return 'Cargando…';
  const item = items[i];
  const action = item.on ? 'Desactivar' : 'Activar';
  return (touch ? '' : '<b>E</b> · ') + action + ' ' + item.d.label;
}
function update(t){
  const vx = -player.x;
  const [, , minZ, maxZ] = ROOMS.r4;
  const withinRoomDepth = player.z >= minZ && player.z <= maxZ;
  const aud = clamp((vx - 5) / 3, 0, 1);
  const inK = withinRoomDepth ? aud * (1 - clamp((vx - 32.1) / 1.2, 0, 1)) : 0;
  const aim = nearest();
  ambL.intensity=.35*inK;lampL.intensity=.8*inK;
  if(master)master.gain.value=aud*narr.duck;
  items.forEach(function(it,i){
    var e=0,lo=0;
    if(silent&&it.on){e=.22+.12*Math.sin(t*5+i*1.7)*Math.sin(t*2.3+i);lo=e*.8}   // sin audio: pulso simulado para que las luces y paredes reaccionen
    else if(audioOn&&it.on&&nodes[i]){var n=nodes[i];n.an.getByteFrequencyData(n.data);var s=0;for(var k=0;k<n.data.length;k++)s+=n.data[k];e=s/n.data.length/255;var l6=0;for(k=0;k<6;k++)l6+=n.data[k];lo=l6/1530}
    it.raw=e;it.lo=lo;
    it.e+=(e-it.e)*.25;it.k+=((it.on?1:0)-it.k)*.12;it.h+=((aim===i?1:0)-it.h)*.15;
    it.mat.emissiveIntensity=.05+it.k*(.7+it.e*2.2)+it.h*.25;
    it.light.intensity=inK*it.k*(2.2+it.e*8);
    it.disc.material.opacity=.2+it.k*.7;
    it.mesh.scale.setScalar(1+it.h*.08+it.e*.5*it.k);
    it.mesh.rotation.y+=.005+it.k*.015;it.mesh.rotation.x=Math.sin(t*.6+i)*.15;
    it.mesh.position.y=1.8+Math.sin(t*.9+i*1.3)*.1;
  });
  wallFx(t,inK);
  painting.update(inK);
}
function reset(){   // al reiniciar: apaga todos los stems (y silencia su audio)
  painting.reset();
  items.forEach(function(it,i){
    if(!it.on)return;it.on=false;
    if(ctx&&nodes&&nodes[i]){var gp=nodes[i].gain.gain,now=ctx.currentTime;gp.cancelScheduledValues(now);gp.setValueAtTime(gp.value,now);gp.linearRampToValueAtTime(0,now+.06)}
  });
}
return {update:update,nearest:nearest,toggle:toggle,reset:reset,pick:pick,prompt:prompt,done:function(){return painting.isDone()},painting:painting,isOn:function(i){return !!(items[i]&&items[i].on)},vocals};
})();

