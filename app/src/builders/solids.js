/**
 * A plain solid shape, as a teacher holds one up: a cube, a cuboid, a
 * sphere, a cylinder, a cone or a pyramid, in one bright glossy colour.
 *
 * The 3D shapes lesson (tools/build/solidshapes.js) shows each shape twice:
 * a real thing the child knows (a dice, a gift box, a ball, a drum, a party
 * hat) and, beside it, the shape on its own. The real thing says where the
 * shape is met; the plain one says what the shape is, with nothing on it to
 * look at but its faces, edges and points.
 *
 * The origin is the foot of the shape, on whatever it stands on.
 *
 * Params:
 *   kind   cube | cuboid | sphere | cylinder | cone | pyramid
 *   size   how tall, in metres (default 0.2); a cuboid is twice as long as it is tall
 *   color  its paint
 *   rough  how matt the paint is, 0 to 1 (default 0.35: the gloss of a toy)
 *   flat   true for paint that takes no light and no shadow: one even tone,
 *          for a shape that is part of the page and not a thing on it
 *          (default false)
 */

/** Each shape's geometry for a height of 1, standing on y = 0. */
const MAKE = {
  cube: () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  cuboid: () => new THREE.BoxGeometry(2, 1, 1.2).translate(0, 0.5, 0),
  sphere: () => new THREE.SphereGeometry(0.5, 32, 20).translate(0, 0.5, 0),
  cylinder: () => new THREE.CylinderGeometry(0.42, 0.42, 1, 40).translate(0, 0.5, 0),
  cone: () => new THREE.ConeGeometry(0.45, 1, 40).translate(0, 0.5, 0),
  // Four sides on a square foot, a corner towards the child turned away: a face comes forward.
  pyramid: () => new THREE.ConeGeometry(0.62, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0),
};

AFRAME.registerComponent('solidshape', {
  schema: {
    kind: { type: 'string', default: 'cube' },
    size: { type: 'number', default: 0.2 },
    color: { type: 'color', default: '#d6332b' },
    rough: { type: 'number', default: 0.35 },
    flat: { type: 'boolean', default: false },
  },

  init() {
    const d = this.data;
    const make = MAKE[d.kind];
    if (!make) throw new Error(`solidshape: no shape called ${d.kind}`);
    const geometry = make();
    // Flat faces keep their own normals: a cube must show six flat faces, not one rounded lump.
    if (d.kind === 'sphere') geometry.computeVertexNormals();
    const paint = d.flat
      ? new THREE.MeshBasicMaterial({ color: d.color, fog: false, toneMapped: false })
      : new THREE.MeshStandardMaterial({ color: d.color, roughness: d.rough, metalness: 0.05, flatShading: d.kind === 'pyramid' });
    const mesh = new THREE.Mesh(geometry, paint);
    mesh.scale.setScalar(d.size);
    mesh.castShadow = !d.flat;
    mesh.receiveShadow = !d.flat;
    this.el.setObject3D('mesh', mesh);
  },

  /** The ring goes round the foot. */
  highlightAnchor() {
    const wide = this.data.kind === 'cuboid' ? 1.1 : 0.7;
    return { object3D: this.el.object3D, radius: this.data.size * wide, thickness: 0.015 };
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    if (!mesh) return;
    mesh.geometry.dispose();
    mesh.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
