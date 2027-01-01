/**
 * What the street dog does in each step of "Safe on the road". He sits by the light when the two come, trots over to
 * them, and from then on nobody waits better than he: he sits, looks where the word is, and thumps his tail when the
 * cars may go. A touch: he gives his paw; the second time he puts his head to one side and laughs with his tongue.
 */
import { SIT, STAND, as, regard, trot, turning } from './sadak-dog.js';
import { CROSSING, EDGE, LAST, OVER, WAIT, goes as stepOff, hopsAt, looking, quick } from './sadak-acts.js';
import { FAR, LOW, NEAR, after, blend, clamp01, during, mix, smooth } from './sadak-stuff.js';

/** Where he sits when the lesson begins. */
const FIRST = { x: 1.2, z: -2.02, yaw: -0.75 }, EYE = [0, 1.26, 0.22], POLE = { x: 2.42, z: -2.4, yaw: -0.75 }, SIDE = { x: 0.74, z: -2.44, yaw: -0.5 };
/** The second he is with them. */
export const JOINS = 3.3;
const sits = (p, more = {}) => as({ ...SIT, x: p.x, z: p.z, yaw: p.yaw ?? p.turn, ...more }, SIT);

/** While he trots he looks half where he goes. */
const eased = (run) => 1 - 0.5 * smooth(Math.min(run / 0.2, (1 - run) / 0.35));
/** Up, a trot from one place to the other, round to the children and down again; the second value is how far on the way he is (0 to 1). */
function goes(t, go, from, to, long) {
  const dx = to.x - from.x, dz = to.z - from.z, far = Math.hypot(dx, dz), own = Math.atan2(dx, dz) - from.yaw, way = from.yaw + Math.atan2(Math.sin(own), Math.cos(own)) /* he turns the short way round */, run = clamp01((t - go) / long), s = far * (run * run * (3 - 2 * run) * 0.6 + run * 0.4), up = after(t, go - 0.45, 0.4), down = after(t, go + long + 0.45, 0.5); let p;
  if (run <= 0) p = blend(sits(from), as({ x: from.x, z: from.z, yaw: mix(from.yaw, way, up) }), up); else if (run < 1) p = { ...trot(s, { high: 0.06, long: 0.52 }), x: from.x + (dx * s) / far, z: from.z + (dz * s) / far, yaw: way }; else { p = turning(as({ x: to.x, z: to.z }), clamp01((t - go - long) / 0.5), way, to.yaw, 2); p = blend(p, sits(to), down); }
  const e = during(t, go - 0.02, go + long, 0.2); if (run > 0 && run < 1) p = blend(as({ x: p.x, z: p.z, yaw: p.yaw }), p, e); return [p, run];
}

/** Going a long way over the street: the kerb takes him down and up again, softly. */
const kerb = (z) => LOW * smooth((NEAR + 0.1 - z) / 0.24) * smooth((z - FAR + 0.1) / 0.24);
export function dogAt(step, t, w) {
  const { act, at } = step, sec = (n) => w.sec(at[n]), clock = w.clock, home = { x: WAIT.dog.x, z: WAIT.dog.z, yaw: WAIT.dog.turn }, child = [w.eye[0], w.eye[1] - 0.06, w.eye[2]], edge = { x: EDGE.dog.x, z: EDGE.dog.z, yaw: Math.PI }, over = { x: OVER.dog.x, z: OVER.dog.z, yaw: 0.28 }; let p, spot = child, much = 1, tilt = 0, run = 1, most = 1.3;
  if (act === 'hello') {
    const go = JOINS - 1.5; let k; [p, k] = goes(t, go, FIRST, home, 1.15); run = k; p.wag = 0.3 + 0.7 * during(t, 1.0, 6.4, 0.5); p.smile = 0.6; p.jaw = 0.16 * during(t, go, JOINS + 2.6, 0.4); p.tongue = 0.5 * during(t, go + 0.4, JOINS + 2.4, 0.4); p.pant = p.tongue;
    const two = [w.girl[0], w.girl[1], w.girl[2]]; spot = blend(two, child, after(t, JOINS + 0.5, 0.35)); spot = blend(spot, two, during(t, JOINS + 2.0, JOINS + 3.4, 0.35)); much = eased(run);
  } else if (act === 'look') { // His head goes round with theirs: right, left, right.
    const side = looking(w.sec, step, t - 0.2); p = sits(edge); p.wag = 0.12; p.smile = 0.5; const a = Math.PI - (side < 0 ? 2.05 : 1.45) * side; spot = [p.x + Math.sin(a) * 3, 0.5, p.z + Math.cos(a) * 3]; p.earL = [-0.1, 0, 0];
  } else if (act === 'hands' || act === 'safe') {
    const go = act === 'hands' ? sec('walk') + 0.1 : stepOff(w.sec, at) + 0.05, long = act === 'hands' ? CROSSING - 0.5 : LAST - 0.35; [p, run] = goes(t, go, edge, over, long); if (run > 0 && run < 1) p.y = kerb(p.z); const e = during(t, go, go + long, 0.3); p.wag = 0.25 + 0.5 * after(t, go + long + 0.6); p.smile = 0.6;
    if (run <= 0) { const side = act === 'safe' ? quick(t - 0.05, sec('look')) : 0, a = Math.PI - 1.45 * side; spot = [p.x + Math.sin(a) * 3, 0.5, p.z + Math.cos(a) * 3]; much = 1; } else if (run < 1) { spot = [w.girl[0], 0.9, w.girl[2]]; const back = during(run, 0.3, 0.48, 0.08) + during(run, 0.66, 0.84, 0.08); much = back; most = 1.25; p.jaw = 0.12 * e; } else { much = after(t, go + long + 0.3, 0.5); p.jaw = 0.17 * after(t, go + long + 0.8); p.tongue = 0.55 * after(t, go + long + 0.9); p.pant = p.tongue; }
  } else if (act === 'footpath') { // He trots ahead, sits down and watches her hop.
    const from = { x: 0.62, z: -1.98, yaw: -1.3 }, to = { x: -2.02, z: -1.86, yaw: 0.5 }; [p, run] = goes(t, 0.1, from, to, hopsAt(w.sec, at) + 2.5); if (run <= 0) p = as({ x: from.x, z: from.z, yaw: -1.57 }); p.wag = 0.3 + 0.7 * after(t, 4.2, 0.4); p.smile = 0.7; p.jaw = 0.15; p.tongue = 0.5 * after(t, 2.6, 0.4); p.pant = p.tongue; much = eased(run); spot = blend(child, [w.girl[0], w.girl[1], w.girl[2]], during(t, 3.4, step.length - 0.7, 0.4));
  } else {
    // While the light is shown he sits far on its other side, where he is seen whole; then he comes back to the two. By the crossing he sits at its right side.
    if (act === 'light') [p, run] = goes(t, 0.3, home, POLE, 2.1); else if (act === 'stop') [p, run] = goes(t, 0.25, POLE, home, 2.1); else if (act === 'go') [p, run] = goes(t, step.length - 2.5, home, SIDE, 0.8); else if (act === 'zebra') p = sits(SIDE); else p = sits(home); much = eased(run); p.smile = 0.45; p.wag = 0.16; const lamp = [w.lamp[0], w.lamp[1], w.lamp[2]], auto = [Math.max(0.95, w.auto[0]), 0.75, w.auto[2]]; // he looks over his shoulder only to the side it comes from
    if (act === 'light') { spot = blend(child, lamp, during(t, Math.max(2.3, sec('light') - 0.1), sec('green') + 0.9, 0.35)); p.earL = [-0.1, 0, 0]; tilt = 0.24 * during(t, sec('yellow') - 0.2, sec('green') + 1.2, 0.3); }
    else if (act === 'stop') { spot = blend(child, auto, during(t, 2.3, Math.max(3.3, sec('stand') + 0.5), 0.35)); p.smile = mix(0.45, 0.8, after(t, sec('stand') + 0.6)); p.wag = 0.16 + 0.5 * after(t, sec('stand') + 0.7, 0.4) * (1 - after(t, sec('stand') + 2.4, 0.6)); }
    else if (act === 'ready') { spot = blend(lamp, child, after(t, sec('ready') + 0.5, 0.4)); p.earL = [-0.12, 0, 0]; p.earR = [-0.12, 0, -0.4 * after(t, sec('ready') - 0.2)]; p.pitch += 0.08 * during(t, sec('ready') - 0.1, step.length, 0.3); p.quick = 0.35 * during(t, sec('ready'), step.length, 0.4); }
    else if (act === 'go') { spot = blend(auto, child, after(t, sec('roll') + 1.1, 0.4)); p.wag = 0.2 + 0.8 * during(t, sec('go'), sec('go') + 4, 0.4); p.jaw = 0.17 * during(t, sec('go'), sec('go') + 6, 0.4); p.tongue = 0.55 * during(t, sec('go') + 0.2, sec('go') + 6, 0.4); p.pant = p.tongue; }
    else if (act === 'zebra') { spot = blend(child, [-1.1, LOW, -4.4], during(t, sec('zebra') - 0.3, sec('zebra') + 1.8, 0.35)); p.wag = 0.16 + 0.5 * during(t, sec('again'), sec('again') + 2.2, 0.4); }
  }
  // After a right answer nobody is as glad as he.
  const s = t - (w.won ?? Infinity); if (s > 0) { p.wag = Math.max(p.wag, during(s, 0.1, 3.4, 0.3)); p.smile = Math.max(p.smile, during(s, 0.1, 3.4, 0.3)); if (act !== 'zebra') tilt += 0.2 * during(s, 0.2, 2.0, 0.3); }
  return regard(p, spot, much, { tilt, most });
}

/** A touch on him, laid over what he does. `n`: first or second answer, `l`: seconds since the touch. */
export function dogAnswers(p, n, l, eye) {
  const sitsNow = smooth((-p.pitch - 0.3) / 0.4); let q = p;
  if (n === 0) { // The paw: lifted, held out to the child, once up and down as one shakes hands, and put back.
    const k = after(l, 0.02, 0.26) * (1 - after(l, 1.5, 0.4)), shake = Math.sin((l - 0.45) * 11) * during(l, 0.4, 1.35, 0.15), paws = p.paws.map((v) => [...v]); paws[0] = [mix(paws[0][0], 0.085, k), mix(paws[0][1], 0.225 + 0.028 * shake, k), mix(paws[0][2], 0.235, k), mix(paws[0][3], 0.5, k)]; q = { ...p, paws, roll: p.roll - 0.05 * k, quick: Math.max(p.quick, 0.6 * k), smile: mix(p.smile, 1, k), earL: [mix(p.earL[0], 0.1, k), p.earL[1], p.earL[2]] }; q = regard(q, eye, k, { tilt: 0.1 * k }); void sitsNow;
  } else { const k = after(l, 0.02, 0.22) * (1 - after(l, 1.7, 0.45)); q = regard({ ...p }, eye, k, { tilt: 0.42 * k }); q.jaw = Math.max(p.jaw, 0.3 * k); q.tongue = Math.max(p.tongue, 0.9 * k); q.pant = Math.max(p.pant, k); q.wag = Math.max(p.wag, k); q.smile = mix(p.smile, 1, k); q.eyes = { ...p.eyes, lid: Math.max(p.eyes.lid, k > 0.5 ? 1 : 0), happy: 1 }; }
  return q;
}
export { EYE, STAND };
