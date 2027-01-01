/**
 * "A or an": an old carpenter's yard under an apple tree with two gates, a yellow one for A, a blue one for AN. A thing comes on the cart; the first letter of its word lights, the light runs to the right gate, the
 * gate opens, A or AN comes out and stands before the word.
 *
 *   kiwaad-natak.js   who does what, second by second (-kaam: what the children can do, -kadam: how animals stand and go)
 *   kiwaad-gaon.js    the plan of the yard    kiwaad-jagah.js  the place; -aangan (walls, workshop), -ped (trees), -ghaas (grass), -aasman (sky, hills), -dhoop (the light)
 *   kiwaad-darwaza.js the gates    kiwaad-batti.js  the lanterns with letters    kiwaad-lakdi.js  wood, brass, stone    kiwaad-cheez.js  cart and things
 *   kiwaad-ullu.js    the owl (-par: feathers)    kiwaad-janwar.js  cat and dog (-body, -rig, -mool)    kiwaad-log.js  the children (-tan, -chehra, -aankh, -baal)
 *   kiwaad-shabd.js   the words    kiwaad-nazar.js  from where it is seen    kiwaad-chhuo.js  touch
 *
 * Everything is a pure sum of the step's own second (lesson-seconds.js). The plan: tools/build/aan.js.
 */
import { glowStar, letGo as letKitGo, softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { Batti } from './kiwaad-batti.js';
import { letBodiesGo } from './kiwaad-body.js';
import { Cheez } from './kiwaad-cheez.js';
import { Touch } from './kiwaad-chhuo.js';
import { Gate } from './kiwaad-darwaza.js';
import { Dhoop } from './kiwaad-dhoop.js';
import { Jagah } from './kiwaad-jagah.js';
import { Janwar } from './kiwaad-janwar.js';
import { peck, strut } from './kiwaad-kadam.js';
import { letPhotosGo } from './kiwaad-lakdi.js';
import { CHILD, Log } from './kiwaad-log.js';
import { U as MU, letPicturesGo, letSpotsGo } from './kiwaad-mool.js';
import { Natak } from './kiwaad-natak.js';
import { EYE, Nazar, dark } from './kiwaad-nazar.js';
import { letGo } from './kiwaad-ped.js';
import { Words } from './kiwaad-shabd.js';
import { U, clamp01, quiet, smooth, some } from './kiwaad-stuff.js';
import { U as BU, forgetNoise, freshNoise } from './kiwaad-stuff2.js';
import { Ullu } from './kiwaad-ullu.js';

const WHO = ['raju', 'mini'], THINGS = ['apple', 'ball', 'egg', 'cat', 'umbrella', 'dog', 'owl', 'kite'];
AFRAME.registerComponent('kiwaad', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set); freshNoise();
    this.place = new Jagah(root, set); this.light = new Dhoop(root); this.log = new Log(set); this.natak = new Natak(this.plan, this.log); this.gates = { A: new Gate(set, 'A', -1), AN: new Gate(set, 'AN', 1) }; this.lamps = { A: new Batti(this.gates.A, 'A'), AN: new Batti(this.gates.AN, 'AN') }; this.cheez = new Cheez(set); this.owl = new Ullu(set); this.owl2 = new Ullu(set, 0.34, 2.5); this.beasts = { cat: new Janwar(set, 'billi'), dog: new Janwar(set, 'moti') }; this.hen = new Janwar(set, 'murgi'); this.words = new Words(set, this.plan.steps.map((s) => s.word)); Object.assign(this.natak, { beasts: this.beasts, words: this.words, grips: { A: (p) => this.gates.A.grip(p), AN: (p) => this.gates.AN.grip(p) } });
    this.touch = this.natak.touch = new Touch(this.el); this.spots = {}; for (const n of ['A', 'AN', 'raju', 'mini', ...THINGS]) this.touch.add(n, n.length < 3 ? 0.42 : 0.17, (o) => { const p = this.spots[n]; return p ? o.copy(p) : false; }); this.touch.onTouch = (n) => this.touched(n); this.game = { cards: ['A', 'AN'].map((n) => ({ name: n, group: this.gates[n].leaf })), answer: null };
    this.halo = sprites(64, softDot(), { glow: 0.35, order: 6 }); this.spark = sprites(60, glowStar(), { glow: 0.35, order: 12 }); this.drop = sprites(90, softDot(), { order: 7 }); root.add(this.halo.mesh, this.spark.mesh, this.drop.mesh); this.nazar = new Nazar(root);
    this.under = quiet(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(64), color: '#1c1206', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }), 4)); this.under.frustumCulled = false; this.under.renderOrder = 1; set.add(this.under); this.el.setObject3D('play', root);
  },
  getReady(how) { return getReady(this, how, () => this.whole()); },
  whole() { return Boolean(this.log.here && this.log.pictures && this.place.done && this.words.ready && this.lamps.A.here && this.lamps.AN.here && this.beasts.cat.built && this.beasts.dog.built && this.hen.built); },
  remove() { this.gone = true; for (const o of [this.touch, this.words, this.cheez, this.owl, this.owl2, ...Object.values(this.beasts), this.hen, ...Object.values(this.lamps), ...Object.values(this.gates), this.nazar, this.log, this.light, this.place]) o.remove(); for (const s of [this.halo, this.spark, this.drop]) { s.mesh.removeFromParent(); s.dispose(); } this.under.geometry.dispose(); this.under.material.dispose(); this.under.dispose(); letGo(); letPhotosGo(); letBodiesGo(); letPicturesGo(); letSpotsGo(); forgetNoise(); letKitGo(); this.el.removeObject3D('play'); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** A gate is touched: in the free moment the right one opens at once; every other touch makes it rattle kindly and rings its bell. */
  touched(n) { const { natak, now } = this, s = now && this.plan.steps[now.i]; if (!s || !this.gates[n]) return; if (s.thing) { const b = natak.beats(now.i); if (n === s.art && now.t > b.free && now.t < b.last) { natak.opened = { i: now.i, t: now.t }; return; } if (n === s.art && now.t > b.ask && now.t < b.end && !natak.went) { natak.went = { i: now.i, t: now.t }; return; } } natak.rattle.push({ i: now.i, t: now.t, name: n }); if (natak.rattle.length > 6) natak.rattle.shift(); },

  tick(time, delta) {
    const last = this.plan.steps.length - 1, i = Math.min(Math.max(stepNumber() - 1, 0), last), t = stepSeconds(), step = this.plan.steps[i], clock = this.starts[i] + t, { sceneEl } = this.el, { renderer, camera } = sceneEl, lens = Boolean(renderer?.xr?.isPresenting) || Boolean(this.asIfWorn), { set, natak, place } = this; if (this.now && (this.now.i !== i || t < this.now.t - 0.4)) { this.touch.fresh(); natak.opened = natak.went = null; natak.rattle = []; } this.now = { i, t }; const dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000);
    natak.lang = this.spoken(); U.beat.value = BU.beat.value = clock; if (MU?.beat) MU.beat.value = clock; U.wind.value = 0.7; const s = this.state = natak.scene(i, t, clock, lens), view = this.look ?? s.view; this.nazar.at(view, lens, camera, this.look ? 0 : dark(i, t, step.length - t, last)); { const a = (view.yaw ?? 0) + (this.turned ?? 0), c = Math.cos(a), q = Math.sin(a), [x, y, z] = view.at; set.rotation.y = a; set.position.set(EYE[0] - (x * c + z * q), EYE[1] - y, EYE[2] - (z * c - x * q)); } set.updateMatrixWorld(true); [CHILD[0], CHILD[1], CHILD[2]] = view.at;
    place.detail(lens, view); place.between(s.aside); const sunAt = this.sunAt ??= new THREE.Vector3(); sunAt.set(0, 0.9, lens ? 0.8 : 1.6); set.localToWorld(sunAt); const h = this.light.mixed(...(this.held ?? s.hour)); place.hour(h, set.rotation.y); this.light.show(h, sceneEl.object3D, { face: 1.05, at: sunAt, size: 3.1 });
    for (const n of ['A', 'AN']) { this.gates[n].show({ aside: s.aside, clock, ...s.gates[n] }); this.lamps[n].show(s.lamps[n]); } this.people(s, clock, lens); this.cheez.show(s.things); this.animals(s, clock, lens); this.words.show(s.words); this.lights(s, t, clock); this.touchable(s); this.touch.tick(dt); this.game.answer = step.thing ? (step.art === 'A' ? 0 : 1) : null;
  },
  people(s, clock, lens) {
    const { log } = this, M = this.M ??= new THREE.Matrix4(), P = this.P ??= new THREE.Vector3(), S = this.S ??= new THREE.Vector3(), Q = this.Q ??= new THREE.Quaternion(), Y = this.Y ??= new THREE.Vector3(0, 1, 0); let n = 0;
    for (const w of WHO) { const how = s.people[w], p = log.all[w]; p.shown(Boolean(how)); if (!how || !p.done) continue; if (this.setFeel) how.feel = this.setFeel; const numbers = log.numbers(w, how); p.detail(true); p.weigh(lens, lens); log.wear(w, numbers, clock); how.legs.forEach((l) => { const up = Math.max(0, l.at[1] - p.info.ankle), k = Math.max(0, 1 - up / 0.22), [x, , z] = p.toRoom([l.at[0], 0, l.at[2] + 0.03]); P.set(x, 0.006 + how.stand[1], z); Q.setFromAxisAngle(Y, how.stand[3] + (l.toe?.yaw ?? 0)); S.set(0.14 * (0.6 + 0.4 * k), 1, 0.27 * (0.5 + 0.5 * k)); this.under.setMatrixAt(n, M.compose(P, Q, S)); n += 1; }); }
    this.under.count = n; this.under.instanceMatrix.needsUpdate = true;
  },
  animals(s, clock, lens) {
    { const a = this.hen, q = s.hen; a.space.visible = Boolean(q); if (q && a.built) { a.size = 0.82; a.show(peck(strut({ ...a.STAND, x: q.at[0], y: q.at[1], z: q.at[2], yaw: q.yaw }, a.home, q.far / 0.82, {}), q.peck), { clock, far: lens ? 3 : 1 }); } }
    for (const k of ['cat', 'dog']) { const a = this.beasts[k], q = s[k]; a.space.visible = Boolean(q); if (!q || !a.built) continue; this.touch.of(k, (n, u) => { const e = smooth(u / 0.12) * (1 - smooth((u - 1.3) / 0.4)); if (n) q.pose.shake = Math.max(q.pose.shake, e); else { q.pose.head = [q.pose.head[0], q.pose.head[1] - 0.12 * e, q.pose.head[2] + 0.35 * e]; q.pose.jaw = Math.max(q.pose.jaw, 0.6 * e); } }); a.size = q.size; if (a.dim !== Boolean(q.far)) { a.dim = Boolean(q.far); a.space.traverse((m) => { if (m.isMesh) { m.userData.throws ??= m.castShadow; m.castShadow = m.userData.throws && !a.dim; } }); } a.show(q.pose, { clock, far: lens ? (q.far ? 3 : 1) : q.far }); }
    const o = s.owl; if (o) this.touch.of('owl', (n, u) => { const e = smooth(u / 0.12) * (1 - smooth((u - 1.3) / 0.4)); if (n) { o.how.ruffle = Math.max(o.how.ruffle, e); o.how.wingL = o.how.wingR = Math.max(o.how.wingL ?? 0, 0.8 * e); } else o.how.tilt = (o.how.tilt ?? 0) + 0.55 * e; }); const small = o && o.size > 1.2; this.owl.show(small ? null : o?.at ?? null, o?.yaw, o?.how); this.owl2.show(small ? o.at : null, o?.yaw, o?.how); if (o) (small ? this.owl2 : this.owl).air.scale.setScalar(o.size);
    for (const n of ['apple', 'ball', 'egg', 'umbrella', 'kite']) { const m = this.cheez.all[n]; if (m.visible) this.touch.of(n, (k, u) => { const e = Math.sin(u * 13) * Math.exp(-u * 2.4); if (k) m.position.y += 0.12 * Math.abs(e); else m.rotation.z += 0.32 * e; }); }
  },
  lights(s, t, clock) {
    const H = this.halo, f = this.spark, D = this.drop, v = this.v1 ??= new THREE.Vector3(); H.begin(); f.begin(); D.begin(); const put = (to, x, y, z, ...r) => { v.set(x, y, z); this.set.localToWorld(v); to.add(v.x, v.y, v.z, ...r); };
    /* fine sawdust drifts in the low sun, before walls and doors, never before the sky */ for (let i = 0; i < 34; i += 1) { const life = 7 + 5 * some(i, 31), q = (clock / life + some(i, 32)) % 1, n = Math.floor(clock / life + some(i, 32)), x = (some(i + n * 40, 33) - 0.5) * 5.0 + 0.5 * q, y = 0.18 + 0.72 * some(i + n * 40, 34) + 0.10 * Math.sin(clock * 0.5 + i), z = 0.35 + 1.5 * some(i + n * 40, 35), r = 0.013 + 0.012 * some(i, 36); if (Math.abs(x) < 0.30) continue; put(H, x, y, z - 0.25, r, r, '#ffdf9a', 0.55 * Math.sin(Math.PI * q) * (0.6 + 0.4 * Math.sin(clock * 1.7 + i * 2))); }
    for (const h of s.halos) { if (h.k <= 0.01) continue; const g = h.gate ? this.gates[h.gate].group.position : { x: 0, y: 0, z: 0 }; put(H, g.x + h.at[0], h.at[1], h.at[2] + 0.25, (h.big ?? 0.75) , h.big ?? 0.75, h.hue, 0.5 * h.k); } for (const p of s.sparks) for (let i = 0; i < 9; i += 1) { const q = some(i, 3) * 6.28 + clock * 2; put(f, p.at[0] + 0.16 * Math.cos(q) * (0.5 + some(i, 5)), p.at[1] + 0.14 * Math.sin(q * 1.3), p.at[2] + 0.1, 0.045, 0.045, p.hue, p.k * (0.4 + 0.6 * some(i, 7)), q); }
    if (s.rain && s.rain.k > 0.02) { const { over, R, top, k } = s.rain; for (let i = 0; i < 70; i += 1) { const x = over[0] + (some(i, 11) - 0.5) * (s.rain.wide ?? 1.3), z = over[2] + (some(i, 12) - 0.5) * (s.rain.deep ?? 0.7), r = Math.hypot(x - over[0], z - over[2]), q = (clock * (1.5 + 0.4 * some(i, 13)) + some(i, 14)) % 1, y = over[1] + 0.49 - 0.66 * q, roof = r < R ? top - 0.16 * (r / Math.max(R, 0.01)) ** 2 : -9; if (y < roof) continue; put(D, x, y, z, 0.007, 0.075, '#dfeaf0', 0.50 * k); } }
    if (s.drops && s.drops.k > 0.02) { const { at, k } = s.drops; for (let i = 0; i < 60; i += 1) { const life = 0.55, q = ((t + some(i, 21) * life) % life) / life, a = some(i, 22) * 6.28, sp = 0.25 + 0.35 * some(i, 23), up = 0.18 * some(i, 24), x = at[0] + Math.cos(a) * (0.12 + sp * q), y = at[1] + 0.1 + up * q * 1.6 - 0.75 * q * q, z = at[2] + 0.10 + Math.sin(a) * 0.3 * q; if (y < 1.0) put(D, x, y, z, 0.013, 0.030, '#a9bcc4', 0.7 * k * (1 - q), a); } }
    H.end(); f.end(); D.end();
  },
  touchable(s) {
    const { spots, set, log } = this, put = (n, at) => { if (!at) { spots[n] = null; return; } const q = spots[n] ??= new THREE.Vector3(); q.set(...at); set.localToWorld(q); }; for (const w of WHO) { const p = log.all[w]; put(w, s.people[w] && p.done && p.chestTo ? p.toRoom(p.onChest(0, p.info.chest + 0.21, 0.03)) : null); } /* when all stand in their rooms, a gate is touched at its open door, so that each thing can be touched too */ const open = this.plan.steps[this.now.i].act === 'goodbye' ? 0.86 : 0; for (const n of ['A', 'AN']) put(n, [this.gates[n].group.position.x + (n === 'A' ? -open : open), 0.72, 0.05]);
    for (const n of THINGS) { const m = this.cheez.all[n]; if (m) put(n, m.visible ? [m.position.x, m.position.y + (n === 'umbrella' ? 0.42 : 0), m.position.z] : null); else { const q = n === 'owl' ? s.owl?.at : s[n] && [s[n].pose.x, s[n].pose.y, s[n].pose.z]; put(n, q ? [q[0], q[1] + (n === 'owl' ? 0.2 : 0.28), q[2]] : null); } } void clamp01;
  },
});
