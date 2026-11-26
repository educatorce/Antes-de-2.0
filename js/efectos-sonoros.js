// ---- Efectos de sonido (sintetizados con Web Audio, sin archivos): puertas, objetos, ruido de la espiral y pasos ----
const sfx = (function () {
  const HISS_MAX = 0.01;                                                  // volumen máximo del ruido blanco (antes 0,05 y ≈ 0,09); sale de la pared izquierda con la textura Hydra
  const HISS_WALL_X = -7.835, HISS_Y = 1.6;                               // plano de la pared izquierda de la sala de la espiral (la de la textura Hydra) y altura del oído
  const STEP_VOL = 0.2;                                                   // volumen real del golpe de cada paso (ya con SFX_GAIN; antes ≈ 0,18)
  const PYR_VOL = 0.10, CANDLE_VOL = 0.30;                                // volumen real (ya con SFX_GAIN) del pico principal: reloj de arena / pedestal y vela (encender; el soplo y los chisporroteos mantienen su proporción)
  const SFX_GAIN = 3.0;
  const PYR_K = PYR_VOL / SFX_GAIN / 0.045, CANDLE_K = CANDLE_VOL / SFX_GAIN / 0.16;   // factores sobre los valores originales (0,045 y 0,16)                                                   // volumen general de los efectos
  let ctx = null, out = null, noiseBuf = null, hissG = null, hissP = null, flip = 1;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function init() {
    if (ctx) { try { if (ctx.state !== 'running') ctx.resume(); } catch (_) {} return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; ctx = trackAudio(new AC());
      out = ctx.createGain(); out.gain.value = SFX_GAIN;
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.15;
      out.connect(lim); lim.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const hiss = ctx.createBufferSource(); hiss.buffer = noiseBuf; hiss.loop = true;     // ruido blanco continuo de la espiral
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 12000;
      hissG = ctx.createGain(); hissG.gain.value = 0;
      hissP = ctx.createPanner(); hissP.panningModel = 'HRTF'; hissP.distanceModel = 'linear'; hissP.rolloffFactor = 0;   // solo dirección: la atenuación por distancia la hace hissG
      hiss.connect(lp); lp.connect(hissG); hissG.connect(hissP); hissP.connect(out); hiss.start();
      ctx.resume();
    } catch (e) { ctx = null; }
  }
  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + 0.01));
  }
  function noise(t, dur, type, f0, f1, peak, a, q, dest) {      // ráfaga de ruido filtrada
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q || 0.7;
    f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, a, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest || out);
    s.start(t, rnd(0, 1.5), dur + 0.05);
  }
  function tone(t, type, f0, f1, dur, peak, a, dest) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, a || 0.005, peak, dur);
    o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + dur + 0.05);
  }
  const vol = (x, z) => Math.pow(Math.max(0, 1 - Math.hypot(player.x - x, player.z - z) / 16), 1.5);   // las puertas lejanas se oyen más bajo
  const ok = () => ctx && out;
  return {
    init,
    doorOpen(x, z) {
      if (!ok()) return; const v = vol(x, z); if (v < 0.02) return; const t = ctx.currentTime;
      noise(t, 0.04, 'highpass', 2500, 2500, 0.22 * v, 0.002);                                  // pestillo
      // (sin chirrido de bisagra: al abrir solo suena el pestillo)
    },
    doorClose(x, z) {
      if (!ok()) return; const v = vol(x, z); if (v < 0.02) return; const t = ctx.currentTime;
      tone(t, 'sine', 90, 40, 0.22, 0.32 * v, 0.004);                                           // golpe sordo
      noise(t, 0.12, 'lowpass', 500, 200, 0.25 * v, 0.002);
      noise(t + 0.05, 0.04, 'highpass', 2200, 2200, 0.1 * v, 0.002);                            // pestillo
    },
    prop(k, on) {
      if (!ok()) return; const t = ctx.currentTime;
      if (k === 'pyr' || k === 'spiral') {   // el pedestal de la vela suena igual que el reloj de arena
        if (on) { tone(t, 'sine', 196, 196, 1.8, 0.045 * PYR_K, 0.18); tone(t, 'sine', 233.1, 233.1, 1.6, 0.025 * PYR_K, 0.25); tone(t + 0.1, 'sine', 98, 98, 1.8, 0.035 * PYR_K, 0.2); }   // tono grave, suave y algo sombrío
        else tone(t, 'sine', 196, 130, 0.5, 0.035 * PYR_K, 0.03);
      } else if (k === 'candle') {
        if (on) {
          noise(t, 0.25, 'bandpass', 3500, 1800, 0.16 * CANDLE_K, 0.01, 1.2);                               // fósforo
          noise(t + 0.2, 0.5, 'lowpass', 400, 1500, 0.1 * CANDLE_K, 0.15, 0.5);                             // llama que prende
          for (let i = 0; i < 4; i++) noise(t + 0.3 + rnd(0, 0.5), 0.02, 'highpass', 3000, 3000, 0.07 * CANDLE_K, 0.001);   // chisporroteos
        } else noise(t, 0.35, 'lowpass', 1400, 300, 0.12 * CANDLE_K, 0.02);                                  // soplo
      } else if (k === 'candleTake') {                                                           // tomar la vela de la mesa: roce suave
        noise(t, 0.2, 'lowpass', 900, 350, 0.05, 0.02, 0.7);
        tone(t, 'sine', 140, 90, 0.12, 0.03, 0.005);
      }
    },
    stem(i, on) { this.prop('pyr', on); },   // encender/apagar un stem suena igual que el reloj de arena y el pedestal de la vela
    step() {                                                       // un único paso genérico, suave, igual en todas las salas
      if (!ok()) return; const t = ctx.currentTime; let dest = out;
      try { const sp = ctx.createStereoPanner(); sp.pan.value = 0.08 * flip; sp.connect(out); dest = sp; } catch (_) {}
      flip = -flip;
      tone(t, 'sine', 120, 62, 0.1, STEP_VOL / SFX_GAIN, 0.003, dest);                          // golpe grave: volumen real = STEP_VOL
      noise(t, 0.07, 'lowpass', 900, 350, STEP_VOL / SFX_GAIN * (0.05 / 0.06), 0.003, 0.7, dest);   // roce: misma proporción que antes (5/6 del golpe)
    },
    update(k, dist, occl) {                                      // ruido blanco leve: viene de la pared izquierda (textura Hydra) mientras la espiral está activa
      if (!ctx) return;
      out.gain.value = narr.muted ? 0 : SFX_GAIN;
      const zc = Math.max(ZB, Math.min(ZF, player.z));           // punto de la pared más cercano al jugador (la pared va de ZB a ZF)
      dist = Math.hypot(player.x - HISS_WALL_X, player.z - zc);
      try {                                                      // oyente = jugador (posición y dirección de la mirada); fuente = punto cercano de la pared
        const L = ctx.listener, fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
        if (L.positionX) { L.positionX.value = player.x; L.positionY.value = HISS_Y; L.positionZ.value = player.z; L.forwardX.value = fx; L.forwardY.value = 0; L.forwardZ.value = fz; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
        else { L.setPosition(player.x, HISS_Y, player.z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
        if (hissP.positionX) { hissP.positionX.value = HISS_WALL_X; hissP.positionY.value = HISS_Y; hissP.positionZ.value = zc; }
        else hissP.setPosition(HISS_WALL_X, HISS_Y, zc);
      } catch (_) {}
      const prox = Math.max(0, 1 - dist / 30);
      hissG.gain.setTargetAtTime((HISS_MAX / SFX_GAIN) * k * prox * prox * occl, ctx.currentTime, 0.08);   // HISS_MAX = volumen máximo real (ya con SFX_GAIN)
    }
  };
})();
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, () => sfx.init(), { passive: true }));
{ const _tg = stems.toggle;                                   // sonido al encender/apagar los objetos de los stems
  stems.toggle = function (i) { const was = stems.isOn(i); _tg(i); const on = stems.isOn(i); if (on !== was) sfx.stem(i, on); }; }
let stepAcc = 0;

