const cull = { list: [], n: -1 };
function rebuildCull() {
  cull.list = []; annex.updateMatrixWorld(true);
  const b = new THREE.Box3();
  const R1 = ROOMS.r1;
  for (const o of scene.children.concat(annex.children)) {
    if (o.isLight || o.userData.noCull || o === annex) continue;
    if (doorGroups.has(o)) {                          // cada puerta se ve solo si se ve alguna de las dos salas que une
      const di = doors.findIndex(d => d.g === o);
      cull.list.push({ o, mask: doors[di].vm !== undefined ? doors[di].vm : (3 << di) | (di === 0 ? 0x80 : 0) }); continue;
    }
    if (o.userData.roomMask !== undefined) { cull.list.push({o, mask:o.userData.roomMask}); continue; }
    let mask = 0;                                   // 0 = sin clasificar: siempre visible
    if (o === ground || o === grid || o === sky || o.userData.exterior) mask = 1;
    else if (o.isMesh || o.isGroup) {
      b.setFromObject(o);
      const wx = b.max.x - b.min.x, wz = b.max.z - b.min.z;
      let k = 1;
      for (const key of ROOM_KEYS) {
        k <<= 1; const r = ROOMS[key];
        const ox = Math.min(b.max.x, r[1]) - Math.max(b.min.x, r[0]), oz = Math.min(b.max.z, r[3]) - Math.max(b.min.z, r[2]);
        if (ox >= Math.min(0.2, wx * 0.9) - 1e-6 && oz >= Math.min(0.2, wz * 0.9) - 1e-6) mask |= k;
      }
    } else continue;
    if (mask !== 1) {                                 // bit7 = visible desde afuera: solo la casa de la entrada (sala 1)
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      if (cx > R1[0] - 0.4 && cx < R1[1] + 0.4 && cz > R1[2] - 0.4 && cz < R1[3] + 0.4) mask |= 0x80;
      else if (mask === 0 && cz < -16.5) mask = 0x7c;  // lo que no es de ninguna sala pero queda tras la primera: solo desde dentro
    }
    cull.list.push({ o, mask });
  }
  cull.n = scene.children.length;
}
function visibleMask() {
  let m = 0;
  ROOM_KEYS.forEach((key, i) => {
    const r = ROOMS[key];
    if (player.x > r[0] - 0.35 && player.x < r[1] + 0.35 && player.z > r[2] - 0.35 && player.z < r[3] + 0.35) m |= 1 << (i + 1);
  });
  if (!m) m = 0x81;                                 // en exteriores solo se ve el terreno y la primera casa (la entrada)
  for (let n = 0; n < doors.length; n++)                        // la visibilidad se propaga solo por puertas abiertas
    for (let a = 0; a < doors.length; a++)
      if (doors[a].t > 0.005 && doors[a].vm === undefined) { if (m & (1 << a)) m |= 1 << (a + 1); if (m & (1 << (a + 1))) m |= 1 << a; }
  return m;
}
function updateCull() {
  if (cull.n !== scene.children.length) rebuildCull();
  const vm = visibleMask();
  for (const c of cull.list) c.o.visible = c.mask === 0 || (c.mask & vm) !== 0;
  if (player.z < -16.15) pyramidShell.visible = false;   // pasada la sala 1 la pirámide exterior no se dibuja: su cara trasera atravesaba la sala 2
}
// Resolución adaptativa
const adapt = { t: 0, n: 0, cool: 1.5, bad: 99 };
const probarResolucion = new URLSearchParams(location.search).get('resolucion') === 'prueba';
let segundosLentos = 0, segundosFluidos = 0;
function probarResolucionAdaptativa(raw) {
  if (raw <= 0 || raw > 0.25 || document.hidden) {
    adapt.t = adapt.n = segundosLentos = segundosFluidos = 0;
    return;
  }
  adapt.t += raw;
  adapt.n++;
  if (adapt.t < 0.5) return;
  const promedio = adapt.t / adapt.n;
  segundosLentos = promedio > 0.024 ? segundosLentos + adapt.t : 0;
  segundosFluidos = promedio < 0.0185 ? segundosFluidos + adapt.t : 0;
  adapt.t = adapt.n = 0;
  let siguiente = pr;
  if (segundosLentos >= 3) siguiente = Math.max(PR_MIN, pr - 0.15);
  if (segundosFluidos >= 6) siguiente = Math.min(PR_MAX, pr + 0.15);
  if (siguiente === pr) return;
  segundosLentos = segundosFluidos = 0;
  pr = siguiente;
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight);
}
function adaptRes(raw) {
  if (probarResolucion) return probarResolucionAdaptativa(raw);
  if (raw > 0.25) return;
  adapt.t += raw; adapt.n++; adapt.cool -= raw;
  if (adapt.n < 45) return;
  const avg = adapt.t / adapt.n; adapt.t = 0; adapt.n = 0;
  if (adapt.cool > 0) return;
  let np = pr;
  if (avg > 0.024 && pr > PR_MIN) { adapt.bad = pr; np = Math.max(PR_MIN, pr - 0.15); }
  else if (avg < 0.0185 && pr < PR_MAX && pr + 0.15 < adapt.bad) np = Math.min(PR_MAX, pr + 0.15);
  if (np !== pr) { pr = np; renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); adapt.cool = 2; }
}
const fogC = scene.fog.color.clone(); let fogK = 0, finK = 0, r2K = 0, exK = 1;   // exK: 1 = a la intemperie (de noche), 0 = dentro de la casa
let lastPrompt = '', lastT = 0;
let assistKey='', assistTime=0;
const objectiveEl=document.getElementById('objective');
let assistShown='', assistPending='', assistFade=0;
function showAssist(text,dt,immediate=false){
  if(immediate){objectiveEl.style.transition='none';objectiveEl.style.opacity=0;objectiveEl.textContent='';assistShown='';assistPending='';assistFade=0;return;}
  objectiveEl.style.transition='opacity .8s ease';
  if(text!==assistPending){assistPending=text; if(assistShown){objectiveEl.style.opacity=0;assistFade=.8;}else assistFade=0;}
  assistFade=Math.max(0,assistFade-dt);
  if(!assistFade && assistShown!==assistPending){assistShown=assistPending;objectiveEl.textContent=assistShown;objectiveEl.style.opacity=assistShown?1:0;}
}

const hintEl = document.getElementById('hint'); let hintOn = true;
// Móvil: los GPU móviles tienen pocos uniforms de fragment shader; con muchas luces puntuales los colores salen corruptos.
// Se mantienen visibles siempre las MAX_PL luces que más aportan (cantidad constante => three.js no recompila shaders).
const MAX_PL = TOUCH ? 4 : 6;   // también en escritorio: three.js calcula TODAS las luces en cada píxel, aunque tengan intensidad 0
let plList = [], plFrame = 0;
const plPos = new THREE.Vector3();
function limitPointLights() {
  if (MAX_PL === Infinity) return;
  if (plFrame++ % 180 === 0) { plList = []; scene.traverse(o => { if (o.isPointLight) plList.push(o); }); }
  if (plList.length <= MAX_PL) return;
  const cp = camera.position;
  for (const l of plList) {
    l.getWorldPosition(plPos);
    const fall = l.distance > 0 ? Math.max(0, 1 - plPos.distanceTo(cp) / l.distance) : 1;
    l.userData.plScore = l.intensity * fall;
  }
  plList.sort((a, b) => b.userData.plScore - a.userData.plScore);
  for (let i = 0; i < plList.length; i++) plList[i].visible = i < MAX_PL;
}
const fadeScene = new THREE.Scene();
const fadeCamera = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const fadeMaterial = new THREE.MeshBasicMaterial({
  color:0, transparent:true, depthWrite:false, depthTest:false, fog:false
});
fadeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),fadeMaterial));
const blackoutColor = new THREE.Color(0);
function renderRoomView() {
  const darkness = stems.darkness();
  const mask = camera.layers.mask;
  const background = scene.background;
  const autoClear = renderer.autoClear;
  try {
    if (darkness === 0) {
      camera.layers.enable(stems.soundLayer);
    } else if (darkness === 1) {
      scene.background = blackoutColor;
      camera.layers.set(stems.soundLayer);
    } else {
      camera.layers.disable(stems.soundLayer);
      renderer.render(scene,camera);
      renderer.autoClear = false;
      fadeMaterial.opacity = darkness;
      renderer.render(fadeScene,fadeCamera);
      scene.background = null;
      camera.layers.set(stems.soundLayer);
    }
    renderer.render(scene,camera);
  } finally {
    renderer.autoClear = autoClear;
    scene.background = background;
    camera.layers.mask = mask;
  }
}
const clock = new THREE.Clock();
let revealTime = null;
document.addEventListener('visibilitychange', () => { revealTime = null; });
function tick(now) {
  if (TOUCH && now !== undefined && now - lastT < 14.5) { requestAnimationFrame(tick); return; }   // tope de 60 fps en móviles de 120 Hz
  lastT = now === undefined ? performance.now() : now;
  const raw = clock.getDelta(), dt = Math.min(raw, 0.05);
  if(bootFrameReady && (!bootStarted || menuPaused)){revealTime=null;clock.elapsedTime-=raw;renderRoomView();requestAnimationFrame(tick);return;}
  if(narr.ending||finale.on)document.body.classList.remove('playing');else if(bootStarted)document.body.classList.add('playing');
  const frameTime = performance.now();
  const revealDelta = document.hidden || revealTime === null ? 0 : (frameTime - revealTime) / 1000;
  revealTime = document.hidden ? null : frameTime;
  const fz = finale.on;   // final: sin control del jugador
  const fwd = fz ? 0 : (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
  const str = fz ? 0 : (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x;
  if (!fz && keys.ArrowLeft) player.yaw += 1.8 * dt;
  if (!fz && keys.ArrowRight) player.yaw -= 1.8 * dt;
  if (fz) {   // la mirada se centra en el ojo (hacia -x) aunque se mueva el mouse
    const wa = ((Math.PI / 2 - player.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, k = Math.min(1, dt * 3);
    player.yaw += wa * k; player.pitch += (0 - player.pitch) * k;
  }
  updateStairs(dt);
  const px0 = player.x, pz0 = player.z;
  if (fwd || str) {
    const len = Math.hypot(fwd, str);
    const s = player.speed * dt * Math.min(1, len) / len;
    const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
    const dx = (-sy * fwd + cy * str) * s;
    const dz = (-cy * fwd - sy * str) * s;
    if (!hits(player.x + dx, player.z)) player.x += dx;
    if (!hits(player.x, player.z + dz)) player.z += dz;
  }
  keyStripes.update(dt, Math.hypot(player.x - px0, player.z - pz0) / Math.max(dt, 1e-4) / player.speed);
  stepAcc += Math.hypot(player.x - px0, player.z - pz0);      // un paso cada ~1,7 m realmente recorridos (no suena si chocas con una pared)
  if (stepAcc > 1.7) {
    stepAcc -= 1.7;
    sfx.step();
  }
  pre.update();
  player.y += (groundAt(player.x, player.z) - player.y) * Math.min(1, dt * 18);
  camera.position.set(player.x, player.y + 1.7, player.z);
  if (finale.on) {   // la cámara se centra en el hueco y lo atraviesa hasta quedar frente al logo (solo la cámara: el jugador y la visibilidad de salas no cambian)
    const ge = Math.max(0, Math.min(1, (finale.t - 0.4) / 3.0)), e = ge * ge * (3 - 2 * ge), ce = Math.min(1, finale.t / 1.2), c2 = ce * ce * (3 - 2 * ce);
    // Encuadre final adaptable: 82% del ancho, con límite vertical y margen tras la cerradura.
    const halfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const halfH = halfV * camera.aspect;
    const finalDistance = Math.max(0.9, LOGO_W / (2 * 0.82 * halfH), (LOGO_W * 0.20) / (2 * 0.70 * halfV)) + 0.22;
    const ax0 = -player.x, axEnd = Math.max(X_W + 0.8, LOGO_X - finalDistance);   // x local del annex (crece hacia la cerradura y el logo)
    camera.position.x = player.x - (axEnd - ax0) * e;
    camera.position.z = player.z + (ZC - player.z) * c2;
    camera.position.y += (LAND_Y + kCy - camera.position.y) * c2;
  }
  camera.rotation.set(player.pitch, player.yaw, 0);

  // Cerrar la puerta tras cruzarla (esperar a salir del arco de giro si abre hacia donde caminas)
  for (const d of doors) {
    if (!d.target) continue;
    const sd = doorSide(d), away = Math.abs(d.ax === 'x' ? player.x - d.cx : player.z - d.cz);
    if (sd !== 0 && sd !== d.side && away > (sd === -d.dir ? 1.8 : 0.9)) d.target = 0;
  }
  for (const d of doors) {
    d.t += (d.target - d.t) * Math.min(1, dt * 4);
    d.g.rotation.y = d.base + d.dir * d.t * Math.PI / 2;
    if (d._tg !== d.target) {                                  // sonido al abrir; el de cerrar suena cuando la hoja llega al marco
      if (d.target) { sfx.doorOpen(d.cx, d.cz); d._closing = false; } else if (d._tg) d._closing = true;
      d._tg = d.target;
    }
    if (d._closing && d.t < 0.08) { d._closing = false; sfx.doorClose(d.cx, d.cz); }
  }

  // Ambiente: la sala 2 queda a oscuras, iluminada solo por la vela
  const pz = player.z;
  exK += ((pz > 0.15 ? Math.min(1, (pz - 0.15) / 1.5) : 0) - exK) * Math.min(1, dt * 5);
  const inFin = -player.x >= 32.15 && pz < ZC + 6 && pz > ZC - 6;   // sala larga de la cerradura
  const inR2 = pz < -16 && pz > -32.2 && Math.abs(player.x) < 8.2;
  r2K += ((inR2 ? 1 : 0) - r2K) * Math.min(1, dt * 2.5);
  fogK += ((((pz < -32.2 && pz > -95 && (Math.abs(player.x) < 2.5 || (pz > -72 && Math.abs(player.x) < 12.2))) || inFin || inR2) ? 1 : 0) - fogK) * Math.min(1, dt * 2.5);
  finK += ((inFin ? 1 : 0) - finK) * Math.min(1, dt * 2.5);   // en el pasillo la niebla es oscura y más cercana
  scene.fog.color.setRGB(fogC.r * (1 - fogK) + 0.03 * fogK * (1 - r2K), fogC.g * (1 - fogK) + 0.02 * fogK * (1 - r2K), fogC.b * (1 - fogK) + 0.025 * fogK * (1 - r2K));
  scene.fog.near = 15 - 10 * fogK + 7 * finK; scene.fog.far = 55 - 18 * fogK + 83 * finK;
  const inStems = -player.x > 7.9 && -player.x < 32.15 && pz < ZC + 10.2 && pz > ZC - 10.2;
  const inKey = -player.x >= 32.15 && pz < ZC + 6 && pz > ZC - 6;
  const zone = inKey ? 5 : inStems ? 4 : pz > -16 ? 0 : pz > -32 ? 1 : pz > -95 ? 2 : 3;
  const D = doors.map(d => d.t);
  glassRoof.update(dt, clock.elapsedTime);
  const pl = glassRoof.e; // iluminación sincronizada con la apertura real del techo
  r1K += ((lit.pyr ? 1 : 0) - r1K) * Math.min(1, dt * 0.3);   // ~3 s de constante de tiempo, más la suavización de amb
  const r1e = r1K * r1K * (3 - 2 * r1K);
  if (!r1Mats) {   // materiales propios de la sala 1: se oscurecen también vistos desde afuera (las luces del exterior son globales y la iluminarían al abrir la puerta)
    r1Mats = []; const bb = new THREE.Box3(), cc = new THREE.Vector3(), sz = new THREE.Vector3();
    for (const o of scene.children) {
      if (!o.isMesh || !o.material || !o.material.isMeshStandardMaterial) continue;
      bb.setFromObject(o); bb.getCenter(cc); bb.getSize(sz);
      if (sz.x > 17 || sz.y > 4 || sz.z > 17 || Math.abs(cc.x) > 8.2 || cc.z > -0.2 || cc.z < -16.2) continue;
      o.material = o.material.clone(); r1Mats.push({ o, m: o.material, c: o.material.color.clone() });
    }
  }
  for (const e of r1Mats) { e.m.color.copy(e.c).multiplyScalar(r1e); e.o.material = r1e < 0.004 ? r1Black : e.m; }   // totalmente oscura: material negro sin luz (ni siquiera el brillo especular de las luces del exterior)
  const r1L = 1 - (1 - exK) * (1 - r1e);   // sala 1: negra por dentro hasta encender el reloj de arena (el exterior nocturno no cambia)
  const rd = 1 - 0.75 * (1 - exK);   // dentro de la sala 1 la luz general baja: el resplandor del reloj es la luz principal
  moonC += ((zone === 3 ? glassRoof.e : 0) - moonC) * Math.min(1, dt * 3);   // tinte de luna en la sala de la espiral (sigue a la apertura del techo)
  const tg = [
    [(baseHemi + (NIGHT_HEMI - baseHemi) * exK) * r1L * rd, (baseSun + (NIGHT_SUN - baseSun) * exK) * r1L * rd, 2.6 * (1 - 0.92 * exK) * r1L, 0.35 * D[1], 0, 0],
    [0, 0, 0, 1, 0.3 * D[2], 0],   // sala 2: negro total hasta encender la vela
    [0, 0, 0, 0, 0, 0],   // pasillo: negro total, solo ilumina la vela que llevas
    [0.72 * pl, 0.195 * pl, 0, 0, 0, 0.5 * pl],   // + luz de cielo nocturno al abrirse el techo de vidrio
    [0.12, 0.03, 0, 0, 0, 0.3 * D[4]],
    [0.08, 0.02, 0, 0, 0, 0]
  ][zone];
  for (let i = 0; i < 6; i++) amb[i] += (tg[i] - amb[i]) * Math.min(1, dt * 5);
  const T = clock.elapsedTime;
  stems.update(T); narr.update(dt);
  dkey.locked = !stems.done(); keyDoor.update();
  hemi.intensity = amb[0]; sun.intensity = amb[1]; lamp.intensity = amb[2];
  { const nm = Math.max(exK, moonC); hemi.color.setHex(0xffffff).lerp(NC.hemiSky, nm); hemi.groundColor.setHex(0x556655).lerp(NC.hemiGround, nm); sun.color.setHex(0xffffff).lerp(NC.sun, nm); }
  roomTint += ((zone === 0 ? 1 : 0) - roomTint) * Math.min(1, dt * 3);
  { const tn = 0.65 * roomTint * (1 - exK); hemi.color.lerp(GLOW_PURP, tn); sun.color.lerp(GLOW_BLUE, tn); }   // luz ambiente de la sala 1 teñida de azul-púrpura
  ground.material.color.setHex(0x35663a).multiplyScalar(0.55 + 0.45 * exK);
  sky.position.copy(camera.position); sky.material.uniforms.uTime.value = T; for (const fn of extAnim) fn(T);
  const flick = 0.85 + 0.1 * Math.sin(T * 13) + 0.05 * Math.sin(T * 29.7) + 0.04 * Math.random();
  updateProps(dt, T); updateSpiral(dt, T, revealDelta);
  corrAmb.update(dt);
  roomAmb.update(dt);
  extAmb.update(dt);
  hgAmb.update(dt);
  spAmb.update(dt);
  { const inRoom = player.x > -8.15 && player.x < 12.15 && pz < ZF + 0.15;   // ruido blanco de la espiral: más bajo con la distancia y con las puertas cerradas
    sfx.update(litK.spiral, Math.hypot(player.x, pz - SPZ), inRoom ? 1 : 0.25 + 0.75 * Math.max(D[3], D[4])); }
  updateCandle(flick); updateCorridorFixtures(dt,T);
  const ccz = Math.max(CORR_Z1 + 3, Math.min(CORR_Z0 - 3, player.z));
  corrLights.forEach((l, i) => { l.intensity = 0.8 * amb[4]; l.position.z = ccz + (1 - i) * 6; });
  spiralLight.intensity = amb[5] + 0.9 * pl;
  keyLight.intensity = 1.6 * Math.min(1, Math.max(0, (-player.x - 14.8) / 2));
  flame.scale.set(1, 1.8 * (0.9 + 0.2 * flick), 1);
  {   // sala oscura: cerca de las puertas la llama se inclina hacia la puerta "correcta", como si hubiera una corriente de aire
    const fp = flame.position; let lean = 0, ux = 0, uz = 0;
    if (flame.visible && fp.z < -32.5 && fp.z > -48.2 && Math.abs(fp.x) < 12.3) {
      const dx = pre.hintX - fp.x, dz = -47.85 - fp.z, dist = Math.hypot(dx, dz) || 1, k = Math.min(1, Math.max(0, (12 - dist) / 9));
      lean = 0.55 * k * k * (3 - 2 * k); ux = dx / dist; uz = dz / dist;
    }
    flame.rotation.set(lean * uz, 0, -lean * ux);
    fp.x += ux * Math.sin(lean) * 0.07; fp.z += uz * Math.sin(lean) * 0.07;   // la base se queda en su lugar
    refl3.LPm.value.set(candleLP.value.x, -candleLP.value.y, candleLP.value.z);
    refl3.flameM.visible = flame.visible; refl3.flameM.position.set(fp.x, -fp.y, fp.z); refl3.flameM.scale.copy(flame.scale); refl3.flameM.rotation.set(-flame.rotation.x, 0, -flame.rotation.z);
    refl3.candleM.visible = candle.visible; refl3.candleM.position.set(candle.position.x, -candle.position.y, candle.position.z); refl3.candleM.rotation.copy(candle.rotation);
    refl3.syncDoors();   // las puertas reflejadas siguen el giro de las reales
  }

  if (head) {
    head.rotation.y = Math.sin(T * 0.5) * 0.35;
    head.position.y = 0.6 + Math.sin(T * 1.5) * 0.03;
  } else updateHourglass(dt * litK.pyr);   // el reloj solo gira y corre la arena después de interactuar con él

  let objective='', subtle='', stage='', torchInstruction='';
  if(!finale.on && !narr.ending){
    if(pz>0.5){stage='';}
    else if(zone===0){stage='hourglass'+lit.pyr+narr.done[0];subtle=!lit.pyr?'Observa el reloj de arena':!narr.done[0]?'Explora la habitación':'Observa la puerta';objective=!lit.pyr?'Enciende el reloj de arena':!narr.done[0]?'Explora la habitación para escuchar la narración':'Abre la puerta para continuar';}
    else if(zone===1){stage='candle'+candleState+narr.done[1];subtle=candleState==='table'?'Acércate a la vela':candleState==='lit'?'Observa la llama':!narr.done[1]?'Explora la habitación':'Observa la puerta';objective=candleState==='table'?'Enciende la vela':candleState==='lit'?'Toma la vela':!narr.done[1]?'Explora la habitación para escuchar la narración':'Abre la puerta para continuar';}
    else if (zone === 2) {
      if (pz > -48.2) {
        const remaining = 4 - torchesCount();
        stage = 'torches' + remaining + narr.done[2];
        objective = 'Enciende todas las antorchas';
        subtle = 'Aún quedan rincones en penumbra';
        if (remaining === 0) torchInstruction = 'Entra por la puerta izquierda';
        else if (torchDoorAttempted) {
          const count = remaining === 1 ? 'Falta 1' : 'Faltan ' + remaining;
          torchInstruction = objective + ' · ' + count;
        }
      } else {
        stage = 'corridor';
        objective = 'Continúa por el pasillo';
      }
    }
    else if(zone===3){stage='spiral'+lit.spiral+stairRevealed+narr.done[3];subtle=!lit.spiral?'Observa el pedestal':!stairRevealed?'Mira a tu alrededor':!narr.done[3]?'Explora la habitación':'Observa la escalera';objective=!lit.spiral?'Coloca la vela en el pedestal':!stairRevealed?'Dirige la mirada hacia la escalera':!narr.done[3]?'Explora la habitación para escuchar la narración':'Sube por la escalera';}
    else if(zone===4){stage='stems'+[0,1,2,3].map(i=>+stems.isOn(i)).join('')+stems.done()+narr.done[4];subtle=!stems.done()?'Explora los sonidos de la habitación':!narr.done[4]?'Explora la habitación':'Observa la puerta';objective=!stems.done()?'Activa los cuatro elementos sonoros':!narr.done[4]?'Explora la habitación para escuchar la narración':'Abre la puerta para continuar';}
    else if(zone===5){stage='final'+narr.done[5];subtle='Observa la cerradura';objective=!narr.done[5]?'Explora la habitación para escuchar la narración':'Acércate a la cerradura';}
  }
  if(stage!==assistKey){assistKey=stage;assistTime=0;}
  if(stage && bootStarted && !narr.speaking && !document.hidden)assistTime+=Math.min(raw,.25);
  showAssist(torchInstruction || (assistTime>=30?objective:assistTime>=15?subtle:''),dt,(narr.speaking && !torchInstruction)||!bootStarted||finale.on||narr.ending);
  portero.update(dt);
  camera.updateMatrixWorld();
  const nd = closestDoor(), sp = stems.prompt();
  const np = nearestProp(), pd = nd ? Math.hypot(player.x - nd.cx, player.z - nd.cz) : 99;
  let ptxt = sp || (portero.pick() ? (TOUCH ? 'Toca el timbre' : '<b>E</b> · Tocar el timbre') : '');
  if (!ptxt && np && np.d <= pd) ptxt = propPrompt(np.key);
  else if (!ptxt && nd) ptxt = nd.locked ? (nd.lockMsg || 'La puerta no se abre') : (!nd.target && doorRequirement(nd)) ? doorRequirement(nd) : (TOUCH ? 'Toca la puerta para ' : 'Presiona <b>E</b> para ') + (nd.target ? (TOUCH ? 'cerrarla' : 'cerrar la puerta') : (TOUCH ? 'abrirla' : 'abrir la puerta'));
  if(nd && !nd.target && doorRequirement(nd) && ptxt===doorRequirement(nd) && ptxt!=='Escucha la narración para avanzar') ptxt='';
  ptxt = ptxt || '';
  if (ptxt !== lastPrompt) { lastPrompt = ptxt; promptEl.style.display = ptxt ? 'block' : 'none'; if (ptxt) promptEl.innerHTML = ptxt; }

  if (hintOn && player.z < -0.5) { hintOn = false; hintEl.style.transition = 'opacity .6s'; hintEl.style.opacity = 0; }   // la pista solo se ve hasta cruzar la primera puerta
  pyramidShell.userData.track(dt, camera.position);   // el ojo de la pirámide sigue al usuario
  if (window.spiralArtStep) spiralArtStep(revealDelta);
  if (window.torchStep) torchStep(dt);
  updateCull();
  glassRoof.postCull();
  limitPointLights();
  renderRoomView();
  if (!bootFrameReady) { bootFrameReady=true; finishBoot(); }
  adaptRes(raw);
  requestAnimationFrame(tick);
}
tick();
