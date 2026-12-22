/**
 * A face that shows a feeling: the round picture-card face a teacher holds
 * up, for the feelings lesson. Happy smiles, sad has a tear, angry frowns
 * with its brows down, scared has wide eyes and an open mouth, surprised an
 * "O", sleepy has its eyes shut and a Z or two over it.
 *
 * Why a card and not only the girl: the girl in the room (feelinglife.js)
 * shows each feeling with her whole body, but her face is a model's face and
 * cannot change. A small child reads a feeling first from a face, so the
 * face is shown too, beside the word, and it is the same face every time
 * the feeling is named.
 *
 * One mesh of plain colours, a few hundred triangles, facing +z. `size` is
 * how wide it is, in metres.
 */

import { flatMaterial, mergeParts, place } from './terrain.js';

const SKIN = { happy: '#ffd23f', sad: '#ffd96a', angry: '#ff8a4c', scared: '#ffe07a', surprised: '#ffd23f', sleepy: '#ffdc6e' };
const RIM = '#d9931a';
const INK = '#3a2414';
const WHITE = '#ffffff';
const PINK = '#ff8fa0';
const TEAR = '#4fb3ff';

/** A part: a geometry where it goes, in one colour. The face is one unit across; the whole is scaled at the end. */
const part = (geometry, x, y, z, color, turned = {}) => ({ geometry, matrix: place(x, y, z, turned), color });
const ball = (r, x, y, color, sx = 1, sy = 1, z = 0.07) => part(new THREE.SphereGeometry(r, 16, 12), x, y, z, color, { sx, sy, sz: 0.35 });
/** An arc of a ring in the face's own plane: `from` is the angle it starts at, `arc` how far round it goes. */
const curve = (r, tube, x, y, from, arc, color) => part(new THREE.TorusGeometry(r, tube, 8, 28, arc), x, y, 0.075, color, { rz: from });
const bar = (w, h, x, y, tilt, color) => part(new THREE.BoxGeometry(w, h, 0.05), x, y, 0.08, color, { rz: tilt });

function eyes(parts, { r = 0.085, sy = 1.35, y = 0.16 } = {}) {
  for (const s of [-1, 1]) parts.push(ball(r, s * 0.19, y, INK, 1, sy));
}

/** Wide-open eyes: white with a small dark middle. */
function wideEyes(parts, y = 0.17) {
  for (const s of [-1, 1]) {
    parts.push(ball(0.12, s * 0.2, y, WHITE, 1, 1.15, 0.066));
    parts.push(ball(0.055, s * 0.2, y - 0.01, INK, 1, 1.1, 0.09));
  }
}

/** A Z drawn with three bars, `h` tall, its middle at x y. */
function zed(parts, h, x, y) {
  const w = h * 0.8, t = h * 0.17;
  parts.push(bar(w, t, x, y + h / 2, 0, WHITE));
  parts.push(bar(w, t, x, y - h / 2, 0, WHITE));
  parts.push(bar(Math.hypot(w, h) * 0.92, t, x, y, Math.atan2(h, w), WHITE));
}

const FACES = {
  happy(parts) {
    eyes(parts);
    // A wide smile, the lower half of a ring.
    parts.push(curve(0.27, 0.045, 0, 0.0, Math.PI, Math.PI, INK));
    for (const s of [-1, 1]) parts.push(ball(0.075, s * 0.33, -0.08, PINK, 1.2, 0.8, 0.06));
  },
  sad(parts) {
    eyes(parts, { y: 0.12 });
    // Brows high in the middle.
    parts.push(bar(0.17, 0.04, -0.19, 0.3, 0.38, INK));
    parts.push(bar(0.17, 0.04, 0.19, 0.3, -0.38, INK));
    // The mouth turned down: the top of a ring, low on the face.
    parts.push(curve(0.17, 0.04, 0, -0.33, 0.25, Math.PI - 0.5, INK));
    // A tear running down from the left eye.
    parts.push(ball(0.045, -0.24, -0.06, TEAR, 1, 1.5, 0.09));
    parts.push(part(new THREE.ConeGeometry(0.036, 0.07, 10), -0.24, -0.0, 0.09, TEAR, { sz: 0.35 }));
  },
  angry(parts) {
    eyes(parts, { y: 0.1, sy: 1.1 });
    // Brows down in the middle, thick.
    parts.push(bar(0.2, 0.055, -0.18, 0.25, -0.42, INK));
    parts.push(bar(0.2, 0.055, 0.18, 0.25, 0.42, INK));
    // A tight mouth turned down.
    parts.push(curve(0.2, 0.045, 0, -0.42, 0.55, Math.PI - 1.1, INK));
  },
  scared(parts) {
    wideEyes(parts);
    // Brows up and drawn together.
    parts.push(bar(0.16, 0.04, -0.2, 0.36, 0.3, INK));
    parts.push(bar(0.16, 0.04, 0.2, 0.36, -0.3, INK));
    // An open mouth, wide and short, teeth showing.
    parts.push(ball(0.2, 0, -0.24, INK, 1, 0.5, 0.06));
    parts.push(bar(0.26, 0.045, 0, -0.205, 0, WHITE));
    // A cold drop of sweat on the forehead.
    parts.push(ball(0.04, 0.33, 0.32, TEAR, 1, 1.4, 0.09));
  },
  surprised(parts) {
    wideEyes(parts, 0.15);
    // Brows high and round.
    parts.push(curve(0.1, 0.03, -0.2, 0.31, 0.3, Math.PI - 0.6, INK));
    parts.push(curve(0.1, 0.03, 0.2, 0.31, 0.3, Math.PI - 0.6, INK));
    // An "O".
    parts.push(part(new THREE.TorusGeometry(0.09, 0.04, 8, 24), 0, -0.25, 0.075, INK, { sy: 1.25 }));
    parts.push(ball(0.07, 0, -0.25, '#7a2a1a', 1, 1.25, 0.06));
  },
  sleepy(parts) {
    // Eyes shut: two small arcs, curved down.
    for (const s of [-1, 1]) parts.push(curve(0.08, 0.028, s * 0.19, 0.16, Math.PI, Math.PI, INK));
    // A little yawning mouth.
    parts.push(ball(0.075, 0, -0.24, INK, 1, 1.25, 0.06));
    // Z z over the head, off to one side.
    zed(parts, 0.16, 0.48, 0.5);
    zed(parts, 0.1, 0.66, 0.7);
  },
};

AFRAME.registerComponent('feelingface', {
  schema: {
    mood: { type: 'string', default: 'happy' },
    size: { type: 'number', default: 0.5 },
  },

  init() {
    const { mood, size } = this.data;
    const draw = FACES[mood] ?? FACES.happy;
    const parts = [
      // The face, and the rim round it.
      part(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 44), 0, 0, 0, SKIN[mood] ?? SKIN.happy, { rx: Math.PI / 2 }),
      part(new THREE.TorusGeometry(0.5, 0.035, 8, 44), 0, 0, 0.02, RIM),
    ];
    draw(parts);
    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.scale.setScalar(size);
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    this.mesh = mesh;
    this.el.setObject3D('mesh', mesh);
  },

  tick(time) {
    // It hangs in the air, and sways a very little, as a card on a string would.
    if (this.mesh) this.mesh.rotation.y = 0.12 * Math.sin(time / 900);
  },

  remove() {
    this.mesh.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});
