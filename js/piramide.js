// ---- Edificio exterior: pirámide con un ojo en el centro (envuelve la casa de la entrada; el interior queda igual) ----
const pyramidShell = (function () {
  const B = 12.65, H = 18.7, CZ = -8, L = Math.hypot(B, H);   // semibase, altura, centro en z, apotema (≈ 56° de pendiente)
  const DH = 2.6, DW = 1.1;                                // hueco de entrada en la cara frontal (alto, semiancho)
  const hw = y => B * (1 - y / H);                         // semiancho de la pirámide a la altura y
  const grp = new THREE.Group();

  // Estuco azul rugoso (como la pirámide de referencia)
  const bc = document.createElement('canvas'); bc.width = bc.height = 512;
  const bg = bc.getContext('2d');
  bg.fillStyle = '#3d7db4'; bg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    bg.fillStyle = Math.random() < 0.5 ? 'rgba(150,200,240,' + (0.05 + Math.random() * 0.12) + ')' : 'rgba(10,40,90,' + (0.05 + Math.random() * 0.14) + ')';
    const s = 1 + Math.random() * 4; bg.fillRect(Math.random() * 512, Math.random() * 512, s, s);
  }
  const brick = new THREE.CanvasTexture(bc);
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.encoding = THREE.sRGBEncoding; brick.anisotropy = TOUCH ? 4 : 8;
  const stoneMat = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.95 });

  // Las 4 caras (la frontal lleva el hueco de la puerta)
  const pos = [], uv = [];
  const PT = {
    front: (s, y) => [s, y, CZ + hw(y)], back: (s, y) => [s, y, CZ - hw(y)],
    right: (s, y) => [hw(y), y, CZ + s], left: (s, y) => [-hw(y), y, CZ + s]
  };
  const NRM = { front: [0, B, H], back: [0, B, -H], right: [H, B, 0], left: [-H, B, 0] };
  function tri(face, a, b, c) {                            // a, b, c = [s, y]; se orienta solo hacia afuera
    const V = [a, b, c], P = V.map(v => PT[face](v[0], v[1])), n = NRM[face];
    const e1 = P[1].map((q, i) => q - P[0][i]), e2 = P[2].map((q, i) => q - P[0][i]);
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const order = (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2]) >= 0 ? [0, 1, 2] : [0, 2, 1];
    for (const i of order) { pos.push(...P[i]); uv.push(V[i][0] / 6, V[i][1] * L / H / 6); }
  }
  for (const f of ['back', 'right', 'left']) tri(f, [-B, 0], [B, 0], [0, H]);
  const hd = hw(DH);
  tri('front', [-B, 0], [-DW, 0], [-DW, DH]); tri('front', [-B, 0], [-DW, DH], [-hd, DH]);
  tri('front', [DW, 0], [B, 0], [hd, DH]);    tri('front', [DW, 0], [hd, DH], [DW, DH]);
  tri('front', [-hd, DH], [hd, DH], [0, H]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  grp.add(new THREE.Mesh(geo, stoneMat));

  // Túnel de entrada: del hueco de la pirámide hasta la puerta de la casa
  const zf0 = CZ + B, zfd = CZ + hw(DH), zw = 0.15;
  const sideMat = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.95, side: THREE.DoubleSide });
  function sideWall(x) {
    const v = [[x, 0, zw], [x, 0, zf0], [x, DH, zfd], [x, DH, zw]], p = [], u = [];
    for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...v[i]); u.push(v[i][2] / 6, v[i][1] / 6); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.computeVertexNormals();
    return new THREE.Mesh(g, sideMat);
  }
  grp.add(sideWall(-DW), sideWall(DW));
  function panel(w, h, x, y, z, rx, ry) {                  // plano con el mismo estuco azul de la pirámide (mismo tamaño de grano)
    const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 6, u.getY(i) * h / 6);
    const m = new THREE.Mesh(g, stoneMat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); grp.add(m); return m;
  }
  panel(2 * DW, zfd - zw, 0, DH, (zw + zfd) / 2, Math.PI / 2);          // techo del túnel
  panel(2 * DW, zf0 - zw, 0, 0.025, (zw + zf0) / 2, -Math.PI / 2);      // suelo del túnel
  // Bordes de la puerta de la casa en el mismo azul: jambas y dintel hacia el túnel, y el grosor del hueco
  panel(0.3, DH, -0.95, DH / 2, zw + 0.01);  panel(0.3, DH, 0.95, DH / 2, zw + 0.01);
  panel(1.6, DH - 2.4, 0, (DH + 2.4) / 2, zw + 0.01);
  panel(0.3, 2.4, -0.79, 1.2, 0, 0, Math.PI / 2); panel(0.3, 2.4, 0.79, 1.2, 0, 0, -Math.PI / 2);
  panel(1.6, 0.3, 0, 2.39, 0, Math.PI / 2);

  // El ojo en relieve (3D), en el centro de la cara frontal: globo circular blanco, pupila al frente y párpado azul
  const EY = 8.58;                                          // altura del centro del ojo sobre el suelo
  const SX = 1.7, SY = 1.7, SZ = 1.7, ZC0 = -0.3;          // el globo es una esfera (el párpado puede girar a su alrededor sin atravesarlo)
  const eyeG = new THREE.Group();
  const ballM = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.3 }));
  ballM.scale.set(SX, SY, SZ); ballM.position.z = ZC0; eyeG.add(ballM);
  // pupila: un abultamiento oscuro sobre la superficie del globo, mirando hacia el frente
  const dir = new THREE.Vector3(0, 0, 1);
  const pP = new THREE.Vector3(SX * dir.x, SY * dir.y, SZ * dir.z + ZC0);
  const pN = new THREE.Vector3(dir.x / SX, dir.y / SY, dir.z / SZ).normalize();
  const pupil = new THREE.Group();
  const pm = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 16), new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.25 }));
  pm.scale.z = 0.3; pupil.add(pm);
  const glint = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  glint.position.set(-0.2, -0.22, 0.14)   /* en la mitad baja de la pupila: la alta queda bajo el párpado */; pupil.add(glint);
  pupil.position.copy(pP).addScaledVector(pN, -0.05);
  pupil.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pN);
  eyeG.add(pupil);
  // párpado: casquete del mismo estuco azul, inclinado para que su borde haga un arco, con un reborde
  const lidTex = brick.clone(); lidTex.needsUpdate = true; lidTex.repeat.set(6, 3);
  const TH = 105 * Math.PI / 180, TILT = 15 * Math.PI / 180;   // TH - TILT = 90°: el borde del párpado pasa justo por el centro de la pupila
  const LS = new THREE.Vector3(SX * 1.12, SY * 1.12, SZ * 1.12);
  const lidGeo = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, TH); lidGeo.rotateX(-TILT);
  const lid = new THREE.Mesh(lidGeo, new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.95, side: THREE.DoubleSide }));
  const lidG = new THREE.Group(); lidG.position.z = ZC0; eyeG.add(lidG);   // el párpado gira alrededor del centro del globo
  lid.scale.copy(LS); lidG.add(lid);
  const ring = [];
  for (let i = 0; i < 96; i++) {
    const f = i / 96 * Math.PI * 2;
    const v = new THREE.Vector3(Math.sin(TH) * Math.cos(f), Math.cos(TH), Math.sin(TH) * Math.sin(f)).applyAxisAngle(new THREE.Vector3(1, 0, 0), -TILT);
    ring.push(new THREE.Vector3(v.x * LS.x, v.y * LS.y, v.z * LS.z));
  }
  lidG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 192, 0.09, 8, true), new THREE.MeshStandardMaterial({ color: 0x2f628f, roughness: 0.9 })));
  eyeG.position.set(0, EY, CZ + hw(EY));
  eyeG.scale.setScalar(1.375);                              // tamaño del ojo (1 = original)
  eyeG.rotation.x = -Math.atan2(B, H);                     // el eje z del ojo sale perpendicular a la cara inclinada
  grp.add(eyeG);
  // La pupila sigue al usuario (con suavizado); el resto del ojo queda fijo
  const look = new THREE.Vector3(0, 0, 1), tgt = new THREE.Vector3(), eyeC = new THREE.Vector3(0, 0, ZC0), zAxis = new THREE.Vector3(0, 0, 1);
  grp.userData.track = function (dt, target) {
    if (!grp.visible) return;
    eyeG.updateWorldMatrix(true, false);
    tgt.copy(target); eyeG.worldToLocal(tgt).sub(eyeC).normalize();
    tgt.x = Math.max(-0.55, Math.min(0.55, tgt.x));       // límites para que la pupila no choque con el párpado
    tgt.y = Math.max(-0.6, Math.min(0.3, tgt.y));
    tgt.z = Math.sqrt(Math.max(0.05, 1 - tgt.x * tgt.x - tgt.y * tgt.y));
    look.lerp(tgt, 1 - Math.exp(-8 * dt)).normalize();
    lidG.rotation.x = -Math.asin(Math.max(-1, Math.min(1, look.y)));   // el párpado acompaña la mirada: su borde siempre pasa por el centro de la pupila
    pP.set(SX * look.x, SY * look.y, SZ * look.z + ZC0);
    pN.set(look.x / SX, look.y / SY, look.z / SZ).normalize();
    pupil.position.copy(pP).addScaledVector(pN, -0.05);
    pupil.quaternion.setFromUnitVectors(zAxis, pN);
  };

  grp.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.fog = false; m.needsUpdate = true; }); });   // sin niebla: se ve nítida desde más lejos
  scene.add(grp);
  // Colisiones: la base de la pirámide a ambos lados del túnel (el resto de la casa ya colisiona y no se puede rodear)
  colliders.push({ x0: -B - 0.1, x1: -DW, z0: 0.15, z1: zf0 }, { x0: DW, x1: B + 0.1, z0: 0.15, z1: zf0 });
  return grp;
})();


