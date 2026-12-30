/**
 * The poem "चंदा मामा दूर के" as a little play on one low stand under a plain
 * night page (tools/build/kavitachanda.js). Nothing else is in the world.
 *
 *   chandamama   the stand, a dozen small stars, Uncle Moon, little Munna, his
 *                two friends, everything they cook, eat, break and bring, and
 *                the line of the poem written over Munna
 *
 * Each line is an ACT: a pure sum that says, for a number of seconds since the
 * act began, how everybody and everything is (`ACTS`). The step says which
 * acts it plays and when (`acts`), with the moments the words are said in the
 * language being heard, so the same act is played the first time, slowly, and
 * again, quicker, when the whole poem is said together. From one act to the
 * next, and from one step to the next, everything glides: the last act's state
 * is mixed into the new one for a third of a second, so nothing jumps.
 *
 *   hello   Munna hops in and waves; the Moon rises
 *   door    he points up; stars light one by one all the way to the Moon
 *   pue     the Moon flips three puas in a pan, and sprinkles sugar
 *   aap     a BIG plate of puas, and he eats
 *   den     his hand comes down with a LITTLE cup for Munna
 *   toot    it slips, falls, and is in four pieces
 *   rooth   Munna folds his arms; the Moon tries a wave and a funny face; a friend sweeps up
 *   naye    the friends bring new cups, and set them down one by one
 *   taali   they clap on the beats of the words
 *   manaye  a tickle, a cup, a funny face, a pat on the head: a laugh and a hug
 *   doodh   milk and cream for everyone
 *   ratri   good night
 *
 * Places are in metres in the room, from the child's feet: the entity stands
 * at the origin. Everything runs on the step's own clock (lesson-seconds.js),
 * so every headset shows the same moment and Pause holds it. The figures and
 * the things are in chandamama-cast.js.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { mergeParts, place } from './terrain.js';
import { armTo, breakingCup, broom, child, dustpan, gaze, look, milkBowl, mitten, moon, newCup, pan, pua, stove, thaali } from './chandamama-cast.js';

const TAU = Math.PI * 2;
const clamp = (k, a, b) => (k < a ? a : k > b ? b : k);
const clamp01 = (k) => clamp(k, 0, 1);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, eased over `soft` seconds at each end. */
const during = (t, from, to, soft = 0.3) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
/** Up and down again, once, between two moments. */
const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)));
const inside = (t, from, to) => t >= from && t < to;

/** The language the class is hearing: from the clip the narrator plays, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };

/* ------------------------------------------------- where everything is -- */

/** The top of the stand. */
const H = 0.52;
const STAND = { z: -2.3, wide: 1.62, deep: 0.62 };
/** Half the Moon's width, in metres, at size 1. */
const R = 0.86;
const FAR = -2.95;
const LEG = 0.33;
/** Where a point of the flat picture (1280 x 720) is, `d` metres in front of the child. */
const at = (px, py, d) => [((px - 640) * d) / 437, 1.25 + ((360 - py) * d) / 437, -d];
const HOME = { x: -0.86, z: -2.35 };
const SKY = (px, py, s) => { const [x, y, z] = at(px, py, -FAR); return { x, y, z, s }; };
const UP = SKY(858, 176, 1);
/** The new cups' row, in front of Munna and his friends. */
const ROW = [-0.42, -0.1, 0.22], FRONT = -1.86;
/** Where the little cup breaks. */
const FELL = [-0.1, H, -1.95];
/** How big Munna's little cup is drawn, so that it is seen from the child's seat; and its pieces. */
const CUP = 1.85, BROKEN = 2.3;
/** Where the friends stand by the new cups: clear of the Moon's face and hands. */
const GIRL = -0.29, BOY = 0.37;
const TEXT = { x: at(478, 0, 2.9)[0], y: at(0, 118, 2.9)[1], z: -2.9 };
const STARS = [[62, 72, 1], [196, 176, 0.7], [276, 58, 0.8], [112, 322, 0.8], [286, 300, 0.55], [676, 62, 0.75], [660, 236, 0.5], [1084, 78, 0.8], [1214, 190, 1], [1120, 330, 0.7], [40, 500, 0.7], [1232, 452, 0.8], [226, 452, 0.6]];

/* ------------------------------------------------- how a figure stands -- */

const HANG = [[-0.225, -0.085, 0.05], [0.225, -0.085, 0.05]];
const kid = (x, z = -2.35, yaw = 0, more = {}) => ({ x, y: 0, z, yaw, s: 1, hy: 0, hx: 0, hr: 0, lean: 0, roll: 0, sit: 0, walk: 0, tap: 0, l: [...HANG[0]], r: [...HANG[1]], eyes: 'open', mouth: 'smile', brow: 0, puff: 0, gx: 0, gy: 0, cream: 0, fold: 0, ...more });
const thing = (x = 0, y = 0, z = -2, s = 0, rx = 0, ry = 0, rz = 0) => ({ x, y, z, s, rx, ry, rz });
const put = (o, p, s) => { [o.x, o.y, o.z] = p; if (s !== undefined) o.s = s; return o; };

/** Everybody and everything, before an act says otherwise: Munna at home, the Moon up in the sky. */
function base() {
  return {
    moon: { ...UP, roll: 0, yaw: -0.12, pitch: 0, eyes: 'open', mouth: 'smile', brow: 0, puff: 0, gx: -0.5, gy: -0.4, cap: 0, l: [-1.1, -0.55, 0.3], r: [1.1, -0.55, 0.3], lt: 0, rt: 0 },
    munna: kid(HOME.x), girl: kid(1.75, -2.35, -0.3, { s: 0 }), boy: kid(1.85, -2.35, -0.3, { s: 0 }),
    stove: thing(1.02, H, -2.32), pan: thing(1.02, H + 0.3, -2.26), puas: [0, 1, 2].map(() => thing(1.02, H + 0.36, -2.2)), sugared: 0,
    plate: thing(1.1, 0.86, -2.3, 0, 0.62), left: 7, bite: thing(1.1, 1, -2.2),
    cup: thing(-0.6, 1, -2), crack: 0, gather: 0,
    news: ROW.map((x) => thing(x, H, FRONT)), full: [0, 0, 0],
    bowl: thing(0, 1, -1.95), stream: [0, 0, 0], own: thing(1.8, 1.8, -2.5),
    broom: thing(-0.7, H, -1.9), dust: thing(0.35, H, -1.84),
    dim: 0, way: 0, shine: 0,
  };
}

/** A place on a child's body, in the room; and back. */
function toRoom(k, [x, y, z]) {
  const y1 = y * Math.cos(k.lean) - z * Math.sin(k.lean), z1 = y * Math.sin(k.lean) + z * Math.cos(k.lean);
  const c = Math.cos(k.yaw), s = Math.sin(k.yaw);
  return [k.x + (x * c + z1 * s) * k.s, H + k.y + (mix(LEG, 0.075, k.sit) + y1) * k.s, k.z + (-x * s + z1 * c) * k.s];
}
function toBody(k, [X, Y, Z]) {
  const f = Math.max(0.01, k.s), dx = (X - k.x) / f, dz = (Z - k.z) / f, y1 = (Y - H - k.y) / f - mix(LEG, 0.075, k.sit);
  const c = Math.cos(k.yaw), s = Math.sin(k.yaw), x = dx * c - dz * s, z1 = dx * s + dz * c;
  return [x, y1 * Math.cos(k.lean) + z1 * Math.sin(k.lean), -y1 * Math.sin(k.lean) + z1 * Math.cos(k.lean)];
}
/** A place in the room, as the Moon's hands measure it. */
const toMoon = (m, [X, Y, Z]) => [(X - m.x) / (R * m.s), (Y - m.y) / (R * m.s), (Z - m.z) / (R * m.s)];
const lips = (m) => [m.x + 0.02, m.y - 0.47 * R * m.s, m.z + 0.56 * R * m.s];

const hand = (k, i, p, much = 1) => { const key = i ? 'r' : 'l'; k[key] = mix3(k[key], p, much); };
const waves = (k, i, t, much = 1) => hand(k, i, [(i ? 1 : -1) * (0.36 + 0.07 * Math.sin(t * 8)), 0.55, 0.06], much);
/** Hands together at `close` = 1. */
const claps = (k, close, much = 1, y = 0.2) => { const a = 0.035 + 0.15 * (1 - close); hand(k, 0, [-a, y, 0.27], much); hand(k, 1, [a, y, 0.27], much); };
const steady = (t) => 0.5 + 0.5 * Math.cos(t * TAU * 1.9);
/** Head and eyes up to the Moon. */
const upward = (k, much = 1) => { k.yaw = mix(k.yaw, 0.42, much); k.hy += 0.28 * much; k.hx -= 0.32 * much; k.gx = 0.6 * much; k.gy = 0.7 * much; };
const moonWaves = (m, i, t, much = 1, x = 1.12, y = 0.3) => { const key = i ? 'r' : 'l', s = i ? 1 : -1; m[key] = mix3(m[key], [s * (x + 0.09 * Math.sin(t * 6)), y, 0.3], much); m[i ? 'rt' : 'lt'] = -s * (0.5 + 0.25 * Math.sin(t * 6)) * much; };
const moonClaps = (m, close, much = 1) => { const a = 0.16 + 0.3 * (1 - close); m.l = mix3(m.l, [-a, -0.94, 0.68], much); m.r = mix3(m.r, [a, -0.94, 0.68], much); m.lt = -0.9 * much; m.rt = 0.9 * much; };

/** A friend hops up on to the stand from the right and walks to `x`; or walks off again. */
function comes(k, u, from, x, long = 1.1) {
  k.s = ramp(u, from, from + 0.28); k.x = mix(1.75, x, ramp(u, from, from + long));
  k.y = 0.22 * bell(u, from, from + 0.42) - 0.25 * (1 - ramp(u, from, from + 0.2));
  k.walk = during(u, from + 0.3, from + long, 0.12); k.yaw = -0.75 * during(u, from - 1, from + long + 0.15, 0.3);
}
function goes(k, u, from, long = 1.0) {
  const v = ramp(u, from, from + long);
  k.x = mix(k.x, 1.75, v); k.walk = during(u, from, from + long, 0.12); k.yaw = mix(k.yaw, 0.9, ramp(u, from, from + 0.25));
  k.y += 0.2 * bell(u, from + long - 0.35, from + long); k.s *= 1 - ramp(u, from + long - 0.25, from + long);
}

/** Munna cross: arms folded, cheeks round, lip out, half turned away. `peep` turns his head back for a look. */
function sulks(k, much, u, { peep = 0, hmph = 0 } = {}) {
  k.yaw = mix(k.yaw, -0.62, much); k.hy = mix(k.hy, 0.2 + 0.72 * peep, much); k.hx = mix(k.hx, 0.06 - 0.12 * peep - 0.14 * hmph, much); k.hr = 0.05 * much;
  hand(k, 0, [0.1, 0.15, 0.15], much); hand(k, 1, [-0.1, 0.2, 0.175], much); k.fold = much;
  k.puff = Math.max(k.puff, much * (1 - 0.45 * peep) * (1 + 0.12 * Math.sin(u * 2.2))); k.brow = mix(k.brow, 1 - 0.8 * peep, much);
  if (much > 0.5) { k.mouth = 'pout'; k.eyes = hmph > 0.5 ? 'shut' : 'open'; k.gx = peep > 0.3 ? 0.9 : -0.35; k.gy = peep > 0.3 ? 0.25 : -0.15; }
}

/* ------------------------------------------------------------- the acts -- */

const PAN = [1.02, H + 0.32, -2.26], TIP = 0.5;
/** Where pua `i` lies in the tipped pan, `up` metres over it. */
const inPan = (i, up = 0) => { const a = -0.5 + (i * TAU) / 3, x = Math.cos(a) * 0.165, z = Math.sin(a) * 0.165, y = 0.035; return [PAN[0] + x, PAN[1] + y * Math.cos(TIP) - z * Math.sin(TIP) + up, PAN[2] + y * Math.sin(TIP) + z * Math.cos(TIP)]; };
/** The puas on the plate: a ring of four, two on them, and one on top. */
const PILE = [[0.2, 0, 0.05], [-0.2, 0, 0.05], [0, 0, 0.23], [0, 0, -0.17], [0.09, 0.062, 0.05], [-0.1, 0.062, 0.03], [0, 0.125, 0.05]];
const onPlate = (p, [x, y, z]) => { const h = y + 0.035, zz = z; return [p.x + x * p.s, p.y + (h * Math.cos(p.rx) - zz * Math.sin(p.rx)) * p.s, p.z + (h * Math.sin(p.rx) + zz * Math.cos(p.rx)) * p.s]; };
/** A cup held in both hands, before the chest; or at the lips. */
const HOLD = [0, 0.13, 0.33], HOLD_BIG = [0, -0.05, 0.36], SIP = [0, 0.385, 0.36];
function holds(k, o, much = 1, sip = 0) {
  const c = mix3(HOLD, SIP, sip);
  hand(k, 0, [c[0] - 0.125, c[1] + 0.08, c[2] - 0.03], much); hand(k, 1, [c[0] + 0.125, c[1] + 0.08, c[2] - 0.03], much);
  put(o, toRoom(k, c), 1); o.rx = -0.75 * sip; o.ry = 0;
}
/** One bite after another: a pua gets smaller. */
const eaten = (u, from) => (u < from ? 1 : u < from + 0.3 ? 0.72 : u < from + 0.6 ? 0.42 : 0);

const ACTS = {
  hello(u, { k: [c] }) {
    const S = base(), { munna: a, moon: m } = S;
    a.s = ramp(u, 0, 0.25); a.x = mix(-1.5, HOME.x, ramp(u, 0, 0.8)); a.y = 0.24 * bell(u, 0, 0.45) - 0.2 * (1 - ramp(u, 0, 0.18)); a.walk = during(u, 0.4, 0.9, 0.15); a.yaw = 0.5 * during(u, -1, 0.95, 0.3);
    const see = ramp(u, c - 0.3, c + 0.2);
    waves(a, 0, u, during(u, 0.55, c - 0.1)); a.mouth = 'laugh';
    upward(a, see); waves(a, 1, u, during(u, c + 1.5, 9.2)); if (inside(u, c - 0.2, c + 1.2)) a.eyes = 'wide';
    // Before his name there is only a glow behind the stand; at his name he rises.
    const rise = ramp(u, c - 0.35, c + 0.9);
    Object.assign(m, SKY(mix(792, 800, rise), mix(560, 186, rise), mix(0.5, 1.1, rise)));
    m.mouth = u > c + 0.7 ? 'laugh' : 'smile'; m.roll = 0.05 * Math.sin(u * 1.6) * see;
    moonWaves(m, 1, u, during(u, c + 0.8, 9.6), 1.02, 0.02); S.shine = bell(u, c + 0.5, c + 2.2);
    if (inside(u, c + 2.6, c + 3.6)) m.eyes = 'happy';
    return S;
  },

  /** k: the line, its meaning. */
  door(u, { k: [a0, b], fast, friends }) {
    const S = base(), { munna: a, moon: m } = S;
    Object.assign(m, SKY(804, 182, 1.1)); m.l = [-0.96, -0.66, 0.3];
    upward(a); a.mouth = 'laugh';
    const point = fast ? ramp(u, a0 - 0.3, a0 + 0.1) : during(u, a0 - 0.3, b + 0.5);
    hand(a, 1, [0.4, 0.5, 0.16], point);
    if (!fast) waves(a, 1, u, during(u, b + 0.7, 6.6));
    a.y = 0.05 * Math.abs(Math.sin(u * 5)) * during(u, b + 0.7, 5.8);
    S.way = clamp01((u - a0) / (fast ? 1.1 : 1.9)) + 0.001; S.shine = bell(u, a0 + 0.4, a0 + 1.8) + bell(u, b + 0.9, b + 2.4);
    moonWaves(m, 1, u, during(u, a0 + (fast ? 0.4 : 1.3), 99), 1.02, 0.02); m.mouth = u > a0 + 0.9 ? 'laugh' : 'smile';
    if (friends) {
      for (const [k, x, o] of [[S.girl, GIRL, 0.3], [S.boy, BOY, -0.1]]) { k.x = x; k.s = 1; k.yaw = 0; k.mouth = 'laugh'; goes(k, u, o, 1.05); }
    }
    return S;
  },

  /** k: "pue", "pakaayen", "boor" (the sugar), and the meaning. */
  pue(u, { k: [p, q, b, more], fast }) {
    const S = base(), { munna: a, moon: m } = S;
    Object.assign(m, SKY(838, 196, 1.08));
    S.stove.s = 1; S.stove.x = PAN[0]; put(S.pan, PAN, 1); S.pan.rx = TIP;
    const gap = fast ? 0.42 : 0.62, long = fast ? 0.5 : 0.66;
    const starts = [0, 1, 2].map((i) => q + i * gap);
    if (!fast) starts.push(...[0, 1, 2].map((i) => more + 0.9 + i * gap));
    let leap = 0;
    S.puas.forEach((o, i) => {
      let v = 0; starts.forEach((s, n) => { if (n % 3 === i) v += clamp01((u - s) / long); });
      const w = v % 1, up = Math.sin(Math.PI * w); leap = Math.max(leap, up);
      put(o, inPan(i, 0.36 * up), 1); o.z += 0.1 * up; o.rx = TIP + smooth(w) * TAU; o.ry = i * 1.3;
      o.y += 0.004 * Math.sin(u * 30 + i * 2) * (w ? 0 : 1);
    });
    S.pan.y += 0.03 * leap; S.sugared = u > b + 0.35 ? 1 : 0;
    m.r = toMoon(m, [PAN[0] + 0.62, PAN[1] + 0.05 + 0.03 * leap, PAN[2] + 0.05]); m.rt = 0.9;
    const shake = during(u, b - 0.35, b + (fast ? 0.9 : 1.5), 0.25) + (fast ? 0 : during(u, more + 2.9, more + 4.2, 0.25));
    m.l = mix3(m.l, toMoon(m, [PAN[0] - 0.3 + 0.05 * Math.sin(u * 13), PAN[1] + 0.42 + 0.03 * Math.sin(u * 26), PAN[2] + 0.12]), clamp01(shake)); m.lt = -1.5 * clamp01(shake);
    S.salt = [clamp01(shake), PAN[0] - 0.2, PAN[1] + 0.3, PAN[2] + 0.14];
    m.gx = -0.05; m.gy = -1; m.pitch = 0.1; m.mouth = u > q ? 'laugh' : 'smile'; if (shake > 0.6) m.eyes = 'happy';
    a.yaw = 0.5; a.hy = 0.25; a.gx = 0.8; a.mouth = 'laugh'; a.eyes = leap > 0.35 ? 'wide' : 'open';
    claps(a, steady(u), fast ? 1 : during(u, q + 0.4, 6.0)); a.y = 0.04 * leap;
    return S;
  },

  /** k: "khaayen", and the meaning. */
  aap(u, { k: [e, more], fast }) {
    const S = base(), { munna: a, moon: m, plate: p } = S;
    Object.assign(m, SKY(842, 190, 1.08));
    put(p, at(842, 436, 2.3), 1); p.y += 0.012 * Math.sin(u * 2.2);
    const edge = 0.5; m.l = toMoon(m, [p.x - edge, p.y + 0.03, p.z + 0.02]); m.lt = 1.6;
    const gripped = toMoon(m, [p.x + edge, p.y + 0.03, p.z + 0.02]); m.r = gripped; m.rt = -1.6;
    m.gx = 0; m.gy = -0.9; m.pitch = 0.08; m.mouth = 'laugh';
    const meals = fast ? [e] : [e, more + 0.9];
    const mouth = lips(m);
    meals.forEach((s, n) => {
      const from = s - 0.4, lift = s + 0.1, till = s + 0.95;
      if (u > from) S.left = 6 - n;
      // His hand leaves the rim for the pua on top.
      if (u <= from) { const top = onPlate(p, PILE[6 - n]); m.r = mix3(m.r, toMoon(m, [top[0] + 0.17, top[1] - 0.03, top[2] + 0.03]), ramp(u, from - 0.3, from)); }
      if (inside(u, from, till)) {
        const v = ramp(u, from, lift), start = onPlate(p, PILE[6 - n]), o = put(S.bite, mix3(start, mouth, v), eaten(u, lift + 0.05));
        o.y += 0.05 * Math.sin(Math.PI * v); o.rx = mix(p.rx, 1.35, v);
        m.r = toMoon(m, [o.x + 0.17, o.y - 0.03, o.z + 0.03]); m.rt = mix(-1.6, 0.4, v);
        m.eyes = 'open'; m.mouth = 'laugh';
      }
      if (u >= till) m.r = mix3(toMoon(m, [mouth[0] + 0.17, mouth[1] - 0.03, mouth[2] + 0.03]), gripped, ramp(u, till, till + 0.35));
      const chew = during(u, s + 0.35, s + (fast ? 9 : 2.4), 0.2);
      if (chew > 0) { m.puff = Math.max(m.puff, chew * (1 + 0.2 * Math.sin(u * 11))); if (u > till - 0.1 && chew > 0.4) { m.eyes = 'happy'; m.mouth = 'munch'; } }
    });
    a.yaw = 0.5; a.hy = 0.25; a.hx = -0.1; a.gx = 0.8; a.gy = 0.2; a.mouth = u > e + 0.6 ? 'laugh' : 'smile';
    hand(a, 0, [-0.05 + 0.03 * Math.cos(u * 6), 0.1 + 0.03 * Math.sin(u * 6), 0.18], fast ? 0 : during(u, 0.5, 5.8));
    return S;
  },

  /** k: "pyaali". */
  den(u, { k: [p], fast }) {
    const S = base(), { munna: a, moon: m, plate, cup } = S;
    Object.assign(m, SKY(800, 196, 1.08));
    put(plate, at(908, 432, 2.3), 0.94); S.left = fast ? 6 : 5;
    m.r = toMoon(m, [plate.x + 0.45, plate.y + 0.04, plate.z + 0.02]); m.rt = -1.4;
    a.yaw = 0.48; a.hy = 0.12; a.mouth = 'laugh';
    const give = p + 0.3, start = fast ? 0 : p - 0.95, v = ramp(u, start, give), own = toRoom(a, HOLD_BIG);
    // Munna's two hands go out for it, and then draw it in.
    const from = at(716, 372, 2.25), way = mix3(from, own, v); way[1] -= 0.05 * Math.sin(Math.PI * v);
    put(cup, way, CUP * Math.min(1, 0.4 + ramp(u, 0, 0.25)));
    const c = [cup.x, cup.y + 0.09 * CUP, cup.z];
    const back = ramp(u, give + 0.15, give + (fast ? 0.6 : 1));
    m.l = mix3(toMoon(m, [c[0] + 0.3, c[1] - 0.02, c[2]]), [-1.1, -0.45, 0.35], back); m.lt = 0.4 * (1 - back);
    const reach = ramp(u, p - 0.7, p + 0.1), h = toBody(a, c);
    for (const i of [0, 1]) hand(a, i, [mix((i ? 1 : -1) * 0.13, h[0] + (i ? 0.21 : -0.21), v > 0.6 ? ramp(v, 0.6, 1) : 0), mix(0.24, h[1] - 0.01, ramp(v, 0.6, 1)), mix(0.32, h[2] - 0.03, ramp(v, 0.6, 1))], reach);
    // One pua sits in it; at the end he eats it up.
    const munch = 4.9, up = fast ? 0 : ramp(u, munch - 0.5, munch), size = 1.15 * (fast ? 1 : eaten(u, munch + 0.05));
    put(S.bite, mix3([cup.x, cup.y + 0.135 * CUP, cup.z + 0.02], toRoom(a, [0.02, 0.425, 0.34]), up), size); S.bite.rx = mix(0.85, 1.4, up); S.sugared = 1;
    if (!fast && u > munch - 0.5) hand(a, 1, [0.12, 0.4, 0.33], during(u, munch - 0.5, munch + 1.0));
    if (u > give) { a.eyes = 'happy'; a.gy = -0.5; if (!fast && inside(u, give + 1.4, munch - 0.4)) { a.eyes = 'open'; a.hx = 0.1; a.gy = -0.8; } }
    if (!fast && u > munch + 0.1) { a.eyes = 'happy'; a.mouth = u < munch + 1.2 ? 'smile' : 'laugh'; a.puff = 0.9 * during(u, munch + 0.1, munch + 1.3, 0.15); }
    a.y = 0.05 * Math.abs(Math.sin((u - give) * 6)) * during(u, give + 0.1, give + 1.1, 0.15);
    m.gx = -0.7; m.gy = -0.8; m.roll = 0.05; m.mouth = 'laugh'; if (u > give + 0.6) m.eyes = u % 2.4 < 1.2 ? 'happy' : 'open';
    return S;
  },

  /** k: "toot", when it breaks. */
  toot(u, { k: [b], fast }) {
    const S = base(), { munna: a, moon: m, cup } = S;
    Object.assign(m, SKY(822, 190, 1.05));
    a.yaw = mix(0.48, 0.3, ramp(u, b, b + 0.4)); a.mouth = 'laugh'; a.eyes = 'happy';
    const slip = b - 0.42, own = toRoom(a, HOLD_BIG), v = clamp01((u - slip) / 0.42);
    const with2 = 1 - ramp(u, slip - 0.02, slip + 0.12);
    for (const i of [0, 1]) hand(a, i, [(i ? 1 : -1) * 0.21, HOLD_BIG[1] + 0.09 * CUP, HOLD_BIG[2] - 0.03], with2);
    put(cup, own, CUP);
    if (u < slip) a.y = 0.05 * Math.abs(Math.sin(u * 8));
    else { put(cup, [mix(own[0], FELL[0], v), mix(own[1] + 0.05 * Math.sin(Math.PI * v), FELL[1], v * v), mix(own[2], FELL[2], v)], mix(CUP, BROKEN, v)); cup.rz = -0.9 * Math.sin(Math.PI * v); cup.rx = 0; }
    S.crack = u < b ? 0 : clamp01((u - b) / 0.38);
    if (u > slip) { a.eyes = 'wide'; a.mouth = 'oh'; a.gx = 0.7; a.gy = -0.9; a.hx = 0.24; a.hy = 0.16; }
    const cheeks = ramp(u, b + 0.02, b + 0.3);
    if (u > slip) for (const i of [0, 1]) hand(a, i, [(i ? 1 : -1) * mix(0.18, 0.265, cheeks), mix(0.2, 0.47, cheeks), mix(0.36, 0.17, cheeks)], ramp(u, slip, slip + 0.15));
    a.brow = -0.8 * cheeks; a.hr = fast ? 0 : 0.06 * Math.sin((u - b) * 5) * during(u, b + 0.6, 5.2);
    m.gx = -0.8; m.gy = -1; m.eyes = u > b ? 'wide' : 'happy'; m.mouth = u > slip ? 'oh' : 'laugh'; m.brow = -ramp(u, b, b + 0.3);
    const own2 = ramp(u, b + 0.05, b + 0.45); m.l = mix3(m.l, [-0.78, -0.38, 0.55], own2); m.r = mix3(m.r, [0.78, -0.38, 0.55], own2); m.lt = m.rt = 0; m.pitch = 0.1 * own2; m.roll = 0.05 * own2;
    return S;
  },

  /** k: "rooth". */
  rooth(u, { k: [r], fast }) {
    const S = base(), { munna: a, moon: m, cup, girl: g } = S;
    S.crack = 1; put(cup, FELL, BROKEN);
    const cross = ramp(u, r - 0.25, r + 0.3);
    a.yaw = 0.3; a.hx = 0.2 * (1 - cross); a.eyes = 'wide'; a.mouth = 'oh'; a.gx = 0.7; a.gy = -0.9;
    for (const i of [0, 1]) hand(a, i, [(i ? 1 : -1) * 0.265, 0.47, 0.17]);
    const peep = fast ? 0 : during(u, 7.4, 9.0, 0.35) + during(u, 11.5, 12.5, 0.3) + during(u, 16.7, 18.2, 0.4);
    const hmph = fast ? during(u, r + 0.3, r + 1.1, 0.2) : during(u, r + 0.35, r + 1.5, 0.2) + during(u, 9.0, 10.0, 0.25) + during(u, 12.5, 13.2, 0.25);
    sulks(a, cross, u, { peep, hmph });
    if (cross < 0.5) { a.eyes = 'wide'; a.mouth = 'oh'; }
    a.y = 0.05 * bell(u, r - 0.2, r + 0.25);
    a.tap = fast ? 0 : during(u, 3.4, 6.6, 0.2) + during(u, 13.4, 16.4, 0.2);
    S.dim = ramp(u, r, r + 1);
    // The Moon: worried and tender; a small wave; a funny face with his hands for ears; and then he hopes.
    Object.assign(m, SKY(mix(846, 822, S.dim), mix(180, 196, S.dim), 1.05));
    m.gx = -0.9; m.gy = -0.9; m.pitch = 0.1; m.roll = 0.07; m.brow = -1; m.mouth = 'worry';
    m.l = [-0.5, -0.82, 0.6]; m.r = [0.5, -0.82, 0.6]; m.lt = -0.9; m.rt = 0.9;
    if (!fast) {
      const hi = during(u, 5.0, 7.6, 0.35), fun = during(u, 9.4, 12.2, 0.3), hope = during(u, 16.6, 99, 0.4);
      m.l = mix3(m.l, [-1.05 - 0.07 * Math.sin(u * 7), -0.1, 0.35], hi); m.lt = mix(m.lt, 0.35 + 0.25 * Math.sin(u * 7), hi);
      if (hi > 0.5) { m.mouth = 'smile'; m.brow = -0.5; }
      const flap = 0.12 * Math.sin(u * 11);
      m.l = mix3(m.l, [-1.0 - flap, 0.42, 0.3], fun); m.r = mix3(m.r, [1.0 + flap, 0.42, 0.3], fun); m.lt = mix(m.lt, 0.7 + flap * 3, fun); m.rt = mix(m.rt, -0.7 - flap * 3, fun);
      if (fun > 0.5) { m.mouth = 'tongue'; m.eyes = u % 1.4 < 0.7 ? 'wide' : 'happy'; m.brow = 0.4; m.puff = 0.7; }
      m.roll = mix(m.roll, 0.16 * Math.sin(u * 4.5), fun); if (hope > 0.5) { m.mouth = 'smile'; m.brow = -0.5; }
      // A friend with a broom: she sweeps the four pieces into her dustpan and carries them away.
      const t0 = 12.4, there = t0 + 1.1, swept = there + 1.9, off = swept + 0.45;
      if (u > t0) {
        comes(g, u, t0, -0.14, 1.05); g.z = -2.4;
        const stroke = ramp(u, there, swept), beat = 0.06 * Math.sin((u - there) * 9) * during(u, there, swept, 0.2);
        const lift = ramp(u, swept, swept + 0.35);
        g.lean = 0.26 * during(u, there - 0.2, swept + 0.2, 0.25); g.hx = 0.2 * during(u, there - 0.2, swept); g.gx = -0.4; g.gy = -0.7;
        const xB = mix(-0.52, 0.04, stroke) + beat, carry = Math.max(1 - ramp(u, there - 0.45, there - 0.05), lift);
        g.x = mix(g.x, 0.12, stroke); if (u > off) goes(g, u, off, 1.05);
        const bLow = [xB, H, -1.92], dLow = [0.3, H, -1.86];
        const bUp = toRoom(g, [-0.24, -0.22, 0.26]), dUp = toRoom(g, [0.3, 0.02, 0.3]);
        put(S.broom, mix3(bLow, bUp, carry), g.s); S.broom.rz = mix(-0.5, 0.1, carry) + beat * 2;
        put(S.dust, mix3(dLow, dUp, carry), g.s);
        const grip = 0.47; hand(g, 0, toBody(g, [S.broom.x - Math.sin(S.broom.rz) * grip, S.broom.y + Math.cos(S.broom.rz) * grip, S.broom.z])); hand(g, 1, toBody(g, [S.dust.x + 0.2, S.dust.y + 0.05, S.dust.z]), carry);
        S.gather = ramp(u, there, swept - 0.2);
        cup.x = mix(FELL[0], 0.28, stroke); cup.y = H + 0.012 * stroke; cup.z = mix(FELL[2], -1.86, stroke); cup.s = mix(BROKEN, 1.3, S.gather);
        if (u > swept) { cup.x = S.dust.x - 0.02; cup.y = S.dust.y + 0.012; cup.z = S.dust.z; cup.s = 1.3 * g.s; }
      }
    }
    return S;
  },

  /** k: "nayi". */
  naye(u, { k: [n], fast }) {
    const S = base(), { munna: a, moon: m, girl: g, boy: b, news } = S;
    const T = fast ? [n + 0.35, n + 0.75, n + 1.15] : [3.1, 5.7, 8.6];
    const seen = (t) => (fast ? 0 : during(u, t + 0.35, t + 1.75, 0.3));
    const peep = clamp01(seen(T[0]) + seen(T[1]) + (fast ? 0 : during(u, T[2] + 0.35, 13.2, 0.35)));
    sulks(a, 1, u, { peep, hmph: fast ? 0 : during(u, T[0] + 1.75, T[0] + 2.5, 0.2) }); a.x = -0.94;
    if (!fast && u > T[2] + 1.6) a.mouth = 'wobble';
    // The girl brings two, one in each hand; the boy brings the third.
    const gIn = fast ? -0.25 : 0.05, bIn = fast ? -0.1 : T[1] + 0.6;
    comes(g, u, gIn, GIRL - 0.08, fast ? 0.65 : 1.5); comes(b, u, bIn, BOY - 0.16, fast ? 0.75 : 1.4);
    if (!fast) { const w = during(u, T[0] + 0.5, T[1] - 0.5, 0.4); g.yaw -= 0.35 * w; }
    g.x = mix(g.x, GIRL + 0.08, ramp(u, T[0] + 0.3, T[1] - 0.2)); g.x = mix(g.x, GIRL, ramp(u, T[1] + 0.3, T[1] + 1)); b.x = mix(b.x, BOY, ramp(u, T[2] + 0.4, T[2] + 1.1));
    const dip = (t) => bell(u, t - 0.35, t + 0.4);
    g.lean = 0.3 * (dip(T[0]) + dip(T[1])); b.lean = 0.3 * dip(T[2]);
    for (const k of [g, b]) { k.mouth = 'laugh'; k.gy = -0.3; }
    const carries = [[g, 0], [g, 1], [b, 0]];
    news.forEach((o, i) => {
      const [k, side] = carries[i], sign = i === 2 ? -0.6 : side ? 1 : -1, sway = Math.sin(u * 3 + i) * 0.01;
      const held = [sign * 0.19, 0.19 + sway, 0.31], down = ramp(u, T[i] - 0.32, T[i]);
      if (down < 1) { const much = 1 - ramp(u, T[i] - 0.1, T[i] + 0.3); hand(k, side, [held[0] + (side ? 0.07 : -0.07), held[1] + 0.05, held[2] - 0.02], much); if (i === 2) hand(k, 1, [0.02, held[1] + 0.05, held[2]], much); }
      put(o, mix3(toRoom(k, held), [ROW[i], H, FRONT], down), k.s); o.y += 0.05 * Math.sin(Math.PI * down) + 0.05 * bell(u, T[i], T[i] + 0.22);
    });
    // Look, Munna! They show him the cups with open hands.
    if (!fast) { const show = during(u, T[2] + 0.9, 13.2, 0.4); hand(g, 0, [-0.3, 0.14, 0.24], show); hand(b, 0, [-0.32, 0.14, 0.22], show); g.yaw = mix(g.yaw, -0.5, show); b.yaw = mix(b.yaw, -0.45, show); if (u > T[2]) g.y = b.y = 0.03 * Math.abs(Math.sin(u * 5)) * show; }
    m.l = [-1.12, -0.3, 0.3]; m.gx = -0.5; m.gy = -1; m.mouth = 'laugh'; m.brow = 0; if (!fast && T.some((t) => inside(u, t, t + 1))) m.eyes = 'happy';
    moonClaps(m, steady(u), fast ? 0 : during(u, T[2] + 0.4, T[2] + 2.6, 0.3));
    S.dim = 1 - ramp(u, 0, 1.2); S.placed = T;
    return S;
  },

  /** k: the beats. */
  taali(u, { k, fast, end }) {
    const S = base(), { munna: a, moon: m, girl: g, boy: b, news } = S;
    news.forEach((o) => { o.s = 1; });
    let close = 0; for (const c of k) close = Math.max(close, Math.exp(-(((u - c) / 0.085) ** 2)));
    const on = fast ? 1 : during(u, -1, end - 0.6, 0.3);
    put(g, [GIRL, 0, g.z]); put(b, [BOY, 0, b.z]); g.s = b.s = 1; g.yaw = -0.12; b.yaw = -0.2;
    for (const o of [g, b]) { claps(o, close, on, 0.2); o.mouth = 'laugh'; o.eyes = close > 0.35 ? 'happy' : 'open'; o.y = 0.035 * (1 - close) * on; o.hr = 0.05 * Math.sin(u * 3); }
    moonClaps(m, close, on); m.mouth = 'laugh'; m.eyes = close > 0.4 ? 'happy' : 'open'; m.gx = -0.4; m.gy = -0.8;
    // Munna still has his back half to them, but his foot begins to tap, and then his head to nod.
    const soft = fast ? 0 : ramp(u, 3.6, 4.6), peep = fast ? 0 : during(u, 4.4, 5.8, 0.35) + during(u, 7.0, 9.0, 0.35);
    a.x = -0.94; sulks(a, 1, u, { peep }); a.tap = fast ? 1 : ramp(u, 1.8, 2.2); a.hx += 0.07 * close * soft; a.puff *= 1 - 0.4 * soft; if (soft > 0.7) { a.mouth = 'wobble'; a.brow *= 0.5; }
    S.beats = k; S.clapping = on;
    return S;
  },

  /** k: "manaayenge". */
  manaye(u, { k: [w], fast, len }) {
    const S = base(), { munna: a, moon: m, girl: g, boy: b, news } = S;
    news.forEach((o) => { o.s = 1; });
    const f = fast ? len / 14 : 1, T = (s) => (fast ? s * f : s);
    a.x = -0.98; const near = -0.40;
    put(g, [mix(GIRL, near, fast ? ramp(u, -0.1, 0.4) : ramp(u, 0.1, 1.0)), 0, -2.33]); put(b, [mix(BOY, 0.27, fast ? ramp(u, 0, 0.5) : ramp(u, 4.4, 5.2)), 0, -2.33]); g.s = b.s = 1;
    g.walk = fast ? 0 : during(u, 0.1, 1.0, 0.12); b.walk = fast ? 0 : during(u, 4.4, 5.2, 0.12);
    g.yaw = -0.95; b.yaw = -0.5; g.mouth = b.mouth = 'laugh';
    const tickle = fast ? during(u, 0.2, T(9), 0.15) : during(u, Math.max(1.0, w), 4.3, 0.25);
    const offer = fast ? 0 : during(u, 4.9, 7.5, 0.35), silly = fast ? 0 : during(u, 7.7, 9.8, 0.3), pat = fast ? during(u, 0.05, T(12), 0.2) : during(u, 9.7, 12.0, 0.4);
    const laugh = fast ? ramp(u, T(7.5), T(9.5)) : ramp(u, 11.0, 11.4), hug = fast ? ramp(u, T(10), T(12.5)) : ramp(u, 11.9, 12.6);
    // How far the pout has melted.
    const melt = fast ? laugh : Math.max(0.12 * ramp(u, 2, 3), 0.45 * ramp(u, 5.6, 6.8), 0.7 * ramp(u, 8.2, 9.2), ramp(u, 10.2, 11.3));
    sulks(a, 1, u, { peep: fast ? 0 : Math.min(0.75, offer + silly) });
    a.yaw = mix(-0.62, 0.42, Math.max(melt * 0.75, laugh)); a.hy = mix(a.hy, 0.1, Math.max(laugh, pat)); a.puff *= 1 - melt; a.brow *= 1 - Math.min(1, melt * 1.6);
    a.mouth = laugh > 0.4 ? 'laugh' : melt > 0.6 ? 'smile' : melt > 0.3 || (tickle > 0.5 && u % 1.1 < 0.6) ? 'wobble' : 'pout';
    if (laugh > 0.4) a.eyes = u % 2.6 < 1.7 ? 'happy' : 'open'; else if (tickle > 0.6 && u % 1.1 < 0.6) a.eyes = 'shut';
    a.roll = 0.09 * Math.sin(u * 13) * tickle + 0.03 * Math.sin(u * 14) * laugh * (1 - hug);
    if (pat > 0.5 && laugh < 0.4) { a.eyes = 'happy'; a.gx = 0.5; }
    // The tickle: two quick hands on his tummy.
    for (const i of [0, 1]) hand(g, i, toBody(g, [a.x + 0.13 + 0.03 * Math.sin(u * 22 + i * 3), H + LEG + 0.09 + i * 0.06 + 0.02 * Math.cos(u * 19 + i), a.z + 0.13 + i * 0.03]), tickle);
    g.lean = 0.16 * tickle; if (tickle > 0.5) g.eyes = 'happy';
    // The offer: the yellow cup, held right out to him.
    if (!fast) {
      const c = news[2], held = [-0.05, 0.2, 0.36], k = during(u, 4.95, 7.6, 0.3);
      Object.assign(c, put({ ...c }, mix3([ROW[2], H, FRONT], toRoom(b, held), k)));
      for (const i of [0, 1]) hand(b, i, [held[0] + (i ? 0.12 : -0.12), held[1] + 0.08, held[2] - 0.03], k);
      b.lean = 0.12 * offer;
      // The funny face: cheeks out, hands for ears, wobbling.
      b.yaw = mix(b.yaw, -0.25, silly); b.puff = 1.7 * silly; b.roll = 0.13 * Math.sin(u * 8) * silly;
      if (silly > 0.5) { b.mouth = 'oh'; b.eyes = u % 0.9 < 0.6 ? 'wide' : 'shut'; g.eyes = 'happy'; }
      g.yaw = mix(g.yaw, -0.3, silly);
      for (const i of [0, 1]) hand(b, i, [(i ? 1 : -1) * (0.36 + 0.04 * Math.sin(u * 14)), 0.62, 0.02], silly);
    }
    // The Moon comes lower, and pats his head.
    Object.assign(m, SKY(mix(850, 770, pat), mix(178, 178, pat), 1));
    const top = [a.x + 0.05, H + 1.27 + 0.035 * Math.abs(Math.sin(u * 5.5)), a.z + 0.02];
    m.l = mix3(m.l, toMoon(m, top), pat); m.lt = 1.1 * pat; m.roll = 0.12 * pat; m.gx = -0.8; m.gy = -0.9; m.mouth = 'laugh'; if (pat > 0.5 || laugh > 0.5) m.eyes = 'happy';
    // The hug.
    a.yaw = mix(a.yaw, 0.85, hug); g.yaw = mix(g.yaw, -0.85, hug); a.x = mix(a.x, -0.86, hug); g.x = mix(g.x, -0.46, hug);
    hand(a, 0, [0.02, 0.2, 0.34], Math.max(hug, 0)); hand(a, 1, [0.2, 0.3, 0.3], hug); hand(g, 1, [0.0, 0.2, 0.34], hug); hand(g, 0, [-0.2, 0.3, 0.3], hug);
    if (laugh > 0.4 && hug < 0.5) { hand(a, 0, [-0.3, 0.42, 0.14], laugh * (1 - hug)); hand(a, 1, [0.3, 0.42, 0.14], laugh * (1 - hug)); }
    a.roll = mix(a.roll, -0.05 + 0.03 * Math.sin(u * 3), hug); g.roll = mix(0, -0.05 + 0.03 * Math.sin(u * 3), hug); if (hug > 0.5) { g.eyes = 'happy'; a.hy = 0; claps(b, steady(u), 1); }
    S.shine = bell(u, T(11), T(13.5));
    return S;
  },

  /** k: "doodh", "malaai". `u` may run faster than the clock (see acts). */
  doodh(u, { k: [d, c] }) {
    const S = base(), { munna: a, moon: m, girl: g, boy: b, news, bowl, own } = S;
    const gap = 0.92, pour = [0, 1, 2].map((i) => d + i * gap), done = pour[2] + 0.8, sit = ramp(u, done, done + 0.7), sips = [done + 1.15, done + 2.95];
    a.x = HOME.x; g.s = b.s = 1; b.x = mix(1.02, 0.66, sit); b.yaw = -0.35; a.yaw = 0.4;
    // She pours: the big bowl goes over each cup in turn.
    const over = mix(mix(ROW[0], ROW[1], ramp(u, pour[0] + 0.62, pour[1])), ROW[2], ramp(u, pour[1] + 0.62, pour[2]));
    g.x = mix(over + 0.36, -0.13, sit); g.z = mix(-2.42, -2.5, sit); g.yaw = mix(-0.35, 0, sit); g.walk = (during(u, pour[0] + 0.62, pour[1], 0.1) + during(u, pour[1] + 0.62, pour[2], 0.1)) * 0.8;
    const pouring = Math.max(...pour.map((p) => during(u, p - 0.12, p + 0.6, 0.14)));
    const come = ramp(u, 0, Math.min(0.42, d - 0.12)), inHands = [over + 0.33, H + 0.33, -1.94], set = ramp(u, done - 0.1, done + 0.5);
    put(bowl, mix3(mix3(at(820, 330, 2.4), inHands, come), [0.27, H, -1.8], set), 0.92); bowl.rz = 0.62 * pouring;
    for (const i of [0, 1]) hand(g, i, toBody(g, [bowl.x + (i ? 0.24 : -0.2), bowl.y + 0.1 + (i ? 0.1 : -0.1) * pouring, bowl.z - 0.1]), 1 - set);
    g.lean = 0.1 * (1 - set); g.gy = -0.8 * (1 - set);
    S.full = pour.map((p) => ramp(u, p, p + 0.55)); S.creamy = pour.map((p, i) => ramp(u, (i ? p + 0.4 : c + 0.1), (i ? p + 0.65 : c + 0.4)));
    pour.forEach((p, i) => { const on = during(u, p - 0.02, p + 0.52, 0.1); if (on > 0) S.stream = [on, bowl.x - 0.2, bowl.y + 0.085, bowl.z + 0.02, ROW[i], H + 0.07, FRONT]; });
    // Then everyone sits down in a ring, and drinks.
    const sip = Math.max(...sips.map((s) => during(u, s, s + 0.95, 0.3))), take = ramp(u, done + 0.25, done + 0.85), after = u > sips[0] + 0.75;
    for (const [k, i] of [[a, 0], [g, 1], [b, 2]]) {
      k.sit = sit; const wait = mix3([ROW[i], H, FRONT], [0, 0, 0], 0), o = { ...news[i] };
      if (take > 0) { holds(k, o, take, sip); news[i] = { ...o, ...put({}, mix3(wait, [o.x, o.y, o.z], take)), s: 1 }; } else news[i].s = 1;
      k.mouth = sip > 0.45 ? 'sip' : 'laugh'; k.eyes = sip > 0.45 ? 'shut' : after && u % 2.3 < 1.4 ? 'happy' : 'open'; k.cream = after && sip < 0.6 ? 1 : 0; k.hx = -0.12 * sip; if (sip < 0.3 && take > 0.8) k.hr = 0.05 * Math.sin(u * 3 + i);
      if (u < done) { k.gy = -0.8; k.hx = 0.1; k.gx = k === a ? 0.5 : -0.4; }
    }
    if (u < done) { claps(a, steady(u), 0.9 * during(u, 0.3, done, 0.3)); claps(b, steady(u + 0.1), 0.9 * during(u, 0.3, done, 0.3)); }
    // Uncle Moon has a golden cup of his own.
    Object.assign(m, SKY(850, 172, 1)); m.gx = -0.4; m.gy = -0.9; m.mouth = 'laugh';
    const fetch = ramp(u, done - 0.2, done + 0.5), mouth = lips(m), rest = [m.x + 0.36, m.y - 0.74, m.z + 0.62];
    m.l = mix3(toMoon(m, [bowl.x - 0.2, bowl.y + 0.05, bowl.z]), m.l, ramp(u, 0.05, 0.6)); m.r = mix3(toMoon(m, [bowl.x + 0.3, bowl.y + 0.05, bowl.z]), m.r, ramp(u, 0.05, 0.6));
    const o = mix3(rest, [mouth[0] + 0.02, mouth[1] - 0.17, mouth[2] + 0.14], sip); put(own, o, 1.35 * fetch); own.rx = -0.55 * sip;
    m.r = mix3(m.r, toMoon(m, [o[0] + 0.2, o[1] + 0.1, o[2]]), fetch); m.rt = mix(m.rt, 0.3, fetch); if (sip > 0.45) { m.mouth = 'munch'; m.eyes = 'happy'; } else if (after) m.eyes = u % 2.9 < 1.6 ? 'happy' : 'open';
    return S;
  },

  /** "Say it all together": everybody claps and looks at the class. */
  ready(u) {
    const S = base(), { munna: a, girl: g, boy: b, moon: m } = S;
    g.x = GIRL; b.x = BOY; g.s = b.s = 1;
    for (const k of [a, g, b]) { claps(k, steady(u)); k.mouth = 'laugh'; k.y = 0.04 * Math.abs(Math.sin(u * 6)); }
    moonClaps(m, steady(u)); m.mouth = 'laugh'; m.gx = 0; m.gy = 0;
    return S;
  },

  /** The poem is over: they lift their cups, and the Moon claps. */
  cheer(u, { from }) {
    const S = ACTS.doodh(30, from), { munna: a, girl: g, boy: b, moon: m, news } = S;
    [a, g, b].forEach((k, i) => {
      const up = 0.5 + 0.5 * Math.sin(u * 4 + i * 0.6), c = [0.24, mix(0.2, 0.5, up), 0.24];
      put(news[i], toRoom(k, c)); hand(k, 1, [c[0] + 0.01, c[1] - 0.01, c[2] - 0.06]); waves(k, 0, u + i, 1); k.mouth = 'laugh'; k.eyes = (u + i * 0.7) % 2.4 < 1.3 ? 'happy' : 'open'; k.hr = 0.06 * Math.sin(u * 4 + i * 0.6);
    });
    S.own.s = 1.35 * (1 - ramp(u, 0, 0.4)); m.r = [1.1, -0.55, 0.3]; m.rt = 0; moonClaps(m, steady(u), ramp(u, 0.2, 0.6)); m.mouth = 'laugh'; S.shine = 0.7 * during(u, 0.2, 99);
    return S;
  },

  /** k: "good night". */
  ratri(u, { k: [n] }) {
    const S = base(), { munna: a, girl: g, boy: b, moon: m } = S;
    a.x = -1.04; g.x = -0.43; b.x = 0.17; g.s = b.s = 1;
    const up = ramp(u, n - 0.35, n + 0.15), yawn = during(u, 3.5, 4.9, 0.35), capOn = ramp(u, 4.7, 5.25);
    [a, g, b].forEach((k, i) => { claps(k, steady(u), 1 - up); k.mouth = 'laugh'; upward(k, up); if (i) k.hy *= 0.7; waves(k, i === 0 ? 0 : i === 1 ? 1 : 1, u + i * 0.4, up); k.y = 0.03 * Math.abs(Math.sin(u * 5 + i)) * during(u, 0.1, 6.6); if (yawn > 0.5 || (u > 5.6 && (u + i) % 2 < 1)) k.eyes = 'happy'; });
    Object.assign(m, SKY(mix(850, 844, up), mix(180, 226, up), mix(1, 0.9, up))); m.gx = -0.5; m.gy = -0.8; m.cap = capOn;
    m.l = [-1.14, 0.02, 0.3]; moonClaps(m, steady(u), 1 - up);
    m.l = mix3(m.l, [-0.34, -0.62, 0.72], yawn); m.lt = mix(m.lt, -0.8, yawn); moonWaves(m, 1, u, during(u, n, 3.6, 0.3) + during(u, 5.1, 99, 0.3));
    m.pitch = -0.1 * yawn; m.mouth = yawn > 0.35 ? 'yawn' : 'smile'; m.eyes = yawn > 0.35 ? 'shut' : u > 5 ? (u % 2.2 < 1.5 ? 'happy' : 'open') : 'open'; m.roll = 0.05 * Math.sin(u * 1.7);
    S.shine = during(u, 5.1, 99, 0.6); S.way = 0;
    return S;
  },
};

/** Two states, `k` of the way from one to the other. A thing that is not there yet comes from its own new place. */
function blend(a, b, k) {
  if (typeof b === 'number') return typeof a === 'number' ? mix(a, b, k) : b;
  if (typeof b === 'string') return k < 0.5 ? a ?? b : b;
  if (Array.isArray(b)) return Array.isArray(a) && a.length === b.length ? b.map((v, i) => blend(a[i], v, k)) : b;
  if (a === undefined || a === null) return b;
  const out = {}, came = 's' in b && a.s < 0.02, went = 's' in b && b.s < 0.02;
  for (const key of Object.keys(b)) out[key] = key === 's' ? mix(a.s, b.s, k) : came ? b[key] : went ? a[key] : blend(a[key], b[key], k);
  return out;
}

/* ---------------------------------------------------------- small things -- */

function paint(draw, size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
const starPicture = () => paint((ctx, n) => {
  const star = (out, inn, fill) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) { const a = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? inn : out; ctx[i ? 'lineTo' : 'moveTo'](n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineWidth = 9; ctx.stroke(); ctx.fill();
  };
  ctx.lineJoin = 'round'; star(50, 24, '#fff3c4');
});
const glowPicture = () => paint((ctx, n) => {
  const g = ctx.createRadialGradient(n / 2, n / 2, n * 0.25, n / 2, n / 2, n / 2);
  g.addColorStop(0, 'rgba(255,214,110,0.5)'); g.addColorStop(0.3, 'rgba(255,214,120,0.2)'); g.addColorStop(0.62, 'rgba(255,214,120,0.06)'); g.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, n, n);
}, 256);
const grainPicture = () => paint((ctx, n) => { const g = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, n, n); }, 64);
const sprite = (map, order = 5) => { const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }))); s.visible = false; s.renderOrder = order; return s; };

let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('ChandaHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch(() => {}));

/**
 * One whole line of the poem in two short rows (parted by "|"), facing the
 * child, its key word (between stars) in its own colour. The browser's own
 * shaper sets the Hindi, so every vowel sign sits where it should. `tall` is
 * the height of a letter's body in metres.
 */
function writing(text, key, plain, tall) {
  const SIZE = 150, PAD = 40, LINE = SIZE * 1.52;
  const rows = [];
  let bright = false;
  for (const row of text.split('|')) rows.push(row.split('*').map((part, i, all) => { if (i) bright = !bright; void all; return [part, bright ? key : plain]; }).filter(([part]) => part));
  const canvas = document.createElement('canvas');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  mesh.visible = false; mesh.renderOrder = 4;
  loadHindi().then(() => {
    const ctx = canvas.getContext('2d'), font = `${SIZE}px "ChandaHindi", sans-serif`;
    ctx.font = font;
    const wide = rows.map((bits) => bits.map(([part]) => ctx.measureText(part).width)), sums = wide.map((w) => w.reduce((a, b) => a + b, 0));
    canvas.width = Math.ceil(Math.max(...sums) + PAD * 2); canvas.height = Math.ceil(LINE * 2 + SIZE * 0.5);
    ctx.font = font; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    rows.forEach((bits, r) => {
      let x = (canvas.width - sums[r]) / 2; const y = SIZE * 1.25 + r * LINE;
      bits.forEach(([part, color], i) => { ctx.lineWidth = SIZE * 0.028; ctx.strokeStyle = ctx.fillStyle = color; ctx.strokeText(part, x, y); ctx.fillText(part, x, y); x += wide[r][i]; });
    });
    texture.needsUpdate = true;
    const metre = tall / (SIZE * 0.62);
    mesh.userData.size = [canvas.width * metre, canvas.height * metre];
  });
  return mesh;
}

/* ------------------------------------------------------------- the play -- */

AFRAME.registerComponent('chandamama', {
  schema: {
    /** What is written: { title, door, …, ratri }: text in two rows ("|"), its *key word* between stars. */
    lines: { type: 'string', default: '{}' },
    /** When the words are said, by language and step (see kavitachanda.js). */
    times: { type: 'string', default: '{}' },
    /** How long each step is, in seconds. */
    lengths: { type: 'string', default: '[]' },
    top: { type: 'color', default: '#ffd9a0' },
    side: { type: 'color', default: '#f08a5d' },
    ink: { type: 'color', default: '#ffffff' },
    key: { type: 'color', default: '#ffc629' },
  },

  init() {
    this.times = JSON.parse(this.data.times); this.lengths = JSON.parse(this.data.lengths);
    const root = this.root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    const set = this.set = new THREE.Group();
    root.add(set);
    const stand = new THREE.Mesh(mergeParts([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.07, 64), matrix: place(0, H - 0.035, STAND.z, { sx: STAND.wide, sz: STAND.deep }), color: this.data.top },
      { geometry: new THREE.CylinderGeometry(0.985, 0.96, H + 0.2, 64, 1, true), matrix: place(0, H - 0.07 - (H + 0.2) / 2, STAND.z, { sx: STAND.wide, sz: STAND.deep }), color: this.data.side, shade: [0.8, 1.02] },
    ]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, toneMapped: false }));
    stand.userData.castShadow = false; stand.userData.receiveShadow = true;
    set.add(stand);

    this.moon = moon(); this.moon.seed = 0.7;
    this.halo = sprite(glowPicture(), 1); this.halo.visible = true;
    set.add(this.halo, this.moon.group);
    this.folk = {};
    ['munna', 'girl', 'boy'].forEach((name, i) => { const who = child(name); who.seed = i * 1.3; this.folk[name] = who; set.add(who.group); });

    this.things = { stove: stove(), pan: pan(), plate: thaali(), bite: pua(), cup: breakingCup(), bowl: milkBowl(), own: newCup('#ffb21f', '#fff2c8'), broom: broom(), dust: dustpan() };
    this.puas = [0, 1, 2].map(() => pua());
    this.pile = PILE.map(() => pua());
    this.news = ['#ff4a5e', '#2fc46c', '#a56bff'].map((c) => newCup(c));
    this.things.own.userData.milk.scale.setScalar(1);
    this.stream = quiet(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 1, 12), new THREE.MeshBasicMaterial({ color: '#fffdf4', toneMapped: false })));
    set.add(...Object.values(this.things), ...this.puas, ...this.pile, ...this.news, this.stream);

    const star = starPicture(), grain = grainPicture();
    this.stars = STARS.map(([px, py, s]) => { const o = sprite(star, 0); const d = 7; o.position.set(...at(px, py, d)); o.userData.size = 0.28 * s; o.visible = true; root.add(o); return o; });
    this.sparks = Array.from({ length: 48 }, () => sprite(star, 6));
    this.grains = Array.from({ length: 26 }, () => sprite(grain, 6));
    set.add(...this.sparks, ...this.grains);

    this.words = {};
    for (const [key, text] of Object.entries(JSON.parse(this.data.lines))) {
      const w = writing(text, this.data.key, this.data.ink, 0.25);
      w.position.set(TEXT.x, TEXT.y, TEXT.z);
      root.add(w);
      this.words[key] = w;
    }
  },

  spark(x, y, z, size, much) {
    const s = this.sparks[this.used]; if (!s || much < 0.03 || size < 0.004) return;
    this.used += 1; s.visible = true; s.position.set(x, y, z); s.scale.set(size, size, 1); s.material.opacity = clamp01(much);
  },
  grain(x, y, z, size, much) {
    const s = this.grains[this.sown]; if (!s || much < 0.03) return;
    this.sown += 1; s.visible = true; s.position.set(x, y, z); s.scale.set(size, size, 1); s.material.opacity = clamp01(much);
  },
  write(key, t, from, to) {
    const w = this.words[key];
    if (!w?.userData.size || t < from || t > to) return;
    const u = clamp01((t - from) / 0.3), k = (1 + 0.06 * Math.sin(Math.PI * u)) * (0.8 + 0.2 * smooth(u));
    w.visible = true;
    w.scale.set(w.userData.size[0] * k, w.userData.size[1] * k, 1);
    w.material.opacity = Math.min(u * 1.8, clamp01((to - t) / 0.15), 1);
  },

  /** Which acts a step plays: from when, and the moments of its words counted from there. */
  acts(step) {
    const lang = spoken(), list = this.times[lang] ?? this.times.en ?? {}, w = list[step] ?? [], end = this.lengths[step - 1] ?? 10;
    const key = `${lang}${step}`;
    if (this.was?.[0] === key) return this.was[1];
    const one = (act, k, line = act) => [{ act, from: 0, k, line, end }];
    /** The beats of the clapping: those of the words, then on and on at an even pace. */
    const beats = (said, till) => { const all = [...said]; while (all.at(-1) + 0.52 < till) all.push(all.at(-1) + 0.52); return all; };
    let acts;
    switch (step) {
      case 1: acts = [{ ...one('hello', w, 'title')[0], write: w[0] - 0.1 }]; break;
      case 2: acts = one('door', w); break;
      case 3: acts = one('pue', w); break;
      case 4: acts = one('aap', w); break;
      case 5: acts = one('den', w); break;
      case 6: acts = one('toot', w); break;
      case 7: acts = one('rooth', w); break;
      case 8: acts = one('naye', w); break;
      case 9: acts = one('taali', beats(w, end - 1.3)); break;
      case 10: acts = one('manaye', w); break;
      case 11: acts = one('doodh', w); break;
      case 12: {
        const s = w, P = 0.14, L = (i) => (s[i + 1] ?? 99) - s[i];
        const names = ['door', 'pue', 'aap', 'den', 'toot', 'rooth', 'naye', 'taali', 'manaye', 'doodh'];
        /** Where in its line each key word is, when the line is said again. */
        const words = list.again;
        acts = [{ act: 'ready', from: 0, k: [], end }];
        names.forEach((act, i) => acts.push({ act, from: s[i] - P, k: (act === 'taali' ? beats(words[i], L(i)) : words[i]).map((v) => v + P), line: act, end: L(i), fast: true, len: L(i), friends: act === 'door' }));
        // The milk is poured and drunk in the time that is left; then they lift their cups.
        const last = acts.at(-1), room = end - 1.6 - last.from, whole = last.k[0] + 5.3;
        last.pace = Math.max(1, whole / room);
        last.k = last.k.map((v) => v * last.pace);
        acts.push({ act: 'cheer', from: last.from + (last.k[0] + 5.3) / last.pace, k: [], line: 'doodh', end, last });
        break;
      }
      default: acts = [{ ...one('ratri', w)[0], write: w[0] - 0.1 }];
    }
    this.was = [key, acts];
    return acts;
  },
  /** How everything is at `t` seconds into an act list's act `i`. */
  state(acts, i, t) {
    const a = acts[i], u = (t - a.from) * (a.pace ?? 1);
    return ACTS[a.act](u, a.last ? { ...a, from: a.last } : a);
  },

  tick() {
    if (!showing(this.el)) return;
    const step = stepNumber(), t = stepSeconds(), T = lessonSeconds();
    this.used = 0; this.sown = 0;
    for (const s of [...this.sparks, ...this.grains]) s.visible = false;
    for (const w of Object.values(this.words)) w.visible = false;

    let acts = this.acts(step), i = acts.length - 1;
    while (i > 0 && t < acts[i].from) i -= 1;
    const now = acts[i], u = (t - now.from) * (now.pace ?? 1), GLIDE = now.fast ? 0.28 : 0.42;
    let S = this.state(acts, i, t);
    if (t - now.from < GLIDE) {
      let old = null;
      if (i > 0) old = this.state(acts, i - 1, t);
      else if (step > 1) { const before = this.acts(step - 1); old = this.state(before, before.length - 1, this.lengths[step - 2] ?? 9); }
      if (old) S = blend(old, S, smooth((t - now.from) / GLIDE));
    }
    if (now.line) {
      const until = acts[i + 1] && acts[i + 1].line !== now.line ? acts[i + 1].from : Infinity;
      const since = now.act === 'cheer' ? acts[i - 1].from : now.from;
      this.write(now.line, t, now.write ?? since + (now.fast || now.last ? 0.02 : 0.12), until);
    }
    // The last step but one has three rows of caption under it: the whole set stands a little higher.
    this.set.position.y = step === 12 ? 0.15 : 0;

    this.showMoon(S, T);
    for (const name of ['munna', 'girl', 'boy']) this.showKid(this.folk[name], S[name], T);
    this.showThings(S, u, T, now);

    this.stars.forEach((o, n) => {
      const k = 0.5 + 0.5 * Math.sin(T * (1.1 + (n % 4) * 0.35) + n * 2.1), s = o.userData.size * (0.78 + 0.3 * k + 0.35 * S.shine * k) * (1 - 0.25 * S.dim);
      o.scale.set(s, s, 1); o.material.opacity = (0.62 + 0.38 * k) * (1 - 0.68 * S.dim);
    });
  },

  showMoon(S, T) {
    const m = S.moon, who = this.moon, z = R * m.s;
    const bob = 0.018 * Math.sin(T * 1.3);
    who.group.position.set(m.x, m.y + bob, m.z); who.group.scale.setScalar(z);
    who.head.rotation.set(m.pitch, m.yaw, m.roll);
    const shut = m.eyes === 'open' && (T + 0.9) % 4.3 < 0.13;
    look(who, shut ? 'shut' : m.eyes, m.mouth); gaze(who, m.gx, m.gy);
    who.face.brows.forEach((b) => { const { home, side } = b.userData; b.position.set(home.x, home.y + 0.035 * Math.abs(m.brow) + (m.eyes === 'wide' ? 0.05 : 0), home.z); b.rotation.z = side * 0.32 * m.brow - side * 0.06; });
    who.face.cheeks.forEach((c) => { c.scale.setScalar(1 + 0.55 * m.puff); });
    mitten(who, 0, ...m.l, m.lt); mitten(who, 1, ...m.r, m.rt);
    who.cap.visible = m.cap > 0.01; who.cap.position.y = 0.84 + 0.55 * (1 - m.cap); who.cap.scale.setScalar(0.3 + 0.7 * Math.min(1, m.cap * 1.4));
    const back = 1 + 0.5 / -m.z; this.halo.position.set(m.x * back, 1.25 - this.set.position.y + (m.y + bob - 1.25 + this.set.position.y) * back, m.z - 0.5); const g = z * 2 * (1.86 + 0.05 * Math.sin(T * 1.7) + 0.14 * S.shine) * (1 + 0.5 / 2.95); this.halo.scale.set(g, g, 1); this.halo.material.opacity = (1 - 0.35 * S.dim) * clamp01(m.s * 1.2);
    // He twinkles: little stars round his edge.
    if (S.shine > 0.02) for (let n = 0; n < 12; n += 1) { const a = (n / 12) * TAU + 0.2, k = Math.max(0, Math.sin(T * 5 + n * 2.4)), r = z * (1.2 + 0.05 * k); this.spark(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r, m.z + 0.05, 0.05 + 0.1 * k, S.shine * (0.25 + 0.75 * k)); }
  },

  showKid(who, k, T) {
    who.group.visible = k.s > 0.02; if (!who.group.visible) return;
    who.group.position.set(k.x, H + k.y, k.z); who.group.scale.setScalar(k.s); who.group.rotation.set(0, k.yaw, k.roll);
    const swing = Math.sin(T * 13 + who.seed) * k.walk, breath = Math.sin(T * 2.1 + who.seed);
    who.hips.position.y = mix(LEG, 0.075, k.sit) + 0.012 * Math.abs(swing);
    who.body.rotation.set(k.lean, 0, 0.012 * breath);
    who.legs.forEach((leg, i) => { const s = i ? 1 : -1; leg.rotation.set(-1.42 * k.sit + s * 0.55 * swing - (i === 0 ? 0.32 * k.tap * Math.max(0, Math.sin(T * 12)) : 0), s * 0.32 * k.sit, 0); });
    who.head.rotation.set(k.hx + 0.012 * breath, k.hy, k.hr + 0.02 * Math.sin(T * 1.1 + who.seed * 2));
    armTo(who, 0, ...k.l, k.fold); armTo(who, 1, ...k.r, k.fold);
    const shut = k.eyes === 'open' && (T + who.seed * 1.7) % 3.7 < 0.12;
    look(who, shut ? 'shut' : k.eyes, k.mouth); gaze(who, k.gx, k.gy);
    // Brows: +1 cross (down in the middle), -1 worried (up in the middle).
    who.face.brows.forEach((b) => { const { home, side } = b.userData; b.position.set(home.x, home.y - who.R * (0.075 * Math.max(0, k.brow) - 0.03 * Math.max(0, -k.brow)) + (k.eyes === 'wide' ? who.R * 0.09 : 0), home.z + who.R * 0.03 * Math.max(0, k.brow)); b.rotation.z = side * 0.27 * k.brow; });
    who.face.cheeks.forEach((c) => { c.scale.setScalar(1 + 0.75 * k.puff); });
    who.face.cream.visible = k.cream > 0.5;
  },

  showThings(S, u, T, now) {
    const show = (o, s) => { o.visible = s.s > 0.015; if (!o.visible) return; o.position.set(s.x, s.y, s.z); o.rotation.set(s.rx, s.ry, s.rz); o.scale.setScalar(s.s); };
    for (const [name, o] of Object.entries(this.things)) show(o, S[name]);
    this.puas.forEach((o, i) => { show(o, S.puas[i]); o.userData.sugar.visible = S.sugared > 0.5; });
    this.news.forEach((o, i) => { show(o, S.news[i]); const f = S.full[i], { milk } = o.userData; milk.visible = f > 0.03; milk.scale.setScalar(0.45 + 0.55 * f); milk.userData.cream.visible = (S.creamy?.[i] ?? 0) > 0.05; milk.userData.cream.scale.setScalar(Math.max(0.05, S.creamy?.[i] ?? 0)); });
    const p = S.plate;
    this.pile.forEach((o, i) => { o.visible = p.s > 0.02 && i < S.left; if (!o.visible) return; o.position.set(...onPlate(p, PILE[i])); o.rotation.set(p.rx, 0, 0); o.scale.setScalar(p.s); });
    const fire = this.things.stove.userData.fire; fire.scale.set(1, 1 + 0.12 * Math.sin(T * 17), 1);

    // The four pieces: together they are the cup; broken, each lies on its back a little way off.
    const { pieces } = this.things.cup.userData, c = S.crack, far = 0.045;
    pieces.forEach((piece, i) => {
      const way = piece.userData.way + [0.25, -0.1, 0.1, -0.3][i], r = far * [1, 1.1, 0.95, 1.15][i] * Math.sqrt(c);
      piece.position.set(Math.sin(way) * r * 1.25, 0.07 * Math.sin(Math.PI * c) + [0.05, 0.05, 0.052, 0.05][i] * c, Math.cos(way) * r * 0.62);
      piece.rotation.set(0, 0, 0);
      piece.rotateOnAxis(AXIS.set(Math.cos(piece.userData.way), 0, -Math.sin(piece.userData.way)), 0.76 * c);
    });

    // The milk, in a thin white stream.
    const [on, x0, y0, z0, x1, y1, z1] = S.stream;
    this.stream.visible = on > 0.05 && y0 !== undefined;
    if (this.stream.visible) {
      const a = AXIS.set(x0, y0, z0), b = POINT.set(x1, y1, z1), d = b.clone().sub(a);
      this.stream.position.copy(a).add(b).multiplyScalar(0.5); this.stream.scale.set(on, d.length(), on); this.stream.quaternion.setFromUnitVectors(UPWARD, d.normalize().negate());
    }

    // Stars on the way up to the Moon, one after another.
    if (S.way > 0) {
      const from = [-0.42, 1.62, -2.3], to = [S.moon.x - R * S.moon.s * 1.12, S.moon.y - 0.12, S.moon.z + 0.2];
      for (let n = 0; n < 5; n += 1) { const k = (n + 0.5) / 5, lit = clamp01((S.way - k * 0.92) * 9), q = mix3(from, to, k); this.spark(q[0], q[1] + 0.2 * Math.sin(Math.PI * k), q[2], (0.1 + 0.03 * Math.sin(T * 6 + n * 1.3)) * (1 + 0.5 * bell(S.way, k * 0.92, k * 0.92 + 0.25)), lit); }
    }
    // Sugar, falling and sparkling.
    if (S.salt?.[0] > 0.1 && S.pan.s > 0.5) for (let n = 0; n < 22; n += 1) { const k = (T * 1.5 + n * 0.618) % 1, a = n * 2.4; this.grain(S.salt[1] + (0.05 + 0.24 * k) * Math.cos(a) + 0.14 * k, S.salt[2] - 0.3 * k * k - 0.02, S.salt[3] + 0.1 * Math.sin(a) * k, 0.022 + 0.012 * Math.sin(T * 20 + n), S.salt[0] * (1 - k ** 4)); }
    // The oil sizzles round the puas.
    if (S.pan.s > 0.9) for (let n = 0; n < 4; n += 1) { const k = (T * 2.2 + n * 0.25) % 1, a = Math.floor(T * 2.2 + n * 0.25) * 2.4 + n; this.grain(PAN[0] + 0.24 * Math.cos(a), PAN[1] + 0.05 - 0.24 * Math.sin(a) * Math.sin(TIP) + 0.05 * k, PAN[2] + 0.24 * Math.sin(a) * Math.cos(TIP), 0.028, Math.sin(Math.PI * k) * 0.8); }
    // A new cup is set down: a small twinkle on its rim.
    if (S.placed && now.act === 'naye') S.placed.forEach((at0, i) => { for (let n = 0; n < 3; n += 1) { const k = clamp01((u - at0 - n * 0.09) / 0.7); if (k > 0 && k < 1) this.spark(ROW[i] + 0.15 * (n - 1), H + 0.2 + 0.09 * k + 0.04 * (n % 2), FRONT + 0.05, 0.11 * Math.sin(Math.PI * k), 1); } });
    // Little stars pop at each clap.
    if (S.beats && now.act === 'taali') {
      const spots = [[...toRoom(S.girl, [0, 0.24, 0.3]), 1], [...toRoom(S.boy, [0, 0.24, 0.3]), 1], [S.moon.x, S.moon.y - 0.98 * R, S.moon.z + 0.7, 1.35]];
      for (const c0 of S.beats) { const k = (u - c0) / 0.42; if (k <= 0 || k >= 1) continue; for (const [x, y, z, big] of spots) for (let n = 0; n < 5; n += 1) { const a = Math.PI * (0.94 + 0.28 * n), r = (0.1 + 0.2 * Math.sqrt(k)) * big; this.spark(x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.02, 0.085 * big * Math.sin(Math.PI * Math.min(1, k * 0.8 + 0.2)), (1 - k * k) * S.clapping); } }
    }
    // And when the cup breaks, one small puff.
    if (now.act === 'toot') { const k = (u - now.k[0]) / 0.4; if (k > 0 && k < 1) for (let n = 0; n < 7; n += 1) { const a = (n / 7) * Math.PI; this.grain(FELL[0] + Math.cos(a) * 0.26 * Math.sqrt(k), H + 0.04 + Math.sin(a) * 0.16 * Math.sqrt(k), FRONT + 0.06, 0.05 * (1 - k * 0.5), 0.8 * (1 - k)); } }
  },

  remove() { this.el.removeObject3D('mesh'); },
});

const AXIS = new THREE.Vector3(), POINT = new THREE.Vector3(), UPWARD = new THREE.Vector3(0, 1, 0);
