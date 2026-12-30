/**
 * The two children on the steps of the pond (jalrani.js): the boy and the girl of
 * the other sung lessons in other clothes, barefoot, the feet in the water.
 *
 * What they are made of and how they sit, look and laugh comes from sawan-kids.js
 * and jadu-folk.js; here is where they sit, how they come down the steps, how they
 * lean over the water, and what they do on each word (`do_…`). What they look at is
 * nearly always the queen: `world.she(i, t)` says where she is.
 */
import { faceTo, glance, namaste, onChest, palmAt, palmTo, stride, wave } from './jadu-folk.js';
import { Kids, look } from './sawan-kids.js';
import { lighter, plainShadow } from './bhedbaada-light.js';
import { HELD, LOW, NEAR } from './jalrani-queen.js';
import { GHAT, LEVEL, clamp, clamp01, mix, smooth, after, during, wetted } from './jalrani-stuff.js';

/** How big they are drawn: close to the water their faces must be read. */
export const BIG = 1.22;
const FOLK = [
  { pieces: 0.76, leg: 0.4, torso: 0.36, head: 0.224, wide: 0.131, arm: 0.42, dress: 'tee', shoes: 'bare', hair: 'straight', print: 'stripes', printed: 0.12, skin: '#b5784f', locks: '#1c110b', top: '#d63a2c', bottom: '#2b4f8f', trim: '#fff3e2', collar: '#fff3e2', seed: 2.3,
    face: { eye: 0.216, tall: 1.13, brow: 0.031, arch: 0.056, browTilt: 0.05, cheek: 0.085, jaw: 0.1, chin: 0.05, broad: 0.985, nose: 0.09, noseWide: 0.082, ear: 0.225, mouth: 0.215, lip: '#b0604f', softLips: true } },
  { pieces: 0.76, leg: 0.396, torso: 0.418, head: 0.226, wide: 0.137, arm: 0.362, dress: 'frock', shoes: 'bare', hair: 'plaits', skin: '#b27a54', locks: '#2a1710', top: '#7d3fb0', bottom: '#7d3fb0', trim: '#fff3e2', ribbon: '#ffc832', sash: '#ffc832', print: 'flowers', printed: 0.085, bangles: true, seed: 0.9,
    face: { broad: 0.94, jaw: 0.16, chin: 0.07, lash: 1, eye: 0.21, tall: 1.12, slant: 0.05, brow: 0.026, arch: 0.066, browTilt: 0.045, iris: 'eyeWarm', nose: 0.096, noseWide: 0.074, mouth: 0.225, lip: '#c9605a', cheek: 0.06, softLips: true } },
];
/** Where each sits, on the edge of the step that lies just over the water. */
export const SEATS = [{ x: 0.76, z: -1.985, turn: -0.2 }, { x: 1.6, z: -1.99, turn: -0.34 }], SEAT = GHAT.steps[2][1];
/** How high the steps are at a depth of the set. */
export const stairs = (z) => { let y = LEVEL - 0.9; for (const [front, top] of GHAT.steps) if (z < front - 0.02) y = top; return y; };
const ramp = (z) => { const a = -3.5, b = -1.95; return mix(GHAT.steps[5][1], SEAT, clamp01((z - a) / (b - a))); };
const P = new THREE.Vector3(), Q = new THREE.Vector3(), TURN = new THREE.Quaternion();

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
/** A lip in this strong light: the light of its ridge drew a pale and a dark edge, like a moustache. Its corners take the look of the cheek round them, and one soft colour. */
function softLips(who) {
  const lip = new THREE.Color(who.spec.face.lip), skin = new THREE.Color(who.spec.skin); lip.lerp(skin, 0.25); for (const { geometry: g } of who.skinOf.meshes) { const m = g.getAttribute('made'), n = g.getAttribute('normal'), c = g.getAttribute('color'), p = g.getAttribute('position'), v = new THREE.Vector3(), mid = who.tall - who.R * 1.89 + who.R * 0.93; let any = false;
    for (let i = 0; i < p.count; i += 1) { if (Math.abs(m.getX(i) - 1.2) > 0.02 || Math.abs(m.getY(i) - 0.34) > 0.02) continue; any = true; v.set(p.getX(i) * 0.9, (p.getY(i) - mid) * 0.35, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); const far = Math.hypot(c.getX(i) - skin.r, c.getY(i) - skin.g, c.getZ(i) - skin.b), own = far < 0.05 ? 0.35 : 1; c.setXYZ(i, mix(skin.r, lip.r, own), mix(skin.g, lip.g, own), mix(skin.b, lip.b, own)); }
    if (any) { n.needsUpdate = true; c.needsUpdate = true; } }
}
/** Hair that turns away from us caught the sun strand by strand, as thin pale lines: there it is calm and dark. */
/** The shadow of a hand on a dress is a soft shade and not a stain. */
const softShade = () => THREE.ShaderChunk.lights_fragment_begin.replace(/getShadow\( directionalShadowMap\[ i \][^)]*\)/, (s) => `mix(0.5, 1.0, ${s})`);
const CALM_HAIR = '  { float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); outgoingLight = mix(outgoingLight, min(outgoingLight, diffuseColor.rgb * mix(3.4, 1.75, smoothstep(0.35, 0.85, edge))), isHair); }\n#include <opaque_fragment>';
const ofHead = (who, j) => { for (let o = j; o; o = o.parent) if (o === who.head) return true; return false; };

export class PondKids extends Kids {
  constructor(set) {
    super(set, FOLK); for (const who of this.both) { who.even = true; darkEyes(who); softLips(who); plainShadow(who, 0.085); lighter(who, 0.0175, (j) => ofHead(who, j) && !who.plaits?.includes(j)); if (who.spec.dress === 'frock') seam(who); }
    // The water lies over their legs too.
    const done = new Map(); for (const who of this.both) for (const m of who.skinOf.meshes) { if (!done.has(m.material)) { const m0 = m.material, own = m0.clone(); own.onBeforeCompile = (s, r) => { m0.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', CALM_HAIR).replace('#include <lights_fragment_begin>', softShade()); }; own.customProgramCacheKey = m.material.customProgramCacheKey; done.set(m.material, wetted(own, 'kid')); } m.material = done.get(m.material); }
    this.hair.forEach((m, w) => { m.material = this.both[w].skinOf.meshes[0].material; }); this.stuff = [...done.values()]; this.kicks = [];
  }
  remove() { super.remove(); for (const m of this.stuff) m.dispose(); }
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; }

  where(step, t) {
    if (step.act === 'hello') return SEATS.map((s, w) => ({ comes: [[2.5, -3.75], [2.95, -3.95]][w], from: 0.12 * w - 0.35, sits: 1.42 + 0.16 * w }));
    return [{}, {}];
  }

  /** Down the steps in quick small leaps from stair to stair, then down on the edge; or sitting there already. */
  place(w, p, t) {
    const who = this.both[w], g = who.group, s = SEATS[w]; g.scale.setScalar(BIG); if (!p.comes) { this.sit(w, 1, t); return; }
    const [x0, z0] = p.comes, long = p.sits - p.from, k = clamp01((t - p.from) / long), e = k < 1 ? k * k * (1.35 - 0.35 * k) * 0.35 + k * 0.65 : 1, x = mix(x0, s.x, smooth(e) * 0.6 + e * 0.4), z = mix(z0, -2.18, e), way = Math.atan2(s.x - x0, -2.18 - z0), far = Math.hypot(s.x - x0, z0 + 2.18) / BIG, down = after(t, p.sits - 0.12, 0.42); g.position.set(x, ramp(z), z); g.rotation.y = mix(way * 0.75, s.turn, smooth((k - 0.7) / 0.3));
    const d = way - g.rotation.y, much = 1 - after(t, p.sits - 0.42, 0.42); if (k < 1 && much > 0) { stride(who, far * e, far, Math.sin(d), Math.cos(d), w); who.body.rotation.x += 0.1; who.hips.position.y += 0.03 * Math.abs(Math.sin(e * far / 0.22 * Math.PI)); for (const arm of who.arms) { arm.elbow.rotation.x -= 0.6 * much; arm.shoulder.rotation.z += arm.s * 0.35 * much; } }
    // Each foot is on its own stair.
    who.feet.forEach((f) => { const c = Math.cos(g.rotation.y), q = Math.sin(g.rotation.y), zz = g.position.z + (-q * f.x + c * f.z) * BIG; f.y += clamp((stairs(zz) - g.position.y) / BIG, -0.12, 0.14); }); if (down > 0) this.sit(w, down, t);
  }

  /** On the edge of the step, the thighs sloping down, the feet in the water: they swing, each in its own time; `kick` beats them. */
  sit(w, e = 1, t = 0) {
    const who = this.both[w], a = SEATS[w], tall = who.leg * 0.985, c = this.clock, g = who.group, half = Math.sin(Math.PI * e), kick = this.kick(w, t), swing = [0, 1].map((i) => mix(Math.sin(c * (w ? 2.3 : 2.9) + i * 2.7 + w) * 0.7, Math.sin(c * (w ? 11.5 : 12.7) + i * Math.PI), kick));
    g.position.set(mix(g.position.x, a.x, e), mix(g.position.y, SEAT + (0.112 - tall) * BIG, e) + 0.05 * half, mix(g.position.z, a.z, e)); g.rotation.y = mix(g.rotation.y, a.turn, e); who.body.rotation.x += 0.07 * e + 0.2 * half;
    who.feet.forEach((foot, i) => { const to = { y: tall - who.ankle - 0.262 + 0.03 * Math.max(0, swing[i]) + 0.075 * kick * Math.max(0, swing[i]), z: 0.165 + 0.055 * swing[i] + 0.04 * kick, x: (i ? 1 : -1) * 0.012, tip: 0.42 - 0.2 * swing[i] }; for (const n of ['x', 'y', 'z', 'tip']) foot[n] = mix(foot[n], to[n], e); });
    for (const i of [0, 1]) { const s = i ? 1 : -1, b = Math.sin(c * 1.3 + i * 2 + w); palmTo(who, i, s * (who.wide + 0.085), -0.075 + 0.0 * b, 0.02, [s * 0.35, -0.1, 1], [0, -1, -0.1], { much: e, hold: 'flat' }); }
  }
  /** How hard they beat the water with their feet now (0 to 1): an act says when. */
  kick(w, t) { let k = 0; for (const [n, from, to] of this.kicks) if (n === w || n === 2) k = Math.max(k, during(t, from, to, 0.25)); return k; }
  /** Where a foot is, in the set. */
  footAt(w, i, out) { const f = this.both[w].legs[i].userData.foot; f.updateWorldMatrix(true, false); return out.setFromMatrixPosition(f.matrixWorld).sub(this.set.position); }

  /** Who is frightened or sorry does not sing on with a smile. */
  sing(step, t) { if (!this.mute) super.sing(step, t); }
  raw(plan, i, t) { this.mute = false; this.pours = null; this.kicks = this.kicksOf(plan.steps[i], t); super.raw(plan, i, t); }
  kicksOf(step, t) {
    const list = step.act === 'hello' ? [[0, 1.75, 2.9], [1, 1.95, 3.1]] : []; for (const [w, who] of ['boy', 'girl'].entries()) { const q = this.world.touch?.(who, t, step); if (q?.kind === 'hops') list.push([w, q.at, q.at + 1.5]); }
    if (step.act === 'together') { const D = step.at.music[1]; list.push([2, D[0] - 0.1, D[1] - 0.2], [2, step.at.chord, step.at.chord + 1.6]); for (const l of step.lines) if (l.act === 'water') list.push([2, l.key + 0.6, l.to + 0.35]); } if (step.act === 'bye') { const u = this.world.marks(this.at7 ?? 7).leap; list.push([2, u + 0.9, u + 2.2]); } return list;
  }

  /** Lean over the water: `e` how far, `aside` to which side. */
  lean(w, e, aside = 0) { if (e <= 0) return; const who = this.both[w], k = smooth(e) * Math.max(1, e); who.hips.rotation.x += 0.16 * k; who.body.rotation.x += 0.42 * k; who.body.rotation.z -= 0.16 * aside * k; who.body.rotation.y += 0.2 * aside * k; who.hips.position.z += 0.03 * k; }
  /** Far down to the water at the side of him, a hand on the stone behind. */
  reach(w, e) { if (e <= 0) return; const who = this.both[w], k = smooth(e); who.hips.rotation.x += 0.24 * k; who.hips.position.z += 0.1 * k; who.hips.position.y -= 0.02 * k; who.body.rotation.x += 0.68 * k; who.body.rotation.z += 0.42 * k; who.body.rotation.y -= 0.34 * k; who.head.rotation.z -= 0.3 * k; }
  /** A direction of the room as the leaning body of one counts it. */
  toBody(w, [x, y, z]) { const { body } = this.both[w]; body.updateWorldMatrix(true, false); const v = P.set(x, y, z).applyQuaternion(body.getWorldQuaternion(TURN).invert()); return [v.x, v.y, v.z]; }

  /** Whom they look at: 'she', 'other', 'child' or a place of the set; the last one with weight wins. The head goes part of the way and the eyes the rest. */
  gaze(w, list = [], head = 0.8) {
    this.hop(w, this.t);
    const who = this.both[w], at = this.eyesOf(w, Q), way = (x, y, z) => { const dx = x - at.x, dy = y - at.y, dz = z - at.z; return [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))]; }, set = this.set.position, she = this.world.she(this.i, this.t);
    const spot = (what) => { if (what === 'she') return [she.x + set.x, she.y + 0.05 + set.y, she.z + set.z]; if (what === 'child') return [0, 1.24, 0.22]; if (what === 'other') { const o = this.eyesOf(1 - w, P); return [o.x, o.y, o.z + 0.2]; } return [what[0] + set.x, what[1] + set.y, what[2] + set.z]; };
    let [turn, up] = way(...spot('she')); for (const [what, e] of list) { if (e <= 0) continue; const [a, b] = way(...spot(what)), k = clamp01(e); turn = mix(turn, a, k); up = mix(up, b, k); }
    const put = (a) => [at.x + Math.sin(turn) * Math.cos(a) * 2, at.y + Math.sin(a) * 2, at.z + Math.cos(turn) * Math.cos(a) * 2]; faceTo(who, ...put(clamp(up, -0.42, 0.5)), head, 0); who.head.rotation.x -= 0.9 * Math.max(0, who.body.rotation.x + who.hips.rotation.x - 0.07); this.show(w, 0.5); glance(who, ...put(up), 1);
  }
  /** Where the eyes of one are in the room. */
  eyesOf(w, out) { const who = this.both[w]; who.head.updateWorldMatrix(true, false); return who.head.localToWorld(out.set(0, who.R * 0.93, 0)); }

  /* ---- the acts ---- */

  /** They come running, sit down with a splash, wave to you; then something golden moves in the lotus: they bend down to see. */
  do_hello(step, t) {
    const N = this.sec(step.at.name), [him, her] = this.both, hi = [during(t, 2.35, Math.max(3.5, N - 0.3), 0.35), during(t, 2.6, Math.max(3.7, N), 0.35)], sees = after(t, N + 0.3, 0.6), greets = during(t, N + 3.0, N + 5.4, 0.45);
    for (const w of [0, 1]) { this.looks[w].push(['child', Math.max(1 - after(t, 0.9, 0.3), hi[w])], ['child', during(t, N + 2.0 + 0.3 * w, N + 2.9 + 0.3 * w, 0.3)]); wave(this.both[w], w ? 1 : 0, t * (w ? 0.94 : 1) + w, hi[w]); this.lean(w, (w ? 0.62 : 0.8) * sees * (1 - 0.6 * greets), -0.4); }
    if (t < 3.4) { this.laugh(0); this.laugh(1); } else { if (t > N + 0.2 && t < N + 1.3) { look(him, 'wide', 'oh'); if (t > N + 0.45) look(her, 'wide', 'oh'); } if (t > N + 1.3) { this.laugh(0); this.laugh(1); } }
    wave(him, 0, t, greets * 0.9); wave(her, 1, t * 0.92 + 1, greets * 0.9);
  }
  /** She is named: he shows her. The crown comes: oh! Then they bow to her with folded hands, and clap for her. */
  do_queen(step, t) {
    const m = this.world.marks(this.i), [him, her] = this.both, W = step.lines[0].words, she = this.world.she(this.i, t), oh = during(t, m.crown - 0.75, m.crown + 0.75, 0.3), bows = during(t, m.crown + 1.0, m.crown + 2.5, 0.42), claps = during(t, m.proud - 0.1, m.proud + 4.2, 0.4);
    this.point(0, 0, [she.x, she.y + 0.12, she.z], during(t, W[0][0] - 0.3, W[2][0] + 0.1, 0.32)); this.lean(0, 0.45 * during(t, 0, m.crown - 0.1, 0.4), -0.5); this.lean(1, 0.4 * during(t, 0.2, m.crown, 0.4), -0.4);
    for (const w of [0, 1]) { if (w) this.oh(w, oh); else this.joy(w, during(t, m.crown - 0.2, m.crown + 0.95, 0.3), 0.7); if (oh > 0.5) look(this.both[w], 'wide', 'laugh'); namaste(this.both[w], bows, bows * 0.8); this.claps(w, t, claps, m.proud + (w ? 0.42 : 0), 0.84); if (t > m.crown + 0.7 && bows < 0.5) this.laugh(w); }
    this.looks[0].push(['child', during(t, m.proud + 2.6, m.proud + 3.8, 0.35)]); this.looks[1].push(['child', during(t, m.proud + 3.0, m.proud + 4.2, 0.35)]);
    this.cheer(t, m.W); // She comes close to the child: they lean over the water to see it.
    const near = during(t, m.near + 1.2, step.length + 9, 0.6); this.lean(0, 0.5 * near, -0.4); this.lean(1, 0.36 * near, -0.3);
  }
  /** On "paani" she lets water run out of her hands. Then the queen leaps: they follow her with their eyes, the splash hits them, and they shriek with joy. */
  do_water(step, t) {
    const m = this.world.marks(this.i), [him, her] = this.both, scoop = during(t, m.word - 1.5, m.word + 1.7, 0.42), up = after(t, m.word - 0.55, 0.5); if (scoop > 0) {
      this.lean(1, 1.0 * scoop * (1 - 0.6 * up)); const y = mix(LEVEL - 0.03, LEVEL + 0.42, up), x = SEATS[1].x - 0.12, z = -1.58; for (const i of [0, 1]) { const s = i ? 1 : -1; this.late.push(() => palmAt(her, i, x + s * 0.045 + this.set.position.x, y + this.set.position.y, z + this.off, this.toBody(1, [-s * 0.6, -0.05, 0.75]), this.toBody(1, [-s * 0.3, 1, 0.05]), { much: scoop, hold: 'give', along: 0.6 })); } this.pours = { x, y, z, much: during(t, m.word - 0.45, m.word + 1.5, 0.25) }; this.looks[1].push([[x, y + 0.05, z], during(t, m.word - 1.3, m.word + 0.9, 0.3)]);
    }
    this.lean(0, 0.5 * during(t, 0.2, m.up - 1.2, 0.5), -0.4); { const e = during(t, m.word - 0.45, m.word + 1.75, 0.3); this.lean(0, 0.75 * e, -0.45); this.pats(0, 0, [0.27, -1.5], t, e, m.word, 0.42); }
    this.cheer(t, m.W, 1.2); for (const [n, u] of [m.up, m.again].entries()) {
      if (u === Infinity) continue; const air = during(t, u - 0.1, u + 1.05, 0.22), hit = u + 1.16, wet = during(t, hit, hit + 0.85, 0.12), merry = during(t, hit + 0.5, hit + 3.6, 0.35);
      for (const w of [0, 1]) { const who = this.both[w], late = 0.07 * w; if (air > 0.4) look(who, 'wide', 'laugh'); who.body.rotation.x -= 0.1 * air; if (w) this.oh(w, during(t, u - 0.05 + late, hit + 0.75 + late, 0.22)); else { this.joy(0, during(t, u - 0.15, hit + 0.16, 0.34)); this.shield(0, during(t, hit - 0.16, hit + 1.05, 0.3)); } who.body.rotation.x -= 0.14 * wet; who.body.rotation.z -= (w ? 0.1 : 0.06) * wet; if (wet > 0.35) look(who, 'shut', 'laugh'); else if (t > hit + 0.7 && t < hit + 4.2) this.laugh(w); this.shake(w, t, merry); }
      // Wet through: he shakes the water out of his hair, she wipes her cheek; then they look at each other and at you.
      him.head.rotation.y += 0.42 * Math.sin((t - hit) * 15) * during(t, hit + 0.9, hit + 1.75, 0.22); this.looks[0].push(['other', during(t, hit + 1.7, hit + 2.7, 0.25)], ['child', during(t, hit + 2.8, hit + 4.0, 0.3)]); this.looks[1].push(['other', during(t, hit + 1.2, hit + 2.5, 0.25)], ['child', during(t, hit + 2.6, hit + 3.6, 0.3)]); this.claps(n ? 0 : 1, t, during(t, hit + 2.2, hit + 4.4, 0.35), hit, 0.42);
    }
  }
  /** His hand goes down into the water to touch her: she is frightened! He pulls it back, is sorry, holds his ears; she comes out again. */
  do_fear(step, t) {
    const m = this.world.marks(this.i), [him, her] = this.both, f = m.fear, down = during(t, m.hand - 0.1, f + 0.62, 0.45), near = after(t, m.near - 0.1, f - m.near), she = this.world.she(this.i, t), tip = [mix(0.4, 0.19, near), mix(LEVEL + 0.12, LEVEL - 0.2, smooth(near * 1.4)), -1.45]; this.reach(0, down);
    if (down > 0) this.late.push(() => { palmAt(him, 0, tip[0] + this.set.position.x, tip[1] + this.set.position.y, tip[2] + this.off, this.toBody(0, [-0.5, -0.85, 0.12]), this.toBody(0, [-0.75, 0.4, -0.5]), { much: down, hold: 'one', along: 1.15 }); });
    if (t > m.near && t < f) look(him, 'open', 'soft'); this.lean(1, 0.5 * during(t, 0.2, f + 0.3, 0.45), -0.4);
    // "Dar!": both start.
    const W = m.W; this.mute = t > f - 0.04 && t < Math.min(W, 99);
    const start = during(t, f, f + 1.5, 0.12); him.body.rotation.x -= 0.16 * start; this.oh(1, during(t, f + 0.05, f + 1.7, 0.2)); if (t > f && t < f + 1.7) { look(her, 'wide', 'gasp'); look(him, 'wide', 'gasp'); }
    const sorry = during(t, m.sorry - 0.5, m.comes + 1.2, 0.5); for (const i of [0, 1]) { const s = i ? 1 : -1; if (sorry > 0) palmTo(him, i, s * him.R * 0.93, him.torso + him.R * 0.72, 0.03, [-s * 0.12, 1, -0.05], [-s, 0.1, 0.1], { much: sorry, hold: 'sweet', along: 0.85 }); } him.head.rotation.x += 0.1 * sorry; him.head.rotation.z += 0.09 * Math.sin(t * 2.1) * sorry; if (t >= f + 1.7 && t < W + 0.5) { look(him, 'open', 'sad', 'sad'); look(her, 'open', 'worry', 'worry'); }
    // She lays a hand on his shoulder and calls the queen softly.
    const calls = during(t, m.sorry + 0.5, m.comes + 1.2, 0.45); this.lean(1, 0.45 * calls, -0.4); palmTo(her, 0, -her.wide - 0.16, her.torso * 0.62, 0.27, [-0.5, 0.05, 1], [0, 1, 0], { much: calls, hold: 'give' }); if (calls > 0) { const c = 0.5 + 0.5 * Math.sin(t * 5.2); her.arms[0].digits.forEach(({ root }, n) => { if (n < 4) root.rotation.x -= 0.7 * c * calls; }); }
    this.looks[0].push([[0.42, LEVEL - 0.05, -1.5], during(t, m.hand - 0.1, f - 0.4, 0.3) * 0.5]); this.looks[1].push(['other', during(t, f + 1.6, f + 2.8, 0.25)]);
    // She sits behind the stone and trembles; they bend down to her and are sorry, until the child has said what she feels. Then he strokes the water, very softly; she comes, and all breathe again.
    { const cares = during(t, m.comes + 0.8, W + 0.9, 0.7), e = after(t, W + 0.7, 0.7); this.lean(0, 0.42 * cares, -0.5); this.lean(1, 0.5 * cares, -0.5); onChest(her, 1, during(t, m.comes + 1.4, W + 1.2, 0.5)); for (const w of [0, 1]) this.looks[w].push(['child', during((t - m.comes - 3.0 - 0.8 * w) % 6, 0, 1.6, 0.35) * (t > m.comes + 3 && t < W ? 1 : 0)], ['child', during(t, W + 0.05, W + 1.0, 0.25)]); if (t > W + 0.5) for (const w of [0, 1]) t > W + 1.7 ? this.laugh(w) : look(this.both[w], 'open', 'soft'); this.lean(0, 0.7 * e, -0.4); this.lays(0, 0, [0.34 + 0.09 * Math.sin((t - W) * 2.4), -1.5], e, t); this.claps(1, t, during(t, W + 2.7, W + 4.3, 0.35), W, 0.42); }
  }
  /** She lifts the queen out in her two hands: all are frightened for her, and at once she puts her back. */
  do_out(step, t) {
    const m = this.world.marks(this.i), [him, her] = this.both, she = this.world.she(this.i, t), hold = during(t, m.word - 0.5, m.back + 1.05, 0.42), up = after(t, m.lift, 0.6) * (1 - after(t, m.back, 0.5)), with0 = smooth((t - m.lift + 0.32) / 0.2), at = [mix(LOW[0], she.x, with0), mix(LOW[1], she.y, with0) - 0.185, mix(LOW[2], she.z, with0) + 0.03]; this.lean(1, hold * mix(1.0, 0.6, up));
    if (hold > 0) for (const i of [0, 1]) { const s = i ? 1 : -1; this.late.push(() => palmAt(her, i, at[0] + (i ? 0.13 : -0.08) + this.set.position.x, at[1] + (i ? 0.055 : -0.03) + this.set.position.y, at[2] - (i ? 0.1 : 0.02) + this.off, this.toBody(1, [i ? -0.5 : 0.3, -0.05, 0.9]), this.toBody(1, [-s * 0.42, 1, 0.1]), { much: hold, hold: 'give', along: 0.55 })); }
    this.mute = t > m.lift + 0.2 && t < m.well + 0.2; const fear = during(t, m.lift + 0.25, m.back + 0.55, 0.2), start = during(t, m.pale - 0.1, m.back + 0.75, 0.32);
    if (t > m.lift + 0.15 && t < m.pale - 0.05) for (const w of [0, 1]) look(this.both[w], 'wide', 'oh', 'worry'); else if (t >= m.pale - 0.05 && t < m.back + 0.7) for (const w of [0, 1]) look(this.both[w], 'wide', w ? 'worry' : 'gasp', 'worry'); else if (t >= m.back + 0.7 && t < m.well + 0.25) for (const w of [0, 1]) look(this.both[w], 'open', 'soft', 'worry');
    // He stretches out his hands: put her back! Then all breathe out.
    this.lean(0, 0.7 * start, 0.5); if (start > 0) for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(him, i, s * 0.1 + 0.12, him.torso * 0.52, him.front + 0.27, [0.5, 0.1, 0.8], [-s * 0.35, 1, 0.1], { much: start, hold: 'give' }); }
    for (const w of [0, 1]) { const who = this.both[w], k = during(t, m.back + 0.55, m.well + 0.9, 0.35); who.body.rotation.x += 0.09 * k; who.head.rotation.x += 0.06 * k; who.body.position.y -= 0.008 * k; }
    // Forgive me, she says with folded hands; and the queen laughs again.
    const sorry = during(t, m.well + 0.15, m.round + 0.1, 0.4); namaste(her, sorry, sorry * 0.6); wave(him, 0, t, during(t, m.well + 0.3, m.round + 0.5, 0.35) * 0.85); if (t > m.well + 0.25) { this.laugh(0); this.laugh(1); } this.claps(0, t, during(t, m.round + 0.7, m.round + 3.5, 0.4), m.round, 0.42); wave(her, 1, t, during(t, m.round + 2.6, m.round + 4.3, 0.4) * 0.9);
    this.looks[0].push(['child', during(t, m.round + 1.2, m.round + 2.4, 0.35)]); this.looks[1].push(['other', during(t, m.round + 0.9, m.round + 1.9, 0.3)], ['child', during(t, m.round + 2.6, m.round + 4.0, 0.35)]); this.cheer(t, m.W);
  }
  /** Their palms lie on her water; she comes by herself and kisses his finger; and all the lotus opens. She shows a roof: a home. */
  do_home(step, t) {
    const m = this.world.marks(this.i), [him, her] = this.both, rest0 = during(t, m.stay - 0.5, m.kiss - 0.55, 0.45), tip = during(t, m.kiss - 0.85, m.kiss + 1.0, 0.4); this.lean(0, 0.75 * rest0 * (1 - tip), -0.4); this.lays(0, 0, [0.36, -1.5], rest0 * (1 - tip), t); this.reach(0, 0.92 * tip); this.lean(1, 0.62 * during(t, m.stay - 0.3, m.ring - 0.1, 0.45), -0.35); this.lays(1, 0, [1.26, -1.52], during(t, m.stay - 0.3, m.ring - 0.1, 0.45), t);
    if (tip > 0) this.late.push(() => palmAt(him, 0, 0.34 + this.set.position.x, LEVEL - 0.035 + this.set.position.y, -1.43 + this.off, this.toBody(0, [-0.5, -0.85, 0.12]), this.toBody(0, [-0.75, 0.4, -0.5]), { much: tip, hold: 'one', along: 1.15 }));
    const happy = during(t, m.kiss - 0.02, m.kiss + 1.0, 0.15); if (happy > 0.3) look(him, 'wide', 'laugh'); else if (t > m.kiss) this.laugh(0); him.body.position.y += 0.012 * happy; him.head.rotation.z += 0.1 * happy; if (t > m.kiss + 0.3) this.laugh(1);
    // The roof over a home: her finger tips meet.
    this.roof(1, during(t, m.ring + 0.05, m.ring + 1.9, 0.35)); this.looks[1].push(['child', during(t, m.ring + 0.1, m.ring + 1.3, 0.3)], [[-1.9, 1.55, -2.3], during(t, m.ring + 1.4, m.ring + 2.6, 0.35)]); this.looks[0].push([[-1.7, 1.55, -2.2], during(t, m.ring + 0.9, m.ring + 2.4, 0.35)], ['child', during(t, m.ring + 2.6, m.ring + 3.8, 0.35)]);
    this.joy(0, during(t, m.ring + 1.1, m.ring + 2.4, 0.35), 0.6); this.claps(1, t, during(t, m.ring + 2.3, m.ring + 4.3, 0.4), 0, 0.42); this.cheer(t, m.W);
  }
  /** The whole song, twice: every line has its own play, and between them they dance with hands and feet. */
  do_together(step, t) {
    const [him, her] = this.both, L = step.lines, { first, chord, music } = step.at, D = music[1], she = this.world.she(this.i, t), step2 = step.beat * 2, E = (l, a, b) => during(t, l.from + a, l.to + b, 0.35); this.laugh(0); this.laugh(1);
    // "Come, all of you": open hands to the child; then hands clap the beat wherever they are free.
    const calls = during(t, 0.25, first - 0.1, 0.4); for (const w of [0, 1]) { this.joy(w, calls, 0.35 + 0.2 * Math.sin(t * 4 + w)); this.looks[w].push(['child', during(t, 0.1, first + 0.3, 0.3)]); }
    this.claps(0, t, during(t, first - 0.1, L[0].from - 0.2, 0.3), first, step2); this.claps(1, t, during(t, first - 0.1, L[0].from - 0.05, 0.3), first + step.beat, step2);
    for (const [n, l] of L.entries()) {
      const again = n > 3; for (const w of [0, 1]) this.looks[w].push(['child', during(t, l.to - 0.75, l.to + 0.25, 0.3) * (l.act === 'out' ? 0 : 0.9)]);
      if (l.act === 'queen') { if (!again) this.point(0, 0, [she.x, she.y + 0.12, she.z], during(t, l.from - 0.2, l.key - 0.35, 0.32)); else this.claps(0, t, E(l, -0.1, -1.6), first, step2); if (again) this.point(1, 0, [she.x, she.y + 0.12, she.z], during(t, l.from - 0.2, l.key - 0.35, 0.32)); else this.claps(1, t, E(l, -0.1, -1.6), first, step2); for (const w of [0, 1]) { const e = during(t, l.key - 0.25, l.to + 0.1, 0.35); namaste(this.both[w], e, e * 0.8); } }
      if (l.act === 'water') { const air = during(t, l.key - 0.45, l.key + 0.85, 0.24), hit = l.key + 0.85; for (const w of [0, 1]) { this.claps(w, t, during(t, l.from - 0.1, l.key - 0.4, 0.3), first + (w ? step.beat : 0), step2); if (air > 0.4) look(this.both[w], 'wide', 'laugh'); this.joy(w, during(t, l.key - 0.45, l.to + 0.35, 0.3), again ? 1 : 0.8); const wet = during(t, hit, hit + 0.7, 0.12); this.both[w].body.rotation.x -= 0.1 * air + 0.1 * wet; if (wet > 0.35) look(this.both[w], 'shut', 'laugh'); } }
      if (l.act === 'fear') {
        const w = again ? 1 : 0, who = this.both[w], f = l.key, down = during(t, l.from - 0.25, f + 0.4, 0.4), near = after(t, l.from + 0.35, 1.1); if (!again) { this.reach(0, 0.9 * down); if (down > 0) this.late.push(() => palmAt(him, 0, mix(0.42, 0.24, near) + this.set.position.x, mix(LEVEL + 0.12, LEVEL - 0.14, smooth(near * 1.4)) + this.set.position.y, -1.45 + this.off, this.toBody(0, [-0.5, -0.85, 0.12]), this.toBody(0, [-0.75, 0.4, -0.5]), { much: down, hold: 'one', along: 1.15 })); }
        else { this.lean(1, down, -0.6); this.lays(1, 0, [mix(1.3, 1.16, near), -1.46], down, t); } const o = during(t, f - 0.02, f + 0.75, 0.13); if (o > 0.3) { look(him, 'wide', 'oh'); look(her, 'wide', 'oh'); } who.body.rotation.x -= 0.1 * o; this.oh(1 - w, during(t, f, f + 1.0, 0.2)); this.wags(w, t, during(t, f + 0.55, l.to + 0.3, 0.3), step.beat); }
      if (l.act === 'out') { // No, no: a finger goes from side to side, and both heads with it.
        const e = E(l, 0.05, n === 7 ? -0.4 : -0.1); this.wags(0, t, e, step.beat); if (!again) this.wags(1, t, during(t, l.from + 0.2, l.to - 0.1, 0.35), step.beat); else { const s = during(t, l.from + 0.1, l.to - 0.35, 0.4); this.scoop(t, s, after(t, l.from + 0.75, 0.45), during(t, l.from + 0.95, l.to - 0.5, 0.25)); } for (const w of [0, 1]) if (!again || !w) { this.looks[w].push(['child', e]); this.both[w].head.rotation.y += 0.16 * Math.sin((t - l.from) * Math.PI / step.beat) * e; if (e > 0.5) look(this.both[w], 'open', 'smile'); } }
    }
    // The dance: feet beat the water, hands clap high and low, bodies sway.
    const d = during(t, D[0] - 0.05, D[1] - 0.1, 0.35), bar = Math.floor((t - D[0]) / (step.beat * 4)); for (const w of [0, 1]) { // one claps while the other throws the arms up; every bar they change, and the hands never drop between
      const inBar = (t - D[0]) / (step.beat * 4) - bar, side = (n) => ((n + w) % 2 === 0 ? 0 : 1), e = d * mix(side(bar - 1), side(bar), smooth(inBar / 0.3)); this.claps(w, t, d, D[0], step.beat); this.joy(w, e, 0.75 + 0.25 * Math.sin((t - D[0]) * Math.PI / step.beat)); this.both[w].body.rotation.z += 0.07 * Math.sin((t - D[0]) * Math.PI / step.beat / 2 + w * Math.PI) * d; this.looks[w].push([w ? 'other' : 'other', during(t, D[0] + 1.6 + w * 1.7, D[0] + 2.9 + w * 1.7, 0.3)], ['child', during(t, D[0] + 4.7, D[0] + 6.0, 0.3)]); }
    for (const w of [0, 1]) { this.joy(w, during(t, chord - 0.15, chord + 2.0, 0.28)); wave(this.both[w], w, t * (w ? 0.94 : 1) + w, during(t, chord + 2.2, step.length - 0.4, 0.4) * 0.9); this.looks[w].push(['child', during(t, chord + 1.9, step.length + 9, 0.4)]); }
  }
  /** Evening: they wave; she leaps once more, small, in the gold. */
  do_bye(step, t) {
    const m = this.world.marks(this.i), at = m.bye; for (const w of [0, 1]) { const u = during(t, m.leap - 0.1, m.leap + 1.7, 0.3); wave(this.both[w], w, t * (w ? 0.94 : 1) + w, (during(t, at - 0.2 + 0.2 * w, m.leap - 0.1, 0.4) + during(t, m.leap + 1.9, step.length + 9, 0.4)) * 0.95); this.joy(w, u, 0.7); this.looks[w].push(['child', Math.max(during(t, at - 0.3, m.leap - 0.4, 0.35), after(t, m.leap + 1.8, 0.4))]); this.laugh(w); if (u > 0.4) look(this.both[w], 'wide', 'laugh'); }
  }
  /** Won: arms up, then hands clap, and a look at the child who found it. */
  cheer(t, W, long = 3) { if (W === Infinity || t < W) return; for (const w of [0, 1]) { const from = W + 0.08 + 0.12 * w; this.joy(w, during(t, from, from + 1.1, 0.28), 0.8); this.claps(w, t, during(t, from + 1.1, W + long, 0.3), from, 0.36); this.looks[w].push(['child', during(t, from, from + 1.6, 0.25)]); this.laugh(w); } }
  /** Somebody touched one of them: a merry jump on the seat, arms up, feet in the water; the next time a clap and a giggle. When the story needs them, only a look at the child, or a nod. */
  hop(w, t) {
    const q = this.world.touch?.(w ? 'girl' : 'boy', t, this.step); if (!q || q.s > 1.7) return; const { s } = q, e = during(s, 0, 1.65, 0.25), who = this.both[w]; this.looks[w].push(['child', during(s, 0, 1.6, 0.18)]); if (q.kind === 'looks') { who.head.rotation.z += 0.09 * Math.sin(s * 5) * e; return; } if (q.kind === 'nods') { who.head.rotation.x += 0.13 * Math.sin(s * 8) * e; return; }
    look(who, 'happy', 'laugh'); if (q.kind === 'hops') { this.joy(w, e); who.hips.position.y += 0.05 * Math.abs(Math.sin((s * Math.PI) / 0.42)) * e; } else { this.claps(w, t, e, q.at + 0.3, 0.32); this.shake(w, t, e); who.body.rotation.z += (w ? -0.1 : 0.1) * Math.sin(s * 8) * e; }
  }
  /** Which answer child `w` gives to a touch at second `at`. */
  answer(step, w, at, n) {
    const m = this.world.marks(step.number - 1), busy = { hello: [[0, 2]], queen: [[0, m.crown + 2.5]], water: [[m.word - 1.6, m.word + 1.9], [m.up - 0.3, m.up + 3], [m.again - 0.3, m.again + 3]], fear: [[0, m.W < Infinity ? m.W + 1.8 : 99]], out: [[0, m.round]], home: [[m.stay - 0.6, m.ring + 0.9]], together: (step.lines ?? []).filter((l) => l.act !== 'queen').map((l) => [l.from - 0.3, l.act === 'fear' ? l.key + 1.4 : l.to]) }[step.act] ?? []; return busy.some(([a, b]) => at < b && at + 1.4 > a) ? (n % 2 ? 'nods' : 'looks') : n % 2 ? 'claps' : 'hops';
  }

  /* ---- what hands can do ---- */
  /** Hands that meet at `first`, then every `each` seconds. */
  claps(w, t, e, first, each) { if (e <= 0) return; const who = this.both[w], k = (t - first) / each, off = Math.abs(k - Math.round(k)) * 2, gap = 0.012 + 0.12 * smooth(off * 1.25); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * gap, who.torso * 0.7, who.front + 0.18, [-s * 0.12, 1, 0.42], [-s, 0, 0.05], { much: e, hold: 'flat' }); } who.hips.position.y -= 0.012 * (1 - smooth(off * 1.6)) * e; }
  /** A palm that lies on the water, quite still. */
  lays(w, i, [x, z], e, t) { if (e <= 0) return; const y = LEVEL + 0.012 + 0.012 * Math.sin(t * 2.1 + w); this.late.push(() => palmAt(this.both[w], i, x + this.set.position.x, y + this.set.position.y, z + this.off, this.toBody(w, [-0.35, -0.05, 0.9]), this.toBody(w, [0, -1, -0.1]), { much: e, hold: 'flat', along: 0.6 })); }
  /** A finger that says no: held up beside the shoulder, from side to side on the beat. */
  wags(w, t, e, beat) { if (e <= 0) return; const who = this.both[w], i = w ? 1 : 0, s = i ? 1 : -1, a = Math.sin((t * Math.PI) / beat); palmTo(who, i, s * (who.wide + 0.13) + 0.03 * a, who.torso * 0.86, who.front + 0.17, [0.42 * a, 1, 0.12], [0, -0.05, 1], { much: e, hold: 'one' }); }
  /** Finger tips together before the chest: a roof. */
  roof(w, e) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.062, who.torso * 0.74, who.front + 0.17, [-s * 0.78, 0.72, 0.05], [-s * 0.72, -0.78, 0.1], { much: e, hold: 'flat', along: 0.5 }); } }
  /** Both hands full of water, that runs out again. */
  scoop(t, e, up, much) {
    if (e <= 0) return; const her = this.both[1], y = mix(LEVEL - 0.03, LEVEL + 0.42, up), x = SEATS[1].x - 0.12, z = -1.58; this.lean(1, 1.0 * e * (1 - 0.6 * up)); for (const i of [0, 1]) { const s = i ? 1 : -1; this.late.push(() => palmAt(her, i, x + s * 0.045 + this.set.position.x, y + this.set.position.y, z + this.off, this.toBody(1, [-s * 0.6, -0.05, 0.75]), this.toBody(1, [-s * 0.3, 1, 0.05]), { much: e, hold: 'give', along: 0.6 })); } this.pours = { x, y, z, much }; this.looks[1].push([[x, y + 0.05, z], e * 0.8]);
  }
  /** Both arms flung up and wide. */
  joy(w, e, big = 1) { if (e <= 0) return; const who = this.both[w]; palmTo(who, w ? 1 : 0, (w ? 1 : -1) * (who.wide + 0.19 + 0.05 * big), who.torso * (0.95 + 0.32 * big), 0.1, [w ? 0.55 : -0.55, 0.85, 0.1], [w ? -0.15 : 0.15, 0.05, 1], { much: e, hold: 'open' }); palmTo(who, w ? 0 : 1, (w ? -1 : 1) * (who.wide + 0.05), who.torso * 0.66, who.front + 0.15, [w ? -0.2 : 0.2, 0.95, 0.2], [w ? 0.3 : -0.3, 0, 1], { much: e, hold: 'open' }); who.body.position.y += 0.008 * e; }
  /** One arm before the chest against the water, the other out behind it. */
  shield(w, e) { if (e <= 0) return; const who = this.both[w]; palmTo(who, 0, -who.wide - 0.16, who.torso * 0.6, who.front + 0.15, [-0.15, 0.95, 0.1], [-0.35, 0.05, 1], { much: e, hold: 'open' }); palmTo(who, 1, who.wide + 0.24, who.torso * 0.62, 0.06, [0.8, 0.35, 0.3], [0.1, -0.2, 1], { much: e, hold: 'open' }); who.body.rotation.y += 0.22 * e; }
  /** One finger to a place of the set. */
  point(w, i, [x, y, z], e) { if (e <= 0) return; const who = this.both[w]; this.late.push(() => { const o = who.arms[i].shoulder.position, r = who.reach * 0.94; who.body.updateWorldMatrix(true, false); const p = who.body.worldToLocal(new THREE.Vector3(x + this.set.position.x, y + this.set.position.y, z + this.off)).sub(o).normalize(); palmTo(who, i, o.x + p.x * r, o.y + p.y * r, o.z + p.z * r, [p.x, p.y, p.z], [-0.5 * p.y, -1, -0.35], { much: e, hold: 'one', along: 0.5 }); }); }
  /** An open hand that pats the water on the beat: hits at `first`, then every `each` seconds. */
  pats(w, i, [x, z], t, e, first, each) { if (e <= 0) return; const k = (t - first) / each, off = Math.abs(k - Math.round(k)) * 2, y = LEVEL + 0.0 + 0.17 * smooth(off * 1.2); this.late.push(() => palmAt(this.both[w], i, x + this.set.position.x, y + this.set.position.y, z + this.off, this.toBody(w, [-0.35, -0.12 + 0.5 * (y - LEVEL), 0.9]), this.toBody(w, [0, -1, -0.1]), { much: e, hold: 'flat', along: 0.6 })); }
}
