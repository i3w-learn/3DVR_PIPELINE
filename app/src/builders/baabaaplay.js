/**
 * "Baa Baa Black Sheep" as a little play on one low round of grass
 * (tools/build/rhymebaabaa.js; the place is app/stages/bhedmaidan.json).
 *
 *   baabaaplay   a big woolly black sheep, the child who asks it for wool,
 *                three bags of wool, the master, the dame, and the little boy
 *                with his lane and his tiny house
 *
 * One thing to each line, at its word:
 *
 *   hello    the child walks in and waves; at the rhyme's name the sheep trots
 *            in beside the child and bows
 *   ask      the sheep bleats at each "baa"; its wool fluffs and glows at
 *            "black sheep"; at "have you any wool?" the child leans over with
 *            an open hand, and strokes the wool
 *   bags     a nod at each "yes sir"; three bags drop, plop, plop, plop, and
 *            1, 2, 3 stand over them
 *   master   he walks in from the left; the sheep noses the first bag, it hops
 *            to him, he lifts it and tips his cap
 *   dame     from the right; the second bag; a curtsy
 *   boy      the little boy runs in and hugs the third bag; at "down the lane"
 *            the lane and the house rise; he carries it up to the house, and
 *            waves from the lane in front of it
 *   whole    the whole rhyme again, each line at its own words; then all sway
 *            and clap
 *   bye      cheers; everyone waves, the sheep baas and jumps; a hug; a last wave
 *
 * WHEN each word is said is given by the tool, for each language (`times`):
 * the four clips are of different lengths. The language is the page's own
 * (document.body.dataset.lang).
 *
 * Everything is worked out afresh from the step's own second
 * (lesson-seconds.js), so every headset shows the same moment, and Pause
 * holds it. The sheep's real "baa" (the lesson object's `sound`) is asked for
 * the way behaviours/perform.js asks: a `performer-calls` event, once, at
 * second `call` of step `callStep`.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { person, rest, breathe, blink, look, stride, armTo, reachFor, wave, clap, show, cheer, faceTo } from './baabaafolk.js';
import { BAG, HOUSE, LANE, blackSheep, grassStand, hindiWord, laneAndHouse, riseAt, woolBag, writing } from './baabaaset.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, soft between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** Up to 1 after `from`, down again before `to`. */
const during = (t, from, to, soft = 0.35) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
/** One swell between `from` and `to`. */
const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)));
/** From nothing to full size with a small overshoot. */
const pop = (t, at, long = 0.42) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.24 * Math.sin(Math.PI * u)); };
/** From one angle to another the short way round. */
const swing = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

/* ----------------------------------------------------- who and where -- */

/** The grass: its top, middle and half-widths. The feet on it are seen over the words at the foot of the picture. */
const LAND = { x: 0, y: 0.27, z: -2.95, rx: 2.95, rz: 1.35 };
/** How much higher it all stands on a step whose words take two rows at the foot of the picture. */
const LIFT = 0.09;

const FOLK = {
  child: {
    size: 1.4, leg: 0.27, torso: 0.33, head: 0.195, wide: 0.11, arm: 0.35, dress: 'frock', hair: 'plaits',
    skin: '#dfa97c', locks: '#3a2016', top: '#ffb21f', trim: '#ffffff', ribbon: '#e8453a', shoe: '#e8453a', seed: 0.4,
  },
  master: {
    size: 1.2, leg: 0.62, torso: 0.53, head: 0.215, wide: 0.172, arm: 0.62, dress: 'shirt', hair: 'short',
    skin: '#d59b6d', locks: '#4a2c1a', top: '#fdf3df', bottom: '#5b4636', trim: '#ffffff', shoe: '#3a2a20',
    waistcoat: '#2f74d0', cap: '#2f74d0', capBand: '#1f57a6', moustache: { color: '#4a2c1a' }, seed: 1.3,
  },
  dame: {
    size: 1.2, leg: 0.58, torso: 0.49, head: 0.205, wide: 0.145, arm: 0.56, dress: 'gown', hair: 'bun',
    skin: '#e0aa7d', locks: '#6b3f22', top: '#d93a80', trim: '#ffd9e6', apron: '#fff6e8', ribbon: '#ffd9e6', shoe: '#8a5230', seed: 3.4,
  },
  boy: {
    size: 1.2, leg: 0.22, torso: 0.28, head: 0.185, wide: 0.105, arm: 0.31, dress: 'tee', hair: 'boy',
    skin: '#dba274', locks: '#22130c', top: '#f0542d', bottom: '#2c5aa0', trim: '#ffe07a', shoe: '#3d4a66', seed: 6.7,
  },
};
/** The owners' colours: the ribbon and number of each bag, and the key word of each line. */
const BLUE = '#1f62c4', ROSE = '#cf2a72', ORANGE = '#e0451c', PURPLE = '#7b35b8', BROWN = '#b4600f', NAVY = '#24304f';

const SHEEP = { x: -0.14, z: -2.72, size: 1.66, yaw: -0.5 };
const CHILD = { x: -1.23, z: -2.5, yaw: 0.55 };
/** Where the child stands once the master has come: a step further out. */
const ASIDE = { x: -1.92, z: -2.5, yaw: 0.45 };
const MASTER = { x: -1.27, z: -2.72, yaw: 0.35 };
const DAME = { x: 1.0, z: -2.74, yaw: -0.3 };
const BOY = { x: 2.12, z: -2.4, yaw: -0.5 };
/** The top of the lane, before the door, where he turns round. */
const TOP = { x: 1.98, z: -2.8, yaw: -0.35 };
/** Where he then stands and waves: on the lane in front of his house, clear of the dame, his bag beside him. */
const GATE = { x: 2.02, z: -2.5, yaw: -0.35 };
/** How far the master steps aside while the child hugs the sheep, so that he and his bag are seen. */
const MAKE_WAY = 0.62;
const ROW = [[0.76, -2.38], [1.22, -2.38], [1.68, -2.38]];
/** The written line: the foot of its first row, its letters and rows; the Hindi word under it. */
const WORDS = { y: 3.12, z: -3.05, tall: 0.235, row: 0.36, hindi: 0.2 };

/** The line of each step, in one row or two; the key word between stars; its colour; its Hindi. */
const LINES = {
  title: [['*Baa Baa Black Sheep*'], PURPLE, 'बा बा काली भेड़'],
  ask: [['Baa, baa, *black sheep,*', 'have you any wool?'], PURPLE, 'भेड़'],
  bags: [['Yes sir, yes sir,', '*three bags* full!'], BROWN, 'तीन थैले'],
  master: [['One for the *master,*'], BLUE, 'मालिक'],
  dame: [['One for the *dame,*'], ROSE, 'मालकिन'],
  boy: [['And one for the *little boy*', 'who lives down the lane.'], ORANGE, 'छोटा लड़का'],
  bye: [['*Bye-bye, black sheep!*'], PURPLE, 'टाटा'],
};

/* ---------------------------------------------------------- the ways -- */

/** A way over the grass through some places. */
const way = (...at) => { const c = new THREE.CatmullRomCurve3(at.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); return { c, long: c.getLength() }; };
const WAY = {
  childIn: way([-3.6, -2.35], [-2.3, -2.4], [CHILD.x, CHILD.z]),
  childAside: way([CHILD.x, CHILD.z], [ASIDE.x, ASIDE.z]),
  childBack: way([-0.72, -2.1], [-1.3, -2.1], [ASIDE.x, ASIDE.z]),
  childHug: way([ASIDE.x, ASIDE.z], [-1.3, -2.1], [-0.72, -2.1]),
  sheepIn: way([4.4, -2.72], [2.4, -2.7], [SHEEP.x, SHEEP.z]),
  masterIn: way([-4.7, -2.95], [-2.6, -3.0], [-1.6, -2.95], [MASTER.x, MASTER.z]),
  dameIn: way([4.6, -2.9], [2.4, -2.95], [DAME.x, DAME.z]),
  boyIn: way([4.3, -2.2], [2.9, -2.35], [BOY.x, BOY.z]),
  boyHome: way([BOY.x, BOY.z], [2.2, -2.56], [2.12, -2.7], [TOP.x, TOP.z]),
  boyOut: way([TOP.x, TOP.z], [2.03, -2.66], [GATE.x, GATE.z]),
  boyBack: way([GATE.x, GATE.z], [BOY.x, BOY.z]),
};
const SPOT = new THREE.Vector3(), AHEAD = new THREE.Vector3(), P = new THREE.Vector3(), H = new THREE.Vector3();

AFRAME.registerComponent('baabaaplay', {
  schema: {
    /** The act of each step, in order. */
    acts: { type: 'string', default: '' },
    /** { en: [{…} for each step], hi: …, mr: …, or: … }: the seconds the acts go by. */
    times: { type: 'string', default: '{}' },
    /** The sheep's real "baa": which step, and at what second of it. */
    callStep: { type: 'number', default: 0 },
    call: { type: 'number', default: 0 },
  },

  init() {
    this.acts = this.data.acts.trim().split(/\s+/);
    this.times = JSON.parse(this.data.times);
    const all = this.all = new THREE.Group(), root = this.root = new THREE.Group();
    all.add(root);
    this.el.setObject3D('mesh', all);

    root.add(grassStand(LAND));
    this.lane = laneAndHouse(LAND.y);
    root.add(this.lane);

    // The round of light behind it all.
    const glow = new THREE.Mesh(new THREE.CircleGeometry(3.95, 72), new THREE.MeshBasicMaterial({ color: '#eef8ff', fog: false, toneMapped: false }));
    glow.position.set(0, 1.62, -6.2);
    glow.userData.castShadow = false; glow.userData.receiveShadow = false;
    all.add(glow);

    this.sheep = blackSheep();
    this.sheep.root.scale.setScalar(SHEEP.size);
    root.add(this.sheep.root);
    this.folk = {};
    for (const [key, spec] of Object.entries(FOLK)) { this.folk[key] = person(spec); root.add(this.folk[key].group); }
    this.bags = [BLUE, ROSE, ORANGE].map((c) => { const b = woolBag(c); b.color = c; root.add(b.root); return b; });

    this.words = {};
    loadOutlines().then((font) => {
      if (!this.root) return;
      for (const [key, [rows, color, hindi]] of Object.entries(LINES)) {
        const g = new THREE.Group();
        // The boy's line a little higher: the sheep hops under its Hindi word.
        g.position.set(0, WORDS.y + (key === 'boy' ? 0.1 : 0), WORDS.z);
        g.add(writing(font, rows, { tall: WORDS.tall, row: WORDS.row, ink: NAVY, key: color }));
        const h = hindiWord(hindi, color, WORDS.hindi);
        h.position.set(0, -WORDS.row * (rows.length - 1) - 0.33, 0);
        g.add(h);
        g.visible = false;
        root.add(g);
        this.words[key] = g;
      }
      this.digits = this.bags.map((b, i) => {
        const on = writing(font, [`*${i + 1}*`], { tall: 0.13, row: 0, ink: NAVY, key: b.color, depth: 0.05 });
        on.position.set(0, 0.115, 0.192);
        on.rotation.x = 0.04;
        b.label.add(on);
        const over = writing(font, [`*${i + 1}*`], { tall: 0.3, row: 0, ink: NAVY, key: b.color, depth: 0.14 });
        over.visible = false;
        root.add(over);
        return over;
      });
    }).catch((e) => console.error('baabaaplay', e));
  },

  remove() {
    this.root?.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } });
    this.root = null;
    this.el.removeObject3D('mesh');
  },

  tick() {
    if (!this.root) return;
    this.all.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    const step = stepNumber(), t = stepSeconds(), T = lessonSeconds();
    const act = this.acts[step - 1];
    if (!act || !this[`act_${act}`]) return;
    const times = this.times[document.body.dataset.lang] ?? this.times.en;
    this.call(step, t);

    // Everybody and everything as they are when nothing happens.
    this.T = T; this.t = t;
    this.root.position.y = act === 'whole' ? LIFT * ramp(t, 0, 0.6) : act === 'bye' ? LIFT * (1 - ramp(t, 0, 0.6)) : 0;
    this.sheep.root.visible = true;
    this.sh = { x: SHEEP.x, z: SHEEP.z, yaw: SHEEP.yaw, hop: 0, mouth: 0, nod: 0, bow: 0, fluff: 0, turn: null, pitch: 0, roll: 0, happy: 0, trot: 0, gone: 0, sway: 0, bell: 0 };
    for (const who of Object.values(this.folk)) who.group.visible = false;
    for (const b of this.bags) { b.root.visible = false; b.root.scale.setScalar(1); b.root.rotation.set(0, 0, 0); b.curls.scale.setScalar(1); b.held = false; }
    this.digits?.forEach((d) => { d.visible = false; });
    this.lane.visible = false; this.grown = 0;
    for (const w of Object.values(this.words)) w.visible = false;

    this[`act_${act}`](t, times[step - 1], T);
    this.poseSheep();
  },

  /** The sheep's own noise, at its own second; not for somebody who joins late. */
  call(step, t) {
    if (step !== this.data.callStep) { this.called = false; return; }
    const late = t - this.data.call;
    if (late < 0) { this.called = false; return; }
    if (this.called) return;
    this.called = true;
    if (late < 0.4) this.el.emit('performer-calls', { id: this.el.id });
  },

  /* ------------------------------------------------------- the players -- */

  /** The height of the ground at a place, with the little rise as far as it has grown. */
  ground(x, z) { return LAND.y + riseAt(x, z) * Math.min(1, this.grown); },

  /** Somebody stands at `at` ({ x, z, yaw }), at rest and breathing. */
  stand(who, { x, z, yaw }) {
    rest(who);
    who.group.position.set(x, this.ground(x, z), z);
    who.group.rotation.set(0, yaw, 0);
    breathe(who, this.T);
    return who;
  },

  /** Somebody goes along a way from second `from` to `to`, looks the way they go, and turns to `yaw` at the end. */
  walk(who, road, from, to, yaw0, yaw, run = 0) {
    const t = this.t, k = ramp(t, from, to), much = during(t, from, to, 0.22);
    road.c.getPointAt(k, SPOT);
    road.c.getTangentAt(Math.min(0.999, Math.max(0.001, k)), AHEAD);
    const on = Math.atan2(AHEAD.x, AHEAD.z);
    const face = t < (from + to) / 2 ? swing(yaw0, on, ramp(t, from, from + 0.3)) : swing(on, yaw, ramp(t, to - 0.35, to + 0.1));
    this.stand(who, { x: SPOT.x, z: SPOT.z, yaw: face });
    stride(who, k * road.long, much, run);
    return who;
  },

  /** Eyes and mouth: blinking, or `mood` = 'glad' (laughing eyes), 'laugh' (open eyes, open mouth), 'oh'. */
  feel(who, mood) {
    if (mood === 'glad') look(who, 'happy', 'laugh');
    else blink(who, this.T, mood === 'laugh' ? 'laugh' : mood === 'oh' ? 'oh' : 'smile');
  },

  /** Look at the sheep's face, without turning the back of the head to the child who watches. */
  seeSheep(who, much = 0.5) { faceTo(who, SHEEP.x - 0.15, LAND.y + 1.25, SHEEP.z + 0.5, much, 1); },

  /** The sheep bleats at each of these seconds. */
  baa(...at) {
    for (const a of at) {
      const k = during(this.t, a - 0.06, a + 0.62, 0.13);
      this.sh.mouth = Math.max(this.sh.mouth, k * (0.86 + 0.14 * Math.sin((this.t - a) * 34)));
      this.sh.pitch -= 0.17 * k;
      this.sh.bell = Math.max(this.sh.bell, during(this.t, a, a + 1.3, 0.3));
    }
  },
  /** The sheep nods, once, beginning at `at`. */
  yes(at) { const k = bell(this.t, at - 0.02, at + 0.62); this.sh.nod += k; this.sh.happy = Math.max(this.sh.happy, k > 0.3 ? 1 : 0); this.sh.bell = Math.max(this.sh.bell, during(this.t, at, at + 1.1, 0.25)); },
  /** Its wool fluffs up, proud, and glows. */
  proud(from, to) { this.sh.fluff = Math.max(this.sh.fluff, during(this.t, from, to, 0.3)); },
  /** It turns to look the other way (+1 is the child's right). */
  sheepYaw(yaw, from, to = from + 0.55) { this.sh.yaw = swing(this.sh.yaw, yaw, ramp(this.t, from, to)); },

  poseSheep() {
    const s = this.sheep, h = this.sh, T = this.T;
    const breath = Math.sin(T * 1.9);
    s.root.position.set(h.x + 0.05 * h.sway, LAND.y + h.hop, h.z);
    s.root.rotation.set(0, h.yaw, 0.045 * h.sway);
    const phase = (h.gone / 0.62) * Math.PI;
    // Trotting: legs across from each other go together, and it rises between steps.
    s.legs.forEach((leg, i) => { leg.rotation.x = (i === 0 || i === 3 ? 1 : -1) * Math.sin(phase) * 0.62 * h.trot - (i < 2 ? h.bow * 0.55 : 0) + (h.hop > 0.02 ? (i < 2 ? -0.5 : 0.5) * Math.min(1, h.hop * 5) : 0); });
    s.body.position.y = 0.5 + 0.006 * breath + 0.035 * Math.abs(Math.cos(phase)) * h.trot - 0.045 * h.bow;
    s.body.rotation.set(0.24 * h.bow + 0.03 * Math.sin(phase * 2) * h.trot, 0, 0);
    const big = 1 + 0.012 * breath + 0.07 * h.fluff * (1 + 0.25 * Math.sin(T * 16) * h.fluff);
    s.coat.scale.set(big, big, big);
    s.woolPaint.emissiveIntensity = 0.13 * h.fluff;
    // The face stays towards the child who watches, wherever the body points.
    const turn = h.turn ?? -h.yaw * 0.72;
    s.head.rotation.set(0.42 * h.nod + 0.5 * h.bow + h.pitch, turn, h.roll + 0.03 * Math.sin(T * 0.9));
    const flick = Math.max(0, Math.sin(T * 1.3) - 0.93) * 8;
    s.ears.forEach((ear) => { const k = ear.userData.side; ear.rotation.set(0, -k * 0.25, k * (-0.28 + 0.3 * h.mouth + 0.25 * h.nod + 0.3 * flick * (k > 0 ? 1 : 0.4) + 0.2 * h.hop)); });
    s.bell.rotation.z = Math.sin(T * 9.5) * (0.6 * h.bell + 0.4 * h.trot) + 0.05 * Math.sin(T * 1.7);
    s.tail.rotation.y = Math.sin(T * 11) * 0.4 * Math.max(h.fluff, h.happy, h.trot, 0.12);
    const wink = (T % 3.9) < 0.14;
    s.open.visible = !h.happy && !wink; s.happy.visible = Boolean(h.happy); s.shut.visible = !h.happy && wink;
    s.jaw.visible = h.mouth > 0.06; s.smile.visible = !s.jaw.visible;
    s.jaw.scale.set(0.8 + 0.3 * h.mouth, Math.max(0.1, 1.15 * h.mouth), 1);
  },

  /* ---------------------------------------------------------- the bags -- */

  /** Bag `i` stands in its place in the row. `hop` lifts it. */
  bagStands(i, hop = 0) {
    const b = this.bags[i], [x, z] = ROW[i];
    b.root.visible = true;
    b.root.position.set(x, LAND.y + hop, z);
    b.root.rotation.y = -0.18 * (i + 0.5);
  },
  /** Bag `i` drops in and lands, plop, at second `at`. */
  bagDrops(i, at) {
    const b = this.bags[i], t = this.t, fall = 0.34;
    if (t < at - fall) return;
    const u = clamp01((t - at + fall) / fall), after = t - at;
    this.bagStands(i, 2.6 * (1 - u * u));
    if (after > 0) {
      const squash = Math.exp(-after * 6) * Math.cos(after * 17);
      b.root.scale.set(1 + 0.2 * squash, 1 - 0.24 * squash, 1 + 0.2 * squash);
      // The wool swells out of the top as it lands.
      b.curls.scale.setScalar(1 + 0.4 * bell(after, 0, 0.55));
    }
  },
  /** The number over bag `i` from second `at` to `until`. */
  count(i, at, until = Infinity) {
    const d = this.digits?.[i], t = this.t;
    if (!d || t < at || t > until) return;
    const [x, z] = ROW[i];
    d.visible = true;
    d.position.set(x, LAND.y + BAG.tall + 0.11 + 0.02 * Math.sin(this.T * 2 + i), z);
    d.scale.setScalar(Math.max(0.001, pop(t, at) * (until === Infinity ? 1 : 1 - ramp(t, until - 0.25, until))));
  },
  /** A small jump of bag `i` where it stands. */
  bagHop(i, at, high = 0.16) { return high * bell(this.t, at, at + 0.4); },

  /** Where a bag is held by somebody (they must be posed already): `side` to their +x, `up` from their feet, `out` in front. Metres. */
  holdAt(who, { side, up, out }, spot) {
    who.group.updateWorldMatrix(true, false);
    const k = who.size;
    spot.set(side / k, up / k, out / k);
    who.group.localToWorld(spot);
    this.root.worldToLocal(spot);
    return spot;
  },
  /** Both arms round the bag that somebody holds. `which` leaves an arm out. */
  armsRound(who, i, much = 1, which = [0, 1]) {
    const b = this.bags[i], yaw = who.group.rotation.y;
    for (const a of which) {
      const s = a ? 1 : -1, r = BAG.half * 0.84;
      P.set(b.root.position.x + Math.cos(yaw) * s * r + Math.sin(yaw) * 0.1, b.root.position.y + 0.17 + 0.06 * a, b.root.position.z - Math.sin(yaw) * s * r + Math.cos(yaw) * 0.1);
      this.root.localToWorld(P);
      reachFor(who, a, P.x, P.y, P.z, much);
    }
  },
  /** Bag `i` goes from its place in the row to somebody's arms: `hops` hops over the grass to `to` by second `lands`, then up into the arms by `held`. */
  give(i, who, hold, { from, lands, held, hops = 2, to, high = 0.3 }) {
    const b = this.bags[i], t = this.t, [x, z] = ROW[i];
    b.root.visible = true;
    this.holdAt(who, hold, H);
    if (t < from) { this.bagStands(i); return 0; }
    const k = clamp01((t - from) / (lands - from)), gx = mix(x, to[0], k), gz = mix(z, to[1], k) + 0.16 * Math.sin(Math.PI * k), up = ramp(t, lands, held);
    const beat = (k * hops) % 1, hop = k < 1 ? high * Math.sin(Math.PI * beat) : 0;
    b.root.position.set(mix(gx, H.x, up), mix(LAND.y + hop, H.y, up), mix(gz, H.z, up));
    b.root.rotation.set(0, swing(-0.18 * (i + 0.5), who.group.rotation.y, up), k < 1 ? 0.13 * Math.sin(Math.PI * 2 * beat) : 0);
    const flat = k < 1 && k > 0 ? 0.14 * Math.cos(Math.PI * 2 * beat) : 0;
    b.root.scale.set(1 + flat * 0.6, 1 - flat * 0.6, 1 + flat * 0.6);
    return up;
  },
  /** Bag `i` is simply in somebody's arms. */
  held(i, who, hold) {
    const b = this.bags[i];
    b.root.visible = true;
    b.root.position.copy(this.holdAt(who, hold, H));
    b.root.rotation.set(0, who.group.rotation.y, 0);
  },

  /* -------------------------------------------------- the words, the lane -- */

  /** The line `key` is up from second `at` to `until`. */
  write(key, at = 0, until = Infinity) {
    const w = this.words[key], t = this.t;
    if (!w || t < at || t > until) return;
    w.visible = true;
    w.scale.setScalar(Math.max(0.001, pop(t, at, 0.35) * (until === Infinity ? 1 : 1 - 0.999 * ramp(t, until - 0.18, until))));
  },
  /** The rise, the lane and the house come up at second `at` (or have been there: -1). */
  laneUp(at) {
    const k = at < 0 ? 1 : pop(this.t, at, 0.7);
    if (k <= 0) return;
    this.grown = k;
    this.lane.visible = true;
    this.lane.scale.set(0.4 + 0.6 * Math.min(1, k), k, 0.4 + 0.6 * Math.min(1, k));
    const { house, glass } = this.lane.userData;
    house.scale.setScalar(1);
    glass.emissiveIntensity = 0.35;
  },
  /** The house hops and its windows shine, at second `at`. */
  houseShines(at) {
    const { house, glass } = this.lane.userData, k = bell(this.t, at, at + 0.5);
    house.scale.set(1 - 0.05 * k, 1 + 0.1 * k, 1 - 0.05 * k);
    glass.emissiveIntensity = 0.35 + 0.8 * during(this.t, at, at + 2, 0.3);
  },

  /* --------------------------------------------- the little parts they play -- */

  /** The master holds bag 1 in one arm; the other hand is free. */
  masterHolds(who, up = 1) { this.armsRound(who, 0, up, [1]); },
  /** His hand goes to his cap, lifts it off, and sets it back. */
  tipCap(who, from, to) {
    const t = this.t, on = during(t, from, to, 0.35), off = during(t, from + 0.35, to - 0.35, 0.35), R = who.R;
    if (on <= 0) return;
    who.cap.position.set(-R * 0.55 * off, R * 0.52 + R * 0.95 * off, R * 0.2 * off);
    who.cap.rotation.set(-0.12 + 0.15 * off, 0, 0.42 * off);
    who.head.rotation.x += 0.16 * off;
    who.group.updateWorldMatrix(true, true);
    P.set(-R * 1.05, 0, R * 0.3);
    who.cap.localToWorld(P);
    reachFor(who, 0, P.x, P.y, P.z, on);
  },
  /** The dame sinks and rises, a hand holding out her skirt. */
  curtsy(who, from, to) {
    const k = during(this.t, from, to, 0.45);
    if (k <= 0) return;
    who.hips.position.y -= 0.085 * k;
    who.skirt.scale.set(1 + 0.1 * k, 1 - 0.15 * k, 1 + 0.1 * k);
    who.head.rotation.x += 0.22 * k; who.head.rotation.z += 0.1 * k;
    who.body.rotation.x += 0.08 * k;
  },
  /** Everyone sways together from second `from`, `much` of the way. */
  swaying(from) { return ramp(this.t, from, from + 0.6) * Math.sin((this.t - from) * Math.PI * 1.1); },
  /** Lean the whole of somebody from side to side. */
  sway(who, k) { who.group.rotation.z = -0.05 * k; who.head.rotation.z -= 0.09 * k; },

  /* ------------------------------------------------------------ the acts -- */

  act_hello(t, w) {
    const { child } = this.folk;
    this.walk(child, WAY.childIn, -0.15, 1.05, Math.PI / 2, 0.12, 0.6);
    if (t > 2) child.group.rotation.y = mix(0.12, CHILD.yaw, ramp(t, w.title - 0.7, w.title));
    wave(child, 0, t, during(t, 0.8, w.title - 0.15));
    // The sheep trots in as its name is said, turns, and bows.
    const a = w.title - 0.55, b = w.title + 1.25;
    this.sheepIn(a, b);
    this.sheep.root.visible = t > a - 0.05;
    this.sh.bow = during(t, b + 0.35, b + 1.55, 0.4);
    this.sh.happy = t > b + 0.5 && t < b + 1.4 ? 1 : 0;
    this.sh.bell = Math.max(this.sh.bell, during(t, b, b + 1.8));
    if (t > a) this.seeSheep(child, ramp(t, a, a + 0.5) * 0.45);
    // Then hello to each other: the child claps, and strokes the sheep.
    clap(child, t, during(t, w.title + 0.2, b + 1.4));
    this.stroke(child, b + 1.8, b + 3.9);
    wave(child, 0, t, ramp(t, b + 4.2, b + 4.6) * (1 - ramp(t, 9.3, 9.8)));
    this.sh.roll += 0.12 * during(t, b + 1.8, b + 3.9);
    this.feel(child, (t > w.title && t < b + 1.6) || t > b + 4.2 ? 'glad' : 'laugh');
    this.write('title', w.title);
  },
  sheepIn(a, b) {
    const h = this.sh, t = this.t, k = ramp(t, a, b);
    WAY.sheepIn.c.getPointAt(k, SPOT);
    h.x = SPOT.x; h.z = SPOT.z; h.gone = k * WAY.sheepIn.long; h.trot = during(t, a, b, 0.2);
    h.yaw = swing(-Math.PI / 2, SHEEP.yaw, ramp(t, b - 0.35, b + 0.15));
    h.turn = mix(0.75, -SHEEP.yaw * 0.72, ramp(t, b - 0.35, b + 0.15));
  },
  /** The child strokes the wool of the sheep's shoulder. */
  stroke(child, from, to) {
    const k = during(this.t, from, to, 0.45);
    if (k <= 0) return;
    child.body.rotation.x += 0.2 * k;
    const u = Math.sin(this.t * 3.4);
    P.set(SHEEP.x - 0.42 + 0.06 * u, LAND.y + 1.02 + 0.05 * u, SHEEP.z + 0.32);
    this.root.localToWorld(P);
    reachFor(child, 1, P.x, P.y, P.z, k);
    this.sh.happy = Math.max(this.sh.happy, k > 0.6 ? 1 : 0);
  },
  /** The question: a lean, an open hand; at `wool` the hand goes to the wool. */
  asks(child, w) {
    const k = during(this.t, w.have - 0.15, w.wool + 0.1, 0.35);
    child.body.rotation.x += 0.16 * k;
    child.head.rotation.z += 0.14 * k;
    show(child, 1, k, 0.62);
    this.stroke(child, w.wool, w.wool + 1.5);
    this.proud(w.wool, w.wool + 1.3);
  },

  act_ask(t, w) {
    const child = this.stand(this.folk.child, CHILD);
    this.seeSheep(child, 0.45);
    this.baa(...w.baa, this.data.call);
    this.proud(w.black, w.black + 1.0);
    this.asks(child, w);
    if (w.again) { this.baa(...w.again.baa); this.proud(w.again.black, w.again.black + 0.9); this.asks(child, w.again); }
    // What is left: the child strokes the soft wool, and the sheep leans to the hand.
    const from = (w.again?.wool ?? 4.4) + 1.9;
    if (from < 8) { this.stroke(child, from, 9.6); this.sh.roll += 0.12 * during(t, from, 9.4); this.proud(from + 0.8, from + 2.2); }
    this.feel(child, t > w.wool + 0.2 && (t < w.wool + 1.4 || t > from) ? 'glad' : 'laugh');
    this.write('ask');
  },

  /** Three bags drop, one after another, the first at second `at`. */
  threeBags(at, gap = 0.45) { [0, 1, 2].forEach((i) => this.bagDrops(i, at + gap * i)); },

  act_bags(t, w) {
    const child = this.stand(this.folk.child, CHILD);
    this.yes(w.yes[0]); this.yes(w.yes[1]);
    // It looks round at the bags as they drop.
    const look1 = during(t, w.three - 0.1, w.three + 2.2, 0.4);
    this.sheepYaw(0.1, w.three - 0.2, w.three + 0.4);
    this.sh.turn = mix(-this.sh.yaw * 0.72, 0.5, look1);
    this.threeBags(w.three);
    [0, 1, 2].forEach((i) => this.count(i, w.three + 0.45 * i + 0.05));
    faceTo(child, look1 > 0.3 ? 1.1 : SHEEP.x, LAND.y + mix(1.25, 0.6, look1), -2.3, 0.4, 1);
    // The three are counted again: each hops with its number.
    if (w.again) { this.yes(w.again.yes[0]); this.yes(w.again.yes[1]); }
    const again = w.again?.three ?? 5.2;
    [0, 1, 2].forEach((i) => {
      const at = again + 0.5 * i;
      if (t < at || t > at + 0.7) return;
      this.bagStands(i, this.bagHop(i, at, 0.2));
      this.digits?.[i]?.scale.setScalar(1 + 0.35 * bell(t, at, at + 0.6));
    });
    const joy = during(t, w.three + 1.3, w.three + 2.6), joy2 = during(t, again + 0.2, 8.4);
    clap(child, t, Math.max(joy, joy2));
    child.group.position.y += 0.09 * Math.abs(Math.sin(t * 7)) * joy;
    this.feel(child, joy > 0.4 || joy2 > 0.4 ? 'glad' : t > w.three - 0.2 && t < w.three + 1 ? 'oh' : 'laugh');
    this.write('bags');
  },

  /** The child steps aside to make room, from second `from`. */
  makeRoom(from) {
    const child = this.walk(this.folk.child, WAY.childAside, from, from + 0.9, CHILD.yaw, ASIDE.yaw);
    child.group.rotation.y = mix(CHILD.yaw, ASIDE.yaw, ramp(this.t, from, from + 0.9)) - 0.5 * during(this.t, from, from + 0.9, 0.3);
    this.feel(child, 'laugh');
    return child;
  },
  /** The sheep turns to bag `i`, dips its head and noses it off at second `at`. */
  noses(i, at) {
    this.sheepYaw([0.55, 0.5, 0.7][i], at - 0.75, at - 0.25);
    const k = during(this.t, at - 0.42, at + 0.22, 0.24);
    this.sh.pitch += 0.62 * k;
    this.sh.turn = mix(-this.sh.yaw * 0.72, 0.15, during(this.t, at - 0.7, at + 0.4, 0.3));
    this.sh.x += [0.16, 0.05, 0.05][i] * bell(this.t, at - 0.3, at + 0.3);
    this.sh.bell = Math.max(this.sh.bell, during(this.t, at - 0.3, at + 0.9));
  },

  act_master(t, w) {
    const { master } = this.folk;
    // "One": the first bag hops with its number. Then he comes.
    this.sh.yaw = 0.1;
    const child = this.makeRoom(0);
    this.walk(master, WAY.masterIn, 0, 1.75, Math.PI / 2, MASTER.yaw);
    this.noses(0, 1.85);
    this.sheepYaw(-0.35, 2.3, 2.9);
    const up = this.give(0, master, HOLD.master, { from: 1.85, lands: 2.6, held: 3.05, hops: 3, to: [MASTER.x + 0.1, MASTER.z + 0.5] });
    if (t < 1.85) this.bagStands(0, this.bagHop(0, w.one, 0.18));
    this.reachDown(master, 0, during(t, 2.35, 3.05, 0.3));
    this.armsRound(master, 0, ramp(t, 2.6, 3.0), t < 3.35 ? [0, 1] : [1]);
    this.bagStands(1); this.bagStands(2);
    this.tipCap(master, 3.25, 4.9);
    if (up < 1) faceTo(master, this.bags[0].root.position.x, LAND.y + 0.8, -2.2, 0.35 * ramp(t, 1.4, 1.8), 1);
    this.feel(master, t > 3.1 ? 'glad' : 'laugh');
    faceTo(child, MASTER.x, LAND.y + 1.6, MASTER.z, 0.5 * ramp(t, 0.8, 1.4), 1);
    this.sh.happy = t > 3.3 && t < 4.8 ? 1 : 0;
    this.write('master');
    // Before it is given, the number stands over it; it goes with it on the bag.
    this.count(0, Math.max(0, w.one), 1.8);
  },
  /** Bend for a bag on the ground. */
  reachDown(who, i, k) { who.body.rotation.x += 0.42 * k; who.head.rotation.x -= 0.12 * k; },

  /** The master as he stays: his bag in one arm. */
  masterStays() {
    const m = this.stand(this.folk.master, MASTER);
    this.held(0, m, HOLD.master); this.masterHolds(m);
    return m;
  },
  dameStays() {
    const d = this.stand(this.folk.dame, DAME);
    this.held(1, d, HOLD.dame); this.armsRound(d, 1);
    return d;
  },

  act_dame(t, w) {
    const { dame } = this.folk;
    this.sh.yaw = -0.35;
    const child = this.stand(this.folk.child, ASIDE), master = this.masterStays();
    this.walk(dame, WAY.dameIn, 0, 1.75, -Math.PI / 2, DAME.yaw);
    this.noses(1, 1.85);
    this.sheepYaw(0.2, 2.3, 2.9);
    this.give(1, dame, HOLD.dame, { from: 1.85, lands: 2.4, held: 2.85, hops: 1, to: [DAME.x + 0.02, DAME.z + 0.46], high: 0.24 });
    if (t < 1.85) this.bagStands(1, this.bagHop(1, w.one, 0.18));
    this.reachDown(dame, 1, during(t, 2.15, 2.9, 0.3));
    this.curtsy(dame, 3.25, 4.9);
    if (t > 2.85) this.held(1, dame, HOLD.dame);
    this.armsRound(dame, 1, ramp(t, 2.4, 2.8));
    this.bagStands(2);
    this.count(1, Math.max(0, w.one), 1.25);
    this.feel(dame, t > 2.9 ? 'glad' : 'laugh');
    for (const who of [child, master]) faceTo(who, DAME.x, LAND.y + 1.5, DAME.z + 0.4, 0.35 * ramp(t, 0.3, 0.9), 1);
    this.feel(child, 'laugh'); this.feel(master, 'smile');
    this.sh.happy = t > 3.3 && t < 4.8 ? 1 : 0;
    this.write('dame');
  },

  /** The boy carries his bag up the lane to his house, turns, and is back at the front of it by `to` (from `from`); he sets it down beside him and waves. */
  boyGoesHome(boy, from, to, until) {
    const t = this.t;
    const top = from + (to - from) * 0.62;
    if (t < top) this.walk(boy, WAY.boyHome, from, top, BOY.yaw, TOP.yaw);
    else this.walk(boy, WAY.boyOut, top, to, TOP.yaw, GATE.yaw);
    const down = ramp(t, to + 0.2, to + 0.6);
    const hold = down > 0 ? { side: mix(HOLD.boy.side, SET_DOWN.side, down), up: mix(HOLD.boy.up, SET_DOWN.up, down), out: mix(HOLD.boy.out, SET_DOWN.out, down) } : HOLD.boy;
    this.held(2, boy, hold);
    this.armsRound(boy, 2, 1 - down);
    if (down > 0) {
      wave(boy, 1, t, ramp(t, to + 0.5, to + 0.9) * (1 - ramp(t, until - 0.4, until)));
      boy.group.position.y += 0.05 * Math.abs(Math.sin(t * 6)) * during(t, to + 0.6, until);
    }
    return down;
  },

  act_boy(t, w) {
    const { boy } = this.folk;
    this.sh.yaw = 0.2;
    this.laneUp(w.lane);
    if (w.again) this.houseShines(w.again.lane);
    const child = this.stand(this.folk.child, ASIDE), master = this.masterStays(), dame = this.dameStays();
    const here = Math.max(1.25, w.boy + 0.1), hug = here + 0.05, go = Math.max(w.lane + 0.75, hug + 1.2), home = go + 3.1;
    this.sheepYaw(0.45, 0.2, 0.9);
    if (t < go) {
      this.walk(boy, WAY.boyIn, 0, here, -Math.PI / 2, BOY.yaw, 0.8);
      this.give(2, boy, HOLD.boy, { from: hug, lands: hug + 0.25, held: hug + 0.6, hops: 1, to: [1.8, -2.42], high: 0.1 });
      if (t < hug) this.bagStands(2, this.bagHop(2, w.one, 0.18));
      this.armsRound(boy, 2, ramp(t, hug, hug + 0.4));
      boy.head.rotation.z += -0.16 * during(t, hug + 0.4, go, 0.3);
      this.feel(boy, t > hug ? 'glad' : 'laugh');
    } else {
      const down = this.boyGoesHome(boy, go, home, 11.4);
      this.feel(boy, down > 0 ? 'glad' : 'laugh');
    }
    this.count(2, Math.max(0, w.one), hug);
    // The others look after him, and wave when he is home.
    P.copy(boy.group.position);
    const px = P.x, py = P.y + 0.7, pz = P.z;
    for (const who of [child, master, dame]) faceTo(who, px, py, pz + 0.5, who === dame ? 0.3 : 0.38, 1);
    wave(child, 0, t, during(t, home + 0.5, 11.2));
    wave(master, 0, t + 0.3, during(t, home + 0.7, 11.2));
    this.feel(child, t > home ? 'glad' : 'laugh'); this.feel(master, t > home + 0.5 ? 'glad' : 'smile'); this.feel(dame, t > hug + 0.4 && t < go + 1 || t > home + 0.5 ? 'glad' : 'smile');
    // All its wool is given: the sheep is pleased.
    this.sh.turn = mix(-this.sh.yaw * 0.72, 0.25, during(t, 1, home + 0.4));
    this.sh.happy = t > home + 0.5 ? 1 : 0;
    this.sh.hop = 0.035 * Math.abs(Math.sin((t - home) * 5)) * during(t, home + 0.7, home + 2.6);
    this.write('boy');
  },

  act_whole(t, w) {
    const { child, master, dame, boy } = this.folk;
    const end = w.end + 0.7, stop = 29.1;
    this.laneUp(-1);
    this.sh.yaw = 0.45;
    // "Now let's say it all together": the boy steps back to his place, and the bags fly up out of sight.
    const up = (i) => { const k = clamp01((t - 0.15 - 0.12 * i) / 0.75); return k * k * 3.2; };
    const early = t < w.baa[0] - 0.2;
    const swayed = this.swaying(end) * (1 - ramp(t, stop - 0.8, stop));
    this.sheepYaw(-0.3, 0.6, 1.4);

    this.stand(child, ASIDE); this.stand(master, MASTER); this.stand(dame, DAME);
    this.sway(child, swayed); this.sway(master, swayed); this.sway(dame, swayed);
    clap(child, t, during(t, 0.3, w.baa[0] - 0.1));
    if (early) {
      [[0, master, HOLD.master], [1, dame, HOLD.dame]].forEach(([i, who, hold]) => { this.held(i, who, hold); this.bags[i].root.position.y += up(i); if (up(i) > 2.6) this.bags[i].root.visible = false; });
      cheer(master, t, during(t, 0.2, 1.7)); cheer(dame, t, during(t, 0.3, 1.8));
    }

    // Baa, baa, black sheep, have you any wool?
    this.baa(...w.baa);
    this.proud(w.black, w.black + 0.9);
    const ask = during(t, w.have - 0.15, w.have + 1.25);
    show(child, 1, ask, 0.62); child.body.rotation.x += 0.16 * ask; child.head.rotation.z += 0.14 * ask;
    // Yes sir, yes sir, three bags full!
    this.yes(w.yes[0]); this.yes(w.yes[1]);
    this.sheepYaw(0.1, w.three - 0.2, w.three + 0.3);
    const gap = Math.min(0.36, (w.one[0] - w.three - 0.15) / 3);
    if (!early) this.threeBags(w.three, gap);

    // One for the master, one for the dame: the bag hops across at "one" and is in the arms at the name.
    const gives = (i, who, hold, one, name, to, hops) => {
      const held = Math.max(name + 0.12, one + 0.55);
      this.give(i, who, hold, { from: one, lands: mix(one, held, 0.72), held, hops, to, high: 0.34 });
      if (t > held) this.held(i, who, hold);
      return held;
    };
    if (t > w.one[0] - 0.02) {
      const got = gives(0, master, HOLD.master, w.one[0], w.master, [MASTER.x + 0.1, MASTER.z + 0.5], 2);
      this.armsRound(master, 0, ramp(t, got - 0.35, got), [1]);
      this.tipCap(master, got + 0.1, got + 1.5);
      this.feel(master, 'glad');
    } else this.feel(master, 'laugh');
    if (t > w.one[1] - 0.02) {
      const got = gives(1, dame, HOLD.dame, w.one[1], w.dame, [DAME.x, DAME.z + 0.46], 1);
      this.curtsy(dame, got + 0.05, got + 1.4);
      if (t > got) this.held(1, dame, HOLD.dame);
      this.armsRound(dame, 1, ramp(t, got - 0.35, got));
      this.feel(dame, 'glad');
    } else this.feel(dame, 'laugh');
    for (const [i, one] of w.one.entries()) {
      const near = one - 0.05;
      const k = bell(t, near - 0.25, near + 0.35);
      this.sh.pitch += 0.45 * k; this.sh.x += 0.1 * k;
      this.sheepYaw([0.4, 0.5, 0.55][i], near - 0.5, near - 0.1);
    }

    // And one for the little boy who lives down the lane.
    const go = w.lane + 0.2, home = go + 3.0;
    if (t < 2.4) this.walk(boy, WAY.boyBack, 0.3, 1.2, GATE.yaw, BOY.yaw);
    else if (t < go) this.stand(boy, BOY);
    if (t < 2.4) {
      this.bags[2].root.visible = up(2) < 2.6;
      const side = SET_DOWN.side, out = SET_DOWN.out, c = Math.cos(GATE.yaw), s = Math.sin(GATE.yaw);
      this.bags[2].root.position.set(GATE.x + side * c + out * s, this.ground(GATE.x, GATE.z) + up(2), GATE.z - side * s + out * c);
      this.bags[2].root.rotation.y = GATE.yaw;
    }
    if (t >= w.one[2] - 0.02 && t < go) {
      const got = gives(2, boy, HOLD.boy, w.one[2], w.boy, [1.8, -2.42], 1);
      this.armsRound(boy, 2, ramp(t, got - 0.3, got));
    }
    this.houseShines(w.lane);
    if (t >= go) this.boyGoesHome(boy, go, home, stop);
    this.feel(boy, t > w.one[2] ? 'glad' : 'laugh');
    this.sheepYaw(0, home, home + 0.7);

    // Heads go with the play.
    const watch = (who, much) => {
      if (t < w.yes[0]) this.seeSheep(who, much);
      else if (t < w.one[0]) faceTo(who, SHEEP.x + 0.6, LAND.y + 0.9, -2.2, much, 1);
      else if (t > w.one[2] && t < home) faceTo(who, boy.group.position.x, boy.group.position.y + 0.6, boy.group.position.z + 0.4, much, 1);
    };
    watch(child, 0.4); if (t < w.one[0] || t > w.one[2]) { watch(master, 0.35); watch(dame, 0.3); }

    // Then all together: sway and clap, the sheep too; now and then a jump and a cheer.
    const party = during(t, end, stop);
    if (party > 0) {
      const jump = Math.max(during(t, end + 4.2, end + 6, 0.3), during(t, end + 9.4, end + 11.2, 0.3)) * (t < stop - 1 ? 1 : 0);
      clap(child, t, party * (1 - jump)); cheer(child, t, jump);
      child.group.position.y += 0.11 * Math.abs(Math.sin(t * 6.5)) * jump;
      wave(master, 0, t, jump); wave(dame, 1, t + 0.3, jump); this.armsRound(dame, 1, 1 - jump, [1]);
      this.sh.sway = swayed; this.sh.happy = 1;
      this.sh.roll += 0.1 * swayed; this.sh.bell = Math.max(this.sh.bell, 0.7 * party);
      this.sh.hop = 0.16 * Math.abs(Math.sin(t * 5.2)) * jump;
      this.sway(boy, -swayed * 0.7);
      if (t > home) { this.sh.fluff = Math.max(this.sh.fluff, 0.7 * jump); }
    }
    this.feel(child, party > 0.3 || early ? 'glad' : 'laugh');

    this.write('title', 1.05, w.baa[0] - 0.1);
    this.write('ask', w.baa[0] - 0.1, w.yes[0] - 0.1);
    this.write('bags', w.yes[0] - 0.1, w.one[0] - 0.1);
    this.write('master', w.one[0] - 0.1, w.one[1] - 0.1);
    this.write('dame', w.one[1] - 0.1, w.one[2] - 0.1);
    this.write('boy', w.one[2] - 0.1, end);
    this.write('title', end);
  },

  /** The master steps to his right while the child is at the sheep (from `hugAt` to `hugTo`), and back again. */
  masterMakesWay(master, hugAt, hugTo) {
    const t = this.t, k = ramp(t, hugAt - 1.2, hugAt - 0.1) - ramp(t, hugTo + 0.1, hugTo + 1.2);
    this.stand(master, { x: MASTER.x - MAKE_WAY * k, z: MASTER.z, yaw: MASTER.yaw });
    stride(master, MAKE_WAY * k, 0.6 * Math.max(during(t, hugAt - 1.2, hugAt - 0.1), during(t, hugTo + 0.1, hugTo + 1.2)), 0);
  },

  act_bye(t, w) {
    const { child, master, dame, boy } = this.folk;
    this.laneUp(-1);
    this.sh.yaw = 0;
    const last = 13.6, hugAt = Math.max(6.2, w.black + 2.6), hugTo = hugAt + 2.6;
    // "Well done, kids!": a cheer. The child then goes over to the sheep.
    if (t < hugAt - 1.2) this.stand(child, ASIDE);
    else if (t < hugTo) this.walk(child, WAY.childHug, hugAt - 1.2, hugAt, ASIDE.yaw, 1.05);
    else {
      // Back to the others with small steps, the face still to the child who watches.
      this.walk(child, WAY.childBack, hugTo, hugTo + 1.1, 1.05, 0.2);
      child.group.rotation.y = mix(1.05, 0.2, ramp(t, hugTo, hugTo + 0.4)) - 0.5 * during(t, hugTo + 0.1, hugTo + 1.1, 0.3);
    }
    this.masterMakesWay(master, hugAt, hugTo); this.stand(dame, DAME);
    this.held(0, master, HOLD.master); this.masterHolds(master);
    this.held(1, dame, HOLD.dame);
    this.stand(boy, GATE);
    this.held(2, boy, SET_DOWN);

    const well = during(t, 0.15, w.bye - 0.1);
    clap(child, t, well);
    this.sh.hop = 0.07 * Math.abs(Math.sin(t * 6)) * well;
    cheer(boy, t, well);
    boy.group.position.y += 0.07 * Math.abs(Math.sin(t * 7)) * Math.max(well, during(t, 9.6, last));

    // "Bye-bye, black sheep!": everyone waves; the sheep baas and jumps.
    const byes = [[w.bye - 0.05, hugAt - 1.3], [hugTo + 1.0, last]];
    for (const [a, b] of byes) {
      const k = during(t, a, b);
      wave(child, 0, t, k);
      wave(master, 0, t + 0.2, k);
      wave(boy, 1, t + 0.1, k);
      if (k > 0) { this.sway(master, Math.sin(t * 3.4) * k * 0.6); this.sway(dame, Math.sin(t * 3.4) * k * 0.6); }
      wave(dame, 1, t + 0.4, k);
    }
    // The dame keeps her bag in one arm while the other waves.
    this.armsRound(dame, 1, 1, [0]);
    this.armsRound(dame, 1, 1 - Math.max(...byes.map(([a, b]) => during(t, a, b))), [1]);
    for (const at of [w.black + 0.1, 11.3]) {
      this.baa(at);
      this.sh.hop = Math.max(this.sh.hop, 0.2 * bell(t, at + 0.1, at + 0.75), 0.13 * bell(t, at + 0.8, at + 1.3));
      this.proud(at, at + 1.3);
    }

    // The hug: arms round the woolly neck, cheek to cheek.
    const hug = during(t, hugAt - 0.1, hugTo, 0.4);
    if (hug > 0) {
      child.body.rotation.x += 0.2 * hug;
      child.head.rotation.z += 0.18 * hug;
      for (const [a, x, y, z] of [[0, SHEEP.x - 0.2, 0.86, SHEEP.z + 0.62], [1, SHEEP.x - 0.3, 1.18, SHEEP.z + 0.42]]) {
        P.set(x, LAND.y + y, z);
        this.root.localToWorld(P);
        reachFor(child, a, P.x, P.y, P.z, hug);
      }
      this.sh.happy = 1;
      this.sh.roll += 0.2 * hug;
      this.sh.turn = -0.25 * hug;
    }
    const glad = t < w.bye || t > w.black;
    this.feel(child, glad ? 'glad' : 'laugh'); this.feel(master, glad ? 'glad' : 'laugh'); this.feel(dame, glad ? 'glad' : 'laugh'); this.feel(boy, 'glad');
    if (t < w.bye) this.write('title'); else this.write('bye', w.bye - 0.02);
  },
});

/** How each of them holds their bag, in metres from the ground between their feet: to their +x, up, and in front. */
const HOLD = {
  master: { side: 0.12, up: 0.66, out: 0.36 },
  dame: { side: 0, up: 0.54, out: 0.38 },
  boy: { side: -0.4, up: 0.05, out: 0.14 },
};
/** The boy's bag on the ground beside him. */
const SET_DOWN = { side: -0.45, up: 0, out: 0.12 };
