// ---- Puerta (pared derecha de la sala de la espiral) hacia la habitación de los stems ----
const dxor = makeDoor(0, 1);   // ahora en el centro de la pared izquierda, arriba de la escalera; abre hacia -x (sala de los stems)
dxor.g.position.set(-8, LAND_Y, ZC + 0.8); dxor.base = Math.PI / 2; dxor.cx = -8; dxor.cz = ZC; dxor.ax = 'x';
dxor.box = { x0: -8.1, x1: -7.9, z0: ZC - 0.8, z1: ZC + 0.8 };

// ---- Habitación de los stems (x 4..16, z -46.1..-36.1) ----
const stems = (function () {
var OX = 20, OZ = ZC, touch = TOUCH;
const roomHeight = 4.2;
const leftWall = -11.83;
const rightWall = 12;
// Esta capa conserva las proyecciones y la puerta durante el fundido.
const soundLayer = 1;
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
  return {d:d,mesh:mesh,mat:mat,disc:disc,light:light,on:false,k:0,h:0,e:0,raw:0,rms:0};
});

/* ---------- Cuadro: aparece en la pared al activar los 4 stems ---------- */
var painting=(function(){
  var g=new THREE.Group();g.visible=false;annex.add(g);
  g.position.set(OX+12,0,OZ);g.rotation.y=-Math.PI/2;   // luz del cuadro frente a la puerta de salida (el cuadro en sí es la hoja de esa puerta: ver junto a dkey)
  var tex=new THREE.TextureLoader().load(recursosAntesDeEscena["sala-stems-1"]);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=touch?4:8;
  var cy=1.4;
  var glow=new THREE.PointLight(0x9fd8d0,0,10);glow.position.set(0,cy,2.4);g.add(glow);
  glow.layers.enable(soundLayer);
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

/* ---------- Proyecciones de la sala ---------- */
const pulseCount = 10;
const pulses = Array.from({length:pulseCount}, () => new THREE.Vector4(0,0,1,0));
const accents = Array.from({length:pulseCount}, () => new THREE.Vector4());
const pulseTimes = Array.from({length:pulseCount}, () => ({start:-Infinity, life:1}));
let pulseIndex = 0;
let lastVisualTime;
const drumOrigin = 12 + (DEF[0].p[0] - OX);
const bassOrigin = 78 - (DEF[1].p[1] - OZ);
const voiceZ = DEF[3].p[1] - OZ;
const voiceStart = 1.25;
const voiceRise = roomHeight - voiceStart;
const voiceAcross = rightWall - leftWall;
const voiceDistance = voiceRise + voiceAcross + roomHeight - .65;
const drum = {envelope:0, quiet:0, waiting:true, last:-Infinity};
const bass = {level:0, rise:0, retreat:0, releaseLevel:0, releaseRise:0};
const voice = {length:0, opacity:0, energy:0, phase:0, last:-Infinity};
let fadeProgress = 0;
let otherPeak = .04;
let otherEnvelope = 0;
let otherBaseline = 0;
let lastOther = -Infinity;

const roomUniforms = {
  uT:{value:0}, uRoom:{value:0}, uK:{value:new THREE.Vector4()},
  uDrum:{value:new THREE.Vector2()}, uBass:{value:new THREE.Vector4()},
  uVoice:{value:new THREE.Vector4()}, uOther:{value:0},
  uPa:{value:pulses}, uPb:{value:accents}
};
const roomVertex = `
uniform vec3 uWallMap;
uniform vec3 uVoiceMap;
uniform vec3 uRoomOrigin;
uniform float uVoiceZ;
uniform float uSurface;
varying vec2 vWall;
varying vec2 vRibbon;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.);
  // El anexo está elevado y girado 180 grados respecto de la escena.
  vec3 local = vec3(-world.x, world.y, -world.z) - uRoomOrigin;
  vWall = vec2(dot(uWallMap, vec3(1., local.xz)), uSurface > 1.5 ? local.z + 10. : local.y);
  vRibbon = vec2(dot(uVoiceMap, vec3(1., local.xy)), local.z - uVoiceZ);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;
const roomFragment = `
uniform float uT, uRoom, uSurface, uOther;
uniform vec4 uK, uBass;
uniform vec4 uVoice;
uniform vec2 uDrum;
uniform vec4 uPa[${pulseCount}], uPb[${pulseCount}];
varying vec2 vWall;
varying vec2 vRibbon;
const vec3 RED = vec3(1., .353, .373);
const vec3 VIOLET = vec3(.663, .545, 1.);
const vec3 GOLD = vec3(1., .725, .22);
const vec3 CYAN = vec3(.239, .851, .922);

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noiseAt(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
             mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float wallNoise(vec2 p, float scale) {
  vec2 q = p * scale;
  float period = 44. * scale, amp = .5, result = 0.;
  for (int i = 0; i < 3; i++) {
    result += amp * mix(noiseAt(q), noiseAt(q - vec2(period, 0.)), q.x / period);
    q *= 2.;
    period *= 2.;
    amp *= .5;
    q.y += 7.3;
  }
  return result;
}
float wallDistance(float from, float to, float period) {
  return mod(from - to + period * .5, period) - period * .5;
}
float ribbon() {
  float along = vRibbon.x;
  if (uSurface < .5 || uVoice.x < .01 || uVoice.y < .005 ||
      along < 0. || along > uVoice.x + .3) return 0.;
  float phase = uVoice.w;
  float sweep = smoothstep(0., 3.5, along);
  float center = sweep * (-3. + 4.8 * sin(phase * .57 - along * .16)
                        + 1.45 * sin(along * .54 - phase * 1.3));
  if (uSurface > 2.5) center = -6. - center;
  center += (.16 + .65 * uVoice.z) * sin(along * 1.7 - phase * 4.);
  float width = .065 + .14 * uVoice.z;
  float d = abs(vRibbon.y - center);
  float head = 1. - smoothstep(uVoice.x - .22, uVoice.x + .22, along);
  float trail = fract(phase * .68 - along / 11.);
  float ink = smoothstep(0., .05, trail) * (1. - smoothstep(.12, .65, trail));
  return (1. - smoothstep(width * .45, width, d) + .52 * exp(-d * 5.5))
         * head * smoothstep(0., .4, along) * uVoice.y * ink;
}

void main() {
  float vocal = ribbon();
  vec3 col = CYAN * vocal;
  bool overhead = uSurface > 1.5;
  float u = vWall.x, y = vWall.y;
  float drumLight = 0., drumBend = 0., otherHit = 0.;
  if (uK.x > .005 && uDrum.y > .005) {
    float outline = abs(abs(wallDistance(u, uDrum.x, 88.)) + abs(y - 1.7) - 1.55);
    drumLight += (1. - smoothstep(.024, .085, outline)) * .15 * uDrum.y;
  }
  for (int i = 0; i < ${pulseCount}; i++) {
    vec4 a = uPa[i], b = uPb[i];
    if (a.z >= 1.) continue;

    if (a.w < .5 && uK.x > .005) {
      // En el techo el golpe nace sobre el cubo, incluso con un ataque suave.
      vec2 d = vec2(wallDistance(u, a.x, 88.), y - (overhead ? ${(DEF[0].p[1]-OZ+10).toFixed(2)} : a.y));
      float distance = length(d * vec2(1., 1.35));
      float front = mix(.1, b.z, 1. - pow(1. - a.z, 1.6));
      if (abs(distance - front) < 1.65) {
        float wave = 1. - smoothstep(.11, .52 + .86 * b.x, abs(distance - front));
        drumBend += wave * (1. - a.z) * b.x;
        vec2 tile = vec2(d.x + d.y, d.x - d.y) / .62;
        vec2 diamond = abs(fract(tile + .5) - .5);
        float fill = 1. - smoothstep(.38, .49, max(diamond.x, diamond.y));
        drumLight += wave * fill * (.3 + b.x) * (1. - a.z);
      }
      if (b.y > .5) {
        float size = mix(.45, 2.6, smoothstep(0., .5, a.z));
        float edge = abs(abs(d.x) + abs(d.y) - size);
        drumLight += (1. - smoothstep(.03, .12, edge)) * pow(1. - a.z, 2.) * 1.35;
      }
    } else if (a.w > .5 && uK.z > .005) {
      // Ataque de púa o tecla: tres incisiones se abren a lo largo de la cuerda.
      float along = wallDistance(u, a.x, 44.);
      float height = overhead ? y * .21 : y;
      float across = height - a.y - along * .085;
      float spread = .055 + .24 * a.z;
      float stroke = min(abs(across), abs(abs(across) - spread));
      float tip = (1. - pow(1. - a.z, 3.)) * b.z;
      float segment = smoothstep(-.16, .03, along) * (1. - smoothstep(tip, tip + .18, along));
      otherHit += (1. - smoothstep(.014,.055,stroke)) * segment * (1. - a.z) * b.x;
    }
  }
  col += RED * drumLight * uK.x;

  if (uK.y > .005) {
    float level = uBass.x, rise = uBass.y, retreat = uBass.z;
    float horizontal = wallDistance(u, uBass.w, 88.);
    float gather = 1. - smoothstep(0., mix(45., .32, retreat), abs(horizontal));
    float height = mix(.42 + rise * (2.6 + .95 * level), .14, retreat);
    // La misma marea entra al techo desde el lado del octaedro.
    float bassDepth = overhead ? (20. - y) * .17 : y;
    float reach = 1. - smoothstep(height * .26, height + .18, bassDepth);
    float bend = min(drumBend, 1.) * uK.x * (1. - retreat);
    float sampleU = mod(u + uT * .42 + bend * .85, 44.);
    float n = wallNoise(vec2(sampleU, (bassDepth + bend * .45) / max(.32, height)), .32);
    float threshold = .64 - level * .23;
    float fill = smoothstep(threshold, threshold + .085, n);
    float rim = 1. - smoothstep(0., .047, abs(n - threshold - .06));
    float crestHeight = height * (.7 + .15 * sin(sampleU * .58 + bend) + .13 * (n - .5));
    float edge = abs(bassDepth - crestHeight);
    float crest = 1. - smoothstep(.07, .24 + .12 * level, edge);
    float bassInk = ((fill * .7 + rim * 1.1) * reach + crest * 1.85)
                    * mix(1., gather, retreat) * sqrt(level) * uK.y;
    col += vec3(.79,.32,1.) * bassInk;
  }

  if (uK.z > .005) {
    float height = overhead ? y * .21 : y;
    float lane = height - .085 * u + .05 * uOther * sin(u * 2. - uT * 9.);
    float wire = abs(fract(lane * 1.6) - .5);
    float line = 1. - smoothstep(.012, .045 + .022 * uOther, wire);
    float dash = abs(fract(u / 5.5 + floor(lane * 1.6) * .37) - .5);
    float sustain = 1. - smoothstep(.06 + .35 * uOther, .12 + .35 * uOther, dash);
    float spaceForVoice = 1. - .92 * smoothstep(.035, .32, vocal);
    col += GOLD * (line * sustain * uOther + otherHit) * spaceForVoice * uK.z;
  }
  gl_FragColor = vec4(1. - exp(-col * .85), uRoom);
}`;

const projections = [];
const roomOrigin = new THREE.Vector3(OX, LAND_Y, -OZ);
function projection(w,h,x,y,z,ry,map,surface=0,route=[0,0,0]) {
  const material = new THREE.ShaderMaterial({
    uniforms:{...roomUniforms, uWallMap:{value:new THREE.Vector3(...map)},
      uVoiceMap:{value:new THREE.Vector3(...route)}, uVoiceZ:{value:voiceZ},
      uSurface:{value:surface}, uRoomOrigin:{value:roomOrigin}},
    vertexShader:roomVertex, fragmentShader:roomFragment,
    transparent:true, blending:THREE.AdditiveBlending, depthWrite:false
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  mesh.position.set(OX+x,y,OZ+z);
  mesh.rotation.set(surface === 3 ? -Math.PI/2 : surface === 2 ? Math.PI/2 : 0,ry,0);
  mesh.translateZ(.012);
  mesh.renderOrder = 5;
  mesh.layers.set(soundLayer);
  mesh.userData.noCull = true;
  mesh.visible = false;
  annex.add(mesh);
  projections.push(mesh);
  return mesh;
}

// Perímetro continuo de 88 m. Las dos paredes laterales conservan los huecos de las puertas.
projection(24,roomHeight,0,2.1,-10,0,[12,1,0]);
projection(24,roomHeight,0,2.1,10,Math.PI,[56,-1,0]);
for (const [x, rotation, map, route] of [
  [rightWall,-Math.PI/2,[34,0,1],[-voiceStart,0,1]],
  [leftWall,Math.PI/2,[78,0,-1],[voiceRise+voiceAcross+roomHeight,0,-1]]
]) {
  projection(9.2,roomHeight,x,2.1,-5.4,rotation,map,1,route);
  projection(9.2,roomHeight,x,2.1,5.4,rotation,map,1,route);
  projection(1.6,1.8,x,3.3,0,rotation,map,1,route);
}
const ceiling = projection(24,20,0,roomHeight,0,0,[12,1,0],2,[voiceRise+rightWall,-1,0]);
const floorProjection = projection(24,20,0,.012,0,0,[12,1,0],3,[voiceRise+rightWall,-1,0]);

// Al apagar el bajo, el último rastro conecta la pared con el octaedro.
const bassZ = DEF[1].p[1];
const bassReturnPath = new THREE.QuadraticBezierCurve3(
  new THREE.Vector3(OX+leftWall+.04,.14,bassZ),
  new THREE.Vector3(OX+leftWall+2,.12,bassZ),
  new THREE.Vector3(DEF[1].p[0],1.8,bassZ)
);
const bassReturn = new THREE.Mesh(new THREE.TubeGeometry(bassReturnPath,24,.065,6,false),
  new THREE.ShaderMaterial({
    uniforms:{uTravel:{value:0},uStrength:{value:0}},
    vertexShader:`varying float vAlong;
      void main(){vAlong=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTravel,uStrength;varying float vAlong;
      void main(){
        float trail=smoothstep(uTravel-.4,uTravel-.12,vAlong)*(1.-smoothstep(uTravel-.04,uTravel+.025,vAlong));
        gl_FragColor=vec4(.663,.545,1.,trail*uStrength);
      }`,
    transparent:true, blending:THREE.AdditiveBlending, depthWrite:false
  })
);
bassReturn.visible = false;
bassReturn.layers.set(soundLayer);
bassReturn.userData.noCull = true;
annex.add(bassReturn);

function approach(value, target, dt, seconds) {
  return value + (target - value) * (1 - Math.exp(-dt / seconds));
}
function pulse(t, life, x, y, type, strength, accent, radius, phase=0) {
  pulses[pulseIndex].set(x,y,0,type);
  accents[pulseIndex].set(strength,accent,radius,phase);
  pulseTimes[pulseIndex].start = t;
  pulseTimes[pulseIndex].life = life;
  pulseIndex = (pulseIndex + 1) % pulseCount;
}
function updateDrums(t, dt, item) {
  if (!item.on) {
    drum.envelope = drum.quiet = 0;
    drum.waiting = true;
    drum.last = -Infinity;
    return;
  }
  const level = clamp(item.rms / .14,0,1);
  drum.quiet = item.rms < .006 ? drum.quiet + dt : 0;
  if (drum.quiet > .8) drum.waiting = true;
  if (level > drum.envelope * 1.18 + .055 && t - drum.last >= .13) {
    const strong = clamp((level - .07) / .72,0,1);
    const radius = .95 + 12 * strong * strong;
    pulse(t,.43 + strong*.54,drumOrigin,1.7,0,.24+.76*strong,Number(drum.waiting),radius);
    drum.last = t;
    drum.waiting = false;
  }
  drum.envelope = approach(drum.envelope,level,dt,.085);
}
function updateBass(dt, item) {
  if (item.on) {
    const target = clamp((item.rms - .004) / .047,0,1);
    bass.level = approach(bass.level,target,dt,target > bass.level ? .055 : .24);
    const hold = clamp((item.rms - .008) / .016,0,1);
    bass.rise = approach(bass.rise,hold,dt,hold > bass.rise ? .65 : .43);
    bass.retreat = 0;
  } else {
    bass.retreat = Math.min(1,bass.retreat+dt/.72);
    bass.level = bass.releaseLevel * (1 - bass.retreat);
    bass.rise = bass.releaseRise * (1 - bass.retreat);
  }
}
function updateVoice(t, dt, item) {
  const syllable = item.on && item.rms > .009;
  if (syllable) voice.last = t;
  const phrase = item.on && t - voice.last < .24;
  voice.energy = approach(voice.energy,clamp(item.rms/.065,0,1),dt,.085);
  if (phrase) voice.phase += dt * (.9 + 3.1 * voice.energy);
  const step = phrase ? (10 + 5*voice.energy)*dt : -(item.on ? 18 : 47)*dt;
  voice.length = clamp(voice.length+step,0,voiceDistance);
  const targetOpacity = phrase ? .62 + voice.energy*.38 : 0;
  voice.opacity = approach(voice.opacity,targetOpacity,dt,
    phrase ? .08 : item.on ? .45 : Math.max(.12,voice.length/53));
}
function wallFx(t,inK) {
  const dt = clamp(t - (lastVisualTime ?? t),0,.1);
  lastVisualTime = t;
  const inside = -player.x > 7.9 && -player.x < 32.15 && Math.abs(player.z-OZ) < 10.2;
  const fadeTarget = inside && items.every(item => item.on) ? 1 : 0;
  fadeProgress += clamp(fadeTarget - fadeProgress, -dt / 1.8, dt / 3.2);
  const [drums,low,other,vocals] = items;
  updateDrums(t,dt,drums);
  updateBass(dt,low);
  updateVoice(t,dt,vocals);

  otherPeak = Math.max(otherPeak*Math.exp(-dt*.12),other.raw,.04);
  const otherLevel = other.raw/otherPeak;
  otherEnvelope = approach(otherEnvelope,otherLevel,dt,otherLevel>otherEnvelope?.055:.16);
  otherBaseline = approach(otherBaseline,otherLevel,dt,.29);
  if (other.on && otherLevel > otherBaseline*1.3+.1 && otherLevel > .45 && t-lastOther > .3) {
    pulse(t,1.15,Math.random()*22,.6+Math.random()*2.8,1,otherLevel,0,2+5*otherLevel);
    lastOther = t;
  }
  pulses.forEach((shape,i) => {
    const {start,life} = pulseTimes[i];
    shape.z = clamp((t-start)/life,0,1);
  });
  roomUniforms.uT.value = t;
  roomUniforms.uRoom.value = inK;
  const bassVis = low.on ? low.k : 1 - bass.retreat;
  roomUniforms.uK.value.set(drums.k,bassVis,other.k,vocals.k);
  roomUniforms.uDrum.value.set(drumOrigin,Number(drum.waiting));
  roomUniforms.uBass.value.set(bass.level,bass.rise,bass.retreat,bassOrigin);
  roomUniforms.uVoice.value.set(voice.length,voice.opacity,voice.energy,voice.phase);
  roomUniforms.uOther.value = otherEnvelope;
  const lit = inK > .005 && (drums.k+bass.level+other.k+voice.opacity) > .02;
  projections.forEach(mesh => { mesh.visible = lit; });
  ceiling.visible = lit && (drums.k + bass.level + other.k > .02 ||
    (voice.length + .22 > voiceRise && voice.opacity > .005));
  floorProjection.visible = ceiling.visible;
  bassReturn.visible = inK > .005 && !low.on && bass.retreat > .28 && bass.retreat < 1 && bass.releaseLevel > .02;
  bassReturn.material.uniforms.uTravel.value = (bass.retreat-.28)*1.8;
  bassReturn.material.uniforms.uStrength.value = inK*bass.releaseLevel*Math.min(1,(1-bass.retreat)*5);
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
    var an=ctx.createAnalyser();an.fftSize=512;an.smoothingTimeConstant=.45;
    s.connect(g);g.connect(an);an.connect(master);s.start(t0);
    return {gain:g,an:an,data:new Uint8Array(an.frequencyBinCount),wave:new Float32Array(an.fftSize)};
  });
}
function toggle(i){
  const it = items[i];
  if(!it||!stemsReady)return;
  if(i===1&&it.on){bass.releaseLevel=bass.level;bass.releaseRise=bass.rise;}
  if(i===vocalIndex&&it.on)voice.last=-Infinity;
  if(silent){it.on=!it.on;return}   // sin audio: solo cambia el estado
  if(!audioOn){startAll();audioOn=true}
  if(ctx.state!=='running')ctx.resume();
  it.on=!it.on;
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
function readStem(item, i, t) {
  item.raw = item.rms = 0;
  if (!item.on) return;
  if (silent) {
    // Conserva frases, acentos y pausas incluso cuando no se cargan los audios.
    const beat = t % .48;
    const phrase = t % 6;
    const drumHit = t % 4 < 3 ? Math.exp(-beat*32) * (.055 + .1*(1+Math.cos(t*3.3))*.5) : 0;
    const simulated = [drumHit,.026+.023*Math.sin(t*3.1),.04+.018*Math.sin(t*3.8),
      phrase < 3.1 ? .035+.026*Math.sin(t*13) : phrase > 4.5 && phrase < 4.7 ? .035 : 0];
    item.rms = simulated[i];
    item.raw = Math.min(.45,item.rms*4);
  } else if (audioOn && nodes[i]) {
    const {an,data,wave} = nodes[i];
    an.getByteFrequencyData(data);
    an.getFloatTimeDomainData(wave);
    let spectrum = 0, power = 0;
    for (const bin of data) spectrum += bin;
    for (const sample of wave) power += sample*sample;
    item.raw = spectrum / (data.length*255);
    item.rms = Math.sqrt(power/wave.length);
  }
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
    readStem(it,i,t);
    it.e+=(it.raw-it.e)*.25;it.k+=((it.on?1:0)-it.k)*.12;it.h+=((aim===i?1:0)-it.h)*.15;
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
  fadeProgress = voice.phase = 0;
  drum.envelope = drum.quiet = 0;
  drum.waiting = true;
  drum.last = -Infinity;
  bass.level = bass.rise = bass.releaseLevel = bass.releaseRise = 0;
  bass.retreat = 1;
  voice.length = voice.opacity = voice.energy = 0;
  voice.last = lastOther = -Infinity;
  otherPeak = .04;
  otherEnvelope = otherBaseline = 0;
  pulseTimes.forEach(p => { p.start = -Infinity; });
  projections.forEach(mesh => { mesh.visible = false; });
  bassReturn.visible = false;
  items.forEach(function(it,i){
    it.k = it.e = it.raw = it.rms = 0;
    if(!it.on)return;it.on=false;
    if(ctx&&nodes&&nodes[i]){var gp=nodes[i].gain.gain,now=ctx.currentTime;gp.cancelScheduledValues(now);gp.setValueAtTime(gp.value,now);gp.linearRampToValueAtTime(0,now+.06)}
  });
}
return {update:update,nearest:nearest,toggle:toggle,reset:reset,pick:pick,prompt:prompt,done:function(){return painting.isDone()},painting:painting,isOn:function(i){return !!(items[i]&&items[i].on)},vocals,
  soundLayer, darkness:() => fadeProgress * fadeProgress * (3 - 2 * fadeProgress)};
})();

