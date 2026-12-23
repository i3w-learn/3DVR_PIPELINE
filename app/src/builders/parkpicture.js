/**
 * चित्र-पार्क: a toy park on a stand, to look at and talk about.
 *
 * The picture talk lesson as one small play. On a plain page of soft sky
 * colour stands a whole park as one tidy toy model: a round of green with
 * eight things on it, each in a place of its own. A child stands at its front
 * corner. Every step has the same two beats, and the picture says both:
 *
 *   "What do you see?"  the whole park; the child shades her eyes and looks
 *                       across it, and a soft light drifts over it as eyes do
 *                       when they search, and comes to rest on one thing,
 *                       which gives a little hop
 *   "I see a swing."    that thing comes out of the park, big, to the front,
 *                       with the people who use it; the park slides back and
 *                       pales; its name stands over it, and it does what the
 *                       voice says
 *
 * and then it goes home, and the park is whole again for the next question.
 *
 *   parkpicture   `plan` is JSON from tools/build/parktalk.js: the words, how
 *                 long each step is, and for each step what happens (`act`)
 *                 and when the voice says what, in each language (`at`)
 *
 * Nothing here remembers anything: each frame everybody is asked "it is
 * second 3 of the step called `swing`, where are you?", and the answer is a
 * sum. So a paused lesson holds still, a step gone back to starts again, and
 * thirty headsets agree.
 *
 * The small things are the big ones made lighter and melted into a few pieces
 * each (parkpicture-things.js, `melt`), so the whole park costs little to draw.
 * The people are parkpicture-folk.js.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import {
  armTo, blink, breathe, cheer, clap, faceTo, fly, footTo, look, person, reachFor, rest, shade, sit, stride, wave,
} from './parkpicture-folk.js';
import {
  BED, POOL, SEESAW, SLIDE, SWING, ball, bloom, can, cart, chuteLine, coneParts, cord, dog, drum, flowerBed, fountain, hoop, joint, kite, light, made, melt, seesaw, slide, stuff, swing, tree,
} from './parkpicture-things.js';
import { place } from './terrain.js';

const TAU = Math.PI * 2, PI = Math.PI;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 until `from`, and 1 from `over` seconds after it. */
const after = (t, from, over = 0.3) => smooth((t - from) / over);
/** Grows from nothing, a little too big, and settles. */
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** One hop, `high` metres, that starts at `from`. */
const hop = (t, from, high = 0.1, over = 0.4) => { const k = (t - from) / over; return k > 0 && k < 1 ? high * 4 * k * (1 - k) : 0; };
/** A value that goes from key to key [[second, value], ...], slowing at each. */
function keyed(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) if (t < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], smooth((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  return keys.at(-1)[1];
}
/** There and back: +1 and -1 at the given seconds, then on in the same way every `beat` until `end`, where it is still. */
function toAndFro(t, first, times, beat, end) {
  const keys = [[first, 0], ...times.map((s, i) => [s, i % 2 ? -1 : 1])];
  let s = times.at(-1), v = keys.at(-1)[1];
  while (s + beat < end - beat * 0.8) { s += beat; v = -v; keys.push([s, v]); }
  keys.push([end, 0]);
  return keyed(t, keys);
}

/* ------------------------------------------------------------- where -- */

const PAGE = '#cbe6f7';
/** The top of the stand, of the front lawn, and of the raised lawn at the back. */
const BASE = 0.36, LAWN = 0.42, BACK = 0.89;
/** Where a found thing comes to. */
const FRONT = { x: 0.06, y: LAWN, z: -2.35 };
/** Where the child stands. */
const CORNER = { x: -2.02, z: -2.3 };

/** The eight, in the order the voice names them: their place in the park and size there, and how they stand when they are big. */
const EIGHT = [
  { act: 'swing', x: -0.84, z: -3.12, y: BACK, s: 0.42, yaw: -0.95, big: { s: 0.93, x: 0.02, z: -0.42 } },
  { act: 'slide', x: -1.64, z: -3.12, y: BACK, s: 0.38, yaw: -0.38, big: { s: 0.94, x: 0.05, z: 0 } },
  { act: 'seesaw', x: -0.93, z: -2.24, y: LAWN, s: 0.38, yaw: 0.2, big: { s: 0.98, x: 0.04, z: -0.2 } },
  { act: 'fountain', x: 0.02, z: -3.12, y: BACK, s: 0.5, yaw: 0, big: { s: 0.98, x: 0, z: -0.32 } },
  { act: 'icecream', x: 1.1, z: -2.26, y: LAWN, s: 0.36, yaw: 0, big: { s: 0.96, x: -0.12, z: -0.1 } },
  { act: 'dog', x: 0.06, z: -2.2, y: LAWN, s: 0.4, yaw: 0, big: { s: 1.04, x: 0, z: 0 } },
  { act: 'gardener', x: 0.88, z: -3.12, y: BACK, s: 0.45, yaw: 0, big: { s: 1.04, x: 0, z: 0 } },
  { act: 'kite', x: 1.72, z: -3.12, y: BACK, s: 0.42, yaw: 0, big: { s: 1.0, x: -0.1, z: 0 } },
];
const numberOf = (act) => EIGHT.findIndex((e) => e.act === act);

const KID = { leg: 0.28, torso: 0.33, head: 0.2, wide: 0.112, arm: 0.4 };
const FOLK = {
  guide: { ...KID, dress: 'frock', hair: 'plaits', skin: '#dfa97c', locks: '#2a1710', top: '#ffc02e', trim: '#ffffff', ribbon: '#e8453a', shoe: '#e8453a', pocket: '#f08c1e', seed: 0.4 },
  swinger: { ...KID, knees: true, dress: 'frock', hair: 'bunches', skin: '#c98f64', locks: '#22130c', top: '#f0559a', trim: '#ffffff', ribbon: '#ffc62e', shoe: '#7a4fd0', seed: 1.1 },
  slider: { ...KID, dress: 'tee', hair: 'boy', skin: '#d6a077', locks: '#22130c', top: '#2fa8e0', bottom: '#2f4f9a', trim: '#ffffff', shoe: '#e8453a', seed: 2.3 },
  left: { ...KID, knees: true, dress: 'tee', hair: 'boy', skin: '#b97f55', locks: '#1c100a', top: '#29a86a', bottom: '#8a5a2c', trim: '#ffe37a', shoe: '#2f4f9a', seed: 3.1 },
  right: { ...KID, knees: true, dress: 'frock', hair: 'bunches', skin: '#dfa97c', locks: '#2a1710', top: '#8f5fe0', trim: '#ffffff', ribbon: '#ff7fae', shoe: '#e8453a', seed: 4.2 },
  seller: { leg: 0.46, torso: 0.42, head: 0.205, wide: 0.15, arm: 0.5, dress: 'kurta', hair: 'short', skin: '#c78c5e', locks: '#22130c', top: '#fff7ea', bottom: '#e9eef5', trim: '#5cc4e8', shoe: '#8a5230', moustache: { color: '#22130c' }, brows: '#22130c', seed: 1.7 },
  eater: { ...KID, dress: 'tee', hair: 'boy', skin: '#dfa97c', locks: '#2a1710', top: '#ff8a3c', bottom: '#2f6fb8', trim: '#ffffff', shoe: '#29a86a', seed: 0.9 },
  lady: { leg: 0.5, torso: 0.45, head: 0.205, wide: 0.15, arm: 0.52, dress: 'kameez', hair: 'plait', skin: '#d6a077', locks: '#22130c', top: '#ef5a6f', bottom: '#fff3d6', trim: '#ffc62e', ribbon: '#ffc62e', shoe: '#8a5230', bindi: '#c8102e', earrings: '#ffc62e', seed: 2.9 },
  gardener: { leg: 0.44, torso: 0.42, head: 0.205, wide: 0.155, arm: 0.5, dress: 'saree', hair: 'bun', skin: '#b97f55', locks: '#22130c', top: '#2fa35c', blouse: '#f08c1e', trim: '#ffe37a', shoe: '#8a5230', bindi: '#c8102e', earrings: '#ffc62e', seed: 3.8 },
  flyer: { ...KID, dress: 'frock', hair: 'plaits', skin: '#c98f64', locks: '#22130c', top: '#19b5a5', trim: '#ffffff', ribbon: '#ffc62e', shoe: '#f0559a', seed: 5.1 },
  friend: { ...KID, dress: 'tee', hair: 'boy', skin: '#dfa97c', locks: '#2a1710', top: '#ef4f4a', bottom: '#2f4f9a', trim: '#ffe37a', shoe: '#ffb02e', seed: 6.3 },
};

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();

/* ----------------------------------------------------- the eight sets -- */

/** Drops of water: a few hundred little balls drawn at once. `set(i, x, y, z, size)`. */
function drops(paint, n) {
  const mesh = new THREE.InstancedMesh(made([ball(1, 0, 0, 0, '#7fd0f8', {}, [0.9, 1.1], 8, 6)], paint).geometry, paint, n), m = new THREE.Matrix4();
  mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return { mesh, set: (i, x, y, z, size) => { m.makeScale(size, size * 1.25, size); m.setPosition(x, y, z); mesh.setMatrixAt(i, m); }, done: () => { mesh.instanceMatrix.needsUpdate = true; } };
}

/**
 * Each of these makes one of the eight with its people, and says how it is
 * standing: `pose(s)` with `s.T` the clock and whatever its act needs. `keep`
 * is what still moves when it is small, and `idle` moves that.
 */
const SETS = {
  swing(paint, low) {
    const { g, arm } = swing(paint), girl = person(FOLK.swinger, { paint, low });
    arm.add(girl.group);
    const pose = ({ T = 0, angle = 0, speed = 0, happy = false }) => {
      arm.rotation.z = angle;
      rest(girl);
      girl.group.position.set(0, -SWING.long + 0.085, 0); girl.group.rotation.y = PI / 2;
      sit(girl, 1); girl.hips.position.y = 0;
      const kick = clamp01(0.5 + angle * 0.7);
      girl.legs.forEach((l, i) => { l.rotation.set(-1.35 - 0.12 * kick, (i ? 1 : -1) * 0.1, 0); l.userData.knee.rotation.x = mix(1.35, 0.15, kick); });
      for (const i of [0, 1]) armTo(girl, i, (i ? 1 : -1) * 0.215, girl.torso * 0.98, 0.03);
      girl.body.rotation.x = -0.12 * angle; girl.head.rotation.y = -0.4;
      blink(girl, T, 'laugh'); if (happy) look(girl, 'happy', 'laugh');
      fly(girl, Math.max(-0.9, Math.min(1.25, speed * 0.42)));
    };
    return { g, pose, people: [girl], keep: [arm], idle: (T, m) => { arm.rotation.z = 0.3 * m * Math.sin(T * 2.4); } };
  },

  slide(paint, low) {
    const { g } = slide(paint), boy = person(FOLK.slider, { paint, low }), { high, ladder: [a, b] } = SLIDE;
    g.add(boy.group);
    const pose = ({ T = 0, climb = 0, slid = 0, cheered = 0, waving = 0 }) => {
      rest(boy); blink(boy, T, 'smile');
      boy.group.rotation.y = PI / 2;
      if (slid <= 0) {
        const n = 6, f = climb * n, step = Math.min(n, Math.floor(f) + smooth(f - Math.floor(f))), k = step / n;
        const onto = smooth((climb - 0.62) / 0.38), down = smooth((climb - 0.6) / 0.35), going = climb > 0 && climb < 1 ? 1 : 0;
        const lx = mix(a[0], b[0], k) - 0.16;
        boy.group.position.set(mix(climb > 0 ? lx : a[0] - 0.2, -0.43, onto), high * k, 0);
        if (down > 0) { sit(boy, down); boy.body.rotation.x = -0.05; } else {
          boy.body.rotation.x = 0.16 * going;
          boy.legs.forEach((l, i) => { l.rotation.x = -going * 0.75 * Math.max(0, Math.sin(PI * f + (i ? PI : 0))); });
        }
        if (going) for (const i of [0, 1]) armTo(boy, i, (i ? 1 : -1) * 0.17, boy.torso * (0.95 + 0.22 * Math.sin(PI * f + (i ? 0 : PI))), 0.24, 1 - down * 0.7);
        boy.head.rotation.y = -0.5 - 0.2 * onto; boy.head.rotation.x = -0.12 * going;
        if (waving) wave(boy, 0, T, waving);
      } else {
        const u = slid * 0.955;
        chuteLine.getPointAt(u, A); chuteLine.getTangentAt(u, B);
        const slope = Math.atan2(-B.y, B.x);
        sit(boy, 1); boy.hips.position.y = 0.062;
        boy.group.position.set(A.x, A.y, 0);
        boy.hips.rotation.x = slope; boy.body.rotation.x = -slope * 0.85 - 0.12 * Math.sin(PI * clamp01(slid));
        boy.head.rotation.y = -0.75;
        // One arm up while he slides (the far one, so his face is clear); landed, he turns to us and both go up.
        const landed = after(cheered, 0.02, 0.3);
        boy.group.rotation.y = mix(PI / 2, 0.5, landed); boy.group.position.y += 0.05 * landed; boy.head.rotation.y = mix(-0.75, -0.2, landed);
        armTo(boy, 1, boy.arms[1].shoulder.position.x + 0.2, boy.torso + 0.32, 0.02, clamp01(slid * 6));
        armTo(boy, 0, -0.3, boy.torso * 0.45, 0.12, clamp01(slid * 6));
        if (landed > 0) cheer(boy, T, landed);
        look(boy, slid > 0.97 && (T % 1.2) > 0.5 ? 'open' : 'happy', 'laugh');
        if (cheered) boy.group.position.y += 0.05 * Math.abs(Math.sin(cheered * 7)) * Math.exp(-cheered * 1.2);
      }
    };
    return { g, pose, people: [boy], keep: [boy.arms[0].shoulder], idle: (T, m, w) => small(boy, 0, T, w) };
  },

  seesaw(paint, low) {
    const { g, arm } = seesaw(paint), kids = [person(FOLK.left, { paint, low }), person(FOLK.right, { paint, low })];
    kids.forEach((k) => arm.add(k.group));
    const pose = ({ T = 0, tilt = 0, happy = false }) => {
      arm.rotation.z = tilt * 0.28;
      kids.forEach((k, i) => {
        const s = i ? 1 : -1, up = s * tilt;
        rest(k); k.hips.position.y = 0;
        k.group.position.set(s * SEESAW.seat, 0.185 + 0.05 * Math.max(0, up) * 0, 0); k.group.rotation.y = -s * PI / 2;
        k.legs.forEach((l, j) => { l.rotation.set(-1.05 + 0.3 * up, 0, (j ? 1 : -1) * 0.3); l.userData.knee.rotation.x = 0.75 - 0.45 * up; });
        for (const j of [0, 1]) armTo(k, j, (j ? 1 : -1) * 0.1, 0.17, 0.33);
        k.body.rotation.x = up * 0.12;
        k.head.rotation.y = s * 0.62; k.head.rotation.x = -0.1 * up;
        blink(k, T, up > 0.2 || happy ? 'laugh' : 'smile'); if (happy && up > 0.5) look(k, 'happy', 'laugh');
        fly(k, -0.5 * up);
      });
    };
    return { g, pose, people: kids, keep: [arm], idle: (T, m) => { arm.rotation.z = 0.24 * m * Math.sin(T * 1.9); } };
  },

  fountain(paint, low, water) {
    const { g } = fountain(paint), jets = joint(g, 0, POOL.nozzle, 0), arcs = [];
    const N = low ? 8 : 9, M = low ? 0 : 6;
    for (let i = 0; i < N + M; i += 1) {
      const inner = i >= N, c = cord(water, low ? 9 : 18, low ? 5 : 7, inner ? '#8fdcff' : '#45b8f2');
      jets.add(c); arcs.push({ c, a: (inner ? (i - N + 0.5) / M : i / N) * TAU, r: inner ? 0.27 : 0.56, k: inner ? 1 : 0.86 });
    }
    const rain = low ? null : drops(water, 90);
    if (rain) g.add(rain.mesh);
    /** Where the water of one arc is, `u` of its way from the nozzle to the pool. */
    const flow = (arc, h, u, out) => {
      const H = Math.max(0.02, h * arc.k), m = 1 / (1 + Math.sqrt(1 + (POOL.nozzle - POOL.water) / H)), q = (u - m) / m, r = 0.02 + (arc.r - 0.02) * u;
      return out.set(Math.cos(arc.a) * r, H * (1 - q * q), Math.sin(arc.a) * r);
    };
    /** `h` is how high the water is thrown, `reach` how much of its way it has gone, `splash` seconds since the splash. */
    const pose = ({ T = 0, h = 0.35, reach = 1, splash = -1 }) => {
      for (const arc of arcs) arc.c.userData.lay((u, out) => flow(arc, h, u * reach, out), (u) => (0.03 - 0.01 * u) * (u > 0.97 && reach < 1 ? 1.2 : 1));
      if (!rain) return;
      let n = 0;
      arcs.forEach((arc, i) => { for (let j = 0; j < 2; j += 1) { const u = (T * 0.9 + i * 0.37 + j * 0.5) % 1; flow(arc, h, Math.min(1, u * reach), A); rain.set(n, A.x, A.y + POOL.nozzle, A.z, 0.034 * (reach > 0.4 ? 1 : 0.01)); n += 1; } });
      // The splash: two rings of drops jump out of the pool.
      for (let i = 0; i < 48; i += 1) {
        const a = (i / 24) * TAU + (i >= 24 ? 0.13 : 0), late = i >= 24 ? 0.14 : 0, t = splash - late, tall = (i >= 24 ? 2.2 : 3.1) + 0.35 * Math.sin(i * 2.4), y = POOL.water + tall * t - 4.4 * t * t;
        const on = splash >= 0 && t > 0 && y > POOL.water - 0.02, r = 0.5 + (i >= 24 ? 0.16 : 0.34) * t;
        rain.set(n, Math.cos(a) * r, y, Math.sin(a) * r, on ? 0.05 : 0.0001); n += 1;
      }
      // And after it small ones, wherever the water lands.
      for (let i = n; i < 90; i += 1) {
        const t = (T * 1.7 + i * 0.29) % 1, a = i * 2.39, y = POOL.water + 0.16 * 4 * t * (1 - t);
        rain.set(i, Math.cos(a) * (0.52 + 0.1 * t), y, Math.sin(a) * (0.52 + 0.1 * t), reach > 0.98 ? 0.022 : 0.0001);
      }
      rain.done();
    };
    return { g, pose, people: [], keep: [], loose: jets, idle: (T, m) => { jets.scale.y = 1 + 0.14 * m * Math.sin(T * 3.1); } };
  },

  icecream(paint, low) {
    const { g } = cart(paint), man = person(FOLK.seller, { paint, low }), boy = person(FOLK.eater, { paint, low });
    const R = FOLK.seller.head;
    man.skull.add(made([drum(R * 1.02, R * 1.04, R * 0.4, 0, R * 0.62, -R * 0.05, '#ef4f4a', { rx: -0.08 }, 24), drum(R * 1.0, R * 1.02, R * 0.12, 0, R * 0.86, -R * 0.07, '#fffaf0', { rx: -0.08 }, 24)], paint));
    const r = FOLK.eater.head, tongue = made([ball(r * 0.13, 0, 0, 0, '#f27a84', { sz: 1.5, sy: 0.5 }, [1, 1], 10, 8)], paint, { casts: false });
    boy.skull.add(tongue);
    const cone = joint(g); cone.add(made(coneParts(0, 0, 0, low ? 1.4 : 1.35), paint));
    g.add(man.group, boy.group);
    /** `reach` the seller holding the cone out, `have` the boy taking it to himself, `yum` seconds of licking. */
    const pose = ({ T = 0, reach = 0, have = 0, yum = -1, waving = 0 }) => {
      rest(man); man.group.position.set(0.16, 0, -0.45); man.group.rotation.y = 0.2; breathe(man, T); blink(man, T, reach > 0 ? 'laugh' : 'smile');
      rest(boy); boy.group.position.set(1.0, 0, 0.22); boy.group.rotation.y = -0.62; breathe(boy, T); blink(boy, T, 'smile');
      cone.visible = reach > 0.01;
      tongue.visible = false;
      g.updateWorldMatrix(true, true);
      // Out of the cart, over its end, into the boy's hand, and up beside his mouth.
      A.set(mix(0.25, 0.66, smooth(reach * 1.4 - 0.4)), mix(0.72, 0.98, smooth(reach * 2)), mix(-0.12, 0.12, reach));
      if (have > 0 || yum >= 0) {
        const lick = yum >= 0 ? 0.5 - 0.5 * Math.cos(yum * 5.2) : 0, up = after(yum, -0.3, 0.45);
        B.set(-0.115, boy.leg + mix(boy.torso * 0.72, boy.torso + 0.06, up), 0.34 - 0.055 * up).applyAxisAngle(C.set(0, 1, 0), -0.62).add(boy.group.position);
        A.lerp(B, smooth(have));
        if (yum >= 0) {
          boy.head.rotation.x += 0.14 * lick; boy.head.rotation.y += -0.16;
          look(boy, 'happy', 'laugh'); tongue.visible = true; tongue.position.set(-r * 0.03, -r * 0.42, r * (0.86 + 0.22 * lick));
          const s = yum * 5; armTo(boy, 1, 0.03 + 0.055 * Math.cos(s), boy.torso * 0.3 + 0.05 * Math.sin(s), boy.front + 0.055, after(yum, 0.05, 0.3));
          boy.body.rotation.z += 0.05 * Math.sin(yum * 5);
        } else look(boy, 'open', 'laugh');
      }
      cone.position.copy(A);
      if (reach > 0) {
        B.copy(A).y -= 0.15; g.localToWorld(B);
        if (have < 0.35) { reachFor(man, 1, B.x, B.y, B.z, clamp01(reach * 3) * (1 - after(have, 0.12, 0.2))); man.head.rotation.y += 0.35; }
        const take = Math.max(after(reach, 0.45, 0.5), have > 0 ? 1 : 0);
        if (take > 0) reachFor(boy, 0, B.x, B.y, B.z, take);
        if (have <= 0) { boy.head.rotation.y -= 0.3; boy.head.rotation.x -= 0.1; }
      }
      if (waving) { wave(man, 0, T, waving); }
    };
    return { g, pose, people: [man, boy], keep: [boy.arms[1].shoulder], idle: (T, m, w) => small(boy, 1, T, w) };
  },

  dog(paint, low) {
    const g = new THREE.Group(), lady = person(FOLK.lady, { paint, low }), d = dog(paint), lead = cord(paint, 14, 6, '#e23a3a');
    const flower = made([ball(0.05, 0, 0.2, 0, '#ffd84d', { sz: 0.6 }), ...Array.from({ length: 6 }, (_, i) => ball(0.05, 0.075 * Math.cos(i * TAU / 6), 0.2 + 0.075 * Math.sin(i * TAU / 6), -0.01, '#ff6f9f', { sz: 0.45 }, [0.95, 1.03], 10, 8)), drum(0.012, 0.014, 0.2, 0, 0.1, -0.01, '#3fa650', {}, 6)], paint);
    flower.position.set(0.93, 0, 0.3);
    g.add(lady.group, d.g, lead, flower);
    d.g.scale.setScalar(0.72);
    /** `x` where the lady is, `gone` how far she has walked, `much` how much she is in stride, `sniff` the dog's nose down. */
    const pose = ({ T = 0, x = -0.42, gone = 0, much = 0, sniff = 0, wag = 1, waving = 0, flowers = 1 }) => {
      rest(lady); lady.group.position.set(x, 0, -0.1); lady.group.rotation.y = mix(0.55, 1.12, much); breathe(lady, T); blink(lady, T, 'smile');
      stride(lady, gone, much);
      lady.head.rotation.y -= 0.35 * much;
      if (sniff > 0) { lady.head.rotation.y += 0.25 * sniff; lady.head.rotation.x += 0.12 * sniff; look(lady, 'happy', 'smile'); }
      armTo(lady, 1, 0.2, lady.torso * 0.36, 0.26);
      if (waving) wave(lady, 0, T, waving);
      // The dog trots ahead, two legs at a time, corner to corner.
      const p = gone * 9;
      d.g.position.set(x + 0.86, 0.02 * Math.abs(Math.sin(p)) * much, 0.16); d.g.rotation.y = mix(0.95, 1.2, much);
      d.legs.forEach((l, i) => { l.rotation.x = 0.55 * much * Math.sin(p + (i === 1 || i === 2 ? PI : 0)); });
      d.body.rotation.x = 0.1 * sniff; d.body.position.y = 0;
      d.head.rotation.set(0.95 * sniff + 0.05 * Math.sin(T * 7) * sniff, -0.42 * (1 - sniff) + 0.12 * Math.sin(T * 1.3), 0.1 * Math.sin(T * 1.1));
      d.tail.rotation.set(0, 0, 0.6 * wag * Math.sin(T * 13));
      d.ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.16 + 0.16 * much * Math.abs(Math.sin(p))); });
      flower.visible = flowers > 0.01; flower.scale.setScalar(Math.max(0.01, flowers));
      g.updateWorldMatrix(true, true);
      lady.arms[1].hand.getWorldPosition(A); g.worldToLocal(A);
      d.collar.getWorldPosition(B); g.worldToLocal(B);
      lead.userData.lay((u, out) => out.lerpVectors(A, B, u).setY(mix(A.y, B.y, u) - 0.1 * 4 * u * (1 - u)), () => 0.0125);
    };
    return { g, pose, people: [lady], keep: [d.tail, lady.arms[0].shoulder], idle: (T, m, w) => { d.tail.rotation.z = 0.6 * Math.sin(T * 11); small(lady, 0, T, w); } };
  },

  gardener(paint, low, water) {
    const g = new THREE.Group(), in_ = joint(g, -0.42, 0, 0), who = person(FOLK.gardener, { paint, low }), bed = flowerBed(paint), c = can(paint), R = FOLK.gardener.head;
    // A straw hat, pushed back so her face is seen.
    who.skull.add(made([{ geometry: new THREE.CylinderGeometry(R * 1.62, R * 1.7, R * 0.07, low ? 16 : 32), matrix: place(0, R * 0.62, -R * 0.2, { rx: -0.3 }), color: '#f3cf7a', shade: [0.95, 1.05] }, ball(R * 0.98, 0, R * 0.66, -R * 0.22, '#f3cf7a', { sy: 0.66, rx: -0.3 }), hoop(R * 1.0, R * 0.09, 0, R * 0.7, -R * 0.22, '#ef4f4a', { rx: PI / 2 - 0.3 })], paint));
    in_.add(who.group, bed.g, c.g);
    const rain = low ? null : drops(water, 70);
    if (rain) in_.add(rain.mesh);
    /** `pour` how far the can is tipped, `wet` how strongly it rains, `open` how open each flower is. */
    const pose = ({ T = 0, pour = 0, wet = 0, open = () => 1, waving = 0 }) => {
      rest(who); who.group.position.set(-0.3, 0, -0.06); who.group.rotation.y = 0.82; breathe(who, T); blink(who, T, pour > 0.5 ? 'laugh' : 'smile');
      who.body.rotation.x += 0.08 * pour; who.head.rotation.x += 0.1 + 0.08 * pour; who.head.rotation.y -= 0.18;
      c.g.position.set(mix(0.0, 0.1, pour), mix(0.52, 0.65, pour) + 0.012 * Math.sin(T * 5) * pour, 0.27);
      c.g.rotation.z = mix(0.05, -0.46, pour);
      in_.updateWorldMatrix(true, true);
      A.set(0, 0.21, 0).applyMatrix4(c.g.matrixWorld); reachFor(who, 1, A.x, A.y, A.z);
      if (waving) wave(who, 0, T, waving); else { A.set(-0.19, 0, 0).applyMatrix4(c.g.matrixWorld); reachFor(who, 0, A.x, A.y, A.z); }
      bed.flowers.forEach((f, i) => bloom(f, open(i), 0.04 * Math.sin(T * 2 + i)));
      if (rain) {
        c.rose.getWorldPosition(A); in_.worldToLocal(A);
        for (let i = 0; i < 70; i += 1) {
          const u = (T * 1.55 + i * 0.6180339) % 1, f = (i * 0.37) % 1, x = mix(A.x + 0.02, 1.2, f), z = mix(0.2, -0.16, (i * 0.71) % 1);
          rain.set(i, mix(A.x, x, u), A.y + (0.22 * f + 0.05) * 4 * u * (1 - u) - (A.y - 0.3) * u * u, mix(A.z, z, Math.min(1, u * 1.6)), wet > 0.02 ? 0.0165 * Math.min(1, wet) * (u < 0.94 ? 1 : 0.01) : 0.0001);
        }
        rain.done();
      }
    };
    return { g, pose, people: [who], keep: [who.arms[0].shoulder], idle: (T, m, w) => small(who, 0, T, w) };
  },

  kite(paint, low) {
    const g = new THREE.Group(), girl = person(FOLK.flyer, { paint, low }), boy = person(FOLK.friend, { paint, low }), k = kite(paint), line = cord(paint, 14, 5, '#ffffff'), up = joint(g), reel = made([drum(0.02, 0.02, 0.16, 0, 0, 0, '#b9824e', { rz: PI / 2 }, 10), drum(0.045, 0.045, 0.07, 0, 0, 0, '#ffffff', { rz: PI / 2 }, 14)], paint);
    up.add(k.g);
    g.add(girl.group, boy.group, line, reel);
    /** `x` where the girl is; `kx`, `ky` where the kite is; `point` both pointing up at it. */
    const pose = ({ T = 0, x = 0, gone = 0, much = 0, kx = 0.62, ky = 1.62, size = 1, point = 0 }) => {
      const turn = mix(0.5, 1.15, much);
      rest(girl); girl.group.position.set(x, 0, 0.02); girl.group.rotation.y = turn; breathe(girl, T); blink(girl, T, much || point ? 'laugh' : 'smile'); stride(girl, gone, much, 0.75);
      rest(boy); boy.group.position.set(x - 0.52, 0, 0.12); boy.group.rotation.y = turn + 0.05; breathe(boy, T); blink(boy, T, much || point ? 'laugh' : 'smile'); stride(boy, gone + 0.21, much, 0.75);
      for (const who of [girl, boy]) { who.head.rotation.y -= 0.3 * much; who.head.rotation.x -= 0.16 * point + 0.08; }
      const tug = 0.03 * Math.sin(T * 6) * (much + point);
      armTo(girl, 0, 0.0, girl.torso * 0.62 + tug, 0.27); armTo(girl, 1, 0.12, girl.torso * 0.62 + tug, 0.26);
      up.position.set(kx + 0.05 * Math.sin(T * 1.7), ky + 0.04 * Math.sin(T * 2.3), 0); up.rotation.z = -0.32 + 0.12 * Math.sin(T * 1.9); up.scale.setScalar(size);
      if (!low) k.wave(T);
      g.updateWorldMatrix(true, true);
      if (point > 0) {
        A.set(kx, ky, 0); g.localToWorld(A); reachFor(boy, 1, A.x, A.y, A.z, point);
        A.set(kx, ky, 0); g.localToWorld(A); faceTo(boy, A.x, A.y, A.z, 0.35 * point, point); faceTo(girl, A.x, A.y, A.z, 0.35 * point, point);
      }
      girl.arms[0].hand.getWorldPosition(A); girl.arms[1].hand.getWorldPosition(B); A.lerp(B, 0.5); g.worldToLocal(A);
      reel.position.copy(A); reel.rotation.y = turn;
      B.set(0, 0.03, 0.05).multiplyScalar(size).applyEuler(up.rotation).add(up.position);
      line.userData.lay((u, out) => out.lerpVectors(A, B, u).setY(mix(A.y, B.y, u) - 0.09 * 4 * u * (1 - u)), () => 0.0065);
    };
    return { g, pose, people: [girl, boy], keep: [boy.arms[1].shoulder], idle: (T, m, w) => small(boy, 1, T, w) };
  },
};

/** The one arm a small person can still move: up in a wave. How it hangs otherwise is kept from before it was melted. */
function small(who, i, T, w) {
  const arm = who.arms[i].shoulder;
  arm.userData.hang ??= arm.quaternion.clone();
  arm.quaternion.copy(arm.userData.hang);
  if (w > 0) { E.set(0, 0, (i ? 1 : -1) * (2.5 + 0.35 * Math.sin(T * 9 + i))); Q.setFromEuler(E); arm.quaternion.slerp(Q, smooth(w)); }
}
const E = new THREE.Euler(), Q = new THREE.Quaternion();

/** How each stands in the park, waiting to be found. */
const WAITING = {
  swing: { angle: 0 }, slide: {}, seesaw: { tilt: 0 }, fountain: { h: 0.42, reach: 1 }, icecream: {}, dog: { x: -0.42, flowers: 0 }, gardener: {}, kite: { x: -0.2, kx: 0.5, ky: 1.6, size: 1.05 },
};

/* ------------------------------------------------------- the words -- */

const WORD = { x: 0, y: 2.27, z: -2.6, cap: 0.262, hindi: 0.165, hindiY: 2.062 };

function solidWord(font, text, color, cap) {
  const shapes = [];
  let pen = 0;
  for (const char of [...text]) {
    if (char === ' ') { pen += 0.3; continue; }
    const glyph = font.glyphs[char];
    if (!glyph) continue;
    const path = new THREE.ShapePath(), s = 1 / font.unitsPerEm, x = (v) => v * s + pen;
    for (const c of glyph.commands) {
      if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s);
      else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s);
      else if (c[0] === 'Z') path.currentPath?.closePath();
    }
    shapes.push(...path.toShapes(false));
    pen += glyph.advance * s + 0.05;
  }
  const size = cap / 0.714;
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 2, curveSegments: 6 });
  geometry.translate(-(pen - 0.05) / 2, 0, 0);
  geometry.scale(size, size, size);
  const mesh = new THREE.Mesh(geometry, [new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.62), roughness: 0.7 })]);
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('ParkHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
  .then((f) => { document.fonts.add(f); }).catch((e) => console.error('[parkpicture] could not load the Hindi letters', e)));

/** A Hindi word, set by the browser's own shaper so every vowel sign sits where it should; `tall` is the body of a letter. */
function hindiWord(text, tall, color) {
  const SIZE = 128, PAD = 44;
  const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  mesh.renderOrder = 6;
  loadHindi().then(() => {
    const c = canvas.getContext('2d'), font = `${SIZE}px "ParkHindi", sans-serif`;
    c.font = font;
    canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(SIZE * 1.9);
    c.font = font; c.textBaseline = 'alphabetic'; c.fillStyle = color; c.strokeStyle = color; c.lineWidth = 3.5; c.lineJoin = 'round';
    c.fillText(text, PAD, SIZE * 1.25); c.strokeText(text, PAD, SIZE * 1.25);
    map.needsUpdate = true;
    const metre = tall / (SIZE * 0.62);
    mesh.scale.set(canvas.width * metre, canvas.height * metre, 1);
  });
  return mesh;
}

/* ------------------------------------------------------------ lights -- */

/** A flat round of light; `stops` are [how far from the middle, how strong]. */
function glow(color, stops, order) {
  const s = 256, canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const c = canvas.getContext('2d'), g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, s, s);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  m.userData.castShadow = false; m.userData.receiveShadow = false; m.renderOrder = order;
  return m;
}

/* ---------------------------------------------------------- the play -- */

AFRAME.registerComponent('parkpicture', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan);
    const root = this.root = new THREE.Group();
    this.paint = stuff(PAGE);
    this.water = stuff(PAGE); this.water.transparent = true; this.water.opacity = 0.9; this.water.roughness = 0.35; this.water.toneMapped = false; this.water.emissive.set('#1c86c8'); this.water.emissiveIntensity = 0.28;

    // The pale round behind, the stand, the mat a found thing stands on.
    const disc = glow('#ecf8ff', [[0, 1], [0.86, 1], [0.94, 0.5], [1, 0]], -5);
    disc.position.set(0, 1.55, -6.2); disc.scale.setScalar(8.2); disc.material.opacity = 1;
    const oval = (r, y, h, z, rx, rz, color, dark = 0.94) => ({ geometry: new THREE.CylinderGeometry(1, 1, h, 72), matrix: place(0, y - h / 2, z, { sx: rx * r, sz: rz * r }), color, shade: [dark, 1.02] });
    root.add(disc, made([oval(1, BASE - 0.05, BASE - 0.05, -3.45, 3.0, 1.72, '#f0c39a'), oval(1.012, BASE, 0.055, -3.45, 3.0, 1.72, '#fff6e6')], this.paint, { takes: true }));
    this.mat = made([oval(1, LAWN - 0.012, LAWN - BASE - 0.012, 0, 1.42, 0.5, '#4fb25c'), oval(0.975, LAWN, 0.02, 0, 1.42, 0.5, '#7ed06c')], this.paint, { takes: true });
    this.mat.position.z = FRONT.z + 0.02;
    root.add(this.mat);

    // The park: a round of green in two heights, three round trees at the back, and the eight.
    const park = this.park = new THREE.Group();
    root.add(park);
    this.green = stuff(PAGE);
    this.land = joint(park);
    this.land.add(made([
      oval(1, LAWN - 0.015, LAWN - BASE - 0.013, -3.02, 2.26, 1.12, '#4aad58'), oval(0.985, LAWN, 0.03, -3.02, 2.26, 1.12, '#7ed06c'),
      oval(1, BACK - 0.03, BACK - LAWN - 0.03, -3.36, 2.2, 0.66, '#4fb25c', 0.86), oval(0.99, BACK, 0.05, -3.36, 2.2, 0.66, '#8cd97a'),
    ], this.green, { takes: true }));
    this.trees = joint(park);
    light(true);
    this.trees.add(made([...tree(this.green, -1.45, BACK - 0.01, -3.8, 1.25), ...tree(this.green, 0.5, BACK - 0.01, -3.86, 1.1), ...tree(this.green, 1.42, BACK - 0.01, -3.82, 1.3)], this.green));
    this.small = EIGHT.map((e) => {
      const paint = stuff(PAGE), set = SETS[e.act](paint, true, paint), holder = joint(park, e.x, e.y, e.z);
      set.g.rotation.y = e.yaw; set.g.scale.setScalar(e.s);
      holder.add(set.g);
      set.pose({ T: 1, ...WAITING[e.act] });
      set.people.forEach((p) => look(p, 'open', 'laugh'));
      const keep = set.loose ? [...set.keep, set.loose] : set.keep;
      melt(set.g, keep, paint);
      return { ...set, paint, holder };
    });
    light(false);
    this.big = EIGHT.map((e) => { const set = SETS[e.act](this.paint, false, this.water); set.g.visible = false; root.add(set.g); return set; });

    this.guide = person(FOLK.guide, { paint: this.paint });
    root.add(this.guide.group);

    this.seek = glow('#ffe07a', [[0, 0.95], [0.3, 0.8], [0.6, 0.4], [0.82, 0.12], [1, 0]], 2);
    this.veil = glow('#ecf8ff', [[0, 0.92], [0.6, 0.85], [0.85, 0.4], [1, 0]], 3);
    this.veil.position.set(FRONT.x, 1.12, -3.48); this.veil.scale.set(3.5, 2.6, 1);
    root.add(this.seek, this.veil);

    this.words = [];
    this.gone = false;
    loadOutlines().then((font) => {
      if (this.gone) return;
      const seen = new Map();
      this.words = this.plan.steps.map(({ word, hindi, color }) => {
        if (seen.has(word)) return seen.get(word);
        const g = new THREE.Group(), en = solidWord(font, word, color, WORD.cap), hi = hindiWord(hindi, WORD.hindi, '#33415c');
        en.position.set(WORD.x, WORD.y, WORD.z); hi.position.set(WORD.x, WORD.hindiY, WORD.z);
        g.add(en, hi); g.visible = false; g.userData = { en, hi };
        root.add(g); seen.set(word, g);
        return g;
      });
    });
    this.el.setObject3D('play', root);
  },

  remove() {
    this.gone = true;
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of [].concat(o.material)) { m.map?.dispose(); m.dispose(); }
    });
    this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() {
    const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
    return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  },

  tick() {
    const number = Math.min(stepNumber(), this.plan.steps.length), step = this.plan.steps[number - 1], t = stepSeconds();
    const T = step.at[this.spoken()] ?? step.at.en, end = step.last;
    const clock = this.clock = number * 7.3 + t;

    // Everything as it is when nothing is happening: the park whole, the child at her corner.
    this.big.forEach((b) => { b.g.visible = false; });
    this.small.forEach((s, i) => { s.holder.visible = true; s.holder.position.set(EIGHT[i].x, EIGHT[i].y, EIGHT[i].z); s.holder.scale.setScalar(1); s.paint.userData.lit(0); s.idle(clock + i * 1.3, 0.5, 0); });
    this.land.visible = this.trees.visible = true; this.land.scale.setScalar(1); this.land.position.set(0, 0, 0); this.trees.scale.setScalar(1); this.trees.position.set(0, 0, 0);
    this.park.position.set(0, 0, 0);
    this.mat.visible = false; this.seek.visible = false; this.veil.visible = false;
    this.fade(0);
    const who = this.guide;
    rest(who); who.group.position.set(CORNER.x, BASE, CORNER.z); who.group.rotation.y = 0.75;
    breathe(who, clock); blink(who, clock);

    if (step.act === 'hello') this.hello(t, T, end);
    else if (step.act === 'bye') this.bye(t, T, end);
    else this.find(t, T, end, numberOf(step.act));

    this.words.forEach((w) => { w.visible = false; });
    const w = this.words[number - 1];
    if (w) {
      const off = step.act === 'hello' || step.act === 'bye' ? 1 : 1 - after(t, end - 1.55, 0.25);
      const k = pop(t, T.word, 0.35) * off, h = pop(t, T.word + 0.12, 0.3) * off;
      w.visible = k > 0.01;
      w.userData.en.scale.setScalar(Math.max(0.001, k));
      w.userData.hi.visible = h > 0.4;
    }
  },

  /** How pale the park is. */
  fade(k) {
    this.green.userData.pale(k);
    this.small.forEach((s) => s.paint.userData.pale(k));
  },

  /** The searching light: over the park at `x`, `y`, `z`. */
  shine(x, y, z, much, size = 1.5) {
    this.seek.visible = much > 0.01;
    this.seek.position.set(x, y, z); this.seek.scale.setScalar(size); this.seek.material.opacity = 0.85 * much;
  },
  /** The middle of one of the eight, where eyes rest on it. */
  middle(i, out) { const e = EIGHT[i]; return out.set(e.x, e.y + (e.act === 'kite' ? 0.5 : 0.32), e.z + (e.y === LAWN ? 0.1 : 0.12)); },

  /** The light goes from place to place: [[second, which], ...]. Each it rests on is lit a little. Leaves where it is in A. */
  search(t, stops, much) {
    let i = 0;
    while (i < stops.length - 1 && t >= stops[i + 1][0]) i += 1;
    const [t0, a] = stops[i], next = stops[i + 1];
    this.middle(a, A);
    // It rests a moment, then drifts on.
    if (next) { const k = smooth((t - t0) / (next[0] - t0) * 1.55 - 0.55); this.middle(next[1], B); A.lerp(B, k); A.y += 0.12 * Math.sin(PI * k); }
    this.shine(A.x, A.y, A.z - 0.34, much, A.z > -2.6 ? 1.15 : 1.5);
    this.small.forEach((s, j) => { this.middle(j, B); s.paint.userData.lit(much * clamp01(1 - B.distanceTo(A) / 0.55)); });
    return A;
  },

  /** The child shades her eyes and looks where the light is (in A). */
  wonder(much, turn = 1.0) {
    const who = this.guide;
    C.copy(A);
    who.group.rotation.y = mix(who.group.rotation.y, turn, much);
    faceTo(who, C.x, C.y + 0.1, C.z, 0.75 * much, much);
    shade(who, 1, much);
  },

  /* ---- steps 2 to 9: what do you see? I see a ... ---- */

  find(t, T, end, i) {
    const e = EIGHT[i], clock = this.clock;
    const come = after(t, T.see - 0.05, 0.62), home = after(t, end - 1.3, 0.75), k = come * (1 - home);
    // The question: eyes go from the last thing found, by one or two others, to this one.
    const before = (i + 7) % 8, over = (i + 3) % 8, more = (i + 5) % 8, here = T.see - 0.42;
    const stops = here > 1.4 ? [[0.1, before], [here * 0.36, over], [here * 0.7, more], [here, i]] : [[0, before], [here * 0.5, over], [here, i]];
    this.search(t, stops, after(t, 0, 0.2) * (1 - after(t, T.see + 0.05, 0.3)));
    if (home < 0.5) this.wonder(after(t, 0, 0.3) * (1 - after(t, T.see - 0.05, 0.25)));

    // The answer: it comes out of the park, and the park makes room.
    this.park.position.z = -1.35 * k;
    this.fade(0.62 * k);
    this.veil.visible = k > 0.01; this.veil.material.opacity = 0.8 * k;
    this.mat.visible = k > 0.02; this.mat.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k));
    const small = this.small[i], b = this.big[i];
    small.holder.position.y = e.y + hop(t, T.see - 0.42, 0.13, 0.36);
    if (k > 0.001) {
      small.holder.visible = false;
      b.g.visible = true;
      const rise = Math.sin(PI * k) * 0.16;
      b.g.position.set(mix(e.x, FRONT.x + e.big.x, k), mix(e.y, FRONT.y, k) + rise, mix(e.z + this.park.position.z, FRONT.z + e.big.z, k));
      b.g.scale.setScalar(mix(e.s, e.big.s, k));
      b.g.rotation.y = e.yaw;
      b.pose({ T: clock, ...this[e.act](t, T, end) });
    }

    // The child points at it, glad; and claps when it has done its act.
    const who = this.guide, points = after(t, T.see + 0.05, 0.35) * (1 - home);
    if (points > 0) {
      const claps = after(t, T.done, 0.3) * points;
      who.group.rotation.y = mix(who.group.rotation.y, 0.62, points);
      A.set(FRONT.x - 0.3, 1.18, FRONT.z); faceTo(who, A.x, A.y, A.z, 0.45 * points, points);
      const s = who.arms[1].shoulder.position, turn = who.group.rotation.y;
      B.set(Math.cos(turn), 0.16, Math.sin(turn)).normalize().multiplyScalar(who.reach * 0.97).add(s);
      armTo(who, 1, B.x, B.y, B.z, points * (1 - claps));
      if (claps > 0) clap(who, t, claps, 2.1);
      const joy = t < T.see + 1.4 || t > T.done;
      look(who, joy && (t * 0.8) % 1 < 0.55 ? 'happy' : 'open', 'laugh');
      who.group.position.y = BASE + hop(t, T.see + 0.15, 0.07, 0.34) + (claps ? 0.04 * Math.abs(Math.sin((t - T.done) * 6)) * claps : 0);
    }
  },

  /* What each does, and when. */

  swing(t, T, end) {
    const at = (s) => 0.8 * toAndFro(s, T.go, T.swings, 0.84, end - 1.35);
    return { angle: at(t), speed: (at(t + 0.03) - at(t - 0.03)) / 0.06, happy: t > T.go && (t * 0.6) % 1 < 0.6 };
  },
  slide(t, T, end) {
    const home = t > end - 0.72, down = clamp01((t - T.whoosh) / T.ride);
    if (home) return {};
    return { climb: clamp01((t - T.climb) / (T.whoosh - 0.12 - T.climb)), slid: down <= 0 ? 0 : Math.max(0.001, down ** 1.5 * 0.55 + smooth(down) * 0.45), cheered: Math.max(0, t - T.whoosh - T.ride) };
  },
  seesaw(t, T, end) {
    return { tilt: toAndFro(t, T.tips[0] - 0.32, T.tips.map((s) => s + 0.24), 0.82, end - 1.35), happy: t > T.tips[0] };
  },
  fountain(t, T, end) {
    const up = after(t, T.up, 0.75), fall = after(t, T.fall, 0.55), home = after(t, end - 1.5, 0.35);
    // On the way out of the park it plays as it did there; then it sinks, ready to go up.
    const sink = after(t, T.see + 0.1, 0.45);
    return { h: mix(mix(mix(0.42, 0.05, sink), 0.74, up), 0.42, home), reach: mix(mix(1, 0.5, sink), 1, fall), splash: t - T.splash };
  },
  icecream(t, T, end) {
    if (t > end - 0.72) return {};
    return { reach: clamp01((t - T.give) / (T.take - T.give)), have: clamp01((t - T.take) / 0.5), yum: t > T.yum ? t - T.yum : -1 };
  },
  dog(t, T, end) {
    const stop = T.walk + 0.55, on = stop + 1.0, x0 = -0.95, x1 = -0.16, x2 = 0.36, off = end - 1.45;
    const line = (s, a, b, from, to) => mix(from, to, clamp01((s - a) / (b - a)));
    const x = t < stop ? line(t, T.lady, stop, x0, x1) : line(t, on, off, x1, x2);
    const going = (a, b) => clamp01(Math.min((t - a) / 0.2, (b - t) / 0.2));
    const in_ = mix(-0.42, x0, after(t, T.see, 0.6)), back = after(t, end - 1.3, 0.6);
    const much = Math.max(going(T.see + 0.1, T.see + 0.8) * 0.8, going(T.lady, stop), going(on, off));
    const now = t < T.lady ? in_ : x;
    return { x: mix(now, -0.42, back), gone: Math.abs(x - x0) * 1.35 + (t < T.lady ? t * 0.8 : T.lady * 0.8), much, sniff: after(t, stop - 0.05, 0.25) * (1 - after(t, on - 0.2, 0.25)), wag: 1, flowers: after(t, T.see + 0.4, 0.3) * (1 - back) };
  },
  gardener(t, T, end) {
    const home = after(t, end - 1.55, 0.3), dry = after(t, T.see + 0.1, 0.4) * (1 - home);
    const pour = after(t, T.water - 0.35, 0.4) * (1 - after(t, end - 1.85, 0.3));
    return { pour, wet: after(t, T.water - 0.08, 0.15) * (1 - after(t, end - 1.95, 0.2)), open: (i) => mix(1, pop(t, T.water + 0.55 + i * 0.3, 0.5), dry) };
  },
  kite(t, T, end) {
    const run = clamp01((t - T.fly) / Math.max(1.1, T.high - T.fly + 0.25)), much = clamp01(Math.min((t - T.fly) / 0.15, (T.fly + Math.max(1.1, T.high - T.fly + 0.25) - t) / 0.2));
    const home = after(t, end - 1.4, 0.6), wait = after(t, T.see + 0.1, 0.5) * (1 - home), high = after(t, T.fly, Math.max(1.3, T.high - T.fly + 0.55));
    const x = mix(-0.2, mix(-0.5, 0.18, run), 1 - home);
    return {
      x: mix(-0.2, x, wait), gone: run * 1.5, much: much * wait, point: after(t, T.high, 0.35) * (1 - home), size: mix(1.05, 1.22, wait),
      kx: mix(0.5, mix(0.62, 1.3, Math.sqrt(high)), wait), ky: mix(1.6, mix(1.02, 2.27, high), wait),
    };
  },

  /* ---- step 1: hello ---- */

  hello(t, T) {
    const who = this.guide, clock = this.clock;
    // She walks in to the middle, waving; then runs to her corner, and the park comes up beside her.
    const go = T.park - 0.45, came = clamp01(t / 0.7), gone = clamp01((t - go) / 0.75);
    const x = mix(0.0, CORNER.x, smooth(gone)), z = mix(mix(-3.2, -2.25, came), CORNER.z, smooth(gone));
    who.group.position.set(x, BASE, z);
    const run = clamp01(Math.min((t - go) / 0.12, (go + 0.75 - t) / 0.15)), walk = clamp01((0.7 - t) / 0.15);
    who.group.rotation.y = mix(mix(0, -1.1, clamp01(run)), 0.62, after(t, go + 0.62, 0.3));
    stride(who, came * 0.9 + smooth(gone) * 1.9, Math.max(run, walk), run * 0.6);
    if (t < go + 0.1) { wave(who, 0, t, 1 - after(t, go - 0.15, 0.2)); look(who, (t * 0.9) % 1 < 0.5 ? 'open' : 'happy', 'laugh'); }

    // The park rises: the green first, then the trees, then the eight, one after another.
    const up = T.park - 0.05, g = after(t, up, 0.7);
    this.land.visible = g > 0.001;
    this.land.scale.set(Math.max(0.01, 0.3 + 0.7 * g), 1, Math.max(0.01, 0.3 + 0.7 * g)); this.land.position.set(0, -0.5 * (1 - g), -3.02 * (1 - (0.3 + 0.7 * g)));
    const tr = pop(t, up + 0.35, 0.4); this.trees.visible = tr > 0.01; this.trees.scale.y = Math.max(0.01, tr); this.trees.position.y = BACK * (1 - this.trees.scale.y);
    [1, 0, 3, 6, 7, 2, 5, 4].forEach((i, n) => { const k = pop(t, up + 0.45 + n * 0.08, 0.42), s = this.small[i]; s.holder.visible = k > 0.01; s.holder.scale.setScalar(Math.max(0.01, k)); });

    // "Let's look and talk": she shows us the park. "What do you see?": she looks for herself, and the light begins to drift.
    const shows = after(t, go + 0.8, 0.35) * (1 - after(t, T.ask - 0.1, 0.3));
    if (shows > 0) {
      const s = who.arms[1].shoulder.position;
      armTo(who, 1, s.x + who.reach * 0.75, s.y + 0.02, who.reach * 0.5, shows);
      look(who, (clock * 0.7) % 1 < 0.35 ? 'happy' : 'open', 'laugh');
    }
    const s = after(t, T.ask, 0.35);
    if (s > 0) {
      const a = T.ask + 0.1;
      this.search(t, [[a, 1], [a + 0.75, 0], [a + 1.5, 6], [a + 2.25, 4], [a + 3.0, 2], [a + 3.75, 3], [a + 4.5, 7]], s);
      this.wonder(s);
    }
  },

  /* ---- step 10: all of them, and goodbye ---- */

  bye(t, T) {
    const who = this.guide, clock = this.clock;
    let at = -1;
    T.names.forEach((s, i) => { if (t >= s - 0.08) at = i; });
    const party = after(t, T.happy, 0.3), waves = after(t, T.bye - 0.1, 0.3);
    this.small.forEach((s, i) => {
      const from = T.names[i] - 0.08, till = (T.names[i + 1] ?? from + 0.75) - 0.08, on = after(t, from, 0.14) * (1 - after(t, till, 0.22));
      s.idle(clock + i * 1.3, 0.6 + 0.9 * on + 0.7 * party, waves);
      s.holder.position.y = EIGHT[i].y + hop(t, from, 0.16, 0.42) + 0.07 * party * (1 - waves * 0.6) * Math.abs(Math.sin((t - T.happy) * 5.2 + i * 0.8));
      s.holder.scale.setScalar(1 + 0.14 * on); s.holder.position.z = EIGHT[i].z + 0.12 * on;
      s.paint.userData.lit(Math.max(on, 0.4 * party));
      if (i === at && on > 0.01) { this.middle(i, A); this.shine(A.x, A.y + 0.05, A.z - 0.36, on, EIGHT[i].y === LAWN ? 1.15 : 1.6); }
    });
    if (at >= 0 && party < 1) {
      this.middle(at, A);
      const much = after(t, T.names[0] - 0.2, 0.3) * (1 - party);
      who.group.rotation.y = mix(0.75, 0.62, much);
      faceTo(who, A.x, A.y, A.z, 0.6 * much, much);
      const s = who.arms[1].shoulder.position;
      armTo(who, 1, s.x + who.reach * 0.7, s.y + 0.06, who.reach * 0.62, much);
      look(who, 'open', 'laugh');
    }
    if (party > 0) {
      who.group.rotation.y = mix(who.group.rotation.y, 0.3, party);
      cheer(who, t, party * (1 - waves));
      who.group.position.y = BASE + 0.08 * party * (1 - waves) * Math.abs(Math.sin((t - T.happy) * 6));
      if (waves > 0) wave(who, 1, t, waves);
      look(who, (clock * 0.7) % 1 < 0.6 ? 'happy' : 'open', 'laugh');
    }
  },
});
