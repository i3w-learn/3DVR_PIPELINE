/**
 * The young king of "The Lion and the Mouse" (vanraj.js): his body, and how he stands in it.
 *
 * ONE SKIN. Trunk, legs, paws and tail are nets that are laid new in every frame round a small skeleton (`set`), all in one
 * geometry with short fur in layers (vanraj-fur.js). The trunk swells over thigh and shoulder wherever these are, so that he can
 * stand, turn, lie, sleep and sit without a joint that is ever pulled; what would go into the rock spreads flat on it.
 *
 * A POSE is a record of places in his own measure (metres; the rock is y = 0, he looks to +z, x is his left):
 *   hip, chest [x, y, z]   hipRoll, chestRoll   he leans over (radians)      head [x, y, z], turn [nod, to his left, tilt]
 *   fl, fr   the fore paws [x, y, z, yaw, pitch, roll]   curl   how far the toes of the left one close round something, curlR those of the right one
 *   hl, hr   the hind paws [x, y, z, yaw], heel   0 the foot lies flat, 1 it stands          knee, elbow, elbowR (the right one)   where they point, outward first
 *   tail     four places the tail goes through, wag   how much it swings      breath   -1 to 1      face   (vanraj-head.js)
 */
import { HEAD_SIZE, PAW, TRUNK } from './vanraj-lion-form.js';
import { bone, melt, mix, ramp, sculpt, smooth } from './vanraj-form.js';
import { Locks, furSkin, furred, hairMesh, hairSkin, swingOf } from './vanraj-fur.js';
import { Skin, bend, table, through } from './vanraj-skin.js';
import { FACE, LionHead } from './vanraj-head.js';
import { Mane } from './vanraj-mane.js';
import { TAU, clamp01, picture, some } from './vanraj-stuff.js';

const V = (...a) => new THREE.Vector3(...a), rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const GOLD = rgb('#d59a50'), BACK = rgb('#b87a38'), CREAM = rgb('#f0d6a8'), DARK = rgb('#5b351a'), PAD = rgb('#bf9480'), NECK = rgb('#cb9247');
const LEG = 9, ROUND = 11;
export class Lion {
  constructor(on) {
    const root = this.root = new THREE.Group(); on.add(root); const skin = this.skin = new Skin();
    /* The trunk: rings from the neck back to the rump; a paler belly, a darker line along the back. */
    this.trunk = skin.net(TRUNK.rows, TRUNK.cols, (t, u) => { const up = Math.sin(u * TAU - Math.PI / 2); return /* under the long hair of the neck the skin is as brown as the hair: no pale gap */ mix3(mix3(mix3(GOLD, BACK, 0.75 * ramp(0.45, 1, up)), CREAM, 0.6 * ramp(-0.45, -0.95, up)), NECK, ramp(0.5, 0.36, t)); }, [5, 4]);
    const legHue = (fore) => (t, u) => { const inner = 0.5 + 0.5 * Math.cos(u * TAU); return mix3(mix3(GOLD, CREAM, (fore ? 0.22 : 0.45) * inner * ramp(0.1, 0.5, t)), BACK, 0.25 * (1 - inner) + (fore ? 0 : 0.1)); };
    this.legs = [0, 1, 2, 3].map((i) => skin.net(LEG, ROUND, legHue(i < 2), [2, 2]));
    /* The paws: a palm with four toes, cut out once and carried where they are wanted. */
    const cuts = this.cuts = [PAW.net, { ...PAW.net, ...PAW.plain }].map((net) => { const cut = sculpt({ shape: PAW.shape, ...net }), n = cut.P.length / 3; cut.rows = net.rows; cut.cols = net.cols; for (const L of [cut.P, cut.N]) for (let i = 0; i < n; i += 1) { const y = L[i * 3 + 1]; L[i * 3 + 1] = L[i * 3 + 2]; L[i * 3 + 2] = -y; } return cut; });
    const pawHue = (cut) => (_, __, k) => { const [x, y, z] = [0, 1, 2].map((q) => cut.P[k * 3 + q]), a = Math.abs(x), cleft = Math.exp(-((x / 0.012) ** 2)) + Math.exp(-(((a - 0.079 + 0.1 * (0.2 - z)) / 0.012) ** 2)); return mix3(mix3(mix3(GOLD, CREAM, 0.55 * ramp(0.05, 0.16, z)), DARK, 0.75 * clamp01(cleft) * ramp(0.1, 0.16, z)), PAD, 0.8 * ramp(-0.034, -0.046, y) * Math.max(ramp(1.15, 0.8, Math.hypot(x / 0.062, (z - 0.01) / 0.05)), ramp(1.2, 0.75, Math.hypot((a - 0.042) / 0.027, (z - 0.158) / 0.034)), ramp(1.2, 0.75, Math.hypot((a - 0.112) / 0.025, (z - 0.115) / 0.032)))); };
    this.paws = [0, 0, 1, 1].map((q) => cuts[q]).map((cut) => skin.net(cut.rows, cut.cols, pawHue(cut), null, (k) => [cut.P[k * 3] * 2.6, -(cut.P[k * 3 + 2] - cut.P[k * 3 + 1]) * 2.6]));
    this.tailNet = skin.net(18, 9, (t) => mix3(GOLD, DARK, 0.7 * ramp(0.75, 1, t)), [1, 3]);
    this.fur = furSkin({ map: picture('vanraj_fur.webp', { repeat: true }), long: '0.03', comb: 'flow', rim: 0.7 }); this.mesh = furred(skin.build(), this.fur, 2); root.add(this.mesh);
    /* The head with its mane, the hair of neck and chest, the tuft of the tail. */
    this.neck = new THREE.Group(); root.add(this.neck); this.ruffSwing = swingOf(); this.neck.add(this.ruff = hairMesh(this.growRuff(), hairSkin({ swing: this.ruffSwing, shine: 0.2, thin: 0.2, sway: 0.008 })));
    this.headAt = new THREE.Group(); this.headAt.scale.setScalar(HEAD_SIZE); this.headAt.rotation.order = 'YXZ'; root.add(this.headAt); this.head = new LionHead(this.headAt); this.mane = new Mane(this.head.group);
    this.tip = new THREE.Group(); root.add(this.tip); this.tuftSwing = swingOf(); this.tip.add(this.tuft = hairMesh(this.growTuft(), hairSkin({ swing: this.tuftSwing, shine: 0.2, thin: 0.25, sway: 0.01 })));
    this.was = new Map(); this.spine = Array.from({ length: 7 }, () => V()); this.ups = Array.from({ length: 7 }, () => V()); this.bones = Array.from({ length: 4 }, () => ({ a: V(), b: V(), c: V(), d: V() })); this.tail = Array.from({ length: 19 }, () => V()); this.back = Array.from({ length: TRUNK.rows + 1 }, () => V()); this.t = [V(), V(), V(), V(), V(), V(), V(), V()]; this.pose = null;
  }
  /** Hair on throat, chest and withers. Its own measure: y up along the neck, z out of the chest. */
  growRuff() {
    const locks = new Locks(), deep = rgb('#53290f'), warm = rgb('#6f3e19'), brown = rgb('#a8662c'), gold = rgb('#dca252'), ROWS = 9; let own = 700;
    // Tufts over tufts like the tiles of a roof, but soft: the lowest first, each row covers the roots of the one below it; long and short ones side by side, and every tip turns a little outward.
    for (let row = ROWS - 1; row >= 0; row -= 1) { const many = 19 + (row % 2), low = row / (ROWS - 1); for (let i = 0; i < many; i += 1) {
      own += 1; const a = ((i + 0.5 * (row % 2) + 0.55 * (some(own, 1) - 0.5)) / many) * TAU, c = Math.sin(a), s = Math.cos(a), front = 0.5 + 0.5 * s, r = mix(0.26, 0.4, ramp(0, 0.7, low)) - 0.05 * ramp(0.75, 1, low), y0 = 0.21 - 0.078 * row + 0.12 * (some(own, 5) - 0.5), /* on the withers it lies smooth and long over his back, on the chest it stands out */ lies = ramp(0.55, 0.2, front), l = mix(mix(0.22, 0.33, front), 0.34, lies) * (0.6 + 0.75 * some(own, 2)), path = [], outs = []; let x = c * r, y = y0, z = s * r * 1.05, dx = c * mix(0.85, 0.3, lies), dy = mix(-0.3, -0.75, lies), dz = s * mix(0.85, 0.3, lies);
      for (let k = 0; k <= 4; k += 1) { path.push([x, y, z]); outs.push([c, 0.35 - 0.1 * k, s]); const q = Math.hypot(dx, dy, dz); x += (dx / q) * l * 0.25; y += (dy / q) * l * 0.25; z += (dz / q) * l * 0.25; dy -= k < 2 ? 0.62 : 0.1; dx *= k < 2 ? 0.62 : 1.25; dz *= k < 2 ? 0.62 : 1.25; }
      const light = 0.88 + 0.26 * some(own, 3), /* the roots are nearly as golden as the tips: where a tuft begins between two others there is hair, never a dark hole */ tip = mix3(gold, mix3(brown, rgb('#c98a44'), lies), low * 0.4 + 0.2 * some(own, 6)), root = mix3(mix3(warm, deep, low * 0.4), tip, 0.74), w = 0.16 + 0.05 * some(own, 7);
      locks.add({ path, out: outs, wide: (k) => w * (1 - 0.15 * k), hue: (k) => mix3(root, tip, ramp(0, 0.65, k)).map((v) => v * light), tile: own % 4, own: some(own, 4), loose: 0.7, bow: 0.3, across: 1, puff: [c * 0.7, 0.25, s * 0.7] }); }
      // The under-coat of this row: broad, flat, in the same gold; it shows wherever two tufts leave a gap.
      for (let i = 0; i < 11; i += 1) { own += 1; const a = ((i + 0.5 * (row % 2)) / 11) * TAU, c = Math.sin(a), s = Math.cos(a), r = mix(0.26, 0.4, ramp(0, 0.7, low)) - 0.05 * ramp(0.75, 1, low); if (/* over his back lies his coat */ s < -0.35) continue; const y = 0.25 - 0.078 * row, hue = mix3(gold, brown, 0.22 + 0.2 * low); locks.add({ path: [[c * (r - 0.005), y, s * r * 1.04], [c * (r + 0.035), y - 0.24, s * (r + 0.035) * 1.04]], out: [c, 0.1, s], wide: () => 0.36, hue: () => hue, tile: own % 4, own: 0.5, loose: 0.2, bow: 0.1, across: 1, puff: [c * 0.7, 0.25, s * 0.7] }); } }
    return locks;
  }
  /** The tuft: its own measure is z along the end of the tail. */
  growTuft() { const locks = new Locks(), root = rgb('#8a5a2e'), tip = rgb('#4a2a16'); for (let i = 0; i < 20; i += 1) { const a = (i / 20) * TAU * 1.62, c = Math.cos(a), s = Math.sin(a), l = 0.24 + 0.1 * some(i, 61), r = 0.05 + 0.022 * some(i, 62), z0 = -0.07 + 0.05 * (i % 3); locks.add({ path: [0, 0.25, 0.5, 0.75, 1].map((k) => [c * r * Math.sin(Math.PI * (0.14 + 0.78 * k ** 0.8)), s * r * Math.sin(Math.PI * (0.14 + 0.78 * k ** 0.8)), z0 + l * k]), out: [c, s, 0.1], wide: (k) => 0.06 * (1 - 0.4 * k), across: 1, hue: (k) => mix3(root, tip, k), tile: i % 4, own: some(i, 63), loose: 0.9, bow: 0.5, puff: [c, s, 0] }); } return locks; }

  /** Lays him into a pose. `now`: seconds, for what swings. */
  set(pose, now) {
    this.pose = pose; const { skin, spine, ups, bones } = this, [T, S, U, C, D, E, Q, W] = this.t, breath = pose.breath ?? 0, floor = pose.floor ?? 0;
    /* The spine, from the head back to the rump, and which way is up along it. */
    const hip = V(...pose.hip), chest = V(...pose.chest), head = V(...pose.head), run = chest.clone().sub(hip).normalize(), upAt = (roll) => { const side = V(0, 1, 0).cross(run).normalize(), up = run.clone().cross(side).normalize(); return up.multiplyScalar(Math.cos(roll)).addScaledVector(side, Math.sin(roll)); }, hipUp = upAt(pose.hipRoll ?? 0), chestUp = upAt(pose.chestRoll ?? 0), toHead = head.clone().sub(chest);
    spine[0].copy(head).addScaledVector(toHead, -0.12); spine[1].copy(chest).addScaledVector(toHead, 0.42).addScaledVector(run, 0.05); spine[2].copy(chest).addScaledVector(run, 0.02); spine[3].copy(chest).lerp(hip, 0.42); spine[3].y += (pose.sag ?? 0); spine[4].copy(chest).lerp(hip, 0.78); spine[4].y += (pose.sag ?? 0) * 0.5; spine[5].copy(hip).addScaledVector(run, -0.1); spine[6].copy(hip).addScaledVector(run, -0.34).addScaledVector(hipUp, 0.02);
    ups[0].copy(chestUp); ups[1].copy(chestUp); ups[2].copy(chestUp); ups[3].copy(chestUp).lerp(hipUp, 0.35); ups[4].copy(chestUp).lerp(hipUp, 0.8); ups[5].copy(hipUp); ups[6].copy(hipUp);
    /* The legs: shoulder, elbow, wrist; hip, knee, hock, foot. */
    const side = (up) => up.clone().cross(run).normalize(), chestSide = side(chestUp), hipSide = side(hipUp);
    [pose.fl, pose.fr].forEach((p, i) => { const s = i ? -1 : 1, b = bones[i]; b.a.copy(chest).addScaledVector(chestSide, 0.19 * s).addScaledVector(chestUp, -0.08).addScaledVector(run, 0.04); b.c.set(p[0], p[1] + 0.03, p[2]); this.wrist(b.c, p, -0.06); bend(b, 0.43, 0.42, V(...((i ? pose.elbowR : pose.elbow) ?? [0.25, -0.1, -1])).multiply(V(s, 1, 1))); b.d.copy(b.c); });
    [pose.hl, pose.hr].forEach((p, i) => { const s = i ? -1 : 1, b = bones[2 + i], heel = Array.isArray(pose.heel) ? pose.heel[i] : pose.heel ?? 0, yaw = p[3] ?? 0; b.a.copy(hip).addScaledVector(hipSide, 0.17 * s).addScaledVector(hipUp, -0.02); b.d.set(p[0], p[1] + 0.02, p[2]); b.c.set(p[0] - Math.sin(yaw) * mix(0.3, 0.12, heel), p[1] + mix(0.03, 0.3, heel), p[2] - Math.cos(yaw) * mix(0.3, 0.12, heel)); bend(b, 0.44, 0.42, V(...(pose.knee ?? [0.35, 0.3, 1])).multiply(V(s, 1, 1))); });
    /* The trunk. */
    const { rows, cols } = TRUNK, p3 = [0, 0, 0], limbs = bones.map((b, i) => (i < 2 ? [b.a, b.b, 0.2, 0.125] : [b.a, b.b, 0.25, 0.165])).map(([a, b, ra, rb]) => [[a.x, a.y, a.z], [b.x, b.y, b.z], ra, rb]);
    for (let i = 0; i <= rows; i += 1) {
      const t = i / rows, u = TRUNK.along(t); through(spine, u, C); through(spine, Math.min(1, u + 0.02), T); through(spine, Math.max(0, u - 0.02), D); T.sub(D).normalize(); through(ups, u, U); U.addScaledVector(T, -U.dot(T)).normalize(); S.crossVectors(T, U).negate(); const [w0, h0, l0] = table(TRUNK.wide, u), swell = 1 + breath * 0.045 * ramp(0.25, 0.5, u) * ramp(0.95, 0.7, u), w = w0 * swell, near = u > 0.12;
      for (let j = 0; j <= cols; j += 1) {
        const f = -Math.PI / 2 + (j / cols) * TAU, c = Math.cos(f), s = Math.sin(f), h = (s > 0 ? h0 : l0) * swell, r0 = (w * h) / Math.sqrt((h * c) ** 2 + (w * s) ** 2) || 0, dx = S.x * c + U.x * s, dy = S.y * c + U.y * s, dz = S.z * c + U.z * s; let r = r0 * 0.96;
        if (near) for (let step = 0; step < 7; step += 1) { p3[0] = C.x + dx * r; p3[1] = C.y + dy * r; p3[2] = C.z + dz * r; let d = r - r0; for (const [a, b, ra, rb] of limbs) d = melt(d, bone(p3, a, b, ra, rb), 0.1); if (d > -0.003) break; r += Math.max(0.006, -d * 0.9); if (r > r0 + 0.42) break; } else r = r0;
        let x = C.x + dx * r, y = C.y + dy * r, z = C.z + dz * r; const under = floor + 0.045 - y; if (under > -0.05) { const push = under <= 0 ? ((under + 0.05) ** 2) / 0.1 * 0.5 : under + 0.0125; y += push; x += dx * push * 0.25; z += dz * push * 0.25; } if (y < floor + 0.004) y = floor + 0.004; skin.put(this.trunk, i, cols - j, x, y, z); if (j === (cols >> 1)) this.back[i].set(x, y, z);
      }
    }
    skin.lean(this.trunk);
    /* Legs and paws. */
    bones.forEach((b, n) => {
      const fore = n < 2, net = this.legs[n], way = fore ? [b.a, b.b, b.c] : [b.a, b.b, b.c, b.d], wide = fore ? [[0, 0.17], [0.3, 0.15], [0.5, 0.125], [0.72, 0.1], [1, 0.088]] : [[0, 0.2], [0.2, 0.18], [0.36, 0.145], [0.55, 0.095], [0.7, 0.075], [1, 0.078]]; E.copy(chestSide).multiplyScalar(n % 2 ? -1 : 1);
      for (let i = 0; i <= LEG; i += 1) { const u = i / LEG; through(way, u, C); through(way, Math.min(1, u + 0.03), T); through(way, Math.max(0, u - 0.03), D); T.sub(D).normalize(); S.copy(E).addScaledVector(T, -E.dot(T)); if (S.lengthSq() < 0.01) S.set(0, 1, 0).addScaledVector(T, -T.y); S.normalize(); U.crossVectors(T, S); const r = table(wide, u)[0]; for (let j = 0; j <= ROUND; j += 1) { const f = (j / ROUND) * TAU, c = -Math.cos(f), s = Math.sin(f) * (n % 2 ? -1 : 1) * -1; let y = C.y + (S.y * c + U.y * s) * r; y = Math.max(y, floor + 0.012 + 0.2 * Math.max(0, y - floor)); skin.put(net, i, n % 2 ? j : ROUND - j, C.x + (S.x * c + U.x * s) * r, y, C.z + (S.z * c + U.z * s) * r); } }
      skin.lean(net); this.layPaw(n, n === 0 ? pose.fl : n === 1 ? pose.fr : n === 2 ? pose.hl : pose.hr, fore ? PAW.fore * (/* an open hand spreads */ 1 + 0.2 * smooth((Math.abs((n ? pose.fr : pose.fl)[5] ?? 0) - 1.3) / 0.9)) : PAW.hind, n === 0 ? pose.curl ?? 0 : n === 1 ? pose.curlR ?? 0 : 0);
    });
    /* The tail. */
    { const list = [V().copy(spine[6]).addScaledVector(run, 0.12).addScaledVector(hipUp, 0.1), V().copy(spine[6]).addScaledVector(run, -0.06).addScaledVector(hipUp, 0.05), ...pose.tail.map((p) => V(...p))], wag = pose.wag ?? 0.03, rows2 = 18; for (let i = 0; i <= rows2; i += 1) { const u = i / rows2, q = this.tail[i]; through(list, u, q); const k = u * u, a = now * 2.1 - u * 4.2; q.x += wag * k * Math.sin(a); q.y += wag * k * 0.8 * Math.sin(a * 1.3 + 1); q.z += wag * k * 0.7 * Math.cos(a * 0.8); q.y = Math.max(q.y, floor + 0.045); }
      E.set(1, 0, 0); for (let i = 0; i <= rows2; i += 1) { T.copy(this.tail[Math.min(rows2, i + 1)]).sub(this.tail[Math.max(0, i - 1)]).normalize(); S.copy(E).addScaledVector(T, -E.dot(T)).normalize(); E.copy(S); U.crossVectors(T, S); const r = mix(0.062, 0.03, smooth(i / rows2 / 0.7)); for (let j = 0; j <= 9; j += 1) { const f = (j / 9) * TAU, c = Math.cos(f) * r, s = -Math.sin(f) * r; Q.copy(this.tail[i]).addScaledVector(S, c).addScaledVector(U, s); skin.put(this.tailNet, i, j, Q.x, Q.y, Q.z); } } skin.lean(this.tailNet);
      W.copy(this.tail[rows2]).sub(this.tail[rows2 - 2]).normalize(); this.tip.position.copy(this.tail[rows2]); this.tip.quaternion.setFromUnitVectors(V(0, 0, 1), W); }
    skin.done();
    /* Head and hair. */
    this.headAt.position.copy(head); this.headAt.rotation.set(...(pose.turn ?? [0, 0, 0]), 'YXZ'); this.head.set(pose.face ?? FACE);
    { // The neck's hair stands on the neck, and looks where the chest looks.
      const up = toHead.normalize(), front = run.clone().addScaledVector(up, -run.dot(up)).normalize(), left = up.clone().cross(front); this.neck.position.copy(spine[1]).addScaledVector(up, -0.04); this.neck.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(left, up, front)); /* when he sits or stands it ends at his elbows, and both forelegs are seen */ this.neck.scale.y = mix(1, 0.7, smooth((chest.y - 0.56) / 0.22)); }
    this.root.updateWorldMatrix(true, true); this.sway(this.head.group, this.mane.swing, now, pose.blow ?? 0, 1); this.sway(this.neck, this.ruffSwing, now, (pose.blow ?? 0) * 0.3, 1); this.sway(this.tip, this.tuftSwing, now, 0, 0);
  }
  /** The wrist lies behind the paw, however this is turned. */
  wrist(out, [, , , yaw = 0, pitch = 0], back) { out.x += Math.sin(yaw) * Math.cos(pitch) * back; out.y -= Math.sin(pitch) * back; out.z += Math.cos(yaw) * Math.cos(pitch) * back; }
  /** Puts a paw where it is wanted; `curl` closes its toes. */
  layPaw(n, [x, y, z, yaw = 0, pitch = 0, roll = 0], size, curl) {
    const { skin } = this, cut = this.cuts[n < 2 ? 0 : 1], net = this.paws[n], m = this.pawTurn ??= new THREE.Matrix4(), e = this.pawEuler ??= new THREE.Euler(), q = this.t[7], count = cut.P.length / 3, L = 0.26, R = L / Math.max(1e-3, curl), z0 = -0.01, mirror = n % 2 ? -1 : 1; m.makeRotationFromEuler(e.set(pitch, yaw, roll, 'YXZ'));
    for (let k = 0; k < count; k += 1) { let a = cut.P[k * 3] * mirror, b = cut.P[k * 3 + 1], c = cut.P[k * 3 + 2]; if (curl > 0.01 && c > z0) { const f = ((c - z0) / L) * curl, r = R + b; c = z0 + r * Math.sin(f); b = -R + r * Math.cos(f); } q.set(a * size, b * size, c * size).applyMatrix4(m); a = q.x + x; b = q.y + y; c = q.z + z; const at = (net.at + (mirror > 0 ? k : Math.floor(k / net.w) * net.w + net.cols - (k % net.w))) * 3; skin.P[at] = a; skin.P[at + 1] = b; skin.P[at + 2] = c; }
    skin.lean(net);
  }
  /** Tells hair where it was a moment ago. */
  sway(group, swing, now, blow, fall) {
    let past = this.was.get(group); if (!past || now < past.at(-1).t - 1e-3 || now > past.at(-1).t + 0.4) { past = []; this.was.set(group, past); } const here = group.matrixWorld, last = past.at(-1); if (!last || now > last.t + 1e-4) { past.push({ t: now, m: here.clone() }); while (past.length > 40 || (past.length > 2 && past[1].t < now - 0.3)) past.shift(); }
    const inv = this.inv ??= new THREE.Matrix4(); inv.copy(here).invert(); const put = (ago, out) => { const t = now - ago; let i = past.length - 1; while (i > 0 && past[i].t > t) i -= 1; const a = past[i], b = past[Math.min(past.length - 1, i + 1)], k = b.t > a.t ? clamp01((t - a.t) / (b.t - a.t)) : 0, A = a.m.elements, B = b.m.elements, O = out.elements; for (let q = 0; q < 16; q += 1) O[q] = mix(A[q], B[q], k); out.premultiply(inv); };
    put(0.07, swing.lagA.value); put(0.16, swing.lagB.value); const down = this.t[7].set(0, -1, 0).transformDirection(inv); swing.fall.value.set(down.x, down.y + 1, down.z).multiplyScalar(1.4 * fall); swing.blow.value = blow;
  }
  /** The top of his back at `k` (0 between the ears, 1 the rump), and the tail at `k` (0 its root, 1 its tip), in his own measure. */
  onBack(k, out) { const q = clamp01(k) * (this.back.length - 1), i = Math.min(this.back.length - 2, Math.floor(q)); return out.copy(this.back[i]).lerp(this.back[i + 1], q - i); }
  onTail(k, out) { const q = clamp01(k) * 18, i = Math.min(17, Math.floor(q)); return out.copy(this.tail[i]).lerp(this.tail[i + 1], q - i); }
  dispose() { this.head.dispose(); this.mane.dispose(); for (const m of [this.mesh, this.ruff, this.tuft]) { m.geometry.dispose(); m.material.dispose(); } }
}
