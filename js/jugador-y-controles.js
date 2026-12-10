// Jugador
const player = { x: 0, z: 40, y: 0, yaw: 0, pitch: 0, r: 0.2, speed: 4 };
const keys = {};
addEventListener('keydown', e => {
  if (e.repeat || !bootStarted || startEl.style.display !== 'none') return;
  keys[e.code] = true;
  if (e.code === 'KeyE') interact();
});
addEventListener('keyup', e => { keys[e.code] = false; });

function closestDoor() {
  let best = null, bd = 2.6;
  for (const d of doors) { if (Math.abs(player.y - d.g.position.y) > 2) continue; const dd = Math.hypot(player.x - d.cx, player.z - d.cz); if (dd < bd) { bd = dd; best = d; } }
  return best;
}
function interact(fromPrompt) {
  if (portero.pick()) { portero.ring(); return; }
  if (!fromPrompt) { const i = stems.nearest(); if (i >= 0) { stems.toggle(i); return; } }
  const pp = nearestProp(), cd = closestDoor();
  if (pp && (!cd || pp.d <= Math.hypot(player.x - cd.cx, player.z - cd.cz))) { toggleProp(pp.key); return; }
  toggleDoor(cd);
}
const doorRay = new THREE.Raycaster(); doorRay.far = 4;
doorRay.layers.enable(stems.soundLayer);
function tapDoor(cx, cy) {
  doorRay.setFromCamera({ x: cx / innerWidth * 2 - 1, y: -(cy / innerHeight) * 2 + 1 }, camera);
  const h = doorRay.intersectObjects(doors.map(d => d.g), true)[0];
  if (!h) return;
  const d = doors.find(d => { for (let o = h.object; o; o = o.parent) if (o === d.g) return true; return false; });
  if (d && Math.abs(player.y - d.g.position.y) < 2 && Math.hypot(player.x - d.cx, player.z - d.cz) < 2.6) toggleDoor(d);
}
function torchesCount(){return [0,1,2,3].filter(i=>window.torchLitAt && torchLitAt(i)).length;}
let torchDoorAttempted = false;
function doorRequirement(d){
  const k=doors.indexOf(d);
  if(k===1 && !lit.pyr) return 'Enciende el reloj de arena';
  if(k===2 && candleState!=='held') return candleState==='table'?'Enciende la vela':'Toma la vela';
  if(pre.dd.includes(d)) {if(torchesCount()<4) return 'Enciende todas las antorchas'; if(!narr.done[2]) return 'Escucha la narración para avanzar'; return '';}
  if(k===4 && (!lit.spiral || !stairRevealed)) return 'Coloca la vela en el pedestal y mira hacia la escalera';
  if(k===5 && !stems.done()) return 'Activa los cuatro stems';
  if(!d.free && narr.lockedDoor(k)) return 'Escucha la narración para avanzar';
  return '';
}
function toggleDoor(d) {
  if (!d) return;
  if (d.locked) return;   // las puertas de la sala previa no se abren otra vez una vez dentro
  if (!d.target && doorRequirement(d)) {
    if (pre.dd.includes(d) && torchesCount() < 4) torchDoorAttempted = true;
    return;
  }
  // no cerrar la puerta si estás parado en el umbral
  const ax = d.ax === 'x';
  if (d.target && Math.abs(ax ? player.x - d.cx : player.z - d.cz) < 0.9 && Math.abs(ax ? player.z - d.cz : player.x - d.cx) < 1.1) return;
  d.target = d.target ? 0 : 1;
  if (d.target) d.side = doorSide(d) || 1;   // lado desde el que se abrió
}
function doorSide(d) { return Math.sign(d.ax === 'x' ? player.x - d.cx : player.z - d.cz); }

function outsideBlocked(x, z) {                  // fuera de la casa no se puede rodear ni ir hacia el resto del recorrido
  if (z >= 0.5) return x < -GR_X || x > GR_X || z > GR_Z1;   // exterior: solo hasta donde termina el pasto
  for (const k in ROOMS) {
    const r = ROOMS[k], zm = k === 'r1' ? 0.4 : 0;   // la sala 1 se prolonga 0,4 m hacia la entrada
    if (x > r[0] - 0.05 && x < r[1] + 0.05 && z > r[2] - 0.05 && z < r[3] + zm + 0.05) return false;
  }
  return true;
}
function hits(x, z) {
  const r = player.r;
  if (outsideBlocked(x, z)) return true;
  const gy = groundAt(x, z);
  if (gy - player.y > 0.7 || player.y - gy > 0.9) return true;     // escalón demasiado alto o borde del rellano: ni se sube ni se cae
  for (const c of colliders) {
    if (c.y1 !== undefined && !(player.y < c.y1 - 0.05 && player.y + 1.8 > c.y0)) continue;   // colisiones con rango de altura
    if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true;
  }
  if (x < -7.5) { const ax = -x, az = 2 * ZC - z; for (const c of acolliders) if (ax > c.x0 - r && ax < c.x1 + r && az > c.z0 - r && az < c.z1 + r) return true; }
  for (const d of doors) {
    if (d.target && d.t > 0.3) continue;
    const c = d.box;
    if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true;
  }
  return false;
}

// Mirar con mouse (pointer lock, o arrastrando si el lock no está disponible)
const startEl = document.getElementById('start');
const promptEl = document.getElementById('prompt');
let dragging = false;

function resetPlayerInput() {
  for (const code in keys) delete keys[code];
  dragging = false;
  stick.x = 0;
  stick.y = 0;
  clearTouch();
}

addEventListener('blur', resetPlayerInput);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) resetPlayerInput();
});

startEl.addEventListener('click', () => {
  if (!bootFrameReady || !bootAssetsReady) return;
  const first=!bootStarted;
  bootStarted = true;
  startEl.style.display = 'none';
  if (first) {
    narr.unlock();
    walkthroughAnalytics.start();
  } else if (menuPaused) resumeExperience();
  document.body.classList.add('playing');
  if (TOUCH && !document.fullscreenElement) {
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) {}
  }
  if (!TOUCH) try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
});
startEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startEl.click(); } });
document.addEventListener('pointerlockchange', () => {
  if (!TOUCH && bootStarted && document.pointerLockElement !== canvas && !narr.ending) { pauseExperience(); }
});
document.getElementById('pauseMobile').addEventListener('click', e=>{e.stopPropagation();pauseExperience();});
canvas.addEventListener('mousedown', () => { dragging = true; });
addEventListener('mouseup', () => { dragging = false; });
addEventListener('mousemove', e => {
  if (document.pointerLockElement === canvas || dragging) {
    player.yaw -= e.movementX * 0.0025;
    player.pitch = Math.max(-1.3, Math.min(1.3, player.pitch - e.movementY * 0.0025));
  }
});

function fit() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? Math.max(70, Math.min(100, 2 * Math.atan(Math.tan(35 * Math.PI / 180) / camera.aspect) * 180 / Math.PI)) : 70;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', fit); fit();

// Táctil: izquierda mueve, derecha mira, tocar un objeto lo activa; botón para puertas
if (TOUCH) {
  document.getElementById('hint').textContent = 'Izquierda: moverte · derecha: mirar · toca las puertas y los objetos';

  const joy = document.getElementById('joy'), knob = document.getElementById('knob'), tch = {};
  clearTouch=()=>{for(const k in tch)delete tch[k];joy.style.display='none';knob.style.transform='';};
  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    for (const t of e.changedTouches) tch[t.identifier] = { x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, t: performance.now(), d: 0, mv: t.clientX < innerWidth / 2, show: false };
  }, { passive: false });
  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const p = tch[t.identifier]; if (!p) continue;
      const dx = t.clientX - p.x, dy = t.clientY - p.y; p.d += Math.abs(dx) + Math.abs(dy);
      if (p.mv) {
        if (!p.show && p.d > 8) { p.show = true; joy.style.left = p.sx + 'px'; joy.style.top = p.sy + 'px'; joy.style.display = 'block'; }
        let jx = t.clientX - p.sx, jy = t.clientY - p.sy; const jl = Math.hypot(jx, jy);
        if (jl > 50) { jx *= 50 / jl; jy *= 50 / jl; }
        stick.x = jx / 50; stick.y = jy / 50; knob.style.transform = 'translate(' + jx + 'px,' + jy + 'px)';
      } else { player.yaw -= dx * 0.006; player.pitch = Math.max(-1.3, Math.min(1.3, player.pitch - dy * 0.006)); }
      p.x = t.clientX; p.y = t.clientY;
    }
  }, { passive: false });
  const tend = e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const p = tch[t.identifier]; if (!p) continue;
      if (p.mv) { stick.x = 0; stick.y = 0; joy.style.display = 'none'; }
      if (e.type === 'touchend' && p.d < 14 && performance.now() - p.t < 450) {
        if (portero.pick(t.clientX / innerWidth * 2 - 1, 1 - t.clientY / innerHeight * 2)) portero.ring();
        else {
          const k = stems.pick(t.clientX, t.clientY);
          if (k >= 0) stems.toggle(k);
          else if (!tapProp(t.clientX, t.clientY)) tapDoor(t.clientX, t.clientY);
        }
      }
      delete tch[t.identifier];
    }
  };
  canvas.addEventListener('touchend', tend, { passive: false });
  canvas.addEventListener('touchcancel', tend, { passive: false });
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
}

