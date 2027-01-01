/**
 * "The Lion and the Mouse" (शेर और चूहा): a clearing in an Indian forest on a hot golden afternoon, a huge young lion and a tiny field mouse.
 * The story is spoken; every act goes by the second its word is said (the plan comes from tools/build/storylion.js, the seconds from
 * tools/build/lion-times.json), in each language by its own.
 *
 * The lion: his body is vanraj-lion.js (its measures vanraj-lion-form.js), his face vanraj-head.js, his mane vanraj-mane.js, his fur vanraj-fur.js,
 * how he can hold himself vanraj-poses.js, what he does vanraj-acts.js. The mouse is vanraj-mouse.js, what he does and where he runs vanraj-run.js.
 * The clearing is vanraj-place.js, what answers a touch vanraj-touch.js. Small sums, the sun and its spots of light: vanraj-stuff.js, vanraj-form.js.
 *
 * FLOW. It is one piece, like a small film. Everything is a sum of the second of the step, and in the first second of a step it is mixed out of the
 * last step going on. So nothing jumps, a pause holds all still, and Back, Next and a photograph always show the same.
 *
 * NEAR. The child never moves: the clearing comes nearer when there is something small to see, and goes back when it is over.
 */
import { letGo } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { Words } from './kila-word.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { LION, huffs } from './vanraj-acts.js';
import { LIES, falling, leavesNet, leaving, pulls, roars } from './vanraj-end.js';
import { Evening } from './vanraj-evening.js';
import { Friends } from './vanraj-friends.js';
import { Lamps, VanKhel, FLY, FLIGHT } from './vanraj-khel.js';
import { Lion } from './vanraj-lion.js';
import { Mouse } from './vanraj-mouse.js';
import { CORDS, Net } from './vanraj-net.js';
import { Place, ROCK } from './vanraj-place.js';
import { begins, gnawing } from './vanraj-race.js';
import { Runner, leap } from './vanraj-run.js';
import { TAU, U, after, allHere, blend, clamp01, during, letPicturesGo, lightOut, mix, smooth, some, track } from './vanraj-stuff.js';
import { Answers } from './vanraj-touch.js';

/** So long a step grows out of the last one. */
const FLOW = 1.0;
const EYE = new THREE.Vector3(0, 1.26, 0.22), two = (v) => (Array.isArray(v) ? v : [v, v]);
/** A state of the lion with all its numbers there, so that any two can be mixed. */
const whole = (s) => { const f = s.pose.face; return { ...s, pose: { breath: 0, blow: 0, curl: 0, curlR: 0, floor: 0, heel: 0, ...s.pose, face: { ...f, open: two(f.open), arc: two(f.arc), turn: two(f.turn), flat: two(f.flat) } } }; };
const full = (s) => ({ ...s, pose: { breath: 0, ...s.pose, face: { open: 1, joy: 0, jaw: 0, brow: [0.3, 0.3], look: [0, 0], ear: [0, 0], sniff: 0, wet: 0, ...s.pose.face } } });
/** The words that stand in the sky; "down" comes when he slides. */
const DOWN = { rows: ['DOWN'], hindi: 'नीचे' };
/** The lesson's letters have no "!": here it is cut, a wedge and a dot. */
function mark(like, cap) { const s = new THREE.Shape(), r = 0.075 * cap; s.moveTo(-r, cap); s.lineTo(r, cap); s.lineTo(0.6 * r, 0.3 * cap); s.lineTo(-0.6 * r, 0.3 * cap); s.closePath(); const dot = new THREE.Shape(); dot.absarc(0, 0.095 * cap, 0.095 * cap, 0, TAU); const g = new THREE.ExtrudeGeometry([s, dot], { depth: 0.13 * cap, bevelEnabled: true, bevelThickness: 0.02 * cap, bevelSize: 0.03 * cap, bevelSegments: 1, curveSegments: 8 }), e = new THREE.ExtrudeGeometry([s, dot], { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.1 * cap, bevelSegments: 2, curveSegments: 8 }), p = g.getAttribute('position'), n = g.getAttribute('normal'), tone = new Float32Array(p.count * 3); g.clearGroups(); e.clearGroups(); e.translate(0, 0, -0.035);
  for (let i = 0; i < p.count; i += 1) { const v = mix(0.5, 0.8 + 0.3 * clamp01(p.getY(i) / cap), n.getZ(i) > 0.5 ? 1 : 0); tone.set([v, v, v], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(tone, 3)); const quiet = { castShadow: false, receiveShadow: false }, m = new THREE.Mesh(g, like.material), edge = new THREE.Mesh(e, like.children[0].material); m.userData = { ...quiet }; edge.userData = { ...quiet }; m.add(edge); return m; }
/** Only what a child can see of a letter: its back is never turned to us. */
function front(mesh, least) { const from = mesh.geometry, n = from.getAttribute('normal'), g = new THREE.BufferGeometry(), keep = []; for (let i = 0; i < n.count; i += 3) if (n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2) > 3 * least) keep.push(i, i + 1, i + 2); for (const name of ['position', 'color']) { const a = from.getAttribute(name); if (!a) continue; const v = new Float32Array(keep.length * 3); keep.forEach((k, i) => { v[i * 3] = a.getX(k); v[i * 3 + 1] = a.getY(k); v[i * 3 + 2] = a.getZ(k); }); g.setAttribute(name, new THREE.BufferAttribute(v, 3)); } from.dispose(); mesh.geometry = g; }
class Sky extends Words { say(...a) { for (const g of this.all.values()) if (!g.userData.slim) { g.userData.slim = true; for (const w of g.userData.parts) { front(w, -0.3); front(w.children[0], 0.3); } } for (const [key, g] of this.all) if (key.endsWith('!') && !g.userData.mark) { const w = g.userData.parts[0], cap = 0.42; g.userData.mark = mark(w, cap); g.userData.mark.position.x = w.userData.wide / 2 - 0.02; w.add(g.userData.mark); } super.say(...a); const w = a[0] && this.all.get(a[0].join(' ')); if (w) w.userData.more.position.y = -0.37; } }

AFRAME.registerComponent('vanraj', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); let at = 0; this.starts = this.plan.steps.map((s) => { const v = at; at += s.length; return v; }); const root = this.root = new THREE.Group(), far = this.farAt = new THREE.Group(), set = this.set = new THREE.Group(); root.add(far, set); this.lang = 'en'; this.V = new THREE.Vector3(); this.M = new THREE.Matrix4(); this.A = new THREE.Vector3(); this.B = new THREE.Vector3(); this.C = new THREE.Vector3();
    this.place = new Place(far, set); this.lion = new Lion(set); this.mouse = new Mouse(set); this.runner = new Runner(this.lion, set); this.friends = new Friends(set, this.el); this.net = new Net(set, { lies: LIES, leaves: leavesNet }); this.evening = new Evening(set); this.lamps = new Lamps(set); this.khel = new VanKhel({ el: this.el, root }); this.games = this.plan.steps.flatMap((s, n) => (s.game ? [n] : []));
    this.words = new Sky(root, [...this.plan.steps.map((s) => ({ rows: s.word[0].split('\n'), hindi: s.word[1] })), DOWN], { cap: 0.42, small: 0.34, row: 0.47, hindi: 0.29 }); this.answers = new Answers(this); this.touch = this.answers.touch; this.el.setObject3D('play', root);
  },
  /** The heavy first pictures are made in the dark, before the step begins (get-ready.js). */
  getReady(how) { if (!this.khel.cards.length) this.khel.build(); this.dark = true; return getReady(this, how, () => allHere() && this.khel.ready && this.words.all.size > 0 && this.friends.late <= 0).finally(() => { this.dark = false; }); },
  remove() { this.gone = true; this.answers.remove(); this.words.remove(); this.khel.remove(); this.net.dispose(); this.evening.dispose(); this.lamps.dispose(); this.friends.dispose(); this.place.dispose(); this.lion.dispose(); this.mouse.dispose(); this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose?.(); m?.dispose?.(); } }); lightOut(); letPicturesGo(); letGo(); this.el.removeObject3D('play'); },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** When the words of a step are said, in the language that is heard. */
  times(i) { const key = `${this.lang}${i}`, all = this.said ??= new Map(); if (!all.has(key)) { const s = this.plan.steps[i], of = (v) => v?.[this.lang] ?? v?.en ?? 0; all.set(key, { ...Object.fromEntries(Object.entries(s.at).map(([k, v]) => [k, of(v)])), end: s.at.end ? of(s.at.end) : of(s.clip), word: of(s.wordAt), yours: s.yours ? of(s.yours) : Infinity, clip: of(s.clip), length: s.length }); } return all.get(key); },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, { set, lion, mouse, place, answers } = this;
    // Where the lesson was when this step began: the new step grows out of that, also after Back and Next.
    if (this.now && this.now.i !== i) { this.last = this.now; answers.fresh(); } this.lang = this.spoken(); const step = this.plan.steps[i]; this.now = { i, t }; U.beat.value = clock; this.act = step.act; this.t = t; this.T = this.times(i); this.khel.see(i + 1, step, t, this.lang); this.now.won = this.khel.right; this.cuts = this.cutting(i, t); this.runner.cuts = step.act === 'snip' ? this.cuts : undefined;
    const [near, aside, up] = this.view(i, t); set.position.set(aside, up, near); set.updateMatrixWorld(); U.setAt.value.copy(set.position); answers.tick(sec);
    const s = this.lionAt(i, t, clock); answers.lion(s, clock); this.he = s; lion.root.position.set(s.at[0], ROCK.top, s.at[1]); lion.root.rotation.y = s.yaw; lion.root.updateMatrixWorld(); lion.set(s.pose, clock); { const j = s.pose.face.jaw, v = lion.headAt.localToWorld(this.V.set(0, -0.47 - 0.2 * j, 0.84)); U.bite.value.set(v.x, v.y, v.z, 0.36 * lion.headAt.scale.x * smooth((j - 0.04) / 0.3)); }
    const m = this.mouseAt(i, t, clock); answers.mouse(m, clock); this.it = m; this.stand(m); mouse.set(m.pose);
    place.dust.begin(); place.show(clock); this.night(i, t, clock); this.leaves(i, t, clock); answers.draw(clock); place.dust.end(); this.friends.show(clock, this.stir(i, t), answers.touch, this.he && this.squirrelSees(i, t), this.claps(i, t), step.act === 'kind' ? smooth((t - 0.2) / 1.1) : 0); { const b = i === 1 ? this.origin(1) : null; this.friends.roam(i === 0 ? t : b?.i === 0 ? b.t + 1.5 * t : null, this.times(0).length); } this.cards(i, t, sec); this.write(i, t, clock); this.calls(step, t);
  },
  /** The old roar, at the second when he roars (as the lesson always did). */
  calls(step, t) { const at = step.act === 'roar' ? this.T.roar2 : undefined, late = at === undefined ? -1 : t - at; if (late < 0) { this.called = false; return; } if (this.called) return; this.called = true; if (late < 0.4) this.el.emit('performer-calls', { id: this.el.id }); },

  lionIn(i, t, clock) { const s = this.plan.steps[i]; return whole((LION[s.act] ?? LION.calm)(t, this.times(i), clock, s.act === 'snip' ? this.cutting(i, t).map((c) => c[1]) : undefined)); },
  lionAt(i, t, clock) {
    const b = t < FLOW ? this.origin(i) : null, to = this.lionIn(i, t, clock); if (!b) return structuredClone(to); const from = this.lionIn(b.i, b.t + t, clock); /* the short way round */ from.yaw += TAU * Math.round((to.yaw - from.yaw) / TAU); return structuredClone(blend(from, to, smooth(t / FLOW)));
  },
  /** While he runs and somebody touches the lion, he stands still a moment, and then makes haste. */
  mouseIn(i, t, clock) { const s = this.plan.steps[i]; return full(this.runner.at(s.act, Math.max(0, i === this.now.i && s.act === 'play' ? t - this.answers.frozen() : t), this.times(i), clock)); },
  /** The three ropes of the step "snip": [which, second it springs, second he goes to it if that is sooner than in the story], in their order. The story bites one through on each spoken "snip"; the one a child touches is bitten next. */
  cutting(i, t) {
    const T = this.times(i), S = [T.snip1, T.snip2, T.snip3], cuts = [], left = () => [0, 1, 2].filter((n) => !cuts.some((c) => c[0] === n)), last = () => cuts.at(-1)?.[1] ?? -9, story = () => cuts.push([left()[0], Math.max(S[cuts.length], last() + 0.4)]); if (this.plan.steps[i].act !== 'snip') return [[0, 0], [1, 0], [2, 0]]; if (this.bit?.i !== i || t < (this.bit.last ?? 0) - 0.4) this.bit = { i, list: [] }; this.bit.last = t;
    for (const { n, at } of this.bit.list) { while (cuts.length < 3 && S[cuts.length] <= at + 0.1) story(); if (!left().includes(n)) continue; const now = left()[0], works = at > last() + 0.12; const first = !cuts.length; if (first && at < begins(T) - 0.3) cuts.push([n, at + 1, at + 0.4]); else { /* the one he has in his teeth goes first, and at once */ if (works && now !== n) cuts.push([now, Math.max(at + 0.25, first ? begins(T) + 0.25 : 0)]); cuts.push([n, Math.max(at + 0.3, last() + 0.55, first ? begins(T) + 0.3 : 0)]); } }
    while (cuts.length < 3) story(); return cuts;
  },
  bitten(n) { if (this.act === 'snip' && this.bit && !this.bit.list.some((b) => b.n === n)) this.bit.list.push({ n, at: this.t }); },
  mouseAt(i, t, clock) { const b = t < FLOW ? this.origin(i) : null, to = this.mouseIn(i, t, clock); return structuredClone(b ? full(leap(this.mouseIn(b.i, b.t + t, clock), to, clamp01(t / FLOW))) : to); },
  /** Puts the mouse where he is and turns him where he looks. */
  stand(m) { const { A, B, C, M, mouse } = this; B.set(...m.up).normalize(); C.set(...m.f); C.addScaledVector(B, -0.35 * C.dot(B) * (1 - Math.min(1, Math.abs(C.y)))); if (C.lengthSq() < 1e-6) C.set(0, 0, 1); C.normalize(); A.crossVectors(B, C); if (A.lengthSq() < 1e-6) A.set(1, 0, 0); A.normalize(); B.crossVectors(C, A); mouse.root.position.set(...m.p); mouse.root.quaternion.setFromRotationMatrix(M.makeBasis(A, B, C)); mouse.root.scale.setScalar(m.size); mouse.root.updateMatrixWorld(); },

  /** The leaf his breath lifts and lets sink; and those the laugh shakes out of the tree, which then lie where they fell. */
  leafAt(i, t, clock) {
    const act = this.plan.steps[i].act, T = this.times(i), nose = (y, z) => { this.lion.headAt.localToWorld(this.V.set(-0.1, y, z)); return this.V.sub(this.set.position).toArray(); }, wave = Math.sin((clock / 3.4) * TAU - 1.2), rides = () => { const p = nose(0.1, 1.95); return { p: [p[0], ROCK.top + 0.3 + 0.13 * wave, p[2] + 0.03], r: [0.5 + 0.35 * Math.cos((clock / 3.4) * TAU - 1.2), 0.6 + 0.25 * Math.sin(clock * 0.8), 0.25 * Math.sin(clock * 1.3)], k: 1 }; };
    if (act === 'sleep') { const a = T.sleep + 0.35, k = clamp01((t - a) / 2.2), to = rides(); if (k <= 0) return { p: [0.4, 3.6, -2.2], r: [0, 0, 0], k: 0 }; const e = k ** 0.9, w = 1 - smooth(k); return { p: [to.p[0] + 0.75 * w + 0.22 * w * Math.sin(k * 11), mix(3.4, to.p[1], e), to.p[2] + 0.12 * w * Math.cos(k * 9)], r: [to.r[0] + 0.9 * w * Math.sin(k * 11), to.r[1] + 4 * w, to.r[2] + 0.8 * w * Math.cos(k * 11)], k: 1 }; }
    if (act === 'play') return rides(); if (act === 'angry') { const k = clamp01((t - T.woke + 0.2) / 1.5), a = rides(), e = 1 - (1 - k) ** 2; return { p: [mix(a.p[0], -1.05, e), mix(a.p[1], ROCK.top + 0.002, k ** 2) + 0.5 * Math.sin(Math.PI * k) * (1 - 0.3 * k), mix(a.p[2], -2.0, e)], r: [a.r[0] * (1 - k) + 7 * e * (1 - k), a.r[1] + 2 * e, a.r[2] * (1 - k)], k: 1 }; } return { p: [-1.05, ROCK.top + 0.002, -2.0], r: [0, 2.6, 0], k: i > 3 ? 1 : 0 };
  },
  leaves(i, t, clock) {
    const { loose } = this.place, set = (mesh, { p, r, k }) => { mesh.visible = k > 0.01; if (!mesh.visible) return; mesh.position.set(...p); mesh.rotation.set(...r); }, b = t < FLOW ? this.origin(i) : null, one = b && b.i > 0 ? blend(this.leafAt(b.i, b.t + t, clock), this.leafAt(i, t, clock), smooth(t / FLOW)) : this.leafAt(i, t, clock); this.answers.leaf(one); set(loose[0], one); this.leaf = one;
    const from = this.plan.steps.findIndex((s) => s.act === 'laugh'), T = this.times(from); for (let n = 1; n < loose.length; n += 1) { const at = i > from ? 99 : i === from ? t - T.laughed - 0.1 - 0.28 * n : -1, long = 2.6 + 0.8 * some(n, 201), k = clamp01(at / long), side = some(n, 202) - 0.5, end = [[-1.5, -1.75], [0.95, -1.62], [-0.9, -2.9], [1.35, -2.75], [0.62, -1.42], [-1.1, -1.5]][n - 1], w = (1 - k) ** 0.7 * smooth(k * 5), a = k * (8 + 3 * side) + n; set(loose[n], { p: [end[0] + 0.32 * w * Math.sin(a), mix(3.7, ROCK.top - (n === 1 || n === 6 ? 0.1 : 0) + 0.002, k), end[1] + 0.12 * w * Math.cos(a)], r: [0.9 * w * Math.sin(a + 0.6), n * 1.3 + 2 * w, 0.9 * w * Math.cos(a)], k: at > 0 ? 1 : 0 }); }
  },

  /** How much the lion startles the birds and squirrels: when he jumps up, when his paw falls, when he laughs. */
  stir(i, t) { const T = this.times(i), act = this.plan.steps[i].act; return act === 'angry' ? Math.max(during(t, T.angry - 0.1, T.angry + 0.9, 0.2), 0.7 * during(t, T.caught, T.caught + 0.7, 0.15)) : act === 'laugh' ? 0.8 * during(t, T.laughed - 0.1, T.laughed + 1.0, 0.25) : act === 'net' ? during(t, T.net - 0.4, T.net + 0.8, 0.2) : act === 'roar' ? Math.max(roars(t, T)[1], /* the mynah calls on */ during(t, T.roar2 + 2.0, T.roar2 + 3.2, 0.2)) : 0; },
  /** What the squirrel looks at: the mouse when he is out, else the lion. When all ends well he claps. */
  squirrelSees() { const m = this.it.p; if (m[2] > -3.1) return m; this.lion.headAt.getWorldPosition(this.V).sub(this.set.position); return this.V.toArray(); },
  claps(i, t) { const T = this.times(i), act = this.plan.steps[i].act; return Math.max(act === 'laugh' ? during(t, T.go + 0.5, T.go + 2.4, 0.3) : act === 'snip' ? during(t, T.hole, T.hole + 2.4, 0.3) : act === 'free' ? during(t, T.free - 0.1, T.free + 2.6, 0.3) : act === 'friends' ? during(t, T.friends, T.friends + 2.4, 0.3) : 0, during(t, this.khel.right + 0.2, this.khel.right + 2.4, 0.3)); },
  /** A list of numbers of step `i`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },
  /** How much nearer the clearing has come, how far to the side, how far up. In a headset it moves less than half a metre in a step, slowly, and never up or down. */
  view(i, t) { const lens = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting), v = this.flow(i, t, (n, at) => this.frame(n, at)); return lens ? [Math.min(0.45, v[0] * 0.5), 0, 0] : v; },
  frame(i, t) {
    const T = this.times(i), act = this.plan.steps[i].act, /* nearer, to the side, higher */ NEAR = [0.9, 0.3, 0.1]; const LOW = [0.55, 0.08, 0.36]; /* while a question stands the clearing goes a little to the right: on the left there is room for the cards */ const ask = (s, to = [0.1, 0.5, 0]) => { const y = T.yours; return y < 90 ? track(t, [[y - 0.7, s], [y + 0.5, to]]) : s; }; if (act === 'sleep') return ask(track(t, [[T.sleep - 0.2, [0, 0, 0]], [T.sleep + 1.4, LOW]]), [0.3, 0.72, 0.2]); if (act === 'play') return LOW; if (act === 'angry') return ask(track(t, [[T.woke, LOW], [T.woke + 1.2, [0, 0, 0]], [T.caught + 0.3, [0, 0, 0]], [T.caught + 1.6, NEAR.map((v) => v * 0.7)]]), [0.4, 0.55, 0.08]); if (act === 'please') return track(t, [[0, [0.4, 0.55, 0.08]], [1.4, NEAR]]); if (act === 'laugh') return track(t, [[0, NEAR], [T.laughed + 0.6, NEAR.map((v) => v * 0.35)], [T.but, NEAR.map((v) => v * 0.45)], [T.go + 1.2, NEAR.map((v) => v * 0.45)], [T.go + 2.4, [0, 0, 0]]]);
    // The second half: near when he looks at the ropes; at the small door while the mouse listens; near at the teeth; nose to nose.
    const TRAP = [0.4, 0.22, 0.06], SNIP = [0.8, 0.34, 0.2]; if (act === 'net') return ask(track(t, [[T.net + 0.2, [0, 0, 0]], [T.caught, TRAP]])); if (act === 'roar') return track(t, [[0, [0.1, 0.4, 0]], [T.roar2 - 0.4, [0.15, 0.3, 0.03]], [T.roar2 + 0.7, TRAP], [T.roar2 + 2.2, [0.2, 0.1, 0.02]]]); if (act === 'help') return ask(track(t, [[0, [0.2, 0.1, 0.02]], [Math.max(0.8, T.heard - 0.1), [0.72, -0.6, 0.08]], [T.ran + 0.1, [0.7, -0.58, 0.08]], [mix(T.ran, T.there, 0.6), [0.2, -0.05, 0.08]], [T.there + 0.5, [0.52, 0.3, 0.19]]])); if (act === 'snip') return track(t, [[0.1, [0.52, 0.3, 0.19]], [T.teeth + 0.6, SNIP], [T.hole + 0.1, SNIP], [T.hole + 1.5, [0.66, 0.4, 0.17]]]); if (act === 'free') return track(t, [[leaving(T) - 0.1, [0.66, 0.4, 0.17]], [leaving(T) + 1.1, [0, 0.1, 0]]]); if (act === 'friends') return track(t, [[0, [0.3, 0.2, 0.04]], [1.0, [0.58, 0.32, 0.17]], [T.day + 0.4, [0.58, 0.32, 0.17]], [T.day + 1.7, [0, 0, 0]]]); if (act === 'kind') return ask(track(t, [[0, [0, 0, 0]], [2.2, [0.35, -0.12, 0.02]]])); return [0, 0, 0];
  },
  /** The word, up on the left where only sky is. */
  write(i, t, clock) {
    const { words } = this, lens = this.el.sceneEl.renderer?.xr?.isPresenting, at = lens ? [-1.75, 2.75, -3.3, 0.62] : [-2.42, 2.82, -3.3, 0.86]; words.begin(); const one = (n, now, gone) => { const step = this.plan.steps[n], T = this.times(n), rows = step.word[0].split('\n'), place = rows.length > 1 ? [at[0] - 0.04, at[1] - 0.12, at[2], at[3] * 0.87] : /* in the headset he stands nearer to the long word THANK YOU */ lens && step.act === 'friends' ? [at[0] - 0.24, at[1] + 0.04, at[2], at[3]] : at; if (step.act === 'play') { const P = this.runner.playTimes(T), list = [[T.up, 'UP!'], [T.down, 'DOWN'], [P.tip2, 'UP!'], [P.top2 + 0.1, 'DOWN']]; list.forEach(([from, w], q) => { const next = list[q + 1]?.[0] ?? 99; words.say([w], from, now, Math.max(gone, after(now, next - 0.22, 0.2)), place, clock); if (now >= next - 0.02) return; }); const q = list.findLastIndex((l) => now >= l[0]); if (q >= 0) { for (const w of words.all.values()) w.visible = false; words.say([list[q][1]], list[q][0], now, Math.max(gone, after(now, (list[q + 1]?.[0] ?? 99) - 0.22, 0.2)), place, clock); } return; } words.say(rows, T.word - 0.08, now, gone, place, clock); };
    const b = this.origin(i); if (b && t < 0.4) one(b.i, b.t + t, after(t, 0, 0.35)); one(i, t, 0);
  },
  /** How far the day has gone down: 0 the hot afternoon, 1 low and golden, 2 the evening. Some days go by before the net falls: once the light goes and comes again. */
  day(i, t) { const T = this.times(i), act = this.plan.steps[i].act; return i < 6 ? 0 : act === 'net' ? track(t, [[0, 0], [0.85, 1.75], [1.75, 1]]) : i < 11 ? 1 : act === 'friends' ? track(t, [[T.day - 0.3, 1], [T.day + 2.6, 2]]) : 2; },
  /** All that comes with the second half: the light, the net, the wind of the roar, the birds that rise, fireflies and lamps. */
  night(i, t, clock) {
    const { net, evening, place, lamps, plan } = this, act = plan.steps[i].act, T = this.times(i), day = this.day(i, t), dark = this.dark; evening.light(day); const roar = act === 'roar' ? roars(t, T)[1] : 0, own = act === 'roar' ? 1 : 0; place.roar(roar); evening.rise(dark ? 1.5 : own ? t - T.roar2 + 0.1 : -1); evening.flies(clock, act === 'friends' ? smooth((t - T.day - 0.8) / 3) : act === 'kind' ? 1 : 0, place.dust);
    const how = { falls: null, slides: null, he: this.he, tremble: 0, clock, bites: [], away: 0 }; if (dark || act === 'net') { how.falls = dark ? 2 : t - falling(T); how.tremble = act === 'net' ? pulls(t, T) : 0; } else if (act === 'roar' || act === 'help') { how.falls = 99; how.tremble = 0.8 * roar; if (own) { how.clear = during(t, T.roar1 - 0.65, T.roar2 + 2.2, 0.45); how.eye = EYE.clone().sub(this.set.position).toArray(); } } else if (act === 'snip') { how.falls = 99; const G = gnawing(t, T, this.cuts); how.bites = [0, 1, 2].map((n) => { const at = this.cuts.find((c) => c[0] === n)[1]; let jolt = 0; this.touch.of(`rope${n}`, (k, l) => { jolt += Math.exp(-l * 5) * Math.sin(l * 44); }); return { worn: t > at ? 1 : G.n === n ? G.bites : 0, since: t - at, jolt }; }); how.tremble = 0.15 * (G.bites > 0 && G.bites < 1 ? 1 : 0); this.tuks(t); } else if (act === 'free') { how.falls = 99; how.slides = t - leaving(T); how.bites = [0, 1, 2].map(() => ({ worn: 1, since: 9 })); } else if (act === 'friends') { how.falls = 99; how.slides = 99; how.away = smooth(t / 1.4); how.bites = [0, 1, 2].map(() => ({ worn: 1, since: 9 })); }
    net.show(how); lamps.show(clock, (n) => (dark ? 0.5 : this.lamp(n, i, t)), place.dust, roar, clamp01(day - 1));
    if (act === 'angry') for (const h of huffs(T)) this.puff(t - h, 0.9); if (roar > 0.02) this.breath(t, roar);
  },
  /** When the game of step `i` was won: a step that is left keeps its own second. */
  won(i) { return this.khel.number === i + 1 ? this.khel.right : this.last?.i === i ? this.last.won ?? 0 : 0; },
  lamp(n, i, t) { const own = this.games[n]; return i > own ? (i === own + 1 && this.last?.i === own && t < 2 ? Math.max(smooth(t / 1.2), smooth((this.last.t + t - this.won(own) - FLY - FLIGHT + 0.1) / 0.6)) : 1) : i < own ? 0 : smooth((t - this.won(own) - FLY - FLIGHT + 0.1) / 0.6); },
  /** Two warm clouds of breath out of his nose. */
  puff(s, long) { if (s < 0 || s > long) return; const { V, lion, set, place } = this; for (const side of [-1, 1]) for (let n = 0; n < 5; n += 1) { const k = clamp01((s - n * 0.045) / (long - 0.2)); if (k <= 0 || k >= 1) continue; const e = 1 - (1 - k) ** 2; lion.headAt.localToWorld(V.set(side * (0.13 + 0.5 * e + 0.05 * n), -0.16 - 0.12 * e + 0.05 * n * e, 1.3 + 0.75 * e)).sub(set.position); const r = 0.05 + 0.17 * e; place.dust.add(V.x, V.y, V.z, r, r, '#d9bf96', 0.15 * (1 - k)); } },
  /** The roar goes out over the grass: rings of golden dust. */
  breath(t, k) { const { place } = this; for (let n = 0; n < 34; n += 1) { const q = (t * 1.5 + some(n, 91)) % 1, a = -2.6 + 3.6 * some(n, 92), r = 0.75 + 2.3 * q, s = 0.05 + 0.13 * q; place.dust.add(0.1 + Math.sin(a) * r, ROCK.top + 0.12 + 0.5 * some(n, 93) * q, -1.95 + Math.cos(a) * r * 0.6, s, s, '#f2d79c', 0.4 * k * Math.sin(Math.PI * q)); } },
  /** A small wooden "tuk" when a rope springs. */
  tuks(t) {
    const { cuts } = this, now = cuts.filter((c) => t >= c[1] && t - c[1] < 0.2).at(-1), key = now && `${now[0]}|${now[1].toFixed(2)}`; if (!key || this.tuk === key) { if (!key) this.tuk = null; return; } this.tuk = key; try { const sound = THREE.AudioContext.getContext(); if (sound.state !== 'running') return; const loud = 0.2 * this.khel.volume(), out = sound.createGain(), pan = sound.createStereoPanner(); pan.pan.value = -0.2; out.connect(pan); pan.connect(this.el.sceneEl.audioListener?.getInput?.() ?? sound.destination); const at = sound.currentTime + 0.005; for (const [f, g, d] of [[720 + 90 * now[0], 1, 0.09], [1460 + 160 * now[0], 0.35, 0.045]]) { const o = sound.createOscillator(), e = sound.createGain(); o.frequency.setValueAtTime(f * 1.25, at); o.frequency.exponentialRampToValueAtTime(f * 0.8, at + d); e.gain.setValueAtTime(0.0001, at); e.gain.exponentialRampToValueAtTime(loud * g, at + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, at + d); o.connect(e); e.connect(out); o.start(at); o.stop(at + d + 0.02); } } catch { /* Without sound the rope is still seen to spring. */ }
  },
  /** The cards on the left, and the plate with the question over them. */
  cards(i, t, sec) { const { khel, set } = this, lens = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting) || this.asIfWorn; khel.asIfWorn = this.asIfWorn; khel.show(t, sec, { lamp: this.games.indexOf(i), set: set.position, at: lens ? { x: -0.85, y: 1.42, z: -1.7, size: 0.8 } : { x: -1.0, y: 1.2, z: -1.06, size: 0.64 } }); },
  EYE, during, CORDS,
});
