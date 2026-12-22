/**
 * What somebody in a room does with the room: put a hand on a thing, look at
 * a place, stand on a spot. Shared by the family at home (familylife.js) and
 * the class (classlife.js). How a body stands or sits is people-moves.js.
 *
 * Every place here is in the room's own metres. The figures hang straight
 * from the room's entity, and the room is not turned, so a figure's own
 * place is a place in the room.
 *
 *   cuecard   a Hindi name card that comes up at its own second of the step,
 *             as the voice says the word
 */

import { stepSeconds } from './lesson-seconds.js';
import { lookAt } from './people-moves.js';
import { graspAt } from './people-rig.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
export const during = (t, from, to, soft = 0.4) => smooth(Math.min((t - from) / soft, (to - t) / soft));

/** Stand a figure on a spot (`x`, `z`, `facing`), its feet at height `y`. */
export function putOn(made, { x, z, facing }, y) {
  made.mesh.position.set(x, y, z);
  made.mesh.rotation.y = facing;
}

/** A place in the room as the figure sees it: across, up and ahead of the spot it is on. */
const seen = [0, 0, 0];
function asSeen(made, x, y, z) {
  const at = made.mesh.position, turn = made.mesh.rotation.y;
  const dx = x - at.x, dz = z - at.z;
  seen[0] = dx * Math.cos(turn) - dz * Math.sin(turn);
  seen[1] = y - at.y;
  seen[2] = dx * Math.sin(turn) + dz * Math.cos(turn);
  return seen;
}

/** Put a hand (`s` 1 or -1) at a place in the room, `much` of the way there. */
export function reachTo(made, s, x, y, z, much = 1) {
  const [across, up, ahead] = asSeen(made, x, y, z);
  graspAt(made, made.pose, s, across, up, ahead, much);
}

/** Turn a head to a place in the room. */
export function gazeAt(made, x, y, z, much = 1) {
  const [across, up, ahead] = asSeen(made, x, y, z);
  const eyes = made.size.h * 0.9 + made.pose[1];
  lookAt(made.pose, across, ahead, up - eyes, much);
}

/** Where a hand is once the pose has been struck, in the room. */
export function handOf(made, s, out) {
  const k = made.size.foreArm;
  const bone = made.bones[s > 0 ? 'foreR' : 'foreL'];
  made.mesh.updateWorldMatrix(true, true);
  bone.localToWorld(out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k));
  return made.mesh.parent.worldToLocal(out);
}

AFRAME.registerComponent('cuecard', {
  schema: {
    char: { type: 'string' },
    height: { type: 'number', default: 0.24 },
    card: { type: 'color', default: '#fff3b0' },
    /** The second of the step it comes up at. */
    at: { type: 'number', default: 0 },
  },

  init() {
    const { char, height, card } = this.data;
    this.inner = document.createElement('a-entity');
    this.inner.setAttribute('glyph', { char, height, card });
    this.el.appendChild(this.inner);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const k = clamp01((stepSeconds() - this.data.at) / 0.35);
    this.inner.object3D.visible = k > 0;
    // A little past its size and back: it pops up, it does not fade in.
    this.inner.object3D.scale.setScalar(Math.max(0.001, k < 1 ? smooth(k) * (1 + 0.35 * Math.sin(k * Math.PI)) : 1));
  },
});
