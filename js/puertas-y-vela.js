// Puertas (bisagra en x = -0.8). dir: sentido del giro al abrir
const doors = [];
function makeDoor(z, dir, x = 0) {
  const g = new THREE.Group();
  g.position.set(x - 0.8, 0, z);
  const s = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 0.12), new THREE.MeshStandardMaterial({ color: 0x7a4a2a }));
  s.position.set(0.8, 1.2, 0); g.add(s);
  const kn = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 }));
  kn.position.set(1.4, 1.1, 0.09); g.add(kn);
  const kn2 = kn.clone(); kn2.position.z = -0.09; g.add(kn2);
  scene.add(g);
  const d = { g, z, dir, t: 0, target: 0, cx: x, cz: z, ax: 'z', base: 0, box: { x0: x - 0.8, x1: x + 0.8, z0: z - 0.1, z1: z + 0.1 } };
  doors.push(d); return d;
}
function addDoorNumber(door, number) {
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 256;
  plaqueCanvas.height = 128;
  const ctx = plaqueCanvas.getContext('2d');
  ctx.fillStyle = '#96764b';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#594326';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#241a12';
  ctx.font = 'bold 76px Georgia';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(number, 128, 66);
  const texture = new THREE.CanvasTexture(plaqueCanvas);
  texture.encoding = THREE.sRGBEncoding;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.65 });
  for (const face of [-1, 1]) {
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.15), material);
    plaque.position.set(0.8, 2.13, face * 0.106);
    if (face < 0) plaque.rotation.y = Math.PI;
    door.g.add(plaque);
  }
}

function decorateCorridorDoor(door, number, side = 1) {
  const walnut = new THREE.MeshStandardMaterial({ color: 0x493022, roughness: 0.82 });
  const inset = new THREE.MeshStandardMaterial({ color: 0x382419, roughness: 0.88 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x765039, roughness: 0.72 });
  door.g.children[0].material = walnut;
  function box(parent, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
  }
  for (const face of [-1, 1]) {
    for (const y of [0.43, 1.16, 1.91]) {
      box(door.g, 1.18, 0.58, 0.018, 0.8, y, face * 0.069, inset);
      for (const x of [0.20, 1.40]) box(door.g, 0.045, 0.65, 0.035, x, y, face * 0.081, trim);
      for (const edgeY of [y - 0.31, y + 0.31]) box(door.g, 1.24, 0.045, 0.035, 0.8, edgeY, face * 0.081, trim);
    }
  }
  addDoorNumber(door, number);
  const frame = new THREE.Group();
  frame.position.set(door.cx, door.g.position.y, door.cz);
  if (door.ax === 'x') {
    frame.position.x -= side * 0.12;
    frame.rotation.y = Math.PI / 2;
  } else {
    frame.position.z += side * 0.12;
  }
  frame.userData.roomMask = door.vm === undefined ? (1 << 3) | (1 << 4) : door.vm;
  for (const x of [-0.77, 0.77]) {
    box(frame, 0.06, 2.44, 0.08, x, 1.22, 0, walnut);
    box(frame, 0.025, 2.44, 0.10, x, 1.22, 0, trim);
  }
  box(frame, 1.60, 0.10, 0.10, 0, 2.45, 0, walnut);
  box(frame, 1.60, 0.045, 0.13, 0, 2.52, 0, trim);
  scene.add(frame);
}

makeDoor(0, -1);    // entrada (abre hacia afuera)
makeDoor(-16, 1);    // puerta detrás de la pirámide (abre hacia la sala 2)

// Sala 2: pequeña cámara con una vela en el centro
// Los materiales de la sala 2 solo reciben la luz de la vela (no la de las otras salas), así que desde la sala 1 se ve a oscuras: solo la base y la vela (amb = brillo propio mínimo)
const rippleT = { value: 0 };   // reloj (s) para las ondas del mosaico
const candleLP = { value: new THREE.Vector3(0, 1.2, -24) }, candleR = { value: 9 };   // posición y alcance de la luz de la vela (la vela viaja)
const r2Mats = [];
// Sombras de la vela: oclusores cilíndricos verticales (x, z, radio, alto). Se calculan en el shader (rayo fragmento -> vela), sin mapas de sombra.
const candleOcc = { value: [0, 0, 0, 0, 0].map(() => new THREE.Vector4(0, 0, 0, 0)) };
// Antorchas de la sala oscura (4) + candelabro de techo (la 5ª luz): 5 luces (xyz = posición, w = intensidad 0..) que suman luz naranja a todo lo de la sala (solo entre z = -32,0 y -48,2: incluye la cara interior de la pared de entrada, z = -32,15). Se actualizan en el sitio (los materiales reflejados comparten los Vector4).
const TORCH_U = { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, 0, 0, 0)) };
const TORCH_DECL = 'uniform vec4 uTq[5]; vec3 torchL(vec3 p, vec3 n){ vec3 s = vec3(0.); if (p.z < -32.0 && p.z > -48.2) { for (int i = 0; i < 5; i++) { vec4 q = uTq[i]; if (q.w > 0.) { vec3 L = q.xyz - p; float d = length(L); float a = clamp(1. - d/22., 0., 1.); s += vec3(1., .5, .18) * q.w * a * a * (.35 + .65*max(dot(n, L/d), 0.)); } } } return s; } ';
function candleOnly(hex, amb, receiveCandleShadow = true) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(hex) }, uI: { value: 0 }, uA: { value: amb || 0 }, uP: candleLP, uR: candleR, uO: receiveCandleShadow ? candleOcc : { value: [0, 0, 0, 0, 0].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uTq: TORCH_U },
    vertexShader: 'varying vec3 vP; varying vec3 vN; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: TORCH_DECL + 'uniform vec3 uC; uniform float uI; uniform float uA; uniform vec3 uP; uniform float uR; uniform vec4 uO[5]; varying vec3 vP; varying vec3 vN; void main(){ vec3 L = uP - vP; float d = length(L); float att = clamp(1. - d/uR, 0., 1.); float df = max(dot(normalize(vN), L/d), 0.); float sh = 1.; vec2 dd = uP.xz - vP.xz; float qa = dot(dd,dd); for (int i = 0; i < 5; i++) { vec4 o = uO[i]; if (o.z > 0. && qa > 1e-6) { vec2 pp = vP.xz - o.xy; float lo = .04/max(d,.04), hi = 1.; float dy = uP.y-vP.y; if (dy > .0001) hi = min(hi,(o.w-vP.y)/dy); else if (dy < -.0001) lo = max(lo,(o.w-vP.y)/dy); else if (vP.y > o.w) hi = -1.; if (hi > lo) { float t = clamp(-dot(pp,dd)/qa,lo,hi); float dist = length(pp+t*dd); float pen = .055 + .12*t*d; float shade = 1.-smoothstep(max(0.,o.z-pen),o.z+pen,dist); sh *= 1.-.68*shade; } } } vec3 c = uC*(uA + vec3(1.,.63,.25)*uI*att*(0.3+0.7*df)*sh) + uC*torchL(vP, normalize(vN)); gl_FragColor = linearToOutputTexel(vec4(c,1.)); }'
  });
  r2Mats.push(m); return m;
}
const wall2 = candleOnly(0xe8dcc4);
addBox(0.3, 3.6925, 16, -8, 1.84625, -24, wall2);
addBox(0.3, 3.6925, 16, 8, 1.84625, -24, wall2);
addBox(7.2, 3.6925, 0.3, -4.4, 1.84625, -32, wall2);  // fondo sala 2 (con hueco de puerta)
addBox(7.2, 3.6925, 0.3, 4.4, 1.84625, -32, wall2);
addBox(1.6, 1.2925, 0.3, 0, 3.04625, -32, wall2, false);
addBox(16.6, 0.1925, 0.3, 0, 3.59625, -16, wall2, false);
addBox(16.6, 0.2, 15.7, 0, 3.7925, -24.15, candleOnly(0x3a2a26), false);   // techo de la sala 2: de z = -16,3 a -32,0; topa con los techos vecinos sin solaparse (antes se superponía con ambos y parpadeaba en el borde de la pared de entrada)
// Acabados de la sala de la vela: todos usan la iluminación original.
const parquetMat = candleOnly(0x634735);
parquetMat.fragmentShader = parquetMat.fragmentShader.replace('vec3 c = uC*', `
  vec2 q = vP.xz / .22;
  vec2 cell = floor(q); vec2 f = fract(q);
  float band = mod(cell.x + cell.y, 8.);
  bool horizontal = band < 4.;
  vec2 board = horizontal ? vec2(floor((cell.x-band)/4.),cell.y) : vec2(cell.x,floor((cell.y-(band-4.))/4.));
  float seam = horizontal ? min(min(f.y,1.-f.y), min((band+f.x)/4.,1.-(band+f.x)/4.)*4.) : min(min(f.x,1.-f.x),min((band-4.+f.y)/4.,1.-(band-4.+f.y)/4.)*4.);
  float tone = .83 + .28*fract(sin(dot(board,vec2(12.9898,78.233)))*43758.5453);
  tone *= mix(.62,1.,smoothstep(0.,.035,seam));
  vec3 c = tone*uC*`);
const floor2 = new THREE.Mesh(new THREE.PlaneGeometry(15.7, 15.7), parquetMat);
floor2.rotation.x = -Math.PI / 2; floor2.position.set(0, 0.01, -24); scene.add(floor2);
{
  const wood = candleOnly(0x493022), inset = candleOnly(0x573b2a), trim = candleOnly(0x352319);
  function panelRun(x,z,len,rot) {
    const g = new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot;
    function piece(w,h,d,x,y,z,mat) { const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); g.add(m); }
    piece(len,.65,.035,0,.325,.02,wood);
    piece(len,.075,.065,0,.65,.035,trim);
    piece(len,.12,.06,0,.06,.035,trim);
    const n=Math.ceil(len/1.25), w=len/n;
    for(let i=0;i<n;i++) { const x=-len/2+w*(i+.5); piece(w-.13,.40,.025,x,.35,.046,inset); piece(.045,.48,.045,x-w/2+.04,.35,.04,trim); }
    scene.add(g);
  }
  panelRun(-7.85,-24,15.7,Math.PI/2); panelRun(7.85,-24,15.7,-Math.PI/2);
  for(const x of [-4.325,4.325]) { panelRun(x,-16.15,7.05,Math.PI); panelRun(x,-31.85,7.05,0); }
}

// ---- Sala 2: fragmentos de la letra, escritos en las paredes: solo aparecen al acercar la vela ----
const LYRICS_R2 = [
  'Vislumbre tu rostro',
  'Me encontraste justo antes de...',
  '¿Cuanto mas tendré que arder?',
  'Y sin saber vuelvo a prever lo que vendrá'
];
const lyricFramesR2 = [];
{
  // Los dos cuadros nuevos miran hacia la sala, a ambos lados de la salida.
  const POS = [
    [-7.84, 2.19, -24, Math.PI / 2],
    [7.84, 2.19, -24, -Math.PI / 2],
    [-4.325, 2.19, -31.84, 0],
    [4.325, 2.19, -31.84, 0]
  ];
  const TEXT_LINES = [
    ['Vislumbre', 'tu rostro'],
    ['Me encontraste', 'justo antes de...'],
    ['¿Cuanto mas', 'tendré que arder?'],
    ['Y sin saber', 'vuelvo a prever', 'lo que vendrá']
  ];
  const frameMat = candleOnly(0x63432e, 0);
  const frameW = 1.95, frameH = 2.6, rail = 0.085;
  const frameDark = candleOnly(0x352319), frameEdge = candleOnly(0x805638);
  function lyricTex(lines) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 768; const g = c.getContext('2d');
    let fs = 64;
    const font = () => 'italic ' + fs + 'px Georgia, "Times New Roman", serif';
    g.font = font(); while (fs > 24 && Math.max(...lines.map(l => g.measureText(l).width)) > 450) { fs -= 4; g.font = font(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 10;
    lines.forEach((l, i) => g.fillText(l, 256, 384 + (i - (lines.length - 1) / 2) * fs * 1.2));
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  LYRICS_R2.forEach((_, i) => {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { uM: { value: lyricTex(TEXT_LINES[i]) }, uI: { value: 0 }, uP: candleLP, uRv: { value: 3.1 } },
      vertexShader: 'varying vec3 vP; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform sampler2D uM; uniform float uI; uniform vec3 uP; uniform float uRv; varying vec3 vP; varying vec2 vUv; void main(){ float d = distance(uP, vP); float k = (1. - smoothstep(uRv*.3, uRv, d)) * clamp(uI/1.2, 0., 1.); float a = texture2D(uM, vUv).a * k; gl_FragColor = vec4(linearToOutputTexel(vec4(1., .82, .55, 1.)).rgb, a * .95); }'
    });
    r2Mats.push(m);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.4), m);
    const [x, y, z, rotation] = POS[i];
    const frame = new THREE.Group();
    frame.position.set(x, y, z);
    frame.rotation.y = rotation;
    function bar(w,h,bx,by,d,z,mat) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
      mesh.position.set(bx,by,z); frame.add(mesh);
    }
    function ring(w,h,r,d,z,mat) {
      bar(w,r,0,(h-r)/2,d,z,mat); bar(w,r,0,-(h-r)/2,d,z,mat);
      bar(r,h-2*r,(w-r)/2,0,d,z,mat); bar(r,h-2*r,-(w-r)/2,0,d,z,mat);
    }
    ring(frameW,frameH,.11,.075,.04,frameDark);
    ring(frameW-.035,frameH-.035,.075,.055,.095,frameMat);
    ring(frameW-.12,frameH-.12,.025,.025,.13,frameEdge);
    pl.position.z = 0.012; pl.renderOrder = 2; frame.add(pl);
    frame.visible = false; frame.userData.noCull = true;
    lyricFramesR2.push(frame); scene.add(frame);
  });
}

const table = new THREE.Group();
const stone = candleOnly(0xa39b89,.3,false), stoneEdge = candleOnly(0x827b6d,.3,false);
for(const [rt,rb,h,y,mat] of [[.45,.45,.10,.05,stoneEdge],[.36,.45,.08,.14,stone],[.34,.36,.48,.42,stone],[.40,.34,.08,.70,stone],[.40,.40,.06,.77,stoneEdge]]) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,8),mat); m.position.y=y; table.add(m);
}
table.position.set(0,0,-24); scene.add(table);
// Único oclusor de la sala 2: base de la vela.
candleOcc.value[0].set(0, -24, 0, 0.8);
colliders.push({ x0: -0.45, x1: 0.45, z0: -24.45, z1: -23.55 });
const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.3, 16), candleOnly(0xf5ecd8, 0.4));
candle.position.set(0, 0.95, -24); scene.add(candle);
const flame = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
flame.scale.set(1, 1.8, 1); flame.position.set(0, 1.14, -24); scene.add(flame);
const candleLight = new THREE.PointLight(0xffa040, 0, 9);
candleLight.position.set(0, 1.2, -24); scene.add(candleLight);
candle.userData.noCull = flame.userData.noCull = true;   // viaja entre habitaciones: no se oculta por culling

// ---- Puerta al pasillo (fondo de la sala 2) ----
makeDoor(-32, 1);
doors[doors.length - 1].g.traverse(o => { if (o.isMesh) o.material = candleOnly(o.material.color.getHex()); });   // la puerta del fondo tampoco se ve hasta encender la vela

