/**
 * The star of "Twinkle Twinkle Little Star", who sings the rhyme to the
 * children, and the night it sings in.
 *
 *   twinklestar   the star: plump, rounded, glowing gold, with a friendly face
 *                 (two big shiny eyes that blink, a smile, rosy cheeks). It
 *                 flies along a `path`, leaving a trail of gold sparkles; it
 *                 SINGS (`sing`: its mouth opens on every sung word and shuts
 *                 between them, and a little star lights over its head for
 *                 each); it sways with the music; it plays small parts
 *                 (`acts`: a twirl, a wave, a wink, a hop, a yawn, falling
 *                 asleep); and for "like a diamond" it spins round and is a
 *                 sparkling diamond, with the same face (`gem`).
 *   littleworld   the Earth, small, turning slowly, with its clouds: "up above
 *                 the world so high" is the star high over it.
 *   starnight     what makes the night soft: a big friendly sleeping moon,
 *                 small gold stars that glow in time with the song, and, seen
 *                 from the roof the lesson starts on, low moonlit clouds.
 *
 * The child hears the rhyme up in the night sky, riding a cloud, with the star
 * flying beside them (skyride.js is the ride: the roof they rise from and the
 * sea of clouds they fly over). The star asks the ride how the air is going
 * past (`skyRide`): its sparkles stream away behind it on that wind.
 *
 * ## One step, one star
 *
 * Each step has its own `twinklestar`, whose path starts where the last
 * step's ended. So the star seems to be one star that goes on from where it
 * was, but a step that is played again (or skipped back to) starts its own
 * part from its own beginning. Its time is the step's clock
 * (lesson-seconds.js): the same on every headset, and Pause holds it still.
 *
 * What it does all the time (floating, twinkling, blinking, the sparkles
 * behind it) is NOT on the step's clock but on the ride's, which never starts
 * again: so none of it jumps when a step changes.
 *
 * ## Singing in time
 *
 * Every time in `path`, `acts`, `gem` and `sing` is in seconds from the start
 * of the step, and the lesson's tool (tools/build/rhymetwinkle.js) writes
 * them; the sung words' times are measured from the recording
 * (tools/build/twinkle-times.json). The voice starts with the step. On a slow
 * headset the clip can start a little late, so while this step's clip is
 * playing the star reads how far into it the voice really is (`voice` names
 * the clip) and sings, sways and lights its little stars by that; where it
 * cannot be read, by the step's clock.
 *
 * Drawn, not downloaded: the free star models are Christmas ornaments, with a
 * hook and a flat face, and a singing star must glow, blink and open its
 * mouth, which a model's own material will not do. It is shaded by a painted
 * ball of light (a "matcap"), not by the land's lamps: so it looks round and
 * warm in the dark, and costs a phone nothing.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { skyRide } from './skyride.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Up and down again, once, as `u` goes from 0 to 1. */
const bell = (u) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));
/** 0 before `from`, 1 between, 0 after `to`, eased over `rise` and `fall` seconds. */
const plateau = (t, from, to, rise = 0.4, fall = rise) => Math.min(smooth((t - from) / rise), smooth((to - t) / fall));

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** Something made the first time it is asked for, and kept. */
const once = (make) => { let made = null; return () => (made ??= make()); };

/** A picture painted on a canvas. */
function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return picture;
}

function parse(text, fallback) {
  if (!text) return fallback;
  try { return JSON.parse(text); } catch { console.warn(`[rhymestar] could not read ${String(text).slice(0, 60)}`); return fallback; }
}

/* ------------------------------------------------------------------ pictures */

/** The halo: brightest just round the star, gone a little way out. Tinted by its material. */
const haloPicture = once(() => paint(256, 256, (ctx, size) => {
  const mid = size / 2;
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.42, 'rgba(255,255,255,0.6)');
  g.addColorStop(0.68, 'rgba(255,255,255,0.2)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
}));

/** A sparkle as a child draws one: a bright dot with four rays. */
const glintPicture = once(() => paint(128, 128, (ctx, size) => {
  const mid = size / 2;
  const dot = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid * 0.35);
  dot.addColorStop(0, 'rgba(255,255,255,1)');
  dot.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = dot;
  ctx.fillRect(0, 0, size, size);
  for (const [w, h] of [[size, 6], [6, size]]) {
    const ray = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
    ray.addColorStop(0, 'rgba(255,255,255,0.95)');
    ray.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ray;
    ctx.fillRect(mid - w / 2, mid - h / 2, w, h);
  }
}));

/** A little five-pointed star in its own soft glow. */
const littleStarPicture = once(() => paint(128, 128, (ctx, size) => {
  const mid = size / 2;
  const glow = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  glow.addColorStop(0, 'rgba(255,236,150,0.75)');
  glow.addColorStop(0.5, 'rgba(255,214,100,0.22)');
  glow.addColorStop(1, 'rgba(255,214,100,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? 17 : 38, a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(mid + Math.cos(a) * r, mid + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#ffd94a';
  ctx.stroke();
  ctx.fillStyle = '#fff6c0';
  ctx.fill();
}));

/**
 * The light on the gold star, painted on a ball: cream where it faces the
 * light (up and to the left), yellow across the front, deep orange at the rim.
 */
const goldLight = once(() => paint(256, 256, (ctx, size) => {
  ctx.fillStyle = '#e06f0a';
  ctx.fillRect(0, 0, size, size);
  const g = ctx.createRadialGradient(size * 0.41, size * 0.35, 0, size * 0.5, size * 0.5, size * 0.5);
  g.addColorStop(0, '#fffbd0');
  g.addColorStop(0.2, '#ffec6e');
  g.addColorStop(0.55, '#ffcf2e');
  g.addColorStop(0.8, '#fba91c');
  g.addColorStop(1, '#e8780c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const shine = ctx.createRadialGradient(size * 0.3, size * 0.24, 0, size * 0.3, size * 0.24, size * 0.14);
  shine.addColorStop(0, 'rgba(255,255,255,0.85)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, size, size);
}));

/** The light in the diamond: white in front, ice blue round it, with sharp streaks so each cut face is its own shade. */
const iceLight = once(() => paint(256, 256, (ctx, size) => {
  const mid = size / 2;
  ctx.fillStyle = '#3f7fd8';
  ctx.fillRect(0, 0, size, size);
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.3, '#e6f5ff');
  g.addColorStop(0.6, '#a6d4ff');
  g.addColorStop(0.85, '#5c9cec');
  g.addColorStop(1, '#3f7fd8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const random = seeded(77);
  for (let i = 0; i < 16; i += 1) {
    const a = random() * TAU, r = (0.34 + random() * 0.6) * mid, wide = 0.12 + random() * 0.3, deep = 14 + random() * 44;
    ctx.fillStyle = ['rgba(255,255,255,0.8)', 'rgba(150,240,255,0.7)', 'rgba(255,180,230,0.55)', 'rgba(60,110,220,0.6)'][i % 4];
    ctx.beginPath();
    ctx.moveTo(mid + Math.cos(a) * r, mid + Math.sin(a) * r);
    ctx.lineTo(mid + Math.cos(a + wide) * (r + deep), mid + Math.sin(a + wide) * (r + deep));
    ctx.lineTo(mid + Math.cos(a - wide) * (r + deep), mid + Math.sin(a - wide) * (r + deep));
    ctx.fill();
  }
}));

/** An eye: big, dark and shiny, warm brown low down, with two white lights in it. */
const eyePicture = once(() => paint(128, 160, (ctx, w, h) => {
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, w * 0.44, h * 0.46, 0, 0, TAU);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#160a04');
  g.addColorStop(0.55, '#2b1407');
  g.addColorStop(1, '#8a4a1c');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(w * 0.36, h * 0.3, w * 0.17, 0, TAU); ctx.fill();
  ctx.globalAlpha = 0.92;
  ctx.beginPath(); ctx.arc(w * 0.66, h * 0.68, w * 0.075, 0, TAU); ctx.fill();
}));

/** A shut eye, asleep: a curve like a smile. Turned upside down it is a happy wink. */
const lidPicture = once(() => paint(128, 64, (ctx) => {
  ctx.lineCap = 'round';
  ctx.lineWidth = 13;
  ctx.strokeStyle = '#2b1407';
  ctx.beginPath(); ctx.moveTo(14, 16); ctx.quadraticCurveTo(64, 72, 114, 16); ctx.stroke();
}));

/** The mouth at rest: a smile. */
const smilePicture = once(() => paint(128, 64, (ctx) => {
  ctx.lineCap = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#6a2a0c';
  ctx.beginPath(); ctx.moveTo(12, 12); ctx.quadraticCurveTo(64, 76, 116, 12); ctx.stroke();
}));

/** The mouth open to sing: dark inside, a pink tongue, smiling at the corners. */
const mouthPicture = once(() => paint(128, 128, (ctx) => {
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(10, 30);
    ctx.quadraticCurveTo(64, 14, 118, 30);
    ctx.bezierCurveTo(116, 130, 12, 130, 10, 30);
    ctx.closePath();
  };
  ctx.save();
  shape();
  ctx.clip();
  const inside = ctx.createLinearGradient(0, 14, 0, 124);
  inside.addColorStop(0, '#5a1010');
  inside.addColorStop(1, '#8e2222');
  ctx.fillStyle = inside;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#ff8794';
  ctx.beginPath(); ctx.ellipse(64, 112, 36, 26, 0, 0, TAU); ctx.fill();
  ctx.restore();
  shape();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#6a2a0c';
  ctx.stroke();
}));

/** A rosy cheek. */
const cheekPicture = once(() => paint(64, 64, (ctx, size) => {
  const mid = size / 2;
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  g.addColorStop(0, 'rgba(255,96,116,0.85)');
  g.addColorStop(0.55, 'rgba(255,110,126,0.5)');
  g.addColorStop(1, 'rgba(255,120,136,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
}));

/** The "Z" of a sleeper, as a picture book draws it. */
const zedPicture = once(() => paint(128, 128, (ctx) => {
  ctx.font = 'bold 104px "Noto Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#2b3a8c';
  ctx.strokeText('Z', 64, 68);
  ctx.fillStyle = '#fffbe0';
  ctx.fillText('Z', 64, 68);
}));

/* -------------------------------------------------------------------- shapes */

/** How thick the star is at its middle, front to back, as a share of its width; and the diamond. */
const STAR_FRONT = 0.135;
const GEM_FRONT = 0.16;

/**
 * A plump five-pointed star, one metre across: its points and the dips
 * between them rounded off, and its front and back blown out like a cushion.
 */
const starGeometry = once(() => {
  const AROUND = 120, RINGS = 9, OUT = 0.5, IN = 0.285;
  const fifth = TAU / 5, S = Math.sin(fifth / 2), C = Math.cos(fifth / 2);
  // How far the edge is from the middle, going round: first as a star with straight edges…
  let edge = new Float32Array(AROUND);
  for (let i = 0; i < AROUND; i += 1) {
    let a = ((i / AROUND) * TAU) % fifth;
    if (a > fifth / 2) a = fifth - a;
    edge[i] = (OUT * IN * S) / (IN * S * Math.cos(a) + (OUT - IN * C) * Math.sin(a));
  }
  // …then smoothed, twice, which rounds the points and the dips.
  for (let pass = 0; pass < 2; pass += 1) {
    const next = new Float32Array(AROUND);
    for (let i = 0; i < AROUND; i += 1) {
      const at = (k) => edge[(i + k + AROUND) % AROUND];
      next[i] = (at(-2) + 2 * at(-1) + 3 * at(0) + 2 * at(1) + at(2)) / 9;
    }
    edge = next;
  }
  const most = Math.max(...edge);

  const places = [];
  const ring = (k, side) => {
    const t = Math.sin((k / RINGS) * (Math.PI / 2));
    const z = side * STAR_FRONT * Math.sqrt(Math.max(0, 1 - t * t));
    for (let i = 0; i < AROUND; i += 1) {
      const a = Math.PI / 2 + (i / AROUND) * TAU, r = (edge[i] / most) * OUT * t;
      places.push(Math.cos(a) * r, Math.sin(a) * r, z);
    }
  };
  // The front: its middle, then ring after ring out to the rim. The back: the same, sharing the rim.
  places.push(0, 0, STAR_FRONT);
  for (let k = 1; k <= RINGS; k += 1) ring(k, 1);
  const backMiddle = places.length / 3;
  places.push(0, 0, -STAR_FRONT);
  for (let k = 1; k < RINGS; k += 1) ring(k, -1);

  const index = [];
  const front = (k, i) => 1 + (k - 1) * AROUND + (i % AROUND);
  const back = (k, i) => (k === RINGS ? front(k, i) : backMiddle + 1 + (k - 1) * AROUND + (i % AROUND));
  for (let i = 0; i < AROUND; i += 1) {
    index.push(0, front(1, i), front(1, i + 1));
    index.push(backMiddle, back(1, i + 1), back(1, i));
    for (let k = 1; k < RINGS; k += 1) {
      index.push(front(k, i), front(k + 1, i), front(k + 1, i + 1), front(k, i), front(k + 1, i + 1), front(k, i + 1));
      index.push(back(k, i), back(k + 1, i + 1), back(k + 1, i), back(k, i), back(k, i + 1), back(k + 1, i + 1));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
});

/**
 * A diamond as a child draws one, one metre across: a flat top, sloping
 * shoulders, a long point below. Its front is a flat face (where the star's
 * face sits) with cut faces sloping away all round it; the back is the same.
 */
const gemGeometry = once(() => {
  const outline = [[0.3, 0.3], [-0.3, 0.3], [-0.5, 0.07], [0, -0.52], [0.5, 0.07]];
  const table = outline.map(([x, y]) => [x * 0.6, 0.02 + (y - 0.02) * 0.6]);
  const places = [];
  const face = (a, b, c, side) => (side > 0 ? places.push(...a, ...b, ...c) : places.push(...a, ...c, ...b));
  for (const side of [1, -1]) {
    const z = side * GEM_FRONT;
    const out = outline.map(([x, y]) => [x, y, 0]);
    const top = table.map(([x, y]) => [x, y, z]);
    for (let i = 1; i < 4; i += 1) face(top[0], top[i], top[i + 1], side);
    for (let i = 0; i < 5; i += 1) {
      const j = (i + 1) % 5;
      const mid = [(out[i][0] + out[j][0]) / 2, (out[i][1] + out[j][1]) / 2, z * 0.42];
      face(out[i], mid, top[i], side);
      face(mid, top[j], top[i], side);
      face(mid, out[j], top[j], side);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.computeVertexNormals();
  return geometry;
});

const cardGeometry = once(() => new THREE.PlaneGeometry(1, 1));

/** A flat painted piece of the face. */
function card(picture, wide, high) {
  const mesh = new THREE.Mesh(cardGeometry(), new THREE.MeshBasicMaterial({
    map: picture, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide,
  }));
  mesh.scale.set(wide, high, 1);
  mesh.userData.wide = wide;
  mesh.userData.high = high;
  return mesh;
}

function sprite(picture, more = {}) {
  return new THREE.Sprite(new THREE.SpriteMaterial({
    map: picture, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending, ...more,
  }));
}

/* ------------------------------------------------------------ the voice clock */

/**
 * How many seconds into its clip the voice is, if the voice is playing the
 * clip whose name has `clip` in it; otherwise null. Read off the sound that
 * `lesson-sync` plays the step's line with.
 */
function voiceSeconds(clip) {
  if (!clip) return null;
  const sound = document.querySelector('#voice')?.components?.sound;
  const audio = sound?.loaded ? sound.pool?.children?.[0] : null;
  if (!audio?.isPlaying || !audio.context || !String(sound.data?.src ?? '').includes(clip)) return null;
  const t = (audio._progress ?? 0) + Math.max(0, audio.context.currentTime - (audio._startedAt ?? 0)) * (audio.playbackRate ?? 1);
  return Number.isFinite(t) ? t : null;
}

/** An eye shuts and opens, now and then: 1 is shut. Never at the very start of a step. */
function blinking(s) {
  const one = (x) => (x < 0.17 ? Math.sin((x / 0.17) * Math.PI) : 0);
  return Math.max(one((s + 1.4) % 3.9), one((s + 3.1) % 6.7));
}

/** How long the turn into a diamond (or back) takes, in seconds. */
const TURN = 0.9;
/** A trail spark lives this long. */
const SPARK_LIFE = 1.8;
const SPARKS = 64;
/** The sparkles go back on the wind a little faster than the clouds do: a longer tail. */
const STREAM = 1.25;

AFRAME.registerComponent('twinklestar', {
  schema: {
    /** Where it is and how big (metres across), at which second: [[t, x, y, z, size], …]. It eases from each to the next and rests there. */
    path: { type: 'string', default: '[[0,0,3,-6,1]]' },
    /** The sung notes: [[from, to, how wide the mouth opens (0–1), which line], …], in seconds. */
    sing: { type: 'string', default: '' },
    /** The music it sways to: from this second to that one (−1: none). */
    musicFrom: { type: 'number', default: -1 },
    musicTo: { type: 'number', default: -1 },
    /** A part of the name of this step's voice clip, to keep time by the voice itself. */
    voice: { type: 'string', default: '' },
    /** Small parts it plays: [{ t, do, for, much }, …]. `do` is twirl, wave, wink, hop, tilt, yawn, sleep or shine. */
    acts: { type: 'string', default: '' },
    /** When it is the diamond: [[from, to], …] (from −1: from the start of the step). */
    gem: { type: 'string', default: '' },
    /** How hard it twinkles, 0 to 1. */
    twinkle: { type: 'number', default: 0.7 },
    /** The halo is drawn no nearer than this (the lesson's own z): behind the words, so that it never washes over them. */
    haloZ: { type: 'number', default: 0 },
  },

  init() {
    const d = this.data;
    this.path = parse(d.path, [[0, 0, 3, -6, 1]]);
    this.sing = parse(d.sing, []);
    this.acts = parse(d.acts, []);
    // The turns: [second, into the diamond?], in order.
    this.turns = [];
    for (const [from, to] of parse(d.gem, [])) {
      this.turns.push([from, true]);
      if (to !== undefined && to !== null) this.turns.push([to, false]);
    }
    // The lines of the song: which notes are in each, and when it starts and ends.
    this.lines = [];
    for (const note of this.sing) {
      const line = (this.lines[note[3] ?? 0] ??= { notes: [], from: note[0], to: note[1] });
      line.notes.push(note);
      line.to = Math.max(line.to, note[1]);
    }
    this.lines = this.lines.filter(Boolean);
    // A line's little stars stay lit a moment after it, but make way for the next line's.
    this.lines.forEach((line, i) => { line.until = Math.min(line.to + 1.6, (this.lines[i + 1]?.from ?? Infinity) - 0.3); });
    this.lag = 0;
    this.heard = false;
    this.was = 0;

    // `holder` stays where the lesson is; `root` is where the star is.
    const holder = new THREE.Group();
    const root = new THREE.Group();
    this.root = root;
    holder.add(root);

    // What leans and hops (`swing`), and inside it what turns round (`turner`): the body, the diamond and the face.
    this.swing = new THREE.Group();
    this.turner = new THREE.Group();
    root.add(this.swing);
    this.swing.add(this.turner);

    this.body = new THREE.Mesh(starGeometry(), new THREE.MeshMatcapMaterial({ matcap: goldLight(), toneMapped: false, fog: false }));
    this.diamond = new THREE.Mesh(gemGeometry(), new THREE.MeshMatcapMaterial({ matcap: iceLight(), toneMapped: false, fog: false, flatShading: true }));
    this.diamond.visible = false;
    this.turner.add(this.body, this.diamond);

    // The face. Sizes are shares of the star's width.
    const face = new THREE.Group();
    this.face = face;
    this.eyes = [-1, 1].map((side) => {
      const eye = card(eyePicture(), 0.125, 0.156);
      eye.position.set(side * 0.105, 0.05, 0);
      const lid = card(lidPicture(), 0.14, 0.07);
      lid.position.set(side * 0.105, 0.035, 0.001);
      lid.visible = false;
      const cheek = card(cheekPicture(), 0.115, 0.095);
      cheek.position.set(side * 0.2, -0.045, -0.001);
      face.add(eye, lid, cheek);
      return { eye, lid };
    });
    this.smile = card(smilePicture(), 0.15, 0.075);
    this.smile.position.set(0, -0.085, 0);
    this.mouth = card(mouthPicture(), 0.17, 0.165);
    this.mouth.visible = false;
    face.add(this.smile, this.mouth);
    this.turner.add(face);

    // The halo, behind it; and sparkles that wink round its upper half, each at its own beat.
    this.halo = sprite(haloPicture());
    holder.add(this.halo);
    const random = seeded(31);
    this.glints = [];
    for (let i = 0; i < 9; i += 1) {
      const glint = sprite(glintPicture());
      const a = (-25 + ((i + random() * 0.8) / 9) * 230) * DEG, r = 0.56 + random() * 0.3;
      glint.userData = { at: new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.12), beat: 1.6 + random() * 2.2, phase: random() * 6.3, size: 0.1 + random() * 0.12 };
      root.add(glint);
      this.glints.push(glint);
    }

    // A little star for each sung note of a line, in an arch over its head: they light one by one.
    const most = Math.max(0, ...this.lines.map((line) => line.notes.length));
    this.notes = [];
    for (let i = 0; i < most; i += 1) {
      const note = sprite(littleStarPicture(), { blending: THREE.NormalBlending });
      note.visible = false;
      root.add(note);
      this.notes.push(note);
    }

    // The trail: gold sparks left along the way it has come.
    const trail = new THREE.BufferGeometry();
    trail.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
    trail.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
    this.trail = new THREE.Points(trail, new THREE.PointsMaterial({
      map: glintPicture(), size: 0.34, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    }));
    this.trail.frustumCulled = false;
    this.sparks = Array.from({ length: SPARKS }, () => ({
      off: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5), fly: new THREE.Vector3(random() - 0.5, random() * 0.4, random() - 0.5), wink: random() * 6.3,
    }));
    holder.add(this.trail);

    // "Z z z", when it sleeps.
    this.zeds = this.acts.some((act) => act.do === 'sleep')
      ? [0, 1, 2].map(() => { const z = sprite(zedPicture(), { blending: THREE.NormalBlending }); z.visible = false; root.add(z); return z; })
      : [];

    // Its own light, a little: the roof and the words near it go gold as it comes close.
    this.light = new THREE.PointLight(0xffd27a, 0, 7, 2);
    this.light.position.set(0, 0, 0.5);
    root.add(this.light);

    holder.traverse((o) => { o.userData.castShadow = false; o.castShadow = false; });
    this.el.setObject3D('mesh', holder);
    this.holder = holder;
    this.here = { x: 0, y: 0, z: 0, size: 1 };
    this.there = { x: 0, y: 0, z: 0, size: 1 };
    this.eye = new THREE.Vector3();
    this.gemGlow = 0;
    this.gold = new THREE.Color('#ffd98a');
    this.ice = new THREE.Color('#cfeaff');
  },

  /** Where the star is at second `t`, and how big, written into `out`. */
  placeAt(t, out) {
    const { path } = this;
    let i = 0;
    while (i + 1 < path.length && t >= path[i + 1][0]) i += 1;
    const a = path[i], b = path[i + 1] ?? a;
    const k = b === a ? 0 : smooth((t - a[0]) / Math.max(0.01, b[0] - a[0]));
    out.x = a[1] + (b[1] - a[1]) * k;
    out.y = a[2] + (b[2] - a[2]) * k;
    out.z = a[3] + (b[3] - a[3]) * k;
    out.size = a[4] + (b[4] - a[4]) * k;
    return out;
  },

  /** The second of the song: the step's clock, put right by the voice's own where that can be heard. */
  songSeconds(s) {
    if (s < this.was - 0.05) { this.lag = 0; this.heard = false; }
    this.was = s;
    const heard = voiceSeconds(this.data.voice);
    if (heard !== null) {
      const lag = s - heard;
      if (lag > -0.05 && lag < 6) {
        this.lag = this.heard ? this.lag + (Math.max(0, lag) - this.lag) * 0.1 : Math.max(0, lag);
        this.heard = true;
      }
    }
    return s - this.lag;
  },

  tick() {
    if (!showing(this.el)) return;
    const d = this.data;
    const s = stepSeconds();
    const v = this.songSeconds(s);
    // The ride: `f` is its clock, which never starts again (for all that the star does all the time), and
    // `fly` how far up in the sky the child is (0 on the roof, 1 flying).
    const ride = skyRide();
    const f = ride.time, fly = ride.sky;

    // Where it is, and how big.
    const here = this.placeAt(s, this.here);
    const size = here.size;

    // Is it the star or the diamond, and is it turning from one into the other?
    let isGem = false, spin = 0, flash = 0;
    for (const [t, toGem] of this.turns) {
      if (t < 0) { isGem = toGem; continue; }
      const u = (s - t) / TURN;
      if (u <= 0) break;
      const a = TAU * smooth(u);
      // It changes as it comes edge-on, where nobody can see the change.
      if (a >= Math.PI / 2) isGem = toGem;
      if (u < 1) { spin = a; flash = Math.exp(-(((a - Math.PI / 2) / 0.8) ** 2)); }
    }

    // The song: the mouth, and the flare of light each note sets off.
    let open = 0, flare = 0;
    for (const [from, to, much] of this.sing) {
      if (v < from) break;
      if (v < to) open = Math.max(open, much * Math.min(smooth((v - from) / 0.1 + 0.15), smooth((to - v) / 0.14)));
      flare = Math.max(flare, Math.exp(-(v - from) / 0.5));
    }
    if (open > 0.3) open *= 0.93 + 0.07 * Math.sin(v * 9);
    const music = d.musicFrom < 0 ? 0 : plateau(v, d.musicFrom, d.musicTo, 0.9, 1.4);
    const bar = ((v - d.musicFrom) / 3) * TAU;

    // The small parts.
    let lean = 0, lift = 0, stretch = 0, wink = 0, yawn = 0, asleep = 0, shine = 0;
    for (const act of this.acts) {
      const long = act.for ?? 1, u = (s - act.t) / long;
      if (act.do === 'twirl') spin += TAU * smooth(u);
      else if (act.do === 'wave') lean += (act.much ?? 0.26) * Math.sin(TAU * 1.3 * (s - act.t)) * bell(u);
      else if (act.do === 'tilt') lean += (act.much ?? 0.2) * plateau(s, act.t, act.t + long, 0.7);
      else if (act.do === 'wink') wink = Math.max(wink, plateau(s, act.t, act.t + long, 0.09));
      else if (act.do === 'yawn') yawn = Math.max(yawn, bell(u));
      else if (act.do === 'sleep') asleep = Math.max(asleep, smooth((s - act.t) / 1.4));
      else if (act.do === 'shine') shine = Math.max(shine, plateau(s, act.t, act.t + long, 0.5));
      else if (act.do === 'hop' && u > 0 && u < 1) {
        const up = Math.abs(Math.sin(Math.PI * (act.n ?? 2) * u));
        lift += (act.much ?? 0.2) * up;
        stretch += 0.07 * (up - 0.35);
      }
    }

    // The twinkle: two slow waves and one quick one, so it never looks like a pulse; and the song's own flares.
    const tw = d.twinkle * (0.5 * Math.sin(f * 2.1) + 0.3 * Math.sin(f * 5.3 + 1.3) + 0.2 * Math.sin(f * 11.7 + 0.4));
    const bright = flare * (0.55 + 0.45 * shine) + 0.6 * shine + flash;
    const awake = 1 - asleep;

    // It rides the music: side to side once a bar, up and down twice; and floats a little always. Flying
    // beside the child it rides the air too: up and down, a little on and back, leaning into the way it goes.
    const sway = Math.sin(bar) * music;
    const air = fly * (1 - 0.5 * asleep);
    this.root.position.set(
      here.x + size * (0.07 * sway + 0.022 * air * Math.sin(f * 0.83 + 0.7)),
      here.y + size * (lift + 0.035 * Math.sin(bar * 2) * music + 0.018 * Math.sin(f * 1.1) + 0.045 * air * Math.sin(f * 1.45) + 0.02 * yawn),
      here.z + size * 0.03 * air * Math.sin(f * 0.61 + 2),
    );
    this.swing.rotation.set(
      -0.22 * yawn + 0.05 * asleep, 0,
      lean - 0.1 * sway + 0.03 * Math.sin(f * 0.8) + air * (-0.05 + 0.035 * Math.sin(f * 1.45 + 1.1)) + 0.14 * asleep * Math.sin(s * 0.9),
    );
    const puff = 1 + 0.03 * tw * awake + 0.04 * flare;
    this.swing.scale.set(size * puff * (1 - stretch * 0.6), size * puff * (1 + stretch + 0.05 * yawn), size * puff);
    // It turns a little from side to side; the diamond more and quicker, so that its cut faces catch the light in turn.
    this.turner.rotation.y = spin + (isGem ? 0.24 * Math.sin(s * 2.1) : 0.16 * Math.sin(f * 0.7) * awake);

    this.body.visible = !isGem;
    this.diamond.visible = isGem;
    this.body.material.color.setScalar(1 + 0.05 * tw + 0.1 * Math.min(1, bright) - 0.12 * asleep);
    this.diamond.material.color.setScalar(1 + 0.12 * Math.min(1, bright));
    this.face.position.set(0, isGem ? 0.03 : 0, (isGem ? GEM_FRONT : STAR_FRONT) + 0.008);
    this.face.scale.setScalar(isGem ? 0.9 : 1.16);

    // The face. Eyes: open, blinking, one shut in a wink, both shut in a yawn or in sleep.
    const blink = blinking(f);
    const shut = Math.max(asleep, yawn > 0.25 ? 1 : 0);
    this.eyes.forEach(({ eye, lid }, i) => {
      const winking = i === 1 && wink > 0.5;
      const closed = shut > 0.8 || winking;
      eye.visible = !closed;
      lid.visible = closed;
      lid.rotation.z = winking ? Math.PI : 0;
      eye.scale.y = eye.userData.high * Math.max(0.08, 1 - 0.92 * Math.max(blink * awake, shut));
    });
    // The mouth: a smile at rest; open to sing, wider the longer the note; a tall round yawn.
    const gape = Math.max(open, yawn * 1.25);
    this.mouth.visible = gape > 0.07;
    this.smile.visible = !this.mouth.visible;
    this.smile.scale.x = this.smile.userData.wide * (1 - 0.3 * asleep + 0.12 * wink);
    if (this.mouth.visible) {
      const high = this.mouth.userData.high * gape;
      this.mouth.scale.set(this.mouth.userData.wide * (0.62 + 0.38 * Math.min(1, open)) * (1 - 0.3 * yawn), high, 1);
      this.mouth.position.set(0, -0.05 - high / 2, 0);
    }

    // The halo is put on the line from the child's eye through the star, far enough back to be behind the words.
    const camera = this.el.sceneEl.camera;
    const glow = (1.75 + 0.2 * tw * awake + 0.45 * Math.min(1.2, bright)) * (1 - 0.15 * asleep);
    let back = 1.06;
    if (camera) {
      this.holder.worldToLocal(camera.getWorldPosition(this.eye));
      const near = this.eye.z - this.root.position.z;
      if (d.haloZ < 0 && near > 0.5) back = Math.max(back, (this.eye.z - d.haloZ) / near);
      this.halo.position.copy(this.root.position).sub(this.eye).multiplyScalar(back).add(this.eye);
    } else this.halo.position.copy(this.root.position);
    this.halo.scale.setScalar(size * glow * back);
    this.halo.material.opacity = (0.62 + 0.14 * tw + 0.3 * Math.min(1, bright)) * (1 - 0.4 * asleep);
    this.halo.material.color.copy(isGem ? this.ice : this.gold);

    for (const glint of this.glints) {
      const { at, beat, phase, size: g } = glint.userData;
      const on = Math.max(0, Math.sin(f * beat + phase));
      const much = isGem ? 1 : 0;
      glint.position.copy(at).multiplyScalar(size * (1 - 0.22 * much));
      glint.scale.setScalar(size * g * (0.4 + 1.2 * on) * (1 + 0.9 * much + 0.9 * Math.min(1, bright)));
      glint.material.opacity = (0.25 + 0.75 * on) * Math.min(1, d.twinkle + much + bright) * (1 - 0.7 * asleep);
      glint.material.rotation = f * 0.6 + phase;
    }

    // The little stars of the line being sung: each lights as its note begins, and all go out after the line.
    const line = this.lines.find((one) => v >= one.from - 0.3 && v < one.until);
    this.notes.forEach((note, i) => {
      const sung = line?.notes[i];
      note.visible = Boolean(sung);
      if (!sung) return;
      const n = line.notes.length;
      const a = (192 - (i / Math.max(1, n - 1)) * 204) * DEG;
      note.position.set(Math.cos(a) * 0.7 * size, Math.sin(a) * 0.59 * size, 0.05);
      const lit = smooth((v - sung[0]) / 0.14), pop = v >= sung[0] ? Math.exp(-(v - sung[0]) / 0.3) : 0;
      const there = plateau(v, line.from - 0.3, line.until, 0.3, 0.5);
      note.material.opacity = (0.16 + 0.84 * lit) * there;
      note.scale.setScalar(size * (0.085 + 0.045 * lit + 0.07 * pop));
      note.material.rotation = 0.25 * Math.sin(v * 2 + i);
    });

    // The trail: a spark is left wherever the star goes THROUGH THE AIR, and the air takes it. Flying beside the
    // child, the air goes back past them both (`ride.wind`), so the sparks stream away behind the star all the
    // time; rising, they are left below it; on the roof, where the air is still, only when the star itself flies.
    // The sparks keep the ride's clock, so the stream is not cut when a step changes; a spark from before this
    // step was left where the star then was, which is where this step's path begins.
    const { wind } = ride;
    const place = this.trail.geometry.getAttribute('position'), tint = this.trail.geometry.getAttribute('color');
    for (let i = 0; i < SPARKS; i += 1) {
      const spark = this.sparks[i];
      const age = (((f - (i / SPARKS) * SPARK_LIFE) % SPARK_LIFE) + SPARK_LIFE) % SPARK_LIFE;
      const born = s - age;
      const was = this.placeAt(born, this.there);
      const x = was.x, y = was.y, z = was.z, big = was.size;
      const next = this.placeAt(born + 0.06, this.there);
      const speed = Math.hypot((next.x - x) / 0.06 - wind.x, (next.y - y) / 0.06 - wind.y, (next.z - z) / 0.06 - wind.z);
      const lit = clamp01((speed - 0.25) / 0.9) * (1 - age / SPARK_LIFE) ** 1.5 * (0.5 + 0.5 * Math.sin(age * 15 + spark.wink)) * (1 - 0.5 * asleep);
      place.setXYZ(
        i,
        x + spark.off.x * big * 0.42 + (spark.fly.x * 0.4 + wind.x * STREAM) * age,
        y + spark.off.y * big * 0.42 - 0.1 * age - 0.12 * age * age + (spark.fly.y * 0.6 + wind.y) * age,
        z - 0.2 * big + spark.off.z * 0.3 + (spark.fly.z * 0.3 + wind.z * STREAM) * age,
      );
      tint.setXYZ(i, lit, lit * 0.76, lit * 0.3);
    }
    place.needsUpdate = true;
    tint.needsUpdate = true;
    this.trail.material.size = 0.2 + 0.1 * size;

    // Asleep: "Z z z" floats up from it, one after another.
    this.zeds.forEach((z, i) => {
      z.visible = asleep > 0.5;
      if (!z.visible) return;
      const k = (((s / 3.2) + i / 3) % 1 + 1) % 1;
      z.position.set(size * (0.34 + 0.3 * k + 0.05 * Math.sin(k * 9 + i)), size * (0.34 + 0.75 * k), 0.1);
      z.scale.setScalar(size * (0.16 + 0.2 * k));
      z.material.opacity = Math.min(1, k * 6) * (1 - k) ** 0.8 * smooth((asleep - 0.5) * 2);
    });

    this.light.color.copy(isGem ? this.ice : this.gold);
    this.light.intensity = (1.2 + 0.5 * tw + 0.8 * Math.min(1, bright)) * Math.min(1.4, size) * (1 - 0.5 * asleep);

    // And it tells the ride where it is and how bright: the clouds near it go gold (pale blue by the diamond).
    this.gemGlow += ((isGem ? 1 : 0) - this.gemGlow) * 0.08;
    ride.star.copy(this.root.position);
    ride.glow = (0.8 + 0.2 * tw + 0.5 * Math.min(1, bright)) * (1 - 0.45 * asleep);
    ride.gem = this.gemGlow;
  },

  remove() {
    this.el.removeObject3D('mesh');
    this.holder.traverse((o) => { if (o.material) o.material.dispose(); });
    this.trail.geometry.dispose();
  },
});

/* --------------------------------------------------------------- the world */

const PLANETS = 'assets/planets';
const textures = new Map();
function texture(name) {
  if (!textures.has(name)) {
    const t = new THREE.TextureLoader().load(`${PLANETS}/${name}`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    textures.set(name, t);
  }
  return textures.get(name);
}

AFRAME.registerComponent('littleworld', {
  schema: {
    radius: { type: 'number', default: 0.6 },
    /** Seconds for one whole turn. */
    turn: { type: 'number', default: 24 },
    /** Seconds into the step before it grows in; and when it goes again (−1: it stays). */
    wait: { type: 'number', default: 0 },
    until: { type: 'number', default: -1 },
  },

  init() {
    const { radius } = this.data;
    const root = new THREE.Group();
    this.root = root;
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 48, 32),
      new THREE.MeshStandardMaterial({ map: texture('earth.webp'), roughness: 0.85, metalness: 0, emissive: '#1d3a66', emissiveIntensity: 0.35 }),
    );
    this.clouds = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.015, 48, 32),
      new THREE.MeshStandardMaterial({ alphaMap: texture('earth-clouds.webp'), color: 0xffffff, transparent: true, depthWrite: false, roughness: 1 }),
    );
    // A blue rim of air, and a lamp of its own so it reads against the night.
    this.air = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloPicture(), color: '#7fb6ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4 }));
    this.air.scale.set(radius * 2.9, radius * 2.9, 1);
    this.lamp = new THREE.PointLight(0xdde8ff, 2.2, radius * 6, 2);
    this.lamp.position.set(-radius * 1.6, radius * 1.4, radius * 2.2);
    root.add(this.air, this.ball, this.clouds, this.lamp);
    root.rotation.z = 0.41; // the Earth's tilt
    root.traverse((o) => { o.userData.castShadow = false; o.castShadow = false; });
    this.el.setObject3D('mesh', root);
  },

  tick() {
    if (!showing(this.el)) return;
    const s = stepSeconds();
    const { wait, until, turn } = this.data;
    const grow = until < 0 ? smooth((s - wait) / 1.2) : plateau(s, wait, until, 1.2, 0.9);
    this.root.visible = grow > 0.002;
    this.root.scale.setScalar(Math.max(0.001, grow));
    const spin = (s / turn) * TAU;
    this.ball.rotation.y = spin + 1.4; // India towards the child at the start
    this.clouds.rotation.y = spin * 1.15 + 1.4;
  },

  remove() {
    this.el.removeObject3D('mesh');
    for (const m of [this.ball, this.clouds]) { m.geometry.dispose(); m.material.dispose(); }
    this.air.material.dispose();
  },
});

/* --------------------------------------------------------------- the night */

/** A direction from the middle of the lesson, from degrees up and degrees round (0 is straight ahead, −z). */
function direction(up, round, out = new THREE.Vector3()) {
  return out.set(Math.sin(round * DEG) * Math.cos(up * DEG), Math.sin(up * DEG), -Math.cos(round * DEG) * Math.cos(up * DEG));
}

/** A soft heap of cloud, flat underneath. Tinted by its material. */
function cloudPicture(seed) {
  return paint(512, 256, (ctx, w, h) => {
    const random = seeded(seed);
    for (let i = 0; i < 26; i += 1) {
      // More and bigger puffs in the middle: a heap, not a bar.
      const along = (random() + random() + random()) / 3;
      const x = w * (0.1 + 0.8 * along);
      const tall = 1 - Math.abs(along - 0.5) * 1.7;
      const r = 26 + random() * 34 + 30 * Math.max(0, tall);
      const y = h * 0.74 - random() * 70 * Math.max(0.15, tall);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.62)');
      g.addColorStop(0.6, 'rgba(255,255,255,0.26)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // The underside fades off: nothing ends in a hard line.
    ctx.globalCompositeOperation = 'destination-out';
    const under = ctx.createLinearGradient(0, h * 0.66, 0, h);
    under.addColorStop(0, 'rgba(0,0,0,0)');
    under.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = under;
    ctx.fillRect(0, h * 0.66, w, h * 0.34);
  });
}

/** The moon, big and friendly: a cream face asleep, with a small smile and rosy cheeks, in a soft ring of light. */
const moonPicture = once(() => paint(512, 512, (ctx, size) => {
  const mid = size / 2, R = 128;
  const halo = ctx.createRadialGradient(mid, mid, R * 0.9, mid, mid, mid);
  halo.addColorStop(0, 'rgba(236,240,255,0.55)');
  halo.addColorStop(0.25, 'rgba(206,222,255,0.2)');
  halo.addColorStop(1, 'rgba(180,204,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath(); ctx.arc(mid, mid, R, 0, TAU); ctx.clip();
  const face = ctx.createRadialGradient(mid - 30, mid - 34, 12, mid, mid, R);
  face.addColorStop(0, '#fffdf0');
  face.addColorStop(0.75, '#f6efd2');
  face.addColorStop(1, '#ddd6b8');
  ctx.fillStyle = face;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(170,165,140,0.22)';
  for (const [x, y, r] of [[-62, -70, 22], [48, -84, 15], [84, -18, 18], [-86, 34, 14], [56, 78, 20], [-30, 92, 12]]) {
    ctx.beginPath(); ctx.arc(mid + x, mid + y, r, 0, TAU); ctx.fill();
  }
  for (const side of [-1, 1]) {
    const cheek = ctx.createRadialGradient(mid + side * 62, mid + 26, 0, mid + side * 62, mid + 26, 24);
    cheek.addColorStop(0, 'rgba(255,130,140,0.5)');
    cheek.addColorStop(1, 'rgba(255,130,140,0)');
    ctx.fillStyle = cheek;
    ctx.fillRect(mid + side * 62 - 24, mid + 2, 48, 48);
  }
  ctx.restore();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(96,84,70,0.85)';
  ctx.lineWidth = 7;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(mid + side * 44 - 20, mid - 10); ctx.quadraticCurveTo(mid + side * 44, mid + 12, mid + side * 44 + 20, mid - 10); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(mid - 22, mid + 36); ctx.quadraticCurveTo(mid, mid + 58, mid + 22, mid + 36); ctx.stroke();
}));

/**
 * The soft night round the star. One of these is shown through the whole
 * lesson. Nothing in it is ever in front of the words: the little stars keep
 * clear of the star and of the words. Its low clouds are the ones seen from
 * the roof, behind the village: they sink as the child rises, and are gone in
 * the layer of cloud on the way up. Above it the clouds are the ride's
 * (skyride.js).
 */
AFRAME.registerComponent('starnight', {
  schema: {
    /** Where the moon hangs, in degrees up and round: the same place as the sky's own small moon, which it covers. */
    moonUp: { type: 'number', default: 30 },
    moonRound: { type: 'number', default: 16 },
    /** How wide the moon's face is, in degrees. */
    moon: { type: 'number', default: 7 },
    clouds: { type: 'number', default: 9 },
    /** How fast the clouds drift, in degrees a second. */
    drift: { type: 'number', default: 0.2 },
    stars: { type: 'number', default: 16 },
    /** Where the big star sings (degrees up and round): the little stars keep this many degrees away from it. */
    clearUp: { type: 'number', default: 30 },
    clearRound: { type: 'number', default: -5 },
    clear: { type: 'number', default: 20 },
    /** Where the words hang: below `wordsUp` degrees up, from `wordsFrom` to `wordsTo` degrees round. No little star there. */
    wordsUp: { type: 'number', default: 20 },
    wordsFrom: { type: 'number', default: -27 },
    wordsTo: { type: 'number', default: 27 },
    /** When the music plays in each step, and how strongly the little stars glow to it: { "2": [from, to, much], … }. */
    music: { type: 'string', default: '' },
  },

  init() {
    const d = this.data;
    const group = new THREE.Group();
    this.group = group;
    this.music = parse(d.music, {});
    const random = seeded(58);

    // The moon.
    const FAR = 250;
    this.moon = sprite(moonPicture(), { blending: THREE.NormalBlending });
    direction(d.moonUp, d.moonRound, this.moon.position).multiplyScalar(FAR);
    this.moon.scale.setScalar(2 * FAR * Math.tan((d.moon / 2) * DEG) * 2);
    group.add(this.moon);

    // The clouds: low heaps round the horizon, lit pale blue by the moon.
    this.cloudPictures = [cloudPicture(5), cloudPicture(9), cloudPicture(14)];
    this.clouds = [];
    for (let i = 0; i < d.clouds; i += 1) {
      const cloud = sprite(this.cloudPictures[i % 3], { blending: THREE.NormalBlending, color: i % 2 ? '#aab9ee' : '#c3cdf6' });
      const wide = 20 + random() * 9; // degrees
      cloud.userData = { round: -128 + ((i + random() * 0.6) / d.clouds) * 256, wide, up: 3.2 + random() * 3, far: 150 + random() * 40, see: 0.5 + random() * 0.22 };
      group.add(cloud);
      this.clouds.push(cloud);
    }

    // The little stars that glow in time: over the part of the sky in front of the child.
    this.stars = [];
    const keepOff = direction(d.clearUp, d.clearRound), moonAt = direction(d.moonUp, d.moonRound), at = new THREE.Vector3();
    for (let i = 0, tries = 0; i < d.stars && tries < 400; tries += 1) {
      const up = 15 + random() * 40, round = -78 + random() * 156;
      direction(up, round, at);
      // Not behind the big star, the moon or the words, and not on top of one another.
      if (at.angleTo(keepOff) < d.clear * DEG || at.angleTo(moonAt) < 9 * DEG || (up < d.wordsUp && round > d.wordsFrom && round < d.wordsTo)) continue;
      if (this.stars.some((other) => other.position.angleTo(at) < 11 * DEG)) continue;
      const star = sprite(littleStarPicture());
      star.position.copy(at).multiplyScalar(60);
      star.userData = { size: 1.7 + random() * 1.5, beat: [0.9 + random() * 1.3, random() * 6.3], group: i % 2 };
      group.add(star);
      this.stars.push(star);
      i += 1;
    }

    // All of it is drawn straight after the sky and before the layer of cloud the child rises through (the ride's
    // mist, skyride.js), which so goes over the moon and these stars as it should.
    group.traverse((o) => { o.userData.castShadow = false; o.castShadow = false; o.frustumCulled = false; if (!o.isGroup) o.renderOrder = -7.5; });
    this.el.setObject3D('mesh', group);
  },

  tick() {
    if (!showing(this.el)) return;
    const d = this.data;
    const s = stepSeconds();
    // The ride's clock never starts again: what drifts and glows by it does not jump when a step changes.
    const ride = skyRide();
    const t = ride.time;

    this.moon.material.rotation = 0.05 * Math.sin(t * 0.35);

    // The low clouds are seen from the roof. They sink as the child rises, and are gone by the time the mist is thick.
    const low = 1 - smooth((ride.high - 2.5) / 3);
    for (const cloud of this.clouds) {
      cloud.visible = low > 0.004;
      if (!cloud.visible) continue;
      const c = cloud.userData;
      const round = ((((c.round + t * d.drift) + 130) % 260) + 260) % 260 - 130;
      const far = c.far, wide = 2 * far * Math.tan((c.wide / 2) * DEG);
      direction(0, round, cloud.position).multiplyScalar(far);
      // It sits low, behind the village, its top eight to eleven degrees up: over the roof's wall for a seated child.
      cloud.position.y = far * Math.tan(c.up * DEG) + wide * 0.04 - ride.high * 2;
      cloud.scale.set(wide, wide * 0.42, 1);
      cloud.material.opacity = c.see * smooth((130 - Math.abs(round)) / 14) * low;
    }

    // The little stars: with the music, half of them glow on one slow beat and half on the next; without it, each at its own.
    const [from, to, much] = this.music[stepNumber()] ?? [-1, -1, 0];
    const music = from < 0 ? 0 : plateau(s, from, to, 0.9, 1.4) * (much ?? 1);
    for (const star of this.stars) {
      const { size, beat, group } = star.userData;
      const own = 0.5 + 0.5 * Math.sin(t * beat[0] + beat[1]);
      const timed = Math.max(0, Math.cos((((s - from) / 1.5) - group / 2) * TAU)) ** 2;
      const glow = (0.3 + 0.3 * own) * (1 - 0.6 * music) + music * (0.25 + 0.75 * timed);
      star.material.opacity = 0.35 + 0.65 * glow;
      star.scale.setScalar(size * (0.7 + 0.6 * glow));
      star.material.rotation = 0.3 * Math.sin(t * 0.5 + beat[1]);
    }
  },

  remove() {
    this.el.removeObject3D('mesh');
    this.group.traverse((o) => { if (o.material) o.material.dispose(); });
    for (const picture of this.cloudPictures) picture.dispose();
  },
});
