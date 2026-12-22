/**
 * A railway line laid on the ground.
 *
 * A train standing on a road is a mistake a child of four will point at: a
 * train runs on rails. So the place the transport lessons are taught in
 * (app/stages/lakeroad.json) has a line of its own beside the road, and the
 * train stands on that.
 *
 * It is three things, and three draw calls: a low bed of crushed stone, the
 * wooden sleepers across it (one instanced mesh), and the two steel rails
 * (another). The line runs along the prop's own z, as a `path` does, so a
 * line across the child's view is the prop turned a quarter turn.
 *
 * The bed is kept low on purpose. The child's eyes are 1.2 m up, and anything
 * that stands between them and the lake hides the water beyond it: a bed a
 * hand high hides a metre of water, one knee high would hide ten.
 *
 * Params:
 *   length   metres of line (default 120)
 *   gauge    metres between the rails (default 1.5)
 *   bed      metres across the top of the stone bed (default 2.8)
 *   rise     metres the bed stands above the ground (default 0.1)
 *   gap      metres from one sleeper to the next (default 0.62)
 *   stone    the colour the bed is dyed (default a grey-brown crushed stone)
 */

AFRAME.registerComponent('railway', {
  schema: {
    length: { type: 'number', default: 120 },
    gauge: { type: 'number', default: 1.5 },
    bed: { type: 'number', default: 2.8 },
    rise: { type: 'number', default: 0.1 },
    gap: { type: 'number', default: 0.62 },
    stone: { type: 'color', default: '#8f8a80' },
  },

  init() {
    const { length, gauge, bed, rise, gap, stone } = this.data;
    const line = new THREE.Group();

    // The bed: a long low bank, wider at its foot than at its top, wearing the
    // photographed sand dyed the grey of crushed stone. Sand has the grain of
    // small stones seen from a few metres off.
    const loader = new THREE.TextureLoader();
    const map = (name, srgb) => {
      const t = loader.load(`assets/textures/sand_${name}.jpg`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, Math.max(1, Math.round(length / 2)));
      t.anisotropy = 16;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const half = bed / 2;
    const foot = half + rise * 3;
    const l = length / 2;
    // Across the line: foot, shoulder, shoulder, foot. Along it: the two ends.
    const across = [[-foot, 0], [-half, rise], [half, rise], [foot, 0]];
    const positions = [];
    const uvs = [];
    for (const z of [-l, l]) {
      for (const [x, y] of across) {
        positions.push(x, y, z);
        uvs.push((x + foot) / (2 * foot), (z + l) / length);
      }
    }
    const indices = [];
    for (let i = 0; i < 3; i += 1) indices.push(i, i + 4, i + 1, i + 1, i + 4, i + 5);
    const bank = new THREE.BufferGeometry();
    bank.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    bank.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    bank.setIndex(indices);
    bank.computeVertexNormals();
    const stones = new THREE.Mesh(bank, new THREE.MeshStandardMaterial({
      map: map('color', true),
      normalMap: map('normal'),
      color: new THREE.Color(stone),
      roughness: 1,
      metalness: 0,
    }));
    // A hair above the ground, so its foot does not flicker against the grass.
    stones.position.y = 0.012;
    stones.receiveShadow = true;
    stones.userData.castShadow = false;
    line.add(stones);

    // The sleepers: dark oiled wood, half sunk in the stone.
    const count = Math.floor(length / gap);
    const wood = new THREE.InstancedMesh(
      new THREE.BoxGeometry(gauge + 0.8, 0.1, 0.22),
      new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.95, metalness: 0 }),
      count,
    );
    const at = new THREE.Matrix4();
    for (let i = 0; i < count; i += 1) {
      at.makeTranslation(0, rise + 0.03, -l + gap * (i + 0.5));
      wood.setMatrixAt(i, at);
    }
    wood.receiveShadow = true;
    wood.userData.castShadow = false;
    line.add(wood);

    // The rails: worn bright on top, as a line in use is.
    const steel = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.07, 0.13, length),
      new THREE.MeshStandardMaterial({ color: '#8d8f94', roughness: 0.32, metalness: 0.85 }),
      2,
    );
    for (const [i, side] of [-1, 1].entries()) {
      at.makeTranslation((side * gauge) / 2, rise + 0.03 + 0.05 + 0.065, 0);
      steel.setMatrixAt(i, at);
    }
    steel.receiveShadow = true;
    steel.userData.castShadow = false;
    line.add(steel);

    this.el.setObject3D('mesh', line);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});
