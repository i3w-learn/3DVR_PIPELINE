/**
 * The two guests of the feast (amrai.js): a girl of about six and her small brother, in their good clothes, side by side
 * on the bench. Their feet do not reach the ground and swing.
 *
 * What they are made of, how they look and laugh comes from sawan-kids.js and jadu-folk.js; here is how they sit, and what
 * they do on each word (`do_…`). They look nearly always at Bandar Mama: `world.face` says where his face is.
 */
import { finished } from './finish-kit.js';
import { net, skinAlong } from './jadu-face.js';
import { faceTo, glance, namaste, palmTo, toMouth } from './jadu-folk.js';
import { Kids, look as plainLook } from './sawan-kids.js';
import { lighter, plainShadow } from './bhedbaada-light.js';
import { boughAt } from './amrai-ped.js';
import { PEG } from './amrai-pegs.js';
import { after, BENCH, clamp01, during, FALL, G, mix, smooth, TABLE, TREE } from './amrai-jagah.js';

/** Their smiles are wide: the corners of the mouth go well up, and the brows are light. */
// Lids are well up: hanging half way they would look sly.
const look = (who, eyes, mouth, brow = mouth) => { plainLook(who, eyes, mouth, brow); const w = who.face.want, k = mouth === 'laugh' ? 1 : mouth === 'smile' ? 0.7 : 0; if (!k) return; w.up += 0.062 * k; w.out += 0.045 * k; w.cheek = 1; w.brow0 += 0.034 * k; w.brow1 += 0.030 * k; if (eyes === 'open') w.top += 0.03; if (mouth === 'laugh') { w.top += 0.018; w.bottom -= 0.035; } };
/** How big they are drawn. */
export const BIG = 1.02;
const FOLK = [
  { pieces: 0.62, leg: 0.322, torso: 0.312, head: 0.176, wide: 0.122, arm: 0.292, dress: 'tee', shoes: 'bare', hair: 'straight', skin: '#a5714f', locks: '#1a100a', top: '#4f9a8f', bottom: '#e8dcc2', trim: '#f4ead4', collar: '#f4ead4', seed: 4.1,
    face: { eye: 0.226, tall: 1.15, brow: 0.029, arch: 0.060, browTilt: 0.05, cheek: 0.105, jaw: 0.08, chin: 0.035, broad: 1.02, nose: 0.082, noseWide: 0.080, ear: 0.225, mouth: 0.235, lip: '#8e3f35', softLips: true } },
  { pieces: 0.62, leg: 0.392, torso: 0.400, head: 0.180, wide: 0.134, arm: 0.345, dress: 'frock', shoes: 'bare', hair: 'plaits', skin: '#ab7a5a', locks: '#24140e', top: '#9a6fb0', bottom: '#9a6fb0', trim: '#f6ead6', ribbon: '#f3e2a4', sash: '#f3e2a4', print: 'flowers', printed: 0.085, bangles: true, seed: 1.6,
    face: { broad: 0.94, jaw: 0.16, chin: 0.07, lash: 1, eye: 0.214, tall: 1.13, slant: 0.05, brow: 0.026, arch: 0.066, browTilt: 0.045, iris: 'eyeWarm', nose: 0.094, noseWide: 0.074, mouth: 0.245, lip: '#a93a44', cheek: 0.06, softLips: true } },
];
/** Where on the bench each sits (along it), and how far each is turned from it. */
const cb = Math.cos(BENCH.turn), sb = Math.sin(BENCH.turn), on = (x, z) => [BENCH.x + x * cb + z * sb, BENCH.z - x * sb + z * cb];
export const SEATS = [{ x: -0.195, z: 0.082, turn: 0.12 }, { x: 0.255, z: 0.040, turn: 0.02 }].map((s) => { const [x, z] = on(s.x, s.z); return { x, z, turn: BENCH.turn + s.turn }; });
const SEAT = G + BENCH.high + 0.004, P = new THREE.Vector3(), Q = new THREE.Vector3();

/** In this low light a wet eye that looks aside would turn all white: only its two small lights shine. */
function darkEyes(who) { for (const { geometry } of who.skinOf.meshes) { const m = geometry.getAttribute('made'); for (let i = 0; i < m.count; i += 1) if (Math.abs(m.getX(i) - 1) < 0.02 && Math.abs(m.getY(i) - 0.12) < 0.01) m.setY(i, 1); m.needsUpdate = true; } }
/** Where corners have been made one, the print of her frock ran back over the seam behind: those corners take their other place on the cloth again. */
function seam(who) {
  for (const set of who.skinOf.sets) {
    const p = set.out.getAttribute('position'), u = set.out.getAttribute('uv'), all = set.all, twin = (i, to) => { let best = i, near = 0.02 ** 2; for (let k = 0; k < p.count; k += 1) { if (Math.abs(u.getX(k) - to) > 0.01) continue; const d = (p.getX(k) - p.getX(i)) ** 2 + (p.getY(k) - p.getY(i)) ** 2 + (p.getZ(k) - p.getZ(i)) ** 2; if (d < near) { near = d; best = k; } } return best; };
    for (let t = 0; t < all.length; t += 3) { const us = [0, 1, 2].map((k) => u.getX(all[t + k])), most = Math.max(...us); if (most - Math.min(...us) < 2) continue; us.forEach((v, k) => { if (most - v > 2) all[t + k] = twin(all[t + k], Math.ceil(most - 0.001)); }); }
    set.last = '';
  } who.skinOf.sync();
}
/** The ridge of a lip drew a pale and a dark edge, like a moustache: its corners take the look of the cheek round them, and one soft colour. */
function softLips(who) {
  const lip = new THREE.Color(who.spec.face.lip), skin = new THREE.Color(who.spec.skin); lip.lerp(skin, 0.25); for (const { geometry: g } of who.skinOf.meshes) { const m = g.getAttribute('made'), n = g.getAttribute('normal'), c = g.getAttribute('color'), p = g.getAttribute('position'), v = new THREE.Vector3(), mid = who.tall - who.R * 1.89 + who.R * 0.93; let any = false;
    for (let i = 0; i < p.count; i += 1) { if (Math.abs(m.getX(i) - 1.2) > 0.02 || Math.abs(m.getY(i) - 0.34) > 0.02) continue; any = true; v.set(p.getX(i) * 0.9, (p.getY(i) - mid) * 0.35, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); const far = Math.hypot(c.getX(i) - skin.r, c.getY(i) - skin.g, c.getZ(i) - skin.b), own = far < 0.05 ? 0.35 : 1; c.setXYZ(i, mix(skin.r, lip.r, own), mix(skin.g, lip.g, own), mix(skin.b, lip.b, own)); }
    if (any) { n.needsUpdate = true; c.needsUpdate = true; } }
}
/** Hair that turns away from us caught the light strand by strand, as thin pale lines: there it is calm and dark. And a warm rim from the low sun, and light under the finger. */
const CALM = `  { float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); outgoingLight = mix(outgoingLight, min(outgoingLight, diffuseColor.rgb * mix(3.4, 1.75, smoothstep(0.35, 0.85, edge))), isHair); float lit0 = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.333)) / max(0.02, dot(diffuseColor.rgb, vec3(0.333))); outgoingLight += isSkin * (1.0 - isLip) * diffuseColor.rgb * vec3(0.66, 0.58, 0.50) * 0.62 * (1.0 - smoothstep(0.05, 0.8, lit0)); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.75, 0.45) * 0.30 * warmth; }
#include <opaque_fragment>`;
const softShade = () => THREE.ShaderChunk.lights_fragment_begin.replace(/getShadow\( directionalShadowMap\[ i \][^)]*\)/, (s) => `mix(0.5, 1.0, ${s})`);
const ofHead = (who, j) => { for (let o = j; o; o = o.parent) if (o === who.head) return true; return false; };

const ends = during;
/**
 * Her fringe: broad locks combed from the parting to one side, each lying half over the next, with full round ends in one
 * soft line over the brows. (Thin loose strands on a forehead look like cracks in it.)
 */
function softFringe(who) {
  const { R, spec } = who, f = who.face.f, parts = [], steps = 6, sides = 5, V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (let i = 0; i < 7; i += 1) {
    const k = i / 6, x = mix(-0.66, 0.62, k), y = 0.50 - 0.10 * Math.abs(k - 0.45), line = [[mix(-0.20, 0.12, k), 0.93, 0.28, 0.035], [mix(-0.44, 0.36, k), 0.78, 0.62, 0.080], [x - 0.02, y + 0.15, 0.86 - 0.3 * Math.abs(x), 0.075], [x - 0.09, y + 0.01, 0.86 - 0.32 * Math.abs(x - 0.06), 0.040]], frames = [];
    const curve = new THREE.CatmullRomCurve3(line.map(([a, b, c, up]) => { const l = Math.hypot(a, b, c); return V(...skinAlong(f, a / l, b / l, c / l, true)).multiplyScalar(1 + up); }));
    for (let n = 0; n <= steps; n += 1) { const t = n / steps, p = curve.getPoint(t), d = curve.getTangent(t), out = p.clone().normalize(), side = V(0, 0, 0).crossVectors(d, out).normalize(); out.crossVectors(side, d).normalize(); frames.push({ p, out, side, w: n === steps ? 0.30 : mix(0.6, 1, smooth(t / 0.4)) * (1 - 0.28 * smooth((t - 0.6) / 0.4)) }); }
    parts.push({ geometry: net(steps, sides, (n, j) => { const { p, out, side, w } = frames[n], a = (j / sides) * Math.PI * 2, c = Math.cos(a) * 0.185 * w, h = Math.sin(a) * 0.034 * Math.sqrt(w); return [(p.x + side.x * c + out.x * h) * R, (p.y + side.y * c + out.y * h) * R, (p.z + side.z * c + out.z * h) * R]; }, { ring: true, spread: [0.74 * R, curve.getLength() * R] }), color: spec.locks, shade: [0.86, 1.16], kind: 'hair' });
  }
  const m = finished(parts, { casts: false }); m.material = who.skinOf.meshes[0].material; who.skull.add(m); return m;
}

export class Guests extends Kids {
  constructor(set) {
    super(set, FOLK); { const [, her] = this.both, old = this.hair[1]; old.removeFromParent(); old.geometry.dispose(); this.hair[1] = softFringe(her); } for (const who of this.both) { who.even = true; darkEyes(who); softLips(who); plainShadow(who, 0.085); lighter(who, 0.0185, (j) => ofHead(who, j) && !who.plaits?.includes(j)); if (who.spec.dress === 'frock') seam(who); }
    this.warmth = this.both.map(() => ({ value: 0 })); this.stuff = []; this.both.forEach((who, w) => { const done = new Map(); for (const m of who.skinOf.meshes) { if (!done.has(m.material)) { const m0 = m.material, own = m0.clone(); own.onBeforeCompile = (s, r) => { m0.onBeforeCompile(s, r); s.uniforms.warmth = this.warmth[w]; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float warmth;').replace('#include <opaque_fragment>', CALM).replace('#include <lights_fragment_begin>', softShade()); }; own.customProgramCacheKey = () => `${m0.customProgramCacheKey()}-amrai`; done.set(m0, own); this.stuff.push(own); } m.material = done.get(m.material); } this.hair[w].material = who.skinOf.meshes[0].material; });
  }
  remove() { super.remove(); for (const m of this.stuff) m.dispose(); }

  place(w) { this.both[w].group.scale.setScalar(BIG); this.sit(w); }
  /** On the bench: the thighs lie on it, the feet hang and swing, each in its own time. */
  sit(w) {
    const who = this.both[w], a = SEATS[w], tall = who.leg * 0.985, c = this.clock, g = who.group, long = who.leg / 0.396, swing = [0, 1].map((i) => Math.sin(c * (w ? 2.1 : 3.0) + i * 2.7 + w) * (w ? 0.6 : 1)); if (w) this.knees = 0;
    g.position.set(a.x, SEAT + (0.098 - tall) * BIG, a.z); g.rotation.y = a.turn; who.body.rotation.x += 0.05; who.body.rotation.z += 0.012 * Math.sin(c * 0.9 + w * 2);
    who.feet.forEach((foot, i) => { foot.y = tall - who.ankle - 0.236 * long + 0.028 * Math.max(0, swing[i]); foot.z = 0.178 * long + 0.050 * swing[i]; foot.x = (i ? 1 : -1) * 0.008; foot.tip = 0.34 - 0.20 * swing[i]; });
    for (const i of [0, 1]) { const s = i ? 1 : -1, b = Math.sin(c * 1.3 + i * 2 + w); palmTo(who, i, s * (who.wide * 0.62), 0.045 + 0.002 * b, 0.155 * long, [-s * 0.12, -0.22, 1], [0, -1, -0.2], { much: 1, hold: 'flat' }); }
  }
  /** Where the eyes of one are in the room. */
  eyesOf(w, out) { const who = this.both[w]; who.head.updateWorldMatrix(true, false); return who.head.localToWorld(out.set(0, who.R * 0.93, 0)); }
  /** Whom they look at: 'mama', 'other', 'child', or a place of the set; the last one with weight wins. */
  gaze(w, list = [], head = 0.86) {
    this.hop(w); const who = this.both[w], at = this.eyesOf(w, Q), way = (x, y, z) => { const dx = x - at.x, dy = y - at.y, dz = z - at.z; return [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))]; }, set = this.set.position;
    const spot = (what) => { if (what === 'child') return [0, 1.24, 0.22]; if (what === 'other') { const o = this.eyesOf(1 - w, P); return [o.x, o.y, o.z + 0.2]; } const p = what === 'mama' ? this.world.face : what; return [p[0] + set.x, p[1] + set.y, p[2] + set.z]; };
    let [turn, up] = way(...spot('mama')); for (const [what, e] of list) { if (e <= 0) continue; const [a, b] = way(...spot(what)), k = smooth(e); turn = mix(turn, a, k); up = mix(up, b, k); }
    const put = (a) => [at.x + Math.sin(turn) * Math.cos(a) * 2, at.y + Math.sin(a) * 2, at.z + Math.cos(turn) * Math.cos(a) * 2]; faceTo(who, ...put(Math.max(-0.35, Math.min(0.5, up))), head, 0); who.head.rotation.x -= 0.9 * Math.max(0, who.body.rotation.x + who.hips.rotation.x - 0.05); this.show(w, 0.5); glance(who, ...put(up), 1); const f = who.face.want; f.gx = Math.max(-0.68, Math.min(0.68, f.gx)); f.gy = Math.max(-0.45, Math.min(0.6, f.gy)); // The iris never runs into the corner of the eye.
  }

  /** They sing with a smile. */
  sing(step, t) { super.sing(step, t); if ((step.notes ?? []).some(([a, b]) => t > a - 0.05 && t < b + 0.04)) for (const { face: { want: f } } of this.both) { f.up += 0.045; f.out += 0.02; f.cheek = 0.8; f.brow0 += 0.024; f.brow1 += 0.02; } }

  laugh(w, e = 1) { if (e > 0.35) look(this.both[w], 'open', 'laugh'); }

  /* ---- what hands can do ---- */
  /** Hands that meet at `first`, then every `each` seconds. */
  claps(w, t, e, first, each) { if (e <= 0) return; const who = this.both[w], k = (t - first) / each, off = Math.abs(k - Math.round(k)) * 2, gap = 0.012 + 0.12 * smooth(off * 1.25); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * gap, who.torso * 0.66, who.front + 0.17, [-s * 0.12, 1, 0.42], [-s, 0, 0.05], { much: e, hold: 'flat' }); } }
  /** Both arms flung up. */
  joy(w, e, big = 1) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1, high = (i === w ? 1 : 0.7) * big; palmTo(who, i, s * (who.wide + 0.13), who.torso * (0.80 + 0.36 * high), who.front + 0.03, [s * 0.35, 0.92, 0.1], [-s * 0.15, 0.05, 1], { much: e, hold: 'open' }); } who.body.position.y += 0.008 * e; }
  /** Hello! An open hand beside the shoulder that swings; it stays near, so it never goes before another face. */
  hi(w, i, t, e) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1, q = Math.sin(t * 8.5); palmTo(who, i, s * (who.wide + 0.105 + 0.022 * q), who.torso * 1.0, who.front + 0.10, [s * (0.16 + 0.34 * q), 1, 0.05], [-s * 0.1, 0.05, 1], { much: e, hold: 'open', along: 0.5 }); }
  /** One hand on the heart: oh, how funny. The face stays free. */
  heart(w, i, e) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * 0.012, who.torso * 0.70, who.front + 0.028, [-s, 0.42, 0.05], [0, 0, -1], { much: e, hold: 'flat', along: 0.5 }); }
  /** Hands folded into each other under the chin: how lovely. */
  fond(w, e) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.016, who.torso * 0.74, who.front + 0.105, [-s * 0.55, 0.80, 0.1], [-s, -0.2, -0.1], { much: e, hold: 'give' }); } who.head.rotation.z -= 0.07 * e; }
  /** One finger to a place of the set. */
  point(w, i, [x, y, z], e) { if (e <= 0) return; const who = this.both[w]; this.late.push(() => { const o = who.arms[i].shoulder.position, r = who.reach * 0.94; who.body.updateWorldMatrix(true, false); const p = who.body.worldToLocal(new THREE.Vector3(x + this.set.position.x, y + this.set.position.y, z + this.off)).sub(o).normalize(); palmTo(who, i, o.x + p.x * r, o.y + p.y * r, o.z + p.z * r, [p.x, p.y, p.z], [-0.5 * p.y, -1, -0.35], { much: e, hold: 'one', along: 0.5 }); }); }
  /** Both hands before the eyes, and away: peep! */
  peep(w, e) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * who.R * 0.40, who.torso + who.R * 1.12, who.R * 1.18, [-s * 0.25, 1, 0.05], [0, 0, -1], { much: e, hold: 'flat', along: 0.6 }); } who.head.rotation.x += 0.10 * e; }
  /** Round and round on the belly. */
  yum(w, i, t, e) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * 0.03 + 0.022 * Math.cos(t * 6), who.torso * 0.40 + 0.020 * Math.sin(t * 6), who.front + 0.018, [-s, 0.12, 0.05], [0, 0, -1], { much: e, hold: 'flat', along: 0.5 }); }

  /** Somebody touched one of them. The boy: a hop on the bench with both arms up; then peep. The girl claps and giggles; then she sends a kiss. */
  hop(w) {
    const q = this.world.touch?.(w ? 'girl' : 'boy', this.i, this.t); if (!q) return; const old = q.all.at(-2); if (old && q.s < 0.26) this.answer(w, old, 1 - smooth(q.s / 0.26)); this.answer(w, q, 1);
  }
  /** `much`: how far it is still there when another one has begun. */
  answer(w, { s, n }, much) {
    const during = (...a) => much * ends(...a), e = during(s, 0, 1.6, 0.18), who = this.both[w]; this.looks[w].push(['child', during(s, 0, 1.6, 0.15)]);
    if (!w && !n) { look(who, 'happy', 'laugh'); this.joy(w, e); who.hips.position.y += 0.038 * Math.abs(Math.sin((s * Math.PI) / 0.42)) * e; } else if (!w) { const hid = during(s, 0, 0.95, 0.2); this.peep(w, hid); look(who, 'happy', 'laugh'); this.joy(w, during(s, 0.85, 1.6, 0.2), 0.5); }
    else if (!n) { look(who, 'happy', 'laugh'); this.claps(w, s, e, 0.25, 0.32); this.shake(w, s, e); who.body.rotation.z -= 0.10 * Math.sin(s * 8) * e; } else { const k = during(s, 0, 0.66, 0.17), out = during(s, 0.5, 1.55, 0.2); look(who, 'happy', s < 0.6 ? 'smile' : 'laugh'); toMouth(who, 1, k); palmTo(who, 1, who.wide * 0.9, who.torso * 0.92, who.front + 0.24, [0.25, 0.45, 0.85], [0, 0.85, 0.5], { much: out, hold: 'open' }); who.head.rotation.z += 0.08 * e; }
  }

  /* ---- the acts ---- */

  /** Down came the whole monkey! They laugh, clap and wave to the child; and they see the pajama too: there, there! */
  do_hello(step, t) {
    const N = this.world.sec(step.at.name), [him, her] = this.both, down = FALL;
    for (const w of [0, 1]) { const oh = during(t, down + 0.05 + 0.1 * w, down + 0.75, 0.15); this.claps(w, t, during(t, down + 0.8 + 0.1 * w, down + 2.0, 0.25), down + 1.0 + 0.07 * w, w ? 0.34 : 0.29); if (oh > 0.4) look(this.both[w], 'wide', 'oh'); else if (t > down) this.laugh(w); else look(this.both[w], 'open', 'smile'); this.hi(w, w, t * (w ? 0.93 : 1.04) + w, during(t, Math.max(down + 2.0, N - 0.6) + 0.2 * w, N + 1.5 + 0.3 * w, 0.35)); this.looks[w].push(['child', during(t, Math.max(down + 2.0, N - 0.6) + 0.2 * w, N + 1.5, 0.3)]); }
    // The boy has seen it as well and points with him; the girl folds her hands: how fine!
    const peg = boughAt(PEG, 1, new THREE.Vector3()), there = [peg.x, peg.y - 0.45, peg.z + 0.1], sees = during(t, N + 2.3, N + 4.6, 0.3); this.point(0, 0, there, sees); this.looks[0].push([there, during(t, N + 2.2, N + 3.6, 0.25)]); this.looks[1].push([there, during(t, N + 2.4, N + 3.9, 0.25)]); if (t > N + 2.2 && t < N + 3.0) for (const w of [0, 1]) look(this.both[w], 'wide', 'smile'); this.fond(1, during(t, N + 2.7, N + 4.9, 0.3)); this.shake(0, t, during(t, N + 3.3, N + 4.6, 0.3)); this.shake(1, t, during(t, N + 3.3, N + 4.8, 0.3)); this.hi(0, 0, t, during(t, N + 6.2, step.length + 9, 0.5)); this.looks[0].push(['child', during(t, N + 6.2, step.length + 9, 0.5)]); this.looks[1].push(['other', during(t, N + 5.0, N + 6.4, 0.3)]); void him; void her;
  }
  /** Heads go with the flag; hands up as he jumps; they clap for the bow. */
  do_pajama(step, t) {
    const [, , c, d] = step.lines[0].words.map((x) => x[0]), end = step.lines[0].to, [him, her] = this.both, sway = during(t, 0.5, c - 0.2, 0.2) * Math.sin((t - 0.62) * Math.PI * 2.5); him.head.rotation.z += 0.10 * sway; her.head.rotation.z += 0.08 * sway;
    this.joy(0, during(t, c, c + 0.85, 0.2)); this.joy(1, during(t, c + 0.12, c + 0.8, 0.2), 0.6); for (const w of [0, 1]) { this.claps(w, t, during(t, end - 0.05 + 0.1 * w, end + 1.6 + 0.2 * w, 0.25), end + 0.12, step.beat); if (t > c - 0.1) this.laugh(w); else look(this.both[w], 'wide', 'smile'); }
    void d; const M = step.means[this.world.lang], m = M ? M[0] + 0.5 * (M[1] - M[0]) : 5.6; this.fond(1, during(t, m - 0.1, m + 1.5, 0.25)); this.shake(1, t, during(t, m, m + 1.5, 0.3)); this.joy(0, during(t, m, m + 0.9, 0.2), 0.7); him.hips.position.y += 0.05 * Math.abs(Math.sin((t - m) * 7.5)) * during(t, m, m + 0.85, 0.12);
    this.rest(t, Math.max(m + 1.7, step.lines[0].to + 2.2), step);
  }
  /** They wave to him as he comes; they greet with folded hands; and the boy rubs his belly too. */
  do_dawat(step, t) {
    const [a, , c] = step.lines[0].words.map((x) => x[0]), M = step.means[this.world.lang], [him, her] = this.both, bowl = [TABLE.x, G + TABLE.high + 0.12, TABLE.z]; this.joy(0, during(t, a + 0.05, a + 0.85, 0.16), 0.9); this.fond(1, during(t, a + 0.10, a + 0.95, 0.2)); this.hi(1, 1, t * 0.93 + 1, during(t, a + 0.85, c, 0.2)); for (const w of [0, 1]) this.looks[w].push([bowl, during(t, a - 0.1, a + 0.8, 0.15)]); namaste(him, during(t, c + 0.15, c + 1.6, 0.3)); namaste(her, during(t, c + 0.05, c + 1.7, 0.3)); for (const w of [0, 1]) if (t > a - 0.1 && t < a + 0.5) look(this.both[w], 'wide', 'oh'); else if (t < c + 0.1 || t > c + 1.5) this.laugh(w); else look(this.both[w], 'open', 'smile');
    const y0 = M ? M[0] : 4.8, y1 = (M ? M[1] : 6.4) + 0.4; this.looks[0].push([bowl, during(t, y0 - 0.7, y1, 0.3)]); this.looks[1].push([bowl, during(t, y0 - 0.4, y1 - 0.5, 0.3)]); this.yum(0, 1, t, during(t, y0, y1, 0.3)); this.fond(1, during(t, y0 - 0.3, y1 - 0.2, 0.35)); if (t > y0 && t < y1 - 0.2) look(him, 'happy', 'smile'); this.rest(t, y1 + 0.2, step);
  }
  /** Where is he? They giggle; the boy hides his eyes as the cap does; and they clap one for each shoe. */
  do_kurta(step, t) {
    const [a, b, c, d] = step.lines[0].words.map((x) => x[0]), end = step.lines[0].to, [him, her] = this.both, lost = during(t, a, b, 0.18); void him; if (lost > 0.4) for (const w of [0, 1]) look(this.both[w], 'wide', 'oh'); else for (const w of [0, 1]) this.laugh(w); this.heart(1, 0, during(t, b + 0.15, c, 0.25)); this.joy(0, during(t, b - 0.02, c - 0.2, 0.18), 0.8); this.peep(0, during(t, c + 0.02, c + 0.62, 0.16)); this.fond(1, during(t, c + 0.02, d - 0.15, 0.2));
    for (const w of [0, 1]) this.claps(w, t, during(t, d - 0.2 + 0.05 * w, end + 0.6, 0.18), d, 0.38); const same = during(t, 5.0, 6.2, 0.25); for (const w of [0, 1]) { const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.05), who.torso * (0.80 + 0.10 * Math.sin(t * 13 + i * 3 + w)), who.front + 0.15, [s * 0.1, 0.4, 0.8], [0, -0.8, 0.5], { much: same, hold: 'give' }); } this.shake(w, t, during(t, 5.0, 7.0, 0.3)); }
    this.joy(0, during(t, 6.1, 7.0, 0.2), 0.9); this.claps(1, t, during(t, 6.1, 7.4, 0.2), 6.25, 0.34); this.rest(t, 7.6, step);
  }
  /** While the child has its turn: calm, never stiff. They look at it, at each other, at him; the boy leans to his sister. */
  rest(t, from, step) {
    if (t < from) return; const q = t - from, [him, her] = this.both, k = after(t, from, 0.5), turn = (a, b) => during(q % 9.6, a, b, 0.4) * k; this.looks[0].push(['child', turn(0.4, 2.6)], ['other', turn(4.2, 5.4)], ['child', turn(6.6, 8.6)]); this.looks[1].push(['child', turn(1.2, 3.4)], ['other', turn(4.5, 5.8)], ['child', turn(7.2, 9.2)]); him.body.rotation.z += 0.06 * turn(4.0, 5.8); this.hi(0, 0, t, 0.9 * turn(6.7, 8.2)); void step; for (const w of [0, 1]) look(this.both[w], 'open', turn(4.2, 6.0) > 0.4 ? 'laugh' : 'smile'); her.head.rotation.z -= 0.05 * turn(1.2, 3.4);
  }
  do_wait(step, t) { this.rest(t, -1, step); }
}
void clamp01;
