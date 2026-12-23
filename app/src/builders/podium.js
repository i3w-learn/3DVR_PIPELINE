/**
 * A low oval table of one colour, for a lesson that shows a few things up
 * close on a plain page: wide from side to side, shallow from front to back,
 * its top edge rounded off, and matt, so that it takes the shadows of what
 * stands on it and shows no shine of its own.
 *
 * Made for the Hindi vowels (tools/build/swar.js): a letter and the thing
 * whose name begins with it stand on it side by side, and the word is
 * written on its front. A drum from `solidshape` pulled out into an oval
 * was tried first: it has forty flat sides, and pulled this wide the four
 * that face the child showed as bands.
 *
 * The origin is the middle of its foot, on the floor.
 *
 * Params:
 *   wide   half its width, in metres
 *   deep   half its depth, front to back
 *   tall   how high its top is
 *   round  how far its top edge is rounded off, at the front
 *   color  its paint
 */
AFRAME.registerComponent('podium', {
  schema: {
    wide: { type: 'number', default: 2 },
    deep: { type: 'number', default: 0.6 },
    tall: { type: 'number', default: 0.65 },
    round: { type: 'number', default: 0.035 },
    color: { type: 'color', default: '#fffaf3' },
  },

  init() {
    const d = this.data;
    // The outline of a drum one metre in radius, from its foot up its side, round its top edge and in to its middle.
    const edge = d.round / d.deep;
    const outline = [new THREE.Vector2(1, 0), new THREE.Vector2(1, d.tall - d.round)];
    const STEPS = 8;
    for (let k = 1; k <= STEPS; k += 1) {
      const a = (k / STEPS) * (Math.PI / 2);
      outline.push(new THREE.Vector2(1 - edge + Math.cos(a) * edge, d.tall - d.round + Math.sin(a) * d.round));
    }
    outline.push(new THREE.Vector2(0, d.tall));

    const geometry = new THREE.LatheGeometry(outline, 144);
    const paint = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.92, metalness: 0 });
    const mesh = new THREE.Mesh(geometry, paint);
    mesh.scale.set(d.wide, 1, d.deep);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  /** The ring goes round its foot. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: this.data.wide, thickness: 0.02 };
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    if (!mesh) return;
    mesh.geometry.dispose();
    mesh.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
