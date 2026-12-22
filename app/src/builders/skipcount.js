/**
 * The two things the skip-counting lesson (tools/build/skipcount.js) needs
 * and the library does not have.
 *
 * - `tierstand`  a shop's wooden step display: two steps, the back one higher,
 *                so that what stands on them faces the child in two rows, the
 *                way a chappal seller sets out his pairs. Its front faces +z;
 *                it stands on y = 0; its middle is x = 0. `width` and `tiers`
 *                ("height depth, height depth", front step first) in metres.
 * - `handprint`  a child's handprint in paint on a wall: a palm, a thumb and
 *                four fingers, five in all, so a child can count them. Flat,
 *                facing +z, its middle at the origin; `size` is how tall it is
 *                from the wrist to the tip of the middle finger.
 *
 * Both are drawn once and never change.
 */

const list = (text) => String(text ?? '').split(',').map((part) => part.trim().split(/\s+/).map(Number));

function dispose(object) {
  object?.traverse((node) => {
    if (!node.isMesh) return;
    node.geometry.dispose();
    node.material.dispose();
  });
}

AFRAME.registerComponent('tierstand', {
  schema: {
    width: { type: 'number', default: 2.1 },
    tiers: { type: 'string', default: '0.34 0.42, 0.68 0.42' },
    wood: { type: 'color', default: '#8a5a32' },
    edge: { type: 'color', default: '#5e3a1c' },
  },

  init() {
    const { width, wood, edge } = this.data;
    const group = new THREE.Group();
    const top = new THREE.MeshStandardMaterial({ color: wood, roughness: 0.75 });
    const dark = new THREE.MeshStandardMaterial({ color: edge, roughness: 0.8 });
    const tiers = list(this.data.tiers);
    const deep = tiers.reduce((sum, [, d]) => sum + d, 0);
    let front = deep / 2;
    for (const [high, d] of tiers) {
      // Each step is a box from the ground up to its top, its front at `front`.
      const box = new THREE.Mesh(new THREE.BoxGeometry(width, high, d), top);
      box.position.set(0, high / 2, front - d / 2);
      box.castShadow = true;
      box.receiveShadow = true;
      group.add(box);
      // A dark board along the front of each step, the edge a carpenter nails on.
      const lip = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.06, 0.03), dark);
      lip.position.set(0, high - 0.03, front + 0.005);
      lip.castShadow = true;
      group.add(lip);
      front -= d;
    }
    this.el.setObject3D('mesh', group);
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});

/** A finger as a flat outline: a rounded stick `len` long and `w` wide, from its base at (x, y), leaning `deg` degrees (left is positive). */
function finger(x, y, len, w, deg) {
  const a = (deg * Math.PI) / 180;
  const ux = -Math.sin(a), uy = Math.cos(a); // along the finger
  const px = uy, py = -ux;                   // across it, to the right
  const r = w / 2;
  const shape = new THREE.Shape();
  const pt = (along, across) => [x + ux * along + px * across, y + uy * along + py * across];
  shape.moveTo(...pt(0, -r));
  shape.lineTo(...pt(len - r, -r));
  for (let i = 1; i <= 10; i += 1) {
    const phi = -Math.PI / 2 + (i / 10) * Math.PI; // round the tip, from one side to the other
    shape.lineTo(...pt(len - r + Math.cos(phi) * r, Math.sin(phi) * r));
  }
  shape.lineTo(...pt(0, r));
  shape.lineTo(...pt(0, -r));
  return shape;
}

/** The whole hand, wrist at y = -0.5 and middle fingertip at y = 0.5, one unit tall. */
function handShapes() {
  const palm = new THREE.Shape();
  palm.absellipse(0, -0.08, 0.24, 0.28, 0, Math.PI * 2, false, 0);
  const wrist = new THREE.Shape();
  wrist.moveTo(-0.16, -0.5); wrist.lineTo(0.16, -0.5); wrist.lineTo(0.2, -0.22); wrist.lineTo(-0.2, -0.22); wrist.lineTo(-0.16, -0.5);
  return [
    palm, wrist,
    finger(-0.165, 0.08, 0.34, 0.11, 9),    // first finger
    finger(-0.05, 0.12, 0.38, 0.115, 2),    // middle finger
    finger(0.065, 0.1, 0.35, 0.11, -5),     // ring finger
    finger(0.17, 0.03, 0.27, 0.095, -14),   // little finger
    finger(-0.2, -0.16, 0.3, 0.12, 52),     // thumb, out to the side
  ];
}

AFRAME.registerComponent('handprint', {
  schema: {
    size: { type: 'number', default: 0.42 },
    color: { type: 'color', default: '#d0362a' },
    tilt: { type: 'number', default: 0 },
  },

  init() {
    const { size, color, tilt } = this.data;
    const geometry = new THREE.ExtrudeGeometry(handShapes(), { depth: 0.004, bevelEnabled: false, curveSegments: 16 });
    geometry.scale(size, size, 1);
    geometry.rotateZ((tilt * Math.PI) / 180);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});
