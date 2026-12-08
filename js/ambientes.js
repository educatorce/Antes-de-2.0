// ---- Ambiente del pasillo con cortinas: "Pasillo cortinas" al entrar; hacia la salida hace fade out y entra "Pasillo final" al acercarse a la puerta ----
// Todo depende de la posición (z) del jugador: z=-50 entrada (tras las puertas de la sala oscura), z=-94,95 puerta de la sala de la espiral.
// Pasillo final NO suena en el pasillo: arranca una sola vez (sin loop) al cruzar la puerta e ingresar a la sala de la espiral, y no se repite.
const corrAmb = (function () {
  const VOL_CORT = 0.6, VOL_FIN = 0.6;                // volumen de cada pista (Pasillo final está grabado ~11 dB más bajo)
  const Z_IN = -48, Z_IN_LEN = 0.02;                  // entrada: suena de inmediato al cruzar el umbral de las puertas (z = -48)
  const Z_X0 = -60, Z_X1 = -90;                       // crossfade cortinas -> final entre estos z (el final queda al 100 % cerca de la puerta)
  const Z_FS = -91.5;                                 // Pasillo final arranca a unos pasos de la puerta de salida del pasillo (la puerta está en z = -94,95)
  let finOn = false, finStop = false;                 // finOn: ya se acercó a la puerta; finStop: se bajó la vela en el pedestal (el audio termina)
  const Z_OUT = -95, Z_OUT_LEN = 3;                   // al cruzar la puerta, todo se apaga en ~3 m
  const SRC = { cort: recursosAntesDeAudio["ambientes-1"], fin: recursosAntesDeAudio["ambientes-2"] };
  let ctx = null, started = false, passed = false, doorOpened = false, doorWas = 0;   // doorOpened: se abrió la puerta de la sala de la espiral (empieza el fade out de Pasillo cortinas); passed: ya cruzó la puerta de la espiral (Pasillo final sigue hasta el final)
  const T = { cort: { buf: null, src: null, g: null, v: 0, vol: VOL_CORT }, fin: { buf: null, src: null, g: null, v: 0, vol: VOL_FIN } };
  function b64buf(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function init() {
    if (ctx) { try { if (ctx.state !== 'running') ctx.resume(); } catch (_) {} return; }
    try {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
      const AC = window.AudioContext || window.webkitAudioContext; ctx = trackAudio(new AC());
      for (const k in T) {
        const t = T[k]; t.g = ctx.createGain(); t.g.gain.value = 0; t.g.connect(ctx.destination);
        const bad = e => { t.buf = null; console.warn('Ambiente del pasillo: no se pudo decodificar', k, e); };
        try { const p = ctx.decodeAudioData(b64buf(SRC[k].split(',')[1]), b => { t.buf = b; }, bad); if (p && p.catch) p.catch(bad); } catch (e) { bad(e); }
      }
      ctx.resume();
    } catch (e) { ctx = null; console.warn('Ambiente del pasillo: Web Audio no disponible', e); }
  }
  function begin(t) {                                  // la pista arranca desde el principio cada vez que se entra
    if (t.src || !t.buf || t.done) return;   // t.done: Pasillo final ya sonó completo en esta partida
    const s = ctx.createBufferSource(); s.buffer = t.buf; s.loop = true; s.connect(t.g); s.start(); t.src = s;   // ambas pistas en loop; Pasillo final se detiene al bajar la vela en el pedestal
  }
  function end(t) { if (!t.src) return; try { t.src.stop(); t.src.disconnect(); } catch (_) {} t.src = null; }
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  function update(dt) {
    if (!ctx) return;
    const z = player.z, inCor = Math.abs(player.x) < 6.5;   // en la sala oscura (z > -48) y en la espiral queda en silencio
    if (z > Z_IN) { passed = false; doorOpened = false; T.fin.done = false; finOn = false; finStop = false; } else if (z < Z_OUT && inCor) passed = true;
    if (z < Z_FS && inCor) finOn = true;   // a unos pasos de la puerta de salida
    if (lit.spiral) finStop = true;        // vela en el pedestal: termina Pasillo final (toma el relevo "Habitacion espiral")
    const dr = doors.find(d => d.cx === 0 && d.cz === ZF);   // puerta de la sala de la espiral (final del pasillo)
    const dT = dr ? dr.target : 0;
    if (z < Z_IN && ((dT && !doorWas) || passed)) doorOpened = true;   // el fade out empieza en el momento de abrirla
    doorWas = dT;   // al cruzar la puerta (o al reiniciar) se arma / desarma
    const gateCor = inCor ? cl((Z_IN - z) / Z_IN_LEN, 0, 1) * cl((z - (Z_OUT - Z_OUT_LEN)) / Z_OUT_LEN, 0, 1) : 0;
    const gate = narr.ending ? 0 : passed ? 1 : gateCor;   // tras la puerta sigue sonando en toda la sala de la espiral, stems y cerradura; solo se apaga con el final (fundido a negro)
    const x = cl((Z_X0 - z) / (Z_X0 - Z_X1), 0, 1);       // 0 = zona de cortinas, 1 = junto a la puerta
    const tgt = { cort: Math.cos(x * Math.PI / 2), fin: Math.sin(x * Math.PI / 2) };   // crossfade de potencia constante
    const duck = narr.muted ? 0 : 0.5 + 0.5 * narr.duck;              // baja un poco (no tanto como la música) mientras habla la narración; mudo con el resto
    for (const k in T) {
      const t = T[k], tg = k === 'fin' ? ((finOn || passed) && !finStop && !narr.ending ? 1 : 0) : (doorOpened || narr.ending ? 0 : gateCor);   // cortinas: suena entero por el pasillo y solo se apaga al abrir la puerta del final   // fin: solo desde que se ingresa a la sala de la espiral
      const goal = tg * t.vol * duck;
      t.v += (goal - t.v) * Math.min(1, dt * (goal > t.v ? 40 : narr.ending ? 0.8 : (k === 'cort' && doorOpened) ? 1.0 : k === 'fin' ? 1.5 : 6));   // en el final se apaga despacio (≈ 4 s)
      if (tg > 0.001) begin(t);
      else if (t.src && t.v < 0.002) end(t);
      t.g.gain.setTargetAtTime(t.v, ctx.currentTime, 0.04);
    }
  }
  return { init, update };
})();
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, () => corrAmb.init(), { passive: true }));

// ---- Ambiente de la habitación de la vela (sala 2) y la habitación 3 (sala oscura previa al pasillo): "3ra Habitacion" en loop continuo ----
// Arranca de inmediato al encender la vela (hasta entonces suena el reloj de arena) y sigue hasta z=-48 (puerta al pasillo); al salir al pasillo se apaga y toma el relevo el ambiente del pasillo.
const roomAmb = (function () {
  const VOL = 0.7;                                    // volumen de la pista
  const Z_IN = -16.5, Z_IN_LEN = 3;                   // fade in al cruzar la puerta de la sala de la vela
  const Z_OUT = -48, Z_OUT_LEN = 2;                   // fade out al pasar a las puertas del pasillo (rápido: ahí empieza el ambiente del pasillo)
  const SRC = recursosAntesDeAudio["ambientes-3"];
  let ctx = null, buf = null, src = null, g = null, v = 0;
  function b64buf(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function init() {
    if (ctx) { try { if (ctx.state !== 'running') ctx.resume(); } catch (_) {} return; }
    try {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
      const AC = window.AudioContext || window.webkitAudioContext; ctx = trackAudio(new AC());
      g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination);
      const bad = e => { buf = null; console.warn('Ambiente de la habitación 3: no se pudo decodificar', e); };
      try { const p = ctx.decodeAudioData(b64buf(SRC.split(',')[1]), b => { buf = b; }, bad); if (p && p.catch) p.catch(bad); } catch (e) { bad(e); }
      ctx.resume();
    } catch (e) { ctx = null; console.warn('Ambiente de la habitación 3: Web Audio no disponible', e); }
  }
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  function update(dt) {
    if (!ctx) return;
    const z = player.z, inRooms = Math.abs(player.x) < 12.5;   // sala 2 (±8) y sala previa (±12)
    const gate = inRooms ? cl((Z_IN - z) / Z_IN_LEN, 0, 1) * cl((z - (Z_OUT - Z_OUT_LEN)) / Z_OUT_LEN, 0, 1) : 0;
    const goal = (lit.candle ? gate : 0) * VOL * (narr.muted ? 0 : 0.5 + 0.5 * narr.duck);   // solo con la vela encendida; baja un poco mientras habla la narración; mudo con el resto
    v += (goal - v) * Math.min(1, dt * (goal > v ? 14 : 6));   // entra rápido (≈ 0,3 s)
    if (goal > 0.001 && !src && buf) { src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(g); src.start(); }   // arranca desde el principio al encender la vela
    else if (src && goal <= 0.001 && v < 0.002) { try { src.stop(); src.disconnect(); } catch (_) {} src = null; }
    g.gain.setTargetAtTime(v, ctx.currentTime, 0.04);
  }
  return { init, update };
})();
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, () => roomAmb.init(), { passive: true }));

// ---- Ambiente del exterior: "EXTERIOR" en loop; arranca con un fade in lento al dar el primer paso. Dentro de la sala 1 sigue sonando más suave hasta interactuar con el reloj de arena (ahí se apaga) ----
const extAmb = (function () {
  const VOL = 0.46;                                   // volumen exterior
  const BELL_VOL = 0.5;
  const BELL_AMBIENCE = 0.38;                         // el exterior sigue de fondo durante la respuesta
  const FADE_IN = 0.7;                                // velocidad del fade in (≈ 3 s hasta el volumen completo)
  const Z_HOUSE = 0.15, Z_FADE_LEN = 1.65;            // al cruzar la puerta de la casa baja en ~1,7 m hasta el nivel de la sala 1
  const ROOM1_VOL = 0.15;                             // volumen después de cruzar el umbral
  const Z_R1_END = -16.2;                             // al salir de la sala 1 por el fondo se corta
  const SRC = recursosAntesDeAudio["ambientes-4"];
  let ctx = null, buf = null, src = null, g = null, v = 0, moved = false, hgDone = false;
  let bellDuckGain = null, bell = null, reverbBuffer = null, vocalClips = null, lastClip = -1;
  let bellDucking = false;
  function b64buf(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function init() {
    if (menuPaused) return;
    if (ctx) { try { if (ctx.state !== 'running') ctx.resume(); } catch (_) {} return; }
    try {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
      const AC = window.AudioContext || window.webkitAudioContext; ctx = trackAudio(new AC());
      g = ctx.createGain(); g.gain.value = 0;
      bellDuckGain = ctx.createGain();
      g.connect(bellDuckGain); bellDuckGain.connect(ctx.destination);
      const bad = e => { buf = null; console.warn('Ambiente exterior: no se pudo decodificar', e); };
      try { const p = ctx.decodeAudioData(b64buf(SRC.split(',')[1]), b => { buf = b; }, bad); if (p && p.catch) p.catch(bad); } catch (e) { bad(e); }
      ctx.resume();
    } catch (e) { ctx = null; console.warn('Ambiente exterior: Web Audio no disponible', e); }
  }
  function sound(duration, sample) {
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.ceil(duration * rate), rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = sample(i / rate);
    return buffer;
  }
  function play(buffer, destination, time, offset = 0, duration = buffer.duration) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(destination);
    source.onended = () => source.disconnect();
    source.start(time, offset, duration);
    return source;
  }
  function selectVocalClips(buffer) {
    const channel = buffer.getChannelData(0);
    const length = Math.min(buffer.length, Math.round(6 * buffer.sampleRate));
    const last = buffer.length - length;
    const step = Math.max(1, Math.round(3 * buffer.sampleRate));
    const clips = [];
    for (let start = 0; ; start = Math.min(last, start + step)) {
      let power = 0;
      for (let i = start; i < start + length; i += 64) power += channel[i] ** 2;
      clips.push({ offset: start / buffer.sampleRate, power });
      if (start === last) break;
    }
    const threshold = Math.max(...clips.map(clip => clip.power)) * 0.03;
    return clips.filter(clip => clip.power > threshold)
      .map(({ offset }) => ({ offset, duration: length / buffer.sampleRate }));
  }
  function ring() {
    init();
    if (!ctx || !bellDuckGain || narr.muted) return;
    const returning = bell?.returning ?? 0;
    stopBell();
    const output = ctx.createGain();
    output.gain.value = BELL_VOL;
    output.connect(ctx.destination);
    const click = sound(0.055, t => 0.28 * (Math.random() * 2 - 1) * Math.exp(-110 * t));
    const cue = { output, sources: [play(click, output, ctx.currentTime)], returning, end: Infinity };
    bell = cue;
    stems.vocals.then(buffer => {
      if (bell !== cue) return;
      if (buffer && !vocalClips) vocalClips = selectVocalClips(buffer);
      if (!vocalClips?.length || narr.muted) { cue.returning = 0; cue.end = ctx.currentTime + 0.08; return; }
      const excludeLast = lastClip >= 0 && vocalClips.length > 1;
      let index = Math.floor(Math.random() * (vocalClips.length - Number(excludeLast)));
      if (excludeLast && index >= lastClip) index++;
      playVocal(cue, buffer, vocalClips[index]);
      lastClip = index;
    }).catch(error => {
      if (bell === cue) resetBell();
      console.warn('Timbre: no se pudo reproducir la voz', error);
    });
  }
  function playVocal(cue, buffer, clip) {
    const now = ctx.currentTime;
    const answer = now + 0.62;
    const end = answer + clip.duration;
    cue.returning = end + 0.85;                        // vuelve el ambiente mientras queda la cola de reverberación

    if (!reverbBuffer) {
      const scale = Math.sqrt(3 * 4.3 / ctx.sampleRate);
      reverbBuffer = sound(3.1, t => {
        if (t < 0.035) return 0;
        return scale * (Math.random() * 2 - 1) * Math.exp(-2.15 * (t - 0.035));
      });
    }
    const reverb = ctx.createConvolver();
    reverb.normalize = false;
    reverb.buffer = reverbBuffer;
    const wet = ctx.createGain(), direct = ctx.createGain();
    wet.gain.value = 0.95;
    direct.gain.value = 0.10;
    reverb.connect(wet); wet.connect(cue.output); direct.connect(cue.output);

    const envelope = ctx.createGain();
    const fade = Math.min(0.18, clip.duration / 3);
    envelope.gain.setValueAtTime(0, answer);
    envelope.gain.linearRampToValueAtTime(1, answer + fade);
    envelope.gain.setValueAtTime(1, end - fade);
    envelope.gain.linearRampToValueAtTime(0, end);
    const highpass = ctx.createBiquadFilter(), lowpass = ctx.createBiquadFilter();
    highpass.type = 'highpass'; highpass.frequency.value = 210;
    lowpass.type = 'lowpass'; lowpass.frequency.value = 3200;
    envelope.connect(highpass); highpass.connect(lowpass);
    lowpass.connect(direct); lowpass.connect(reverb);
    cue.sources.push(play(buffer, envelope, answer, clip.offset, clip.duration));
    cue.end = end + reverbBuffer.duration + 0.05;
  }
  function stopBell() {
    if (!bell) return;
    for (const source of bell.sources) source.stop();
    bell.output.disconnect();
    bell = null;
  }
  function resetBell() {
    stopBell();
    setBellDucking(false);
  }
  function setBellDucking(ducking) {
    if (ducking === bellDucking) return;
    bellDucking = ducking;
    bellDuckGain.gain.setTargetAtTime(ducking ? BELL_AMBIENCE : 1, ctx.currentTime, ducking ? 0.24 : 0.62);
  }
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  function update(dt) {
    if (!ctx) return;
    if (bell) {
      if (ctx.currentTime >= bell.end) stopBell();
      else bell.output.gain.value = narr.muted ? 0 : BELL_VOL;
    }
    // La pista sigue corriendo durante el fundido, con su volumen de zona.
    setBellDucking(Boolean(bell && ctx.currentTime < bell.returning));
    const z = player.z, atStart = Math.abs(player.x) < 0.01 && Math.abs(z - 40) < 0.01;   // posición inicial (también tras reiniciar)
    if (atStart) { moved = false; hgDone = false; } else moved = true;                  // el primer paso lo activa (al reiniciar se rearma)
    if (lit.pyr) hgDone = true;                                                         // al interactuar con el reloj de arena el exterior se despide para siempre
    const lvl = ROOM1_VOL + (VOL - ROOM1_VOL) * cl((z - (Z_HOUSE - Z_FADE_LEN)) / Z_FADE_LEN, 0, 1);
    const gate = moved && !hgDone ? cl((z - (Z_R1_END - 1)) / 1, 0, 1) : 0;
    const goal = gate * lvl * (narr.muted ? 0 : 0.5 + 0.5 * narr.duck);                 // baja un poco mientras habla la narración; mudo con el resto
    v += (goal - v) * Math.min(1, dt * (goal > v ? FADE_IN : hgDone ? 1.5 : 6));   // al encender el reloj se apaga con un fade out lento (≈ 2 s) mientras entra su ambiente
    if (gate > 0.001 && !src && buf) { src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(g); src.start(); }   // arranca desde el principio
    else if (src && gate <= 0.001 && v < 0.002) { try { src.stop(); src.disconnect(); } catch (_) {} src = null; }
    g.gain.setTargetAtTime(v, ctx.currentTime, 0.04);
  }
  return { init, update, ring, resetBell };
})();
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, () => extAmb.init(), { passive: true }));

// ---- Ambiente del reloj de arena: "Reloj de arena" en loop mientras el reloj está encendido (al interactuar con él) ----
// Se oye en la sala 1 y, más suave, en la sala de la vela hasta encender la vela (ahí hace fade out lento y entra el ambiente de la vela). Al apagar el reloj hace fade out.
const hgAmb = (function () {
  const VOL = 0.7;                                    // volumen de la pista
  const FADE_IN = 1.2, FADE_OUT = 5, FADE_CANDLE = 1.5;   // velocidades de fade (menor = más lento); FADE_CANDLE: despedida al encender la vela (~2 s)
  const R2_K = 0.5;                                   // en la sala de la vela suena a este factor del volumen de la sala 1
  const SRC = recursosAntesDeAudio["ambientes-5"];
  let ctx = null, buf = null, src = null, g = null, v = 0;
  function b64buf(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function init() {
    if (ctx) { try { if (ctx.state !== 'running') ctx.resume(); } catch (_) {} return; }
    try {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
      const AC = window.AudioContext || window.webkitAudioContext; ctx = trackAudio(new AC());
      g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination);
      const bad = e => { buf = null; console.warn('Ambiente del reloj de arena: no se pudo decodificar', e); };
      try { const p = ctx.decodeAudioData(b64buf(SRC.split(',')[1]), b => { buf = b; }, bad); if (p && p.catch) p.catch(bad); } catch (e) { bad(e); }
      ctx.resume();
    } catch (e) { ctx = null; console.warn('Ambiente del reloj de arena: Web Audio no disponible', e); }
  }
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  function update(dt) {
    if (!ctx) return;
    const z = player.z;
    const lvl = R2_K + (1 - R2_K) * cl((z + 17.5) / 1.5, 0, 1);   // 1 en la sala 1 -> R2_K en la sala de la vela
    const near = lvl * cl((z + 33) / 1, 0, 1) * cl((0.5 - z) / 0.35, 0, 1);   // se corta al salir de la sala de la vela (z=-32) o al salir de la casa (z=0)
    const gate = lit.pyr && !lit.candle ? near : 0;       // al encender la vela se despide
    const goal = gate * VOL * (narr.muted ? 0 : 0.5 + 0.5 * narr.duck);   // baja un poco mientras habla la narración; mudo con el resto
    v += (goal - v) * Math.min(1, dt * (goal > v ? FADE_IN : lit.candle ? FADE_CANDLE : FADE_OUT));
    if (gate > 0.001 && !src && buf) { src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(g); src.start(); }   // arranca desde el principio al encender
    else if (src && gate <= 0.001 && v < 0.002) { try { src.stop(); src.disconnect(); } catch (_) {} src = null; }
    g.gain.setTargetAtTime(v, ctx.currentTime, 0.04);
  }
  return { init, update };
})();
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, () => hgAmb.init(), { passive: true }));

// ---- Ambiente de la habitación de la espiral: "Habitacion espiral" en loop desde que se baja la vela en el pedestal (fade in corto) ----
// Se apaga si vuelves a tomar la vela, al salir de la sala (stems / pasillo) y al terminar la experiencia.
const spAmb = (function () {
  const VOL = 0.6;                                    // volumen de la pista
  const FADE_IN = 8, FADE_OUT = 4;                    // fade in corto (≈ 0,4 s); fade out normal
  const X0 = -8.15, X1 = 12.15, Z0 = ZB - 0.2, Z1 = ZF + 0.15, M = 2;   // sala de la espiral; M = margen de fade al salir
  let stemTaken = false;                              // ya se activó algún stem
  const SRC = recursosAntesDeAudio["ambientes-6"];
  let ctx = null, buf = null, src = null, g = null, v = 0;
  function b64buf(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function init() {
    if (ctx) { try { if (ctx.state !== 'running') ctx.resume(); } catch (_) {} return; }
    try {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
      const AC = window.AudioContext || window.webkitAudioContext; ctx = trackAudio(new AC());
      g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination);
      const bad = e => { buf = null; console.warn('Ambiente de la espiral: no se pudo decodificar', e); };
      try { const p = ctx.decodeAudioData(b64buf(SRC.split(',')[1]), b => { buf = b; }, bad); if (p && p.catch) p.catch(bad); } catch (e) { bad(e); }
      ctx.resume();
    } catch (e) { ctx = null; console.warn('Ambiente de la espiral: Web Audio no disponible', e); }
  }
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  function update(dt) {
    if (!ctx) return;
    const x = player.x, z = player.z;
    if (!lit.spiral) stemTaken = false;
    else if (!stemTaken && [0, 1, 2, 3].some(i => stems.isOn(i))) stemTaken = true;   // al activar el primer stem, el ambiente se despide
    // Al pasar a la sala de los stems (x < X0) el ambiente sigue sonando, más bajo (−6 dB), hasta activar el primer stem; sin stems activos no se corta al cruzar la puerta
    const xl = stemTaken ? cl((x - (X0 - M)) / M, 0, 1) : cl((x + 34) / 2, 0, 1);   // izquierda: sala de los stems (hasta la pared de la cerradura, x = -32)
    const inside = xl * cl(((X1 + M) - x) / M, 0, 1) * cl((z - (Z0 - M)) / M, 0, 1) * cl(((Z1 + M) - z) / M, 0, 1);
    const stemsRoomK = cl((X0 - x) / 2, 0, 1);   // 0 en la espiral, 1 dentro de la sala de los stems
    const gate = lit.spiral && !narr.ending ? inside : 0;   // activa mientras la vela está en el pedestal
    const goal = gate * VOL * (1 - 0.5 * stemsRoomK) * (narr.muted ? 0 : 0.5 + 0.5 * narr.duck);   // baja un poco mientras habla la narración; mudo con el resto
    v += (goal - v) * Math.min(1, dt * (goal > v ? FADE_IN : narr.ending ? 0.8 : FADE_OUT));
    if (gate > 0.001 && !src && buf) { src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(g); src.start(); }   // arranca desde el principio al dejar la vela
    else if (src && gate <= 0.001 && v < 0.002) { try { src.stop(); src.disconnect(); } catch (_) {} src = null; }
    g.gain.setTargetAtTime(v, ctx.currentTime, 0.04);
  }
  return { init, update };
})();
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, () => spAmb.init(), { passive: true }));

