// ---- Puerta al final del pasillo + sala de la espiral ----
const wall4 = new THREE.MeshStandardMaterial({ color: 0xe8dcc4 });
addBox(7.35, 3.5, 0.3, -4.475, 1.75, ZF, wall4);
addBox(11.35, 3.5, 0.3, 6.475, 1.75, ZF, wall4);
addBox(1.6, 1.1, 0.3, 0, 2.95, ZF, wall4, false);
const corridorExitDoor = makeDoor(ZF, 1);
decorateCorridorDoor(corridorExitDoor, 'XIV');
addBox(0.3, 3.5, 16.8, 12, 1.75, ZC, wall4);   // pared derecha (ya sin puerta: la de los stems pasó a la pared izquierda)
addBox(20.45, 3.5, 0.3, 2.075, 1.75, ZB, wall4);
// La sala de la espiral es un cubo: las 4 paredes suben de 3,5 m hasta RH (≈ ancho y fondo interiores ~16 m). Sin colisión extra (el jugador no llega ahí).
const RH = 16, EXT_H = RH - 3.5, EXT_Y = 3.5 + EXT_H / 2;
addBox(20.3, EXT_H, 0.3, 2, EXT_Y, ZF, wall4, false);        // pared de entrada (incluye el tramo sobre la puerta)
{ // pared izquierda completa (16 m) con el hueco de la puerta a los stems en su centro (a LAND_Y)
  const dY1 = LAND_Y + 2.4;
  addBox(0.3, RH, 7.6, -8, RH / 2, ZC + 4.6, wall4, false);
  addBox(0.3, RH, 7.6, -8, RH / 2, ZC - 4.6, wall4, false);
  addBox(0.3, LAND_Y, 1.6, -8, LAND_Y / 2, ZC, wall4, false);            // bajo la puerta
  addBox(0.3, RH - dY1, 1.6, -8, (dY1 + RH) / 2, ZC, wall4, false);      // sobre la puerta
  colliders.push({ x0: -8.15, x1: -7.85, z0: ZC + 0.8, z1: ZC + 8.4 }, { x0: -8.15, x1: -7.85, z0: ZC - 8.4, z1: ZC - 0.8 },
                 { x0: -8.15, x1: -7.85, z0: ZC - 0.8, z1: ZC + 0.8, y0: 0, y1: LAND_Y });   // bajo la puerta: solo bloquea al nivel del suelo
}
addBox(0.3, EXT_H, 16.8, 12, EXT_Y, ZC, wall4, false);        // derecha
addBox(20.45, EXT_H, 0.3, 2.075, EXT_Y, ZB, wall4, false);        // fondo
// (el techo de la sala de la espiral es ahora el techo de vidrio: ver glassRoof, justo después del pedestal)
const floor3 = new THREE.Mesh(new THREE.PlaneGeometry(19.7, 16.2), new THREE.MeshStandardMaterial({ color: 0x4a3f38 }));
floor3.rotation.x = -Math.PI / 2; floor3.position.set(2, 0.02, ZC); scene.add(floor3);

// Alfombra borgoña y zócalos de madera de la sala de la espiral.
const spiralCarpetMat = new THREE.MeshStandardMaterial({ color: 0x601923, roughness: 1, metalness: 0 });
const spiralCarpet = new THREE.Mesh(new THREE.PlaneGeometry(19.7, 16.2), spiralCarpetMat);
spiralCarpet.rotation.x = -Math.PI / 2;
spiralCarpet.position.set(2, 0.027, ZC); scene.add(spiralCarpet);
// Revestimiento decorativo de nogal, sin colisiones.
{
  const wood = new THREE.MeshStandardMaterial({color:0x493022,roughness:.82});
  const inset = new THREE.MeshStandardMaterial({color:0x573b2a,roughness:.85});
  const trim = new THREE.MeshStandardMaterial({color:0x352319,roughness:.8});
  function run(x,z,len,rot) {
    const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot;
    function piece(w,h,d,x,y,z,mat) { const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); g.add(m); }
    piece(len,.65,.025,0,.325,.0125,wood);
    piece(len,.06,.04,0,.62,.02,trim);
    piece(len,.10,.04,0,.05,.02,trim);
    const n=Math.ceil(len/1.25), w=len/n;
    for(let i=0;i<n;i++) piece(w-.13,.40,.018,-len/2+w*(i+.5),.35,.03,inset);
    scene.add(g);
  }
  // Pared Hydra y escalera: conservar libres de revestimiento alto.
  run(11.85,ZC,16.2,-Math.PI/2);
  run(-4.875,ZB+.15,5.95,0);
  run(6.875,ZB+.15,9.95,0);
  run(-4.325,ZF-.15,7.05,Math.PI);
  run(6.325,ZF-.15,11.05,Math.PI);
  addBox(.02,.18,16.2,-7.84,.11,ZC,wood,false);
  const bronze=new THREE.MeshStandardMaterial({color:0x968052,roughness:.65,metalness:.45});
  for(const x of [-.86,.86]) { addBox(.12,2.52,.07,x,1.26,ZF-.19,wood,false); addBox(.025,2.52,.025,x,1.26,ZF-.235,bronze,false); }
  addBox(1.84,.12,.09,0,2.52,ZF-.20,wood,false);
}

// Espiral pintada en la pared del fondo
const sc = document.createElement('canvas'); sc.width = sc.height = 1024;
const sg = sc.getContext('2d');
sg.lineWidth = 26; sg.lineCap = 'round'; sg.strokeStyle = '#7a0f1c'; sg.beginPath();
for (let a = 0; a < Math.PI * 10; a += 0.02) {
  const r = 18 + a * 14.9, x = 512 + r * Math.cos(a), y = 512 + r * Math.sin(a);
  a === 0 ? sg.moveTo(x, y) : sg.lineTo(x, y);
}
sg.stroke();
const spTex = new THREE.CanvasTexture(sc); spTex.encoding = THREE.sRGBEncoding; spTex.anisotropy = TOUCH ? 4 : 8;
const spiral = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshStandardMaterial({ map: spTex, emissive: 0xffffff, emissiveMap: spTex, emissiveIntensity: 0, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
spiral.position.set(0, 1.9, ZB + 0.18); spiral.renderOrder = 2; scene.add(spiral);
const spiralLight = new THREE.PointLight(0xfff0d8, 0, 32);   // luz más alta y de mayor alcance: caída más suave
spiralLight.position.set(0, 7, ZC); scene.add(spiralLight);
// Pedestal para soltar la vela: al dejarla encima se activa la espiral
const PED_Z = ZB + 2.4, PED_TOP = 1.0;   // más cerca de la pared del fondo (la espiral pintada)
const pedMat = new THREE.MeshStandardMaterial({ color: 0xa39b89, roughness: 0.9 });
const pedestal = new THREE.Group();
[[.40,.40,.12,.06],[.32,.40,.08,.16],[.22,.32,.08,.24],[.22,.22,.58,.57],[.35,.22,.09,.905],[.35,.35,.05,.975]].forEach(([rt,rb,h,y])=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,8),pedMat);m.position.y=y;pedestal.add(m);});
pedestal.position.set(0, 0, PED_Z); scene.add(pedestal);
colliders.push({ x0: -0.4, x1: 0.4, z0: PED_Z - 0.4, z1: PED_Z + 0.4 });

// ---- Techo de vidrio de la sala de la espiral ----
// Cerrado: vidrio ahumado con marco metálico y una pequeña abertura cuadrada justo sobre el pedestal; por ahí baja un haz de luz de luna hasta el pedestal.
// Al dejar la vela en el pedestal (lit.spiral) el techo se abre por completo: sus dos mitades se deslizan hacia los lados por encima de los muros,
// se ve el cielo nocturno, su luz entra a la sala (ver bloque de luces en tick) y el haz desaparece. Al volver a tomar la vela todo se invierte.
const glassRoof = (function () {
  const X0 = -8.3, X1 = 12.3, Z0 = ZB - 0.15, Z1 = ZF + 0.15;   // mismo contorno que tenía el techo sólido
  const Y = RH + 0.07, HR = 0.8;                               // Y: plano del vidrio (apoyado sobre los muros) · HR: radio de la abertura
  const BY0 = 0, BH = Y - BY0, BR = 0.92;                 // el haz va de la cara superior del pedestal al techo (se angosta hacia abajo)
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x14202b, roughness: 0.1, metalness: 0.35, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.45, metalness: 0.65 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x2a313c, roughness: 0.35, metalness: 0.8, });

  // Cada mitad = vidrio (rectángulo con un mordisco semicircular en el borde del corte) + marco + medio aro de la abertura.
  // El corte (x = 0) pasa por el centro de la abertura, así que al separarse las mitades la abertura se ensancha hasta no quedar techo.
  function half(side) {
    const g = new THREE.Group(), xe = side < 0 ? X0 : X1, YB = RH + 0.07;
    const sh = new THREE.Shape();
    sh.moveTo(0, Z0); sh.lineTo(xe, Z0); sh.lineTo(xe, Z1); sh.lineTo(0, Z1); sh.lineTo(0, PED_Z + HR);
    sh.lineTo(side * HR, PED_Z + HR); sh.lineTo(side * HR, PED_Z - HR); sh.lineTo(0, PED_Z - HR);   // mordisco rectangular: la abertura completa es un cuadrado de 2·HR
    const gg = new THREE.ShapeGeometry(sh, 24); gg.rotateX(Math.PI / 2); gg.translate(0, Y, 0);   // (u, v) -> (x, z)
    const pane = new THREE.Mesh(gg, glassMat); pane.renderOrder = 5; g.add(pane);
    const bar = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), frameMat); m.position.set(x, YB, z); g.add(m); };
    const xs = side < 0 ? [X0 + 0.07, X0 * 2 / 3, X0 / 3] : [X1 - 0.07, X1 * 3 / 4, X1 / 2, X1 / 4];
    xs.forEach(x => bar(0.14, Z1 - Z0, x, (Z0 + Z1) / 2));                                   // largueros a lo largo de z
    const za = PED_Z - HR - 0.05, zb = PED_Z + HR + 0.05;                                      // el larguero del corte se interrumpe en la abertura
    bar(0.14, za - Z0, side * 0.07, (Z0 + za) / 2); bar(0.14, Z1 - zb, side * 0.07, (zb + Z1) / 2);
    [Z0 + 0.07, Z0 + 4.2, Z0 + 8.4, Z0 + 12.6, Z1 - 0.07].forEach(z => bar(Math.abs(xe), 0.14, xe / 2, z));   // travesaños
    const rb = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), ringMat); m.position.set(x, Y, z); g.add(m); };   // medio marco cuadrado de la abertura
    rb(0.08, 2 * HR + 0.14, side * (HR + 0.04), PED_Z);
    rb(HR + 0.04, 0.08, side * (HR + 0.04) / 2, PED_Z - HR - 0.04);
    rb(HR + 0.04, 0.08, side * (HR + 0.04) / 2, PED_Z + HR + 0.04);
    scene.add(g); return g;
  }
  const roofL = half(-1), roofR = half(1);

  // Haz de luz de luna sobre el pedestal: prisma cuadrado aditivo + mancha cuadrada de luz en la cara del pedestal (sin partículas)
  const beamG = new THREE.Group(); beamG.position.set(0, 0, PED_Z); scene.add(beamG);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uK: { value: 1 }, uT: { value: 0 }, uH: { value: BH } },
    vertexShader: 'varying float vU; varying float vH; uniform float uH; void main(){ vU = uv.x * 4.; vH = position.y / uH + .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float vU; varying float vH; uniform float uK, uT; void main(){ float e = abs(fract(vU) - .5) * 2.; float f = 1. - smoothstep(0., 1., e); f = f * f * f; float a = f * mix(.35, 1., vH * vH) * smoothstep(1., .55, vH) * smoothstep(0., .4, vH); a *= .93 + .07 * sin(uT * .5 + vH * 5.); gl_FragColor = vec4(.6, .74, 1., a * .075 * uK); }'
  });
  const beamGeo = new THREE.CylinderGeometry(HR * Math.SQRT2, BR * Math.SQRT2, BH, 4, 1, true); beamGeo.rotateY(Math.PI / 4);   // prisma de base cuadrada (lados HR*2 arriba, BR*2 abajo)
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = BY0 + BH / 2; beam.renderOrder = 6; beamG.add(beam);
  const poolMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { uK: { value: 1 }, uT: { value: 0 }, uA: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uK, uT, uA; void main(){ vec2 q = abs(vUv - .5) * 2.; float d = max(q.x, q.y); float a = 1. - smoothstep(0., 1., d); a = a * a * a * (.94 + .06 * sin(uT * .9)); gl_FragColor = vec4(.66, .79, 1., a * uA * uK); }'
  });
  // Mancha en el piso, bastante más ancha que el pedestal, y un reflejo más tenue sobre su cara superior (ambas de borde difuso)
  const mkPool = (half, y, amt) => { const m = poolMat.clone(); m.uniforms = { uK: poolMat.uniforms.uK, uT: poolMat.uniforms.uT, uA: { value: amt } };
    const g = new THREE.PlaneGeometry(half * 2, half * 2); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.y = y; o.renderOrder = 6; beamG.add(o); return o; };
  mkPool(1.5, 0.015, 0.14); mkPool(0.4, PED_TOP + 0.012, 0.16);

  let K = 0, bs = 1;   // K: 0 = techo cerrado, 1 = abierto · bs: intensidad del haz (se apaga en el primer ~12 % de la apertura)
  return {
    get e() { return K * K * (3 - 2 * K); },   // apertura suavizada (la usa el bloque de luces para dejar entrar la luz del cielo)
    update(dt, T) {
      K += Math.max(-dt / 6, Math.min(dt / 16, (lit.spiral ? 1 : 0) - K));   // abre en ~16 s, cierra en ~6 s
      const e = K * K * (3 - 2 * K);
      roofL.position.x = (X0 - 0.3) * e; roofR.position.x = (X1 + 0.3) * e;   // las mitades salen del contorno de la sala, por encima de los muros
      const f = 1 - Math.min(1, K / 0.12); bs = f * f * (3 - 2 * f);
      beamMat.uniforms.uK.value = poolMat.uniforms.uK.value = bs;
      beamMat.uniforms.uT.value = poolMat.uniforms.uT.value = T;
    },
    postCull() {   // después de updateCull
      const seen = beamG.visible;                                  // la sala de la espiral está a la vista (lo decide updateCull)
      if (seen && player.pitch > -0.5) sky.visible = true;         // el cielo nocturno se ve a través del vidrio y de la abertura (el culling lo oculta dentro de la casa)
      beamG.visible = seen && bs > 0.003;                          // sin haz no se dibuja
    }
  };
})();

// ---- Escalera: aparece al dejar la vela y encender la espiral. Sube pegada a la pared izquierda hasta el rellano, frente a la puerta de los stems ----
const ST_N = 34, ST_R = LAND_Y / ST_N, ST_T = 0.2, ST_W = 2.0;   // 34 escalones de 0,2 x 0,2 m, 2 m de ancho
const ST_XL = -7.85, ST_XR = ST_XL + ST_W, LAND_L = 1.6, CL = 1.6, ST_K = 6;   // tramo recto pegado a la pared izquierda (x -7,85..-5,85); rellano frente a la puerta de los stems
// El pie de la escalera gira hacia el centro de la sala: ST_K escalones que suben hacia la pared (en x) y llegan a un rellano de esquina, desde donde el tramo recto sigue junto a la pared hasta la puerta
const ST_M = ST_N - ST_K - 1;                          // escalones del tramo recto
const ZM0 = ZC + LAND_L / 2 + ST_M * ST_T;             // inicio del tramo recto (= borde del rellano de esquina)
const ST_Z0 = ZM0 + CL;                                // extremo del rellano de esquina hacia la entrada
const ST_XF = ST_XR + ST_K * ST_T;                     // pie del tramo que mira al centro de la sala
// Sin barandillas ni barreras extra: hits() ya impide pisar fuera de la escalera cuando la diferencia con el suelo es mayor a 0,9 m (no se puede caer por los costados ni por los extremos)
const stairs = new THREE.Group(); stairs.userData.noCull = true; stairs.visible = false; scene.add(stairs);
const stairMat = new THREE.MeshStandardMaterial({ color: 0xf2efe7, roughness: 0.92, metalness: 0 });
const railMat = new THREE.MeshStandardMaterial({ color: 0x3b3027, roughness: 0.6 });
const stepMesh = [], stepH = new Array(ST_N + 1).fill(0), stairPcs = [];
function addPiece(i, x0, x1, z0, z1) {   // i = orden de aparición; su altura final es min(i + 1, ST_N) * ST_R
  const w = x1 - x0, d = z1 - z0, b = Math.min(0.025, w / 8, d / 8);
  const sh = new THREE.Shape();
  sh.moveTo(-w/2+b,-d/2+b); sh.lineTo(w/2-b,-d/2+b); sh.lineTo(w/2-b,d/2-b); sh.lineTo(-w/2+b,d/2-b); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {depth: 1-2*b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, steps: 1});
  geo.center(); geo.rotateX(-Math.PI/2); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, stairMat);
  m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.scale.y = 1e-3; stairs.add(m); stepMesh[i] = m;
  stairPcs.push({ i, x0: x0 <= ST_XL + 1e-6 ? -7.9 : x0, x1, z0, z1 });
}
for (let j = 0; j < ST_K; j++) addPiece(j, ST_XR + (ST_K - j - 1) * ST_T, ST_XR + (ST_K - j) * ST_T, ZM0, ST_Z0);   // tramo que mira al centro: sube hacia la pared
addPiece(ST_K, ST_XL, ST_XR, ZM0, ST_Z0);                                                                         // rellano de esquina
for (let m = 0; m < ST_M; m++) addPiece(ST_K + 1 + m, ST_XL, ST_XR, ZM0 - (m + 1) * ST_T, ZM0 - m * ST_T);        // tramo recto junto a la pared
addPiece(ST_N, ST_XL, ST_XR, ZC - LAND_L / 2, ZC + LAND_L / 2);                                                   // rellano frente a la puerta
const rails = new THREE.Group(); rails.visible = false; stairs.add(rails);   // pasamanos (solo visual) a ambos lados
// (sin barandillas: el grupo 'rails' queda vacío)
let stairK = 0, stairRevealed = false;
function updateStairs(dt) {
  if (!lit.spiral) stairRevealed = false;
  if (lit.spiral && !stairRevealed && player.x > -7.85 && player.x < 11.85 && player.z > ZB && player.z < ZF) {
    const fx = -Math.sin(player.yaw) * Math.cos(player.pitch);
    const fy = Math.sin(player.pitch);
    const fz = -Math.cos(player.yaw) * Math.cos(player.pitch);
    for (const step of stairPcs) {
      const dx = (step.x0 + step.x1) / 2 - player.x;
      const dy = Math.min(step.i + 1, ST_N) * ST_R - player.y - 1.7;
      const dz = (step.z0 + step.z1) / 2 - player.z;
      const d = Math.hypot(dx, dy, dz);
      if (d < 0.1 || (fx * dx + fy * dy + fz * dz) / d >= Math.cos(Math.PI / 6)) {
        stairRevealed = true; break;
      }
    }
  }
  const tgt = lit.spiral && stairRevealed ? 1 : 0;
  if (stairK === tgt) return;
  // El recorrido de aparición dura seis segundos, desde el primer peldaño hasta el rellano.
  stairK = tgt ? Math.min(1, stairK + dt / 6) : Math.max(0, stairK - dt * 0.35);
  const p = stairK * (ST_N + 12);
  for (let i = 0; i <= ST_N; i++) {
    const e = Math.max(0, Math.min(1, (p - i) / 12)), s = e * e * (3 - 2 * e);
    const h = Math.min(i + 1, ST_N) * ST_R * s;
    stepH[i] = h;
    const thickness = Math.min(h, 0.12 * s);
    stepMesh[i].scale.y = Math.max(1e-3, thickness);
    stepMesh[i].position.y = h - thickness / 2;
    stepMesh[i].visible = s > 0.001;
  }
  stairs.visible = stairK > 0.005; rails.visible = stairK > 0.97;
}
function groundAt(x, z) {                      // altura del suelo bajo (x, z): escalones, rellano, o el piso de las salas elevadas
  if (x < -7.9 && z < -90) return LAND_Y;
  for (const s of stairPcs) if (x >= s.x0 && x < s.x1 && z >= s.z0 && z < s.z1) return stepH[s.i];
  return 0;
}

let roomTint = 0; let r1K = 0, r3K = 0, r1Mats = null, moonC = 0; const r1Black = new THREE.MeshBasicMaterial({ color: 0x000000 });   // luz de la sala 1: sube/baja muy despacio al encender/apagar el reloj de arena
const amb = [NIGHT_HEMI, NIGHT_SUN, 0.22, 0, 0, 0]; // hemi, sol, lámpara, vela, pasillo, espiral

// Pedestal + reloj de arena
colliders.push({ x0: -0.7, x1: 0.7, z0: -10.7, z1: -9.3 });
{
 const stone=new THREE.MeshStandardMaterial({color:0xa39b89,roughness:.96}), edge=new THREE.MeshStandardMaterial({color:0x827b6d,roughness:.96});
 for(const [rt,rb,h,y,mat] of [[.7,.7,.08,.04,edge],[.56,.7,.08,.12,stone],[.54,.56,.28,.30,stone],[.68,.54,.08,.48,stone],[.68,.68,.08,.56,edge]]){
 const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,8),mat);m.position.set(0,y,-10);scene.add(m);
 }
}
const hourglass = (function () {   // reloj de arena: marco, vidrio, arena que cae y volteo periódico
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const M = o => new THREE.MeshStandardMaterial(o);
  const wood = M({ color: 0x6b4226, roughness: 0.7 });
  const gold = M({ color: 0xd4af37, metalness: 0.6, roughness: 0.35, emissive: 0xffc233, emissiveIntensity: 0 });
  const sandM = M({ color: 0xd6ccff, roughness: 0.9, flatShading: true, emissive: 0x6f6bff, emissiveIntensity: 0 });
  const glass = M({ color: 0xbfe3ff, roughness: 0.05, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
  [-1, 1].forEach(sg => {   // tapas
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.06, 24), wood); a.position.y = sg * 0.73;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 24), gold); b.position.y = sg * 0.69;
    inner.add(a, b);
  });
  for (let i = 0; i < 4; i++) {   // columnas
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 8), gold);
    const an = i * Math.PI / 2 + Math.PI / 4; c.position.set(Math.cos(an) * 0.46, 0, Math.sin(an) * 0.46); inner.add(c);
  }
  const rOf = y => 0.035 + 0.37 * Math.pow(Math.sin(Math.abs(y) / 0.66 * Math.PI * 0.9), 0.8);
  const pts = []; for (let i = 0; i <= 40; i++) { const y = -0.66 + i * 0.033; pts.push(new THREE.Vector2(rOf(y), y)); }
  inner.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), glass));
  const topG = new THREE.ConeGeometry(0.3, 0.55, 4); topG.rotateY(Math.PI / 4); topG.rotateX(Math.PI); topG.translate(0, 0.275, 0);   // cono invertido con la punta en el cuello
  const topSand = new THREE.Mesh(topG, sandM);
  const botG = new THREE.ConeGeometry(0.32, 0.5, 4); botG.rotateY(Math.PI / 4); botG.translate(0, 0.25, 0);   // la arena se acumula formando una pequeña pirámide                          // montículo con la base en el fondo
  const botSand = new THREE.Mesh(botG, sandM); botSand.position.y = -0.635;
  const sg = new THREE.CylinderGeometry(0.008, 0.008, 1, 6); sg.translate(0, -0.5, 0);                    // hilo de arena, de arriba hacia abajo
  const stream = new THREE.Mesh(sg, sandM);
  inner.add(topSand, botSand, stream);
  g.position.set(0, 1.36, -10); scene.add(g);
  g.userData = { inner, topSand, botSand, stream, glow: [sandM, gold], t: 0, mode: 0 };
  return g;
})();
function updateHourglass(dt) {
  const h = hourglass.userData, DRAIN = 28, FLIP = 1.8;
  hourglass.rotation.y += dt * 0.3; h.t += dt;
  const setSand = p => {
    h.topSand.scale.setScalar(Math.max(1e-4, 1 - p)); h.topSand.visible = p < 0.999;
    h.botSand.scale.setScalar(Math.max(1e-4, p)); h.botSand.visible = p > 0.001;
    const L = 0.635 - 0.5 * p;   // el hilo llega hasta la punta del montículo
    h.stream.visible = h.mode === 0 && p > 0.002 && p < 0.998; h.stream.scale.y = L;
  };
  if (h.mode === 0) {
    setSand(Math.min(1, h.t / DRAIN));
    if (h.t >= DRAIN) { h.mode = 1; h.t = 0; }
  } else {   // volteo: sube un poco para no atravesar el pedestal
    const f = Math.min(1, h.t / FLIP), e = f * f * (3 - 2 * f);
    h.inner.rotation.x = Math.PI * e; hourglass.position.y = 1.36 + 0.45 * Math.sin(Math.PI * e); setSand(1);
    if (f >= 1) { h.mode = 0; h.t = 0; h.inner.rotation.x = 0; hourglass.position.y = 1.36; setSand(0); }   // por simetría el cuadro es idéntico
  }
}
updateHourglass(0);
// Resplandor azulado-púrpura del reloj de arena: color que oscila entre azul y púrpura, luz puntual (lamp) y halo aditivo
const GLOW_BLUE = new THREE.Color(0x4a7dff), GLOW_PURP = new THREE.Color(0xa24bff), glowCol = new THREE.Color();
const hgHalo = (function () {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.35)'], [0.6, 'rgba(255,255,255,0.08)'], [1, 'rgba(255,255,255,0)']].forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: 0x7a6cff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sp.position.set(0, 1.36, -10); sp.scale.set(3.4, 3.4, 1); scene.add(sp); return sp;
})();


let head = null;
if (typeof HEAD_B64 !== 'undefined') try {
const bin = atob(HEAD_B64), buf = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
new THREE.GLTFLoader().parse(buf.buffer, '', gltf => {
  const obj = gltf.scene;
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = 1.5 / size.y;                       // altura final ≈ 1,5 m
  obj.scale.setScalar(k);
  obj.position.set(-c.x * k, -box.min.y * k, -c.z * k); // centrado y apoyado en el pedestal
  head = new THREE.Group(); head.add(obj);
  head.position.set(0, 0.6, -10);
  scene.add(head); scene.remove(hourglass);
}, err => console.error('GLB error', err));
} catch (e) { console.error(e); }

const stick = { x: 0, y: 0 };
