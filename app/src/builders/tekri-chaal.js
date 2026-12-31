/**
 * How the elephant calf moves (tekri.js): its walk, its trunk, its ears and its face.
 *
 * `pose(p)` puts it into one pose out of plain numbers; the same numbers always give the same calf. `REST` lists them all. `feet(path, …)` works out where
 * the four feet stand at a moment of a walk: each is planted on its spot and stays there until it is lifted, one foot to a beat. Registers nothing.
 */
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** It was sculpted 1.46 m high at the shoulder; so much of that it is on the hill. */
export const SIZE = 0.67;
const Z = V(0, 0, 1), LINKS = 14, BEND = 10 / LINKS, LEGS = ['FL', 'FR', 'HL', 'HR'];

/** Shapes of the trunk, each five bends from its root to its tip: above 0 it lifts forward and up. */
export const TRUNK = {
  hang: [-0.01, -0.05, -0.02, 0.06, 0.22], rest: [0.00, -0.02, 0.04, 0.16, 0.42], lift: [0.34, 0.30, 0.20, 0.10, -0.24], hoot: [0.38, 0.34, 0.24, 0.02, -0.16], hail: [0.20, 0.25, 0.32, 0.20, -0.34],
  point: [0.24, 0.20, 0.05, -0.02, -0.04], offer: [0.13, 0.12, 0.05, 0.04, 0.10], curl: [0.04, 0.06, 0.26, 0.42, 0.40], sniff: [0.12, 0.16, 0.10, -0.06, -0.22], led: [0.10, 0.08, 0.02, 0.14, 0.34], low: [-0.02, -0.02, 0.0, 0.03, 0.10], aim: [0.22, 0.46, 0.44, -0.16, -0.60], feed: [0.434, -0.156, -0.763, -0.523, -0.168], tuck: [0.0, -0.15, 0.05, 0.55, 0.70],
};
/** One mixed shape: `[['rest', 1], ['lift', .5]]`. */
export const shaped = (list) => { const o = [0, 0, 0, 0, 0]; for (const [name, k] of list) { const s = typeof name === 'string' ? TRUNK[name] : name; for (let i = 0; i < 5; i += 1) o[i] += s[i] * k; } return o; };
/** All that can be told him. Lengths in metres, turns in radians, the rest 0 to 1. */
export const REST = {
  x: 0, y: 0, z: 0, turn: 0, down: 0, roll: 0, pitch: 0, sway: 0, twist: 0, head: [0, 0, 0], up: TRUNK.rest, side: [0, 0, 0, 0, 0], finger: 0, feet: null, sit: 0,
  jaw: 0, smile: 0.5, lids: [0, 0], wide: 0, joy: 0, brow: [0, 0], look: null, eyes: [0, 0], ears: [0, 0], tail: [0, 0], flap: [0, 0], bell: [0, 0], breath: 0, crown: 0, hold: [0, 0.6, 0, 0],
};
/** Between two poses. */
export function between(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b; const o = {};
  for (const key of Object.keys(REST)) { const p = a[key] ?? REST[key], q = b[key] ?? REST[key]; if (key === 'turn') { let d = q - p; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; o.turn = p + d * k; } else if (typeof q === 'number') o[key] = mix(p, q, k); else if (key === 'feet') o.feet = p && q ? q.map((f, i) => f.map((v, j) => mix(p[i][j], v, k))) : q ?? p; else if (key === 'hold') { /* each place counts as much as it is held: so none can jump in */ const w = p[3] * (1 - k), z = q[3] * k, n = w + z; o.hold = n > 0 ? [0, 1, 2].map((i) => (p[i] * w + q[i] * z) / n).concat(n) : q; } else if (key === 'look') o.look = p && q ? q.map((v, i) => mix(p[i], v, k)) : q ?? p; else o[key] = q.map((v, i) => mix(p[i], v, k)); }
  return o;
}

/** Where each foot belongs under him, from his middle: to his left, forward. */
const SPOT = [[0.272, 0.400], [-0.272, 0.400], [0.264, -0.481], [-0.264, -0.481]];
/** When each foot comes down, in beats of a round of four: fore feet on the drum, hind feet on the bells. */
const PHASE = [0, 2, 3, 1];
const spotAt = (p, i) => { const c = Math.cos(p.turn), s = Math.sin(p.turn), [a, b] = SPOT[i].map((v) => v * SIZE); return [p.x + a * c + b * s, p.z - a * s + b * c]; };
/**
 * His four feet at beat `b` of a walk. `path(b)` gives { x, z, turn } at any beat. A foot stands where he will be over
 * it at the middle of its stand, so it never slides; where he does not go on, it is not lifted. `tramp` (0 to 1) lifts
 * the feet though he stays, for a march on the spot. Each: [x, z, how high, how much the heel is up, how much weight].
 */
export function feet(path, b, tramp = 0) {
  return [0, 1, 2, 3].map((i) => {
    const swing = 1.45, n = Math.floor((b - PHASE[i]) / 4), land = n * 4 + PHASE[i], at = spotAt(path(land + 1.28), i), next = spotAt(path(land + 5.28), i), left = land + 4 - swing, k = clamp01((b - left) / swing), far = Math.hypot(next[0] - at[0], next[1] - at[1]), go = Math.max(clamp01(far / 0.16), tramp);
    // Up quickly, forward, and down with weight: the last of the way is straight down.
    const q = clamp01(k / 0.90), e = mix(q, smooth(q), 0.72), high = (i < 2 ? 0.17 : 0.13) * go * (k < 0.55 ? Math.sin((k / 0.55) * Math.PI / 2) : Math.cos(((k - 0.55) / 0.45) * Math.PI / 2) ** 0.8), heel = go * (k > 0 ? 0.62 * Math.sin(Math.PI * clamp01(k * 1.15)) : 0.34 * smooth((b - (left - 0.55)) / 0.55)), since = b - land;
    return [mix(at[0], next[0], e), mix(at[1], next[1], e), high, heel, k > 0 ? 0 : go * Math.exp(-since * 2.2)];
  });
}
/** The feet that have come down up to beat `b`, since beat `from`: where, when, how hard. */
export function landed(path, b, from = b - 4, tramp = 0) { const out = []; for (let i = 0; i < 4; i += 1) for (let n = Math.ceil((from - PHASE[i]) / 4); n * 4 + PHASE[i] <= b; n += 1) { const land = n * 4 + PHASE[i], at = spotAt(path(land + 1.28), i), was = spotAt(path(land - 2.72), i), go = Math.max(clamp01(Math.hypot(at[0] - was[0], at[1] - was[1]) / 0.16), typeof tramp === 'function' ? tramp(land) : tramp); if (go > 0.05) out.push({ i, land, x: at[0], z: at[1], turn: path(land + 1.28).turn, go, fore: i < 2 }); } return out.sort((a, b) => a.land - b.land || a.i - b.i); }
/** The rise and fall, the roll and the nod that go with the walk at beat `b`; `k`: how much he is walking. */
export const gait = (b, k) => { const w = (b / 4) * Math.PI * 2, drum = ((b % 2) + 2) % 2; return { down: k * (0.012 + 0.020 * Math.exp(-drum * 2.4) * Math.min(1, drum * 9 + 0.15) - 0.008 * Math.cos(w * 2 - 1.2)), roll: k * 0.034 * Math.cos(w - 0.5), pitch: k * 0.012 * Math.sin(w * 2 + 0.6), sway: k * 0.026 * Math.cos(w - 0.4), twist: k * 0.030 * Math.sin(w + 0.4), nod: k * 0.050 * Math.sin(w * 2 - 0.9), shake: k * 0.040 * Math.sin(w - 0.7) }; };

const Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), QP = new THREE.Quaternion(), QF = new THREE.Quaternion(), M = new THREE.Matrix4(), A = V(), B = V(), C = V(), D = V(), K = V(), E = new THREE.Euler();

export class Chaal {
  constructor(hathi) {
    this.hathi = hathi; this.bones = hathi.bones; const home = this.home = Object.fromEntries(hathi.head.bones.map((b) => [b.name, V(...b.at)]));
    this.legs = LEGS.map((n) => { const [h, k, a] = [0, 1, 2].map((i) => home[`${n}${i}`]), one = V().subVectors(k, h), two = V().subVectors(a, k); return { n, bones: [0, 1, 2].map((i) => this.bones[`${n}${i}`]), one: one.length(), two: two.length(), d1: one.normalize(), d2: two.normalize(), sole: a.y, off: V().subVectors(h, home[n[0] === 'F' ? 'chest' : 'hips']), foot: a }; });
    const e = hathi.head.eye; this.lids = [1, -1].map((s) => ({ n: s > 0 ? 'L' : 'R', ax: V(s * e.right[0], e.right[1], e.right[2]).multiplyScalar(s) })); this.s = 0;
  }

  /** The bend of the trunk at link `i` out of five numbers. */
  static at(five, i) { const f = (i / (LINKS - 1)) * 4, n = Math.min(3, Math.floor(f)), k = f - n, a = five[Math.max(0, n - 1)], b = five[n], c = five[n + 1], d = five[Math.min(4, n + 2)]; return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); }

  pose(given) {
    const p = { ...REST, ...given }, b = this.bones, home = this.home, set = (n, x, y, z) => b[n].rotation.set(x, y, z), { place } = this.hathi;
    place.position.set(p.x, p.y, p.z); place.rotation.y = p.turn; place.scale.setScalar(SIZE);
    // The body: hips first, the chest gives a little of its own; it breathes.
    const o = b.hips.position, br = Math.sin(p.breath), sit = Math.min(1, p.sit), low = Math.max(0, p.sit - 1); o.copy(home.hips); o.y -= p.down + 0.004 * br * 0.3 + 0.42 * sit + 0.30 * low; o.x += p.sway; o.z -= 0.10 * sit + 0.06 * low; set('hips', p.pitch - 0.42 * sit - 0.16 * low, p.twist, p.roll); set('spine', 0.06 * sit + 0.05 * low, -p.twist * 0.7, -p.roll * 0.5); set('chest', 0.10 * sit + 0.06 * low - p.pitch * 0.6, -p.twist * 0.9, -p.roll * 0.65);
    b.belly.position.copy(b.belly.userData.home); b.belly.position.y += 0.010 * br - p.down * 0.9; b.belly.scale.set(1 + 0.014 * br, 1, 1); 
    // Neck and head share a look; the eyes do the rest.
    const [nod, yaw, tilt] = p.head; set('neck', nod * 0.42 + 0.16 * sit, yaw * 0.42, tilt * 0.4); set('head', nod * 0.58 + 0.10 * sit + 0.06 * low, yaw * 0.58, tilt * 0.6);
    set('jaw', -0.062 + 0.40 * p.jaw, 0, 0); if (b.gullet) b.gullet.rotation.x = -0.03 + 0.20 * p.jaw;
    for (let i = 0; i < LINKS; i += 1) set(`trunk${i}`, -Chaal.at(p.up, i) * BEND, 0, Chaal.at(p.side, i) * BEND); set('finger', -p.finger * 0.9, 0, 0);
    // The face.
    for (const [i, l] of this.lids.entries()) { const s = i ? -1 : 1, n = l.n, shut = clamp01(p.lids[i]), joy = p.joy; b[`lidU${n}`].quaternion.setFromAxisAngle(l.ax, mix(0.20 - 0.17 * p.wide + 0.05 * joy, 0.98, shut)); b[`lidD${n}`].quaternion.setFromAxisAngle(l.ax, -mix(0.03 + 0.20 * joy, 0.34, shut)); const m = b[`smile${n}`], c = b[`cheek${n}`], w = b[`brow${n}`], sm = p.smile; m.position.copy(m.userData.home).add(A.set(s * 0.006 * sm, 0.024 * sm - 0.012 - 0.012 * p.jaw, -0.016 * sm)); c.position.copy(c.userData.home).add(A.set(s * 0.006 * joy, 0.014 * joy + 0.004 * sm + 0.012 * shut, 0.008 * joy)); w.position.copy(w.userData.home).add(A.set(0, (0.020 * p.brow[i] + 0.006 * p.wide) * (1 - 0.6 * shut) - 0.020 * shut, 0.004 * p.brow[i] + 0.004 * shut)); w.rotation.set(0, 0, 0); }
    this.hathi.eyeU.wide.value = p.wide;
    // The ears hang on their hinges; their rims come after.
    for (const [i, n] of ['L', 'R'].entries()) { const s = i ? 1 : -1, k = p.ears[i], late = p.ears2?.[i] ?? k; set(`ear${n}0`, 0, s * (0.06 + k * 0.62), s * -0.05 * k); set(`ear${n}1`, 0, s * (late * 0.40 - k * 0.12), 0); set(`ear${n}2`, 0, s * (late * 0.62 - k * 0.34), 0); }
    for (let i = 0; i < 5; i += 1) set(`tail${i}`, p.tail[1] * (0.5 + 0.12 * i), 0, p.tail[0] * (0.30 + 0.16 * i)); if (b.tuft) set('tuft', p.tail[1], 0, p.tail[0] * 0.9);
    set('flapL', p.flap[1] * 0.5, 0, 0.015 + p.flap[0]); set('flapR', p.flap[1] * 0.5, 0, -0.015 + p.flap[0]); if (b.bell) b.bell.rotation.set(p.bell[0] - 0.2 * p.head[0], 0, p.bell[1]); if (b.crown) b.crown.rotation.set(0.10, 0.06, -0.17 + p.crown);
    place.updateMatrixWorld(true); if (p.hold[3] > 0) this.reach(p.hold); this.stand(p); this.see(p); place.updateMatrixWorld(true);
  }

  /** The trunk bends more or less, all along, until its tip is at a place of the room: `[x, y, z, how much]`. It is always worked out from the same plain shape, so the way there is smooth whatever the trunk did before. What is further than the trunk is long it only points at. */
  reach([x, y, z, k]) {
    const b = this.bones, links = this.links ??= Array.from({ length: LINKS }, (_, i) => b[`trunk${i}`]), was = links.map((l) => [l.rotation.x, l.rotation.z]), up = b.trunk0.parent, T = this.to ??= V(), R = b.trunk0.position; T.set(x, y, z); up.worldToLocal(T).sub(R); const far = T.length(); if (far > 0.95) T.setLength(0.985 - 0.04 * Math.exp((0.95 - far) / 0.04)); links.forEach((l, i) => l.rotation.set(-Chaal.at(TRUNK.offer, i) * BEND, 0, 0)); b.trunk0.updateMatrixWorld(true);
    for (let n = 0; n < 12; n += 1) {
      b.finger.getWorldPosition(A); up.worldToLocal(A).sub(R); const turn = Math.atan2(T.z, -T.y) - Math.atan2(A.z, -A.y), dp = Math.atan2(Math.sin(turn), Math.cos(turn)), ds = Math.atan2(T.x, Math.hypot(T.y, T.z)) - Math.atan2(A.x, Math.hypot(A.y, A.z)), dl = T.length() - A.length(); if (Math.abs(dp) + Math.abs(ds) + Math.abs(dl) < 0.002) break;
      links.forEach((l, i) => { if (i < 6) { l.rotation.x -= dp / 6; l.rotation.z += ds / 6; } else if (i < 13) l.rotation.x = Math.min(0, l.rotation.x + Math.max(-0.12, Math.min(0.12, dl * 0.32))); }); b.trunk0.updateMatrixWorld(true);
    }
    if (k < 1) links.forEach((l, i) => { l.rotation.x = mix(was[i][0], l.rotation.x, k); l.rotation.z = mix(was[i][1], l.rotation.z, k); }); b.trunk0.updateMatrixWorld(true);
  }

  /** Legs that reach from where the body is to where the feet stand. */
  stand(p) {
    const here = this.hathi.place, c = Math.cos(p.turn), s = Math.sin(p.turn);
    this.legs.forEach((l, i) => {
      const f = p.feet?.[i], [b0, b1, b2] = l.bones; if (f) { const dx = (f[0] - p.x) / SIZE, dz = (f[1] - p.z) / SIZE; D.set(dx * c - dz * s, l.sole + f[2], dx * s + dz * c); } else D.copy(l.foot); const heel = f?.[3] ?? 0, load = f?.[4] ?? 0;
      // On its toes the ankle is higher and further back.
      D.y += 0.105 * Math.sin(heel); D.z -= 0.05 * heel; if (p.sit > 0 && i > 1) { D.z += (p.feet ? 0 : 0.27 * Math.min(1, p.sit)) + 0.30 * Math.max(0, p.sit - 1); D.x += (i === 2 ? 1 : -1) * 0.10 * Math.max(0, p.sit - 1); }
      M.copy(here.matrixWorld).invert().multiply(b0.parent.matrixWorld); b0.position.copy(b0.userData.home); A.copy(b0.position).applyMatrix4(M); QP.setFromRotationMatrix(M);
      B.subVectors(D, A); let far = B.length(); const most = (l.one + l.two) * 0.9985, soft = 0.055; if (far > most - soft) { const now = most - soft * Math.exp(-(far - most + soft) / soft), give = far - now; A.addScaledVector(B.normalize(), give); b0.position.copy(A).applyMatrix4(M.invert()); far = now; B.subVectors(D, A); } B.normalize();
      const a = (l.one ** 2 + far ** 2 - l.two ** 2) / (2 * far), h = Math.sqrt(Math.max(0, l.one ** 2 - a * a)); C.copy(Z).addScaledVector(B, -Z.dot(B)).normalize(); K.copy(A).addScaledVector(B, a).addScaledVector(C, h);
      Q0.setFromUnitVectors(l.d1, C.subVectors(K, A).normalize()); b0.quaternion.copy(QP).invert().multiply(Q0); Q1.setFromUnitVectors(l.d2, C.subVectors(D, K).normalize()); b1.quaternion.copy(Q0).invert().multiply(Q1); QF.setFromEuler(E.set(heel, 0, 0)); b2.quaternion.copy(Q1).invert().multiply(QF);
      // Under his weight the foot grows a little broader.
      b2.scale.set(1 + 0.055 * load, 1 - 0.09 * load, 1 + 0.055 * load);
    });
  }

  /** The eyes turn to a point of the room, or by two small turns. */
  see(p) {
    for (const e of this.hathi.eyes) {
      let x = p.eyes[0], y = p.eyes[1]; if (p.look) { A.set(...p.look); e.at.parent.updateMatrixWorld(true); e.at.worldToLocal(A); x += Math.max(-0.52, Math.min(0.52, Math.atan2(A.x, Math.max(0.05, A.z)))); y += Math.max(-0.3, Math.min(0.34, Math.atan2(A.y, Math.hypot(A.x, A.z)))); }
      e.ball.rotation.set(-y, x, 0);
    }
  }

  /** Where the tip of his trunk is, in the room; and which way it looks. */
  tip(out = V()) { return this.bones.finger.getWorldPosition(out).add(A.set(0, -0.03, 0.0)); }
  point(bone, x, y, z, out = V()) { return this.bones[bone].localToWorld(out.set(x, y, z)); }
}
