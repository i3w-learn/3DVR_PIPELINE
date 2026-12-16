/**
 * A skin that can bend, for a man who was made in one stiff piece.
 *
 * The boatman (realturbanman) is a scan of an old man standing with his right
 * hand on a walking stick. He has no bones: he is one shell of triangles,
 * stick and all. A boatman who is poling a boat has to move his arm.
 *
 * So he is given bones here, from his shape alone:
 *
 *  1. The stick is cut away. The pole goes through the same fist.
 *  2. Every corner of the shell is measured ALONG THE SKIN from that fist.
 *     That, not distance through the air, is what says "this is arm": his
 *     sleeve hangs a finger's width from his ribs, but along the cloth the
 *     ribs are half a metre further from the hand than the sleeve is.
 *  3. From that measure each corner is shared out among six bones: the hand,
 *     forearm and upper arm, the chest, the head, and the rest of him, which
 *     does not move. Where sleeve becomes kurta the share fades out over a
 *     hand's width, as loose cloth does.
 *
 * Only his right arm is given bones. His left hand hangs open against his
 * kurta and is one skin with it: it cannot hold anything, and cut free it
 * looks like a board. So it stays where it hangs and he poles with one hand.
 *
 * Nothing here draws anything, and nothing here needs a browser: it is
 * arithmetic on lists of numbers, so it can be run and checked on its own.
 * builders/riverman.js makes the bones and moves them.
 */

/** The bones, in the order their numbers are used below. */
export const BONES = ['rest', 'chest', 'head', 'upper', 'fore', 'hand'];

/**
 * Where things are on him as he was modelled: metres, feet on the ground at
 * 0, facing +z, his left at +x.
 */
export const BODY = {
  /** Where he bends when he leans: the waist. And the bottom of his neck. */
  waist: [0, 0.98, -0.02],
  neck: [0, 1.43, -0.02],

  /** Kurta below this is not chest at all, above this it all is. */
  chest: [0.86, 1.16],

  /** His right arm. */
  shoulder: [-0.168, 1.32, -0.04],
  elbow: [-0.258, 1.022, -0.008],
  wrist: [-0.224, 0.868, 0.155],
  /** A point inside the fist on the line the stick ran along, and which way that line ran. */
  grip: [-0.2165, 0.845, 0.1855],
  across: [0.0437, 0.9960, 0.0784],
  /** Metres along the skin from the knuckles to the wrist and to the elbow. */
  wristAt: 0.14,
  elbowAt: 0.35,
  /** Sleeve that hangs clear of the body ends between these (along the skin); above the armpit the cloth is shared out to these. */
  sleeve: [0.45, 0.53],
  cloth: [0.50, 0.78],

  /** The walking stick: from its foot to where it goes into the fist, and how thick to cut. */
  stick: { foot: [-0.257, 0, 0.118], top: [-0.222, 0.80, 0.181], wide: 0.036, under: 0.795 },
};

const smooth = (from, to, x) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** How far point (x, y, z) is from the line between a and b. */
function fromLine(x, y, z, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const along = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
  return Math.hypot(x - a[0] - dx * along, y - a[1] - dy * along, z - a[2] - dz * along);
}

/**
 * Corners that are in the same place are one corner. A model keeps several
 * where its picture has a seam, and a measure along the skin must not stop
 * at a seam.
 */
function weld(position) {
  const of = new Int32Array(position.length / 3);
  const at = [];
  const seen = new Map();
  for (let i = 0; i < of.length; i += 1) {
    const x = position[i * 3], y = position[i * 3 + 1], z = position[i * 3 + 2];
    const key = `${Math.round(x * 5000)},${Math.round(y * 5000)},${Math.round(z * 5000)}`;
    let corner = seen.get(key);
    if (corner === undefined) { corner = at.length / 3; seen.set(key, corner); at.push(x, y, z); }
    of[i] = corner;
  }
  return { of, at, count: at.length / 3 };
}

/**
 * How far every corner is from the nearest of `starts`, going along the
 * edges of the triangles and never through the air.
 */
function alongSkin(starts, links, count) {
  // Numbers as wide as the sums: a rounded-off copy would look further away than the sum it came from, and be put in again for ever.
  const far = new Float64Array(count).fill(Infinity);
  // A heap of [how far, corner], nearest first.
  const heap = [];
  const push = (d, c) => {
    heap.push([d, c]);
    for (let i = heap.length - 1; i > 0;) {
      const up = (i - 1) >> 1;
      if (heap[up][0] <= heap[i][0]) break;
      [heap[up], heap[i]] = [heap[i], heap[up]];
      i = up;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        const l = i * 2 + 1, r = l + 1;
        let least = i;
        if (l < heap.length && heap[l][0] < heap[least][0]) least = l;
        if (r < heap.length && heap[r][0] < heap[least][0]) least = r;
        if (least === i) break;
        [heap[least], heap[i]] = [heap[i], heap[least]];
        i = least;
      }
    }
    return top;
  };
  for (const start of starts) { far[start] = 0; push(0, start); }
  while (heap.length) {
    const [d, c] = pop();
    if (d > far[c]) continue;
    const link = links[c];
    for (let i = 0; i < link.length; i += 2) {
      const next = link[i], reach = d + link[i + 1];
      if (reach < far[next]) { far[next] = reach; push(reach, next); }
    }
  }
  return far;
}

/**
 * Give the shell bones.
 *
 * @param {object} shell
 * @param {ArrayLike<number>} shell.position  x, y, z of every corner, in metres as he stands
 * @param {ArrayLike<number>} shell.index     the triangles, three corners each
 * @returns {{
 *   index: number[],                           the triangles that are left when the stick has gone
 *   bones: Uint16Array, shares: Float32Array,  four bones for every corner, and how much of it each has
 *   measured: object                           what was found on the way, for checking
 * }}
 */
export function skin({ position, index }) {
  const { of, at, count } = weld(position);
  const X = (c) => at[c * 3], Y = (c) => at[c * 3 + 1], Z = (c) => at[c * 3 + 2];

  /* The stick: every corner near its line, below the fist. A triangle with a corner on it goes. */
  const stick = new Uint8Array(count);
  const { foot, top, wide, under } = BODY.stick;
  for (let c = 0; c < count; c += 1) if (Y(c) < under && fromLine(X(c), Y(c), Z(c), foot, top) < wide) stick[c] = 1;
  const kept = [];
  for (let t = 0; t < index.length; t += 3) {
    if (stick[of[index[t]]] || stick[of[index[t + 1]]] || stick[of[index[t + 2]]]) continue;
    kept.push(index[t], index[t + 1], index[t + 2]);
  }

  /* Along the skin from the fist. */
  const links = Array.from({ length: count }, () => []);
  const linked = new Set();
  const link = (a, b) => {
    const key = a < b ? a * count + b : b * count + a;
    if (a === b || linked.has(key)) return;
    linked.add(key);
    const d = Math.hypot(X(a) - X(b), Y(a) - Y(b), Z(a) - Z(b));
    links[a].push(b, d);
    links[b].push(a, d);
  };
  for (let t = 0; t < kept.length; t += 3) {
    const a = of[kept[t]], b = of[kept[t + 1]], c = of[kept[t + 2]];
    link(a, b); link(b, c); link(c, a);
  }
  // The knuckles: the furthest forward of the fist.
  const knuckles = [];
  for (let c = 0; c < count; c += 1) if (!stick[c] && X(c) < -0.12 && Y(c) > 0.8 && Y(c) < 0.95) knuckles.push(c);
  knuckles.sort((a, b) => Z(b) - Z(a)).splice(4);
  const far = alongSkin(knuckles, links, count);

  /* Shares. */
  const corners = position.length / 3;
  const bones = new Uint16Array(corners * 4), shares = new Float32Array(corners * 4);
  const share = new Float32Array(BONES.length);
  const order = BONES.map((_, b) => b);

  for (let i = 0; i < corners; i += 1) {
    const x = position[i * 3], y = position[i * 3 + 1], z = position[i * 3 + 2], d = far[of[i]];
    share.fill(0);
    let arm = 0;
    if (Number.isFinite(d)) {
      const hand = 1 - smooth(BODY.wristAt - 0.025, BODY.wristAt + 0.025, d);
      const fore = (1 - hand) * (1 - smooth(BODY.elbowAt - 0.045, BODY.elbowAt + 0.045, d));
      // Sleeve that hangs free is all arm. Above the armpit, sleeve and kurta are
      // one cloth: it is arm out at the shoulder and less and less so toward the
      // neck and down the ribs.
      const sleeve = 1 - smooth(BODY.sleeve[0], BODY.sleeve[1], d);
      const cloth = (1 - smooth(BODY.cloth[0], BODY.cloth[1], d)) * smooth(0.09, 0.19, -x) * smooth(1.07, 1.2, y) * (1 - smooth(1.36, 1.43, y));
      const upper = (1 - hand - fore) * Math.max(sleeve, cloth);
      share[3] = upper; share[4] = fore; share[5] = hand;
      arm = upper + fore + hand;
    }
    const body = 1 - arm;
    const around = Math.hypot(x - BODY.neck[0], z - BODY.neck[2]);
    const head = y > 1.5 ? 1 : smooth(1.40, 1.48, y) * (1 - smooth(0.10, 0.16, around));
    const chest = smooth(BODY.chest[0], BODY.chest[1], y);
    share[2] = body * head;
    share[1] = body * (1 - head) * chest;
    share[0] = body * (1 - head) * (1 - chest);
    // The four that have most of it.
    order.sort((a, b) => share[b] - share[a]);
    const sum = share[order[0]] + share[order[1]] + share[order[2]] + share[order[3]] || 1;
    for (let k = 0; k < 4; k += 1) { bones[i * 4 + k] = order[k]; shares[i * 4 + k] = share[order[k]] / sum; }
  }

  return {
    index: kept,
    bones,
    shares,
    measured: { corners: count, stick: stick.reduce((s, v) => s + v, 0), at, far, knuckles },
  };
}
