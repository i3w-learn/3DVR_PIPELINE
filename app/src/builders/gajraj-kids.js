/**
 * The two who call Hathi Raja to their house (gajraj.js): a girl of six in a parrot green frock with pink ribbons, who
 * asks him where he is going and leads him home by his trunk, and her brother of four in a turquoise shirt, who does
 * all that the great one does. Both barefoot in the sand.
 *
 * What they are made of comes from jadu-folk.js and sawan-kids.js, how they look, laugh, clap and jump from the children
 * of Jack and Jill (panghat-kids.js). Here is where they go, a step to a beat, and what they do on each word (`do_…`).
 */
import { blink, breathe, palmTo, rest, wave } from './jadu-folk.js';
import { Kids as Two, look } from './sawan-kids.js';
import { Kids as Hill } from './panghat-kids.js';
import { lighter, plainShadow } from './bhedbaada-light.js';
import { LONG } from './gajraj-chhua.js';
import { HOSTQUICK, HOSTS, Hosts } from './gajraj-hosts.js';
import { TAU, after, along, clamp01, during, mix, nudge, smooth, speed } from './gajraj-stuff.js';

export const BOY = 0, GIRL = 1;
const FOLK = [
  { pieces: 0.76, leg: 0.322, torso: 0.312, head: 0.214, wide: 0.122, arm: 0.292, dress: 'tee', shoes: 'bare', hair: 'straight', skin: '#b0744b', locks: '#1a100a', top: '#12a0a6', bottom: '#e07a1c', trim: '#fff1d6', collar: '#fff1d6', print: 'stripes', printed: 0.12, seed: 4.1,
    face: { eye: 0.226, tall: 1.15, brow: 0.029, arch: 0.060, browTilt: 0.05, cheek: 0.105, jaw: 0.08, chin: 0.035, broad: 1.02, nose: 0.082, noseWide: 0.080, ear: 0.225, mouth: 0.235, lip: '#8e3f35', softLips: true } },
  { pieces: 0.76, leg: 0.395, torso: 0.405, head: 0.226, wide: 0.134, arm: 0.345, dress: 'frock', shoes: 'bare', hair: 'plaits', skin: '#b67d56', locks: '#24140e', top: '#1f7f3a', bottom: '#1f7f3a', trim: '#fff1d6', ribbon: '#ee3f86', sash: '#ee3f86', print: 'flowers', printed: 0.085, bangles: true, seed: 1.6,
    face: { broad: 0.94, jaw: 0.16, chin: 0.07, lash: 1, eye: 0.214, tall: 1.13, slant: 0.05, brow: 0.026, arch: 0.066, browTilt: 0.045, iris: 'eyeWarm', nose: 0.094, noseWide: 0.074, mouth: 0.245, lip: '#a93a44', cheek: 0.06, softLips: true } },
];
/** Where the two go, in beats of the step: [boy, girl]. She is on our left, he on our right, by the table. */
const WAYS = {
  hello: [along([[0, 1.46, -2.66, -0.46], [14, 1.46, -2.66, -0.46], [18, 1.46, -2.46, -0.40], [19, 1.46, -2.46, -0.40]]), along([[0, -1.54, -2.46, 0.10], [3.6, -1.54, -2.46, 0.10], [5, -1.52, -2.46, 0.62], [16, -1.52, -2.46, 0.58], [18, -1.48, -2.44, 0.45]])],
  march: [along([[0, 1.46, -2.46, -0.40], [2, 1.48, -2.42, -1.0], [11, 1.40, -2.34, -0.85], [13, 1.42, -2.34, -0.24]]), along([[0, -1.48, -2.44, 0.45], [1.8, -1.24, -2.24, 0.80], [4.5, -1.02, -2.16, 0.76], [10, -0.98, -2.16, 0.55], [13, -0.98, -2.16, 0.15]])],
  swing: [along([[0, 1.42, -2.34, -0.24], [4.4, 1.52, -2.38, -0.40]]), along([[0, -0.98, -2.16, 0.15], [2.6, -1.22, -2.28, 0.34], [5.2, -1.22, -2.28, 0.34]])],
  home: [along([[0, 1.52, -2.38, -0.40], [1.5, 1.52, -2.38, -0.40], [3.2, 1.50, -2.50, 1.3], [5.5, 1.42, -3.00, 2.2], [8.5, 2.20, -3.36, 1.4], [11, 2.70, -2.98, -0.35], [12, 2.70, -2.98, -0.38]]), along([[0, -1.22, -2.28, 0.34], [1.4, -1.20, -2.28, 0.44], [6.0, -0.56, -2.10, 0.90], [7.5, -0.54, -2.10, 1.0], [12, -0.33, -2.08, 1.10], [13.5, -0.33, -2.08, 0.80]])],
  ...HOSTS,
};

/** Behind the table he stands on a low stool: how far he is up on it, from the hop in step 4 to the hop down in step 6. */
export const STOOL = { x: 2.70, z: -2.98, high: 0.27 };
const onStool = (act, b) => (act === 'home' ? after(b, 9.7, 1.2) : act === 'eat' ? 1 : act === 'sit' ? 1 - after(b, -0.4, 1.1) : 0);

/** Who takes two small steps to a beat, or he would have to leap. */
const QUICK = { home: [2, 1], ...HOSTQUICK };
/** Where her hand on his side waits for the tip of his trunk, at a beat of the step in which she leads him. */
export const LEADS = (b) => { const p = WAYS.home[GIRL](b), c = Math.cos(p.turn), s = Math.sin(p.turn), x = 0.38, z = 0.235; return [p.x + x * c + z * s, 0.63 + 0.012 * Math.sin(b * Math.PI), p.z - x * s + z * c]; };

/** Out here the light is strong: a wet eye that looks aside would turn all white. Only its two small lights shine. */
function darkEyes(who) { for (const { geometry } of who.skinOf.meshes) { const m = geometry.getAttribute('made'); for (let i = 0; i < m.count; i += 1) if (Math.abs(m.getX(i) - 1) < 0.02 && Math.abs(m.getY(i) - 0.12) < 0.01) m.setY(i, 1); m.needsUpdate = true; } }
/** Where corners have been made one, the print of her frock ran back over the seam behind: those corners take their other place on the cloth again. */
function seam(who) {
  for (const set of who.skinOf.sets) {
    const p = set.out.getAttribute('position'), u = set.out.getAttribute('uv'), all = set.all, twin = (i, to) => { let best = i, near = 0.02 ** 2; for (let k = 0; k < p.count; k += 1) { if (Math.abs(u.getX(k) - to) > 0.01) continue; const d = (p.getX(k) - p.getX(i)) ** 2 + (p.getY(k) - p.getY(i)) ** 2 + (p.getZ(k) - p.getZ(i)) ** 2; if (d < near) { near = d; best = k; } } return best; };
    for (let t = 0; t < all.length; t += 3) { const us = [0, 1, 2].map((k) => u.getX(all[t + k])), most = Math.max(...us); if (most - Math.min(...us) < 2) continue; us.forEach((v, k) => { if (most - v > 2) all[t + k] = twin(all[t + k], Math.ceil(most - 0.001)); }); }
    set.last = '';
  } who.skinOf.sync();
}
/** Their lips in this strong light would show a pale ridge, like a moustache: they take the look of the cheek round them, and one soft colour. */
function softLips(who) {
  const lip = new THREE.Color(who.spec.face.lip), skin = new THREE.Color(who.spec.skin); lip.lerp(skin, 0.08); for (const { geometry: g } of who.skinOf.meshes) { const m = g.getAttribute('made'), n = g.getAttribute('normal'), c = g.getAttribute('color'), p = g.getAttribute('position'), v = new THREE.Vector3(), mid = who.tall - who.R * 1.89 + who.R * 0.93; let any = false;
    for (let i = 0; i < p.count; i += 1) { if (Math.abs(m.getX(i) - 1.2) > 0.02 || Math.abs(m.getY(i) - 0.34) > 0.02) continue; any = true; v.set(p.getX(i) * 0.9, (p.getY(i) - mid) * 0.35, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); const far = Math.hypot(c.getX(i) - skin.r, c.getY(i) - skin.g, c.getZ(i) - skin.b), own = far < 0.05 ? 0.35 : 1; c.setXYZ(i, mix(skin.r, lip.r, own), mix(skin.g, lip.g, own), mix(skin.b, lip.b, own)); }
    if (any) { n.needsUpdate = true; c.needsUpdate = true; } }
}
/** Hair that turns away from us caught the sun strand by strand, as thin pale lines: there it is calm and dark. */
const CALM_HAIR = '  { float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); outgoingLight = mix(outgoingLight, min(outgoingLight, diffuseColor.rgb * mix(3.4, 1.75, smoothstep(0.35, 0.85, edge))), isHair); }\n#include <opaque_fragment>';
const ofHead = (who, j) => { for (let o = j; o; o = o.parent) if (o === who.head) return true; return false; };

export class LaneKids extends Two {
  constructor(set) {
    super(set, FOLK); for (const who of this.both) { darkEyes(who); softLips(who); plainShadow(who, 0.12); lighter(who, 0.0175, (j) => ofHead(who, j) && !who.plaits?.includes(j)); if (who.spec.dress === 'frock') seam(who); }
    const done = new Map(); for (const who of this.both) for (const m of who.skinOf.meshes) { if (!done.has(m.material)) { const m0 = m.material, own = m0.clone(); own.onBeforeCompile = (s, r) => { m0.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', CALM_HAIR); }; own.customProgramCacheKey = () => `${m0.customProgramCacheKey()}-lane`; done.set(m0, own); } m.material = done.get(m.material); }
    // His great shadow would cut their faces in two: the light on them is always whole.
    for (const who of this.both) who.group.traverse((o) => { if (o.isMesh) { o.receiveShadow = false; o.userData.receiveShadow = false; } });
    this.hair.forEach((m, w) => { m.material = this.both[w].skinOf.meshes[0].material; }); this.stuff = [...done.values()]; this.at = new THREE.Vector3(); this.low = [0, 0]; this.lap.set(0, 0);
  }
  /** The puff of the great trunk goes through his hair: every tuft stands up, most at its end, and falls back. `k`: 0 to 1. */
  fluff(k, t) { const g = this.hair[BOY].geometry, p = g.getAttribute('position'); if (!this.tufts) { const n = p.count, was = p.array.slice(0, n * 3); let y0 = Infinity, y1 = -Infinity, z0 = 0; for (let i = 0; i < n; i += 1) { y0 = Math.min(y0, was[i * 3 + 1]); y1 = Math.max(y1, was[i * 3 + 1]); z0 += was[i * 3 + 2] / n; } this.tufts = { was, mid: [0, (y0 + y1) / 2 - 0.02, z0], r: (y1 - y0) / 2 }; this.stood = 0; } if (k < 0.004 && this.stood === 0) return; this.stood = k < 0.004 ? 0 : k; const { was, mid, r } = this.tufts; for (let i = 0; i < p.count; i += 1) { const x = was[i * 3] - mid[0], y = was[i * 3 + 1] - mid[1], z = was[i * 3 + 2] - mid[2], l = Math.hypot(x, y, z) || 1, end = smooth((l / r - 0.80) / 0.55), up = Math.max(0, y / l), w = this.stood * (0.25 + 0.75 * end), f = Math.sin(t * 30 + x * 60 + z * 40) * 0.012 * w; p.setXYZ(i, was[i * 3] + x * 0.26 * w + f, was[i * 3 + 1] + (0.055 + 0.085 * up) * w, was[i * 3 + 2] + (z * 0.10 - 0.075) * w + f); } p.needsUpdate = true; }
  remove() { super.remove(); for (const m of this.stuff) m.dispose(); }

  /** After a touch no arm goes faster than an arm can, whatever the story wants of it at that moment. */
  calmly(i, t) {
    const { world } = this, now = world.clock(i, t), dt = now - (this.then ?? -9), most = 13 * dt; this.then = now; this.arms ??= this.both.map((who) => who.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand]).map((o) => ({ o, q: new THREE.Quaternion() }))); this.slow ??= [false, false];
    for (const w of [0, 1]) {
      const on = !!world.chhua.of(w ? 'girl' : 'boy', i, t).length, eases = (on || this.slow[w]) && dt >= 0 && dt < 0.15; let behind = false;
      for (const { o, q } of this.arms[w]) { if (eases && q.angleTo(o.quaternion) > most) { o.quaternion.copy(q.rotateTowards(o.quaternion, most)); behind = true; } q.copy(o.quaternion); } this.slow[w] = on || behind;
    }
  }

  raw(plan, i, t) {
    const step = this.step = plan.steps[i]; this.t = t; this.i = i; this.end = step.length; this.clock = this.world.clock(i, t); this.off = this.set.position; this.looks = [[], []]; this.late = []; this.lang = this.world.lang; this.free = [0.56, 0.56]; this.props = {}; /* how much each hand is at something, now and in the picture before */ this.wasBusy = this.busyIn?.[i] ?? [[0, 0], [0, 0]]; this.busy = [[0, 0], [0, 0]]; (this.busyIn ??= {})[i] = this.busy;
    const ways = WAYS[step.act], b = this.beat = (t - step.beat0) / step.beat;
    this.both.forEach((who, w) => { who.group.visible = true; rest(who); breathe(who, this.clock); blink(who, this.clock * (w ? 0.94 : 1.03) + w * 1.9, 'smile'); const p = this.pace(ways[w], b, w, QUICK[step.act]?.[w] ?? 1), k = w === BOY ? onStool(step.act, b) : 0; if (k > 0) { const y = STOOL.high * k + 0.16 * Math.sin(Math.PI * k); p.y += y; for (const f of p.feet) f.y += y; } this.go(w, p); });
    (this[`do_${step.act}`] ?? this.do_wait).call(this, step, t, b); this.answer(i, t); for (const w of [0, 1]) this.gaze(w, this.looks[w]); for (const f of this.late) f(); this.sing(step, t); this.lap.set(0, 0);
  }

  /** A step to a beat (`quick`: so many more); each foot stands on its own spot until it is lifted. */
  pace(slow, b1, w, quick = 1) {
    const way = quick === 1 ? slow : (v) => slow(v / quick), b = b1 * quick, at = way(b), n = Math.floor(b), k = b - n, go = speed(way, b), much = clamp01(go / 0.16), hip = this.both[w].hipWide, next = way(b + 0.25), was = way(b - 0.25), dir = Math.hypot(next.x - was.x, next.z - was.z) > 0.004 ? Math.atan2(next.x - was.x, next.z - was.z) : at.turn;
    const feet = [0, 1].map((f) => { const s = f ? 1 : -1, last = ((n % 2) + 2) % 2 === f ? n : n - 1, spot = (m) => { const p = way(m), c = Math.cos(p.turn), q = Math.sin(p.turn); return [p.x + s * hip * c, p.z - s * hip * q]; }, from = spot(last + 0.75), to = spot(last + 2.75), far = Math.hypot(to[0] - from[0], to[1] - from[1]), u = clamp01(b - last - 1), lift = clamp01(far / 0.10), e = smooth(u); return { x: mix(from[0], to[0], e), z: mix(from[1], to[1], e), y: 0.075 * lift * Math.sin(Math.PI * u), tip: 0.45 * lift * Math.sin(TAU * u) * (u < 0.5 ? 1 : 0.5) }; });
    return { ...at, y: 0, feet, much, beat: n, k, fast: go * quick / this.step.beat, way: dir, hop: 0, air: 0 };
  }
  /** One arm swings like his trunk; the hand comes last. `S`: -1 to 1, where it is now; `L`: where the hand is. */
  trunk(w, i, S, L, e) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, -s * 0.02 + S * (who.wide + 0.10), who.torso * 0.30 + 0.10 * Math.abs(S), who.front + 0.20, [0.75 * L, -0.85 + 0.35 * Math.abs(L), 0.35], [0, -0.2, 1], { much: e, hold: 'soft' }); who.body.rotation.z -= 0.13 * S * e; who.body.rotation.x += 0.09 * e; who.hips.position.x += 0.02 * S * e; }
  /** The open hand that asks. */
  ask(w, i, e, t) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.15), who.torso * 0.62 + 0.012 * Math.sin(t * 5), who.front + 0.17, [s * 0.55, 0.18, 0.8], [0, 1, 0.25], { much: e, hold: 'give' }); }
  /** Touched, a child laughs at the one who touched it: first with a wave, the next time with two jumps. A hand that holds something in the story keeps it. */
  answer(i, t) {
    const C = this.world.chhua; if (!C) return; for (const [w, name] of ['boy', 'girl'].entries()) for (const q of C.of(name, i, t)) {
      const who = this.both[w], e = q.k * during(q.a, 0, LONG[name], 0.28), open = (h) => 1 - this.busy[w][h], calm = 1 - 0.85 * Math.max(...this.wasBusy[w]), free = this.step.act === 'home' && w === GIRL ? 1 - after(t, this.step.at.takes - 1.0, 0.6) : 1; for (const l of this.looks[w]) l[1] *= 1 - e; this.looks[w].push(['child', 1.5 * e]); this.laugh(w, e); who.head.rotation.z += (w ? -1 : 1) * 0.10 * e;
      if (q.odd) { who.body.rotation.z += 0.05 * Math.sin(q.a * 6) * e; this.late.push(() => { const h = w === GIRL ? 0 : 1; wave(who, h, t, e * open(h)); this.hip(w, 1 - h, e * free * open(1 - h)); }); } else { this.jump(w, t, q.at + 0.62, 0.12 * q.k * calm, 0.44); this.jump(w, t, q.at + 1.30, 0.13 * q.k * calm, 0.44); this.late.push(() => { for (const h of [0, 1]) this.hurrah(w, h, t, ((w === GIRL) === (h === 1) ? e * free : e) * open(h)); }); }
    }
  }
  king() { return this.world.eyes().king; }

  do_wait(step, t) { this.play(t, [1, 1]); for (const w of [0, 1]) this.looks[w].push([this.king(), 0.4 * (0.5 + 0.5 * Math.sin(this.clock * 0.9 + w * 2.4))]); }

  /** The ground trembles: she sees it in the water, he hears it. Then he comes, and they jump for joy. */
  do_hello(step, t) {
    const [boy, girl] = this.both, K = this.king(), pot = this.world.eyes().pot, sees = step.beat0 + 2.3, G = step.at.greets, joy = after(t, sees, 0.3), calm = after(t, G + 2.6, 0.6);
    // Before: she bends over the pot, he holds a hand to his ear.
    const down = 1 - after(t, 1.75, 0.5); girl.body.rotation.x += 0.44 * down; girl.hips.position.z -= 0.05 * down; for (const i of [0, 1]) palmTo(girl, i, (i ? 1 : -1) * 0.080, girl.torso * 0.02, girl.front + 0.15, [0, -0.8, 0.6], [0, -0.3, -1], { much: down, hold: 'soft' });
    const ear = after(t, 0.35, 0.4) * (1 - after(t, sees - 0.15, 0.35)); palmTo(boy, 0, -boy.wide - 0.115, boy.torso + 0.19, 0.06, [0.15, 1, 0.25], [0.55, 0, 0.9], { much: ear, hold: 'open' }); boy.head.rotation.z += 0.13 * ear; boy.body.rotation.y += 0.12 * ear;
    look(girl, down > 0.4 ? 'wide' : 'open', down > 0.4 ? 'oh' : 'smile'); look(boy, 'open', t < sees ? 'oh' : 'smile');
    this.looks[GIRL].push([pot, down], [K, 1 - down], ['child', during(t, G - 1.6, G - 0.2, 0.4)]); this.looks[BOY].push([K, 1], ['child', during(t, sees + 1.4, sees + 2.6, 0.4)]);
    if (joy > 0 && t < G + 3.2) {
      const point = during(t, sees + 0.1, sees + 1.5, 0.35); this.point(GIRL, 1, K, point); for (const n of [0, 1, 2]) { this.jump(GIRL, t, sees + 2.05 + n * step.beat * 2, 0.13, 0.42); this.jump(BOY, t, sees + 1.17 + n * step.beat * 2, 0.12, 0.42); } const h1 = during(t, sees + 1.55, sees + 4.2, 0.35), h0 = during(t, sees + 0.7, sees + 3.4, 0.35); for (const i of [0, 1]) { this.hurrah(GIRL, i, t, h1); this.hurrah(BOY, i, t, h0); } if (t < G) for (const w of [0, 1]) this.laugh(w, joy);
      wave(girl, 0, t, during(t, G + 0.2, G + 2.7, 0.35)); this.clap(BOY, t, during(t, G + 0.3, G + 2.6, 0.35)); if (t > G) { this.laugh(BOY); this.laugh(GIRL); }
    }
    if (calm > 0.02) this.play(t, [calm, calm]); if (calm > 0) for (const w of [0, 1]) this.looks[w].push([K, 0.55 * calm * (0.5 + 0.5 * Math.sin(this.clock * 0.8 + w * 2))]);
  }

  /** She goes beside his great leg and asks him; the little one marches before him, as heavy as he can. */
  do_march(step, t, b) {
    const [boy, girl] = this.both, K = this.king(), W = step.lines[0].words, ask = W[2][0], ends = W[3][1], a = during(t, ask - 0.22, ends + 0.7, 0.3), there = during(t, ends + 0.55, ends + 2.6, 0.4), H = this.world.eyes().house, calm = after(t, ends + 2.7, 0.6);
    look(girl, 'open', 'smile'); look(boy, 'open', 'smile'); this.looks[GIRL].push(['child', 0.6 * during(t, 0, W[1][1], 0.3)], [K, after(t, W[1][0], 0.4) * (1 - 0.8 * there)], [H, there], ['child', during(t, ends + 1.9, ends + 2.8, 0.35)]); this.looks[BOY].push([K, 1 - 0.7 * during(t, 1.2, 2.6, 0.4)], ['child', during(t, 1.2, 2.6, 0.4)]);
    this.ask(GIRL, 1, a, t); this.ask(GIRL, 0, a * 0.85, t); girl.head.rotation.z -= 0.10 * a; girl.body.rotation.x -= 0.05 * a; this.point(GIRL, 1, [H[0], H[1] + 0.2, H[2]], there); if (there > 0.5) this.laugh(GIRL);
    // His march: knees high, fists at his chest, cheeks full.
    const m = during(t, 0.3, step.beat0 + 11.5 * step.beat, 0.4), up = Math.abs(Math.sin(b * Math.PI)); boy.feet.forEach((f, i) => { const mine = (((Math.floor(b) % 2) + 2) % 2 === i) ? 0 : 1; f.y += 0.10 * m * mine * up; f.z += 0.05 * m * mine * up; }); for (const i of [0, 1]) { const s = i ? 1 : -1, k = Math.cos(b * Math.PI) * s; palmTo(boy, i, s * (boy.wide + 0.06), boy.torso * (0.50 + 0.16 * k), boy.front + 0.10 + 0.05 * k, [-s * 0.25, 0.75, 0.65], [-s * 0.6, 0, -0.5], { much: m, hold: 'fist' }); } boy.body.rotation.z += 0.09 * Math.sin(b * Math.PI) * m; boy.body.rotation.x -= 0.08 * m;
    if (calm > 0.02) this.play(t, [calm, calm]);
  }

  /** Both swing an arm the way his trunk goes; then the puff, and the little one's hair flies. */
  do_swing(step, t, b) {
    const [boy, girl] = this.both, K = this.king(), P0 = step.at.puffs, e = during(t, step.beat0 - 0.2, P0 - 0.7, 0.6), S = Math.sin(b * Math.PI / 2), L = Math.sin((b - 0.45) * Math.PI / 2), puff = nudge(t, P0, 1.1), laugh = during(t, P0 + 0.35, P0 + 3.0, 0.4), calm = after(t, P0 + 3.0, 0.6);
    look(girl, 'open', 'smile'); look(boy, 'open', 'smile'); const five = during(b, 6.05, 8.0, 0.75), { tip } = this.world.eyes(); this.trunk(GIRL, 1, S, L, e * (1 - five)); this.trunk(BOY, 0, S, L, e); if (five > 0) this.late.push(() => this.hand(GIRL, 1, [tip[0] - 0.02, tip[1] - 0.015, tip[2]], [0.55, 0.25, 0.75], [0.15, 1, 0.25], { much: five, hold: 'give', along: 0.55 })); for (const w of [0, 1]) this.looks[w].push([K, 0.45], ['child', 0.75 * during(t, 1.3 + w * 0.9, 3.4 + w * 0.7, 0.5)]); 
    this.puffed = puff; if (puff > 0) { boy.body.rotation.x -= 0.14 * puff; boy.head.rotation.x -= 0.10 * puff; for (const i of [0, 1]) palmTo(boy, i, (i ? 1 : -1) * (boy.wide + 0.17), boy.torso * 0.72, 0.10, [(i ? 1 : -1) * 0.7, 0.55, 0.3], [0, 0.1, 1], { much: during(t, P0, P0 + 0.9, 0.2), hold: 'open' }); } if (t > P0 - 0.05 && t < P0 + 0.45) look(boy, 'shut', 'oh');
    this.looks[BOY].push([K, puff]); this.looks[GIRL].push(['other', 0.9 * during(t, P0 + 0.1, P0 + 1.7, 0.3)], [K, during(t, P0 + 1.7, P0 + 3.2, 0.4)]);
    if (laugh > 0) { if (t > P0 + 0.45) this.laugh(BOY); this.laugh(GIRL); this.shake(BOY, t, laugh); this.shake(GIRL, t, laugh); this.clap(GIRL, t, during(t, P0 + 0.5, P0 + 2.4, 0.35)); this.jump(BOY, t, P0 + 1.75, 0.11, 0.42); this.jump(BOY, t, P0 + 2.45, 0.11, 0.42); for (const i of [0, 1]) this.hurrah(BOY, i, t, during(t, P0 + 1.05, P0 + 2.8, 0.3)); }
    if (calm > 0.02) this.play(t, [calm, calm]);
  }

  /** Her open hand goes from her heart ("my") round the outside to the house: never across her face. */
  showsHouse(girl, k, much) {
    if (much <= 0) return; const { wide, torso, front } = girl, a = clamp01(k * 2), c = clamp01(k * 2 - 1), via = (p, q, r) => p.map((v, i) => mix(mix(v, q[i], a), r[i], c));
    const at = via([0.045, torso * 0.68, front + 0.018], [wide + 0.10, torso * 0.56, front + 0.12], [wide + 0.27, torso * 0.86, 0.05]);
    palmTo(girl, 1, ...at, via([-0.9, 0.35, 0.1], [0.25, 0.15, 0.95], [0.90, 0.38, -0.10]), via([0.05, 0, -1], [-0.7, 0.6, 0.1], [-0.15, 0.55, 0.80]), { much, hold: k > 0.5 ? 'open' : 'flat' });
  }

  /** "My house": she shows it, takes the finger of his trunk in her hand and leads him; the little one runs ahead to the table. */
  do_home(step, t, b) {
    const [boy, girl] = this.both, K = this.king(), { house: H, tip } = this.world.eyes(), W = step.lines[0].words, T = step.at.takes, mine = during(t, W[0][0] - 0.2, W[1][0] + 0.05, 0.25), there = during(t, W[1][0] - 0.2, W[3][0] + 0.2, 0.3), hold = after(t, T - 0.35, 0.4), leads = after(b, 4.6, 1.5), calm = after(b, 13.5, 1.5);
    look(girl, 'open', 'smile'); look(boy, 'open', 'smile'); this.showsHouse(girl, after(t, W[1][0] - 0.25, 0.6), Math.max(mine, there));
    this.looks[GIRL].push(['child', mine], [K, during(t, W[3][0] - 0.1, T + 1.2, 0.35)], [H, 0.75 * leads * (1 - calm)], ['child', during(b, 9, 12, 1)]); if (t > T + 0.3) this.laugh(GIRL); if (b > 11) this.laugh(BOY); girl.hips.position.x += 0.012 * Math.sin(b * Math.PI / 2) * calm; girl.head.rotation.z += 0.05 * Math.sin(b * Math.PI / 2) * calm; wave(girl, 0, t, during(b, 15, 21, 0.9)); this.looks[GIRL].push(['child', during(b, 14, 22, 0.9)]);
    if (hold > 0) this.late.push(() => this.hand(GIRL, 1, [tip[0], tip[1] + 0.012, tip[2]], [0.75, 0.10, 0.30], [-0.05, 1, -0.15], { much: hold, hold: 'grab', along: 0.45 }));
    // He runs ahead behind the table and calls the king with both arms: come, come!
    const calls = after(b, 10.6, 0.9), wing = Math.sin((b - 10.6) * Math.PI); this.looks[BOY].push([K, 0.4 + 0.6 * calls], ['child', during(t, 0.4, 1.7, 0.4)], ['child', 0.9 * during(b, 15.5, 18.5, 1)]); this.clap(BOY, t, during(t, 0.5, 1.7, 0.3)); if (calls > 0) { for (const i of [0, 1]) { const s = i ? 1 : -1, k = 0.5 + 0.5 * wing; palmTo(boy, i, s * (boy.wide + 0.16 - 0.10 * k), boy.torso * (0.66 + 0.30 * k), boy.front + 0.22 - 0.12 * k, [-s * 0.15, 0.55 + 0.4 * k, 0.8 - 0.9 * k], [0, 0.8, -0.6], { much: calls * (1 - after(b, 19, 1.2)), hold: 'open' }); } this.jump(BOY, t, step.beat0 + 12 * step.beat, 0.10, 0.42); this.jump(BOY, t, step.beat0 + 14 * step.beat, 0.10, 0.42); }
  }
}
// How they look about, laugh, clap, wave and jump is the same as with the children of the hill.
for (const n of ['go', 'sway', 'leap', 'jump', 'gaze', 'show', 'laugh', 'shake', 'sing', 'hand', 'palmOf', 'hurrah', 'clap', 'point', 'hip', 'nudge', 'play', 'sec']) LaneKids.prototype[n] = Hill.prototype[n];
const { hand } = Hill.prototype; LaneKids.prototype.hand = function holding(w, i, at, f, n, how = {}) { this.busy[w][i] = Math.max(this.busy[w][i], how.much ?? 1); return hand.call(this, w, i, at, f, n, how); };
// And what they do with their guest, in steps 5 to 9.
Object.assign(LaneKids.prototype, Hosts);
