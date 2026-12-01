const portero = (function () {
  const plate = new THREE.Group();
  plate.position.set(1.55, 1.34, 5.55);
  plate.userData.exterior = true;
  scene.add(plate);

  const metal = new THREE.MeshStandardMaterial({ color: 0x666363, metalness: 0.4, roughness: 0.65 });
  const darkMetal = new THREE.MeshBasicMaterial({ color: 0x211e1c });
  const amber = new THREE.MeshStandardMaterial({ color: 0xdba254, emissive: 0xff9b28, emissiveIntensity: 0.18 });
  function part(geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    plate.add(mesh);
    return mesh;
  }
  part(new THREE.BoxGeometry(0.42, 0.075, 0.36), metal, 0, -1.3025, 0);
  part(new THREE.BoxGeometry(0.13, 1.18, 0.13), metal, 0, -0.695, 0);
  part(new THREE.BoxGeometry(0.25, 0.32, 0.10), metal, 0, 0, 0.012);
  colliders.push({ x0: 1.34, x1: 1.76, z0: 5.37, z1: 5.73 });
  const hole = new THREE.CircleGeometry(0.006, 8);
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 5; col++)
      part(hole, darkMetal, (col - 2) * 0.019, 0.09 - row * 0.017, 0.063);
  for (const x of [-0.098, 0.098])
    for (const y of [-0.131, 0.131])
      part(new THREE.CircleGeometry(0.007, 8), darkMetal, x, y, 0.063);
  const button = part(new THREE.CylinderGeometry(0.039, 0.041, 0.024, 16), amber, 0, -0.064, 0.074);
  button.rotation.x = Math.PI / 2;

  const ray = new THREE.Raycaster();
  let pulse = -1, press = 0;

  function distance() {
    return Math.hypot(player.x - plate.position.x, player.z - plate.position.z);
  }
  function pick(x = 0, y = 0) {
    if (player.z < 4.65 || distance() > 2.8) return false;
    ray.setFromCamera({ x, y }, camera);
    return ray.intersectObjects(plate.children, false).length > 0;
  }
  function ring() {
    extAmb.ring();
    press = 0.16;
  }
  function update(dt) {
    if (pulse < 0 && player.z >= 4.65 && distance() < 3.5) pulse = 0;
    if (pulse >= 0 && pulse < 0.72) pulse = Math.min(0.72, pulse + dt);
    amber.emissiveIntensity = 0.18 + 1.25 * Math.sin(Math.PI * Math.max(0, pulse) / 0.72);
    press = Math.max(0, press - dt);
    button.position.z = press > 0 ? 0.066 : 0.074;
  }
  function reset() {
    pulse = -1;
    press = 0;
    extAmb.resetBell();
  }
  return { pick, ring, update, reset };
})();
