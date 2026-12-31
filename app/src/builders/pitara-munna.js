/**
 * The boy of "My toys" (pitara.js): four and a half, with a mop of hair, a striped shirt and blue shorts, barefoot in his own room. He is made of the project's
 * own people (jadu-folk.js); here is what he can do with toys: kneel on his rug, lean to what he plays with, hold a thing between two hands or in one, let it
 * go, throw, clap, laugh with closed eyes, look where the play is.
 *
 * A pose is a plain list of numbers (`take`), all places in true metres of the set, so any second of a step can be shown by itself. For the first second of a
 * step each of his joints is mixed out of how the last step left him (`keep`, `flow`).
 */
import { armBetween, armTo, breathe, blink, faceTo, feel, fingers, glance, gripOf, look, palmAt, person, rest, kneel, settle, squash, unmake } from './jadu-folk.js';
import { living } from './manghar-skin.js';
import { plainShadow } from './bhedbaada-light.js';
import { baal } from './pitara-baal.js';
import { barefoot } from './sawan-kids.js';
import { EYE, SIZE, V, clamp, clamp01, mix, smooth, sunlit } from './pitara-stuff.js';

const SPEC = { pieces: 0.75, leg: 0.365, torso: 0.345, head: 0.208, wide: 0.127, arm: 0.345, dress: 'tee', shoes: 'bare', hair: 'none', skin: '#c78c60', locks: '#1c110b', top: '#f2a531', bottom: '#2b4f86', trim: '#2b4f86', collar: '#fff3dc', print: 'stripes', printed: 0.12, seed: 1.3,
  face: { eye: 0.216, tall: 1.13, brow: 0.030, arch: 0.054, browTilt: 0.03, cheek: 0.098, jaw: 0.08, chin: 0.045, broad: 1.0, nose: 0.086, noseWide: 0.082, ear: 0.222, mouth: 0.215, lip: '#b0604f', softLips: true } };
/** How large he is in the room: he can just look out over the window sill. */
export const TALL = 0.80, W = V(), A = V(), A2 = V(), A3 = V(), Q = new THREE.Quaternion();

/** More ways to hold than the kit has: a large ball between two hands, a thin thing between finger tips. For each finger how far its root and its middle bend. */
const HOLDS = {
  round: { root: [0.24, 0.20, 0.22, 0.27], mid: [0.34, 0.32, 0.34, 0.38], fan: 0.16, thumb: [1.0, 0.35, 0.22] },
  tips: { root: [0.86, 0.90, 0.98, 1.06], mid: [0.72, 0.74, 0.80, 0.86], fan: -0.01, thumb: [0.42, 1.32, 0.42] },
  knob: { root: [0.74, 0.78, 0.84, 0.92], mid: [0.86, 0.88, 0.92, 0.96], fan: 0.02, thumb: [0.62, 1.22, 0.55] },
  let: { root: [-0.10, -0.12, -0.10, -0.06], mid: [0.10, 0.10, 0.12, 0.14], fan: 0.20, thumb: [1.05, 0.10, 0.02] },
};
function bend(who, i, to, much) { const arm = who.arms[i], k = smooth(much); arm.digits.forEach(({ root, mid }, f) => { const thumb = f === 4, x = thumb ? 0 : -to.root[f], y = thumb ? -arm.s * to.thumb[1] : 0, z = arm.s * (thumb ? to.thumb[0] : (1.4 - f) * to.fan), m = -(thumb ? to.thumb[2] : to.mid[f]); root.rotation.set(mix(root.rotation.x, x, k), mix(root.rotation.y, y, k), mix(root.rotation.z, z, k)); mid.rotation.x = mix(mid.rotation.x, m, k); }); }

const E1 = V(), E2 = V(), E3 = V(), E4 = V(), E5 = V(), R1 = new THREE.Quaternion(), R2 = new THREE.Quaternion(), R3 = new THREE.Quaternion(), R4 = new THREE.Quaternion();
export class Munna {
  constructor(set) {
    this.set = set; const who = this.who = person(SPEC); barefoot(who); living(who); plainShadow(who, 0.06); who.even = true; this.hair = baal(who); this.group = new THREE.Group(); set.add(this.group); this.group.add(who.group); who.group.scale.setScalar(TALL);
    // His stuff is that of the project's people, but the sun reaches him only through the window, and he mirrors this room.
    const own = who.skinOf.meshes.map((m) => m.material), made = new Map(); this.stuff = []; const mine = (m) => { if (!made.has(m)) { const n = m.clone(); n.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); sunlit(s); /* the bright floor and the walls light him from before and below: no side of a child's face is dark */ /* his eyes mirror the bright window only a little: never a white sheet over the brown */ s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif (roughnessFactor < 0.35) { reflectedLight.indirectSpecular = min(reflectedLight.indirectSpecular, vec3(0.022)); reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.03)); }'); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float to = clamp(normal.z, 0.0, 1.0); outgoingLight += diffuseColor.rgb * vec3(0.270, 0.232, 0.205) * (0.30 + 0.70 * to); }\n#include <opaque_fragment>'); }; n.customProgramCacheKey = () => `pitara-${m.customProgramCacheKey?.() ?? 'people'}`; made.set(m, n); this.stuff.push(n); } return made.get(m); };
    who.group.traverse((o) => { if (o.isMesh && own.includes(o.material)) o.material = mine(o.material); });
    // Where the shorts bend over his knees they are whole.
    { const g = new THREE.SphereGeometry(1, 14, 10), m = this.cloth = new THREE.MeshStandardMaterial({ color: '#2a4d84', roughness: 0.95 }); m.onBeforeCompile = (s) => sunlit(s); m.customProgramCacheKey = () => 'pitara-knee'; this.knees = who.legs.map((leg) => { const k = new THREE.Mesh(g, m), r = who.leg * 0.03 + 0.036; k.scale.set(r * 0.98, r * 1.05, r * 0.98); k.position.set(0, 0.004, 0.003); k.castShadow = false; k.receiveShadow = true; leg.userData.knee.add(k); return k; }); }
    this.joints = [who.group, who.hips, who.body, who.head, ...who.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((d) => [d.root, d.mid])])]; this.kept = this.joints.map(() => ({ p: V(), q: new THREE.Quaternion() })); this.keptMore = {};
  }
  /** Places his kneeling needs: how high his head and shoulders are when he sits on his heels. */
  world(p, out = W) { return this.set.localToWorld(out.set(...p)); }
  /**
   * @param {object} p `at` [x, z], `turn`, `kneel` 0–1, `up` (metres off the floor), `lean` [forward, to the side, twist], `head` [nod, aside, tilt], `look` [place, how much the head goes, how much the eyes],
   *   `hands` for his right (0) and left (1) [{ at, f, n, off, along, hold, much }], `eyes`, `mouth`, `clock`
   */
  take(p) {
    const { who } = this, clock = p.clock ?? 0; this.set.updateWorldMatrix(true, false); rest(who); who.group.scale.setScalar(TALL); breathe(who, clock); who.group.position.set(p.at[0], p.up ?? 0, p.at[1]); who.group.rotation.set(0, p.turn ?? 0, 0); blink(who, clock, 'soft'); const kn = p.kneel ?? 1; if (kn > 0) kneel(who, kn);
    if (p.squash) squash(who, p.squash); const [a, b, c] = p.lean ?? [0, 0, 0]; who.body.rotation.x += a; who.body.rotation.z += b; who.body.rotation.y += c; if (p.hips) { who.hips.position.x += p.hips[0]; who.hips.position.y += p.hips[1]; who.hips.position.z += p.hips[2]; } p.feet?.forEach((f, i) => Object.assign(who.feet[i], f));
    const h = p.head ?? [0, 0, 0]; who.head.rotation.x += h[0] - a * 0.75; who.head.rotation.y += h[1] - c * 0.5; who.head.rotation.z += h[2] - b * 0.6;
    look(who, p.eyes ?? 'open', p.mouth ?? 'soft'); if ((p.mouth ?? 'soft') === 'soft') { const w = who.face.want; w.up += 0.03; w.out += 0.026; w.cheek = 0.8; w.brow0 += 0.02; w.brow1 += 0.02; }
    if (p.eyes === 'happy') who.blink = 0; if (p.wake) who.blink = (who.blink ?? 0) * (1 - p.wake);
    if (p.glad > 0) { // He laughs with open eyes, cheeks high; `shut` presses them together for a moment.
      const w = who.face.want, to = (eyes, k) => { const n = { ...w }; look(who, eyes, 'laugh'); if (eyes === 'open') w.cheek = 1; for (const q of Object.keys(w)) if (typeof w[q] === 'number' && typeof n[q] === 'number') w[q] = mix(n[q], w[q], k); }; to('open', Math.min(1, p.glad / 0.84)); const k = smooth(p.shut ?? 0) * Math.min(1, p.glad * 1.3); if (k > 0) to('happy', k); who.blink = (who.blink ?? 0) * (1 - k); }
    if (p.look) this.look(p.look, p);
    p.hands?.forEach((q, i) => { if (q) this.hand(i, q); });
  }
  /** Head and eyes go to a place: `much` of the way with the head, `eyes` of it with the eyes. */
  look([to, much = 0.7, eyes = 1], p = {}) { this.world(to); { /* never so far to the side that the child would lose his face */ this.who.head.getWorldPosition(A); const dx = W.x - A.x, dz = W.z - A.z, far = Math.hypot(dx, dz), a = Math.atan2(dx, dz), c = Math.atan2(EYE[0] - A2.copy(A).sub(this.set.position).x / SIZE, EYE[2] - A2.z / SIZE), b = clamp(a, Math.max(-0.98, c - 0.90), Math.min(0.98, c + 0.90)); W.x = A.x + Math.sin(b) * far; W.z = A.z + Math.cos(b) * far; } const [x, y, z] = [W.x, W.y, W.z]; this.turnHead(x, y, z, much); this.eyesTo(x, y, z, eyes * (1 - 0.6 * (p.shut ?? 0))); }
  /** The eyes go no farther out of the middle than still leaves dark iris on both sides. */
  eyesTo(x, y, z, much) { const h = this.who.head; h.updateWorldMatrix(true, false); h.getWorldPosition(A); A2.set(0, 0, 1).transformDirection(h.matrixWorld); W.set(x, y, z).sub(A); const far = W.length(), a = W.angleTo(A2), most = 0.52; if (a > most) { W.divideScalar(far); /* in the plane of both */ A3.crossVectors(A2, W).normalize(); W.copy(A2).applyAxisAngle(A3, most).multiplyScalar(far); } glance(this.who, A.x + W.x, A.y + W.y, A.z + W.z, much); }
  /** The head goes towards a place, no farther than a neck does. */
  turnHead(x, y, z, much) { const { who } = this; who.head.updateWorldMatrix(true, false); who.body.updateWorldMatrix(true, false); A.set(x, y, z); who.body.worldToLocal(A).sub(who.head.position); A.y -= who.R * 0.9; const side = Math.atan2(A.x, Math.max(0.03, A.z)), up = Math.atan2(A.y, Math.hypot(A.x, A.z)); who.head.rotation.y += clamp(side, -1.0, 1.0) * much; who.head.rotation.x += -clamp(up, -0.55, 0.5) * much * 0.8; void faceTo; }
  /** One hand at a thing: `at` is the middle of the thing, `off` how far its skin is from there; `f` where the fingers point and `n` where the palm looks, both as his body sees it. */
  hand(i, { at, f = [0, -0.3, 1], n = [0, -1, 0], off = 0, along = 0.42, hold = 'soft', much = 1, let: open = 0 }) {
    if (much <= 0) return; const { who } = this, w = this.world(at), own = HOLDS[hold]; palmAt(who, i, w.x, w.y, w.z, f, n, { off: off * TALL, along, much, hold: own ? null : hold }); if (own) bend(who, i, own, much); if (open > 0) bend(who, i, HOLDS.let, open);
  }
  /** Where a place in his palm is, in the set. */
  palm(i, off = 0.01, along = 0.42) { gripOf(this.who, i, A, off, along); return this.set.worldToLocal(A).toArray(); }
  keep() { this.joints.forEach((o, i) => { this.kept[i].p.copy(o.position); this.kept[i].q.copy(o.quaternion); }); this.keptMore = { kneeling: this.who.kneeling, feet: this.who.feet.map((f) => ({ ...f })) }; }
  /** Out of what was kept into how he is now, `k` of the way. */
  flow(k) { const { who } = this; this.joints.forEach((o, i) => { o.position.lerpVectors(this.kept[i].p, o.position, k); o.quaternion.copy(Q.copy(this.kept[i].q).slerp(o.quaternion, k)); }); who.kneeling = mix(this.keptMore.kneeling, who.kneeling, k); who.feet.forEach((f, i) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(this.keptMore.feet[i][n], f[n], k); }); }
  /** Where a hand passes near his chest his elbow would swing round in one picture: it takes its time. The arm turns about the line from shoulder to wrist, so the hand stays where it is. */
  softElbow(i, dt) {
    const arm = this.who.arms[i], was = (this.elbows ??= [null, null])[i], S = E1.setFromMatrixPosition((arm.shoulder.updateWorldMatrix(true, true), arm.shoulder.matrixWorld)), e = E2.setFromMatrixPosition(arm.elbow.matrixWorld).sub(S), a = E3.setFromMatrixPosition(arm.hand.matrixWorld).sub(S); if (a.lengthSq() < 1e-9) return; a.normalize(); e.addScaledVector(a, -e.dot(a)); if (e.lengthSq() < 1e-7) return; e.normalize();
    if (was) { const p = E4.copy(was).addScaledVector(a, -was.dot(a)); if (p.lengthSq() > 0.04) { p.normalize(); const angle = Math.atan2(E5.crossVectors(e, p).dot(a), e.dot(p)), back = angle * Math.exp(-dt / 0.085); if (Math.abs(back) > 1e-4) { arm.hand.getWorldQuaternion(R1); arm.shoulder.parent.getWorldQuaternion(R2); R3.setFromAxisAngle(a, back); arm.shoulder.quaternion.premultiply(R4.copy(R2).invert().multiply(R3).multiply(R2)); arm.shoulder.updateWorldMatrix(false, true); arm.hand.parent.getWorldQuaternion(R2); arm.hand.quaternion.copy(R2.invert().multiply(R1)); arm.hand.updateWorldMatrix(false, true); e.applyQuaternion(R3); } } }
    this.elbows[i] = (was ?? V()).copy(e);
  }
  /** Last of all: legs to their feet, the face as far as it has come. */
  done(dt, clock) { const { who } = this; for (const i of [0, 1]) this.softElbow(i, dt); settle(who); feel(who, dt, clock); who.skinOf.sync?.(); }
  get tall() { return this.who.tall * TALL; }
  remove() { this.knees[0].geometry.dispose(); this.cloth.dispose(); this.hair.geometry.dispose(); unmake(this.who); for (const m of this.stuff) m.dispose(); }
}
void armBetween; void armTo; void fingers; void clamp01;
