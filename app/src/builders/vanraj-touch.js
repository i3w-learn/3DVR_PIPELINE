/**
 * What answers a touch in "The Lion and the Mouse" (vanraj.js): he himself, his paw and his tail, the mouse, the mouse's door, the leaf in the air,
 * the roots that hang from the banyan, the grass in the corners. A first touch and a second have two answers; each begins at once, is added to what is
 * done anyway, and ends in nothing. Where a pointer rests, a soft breath of light comes: behind a head, never on a face.
 */
import { Touch, hold, swing } from './phulwari-touch.js';
import { CORDS } from './vanraj-net.js';
import { DOOR } from './vanraj-place.js';
import { TAU, blend, clamp01, mix, smooth } from './vanraj-stuff.js';

const EYE = [0, 1.26, 0.22], both = (v, k, to) => v.map((q) => mix(q, to, k));

export class Answers {
  constructor(on) {
    this.on = on; const touch = this.touch = new Touch(on.el), { set, lion } = on, at = (out, p, near = 0) => { out.set(p[0], p[1], p[2]).add(set.position); out.x = mix(out.x, EYE[0], near); out.y = mix(out.y, EYE[1], near); out.z = mix(out.z, EYE[2], near); return true; }, v = new THREE.Vector3();
    touch.add('lion', 0.42, (out) => { lion.headAt.getWorldPosition(out); return true; }); touch.add('body', 0.42, (out) => { v.set(0, 0.42, -0.5); lion.root.localToWorld(v); out.copy(v); return true; });
    touch.add('paw', 0.17, (out) => { const p = on.he?.pose.fr; if (!p) return false; lion.root.localToWorld(out.set(p[0], p[1] + 0.05, p[2] + 0.1)); return true; }); touch.add('tail', 0.2, (out) => { lion.onTail(1, v); lion.root.localToWorld(out.copy(v)); return true; });
    touch.add('mouse', 0.2, (out) => (on.it ? at(out, [on.it.p[0], on.it.p[1] + 0.16 * on.it.size, on.it.p[2]], 0.12) : false)); touch.add('door', 0.26, (out) => at(out, [DOOR.x - 0.04, DOOR.y + 0.24, DOOR.z + 0.1])); touch.add('leaf', 0.2, (out) => (on.leaf?.k > 0.5 && on.leaf.p[1] < 2.6 ? at(out, on.leaf.p, 0.05) : false));
    touch.add('mynah', 0.2, (out) => at(out, on.friends.mynah.position.toArray(), 0.03)); touch.add('squirrel', 0.24, (out) => (on.friends.squirrel.visible ? at(out, on.friends.seen.toArray(), 0.03) : false));
    touch.add('roots', 0.42, (out) => at(out, [3.35, 2.75, -3.6])); touch.add('grass0', 0.36, (out) => (/* the cards stand there while a question is asked */ on.khel.playing && on.t > on.T.yours && on.t < on.khel.right + 1.5 ? false : at(out, [-1.32, 0.7, -1.25]))); touch.add('grass1', 0.36, (out) => at(out, [1.55, 0.68, -1.3])); /* the three ropes, while they hold */ CORDS.forEach(({ bite }, n) => touch.add(`rope${n}`, 0.125, (out) => (on.act === 'snip' && on.t < (on.cuts?.find((c) => c[0] === n)?.[1] ?? 0) ? at(out, [bite[0] + 0.05 * (n - 1), bite[1] + 0.02, bite[2]], 0.04) : false))); this.marks(); this.yields();
  }
  /** While a rope still holds, whatever stands before it lets the ray through to it: the ropes are what this step is about. */
  yields() { const { things } = this.touch, ropes = CORDS.map((_, n) => things.get(`rope${n}`)); for (const thing of things.values()) { if (ropes.includes(thing)) continue; const wrap = () => { const mesh = thing.el.getObject3D('mesh'); if (!mesh || mesh.userData.yields) return; const plain = mesh.raycast; mesh.raycast = (ray, hits) => { if (!ropes.some((q) => q.here && ray.ray.distanceToPoint(q.at) < q.r)) plain.call(mesh, ray, hits); }; mesh.userData.yields = true; }; thing.el.addEventListener('object3dset', wrap); thing.el.addEventListener('loaded', wrap); } }
  /** Each answer keeps to what was going on when it was asked for, also when the next step begins meanwhile. `each(n, l, at, mark)`: `mark` tells the act, whether he slept, and the second. */
  marks() { const { touch, on } = this, plain = touch.touched.bind(touch); touch.touched = (thing) => { const n = thing.list.length; plain(thing); if (thing.list.length > n) Object.assign(thing.list.at(-1), { act: on.act, sleeps: this.asleep(), t: on.t, T: on.T }); if (thing.list.length > n && thing.name.startsWith('rope')) on.bitten(Number(thing.name.slice(4))); }; }
  each(name, each) { const { touch } = this; for (const mark of touch.things.get(name)?.list ?? []) { const l = touch.now - mark.at; if (l > 0 && l < 4.2) each(mark.n, l, mark.at, mark); } }
  tick(sec) { this.touch.tick(sec); } fresh() { this.touch.fresh(); } remove() { this.touch.remove(); }
  /** Seconds that the mouse stands still because somebody has touched the lion: he waits, and makes up for it. */
  frozen() { let lag = 0; for (const name of ['lion', 'body', 'tail', 'paw']) this.touch.of(name, (n, l) => { lag = Math.max(lag, l < 0.5 ? l : 0.5 * (1 - smooth((l - 0.5) / 0.9))); }); return lag; }
  asleep() { const { act, t, T } = this.on; return act === 'play' || (act === 'sleep' && t > T.sleep) || (act === 'angry' && t < T.woke - 0.3); }

  lion(s, clock) {
    const p = s.pose, f = p.face, joy = (k) => { f.open = both(f.open, k, 0); f.arc = both(f.arc, k, 1); f.cheek = mix(f.cheek, 1, k); f.corner = mix(f.corner, 1, k); f.cross = mix(f.cross, 0, k); f.browIn = mix(f.browIn, 0.6, k); f.browOut = mix(f.browOut, 0.55, k); };
    this.each('lion', (n, l, at, { act, sleeps }) => {
      if (sleeps) { // He does not wake: an ear flicks and the nose wrinkles; or he smiles in his dream and smacks his lips.
        if (n === 0) { const k = hold(l, 0.08, 0.7, 0.4); f.turn = [f.turn[0], f.turn[1] + 1.0 * k * Math.sin(l * 34)]; f.pad = mix(f.pad, 0.9, k * (0.6 + 0.4 * Math.sin(l * 26))); p.turn[2] += 0.05 * swing(l, 3, 2.5); } else { const k = hold(l, 0.14, 1.5, 0.6); f.corner = mix(f.corner, 1, k); f.cheek = mix(f.cheek, 0.9, k); f.jaw = Math.max(f.jaw, 0.3 * k * Math.max(0, Math.sin(l * 11))); p.head[1] += 0.02 * k; } return; }
      if (act === 'angry' || act === 'please' || act === 'net' || act === 'roar' || act === 'help' || act === 'snip') { // He is still cross, or caught, or full of wonder: he looks at the child with one brow up; or he snorts.
        if (n === 0) { const k = hold(l, 0.12, 1.1, 0.5); f.browOut = mix(f.browOut, 1, k); f.open = both(f.open, k, 1.25); f.small = mix(f.small, 0.9, k); p.turn[2] += 0.14 * k; f.turn = [f.turn[0] + 0.5 * k, f.turn[1] - 0.4 * k]; } else { const k = hold(l, 0.1, 0.55, 0.5); p.blow += 0.5 * k; f.pad = mix(f.pad, 1, k); f.cheek = mix(f.cheek, 1, k * 0.8); p.head[1] += 0.05 * k; p.turn[0] -= 0.12 * k; p.turn[1] += 0.12 * swing(l, 5, 2.4); } return; }
      if (n === 0) { joy(hold(l, 0.12, 1.2, 0.5)); p.turn[1] += 0.2 * swing(l, 2.6, 1.5); p.turn[2] += 0.12 * swing(l, 2.6, 1.4); } else { const k = hold(l, 0.12, 1.0, 0.6); /* a nod so deep that the mane falls forward, and a lick over the nose */ p.turn[0] += 0.3 * k; p.head[1] -= 0.08 * k; f.jaw = Math.max(f.jaw, 0.42 * k); f.tongue = Math.max(f.tongue, k); f.browOut = mix(f.browOut, 0.9, k); }
    });
    this.each('body', (n, l, at, { sleeps }) => { if (n === 0) { p.breath += 1.3 * swing(l, 3.2, 1.5); p.hip[1] += 0.012 * swing(l, 3.2, 1.5); if (!sleeps) joy(0.8 * hold(l, 0.15, 0.9, 0.5)); } else { const k = hold(l, 0.2, 1.1, 0.7); p.breath += 1.7 * k; p.tail.forEach((q, i) => { q[1] += 0.09 * i * k * Math.abs(Math.sin(l * 6)); }); } });
    this.each('paw', (n, l, at, { act }) => { /* somebody sits on it: only a small rocking */ if (act === 'angry' || act === 'please' || act === 'laugh') { p.fr[1] += (n ? 0.05 : 0.035) * Math.abs(Math.sin(l * (n ? 4.5 : 8))) * hold(l, 0.05, 0.85, 0.3); return; } if (n === 0) { p.fr[1] += 0.12 * Math.abs(Math.sin(l * 7)) * hold(l, 0.05, 0.75, 0.2); } else { const k = hold(l, 0.12, 0.9, 0.5); p.fr[1] += 0.2 * k; p.fr[4] = (p.fr[4] ?? 0) - 0.75 * k; p.fr[2] += 0.05 * k; } });
    this.each('tail', (n, l) => { const k = hold(l, 0.1, 1.3, 0.7); p.tail.forEach((q, i) => { const m = (i / 3) ** 1.4; if (n === 0) { q[1] += 0.36 * m * k; q[0] += 0.13 * m * k * Math.sin(l * 9); } else { q[1] += 0.2 * m * k * Math.abs(Math.sin(l * 8)); q[2] += 0.1 * m * k; } }); });
    void clock;
  }
  mouse(s, clock) {
    const f = s.pose.face, hidden = ({ act, t, T }) => act === 'sleep' || act === 'net' || (act === 'roar' && t < T.roar1) || (act === 'play' && t < T.mouse - 0.4); let turn = 0; const joy = (k) => { if (k > 0.5) { f.open = 0; f.joy = 1; } f.jaw = Math.max(f.jaw, 0.5 * k); };
    // He is in his hole: somebody knocks, and he looks out; at the second knock he comes out and waves, and is gone again.
    const calls = (n, l, at, mark) => { if (!hidden(mark)) return; const k = hold(l, 0.16, n ? 1.7 : 1.2, 0.35), way = n ? 0.66 : 0.52; s.p = [s.p[0] + s.f[0] * way * k, s.p[1] + 0.012 * k, s.p[2] + s.f[2] * way * k]; f.open = 1; f.jaw = 0.4 * k * n; s.pose.turn[1] += 0.45 * k * (n ? 0.3 : Math.sin(l * 4)); f.sniff = k; if (n) s.pose = { ...s.pose, ...blend({ hip: s.pose.hip, chest: s.pose.chest, head: s.pose.head, al: s.pose.al, ar: s.pose.ar }, { hip: [0, 0.062, -0.012], chest: [0, 0.142, 0], head: [0, 0.214, 0.014], al: [0.075 + 0.016 * Math.sin(l * 15), 0.2, 0.03], ar: [-0.02, 0.13, 0.05] }, k) }; };
    this.each('mouse', (n, l, at, mark) => {
      if (hidden(mark)) { calls(n, l, at, mark); return; } if (mark.act === 'angry' || mark.act === 'please') { // Afraid: he holds himself tighter and nods and nods; or he makes himself as tall as he can.
        if (n === 0) { const k = hold(l, 0.1, 1.0, 0.4); s.pose.turn[0] += 0.2 * k * Math.sin(l * 13); s.p[1] += 0.02 * k * Math.abs(Math.sin(l * 13)); f.ear = [f.ear[0], mix(f.ear[1], 0, k)]; } else { const k = hold(l, 0.14, 1.0, 0.5); for (const q of ['chest', 'head', 'al', 'ar']) s.pose[q][1] += 0.022 * k; f.brow = [mix(f.brow[0], 0.8, k), mix(f.brow[1], 0.8, k)]; f.ear = [0, mix(f.ear[1], -0.1, k)]; } return; }
      if (n === 0) { const k = hold(l, 0.06, 0.7, 0.25); s.p[1] += 0.1 * k * Math.abs(Math.sin(l * 8.5)); joy(hold(l, 0.05, 0.9, 0.2)); } else { turn += TAU * smooth(clamp01(l / 0.75)); s.p[1] += 0.07 * Math.sin(Math.PI * clamp01(l / 0.75)); joy(hold(l, 0.05, 1.1, 0.2)); }
    });
    if (turn) { const c = Math.cos(turn), n = Math.sin(turn), [x, y, z] = s.f; s.f = [x * c + z * n, y, -x * n + z * c]; }
    this.each('door', calls); void clock;
  }
  leaf(s) { this.touch.of('leaf', (n, l) => { const k = hold(l, 0.12, 0.8, 1.0); if (n === 0) { s.p = [s.p[0], s.p[1] + 0.4 * k, s.p[2]]; s.r = [s.r[0] + 6.28 * smooth(clamp01(l / 1.6)), s.r[1], s.r[2]]; } else { s.p = [s.p[0] - 0.3 * k * Math.sin(l * 4), s.p[1] + 0.2 * k, s.p[2]]; s.r = [s.r[0], s.r[1] + 12.57 * smooth(clamp01(l / 2.2)), s.r[2] + 0.5 * k]; } }); }
  /** The light of a resting pointer, the dust out of the grass, and what the roots and the grass do. */
  draw(clock) {
    const { touch, on } = this, { dust } = on.place, o = on.set.position, light = (name, r, behind, strong = 0.5) => { const k = touch.warm(name), q = touch.things.get(name); if (k < 0.02 || !q.here) return; const x = q.at.x - o.x, y = q.at.y - o.y, z = q.at.z - o.z, far = behind; dust.add(x + (x + o.x - EYE[0]) * far, y + (y + o.y - EYE[1]) * far, z + (z + o.z - EYE[2]) * far, r * (1 + 0.05 * Math.sin(clock * 2.4)), r * (1 + 0.05 * Math.sin(clock * 2.4)), '#ffd98a', strong * k); };
    light('lion', 2.3, 0.3); light('body', 1.6, 0.3); light('paw', 0.6, -0.12, 0.4); light('tail', 0.8, 0.12); light('mouse', 0.95, 0.12, 0.42); light('door', 1.0, -0.04, 0.18); light('leaf', 0.7, 0.05, 0.5); light('mynah', 0.9, 0.08, 0.5); light('squirrel', 0.8, -0.06, 0.4); light('roots', 1.4, -0.05, 0.35); light('grass0', 1.1, 0.02, 0.3); light('grass1', 1.1, 0.02, 0.3);
    for (const n of [0, 1, 2]) { const q = touch.things.get(`rope${n}`); if (q.here) { /* a soft light on each rope that still holds says: touch me */ const a = 0.16 + 0.1 * Math.sin(clock * 3 + n * 2) + 0.35 * touch.warm(`rope${n}`); dust.add(q.at.x - o.x, q.at.y - o.y, q.at.z - o.z + 0.05, 0.34, 0.34, '#ffd070', a); } }
    for (const name of ['grass0', 'grass1', 'roots']) touch.of(name, (n, l, at) => { const q = touch.things.get(name).at; for (let i = 0; i < 12; i += 1) { const a = i * 2.4 + at * 3, k = clamp01(l / (n ? 2.6 : 1.8)), r = (0.1 + 0.3 * k) * (0.5 + 0.5 * Math.sin(i * 5.1 + 2)); dust.add(q.x - o.x + Math.cos(a) * r, q.y - o.y + (n ? 0.5 : 0.15) * k + 0.12 * Math.sin(a), q.z - o.z + 0.1, 0.035, 0.035, '#ffdf96', 0.7 * Math.sin(Math.PI * k)); } });
    let gust = 0; for (const name of ['grass0', 'grass1', 'roots']) touch.of(name, (n, l) => { gust = Math.max(gust, hold(l, 0.12, n ? 1.4 : 0.7, 1.2) * (n ? 1.5 : 1)); }); on.place.gust?.(gust, touch);
  }
}
