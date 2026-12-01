// ---- Pasillo angosto: piso de ajedrez + cortinas rojas ----
const CORR_Z0 = -51.85, CORR_Z1 = -95.05, CORR_LEN = CORR_Z0 - CORR_Z1, CORR_CZ = (CORR_Z0 + CORR_Z1) / 2; // suelo: topa justo con los suelos de las salas
const CW_Z0 = -52.0, CW_Z1 = -94.95, CW_LEN = CW_Z0 - CW_Z1, CW_CZ = (CW_Z0 + CW_Z1) / 2;  // paredes: extremos enterrados dentro de las paredes transversales
const CC_Z0 = -52.15, CC_Z1 = -94.85, CC_LEN = CC_Z0 - CC_Z1, CC_CZ = (CC_Z0 + CC_Z1) / 2;  // techo: topa con los techos vecinos sin solaparse
const wallC = new THREE.MeshStandardMaterial({ color: 0x2e2226 });
// Puertas laterales ordenadas desde la entrada hacia la salida del pasillo.
const CD_HW = 0.8;
// Cuatro intervalos iguales entre el comienzo del pasillo y la salida XIV.
const CORRIDOR_DOOR_SPACING = CORR_LEN / 4;
const CORRIDOR_DOORS = [
  { side: 1, z: CORR_Z0 - CORRIDOR_DOOR_SPACING, number: 'XI' },
  { side: -1, z: CORR_Z0 - 2 * CORRIDOR_DOOR_SPACING, number: 'XII' },
  { side: 1, z: CORR_Z0 - 3 * CORRIDOR_DOOR_SPACING, number: 'XIII' }
];
const AL_X = 3.5;   // las hojas abren dentro de los nichos laterales
function corridorSegments(side, start, end, halfGap) {
  const segments = [];
  let cursor = start;
  for (const door of CORRIDOR_DOORS.filter(door => door.side === side)) {
    segments.push([cursor, door.z + halfGap]);
    cursor = door.z - halfGap;
  }
  segments.push([cursor, end]);
  return segments;
}
for (const side of [-1, 1]) {
  for (const [a, b] of corridorSegments(side, CW_Z0, CW_Z1, CD_HW)) {
    addBox(0.3, 3.5, a - b, side * 1.45, 1.75, (a + b) / 2, wallC);
  }
}
function corridorNiche(s, zd) {
  addBox(0.3, 1.1, 2 * CD_HW, s * 1.45, 2.95, zd, wallC, false);
  // Pasillito de la puerta falsa: del hueco (|x| = 1,6) hasta el fondo (|x| = 3,7), con paredes laterales, fondo, techo y suelo de ajedrez
  addBox(2.4, 3.5, 0.3, s * 2.8, 1.75, zd + CD_HW + 0.15, wallC);
  addBox(2.4, 3.5, 0.3, s * 2.8, 1.75, zd - CD_HW - 0.15, wallC);
  addBox(0.3, 3.5, 2 * CD_HW + 0.6, s * 3.85, 1.75, zd, wallC);
  addBox(2.4, 0.2, 2 * CD_HW + 0.6, s * 2.8, 3.6, zd, new THREE.MeshStandardMaterial({ color: 0x1d1618 }), false);
  const af = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2 * CD_HW), new THREE.MeshStandardMaterial({ map: chessTex(2.4 / 1.3, 2 * CD_HW / 1.3), roughness: 0.35 }));
  af.rotation.x = -Math.PI / 2; af.position.set(s * 2.5, 0.012, zd); scene.add(af);
}
for (const door of CORRIDOR_DOORS) corridorNiche(door.side, door.z);
addBox(2.9, 3.5, 0.3, 0, 1.75, -51.95, wallC);   // el pasillo real queda cerrado atrás: solo se llega a él desde las puertas de la sala previa
addBox(3.2, 0.2, CC_LEN, 0, 3.6, CC_CZ, new THREE.MeshStandardMaterial({ color: 0x1d1618 }), false);
function chessTex(rx, ry) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#efe8d8'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#16161a'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = TOUCH ? 4 : 8; t.encoding = THREE.sRGBEncoding;
  return t;
}
const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.6, CORR_LEN), new THREE.MeshStandardMaterial({ map: chessTex(2, CORR_LEN / 1.3), roughness: 0.35 }));
corrFloor.rotation.x = -Math.PI / 2; corrFloor.position.set(0, 0.012, CORR_CZ); scene.add(corrFloor);
const rodMat = new THREE.MeshStandardMaterial({ color: 0x96764b, metalness: 0.45, roughness: 0.65 });
const corridorFixtures = [], corridorLit = new Set();
const bronzeBall = new THREE.SphereGeometry(0.075, 10, 8);
function corridorRodDetails(cx, side, a, b) {
  const g = new THREE.Group(); g.userData.roomMask = 1 << 3;
  for (const z of [a, b]) { const m = new THREE.Mesh(bronzeBall, rodMat); m.position.set(cx + side * 1.19, 3.45, z); g.add(m); }
  for (let z = a - 0.5; z > b; z -= 4) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.08), rodMat); m.position.set(cx + side * 1.24, 3.45, z); g.add(m); }
  scene.add(g); return g;
}
function corridorChandelier(cx, z, index) {
  const g = new THREE.Group(); g.position.set(cx, 3.5, z); g.userData.roomMask = 1 << 3;
  const metal = (geo, x, y, zz) => { const m = new THREE.Mesh(geo, rodMat); m.position.set(x,y,zz); g.add(m); return m; };
  metal(new THREE.CylinderGeometry(0.13,0.13,0.06,12),0,-0.03,0);
  metal(new THREE.CylinderGeometry(0.025,0.025,0.38,8),0,-0.22,0);
  // Farol hexagonal abierto: sin cristal refractivo.
  const R=.19, top=-.40, bottom=-.84;
  metal(new THREE.CylinderGeometry(.035,R+.035,.13,6),0,top+.045,0);
  metal(new THREE.CylinderGeometry(R+.025,R+.025,.045,6),0,bottom,0);
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3, x=R*Math.cos(a), zz=R*Math.sin(a);
    metal(new THREE.CylinderGeometry(.012,.012,top-bottom,6),x,(top+bottom)/2,zz);
  }
  const flames=[], wax=new THREE.MeshStandardMaterial({color:0xd9c5a2,roughness:.85});
  const glow=new THREE.MeshBasicMaterial({color:0xffb34e,transparent:true,opacity:0,depthWrite:false});
  metal(new THREE.CylinderGeometry(.07,.055,.035,12),0,bottom+.04,0);
  const c=new THREE.Mesh(new THREE.CylinderGeometry(.035,.04,.15,10),wax); c.position.y=bottom+.13; g.add(c);
  const f=new THREE.Mesh(new THREE.SphereGeometry(.032,8,8),glow); f.position.y=bottom+.245; f.scale.y=1.9; f.visible=false; g.add(f); flames.push(f);
  scene.add(g);
  const light=new THREE.PointLight(0xffb76c,0,5.8); light.position.set(cx,2.905,z); scene.add(light);
  corridorFixtures.push({cx,z,index,light,flames,glow,k:0}); return g;
}
function updateCorridorFixtures(dt,T) {
  const inside=player.z < -48 && player.z > -95.05;
  for(const f of corridorFixtures) if(inside && Math.abs(player.x-f.cx)<1.35 && Math.abs(player.z-f.z)<3) corridorLit.add(f.index);
  for(const f of corridorFixtures) {
    f.k += ((corridorLit.has(f.index)?1:0)-f.k)*Math.min(1,dt*2.2);
    const e=f.k*f.k*(3-2*f.k), flick=0.94+0.06*Math.sin(T*11+f.index*2);
    f.glow.opacity=e; f.flames.forEach(m=>{m.visible=e>0.005; m.scale.y=1.9*flick;});
    f.light.intensity=inside && Math.abs(player.x-f.cx)<1.6 ? 1.25*e*flick : 0;
  }
}
function resetCorridorFixtures(){corridorLit.clear(); for(const f of corridorFixtures){f.k=0;f.light.intensity=0;f.glow.opacity=0;f.flames.forEach(m=>m.visible=false);}}
function makeCurtain(side) {   // la cortina deja libre cada acceso lateral
  const zA = CORR_Z0 - 0.2, zB = CORR_Z1 + 0.2, G = 1.0;
  const cmat = new THREE.MeshStandardMaterial({ color: 0x8b0f1a, roughness: 0.85, side: THREE.DoubleSide });
  const segs = corridorSegments(side, zA, zB, G);
  segs.forEach(([a, b]) => {
    const len = a - b, geo = new THREE.PlaneGeometry(len, 3.3, Math.round(len * 14), 1);
    geo.rotateY(Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, Math.sin(p.getZ(i) * 7) * 0.07);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, cmat);
    m.position.set(side * 1.17, 1.75, (a + b) / 2); scene.add(m);
    colliders.push(side > 0 ? { x0: 1.2, x1: 1.3, z0: b, z1: a } : { x0: -1.3, x1: -1.2, z0: b, z1: a });   // la cortina no se atraviesa (la cámara no entra en la tela); el hueco de la puerta queda libre
  });
  addBox(0.06, 0.06, CORR_LEN - 0.2, side * 1.19, 3.45, CORR_CZ, rodMat, false);
}
for (const side of [-1, 1]) {
  makeCurtain(side);
  for (const [a, b] of corridorSegments(side, CORR_Z0 - 0.2, CORR_Z1 + 0.2, 1)) {
    corridorRodDetails(0, side, a, b);
  }
}
for(let i=0;i<10;i++) corridorChandelier(0,-54.5-i*4,i);
const corrLights = [-37, -43, -49].map(z => { const l = new THREE.PointLight(0xffc890, 0, 9); l.position.set(0, 3, z); scene.add(l); return l; });

