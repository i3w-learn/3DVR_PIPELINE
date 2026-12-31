/**
 * The people of "Our clothes" (poshak.js): a girl, her brother and their mother, and all that they put on.
 *
 * A person is a set of joints as the shared people have them (jadu-folk.js), so the poses from there can be used: `rest`, `stride`, `armTo`, `palmTo`, `wave` …
 * On the joints lie: the skin that clothes leave bare (poshak-body.bin), a face, eyes, hair, and the pieces of `Kapda` that are worn now (`dress`).
 * Each frame: pose the joints, then `done(who, dt)`: fingers, face, eyes, plaits and skirts follow.
 */
import { Aankhen } from './poshak-aankh.js';
import { Baal } from './poshak-baal.js';
import { Chehra, skinStuff } from './poshak-chehra.js';
import { Kapda } from './poshak-kapda.js';
import { clamp, clamp01, lists, mix, plainly, shady, smooth, withPlain } from './poshak-stuff.js';

const CLOTH = ['hips', 'chest', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR', 'head', 'footL', 'footR', 'handL', 'handR'];
/** What is worn together: the pieces (with what of them is hidden: `over` below that height, `under` above it) and the parts of the skin that are seen. */
const ARMS = ['upper', 'fore', 'wrist', 'hand'], CUFF = ['wrist', 'hand'], LEGS = ['thigh', 'shin', 'foot'], KIN = ['shin', 'foot'];
export const OUTFITS = {
  tee: { sleeve: 0.1, hem: 0.27, on: ['tee', ['shorts', { under: 0.425, print: 'shorts_pale' }]], skin: [...ARMS, ...LEGS] },
  summer: { sleeve: 0.1, hem: 0.27, on: ['check', ['shorts', { under: 0.44, print: 'shorts_pale' }]], skin: [...ARMS, ...LEGS] },
  kurta: { on: ['kurta', ['pajama', { under: 0.36 }]], skin: [...CUFF, 'foot'] },
  school: { sleeve: 0.1, hem: 0.27, on: [['shirt', { over: 0.538 }], 'shorts', 'sock', 'shoe'], skin: [...ARMS, 'thigh', 'shin'] },
  winter: { on: ['sweater', ['pajama', { under: 0.43, print: 'denim' }], 'cap', 'mitten', 'sock', 'shoe'], skin: [] },
  rain: { hem: 0.3, on: ['raincoat', 'hood', 'boot'], skin: [...CUFF, 'thigh', 'shin'] },
  // Light cotton again, but with socks and shoes: from the school day on, through the first snow. Warm wool, before the mittens come.
  light: { sleeve: 0.1, hem: 0.27, on: ['check', ['shorts', { under: 0.44, print: 'shorts_pale' }], 'sock', 'shoe'], skin: [...ARMS, 'thigh', 'shin'] }, lightgirl: { sleeve: 0.01, hem: 0.235, neck: 0.2, on: ['cotton', 'sock', 'shoe'], skin: [...ARMS, 'thigh', 'shin'] },
  wool: { on: ['sweater', ['pajama', { under: 0.43, print: 'denim' }], 'cap', 'sock', 'shoe'], skin: CUFF },
  frock: { sleeve: 0.1, hem: 0.245, on: ['frock'], skin: [...ARMS, ...LEGS] }, lemon: { sleeve: 0.01, hem: 0.235, neck: 0.2, on: ['cotton'], skin: [...ARMS, ...LEGS] },
  schoolgirl: { sleeve: 0.1, hem: 0.28, on: [['shirt', { over: 0.546 }], 'skirt', 'sock', 'shoe'], skin: [...ARMS, 'thigh', 'shin'] },
  wintergirl: { on: [['sweater', { print: 'sweater_girl' }], ['skirt', { print: 'skirt_plum', under: 0.381, waist: 0.4 }], ['pajama', { print: 'legging', under: 0.33 }], ['cap', { print: 'cap_girl' }], ['mitten', { print: 'mitten_girl' }], 'sock', 'shoe'], skin: [] },
  woolgirl: { on: [['sweater', { print: 'sweater_girl' }], ['skirt', { print: 'skirt_plum', under: 0.381, waist: 0.4 }], ['pajama', { print: 'legging', under: 0.33 }], ['cap', { print: 'cap_girl' }], 'sock', 'shoe'], skin: CUFF },
  raingirl: { tucked: true, hem: 0.3, on: [['raincoat', { print: 'raincoat_girl' }], ['hood', { print: 'hood_girl' }], ['boot', { print: 'boot_girl' }]], skin: [...CUFF, 'thigh', 'shin'] },
  kameez: { on: ['kameez', ['salwar', { under: 0.503 }]], skin: [...CUFF, 'foot'] }, saree: { sleeve: 0.13, neck: 0.115, on: ['saree', ['blouse', { slant: [1.16, 1.25] }]], skin: [...ARMS, 'foot'] },
  // Mother in the snow; in the hall of the feast and in the rain she wears the saree alone.
  shawl: { neck: 0.115, cut: { saree: 0.797 }, on: ['saree', 'shawl', 'mashoe'], skin: ['fore', 'wrist', 'hand'] },
};
const FOLK = { girl: { file: 'poshak_body.bin', face: 'poshak_face.bin', skin: 'girl', hair: 'girl', seed: 1.3 }, boy: { file: 'poshak_body.bin', face: 'poshak_face.bin', skin: 'boy', hair: 'boy', seed: 4.1 }, mother: { file: 'poshak_ma_body.bin', face: 'poshak_ma_face.bin', skin: 'ma', hair: 'ma', seed: 7.7 } };
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), FACE = ['smile', 'laugh', 'oh', 'soft', 'cold', 'wide', 'browUp', 'browIn', 'glad'];

/** One person. `ready` is kept when all that was asked for is there. */
export class Insaan {
  constructor(kind, outfits) {
    this.kind = kind; this.spec = { ...FOLK[kind], dress: kind === 'mother' ? 'saree' : 'frock' }; this.group = new THREE.Group(); this.pieces = {}; this.outfits = outfits; this.now = null; this.look = {}; this.was = new THREE.Vector3(); this.seed = this.spec.seed; this.gaze = [0, 0];
    this.ready = lists(this.spec.file).then((d) => { if (!this.gone) return this.make(d); return null; }).catch((e) => console.error('[poshak] no body', e));
  }
  /**
   * An upper arm has corners at the shoulder and at the elbow only. Under a short sleeve it begins a little inside the cuff: what lies above is cut off,
   * once for each length of sleeve, so that no shoulder comes through the cloth when the arm goes up.
   */
  cuffs(h, l) {
    this.cuts = new Map(); const B = h.measure, far = h.far / 32767, c = Math.cos(h.hang), s = Math.sin(h.hang), [from, many] = h.parts.upper, at = Array.from(l.at), more = { normal: [], hue: [], look: [], bone: [], weight: [] }, first = l.at.length / 3; let n = first;
    const along = (i) => (Math.abs(at[i * 3] * far) - B.shoulder[0]) * s - (at[i * 3 + 1] * far - B.shoulder[1]) * c, wide = { normal: 3, hue: 3, look: 3, bone: 4, weight: 4 };
    for (const o of this.outfits) {
      const { sleeve = 0, skin } = OUTFITS[o], T = sleeve - 0.016; if (!skin.includes('upper') || sleeve < 0.03 || this.cuts.has(sleeve)) continue; const list = [], made = new Map();
      const slid = (i, arm) => { if (made.has(i)) return made.get(i); const a = along(i), S = at[i * 3] < 0 ? -1 : 1, mid = [S * (B.shoulder[0] + s * a), B.shoulder[1] - c * a, B.shoulder[2]], to = [S * (B.shoulder[0] + s * T), B.shoulder[1] - c * T, B.shoulder[2]]; for (let q = 0; q < 3; q += 1) at.push(Math.round((to[q] + (at[i * 3 + q] * far - mid[q]) * 0.84) / far)); for (const [k, w] of Object.entries(wide)) for (let q = 0; q < w; q += 1) more[k].push(k === 'bone' ? (q ? 0 : arm) : k === 'weight' ? (q ? 0 : 255) : l[k][i * w + q]); made.set(i, n); n += 1; return n - 1; };
      for (let i = from; i < from + many; i += 3) { const t = [l.index[i], l.index[i + 1], l.index[i + 2]], up = t.map((k) => along(k) < T); if (up.every(Boolean)) continue; list.push(...t.map((k, j) => (up[j] ? slid(k, h.names.indexOf(at[k * 3] < 0 ? 'armR' : 'armL')) : k))); } this.cuts.set(sleeve, list);
    }
    if (n === first) return l; const out = { ...l, at: Int16Array.from(at) }; for (const k of Object.keys(wide)) { const a = new l[k].constructor(l[k].length + more[k].length); a.set(l[k]); a.set(more[k], l[k].length); out[k] = a; } return out;
  }
  async make({ head: h, lists: l }) {
    const B = h.measure, K = h.hand, node = (on, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); on.add(b); return b; }, hang = h.hang; Object.assign(this, { B, hang, leg: B.hip, half: B.hip - B.knee, ankle: B.ankle, hipWide: B.legX, torso: B.shoulder[1] - B.hip + 0.02, R: B.R, wide: B.shoulder[0], reach: B.upper * 2, upper: B.upper, palm: K * 0.53, tall: B.tall, eyesHigh: B.eyes, shoulderHigh: B.shoulder[1], chestHigh: B.shoulder[1] - 0.06, front: B.rings[5][2], swing: new THREE.Group(), skirt: null, feet: [{ x: 0, y: 0, z: 0, tip: 0 }, { x: 0, y: 0, z: 0, tip: 0 }], even: true });
    const hips = this.hips = node(this.group, 0, B.hip, 0), body = this.body = node(hips, 0, 0, 0), headJoint = this.head = node(body, 0, B.neck - B.hip, -0.004); this.body.add(this.swing); const by = { hips, chest: body, head: headJoint };
    this.legs = [-1, 1].map((s) => { const S = s > 0 ? 'L' : 'R', t = node(hips, s * B.legX, 0, 0), k = node(t, 0, -this.half, 0), f = node(k, 0, -(B.knee - B.ankle), 0); by[`thigh${S}`] = t; by[`shin${S}`] = k; by[`foot${S}`] = f; t.userData = { knee: k, foot: f }; return t; });
    this.arms = [-1, 1].map((s) => { const S = s > 0 ? 'L' : 'R', a = node(body, s * B.shoulder[0], B.shoulder[1] - B.hip, B.shoulder[2]), f = node(a, 0, -B.upper, 0), w = node(f, 0, -B.fore, 0); by[`arm${S}`] = a; by[`fore${S}`] = f; by[`hand${S}`] = w;
      const digits = h.fingers.map((q) => { const P = q.at.map(([x, y, z]) => new THREE.Vector3(s * y * K, -x * K, z * K)), th = q.name === 'thumb', lean = Math.atan2(s * (P[1].x - P[0].x), -(P[1].y - P[0].y)), root = node(w, P[0].x, P[0].y, P[0].z); root.rotation.order = 'YXZ'; const bind = th ? s * lean : s * lean * 0; root.rotation.z = bind; const long = P[1].distanceTo(P[0]), mid = node(root, 0, -long, 0), tip = node(mid, 0, -P[2].distanceTo(P[1]), 0); by[`${q.name}0${S}`] = root; by[`${q.name}1${S}`] = mid; by[`${q.name}2${S}`] = tip; return { root, mid: { rotation: { x: 0 } }, one: mid, two: tip, lean: s * lean, th }; }); a.rotation.z = s * hang; return { shoulder: a, elbow: f, hand: w, digits, s }; });
    // As the cloth and the skin were made: standing straight, the arms a little off.
    this.group.updateMatrixWorld(true); const back = this.group.matrixWorld.clone().invert(), inverse = (b) => M.multiplyMatrices(back, b.matrixWorld).clone().invert(); this.bones = by; this.cloth = new THREE.Skeleton(CLOTH.map((n) => by[n]), CLOTH.map((n) => inverse(by[n]))); this.skeleton = new THREE.Skeleton(h.names.map((n) => by[n]), h.names.map((n) => inverse(by[n])));
    // The skin.
    l = this.cuffs(h, l);
    const g = this.g = new THREE.BufferGeometry(), set = (n, a, k, norm = false) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm)); set('position', Float32Array.from(l.at, (v) => (v * h.far) / 32767), 3); set('normal', l.normal, 3, true); set('color', l.hue, 3, true); set('look', l.look, 3, true); set('skinIndex', l.bone, 4); set('skinWeight', l.weight, 4, true); { const c = new Float32Array(l.hue.length); for (let i = 0; i < c.length; i += 1) { const v = l.hue[i] / 255; c[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; } set('color', c, 3); } g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0), 2); this.parts = h.parts; this.all = l.index; this.stuff = skinStuff({ corners: true }); this.skin = shady(new THREE.SkinnedMesh(g, this.stuff), true, true); this.skin.frustumCulled = false; this.skin.bind(this.skeleton, new THREE.Matrix4()); this.group.add(this.skin); this.sets = new Map();
    // The head.
    const skull = this.skull = new THREE.Group(); skull.position.set(0, B.eyes - B.neck, 0.004); skull.scale.setScalar(B.R); headJoint.add(skull); const f = await lists(this.spec.face); this.faceHead = f.head; this.face = new Chehra(skull, { file: this.spec.face, skin: this.spec.skin }); this.face.want = { gx: 0, gy: 0 }; this.eyes = new Aankhen(skull, { at: f.head.eye.at, ball: f.head.eye.ball * (this.kind === 'mother' ? 0.955 : 1) }); this.hair = new Baal(skull, this.spec.hair); this.plaits = this.hair.plaits;
    for (const o of this.outfits) this.sew(o); await Promise.all([this.face.ready, this.hair.ready, ...Object.values(this.pieces).map((p) => p.ready)]); for (const p of Object.values(this.pieces)) { p.wear(this.group, this.cloth); p.show(false); } this.done = true; if (this.outfits[0]) this.dress(this.outfits[0]);
  }
  /** Gets the pieces of one outfit ready. */
  sew(name) { for (const q of OUTFITS[name].on) { const [n, more] = Array.isArray(q) ? q : [q, {}], key = `${n}|${JSON.stringify(more)}`; if (!this.pieces[key]) this.pieces[key] = new Kapda(n, more); } }
  piecesOf(name) { return OUTFITS[name].on.map((q) => { const [n, more] = Array.isArray(q) ? q : [q, {}]; return this.pieces[`${n}|${JSON.stringify(more)}`]; }); }
  dress(name) {
    if (!this.done || this.now === name) return; this.now = name; if (this.kind === 'mother') this.spec.dress = name === 'kameez' ? name : 'saree'; const on = new Set(this.piecesOf(name)); for (const p of Object.values(this.pieces)) p.show(on.has(p)); this.worn = [...on]; this.stuff.userData.tuck.value = /* only under what is wide */ [...on].some((p) => ['frock', 'cotton', 'skirt', 'raincoat'].includes(p.name)) ? OUTFITS[name].hem ?? 0 : 0; /* what goes under the shawl ends there */ for (const p of on) p.own.u.keep.value.x = OUTFITS[name].cut?.[p.name] ?? p.how.under ?? 9; for (const p of on) p.own.u.fold.value = OUTFITS[name].cut?.[p.name] ? 1 : 0; /* under a hood the plaits are inside the coat */ for (const h of this.plaits) h.visible = !OUTFITS[name].tucked;
    if (!this.sets.has(name)) { const l = [], { sleeve = 0, hem = 9, skin, neck = this.kind === 'mother' ? 0.1 : 0.07 } = OUTFITS[name], p = this.g.getAttribute('position').array, B = this.B, c = Math.cos(this.hang), s = Math.sin(this.hang), bare = { upper: (i) => (Math.abs(p[i]) - B.shoulder[0]) * s - (p[i + 1] - B.shoulder[1]) * c > sleeve - 0.016, thigh: (i) => p[i + 1] < hem + 0.02, shin: (i) => p[i + 1] < hem + 0.03, bust: (i) => p[i + 1] > B.shoulder[1] + 0.045 || Math.abs(p[i]) < neck }; for (const q of ['bust', ...skin]) { if (q === 'upper' && this.cuts.has(sleeve)) { l.push(...this.cuts.get(sleeve)); continue; } const [from, many] = this.parts[q], ok = bare[q]; /* what lies well under cloth is left out */ for (let i = from; i < from + many; i += 3) if (!ok || ok(this.all[i] * 3) || ok(this.all[i + 1] * 3) || ok(this.all[i + 2] * 3)) l.push(this.all[i], this.all[i + 1], this.all[i + 2]); } this.sets.set(name, withPlain(this.g.getAttribute('position'), l, 0.034)); } { const q = this.sets.get(name); this.g.setIndex(q.index); this.g.userData.plain = q; this.g.setDrawRange(0, q.full); plainly(this.skin); }
  }
  remove() { this.gone = true; for (const p of Object.values(this.pieces)) p.remove(); this.face?.remove(); this.eyes?.remove(); this.hair?.remove(); this.g?.dispose(); this.stuff?.dispose(); this.cloth?.dispose(); this.skeleton?.dispose(); this.group.removeFromParent(); }
}

/** What a face shows; `more` is laid over it: { smile, laugh, oh, soft, cold, wide, browUp, browIn, glad, shut }. */
export const show = (who, more) => { who.look = { ...who.look, ...more }; };
/** Eyes to a place in the room, `much` of the way. */
export function eyesTo(who, x, y, z, much = 1) { who.skull.updateWorldMatrix(true, false); V.set(x, y, z); who.skull.worldToLocal(V); const a = Math.atan2(V.x, Math.max(0.3, V.z - 0.5)), b = Math.atan2(V.y, Math.hypot(V.x, V.z - 0.5)); who.gaze = [mix(who.gaze[0], clamp(a, -0.55, 0.55), much), mix(who.gaze[1], clamp(b, -0.4, 0.35), much)]; }
/** The head and then the eyes to a place in the room. */
export function headTo(who, x, y, z, much = 1, eyes = 1) { who.head.updateWorldMatrix(true, false); V.set(x, y, z); who.body.updateWorldMatrix(true, false); who.body.worldToLocal(V); V.y -= who.eyesHigh - who.leg; const a = Math.atan2(V.x, Math.max(0.04, V.z)), b = Math.atan2(V.y, Math.hypot(V.x, V.z)); who.head.rotation.y += clamp(a, -1.0, 1.0) * 0.8 * much; who.head.rotation.x += -clamp(b, -0.6, 0.6) * 0.72 * much; if (eyes > 0) eyesTo(who, x, y, z, eyes); }

/** Last of all each frame. `T` the clock; `drift` { x, y, z, turn }: how far the body went a moment ago, as it sees it; `spin`: how fast it turns (radians a second). */
export function done(who, T, drift = { x: 0, y: 0, z: 0, turn: 0 }, spin = 0) {
  if (!who.done) return; const s = who.seed;
  // Fingers: the two joints beyond the root share the bend.
  for (const arm of who.arms) for (const [f, d] of arm.digits.entries()) { if (d.th) { d.one.rotation.x = d.mid.rotation.x * 0.5; d.two.rotation.x = d.mid.rotation.x * 0.4; continue; } /* nobody holds a hand like a claw: the bend begins at the knuckle, and the little finger bends a little more than the first */ const m = d.mid.rotation.x, own = -0.05 - 0.035 * f; d.root.rotation.x += 0.22 * m + own * 0.6; d.one.rotation.x = 0.44 * m + own; d.two.rotation.x = 0.3 * m + own * 0.8; }
  // The face; it blinks now and then, each in their own time.
  const every = 3.3 + (s * 0.37) % 1.4, t = (T + s * 2.1) % every, L = who.look, lid = t < 0.07 ? smooth(t / 0.07) : t < 0.11 ? 1 : t < 0.24 ? 1 - smooth((t - 0.11) / 0.13) : 0, glad = clamp01(L.glad ?? 0), shut = Math.max(L.shut ?? 0.1, lid * (1 - glad)), how = { shut: shut * (1 - glad), glad }; for (const k of FACE) if (k !== 'glad' && L[k]) how[k] = L[k]; how.wide = (L.wide ?? 0) * (1 - shut); /* seen from below, as a child sees her, a mouth needs wider corners to smile */ how.smile = who.kind === 'mother' ? Math.min(2.1, (how.smile ?? 0) * 2.2) * (1 - 0.45 * (how.laugh ?? 0)) * (1 - (how.oh ?? 0)) : (how.smile ?? 0) * 1.3 * (1 - 0.5 * (how.laugh ?? 0)) * (1 - 0.8 * (how.oh ?? 0)); who.face.show(how); const close = Math.max(shut, glad); if (who.face.lash) who.face.lash.visible = who.kind !== 'boy' || close > 0.5; who.eyes.mesh.visible = close < 0.97; who.eyes.lids(mix(0.158, 0.0, close), mix(0.158, 0.0, close), mix(-0.094, -0.02, close), mix(-0.094, -0.02, close)); const dart = 0.018 * Math.sin(Math.floor(T * 0.9 + s) * 7.3); who.eyes.look([who.gaze[0] + dart, who.gaze[1]], [who.gaze[0] + dart, who.gaze[1]]);
  // Plaits hang down however the head tips, and follow late.
  const x = clamp(drift.x * 1.6 + drift.turn * 0.5, -0.5, 0.5), z = clamp(drift.z * 1.6, -0.5, 0.5), up = clamp(-drift.y * 3.5, -0.4, 0.45); for (const p of who.plaits) { const side = p.userData.s; p.rotation.z = p.userData.lean - who.head.rotation.z * 0.6 + x + side * (Math.abs(up) * 0.7 + Math.min(0.8, Math.abs(spin) * 0.1)) + 0.03 * Math.sin(T * 1.3 + side + s); p.rotation.x = -who.head.rotation.x * 0.75 - who.body.rotation.x * 0.6 - z - 0.06 + 0.035 * Math.sin(T * 1.1 + side * 2 + s); p.rotation.z = side > 0 ? Math.max(0.02, p.rotation.z) : Math.min(-0.02, p.rotation.z); }
  // Skirts and coats: their foot stays behind, spreads in a turn, and twists after it.
  who.group.updateWorldMatrix(true, false); M.copy(who.group.matrixWorld).invert(); const joints = who.legs.flatMap((l) => [l, l.userData.knee, l.userData.foot].map((b) => { b.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(M); }));
  const k = Math.min(1, Math.abs(spin) / 7); for (const p of who.worn ?? []) if (p.how.waist) p.own.u.legs.value.forEach((v, i) => v.copy(joints[i])); for (const p of who.worn ?? []) if (p.how.waist) p.swing(-drift.x * 0.55 + 0.004 * Math.sin(T * 1.3 + s), -drift.z * 0.55 + 0.004 * Math.sin(T * 1.7 + s), k * (p.how.wide ?? 0.15) * 0.62 + Math.abs(up) * 0.05, -clamp(spin * 0.09, -0.75, 0.75));
}
void Q;
