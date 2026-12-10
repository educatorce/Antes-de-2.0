// ---- Voz en off: un fragmento por habitación ----
// El audio es tu grabación, cortada en 6 fragmentos (uno por sala) y embebida en este HTML.
// "zone" = [x mín, x máx, z mín, z máx]: al entrar ahí por primera vez se encola el fragmento.
// "times" = segundo (dentro del fragmento) en que aparece cada subtítulo; "ends" = cuándo se apaga.
// Si un subtítulo sale antes o después de tu voz, ajustá el número correspondiente de "times".
// Si el audio no se pudiera reproducir, usa la voz sintética del navegador (o solo subtítulos).
const FRAGS = [
  { zone: [-7.35, 7.35, -15.35, -0.65], src: recursosAntesDeAudio["narracion-1"], times: [0.2, 9.24, 13.75], ends: [9.3, 13.84, 19.87], lines: [            // sala 1 · la pirámide (00:00)
    'Un instante, un manar de segundos, todo lo que quepa en tus manos,',
    'el infinito cabe en una de sus vueltas,',
    'se vuelve a desdibujar con la misma nitidez.'] },
  { zone: [-7.35, 7.35, -31.35, -16.65], src: recursosAntesDeAudio["narracion-2"], times: [0.2, 6.55], ends: [6.61, 13.57], lines: [           // sala 2 · la vela (00:20)
    'Al parecer no se trata de esto, no se trata de eso,',
    'no se trata de llegar a ninguna conclusión o de dar con alguna respuesta.'] },
  { zone: [-11.8, 11.8, -94.3, -32.65], src: recursosAntesDeAudio["narracion-3"], times: [0.2, 5.57], ends: [5.33, 10.91], lines: [             // pasillo de cortinas (00:34 · 00:39)
    'Siempre se pierden detalles en la periferia de la mirada.',
    'Ni siquiera cabe la idea central en el retrovisor.'] },
  { zone: [-7.35, 11.35, ZB + 0.7, ZF - 0.65], src: recursosAntesDeAudio["narracion-4"], times: [0.2], ends: [6.74], lines: [           // sala de la espiral (00:45)
    'Sistemas que trabajan en oposición para encontrar un punto medio.'] },
  { zone: [8.65, 31.3, ZC - 9.3, ZC + 9.3], src: recursosAntesDeAudio["narracion-5"], times: [0.2, 5.86], ends: [5.93, 10.21], lines: [             // sala de los stems (00:53 · 00:58)
    'Todo es superposición hasta que echamos la mirada encima.',
    '¿Y dónde estamos cuando estamos en todos lados?'] },
  { zone: [X_START, X_W + 0.5, ZC - 2.8, ZC + 2.8], src: recursosAntesDeAudio["narracion-6"], times: [0.2, 5.55, 15.67], ends: [5.43, 15.85, 18.12], lines: [             // sala 6 · la cerradura (01:04 · 01:09 · 01:17)
    '¿Quién es el que asoma el ojo por la cerradura?',
    'Aquel que tan desesperadamente pide ver una porción de la totalidad.',
    'Justo antes de...'] }
];
// Final: al llegar al ojo de la cerradura se congela el control; la cámara gira hacia el ojo y se desliza por el hueco hasta que el logo y el fondo oscuro llenan la pantalla (ya sin borde de la cerradura). 3 s después empieza el fundido a negro -> créditos.
const finale = { on: false, t: 0 }, FINALE_GLIDE = 3.4, FINALE_HOLD = 3;   // centrado suave de la vista (1,2 s) y avance muy lento y corto (3 s, solapados); luego 3 s de espera
const narr = (function () {
  const subEl = document.getElementById('sub'),
        fadeEl = document.getElementById('fade'), againEl = document.getElementById('again'), creditsEl = document.getElementById('credits'),
        endActionsEl = document.getElementById('end-actions');
  creditsEl.querySelector('.roll').addEventListener('animationend', () => { if (fading) endActionsEl.hidden = false; });
  const api = { duck: 1, ending: false, muted: false, done: FRAGS.map(() => false) };
  const NARR_VOL = 0.4;   // volumen de la narración (antes ×0,668)
  const played = FRAGS.map(() => false), queue = [];
  const SILENT = recursosAntesDeAudio["narracion-7"];
  let busy = false, fading = false, voiceCache = null, curSync = null;
  const el = new Audio(); pauseMedia=el; el.preload = 'auto';          // respaldo si Web Audio no estuviera disponible
  // Web Audio: los 6 fragmentos se decodifican por completo al empezar y se reproducen desde memoria
  // (más estable que cambiar el src de un <audio> en cada sala).
  let nctx = null, nGain = null; const bufs = [];

  function b64buf(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function initAudio() {
    if (nctx) { try { if (nctx.state !== 'running') nctx.resume(); } catch (_) {} return; }
    try {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
      const AC = window.AudioContext || window.webkitAudioContext;
      nctx = trackAudio(new AC()); nGain = nctx.createGain(); nGain.connect(nctx.destination);
      nctx.resume();
      FRAGS.forEach((f, i) => {
        const ok = b => { bufs[i] = b; }, bad = e => { bufs[i] = null; console.warn('Narración: no se pudo decodificar el fragmento', i + 1, e); };
        try { const p = nctx.decodeAudioData(b64buf(f.src.split(',')[1]), ok, bad); if (p && p.catch) p.catch(bad); } catch (e) { bad(e); }
      });
    } catch (e) { nctx = null; console.warn('Narración: Web Audio no disponible, se usa <audio>', e); }
  }

  function showSub(t) { subEl.textContent = t; subEl.classList.add('on'); }
  function hideSub() { subEl.classList.remove('on'); }
  function onLine(fi, li) {
    showSub(FRAGS[fi].lines[li]);
  }
  function startFade() {
    if (fading) return; fading = true; api.ending = true;
    fadeEl.classList.add('on');                       // el jugador sigue pudiendo moverse y mirar mientras se funde a negro
    setTimeout(() => {   // con la pantalla en negro empiezan los créditos y al terminar aparecen las acciones finales
      try { document.exitPointerLock(); } catch (_) {}
      if (!fading) return;
      creditsEl.classList.add('on');
      walkthroughAnalytics.complete();
    }, 6500);
  }
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    const vs = speechSynthesis.getVoices() || [];
    const es = vs.filter(v => /^es/i.test(v.lang));
    for (const p of ['es-py', 'es-ar', 'es-uy', 'es-419', 'es-mx', 'es-us', 'es-es']) {
      const v = es.find(v => v.lang.replace('_', '-').toLowerCase() === p);
      if (v) return { v, ok: true };
    }
    if (es.length) return { v: es[0], ok: true };
    return { v: null, ok: vs.length === 0 };    // ok = false: hay voces pero ninguna en español → solo subtítulos
  }
  // Subtítulos que siguen al audio: getT() devuelve el segundo actual dentro del fragmento
  function mkSync(i, getT, isClosed) {
    const f = FRAGS[i]; let shown = -1, vis = false;
    return function () {
      if (isClosed()) return;
      const t = getT(); if (!(t >= 0)) return;
      let li = 0; for (let k = 0; k < f.times.length; k++) if (t >= f.times[k]) li = k;
      if (li !== shown) { shown = li; vis = true; onLine(i, li); }
      const hide = t > f.ends[li];
      if (hide && vis) { vis = false; hideSub(); } else if (!hide && !vis) { vis = true; showSub(f.lines[li]); }
    };
  }

  function run(i, done) {
    const f = FRAGS[i];
    const silent = () => {
      let k = 0;
      const step = () => {
        if (k >= f.lines.length) { hideSub(); done(); return; }
        const t = f.lines[k]; onLine(i, k); k++;
        narrTimer(step, 1400 + t.length * 65);
      };
      step();
    };
    const tts = () => {
      const vi = voiceCache || (voiceCache = pickVoice());
      if (!vi || !vi.ok) { silent(); return; }
      try { speechSynthesis.cancel(); } catch (_) {}
      let k = 0;
      const step = () => {
        if (k >= f.lines.length) { hideSub(); done(); return; }
        const t = f.lines[k]; onLine(i, k); k++;
        const u = new SpeechSynthesisUtterance(t);
        u.lang = vi.v ? vi.v.lang : 'es-419'; if (vi.v) u.voice = vi.v;
        u.rate = 0.86; u.pitch = 0.95; u.volume = api.muted ? 0 : NARR_VOL;
        let fired = false;
        const fin = () => { if (fired) return; fired = true; cancelNarrTimer(wd); narrTimer(step, 900); };
        const wd = narrTimer(fin, t.length * 120 + 4000);   // algunos navegadores nunca avisan el final
        u.onend = fin; u.onerror = fin;
        try { speechSynthesis.speak(u); } catch (_) { fin(); }
      };
      step();
    };
    // Reproducción desde memoria (Web Audio)
    const buf = (b) => {
      let closed = false, t0 = 0, wd = 0;
      const end = () => { if (closed) return; closed = true; curSync = null; cancelNarrTimer(wd); hideSub(); done(); };
      try {
        if (nctx.state !== 'running') nctx.resume();
        const s = nctx.createBufferSource(); s.buffer = b; s.connect(nGain);
        nGain.gain.value = api.muted ? 0 : NARR_VOL;
        s.onended = end;
        t0 = nctx.currentTime + 0.05; s.start(t0);
        wd = narrTimer(end, (b.duration + 3) * 1000);          // por si el navegador no avisa el final
        curSync = mkSync(i, () => nctx.currentTime - t0, () => closed);
      } catch (e) { console.warn('Narración: falló la reproducción, uso voz sintética', e); closed = true; tts(); }
    };
    // Respaldo: <audio>
    const file = () => {
      let started = false, closed = false;
      const close = () => { closed = true; curSync = null; el.onerror = el.onended = el.onplaying = null; };
      const fallback = () => { if (closed) return; close(); try { el.pause(); } catch (_) {} tts(); };
      const sync = mkSync(i, () => el.currentTime, () => closed);
      el.onplaying = () => { started = true; curSync = sync; };
      el.onerror = () => { if (!started) fallback(); else { close(); hideSub(); done(); } };
      el.onended = () => { if (closed) return; close(); hideSub(); done(); };
      el.muted = api.muted; el.volume = NARR_VOL; el.src = f.src;
      const p = el.play(); if (p && p.catch) p.catch(() => { if (!started) fallback(); });
    };
    if (api.muted) { silent(); return; }
    if (!nctx) { file(); return; }
    // ¿ya está decodificado? si no, esperar hasta 6 s
    let waited = 0;
    const go = () => {
      if (bufs[i]) buf(bufs[i]);
      else if (bufs[i] === null || waited > 6000) file();
      else { waited += 100; narrTimer(go, 100); }
    };
    go();
  }

  function next() {
    if (busy || !queue.length) return;
    busy = true;
    const i = queue.shift();
    run(i, () => { api.done[i] = true; narrTimer(() => { busy = false; }, 1200); });   // el fundido a negro ya no depende de que termine la voz: ocurre al llegar al ojo de la cerradura (ver api.update)
  }

  api.update = function (dt) {
    if (!api.ending) for (let i = 0; i < FRAGS.length; i++) {
      if (played[i]) continue;
      const z = FRAGS[i].zone;
      const qx = i >= 4 ? -player.x : player.x, qz = i >= 4 ? 2 * ZC - player.z : player.z;   // salas 5-6: coordenadas locales del annex
      if (qx > z[0] && qx < z[1] && qz > z[2] && qz < z[3]) { played[i] = true; queue.push(i); }
    }
    if (!finale.on && !fading && api.done[FRAGS.length - 1] && -player.x >= X_W - 0.45) { finale.on = true; finale.t = 0; }   // llegó al ojo de la cerradura (y terminó la voz): congela el control
    if (finale.on) { finale.t += dt; if (!fading && finale.t >= FINALE_GLIDE + FINALE_HOLD) startFade(); }   // fundido a negro 3 s después de que el logo llena la pantalla
    if (curSync) curSync();
    next();
    api.duck += ((busy && !api.muted ? 0.3 : 1) - api.duck) * Math.min(1, dt * 3);   // la música baja mientras habla la voz
  };
  Object.defineProperty(api, "speaking", {get: () => busy || queue.length > 0});
  api.lockedDoor = function (k) { return !DEV && k >= 1 && !api.done[k - 1]; };   // la puerta k sale de la sala k-1
  api.unlock = function () {          // los navegadores exigen un gesto para poder reproducir audio después
    try { sfx.init(); } catch (_) {}
    initAudio();
    try { el.src = SILENT; const p = el.play(); if (p && p.then) p.then(() => el.pause()).catch(() => {}); } catch (_) {}
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (_) {}
  };
  api.restart = function () {
    assistKey='';assistTime=0;showAssist('',0,true);
    endActionsEl.hidden = true; creditsEl.classList.remove('on');
    fadeEl.style.transition = 'opacity 1.2s'; fadeEl.classList.remove('on');
    player.x = 0; player.z = 40; player.y = 0; player.yaw = 0; player.pitch = 0;
    portero.reset();
    doors.forEach(d => { d.target = 0; });
    pre.reset(); resetCorridorFixtures();
    torchDoorAttempted = false;
    if (window.torchesReset) torchesReset();   // las antorchas vuelven a apagarse
    stems.reset();   // los stems encendidos antes de reiniciar no deben seguir sonando
    for (const k in lit) { lit[k] = false; litK[k] = 0; }
    resetCandle();   // reloj de arena, vela y espiral también se apagan (y con ellas el ruido blanco y la luz)
    played.fill(false); api.done.fill(false); queue.length = 0; busy = false; fading = false; api.ending = false; curSync = null; finale.on = false; finale.t = 0;
    initAudio();
    try { canvas.requestPointerLock(); } catch (_) {}
    walkthroughAnalytics.start();
    setTimeout(() => { fadeEl.style.transition = ''; }, 1300);
  };
  againEl.addEventListener('click', api.restart);
  return api;
})();
