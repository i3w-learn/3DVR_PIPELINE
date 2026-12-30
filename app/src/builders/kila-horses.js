/**
 * The king's two horses: a brown and white one, and a white one behind it.
 *
 * The horse is the project's own real one (realhorse.glb). It stands, walks and
 * bends down by three clips of its own; here they are laid over each other at the
 * second the lesson is at, so a horse is always the same at the same moment. How
 * far its legs are in their step follows from the way it has gone: no hoof slides.
 *
 * On top of that come its small doings: the head goes down to somebody, nods,
 * shakes; an ear turns; a foot stamps; the mouth opens when it calls.
 *
 * What it wears is made for it: a cloth with gold flowers, cut on its own back,
 * a band with bells round the breast, a plume between the ears.
 */
import { finished, sprites } from './finish-kit.js';
import { net } from './jadu-face.js';
import { thin, thinned } from './kila-thin.js';
import { G } from './kila-fort.js';
import { blend, clamp01, mix, smooth, some, TAU } from './sawan-stuff.js';
import { ringAt, songTimes } from './kila-song.js';

const after = (t, from, over = 0.3) => smooth((t - from) / over), during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** One round of its four feet takes it so far, in metres. */
const STRIDE = 1.32, FLOW = 1.3;
/** The clips are split: what the neck and the head do may be another clip than what the body does, so no foot slides when the head goes down. */
const NECK = /Neck|Head|Jaw|Lip|Ear|Eye|Tongue/;
/** Where the two come in, where they stop beside him, and where they wait while the men are there: [x, z, how it is turned]. */
const YAW = -0.96, GATE = [[2.5, -9.7], [2.9, -11.6]], BESIDE = [[2.14, -2.6, YAW - 0.04], [3.8, -3.45, YAW + 0.12]], BEHIND = [[3.95, -3.6, YAW], [5.3, -4.15, YAW + 0.1]];
/** In the evening the brown one stands behind the steps where Humpty sits, the white one behind the men. */
const LATE = [[-1.5, -3.72, -0.12], BEHIND[1]];
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), V = new THREE.Vector3();

/** Its coat: chestnut and white as it is, or nearly white all over. */
function coat(m, white, u) {
  m.roughness = 0.7; m.metalness = 0; m.envMapIntensity = 0.5;
  m.onBeforeCompile = (s) => {
    s.uniforms.pale = { value: white }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float pale;').replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.55, 0.15)); vec3 warm = c * mix(vec3(1.75, 1.35, 1.1), vec3(1.5, 1.44, 1.34), smoothstep(0.12, 0.4, l)); vec3 light = mix(vec3(0.46, 0.42, 0.38), vec3(0.8, 0.75, 0.67), smoothstep(0.0, 0.17, l)); diffuseColor.rgb = mix(warm, light, pale); }`)
      .replace('#include <opaque_fragment>', `{ float away = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.8, 0.55) * away * 0.55; }\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'kila-horse'; return m;
}

class Horse {
  constructor(set, el, n) {
    this.n = n; this.bent = new Map(); this.group = new THREE.Group(); this.group.visible = false; set.add(this.group); const loader = new THREE.GLTFLoader(), draco = el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    loader.load('assets/models/realhorse.glb', (gltf) => { if (!this.gone) this.dress(gltf); }, undefined, (e) => console.error('[kila] could not load the horse', e));
  }
  dress({ scene, animations }) {
    const { n } = this, bones = this.bones = {}; this.scene = scene; let body = null;
    scene.traverse((o) => {
      if (o.isBone) bones[o.name.replace(/_\d+$/, '').replace(/_\d+$/, '').replace(/^BN_/, '')] = o;
      if (!o.isMesh) return; const what = o.material.name; o.frustumCulled = false; o.userData.castShadow = false; o.userData.receiveShadow = false; o.castShadow = o.receiveShadow = false;
      if (what === 'Horseshoe' || (what === 'Saddle' && o.geometry.index.count > 3600)) { o.visible = false; return; }
      if (what === 'Horse') { body = o; coat(o.material, n ? 0.92 : 0); }
      else if (what === 'Hair') { Object.assign(o.material, { alphaTest: 0.42, transparent: false, side: THREE.DoubleSide, roughness: 0.75, metalness: 0 }); o.material.color.set(n ? '#f3e6d0' : '#6b4630'); }
      else if (what === 'Cornea') { o.material.color.set('#0a0504'); o.material.roughness = 0.12; } else { o.material.color.set(n ? '#b8735c' : '#c9a07a'); o.material.roughness = 0.6; }
    });
    this.mixer = new THREE.AnimationMixer(scene); this.acts = Object.fromEntries(animations.map((a) => { const half = (neck) => { const act = this.mixer.clipAction(new THREE.AnimationClip(a.name + neck, a.duration, a.tracks.filter((k) => NECK.test(k.name) === neck))); act.play(); act.setEffectiveWeight(0); return act; }; return [/eat/i.test(a.name) ? 'eat' : /walk/i.test(a.name) ? 'walk' : 'idle', { body: half(false), neck: half(true), long: a.duration }]; }));
    this.clips({}, 0, 0); this.stood = ['L_UpperArm', 'R_UpperArm', 'L_Thigh', 'R_Thigh'].filter((b) => bones[b]).map((b) => [bones[b], bones[b].quaternion.clone()]); scene.updateMatrixWorld(true); this.wear(body); body.geometry.setIndex(thin(body.geometry, n ? 0.5 : 0.72)); this.group.add(scene); this.ready = true;
  }
  /** In the idle clip it looks far to one side and then to the other: how far it looks is which second of it is taken. */
  clips({ walk = 0, down = 0, side = 0, trot = 0 }, clock, round) {
    // The clips only write a joint that has changed since the last time: whatever was bent on top of them is taken back first.
    for (const [b, q] of this.bent) b.quaternion.copy(q); this.bent.clear();
    const { idle, walk: w, eat: e } = this.acts, at = (o, time, body, neck) => { for (const [k, much] of [['body', body], ['neck', neck]]) { o[k].time = ((time % o.long) + o.long) % o.long; o[k].setEffectiveWeight(Math.max(0.0001, much)); } };
    at(idle, 0.1 * Math.sin(clock * 0.7 + this.n * 2) - 0.75 * side, 1 - walk, (1 - walk) * (1 - down)); at(w, round * w.long, walk, walk * (1 - down)); at(e, 0.12 + 0.07 * Math.sin(clock * 3.1), 0, down); this.mixer.update(0);
    // A trot reaches further than the walk of the clip.
    if (trot > 0.01) for (const [b, q] of this.stood ?? []) { this.keep(b); b.quaternion.copy(Q0.copy(q).slerp(b.quaternion, 1 + 0.6 * trot)); }
  }
  /** The cloth on its back: laid on the horse's own skin, from the withers to the croup and down both sides. */
  wear(body) {
    const color = this.n ? '#15356e' : '#a01f24', ray = new THREE.Raycaster(), rows = 9, cols = 14, mid = new THREE.Vector3(0, 1.02, 0), spine = this.bones.Spine_01 ?? this.bones.Spine_02, at = (i, j, off) => { const k = i / rows, f = (j / cols) * 2 - 1, a = f * 1.72, z = mix(-0.5, 0.3, k), out = V.set(Math.sin(a), Math.cos(a), 0).clone(); ray.set(mid.clone().setZ(z).addScaledVector(out, 1.1), out.clone().negate()); ray.far = 1.1; const hit = ray.intersectObject(body)[0], r = hit ? 1.1 - hit.distance : 0.3, wave = 0.008 * Math.sin(k * 15) * smooth((Math.abs(f) - 0.55) / 0.3); return mid.clone().setZ(z).addScaledVector(out, Math.max(0.2, r) + off + wave + 0.012 * smooth((Math.abs(f) - 0.75) / 0.25)); };
    body.updateMatrixWorld(true); body.geometry.computeBoundingSphere(); body.computeBoundingSphere?.(); const grid = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols + 1 }, (_, j) => at(i, j, 0.017)));
    const geo = (pick, r, c, spread) => net(r, c, (i, j) => pick(i, j).toArray(), { spread }), hem = (edge) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), edge.length * 2, 0.0085, 5), parts = [{ geometry: geo((i, j) => grid[i][j], rows, cols, [0.8, 1.2]), color, kind: 'velvet', print: { of: 'kilaButi', w: 0.16, h: 0.16 } }];
    // A broad gold border all round, a hair over the cloth, and cord along its edges.
    const lift = (p, q, k) => p.clone().lerp(q, k).add(V.set(p.x, p.y - 1.02, 0).normalize().multiplyScalar(0.004)); for (const [a, b] of [[(j) => grid[0][j], (j) => grid[1][j]], [(j) => grid[rows][j], (j) => grid[rows - 1][j]]]) { parts.push({ geometry: geo((i, j) => lift(a(j), b(j), i ? 0.75 : 0), 1, cols, [0.06, 1.2]), color: '#e0a63c', kind: 'silk' }, { geometry: hem(Array.from({ length: cols + 1 }, (_, j) => a(j).clone())), color: '#f2c65a', kind: 'silk' }); }
    for (const [a, b] of [[0, 1], [cols, cols - 1]]) { parts.push({ geometry: geo((i, j) => lift(grid[j][a], grid[j][b], i ? 0.8 : 0), 1, rows, [0.08, 0.8]), color: '#e0a63c', kind: 'silk' }, { geometry: hem(Array.from({ length: rows + 1 }, (_, i) => grid[i][a].clone())), color: '#f2c65a', kind: 'silk' }); for (let i = 0; i <= rows; i += 1) parts.push({ geometry: new THREE.ConeGeometry(0.013, 0.06, 5), matrix: new THREE.Matrix4().makeRotationX(0).setPosition(grid[i][a].x, grid[i][a].y - 0.03, grid[i][a].z), color: '#f2c65a', kind: 'silk' }); }
    const cloth = thinned(finished(parts, { casts: false, takes: false }), this.n ? 0.3 : 0.68); this.on(spine, cloth);
    // A band with bells round the breast: on the skin, in front of the shoulders.
    const band = [], from = new THREE.Vector3(0, 1.0, 0.36); for (let i = 0; i <= 12; i += 1) { const a = mix(-1.15, 1.15, i / 12), out = new THREE.Vector3(Math.sin(a), -0.02, Math.cos(a)); ray.set(from.clone().addScaledVector(out, 0.9), out.clone().negate()); ray.far = 0.9; const hit = ray.intersectObject(body)[0]; band.push(from.clone().addScaledVector(out, (hit ? 0.9 - hit.distance : 0.2) + 0.012).add(V.set(0, 0.12 * Math.abs(Math.sin(a)) ** 1.5, 0))); }
    const bells = [{ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(band), 26, 0.014, 5), color, kind: 'velvet' }]; band.forEach((p, i) => { if (i % 2 === 0) bells.push({ geometry: new THREE.SphereGeometry(0.021, 8, 6), matrix: new THREE.Matrix4().setPosition(p.x, p.y - 0.032, p.z + 0.006), color: '#f0bb4a', kind: 'brass' }); }); this.on(this.bones.Spine_03 ?? spine, thinned(finished(bells, { casts: false, takes: false }), this.n ? 0.4 : 0.6));
    // The plume: soft feathers that stand up between the ears.
    const head = this.bones.Head_00, ears = [this.bones.L_Ear_00, this.bones.R_Ear_00].map((b) => b.getWorldPosition(new THREE.Vector3())), top = ears[0].clone().add(ears[1]).multiplyScalar(0.5), feathers = []; for (let i = 0; i < 7; i += 1) { const a = (i / 7) * TAU, lean = i === 6 ? 0 : 0.42, long = i === 6 ? 0.25 : 0.19, g = net(6, 6, (r, c) => { const k = r / 6, b = (c / 6) * TAU, w = 0.024 * Math.sin(Math.PI * Math.min(1, k * 0.94 + 0.06)) ** 0.7; return [Math.cos(b) * w, k * long, Math.sin(b) * w * 0.55 + 0.05 * k * k]; }, { ring: true }); feathers.push({ geometry: g, matrix: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean, a, 0, 'YXZ')), color: i % 2 ? '#fff3dc' : this.n ? '#2f66b8' : '#d2332c', kind: 'fine', shade: [0.75, 1.1] }); }
    feathers.push({ geometry: new THREE.SphereGeometry(0.026, 10, 7), color: '#f0bb4a', kind: 'brass' }); const plume = thinned(finished(feathers, { casts: false, takes: false }), 0.5); plume.position.copy(top).add(V.set(0, 0.015, 0.0)); this.on(head, plume, true);
  }
  /** Fasten something to a bone where it is now. */
  on(bone, mesh) { mesh.frustumCulled = false; mesh.updateMatrix(); bone.updateWorldMatrix(true, false); const m = new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(new THREE.Matrix4().copy(this.scene.matrixWorld).multiply(mesh.matrix)); m.decompose(mesh.position, mesh.quaternion, mesh.scale); bone.add(mesh); }
  keep(b) { if (!this.bent.has(b)) this.bent.set(b, b.quaternion.clone()); }
  /** Turn a bone round an axis of the horse (x: to its left, y: up, z: forward). */
  bend(name, axis, angle) { const b = this.bones[name]; if (!b || Math.abs(angle) < 0.0005) return; this.keep(b); b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(Q0); this.group.getWorldQuaternion(Q1); const a = V.copy(axis).applyQuaternion(Q1).applyQuaternion(Q0.invert()); b.quaternion.premultiply(Q1.setFromAxisAngle(a, angle)); }

  /** `s`: x, z, turn, gone (metres), walk 0..1, down 0..1 (the head), side (the head to its left), nod, lift [left, right fore foot], call 0..1, shake, up (the head raised), hop. */
  show(s, clock) {
    const { group } = this; group.visible = s.seen > 0.5; if (!this.ready || !group.visible) return; const round = s.gone / STRIDE;
    group.position.set(s.x, G + s.hop + 0.028 * s.trot * Math.abs(Math.sin(round * TAU)), s.z); group.rotation.set(0, s.turn, 0); this.clips(s, clock, round);
    for (const n of ['Neck_01', 'Neck_02', 'Neck_03']) this.bend(n, X, (s.nod * 0.22 - s.up * 0.12)); this.bend('Head_00', X, s.nod * 0.25 - s.call * 0.22 - s.up * 0.1); this.bend('Head_00', Z, s.shake * 0.24 * Math.sin(clock * 21)); this.bend('Neck_02', Z, s.shake * 0.1 * Math.sin(clock * 21 - 0.6)); this.bend('Jaw', X, s.call * 0.34);
    const flick = (k) => Math.max(0, Math.sin(clock * 0.83 + k * 2.1 + this.n)) ** 14; for (const [k, side] of [['L_Ear_00', 1], ['R_Ear_00', -1]]) this.bend(k, Y, side * (0.5 * flick(side) - 0.3 * s.call));
    ['L', 'R'].forEach((side, i) => { const e = s.lift[i]; if (e > 0.001) { this.bend(`${side}_UpperArm`, X, -0.75 * e); this.bend(side === 'L' ? 'l_Forearm' : 'R_Forearm', X, 1.35 * e); this.bend(`${side}_Hand`, X, 0.5 * e); } });
  }
  /** Where its nose is, in the room. */
  nose(out) { const b = this.bones?.UP_Lip; return b ? b.getWorldPosition(out) : null; }
  dispose() { this.gone = true; this.group.removeFromParent(); }
}

const STILL = { x: 0, z: 0, turn: 0, gone: 0, walk: 0, trot: 0, down: 0, side: 0, nod: 0, lift: [0, 0], call: 0, shake: 0, up: 0, hop: 0, seen: 1 };
/** Along a line from a to b between two seconds; it sets off and stops softly. `back`: it goes backwards. */
function line(t, t0, t1, a, b, { from = true, to = true } = {}) { const k = clamp01((t - t0) / (t1 - t0)), e = from && to ? smooth(k) : to ? 1 - (1 - k) * (1 - k) * (1.55 - 0.55 * (1 - k)) : k, far = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: mix(a[0], b[0], e), z: mix(a[1], b[1], e), gone: far * e, k, way: Math.atan2(b[0] - a[0], b[1] - a[1]), far }; }

export class Horses {
  constructor(set, el) { this.set = set; this.all = [0, 1].map((n) => new Horse(set, el, n)); this.now = [0, 1].map(() => ({ ...STILL, seen: 0 })); this.breath = []; }
  get ready() { return this.all.every((h) => h.ready); }

  act(plan, i, t, world) {
    this.world = world; const last = t < FLOW ? world.origin(i) : null, clock = world.clock(i, t); this.puffs = [];
    this.all.forEach((h, n) => { let s = this.state(plan, i, t, n); if (last) { const a = this.state(plan, last.i, last.t + t, n), seen = Math.max(a.seen, s.seen); if (a.seen < 0.5) a.x = s.x, a.z = s.z, a.turn = s.turn; else if (s.seen < 0.5) Object.assign(s, { x: a.x, z: a.z, turn: a.turn }); s = blend(a, s, smooth(t / FLOW)); s.seen = last.i < 3 && i >= 3 ? s.seen : seen; } this.now[n] = s; h.show(s, clock); });
  }
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; }

  /** Small doings while it only stands: it nods, stamps, shakes its head, looks about; never both the same. */
  idle(s, n, clock, e = 1) {
    const c = clock + n * 5.3, all = 11.7, at = c % all, on = (a, b) => during(at, a, b, 0.25) * e; s.nod += on(1.2, 2.6) * (0.5 + 0.5 * Math.sin((at - 1.2) * 9)); s.shake += on(4.6, 5.5); const lift = on(7.0, 8.0) * Math.abs(Math.sin((at - 7) * Math.PI * 2)); s.lift = n ? [lift, 0] : [0, lift]; s.side += 0.4 * on(8.6, 10.6) * (n ? 1 : -1); return s;
  }
  state(plan, i, t, n) {
    const step = plan.steps[i], clock = this.world.clock(i, t), s = { ...STILL, lift: [0, 0] }; if (i < 3) return { ...s, seen: 0, x: GATE[n][0], z: GATE[n][1] }; const at = (p) => Object.assign(s, { x: p[0], z: p[1], turn: p[2] });
    if (step.act === 'horses') return this.come(s, step, t, n, clock);
    if (step.act === 'men') { at(BEHIND[n]); this.idle(s, n, clock, after(t, 3.4, 0.6)); const salute = this.sec(step.at.stop); s.up += during(t, salute, salute + 1.6, 0.3); return s; }
    if (step.act === 'bye') { at(LATE[n]); if (n) s.seen = 0; this.idle(s, n, clock, 0.6); const B0 = this.sec(step.at.bye); if (n === 0) { s.down = 0.34 * during(t, B0 + 3.4, B0 + 5.4, 0.8); s.side = 0; } s.nod += 0.7 * during(t, B0 - 0.1, B0 + 1.8, 0.3) * (0.5 + 0.5 * Math.sin((t - B0) * 8 + n)); return s; }
    // In the song they step on the spot, one fore foot and then the other, on their line and in the dance; and then they walk to their places for the evening.
    if (step.act === 'all') {
      const S = songTimes(step), R = ringAt(step, t), t0 = S.leaves + 0.2 + 0.3 * n, t1 = t0 + [5.2, 3.6][n], l = line(t, t0, t1, BEHIND[n], LATE[n]), e = Math.max(...S.verses.map((V) => during(t, V.gallop - 0.1, V.march + 0.1, 0.25)), R.on, 0.6 * during(t, S.verses[1].to, S.chord, 0.3)), beat = ((t - S.first) / S.beat) * Math.PI, /* The second one stays at the side, out of the picture. */ go = n ? 0 : during(t, t0, t1, 0.3), turn = n ? 0 : after(t, t0 - 0.1, 1.0) * (1 - after(t, t1 - 1.4, 1.4)); Object.assign(s, { x: l.x, z: l.z, gone: l.gone, walk: go, turn: mix(mix(BEHIND[n][2], LATE[n][2], after(t, t1 - 1.6, 1.6)), l.way, turn) });
      s.lift = [0.75 * e * Math.max(0, Math.sin(beat)), 0.75 * e * Math.max(0, -Math.sin(beat))]; s.nod += 0.55 * e * (0.5 + 0.5 * Math.cos(beat * 2 + n)); s.up += 0.5 * e; s.hop = 0.018 * e * Math.abs(Math.sin(beat)); const felt = this.world.touch(n ? 'horse2' : 'horse', t); if (felt >= 0) { s.up += 0.9 * during(felt, 0, 0.9, 0.2); s.call += during(felt, 0.1, 0.95, 0.2); s.shake += during(felt, 0.7, 1.5, 0.2); } for (const V of S.verses) s.up += 0.8 * during(t, V.men - 0.3, V.put, 0.3); return this.idle(s, n, clock, (1 - e) * (1 - go));
    }
    // While they mend him the horses give way a little, so that everybody is seen.
    const away = [BEHIND[n][0] + 0.75, BEHIND[n][1] - 0.15]; if (step.act === 'together' || step.act === 'hug') { const go = step.act === 'hug', l = go ? line(t, 0.1, 1.3, away, BEHIND[n]) : line(t, 0.05, 1.25, BEHIND[n], away); Object.assign(s, { x: l.x, z: l.z, turn: BEHIND[n][2], gone: go ? l.gone : -l.gone, walk: during(t, 0.05, 1.3, 0.25) }); this.idle(s, n, clock, after(t, 1.4, 0.5)); } else { at(BEHIND[n]); this.idle(s, n, clock); } if (step.act === 'hug') { const y = this.sec(step.at.smiled), e = during(t, y + 0.1, y + 1.9, 0.3); s.nod += (0.5 + 0.5 * Math.sin((t - y) * 11 + n)) * e; s.shake *= 1 - e; } return s;
  }
  /** They trot in from the gate, stop round him; the first bends down to him, sniffs, and blows the straw off his head; the second calls. */
  come(s, step, t, n, clock) {
    const t1 = [2.7, 3.35][n], a = GATE[n], b = BESIDE[n], bend = [b[0] + 0.5, b[1] - 1.7], first = line(t, -0.25 - n * 0.1, t1 - 0.62, a, bend, { from: false, to: false }), last = line(t, t1 - 0.62, t1, bend, b, { from: false }), on = t > t1 - 0.62, l = on ? last : first; Object.assign(s, { x: l.x, z: l.z, gone: on ? first.far + last.gone : first.gone, walk: 1 - after(t, t1 - 0.2, 0.35), trot: 1 - after(t, t1 - 0.45, 0.3) }); const w0 = first.way, w1 = b[2]; s.turn = mix(w0, w1, after(t, t1 - 0.95, 0.95));
    const M = step.means?.[this.world.lang], sniff = step.at.sniff, blow = step.at.blow, neigh = step.at.neigh; s.up += during(t, t1 - 0.3, t1 + 0.7, 0.3); s.shake += 0.8 * during(t, t1 + 0.25, t1 + 0.9, 0.2);
    if (n === 0) { const e = during(t, sniff, blow + 0.75, 0.6); s.down = 0.92 * e; s.nod += 0.12 * e * Math.sin(t * 8); s.nod -= 0.35 * during(t, blow - 0.25, blow + 0.05, 0.14); s.nod += 0.3 * during(t, blow, blow + 0.35, 0.12); s.lift = [0, during(t, 5.6, 6.6, 0.3) * Math.abs(Math.sin((t - 5.6) * TAU))]; }
    else { s.lift = [during(t, 3.7, 4.5, 0.25) * Math.abs(Math.sin((t - 3.7) * TAU)), 0]; s.nod += 0.6 * during(t, 4.5, 5.4, 0.3) * (0.5 + 0.5 * Math.sin(t * 10)); const c = during(t, neigh - 0.12, neigh + 1.25, 0.25); s.call = c * (0.8 + 0.2 * Math.sin(t * 34)); s.up += 0.9 * c; }
    if (M) s.up += 0.4 * during(t, M[0] + 0.3, M[1], 0.3); this.idle(s, n, clock, after(t, 7.4, 0.8));
    // When it is the child's turn they step back, so that the ground before them is free for the cards.
    const g = this.sec(step.yours) - 0.35 + 0.25 * n; if (t > g) { const back = line(t, g, g + 1.8, BESIDE[n], BEHIND[n]); Object.assign(s, { x: back.x, z: back.z, turn: mix(BESIDE[n][2], BEHIND[n][2], smooth(back.k)), gone: -back.gone, walk: during(t, g, g + 1.8, 0.25) }); } return s;
  }
  /** Dust at the hooves while they come: a cloud where each foot was, seconds since then. */
  dust(plan, i, t) { const step = plan.steps[i]; if (step.act !== 'horses') return []; const list = []; for (let q = 0; q < 6; q += 1) { const n = q % 2, at = 0.25 + q * 0.36; if (t < at) break; const s = this.come({ ...STILL, lift: [0, 0] }, step, at, n, 0); list.push([s.x, G + 0.02, s.z - 0.35, t - at, 1.25 + 0.1 * q]); } return list; }
  dispose() { for (const h of this.all) h.dispose(); }
}
export { BESIDE, BEHIND };
