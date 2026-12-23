/**
 * Three plain things the "people who help us" lesson stands its helpers on
 * and gives the firefighter to work with (tools/build/helpers.js).
 *
 *   floorspot  a flat round patch of one colour on the floor of a plain page:
 *              the piece of ground a small scene stands on. It is drawn in
 *              exactly its colour whatever the light, as the page is, and the
 *              shadows of what stands on it fall on it.
 *   firehose   a hose: a round pipe through the places it is given, lying on
 *              the ground and coming up into the firefighter's hands, with a
 *              brass nozzle on the end of it.
 *   waterjet   the water out of that nozzle: one unbroken arc from where the
 *              thing stands to the place it is given, narrow where it leaves
 *              the nozzle and wide where it falls, and seen to run.
 *
 * Params:
 *   floorspot  radius, deep (how far front to back, as a share of how wide: 1
 *              is round), color, shade and strength (the colour of a shadow
 *              on it, and how strong)
 *   firehose   points "x y z, x y z, ..." in its own metres, thick, color,
 *              aim "x y z" (the way the nozzle points), nozzle (its length),
 *              brass (its colour)
 *   waterjet   to "x y z" (where the water falls, from where it starts),
 *              rise (how far the arc goes above the straight line), thick and
 *              spread (how wide it is at each end), color
 */

const triple = (text) => text.trim().split(/\s+/).map(Number);

AFRAME.registerComponent('floorspot', {
  schema: {
    radius: { type: 'number', default: 2 },
    deep: { type: 'number', default: 1 },
    color: { type: 'color', default: '#fbf1dc' },
    shade: { type: 'color', default: '#5b4a2e' },
    strength: { type: 'number', default: 0.32 },
  },

  init() {
    const { radius, deep, color, shade, strength } = this.data;
    const group = new THREE.Group();
    const round = new THREE.CircleGeometry(radius, 72).rotateX(-Math.PI / 2).scale(1, 1, deep);
    const patch = new THREE.Mesh(round, new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    // The shadows on it: a second sheet just over the first that shows nothing but shadow.
    const shadows = new THREE.Mesh(round, new THREE.ShadowMaterial({ color: shade, opacity: strength }));
    shadows.position.y = 0.002;
    shadows.receiveShadow = true;
    // It takes shadows and throws none.
    patch.userData.castShadow = false;
    shadows.userData.castShadow = false;
    group.add(patch, shadows);
    this.el.setObject3D('mesh', group);
  },

  /** "Eyes on me" blacks the page out, and a patch drawn in its own colour has to go dark with it. */
  tick() {
    const group = this.el.getObject3D('mesh');
    if (group) group.children[0].visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    if (!group) return;
    group.children[0].geometry.dispose();
    for (const mesh of group.children) mesh.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('firehose', {
  schema: {
    points: { type: 'string', default: '0 0 0, 1 0 0' },
    thick: { type: 'number', default: 0.07 },
    color: { type: 'color', default: '#d9482f' },
    aim: { type: 'string', default: '1 0 0' },
    nozzle: { type: 'number', default: 0.24 },
    brass: { type: 'color', default: '#d4a72c' },
  },

  init() {
    const { points, thick, color, aim, nozzle, brass } = this.data;
    const through = points.split(',').map((one) => new THREE.Vector3(...triple(one)));
    const group = new THREE.Group();
    const line = new THREE.CatmullRomCurve3(through, false, 'centripetal');
    const pipe = new THREE.Mesh(
      new THREE.TubeGeometry(line, through.length * 12, thick / 2, 10, false),
      new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0 })
    );
    pipe.castShadow = true;
    pipe.receiveShadow = true;
    group.add(pipe);

    // The nozzle: a brass pipe from the hose's end, narrower at its mouth, and a collar where the two meet.
    const way = new THREE.Vector3(...triple(aim)).normalize();
    const end = through[through.length - 1];
    const metal = new THREE.MeshStandardMaterial({ color: brass, roughness: 0.35, metalness: 0.55 });
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(thick * 0.34, thick * 0.6, nozzle, 16), metal);
    barrel.position.copy(end).addScaledVector(way, nozzle / 2);
    barrel.quaternion.copy(turn);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(thick * 0.72, thick * 0.72, thick * 0.7, 16), metal);
    collar.position.copy(end);
    collar.quaternion.copy(turn);
    for (const part of [barrel, collar]) { part.castShadow = true; group.add(part); }

    this.el.setObject3D('mesh', group);
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    if (!group) return;
    group.traverse((one) => { if (one.isMesh) { one.geometry.dispose(); one.material.dispose(); } });
    this.el.removeObject3D('mesh');
  },
});

/** A strip of running water: pale blue with lighter and darker streaks along it, which joins up end to end. */
function waterPicture(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const c = canvas.getContext('2d');
  c.fillStyle = color;
  c.fillRect(0, 0, 256, 64);
  // The same streaks every time: a picture that changed from one visit to the next could not be checked.
  let seed = 7;
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 46; i += 1) {
    const x = next() * 256, y = next() * 64, long = 30 + next() * 70, high = 2 + next() * 5;
    c.fillStyle = i % 3 === 0 ? 'rgba(70, 150, 220, 0.35)' : 'rgba(255, 255, 255, 0.6)';
    for (const shift of [-256, 0, 256]) {
      c.beginPath();
      c.ellipse(x + shift, y, long / 2, high / 2, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  const picture = new THREE.CanvasTexture(canvas);
  picture.wrapS = THREE.RepeatWrapping;
  picture.wrapT = THREE.RepeatWrapping;
  picture.colorSpace = THREE.SRGBColorSpace;
  return picture;
}

AFRAME.registerComponent('waterjet', {
  schema: {
    to: { type: 'string', default: '2 0.5 0' },
    rise: { type: 'number', default: 0.5 },
    thick: { type: 'number', default: 0.05 },
    spread: { type: 'number', default: 0.2 },
    color: { type: 'color', default: '#a9dcff' },
  },

  init() {
    const { to, rise, thick, spread, color } = this.data;
    const end = new THREE.Vector3(...triple(to));
    const RINGS = 44, ROUND = 12;
    const place = (u) => new THREE.Vector3(end.x * u, end.y * u + 4 * rise * u * (1 - u), end.z * u);
    const at = [], uv = [], corners = [];
    let side = null;
    for (let i = 0; i <= RINGS; i += 1) {
      const u = i / RINGS;
      const here = place(u);
      const along = place(Math.min(u + 0.01, 1)).sub(place(Math.max(u - 0.01, 0))).normalize();
      side = side ? side.addScaledVector(along, -side.dot(along)).normalize() : new THREE.Vector3(0, 1, 0).cross(along).normalize();
      const other = new THREE.Vector3().crossVectors(along, side);
      // Narrow at the nozzle, and opening out as it falls.
      const half = (thick + (spread - thick) * u ** 1.5) / 2;
      for (let k = 0; k <= ROUND; k += 1) {
        const a = (k / ROUND) * Math.PI * 2;
        const out = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
        at.push(here.x + out.x * half, here.y + out.y * half, here.z + out.z * half);
        uv.push(u * 3, k / ROUND);
      }
    }
    for (let i = 0; i < RINGS; i += 1) {
      for (let k = 0; k < ROUND; k += 1) {
        const a = i * (ROUND + 1) + k, b = a + 1, c = a + ROUND + 1, d = c + 1;
        corners.push(a, c, b, b, c, d);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(corners);
    geometry.computeVertexNormals();

    this.picture = waterPicture(color);
    // Its own light as well as the sun's: water in the shade of a roof is still seen as water.
    const water = new THREE.MeshStandardMaterial({ map: this.picture, emissive: color, emissiveMap: this.picture, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0, side: THREE.DoubleSide });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, water));

    // Where it falls: a little white spray.
    const spray = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#dff3ff', emissiveIntensity: 0.5, roughness: 0.4, transparent: true, opacity: 0.85 });
    this.spray = [];
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.SphereGeometry(spread * 0.42, 14, 10), spray);
      drop.position.copy(end).add(new THREE.Vector3(Math.cos(a) * spread * 0.55, Math.sin(a) * spread * 0.4, Math.sin(a * 2) * spread * 0.3));
      drop.userData.turn = a;
      this.spray.push(drop);
      group.add(drop);
    }
    this.el.setObject3D('mesh', group);
    this.time = 0;
  },

  tick(time, delta) {
    if (!this.picture) return;
    this.time += Math.min(delta, 100) / 1000;
    // The streaks run from the nozzle to where the water falls.
    this.picture.offset.x = -(this.time * 2.2) % 1;
    for (const drop of this.spray) drop.scale.setScalar(0.75 + 0.35 * Math.sin(this.time * 9 + drop.userData.turn * 2));
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    if (!group) return;
    group.traverse((one) => { if (one.isMesh) one.geometry.dispose(); });
    group.children[0].material.dispose();
    this.spray[0].material.dispose();
    this.picture.dispose();
    this.el.removeObject3D('mesh');
  },
});
