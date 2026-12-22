/**
 * The toy shop of the "My toys" lesson (tools/build/mytoys.js), and the few
 * toys no free model gives in a form that can play.
 *
 *   toyshop      the shop itself: a red-oxide floor polished by years of
 *                feet, plaster walls in a warm yellow, a white ceiling, a
 *                rolled-up shutter over the wide open front, and the fair
 *                beyond it in the sun. The child stands inside, among the
 *                shelves, and looks out through the front.
 *   toytrack     a round wooden track on the floor for the toy train to run on.
 *   toyblock     one wooden alphabet block, painted, a letter on every face.
 *   toyballoon   a balloon (a real model) with its string hanging under it,
 *                so the two go up together.
 *
 * The shelves, the toys on them, the counter and the fair outside are real
 * models laid out by the tool; this is only what has no model.
 */

import { corners, floorOf, painted, shade } from './habithome.js';

/* ------------------------------------------------------------- toyshop -- */

/** The shop's floor: big square red-oxide tiles, each a shade of its own, with a soft polish. */
function paintFloor(c) {
  const CELL = 128, N = 4;
  const shades = ['#8f3a2c', '#963e2f', '#8a372a', '#9a4232', '#923c2d'];
  for (let row = 0; row < N; row += 1) {
    for (let col = 0; col < N; col += 1) {
      const x = col * CELL, y = row * CELL;
      c.fillStyle = shades[(row * 7 + col * 3) % shades.length];
      c.fillRect(x, y, CELL, CELL);
      const polish = c.createRadialGradient(x + CELL * 0.35, y + CELL * 0.3, 4, x + CELL / 2, y + CELL / 2, CELL * 0.75);
      polish.addColorStop(0, 'rgba(255,220,200,0.16)');
      polish.addColorStop(1, 'rgba(40,0,0,0.08)');
      c.fillStyle = polish;
      c.fillRect(x, y, CELL, CELL);
    }
  }
  c.strokeStyle = 'rgba(40,10,5,0.55)';
  c.lineWidth = 3;
  for (let i = 0; i <= N; i += 1) {
    c.beginPath(); c.moveTo(i * CELL, 0); c.lineTo(i * CELL, N * CELL); c.stroke();
    c.beginPath(); c.moveTo(0, i * CELL); c.lineTo(N * CELL, i * CELL); c.stroke();
  }
}

/** The rolled-up shutter: ribbed grey steel, a little rust at the ribs. */
function paintShutter(c) {
  c.fillStyle = '#8d949a';
  c.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 16) {
    const g = c.createLinearGradient(0, y, 0, y + 16);
    g.addColorStop(0, '#b5bcc2'); g.addColorStop(0.45, '#8d949a'); g.addColorStop(1, '#5d6368');
    c.fillStyle = g; c.fillRect(0, y, 64, 16);
    c.fillStyle = 'rgba(120,70,40,0.25)'; c.fillRect(0, y + 14, 64, 2);
  }
}

AFRAME.registerComponent('toyshop', {
  schema: {
    /** The inside of the shop, in the land's metres: its side walls, the wall behind the child, the open front, the ceiling, and the top of the opening. */
    left: { type: 'number', default: -3.2 },
    right: { type: 'number', default: 3.2 },
    behind: { type: 'number', default: 2.0 },
    front: { type: 'number', default: -4.6 },
    high: { type: 'number', default: 3.4 },
    opening: { type: 'number', default: 2.95 },
    wall: { type: 'color', default: '#f1d999' },
    dado: { type: 'color', default: '#2f8f87' },
  },

  init() {
    const { left: L, right: R, behind: B, front: F, high: H, opening: O } = this.data;
    const loader = new THREE.TextureLoader();
    const plasterMap = (wide, tall) => {
      const map = loader.load('assets/textures/plaster_color.jpg');
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.colorSpace = THREE.SRGBColorSpace;
      map.repeat.set(wide / 2.5, tall / 2.5);
      return map;
    };
    this.materials = [];
    this.textures = [];
    const keep = (m) => { this.materials.push(m); if (m.map) this.textures.push(m.map); return m; };
    const paint = (color, wide, tall) => keep(new THREE.MeshStandardMaterial({ color, map: plasterMap(wide, tall), roughness: 0.95, metalness: 0 }));
    const plain = (color, rough = 0.9) => keep(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }));

    const root = new THREE.Group();
    const T = 0.18;
    const box = (x0, x1, y0, y1, z0, z1, material, { shadow = false } = {}) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), material);
      mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      mesh.userData.castShadow = shadow;
      mesh.userData.receiveShadow = true;
      root.add(mesh);
      return mesh;
    };
    const across = R - L, long = B - F;
    const DADO = 0.9;

    // The two side walls and the wall behind the child: plaster over a painted dado, as a bazaar shop has.
    const wall = paint(this.data.wall, long, H), dado = paint(this.data.dado, long, DADO);
    box(L - T, L, DADO, H, F, B, wall); box(L - T, L, 0, DADO, F, B, dado);
    box(R, R + T, DADO, H, F, B, wall); box(R, R + T, 0, DADO, F, B, dado);
    const back = paint(this.data.wall, across, H), backDado = paint(this.data.dado, across, DADO);
    box(L - T, R + T, DADO, H, B, B + T, back); box(L - T, R + T, 0, DADO, B, B + T, backDado);
    // The thin line of paint where the dado stops.
    const line = plain('#24675f');
    box(L, L + 0.012, DADO - 0.02, DADO + 0.02, F, B, line);
    box(R - 0.012, R, DADO - 0.02, DADO + 0.02, F, B, line);
    box(L, R, DADO - 0.02, DADO + 0.02, B - 0.012, B, line);

    // The ceiling, white, with a little light of its own: the sun never reaches it.
    const ceiling = keep(new THREE.MeshStandardMaterial({ color: '#f7f3ea', roughness: 1, metalness: 0, emissive: '#f6f1e4', emissiveIntensity: 0.42 }));
    box(L - T, R + T, H, H + T, F - T, B + T, ceiling);

    // The front: two plastered pillars at the corners, the beam over the opening, and the shutter rolled up under it.
    const pillar = paint('#e9cf8c', 0.4, H);
    box(L - T, L + 0.28, 0, H, F - T, F + 0.06, pillar);
    box(R - 0.28, R + T, 0, H, F - T, F + 0.06, pillar);
    box(L - T, R + T, O, H, F - T, F + 0.06, paint('#e9cf8c', across, H - O));
    // The board over the shop, painted on the beam's face to the street, and its edge seen from inside.
    box(L + 0.3, R - 0.3, O + 0.06, H - 0.04, F - T - 0.03, F - T, plain('#c8372d'));
    const shutterMap = painted(64, 256, paintShutter);
    shutterMap.repeat.set(1, 3);
    this.textures.push(shutterMap);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, across - 0.56, 24, 1), keep(new THREE.MeshStandardMaterial({ map: shutterMap, roughness: 0.55, metalness: 0.35 })));
    roll.rotation.z = Math.PI / 2;
    roll.position.set((L + R) / 2, O - 0.08, F + 0.2);
    roll.userData.castShadow = false;
    root.add(roll);

    // The floor: polished red oxide, out to the step at the front.
    const floorMap = painted(512, 512, paintFloor);
    this.textures.push(floorMap);
    const floor = floorOf(L, R, F, B, 0.002, 2.4, keep(new THREE.MeshStandardMaterial({ map: floorMap, roughness: 0.42, metalness: 0.02 })));
    floor.userData.castShadow = false;
    floor.userData.receiveShadow = true;
    root.add(floor);
    // The step down to the street, in grey stone.
    box(L - T, R + T, -0.16, 0.0, F - 0.42, F, plain('#a9a49b'));

    // The dark where the walls meet the floor, each other and the ceiling.
    // (`back` there is the far end, the open front; `front` the wall behind the child.)
    const dark = shade(corners({ left: L, right: R, back: F, front: B, high: H, floor: 0 }));
    root.add(dark);

    this.root = root;
    this.el.setObject3D('shop', root);
  },

  remove() {
    this.root.traverse((o) => o.isMesh && o.geometry.dispose());
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
    this.el.removeObject3D('shop');
  },
});

/* ------------------------------------------------------------ toytrack -- */

/**
 * A round wooden train track lying on the floor: two pale rails with a groove
 * between, `radius` metres to the middle of the track.
 */
AFRAME.registerComponent('toytrack', {
  schema: {
    radius: { type: 'number', default: 0.62 },
    wide: { type: 'number', default: 0.2 },
    color: { type: 'color', default: '#d9b27a' },
  },

  init() {
    const { radius, wide, color } = this.data;
    const wood = new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0 });
    const groove = new THREE.MeshStandardMaterial({ color: '#8a6238', roughness: 0.8, metalness: 0 });
    const bed = new THREE.Mesh(new THREE.RingGeometry(radius - wide / 2, radius + wide / 2, 96, 1), wood);
    bed.rotation.x = -Math.PI / 2;
    bed.position.y = 0.012;
    const slots = [];
    for (const off of [-wide * 0.22, wide * 0.22]) {
      const slot = new THREE.Mesh(new THREE.RingGeometry(radius + off - 0.008, radius + off + 0.008, 96, 1), groove);
      slot.rotation.x = -Math.PI / 2;
      slot.position.y = 0.0135;
      slots.push(slot);
    }
    // The edges of the track, so it has a little thickness and throws a thin shadow.
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(radius + wide / 2, radius + wide / 2, 0.012, 96, 1, true), wood);
    edge.position.y = 0.006;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(radius - wide / 2, radius - wide / 2, 0.012, 96, 1, true), wood);
    inner.position.y = 0.006;
    const group = new THREE.Group();
    group.add(bed, ...slots, edge, inner);
    group.traverse((o) => { if (o.isMesh) { o.userData.castShadow = false; o.userData.receiveShadow = true; o.material.side = THREE.DoubleSide; } });
    this.materials = [wood, groove];
    this.group = group;
    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.group.traverse((o) => o.isMesh && o.geometry.dispose());
    for (const m of this.materials) m.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------ toyblock -- */

/** One face of an alphabet block: its paint, a pale border, and the letter cut in, darker. */
function blockFace(colour, letter) {
  return painted(128, 128, (c) => {
    c.fillStyle = colour; c.fillRect(0, 0, 128, 128);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 10; c.strokeRect(9, 9, 110, 110);
    const sheen = c.createLinearGradient(0, 0, 128, 128);
    sheen.addColorStop(0, 'rgba(255,255,255,0.22)'); sheen.addColorStop(1, 'rgba(0,0,0,0.12)');
    c.fillStyle = sheen; c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#ffffff';
    c.font = 'bold 84px Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(letter, 64, 70);
  });
}

/**
 * A wooden alphabet block, `size` metres a side, standing on its foot: one
 * colour, and its letter on all six faces so it reads whichever way it lands.
 */
AFRAME.registerComponent('toyblock', {
  schema: {
    size: { type: 'number', default: 0.2 },
    color: { type: 'color', default: '#e53935' },
    letter: { type: 'string', default: 'A' },
  },

  init() {
    const { size, color, letter } = this.data;
    this.map = blockFace(color, letter);
    this.material = new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.55, metalness: 0 });
    const geometry = new THREE.BoxGeometry(size, size, size);
    geometry.translate(0, size / 2, 0);
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.userData.castShadow = true;
    this.mesh.userData.receiveShadow = true;
    this.el.setObject3D('mesh', this.mesh);
  },

  remove() {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.map.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------- toyballoon -- */

/**
 * A balloon and its string, as one thing: the balloon is a real model, the
 * string hangs `string` metres below its knot in a slight bow, and both move
 * together when the lesson lets it float up. The entity stands at the foot
 * of the balloon (its knot).
 */
AFRAME.registerComponent('toyballoon', {
  schema: {
    model: { type: 'string', default: 'realredballoon' },
    scale: { type: 'number', default: 1 },
    string: { type: 'number', default: 0.9 },
    color: { type: 'color', default: '#f4efe2' },
  },

  init() {
    const { model, scale, string, color } = this.data;
    this.balloon = document.createElement('a-entity');
    this.balloon.setAttribute('gltf-model', `assets/models/${model}.glb`);
    this.balloon.setAttribute('scale', `${scale} ${scale} ${scale}`);
    this.el.appendChild(this.balloon);
    const points = [];
    for (let i = 0; i <= 16; i += 1) {
      const k = i / 16;
      points.push(new THREE.Vector3(Math.sin(k * Math.PI) * string * 0.05, -k * string, Math.sin(k * Math.PI * 2) * string * 0.02));
    }
    this.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.007, 5, false);
    this.material = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 });
    this.string = new THREE.Mesh(this.geometry, this.material);
    this.string.userData.castShadow = false;
    this.el.setObject3D('string', this.string);
  },

  remove() {
    this.geometry.dispose();
    this.material.dispose();
    this.el.removeObject3D('string');
  },
});
