// ---- Culling por habitaciones: no se dibuja lo que no se puede ver (mismo contenido, menos trabajo) ----
// bit0 = exterior, 1 = sala 1, 2 = sala 2, 3 = pasillo, 4 = sala espiral, 5 = sala stems
const ROOM_KEYS = ['r1', 'r2', 'cor', 'r3', 'r4', 'r5'];
const ROOMS = { r1: [-8.15, 8.15, -16.15, 0.15], r2: [-8.15, 8.15, -32.15, -15.85], cor: [-12.15, 12.15, -95.1, -31.85],
                r3: [-8.15, 12.15, ZB - 0.2, ZF + 0.15], r4: [-32.1, -7.85, ZC - 10.1, ZC + 10.1], r5: [-(X_W + 0.02 + CH_D + 0.1), -32.1, ZC - 3.25, ZC + 3.25] };   // r4 y r5 (annex) ahora a la izquierda
const doorGroups = new Set(doors.map(d => d.g));

// ---- Sala previa al pasillo: a oscuras (solo la vela en la mano), vacía y más grande que las anteriores. Sus dos puertas llevan directamente al pasillo (lógica espacial imposible) y al entrar ya no se puede volver ----
const pre = (function () {
  const wn = wall2, fl = candleOnly(0x342c2c), ce = candleOnly(0x2a1f22);
  const Z1 = -48, DX = 4.5, HX = 12, H = 7.5;   // H: altura de la sala (techo muy alto: la vela no lo alcanza)   // HX = eje de las paredes laterales: la sala mide ~23,7 x 16 m (las anteriores, 16 x 16)
  const EW = HX + 0.15 - 5.3, EC = (HX + 0.15 + 5.3) / 2;   // tramos de la pared del fondo, a ambos lados de las dos puertas
  const FW = HX + 0.15 - 8, FC = (HX + 0.15 + 8) / 2;       // tramos de la pared de entrada que sobresalen del ancho de la sala de la vela
  addBox(0.3, H, 16, -HX, H / 2, -40, wn); addBox(0.3, H, 16, HX, H / 2, -40, wn);                                   // paredes laterales
  addBox(FW, H, 0.3, -FC, H / 2, -32, wn); addBox(FW, H, 0.3, FC, H / 2, -32, wn);
  addBox(16, H - 3.45, 0.3, 0, (3.45 + H) / 2, -32, wn, false);   // sobre la pared de la sala de la vela (empieza 5 cm más abajo, dentro del muro, para no dejar rendija)                                   // pared de entrada (a los lados de la puerta de la sala de la vela)
  addBox(EW, H, 0.3, -EC, H / 2, Z1, wn); addBox(7.4, H, 0.3, 0, H / 2, Z1, wn); addBox(EW, H, 0.3, EC, H / 2, Z1, wn);   // pared del fondo con dos huecos de puerta
  addBox(1.6, 1.1, 0.3, -DX, 2.95, Z1, wn, false); addBox(1.6, 1.1, 0.3, DX, 2.95, Z1, wn, false);
  addBox(1.6, H - 3.45, 0.3, -DX, (3.45 + H) / 2, Z1, wn, false); addBox(1.6, H - 3.45, 0.3, DX, (3.45 + H) / 2, Z1, wn, false);   // pared sobre los dinteles                    // dinteles
  addBox(2 * HX + 0.6, 0.2, 16.3, 0, H + 0.1, -40.15, ce, false);
  // Piso pulido, casi espejo: translúcido (deja ver las copias invertidas de paredes, cuadros y vela que hay debajo) con reflectividad de Fresnel (más espejo cuanto más rasante) y brillo de la llama
  const floorM = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uC: { value: new THREE.Color(0x1c1618) }, uI: { value: 0 }, uA: { value: 0 }, uP: candleLP, uR: candleR, uTq: TORCH_U },
    depthWrite: false,   // el piso translúcido no escribe profundidad: no tapa el reflejo de la vela que hay bajo él
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: TORCH_DECL + 'uniform vec3 uC; uniform float uI; uniform float uA; uniform vec3 uP; uniform float uR; varying vec3 vP; void main(){ vec3 L = uP - vP; float d = length(L); vec3 Ln = L/d; float att = clamp(1. - d/uR, 0., 1.); vec3 V = normalize(cameraPosition - vP); float fres = pow(1. - max(V.y, 0.), 3.); float refl = clamp(.16 + .75*fres, 0., .92); vec3 Rr = reflect(-Ln, vec3(0.,1.,0.)); float sp = pow(max(dot(Rr, V), 0.), 60.); vec3 c = uC*(uA + vec3(1.,.63,.25)*uI*att*(0.3+0.7*max(Ln.y, 0.))) + vec3(1.,.7,.35)*uI*att*sp*.6 + uC*torchL(vP, vec3(0.,1.,0.))*1.5; gl_FragColor = vec4(linearToOutputTexel(vec4(c,1.)).rgb, 1. - refl); }'
  });
  r2Mats.push(floorM);
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(2 * HX - 0.3, 16.15), floorM); f1.userData.noMirror = true; f1.renderOrder = 1; f1.rotation.x = -Math.PI / 2; f1.position.set(0, 0.01, -40.075); scene.add(f1);
  // Acabados decorativos de sala 3; sin colisiones ni cambios de iluminación.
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
    panelRun(-11.85,-40,15.7,Math.PI/2); panelRun(11.85,-40,15.7,-Math.PI/2);
    for(const [a,b] of [[-11.85,-.8],[.8,11.85]]) panelRun((a+b)/2,-32.15,b-a,Math.PI);
    for(const [a,b] of [[-11.85,-5.3],[-3.7,3.7],[5.3,11.85]]) panelRun((a+b)/2,-47.85,b-a,0);
  }
  const dd = [makeDoor(Z1, 1, -DX), makeDoor(Z1, 1, DX)];
  dd.forEach(d => {
    d.vm = 1 << 3; d.free = true; doorGroups.add(d.g);   // se ven junto con el pasillo; no esperan la narración
    d.g.traverse(o => { if (o.isMesh) o.material = candleOnly(o.material.color.getHex()); });
  });

  // Detrás de cada puerta hay una copia exacta del arranque del pasillo (suelo de ajedrez, cortinas y paredes en fase con el real).
  // Al avanzar unos metros, el jugador se desplaza en x hasta el pasillo verdadero sin que se note: las dos puertas dan al mismo pasillo.
  // Las copias terminan después del traslado al pasillo real y antes del nicho XI.
  const DZ0 = -51.85 + 3 * 1.3, DZ1 = -60.5, DL = DZ0 - DZ1, DCZ = (DZ0 + DZ1) / 2;   // el suelo empieza en fase con el del pasillo real (período 1,3 m)
  const ceilM = new THREE.MeshStandardMaterial({ color: 0x1d1618 });
  const dup = [];   // piezas de las copias del pasillo (las usa el reflejo del piso para mostrar lo que hay tras las puertas)
  function curtainAt(side, cx) {
    const geo = new THREE.PlaneGeometry(DL - 0.4, 3.3, Math.round(DL * 14), 1);
    geo.rotateY(Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, Math.sin((p.getZ(i) + DCZ - CORR_CZ) * 7) * 0.07);   // misma onda que la cortina real (según z del mundo)
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x8b0f1a, roughness: 0.85, side: THREE.DoubleSide }));
    m.position.set(cx + side * 1.17, 1.75, DCZ); scene.add(m); dup.push(m);
    dup.push(addBox(0.06, 0.06, DL - 0.2, cx + side * 1.19, 3.45, DCZ, rodMat, false));
  }
  const xs = [-DX, DX];
  // Prolongación visual hasta el fondo del pasillo. No añade colisiones a los nichos del pasillo real.
  const vista = new THREE.Group();
  vista.userData.roomMask = 1 << 3;
  scene.add(vista);
  const vistaInterior = new THREE.Group();
  vista.add(vistaInterior);
  const vistaLength = DZ1 - CORR_Z1, vistaCenter = (DZ1 + CORR_Z1) / 2;
  const vistaFloorMap = chessTex(2, vistaLength / 1.3);
  vistaFloorMap.offset.y = DL / 1.3;
  const vistaFloor = new THREE.MeshStandardMaterial({ map: vistaFloorMap, roughness: 0.35 });
  const vistaCurtain = new THREE.MeshStandardMaterial({ color: 0x8b0f1a, roughness: 0.85 });
  function vistaBox(w, h, d, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    vistaInterior.add(mesh);
  }
  xs.forEach(cx => {
    dup.push(addBox(0.3, 3.5, DL, cx - 1.45, 1.75, DCZ, wallC), addBox(0.3, 3.5, DL, cx + 1.45, 1.75, DCZ, wallC));
    dup.push(addBox(3.2, 0.2, DL, cx, 3.6, DCZ, ceilM, false));
    const distantFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.6, vistaLength), vistaFloor);
    distantFloor.rotation.x = -Math.PI / 2;
    distantFloor.position.set(cx, 0.012, vistaCenter);
    vistaInterior.add(distantFloor);
    for (const side of [-1, 1]) vistaBox(0.3, 3.5, vistaLength, cx + side * 1.32, 1.75, vistaCenter, vistaCurtain);
    vistaBox(3.2, 0.2, vistaLength, cx, 3.6, vistaCenter, ceilM);
    // La hoja XIV queda delante del muro de la espiral, también en la vista lateral.
    const exitView = corridorExitDoor.g.clone();
    exitView.position.x += cx;
    exitView.position.z += .2;
    vistaInterior.add(exitView);
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, DL), new THREE.MeshStandardMaterial({ map: chessTex(2, DL / 1.3), roughness: 0.35 }));
    fm.rotation.x = -Math.PI / 2; fm.position.set(cx, 0.012, DCZ); scene.add(fm);
    curtainAt(-1, cx); curtainAt(1, cx);
    for(const side of [-1,1]) dup.push(corridorRodDetails(cx,side,DZ0-0.2,DZ1+0.2));
    let lampTemplate;
    for (let i = 0; i < 10; i++) {
      const z = -54.5 - i * 4;
      if (z > DZ1 + .5) {
        lampTemplate = corridorChandelier(cx, z, i);
        dup.push(lampTemplate);
      } else {
        const lamp = lampTemplate.clone();
        lamp.position.z = z;
        vistaInterior.add(lamp);
      }
    }
  });

  // Sellado: al avanzar ~2 m tras la puerta se cierran y bloquean ambas; poco después el jugador pasa al pasillo real
  let sealed = false, hintX = (Math.random() < 0.5 ? -1 : 1) * DX;   // la llama se inclina hacia una de las dos puertas (cambia en cada partida)
  function update() {
    if (!sealed) {
      for (let i = 0; i < 2; i++) if (Math.abs(player.x - xs[i]) < 1.4 && player.z < -50 && player.z > -53.5) { sealed = true; dd.forEach(d => { d.target = 0; d.locked = true; }); break; }
    } else if (player.z < -53 && player.z > -60) {
      for (const cx of xs) {
        if (Math.abs(player.x - cx) >= 2) continue;
        player.x -= cx;
        vistaInterior.visible = false;
        break;
      }
    }
  }
  function reset() { sealed = false; vistaInterior.visible = true; hintX = (Math.random() < 0.5 ? -1 : 1) * DX; dd.forEach(d => { d.locked = false; }); }
  return { update, reset, dd, dup, get hintX() { return hintX; } };
})();

// ---- Tres cuadros en la pared izquierda de la sala oscura (1, 2, 3 en el orden en que se camina hacia el fondo) ----
(function () {
  const IMGS = [recursosAntesDeEscena["sala-oscura-y-decoracion-1"], recursosAntesDeEscena["sala-oscura-y-decoracion-2"], recursosAntesDeEscena["sala-oscura-y-decoracion-3"]];
  function candleTex(tex) {   // como candleOnly, pero con textura: solo se ve con la luz de la vela
    const m = new THREE.ShaderMaterial({
      uniforms: { uM: { value: tex }, uI: { value: 0 }, uP: candleLP, uR: candleR, uTq: TORCH_U },
      vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: TORCH_DECL + 'uniform sampler2D uM; uniform float uI; uniform vec3 uP; uniform float uR; varying vec3 vP; varying vec3 vN; varying vec2 vUv; void main(){ vec3 L = uP - vP; float d = length(L); float att = clamp(1. - d/uR, 0., 1.); float df = max(dot(normalize(vN), L/d), 0.); vec3 t = pow(texture2D(uM, vUv).rgb, vec3(2.2)); vec3 c = t*(vec3(1.,.63,.25)*uI*att*(0.3+0.7*df)) + t*torchL(vP, normalize(vN)); gl_FragColor = linearToOutputTexel(vec4(c,1.)); }'
    });
    r2Mats.push(m); return m;
  }
  function candleTexRipple(tex, W, H, cen) {   // como candleTex, pero la imagen ondula en anillos alrededor de la vela cuando se acerca
    const m = new THREE.ShaderMaterial({
      uniforms: { uM: { value: tex }, uI: { value: 0 }, uP: candleLP, uR: candleR, uT: rippleT, uSize: { value: new THREE.Vector2(W, H) }, uCen: { value: cen }, uTq: TORCH_U },
      vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: TORCH_DECL + 'uniform sampler2D uM; uniform float uI, uT; uniform vec3 uP, uCen; uniform float uR; uniform vec2 uSize; varying vec3 vP; varying vec3 vN; varying vec2 vUv; void main(){ vec3 L = uP - vP; float d = length(L); float att = clamp(1. - d/uR, 0., 1.); float df = max(dot(normalize(vN), L/d), 0.);'
        + ' vec2 p = (vUv - .5)*uSize; vec2 cuv = vec2(uP.z - uCen.z, abs(uP.y) - uCen.y); vec2 rd = p - cuv; float r = length(rd) + 1e-4;'   // posición de la vela proyectada sobre la pared (u crece con +z)
        + ' float k = smoothstep(7., 1.2, d) * clamp(uI/1.2, 0., 1.);'                                                                   // 0 lejos de la vela, 1 pegado a ella
        + ' float ph = r*5. - uT*3.2; float w = sin(ph) * exp(-r*.18) * k;'
        + ' vec2 uv2 = vUv + (rd/r) * w * 0.07 / uSize;'                                                                                 // desplazamiento radial de ~7 cm
        + ' vec3 t = pow(texture2D(uM, uv2).rgb, vec3(2.2)); vec3 c = t*(vec3(1.,.63,.25)*uI*att*(0.3+0.7*df)) * (1. + .35*w) + t*torchL(vP, normalize(vN)); gl_FragColor = linearToOutputTexel(vec4(c,1.)); }'
    });
    r2Mats.push(m); return m;
  }
  const wood = candleOnly(0x4a3222), WX = -11.85;   // WX = cara interior de la pared izquierda
  [-36, -40, -44].forEach((z, i) => {
    addBox(0.08, 2.24, 1.84, WX + 0.04, 2.45, z, wood, false);   // marco
    const tex = new THREE.TextureLoader().load(IMGS[i]); tex.anisotropy = TOUCH ? 4 : 8;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.0), candleTex(tex));
    pic.position.set(WX + 0.085, 2.45, z); pic.rotation.y = Math.PI / 2; scene.add(pic);   // mira hacia +x (hacia el centro de la sala)
  });
  // Cuadro grande con el mosaico en la pared derecha (16:9), centrado en la sala
  {
    const PW = 9.6, PH = 5.4, RX = 11.85, RZ = -40, PYm = 3.75;   // RX = cara interior de la pared derecha; mosaico 16:9 agrandado (antes 5,33 x 3,0 m), centro a 2,9 m
    addBox(0.08, PH + 0.28, PW + 0.28, RX - 0.04, PYm, RZ, wood, false);   // marco
    const tex = new THREE.TextureLoader().load(recursosAntesDeEscena["sala-oscura-y-decoracion-4"]); tex.anisotropy = TOUCH ? 4 : 8;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), candleTexRipple(tex, PW, PH, new THREE.Vector3(RX, PYm, RZ)));
    pic.position.set(RX - 0.085, PYm, RZ); pic.rotation.y = -Math.PI / 2; scene.add(pic);   // mira hacia -x (hacia el centro de la sala)
  }
  // Dos cuadros medianos a los costados de la puerta de entrada (pared de entrada, lado de la sala oscura), mirando hacia el fondo
  {
    const EZ = -32.15, S = 2.0, IM2 = [recursosAntesDeEscena["sala-oscura-y-decoracion-5"], recursosAntesDeEscena["sala-oscura-y-decoracion-6"]];   // EZ = cara interior de la pared de entrada; el primero queda a la izquierda al mirar la puerta desde adentro
    [3.6, -3.6].forEach((x, i) => {
      addBox(S + 0.24, S + 0.24, 0.08, x, 2.45, EZ - 0.04, wood, false);   // marco
      const tex = new THREE.TextureLoader().load(IM2[i]); tex.anisotropy = TOUCH ? 4 : 8;
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(S, S), candleTex(tex));
      pic.position.set(x, 2.45, EZ - 0.085); pic.rotation.y = Math.PI; scene.add(pic);   // mira hacia -z (hacia el fondo de la sala)
    });
  }
  // Tres cuadros en la pared de las dos puertas: a los costados y en el medio (de izquierda a derecha al mirar la pared)
  {
    const BZ = -47.85, S = 2.2, IM3 = [recursosAntesDeEscena["sala-oscura-y-decoracion-7"], recursosAntesDeEscena["sala-oscura-y-decoracion-8"], recursosAntesDeEscena["sala-oscura-y-decoracion-9"]];   // BZ = cara interior de la pared del fondo
    [-8.5, 0, 8.5].forEach((x, i) => {
      addBox(S + 0.24, S + 0.24, 0.08, x, 2.45, BZ + 0.04, wood, false);   // marco
      const tex = new THREE.TextureLoader().load(IM3[i]); tex.anisotropy = TOUCH ? 4 : 8;
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(S, S), candleTex(tex));
      pic.position.set(x, 2.45, BZ + 0.085); scene.add(pic);   // mira hacia +z (hacia la entrada de la sala)
    });
  }
  // Cuadro (antes en la sala de la vela): ahora en la pared de entrada de la sala oscura (la de la puerta de entrada), a la derecha de la puerta
  {
    const S = 2.8, EX2 = 8.3, EZ2 = -32.15;   // EZ2 = cara interior de la pared de entrada de la sala oscura; EX2 = centro del cuadro (fuera de los cuadros medianos de x = ±3,6)
    addBox(S + 0.28, S + 0.28, 0.08, EX2, 2.45, EZ2 - 0.04, wood, false);   // marco
    const tex = new THREE.TextureLoader().load(recursosAntesDeEscena["sala-oscura-y-decoracion-10"]); tex.anisotropy = TOUCH ? 4 : 8;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(S, S), candleTex(tex));
    pic.position.set(EX2, 2.45, EZ2 - 0.085); pic.rotation.y = Math.PI; scene.add(pic);   // mira hacia -z (hacia el fondo de la sala)
  }
  // Cuadro (antes en la sala de la vela): ahora en la pared de entrada de la sala oscura, a la izquierda de la puerta
  {
    const S = 2.8, LX = -8.3, LZ = -32.15;   // LZ = cara interior de la pared de entrada de la sala oscura; LX = centro del cuadro
    addBox(S + 0.28, S + 0.28, 0.08, LX, 2.45, LZ - 0.04, wood, false);   // marco
    const tex = new THREE.TextureLoader().load(recursosAntesDeEscena["sala-oscura-y-decoracion-11"]); tex.anisotropy = TOUCH ? 4 : 8;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(S, S), candleTex(tex));
    pic.position.set(LX, 2.45, LZ - 0.085); pic.rotation.y = Math.PI; scene.add(pic);   // mira hacia -z (hacia el fondo de la sala)
  }
})();

// ---- Reflejo del piso pulido de la sala oscura: copias invertidas (bajo el piso) de paredes, cuadros, vela y llama, iluminadas por una vela "espejada" ----
const refl3 = (function () {
  const LPm = { value: new THREE.Vector3() }, box = new THREE.Box3(), ctr = new THREE.Vector3();
  function mirrorMat(m) {
    const pic = !!m.uniforms.uM;   // pinturas: el reflejo solo se ve donde la vela las ilumina (sin luz no deja silueta oscura sobre el piso)
    const BLUR = '.007';   // radio del desenfoque del reflejo (fracción de la imagen); más alto = menos nítido
    const fs = pic ? m.fragmentShader
      .replace('gl_FragColor = linearToOutputTexel(vec4(c,1.));', 'gl_FragColor = linearToOutputTexel(vec4(c,1.)); gl_FragColor.a = smoothstep(0., .02, max(c.r, max(c.g, c.b)));')
      .replace(/texture2D\(uM, (vUv|uv2)\)/, 'blurTex($1)')
      .replace('void main(){', 'vec4 blurTex(vec2 q){ vec4 a = vec4(0.); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) a += texture2D(uM, q + vec2(float(i), float(j)) * ' + BLUR + '); return a / 9.; } void main(){')
      : m.fragmentShader;
    return new THREE.ShaderMaterial({ uniforms: Object.assign({}, m.uniforms, { uP: LPm }), vertexShader: m.vertexShader, fragmentShader: fs, side: m.side, transparent: pic || m.transparent });
  }   // comparte uniformes y texturas; solo cambia la posición de la luz
  function mirror(o, mat) { const c = new THREE.Mesh(o.geometry, mat); c.position.copy(o.position); c.rotation.copy(o.rotation); c.scale.copy(o.scale); c.position.y *= -1; c.scale.y *= -1; return c; }
  scene.children.slice().forEach(o => {
    if (!o.isMesh || o.userData.noMirror || !o.material || !o.material.isShaderMaterial || o.material.uniforms.uP !== candleLP) return;
    if (!o.material.uniforms.uM) return;   // el piso solo refleja las pinturas: ni marcos, ni paredes, ni techo ni puertas
    box.setFromObject(o); box.getCenter(ctr);
    if (ctr.z < -48.3 || ctr.z > -31.8 || Math.abs(ctr.x) > 12.3 || box.min.y > 3.0) return;   // solo lo que hay en la sala oscura (no el techo ni la parte alta de los muros)
    scene.add(mirror(o, mirrorMat(o.material)));
  });
  function syncDoors() {}   // sin reflejo de puertas ni del arranque del pasillo
  const flameM = mirror(flame, flame.material), candleM = mirror(candle, mirrorMat(candle.material));
  flameM.userData.noCull = candleM.userData.noCull = true;
  flameM.material = flame.material.clone(); flameM.material.transparent = true; flameM.material.depthWrite = false; flameM.material.blending = THREE.AdditiveBlending;
  candleM.material.transparent = true;
  flameM.renderOrder = candleM.renderOrder = 5;   // después del piso (renderOrder 1): el reflejo de la vela no queda tapado por el suelo
  scene.add(flameM, candleM);
  return { LPm, flameM, candleM, syncDoors };
})();

// ---- Dos cuadros más en la pared del fondo de la sala de la espiral (a ambos lados de la espiral) ----
(function () {
  const IMG = [recursosAntesDeEscena["sala-oscura-y-decoracion-12"], recursosAntesDeEscena["sala-oscura-y-decoracion-13"]];   // 1: "Puedo imaginar…" · 2: "Vuelvo a desear…"
  const PW = 3.6, PH = 4.5, PY = 3.25;   // mismo tamaño y altura que los cuadros de la pared derecha (4:5)
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.8 });
  const BZin = ZB + 0.15;   // cara interior de la pared del fondo
  [[-4.6, BZin, 1], [4.6, BZin, 1]].forEach(([x, zf, dir], i) => {   // dir: +1 mira hacia +z (pared del fondo)
    addBox(PW + 0.28, PH + 0.28, 0.08, x, PY, zf + dir * 0.04, wood, false);   // marco
    const tex = new THREE.TextureLoader().load(IMG[i]); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = TOUCH ? 4 : 8;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    pic.position.set(x, PY, zf + dir * 0.085); pic.rotation.y = dir > 0 ? 0 : Math.PI; scene.add(pic);
    if (i === 1) {
      // Tilde manuscrita sobre la E de «Qué lío», en coordenadas de la ilustración.
      const accent = new THREE.Shape();
      accent.moveTo(0, 0);
      accent.quadraticCurveTo(1, 8, 10, 16);
      accent.quadraticCurveTo(10, 7, 0, 0);
      const ink = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 1 });
      ink.color.convertSRGBToLinear();
      const mark = new THREE.Mesh(new THREE.ShapeGeometry(accent), ink);
      mark.position.set(PW * (801 / 1080 - .5), PH * (.5 - 1198 / 1350), .003);
      mark.scale.set(PW / 1080, PH / 1350, 1);
      pic.add(mark);
    }
  });
})();

// ---- Tres cuadros grandes en la pared derecha de la sala de la espiral (1, 2, 3 en el orden en que se camina hacia el fondo) ----
(function () {
  const IMG = [recursosAntesDeEscena["sala-oscura-y-decoracion-14"],recursosAntesDeEscena["sala-oscura-y-decoracion-15"],recursosAntesDeEscena["sala-oscura-y-decoracion-16"]];
  const RX = 11.85, PW = 3.6, PH = 4.5, PY = 3.25;   // RX = cara interior de la pared derecha; cuadros 4:5 con el centro a 2,7 m
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.8 });
  [ZC + 5.2, ZC, ZC - 5.2].forEach((z, i) => {
    addBox(0.08, PH + 0.28, PW + 0.28, RX - 0.04, PY, z, wood, false);   // marco
    const tex = new THREE.TextureLoader().load(IMG[i]); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = TOUCH ? 4 : 8;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    pic.position.set(RX - 0.085, PY, z); pic.rotation.y = -Math.PI / 2; scene.add(pic);   // mira hacia -x (hacia el centro de la sala)
  });
})();

// ---- Dos cuadros en la pared de la puerta a la siguiente sala (fondo de la primera): triángulo a la izquierda, cerradura a la derecha ----
(function () {
  const IMG = [recursosAntesDeEscena["sala-oscura-y-decoracion-17"],recursosAntesDeEscena["sala-oscura-y-decoracion-18"]];
  const S = 1.44, PY = 1.75, BZs = -15.85, PX = 4.4;   // cuadros cuadrados de 2,8 m en la pared del fondo (cara interior z = -15,85), centrados a cada lado de la puerta
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.8 });
  [[-1, 0], [1, 1]].forEach(([side, i]) => {
    addBox(S + 0.28, S + 0.28, 0.08, side * PX, PY, BZs + 0.04, wood, false);   // marco
    const tex = new THREE.TextureLoader().load(IMG[i]); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = TOUCH ? 4 : 8;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    pic.position.set(side * PX, PY, BZs + 0.085); scene.add(pic);   // mira hacia +z (hacia la entrada de la sala)
  });
})();

// ---- Dos palmeras a los costados de la pirámide ----
(function () {
  const tc = document.createElement('canvas'); tc.width = 64; tc.height = 128; const tg = tc.getContext('2d');
  tg.fillStyle = '#6b5238'; tg.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 16) { tg.fillStyle = 'rgba(30,20,10,.55)'; tg.fillRect(0, y, 64, 4); tg.fillStyle = 'rgba(180,150,110,.25)'; tg.fillRect(0, y + 5, 64, 3); }   // anillos del tronco
  for (let i = 0; i < 300; i++) { tg.fillStyle = 'rgba(40,28,16,' + Math.random() * 0.25 + ')'; tg.fillRect(Math.random() * 64, Math.random() * 128, 1 + Math.random() * 2, 2 + Math.random() * 6); }
  const trunkTex = new THREE.CanvasTexture(tc); trunkTex.wrapS = trunkTex.wrapT = THREE.RepeatWrapping; trunkTex.encoding = THREE.sRGBEncoding;
  const trunkMat = new THREE.MeshStandardMaterial({ map: trunkTex, emissive: 0xffffff, emissiveMap: trunkTex, emissiveIntensity: 0.2, roughness: 1 });
  const fc = document.createElement('canvas'); fc.width = 128; fc.height = 512; const fg = fc.getContext('2d');   // hoja: nervio central y hojuelas inclinadas hacia la punta
  fg.lineCap = 'round';
  for (let y = 8; y < 504; y += 11) {
    const w = 58 * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, y / 512) * 0.95 + 0.1)) ;
    fg.strokeStyle = 'hsl(' + (100 + Math.random() * 14) + ',' + (45 + Math.random() * 12) + '%,' + (36 + Math.random() * 12) + '%)'; fg.lineWidth = 6;
    fg.beginPath(); fg.moveTo(64, y); fg.lineTo(64 - w, y + w * 0.95); fg.moveTo(64, y); fg.lineTo(64 + w, y + w * 0.95); fg.stroke();
  }
  fg.strokeStyle = '#5a8a34'; fg.lineWidth = 7; fg.beginPath(); fg.moveTo(64, 0); fg.lineTo(64, 512); fg.stroke();
  const frondTex = new THREE.CanvasTexture(fc); frondTex.encoding = THREE.sRGBEncoding; frondTex.anisotropy = TOUCH ? 4 : 8;
  const frondMat = new THREE.MeshStandardMaterial({ map: frondTex, emissive: 0xffffff, emissiveMap: frondTex, emissiveIntensity: 0.5, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });   // brillo propio: se ven bien iluminadas desde lejos
  const frondGeo = (function () {   // tira curva: sube un poco y cae hacia la punta
    const S = 10, p = [], u = [], idx = [];
    for (let j = 0; j <= S; j++) { const t = j / S, cx = t * 3.4, cy = 0.35 * t - 1.5 * t * t; p.push(cx, cy, -0.95, cx, cy, 0.95); u.push(0, 1 - t, 1, 1 - t); if (j < S) { const a = 2 * j; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  })();
  const nutMat = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.7 });
  function palm(x, z, H, lean, seedYaw) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.userData.exterior = true;
    const N = 12, P = t => new THREE.Vector3(lean * t * t, H * t, 0), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < N; i++) {   // tronco curvo hecho de tramos que se afinan
      const a = P(i / N), b = P((i + 1) / N), d = b.clone().sub(a), len = d.length();
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.36 - 0.18 * (i + 1) / N, 0.36 - 0.18 * i / N, len * 1.02, 10, 1, true), trunkMat);
      seg.position.copy(a.clone().add(b).multiplyScalar(0.5)); seg.quaternion.setFromUnitVectors(up, d.normalize()); g.add(seg);
    }
    const top = P(1), crown = new THREE.Group(); crown.position.copy(top); g.add(crown);
    const NF = 13;
    for (let k = 0; k < NF; k++) {
      const f = new THREE.Mesh(frondGeo, frondMat), s = (0.85 + Math.random() * 0.35) * 1.3;
      f.rotation.set(0, seedYaw + k * 2 * Math.PI / NF + (Math.random() - 0.5) * 0.3, -0.15 + Math.random() * 0.6, 'YXZ'); f.scale.set(s, s, s); crown.add(f);
    }
    for (let k = 0; k < 5; k++) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), nutMat); const a = k * 1.25 + seedYaw; n.position.set(Math.cos(a) * 0.22, -0.18, Math.sin(a) * 0.22); crown.add(n); }
    scene.add(g);
    colliders.push({ x0: x - 0.45, x1: x + 0.45, z0: z - 0.45, z1: z + 0.45 });
  }
  palm(-16.5, 2.5, 10, -1.8, 0.3);   // a la izquierda de la pirámide, inclinada hacia afuera
  palm(16.5, 2.0, 9, 1.6, 1.1);     // a la derecha
})();

// ---- Exterior: farolas en la senda, luciérnagas sobre el pasto y una línea de árboles donde termina el pasto ----
const extAnim = [];   // animaciones del exterior (se llaman cada cuadro con el tiempo)
(function () {
  function glowTex(stops) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  // --- Farolas ---
  const haloTex = glowTex([[0, 'rgba(255,225,160,0.55)'], [0.25, 'rgba(255,185,90,0.22)'], [1, 'rgba(255,150,60,0)']]);
  const poolTex = glowTex([[0, 'rgba(255,190,100,0.25)'], [0.5, 'rgba(255,160,70,0.08)'], [1, 'rgba(255,140,60,0)']]);
  const metal = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.6, metalness: 0.5 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xa88454 });
  const poolGeo = new THREE.PlaneGeometry(5, 5), poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const halos = [];
  [8, 16, 24, 32, 40].forEach(z => [-1.5, 1.5].forEach(x => {   // luces a ras del suelo, a los bordes de la senda
    const g = new THREE.Group(); g.position.set(x, 0, z); g.userData.exterior = true;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.06, 16), lampMat); head.position.y = 0.04; g.add(head);   // foco empotrado en el suelo
    const cap = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 6, 20), metal); cap.rotation.x = Math.PI / 2; cap.position.y = 0.05; g.add(cap);   // aro metálico
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(1.0, 1.0, 1); halo.position.y = 0.15; g.add(halo); halos.push([halo, z + x]);
    const pool = new THREE.Mesh(poolGeo, poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.03, 0); pool.renderOrder = 2; g.add(pool);   // charco de luz sobre la senda
    scene.add(g);
  }));
  extAnim.push(T => { for (const [s, ph] of halos) s.material.opacity = 0.8 + 0.12 * Math.sin(T * 2.6 + ph) + 0.06 * Math.sin(T * 7.1 + ph * 2); });   // parpadeo leve de la llama

  // --- Luciérnagas ---
  {
    const FN = TOUCH ? 90 : 180, pos = new Float32Array(FN * 3), ph = new Float32Array(FN);
    for (let i = 0; i < FN; i++) {
      let x, z; do { x = (Math.random() * 2 - 1) * GR_X; z = GR_Z0 + 4 + Math.random() * (GR_Z1 - GR_Z0 - 6); } while ((z < 8 && Math.abs(x) < 14) || Math.abs(x) < 7);   // ni dentro de la casa ni cerca de la senda
      pos.set([x, 0.4 + Math.random() * 2.2, z], i * 3); ph[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const U = { uTime: { value: 0 }, uPR: { value: 1 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'attribute float aPh; uniform float uTime; uniform float uPR; varying float vA; void main(){ vec3 p = position; float t = uTime * .35 + aPh * 6.283;'
        + ' p.x += sin(t * 1.3 + aPh * 10.) * 1.2; p.z += cos(t * 1.1 + aPh * 7.) * 1.2; p.y += sin(t * 1.7 + aPh * 5.) * .4;'
        + ' vec4 mv = modelViewMatrix * vec4(p, 1.); float b = max(0., sin(uTime * (.8 + aPh * .9) + aPh * 40.)); vA = b * b * b;'
        + ' gl_PointSize = clamp(260. / -mv.z, 2., 16.) * (.6 + .8 * vA) * uPR; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); gl_FragColor = vec4(.82, 1., .4, a * a * vA); }'
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
    const g = new THREE.Group(); g.userData.exterior = true; g.add(pts); scene.add(g);
    extAnim.push(T => { U.uTime.value = T; U.uPR.value = renderer.getPixelRatio(); });
  }

  // --- Horizonte: tres capas de colinas con árboles detrás de la pirámide, cada una más clara y brumosa que la anterior (perspectiva atmosférica). Las colinas nacen de la niebla y los árboles se apoyan en ellas ---
  {
    // Los colores de vértice / instancia SÍ pasan por la codificación sRGB de salida (three r128), pero la niebla y el fondo no:
    // por eso antes las colinas salían más claras que el suelo lejano (que es niebla pura) y parecían flotar. Se pasan a lineal para que coincidan.
    const hazeC = new THREE.Color(NIGHT_HORIZON).convertSRGBToLinear(), deepC = new THREE.Color(0x0b1812).convertSRGBToLinear(), col = new THREE.Color(), smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
    const CX = 0, CZ = 10, TAU = Math.PI * 2;   // las colinas forman un anillo completo alrededor de la zona de juego (360°)
    function ridge(R, depth, hmax, t, seed, th0, th1, step) {
      const layerC = deepC.clone().lerp(hazeC, t);
      const K = [Math.round(0.045 * R), Math.round(0.11 * R), Math.round(0.23 * R)];   // frecuencias enteras: el relieve cierra sin costura al dar la vuelta
      const hOf = (a, f) => Math.max(0, hmax * (0.45 + 0.55 * (Math.sin(a * K[0] + seed) * 0.5 + Math.sin(a * K[1] + seed * 2.3) * 0.3 + Math.sin(a * K[2] + seed * 4.1) * 0.2))) * Math.sin(Math.PI * f) - 0.4;   // altura (a: ángulo, f: 0..1 en profundidad); -0.4 hunde el borde bajo el suelo
      const NA = 360, NR = 8, pos = new Float32Array((NA + 1) * (NR + 1) * 3), cols = new Float32Array(pos.length), idx = [];
      for (let i = 0; i <= NA; i++) for (let j = 0; j <= NR; j++) {
        const a = i / NA * TAU, f = j / NR, r = R + (f - 0.5) * depth, y = hOf(a, f), k = i * (NR + 1) + j;
        pos.set([CX + r * Math.sin(a), y, CZ - r * Math.cos(a)], 3 * k);
        col.copy(hazeC).lerp(layerC, smooth(0, 0.4, (y + 0.4) / hmax)); cols.set([col.r, col.g, col.b], 3 * k);   // la base se funde con la niebla
        if (i < NA && j < NR) idx.push(k, k + 1, k + NR + 1, k + 1, k + NR + 2, k + NR + 1);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.setIndex(idx);
      const hill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); hill.frustumCulled = false;
      const spots = []; for (let a0 = 0; a0 < TAU; a0 += step * 1.6 / R) { const a = a0 + Math.random() * step * 1.6 / R, f = 0.3 + Math.random() * 0.4, r = R + (f - 0.5) * depth; spots.push([CX + r * Math.sin(a), hOf(a, f) - 0.2, CZ - r * Math.cos(a)]); }
      const n = spots.length;
      const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 1, 6), new THREE.MeshBasicMaterial({ color: layerC.clone().multiplyScalar(0.8), fog: false }), n);
      const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), n * 2);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pp = new THREE.Vector3(), s = new THREE.Vector3();
      spots.forEach(([x, y, z], k) => {
        const hg = th0 + Math.random() * (th1 - th0), r = hg * (0.2 + Math.random() * 0.08), tw = hg / 10;
        m4.compose(pp.set(x, y + hg / 2, z), q.identity(), s.set(tw, hg, tw)); trunks.setMatrixAt(k, m4);
        m4.compose(pp.set(x, y + hg + r * 0.2, z), q.identity(), s.set(r, r * 0.85, r)); crowns.setMatrixAt(2 * k, m4);
        m4.compose(pp.set(x + (Math.random() - 0.5) * r, y + hg - r * 0.3, z + (Math.random() - 0.5) * r), q.identity(), s.set(r * 0.75, r * 0.65, r * 0.75)); crowns.setMatrixAt(2 * k + 1, m4);
        col.copy(layerC).offsetHSL(0, 0, (Math.random() - 0.5) * 0.025); crowns.setColorAt(2 * k, col);
        col.copy(layerC).offsetHSL(0, 0, (Math.random() - 0.5) * 0.025); crowns.setColorAt(2 * k + 1, col);
      });
      trunks.instanceMatrix.needsUpdate = crowns.instanceMatrix.needsUpdate = crowns.instanceColor.needsUpdate = true; trunks.frustumCulled = crowns.frustumCulled = false;
      const g = new THREE.Group(); g.userData.exterior = true; g.add(hill, trunks, crowns); scene.add(g);
    }
    ridge(135, 22, 6, 0.50, 1.0, 9, 14, 3.4);     // capa cercana: la más oscura
    ridge(165, 26, 10, 0.68, 2.7, 12, 19, 4.0);   // capa media
    ridge(200, 30, 16, 0.84, 4.2, 16, 26, 5.0);   // capa lejana: casi del color de la niebla
  }
})();

// ---- Tres puertas falsas en el pasillo de las cortinas (se abren y solo muestran una pared de ladrillos) ----
// Se crean al final para no alterar los índices de doors[] (la narración, la luz y el culling dependen de ellos).
(function () {
  const bc = document.createElement('canvas'); bc.width = bc.height = 256; const g = bc.getContext('2d');
  g.fillStyle = '#2a201c'; g.fillRect(0, 0, 256, 256);   // mortero
  for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
    const x = c * 64 + (r % 2 ? 32 : 0), y = r * 32, k = Math.random();
    g.fillStyle = 'hsl(' + (10 + k * 12) + ',' + (38 + k * 14) + '%,' + (22 + k * 12) + '%)'; g.fillRect(x + 2, y + 2, 60, 28);
  }
  for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.18) + ')'; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  const bt = new THREE.CanvasTexture(bc); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(1.6, 4.3); bt.encoding = THREE.sRGBEncoding; bt.anisotropy = TOUCH ? 4 : 8;
  const brickMat = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.95 });
  CORRIDOR_DOORS.forEach(({ side, z: zd, number }) => {
    const xd = side * AL_X;                        // hoja de la puerta, al fondo de su pasillito (abre hacia el pasillo del nicho, no hacia el de cortinas)
    const d = makeDoor(0, 1);
    d.g.position.set(xd, 0, zd + CD_HW); d.base = Math.PI / 2; d.dir = side; d.cx = xd; d.cz = zd; d.ax = 'x';
    d.box = { x0: xd - 0.1, x1: xd + 0.1, z0: zd - CD_HW, z1: zd + CD_HW };
    d.vm = 1 << 3; d.free = true; doorGroups.add(d.g);   // se ve junto con el pasillo; no espera la narración
    decorateCorridorDoor(d, number, side);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(2 * CD_HW, 2.4), brickMat);   // pared de ladrillos al fondo del hueco, mirando al pasillo
    addBox(0.14, 1.1, 2 * CD_HW, xd, 2.95, zd, wallC, false);   // dintel sobre la hoja: tapa el vacío entre la puerta (2,4 m) y el techo del pasillito (3,5 m)
    wall.position.set(side * 3.69, 1.2, zd); wall.rotation.y = -side * Math.PI / 2; scene.add(wall);
  });
})();

// ---- Dos dibujos en la pared de entrada: comparten un revelado de 40 segundos ----
(function () {
  const progress = { value: 0 };
  function addDrawing(source, x, height, fallbackAspect) {
    const geometry = new THREE.PlaneGeometry(1, 1);
    const u = { map: { value: null }, uP: progress };
    const mat = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D map; uniform float uP; varying vec2 vUv;' +
        'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }' +
        'void main(){' +
        '  float lum = texture2D(map, vUv).r;' +
        '  float ink = clamp((1.0 - lum) * 1.3 - 0.04, 0.0, 1.0);' +                         // tinta: lo claro (papel) queda transparente
        '  float n = h(floor(vUv * vec2(160.0, 150.0)));' +
        '  float o = 0.42 * (1.0 - ink) + 0.38 * (1.0 - vUv.y) + 0.2 * n;' +                  // orden de trazo: primero líneas oscuras, de arriba hacia abajo
        '  float q = uP * 1.12 - 0.04;' +
        '  float vis = clamp((q - o) / 0.08, 0.0, 1.0);' +
        '  gl_FragColor = vec4(vec3(0.05), ink * vis);' +
        '}'
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.rotation.y = Math.PI;
    mesh.position.set(x, 4.6, ZF - 0.16);
    mesh.scale.set(height * fallbackAspect, height, 1);
    mesh.renderOrder = 5;
    mesh.visible = false;
    scene.add(mesh);
    const texture = new THREE.TextureLoader().load(source, loaded => {
      mesh.scale.x = height * loaded.image.width / loaded.image.height;
    });
    texture.anisotropy = TOUCH ? 4 : 8;
    u.map.value = texture;
    return mesh;
  }
  const height = 8 * 1289 / 1400;
  const drawings = [
    addDrawing(recursosAntesDeEscena["sala-oscura-y-decoracion-19"], 6.2, height, 1400 / 1289),
    addDrawing('recursos/dibujo-espiral.webp', -4.325, height, 3 / 4)
  ];
  let K = 0;
  window.spiralArtStep = function (dt) {
    K += Math.max(-dt / 12, Math.min(dt / 40, (lit.spiral ? 1 : 0) - K));   // se dibuja en ~40 s; si se retoma la vela se borra en ~12 s
    progress.value = K * K * (3 - 2 * K);
    for (const mesh of drawings) mesh.visible = K > 0.001;
  };
})();

// ---- Cuatro antorchas en las esquinas de la sala de las dos puertas: se encienden al acercarles la vela (en la mano) y van iluminando la sala ----
(function () {
  const POS = [[-11.2, -33.0], [11.2, -33.0], [-11.2, -47.0], [11.2, -47.0]], LY = 2.0;
  const pm = candleOnly(0x6a5444);
  const mk = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; return m; };
  const additive = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const T = POS.map(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    g.add(mk(new THREE.CylinderGeometry(0.3, 0.34, 0.08, 16), pm, 0.04));         // base
    g.add(mk(new THREE.CylinderGeometry(0.05, 0.07, 1.5, 10), pm, 0.8));          // mástil
    g.add(mk(new THREE.CylinderGeometry(0.17, 0.08, 0.3, 14), pm, 1.62));         // copa
    const fl = new THREE.Group(); fl.position.y = 1.78;
    const f1 = mk(new THREE.ConeGeometry(0.15, 0.78, 12), additive(0xff6a1a), 0.38); f1.material.opacity = 0.55;
    const f2 = mk(new THREE.ConeGeometry(0.09, 0.5, 12), additive(0xffc060), 0.24);
    const f3 = mk(new THREE.SphereGeometry(0.38, 14, 12), additive(0xff7a20), 0.3); f3.material.opacity = 0.12;
    fl.add(f1, f2, f3); g.add(fl); scene.add(g);
    colliders.push({ x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3 });
    TORCH_U.value[i].set(x, LY, z, 0);
    return { g, fl, x, z, lit: false, k: 0 };
  });
  window.torchesReset = function () { T.forEach((t, i) => { t.lit = false; t.k = 0; t.fl.visible = false; TORCH_U.value[i].w = 0; }); if (window.chandReset) chandReset(); };
  window.torchesReset();
  window.torchIgnite = function (i) { const t = T[i]; if (!t || t.lit) return false; t.lit = true; return true; };   // se llama al interactuar (E / tocar) con la vela en la mano
  window.torchLitAt = function (i) { return !!(T[i] && T[i].lit); };
  T.forEach((t, i) => {   // cada antorcha es un "prop" interactuable (prompt, tecla E y toque)
    PROPS['torch' + i] = { x: t.x, z: t.z };
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    h.position.set(t.x, 1.5, t.z); h.userData.prop = 'torch' + i; scene.add(h); propHits.push(h);
  });
  window.torchStep = function (dt) {
    const now = performance.now() * 0.001;
    T.forEach((t, i) => {
      t.k += Math.max(-dt, Math.min(dt / 2.5, (t.lit ? 1 : 0) - t.k));    // la luz crece en ~2,5 s
      const fk = 0.9 + 0.12 * Math.sin(now * 13 + i * 2.1) + 0.06 * Math.sin(now * 31 + i * 5.3);
      const e = t.k * t.k * (3 - 2 * t.k);
      t.fl.visible = t.k > 0.01;
      t.fl.scale.set(e * (1 + 0.08 * (fk - 0.9) * 5), e * fk * 1.1, e * (1 + 0.08 * (fk - 0.9) * 5));
      TORCH_U.value[i].w = 1.7 * e * fk;
    });
    if (window.chandStep) chandStep(dt, T.every(t => t.lit));   // el candelabro de techo se enciende al encender las 4 antorchas
  };
})();

// ---- Candelabro de techo en el centro de la sala de las dos puertas: cuelga de una cadena desde el techo (y = 7,5); sin colisión. Sus 20 velas se encienden cuando están encendidas las 4 antorchas ----
(function () {
  const brass = candleOnly(0x9a7a2a), wax = candleOnly(0xe8dcc0);
  const g = new THREE.Group(); g.position.set(0, 0, -40);
  const flames = [], addMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.34, 0.4, 0.12, 20), brass, 0, 7.44, 0);                       // roseta en el techo
  for (let y = 7.3, i = 0; y > 5.55; y -= 0.16, i++) {                                            // cadena: eslabones alternados
    const l = add(new THREE.TorusGeometry(0.06, 0.016, 6, 12), brass, 0, y, 0); l.rotation.y = i % 2 ? Math.PI / 2 : 0;
  }
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 14), brass, 0, 5.45, 0);
  add(new THREE.SphereGeometry(0.2, 16, 12), brass, 0, 5.2, 0);                                   // nudo central
  add(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 10), brass, 0, 4.7, 0);                         // columna central
  add(new THREE.ConeGeometry(0.12, 0.5, 12), brass, 0, 3.85, 0).rotation.x = Math.PI;            // remate colgante
  add(new THREE.SphereGeometry(0.07, 10, 8), brass, 0, 3.55, 0);
  function tier(R, y, n, hanging) {
    const ring = add(new THREE.TorusGeometry(R, 0.04, 8, 48), brass, 0, y, 0); ring.rotation.x = Math.PI / 2;
    for (let k = 0; k < 8; k++) {                                                                 // radios desde la columna al aro
      const sp = new THREE.Group(); sp.position.set(0, y + 0.02, 0); sp.rotation.y = -k * Math.PI / 4;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, R, 6), brass); c.rotation.z = Math.PI / 2; c.position.x = R / 2; sp.add(c); g.add(sp);
    }
    for (let k = 0; k < n; k++) {                                                                 // velas (apagadas) sobre el aro
      const a = (k + (hanging ? 0.5 : 0)) * 2 * Math.PI / n, x = R * Math.cos(a), z = R * Math.sin(a);
      add(new THREE.CylinderGeometry(0.075, 0.04, 0.08, 12), brass, x, y + 0.06, z);
      add(new THREE.CylinderGeometry(0.035, 0.038, 0.3, 10), wax, x, y + 0.25, z);
      add(new THREE.ConeGeometry(0.03, 0.14, 8), brass, x, y - 0.12, z).rotation.x = Math.PI;      // pinjante bajo el aro
      const f = new THREE.Group(); f.position.set(x, y + 0.4, z);                                  // llama (oculta hasta encender)
      const fa = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 8), addMat(0xffa030)); fa.position.y = 0.09;
      const fb = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.11, 8), addMat(0xffe0a0)); fb.position.y = 0.055;
      f.add(fa, fb); f.visible = false; g.add(f); flames.push(f);
    }
  }
  tier(1.7, 4.45, 12, false);   // aro grande
  tier(0.95, 5.0, 8, true);     // aro mediano
  scene.add(g);
  const CL = TORCH_U.value[4]; CL.set(0, 4.8, -40, 0);   // luz del candelabro (entre los dos aros)
  let K = 0;
  window.chandReset = function () { K = 0; CL.w = 0; flames.forEach(f => { f.visible = false; }); };
  window.chandStep = function (dt, all) {
    K += Math.max(-dt, Math.min(dt / 3.5, (all ? 1 : 0) - K));   // se enciende en ~3,5 s
    const e = K * K * (3 - 2 * K), now = performance.now() * 0.001;
    flames.forEach((f, i) => {
      const fk = 0.92 + 0.1 * Math.sin(now * 12 + i * 1.7) + 0.05 * Math.sin(now * 29 + i * 3.1);
      f.visible = K > 0.01; f.scale.set(e, e * fk * 1.05, e);
    });
    CL.w = 2.0 * e * (0.94 + 0.06 * Math.sin(now * 9));
  };
})();

