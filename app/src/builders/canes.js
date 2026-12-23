/**
 * Sugarcane, as a child knows it from the juice stall: three thick cut
 * canes standing together, green and jointed, the tallest still wearing its
 * long leaves.
 *
 * The Hindi vowels lesson (tools/build/swar.js) needs it for ई से ईख. The
 * sugarcane that was downloaded (realsugarcane) is a whole plant as it grows:
 * a stalk as thin as a finger and taller than a man, with a tuft of leaves
 * on top. Shown the size of a letter it is a twig, and made thicker it is a
 * little palm tree. What says "sugarcane" is the cane itself, thick, with a
 * ring at every joint, and that is what this draws.
 *
 * The origin is the foot of the bundle, on whatever it stands on.
 *
 * Params:
 *   height  how tall the whole bundle is, to the tips of its leaves, in metres
 *   color   a cane's skin, where the light is on it
 *   ring    the ring at each joint
 *   leaf    its leaves
 */

/** How tall the tallest cane is, as a part of the whole height: the rest is leaves. */
const CANE = 0.74;
/** How thick a cane is, as a part of the whole height. */
const THICK = 0.054;

/**
 * The three canes: where each stands (parts of the whole height), how tall
 * it is (parts of the tallest), how many joints it has, how far it leans
 * (degrees, to the side and towards the child) and whether it has leaves.
 */
const CANES = [
  { x: 0.01, z: -0.03, tall: 1, joints: 6, lean: [1.5, 0], leaves: true },
  { x: -0.13, z: 0.03, tall: 0.8, joints: 5, lean: [7, 2], leaves: false },
  { x: 0.14, z: 0.02, tall: 0.63, joints: 4, lean: [-8, 3], leaves: false },
];

/** The leaves of the tallest cane: which way each goes (degrees round), how long (parts of the whole height), how far it arches over (degrees from straight up, at its tip). */
const LEAVES = [
  { round: 20, long: 0.5, over: 118 },
  { round: 75, long: 0.42, over: 96 },
  { round: 135, long: 0.52, over: 126 },
  { round: 190, long: 0.4, over: 88 },
  { round: 245, long: 0.5, over: 122 },
  { round: 300, long: 0.44, over: 104 },
  { round: 340, long: 0.34, over: 40 },
];

const DEG = Math.PI / 180;

/**
 * One cane, standing on y = 0: a lathe with a raised ring at each joint and
 * a flat cut top. The colour is painted on its corners, so one material
 * does skin, rings and the pale cut.
 */
function cane(length, radius, joints, skin, ring) {
  const dark = skin.clone().multiplyScalar(0.8);
  const cut = new THREE.Color('#f1ecc4');
  const points = [];
  const colours = [];
  const add = (r, y, c) => { points.push(new THREE.Vector2(r, y)); colours.push(c); };
  const each = length / joints;
  add(0, 0, dark);
  for (let k = 0; k < joints; k += 1) {
    const y = k * each;
    add(radius * 1.09, y, ring);
    add(radius * 1.09, y + each * 0.07, ring);
    add(radius * 0.95, y + each * 0.1, dark);
    add(radius, y + each * 0.5, skin);
    add(radius * 0.96, y + each * 0.97, dark);
  }
  add(radius * 0.96, length, cut);
  add(radius * 0.55, length, cut.clone().multiplyScalar(0.94));
  add(0, length, cut);

  const geometry = new THREE.LatheGeometry(points, 22);
  const count = geometry.attributes.position.count;
  const paint = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) colours[i % points.length].toArray(paint, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  return geometry;
}

/**
 * One leaf: a long blade that leaves the cane nearly upright and arches
 * over, widest a third of the way along, folded a little along its middle.
 */
function blade(long, wide, over, green) {
  const STEPS = 12;
  const light = green.clone().lerp(new THREE.Color('#d9ec8a'), 0.45);
  const deep = green.clone().multiplyScalar(0.82);
  const position = [];
  const colour = [];
  const index = [];
  let out = 0, up = 0;
  for (let k = 0; k <= STEPS; k += 1) {
    const t = k / STEPS;
    const tilt = (12 + (over - 12) * t * t) * DEG;
    if (k) { out += Math.sin(tilt) * (long / STEPS); up += Math.cos(tilt) * (long / STEPS); }
    const half = (wide / 2) * Math.min(1, 0.35 + t * 2.4) * Math.pow(1 - t, 0.55);
    // Left edge, the fold along the middle (a little lower), right edge.
    position.push(out, up, -half, out + 0.012 * Math.cos(tilt), up - 0.012 * Math.sin(tilt), 0, out, up, half);
    const edge = deep.clone().lerp(green, t);
    colour.push(...edge.toArray(), ...light.toArray(), ...edge.toArray());
    if (k) {
      const a = (k - 1) * 3, b = k * 3;
      index.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

AFRAME.registerComponent('sugarcane', {
  schema: {
    height: { type: 'number', default: 1.3 },
    color: { type: 'color', default: '#b9cf52' },
    ring: { type: 'color', default: '#7d6a2c' },
    leaf: { type: 'color', default: '#3f9a3c' },
  },

  init() {
    const d = this.data;
    const skin = new THREE.Color(d.color);
    const ring = new THREE.Color(d.ring);
    const green = new THREE.Color(d.leaf);
    const bark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 });
    const foliage = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
    this.made = [bark, foliage];

    const group = new THREE.Group();
    const radius = d.height * THICK;
    for (const one of CANES) {
      const length = d.height * CANE * one.tall;
      const stalk = new THREE.Group();
      stalk.position.set(one.x * d.height, 0, one.z * d.height);
      stalk.rotation.set(one.lean[1] * DEG, 0, one.lean[0] * DEG);
      const body = new THREE.Mesh(cane(length, radius, one.joints, skin, ring), bark);
      this.made.push(body.geometry);
      stalk.add(body);
      if (one.leaves) {
        for (const leaf of LEAVES) {
          const mesh = new THREE.Mesh(blade(leaf.long * d.height, radius * 1.9, leaf.over, green), foliage);
          this.made.push(mesh.geometry);
          mesh.position.y = length - radius * 0.4;
          mesh.rotation.y = leaf.round * DEG;
          stalk.add(mesh);
        }
      }
      group.add(stalk);
    }
    group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.el.setObject3D('mesh', group);
  },

  /** The ring goes round the foot of the bundle. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: this.data.height * 0.24, thickness: 0.015 };
  },

  remove() {
    for (const thing of this.made ?? []) thing.dispose();
    this.el.removeObject3D('mesh');
  },
});
