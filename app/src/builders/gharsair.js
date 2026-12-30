/**
 * A walk past eight houses: the play of the "types of houses" lesson
 * (app/stages/gharyatra.json, written by tools/build/housetypes.js).
 *
 * One low oval stand close to the child, one pale round of light behind it.
 * A boy with a small backpack walks on the spot at the left while the houses
 * go by: the last one slides off behind him, the next comes to the front of
 * the stand at the right. Each house arrives whole as it is named, and is then
 * made again before the child's eyes out of what the voice says it is made of.
 *
 * `acts` names what happens on each step, in step order; each is a method
 * below. Everything drawn is worked out from the seconds since the step began,
 * so a pause holds it still and every headset shows the same.
 *
 * WORDS holds the second at which the voice says each word an act waits for,
 * in each of the four languages (read off the clips' own loudness).
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { place } from './terrain.js';
import { armTo, backpack, blink, breathe, clap, faceTo, look, person, reachFor, rest, stride, thumbs, thumbsStand, thumbUp, unmake, wave } from './gharfolk.js';
import { makeHouses, mesh, paint, smooth, spring } from './gharghar.js';

const ACTS = ['hello', 'hut', 'pucca', 'flats', 'boat', 'igloo', 'tent', 'stilt', 'tree', 'all'];
const ORDER = ['hut', 'pucca', 'flats', 'boat', 'igloo', 'tent', 'stilt', 'tree'];

const WORDS = {
  en: { hello: { many: 2.0, go: 3.9 }, hut: { mud: 2.1, straw: 2.6 }, pucca: { bricks: 2.8, cement: 3.4, strong: 4.6 }, flats: { families: 1.8, above: 3.45 }, boat: { floats: 2.3, live: 3.9 }, igloo: { blocks: 2.6 }, tent: { cloth: 2.2, carry: 3.8 }, stilt: { poles: 2.5, water: 4.1 }, tree: { high: 2.85 }, all: { many: 1.1, ask: 2.6 } },
  hi: { hello: { many: 2.3, go: 4.55 }, hut: { mud: 1.8, straw: 3.0 }, pucca: { bricks: 2.0, cement: 2.95, strong: 4.6 }, flats: { families: 2.1, above: 3.1 }, boat: { floats: 2.9, live: 5.15 }, igloo: { blocks: 1.8 }, tent: { cloth: 1.8, carry: 3.6 }, stilt: { poles: 2.6, water: 5.1 }, tree: { high: 2.95 }, all: { many: 0.95, ask: 2.45 } },
  mr: { hello: { many: 2.3, go: 5.3 }, hut: { mud: 1.9, straw: 2.8 }, pucca: { bricks: 2.2, cement: 3.2, strong: 5.5 }, flats: { families: 2.5, above: 3.7 }, boat: { floats: 2.5, live: 4.4 }, igloo: { blocks: 1.9 }, tent: { cloth: 1.9, carry: 4.0 }, stilt: { poles: 2.65, water: 5.25 }, tree: { high: 3.45 }, all: { many: 1.1, ask: 2.45 } },
  or: { hello: { many: 2.6, go: 5.6 }, hut: { mud: 2.4, straw: 3.3 }, pucca: { bricks: 2.75, cement: 3.8, strong: 6.4 }, flats: { families: 2.9, above: 4.0 }, boat: { floats: 3.1, live: 5.3 }, igloo: { blocks: 2.1 }, tent: { cloth: 2.0, carry: 4.3 }, stilt: { poles: 3.4, water: 6.5 }, tree: { high: 3.75 }, all: { many: 0.9, ask: 3.1 } },
};

/** The language the class is hearing: the folder of the clip that is playing, or else the page's own. */
function language() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip?.src ?? clip))?.[1] ?? document.body.dataset.lang;
  return WORDS[lang] ? lang : 'en';
}

/* ------------------------------------------------------------ the places -- */

const FLOOR = 0.42;
const STAND = { z: -2.98, rx: 2.5, rz: 1.18 };
/** Where the house of the step stands, and where the boy stands to look at it. */
const HERE = { x: 0.88, z: -2.95 };
const SPOT = { x: -1.06, z: -2.2, face: 0.62 };
const TENT = { a: 0.2, b: 1.24, z: -3.0, turnA: 0.5, turnB: 0.22 };
/** The igloo stands further back: its way in comes out a long way to the front. */
const ICE = -3.2;
/** The flats stand bigger than they are made, and further back, so that the families in them are seen. */
const BIG = { flats: 1.3 }, BACK = { igloo: ICE, flats: -3.2 };
const KID = 1.12;
const UP = 0.6;

const BOY = {
  leg: 0.31, torso: 0.3, head: 0.235, wide: 0.135, arm: 0.34, dress: 'tee', hair: 'boy', skin: '#cf8f5e', nose: '#c07f50',
  locks: '#2a1a14', top: '#f6b52e', bottom: '#2f6fb3', trim: '#f6b52e', shoe: '#c8452f', seed: 0.4,
};
const MAN = {
  leg: 0.56, torso: 0.44, head: 0.2, wide: 0.17, arm: 0.5, dress: 'shirt', hair: 'short', skin: '#c07f50', nose: '#b07243',
  locks: '#2a1a14', top: '#3f9b8f', bottom: '#5b4a7a', trim: '#e8fbf5', shoe: '#5a3a26', brows: '#2a1a14', moustache: { color: '#2a1a14' }, seed: 1.7,
};

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
/** Up over `a`, down over `b`, both a third of a second. */
const during = (t, a, b, soft = 0.35) => smooth((t - a) / soft) * (1 - smooth((t - b) / soft));
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion();

/* ---------------------------------------------------------- things of the set -- */

/** An oval plate with a soft edge: its top at 0. */
function oval(rx, rz, tall, color, side, seg = 72) {
  const g = new THREE.CylinderGeometry(1, 1, tall, seg, 1);
  return [
    { geometry: g, matrix: place(0, -tall / 2, 0, { sx: rx, sz: rz }), color: side, shade: [0.86, 1] },
    { geometry: new THREE.CircleGeometry(1, seg), matrix: place(0, 0.003, 0, { rx: -Math.PI / 2, sx: rx, sy: rz }), color },
  ];
}

/** A pool under the house, its shore a little wavy; the boy's side of the stand stays dry. */
function poolShape() {
  const s = new THREE.Shape(), N = 72;
  for (let i = 0; i <= N; i += 1) {
    const a = (i / N) * Math.PI * 2, r = 1 + 0.022 * Math.sin(a * 5 + 0.6), x = 0.92 + 1.38 * r * Math.cos(a), y = 0.97 * r * Math.sin(a);
    if (i) s.lineTo(x, y); else s.moveTo(x, y);
  }
  return s;
}

AFRAME.registerComponent('gharsair', {
  schema: {
    acts: { type: 'string', default: ACTS.join(' ') },
    glow: { type: 'color', default: '#fff4dc' },
    stand: { type: 'color', default: '#fbdca4' },
    side: { type: 'color', default: '#eab873' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    const root = new THREE.Group();
    this.root = root;
    const made = makeHouses();
    Object.assign(this, made);
    this.mats = made.materials;
    const own = (m) => { this.mats.push(m); return m; };

    // The pale round of light behind, and the stand.
    const glow = new THREE.Mesh(new THREE.CircleGeometry(3.15, 72), own(new THREE.MeshBasicMaterial({ color: this.data.glow, fog: false, toneMapped: false })));
    this.glow = glow;
    this.warm = new THREE.Color(this.data.glow);
    this.cold = new THREE.Color('#8cc4e6');
    glow.position.set(1.6, 1.62, -5.6);
    glow.userData.castShadow = false;
    root.add(glow);
    const stand = mesh([...oval(STAND.rx, STAND.rz, 0.5, this.data.stand, this.data.side), { geometry: new THREE.TorusGeometry(1, 0.02, 8, 80), matrix: place(0, -0.02, 0, { rx: Math.PI / 2, sx: STAND.rx, sy: STAND.rz }), color: '#fff3da' }], this.shared);
    stand.position.set(0, FLOOR, STAND.z);
    root.add(stand);

    // Grounds that come with a house.
    this.water = new THREE.Group();
    const flat = (shape, deep) => { const g = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; };
    const sea = own(new THREE.MeshStandardMaterial({ color: '#3fa9dc', roughness: 0.22, metalness: 0, transparent: true, opacity: 0.86 }));
    this.pool = new THREE.Mesh(flat(poolShape(), 1), sea);
    this.pool.userData.castShadow = false;
    this.pool.userData.receiveShadow = true;
    this.water.add(this.pool);
    this.water.position.set(0, FLOOR + 0.004, STAND.z);
    this.lines = own(new THREE.MeshBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.75, depthWrite: false }));
    this.ripples = Array.from({ length: 4 }, () => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 5, 56), own(this.lines.clone()));
      r.rotation.x = Math.PI / 2;
      r.userData.castShadow = false;
      this.water.add(r);
      return r;
    });
    this.glints = Array.from({ length: 9 }, (_, i) => {
      const g = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.16 + 0.05 * (i % 3), 3, 6), this.lines);
      g.rotation.z = Math.PI / 2;
      g.userData.castShadow = false;
      this.water.add(g);
      return g;
    });
    root.add(this.water);

    this.snow = new THREE.Group();
    const drift = own(paint({ roughness: 1, emissive: new THREE.Color('#bcd9ee'), emissiveIntensity: 0.12 }));
    this.snow.add(mesh([
      [-0.08, 0, 1.24, 0.84, 0.07], [-0.95, 0.25, 0.4, 0.34, 0.12], [0.86, 0.26, 0.36, 0.34, 0.13], [0.6, 0.6, 0.44, 0.26, 0.09], [-0.6, 0.6, 0.5, 0.26, 0.08], [0.95, -0.3, 0.38, 0.4, 0.2], [-1.0, -0.3, 0.4, 0.4, 0.17],
    ].map(([x, z, rx, rz, h]) => ({ geometry: new THREE.SphereGeometry(1, 30, 8, 0, Math.PI * 2, 0, Math.PI / 2), matrix: place(x, 0, z, { sx: rx, sy: h, sz: rz }), color: '#f6fbff', shade: [0.86, 1] })), drift));
    this.snow.position.set(HERE.x - 0.04, FLOOR, HERE.z + 0.05);
    root.add(this.snow);
    this.flakes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.027, 1), own(new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })), 70);
    this.flakes.frustumCulled = false;
    this.flakes.userData.castShadow = false;
    root.add(this.flakes);

    const patch = (color, tufts, x, rx = 0.98, rz = 0.72) => {
      const p = mesh([{ geometry: new THREE.CylinderGeometry(1, 1.03, 0.03, 48), matrix: place(0, 0.012, 0, { sx: rx, sz: rz }), color, shade: [0.9, 1] },
        ...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7 + 0.2; return { geometry: new THREE.ConeGeometry(0.02, 0.09, 5), matrix: place(Math.cos(a) * rx * 0.94, 0.06, Math.sin(a) * rz * 0.94, { rz: 0.2 * Math.sin(i * 3) }), color: tufts }; })], this.shared);
      p.position.set(x, FLOOR, HERE.z + 0.03);
      root.add(p);
      return p;
    };
    this.lawn = patch('#a6d37c', '#6fae4c', HERE.x);
    this.placeA = patch('#a6d37c', '#6fae4c', TENT.a);
    this.placeB = patch('#f0b96c', '#c98a3c', TENT.b);

    // The step the small houses stand on, on the first and the last step.
    const tier = (w, tall, deep) => { const r = deep / 2, s = new THREE.Shape(); s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false); s.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 16 }); g.rotateX(-Math.PI / 2); const m = mesh([{ geometry: g, color: '#fbe0b0', shade: [0.86, 1] }], this.shared); m.userData.tall = tall; root.add(m); return m; };
    this.shelf = tier(3.15, 0.86, 0.72);
    this.shelf.position.set(HERE.x - 0.2, FLOOR, -3.5);

    for (const name of ORDER) root.add(this.houses[name].group);
    root.add(this.bundle);
    this.kid = thumbs(person(BOY));
    backpack(this.kid);
    this.man = thumbs(person(MAN));
    root.add(this.kid.group, this.man.group);
    this.el.setObject3D('life', root);
  },

  remove() {
    unmake(this.kid); unmake(this.man);
    this.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.dispose?.(); } });
    this.mats.forEach((m) => m.dispose());
    this.el.removeObject3D('life');
  },

  tick() {
    const n = Math.min(stepNumber(), this.acts.length), act = this.acts[n - 1];
    if (!this[act]) return;
    const t = stepSeconds(), clock = n * 5.3 + t;
    this.words = WORDS[language()][act];
    for (const name of ORDER) this.houses[name].group.visible = false;
    for (const thing of [this.water, this.snow, this.flakes, this.lawn, this.placeA, this.placeB, this.shelf, this.bundle]) thing.visible = false;
    rest(this.kid); rest(this.man);
    this.man.group.visible = false;
    for (const one of [...this.kid.thumbs, ...this.kid.fingers, ...this.man.fingers]) one.visible = false;
    this.t = t; this.clock = clock;
    // The round of light is a winter blue behind the igloo, so that white ice and white snow are seen.
    const cold = act === 'igloo' ? smooth(t / 0.6) : this.acts[n - 2] === 'igloo' ? 1 - smooth(t / 0.6) : 0;
    this.glow.material.color.copy(this.warm).lerp(this.cold, cold);
    blink(this.kid, clock); blink(this.man, clock);
    if (act !== 'hello' && act !== 'all') this.comeAndGo(act, this.acts[n - 2]);
    this[act](t, this.words);
    thumbsStand(this.kid);
  },

  /* ---- what every step uses ---- */

  put(name, x, z, scale, y = FLOOR, turn = 0) {
    const g = this.houses[name].group;
    g.visible = scale > 0.01;
    g.position.set(x, y, z);
    g.rotation.set(0, turn, 0);
    g.scale.setScalar(Math.max(0.01, scale));
  },

  /** The ground of a house, `k` there. */
  ground(name, k) {
    const thing = { hut: this.lawn, tree: this.lawn, boat: this.water, stilt: this.water, igloo: this.snow }[name];
    if (name === 'tent') { for (const p of [this.placeA, this.placeB]) { p.visible = k > 0.01; p.scale.setScalar(Math.max(0.01, k)); } return; }
    if (!thing) return;
    thing.visible = k > 0.01;
    if (thing === this.water) { if (name === 'boat' || !this.deep) this.level(0.06 * k); thing.scale.set(1, 1, 1); } else thing.scale.setScalar(Math.max(0.01, k));
  },

  /** How deep the water is, and its glints. */
  level(deep) {
    this.pool.scale.y = Math.max(0.002, deep);
    this.deep0 = deep;
    this.ripples.forEach((r) => { r.visible = false; });
    this.glints.forEach((g, i) => {
      const a = i * 2.4, x = 0.15 + 1.75 * ((i * 0.37) % 1), z = i % 2 ? 0.55 + 0.35 * ((i * 0.61) % 1) : -0.2 - 0.5 * ((i * 0.61) % 1);
      g.position.set(x + 0.06 * Math.sin(this.clock * 0.8 + a), deep + 0.004, z);
      g.scale.setScalar(0.7 + 0.3 * Math.sin(this.clock * 1.3 + a));
    });
  },

  /** Ripples spreading over the water from under a house. */
  rippling(x, z, much, wide = 1) {
    this.ripples.forEach((r, i) => {
      const k = (((this.t * 0.42 + i / 4) % 1) + 1) % 1;
      r.visible = much > 0.02;
      r.position.set(x, this.deep0 + 0.006, z);
      r.scale.set((0.75 + 0.55 * k) * wide, (0.36 + 0.34 * k) * wide, 1);
      r.material.opacity = 0.85 * (1 - k) * Math.min(1, k * 5) * much;
    });
  },

  /** The last house slides away behind the boy, and the next comes to the front. */
  comeAndGo(act, before) {
    const t = this.t, out = smooth(t / 0.5), k = smooth((t - 0.12) / 0.68);
    if (before && before !== 'hello' && out < 1) {
      this.houses[before].whole(this.clock);
      const x0 = before === 'tent' ? TENT.b : HERE.x;
      this.put(before, mix(x0, x0 - 1.1, out), mix(BACK[before] ?? HERE.z, -3.7, out), (BIG[before] ?? 1) * (1 - out), FLOOR, before === 'tent' ? TENT.turnB : 0);
    }
    this.houses[act].whole(this.clock);
    this.ground(act, k);
    const x1 = act === 'tent' ? TENT.a : HERE.x;
    this.put(act, mix(x1 + 0.8, x1, k), mix(-3.5, BACK[act] ?? HERE.z, k), t < 0.12 ? 0 : (BIG[act] ?? 1) * (0.12 + 0.88 * k));
    // He walks to it.
    this.kidAt(SPOT.x, SPOT.z, mix(1.25, SPOT.face, smooth((t - 0.6) / 0.4)));
    stride(this.kid, t * 0.62, during(t, -0.1, 0.65, 0.25));
  },

  kidAt(x, z, face, y = FLOOR, scale = KID) {
    this.kid.group.position.set(x, y, z);
    this.kid.group.rotation.set(0, face, 0);
    this.kid.group.scale.setScalar(scale);
  },

  /** The boy looks at a height on the house. */
  sees(high, much = 1, x = HERE.x) {
    faceTo(this.kid, x, FLOOR + high, HERE.z + 0.4, 0.55 * much, much);
  },

  /** He looks from the house back to the child and is glad, at the end of a step. */
  glad(t, from, how = 'clap') {
    const k = smooth((t - from) / 0.4);
    if (k <= 0) return;
    look(this.kid, 'happy', 'laugh');
    if (how === 'clap') clap(this.kid, t - from, k);
    else wave(this.kid, 1, t - from, k);
    this.kid.body.position.y += 0.025 * Math.abs(Math.sin((t - from) * 5)) * k;
  },

  /**
   * Somebody walking along a line of places `[second, x, z]`: where they are,
   * which way they face, and how far they have gone. `face` is the way they
   * look when they stand still; `most` is the furthest they may turn from the
   * child on the way, so that their face is seen.
   */
  along(who, t, line, face, most = 0) {
    let gone = 0, x = line[0][1], z = line[0][2], turn = 0, way = face, much = 0;
    for (let i = 1; i < line.length; i += 1) {
      const [t0, x0, z0] = line[i - 1], [t1, x1, z1] = line[i], long = Math.hypot(x1 - x0, z1 - z0);
      if (long < 0.01) continue;
      const k = smooth((t - t0) / (t1 - t0));
      if (t >= t0) { x = mix(x0, x1, k); z = mix(z0, z1, k); gone += long * k; }
      const m = during(t, t0 - 0.12, t1 - 0.12, 0.24);
      if (m > much) { much = m; way = Math.atan2(x1 - x0, z1 - z0); turn = m; if (most) way = clamp(way, -most, most); }
    }
    who.group.position.x = x; who.group.position.z = z;
    who.group.rotation.y = mix(face, way, turn);
    stride(who, gone, much);
    return much;
  },

  /* ---- step 1 ---- */

  hello(t, w) {
    const kid = this.kid;
    // He says hello at the left, clear of the place where the houses come, and goes up to them at "let us go".
    this.kidAt(0, -2.1, 0, FLOOR - 0.95 * (1 - smooth(t / 0.55)));
    const going = this.along(kid, t, [[-0.35, -1.75, -3.95], [1.35, -1.36, -2.55], [w.go + 0.1, -1.36, -2.55], [w.go + 1.3, SPOT.x, SPOT.z]], t > w.go + 0.6 ? SPOT.face * smooth((t - w.go - 1.0) / 0.5) : 0, 0.75);
    if (going < 0.5) breathe(kid, this.clock);
    look(kid, 'open', 'laugh');
    // A big wave with the hello, and "come along" as he sets off.
    wave(kid, 1, t, during(t, 0.5, w.many + 0.1));
    const shown = during(t, w.many + 0.4, w.go - 0.35);
    for (const i of [0, 1]) armTo(kid, i, (i ? 1 : -1) * 0.42, 0.28, 0.05, shown);
    faceTo(kid, 0.9 * Math.sin((t - w.many) * 1.6), FLOOR + 0.9, -3.0, 0.0, 0);
    kid.head.rotation.y += 0.55 * Math.sin((t - w.many - 0.4) * 2.2) * shown;
    wave(kid, 0, t, smooth((t - w.go - 0.1) / 0.4));
    // The eight peep up beside him in two rows, the ones he will visit first above.
    const rise = smooth((t - w.many + 0.35) / 0.4);
    this.shelf.visible = rise > 0.01;
    this.shelf.scale.set(1.1, Math.max(0.01, 0.86 * rise), 1);
    this.shelf.position.x = HERE.x - 0.12;
    ORDER.forEach((name, i) => {
      const row = i < 4, x = row ? -0.44 + i * 0.8 : HERE.x - 1.1 + (i - 4) * 0.74, k = spring((t - w.many - 0.05 - i * 0.13) / 0.5);
      const size = { boat: 0.41, igloo: 0.35, tent: 0.4, stilt: 0.39, tree: 0.33 }[name] ?? 0.47;
      this.houses[name].whole(this.clock);
      this.put(name, x, row ? -3.5 : -2.72, size * Math.max(0, k), FLOOR + (row ? 0.86 * rise : 0));
    });
  },

  /* ---- step 2: mud and straw ---- */

  hut(t, w) {
    const h = this.houses.hut, off = Math.max(1.3, w.mud - 0.45), lay = Math.max(w.straw, w.mud + 0.7);
    h.straw(t < off ? 1 : t < lay ? 1 - smooth((t - off) / 0.4) : ramp(t, lay, lay + 1.7));
    h.pat(t, during(t, w.mud - 0.15, lay + 0.1, 0.3));
    const home = ramp(t, lay + 1.75, lay + 2.2);
    h.people(t < off ? 1 - ramp(t, off - 0.2, off) : home, t);
    breathe(this.kid, this.clock);
    this.sees(t > lay && home < 1 ? 1.7 : 0.6);
    // He pats too, along with the hands.
    const p = during(t, w.mud, lay, 0.3);
    for (const i of [0, 1]) armTo(this.kid, i, (i ? 1 : -1) * 0.1, 0.24, 0.3 + 0.07 * Math.sin(t * 11 + i * Math.PI), p);
    this.glad(t, lay + 2.0);
  },

  /* ---- step 3: bricks, cement, strong ---- */

  pucca(t, w) {
    const h = this.houses.pucca, down = w.bricks - 0.6, b1 = Math.max(w.cement, w.bricks + 0.65), c1 = b1 + 0.75, push = w.strong + 0.15;
    h.people(t < down ? 1 - ramp(t, down - 0.2, down) : ramp(t, push + 2.0, push + 2.4), t);
    if (t < down) h.whole(this.clock);
    else {
      const gone = smooth((t - down) / 0.4);
      h.roof(t < b1 ? 1 - gone : ramp(t, c1 - 0.1, c1 + 0.4));
      h.fittings(t < b1 ? 1 - ramp(t, down, down + 0.12) : ramp(t, c1 + 0.15, c1 + 0.6));
      h.cement(t < w.bricks - 0.2 ? 1 - gone : smooth((t - b1) / 0.75));
      h.bricks(t < w.bricks - 0.2 ? 1 - gone : ramp(t, w.bricks - 0.2, b1 + 0.1));
      h.people(ramp(t, push + 2.0, push + 2.4), t);
    }
    const side = HERE.x - 0.73 - 0.5, turnBack = push + 1.7;
    const kid = this.kid;
    if (t > 1) {
      const m = this.along(kid, t, [[push - 0.95, SPOT.x, SPOT.z], [push, side, -2.42]], t < push - 0.4 ? SPOT.face : mix(Math.PI / 2, 0.12, smooth((t - turnBack) / 0.4)));
      if (m < 0.3) breathe(kid, this.clock);
    }
    if (t < push - 0.5) this.sees(0.8);
    // He leans on the wall with both hands and all his might; the house does not stir.
    const k = during(t, push - 0.1, turnBack, 0.25);
    if (k > 0) {
      const heave = 0.5 + 0.5 * Math.sin((t - push) * 9);
      kid.body.rotation.x += (0.3 + 0.07 * heave) * k;
      kid.legs[0].rotation.x += 0.5 * k; kid.legs[1].rotation.x -= 0.28 * k;
      const wall = HERE.x - 0.735;
      reachFor(kid, 0, wall, FLOOR + 0.74, -2.62, k); reachFor(kid, 1, wall, FLOOR + 0.74, -2.44, k);
      kid.head.rotation.x -= 0.2 * k;
      kid.head.rotation.y -= 0.5 * k;
    }
    const up = smooth((t - turnBack - 0.3) / 0.35);
    if (up > 0) { look(kid, 'happy', 'laugh'); thumbUp(kid, 0, up); kid.body.position.y += 0.02 * Math.abs(Math.sin((t - turnBack) * 5)) * up; }
  },

  /* ---- step 4: one above the other ---- */

  flats(t, w) {
    const h = this.houses.flats;
    // It rises floor on floor as it is named.
    this.put('flats', HERE.x, BACK.flats, t < 0.3 ? 0 : BIG.flats);
    let top = 0;
    for (let i = 0; i < 4; i += 1) {
      h.floor(i, ramp(t, 0.35 + i * 0.3, 0.75 + i * 0.3));
      // The first family comes at "families", the rest at "one above the other".
      const at = i === 0 ? w.families : w.above - 0.8 + i * 0.5;
      const k = ramp(t, at, at + 0.4);
      if (k > 0) top = i;
      h.home(i, k, t);
    }
    h.roof(ramp(t, 1.55, 1.9));
    breathe(this.kid, this.clock);
    this.sees(BIG.flats * (t < w.above - 0.4 ? 0.3 + 1.4 * ramp(t, 0.4, 1.7) * (1 - ramp(t, w.families - 0.3, w.families)) : 0.3 + top * 0.45));
    // He counts them up with his hand, floor by floor.
    const p = during(t, w.above - 0.3, w.above + 1.7, 0.3);
    armTo(this.kid, 1, 0.3, 0.2 + 0.09 * top, 0.22, p);
    this.glad(t, w.above + 2.1, 'wave');
  },

  /* ---- step 5: it floats, people live in it ---- */

  boat(t, w) {
    const h = this.houses.boat, k = smooth((t - 0.15) / 1.35);
    this.ground('boat', smooth(t / 0.4));
    // It glides in from the far side of the water.
    this.put('boat', mix(HERE.x + 0.6, HERE.x + 0.1, k), mix(-3.6, HERE.z + 0.1, k), t < 0.1 ? 0 : (0.42 + 0.58 * k) * 1.08, FLOOR + 0.19, 0.5 * (1 - k));
    const floats = smooth((t - w.floats + 0.3) / 0.5);
    h.bob(t, 0.35 + 1.0 * floats - 0.4 * smooth((t - w.live) / 0.5));
    this.rippling(HERE.x + 0.1, HERE.z + 0.12 - STAND.z, floats, 1.06);
    h.open(ramp(t, w.live - 0.35, w.live + 0.25));
    h.people(ramp(t, w.live, w.live + 0.45), t);
    h.steam(t, smooth((t - w.live - 0.5) / 0.6));
    breathe(this.kid, this.clock);
    this.sees(0.6);
    // His hand goes up and down with the boat.
    const p = during(t, w.floats, w.live - 0.2, 0.3);
    armTo(this.kid, 1, 0.26, 0.26 + 0.09 * Math.sin(t * 2.1), 0.26, p);
    this.kid.body.rotation.z += 0.07 * Math.sin(t * 2.1) * p;
    this.glad(t, w.live + 0.9, 'wave');
  },

  /* ---- step 6: blocks of ice and snow ---- */

  igloo(t, w) {
    const h = this.houses.igloo, down = w.blocks - 0.55, done = w.blocks + 1.75;
    this.houses.igloo.group.position.y = FLOOR + 0.045;
    h.blocks(t < down ? 1 : t < w.blocks - 0.1 ? 1 - smooth((t - down) / 0.4) : ramp(t, w.blocks - 0.1, done));
    h.door(t < down ? 1 : t < done ? 1 - smooth((t - down) / 0.3) : ramp(t, done, done + 0.4));
    h.people(ramp(t, done + 0.6, done + 1.1), t);
    const s = smooth((t - 0.5) / 0.6), m = new THREE.Matrix4();
    this.flakes.visible = true;
    for (let i = 0; i < 70; i += 1) {
      const k = (((this.clock * (0.13 + 0.05 * ((i * 0.37) % 1)) + i * 0.618) % 1) + 1) % 1;
      const x = HERE.x - 1.35 + 2.7 * ((i * 0.755) % 1) + 0.07 * Math.sin(k * 9 + i), z = HERE.z - 0.6 + 1.45 * ((i * 0.57) % 1);
      const size = s * (0.7 + 0.6 * ((i * 0.29) % 1)) * Math.min(1, (1 - k) * 9, k * 9);
      this.flakes.setMatrixAt(i, m.compose(V.set(x, FLOOR + 2.1 * (1 - k), z), Q.identity(), V2.setScalar(Math.max(0.001, size))));
    }
    this.flakes.instanceMatrix.needsUpdate = true;
    breathe(this.kid, this.clock);
    this.sees(t < done ? 0.9 : 0.4);
    // Brr: he hugs himself while the snow comes down.
    const cold = during(t, w.blocks + 0.1, done + 0.5, 0.3);
    armTo(this.kid, 0, 0.09, 0.2, 0.17, cold); armTo(this.kid, 1, -0.09, 0.16, 0.19, cold);
    this.kid.body.rotation.z += 0.018 * Math.sin(t * 34) * cold;
    this.glad(t, done + 1.1, 'wave');
  },

  /* ---- step 7: cloth, carried from place to place ---- */

  tent(t, w) {
    const h = this.houses.tent, { man, kid, bundle } = this;
    const up = Math.max(1.5, w.cloth - 0.4), c = w.carry, lift = c + 0.75, go = c + 1.35, there = go + 1.35, pop = there + 0.65;
    const ab = t < pop - 0.1 ? TENT.a : TENT.b;
    this.houses.tent.group.rotation.y = TENT.turnA;
    if (t > 0.9) this.put('tent', ab, TENT.z, 1, FLOOR, ab === TENT.a ? TENT.turnA : TENT.turnB);
    if (t < up) h.whole(this.clock);
    else if (t < c) {
      // The cloth is rolled up on its poles, and then comes down over them.
      const a = w.cloth - 0.05;
      h.poles(1);
      h.cloth(t < a ? 1 - smooth((t - up) / (a - up)) : smooth((t - a) / 0.85));
      h.ends(t < a ? 1 - smooth((t - up) / 0.2) : ramp(t, a + 0.75, a + 1.05));
      h.pegs(t < a ? 1 - smooth((t - up) / 0.2) : ramp(t, a + 0.85, a + 1.4));
      h.people(t < a ? 1 - smooth((t - up) / 0.2) : ramp(t, a + 1.0, a + 1.3), t);
    } else if (t < pop) {
      h.people(1 - ramp(t, c, c + 0.15), t);
      h.ends(1 - ramp(t, c + 0.05, c + 0.3)); h.pegs(1 - ramp(t, c, c + 0.2));
      h.cloth(1 - smooth((t - c - 0.1) / 0.5));
      h.poles(1 - smooth((t - c - 0.45) / 0.3));
    } else {
      const p = pop;
      h.poles(ramp(t, p, p + 0.4)); h.cloth(smooth((t - p - 0.25) / 0.6)); h.ends(ramp(t, p + 0.75, p + 1.0)); h.pegs(ramp(t, p + 0.8, p + 1.2)); h.people(ramp(t, p + 0.95, p + 1.3), t);
    }
    // The man: he waits beside it, puts it on his back, walks, and puts it down.
    man.group.visible = true;
    const zf = -2.32;
    man.group.position.y = FLOOR;
    const arrive = smooth((t - 0.35) / 0.5);
    const walking = this.along(man, t, [[c + 0.05, TENT.b - 0.05, -2.62], [lift - 0.05, TENT.a + 0.05, -2.72], [go, TENT.a + 0.05, -2.72], [there, TENT.b, -2.66], [there + 0.55, TENT.b, -2.66], [pop + 0.5, TENT.a + 0.12, -2.6]], t > go - 0.3 && t < there ? 0.6 : -0.1);
    man.group.scale.setScalar(Math.max(0.01, arrive));
    // On his way with the load he is turned a little to the child, so the load is seen.
    if (t > go - 0.2 && t < there + 0.1) man.group.rotation.y = Math.min(man.group.rotation.y, 1.05);
    if (walking < 0.3) breathe(man, this.clock);
    const onBack = smooth((t - lift - 0.2) / 0.4) * (1 - smooth((t - there - 0.05) / 0.4));
    const bend = Math.max(during(t, lift - 0.05, lift + 0.2, 0.2), during(t, there + 0.2, there + 0.45, 0.2));
    man.body.rotation.x += 0.75 * bend + 0.2 * onBack * (1 - bend);
    man.head.rotation.x -= 0.3 * bend;
    bundle.visible = t > c + 0.6 && t < pop + 0.25;
    if (bundle.visible) {
      const s = spring((t - c - 0.6) / 0.25) * (1 - smooth((t - pop) / 0.25));
      man.group.updateWorldMatrix(true, true);
      V.set(0, man.torso * 0.82, -man.wide - 0.2); man.body.localToWorld(V);
      this.el.object3D.worldToLocal(V);
      const gx = t < (go + there) / 2 ? TENT.a + 0.05 : TENT.b;
      bundle.position.set(mix(gx, V.x, onBack), mix(FLOOR + 0.18, V.y, onBack) + 0.55 * Math.sin(onBack * Math.PI), mix(zf, V.z, onBack));
      bundle.rotation.set(0, man.group.rotation.y * onBack, 0);
      bundle.scale.setScalar(Math.max(0.01, s));
      // His hands: down to the bundle, and then on its ropes at his shoulders.
      for (const i of [0, 1]) {
        const s2 = i ? 1 : -1;
        if (bend > 0.02) reachFor(man, i, gx + s2 * 0.2, FLOOR + 0.24, zf - 0.1, bend);
        armTo(man, i, s2 * 0.13, man.torso * 0.86, man.wide + 0.05, onBack * (1 - bend));
      }
    }
    if (t < c - 0.1) { const hi = during(t, 0.9, up); wave(man, 1, t, hi); if (hi > 0.3) look(man, 'happy', 'laugh'); }
    if (t > pop + 1.0) { wave(man, 0, t, smooth((t - pop - 1.0) / 0.4)); look(man, 'happy', 'laugh'); }
    breathe(kid, this.clock);
    if (t > c && t < pop) faceTo(kid, man.group.position.x, FLOOR + 0.9, -2.5, 0.55, 1); else this.sees(0.7, 1, ab);
    this.glad(t, pop + 1.2);
  },

  /* ---- step 8: tall poles, the water stays below ---- */

  stilt(t, w) {
    const h = this.houses.stilt, k = smooth((t - w.poles + 0.15) / 0.9);
    h.raise(mix(0.36, 1, k));
    h.glow(during(t, w.poles - 0.1, w.poles + 1.2, 0.3));
    const wet = smooth((t - w.water + 0.1) / 1.3);
    this.ground('stilt', smooth(t / 0.4));
    this.level(0.05 * smooth(t / 0.4) + 0.31 * wet + 0.012 * Math.sin(t * 1.8) * wet);
    this.rippling(HERE.x, HERE.z - STAND.z, during(t, w.water, 30, 0.4), 0.98);
    h.people(ramp(t, w.water + 1.2, w.water + 1.6), t);
    breathe(this.kid, this.clock);
    this.sees(t < w.water ? 0.4 + 0.9 * k : t < w.water + 1.3 ? 0.3 : 1.3);
    // His hand goes up with the house; then he shows how low the water stays.
    armTo(this.kid, 1, 0.3, 0.1 + 0.36 * k, 0.2, during(t, w.poles - 0.1, w.poles + 1.1, 0.3));
    this.glad(t, w.water + 1.6, 'wave');
  },

  /* ---- step 9: high up in a tree ---- */

  tree(t, w) {
    const h = this.houses.tree, kid = this.kid, off = w.high - 0.65, rope = w.high + 0.65;
    h.build(t < off ? 1 : t < w.high - 0.1 ? 1 - smooth((t - off) / 0.35) : ramp(t, w.high - 0.1, w.high + 0.55));
    h.ladder(t < off ? 1 - smooth((t - off + 0.2) / 0.2) : ramp(t, rope, rope + 0.5));
    h.people(t < off ? 1 - smooth((t - off + 0.2) / 0.2) : ramp(t, w.high + 0.6, w.high + 0.9), t);
    const start = rope + 0.15, foot = start + 1.0, top = foot + 1.45;
    const lx = HERE.x + h.ladderX, lz = HERE.z + h.ladderZ + 0.13;
    if (t < start) { breathe(kid, this.clock); this.sees(1.3); if (t > w.high && t < rope) look(kid, 'open', 'laugh'); return; }
    const walk = this.along(kid, t, [[start, SPOT.x, SPOT.z], [foot, lx, lz]], t < start + 0.5 ? SPOT.face : Math.PI);
    const small = mix(KID, UP, smooth((t - start) / 1.0));
    kid.group.scale.setScalar(small);
    const c = ramp(t, foot, top), climb = during(t, foot - 0.05, top - 0.05, 0.15), beat = (t - foot) * 9;
    const step = smooth((t - top + 0.1) / 0.35);
    kid.group.position.y = FLOOR + h.deck * c + 0.02 * Math.sin(beat * 2) * climb * (1 - step);
    kid.group.position.z = lz - 0.32 * step;
    if (t > foot) kid.group.rotation.y = mix(Math.PI, 0.1, smooth((t - top) / 0.4));
    if (climb > 0) {
      for (const i of [0, 1]) {
        const s = i ? 1 : -1, reach = 0.5 + 0.5 * Math.sin(beat + (i ? Math.PI : 0));
        armTo(kid, i, s * 0.13, kid.torso + 0.02 + 0.2 * reach, 0.2, climb);
        kid.legs[i].rotation.x = -0.75 * (1 - reach) * climb;
      }
    }
    if (walk < 0.1 && climb <= 0) breathe(kid, this.clock);
    this.glad(t, top + 0.4, 'wave');
  },

  /* ---- step 10: all of them ---- */

  all(t, w) {
    const kid = this.kid, down = smooth(t / 0.75), h = this.houses.tree;
    // Down from the tree house in one jump.
    const from = this.acts[this.acts.length - 2] === 'tree' ? 1 : 0;
    const x0 = HERE.x + h.ladderX, y0 = FLOOR + h.deck, z0 = HERE.z + h.ladderZ - 0.19;
    const s = from ? down : 1;
    this.kidAt(mix(x0, SPOT.x, s), mix(z0, SPOT.z, s), mix(0.1, 0.45, s), mix(y0, FLOOR, smooth(s * 1.5)) + 0.12 * Math.sin(s * Math.PI), mix(UP, KID, s));
    if (s < 1) for (const i of [0, 1]) armTo(kid, i, (i ? 1 : -1) * 0.34, 0.42, 0.08, during(t, 0.05, 0.5, 0.2));
    if (t < 0.45) { h.whole(this.clock); this.put('tree', HERE.x, HERE.z, 1 - smooth(t / 0.4)); }
    const rise = smooth((t - 0.35) / 0.4);
    this.shelf.visible = rise > 0.01;
    this.shelf.scale.set(1, Math.max(0.01, 0.86 * rise), 1);
    this.shelf.position.x = HERE.x - 0.2;
    ORDER.forEach((name, i) => {
      const row = i < 4 ? 1 : 0, x = HERE.x - 1.1 + (i % 4) * 0.74, k = spring((t - 0.45 - i * 0.05) / 0.45);
      if (name === 'tree' && t < 0.45) return;
      const turn = Math.max(0, Math.sin(Math.PI * ramp(t, w.many + i * 0.2, w.many + 0.36 + i * 0.2)));
      this.houses[name].whole(this.clock);
      const size = { boat: 0.33, igloo: 0.35, tree: 0.33, tent: 0.38 }[name] ?? 0.39;
      this.put(name, x, row ? -3.5 : -2.72, size * Math.max(0, k) * (1 + 0.12 * turn), FLOOR + (row ? 0.86 * rise : 0) + 0.13 * turn);
    });
    if (t > 0.8) breathe(kid, this.clock);
    if (t < w.ask - 0.1) faceTo(kid, HERE.x, FLOOR + 0.8, -3, 0.5 * ramp(t, 0.6, 1), ramp(t, 0.6, 1));
    // "What kind of house do you live in?": he turns to the child, his open hand held out.
    const ask = smooth((t - w.ask + 0.05) / 0.45);
    if (ask > 0) {
      kid.head.rotation.z += 0.12 * ask;
      kid.body.rotation.x += 0.05 * ask;
      armTo(kid, 1, 0.37, 0.2 + 0.02 * Math.sin(t * 3), 0.24, ask);
      kid.fingers[1].visible = ask > 0.3;
      look(kid, (this.clock % 3.4) < 0.12 ? 'shut' : 'open', t < w.ask + 2.2 ? 'laugh' : 'smile');
    }
  },
});
