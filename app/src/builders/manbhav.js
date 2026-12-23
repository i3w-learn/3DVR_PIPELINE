/**
 * The feelings lesson as a little play with one player (tools/build/feelings.js).
 *
 *   manbhav   a plain page that takes the soft tint of each feeling, one low
 *             round stand with a pale round of light behind it, and ONE GIRL,
 *             big, whose face is the lesson: six feelings, each because of
 *             something that happens as the voice says it
 *
 *   1 hello      she walks in and waves; at "feelings" six small faces peep up
 *   2 happy      a gift floats down into her hands; a huge smile, a hug, a jump
 *   3 sad        the scoop slides off her cone and plops; one tear
 *   4 angry      a ball knocks her tower down; brows down, arms crossed, a stamp
 *   5 scared     a small dark cloud, one soft zigzag; she hugs her teddy tight
 *   6 surprised  the lid flies open and a bunny springs up; a big round "o"
 *   7 sleepy     night clothes, a moon and three stars; a yawn, a rubbed eye
 *   8 ask        an open hand to the child; six face cards, each lights as it
 *                is named and her own face shows it
 *
 * Her face is DRAWN, by one painter (`drawFace`), from a list of numbers: how
 * open the eyes are, how the brows tilt, the corners and the lips of the mouth,
 * the blush, the tear. A feeling is a set of such numbers (FACE), so her face
 * can go smoothly from any feeling to any other, and the six cards are the very
 * same faces. The drawing lies on the front of her round head.
 *
 * Every act goes by the second its word is said (`cues`), and the four
 * languages say it at different seconds: there is a row for each. The solid
 * names (HAPPY खुश …) are the lesson's own objects; this brings each one in at
 * its word (`words`).
 *
 * Everything is a sum of the step's own clock (lesson-seconds.js), so every
 * headset sees the same and the teacher's Pause holds it. The one exception is
 * the first third of a second of a step, which melts from however she stood.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (k, a, b) => (k < a ? a : k > b ? b : k);
const smooth = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, eased over `soft` seconds at each end. */
const during = (t, from, to, soft = 0.3) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
/** Up and down again, once. */
const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((PI * (t - from)) / (to - from)));
/** Pops up: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.4) => { const u = clamp((t - at) / long, 0, 1); return u <= 0 ? 0 : smooth(u) * (1 + 0.2 * Math.sin(PI * u)); };
const once = (make) => { let made = null; return () => (made ??= make()); };

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };
/** One mesh of plain colours, lit by the land's lamps. */
function solid(parts, { shadow = true, own = false } = {}) {
  const mesh = quiet(new THREE.Mesh(mergeParts(parts), own ? flatMaterial().clone() : flatMaterial()));
  mesh.userData.castShadow = shadow;
  return mesh;
}
const ball = (r, matrix, color, shade, w = 18, h = 12) => ({ geometry: new THREE.SphereGeometry(r, w, h), matrix, color, shade });
function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 4;
  return picture;
}

/* ------------------------------------------------- where everything is -- */

/** The stand's top. The eye is at 1.25 m; anything on it nearer than 2.05 m is under the caption. */
const TOP = 0.22;
/** The girl: where she stands, and how much bigger than her own plan (1.06 tall) she is made. */
const GIRL = { x: -0.25, z: -2.22, size: 1.84 };
const TOWER = { x: 0.76, z: -2.36, block: 0.27 };
const BOX = { x: 0.92, z: -2.5, size: 0.58 };
const CLOUD = { x: 1.34, y: 2.42, z: -2.75 };
const MOON = { x: 1.34, y: 2.32, z: -2.9, size: 0.56 };

const FEELINGS = ['happy', 'sad', 'angry', 'scared', 'surprised', 'sleepy'];
const ORDER = ['hello', ...FEELINGS, 'ask'];
/** The page for each step, and how strong the pale round of light is on it. */
const PAGE = {
  hello: ['#ffe9cf', 0.75], happy: ['#ffd95e', 0.62], sad: ['#a9cdf0', 0.5], angry: ['#ffab93', 0.5],
  scared: ['#a596cf', 0.4], surprised: ['#93e6c1', 0.6], sleepy: ['#2c3c88', 0.16], ask: ['#ffe9cf', 0.75],
};
const PALE = new THREE.Color('#fff4e6');
/** The disc behind each face card. */
const DISC = { happy: '#ffc928', sad: '#6fa8e6', angry: '#f4735a', scared: '#8f78cc', surprised: '#3fc796', sleepy: '#3b4da6' };

const SKIN = '#d99a6b', SKIN_LID = '#c5855a', HAIR = '#2c1a14', LINE = '#3a2016', LIPS = '#7c2418';
const FROCK = '#ec3f7c', WHITE = '#fff8ec', RIBBON = '#ffd23c', NIGHTIE = '#ffd98a', TEDDY = '#a8703f', TEDDY_PALE = '#e8c79a';

/* ----------------------------------------------------------- her faces -- */

/**
 * The numbers of a face. In heads: 1 is half the head's width.
 *   open   how open the eyes are; glee: shut in a happy curve; lid: how far the
 *          upper lid is down; tilt: the lid slants down to the nose (+) or away (−)
 *   gx gy  where the eyes look; iris: how big; wet: tears standing in them
 *   lift bin bout   the brows: both ends, the inner end, the outer end
 *   mw     half the mouth's width; mc: its corners; mu, ml: its upper and lower
 *          lip in the middle (up is +); round: 0 a smile's curve, 1 an oval
 *   teeth tongue wave blush red   and the tear: tear (how far down), drop (how clear)
 */
const REST = {
  open: 0.95, glee: 0, lid: 0, tilt: 0, gx: 0, gy: 0, iris: 1, wet: 0,
  lift: 0.1, bin: 0, bout: 0,
  mw: 0.21, mc: 0.05, mu: -0.07, ml: -0.075, round: 0, teeth: 0, tongue: 0, wave: 0,
  blush: 0.55, red: 0, tear: 0, drop: 0,
};
const FACE = {
  calm: {},
  happy: { glee: 1, lift: 0.7, mw: 0.34, mc: 0.13, mu: 0.03, ml: -0.3, teeth: 1, tongue: 1, blush: 1.15 },
  sad: { open: 0.95, lid: 0.12, tilt: -1.1, gy: -0.45, wet: 1, lift: 0.1, bin: 1.5, bout: -0.9, mw: 0.2, mc: -0.13, mu: 0.055, ml: 0.05, blush: 0.3 },
  angry: { open: 0.95, lid: 0.16, tilt: 1.35, lift: -0.15, bin: -1.35, bout: 0.7, mw: 0.17, mc: -0.07, mu: 0.02, ml: 0.012, blush: 1.4, red: 1 },
  scared: { open: 1.24, iris: 0.62, lift: 0.75, bin: 1.0, bout: -0.6, mw: 0.2, mc: 0, mu: 0.0, ml: -0.012, wave: 1, blush: 0.15 },
  surprised: { open: 1.26, iris: 0.8, lift: 1.55, bin: 0.1, bout: -0.1, mw: 0.135, mc: 0, mu: 0.15, ml: -0.19, round: 1, tongue: 0.6, blush: 0.6 },
  sleepy: { open: 0.92, lid: 0.6, tilt: -0.55, gy: -0.9, lift: 0.75, bin: 0.55, bout: -0.75, mw: 0.095, mc: 0.0, mu: 0.03, ml: -0.065, round: 1, tongue: 0.5, blush: 0.75 },
  yawn: { open: 0.05, lift: 0.9, bin: 0.4, bout: -0.3, mw: 0.17, mc: 0, mu: 0.15, ml: -0.25, round: 1, tongue: 1, blush: 0.6 },
};
for (const key of Object.keys(FACE)) FACE[key] = { ...REST, ...FACE[key] };

const EYE = { x: 0.37, y: 0.0, w: 0.18, h: 0.225 };
const MOUTH_Y = -0.47;

/** Draw a face. The context is set so that 0,0 is the middle of the head, 1 is half its width and y goes UP. */
function drawFace(ctx, f) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // The blush first: everything else is drawn over it.
  const rosy = clamp(f.blush, 0, 1.5);
  for (const s of [-1, 1]) {
    const r = 0.2 + 0.07 * f.red, g = ctx.createRadialGradient(s * 0.6, -0.28, 0, s * 0.6, -0.28, r);
    const tint = f.red > 0.5 ? '232,52,40' : '246,92,92';
    g.addColorStop(0, `rgba(${tint},${Math.min(0.85, 0.62 * rosy)})`); g.addColorStop(0.6, `rgba(${tint},${Math.min(0.6, 0.4 * rosy)})`); g.addColorStop(1, `rgba(${tint},0)`);
    ctx.fillStyle = g; ctx.fillRect(s * 0.6 - r, -0.28 - r, 2 * r, 2 * r);
  }

  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * EYE.x, EYE.y);
    const open = f.open * (1 - f.glee * 1.5), w = EYE.w * (0.93 + 0.07 * Math.max(0.8, f.open)), h = EYE.h * open;
    if (f.glee > 0.5 || open < 0.2) {
      // Shut: a hill when she laughs, a hollow when she blinks or sleeps.
      const d = f.glee > 0.5 ? 1 : -1;
      ctx.strokeStyle = LINE; ctx.lineWidth = 0.062;
      ctx.beginPath(); ctx.moveTo(-w, -0.06 * d - 0.02); ctx.quadraticCurveTo(0, 0.2 * d - 0.02, w, -0.06 * d - 0.02); ctx.stroke();
    } else {
      const oval = () => { ctx.beginPath(); ctx.ellipse(0, 0, w, h, 0, 0, TAU); };
      ctx.save();
      oval(); ctx.clip();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-w, -h, 2 * w, 2 * h);
      const r = 0.132 * f.iris, x = f.gx * 0.055 - s * 0.012, y = f.gy * 0.07;
      const g = ctx.createLinearGradient(0, y + r, 0, y - r);
      g.addColorStop(0, '#1a0c06'); g.addColorStop(0.5, '#331708'); g.addColorStop(1, '#8b4c20');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x - r * 0.32, y + r * 0.42, r * 0.33, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x + r * 0.36, y - r * 0.42, r * 0.16, 0, TAU); ctx.fill();
      if (f.wet > 0.02) { ctx.fillStyle = `rgba(150,212,255,${0.85 * f.wet})`; ctx.beginPath(); ctx.ellipse(0, -h * 1.12, w * 1.1, h * 0.55, 0, 0, TAU); ctx.fill(); }
      // The upper lid: a curve across the eye, higher at one end when it slants.
      const inner = -s, slant = 0.1 * f.tilt, edge = h * (1 - 2 * f.lid);
      const at = (side) => edge - (side === inner ? 1 : -1) * slant - 0.3 * Math.abs(slant);
      if (f.lid > 0.01 || Math.abs(f.tilt) > 0.02) {
        ctx.beginPath(); ctx.moveTo(-w * 1.1, at(-1)); ctx.quadraticCurveTo(0, edge + 0.035 - 0.16 * f.lid * open, w * 1.1, at(1));
        ctx.lineTo(w * 1.1, h * 1.3); ctx.lineTo(-w * 1.1, h * 1.3); ctx.closePath();
        ctx.fillStyle = SKIN_LID; ctx.fill();
        ctx.beginPath(); ctx.moveTo(-w * 1.1, at(-1)); ctx.quadraticCurveTo(0, edge + 0.035 - 0.16 * f.lid * open, w * 1.1, at(1));
        ctx.strokeStyle = LINE; ctx.lineWidth = 0.06; ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = LINE; ctx.lineWidth = 0.022; oval(); ctx.stroke();
      const bare = 1 - clamp((f.lid + Math.abs(f.tilt) * 0.3) * 6, 0, 1);
      if (bare > 0.02) { ctx.globalAlpha = bare; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.ellipse(0, 0, w, h, 0, 0.12 * PI, 0.88 * PI); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    ctx.restore();

    // The brow: thick and dark, it does half the work.
    const by = 0.345 + 0.085 * f.lift;
    ctx.strokeStyle = HAIR; ctx.lineWidth = 0.072;
    ctx.beginPath(); ctx.moveTo(s * 0.19, by + 0.1 * f.bin);
    ctx.quadraticCurveTo(s * 0.38, by + 0.055 + 0.05 * (f.bin + f.bout), s * 0.57, by + 0.1 * f.bout - 0.015); ctx.stroke();
  }

  // The mouth: its upper and its lower edge, each a curve from corner to corner.
  const N = 28, up = [], low = [];
  for (let i = 0; i <= N; i += 1) {
    const u = -Math.cos((PI * i) / N), g = mix(1 - u * u, Math.sqrt(Math.max(0, 1 - u * u)), f.round);
    const ripple = f.wave * 0.034 * Math.sin((u + 1) * PI * 2.5);
    up.push([u * f.mw, MOUTH_Y + f.mc + (f.mu - f.mc) * g + ripple]);
    low.push([u * f.mw, MOUTH_Y + f.mc + (f.ml - f.mc) * g + ripple]);
  }
  const line = (pts, begin = true) => pts.forEach(([x, y], i) => (i || !begin ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  const gape = f.mu - f.ml;
  if (gape > 0.03) {
    ctx.save();
    ctx.beginPath(); line(up); line([...low].reverse(), false); ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#6a1420'; ctx.fillRect(-1, -1, 2, 2);
    if (f.tongue > 0.02) { ctx.fillStyle = '#f4808c'; ctx.globalAlpha = f.tongue; ctx.beginPath(); ctx.ellipse(0, MOUTH_Y + f.ml - 0.01, f.mw * 0.62, gape * 0.36, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    if (f.teeth > 0.02) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.13 * f.teeth; ctx.beginPath(); line(up); ctx.stroke(); }
    ctx.restore();
  }
  ctx.strokeStyle = LIPS; ctx.lineWidth = gape > 0.03 ? 0.035 : 0.055;
  ctx.beginPath(); line(up); if (gape > 0.03) { line([...low].reverse(), false); ctx.closePath(); } ctx.stroke();

  // The tear: down from the eye on the right of the picture, over the cheek.
  if (f.drop > 0.02) {
    const x = 0.4 + 0.07 * f.tear, y = -0.26 - 0.3 * f.tear, r = 0.1 * (0.55 + 0.45 * Math.min(1, f.tear * 3 + 0.2));
    ctx.save(); ctx.globalAlpha = f.drop; ctx.translate(x, y);
    ctx.beginPath(); ctx.moveTo(0, r * 2.1); ctx.bezierCurveTo(r * 0.35, r * 1.1, r, r * 0.6, r, 0); ctx.arc(0, 0, r, 0, -PI, true); ctx.bezierCurveTo(-r, r * 0.6, -r * 0.35, r * 1.1, 0, r * 2.1); ctx.closePath();
    const g = ctx.createLinearGradient(0, 2 * r, 0, -r); g.addColorStop(0, '#d9f1ff'); g.addColorStop(1, '#4fb0f5');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#2f86cf'; ctx.lineWidth = 0.02; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(-r * 0.35, r * 0.2, r * 0.2, r * 0.34, 0.3, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

/** Her whole head, drawn flat, for a face card. */
const cardPicture = (mood) => paint(384, 384, (ctx, size) => {
  ctx.fillStyle = DISC[mood]; ctx.fillRect(0, 0, size, size);
  const k = size * 0.345;
  ctx.setTransform(k, 0, 0, -k, size / 2, size * 0.535);
  const dot = (x, y, rx, ry, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };
  for (const s of [-1, 1]) dot(s * 0.88, 0.72, 0.34, 0.34, HAIR);
  dot(0, 0.06, 1.05, 1.03, HAIR);
  for (const s of [-1, 1]) dot(s * 0.99, -0.1, 0.13, 0.17, SKIN);
  dot(0, -0.04, 0.98, 0.95, mood === 'angry' ? '#e58a66' : '#e2a679');
  // The fringe.
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, -0.02, 1.0, 1.0, 0, 0, TAU); ctx.clip();
  for (const [x, y, r] of [[-0.62, 0.84, 0.36], [0, 0.93, 0.36], [0.62, 0.84, 0.36]]) dot(x, y, r * 1.15, r * 0.95, HAIR);
  ctx.restore();
  for (const s of [-1, 1]) dot(s * 0.7, 0.62, 0.1, 0.1, RIBBON);
  drawFace(ctx, { ...FACE[mood], ...(mood === 'sad' ? { tear: 0.6, drop: 1 } : {}) });
});

/* ------------------------------------------------------------ the girl -- */

const HEAD = 0.236;
const UPPER = 0.17, FORE = 0.205;
const DOWN = new THREE.Vector3(0, -1, 0);
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();

/** The drawn face, on the front of the round head: a patch that follows the ball, its picture laid on straight from the front. */
function facePatch() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = 4;
  const REACH = 0.93, rings = 14, round = 40, at = [], uv = [], index = [];
  for (let i = 0; i <= rings; i += 1) for (let j = 0; j <= round; j += 1) {
    const r = (REACH * i) / rings, a = (j / round) * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r;
    at.push(x * HEAD, y * HEAD * 0.96, Math.sqrt(1 - r * r) * HEAD * 0.96 + 0.0025);
    uv.push(0.5 + x / REACH / 2, 0.5 + y / REACH / 2);
    if (i < rings && j < round) { const p = i * (round + 1) + j, q = p + round + 1; index.push(p, q, q + 1, p, q + 1, p + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  const mesh = quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: picture, transparent: true, depthWrite: false, toneMapped: false, fog: false })));
  mesh.renderOrder = 2;
  let was = '';
  /** Draws again only when a number has really changed. */
  const show = (f) => {
    const now = Object.keys(REST).map((k) => f[k].toFixed(2)).join();
    if (now === was) return;
    was = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 512, 512);
    ctx.setTransform(256 / REACH, 0, 0, -256 / REACH, 256, 256);
    drawFace(ctx, f);
    picture.needsUpdate = true;
  };
  return { mesh, show };
}

function makeGirl() {
  const group = new THREE.Group(), body = new THREE.Group();
  group.scale.setScalar(GIRL.size);
  group.add(body);

  // Two sets of clothes: a pink frock with a white collar, and a long soft nightgown.
  const day = solid([
    { geometry: new THREE.CylinderGeometry(0.082, 0.118, 0.19, 26), matrix: place(0, 0.475, 0), color: FROCK, shade: [0.92, 1.05] },
    { geometry: new THREE.CylinderGeometry(0.112, 0.205, 0.2, 30), matrix: place(0, 0.3, 0), color: FROCK, shade: [0.84, 1.04] },
    { geometry: new THREE.TorusGeometry(0.203, 0.014, 8, 34), matrix: place(0, 0.203, 0, { rx: PI / 2 }), color: WHITE },
    { geometry: new THREE.TorusGeometry(0.113, 0.013, 8, 28), matrix: place(0, 0.392, 0, { rx: PI / 2 }), color: WHITE },
    { geometry: new THREE.TorusGeometry(0.072, 0.03, 8, 24), matrix: place(0, 0.562, 0.004, { rx: PI / 2 }), color: WHITE },
    ...[0.44, 0.5].map((y) => ball(0.012, place(0, y, 0.108 - (y - 0.44) * 0.2), WHITE, undefined, 8, 6)),
  ]);
  const night = solid([
    { geometry: new THREE.CylinderGeometry(0.08, 0.17, 0.42, 28), matrix: place(0, 0.35, 0), color: NIGHTIE, shade: [0.84, 1.05] },
    { geometry: new THREE.TorusGeometry(0.168, 0.018, 8, 32), matrix: place(0, 0.145, 0, { rx: PI / 2 }), color: WHITE },
    { geometry: new THREE.TorusGeometry(0.072, 0.03, 8, 24), matrix: place(0, 0.562, 0.004, { rx: PI / 2 }), color: WHITE },
    ...[[-0.07, 0.28], [0.06, 0.24], [0.0, 0.36], [-0.03, 0.2], [0.08, 0.33]].map(([x, y]) => ball(0.014, place(x, y, Math.sqrt((0.172 - (y - 0.14) * 0.214) ** 2 - x * x), { sz: 0.5 }), '#ff9f6e', undefined, 8, 6)),
  ]);
  body.add(day, night);

  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group();
    hip.position.set(s * 0.068, 0.24, 0);
    hip.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.037, 0.13, 4, 12), matrix: place(0, -0.1, 0), color: SKIN },
      { geometry: new THREE.CylinderGeometry(0.041, 0.041, 0.045, 14), matrix: place(0, -0.168, 0), color: WHITE },
      ball(0.056, place(0, -0.205, 0.022, { sy: 0.62, sz: 1.42 }), '#4b5bd0', [0.8, 1.1], 16, 10),
    ]));
    body.add(hip);
    return hip;
  });

  const head = new THREE.Group(), skull = new THREE.Group();
  body.add(head); head.add(skull);
  skull.position.y = HEAD;
  const skin = solid([
    ball(HEAD, place(0, 0, 0, { sy: 0.96, sz: 0.96 }), SKIN, [0.9, 1.05], 40, 28),
    ...[-1, 1].map((s) => ball(0.042, place(s * HEAD * 0.99, -0.022, 0, { sx: 0.6 }), SKIN)),
    ball(0.02, place(0, -0.043, HEAD * 0.955, { sy: 0.8 }), '#cf8a5b', undefined, 12, 8),
  ], { own: true });
  skin.renderOrder = 1;
  const hair = solid([
    { geometry: new THREE.SphereGeometry(HEAD * 1.045, 34, 16, 0, TAU, 0, PI * 0.54), matrix: place(0, 0, -0.006, { rx: -0.8, sy: 0.98, sz: 0.98 }), color: HAIR, shade: [0.9, 1.6] },
    ...[[-0.11, 0.178, 0.112, 0.5], [0, 0.202, 0.118, 0], [0.11, 0.178, 0.112, -0.5]].map(([x, y, z, rz]) => ball(0.07, place(x, y, z, { sx: 1.15, sy: 0.62, sz: 0.6, rz }), HAIR, [0.95, 1.5])),
    ...[-1, 1].flatMap((s) => [
      ball(0.088, place(s * 0.21, 0.165, -0.03), HAIR, [0.9, 1.7], 20, 14),
      { geometry: new THREE.TorusGeometry(0.05, 0.02, 8, 18), matrix: place(s * 0.163, 0.128, -0.018, { ry: PI / 2 }), color: RIBBON },
      ball(0.034, place(s * 0.172, 0.158, 0.05, { sx: 1.3, sy: 0.8, sz: 0.5, rz: s * 0.5 }), RIBBON, undefined, 12, 8),
    ]),
  ]);
  const face = facePatch();
  skull.add(skin, hair, face.mesh);

  // Arms in two pieces, laid out from the shoulder to wherever the hand is wanted.
  const arms = [-1, 1].map((s) => {
    const upper = new THREE.Group(), fore = new THREE.Group();
    const sleeves = [
      solid([ball(0.057, place(0, -0.02, 0, { sy: 1.05 }), FROCK, [0.88, 1.05]), { geometry: new THREE.CapsuleGeometry(0.034, UPPER - 0.03, 4, 12), matrix: place(0, -UPPER / 2 - 0.01, 0), color: SKIN }]),
      solid([{ geometry: new THREE.CapsuleGeometry(0.047, UPPER - 0.02, 4, 12), matrix: place(0, -UPPER / 2, 0), color: NIGHTIE, shade: [0.92, 1.04] }]),
    ];
    const cuffs = [
      solid([{ geometry: new THREE.CapsuleGeometry(0.033, FORE - 0.06, 4, 12), matrix: place(0, -FORE / 2 + 0.01, 0), color: SKIN }]),
      solid([{ geometry: new THREE.CapsuleGeometry(0.043, FORE - 0.1, 4, 12), matrix: place(0, -FORE / 2 + 0.03, 0), color: NIGHTIE }, { geometry: new THREE.TorusGeometry(0.038, 0.014, 8, 16), matrix: place(0, -FORE + 0.045, 0, { rx: PI / 2 }), color: WHITE }]),
    ];
    // A mitten of a hand, with a thumb.
    const hand = solid([ball(0.05, place(0, -FORE, 0, { sy: 1.1, sz: 0.8 }), SKIN), ball(0.02, place(-s * 0.042, -FORE + 0.012, 0.012), SKIN, undefined, 10, 8)]);
    upper.add(...sleeves); fore.add(...cuffs, hand);
    body.add(upper, fore);
    return { upper, fore, s, sleeves, cuffs };
  });
  return { group, body, day, night, legs, head, skull, skin, face, arms, hands: [new THREE.Vector3(), new THREE.Vector3()], bend: [new THREE.Vector3(), new THREE.Vector3()] };
}

function layArms(girl, lift) {
  girl.arms.forEach(({ upper, fore, s }, i) => {
    upper.position.set(s * (0.1 + 0.006 * lift), 0.525 + 0.03 * lift, 0);
    A.copy(upper.position);
    B.copy(girl.hands[i]).sub(A);
    const far = clamp(B.length(), 0.08, UPPER + FORE - 0.002);
    B.normalize();
    const along = (UPPER * UPPER - FORE * FORE + far * far) / (2 * far), off = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
    C.copy(girl.bend[i]).addScaledVector(B, -C.dot(B)).normalize();
    D.copy(A).addScaledVector(B, along).addScaledVector(C, off);
    fore.position.copy(D);
    A.addScaledVector(B, far);
    girl.hands[i].copy(A);
    fore.quaternion.setFromUnitVectors(DOWN, C.copy(A).sub(D).normalize());
    upper.quaternion.setFromUnitVectors(DOWN, C.copy(D).sub(upper.position).normalize());
  });
}

/**
 * How she stands, beside her face's numbers. Hands: l is the one on the left of
 * the picture, r on the right; in her own metres from between her feet. b…: which
 * way that elbow points.
 */
const STAND = {
  x: 0, z: 0, hop: 0, yaw: 0, lean: 0, bow: 0, tall: 1, sh: 0, shake: 0,
  hy: 0, hp: 0.14, hr: 0,
  lx: -0.235, ly: 0.2, lz: 0.06, rx: 0.235, ry: 0.2, rz: 0.06,
  blx: -1, bly: 0, blz: -0.3, brx: 1, bry: 0, brz: -0.3,
  leg0: 0, leg1: 0, foot0: 0, foot1: 0,
};
/** Move the numbers in `P` towards those in `goal` by `k`. */
const toward = (P, goal, k) => { if (k > 0) for (const key in goal) P[key] = mix(P[key], goal[key], k); };
const POSE = {
  hold: { lx: -0.155, ly: 0.31, lz: 0.27, rx: 0.155, ry: 0.31, rz: 0.27, bly: -0.4, bry: -0.4 },
  hug: { lx: -0.085, ly: 0.39, lz: 0.345, rx: 0.085, ry: 0.37, rz: 0.345, blx: -1, bly: -0.1, blz: 0.5, brx: 1, bry: -0.1, brz: 0.5 },
  crossed: { lx: 0.1, ly: 0.425, lz: 0.175, rx: -0.1, ry: 0.46, rz: 0.2, blx: -1, bly: -0.5, blz: 0.35, brx: 1, bry: -0.5, brz: 0.35 },
  gasp: { lx: -0.31, ly: 0.69, lz: 0.15, rx: 0.31, ry: 0.69, rz: 0.15, bly: -1, bry: -1, blz: 0, brz: 0 },
  drop: { lx: -0.2, ly: 0.185, lz: 0.08, rx: 0.2, ry: 0.24, rz: 0.12, sh: -1 },
  offer: { lx: -0.27, ly: 0.47, lz: 0.26, bly: -1, blz: -0.2 },
};

/* --------------------------------------------------------------- things -- */

/** A soft round light. */
const roundPicture = once(() => paint(256, 256, (ctx, size) => {
  const m = size / 2, g = ctx.createRadialGradient(m, m, 0, m, m, m);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.72, 'rgba(255,255,255,0.86)'); g.addColorStop(0.86, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
}));
const glowPicture = once(() => paint(128, 128, (ctx, size) => {
  const m = size / 2, g = ctx.createRadialGradient(m, m, 0, m, m, m);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
}));
const zPicture = once(() => paint(128, 128, (ctx) => {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 20; ctx.strokeStyle = '#dfe7ff';
  ctx.beginPath(); ctx.moveTo(30, 28); ctx.lineTo(98, 28); ctx.lineTo(30, 100); ctx.lineTo(98, 100); ctx.stroke();
}));
function sprite(picture, color = '#ffffff') {
  const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: picture, color, transparent: true, depthWrite: false, toneMapped: false, fog: false })));
  s.visible = false;
  return s;
}
/** A flat shape made thick, with rounded edges, in one plain bright colour. */
function slab(points, depth, color, scale = 1) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x * scale, y * scale)));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 12 });
  return quiet(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.7, transparent: true })));
}

/** A present in her own metres: a box with a ribbon round it and a bow on top. Its place is its middle. */
function makeGift() {
  const w = 0.29, h = 0.215;
  const g = new THREE.Group();
  g.add(solid([
    { geometry: new THREE.BoxGeometry(w, h, 0.18), color: '#36a9e1', shade: [0.86, 1.04] },
    { geometry: new THREE.BoxGeometry(w + 0.026, 0.05, 0.206), matrix: place(0, h / 2, 0), color: '#4fbdf0' },
    { geometry: new THREE.BoxGeometry(0.052, h + 0.056, 0.212), matrix: place(0, 0.003, 0), color: '#ffd23c' },
    ...[-1, 1].flatMap((s) => [
      { geometry: new THREE.TorusGeometry(0.04, 0.017, 8, 20), matrix: place(s * 0.05, h / 2 + 0.05, 0.02, { sx: 1.25, rz: s * 0.45 }), color: '#ffd23c' },
      ...[[-0.105, 0.045], [-0.095, -0.06], [-0.05, -0.005]].map(([x, y]) => ball(0.017, place(s * x, y, 0.091, { sz: 0.35 }), '#ffffff', undefined, 10, 8)),
    ]),
    ball(0.026, place(0, h / 2 + 0.042, 0.03), '#ffb81f', undefined, 12, 8),
  ]));
  return g;
}

/** The cone (its place is where the hand holds it) and the scoop of ice cream (its place is its middle). */
const SCOOP = 0.098;
function makeCone() {
  const parts = [{ geometry: new THREE.ConeGeometry(0.072, 0.2, 22, 1), matrix: place(0, 0.05, 0, { rx: PI }), color: '#e0a04c', shade: [1.1, 0.85] }, { geometry: new THREE.TorusGeometry(0.07, 0.014, 8, 24), matrix: place(0, 0.145, 0, { rx: PI / 2 }), color: '#eab363' }];
  for (let i = 0; i < 3; i += 1) parts.push({ geometry: new THREE.TorusGeometry(0.056 - i * 0.017, 0.0045, 5, 20), matrix: place(0, 0.105 - i * 0.047, 0, { rx: PI / 2, ry: 0.2 }), color: '#b97a2c' });
  return solid(parts);
}
function makeScoop() {
  const parts = [ball(SCOOP, place(0, 0, 0), '#ff86b4', [0.88, 1.08], 26, 18)];
  for (let i = 0; i < 9; i += 1) { const a = (i / 9) * TAU; parts.push(ball(0.03, place(Math.cos(a) * 0.078, -0.058, Math.sin(a) * 0.078), '#ff86b4', [0.9, 1], 10, 8)); }
  for (const [x, y, c] of [[-0.045, 0.045, '#ffffff'], [0.035, 0.055, '#ffe05a'], [0.055, 0.0, '#ffffff'], [-0.01, 0.01, '#7fd0ff'], [-0.065, -0.01, '#ffe05a']]) parts.push({ geometry: new THREE.CapsuleGeometry(0.0055, 0.018, 3, 6), matrix: place(x, y, Math.sqrt(SCOOP * SCOOP - x * x - y * y), { rz: x * 20 }), color: c });
  return solid(parts);
}
const makePuddle = () => solid([[0, 0, 0.15], [0.11, 0.03, 0.075], [-0.12, 0.02, 0.07], [0.04, 0.07, 0.08], [-0.06, -0.05, 0.075]].map(([x, z, r]) => ball(r, place(x, 0.004, z * 0.7, { sy: 0.09, sz: 0.75 }), '#ff9cc2')), { shadow: false });

/** Her teddy, in her own metres; its place is its middle. */
function makeTeddy() {
  return solid([
    ball(0.075, place(0, -0.055, 0, { sy: 1.1 }), TEDDY, [0.85, 1.05]), ball(0.05, place(0, -0.055, 0.035, { sy: 1.1 }), TEDDY_PALE),
    ball(0.075, place(0, 0.06, 0.008), TEDDY, [0.9, 1.1]),
    ...[-1, 1].flatMap((s) => [
      ball(0.03, place(s * 0.06, 0.118, 0), TEDDY), ball(0.017, place(s * 0.06, 0.118, 0.018), TEDDY_PALE, undefined, 10, 8),
      ball(0.034, place(s * 0.086, -0.02, 0.025, { sy: 1.35, rz: s * 0.9 }), TEDDY), ball(0.038, place(s * 0.052, -0.13, 0.035, { sz: 1.2 }), TEDDY),
      ball(0.0105, place(s * 0.028, 0.072, 0.08), '#23130c', undefined, 8, 6),
    ]),
    ball(0.032, place(0, 0.04, 0.07, { sy: 0.8 }), TEDDY_PALE), ball(0.011, place(0, 0.053, 0.1), '#23130c', undefined, 8, 6),
    { geometry: new THREE.TorusGeometry(0.014, 0.0035, 5, 12, PI), matrix: place(0, 0.038, 0.1, { rz: PI }), color: '#23130c' },
  ]);
}

/** A crescent, open to the upper left, of radius 1. */
function crescent() {
  const d = 0.42, r2 = 0.8, x = (d * d + 1 - r2 * r2) / (2 * d), y = Math.sqrt(1 - x * x);
  const a = Math.atan2(y, x), low = Math.atan2(-y, x - d), high = Math.atan2(y, x - d) - TAU, pts = [];
  for (let i = 0; i <= 40; i += 1) { const t = a + (i / 40) * (TAU - 2 * a); pts.push([Math.cos(t), Math.sin(t)]); }
  for (let i = 1; i < 40; i += 1) { const t = low + (i / 40) * (high - low); pts.push([d + Math.cos(t) * r2, Math.sin(t) * r2]); }
  return slab(pts, 0.1, '#ffd75e');
}
const starPoints = (r) => Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.52 : r; return [Math.cos(a) * q, Math.sin(a) * q]; });

/* ------------------------------------------------------------- the play -- */

AFRAME.registerComponent('manbhav', {
  schema: {
    /** { lang: [step 1, … step 8] }: the seconds, from the start of the step, of the words each step goes by. */
    cues: { type: 'string', default: '{}' },
    /** How long each step is, in seconds. */
    lengths: { type: 'string', default: '[]' },
    /** The ids of the word and the Hindi card of each step. */
    words: { type: 'string', default: '[]' },
  },

  init() {
    this.cues = JSON.parse(this.data.cues); this.lengths = JSON.parse(this.data.lengths); this.words = JSON.parse(this.data.words);
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    this.pages = Object.fromEntries(Object.entries(PAGE).map(([k, [c, light]]) => [k, { color: new THREE.Color(c), light }]));

    this.page = quiet(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ color: PAGE.hello[0], side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })));
    this.page.renderOrder = -9; this.page.frustumCulled = false;
    this.light = sprite(roundPicture()); this.light.visible = true;
    this.light.position.set(-0.05, 1.42, -4.2); this.light.scale.set(4.5, 4.5, 1); this.light.renderOrder = -8;
    root.add(this.page, this.light);

    // The stand: low, round, shallow from front to back.
    this.stand = solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.1, 64), matrix: place(0, TOP - 0.05, -2.55, { sx: 1.95, sz: 0.95 }), color: '#fff6e6' },
      { geometry: new THREE.CylinderGeometry(1.02, 1.04, 0.14, 64), matrix: place(0, TOP - 0.17, -2.55, { sx: 1.95, sz: 0.95 }), color: '#f2dcc0' },
    ], { shadow: false, own: true });
    this.stand.userData.receiveShadow = true;
    root.add(this.stand);

    this.girl = makeGirl();
    root.add(this.girl.group);
    const body = this.girl.body;

    this.gift = makeGift(); this.cone = makeCone(); this.teddy = makeTeddy();
    body.add(this.gift, this.cone, this.teddy);
    this.scoop = makeScoop(); this.puddle = makePuddle();
    root.add(this.scoop, this.puddle);
    this.scoop.scale.setScalar(GIRL.size);

    // The tower: five blocks, and where each comes to rest.
    this.blocks = [['#f04b3e', 0.42, -2.3, 0.5, 1], ['#ffc52b', 0.74, -2.74, -0.4, -1], ['#3fae62', 0.88, -2.28, 1.0, -1], ['#3a8fe0', 1.2, -2.66, 0.3, -2], ['#9a5fd6', 1.36, -2.27, -0.5, -2]].map(([color, x, z, yaw, rolls]) => {
      const b = TOWER.block, m = solid([
        { geometry: new THREE.BoxGeometry(b * 0.97, b * 0.97, b * 0.97), color, shade: [0.86, 1.05] },
        ...[[0, 0], [PI / 2, 0], [PI, 0], [-PI / 2, 0], [0, PI / 2], [0, -PI / 2]].map(([ry, rx]) => ({ geometry: new THREE.CylinderGeometry(b * 0.24, b * 0.24, 0.012, 20), matrix: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).multiply(place(0, 0, b * 0.485, { rx: PI / 2 })), color: '#fff3d6' })),
      ]);
      m.userData.rest = { x, z, yaw, rolls };
      root.add(m);
      return m;
    });
    const R = 0.21;
    this.ball = solid([ball(R, place(0, 0, 0), '#f5f2ea', undefined, 30, 20), ...[0, 1, 2].map((i) => ({ geometry: new THREE.SphereGeometry(R * 1.012, 10, 20, (i * TAU) / 3, TAU / 6), matrix: place(0, 0, 0, { rx: PI / 2 }), color: ['#ff5a4e', '#2f9be8', '#ffc52b'][i] }))]);
    this.ball.userData.r = R;
    root.add(this.ball);

    // The little storm: one soft dark cloud and one zigzag.
    this.storm = solid([[-0.6, -0.08, 0.26], [-0.28, 0.08, 0.36], [0.12, 0.13, 0.42], [0.48, 0.02, 0.33], [0.72, -0.1, 0.22], [-0.05, -0.13, 0.34], [0.32, -0.15, 0.3], [-0.36, -0.14, 0.28]].map(([x, y, r]) => ball(r, place(x, y, 0, { sy: 0.78, sz: 0.7 }), '#7b7e96', [0.72, 1.12], 24, 16)), { shadow: false, own: true });
    this.bolt = slab([[-0.06, 0.4], [0.17, 0.4], [0.05, 0.1], [0.2, 0.1], [-0.12, -0.42], [-0.02, -0.04], [-0.17, -0.04]], 0.05, '#ffc814');
    root.add(this.storm, this.bolt);

    this.makeBox(root);

    // Bedtime.
    this.moon = crescent(); this.moonGlow = sprite(glowPicture(), '#ffeeb0');
    this.stars = [[0.92, 1.66, 0.13], [2.02, 2.72, 0.12], [1.98, 1.78, 0.14]].map(([x, y, r]) => { const s = slab(starPoints(r), 0.03, '#ffd75e'); s.position.set(x, y, MOON.z); root.add(s); return s; });
    root.add(this.moonGlow, this.moon);
    this.zs = [0, 1, 2].map(() => { const z = sprite(zPicture()); z.renderOrder = 4; root.add(z); return z; });

    // The six face cards.
    this.cards = FEELINGS.map((mood) => {
      const g = new THREE.Group();
      const back = solid([{ geometry: new THREE.CylinderGeometry(0.5, 0.5, 0.05, 48), matrix: place(0, 0, -0.03, { rx: PI / 2 }), color: '#fffaf0' }], { own: true });
      const front = quiet(new THREE.Mesh(new THREE.CircleGeometry(0.465, 48), new THREE.MeshBasicMaterial({ map: cardPicture(mood), toneMapped: false, fog: false })));
      const glow = sprite(glowPicture(), '#fff3b0');
      glow.position.z = -0.12; glow.scale.setScalar(1.75);
      g.add(glow, back, front);
      root.add(g);
      return { g, front, glow };
    });
    this.last = null;
  },

  /** The toy box, its lid, and the bunny on a spring. */
  makeBox(root) {
    const w = BOX.size, t = 0.03;
    this.box = new THREE.Group();
    this.box.position.set(BOX.x, TOP, BOX.z);
    this.box.rotation.y = -0.22;
    const side = (ry, color) => ({ geometry: new THREE.BoxGeometry(w, w * 0.86, t), matrix: new THREE.Matrix4().makeRotationY(ry).multiply(place(0, w * 0.43, w / 2 - t / 2)), color, shade: [0.86, 1.04] });
    const star = new THREE.ShapeGeometry(new THREE.Shape(starPoints(w * 0.26).map(([x, y]) => new THREE.Vector2(x, y))));
    this.box.add(solid([side(0, '#ff8a3c'), side(PI, '#ff8a3c'), side(PI / 2, '#f4702a'), side(-PI / 2, '#f4702a'), { geometry: star, matrix: place(0, w * 0.43, w / 2 + 0.006), color: '#fff0b0' }]));
    this.lid = new THREE.Group();
    this.lid.position.set(0, w * 0.86, -w / 2);
    this.lid.add(solid([{ geometry: new THREE.BoxGeometry(w * 1.08, 0.055, w * 1.08), matrix: place(0, 0.028, w / 2), color: '#6a4bd0' }, ball(0.035, place(0, 0.075, w * 0.92), '#ffd23c')]));
    this.box.add(this.lid);

    class Coil extends THREE.Curve { getPoint(u, out = new THREE.Vector3()) { return out.set(Math.cos(u * TAU * 5) * 0.12, u, Math.sin(u * TAU * 5) * 0.12); } }
    this.spring = quiet(new THREE.Mesh(new THREE.TubeGeometry(new Coil(), 90, 0.017, 6), new THREE.MeshStandardMaterial({ color: '#8d97ad', roughness: 0.5 })));
    const FUR = '#fffaf2', PINK = '#ffaec4';
    this.bunny = new THREE.Group();
    this.bunny.add(solid([
      ball(0.15, place(0, 0.1, 0, { sy: 0.95 }), '#5ec6f2', [0.86, 1.05], 22, 14),
      ball(0.2, place(0, 0.36, 0.01, { sy: 0.94 }), FUR, [0.9, 1.04], 30, 20),
      ...[-1, 1].flatMap((s) => [
        ball(0.058, place(s * 0.085, 0.63, -0.02, { sy: 2.6, sz: 0.6, rz: -s * 0.16 }), FUR), ball(0.034, place(s * 0.085, 0.63, 0.012, { sy: 3.2, sz: 0.5, rz: -s * 0.16 }), PINK),
        ball(0.05, place(s * 0.21, 0.19, 0.04, { sx: 1.7, rz: s * 0.75 }), FUR),
        ball(0.029, place(s * 0.075, 0.39, 0.187, { sy: 1.25, sz: 0.5 }), '#23130c'), ball(0.0095, place(s * 0.075 - 0.008, 0.402, 0.203), '#ffffff', undefined, 8, 6),
        ball(0.036, place(s * 0.125, 0.325, 0.152, { sy: 0.7, sz: 0.4 }), PINK),
      ]),
      ball(0.02, place(0, 0.35, 0.205, { sx: 1.2, sz: 0.6 }), '#ff7f9f'),
      { geometry: new THREE.TorusGeometry(0.055, 0.0095, 6, 20, PI), matrix: place(0, 0.32, 0.196, { rz: PI, rx: 0.1 }), color: LIPS },
      ...[-1, 1].map((s) => ball(0.045, place(s * 0.05, 0.2, 0.135, { sx: 1.25, sy: 0.75, sz: 0.5, rz: s * 0.3 }), '#ff5f6e')), ball(0.022, place(0, 0.2, 0.155), '#ffd23c'),
    ]));
    this.box.add(this.spring, this.bunny);
    root.add(this.box);
  },

  tick() {
    if (this.page) this.page.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    if (!showing(this.el)) return;
    const step = clamp(stepNumber(), 1, ORDER.length), t = stepSeconds(), T = lessonSeconds();
    const act = ORDER[step - 1], L = this.lengths[step - 1] ?? 8.5;
    const cue = (this.cues[this.spoken()] ?? this.cues.en)[step - 1];

    /* How she is before the act says otherwise: calm, breathing. */
    const P = { ...FACE.calm, ...STAND };
    const s = this.s = { night: false, gift: 0, cone: 0, teddy: 0, tower: 0, ball: 0, storm: 0, bolt: 0, flash: 0, box: 0, up: 0, open: 0, moon: 0, z: 0, cards: null, wordAt: cue.at(-1), bye: 1 - ramp(t, L - 0.75, L - 0.2) };
    this.scoop.visible = this.puddle.visible = false;
    this[act](P, s, t, cue, L, T);

    // By the end of every step she is calm again.
    const rest = ramp(t, L - 0.8, L - 0.15);
    if (act !== 'ask') toward(P, { ...FACE.calm, ...STAND, x: P.x, yaw: P.yaw, leg0: P.leg0, leg1: P.leg1 }, rest);

    // A step melts from however she stood when it began.
    if (step !== this.step) { this.from = this.last; this.step = step; }
    if (this.from && t < 0.35) { const k = smooth(t / 0.35); for (const key in P) if (key !== 'yaw') P[key] = mix(this.from[key], P[key], k); }
    this.last = P;

    this.playPage(act, step, t);
    this.playGirl(P, s, t, T);
    this.playThings(s, t, T);
    this.playCards(s, t, T);
    this.playWords(step, s, t, L);
  },

  /** The language of the clip that is playing. */
  spoken() {
    const src = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
    return /audio\/([a-z]+)\//.exec(String(src))?.[1] ?? document.body.dataset.lang ?? 'en';
  },

  /* ---- the acts. Each sets her numbers in P and what the things do in s. */

  hello(P, s, t, [feelings], L) {
    const go = clamp(t / 1.9, 0, 1), u = 1 - (1 - go) ** 1.7;
    P.x = -2.9 * (1 - u);
    const walk = 1 - ramp(t, 1.5, 1.95), beat = t * 11;
    P.yaw = 0.75 * walk; P.hy = -0.6 * walk;
    P.leg0 = 0.6 * walk * Math.sin(beat); P.leg1 = -P.leg0; P.hop = 0.018 * walk * Math.abs(Math.sin(beat));
    P.lz += 0.1 * walk * Math.sin(beat + PI);
    const w = during(t, 0.35, feelings + 0.9, 0.35);
    toward(P, { rx: 0.31 + 0.055 * Math.sin(t * 8), ry: 0.73, rz: 0.1, bry: -1, brz: 0 }, w);
    toward(P, { ...FACE.calm, mw: 0.25, mc: 0.09, mu: 0.0, ml: -0.12, teeth: 0.7, tongue: 0.8, lift: 0.5, blush: 0.8 }, w * 0.8);
    // At "feelings" she looks round at them, one side and the other.
    const a = during(t, feelings + 0.9, feelings + 1.7), b = during(t, feelings + 1.7, feelings + 2.6);
    P.hy += -0.45 * a + 0.45 * b; P.gx += -0.8 * a + 0.8 * b; P.gy -= 0.5 * Math.max(a, b);
    s.cards = { how: 'peep', from: feelings - 0.1, t };
  },

  happy(P, s, t, [got, feels]) {
    // It floats down from the upper right into her hands.
    s.gift = pop(t, Math.max(0, got - 0.45), 0.35);
    s.fall = ramp(t, got - 0.1, got + 1.0);
    const held = ramp(t, got + 0.1, got + 0.9), joy = ramp(t, feels - 0.05, feels + 0.3);
    toward(P, { gx: 0.7, gy: 0.7, hy: 0.3, hp: 0, lift: 0.7, mw: 0.23, mc: 0.08 }, during(t, 0, got + 0.6) * (1 - joy));
    toward(P, { gy: -0.9, hp: 0.3 }, during(t, got + 0.6, feels + 0.05) * (1 - joy));
    toward(P, POSE.hold, held);
    const hug = during(t, feels + 0.2, 99, 0.45);
    toward(P, FACE.happy, joy);
    toward(P, POSE.hug, hug); s.hug = hug;
    for (const at of [feels + 0.1, feels + 0.85, feels + 3.2]) { P.hop += 0.12 * bell(t, at, at + 0.5); P.tall *= 1 - 0.05 * bell(t, at - 0.12, at + 0.06) - 0.06 * bell(t, at + 0.46, at + 0.66); }
    // Then she rocks it like a baby.
    const rock = during(t, feels + 1.6, 99) * Math.sin((t - feels - 1.6) * 3.2);
    P.lean += 0.06 * rock; P.hr += 0.1 * rock; P.hp = mix(P.hp, 0.12, joy);
  },

  sad(P, s, t, [fell, feels], L, T) {
    s.cone = 1;
    const lick = 1 - ramp(t, fell - 0.35, fell - 0.05), lap = 0.5 + 0.5 * Math.sin(t * 7);
    toward(P, { rx: 0.185, ry: 0.355 + 0.012 * lap, rz: 0.27, bry: -0.6, hy: 0.42, hp: 0.22, hr: 0.05, gx: 0.6, gy: -0.6, mw: 0.12, mc: 0.02, mu: 0.04, ml: -0.07 - 0.05 * lap, tongue: 1, round: 1, glee: 0 }, lick);
    // It tips; the scoop slides off and drops.
    const tip = ramp(t, fell - 0.2, fell + 0.1);
    toward(P, { rx: 0.31, ry: 0.41, rz: 0.13, bry: -0.6 }, tip * (1 - lick));
    s.tip = -1.05 * tip * (1 - ramp(t, feels, feels + 0.6));
    s.fell = t - fell;
    toward(P, { hy: 0.5, hp: 0.4, gx: 0.8, gy: -1, open: 1.1, lift: 0.9, mw: 0.1, mu: 0.05, ml: -0.08, round: 1 }, during(t, fell, feels - 0.1, 0.2));
    const low = ramp(t, feels - 0.15, feels + 0.45);
    toward(P, FACE.sad, low); toward(P, POSE.drop, low);
    toward(P, { hy: 0.12, hp: 0.27, hr: -0.09, bow: 0.05, tall: 0.975 }, low);
    // A slow sniff, and one tear that rolls and stays on her cheek.
    P.sh += 0.5 * bell(t, feels + 2.7, feels + 3.3);
    P.drop = ramp(t, feels + 0.5, feels + 0.8); P.tear = ramp(t, feels + 0.7, feels + 2.4);
    const peep = during(t, feels + 2.9, feels + 4.1); P.gx += 0.8 * peep; P.gy -= 0.4 * peep;
  },

  angry(P, s, t, [comes, hit, feels]) {
    s.tower = Math.min(1, pop(t, -0.12, 0.3)); s.place = 1 - ramp(t, 0.1, Math.max(0.35, hit - 0.55)); s.hit = t - hit;
    s.roll = ramp(t, comes, hit); s.comes = comes;
    const put = 1 - ramp(t, hit - 0.35, hit - 0.05);
    toward(P, { rx: 0.42, ry: 0.63, rz: 0.03, bry: -0.6, lean: -0.05, hy: 0.5, hp: 0.05, gx: 0.8, mw: 0.23, mc: 0.08 }, put);
    // It falls: she starts.
    toward(P, { hy: 0.55, hp: 0.3, gx: 0.8, gy: -0.7, open: 1.2, lift: 1.2, mw: 0.12, mc: 0, mu: 0.1, ml: -0.12, round: 1, rx: 0.33, ry: 0.55, rz: 0.12, lx: -0.3, ly: 0.5, lz: 0.12 }, during(t, hit, feels - 0.05, 0.18));
    const cross = ramp(t, feels - 0.05, feels + 0.4);
    toward(P, FACE.angry, ramp(t, feels - 0.1, feels + 0.2)); toward(P, POSE.crossed, cross);
    toward(P, { hy: 0, hp: 0.24, hr: 0, sh: 0.7 }, cross);
    // One foot stamps, and she turns her head away with a "hmph" and back.
    for (const at of [feels + 0.5, feels + 1.15, feels + 3.6]) { P.foot1 += 0.085 * bell(t, at, at + 0.36); P.leg1 -= 0.55 * bell(t, at, at + 0.36); P.tall *= 1 - 0.03 * bell(t, at + 0.33, at + 0.5); }
    const away = during(t, feels + 2.0, feels + 3.3); P.hy -= 0.42 * away; P.gx += 0.9 * away;
  },

  scared(P, s, t, [thunder, flash, feels], L, T) {
    s.teddy = pop(t, -0.1, 0.35); s.storm = ramp(t, Math.max(0, thunder - 0.3), thunder + 0.75) * (1 - ramp(t, L - 1.9, L - 0.9));
    s.bolt = during(t, flash, flash + 1.7, 0.3); s.flash = bell(t, flash - 0.05, flash + 1.2);
    toward(P, { lx: -0.07, ly: 0.36, lz: 0.2, rx: 0.12, ry: 0.36, rz: 0.2, bly: -0.4, bry: -0.4 }, 1);
    toward(P, { hy: 0.45, hp: -0.06, gx: 0.8, gy: 0.7, lift: 0.9, open: 1.12, mw: 0.11, mc: 0, mu: 0.03, ml: -0.05, round: 1 }, during(t, thunder, feels, 0.25));
    const fear = ramp(t, feels - 0.1, feels + 0.25), ease = ramp(t, L - 1.9, L - 1.1);
    toward(P, FACE.scared, fear); toward(P, { lx: 0.07, ly: 0.42, lz: 0.225, rx: -0.07, ry: 0.36, rz: 0.24, blx: -1, bly: -0.4, blz: 0.4, brx: 1, bry: -0.4, brz: 0.4, sh: 1.6, tall: 0.95, hp: 0.12, hy: 0.05, bow: 0.03 }, fear);
    P.shake = fear * (1 - ease);
    const peep = during(t, feels + 1.6, feels + 2.5) * (1 - ease); P.gx += 1.1 * peep; P.gy += 0.6 * peep;
    // The cloud has gone; her teddy is warm. She breathes out.
    toward(P, { ...FACE.calm, sh: 0, tall: 1, hr: -0.12, hp: 0.2 }, ease);
    s.clutch = fear; s.wordOff = L - 1.75;
  },

  surprised(P, s, t, [jumped, feels]) {
    s.box = pop(t, -0.12, 0.35); s.open = ramp(t, jumped - 0.12, jumped + 0.12);
    const u = t - jumped; s.up = u <= 0 ? 0 : 1 - Math.exp(-3.4 * u) * Math.cos(9.5 * u); s.since = u;
    toward(P, { hy: 0.42, hp: 0.22, gx: 0.9, gy: -0.5 }, 1 - ramp(t, feels - 0.25, feels));
    toward(P, { open: 1.15, lift: 0.9 }, during(t, jumped, feels, 0.15));
    const gasp = ramp(t, feels - 0.12, feels + 0.12), laugh = ramp(t, feels + 2.8, feels + 3.2);
    toward(P, FACE.surprised, gasp); toward(P, POSE.gasp, gasp); toward(P, { hy: 0.1, hp: 0.12, bow: -0.05 }, gasp);
    P.hop += 0.13 * bell(t, feels - 0.1, feels + 0.32); P.z = -0.16 * ramp(t, feels - 0.1, feels + 0.32); P.x = -0.07 * ramp(t, feels - 0.1, feels + 0.32);
    P.lx -= 0.012 * gasp * Math.sin(t * 9); P.rx += 0.012 * gasp * Math.sin(t * 9);
    // Then it is funny: she laughs and claps.
    toward(P, FACE.happy, laugh);
    const gap = 0.05 + 0.06 * Math.abs(Math.sin((t - feels) * 6.5));
    toward(P, { lx: -gap, ly: 0.45, lz: 0.25, rx: gap, ry: 0.45, rz: 0.25, hy: 0.25, bly: -0.5, bry: -0.5 }, laugh);
    P.hop += 0.022 * laugh * Math.abs(Math.sin((t - feels) * 6.5));
  },

  sleepy(P, s, t, [bed, feels], L) {
    const turn = clamp(t / 0.75, 0, 1);
    P.yaw = turn < 1 ? TAU * smooth(turn) : 0; s.night = turn > 0.5; s.teddy = ramp(t, 0.4, 0.75); s.under = 1;
    s.moon = ramp(t, bed - 0.5, bed + 0.6);
    toward(P, { lx: -0.13, ly: 0.35, lz: 0.19, bly: -0.5 }, 1);
    toward(P, { hy: 0.4, hp: 0, gx: 0.7, gy: 0.7 }, during(t, bed + 0.1, feels - 0.2));
    const droop = ramp(t, feels - 0.25, feels + 0.25);
    toward(P, FACE.sleepy, droop); toward(P, { hp: 0.2, hr: 0.1, sh: -0.6 }, droop);
    const y0 = feels + 0.55, y1 = feels + 2.35, yawn = during(t, y0, y1, 0.4);
    toward(P, FACE.yawn, yawn); toward(P, { hp: -0.02, hr: 0, sh: 0.5 }, yawn);
    toward(P, { rx: 0.13, ry: 0.645, rz: 0.27, bry: -1, brz: 0.2 }, during(t, y0 + 0.15, y1 + 0.1, 0.45));
    const rub = during(t, y1 + 0.05, y1 + 1.15, 0.35);
    toward(P, { rx: 0.105 + 0.014 * Math.sin(t * 12), ry: 0.795 + 0.008 * Math.cos(t * 12), rz: 0.255, bry: -1, brz: 0 }, rub);
    P.lid = mix(P.lid, 0.7, rub);
    // She nods, slower and lower.
    const doze = ramp(t, y1 + 1.2, y1 + 1.6), nod = 0.5 - 0.5 * Math.cos((t - y1 - 1.2) * 2.6);
    P.hp += doze * 0.2 * nod; P.lid = mix(P.lid, 0.62 + 0.3 * nod, doze); if (doze > 0.5 && nod > 0.75) P.open = 0.1;
    P.hr += 0.05 * doze; s.z = doze; s.zAt = y1 + 1.2;
  },

  ask(P, s, t, names, L) {
    const turn = clamp(t / 0.7, 0, 1), done = names[5] + 1.0;
    P.yaw = turn < 1 ? -TAU * smooth(turn) : 0; s.night = turn < 0.5;
    P.x = -0.05 * ramp(t, 0, 0.7);
    // "How do you feel today?": her head to one side, an open hand to the child.
    const ask = ramp(t, 0.5, 0.95);
    toward(P, POSE.offer, ask); toward(P, { hr: -0.17, lift: 0.7, mw: 0.23, mc: 0.08, mu: -0.02, ml: -0.09 }, ask * (1 - ramp(t, names[0] - 0.15, names[0])));
    s.cards = { how: 'rows', from: 0.75, t, names, lit: -1, done };
    names.forEach((at, i) => { if (t >= at - 0.05 && t < (names[i + 1] ?? done) - 0.05) s.cards.lit = i; });
    FEELINGS.forEach((mood, i) => toward(P, FACE[mood], ramp(t, names[i] - 0.14, names[i] + 0.06)));
    const on = (i) => during(t, names[i] - 0.1, names[i + 1] ?? done, 0.18);
    P.drop = on(1); P.tear = 0.5; P.sh += -0.8 * on(1) + 0.5 * on(2) + 1.3 * on(3) + 0.6 * on(4); P.hp += 0.1 * on(1); P.hr -= 0.1 * on(5); P.hop += 0.05 * bell(t, names[0], names[0] + 0.35) + 0.05 * bell(t, names[4], names[4] + 0.35);
    // And she smiles, and holds both hands out: and you?
    const end = ramp(t, done - 0.1, done + 0.35);
    toward(P, { ...FACE.calm, mw: 0.29, mc: 0.11, mu: -0.0, ml: -0.17, teeth: 0.9, tongue: 0.9, lift: 0.5, blush: 0.9 }, end);
    toward(P, { hr: -0.05 + 0.1 * Math.sin((t - done) * 1.7 - 1.2), rx: 0.28, ry: 0.47, rz: 0.24, bry: -1 }, end);
    s.wordAt = 0.35; s.bye = 1;
  },

  /* ---- drawing it all. */

  playPage(act, step, t) {
    const now = this.pages[act], was = this.pages[ORDER[Math.max(0, step - 2)]], k = ramp(t, 0, 1.0);
    // It goes by way of a paler shade: two strong tints half way between are mud.
    this.page.material.color.copy(was.color).lerp(now.color, k).lerp(PALE, 0.45 * Math.sin(PI * k));
    this.light.material.opacity = mix(was.light, now.light, k);
    // The stand takes a breath of the page's colour.
    this.stand.material.color.set('#ffffff').lerp(this.page.material.color, 0.42);
  },

  playGirl(P, s, t, T) {
    const g = this.girl, breath = Math.sin(T * 1.9);
    g.group.position.set(GIRL.x + P.x + 0.006 * P.shake * Math.sin(t * 41), TOP + P.hop * GIRL.size, GIRL.z + P.z);
    g.group.rotation.set(P.bow, P.yaw + 0.05, P.lean, 'YXZ');
    g.body.scale.set(1 + (1 - P.tall) * 0.6, P.tall + 0.004 * breath, 1 + (1 - P.tall) * 0.6);
    g.day.visible = !s.night; g.night.visible = s.night;
    g.arms.forEach((a) => { a.sleeves[0].visible = a.cuffs[0].visible = !s.night; a.sleeves[1].visible = a.cuffs[1].visible = s.night; });
    g.legs.forEach((leg, i) => { leg.rotation.x = i ? P.leg1 : P.leg0; leg.position.y = 0.24 + (i ? P.foot1 : P.foot0); });
    g.head.position.set(0, 0.567 - 0.022 * Math.max(0, P.sh) + 0.006 * Math.min(0, P.sh), 0.004);
    g.head.rotation.set(P.hp + 0.012 * breath, P.hy + 0.012 * P.shake * Math.sin(t * 37), P.hr + 0.012 * Math.sin(T * 1.1), 'YXZ');
    g.skull.scale.set(1 + 0.05 * P.red, 1, 1);
    g.skin.material.color.setRGB(1, 1 - 0.2 * P.red, 1 - 0.26 * P.red);
    g.hands[0].set(P.lx, P.ly, P.lz); g.hands[1].set(P.rx, P.ry, P.rz);
    g.bend[0].set(P.blx, P.bly, P.blz); g.bend[1].set(P.brx, P.bry, P.brz);
    layArms(g, P.sh);

    // She blinks, but not on the beat of a word: only when her face is at rest or sad.
    const f = {}; for (const k in REST) f[k] = P[k];
    if (((T + 0.9) % 3.7) < 0.13 && f.iris > 0.9 && f.red < 0.3) f.open = 0.05;
    g.face.show(f);
  },

  playThings(s, t, T) {
    const g = this.girl, S = GIRL.size, bye = s.bye;
    const show = (o, k, size = 1) => { o.visible = k > 0.01; if (o.visible) o.scale.setScalar(k * size); };

    show(this.gift, s.gift * bye);
    if (this.gift.visible) {
      // Down beside her first, then in to her hands: never across her face.
      const u = s.fall, inward = smooth((u - 0.4) / 0.6), down = smooth(u / 0.7), sway = Math.sin(u * PI * 2) * 0.05 * (1 - u);
      this.gift.position.set(mix(0.6, 0, inward) + sway, mix(0.98, 0.35, down) + 0.015 * (s.hug ?? 0), mix(0.12, 0.245, u) - 0.01 * (s.hug ?? 0));
      this.gift.rotation.set(0.06, mix(-0.5, 0, u), sway * 1.6);
    }

    show(this.cone, s.cone * bye);
    if (this.cone.visible) {
      this.cone.position.copy(g.hands[1]).add(A.set(0, 0.015, 0.03));
      this.cone.rotation.z = s.tip;
      // The scoop: on the cone, then off its edge, down, and a soft plop.
      g.group.updateWorldMatrix(true, true);
      const F = s.fell, slide = 0.16, drop = 0.42, landX = GIRL.x + 0.5 * S, landZ = -2.3;
      this.scoop.visible = true;
      A.set(0, 0.145 + SCOOP * 0.72, 0).applyMatrix4(this.cone.matrixWorld);
      this.el.object3D.worldToLocal(A);
      if (F < slide) { this.scoop.position.copy(A); this.scoop.rotation.z = s.tip * 0.6; this.scoop.scale.setScalar(S * bye); }
      else {
        const u = clamp((F - slide) / drop, 0, 1), start = [GIRL.x + 0.435 * S, TOP + 0.48 * S];
        const flat = pop(F, slide + drop - 0.02, 0.35), rest = TOP + SCOOP * S * 0.5;
        this.scoop.position.set(mix(start[0], landX, u), mix(start[1], rest, u * u), mix(-2.0, landZ, u));
        this.scoop.rotation.z = -0.6 + 0.35 * u;
        const melt = ramp(F, 1.2, 5);
        this.scoop.scale.set(S * (1 + 0.16 * flat + 0.05 * melt) * bye, S * (1 - 0.3 * flat - 0.08 * melt) * bye, S * (1 + 0.16 * flat) * bye);
        const p = flat * bye; this.puddle.visible = p > 0.01;
        this.puddle.position.set(landX, TOP + 0.004, landZ); this.puddle.scale.setScalar(Math.max(0.001, p * S * (1 + 0.2 * melt)));
      }
    }

    show(this.teddy, s.teddy * bye);
    if (this.teddy.visible) {
      if (s.under) { this.teddy.position.set(-0.185, 0.4, 0.13); this.teddy.rotation.set(0, -0.15, 0.28); this.teddy.scale.multiplyScalar(1.15); }
      else { const c = s.clutch ?? 0; this.teddy.position.set(0, mix(0.375, 0.38, c), mix(0.21, 0.18, c)); this.teddy.rotation.set(0, 0, 0.12 * c); this.teddy.scale.multiplyScalar(1.2); }
    }

    this.playTower(s, t, bye);

    this.storm.visible = s.storm > 0.01;
    this.storm.position.set(CLOUD.x + 2.4 * (1 - s.storm), CLOUD.y + 0.02 * Math.sin(T * 1.3), CLOUD.z);
    this.storm.material.emissive.set('#ffe9a8'); this.storm.material.emissiveIntensity = 0.3 * s.flash;
    this.bolt.visible = s.bolt > 0.01;
    this.bolt.position.set(CLOUD.x - 0.05, CLOUD.y - 0.8 + 0.12 * (1 - s.bolt), CLOUD.z - 0.02);
    this.bolt.material.opacity = s.bolt; this.bolt.scale.setScalar(1.2);

    show(this.box, s.box * bye);
    if (this.box.visible) {
      this.lid.rotation.x = -1.95 * s.open - 0.12 * bell(s.since, 0.1, 0.5);
      const h = 0.04 + 0.8 * s.up, wob = Math.exp(-0.7 * Math.max(0, s.since)) * Math.sin(s.since * 6) * 0.2 + 0.05 * Math.sin(T * 2.2);
      const out = s.since > -0.05;
      this.spring.visible = this.bunny.visible = out;
      this.spring.scale.set(1, Math.max(0.02, h), 1); this.spring.position.y = 0.02;
      this.bunny.position.set(0, h, 0); this.bunny.scale.setScalar(clamp(0.55 + 0.6 * s.up, 0.5, 1.12));
      this.spring.rotation.z = -wob * 0.4; this.bunny.rotation.set(0, 0.1, -wob); this.bunny.position.x = Math.sin(wob * 0.4) * h;
    }

    const m = s.moon * bye;
    this.moon.visible = m > 0.01;
    this.moon.position.set(MOON.x + 0.3 * (1 - s.moon), MOON.y - 0.7 * (1 - s.moon), MOON.z); this.moon.scale.setScalar(Math.max(0.001, MOON.size * m)); this.moon.rotation.z = 0.5 + 0.03 * Math.sin(T);
    this.moonGlow.visible = m > 0.01; this.moonGlow.position.set(this.moon.position.x, this.moon.position.y, MOON.z - 0.3); this.moonGlow.scale.setScalar(2.5); this.moonGlow.material.opacity = 0.35 * m;
    this.stars.forEach((star, i) => { const k = pop(s.moon, 0.35 + i * 0.2, 0.25) * bye; show(star, k, 1 + 0.08 * Math.sin(T * 2 + i * 2)); star.rotation.z = 0.12 * Math.sin(T * 1.2 + i); });
    this.zs.forEach((z, i) => {
      const q = (t - (s.zAt ?? 0) - i * 0.87), u = s.z > 0 && q > 0 ? (q % 2.6) / 2.6 : -1;
      z.visible = u > 0;
      if (!z.visible) return;
      z.position.set(GIRL.x + 0.5 + 0.24 * u + 0.04 * Math.sin(u * 7), 1.9 + 0.55 * u, -2.05); z.scale.setScalar(0.13 + 0.14 * u); z.material.opacity = Math.min(1, u * 6, (1 - u) * 4) * bye;
    });
  },

  playTower(s, t, bye) {
    const on = s.tower * bye, b = TOWER.block;
    this.blocks.forEach((m, i) => {
      m.visible = on > 0.01;
      if (!m.visible) return;
      const { x, z, yaw, rolls } = m.userData.rest, y0 = TOP + b * (i + 0.5), floor = TOP + b / 2;
      const q = s.hit - 0.03 * i, long = 0.34 + 0.1 * i, u = clamp(q / long, 0, 1);
      const bounce = q > long ? 0.07 * Math.abs(Math.sin((q - long) * 9)) * Math.exp(-5 * (q - long)) : 0;
      m.position.set(mix(TOWER.x, x, u), mix(y0, floor, u * u) + 0.2 * Math.sin(PI * u) * (i < 4 ? 0.5 : 1) + bounce + (i === 4 ? 0.2 * s.place : 0), mix(TOWER.z, z, u));
      m.rotation.set(0, mix([0.08, -0.06, 0.05, -0.08, 0.06][i], yaw, u), rolls * (PI / 2) * u, 'YXZ');
      m.scale.setScalar(on);
    });
    const R = this.ball.userData.r, q = s.hit;
    this.ball.visible = on > 0.01 && t >= (s.comes ?? 0) - 0.02;
    if (!this.ball.visible) return;
    const touch = TOWER.x + b / 2 + R, x = q < 0 ? mix(3.4, touch, s.roll) : touch + 0.68 * (1 - Math.exp(-2.2 * q));
    this.ball.position.set(x, TOP + R + (q > 0 ? 0.12 * Math.abs(Math.sin(q * 6)) * Math.exp(-2.6 * q) : 0), mix(TOWER.z, -2.46, ramp(q, 0, 0.8)));
    this.ball.rotation.set(0.35, 0, (3.4 - x) / R, 'YXZ');
    this.ball.scale.setScalar(Math.max(0.001, bye));
  },

  playCards(s, t, T) {
    const c = s.cards;
    this.cards.forEach(({ g, front, glow }, i) => {
      g.visible = false; glow.visible = false;
      if (!c) return;
      const k = pop(t, c.from + i * (c.how === 'peep' ? 0.16 : 0.1), 0.35) * s.bye;
      if (k < 0.01) return;
      g.visible = true;
      let light = 1;
      if (c.how === 'peep') {
        const x = [-2.72, -2.12, -1.52, 0.82, 1.42, 2.02][i];
        g.position.set(x, 0.18 + 0.38 * k + 0.02 * Math.sin(T * 2.4 + i), -3.05); g.scale.setScalar(0.56 * Math.min(1, k + 0.2));
        g.rotation.z = 0.07 * Math.sin(T * 1.8 + i * 1.3);
      } else {
        const at = c.names[i], lit = c.lit === i ? ramp(t, at - 0.05, at + 0.1) : 0, all = ramp(t, c.done, c.done + 0.4);
        const hop = 0.06 * bell(t, at - 0.05, at + 0.38) + 0.05 * bell(t, c.done + i * 0.12, c.done + i * 0.12 + 0.4);
        g.position.set(0.79 + (i % 3) * 0.63, (i < 3 ? 1.9 : 1.2) + hop, -2.55 + 0.03 * lit); g.scale.setScalar(0.56 * k * (1 + 0.12 * lit)); g.rotation.z = 0;
        light = mix(t < c.names[0] - 0.1 ? 1 : 0.8, 1, Math.max(lit, all));
        glow.visible = lit > 0.02; glow.material.opacity = 0.95 * lit;
      }
      front.material.color.setScalar(light);
    });
  },

  /** The name and its Hindi come in at the word, whichever language says it. */
  playWords(step, s, t, L) {
    const off = s.wordOff ?? L - 0.4, gone = 1 - ramp(t, off, off + 0.3), keep = step === ORDER.length ? 1 : gone;
    (this.words[step - 1] ?? []).forEach((id, i) => {
      const el = document.getElementById(id);
      if (!el) return;
      const k = pop(t, s.wordAt + i * 0.18, 0.35) * keep;
      el.object3D.scale.setScalar(Math.max(0.001, k));
      // Its soft halo is made for a sky; on a pale page it is a smudge.
      const letters = el.components.letter3d;
      if (letters?.glow) letters.glow.visible = false;
      // And its varnish takes the bright sky and pales the end of a long word: matt letters keep their colour.
      if (letters?.face) { letters.face.clearcoat = 0; letters.face.roughness = 0.95; letters.face.envMapIntensity = 0.3; }
    });
  },

  remove() { this.el.removeObject3D('mesh'); },
});
