const scene = new THREE.Scene();
const NIGHT_HORIZON = 0x1b2744;   // horizonte nocturno: también es el color de la niebla del exterior
scene.background = new THREE.Color(NIGHT_HORIZON);
scene.fog = new THREE.Fog(scene.background, 15, 55);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.15, 320);   // lejos suficiente para ver las capas del horizonte
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: false, powerPreference: 'high-performance' });
const PR_MAX = Math.min(devicePixelRatio, TOUCH ? 1.5 : 2), PR_MIN = TOUCH ? 0.6 : 0.8;
let pr = TOUCH ? Math.min(PR_MAX, 1.25) : PR_MAX;   // resolución adaptativa: baja si hay lag, sube si sobra
renderer.setPixelRatio(pr);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.setSize(innerWidth, innerHeight);
document.body.prepend(renderer.domElement);
const canvas = renderer.domElement;

// Luces
const baseHemi = dark ? 0.35 : 0.8, baseSun = dark ? 0.3 : 0.6;
const hemi = new THREE.HemisphereLight(0xffffff, 0x556655, baseHemi); scene.add(hemi);
let mix = 0;
const sun = new THREE.DirectionalLight(0xffffff, dark ? 0.3 : 0.6);
sun.position.set(6, 10, 8); scene.add(sun);
const lamp = new THREE.PointLight(0x7a6cff, 1.1, 16);   // luz azul-púrpura del reloj de arena (sala 1)
lamp.position.set(0, 1.8, -10); scene.add(lamp);

// Suelo
const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: 0x35663a, roughness: 1 }));   // pasto: suelo verde que cubre todo lo visible
ground.rotation.x = -Math.PI / 2; ground.position.z = -44; scene.add(ground);
const grid = new THREE.GridHelper(200, 100, 0x000000, 0x000000);
grid.material.opacity = 0.08; grid.material.transparent = true; grid.position.z = -44;   // sin cuadrícula (no se añade a la escena)

// ---- Pasto en el exterior: el jugador solo puede moverse hasta donde termina (GR_X, GR_Z0, GR_Z1) ----
const GR_X = 22, GR_Z0 = -24, GR_Z1 = 46;   // el pasto cubre x ∈ [-22, 22], z ∈ [-24, 46]; el jugador empieza en z = 40
// (el pasto es solo el color verde del suelo; sin hojas)

// ---- Senda de tierra desde el borde del pasto hasta la base de la pirámide (z = 4,65), donde se detiene ----
{
  const PW = 2.2, PZ0 = 4.65, PZ1 = GR_Z1, TW = 256, TH = 1024;
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; const g = c.getContext('2d');
  for (let y = 0; y < TH; y += 2) {   // borde irregular a ambos lados
    const l = 14 + Math.random() * 10 + 6 * Math.sin(y * 0.02), r = 14 + Math.random() * 10 + 6 * Math.sin(y * 0.017 + 2);
    g.fillStyle = 'hsl(36,' + (22 + Math.random() * 6) + '%,' + (50 + Math.random() * 5) + '%)'; g.fillRect(l, y, TW - l - r, 2);
  }
  for (let i = 0; i < 5000; i++) {   // grava y granos
    const x = 24 + Math.random() * (TW - 48), y = Math.random() * TH, s = 1 + Math.random() * 3;
    g.fillStyle = Math.random() < 0.5 ? 'rgba(235,220,190,' + (0.15 + Math.random() * 0.25) + ')' : 'rgba(70,52,34,' + (0.15 + Math.random() * 0.3) + ')'; g.fillRect(x, y, s, s);
  }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, (PZ1 - PZ0) / (TH / TW * PW));
  tex.encoding = THREE.sRGBEncoding; tex.anisotropy = TOUCH ? 4 : 8;
  const path = new THREE.Mesh(new THREE.PlaneGeometry(PW, PZ1 - PZ0), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.015, (PZ0 + PZ1) / 2); path.renderOrder = 1; scene.add(path);
}

// ---- Cielo nocturno (exterior): cúpula con degradado, estrellas titilantes y luna; sigue a la cámara ----
const NIGHT_HEMI = 0.42, NIGHT_SUN = 0.5;   // luz de luna sobre el exterior (el interior conserva su iluminación)
const NC = { hemiSky: new THREE.Color(0x8296e0), hemiGround: new THREE.Color(0x141c2a), sun: new THREE.Color(0xa8bcff) };
const MOON_DIR = new THREE.Vector3(Math.sin(0.5) * Math.cos(0.42), Math.sin(0.42), -Math.cos(0.5) * Math.cos(0.42)).normalize();   // arriba a la derecha de la pirámide, vista desde la entrada
const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false,
  uniforms: { uTime: { value: 0 }, uMoon: { value: MOON_DIR }, uHor: { value: new THREE.Color(NIGHT_HORIZON) } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: [
    'varying vec3 vD; uniform float uTime; uniform vec3 uMoon, uHor;',
    'float h13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }',
    'vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .103, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }',
    'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);',
    '  return mix(mix(h13(vec3(i, 1.)), h13(vec3(i + vec2(1., 0.), 1.)), f.x), mix(h13(vec3(i + vec2(0., 1.), 1.)), h13(vec3(i + 1., 1.)), f.x), f.y); }',
    'float stars(vec3 d, float sc, float thr, float sz){',
    '  vec3 p = d * sc, ip = floor(p), q = fract(p) - .5; float h = h13(ip); if (h < thr) return 0.;',
    '  float s = smoothstep(sz, 0., length(q - (h33(ip) - .5) * .55));',
    '  return s * (.7 + .3 * sin(uTime * (1.2 + h * 4.) + h * 60.)) * (.45 + .55 * fract(h * 91.7)); }',
    'void main(){',
    '  vec3 d = normalize(vD); float h = max(d.y, 0.);',
    '  vec3 col = mix(uHor, vec3(.035, .06, .16), smoothstep(0., .25, h));',
    '  col = mix(col, vec3(.012, .018, .06), smoothstep(.15, .9, h));',
    '  float ang = dot(d, uMoon) > 0. ? length(cross(d, uMoon)) : 2.;',
    '  float halo = .5 * exp(-ang * 14.) + .22 * exp(-ang * 4.);',
    '  if (d.y > .03) { float st = stars(d, 70., .86, .2) + .8 * stars(d, 38., .9, .24) + .6 * stars(d, 120., .93, .18);',
    '    col += vec3(.85, .9, 1.) * st * smoothstep(.03, .3, d.y) * (1. - clamp(halo * 1.6, 0., 1.)); }',
    '  col += vec3(.5, .62, .95) * halo * .55;',
    '  const float R = .045;',
    '  if (ang < R * 1.02) {',
    '    vec3 rt = normalize(cross(vec3(0., 1., 0.), uMoon)), up = cross(uMoon, rt);',
    '    vec2 uv = vec2(dot(d, rt), dot(d, up)) / R; float r2 = dot(uv, uv);',
    '    float m = .55 * vn(uv * 2.1 + 3.7) + .3 * vn(uv * 4.6 + 1.3) + .15 * vn(uv * 9. + 8.);',
    '    vec3 mc = mix(vec3(.95, .94, .88), vec3(.6, .64, .72), smoothstep(.45, .62, m) * .75) * (.8 + .2 * sqrt(max(1. - r2, 0.)));',
    '    col = mix(col, mc, 1. - smoothstep(.94, 1., sqrt(r2))); }',
    '  gl_FragColor = vec4(col, 1.);',
    '}'
  ].join('\n')
}));
sky.renderOrder = -1000; sky.frustumCulled = false; scene.add(sky);


// Salas al doble de tamaño (ancho y fondo x2): reloj de arena, vela, espiral y stems
const ZF = -94.95, ZB = -111.45, ZC = -103.2;   // espiral: pared de entrada, pared del fondo y centro (también de stems y cerradura)
const LAND_Y = 6.8;   // altura del rellano: la puerta (2,4 m) queda centrada en la pared izquierda de 16 m
// "annex" = habitaciones de los stems y de la cerradura: mismas coordenadas de antes, pero el grupo está girado 180° (apunta a -x) y elevado a LAND_Y
const annex = new THREE.Group(); annex.rotation.y = Math.PI; annex.position.set(0, LAND_Y, 2 * ZC); scene.add(annex);
const acolliders = [];   // colisiones del annex (en su sistema local)
// Construcción + colisiones (cajas en el plano XZ)
const colliders = [];
const wallMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc4 });
function addBox(w, h, d, x, y, z, mat, collide = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); scene.add(m);
  if (collide) colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  return m;
}
function addBoxA(w, h, d, x, y, z, mat, collide = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); annex.add(m);
  if (collide) acolliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  return m;
}
addBox(7.2, 3.5, 0.3, -4.4, 1.75, -16, wallMat);  // fondo izq. (con hueco de puerta)
addBox(7.2, 3.5, 0.3, 4.4, 1.75, -16, wallMat);   // fondo der.
addBox(1.6, 1.1, 0.3, 0, 2.95, -16, wallMat, false); // dintel fondo
addBox(0.3, 3.5, 16, -8, 1.75, -8, wallMat);      // izquierda
addBox(0.3, 3.5, 16, 8, 1.75, -8, wallMat);       // derecha
addBox(7.2, 3.5, 0.3, -4.4, 1.75, 0, wallMat);  // frente izq.
addBox(7.2, 3.5, 0.3, 4.4, 1.75, 0, wallMat);   // frente der.
addBox(1.6, 1.1, 0.3, 0, 2.95, 0, wallMat, false);      // dintel
addBox(16.6, 0.2, 16.6, 0, 3.6, -8, new THREE.MeshStandardMaterial({ color: 0x8a5a44 }), false); // techo
const floor = new THREE.Mesh(new THREE.PlaneGeometry(15.7, 15.7), new THREE.MeshStandardMaterial({ color: 0x6b5b4b }));
floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.01, -8); scene.add(floor);

// Acabados sala 1, materiales estándar para conservar el fundido original.
{
 const wood = new THREE.MeshStandardMaterial({color:0x493022,roughness:.92});
 const inset = new THREE.MeshStandardMaterial({color:0x573b2a,roughness:.92});
 const trim = new THREE.MeshStandardMaterial({color:0x352319,roughness:.92});
 function run(x,z,len,rot) {
  const c=Math.cos(rot), q=Math.sin(rot);
  function piece(w,h,d,px,y,pz,mat){const m=addBox(w,h,d,x+c*px+q*pz,y,z-q*px+c*pz,mat,false);m.rotation.y=rot;}
  piece(len,.65,.035,0,.325,.02,wood); piece(len,.075,.065,0,.65,.035,trim); piece(len,.12,.06,0,.06,.035,trim);
  const n=Math.ceil(len/1.25),w=len/n;
  for(let i=0;i<n;i++){const px=-len/2+w*(i+.5);piece(w-.13,.40,.025,px,.35,.046,inset);piece(.045,.48,.045,px-w/2+.04,.35,.04,trim);}
 }
 run(-7.85,-8,15.7,Math.PI/2);run(7.85,-8,15.7,-Math.PI/2);
 for(const x of [-4.325,4.325]){run(x,-.15,7.05,Math.PI);run(x,-15.85,7.05,0);}
 const cv=document.createElement('canvas');cv.width=cv.height=512;const g=cv.getContext('2d');
 g.fillStyle='#39291e';g.fillRect(0,0,512,512);
 const u=32;
 for(let j=-4;j<20;j++)for(let i=-4;i<20;i++){
  const band=((i+j)%8+8)%8;if(band!==0&&band!==4)continue;
  const h=band===0;const tone= .85+.25*((Math.sin(i*127.1+j*311.7)*43758.5453)%1+1)%1;
  g.fillStyle=`rgb(${Math.round(99*tone)},${Math.round(71*tone)},${Math.round(53*tone)})`;
  g.fillRect(i*u+1,j*u+1,(h?4:1)*u-2,(h?1:4)*u-2);
 }
 const tex=new THREE.CanvasTexture(cv);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(4,4);tex.encoding=THREE.sRGBEncoding;
 floor.material=new THREE.MeshStandardMaterial({color:0xffffff,map:tex,roughness:.95});
}

