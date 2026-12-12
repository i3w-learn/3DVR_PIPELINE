/**
 * Pointing at a part of a thing: an arrow, and a ring.
 *
 * The highlight ring on the ground says "this one" for a whole thing. It
 * cannot say "this part of it": the nose of a child, the window of a house.
 * A lesson about parts shows one whole thing all the time and needs to point
 * INTO it, at one place after another.
 *
 * So two small things a lesson places like any other object:
 *
 *   partarrow   a solid arrow whose TIP is where the entity is. It lies in
 *               the upright plane that faces the child and comes `from` a
 *               direction given in degrees (0 = from the child's right,
 *               90 = from above, 180 = from the left, 270 = from below).
 *               It nudges towards the part and back, which is what a finger
 *               does when it points.
 *   partring    a hoop standing upright, facing the child, `wide` by `tall`,
 *               with the entity at its middle. It swells and shrinks a
 *               little, as the highlight ring on the ground does.
 *
 * Both are one strong colour that glows a little of itself, so that they are
 * as clear on the shaded side of a house as on the sunny side, and neither
 * throws a shadow: they are signs, not things in the yard.
 */

/** One colour, lit by the sun but never dark: a sign has to be seen in shade too. */
function signMaterial(color) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.55,
    roughness: 0.6,
    metalness: 0,
  });
}

function clear(el) {
  const mesh = el.getObject3D('mesh');
  if (!mesh) return;
  mesh.traverse((part) => {
    part.geometry?.dispose();
    part.material?.dispose();
  });
  el.removeObject3D('mesh');
}

AFRAME.registerComponent('partarrow', {
  schema: {
    /** Tip to tail, in metres. */
    length: { type: 'number', default: 0.6 },
    /** The direction it comes from, in degrees: 0 right, 90 above, 180 left, 270 below. */
    from: { type: 'number', default: 180 },
    color: { type: 'color', default: '#e8320c' },
    /** How far it nudges towards the part and back, as a part of its length. */
    nudge: { type: 'number', default: 0.16 },
  },

  init() { this.build(); },
  update() { this.build(); },
  remove() { clear(this.el); },

  build() {
    clear(this.el);
    const { length, from, color } = this.data;
    const head = length * 0.4;
    const material = signMaterial(color);

    // Drawn pointing down the y axis, tip at the origin, then turned to come from where it should.
    const cone = new THREE.Mesh(new THREE.ConeGeometry(length * 0.2, head, 20), material);
    cone.rotation.z = Math.PI;
    cone.position.y = head / 2;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(length * 0.075, length * 0.075, length - head, 14), material);
    shaft.position.y = head + (length - head) / 2;

    const arrow = new THREE.Group();
    arrow.add(cone, shaft);
    // "From above" is the way it is drawn: 90 degrees. Any other direction is a turn about the line of sight.
    arrow.rotation.z = ((from - 90) * Math.PI) / 180;

    const holder = new THREE.Group();
    holder.add(arrow);
    holder.traverse((part) => { part.castShadow = false; part.receiveShadow = false; });
    this.el.setObject3D('mesh', holder);

    this.arrow = arrow;
    this.away = new THREE.Vector3(Math.cos((from * Math.PI) / 180), Math.sin((from * Math.PI) / 180), 0);
  },

  tick(time) {
    if (!this.arrow) return;
    // Back a little, then in again, once a second and a bit.
    const out = (0.5 + 0.5 * Math.sin(time / 190)) * this.data.nudge * this.data.length;
    this.arrow.position.copy(this.away).multiplyScalar(out);
  },
});

AFRAME.registerComponent('partring', {
  schema: {
    wide: { type: 'number', default: 0.4 },
    tall: { type: 'number', default: 0.4 },
    /** How thick the hoop is, in metres. */
    thick: { type: 'number', default: 0.02 },
    color: { type: 'color', default: '#e8320c' },
  },

  init() { this.build(); },
  update() { this.build(); },
  remove() { clear(this.el); },

  build() {
    clear(this.el);
    const { wide, tall, thick, color } = this.data;

    class Oval extends THREE.Curve {
      getPoint(t, target = new THREE.Vector3()) {
        const a = t * Math.PI * 2;
        return target.set((Math.cos(a) * wide) / 2, (Math.sin(a) * tall) / 2, 0);
      }
    }
    const hoop = new THREE.Mesh(new THREE.TubeGeometry(new Oval(), 56, thick / 2, 8, true), signMaterial(color));
    hoop.castShadow = false;
    hoop.receiveShadow = false;
    this.el.setObject3D('mesh', hoop);
    this.hoop = hoop;
  },

  tick(time) {
    if (!this.hoop) return;
    const swell = 1 + 0.06 * Math.sin(time / 260);
    this.hoop.scale.set(swell, swell, 1);
  },
});
