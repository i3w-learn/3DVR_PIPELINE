/**
 * A pile of painted wooden toy blocks, one on top of another.
 *
 * The patterns lesson (tools/build/patterns.js) shows a pattern that grows:
 * a pile of one block, then two, then three, then four, and the child is
 * asked what comes next. Each pile is one of these. A block is a cube with
 * its edges taken off a little, as a wooden toy block is sanded, so the light
 * catches a bright line along each edge and the pile reads as blocks, not as
 * one tall box.
 *
 * The origin is the foot of the pile, on whatever it stands on.
 *
 * Params:
 *   count   how many blocks high (default 1)
 *   size    one block's side, in metres (default 0.2)
 *   colors  the paint of each block from the bottom up, cycled: "#d6332b,#1c6fd0"
 */

/** A cube of side 1 with its edges cut off by `cut`: a box with a narrow slope round every edge. */
function sandedCube(cut) {
  const h = 0.5, c = h - cut;
  // The eight corners of the inner box, pushed out along each face: three faces meet at a corner.
  const geometry = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1);
  const position = geometry.attributes.position;
  const normal = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    normal.fromBufferAttribute(geometry.attributes.normal, i);
    // Pull every point in towards the middle except along its own face's normal: the faces shrink and leave a gap at each edge.
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    position.setXYZ(i, normal.x ? x : Math.sign(x) * c, normal.y ? y : Math.sign(y) * c, normal.z ? z : Math.sign(z) * c);
  }
  // The gaps are closed by a slightly smaller rounded block inside: from outside it shows only along the edges.
  const core = new THREE.SphereGeometry(1, 16, 12);
  const p = core.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    // A superellipsoid: a ball pressed out towards a cube, edges rounded with a radius of about `cut`.
    const k = 0.18;
    const f = (a) => Math.sign(a) * Math.pow(Math.abs(a), k);
    p.setXYZ(i, f(v.x) * (h - cut * 0.3), f(v.y) * (h - cut * 0.3), f(v.z) * (h - cut * 0.3));
  }
  core.computeVertexNormals();
  return [geometry, core];
}

AFRAME.registerComponent('blockstack', {
  schema: {
    count: { type: 'int', default: 1 },
    size: { type: 'number', default: 0.2 },
    colors: { type: 'string', default: '#d6332b' },
  },

  init() {
    const d = this.data;
    const colors = d.colors.split(',').map((c) => c.trim()).filter(Boolean);
    const [faces, core] = sandedCube(0.06);
    const group = new THREE.Group();
    for (let i = 0; i < d.count; i += 1) {
      const paint = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.62, metalness: 0 });
      // A block a hair smaller than its place, so the one above it sits on it with a line between them.
      const s = d.size * 0.985;
      const a = new THREE.Mesh(faces, paint);
      const b = new THREE.Mesh(core, paint);
      for (const m of [a, b]) {
        m.scale.set(s, s, s);
        m.position.y = d.size * (i + 0.5);
        group.add(m);
      }
    }
    this.el.setObject3D('mesh', group);
  },

  /** The ring goes round the foot of the pile. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: this.data.size * 0.9, thickness: 0.02 };
  },

  remove() {
    this.el.object3D.traverse((node) => {
      if (!node.isMesh) return;
      node.material.dispose();
    });
    const mesh = this.el.getObject3D('mesh');
    mesh?.children[0]?.geometry.dispose();
    mesh?.children[1]?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});
