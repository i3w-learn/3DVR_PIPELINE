/**
 * The people of the magic words lesson.
 *
 * Children, a grandfather, a sweet seller and two grown-ups who are talking.
 * Their heads are a little large, so that a child reads each face from far
 * away; all else is as in life. The face and the hair are in jadu-face.js, the
 * clothes and shoes in jadu-dress.js, the printed cloth in jadu-prints.js.
 *
 * Woven cloth, smooth warm skin, hair in strands, shiny shoes: what they are
 * made of comes from finish-kit.js, and each person is one mesh moved by its
 * joints (`fuse`), so five of them together are still light to draw.
 *
 * Good manners are done with the hands, so these have fingers: a soft half
 * closed hand at rest, an open hand to wave, to ask and to bless, one finger
 * for "one", and two palms pressed together for namaste.
 *
 * A hand is put where it is wanted (`armTo`, `reachFor`) and the shoulder
 * and the elbow between are worked out. A foot is put where it is wanted too
 * (`settle`): while somebody walks each foot stays on its own spot of the
 * floor until it is lifted to the next, and when the weight goes from one leg
 * to the other the feet stay and the knees give.
 *
 * Registers nothing; jadushabd.js uses it.
 */

import { as, finished, fuse, turned as shaped } from './finish-kit.js';
import { feel, gaze, glance, headOf, look, net, speak, wonder } from './jadu-face.js';
import { capOf, dressOf, FLAT } from './jadu-dress.js';
import { place } from './terrain.js';

/** How long the neck is between the collar and the chin. */
const NECK = 0.02;
const TAU = Math.PI * 2;
const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3();
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();

export { feel, gaze, glance, look, wonder };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;

const made = (parts, casts = true) => finished(parts, { casts });
/** Only the plain big shapes throw a shadow; hems, collars and buttons are drawn and that is all. */
const madeBoth = (parts) => { const g = new THREE.Group(); g.add(made(parts.filter((p) => !p.fine))); const f = parts.filter((p) => p.fine); if (f.length) g.add(made(f, false)); return [...g.children]; };

/** People who stand far off or small are made of fewer pieces: `few` counts them. */
let sparse = 1;
const few = (n, least) => Math.max(least, Math.round(n * sparse));
const turned = (line, how = {}) => shaped(line, sparse === 1 ? how : { ...how, ...(how.across && !how.folds && { across: few(how.across, 6) }), ...(how.rows && { rows: few(how.rows, 1) }) });
const ball = (r, x, y, z, color, turn = {}, shade = [0.9, 1.04], across = 14, up = 9) => ({ geometry: new THREE.SphereGeometry(r, few(across, 6), few(up, 5)), matrix: place(x, y, z, turn), color, shade });
const pill = (r, long, x, y, z, color, turn = {}, shade = [0.92, 1.03], sides = 8) => ({ geometry: new THREE.CapsuleGeometry(r, long, sides > 7 ? 3 : 1, sides), matrix: place(x, y, z, turn), color, shade });
/** One skin over a joint: `joint` hangs at -y, and the parts bend there. */
const limb = (parts, joint, y, soft) => { const m = made(parts); m.userData.limb = { joint, y, soft }; return m; };
/** A straight round limb, thick `r0` at the top and `r1` at the foot, both ends rounded. */
const tube = (r0, r1, long, color, shade = [0.95, 1.02]) => {
  const line = [];
  for (let i = 0; i <= 3; i += 1) { const a = (i / 3) * Math.PI / 2; line.push([Math.max(0.0005, Math.sin(a) * r0), r0 * Math.cos(a)]); }
  for (let i = 1; i <= 9; i += 1) line.push([mix(r0, r1, [0, 0.2, 0.36, 0.43, 0.48, 0.52, 0.57, 0.64, 0.8, 1][i]), -long * [0, 0.2, 0.36, 0.43, 0.48, 0.52, 0.57, 0.64, 0.8, 1][i]]);
  for (let i = 1; i <= 2; i += 1) { const a = (i / 2) * Math.PI / 2; line.push([Math.max(0.0005, Math.cos(a) * r1), -long - r1 * Math.sin(a)]); }
  return { geometry: turned(line, { across: 12, rows: line.length - 1 }), color, shade };
};

/* ----------------------------------------------------------------- hair -- */

/** A plait hanging from the origin: locks laid over each other, left and right, and a ribbon at its end. */
function plait(long, thick, color, ribbon, turns = 6) {
  const parts = [], step = long / turns;
  for (let i = 0; i < turns; i += 1) {
    const k = i / (turns - 1), r = thick * (1 - 0.3 * k);
    for (const s of [-1, 1]) parts.push(...as('hair', ball(r * 0.86, s * r * 0.36, -step * (i + (s > 0 ? 0.5 : 0)), s * r * 0.08, color, { sy: 1.02, sx: 0.86, sz: 0.92, rz: -s * 0.62 }, [0.8, 1.45], 7, 5)));
  }
  if (ribbon) {
    // A satin bow: a knot, two loops and two ends; and below it the brush of the hair.
    const y = -long + thick * 0.1, knot = new THREE.Color(ribbon).multiplyScalar(0.85);
    parts.push(...as('silk', ball(thick * 0.42, 0, y, thick * 0.42, knot, { sy: 1.1, sz: 0.8 }, [0.92, 1.06], 8, 6),
      { geometry: new THREE.TorusGeometry(thick * 0.5, thick * 0.16, 3, 8), matrix: place(0, y, 0, { rx: Math.PI / 2 }), color: ribbon },
      ...[-1, 1].flatMap((s) => [
        { geometry: net(7, 2, (i, j) => { const t = (i / 7) * TAU, r = Math.sin(t / 2), w = thick * (0.24 + 0.24 * r); return [s * thick * (0.12 + 1.15 * r * r), y + thick * 0.5 * Math.sin(t) * r + thick * 0.18 * r, thick * 0.5 + (j / 2 - 0.5) * w * 1.6 - thick * 0.1 * r]; }, { spread: [thick * 3, thick] }), color: ribbon, shade: [0.86, 1.08] },
        { geometry: net(3, 1, (i, j) => { const k = i / 3; return [s * thick * (0.1 + 0.5 * k) + (j - 0.5) * thick * (0.28 + 0.2 * k), y - thick * (0.1 + 1.25 * k) - (j - 0.5) * s * thick * 0.24 * k, thick * (0.5 + 0.12 * Math.sin(k * 4))]; }, { spread: [thick, thick] }), color: ribbon, shade: [0.86, 1.04] },
      ])));
    parts.push({ geometry: turned([[thick * 0.36, y - thick * 0.05], [thick * 0.6, y - thick * 0.8], [thick * 0.36, y - thick * 1.5], [0, y - thick * 1.8]], { across: 8, rows: 4 }), color, shade: [0.8, 1.3], kind: 'hair' });
  }
  return parts;
}

/* ---------------------------------------------------------------- hands -- */

/**
 * A hand, hanging from its wrist at the origin: the fingers point down (-y),
 * the palm looks forward (+z), and the thumb is on the outer side (`s`), as it
 * is when you stand with your palms to the front. `u` is how long it is, from
 * the wrist to the tip of the middle finger.
 *
 * A flat palm that narrows to the wrist; four fingers side by side from its
 * far edge, the middle one longest; a thumb from its side, close to the wrist.
 * Every finger bends at its root and in its middle, the thumb too.
 */
const ROW = [[0.166, -0.485, 0.9], [0.056, -0.51, 1], [-0.054, -0.5, 0.92], [-0.158, -0.462, 0.75]];
function handOf(s, u, skin, small, nails = false) {
  const hand = new THREE.Group(), digits = [], across = small ? 6 : 7;
  // The palm: soft flat ovals from the wrist to the knuckles.
  const rings = [[0.09, 0.098, 0.096], [0, 0.119, 0.112], [-0.09, 0.158, 0.098], [-0.2, 0.208, 0.086], [-0.34, 0.226, 0.078], [-0.45, 0.218, 0.066], [-0.5, 0.19, 0.05], [-0.525, 0.1, 0.018]];
  const n = small ? 10 : 12, position = [], uv = [], index = [];
  rings.forEach(([y, w, d], i) => {
    for (let j = 0; j <= n; j += 1) {
      const t = (j / n) * TAU, c = Math.cos(t), q = Math.sin(t), e = i < 2 ? 2 : 2.5, r = (Math.abs(c) ** e + Math.abs(q) ** e) ** (-1 / e);
      // The knuckles stand in a low arch, and the middle of the palm is a little hollow.
      const x = c * r * w, arch = i > 4 ? -0.05 * (x / 0.22 - s * 0.25) ** 2 + 0.01 : 0, hollow = q > 0 && i > 1 && i < 6 ? 0.016 * (1 - (x / w) ** 2) : 0;
      position.push(x * u, (y - arch) * u, (q * r * d - hollow) * u); uv.push(j / n, i / (rings.length - 1));
    }
  });
  for (let i = 0; i < rings.length - 1; i += 1) for (let j = 0; j < n; j += 1) { const a = i * (n + 1) + j, b = a + n + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const palm = new THREE.BufferGeometry();
  palm.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); palm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); palm.setIndex(index); palm.computeVertexNormals();
  const N = palm.getAttribute('normal');
  for (let i = 0; i < rings.length; i += 1) { const a = i * (n + 1), b = a + n; V.fromBufferAttribute(N, a).add(D.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, V.x, V.y, V.z); N.setXYZ(b, V.x, V.y, V.z); }
  palm.userData.spread = [u, u * 0.6];
  // The soft ball of the thumb.
  hand.add(made(as('skin', { geometry: palm, color: skin }, ball(u * 0.105, s * u * 0.12, -u * 0.18, u * 0.04, skin, { sy: 1.35, sz: 0.68, rz: s * 0.45 }, [0.98, 1.02], small ? 8 : 10, 6)), false));
  /** One finger: a root joint with a skin that bends round its middle joint. */
  const digit = (x, y, z, long, r0, r1) => {
    const root = new THREE.Group(), mid = new THREE.Group(), m = long * 0.5;
    root.position.set(x, y, z); mid.position.y = -m; root.rotation.order = 'YXZ';
    const line = [[0.0005, r0 * 0.6], [r0 * 0.8, r0 * 0.36], [r0, -r0 * 0.2], [mix(r0, r1, 0.35), -m * 0.62], [mix(r0, r1, 0.3), -m], [mix(r0, r1, 0.7), -m * 1.38], [r1, -long + r1 * 0.9], [r1 * 0.74, -long + r1 * 0.3], [0.0005, -long]];
    const g = turned(line, { across, rows: small ? 7 : sparse < 0.8 ? 8 : 10 }); g.scale(1, 1, 0.94);
    const parts = as('skin', { geometry: g, color: skin, shade: [1.03, 0.97] });
    // The nail: a paler, shinier patch on the back of the tip.
    if (nails) parts.push({ geometry: new THREE.SphereGeometry(r1 * 0.72, 5, 3), matrix: place(0, -long + r1 * 1.15, -r1 * 0.72, { sy: 1.25, sz: 0.42 }), color: new THREE.Color(skin).lerp(new THREE.Color('#ffd9c9'), 0.5), kind: 'lip', shade: [1, 1] });
    const skinned = finished(parts, { casts: false });
    skinned.userData.limb = { joint: mid, y: -m, soft: r0 * 0.8 };
    root.add(skinned, mid); hand.add(root); digits.push({ root, mid });
  };
  for (const [x, y, tall] of ROW) digit(s * x * u, y * u, 0, u * 0.485 * tall, u * (tall < 0.8 ? 0.051 : 0.058), u * (tall < 0.8 ? 0.041 : 0.046));
  digit(s * u * 0.15, -u * 0.15, u * 0.025, u * 0.39, u * 0.068, u * 0.05);
  // What throws its shadow: a plain flat ball.
  hand.add(made(as('skin', ball(u * 0.2, 0, -u * 0.34, 0, skin, { sy: 1.5, sz: 0.3 }, [1, 1], 8, 5))));
  return { hand, digits, pose: null };
}

/**
 * How a hand can be held. For each finger from the first to the little one how
 * far it bends at its root and in its middle; how far the four are spread; and
 * the thumb: how far out, how far round in front of the palm, how bent.
 */
const HANDS = {
  soft: { root: [0.22, 0.3, 0.36, 0.42], mid: [0.42, 0.5, 0.56, 0.6], fan: 0.02, thumb: [0.42, 0.5, 0.3] },
  open: { root: [0, -0.02, 0, 0.02], mid: [0.05, 0.05, 0.06, 0.08], fan: 0.13, thumb: [0.8, 0.12, 0.02] },
  flat: { root: [0, 0, 0, 0], mid: [0.02, 0.02, 0.02, 0.02], fan: -0.012, thumb: [0.3, 0.1, 0.05] },
  give: { root: [0.12, 0.14, 0.18, 0.22], mid: [0.16, 0.18, 0.22, 0.26], fan: 0.045, thumb: [0.72, 0.2, 0.1] },
  one: { root: [0, 1.35, 1.42, 1.45], mid: [0.03, 1.75, 1.75, 1.7], fan: 0, thumb: [0.3, 1.15, 0.75] },
  glass: { root: [0.62, 0.66, 0.7, 0.74], mid: [0.95, 0.98, 1.0, 1.0], fan: 0.01, thumb: [0.62, 1.25, 0.45] },
  stick: { root: [1.12, 1.16, 1.2, 1.22], mid: [1.6, 1.62, 1.62, 1.6], fan: 0, thumb: [0.42, 1.3, 0.85] },
  sweet: { root: [0.12, 0.14, 0.18, 0.24], mid: [0.62, 0.62, 0.64, 0.68], fan: 0.075, thumb: [0.8, 0.95, 0.35] },
};
HANDS.fist = { root: [1.4, 1.42, 1.44, 1.45], mid: [1.75, 1.75, 1.75, 1.7], fan: 0, thumb: [0.3, 1.15, 0.75] };
HANDS.thumb = { ...HANDS.fist, thumb: [1.25, 0.1, 0] };
HANDS.grab = { root: [0.3, 0.32, 0.36, 0.42], mid: [0.95, 0.95, 1.0, 1.0], fan: 0.12, thumb: [0.85, 0.9, 0.5] };
HANDS.start = HANDS.soft;

/** A hand by itself with a bit of sleeve, for the cards of the game: `u` is how long it is, `s` which side its thumb is (1: +x with the fingers down). */
export function cardHand(u, s = 1, skin = '#dfa97c', cloth = '#ffb81f') {
  sparse = 0.8;
  const group = new THREE.Group(), h = handOf(s, u, skin, false);
  h.hand.children.filter((o) => o.isMesh && o.userData.castShadow !== false).forEach((o) => { o.removeFromParent(); o.geometry.dispose(); });
  h.hand.add(made(as('cloth', { geometry: shaped([[u * 0.1, u * 0.2], [u * 0.17, u * 0.19], [u * 0.175, u * 0.02], [u * 0.17, -u * 0.05], [u * 0.12, -u * 0.05]], { across: 14, rows: 6 }), color: cloth }), false));
  group.add(h.hand);
  return { group, s, ...h, skinOf: fuse(group) };
}
/** Hold such a hand in one of the ways of HANDS. */
export const holdHand = (h, kind) => fingers({ arms: [h] }, 0, kind);

/**
 * One of the players. Its group's place is the ground under its feet and it
 * faces +z. Everything is in metres as it stands.
 *
 * @param {object} spec  one of FOLK in jadushabd.js: `leg`, `torso`,
 *   `head` (its half-width), `wide` (half the shoulders), `arm`, `dress`,
 *   `hair`, the colours `skin`, `locks`, `top`, `bottom`, `trim`, `shoe`,
 *   `cap`, `apron`, `face` (what makes the face its own: PLAIN in jadu-face.js),
 *   `small` (stands far off or small: made of fewer pieces), `pieces` (how
 *   finely, 1 is the finest), and what else is worn (jadu-dress.js)
 */
export function person(spec) {
  const { leg: L, torso: T, head: R, wide: SW, arm: A, dress, skin } = spec;
  sparse = spec.pieces ?? (spec.small ? 0.6 : 1);
  const q = sparse, group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  hips.position.y = L;
  group.add(hips);
  hips.add(body);
  const trousers = dress === 'shirt' || dress === 'kurta' || dress === 'night', low = spec.bottom ?? spec.top;
  const lr = 0.036 + L * 0.03 + (trousers ? 0.008 : 0), hw = Math.max(lr + 0.012, SW * 0.47), ankle = 0.05 + L * 0.015, half = (L - ankle) / 2;
  const a = A / 2, u = R * 0.9, ar = 0.03 + A * 0.024, wr = u * 0.118;
  const wear = dressOf(spec, { R, q, lr, half, ankle, footR: 0.05 + L * 0.026, ar, a, wr }), put = (on, parts) => { if (parts.length) on.add(...madeBoth(parts)); };

  // Legs: hip, knee and ankle. A bare leg has a knee and a calf.
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group(), knee = new THREE.Group(), foot = new THREE.Group(), long = half * 2;
    pivot.position.set(s * hw, 0, 0); knee.position.y = -half; foot.position.y = -half;
    const shape = trousers ? tube(lr, lr * 0.95, long, low)
      : { geometry: turned([[0.0005, lr], [lr * 0.85, lr * 0.5], [lr * 1.02, 0], [lr * 0.98, -long * 0.2], [lr * 0.84, -long * 0.42], [lr * 0.86, -long * 0.5], [lr * 0.78, -long * 0.57], [lr * 0.88, -long * 0.7], [lr * 0.74, -long * 0.86], [lr * 0.6, -long * 0.97], [lr * 0.5, -long * 1.03]], { across: few(12, 8), rows: 12 }), color: skin, shade: [0.95, 1.03] };
    // Under a saree only the feet are ever seen, and a knee would come through it.
    if (dress !== 'saree') pivot.add(limb(dress === 'night' ? [shape].flat().map((p) => ({ ...p, kind: 'plain', print: spec.print ? { of: spec.print, w: spec.printed ?? 0.11, h: spec.printed ?? 0.11 } : null })) : as(trousers ? 'cloth' : 'skin', shape), knee, -half, lr * 0.9));
    pivot.add(knee); knee.add(foot);
    const w = wear.leg(s); put(pivot, w.over); put(knee, w.shin); put(foot, w.foot);
    pivot.userData = { knee, foot };
    hips.add(pivot);
    return pivot;
  });

  // The clothes on the body, from the hips up. `swing` is a skirt, which hangs from the waist and follows late.
  const swing = new THREE.Group(); let skirt = null;
  put(body, wear.body);
  if (wear.swing) { swing.position.y = wear.swingY; put(swing, wear.swing); body.add(swing); }
  if (wear.skirt) { skirt = new THREE.Group(); put(skirt, wear.skirt); hips.add(skirt); }

  // The head: it turns and tips on the neck.
  const head = new THREE.Group(), skull = new THREE.Group();
  head.position.set(0, T + 0.02 + NECK, 0);
  body.add(head);
  skull.position.y = R * 0.93;
  head.add(skull);
  // What throws the shadow is a plain ball inside the head: the hair and the ears are too fine to count in it.
  skull.add(made(as('skin', ball(R * 0.93, 0, 0, -R * 0.06, skin, {}, [1, 1], 12, 8))));
  const f = headOf(skull, spec, q);
  if (spec.cap) skull.add(made(capOf(R, spec.cap)));
  // Two plaits, each hanging from behind an ear and free to swing.
  const plaits = [];
  if (spec.hair === 'plaits') for (const s of [-1, 1]) {
    const hang = new THREE.Group();
    hang.position.set(s * R * 0.99, -R * 0.2, -R * 0.14);
    hang.userData = { s, lean: s * 0.13 };
    hang.add(made(plait(R * 1.42, R * 0.22, spec.locks, spec.ribbon), false), made(as('hair', pill(R * 0.14, R * 1.3, 0, -R * 0.7, 0, spec.locks, {}, [1, 1], 6))));
    skull.add(hang); plaits.push(hang);
  }

  // Arms: a sleeve, one skin from the shoulder to the wrist that thins as it goes, and a hand.
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group(), elbow = new THREE.Group();
    shoulder.position.set(s * (SW - ar * 0.05), T - ar * 1.35, 0);
    elbow.position.y = -a;
    if (dress !== 'kurta' && dress !== 'night') shoulder.add(limb(as('skin', { geometry: turned([[0.0005, ar * 0.9], [ar * 0.8, ar * 0.5], [ar, -ar * 0.1], [ar * 0.98, -a * 0.35], [ar * 0.84, -a * 0.78], [ar * 0.8, -a], [ar * 0.88, -a * 1.2], [mix(ar * 0.8, wr, 0.45), -a * 1.58], [wr, -a * 1.9], [wr * 1.0, -a * 2], [wr * 0.7, -a * 2 - wr * 0.7], [0.0005, -a * 2 - wr]], { across: spec.small ? 8 : 10, rows: 13 }), color: skin, shade: [0.96, 1.02] }), elbow, -a, ar * 1.0));
    else elbow.add(made(as('skin', { geometry: turned([[wr * 1.1, -a * 0.7], [wr, -a * 0.95], [wr * 0.7, -a - wr * 0.7], [0.0005, -a - wr]], { across: 9, rows: 4 }), color: skin }), false));
    const w = wear.arm(s);
    if (w.whole.length) for (const parts of [w.whole.filter((p) => !p.fine), w.whole.filter((p) => p.fine)]) if (parts.length) shoulder.add(limb(parts, elbow, -a, ar * 1.1));
    put(shoulder, w.upper); put(elbow, w.wrist);
    shoulder.add(elbow);
    const h = handOf(s, u, skin, spec.small, !spec.small);
    h.hand.position.set(0, -a, 0);
    elbow.add(h.hand);
    body.add(shoulder);
    return { shoulder, elbow, ...h, s };
  });

  const up = L + T + 0.02 + NECK, shades = [[0, up + R * 0.9, 0, R * 0.95, 0.6], [0, L + 0.02, 0, SW * (dress === 'frock' ? 1.5 : 1.1), 0.7]];
  const skinOf = fuse(group, { shades });

  const who = {
    group, hips, body, head, skull, face: f, arms, legs, skirt, swing, plaits, skinOf,
    spec, seed: spec.seed ?? 0,
    leg: L, half, ankle, hipWide: hw, torso: T, R, wide: SW, reach: A, upper: a, palm: u,
    /** Where each foot is, from where it stands at rest, and how its toe tips. */
    feet: [{ x: 0, y: 0, z: 0, tip: 0 }, { x: 0, y: 0, z: 0, tip: 0 }],
    /** How tall, to the top of the head. */
    tall: up + R * 1.89,
    /** How high the shoulders, the chest and the eyes are when standing. */
    shoulderHigh: L + T - 0.04, chestHigh: L + T * 0.6, eyesHigh: up + R * 0.9,
    front: SW * 0.98 * FLAT,
  };
  look(who, 'open', 'smile');
  return who;
}

/** Give back everything a person was made of. */
export function unmake(who) {
  who.skinOf.dispose();
  who.group.removeFromParent();
}

/* ---------------------------------------------------------------- poses -- */

/** Standing, facing the way the group faces, arms down. Each act then moves what it needs. */
export function rest(who) {
  who.group.visible = true;
  who.group.scale.setScalar(1);
  who.hips.position.set(0, who.leg * 0.985, 0);
  who.hips.rotation.set(0, 0, 0);
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.body.scale.set(1, 1, 1);
  who.head.rotation.set(0, 0, 0);
  who.swing.rotation.set(0, 0, 0);
  who.kneeling = 0;
  for (const foot of who.feet) { foot.x = 0; foot.y = 0; foot.z = 0; foot.tip = 0; }
  if (who.skirt) { who.skirt.scale.set(1, 1, 1); who.skirt.rotation.set(0, 0, 0); }
  who.arms.forEach((arm) => { arm.shoulder.rotation.set(0.04, 0, arm.s * 0.2); arm.elbow.rotation.set(-0.34, 0, -arm.s * 0.06); arm.hand.rotation.set(-0.05, -arm.s * 1.15, 0); fingers(who, arm.s > 0 ? 1 : 0, 'soft'); });
  gaze(who, 0, 0);
}

/** Hold a hand in one of the ways of HANDS, `much` of the way from how it is held now. */
export function fingers(who, i, kind, much = 1) {
  const arm = who.arms[i], k = much >= 1 ? 1 : smooth(much), to = HANDS[kind];
  if (k <= 0) return;
  arm.digits.forEach(({ root, mid }, f) => {
    const thumb = f === 4, x = thumb ? 0 : -to.root[f], y = thumb ? -arm.s * to.thumb[1] : 0, z = arm.s * (thumb ? to.thumb[0] : (1.4 - f) * to.fan), m = -(thumb ? to.thumb[2] : to.mid[f]);
    root.rotation.set(mix(root.rotation.x, x, k), mix(root.rotation.y, y, k), mix(root.rotation.z, z, k));
    mid.rotation.x = mix(mid.rotation.x, m, k);
  });
}

/**
 * Alive while standing: a breath that lifts the chest and the shoulders, the
 * weight going slowly from one leg to the other, the head never quite still,
 * the arms loose.
 */
export function breathe(who, T) {
  // Everybody has a rhythm of their own, so no two move in step.
  T *= 0.84 + 0.34 * ((who.seed * 0.618) % 1);
  const s = who.seed, k = Math.sin(T * 1.9 + s * 3.1), shift = Math.sin(T * 0.85 + s * 1.7), size = who.leg / 0.345;
  who.hips.position.x = 0.013 * shift * size;
  who.hips.position.y -= 0.004 * size * (1 + shift * shift);
  who.hips.rotation.z = -0.022 * shift;
  who.body.rotation.z += 0.034 * shift;
  who.body.rotation.y += 0.03 * Math.sin(T * 0.6 + s);
  who.body.scale.set(1 + 0.008 * k, 1 + 0.012 * k, 1 + 0.024 * k);
  who.head.rotation.z += 0.032 * Math.sin(T * 0.8 + s * 2) - 0.02 * shift;
  who.head.rotation.x += 0.02 * Math.sin(T * 1.05 + s * 1.3);
  who.head.rotation.y += 0.045 * Math.sin(T * 0.5 + s * 2.7);
  who.arms.forEach((arm) => { arm.shoulder.rotation.x += 0.045 * Math.sin(T * 1.1 + s + arm.s); arm.shoulder.rotation.z += arm.s * 0.018 * k; arm.elbow.rotation.x += 0.05 * Math.sin(T * 0.95 + s * 2 + arm.s); });
}

/**
 * Walking `far` metres, `gone` of them so far, towards `dx`, `dz` (as the figure
 * sees it, one metre long). Whole steps: each foot stays where it was put down
 * until it is lifted to its next place, and both end together. `lead` (0 or 1): the foot that begins, for
 * somebody who turns while walking; without it, the foot on the side of the way.
 */
export function stride(who, gone, far, dx, dz, lead = null) {
  if (far < 0.02) return;
  // Small steps inside a saree or behind an apron, so no foot or knee comes through the cloth.
  const reach = who.leg * (who.spec.dress === 'saree' ? 0.12 : who.spec.apron ? 0.17 : who.leg > 0.5 ? 0.6 : 1.0) + 0.05, n = Math.max(2, Math.round(far / reach + 0.45)), S = far / n;
  const at = clamp(gone / S, 0, n - 1e-6), k = Math.floor(at), u = at - k;
  const spot = (j) => (j <= 0 ? 0 : Math.min(far, (j * far) / Math.max(1, n - 1)));
  const first = lead ?? (dx >= 0 ? 1 : 0), swingFoot = (k + first) % 2, lift = Math.sin(Math.PI * smooth(clamp((u - 0.06) / 0.88, 0, 1)));
  const moving = mix(k === 0 ? 0 : spot(k - 1), spot(k + 1), smooth((u - 0.06) / 0.88)), standing = spot(k);
  const much = smooth(Math.min(gone, far - gone) / (S * 0.5)), size = who.leg / 0.345;
  who.feet.forEach((foot, i) => {
    const off = (i === swingFoot ? moving : standing) - gone;
    foot.x = dx * off; foot.z = dz * off;
    if (i === swingFoot) { foot.y = 0.062 * size * lift; foot.tip = 0.5 * Math.sin(TAU * clamp(u, 0, 1)) * (u < 0.5 ? 1 : 0.55); }
    else foot.tip = 0;
  });
  const side = swingFoot ? 1 : -1, open = clamp((moving - standing) / (S * 1.6), -1, 1) * side;
  who.hips.position.y += who.leg * (-0.05 + 0.055 * Math.sin(Math.PI * u)) * much;
  who.hips.position.x -= side * 0.014 * size * Math.sin(Math.PI * u) * much;
  who.body.rotation.x += 0.06 * much * Math.max(0.2, dz); who.body.rotation.y -= 0.1 * open * much;
  who.body.rotation.z += side * 0.035 * Math.sin(Math.PI * u) * much;
  who.head.rotation.y += 0.09 * open * much;
  for (const arm of who.arms) {
    const go = open * arm.s * Math.min(1, far / 0.9) * clamp(S / (who.leg * 0.55), 0.25, 1);
    arm.shoulder.rotation.x += go * 0.62 * much;
    arm.elbow.rotation.x -= (0.22 * Math.min(1, far / 0.9) + 0.3 * Math.max(0, -go)) * much;
  }
}

/** The knees give, `much` from 0 to 1: before a jump, and as it lands. */
export function squash(who, much) {
  who.hips.position.y -= who.leg * 0.13 * much;
  who.body.rotation.x += 0.1 * much; who.head.rotation.x -= 0.06 * much;
  who.body.scale.y *= 1 - 0.035 * much;
}

/** Kneeling down, sat back on the heels. `much` is 0 standing to 1 down. */
export function kneel(who, much = 1) {
  const k = smooth(much), low = 0.095 + who.leg * 0.1;
  who.kneeling = k;
  who.hips.position.y = mix(who.hips.position.y, low, k);
  who.hips.position.x *= 1 - k;
  who.swing.scale.set(1 + 0.12 * k, 1 - 0.42 * k, 1 + 0.2 * k);
}

/** Last of all: put the feet on the floor and bend each leg to its foot. */
export function settle(who) {
  const { half, ankle, hipWide, kneeling: down = 0 } = who;
  if (down <= 0) who.swing.scale.set(1, 1, 1);
  who.legs.forEach((leg, i) => {
    const s = i ? 1 : -1, foot = who.feet[i], { knee, foot: shoe } = leg.userData;
    D.set(s * hipWide + foot.x, ankle + foot.y, foot.z).sub(who.hips.position);
    D.x -= s * hipWide;
    D.applyQuaternion(Q2.copy(who.hips.quaternion).invert());
    const far = clamp(D.length(), half * 0.3, half * 2 * 0.9995);
    D.normalize();
    const bend = Math.acos(clamp(far / (2 * half), -1, 1));
    // The knee goes forward and a very little out.
    P.set(s * 0.12, 0, 1); P.addScaledVector(D, -P.dot(D)).normalize();
    E.copy(D).multiplyScalar(Math.cos(bend)).addScaledVector(P, Math.sin(bend));
    V.copy(D).multiplyScalar(far).addScaledVector(E, -half).normalize();
    leg.quaternion.setFromUnitVectors(DOWN, E);
    V.applyQuaternion(Q2.copy(leg.quaternion).invert());
    knee.quaternion.setFromUnitVectors(DOWN, V);
    // The shoe stays flat to the floor however the leg leans.
    shoe.quaternion.copy(who.hips.quaternion).multiply(leg.quaternion).multiply(knee.quaternion).invert();
    if (foot.tip) shoe.quaternion.multiply(Q.setFromAxisAngle(V.set(1, 0, 0), foot.tip));
    if (down > 0) {
      // Down on the knees: the thighs forward, the shins folded back under them.
      leg.quaternion.slerp(Q.setFromAxisAngle(V.set(1, 0, 0), -1.18), down);
      knee.quaternion.slerp(Q.setFromAxisAngle(V.set(1, 0, 0), 2.62), down);
      shoe.quaternion.slerp(Q.setFromAxisAngle(V.set(1, 0, 0), 0.85), down);
    }
  });
}

/**
 * What hangs follows late. `drift` is where the body was a moment ago against
 * where it is now, as the figure sees it: { x, y, z } metres and `turn` radians.
 */
export function trail(who, drift, T) {
  const s = who.seed, x = clamp(drift.x * 1.5 + drift.turn * 0.5, -0.5, 0.5), z = clamp(drift.z * 1.5, -0.5, 0.5), up = clamp(-drift.y * 3.5, -0.4, 0.45);
  for (const p of who.plaits) {
    const side = p.userData.s;
    // They hang straight down from the head however it tips, swing with it, and fly out a little in a jump.
    p.rotation.z = p.userData.lean - who.head.rotation.z * 0.6 + x + side * Math.abs(up) * 0.7 + 0.03 * Math.sin(T * 1.3 + side + s);
    p.rotation.x = -who.head.rotation.x * 0.75 - who.body.rotation.x * 0.6 - z + 0.035 * Math.sin(T * 1.1 + side * 2 + s);
    // Never into the cheek or the shoulder.
    p.rotation.z = side > 0 ? Math.max(0.03, p.rotation.z) : Math.min(-0.03, p.rotation.z);
  }
  who.swing.rotation.z = -who.body.rotation.z * 0.5 + x * 0.6 + 0.018 * Math.sin(T * 1.2 + s);
  who.swing.rotation.x = -who.body.rotation.x * 0.7 - z * 0.6 + 0.012 * Math.sin(T * 1.7 + s * 2);
  // Fingers are never quite still.
  who.arms.forEach((arm, i) => arm.digits.forEach(({ root, mid }, f) => { const w = 0.035 * Math.sin(T * (1.1 + 0.13 * i) + f * 0.8 + s * 3 + i * 2); root.rotation.x -= w; mid.rotation.x -= w * 0.8; }));
  if (who.skirt) { who.skirt.rotation.z = x * 0.14; who.skirt.rotation.x = -z * 0.14; }
}

/*
 * Only for people with `even`: half way between two places an arm goes by the way
 * its parts point, seen from the body. Mixing the turns of the joints themselves
 * takes the shorter way round, and where both ways are equally long it flips.
 */
const U0 = new THREE.Vector3(), U1 = new THREE.Vector3(), HINT = new THREE.Vector3(), AWAY = new THREE.Vector3(), MID = new THREE.Vector3(), S1 = new THREE.Vector3(), S2 = new THREE.Vector3(), Q3 = new THREE.Quaternion(), Q4 = new THREE.Quaternion(), Q5 = new THREE.Quaternion(), M2 = new THREE.Matrix4();
const between = (a, b, k, out) => { const w = Math.acos(clamp(a.dot(b), -1, 1)), s = Math.sin(w), x = s < 1e-4 ? 1 - k : Math.sin((1 - k) * w) / s, y = s < 1e-4 ? k : Math.sin(k * w) / s; return out.set(a.x * x + b.x * y, a.y * x + b.y * y, a.z * x + b.z * y).normalize(); };
/** From direction a to b, as far as `k`; if they are opposite, round by `hint`. */
function wayBetween(a, b, k, hint, out) {
  const w = Math.acos(clamp(a.dot(b), -1, 1)); MID.addVectors(a, b).addScaledVector(hint, 0.9 * smooth((w - 1.7) / 1.0)).normalize();
  between(a, MID, k, S1); between(MID, b, k, S2); return between(S1, S2, k, out);
}
function reachEvenly(arm, upper, fore, k) {
  HINT.set(arm.s * 0.8, 0, 0.6); U0.copy(DOWN).applyQuaternion(arm.shoulder.quaternion); U1.copy(DOWN).applyQuaternion(Q3.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion)); AWAY.copy(fore); wayBetween(U0, upper, k, HINT, U0); wayBetween(U1, AWAY, k, HINT, U1);
  arm.shoulder.quaternion.setFromUnitVectors(DOWN, U0); arm.elbow.quaternion.setFromUnitVectors(DOWN, U1.applyQuaternion(Q3.copy(arm.shoulder.quaternion).invert()));
}
/** The hand between two turns `a` and `b`, both seen from the body: the fingers go their way, the palm is carried along and then twisted, never through the fingers. */
function handEvenly(arm, a, b, k, cut = TWIST) {
  S1.set(0, -1, 0).applyQuaternion(a); S2.set(0, -1, 0).applyQuaternion(b); HINT.set(arm.s * 0.35, 0, 1).normalize(); AWAY.copy(S1); FAR.copy(S2); wayBetween(AWAY, FAR, k, HINT, U0);
  U1.set(0, 0, 1).applyQuaternion(a).applyQuaternion(Q4.setFromUnitVectors(AWAY, U0)); MID.set(0, 0, 1).applyQuaternion(b).applyQuaternion(Q4.setFromUnitVectors(FAR, U0));
  let twist = Math.atan2(S1.crossVectors(U1, MID).dot(U0), U1.dot(MID)); if (twist * arm.s < -cut) twist += arm.s * Math.PI * 2; else if (twist * arm.s > Math.PI * 2 - cut) twist -= arm.s * Math.PI * 2;
  U1.applyQuaternion(Q4.setFromAxisAngle(U0, twist * k)); U1.addScaledVector(U0, -U1.dot(U0)).normalize(); U0.negate(); S1.crossVectors(U0, U1); Q4.setFromRotationMatrix(M2.makeBasis(S1, U0, U1)); arm.hand.quaternion.copy(Q5.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).invert().multiply(Q4));
}
/** An arm between a pose that was kept (its shoulder, elbow and hand) and the one it has now. */
export function armBetween(arm, shoulder, elbow, hand, k) {
  const a = Q0a.copy(shoulder).multiply(elbow).multiply(hand), b = Q0b.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).multiply(arm.hand.quaternion), upper = UP1.copy(DOWN).applyQuaternion(arm.shoulder.quaternion), fore = UP2.copy(DOWN).applyQuaternion(Q3.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion));
  arm.shoulder.quaternion.copy(shoulder); arm.elbow.quaternion.copy(elbow); reachEvenly(arm, upper, fore, k); handEvenly(arm, a, b, k);
}
const TWIST = 3.1, FAR = new THREE.Vector3(), Q0a = new THREE.Quaternion(), Q0b = new THREE.Quaternion(), UP1 = new THREE.Vector3(), UP2 = new THREE.Vector3();
/**
 * Put a hand at a place given as the body sees it: from the middle of the
 * hips, +x the figure's +x side, +y up the body, +z in front of it. The
 * shoulder and the elbow are worked out, the elbow hanging down and a
 * little out and back, as an elbow does. `much` is how far to go from the
 * arm as it is (0) to the place (1).
 */
export function armTo(who, i, x, y, z, much = 1) {
  if (much <= 0) return;
  const arm = who.arms[i], a = who.upper, b = who.upper;
  D.set(x, y, z).sub(arm.shoulder.position);
  const far = clamp(D.length(), 0.02, (a + b) * 0.985);
  D.normalize();
  const bend = Math.acos(clamp(far / (a + b), -1, 1));
  // Which way the elbow goes: down, out and a little back, squared to the line of the arm.
  P.set(arm.s * 0.55, -0.75, -0.4);
  P.addScaledVector(D, -P.dot(D));
  if (P.lengthSq() < 1e-6) P.set(arm.s, 0, 0);
  P.normalize();
  E.copy(D).multiplyScalar(Math.cos(bend)).addScaledVector(P, Math.sin(bend));
  // The forearm, from the elbow to the place.
  V.copy(D).multiplyScalar(far).addScaledVector(E, -a).normalize();
  Q.setFromUnitVectors(DOWN, E);
  const k = clamp(much, 0, 1);
  if (who.even && k < 1) { reachEvenly(arm, E, V, k); return; }
  if (k >= 1) arm.shoulder.quaternion.copy(Q); else arm.shoulder.quaternion.slerp(Q, k);
  V.applyQuaternion(Q2.copy(Q).invert());
  Q.setFromUnitVectors(DOWN, V);
  if (k >= 1) arm.elbow.quaternion.copy(Q); else arm.elbow.quaternion.slerp(Q, k);
}

/** A face that is alive: it blinks now and then, each in their own time. `T` is the lesson's clock. */
export function blink(who, T, mouth = 'smile') {
  const every = 3.3 + (who.seed * 0.37) % 1.4, t = (T + who.seed * 2.1) % every;
  // Down quickly, up a little slower.
  who.blink = t < 0.07 ? smooth(t / 0.07) : t < 0.12 ? 1 : t < 0.26 ? 1 - smooth((t - 0.12) / 0.14) : 0;
  look(who, 'open', mouth);
}

/** Talking: the mouth makes words. */
export function chat(who, t, eyes = 'open') { look(who, eyes, 'smile'); speak(who, t); }

/** Put a hand at a place in the room (the figure's place, turn and lean must already be set). */
export function reachFor(who, i, x, y, z, much = 1) {
  if (much <= 0) return;
  who.body.updateWorldMatrix(true, false);
  V.set(x, y, z);
  who.body.worldToLocal(V);
  armTo(who, i, V.x, V.y, V.z, much);
}

const FINGERS = new THREE.Vector3(), PALM = new THREE.Vector3(), SIDE = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4();
/** Turn a hand at the wrist: which way its fingers point and which way its palm looks, both as the body sees it. */
export function turnHand(who, i, [fx, fy, fz], [nx, ny, nz], much = 1, cut = TWIST) {
  if (much <= 0) return;
  const arm = who.arms[i];
  FINGERS.set(fx, fy, fz).normalize(); PALM.set(nx, ny, nz); PALM.addScaledVector(FINGERS, -PALM.dot(FINGERS)).normalize();
  D.copy(FINGERS).negate(); SIDE.crossVectors(D, PALM);
  Q.setFromRotationMatrix(M.makeBasis(SIDE, D, PALM));
  if (who.even && much < 1) { handEvenly(arm, Q3.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).multiply(arm.hand.quaternion), Q, smooth(much), cut); return; }
  Q2.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).invert().multiply(Q);
  if (much >= 1) arm.hand.quaternion.copy(Q2); else arm.hand.quaternion.slerp(Q2, smooth(much));
}
/**
 * Put the inside of a hand against a place, given as the body sees it. `f` and
 * `n` are where the fingers point and the palm looks; `off` is how far from the
 * palm the place is (half as thick as what is held).
 */
export function palmTo(who, i, x, y, z, f, n, { off = 0, along = 0.36, much = 1, hold = null, cut } = {}) {
  if (much <= 0) return;
  const lf = Math.hypot(...f), ln = Math.hypot(...n), far = who.palm * along / lf, back = (who.palm * 0.082 + off) / ln;
  armTo(who, i, x - f[0] * far - n[0] * back, y - f[1] * far - n[1] * back, z - f[2] * far - n[2] * back, much);
  turnHand(who, i, f, n, much, cut);
  if (hold) fingers(who, i, hold, much);
}
/** The same for a place in the room; `f` and `n` are still as the body sees them. */
export function palmAt(who, i, x, y, z, f, n, how) {
  who.body.updateWorldMatrix(true, false);
  W.set(x, y, z);
  who.body.worldToLocal(W);
  const k = 1 / who.group.scale.x;
  palmTo(who, i, W.x, W.y, W.z, f, n, how?.off ? { ...how, off: how.off * k } : how);
}
/** Where a thing `off` thick (from its middle) is, in the room, when it lies in a hand. */
export function gripOf(who, i, out, off = 0, along = 0.36) {
  const hand = who.arms[i].hand;
  hand.updateWorldMatrix(true, false);
  return hand.localToWorld(out.set(0, -who.palm * along, who.palm * 0.082 + off / who.group.scale.x));
}

/** A wave with one arm: the elbow out and bent, the forearm up, the open palm to whoever is in front, and the hand going from side to side at the wrist, a little behind the arm. */
export function wave(who, i, t, much = 1) {
  if (much <= 0) return;
  const arm = who.arms[i], A = who.reach, k = smooth(much), to = Math.sin(t * 8.2), late = Math.sin(t * 8.2 - 0.75);
  armTo(who, i, arm.shoulder.position.x + arm.s * A * (0.72 + 0.06 * to), arm.shoulder.position.y + A * 0.42, A * 0.3, much);
  // On its way up and down the elbow folds, so the arm never swings out straight.
  if (much < 1) arm.elbow.rotateX(-1.15 * Math.sin(Math.PI * clamp(much, 0, 1)));
  turnHand(who, i, [arm.s * (0.12 + 0.36 * late), 1, 0.06], [-arm.s * 0.08, 0, 1], much);
  fingers(who, i, 'open', much * 1.6);
  who.body.rotation.z += -arm.s * (0.05 + 0.012 * to) * k;
  who.head.rotation.z += arm.s * 0.05 * k;
}

/** Namaste: the two flat palms pressed together at the chest, finger tips up, thumbs to the chest, the elbows out, and a small bow. */
export function namaste(who, much = 1, bow = much, lift = 0) {
  const k = smooth(much), b = smooth(bow), y = who.torso * 0.66 + lift, z = who.front + who.palm * 0.34 + lift;
  // They come together from the sides.
  const gap = who.reach * 0.3 * (1 - smooth(clamp((much - 0.25) / 0.7, 0, 1)));
  for (const i of [0, 1]) { const s = who.arms[i].s; palmTo(who, i, s * gap, y, z, [-s * 0.02, 1, 0.2], [-s, 0, 0], { much, hold: 'flat' }); }
  who.head.rotation.x += 0.26 * b;
  who.body.rotation.x += 0.14 * b;
}

/** A hand laid flat on the chest. */
export function onChest(who, i, much = 1, y = 0.66) {
  const s = who.arms[i].s;
  palmTo(who, i, s * who.wide * 0.12, who.torso * y, who.front * 0.99, [-s, 0.42, 0.04], [0, 0, -1], { much, along: 0.5, hold: 'flat' });
}

/** A hand to the mouth: "oh no". */
export function toMouth(who, i, much = 1) {
  const s = who.arms[i].s;
  palmTo(who, i, s * who.R * 0.06, who.torso + who.R * 0.52, who.R * 0.97, [-s * 0.55, 1, 0], [0, 0.05, -1], { much, along: 0.62, hold: 'give' });
}

/** A bow of the head and a little of the back. */
export function bow(who, much = 1) {
  const k = smooth(much);
  who.head.rotation.x += 0.36 * k;
  who.body.rotation.x += 0.2 * k;
}

/**
 * Look at a place in the room: the head turns `much` of the way to it, and
 * the eyes go `eyes` of the way (all the way, unless told). A head that
 * turns only a little, with eyes that go the whole way, keeps a face to the
 * child while it looks at somebody beside it.
 */
export function faceTo(who, x, y, z, much = 1, eyes = much) {
  if (much <= 0 && eyes <= 0) return;
  who.group.updateWorldMatrix(true, false);
  V.set(x, y, z);
  who.group.worldToLocal(V);
  const side = Math.atan2(V.x, Math.max(0.05, V.z)), up = Math.atan2(V.y - who.eyesHigh, Math.hypot(V.x, V.z));
  const k = smooth(much);
  who.head.rotation.y += clamp(side, -0.9, 0.9) * 0.75 * k;
  who.head.rotation.x += -clamp(up, -0.6, 0.6) * 0.7 * k;
  // The eyes go the rest of the way.
  glance(who, x, y, z, eyes);
}
