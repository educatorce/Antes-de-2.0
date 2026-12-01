// ---- Objetos que se encienden al tocar: reloj de arena y vela (empiezan apagados) ----
const SPZ = ZB + 0.95;   // la espiral pintada en la pared del fondo
const PROPS = { pyr: { x: 0, z: -10 }, candle: { x: 0, z: -24 }, spiral: { x: 0, z: PED_Z } };
const lit = { pyr: false, candle: false, spiral: false }, litK = { pyr: 0, candle: 0, spiral: 0 };
flame.visible = false;
const propHits = [];
[['pyr', 1.0, 0, 1.45, -10], ['candle', 0.3, 0, 1.05, -24], ['spiral', 0.7, 0, 1.2, PED_Z]].forEach(([k, r, x, y, z]) => {
  const h = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  h.position.set(x, y, z); h.userData.prop = k; scene.add(h); propHits.push(h);
});
let candleState = 'table';   // 'table' = apagada en la mesa · 'lit' = encendida en la mesa · 'held' = encendida en la mano · 'placed' = encendida en el pedestal
function resetCandle() { candleState = 'table'; }
function toggleProp(k) {
  if (k.indexOf('torch') === 0) {   // antorchas de la sala oscura: se encienden con la vela en la mano
    if (candleState === 'held' && window.torchIgnite && torchIgnite(+k.slice(5))) sfx.prop('candle', true);
    return;
  }
  if (k === 'candle') {   // dos pasos: primero se enciende (queda en la mesa) y después se toma
    if (candleState === 'table') { candleState = 'lit'; lit.candle = true; sfx.prop('candle', true); }
    else if (candleState === 'lit') { candleState = 'held'; sfx.prop('candleTake', true); }
    return;
  }
  if (k === 'spiral') {                                   // pedestal: soltar la vela activa la espiral; volver a tomarla la apaga
    if (candleState === 'held') { candleState = 'placed'; hydraRevealProgress = 0; lit.spiral = true; sfx.prop('spiral', true); }
    else if (candleState === 'placed') { candleState = 'held'; lit.spiral = false; sfx.prop('spiral', false); }
    return;
  }
  lit[k] = !lit[k]; sfx.prop(k, lit[k]);
}
function propPrompt(k) {
  const act = TOUCH ? 'Toca para ' : 'Presiona <b>E</b> para ';
  if (k.indexOf('torch') === 0) return candleState === 'held' ? act + 'encender la antorcha' : 'Necesitas la vela encendida';
  if (k === 'candle') return act + (candleState === 'lit' ? 'tomar la vela' : 'encender la vela');
  if (k === 'spiral') return candleState === 'held' ? act + 'dejar la vela en el pedestal' : candleState === 'placed' ? act + 'tomar la vela' : 'Necesitas la vela';
  return act + (lit[k] ? 'apagar' : 'encender');
}
const _cv = new THREE.Vector3();
function updateCandle(flick) {   // la vela viaja (mesa -> mano, pegada a la cámara -> pedestal) y su luz la acompaña
  const hd = candleState === 'held';
  for (const frame of lyricFramesR2) frame.visible = candleState !== 'table';
  candleOcc.value[0].z = (hd || candleState === 'placed') ? 0.45 : 0;
  if (candleState === 'table' || candleState === 'lit') candle.position.set(0, 0.95, -24);
  else if (hd) candle.position.copy(camera.position).add(_cv.set(0.3, -0.32, -0.75).applyQuaternion(camera.quaternion));
  else candle.position.set(0, PED_TOP + 0.15, PED_Z);
  flame.visible = candleState !== 'table';   // encendida (en la mesa, en la mano o en el pedestal)
  flame.position.set(candle.position.x, candle.position.y + 0.19, candle.position.z);
  candle.material.depthTest = flame.material.depthTest = !hd;   // en la mano siempre se ve, incluso pegado a una pared
  candle.material.transparent = flame.material.transparent = hd;   // en la mano se dibujan con los transparentes, después del piso pulido (sin profundidad, el piso translúcido las pisaba)
  candle.renderOrder = flame.renderOrder = hd ? 50 : 0;
  candleLight.position.set(flame.position.x, flame.position.y + 0.05, flame.position.z);
  candleLP.value.copy(candleLight.position);
  candleLight.intensity = 1.5 * flick * litK.candle;
  for (const m of r2Mats) m.uniforms.uI.value = candleLight.intensity;
  rippleT.value = performance.now() * 0.001;
}
function nearestProp() {
  let best = null, bd = 2.6;
  for (const k in PROPS) { if (k === 'candle' && candleState !== 'table' && candleState !== 'lit') continue; if (k.indexOf('torch') === 0 && window.torchLitAt && torchLitAt(+k.slice(5))) continue;   // antorcha ya encendida: no se interactúa
       const d = Math.hypot(player.x - PROPS[k].x, player.z - PROPS[k].z); if (d < bd) { bd = d; best = { key: k, d }; } }
  return best;
}
const propRay = new THREE.Raycaster(); propRay.far = 6;
function tapProp(cx, cy) {
  propRay.setFromCamera({ x: cx / innerWidth * 2 - 1, y: -(cy / innerHeight) * 2 + 1 }, camera);
  const h = propRay.intersectObjects(propHits, false)[0];
  if (!h) return false;
  const k = h.object.userData.prop;
  if (Math.hypot(player.x - PROPS[k].x, player.z - PROPS[k].z) > 3.2) return false;
  toggleProp(k); return true;
}
function propMats() {
  if (!head) return hourglass.userData.glow;
  if (!head.userData.mats) { const a = []; head.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { if (m.emissive) a.push(m); }); }); head.userData.mats = a; }
  return head.userData.mats;
}
function updateProps(dt, T) {
  for (const k in lit) litK[k] += ((lit[k] ? 1 : 0) - litK[k]) * Math.min(1, dt * 6);
  flame.visible = litK.candle > 0.02;
  const g = litK.pyr * (0.85 + 0.15 * Math.sin(T * 3)) + (1 - litK.pyr) * 0.3;   // apagado: brillo tenue para verlo en la oscuridad
  glowCol.copy(GLOW_BLUE).lerp(GLOW_PURP, 0.5 + 0.5 * Math.sin(T * 0.7));   // oscila despacio entre azul y púrpura
  for (const m of propMats()) { m.emissive.copy(glowCol); m.emissiveIntensity = g; }
  lamp.color.copy(glowCol); hgHalo.material.color.copy(glowCol);
  hgHalo.material.opacity = (0.1 + 0.4 * litK.pyr) * (0.88 + 0.12 * Math.sin(T * 3)); hgHalo.visible = hgHalo.material.opacity > 0.01;
}
// ---- Espiral interactiva: al activarla brilla, gira y enciende en la pared un patrón Hydra (portado a GLSL, sin librerías) ----
const HW = TOUCH ? 384 : 512, HH = HW;   // textura cuadrada: se ve como una sola imagen sobre la pared cuadrada de la espiral (el patrón no depende de la resolución, el logo se ve igual)
const hRT = () => { const r = new THREE.WebGLRenderTarget(HW, HH, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false }); r.texture.encoding = THREE.sRGBEncoding; return r; };
const hO0 = hRT(); let hA = hRT(), hB = hRT();
const hVert = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const hCommon = `
precision highp float;
varying vec2 vUv;
uniform float time;
const float PI = 3.14159265;
// ---- funciones de Hydra portadas a GLSL ----
vec4 hOsc(vec2 st, float freq, float sync, float offset){
  float r = sin((st.x - offset / freq + time * sync) * freq) * 0.5 + 0.5;
  float g = sin((st.x + time * sync) * freq) * 0.5 + 0.5;
  float b = sin((st.x + offset / freq + time * sync) * freq) * 0.5 + 0.5;
  return vec4(r, g, b, 1.0);
}
vec2 hRotate(vec2 st, float angle){
  vec2 xy = st - vec2(0.5);
  xy = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * xy;
  return xy + 0.5;
}
vec4 hSaturate(vec4 c, float amount){
  const vec3 W = vec3(0.2125, 0.7154, 0.0721);
  vec3 intensity = vec3(dot(c.rgb, W));
  return vec4(mix(intensity, c.rgb, amount), c.a);
}
vec2 hModulate(vec2 st, vec4 c, float amount){ return st + c.xy * amount; }
vec4 hShape(vec2 st0, float sides, float radius, float smoothing){
  vec2 st = st0 * 2. - 1.;
  float a = atan(st.x, st.y) + 3.1416;
  float r = (2. * 3.1416) / sides;
  float d = cos(floor(.5 + a / r) * r - a) * length(st);
  return vec4(vec3(1.0 - smoothstep(radius, radius + smoothing + 0.0000001, d)), 1.0);
}
// Simplex 3D noise (Ian McEwan, Ashima Arts) - el mismo que usa Hydra
vec4 permute(vec4 x){ return mod(((x * 34.0) + 1.0) * x, 289.0); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + 1.0 * C.xxx;
  vec3 x2 = x0 - i2 + 2.0 * C.xxx;
  vec3 x3 = x0 - 1. + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0 / 7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
vec4 hNoise(vec2 st, float scale, float offset){ return vec4(vec3(snoise(vec3(st * scale, offset * time))), 1.0); }
`;
// o0: osc(100,0.1,0.9).rotate().saturate().modulate(osc(0.01,0.1).rotate()).modulate(noise()).add(shape(3).rotate(PI)).out(o0)
// (Hydra aplica las transformaciones de coordenadas de la última a la primera: primero noise, luego osc, y al final rotate+osc)
const hMat0 = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 } }, vertexShader: hVert, depthTest: false, depthWrite: false,
  fragmentShader: hCommon + `
void main(){
  vec2 st = vUv;
  vec2 st1 = hModulate(st, hNoise(st, sin(0.001 * time) * 2. + 1., 0.1), 0.1);
  vec4 mA = hOsc(hRotate(st1, 10. * sin(0.01 * time)), 0.01, 0.1, 0.);
  vec2 st2 = hModulate(st1, mA, 0.1);
  vec4 c = hOsc(hRotate(st2, sin(0.01 * time) * 4.), 100., 0.1, 0.9);
  c = hSaturate(c, 1. + sin(0.001 * time) * 3.);
  vec4 sh = hShape(hRotate(st, PI), 3., 0.3, 0.01);
  gl_FragColor = vec4(c.rgb + sh.rgb, 1.);
}` });
// o1: osc(0.001,900,0.8).diff(o0).modulate(o1,0.1).out(o1)  -> render(o1)   (o1 se realimenta con su frame anterior: tPrev)
const hMat1 = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, tO0: { value: null }, tPrev: { value: null } }, vertexShader: hVert, depthTest: false, depthWrite: false,
  fragmentShader: hCommon + `
uniform sampler2D tO0;
uniform sampler2D tPrev;
void main(){
  vec2 st = vUv;
  vec2 st1 = hModulate(st, texture2D(tPrev, fract(st)), 0.1);
  vec4 a = hOsc(st1, 0.001, 900., 0.8);
  vec4 b = texture2D(tO0, fract(st1));
  gl_FragColor = vec4(abs(a.rgb - b.rgb), 1.);
}` });
const hQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), hMat0); hQuad.frustumCulled = false;
const hScene = new THREE.Scene(), hCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); hScene.add(hQuad);
// La pared izquierda de la sala de la espiral es cuadrada (~16,5 x 16 m): la textura Hydra (cuadrada) la cubre una sola vez, sin repetir
const hWallGeo = (function () {   // igual que el plano 16,5 x RH, pero con el hueco de la puerta de los stems (centrado en la pared)
  const W = 16.5, V = (x, y) => new THREE.Vector2(x, y), sh = new THREE.Shape([V(-W / 2, -RH / 2), V(W / 2, -RH / 2), V(W / 2, RH / 2), V(-W / 2, RH / 2)]);
  const lo = RH / 2 - LAND_Y - 2.4, hi = RH / 2 - LAND_Y;   // la malla va girada 180° en Z: y local = RH/2 - y mundo
  sh.holes.push(new THREE.Path([V(-0.8, lo), V(-0.8, hi), V(0.8, hi), V(0.8, lo)]));
  const g = new THREE.ShapeGeometry(sh), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + W / 2) / W, (p.getY(i) + RH / 2) / RH);
  return g;
})();
// El material aplica el revelado directamente al muestreo de Hydra.
const hydraReveal = { value: 0 };
const hydraWallUniforms = {
  map: { value: hA.texture },
  uReveal: hydraReveal,
  uOpacity: { value: 0 }
};
let hydraRevealProgress = 0;
const hWall = new THREE.Mesh(hWallGeo, new THREE.ShaderMaterial({
  uniforms: hydraWallUniforms,
  transparent: true, depthWrite: false, toneMapped: false, fog: false,
  polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D map;
    uniform float uReveal;
    uniform float uOpacity;
    varying vec2 vUv;
    void main() {
      float grain = fract(sin(dot(floor(vUv * vec2(160.0, 150.0)), vec2(127.1, 311.7))) * 43758.5453);
      float strokes = 0.5 + 0.5 * sin(78.0 * vUv.x + 7.0 * sin(15.0 * vUv.y));
      float strokeOrder = 0.65 * strokes + 0.25 * grain + 0.1 * (1.0 - vUv.y);
      float strokeProgress = uReveal * 1.12 - 0.04;
      float reveal = clamp((strokeProgress - strokeOrder) / 0.08, 0.0, 1.0);
      vec3 color = texture2D(map, vUv).rgb;
      gl_FragColor = linearToOutputTexel(vec4(color, reveal * uOpacity));
    }
  `
}));
hWall.position.set(-7.835, RH / 2, ZC); hWall.rotation.set(0, Math.PI / 2, Math.PI);   // pared izquierda libre (cara interior en x=-3.85), mirando a +x, textura girada 180°
hWall.renderOrder = 1; hWall.material.visible = false; scene.add(hWall);
logoMat.map = hA.texture;   // el logo de la cerradura usa la misma textura Hydra
let hT = 0, spAng = 0, hAcc = 0, spRise = 0, spDirection = 1;
const SP_Y0 = 1.9, SP_Y1 = RH - Math.SQRT2 * 1.7 - 0.05;   // altura inicial (pared) y final: pegada al techo (queda ~0,6 m bajo el techo)
function updateSpiral(dt, T, revealDelta) {
  const k = litK.spiral;
  if (lit.spiral) {
    if (spDirection === 1) {
      spRise = Math.min(1, spRise + dt / 7);
      if (spRise >= 1) spDirection = -1;
    } else if (spDirection === -1) {
      spRise = Math.max(0, spRise - dt / 21);
      if (spRise <= 0) spDirection = 0;
    }
  } else { spRise = Math.max(0, spRise - dt / 21); spDirection = 1; }
  spiral.position.y = SP_Y0 + (SP_Y1 - SP_Y0) * (spRise * spRise * (3 - 2 * spRise));   // suavizado (ease in/out)
  spiral.material.emissiveIntensity = 3 * k * (0.85 + 0.15 * Math.sin(T * 4));   // brilla
  spAng += dt * 1.3 * k; spiral.rotation.z = spAng;                                 // gira (acelera y frena suave)
  hydraRevealProgress += Math.max(-revealDelta / 12, Math.min(revealDelta / 14, (lit.spiral ? 1 : 0) - hydraRevealProgress));
  hydraReveal.value = hydraRevealProgress * hydraRevealProgress * (3 - 2 * hydraRevealProgress);
  hydraWallUniforms.uOpacity.value = k;
  hWall.material.visible = k > 0.01 && hydraRevealProgress > 0;
  if ((k > 0.01 && hWall.visible) || (-player.x > 32.1 && logoMesh.visible)) {                                                  // solo se calcula si se ve
    hAcc += dt;
    if (hAcc >= 1 / 30 - 0.002) {   // el patrón Hydra se actualiza a 30 Hz (la mitad del trabajo de GPU)
    hT += hAcc; hAcc = 0; hMat0.uniforms.time.value = hMat1.uniforms.time.value = hT;
    const prev = renderer.getRenderTarget();
    hQuad.material = hMat0; renderer.setRenderTarget(hO0); renderer.render(hScene, hCam);
    hMat1.uniforms.tO0.value = hO0.texture; hMat1.uniforms.tPrev.value = hA.texture;
    hQuad.material = hMat1; renderer.setRenderTarget(hB); renderer.render(hScene, hCam);
    const t = hA; hA = hB; hB = t; hydraWallUniforms.map.value = logoMat.map = hA.texture;
    renderer.setRenderTarget(prev);
    }
  }
}
