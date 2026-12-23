/**
 * The months lesson's own play (tools/build/calendar.js writes the lesson and
 * its place, app/stages/yearstudio.json).
 *
 *   yearcalendar   one plain page whose colour is the season, a low white
 *                  stand close to the child, and on it one big toy tear-off
 *                  calendar with one child beside it. The child turns the
 *                  pages; the year goes by.
 *
 *    1  hello      the calendar hops in, shut, "12 महीने" on its cover; the
 *                  child waves
 *    2  twelve     twelve coloured pages fan out and close; then the cover
 *                  turns up and over, and January is under it
 *    3-13          the child takes the page and turns it up; the next month is
 *                  under it, big; the page that was turned gets small and
 *                  flies to its place in a row along the front of the stand,
 *                  so the year so far is always there, in order. The page's
 *                  colour and the child's clothes are the season's: a cap and
 *                  a muffler in the cold, a sun hat in the heat, a raincoat
 *                  and an umbrella in the rains, a sweater after them. No one
 *                  says so; it is only seen.
 *   14  the year   the light runs along the row, January to December; then the
 *                  twelve pages rise round the child, who jumps
 *
 * The four languages say a month at different moments (Hindi has no "then"),
 * so each has its own small table of times (`WHEN`), and the solid English
 * names, which are the lesson's own objects, are brought in here by it.
 *
 * Everything is a sum of "second t of step n" (lesson-seconds.js): a paused
 * lesson holds still, and every headset draws the same thing.
 */

import { loadOutlines } from './letter3d.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
const frac = (k) => k - Math.floor(k);
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Grown from nothing with a little bounce: 0 before `from`, 1 after `from + over`. */
const popped = (t, from, over = 0.4) => {
  const k = clamp01((t - from) / over);
  return k <= 0 ? 0 : 1 + 0.25 * Math.sin(k * Math.PI) * (1 - k) - (1 - k) ** 3;
};
const bump = (t, from, over) => { const k = (t - from) / over; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI); };
const jumps = (t, from, count, each = 0.46) => (t > from && t < from + count * each ? Math.abs(Math.sin(((t - from) / each) * Math.PI)) : 0);

/* ----------------------------------------------------------- the picture -- */

/** The page's colour in each season, and which season each month is in most of India. */
const PAGE = { warm: '#ffe9cc', cold: '#cde5f8', spring: '#d2f0bd', hot: '#ffe08a', rain: '#b3c4d8', after: '#ffcb98' };
const SEASON = ['cold', 'cold', 'spring', 'hot', 'hot', 'hot', 'rain', 'rain', 'rain', 'after', 'after', 'cold'];
/** What the child wears in it; at the hello and at the end, the light shirt. */
const WEAR = { warm: 'spring', cold: 'cold', spring: 'spring', hot: 'hot', rain: 'rain', after: 'after' };

/** The stand's top, the step along its front, and where they are. */
const TOP = 0.4, LEDGE = 0.34, STAND = { wide: 4.1, back: -3.05, front: -2.12 }, STEP = { wide: 3.7, front: -1.76 };

/** The calendar: where its page is, how big a page is, and how far its foot is over the stand. */
const CAL = { x: 0.17, z: -2.5, wide: 1.46, tall: 1.55, foot: 0.09, bar: 0.13 };
const PAGE_LOW = TOP + CAL.foot, PAGE_TOP = PAGE_LOW + CAL.tall;

/** The row of small pages: how far apart, how tall, where. */
const ROW = { gap: 0.225, tall: 0.215, z: -1.93 };
const slotX = (i) => (i - 5.5) * ROW.gap;

/** The child: where, and how tall. */
const CHILD = { x: -1.03, z: -2.42, tall: 1.32 };

/** The twelve pages round the child at the end: two rows, three at each side of them. */
const ROUND = { z: -2.3, wide: 0.47, gap: 0.8, high: [1.53, 0.96] };

/* ------------------------------------------------------------- the clock -- */

/**
 * When things are said, in seconds from the start of their step, read off the
 * clips. `title` the word for months in step 1; `fan` the twelve, `shut`,
 * `first` the cover turns and `jan` January in step 2; `turn` a page starts
 * up and `name` its month is said in steps 3 to 13; `from` January, `to`
 * December and `year` the whole year in step 14.
 */
const WHEN = {
  en: { title: 2.6, fan: 0.5, shut: 1.95, first: 2.4, jan: 2.9, turn: 0.2, name: 0.8, from: 0.42, to: 1.23, year: 2.05 },
  hi: { title: 2.75, fan: 0.75, shut: 2.25, first: 2.85, jan: 3.5, turn: 0, name: 0.32, from: 0.32, to: 1.25, year: 1.85 },
  mr: { title: 3.2, fan: 0.42, shut: 1.5, first: 1.9, jan: 2.5, turn: 0.08, name: 0.58, from: 0.42, to: 1.32, year: 2.9 },
  or: { title: 4.25, fan: 0.75, shut: 1.95, first: 2.45, jan: 3.1, turn: 0.2, name: 0.92, from: 0.4, to: 1.25, year: 2.88 },
};
/** The language the class is hearing: the folder of the clip that is playing (see space-labels.js). */
function heard() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const spoken = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang;
  return WHEN[spoken] ?? WHEN.en;
}
/** A page's way: it is rolled up to the top, it comes loose and gets small, it flies to the row. */
const ROLL = 0.5, LOOSE = 0.3, FLY = 0.75;

/* -------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05], across = 18, down = 12) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });
const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 16) =>
  ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });
const hoop = (r, tube, x, y, z, color, turn = {}, arc = Math.PI * 2) =>
  ({ geometry: new THREE.TorusGeometry(r, tube, 8, 28, arc), matrix: place(x, y, z, turn), color });

function quiet(mesh, casts = false, takes = false) {
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  mesh.castShadow = casts;
  mesh.receiveShadow = takes;
  return mesh;
}
/** Parts as one thing of matte colour, in the land's light. */
const made = (parts, casts = true, takes = false) => quiet(new THREE.Mesh(mergeParts(parts), flatMaterial()), casts, takes);
const bare = (more) => new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, ...more });

/** A block with round corners seen from above: `wide` by `deep`, `tall` high, its top at y = 0. */
function slab(wide, deep, tall, r) {
  const w = wide / 2, d = deep / 2, s = new THREE.Shape();
  s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.absarc(w - r, -d + r, r, -Math.PI / 2, 0); s.lineTo(w, d - r);
  s.absarc(w - r, d - r, r, 0, Math.PI / 2); s.lineTo(-w + r, d); s.absarc(-w + r, d - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -d + r);
  s.absarc(-w + r, -d + r, r, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: tall, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 14 });
  g.rotateX(Math.PI / 2);
  g.translate(0, -0.015, 0);
  return g;
}
/** A board with round corners that faces the class, its middle at the origin. */
function board(wide, tall, thick, r, edge = 0.01) {
  const w = wide / 2, h = tall / 2, s = new THREE.Shape();
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r);
  s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r);
  s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: edge > 0, bevelThickness: edge, bevelSize: edge, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -thick / 2);
  return g;
}

/* ------------------------------------------------------- what is written -- */

const FACE = 'YearCalendarDevanagari';
let writing = null;
function face() {
  writing ??= new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((loaded) => { document.fonts.add(loaded); });
  return writing;
}

/** Roman letters or figures in the same solid face as the name over the calendar, `cap` tall, their middle at x, their foot at y. */
function roman(c, outlines, text, x, y, cap, color, bold = 0.05) {
  const { unitsPerEm, glyphs } = outlines, s = cap / 0.714 / unitsPerEm, air = 0.02 * unitsPerEm;
  let pen = 0, low = Infinity, high = -Infinity;
  const set = [...text].map((char) => {
    const from = pen, xs = glyphs[char].commands.flatMap((m) => m.slice(1).filter((_, i) => i % 2 === 0));
    low = Math.min(low, from + Math.min(...xs)); high = Math.max(high, from + Math.max(...xs));
    pen += glyphs[char].advance + air;
    return [glyphs[char], from];
  });
  c.save();
  c.translate(x - ((low + high) / 2) * s, y);
  c.scale(s, s);
  c.fillStyle = color;
  c.beginPath();
  for (const [glyph, from] of set) {
    for (const m of glyph.commands) {
      if (m[0] === 'M') c.moveTo(m[1] + from, m[2]);
      else if (m[0] === 'L') c.lineTo(m[1] + from, m[2]);
      else if (m[0] === 'Q') c.quadraticCurveTo(m[1] + from, m[2], m[3] + from, m[4]);
      else if (m[0] === 'C') c.bezierCurveTo(m[1] + from, m[2], m[3] + from, m[4], m[5] + from, m[6]);
      else if (m[0] === 'Z') c.closePath();
    }
  }
  c.fill();
  // The face is a light one: a little ink round it makes it as bold as the solid name.
  c.strokeStyle = color; c.lineJoin = 'round'; c.lineWidth = (cap * bold * 2) / s;
  c.stroke();
  c.restore();
}

/** A Hindi word, set by the browser so that every matra joins its letter. A little ink round it makes it bold. */
function hindi(c, text, x, y, size, color, most = Infinity) {
  let em = size;
  c.font = `${em}px "${FACE}", "Noto Sans Devanagari", sans-serif`;
  const wide = c.measureText(text).width;
  if (wide > most) { em *= most / wide; c.font = `${em}px "${FACE}", "Noto Sans Devanagari", sans-serif`; }
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = c.strokeStyle = color; c.lineJoin = 'round'; c.lineWidth = em * 0.045;
  c.strokeText(text, x, y);
  c.fillText(text, x, y);
}

function picture(wide, tall, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = wide; canvas.height = tall;
  draw(canvas.getContext('2d'), wide, tall);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

const PAPER = '#fffdf7', BLUE = '#1557d6';
const BIG = { w: 584, h: 620 }, SMALL = { w: 234, h: 248 };

/** A month's page: a band of its colour, its number, its name in Hindi. */
const monthPage = (outlines, m, i) => picture(BIG.w, BIG.h, (c, W, H) => {
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  c.fillStyle = m.color; c.fillRect(0, 0, W, 44);
  roman(c, outlines, String(i + 1), W / 2, 400, 318, m.color);
  hindi(c, m.hindi, W / 2, 555, 142, m.color, W * 0.88);
  c.strokeStyle = 'rgba(90,70,50,0.22)'; c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4);
});
const coverPage = (outlines, word) => picture(BIG.w, BIG.h, (c, W, H) => {
  c.fillStyle = BLUE; c.fillRect(0, 0, W, H);
  c.fillStyle = PAPER; c.beginPath(); c.roundRect(40, 74, W - 80, H - 114, 44); c.fill();
  roman(c, outlines, '12', W / 2, 390, 270, BLUE);
  hindi(c, word, W / 2, 535, 130, BLUE);
});
/** The same month, small: its number and its short name. */
const smallPage = (outlines, m, i) => picture(SMALL.w, SMALL.h, (c, W, H) => {
  c.fillStyle = m.color; c.fillRect(0, 0, W, H);
  c.fillStyle = PAPER; c.fillRect(8, 30, W - 16, H - 38);
  roman(c, outlines, String(i + 1), W / 2, 146, 98, m.color, 0.07);
  roman(c, outlines, m.short, W / 2, 225, 50, m.color, 0.065);
});
/** The Hindi of the last word, on a white card with an edge of its colour. */
function card(text, color, tall) {
  const H = 150, probe = document.createElement('canvas').getContext('2d');
  probe.font = `86px "${FACE}"`;
  const W = Math.round(probe.measureText(text).width + 90);
  const map = picture(W, H, (c) => {
    c.fillStyle = color; c.beginPath(); c.roundRect(0, 0, W, H, 36); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(9, 9, W - 18, H - 18, 28); c.fill();
    hindi(c, text, W / 2, 104, 86, '#1f2d3d');
  });
  return quiet(new THREE.Mesh(new THREE.PlaneGeometry((tall * W) / H, tall), bare({ map, alphaTest: 0.5 })));
}

/* ------------------------------------------------------------ the child -- */

const INK = '#3a2414';
/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's radius. */
function features(r) {
  const f = {}, wide = r * 0.34, y = -r * 0.04;
  const on = (x, h) => Math.sqrt(Math.max(0.01, 1 - (x / r) ** 2 - (h / r) ** 2)) * r;
  const z = on(wide, y);
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ball(r * 0.2, s * wide, y, z - r * 0.07, '#ffffff', { sz: 0.6 }, [1, 1], 16, 12)), false));
  f.middles = made([-1, 1].flatMap((s) => [
    ball(r * 0.125, s * wide * 0.97, y - r * 0.015, z + r * 0.03, '#1c1410', { sz: 0.6 }, [1, 1], 14, 10),
    ball(r * 0.044, s * wide * 0.97 + r * 0.045, y + r * 0.045, z + r * 0.09, '#ffffff', {}, [1, 1], 8, 6),
  ]), false);
  f.open.add(f.middles);
  f.reach = r * 0.075;
  f.happy = made([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(r * 0.13, r * 0.036, 6, 16, Math.PI), matrix: place(s * wide, y - r * 0.05, z + r * 0.03), color: INK })), false);
  const m = on(0, y - r * 0.4) + r * 0.03;
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.036, 6, 20, Math.PI), matrix: place(0, y - r * 0.34, m, { rz: Math.PI }), color: '#8a2a1e' }], false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.26, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.32, m), color: '#5a1612' },
    { geometry: new THREE.CircleGeometry(r * 0.14, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.48, m + r * 0.012, { sy: 0.55 }), color: '#f0707c' },
  ], false);
  const cx = wide * 1.75, cy = y - r * 0.3;
  f.cheeks = made([-1, 1].map((s) => ball(r * 0.11, s * cx, cy, on(cx, cy) - r * 0.02, '#ef9a86', { sz: 0.4 }, [1, 1], 12, 8)), false);
  return f;
}

const SKIN = '#d79b6a', SKIN_DEEP = '#c58957', HAIR = '#2a1a14';
const HEAD = { r: 0.19, up: 0.175 };
const lathe = (points, color, shade = [0.84, 1.04]) =>
  ({ geometry: new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), 30), matrix: place(0, 0, 0), color, shade });

/** A top that flares to its hem, a skirt or shorts-long frock under it if asked, and buttons or stripes. */
const frock = (color, hem = 0.25, flare = 0.2) => lathe([[0.001, hem], [flare - 0.01, hem], [flare, hem + 0.015], [flare - 0.005, hem + 0.05], [0.168, 0.42], [0.135, 0.535], [0.105, 0.59], [0.07, 0.625], [0.001, 0.635]], color);
const shoes = (color) => [-1, 1].map((s) => ball(0.066, s * 0.075, 0.046, 0.034, color, { sy: 0.7, sz: 1.5 }, [0.82, 1.05], 14, 10));
const legs = (color, r = 0.042) => [-1, 1].map((s) => drum(r, r, 0.24, s * 0.075, 0.17, 0, color, {}, 12));
const boots = (color) => [...shoes(color), ...[-1, 1].map((s) => ({ ...drum(0.06, 0.056, 0.13, s * 0.075, 0.105, 0, color, {}, 14), shade: [0.86, 1.05] }))];
/** An arm: a sleeve as long as asked, the rest bare, and a hand. */
const arm = (color, long, cuff, glove) => [
  { geometry: new THREE.CapsuleGeometry(0.034, 0.17, 4, 12), matrix: place(0, -0.115, 0), color: SKIN },
  ...(long > 0 ? [{ geometry: new THREE.CapsuleGeometry(0.045, long, 4, 12), matrix: place(0, -long / 2 - 0.025, 0), color, shade: [0.88, 1.03] }] : []),
  ...(cuff ? [hoop(0.043, 0.013, 0, -long - 0.045, 0, cuff, { rx: Math.PI / 2 })] : []),
  ball(0.048, 0, -0.25, 0, glove ?? SKIN, {}, [0.94, 1.04], 14, 10),
];

/** What is worn in each season: `low` on the body, `arm` on each arm, `top` on the head. */
function clothes() {
  const { r: R, up } = HEAD;
  const WOOL = '#2f6fc4', MUFFLER = '#ffc42e', RAIN = '#ffd02e', STRAW = '#f1cd7e';
  const dome = (r, from, color, lift = 0) => ({ geometry: new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, from), matrix: place(0, up + lift, 0, { rx: -0.22 }), color, shade: [0.88, 1.06] });
  // A fringe, for a head with nothing on it, and a bow of `color` in the hair.
  const fringe = [
    ball(0.055, -0.08, up + R * 0.62, R * 0.66, HAIR, { sy: 0.55, sz: 0.6, rz: 0.35 }, [0.9, 1.4], 12, 8),
    ball(0.058, 0.012, up + R * 0.68, R * 0.66, HAIR, { sy: 0.55, sz: 0.6 }, [0.9, 1.4], 12, 8),
    ball(0.055, 0.1, up + R * 0.6, R * 0.64, HAIR, { sy: 0.55, sz: 0.6, rz: -0.4 }, [0.9, 1.4], 12, 8),
  ];
  const bow = (color) => [ball(0.035, 0.09, up + R * 0.92, 0.07, color, { sz: 0.6, rz: 0.5, sx: 1.5 }, [0.9, 1.05], 12, 8), ball(0.035, 0.155, up + R * 0.72, 0.07, color, { sz: 0.6, rz: 1.3, sx: 1.5 }, [0.9, 1.05], 12, 8)];
  return {
    // The light shirt of spring: short sleeves, a skirt.
    spring: {
      low: [...legs(SKIN_DEEP), ...shoes('#ff6f61'), lathe([[0.001, 0.25], [0.205, 0.25], [0.21, 0.265], [0.15, 0.43], [0.001, 0.43]], '#ff6f61'), frock('#fffaf0', 0.39, 0.158), hoop(0.074, 0.014, 0, 0.617, 0, '#ff6f61', { rx: Math.PI / 2 })],
      arm: arm('#fffaf0', 0.07, '#ff6f61'),
      top: [...fringe, ...bow('#ff6f61')],
    },
    // The cold: a red coat, a woollen cap with a bobble, a muffler, mittens.
    cold: {
      low: [...legs('#34507c', 0.05), ...boots('#8a5636'), frock('#dd4238', 0.25, 0.205), ball(0.02, 0, 0.36, 0.187, '#fff3da', {}, [1, 1], 10, 8), ball(0.02, 0, 0.46, 0.163, '#fff3da', {}, [1, 1], 10, 8),
        hoop(0.088, 0.04, 0, 0.605, 0.005, MUFFLER, { rx: Math.PI / 2 }), { geometry: new THREE.CapsuleGeometry(0.036, 0.17, 4, 10), matrix: place(-0.075, 0.485, 0.142, { rx: -0.2, rz: 0.06, sz: 0.5 }), color: MUFFLER, shade: [0.9, 1.03] },
        { geometry: new THREE.BoxGeometry(0.074, 0.02, 0.042), matrix: place(-0.073, 0.44, 0.153, { rx: -0.2 }), color: '#ef7d1a' }, { geometry: new THREE.BoxGeometry(0.074, 0.02, 0.042), matrix: place(-0.074, 0.49, 0.142, { rx: -0.2 }), color: '#ef7d1a' }],
      arm: arm('#dd4238', 0.15, '#fff3da', WOOL),
      top: [dome(R * 1.13, Math.PI * 0.43, WOOL, 0.012), { geometry: new THREE.TorusGeometry(R * 1.1, 0.03, 10, 32), matrix: place(0, up + 0.055, -0.01, { rx: Math.PI / 2 - 0.22 }), color: '#fffaf0' }, ball(0.056, 0, up + R * 1.24, -0.05, '#fffaf0', {}, [0.9, 1.04], 14, 10)],
    },
    // The heat: a frock with no sleeves and a straw hat.
    hot: {
      low: [...legs(SKIN_DEEP), ...shoes('#2aa7c9'), frock('#38b6d8', 0.27, 0.2), hoop(0.198, 0.013, 0, 0.29, 0, '#ffffff', { rx: Math.PI / 2 }), hoop(0.074, 0.013, 0, 0.617, 0, '#ffffff', { rx: Math.PI / 2 }), ...[[-0.07, 0.4], [0.07, 0.38], [0, 0.49], [-0.1, 0.33], [0.02, 0.335]].map(([x, h]) => ball(0.018, x, h, Math.sqrt(Math.max(0, (0.27 - h * 0.235) ** 2 - x * x)) + 0.006, '#ffffff', { sz: 0.5 }, [1, 1], 10, 8))],
      arm: arm('', 0),
      top: [
        { geometry: new THREE.CylinderGeometry(R * 1.02, R * 1.72, 0.04, 36), matrix: place(0, up + 0.095, -0.02, { rx: -0.12 }), color: STRAW, shade: [1.45, 1.05] },
        { geometry: new THREE.SphereGeometry(R * 1.06, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), matrix: place(0, up + 0.1, -0.02, { rx: -0.12, sy: 0.9 }), color: STRAW, shade: [0.92, 1.05] },
        { geometry: new THREE.CylinderGeometry(R * 1.05, R * 1.09, 0.042, 32, 1, true), matrix: place(0, up + 0.138, -0.026, { rx: -0.12 }), color: '#e5483b' },
      ],
    },
    // The rains: a yellow raincoat with its hood up, and red boots.
    rain: {
      low: [...legs(SKIN_DEEP), ...boots('#e5483b'), frock(RAIN, 0.22, 0.215), hoop(0.074, 0.02, 0, 0.615, 0, '#f0a800', { rx: Math.PI / 2 }), ...[[0.32, 0.203], [0.42, 0.176], [0.52, 0.147]].map(([h, out]) => ball(0.02, 0, h, out, '#e5483b', {}, [1, 1], 10, 8))],
      arm: arm(RAIN, 0.15, '#f0a800'),
      top: [dome(R * 1.13, Math.PI * 0.46, RAIN, 0.012), { geometry: new THREE.TorusGeometry(R * 1.12, 0.018, 8, 32), matrix: place(0, up + 0.035, -0.006, { rx: Math.PI / 2 - 0.22 }), color: '#f0a800' }],
    },
    // After the rains: a light striped sweater and long trousers.
    after: {
      low: [...legs('#5a4a8c', 0.054), ...shoes('#8a5636'), lathe([[0.001, 0.24], [0.13, 0.25], [0.15, 0.3], [0.001, 0.34]], '#5a4a8c'), frock('#25a596', 0.3, 0.17), hoop(0.165, 0.017, 0, 0.315, 0, '#fff3da', { rx: Math.PI / 2 }), hoop(0.163, 0.013, 0, 0.42, 0, '#fff3da', { rx: Math.PI / 2 }), hoop(0.148, 0.013, 0, 0.485, 0, '#fff3da', { rx: Math.PI / 2 }), hoop(0.076, 0.022, 0, 0.615, 0, '#1d8579', { rx: Math.PI / 2 })],
      arm: arm('#25a596', 0.15, '#fff3da'),
      top: [...fringe, ...bow('#ffc42e')],
    },
  };
}

/** The child, one metre tall before `CHILD.tall`; the group's place is the ground under its feet. */
function makeChild() {
  const { r: R, up } = HEAD;
  const group = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  group.add(body); body.add(head);
  head.position.set(0, 0.62, 0);
  head.add(made([
    ball(R, 0, up, 0, SKIN, {}, [0.9, 1.05], 32, 24),
    ball(0.042, -R * 0.97, up - 0.015, 0, SKIN_DEEP, { sx: 0.6 }, [1, 1], 10, 8),
    ball(0.042, R * 0.97, up - 0.015, 0, SKIN_DEEP, { sx: 0.6 }, [1, 1], 10, 8),
    { geometry: new THREE.SphereGeometry(R * 1.045, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.47), matrix: place(0, up, 0, { rx: -0.5 }), color: HAIR, shade: [0.9, 1.5] },
    // A bunch low at each side, so that a cap or a hat sits over them.
    ...[-1, 1].flatMap((s) => [ball(0.058, s * R * 1.13, up - R * 0.28, -0.035, HAIR, { sy: 1.25 }, [0.9, 1.5], 14, 10), ball(0.04, s * R * 1.17, up - R * 0.72, -0.035, HAIR, { sy: 1.2 }, [0.9, 1.4], 12, 8)]),
    ball(0.016, 0, up - R * 0.2, R * 0.985, SKIN_DEEP, {}, [1, 1], 8, 6),
  ]));
  const looks = new THREE.Group(), f = features(R);
  looks.position.set(0, up, 0);
  for (const piece of [f.open, f.happy, f.smile, f.laugh, f.cheeks]) looks.add(piece);
  head.add(looks);
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group(), hand = new THREE.Object3D();
    shoulder.position.set(s * 0.128, 0.553, 0);
    hand.position.set(0, -0.25, 0);
    shoulder.add(hand);
    shoulder.userData.hand = hand;
    body.add(shoulder);
    return shoulder;
  });
  const wear = {};
  for (const [name, { low, arm: sleeve, top }] of Object.entries(clothes())) {
    const pieces = [[body, low], [head, top], [arms[0], sleeve], [arms[1], sleeve]].map(([where, parts]) => { const mesh = made(parts); where.add(mesh); return mesh; });
    wear[name] = pieces;
  }
  group.scale.setScalar(CHILD.tall);
  return { group, body, head, face: f, arms, wear };
}

/** The umbrella: its place is the grip; the shaft goes up from it, and the canopy opens and shuts. */
const SHADE = { long: 0.9, wide: 0.5, dome: 0.27 };
function makeUmbrella() {
  const { long: L, wide: R, dome } = SHADE, group = new THREE.Group(), RED = '#e5483b', DEEP = '#b9302a';
  group.add(made([
    rod([0, -0.1, 0], [0, L + 0.05, 0], 0.014, '#f6efe4', 8),
    { geometry: new THREE.TorusGeometry(0.045, 0.019, 8, 16, Math.PI), matrix: place(0.045, -0.1, 0, { rz: Math.PI }), color: DEEP },
    ball(0.026, 0, L + 0.055, 0, DEEP, {}, [1, 1], 10, 8),
  ]));
  const canopy = new THREE.Group(), panels = [];
  canopy.position.y = L;
  for (let i = 0; i < 8; i += 1) {
    const g = new THREE.SphereGeometry(R, 6, 8, (i * Math.PI) / 4, Math.PI / 4, 0, Math.PI / 2);
    g.translate(0, -R, 0);
    panels.push({ geometry: g, matrix: place(0, 0, 0, { sy: dome / R }), color: i % 2 ? '#fff8ee' : RED, shade: [0.86, 1.06] });
  }
  const mesh = made(panels);
  canopy.add(mesh);
  group.add(canopy);
  return { group, canopy };
}

/* --------------------------------------------------------- a page turning -- */

const ACROSS = 6, DOWN = 36;
/** A page as a sheet that can be rolled: held at its top edge, which is y = 0. */
function sheetGeometry() {
  const g = new THREE.PlaneGeometry(CAL.wide, CAL.tall, ACROSS, DOWN);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(1), 3));
  return g;
}
/** Fold the sheet up at `line` metres under its top (a little higher at the child's side, where it is held), with a bend `r` round. */
function fold(g, line, r, skew) {
  const at = g.getAttribute('position'), tint = g.getAttribute('color');
  for (let j = 0, n = 0; j <= DOWN; j += 1) {
    for (let i = 0; i <= ACROSS; i += 1, n += 1) {
      const u = (i / ACROSS - 0.5) * CAL.wide, s = (j / DOWN) * CAL.tall;
      const here = Math.max(0, line + (i / ACROSS - 0.5) * skew), d = s - here;
      let y = -s, z = 0, k = 1;
      if (d > 0) {
        const a = d / r;
        if (a < Math.PI) { y = -here - r * Math.sin(a); z = r * (1 - Math.cos(a)); k = 0.8 + 0.2 * Math.abs(Math.cos(a)); }
        else { y = -here + d - Math.PI * r; z = 2 * r; }
      }
      at.setXYZ(n, u, y, z);
      tint.setXYZ(n, k, k, k);
    }
  }
  at.needsUpdate = true; tint.needsUpdate = true;
}

/* ----------------------------------------------------------------- play -- */

const RAINING = { drops: 64, speed: 2.1, top: 3.5 };
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);
const still = new THREE.Matrix4(), point = new THREE.Vector3();
function chance(seed) { let k = seed; return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; }; }

AFRAME.registerComponent('yearcalendar', {
  schema: {
    /** The twelve months, in order: each one's Hindi, short name and colour. */
    hindi: { type: 'array', default: [] },
    short: { type: 'array', default: [] },
    colors: { type: 'array', default: [] },
    /** The word on the cover, and the last word's Hindi. */
    cover: { type: 'string', default: '' },
    whole: { type: 'string', default: '' },
    /** The ids of the solid names, a step each, and how long each step is, in seconds. */
    words: { type: 'array', default: [] },
    lengths: { type: 'array', default: [] },
  },

  init() {
    const { hindi: names, short, colors } = this.data;
    this.months = names.map((name, i) => ({ hindi: name, short: short[i], color: colors[i] }));
    this.lengths = this.data.lengths.map(Number);
    const root = this.root = new THREE.Group();

    this.pages = Object.fromEntries(Object.entries(PAGE).map(([name, colour]) => [name, new THREE.Color(colour)]));
    this.page = quiet(new THREE.Mesh(new THREE.SphereGeometry(38, 24, 16), bare({ color: PAGE.warm, side: THREE.BackSide, depthWrite: false })));
    this.page.renderOrder = -9;
    root.add(this.page);

    // The stand, and the step along its front for the row.
    root.add(made([
      { geometry: slab(STAND.wide, STAND.front - STAND.back, TOP - 0.02, 0.4), matrix: place(0, TOP, (STAND.front + STAND.back) / 2), color: '#fffaf2', shade: [0.86, 1] },
      { geometry: slab(STEP.wide, STEP.front - STAND.front + 0.4, LEDGE - 0.02, 0.17), matrix: place(0, LEDGE, (STEP.front + STAND.front - 0.4) / 2), color: '#f7ead6', shade: [0.86, 1] },
    ], false, true));

    this.calendar = this.makeCalendar();
    this.child = makeChild();
    this.umbrella = makeUmbrella();
    root.add(this.calendar.group, this.child.group, this.umbrella.group);

    // The light that runs along the row.
    const glow = picture(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,214,60,1)'); g.addColorStop(0.5, 'rgba(255,222,110,0.75)'); g.addColorStop(1, 'rgba(255,240,190,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
    this.light = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bare({ map: glow, transparent: true, depthWrite: false })));
    this.light.visible = false;
    root.add(this.light);

    // The rain: behind the calendar and the child, and on the umbrella.
    const tear = new THREE.LatheGeometry([[0.001, -1], [0.55, -0.85], [0.9, -0.45], [1, 0], [0.82, 0.55], [0.45, 1.3], [0.14, 2.1], [0.001, 2.45]].map(([r, h]) => new THREE.Vector2(r, h)), 8);
    this.drops = quiet(new THREE.InstancedMesh(tear, bare({ color: '#eef6ff' }), RAINING.drops));
    this.beads = quiet(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), bare({ color: '#eef6ff' }), RAINING.drops * 2));
    this.drops.frustumCulled = this.beads.frustumCulled = false;
    root.add(this.drops, this.beads);
    const random = chance(11);
    this.fall = Array.from({ length: RAINING.drops }, (_, i) => {
      const over = i % 6 === 0; // one in six falls on the umbrella
      const a = random() * 6.28, d = Math.sqrt(random()) * SHADE.wide * 0.92;
      return {
        over, dx: Math.cos(a) * d, dz: Math.sin(a) * d,
        x: (frac(i * 0.5698) * 2 - 1) * (STAND.wide / 2 - 0.2), z: lerp(STAND.back + 0.05, -2.78, random()),
        phase: frac(i * 0.7549), every: 1.85 + random() * 0.2, turn: random() * 6.28,
      };
    });

    // What is written waits for its two faces.
    this.small = [];
    this.faces = [];
    Promise.all([loadOutlines(), face().catch((error) => console.error('[yearcalendar] could not load the writing face', error))]).then(([outlines]) => {
      if (this.left) return;
      this.faces = [coverPage(outlines, this.data.cover), ...this.months.map((m, i) => monthPage(outlines, m, i)), coverPage(outlines, this.data.cover)];
      this.backs = [new THREE.Color('#dfe8fb'), ...this.months.map((m) => new THREE.Color(m.color).lerp(new THREE.Color('#ffffff'), 0.74)), new THREE.Color('#dfe8fb')];
      const plane = new THREE.PlaneGeometry(CAL.wide, CAL.tall);
      this.small = this.months.map((m, i) => {
        const group = new THREE.Group();
        const front = quiet(new THREE.Mesh(plane, bare({ map: smallPage(outlines, m, i) })), true);
        const back = quiet(new THREE.Mesh(plane, bare({ color: this.backs[i + 1], side: THREE.BackSide })));
        group.add(front, back);
        group.visible = false;
        root.add(group);
        return group;
      });
      this.card = card(this.data.whole, BLUE, 0.235);
      this.card.position.set(0, 1.955, -2.12);
      this.card.visible = false;
      root.add(this.card);
    });

    this.el.setObject3D('life', root);
  },

  /** The calendar: an easel, a block of pages, the page in front, the page that turns, and the twelve that fan out. */
  makeCalendar() {
    const { wide: W, tall: H, foot, bar } = CAL, WOOD = '#e0a565', DEEP = '#b87740';
    const group = new THREE.Group(), cy = foot + H / 2;
    group.add(made([
      { geometry: board(W + 0.1, H + bar + 0.06, 0.05, 0.07), matrix: place(0, cy + bar / 2 - 0.01, -0.13), color: WOOD, shade: [0.92, 1.04] },
      ...[-1, 1].map((s) => rod([s * W * 0.4, 0.02, -0.02], [s * W * 0.33, 0.4, -0.14], 0.038, DEEP, 10)),
      ...[-1, 1].map((s) => ball(0.045, s * W * 0.4, 0.035, -0.015, DEEP, {}, [0.9, 1], 12, 8)),
      rod([0, 0.02, -0.5], [0, H * 0.8, -0.15], 0.03, DEEP, 8),
      // The bar that holds the pages at their top.
      { geometry: board(W + 0.04, bar, 0.1, 0.05), matrix: place(0, foot + H + bar / 2 - 0.02, 0.03), color: DEEP, shade: [0.9, 1.08] },
      ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.03, 12, 8), matrix: place(s * W * 0.36, foot + H + bar / 2 - 0.02, 0.085, { sz: 0.6 }), color: '#ffe2a8' })),
    ]));
    this.block = made([{ geometry: new THREE.BoxGeometry(W - 0.01, H, 0.1), matrix: place(0, cy, -0.05), color: '#f3e9d6' }]);
    group.add(this.block);
    this.front = quiet(new THREE.Mesh(new THREE.PlaneGeometry(W, H), bare({ color: '#ffffff' })));
    this.front.position.set(0, cy, 0.004);
    group.add(this.front);
    // The sheet: its front is the page's face, its back plain paper of a pale tint of it.
    this.sheet = new THREE.Group();
    this.rolling = sheetGeometry();
    this.sheetFront = quiet(new THREE.Mesh(this.rolling, bare({ vertexColors: true })));
    this.sheetBack = quiet(new THREE.Mesh(this.rolling, bare({ vertexColors: true, side: THREE.BackSide })));
    this.sheetFront.frustumCulled = this.sheetBack.frustumCulled = false;
    this.sheet.add(this.sheetFront, this.sheetBack);
    this.sheet.visible = false;
    group.add(this.sheet);
    // The fan: twelve coloured pages that turn about the middle of their foot.
    this.fan = this.months.map((m, i) => {
      const mesh = made([{ geometry: board(W - 0.02, H - 0.02, 0.002, 0.05, 0), matrix: place(0, H / 2, 0), color: m.color, shade: [0.98, 1] }], false);
      mesh.position.set(0, foot, -0.02 - 0.006 * i);
      mesh.visible = false;
      group.add(mesh);
      return mesh;
    });
    return { group };
  },

  tick() {
    const step = Math.min(14, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    const w = this.w = heard();
    const month = step >= 2 && step <= 13 ? step - 1 : 0; // 1 is January
    const pace = step === 14 ? 0.62 : 1;
    // When this step's page starts to turn; the hello has none.
    const from = step === 1 ? Infinity : step === 2 ? w.first : step === 14 ? 0 : w.turn;
    this.turnFrom = from;

    this.season(step, t, w, from);
    this.names(step, t, w);
    this.turning(step, t, now, w, month, from, pace);
    this.row(step, t, now, w, from, pace);
    this.act(step, t, now, w, month, from);
    this.rain(step, t, now, from);
  },

  /** Which season it was before this step, which it is after, and how far the page has gone from one to the other. */
  season(step, t, w, from) {
    const of = (n) => (n === 1 ? 'warm' : n === 14 ? 'warm' : SEASON[n - 2]);
    const was = step === 1 ? 'warm' : of(step - 1), is = of(step);
    const start = step === 14 ? w.year - 0.2 : from + 0.25;
    const k = was === is ? 1 : smooth((t - start) / 0.9);
    this.page.material.color.copy(this.pages[was]).lerp(this.pages[is], k);
    this.page.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    // The clothes change behind one quick turn on the spot.
    this.change = was === is ? 9 : (t - start - 0.35) / 0.6;
    this.wearing = this.change < 0.5 ? was : is;
    const outfit = WEAR[this.wearing];
    for (const [name, pieces] of Object.entries(this.child.wear)) for (const mesh of pieces) mesh.visible = name === outfit;
  },

  /** The solid name of the step comes down on its word. */
  names(step, t, w) {
    const { words } = this.data;
    const said = step === 1 ? w.title : step === 2 ? w.jan : step === 14 ? w.year + 0.15 : w.name;
    this.solid ??= words.map((id) => document.getElementById(id));
    const el = this.solid[step - 1] ??= document.getElementById(words[step - 1]);
    const k = popped(t, said - 0.08, 0.35);
    if (el?.object3D) { el.object3D.scale.setScalar(Math.max(0.0001, k)); }
    if (this.card) {
      this.card.visible = step === 14 && k > 0.01;
      this.card.scale.setScalar(Math.max(0.0001, popped(t, said + 0.1, 0.35)));
    }
  },

  /** The calendar itself: how it stands, what page is in front, and the page on its way over. */
  turning(step, t, now, w, month, from, pace) {
    const { group } = this.calendar;
    let x = CAL.x, y = TOP, size = 1, lean = 0;
    if (step === 1) {
      // It hops in from the right, three hops.
      const k = clamp01((t - 0.15) / 1.35);
      x = lerp(2.1, CAL.x, k); size = lerp(0.55, 1, smooth(k * 1.2));
      y += k < 1 ? 0.2 * Math.abs(Math.sin(k * 3 * Math.PI)) * (1 - 0.5 * k) : 0;
      lean = k < 1 ? 0.07 * Math.sin(k * 3 * Math.PI) : 0;
      y += 0.02 * jumps(t, w.title, 1, 0.4);
    }
    if (step === 14) {
      // Its last page gone, it goes back to make room for the year.
      const k = smooth((t - w.year + 0.35) / 0.45);
      size = 1 - k; 
    } else if (month) lean = 0.012 * Math.sin((t - from) * 9) * during(t, from, from + 1, 0.2);
    group.visible = size > 0.08;
    group.position.set(x, y, CAL.z - (1 - size) * 0.4);
    group.scale.setScalar(Math.max(0.001, size));
    group.rotation.z = lean;

    // The block gets thinner as the year goes.
    const gone = step === 1 ? 0 : step === 14 ? 12 : month - (t < from + ROLL ? 1 : 0);
    this.block.scale.z = 1 - 0.07 * gone;
    this.front.position.z = 0.004;
    if (!this.faces.length) { this.front.visible = false; return; }
    this.front.visible = true;
    const since = (t - from) / pace, over = since >= ROLL + LOOSE;
    const old = step === 1 ? 0 : step - 2, next = step === 1 ? 0 : step - 1;
    const shown = this.faces[step === 1 || since <= 0 ? old : next];
    if (this.front.material.map !== shown) { this.front.material.map = shown; this.front.material.needsUpdate = true; }

    const { sheet } = this;
    sheet.visible = step > 1 && since > 0 && !over;
    if (sheet.visible) {
      const m = this.sheetFront.material;
      if (m.map !== this.faces[old]) { m.map = this.faces[old]; m.needsUpdate = true; }
      this.sheetBack.material.color.copy(this.backs[old]);
      const a = clamp01(since / ROLL), b = smooth((since - ROLL) / LOOSE);
      const line = b > 0 ? lerp(0.36, 0, b) * CAL.tall : lerp(1, 0.36, a * (0.55 + 0.45 * a)) * CAL.tall;
      fold(this.rolling, line, lerp(0.13, 0.012, b), 0.42 * Math.sin(Math.PI * Math.min(1, a * 0.9 + 0.1)) * (1 - b));
      sheet.scale.setScalar(lerp(1, 0.42, b));
      sheet.position.set(1.15 * b, CAL.foot + CAL.tall - 0.5 * b, 0.014 + 0.2 * b);
    }

    // The twelve pages: out like a hand of cards, and shut again. A peep of them as the word is said in the hello.
    let open = 0;
    if (step === 1) open = 0.3 * during(t, w.title - 0.1, w.title + 1.5, 0.4);
    if (step === 2) open = 1;
    this.fan.forEach((mesh, i) => {
      let k = open;
      if (step === 2) k = smooth((t - w.fan - 0.028 * i) / 0.4) * (1 - smooth((t - w.shut) / 0.35));
      mesh.visible = k > 0.002;
      mesh.rotation.z = -(i + 1) * 4.1 * DEG * k;
    });
  },

  /** The small pages: the one flying to its place, those that stand in the row, and all twelve at the end. */
  row(step, t, now, w, from, pace) {
    const k0 = ROW.tall / CAL.tall;
    this.light.visible = false;
    this.small.forEach((group, i) => {
      const lands = i + 3; // the step in which this month's page is turned
      const x1 = slotX(i), y1 = LEDGE + ROW.tall / 2 + 0.004;
      let on = step > lands, size = k0, x = x1, y = y1, z = ROW.z, rx = -0.1;
      if (step === lands) {
        const f = ((t - from) / pace - ROLL - LOOSE) / FLY;
        on = f >= 0;
        if (f < 1) {
          const e = smooth(f), a = (1 - e) ** 3, b = 3 * e * (1 - e) ** 2, c = 3 * e * e * (1 - e), d = e ** 3;
          const x0 = CAL.x + 1.15, y0 = PAGE_TOP - 0.5 + CAL.tall * 0.21;
          x = a * x0 + b * 1.6 + c * 1.4 + d * x1; y = a * y0 + b * 1.8 + c * 0.62 + d * y1; z = lerp(CAL.z + 0.22, ROW.z, e);
          size = lerp(0.42, k0, smooth(f * 1.15)); rx = lerp(-Math.PI, -0.1, smooth(f * 1.6));
        } else y += 0.05 * bump(t, from + (ROLL + LOOSE + FLY) * pace, 0.3);
      }
      if (step === 14 && on) {
        // The light runs along the row; each page hops as it comes to it.
        const mine = lerp(w.from, w.to, i / 11), hop = bump(t, mine - 0.05, 0.38);
        if (t > mine - 0.05 || i < 11) { y += 0.11 * hop; size *= 1 + 0.12 * hop; z += 0.05 * hop; }
        // And then up, round the child.
        const raw = clamp01((t - w.year + 0.15 - 0.015 * i) / 0.95), e = smooth(raw);
        if (e > 0) {
          const col = i % 6, side = col < 3 ? -1 : 1, place3 = col < 3 ? 2 - col : col - 3;
          const gx = side * (ROUND.gap / 2 + ROUND.wide / 2 + place3 * (ROUND.wide + 0.025)), gy = ROUND.high[i < 6 ? 0 : 1];
          const beat = 0.02 * Math.sin(now * 3 - col * 0.7) * smooth((t - w.year - 1) / 0.5);
          // Out to its own side first, low, and then up: none passes over the child's face.
          x = lerp(x, gx, smooth(raw * 2.1)); y = lerp(y, gy + beat, smooth((raw - 0.32) / 0.68)); z = lerp(z, ROUND.z, e);
          size = lerp(size, ROUND.wide / CAL.wide, smooth((raw - 0.25) / 0.7)); rx = lerp(rx, 0, e);
        }
      }
      group.visible = on;
      if (!on) return;
      group.position.set(x, y, z);
      group.scale.setScalar(size);
      group.rotation.x = rx;
    });
    if (step === 14 && this.small.length) {
      const k = clamp01((t - w.from) / (w.to - w.from)), shine = during(t, w.from - 0.15, w.to + 0.35, 0.15);
      this.light.visible = shine > 0.01;
      this.light.position.set(lerp(slotX(0), slotX(11), k), LEDGE + 0.2, ROW.z - 0.03);
      this.light.scale.setScalar(0.62);
      this.light.material.opacity = shine;
    }
  },

  /** What the child does. */
  act(step, t, now, w, month, from) {
    const { child, umbrella } = this, [left, right] = child.arms;
    // Arms: degrees out from the side, and forward. Head: up and to the side, in radians.
    let leftOut = 10, leftFore = 0, rightOut = 10, rightFore = 0, up = 0, side = 0, hop = 0, laugh = false, happy = false, x = CHILD.x, lean = 0;
    const season = this.wearing, wet = season === 'rain';

    // To take a page: the hand is on it before the step begins, goes up with it, and lets go.
    const ends = this.lengths[step - 1] ?? 99;
    const reach = step < 14 && step > 1 ? smooth((t - ends + 0.75) / 0.6) : 0;
    const turned = t - from, hold = step === 1 ? 0 : step === 2 ? during(t, from - 0.5, from + 0.7, 0.3) : 1 - smooth((turned - 0.5) / 0.35);
    if (step > 1) {
      const high = lerp(56, 158, smooth(turned / 0.5));
      rightOut = lerp(rightOut, high, hold); rightFore = 10 * hold;
      side = 0.65 * hold; up = lerp(-0.1, 0.3, smooth(turned / 0.5)) * hold;
      lean = -0.07 * hold * (1 - smooth(turned / 0.5));
    }
    rightOut = lerp(rightOut, 56, reach); rightFore = lerp(rightFore, 10, reach); side = lerp(side, 0.65, reach); up = lerp(up, -0.1, reach); lean = lerp(lean, -0.07, reach);

    if (step === 1) {
      const waving = during(t, 0.25, 2.2, 0.35);
      leftOut = lerp(10, 118 + 18 * Math.sin(t * 8), waving); leftFore = 22 * waving;
      hop = 0.05 * jumps(t, 0.4, 2);
      laugh = waving > 0.4;
      // Then the hand shows the calendar.
      const show = during(t, w.title - 0.2, 7, 0.4);
      rightOut = lerp(10, 82, show); rightFore = 12 * show;
      side = 0.5 * during(t, w.title - 0.2, w.title + 1.4, 0.4);
      if (t > w.title && t < w.title + 1.6) { laugh = true; hop += 0.05 * jumps(t, w.title, 2); }
    }
    if (step === 2) {
      const wow = during(t, w.fan, w.shut + 0.2, 0.3);
      leftOut = lerp(leftOut, 118, wow); side += 0.5 * wow * (1 - hold); up += 0.12 * wow; laugh = wow > 0.4;
      hop = 0.05 * jumps(t, w.fan + 0.1, 3, 0.4);
    }
    if (month) {
      // The month is said: a hop, and the hand shows its page. Then what the weather makes one do.
      const said = month === 1 ? w.jan : w.name, end = ends - 0.8;
      const show = during(t, said + 0.75, said + 1.9, 0.3) * (1 - reach);
      rightOut = lerp(rightOut, 86, show); rightFore = lerp(rightFore, 14, show); side = lerp(side, 0.35, show);
      laugh ||= t > said + 0.1 && t < said + 1.9;
      hop += 0.055 * jumps(t, said + 0.75, 2, 0.4);
      const own = during(t, said + 2.0, end, 0.3) * (1 - reach);
      if (season === 'cold') { // a hug against the cold
        leftFore = lerp(leftFore, 62, own); leftOut = lerp(leftOut, -34, own); rightFore = lerp(rightFore, 62, own); rightOut = lerp(rightOut, -34, own);
        lean += 0.02 * Math.sin(t * 24) * own; happy = own > 0.5;
      } else if (season === 'hot') { // a hand to the brim, a look at the sun
        leftOut = lerp(leftOut, 152, own); up += 0.22 * own; laugh ||= own > 0.5;
      } else if (wet) { // a hand out, to feel the drops
        rightOut = lerp(rightOut, 74, own); rightFore = lerp(rightFore, 30, own); up += 0.2 * own; laugh ||= own > 0.5; happy = own > 0.6 && t < end - 0.3;
      } else { // a wave
        leftOut = lerp(leftOut, 118 + 16 * Math.sin(t * 8), own); laugh ||= own > 0.5;
      }
    }
    if (step === 14) {
      // Eyes along the row; then to the middle, and jumps for the whole year.
      const look = during(t, w.from - 0.1, w.to + 0.4, 0.2), k = clamp01((t - w.from) / (w.to - w.from));
      side = lerp(side, lerp(0.1, 0.75, k), look); up = lerp(up, -0.22, look);
      const go = smooth((t - w.year + 0.15) / 0.6);
      x = lerp(CHILD.x, 0, go);
      const joy = smooth((t - w.year - 0.35) / 0.3);
      hop = 0.12 * bump(t, w.year - 0.15, 0.6) + 0.09 * jumps(t, w.year + 0.55, 5, 0.52) * (t < 6.2 ? 1 : 0);
      leftOut = rightOut = lerp(rightOut, 122 + 14 * Math.sin(t * 9), joy); rightFore *= 1 - joy;
      if (go > 0.3) { laugh = true; happy = t < w.year + 1.6; }
    }

    // The umbrella: up in the far hand through the rains, opened as the clothes change.
    const c = this.change;
    let open = 0;
    if (wet) open = c > 2 ? 1 : popped(c, 0.9, 0.7);
    if (wet) { leftOut = lerp(leftOut, 96, Math.min(1, open)); leftFore = 6; }
    const spin = c > 0 && c < 1 ? smooth(c) * Math.PI * 2 : 0;

    left.rotation.set(-leftFore * DEG, 0, -leftOut * DEG);
    right.rotation.set(-rightFore * DEG, 0, rightOut * DEG);
    child.group.position.set(x, TOP, CHILD.z);
    child.group.rotation.y = spin;
    child.body.position.y = hop + 0.005 * Math.sin(now * 2.2);
    child.body.rotation.z = lean;
    child.head.rotation.set(-up, side, 0.03 * Math.sin(now * 0.9));
    const f = child.face;
    f.open.visible = !happy; f.happy.visible = happy;
    f.laugh.visible = laugh; f.smile.visible = !laugh;
    f.middles.position.set(clamp01(Math.abs(side) / 0.5) * Math.sign(side) * f.reach, clamp01(Math.abs(up) / 0.4) * Math.sign(up) * f.reach * 0.7, 0);

    umbrella.group.visible = open > 0.02;
    this.cover = null;
    if (umbrella.group.visible) {
      this.root.updateMatrixWorld(true);
      left.userData.hand.getWorldPosition(point);
      this.root.worldToLocal(point);
      umbrella.group.position.copy(point); umbrella.group.position.z -= 0.24;
      const tilt = -0.34;
      umbrella.group.rotation.z = tilt;
      umbrella.canopy.scale.set(Math.max(0.05, open), Math.max(0.3, open), Math.max(0.05, open));
      this.cover = { x: point.x - Math.sin(tilt) * SHADE.long, y: point.y + Math.cos(tilt) * SHADE.long, z: point.z - 0.24 };
    }
  },

  /** The rain: a few soft drops, and the two beads each breaks into where it lands. */
  rain(step, t, now, from) {
    const { drops, beads, fall, cover } = this;
    const starts = step === 8, stops = step === 11;
    const any = (step >= 8 && step <= 10) || (stops && t < from + 1.4);
    drops.visible = beads.visible = any;
    if (!any) return;
    fall.forEach((drop, i) => {
      const since = frac(now / drop.every + drop.phase) * drop.every;
      const born = t - since; // when in the step this drop set out
      let seen = !(starts && born < from + 0.3) && !(stops && born > from + 0.2);
      let { x, z } = drop, ground = TOP;
      if (drop.over) {
        if (cover) { x = cover.x + drop.dx; z = cover.z + drop.dz; ground = cover.y - SHADE.dome * (1 - Math.sqrt(Math.max(0, 1 - (Math.hypot(drop.dx, drop.dz) / SHADE.wide) ** 2))); } else seen = false;
      }
      const takes = (RAINING.top - ground) / RAINING.speed, after = since - takes;
      if (seen && after < 0) { still.makeScale(0.024, 0.024, 0.024).setPosition(x, RAINING.top - RAINING.speed * since, z); drops.setMatrixAt(i, still); } else drops.setMatrixAt(i, NOWHERE);
      for (const s of [0, 1]) {
        if (seen && after >= 0 && after < 0.34) {
          const k = after / 0.34, way = drop.turn + s * Math.PI, size = 0.016 * (1 - k * 0.7);
          still.makeScale(size, size, size).setPosition(x + Math.cos(way) * 0.12 * k, ground + 0.02 + 0.4 * k * (1 - k), z + Math.sin(way) * 0.12 * k);
          beads.setMatrixAt(i * 2 + s, still);
        } else beads.setMatrixAt(i * 2 + s, NOWHERE);
      }
    });
    drops.instanceMatrix.needsUpdate = true;
    beads.instanceMatrix.needsUpdate = true;
  },

  remove() {
    this.left = true;
    const shared = flatMaterial();
    this.root.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      if (object.material !== shared) { object.material.map?.dispose?.(); object.material.dispose(); }
    });
    this.faces.forEach((map) => map.dispose());
    this.el.removeObject3D('life');
  },
});
