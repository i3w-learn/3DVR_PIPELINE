/**
 * The twelve things of the classroom, built big, like clean toys.
 *
 * A blackboard on its easel, sticks of chalk, a duster, a sloping desk, a
 * bench, a school bag, a book, a pencil, an eraser, a clock, a dustbin with
 * a swinging lid and a ceiling fan; and what they are used with: a notebook,
 * three small books, a ball of paper and a loose sheet. No maker's name or
 * mark is on any of them.
 *
 * Every thing stands with the middle of its foot at the origin and its front
 * to +z, in metres. What is long (a chalk, the pencil) has its writing tip at
 * the origin and its body along +x, so it can be held by the tip's place.
 * What moves is in `userData`.
 *
 * Chalk marks and pencil marks are `slate`: a clear sheet over the board (or
 * the page) on which strokes are drawn as far as they have been written, and
 * rubbed out as far as they have been rubbed.
 *
 * Registers nothing; kakshanatak.js uses it.
 */

import { mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;

/** One matte paint for every thing. Its colours are not toned down, so red stays red and yellow stays yellow. */
let paint = null;
const matte = () => (paint ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, toneMapped: false }));

/* ------------------------------------------------------------- drawing -- */

export const box = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });
export const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 24) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });
export const ball = (r, x, y, z, color, turn = {}) => ({ geometry: new THREE.SphereGeometry(r, 16, 12), matrix: place(x, y, z, turn), color, shade: [0.88, 1.05] });
export const hoop = (r, thick, x, y, z, color, turn = {}, arc = TAU, around = 32) => ({ geometry: new THREE.TorusGeometry(r, thick, 8, around, arc), matrix: place(x, y, z, turn), color });

/** A shape pulled out `d` deep with soft edges, its middle (front to back) at the origin of the matrix. */
function thick(shape, d, matrix, color, edge = Math.min(0.03, d * 0.25), curves = 6) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: d - edge * 2, bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 2, curveSegments: curves });
  geometry.translate(0, 0, -(d - edge * 2) / 2);
  return { geometry, matrix, color };
}

/** A box with round corners, `d` deep, its middle at the origin of the matrix. */
export function pad(w, h, d, r, x, y, z, color, turn = {}) {
  const s = new THREE.Shape(), a = w / 2, b = h / 2;
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false);
  s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false);
  s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false);
  return thick(s, d, place(x, y, z, turn), color, Math.min(0.025, d * 0.25, r * 0.6), 3);
}

/** Parts as one thing of matte colour. */
export function made(parts, { casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), matte());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}

/** A canvas and the picture made of it; `draw(paint)` paints it afresh. */
export function picture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const c = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const draw = (how) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; how(c, width, height); map.needsUpdate = true; };
  if (paint) draw(paint);
  return { map, draw };
}

/** A flat picture standing up, which the light falls on. */
export function sheet(w, h, map, { clear = false, side = THREE.FrontSide } = {}) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0, side, transparent: clear, depthWrite: !clear, toneMapped: false, ...(clear ? {} : { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.16 }) }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = true;
  if (clear) mesh.renderOrder = 2;
  return mesh;
}

const group = (...things) => { const g = new THREE.Group(); g.add(...things); return g; };

/* ------------------------------------------------- strokes that are written -- */

/** A stroke is a list of points; `line` goes straight through its corners, `bow` round part of an ellipse (angles in turns of a circle, 0 to the right, anticlockwise). */
export const line = (...corners) => {
  const out = [];
  for (let i = 0; i < corners.length - 1; i += 1) {
    const [ax, ay] = corners[i], [bx, by] = corners[i + 1], n = 14;
    for (let j = i ? 1 : 0; j <= n; j += 1) out.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n]);
  }
  return out;
};
export const bow = (x, y, rx, ry, from, to, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * TAU; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });

/** Strokes with their lengths, so they can be written at one speed. The pen crosses from one to the next in the air (a third of the way counts as time). */
export function writing(strokes) {
  const legs = [];
  let total = 0, last = null;
  for (const points of strokes) {
    if (last) { const d = Math.hypot(points[0][0] - last[0], points[0][1] - last[1]) * 0.35; legs.push({ from: total, long: d, air: [last, points[0]] }); total += d; }
    const at = [0];
    for (let i = 1; i < points.length; i += 1) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    legs.push({ from: total, long: at[at.length - 1], points, at });
    total += at[at.length - 1];
    last = points[points.length - 1];
  }
  return { legs, total };
}

/** Where the pen is when `k` (0 to 1) of it is written, and whether it touches. */
export function penAt(work, k) {
  const d = Math.max(0, Math.min(1, k)) * work.total;
  let leg = work.legs[0];
  for (const one of work.legs) if (d >= one.from) leg = one;
  const along = Math.min(leg.long, d - leg.from);
  if (leg.air) { const e = leg.long ? along / leg.long : 1; return { x: leg.air[0][0] + (leg.air[1][0] - leg.air[0][0]) * e, y: leg.air[0][1] + (leg.air[1][1] - leg.air[0][1]) * e, down: false }; }
  let i = 1;
  while (i < leg.at.length - 1 && leg.at[i] < along) i += 1;
  const e = (along - leg.at[i - 1]) / Math.max(1e-6, leg.at[i] - leg.at[i - 1]), a = leg.points[i - 1], b = leg.points[i];
  return { x: a[0] + (b[0] - a[0]) * e, y: a[1] + (b[1] - a[1]) * e, down: true };
}

/**
 * A clear sheet to write on. `write(list)` draws each { work, k, color, wide,
 * rub }: as much as `k` of the strokes; a `rub` takes away instead.
 */
export function slate(w, h, { px = 640, grain = false } = {}) {
  const W = Math.round(w * px), H = Math.round(h * px), p = picture(W, H);
  const mesh = sheet(w, h, p.map, { clear: true });
  let speckle = null;
  if (grain) {
    speckle = document.createElement('canvas'); speckle.width = speckle.height = 128;
    const c = speckle.getContext('2d');
    let n = 7;
    for (let i = 0; i < 700; i += 1) { n = (n * 16807) % 2147483647; const x = n % 128; n = (n * 16807) % 2147483647; const y = n % 128; c.fillStyle = `rgba(0,0,0,${0.15 + (n % 5) * 0.08})`; c.fillRect(x, y, 1.6, 1.6); }
  }
  let last = '';
  mesh.userData.write = (list) => {
    const key = list.map((one) => `${one.id}:${Math.round(one.k * 400)}`).join();
    if (key === last) return;
    last = key;
    p.draw((c) => {
      c.clearRect(0, 0, W, H);
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (const { work, k, color, wide, rub } of list) {
        if (k <= 0) continue;
        c.globalCompositeOperation = rub ? 'destination-out' : 'source-over';
        c.strokeStyle = rub ? '#000' : color; c.lineWidth = wide * px;
        const upTo = Math.min(1, k) * work.total;
        for (const leg of work.legs) {
          if (!leg.points || upTo < leg.from) continue;
          c.beginPath();
          leg.points.forEach(([x, y], i) => { if (i === 0 || leg.from + leg.at[i] <= upTo) c[i ? 'lineTo' : 'moveTo']((x + w / 2) * px, (h / 2 - y) * px); });
          const tip = penAt({ legs: [{ ...leg, from: 0 }], total: leg.long }, leg.long ? Math.min(1, (upTo - leg.from) / leg.long) : 1);
          c.lineTo((tip.x + w / 2) * px, (h / 2 - tip.y) * px);
          c.stroke();
        }
      }
      if (speckle) { c.globalCompositeOperation = 'destination-out'; c.fillStyle = c.createPattern(speckle, 'repeat'); c.fillRect(0, 0, W, H); }
    });
  };
  return mesh;
}

/* ------------------------------------------------------ the twelve things -- */

export const BOARD = { w: 1.86, h: 1.12, y: 1.17, z: 0.05, tall: 1.86 };

/** 1. A blackboard in a wooden frame on an easel, a ledge under it. */
export function blackboard() {
  const { w, h, y, tall } = BOARD, wood = '#c98544', dark = '#a9692f', f = 0.085;
  const g = group(made([
    rod([-0.72, 0, -0.03], [-0.5, tall, -0.09], 0.038, dark, 10), rod([0.72, 0, -0.03], [0.5, tall, -0.09], 0.038, dark, 10), rod([0, 0, -0.5], [0, tall - 0.1, -0.12], 0.034, dark, 10),
    box(w, h, 0.05, 0, y, 0, '#22493b'),
    box(w + f * 2, f, 0.09, 0, y + h / 2 + f / 2, 0.01, wood), box(w + f * 2, f, 0.09, 0, y - h / 2 - f / 2, 0.01, wood),
    box(f, h, 0.09, -w / 2 - f / 2, y, 0.01, wood), box(f, h, 0.09, w / 2 + f / 2, y, 0.01, wood),
    box(w * 0.8, 0.035, 0.14, 0, y - h / 2 - f - 0.01, 0.1, dark),
    ...[-1, 1].map((s) => ball(0.055, s * 0.5, tall + 0.01, -0.09, '#f2b134')),
  ]));
  const marks = slate(w - 0.02, h - 0.02, { px: 560, grain: true });
  marks.position.set(0, y, 0.032);
  g.add(marks);
  g.userData.marks = marks;
  return g;
}

/** One stick of chalk, 1 long: its worn tip at the origin, along +x. */
const chalkParts = (color, long = 1, r = 0.055, y = 0, z = 0, x = 0) => [
  drum(r * 0.98, r * 0.62, 0.03, x + 0.015, y, z, color, { rz: -Math.PI / 2 }, 20), drum(r * 1.06, r * 0.98, long - 0.05, x + 0.03 + (long - 0.05) / 2, y, z, color, { rz: -Math.PI / 2 }, 20),
  drum(r * 0.94, r * 1.06, 0.02, x + long - 0.01, y, z, color, { rz: -Math.PI / 2 }, 20),
];
export const chalkStick = () => made(chalkParts('#ffffff', 0.17, 0.02));

/** 2. Chalk: one big white stick, a pink and a blue one behind it. The middle is at the origin. */
export function chalks() {
  return group(made([...chalkParts('#f6f4ee', 1.5, 0.09, 0, 0.06, -0.75).map((p) => ({ ...p, shade: [0.98, 0.74] })), ...chalkParts('#ff9cc2', 0.72, 0.075, 0.17, -0.06, -0.76), ...chalkParts('#8fd0ff', 0.72, 0.075, 0.17, -0.06, 0.04)]));
}

/** 3. A duster: a wooden back to hold, thick soft felt under it. Lying on its felt, 1 wide. */
export function duster() {
  const felt = [];
  for (let i = 0; i < 5; i += 1) felt.push(box(0.196, 0.15, 0.4, -0.4 + i * 0.2, 0.075, 0, i % 2 ? '#5d6c86' : '#74849f'));
  return group(made([
    ...felt, box(1.0, 0.02, 0.41, 0, 0.158, 0, '#f3ead8'),
    pad(1.04, 0.13, 0.42, 0.04, 0, 0.23, 0, '#e0a055'), pad(0.78, 0.11, 0.26, 0.05, 0, 0.335, 0, '#c98544'),
  ]));
}

export const DESK = { w: 1.2, d: 0.66, high: 0.66, slope: 0.26 };

/** 4. A child's desk: a sloping top with a lip and a pencil groove, a shelf under it, two bright side frames. */
export function desk() {
  const { w, d, high, slope } = DESK, wood = '#e9ac5c', edge = '#c98544', leg = '#2f9c95';
  const parts = [
    box(w, 0.05, d, 0, high, 0.02, wood, { rx: slope }), box(w + 0.04, 0.06, 0.05, 0, high - Math.sin(slope) * (d / 2) - 0.005, 0.02 + Math.cos(slope) * (d / 2) + 0.015, edge, { rx: slope }),
    box(w, 0.05, 0.16, 0, high + Math.sin(slope) * (d / 2) + 0.003, -Math.cos(slope) * (d / 2) - 0.05, edge),
    box(w - 0.12, 0.035, d * 0.72, 0, high - 0.24, -0.03, '#f4c98a'), box(w - 0.12, 0.2, 0.035, 0, high - 0.14, -0.28, '#f4c98a'),
  ];
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.07);
    parts.push(rod([x, 0.03, 0.27], [x, high - 0.1, 0.2], 0.034, leg, 10), rod([x, 0.03, -0.31], [x, high + 0.02, -0.28], 0.034, leg, 10), rod([x, 0.03, -0.33], [x, 0.03, 0.31], 0.036, leg, 10), rod([x, high - 0.26, -0.28], [x, high - 0.26, 0.22], 0.028, leg, 10));
    parts.push(ball(0.042, x, 0.035, 0.31, '#f2b134'), ball(0.042, x, 0.035, -0.33, '#f2b134'));
  }
  return group(made(parts));
}

export const BENCH = { w: 1.35, seat: 0.38 };

/** 5. A low wooden school bench with a back to it. */
export function bench() {
  const { w, seat } = BENCH, wood = '#ecb163', dark = '#b9722f', parts = [];
  for (let i = 0; i < 3; i += 1) parts.push(pad(w, 0.045, 0.115, 0.018, 0, seat, -0.12 + i * 0.125, i % 2 ? '#e6a853' : wood));
  for (let i = 0; i < 2; i += 1) parts.push(pad(w, 0.12, 0.04, 0.02, 0, seat + 0.2 + i * 0.17, -0.225 - i * 0.015, i % 2 ? wood : '#e6a853'));
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.13);
    parts.push(box(0.075, seat, 0.06, x, seat / 2 - 0.02, 0.13, dark), box(0.075, seat + 0.48, 0.055, x, (seat + 0.48) / 2, -0.265, dark, { rx: -0.03 }), box(0.07, 0.055, 0.4, x, seat - 0.05, -0.06, dark), box(0.06, 0.045, 0.36, x, 0.12, -0.06, dark));
  }
  parts.push(box(w - 0.3, 0.05, 0.035, 0, 0.12, -0.06, dark));
  return group(made(parts));
}

/** 6. A school bag: a rucksack with a pocket and straps, its lid zipped on. `open(zip, lid)`: how far the zip has run, how far the lid is back. It is 1 high. */
export function schoolBag() {
  const red = '#ef4f3e', deep = '#c93a2c', gold = '#ffc93c', blue = '#2f7fe0', W = 0.82, D = 0.4, seam = 0.64;
  const low = new THREE.Shape(), a = W / 2, r = 0.13;
  low.moveTo(-a + r, 0); low.lineTo(a - r, 0); low.absarc(a - r, r, r, -Math.PI / 2, 0, false); low.lineTo(a, seam); low.lineTo(-a, seam); low.lineTo(-a, r); low.absarc(-a + r, r, r, Math.PI, Math.PI * 1.5, false);
  const lidShape = new THREE.Shape();
  lidShape.moveTo(-a, 0); lidShape.lineTo(a, 0); lidShape.bezierCurveTo(a, 0.24, a * 0.6, 0.31, 0, 0.31); lidShape.bezierCurveTo(-a * 0.6, 0.31, -a, 0.24, -a, 0);
  const g = group(made([
    thick(low, D, place(0, 0, 0), red),
    box(W - 0.1, 0.012, D - 0.1, 0, seam + 0.001, 0, '#5a1f1a'),
    pad(0.56, 0.36, 0.1, 0.07, 0, 0.24, D / 2 + 0.035, gold), box(0.46, 0.02, 0.02, 0, 0.335, D / 2 + 0.085, '#e09a12'), box(0.035, 0.07, 0.02, 0.17, 0.31, D / 2 + 0.095, blue),
    // The shoulder straps, seen at each side.
    ...[-1, 1].map((s) => hoop(0.2, 0.04, s * (a - 0.02), 0.36, -D / 2 + 0.02, blue, { ry: s * 0.5, sy: 1.35 }, TAU)),
    ...[-1, 1].map((s) => box(0.05, 0.44, D * 0.5, s * (a - 0.012), 0.34, 0.02, deep)),
    // The zip and its teeth.
    box(W - 0.03, 0.03, 0.02, 0, seam, D / 2 + 0.004, gold),
    ...Array.from({ length: 25 }, (_, i) => box(0.012, 0.022, 0.012, -W / 2 + 0.05 + i * ((W - 0.1) / 24), seam, D / 2 + 0.016, '#b9781a')),
  ]));
  const lid = new THREE.Group();
  lid.position.set(0, seam, -D / 2 + 0.02);
  const cover = made([thick(lidShape, D, place(0, 0.004, D / 2 - 0.02), red), box(W - 0.07, 0.012, D - 0.07, 0, -0.001, D / 2 - 0.02, '#ffd98a'), hoop(0.085, 0.024, 0, 0.32, D / 2 - 0.06, blue, { ry: Math.PI / 2 * 0, sy: 1 }, Math.PI), pad(0.3, 0.07, 0.03, 0.03, 0, 0.17, D - 0.01, gold)]);
  lid.add(cover);
  const slider = made([box(0.06, 0.055, 0.035, 0, 0, 0.012, '#dfe5ec'), box(0.04, 0.11, 0.02, 0, -0.075, 0.03, blue)], { casts: false });
  g.add(lid, slider);
  g.userData.open = (run, back) => {
    slider.position.set(-W / 2 + 0.06 + (W - 0.12) * run, seam, D / 2 + 0.02);
    lid.rotation.x = -2.05 * back;
  };
  g.userData.slider = slider; g.userData.seam = seam;
  g.userData.open(0, 0);
  return g;
}

const STAR = (c, x, y, r, color) => { c.fillStyle = color; c.beginPath(); for (let i = 0; i < 10; i += 1) { const a = (i * TAU) / 20 * 2 - Math.PI / 2, q = i % 2 ? r * 0.46 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = r * 0.16; c.strokeStyle = color; c.stroke(); c.fill(); };

const coverMap = () => picture(300, 400, (c, W, H) => {
  c.fillStyle = '#2f7fe0'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#2467bd'; c.fillRect(0, 0, 34, H);
  c.strokeStyle = '#ffd35c'; c.lineWidth = 8; c.strokeRect(56, 24, W - 80, H - 48);
  STAR(c, W / 2 + 16, H * 0.42, 74, '#ffd35c');
  c.fillStyle = '#ffffff'; for (const [w, y] of [[130, 0.7], [90, 0.78]]) { c.beginPath(); c.roundRect(W / 2 + 16 - w / 2, H * y, w, 14, 7); c.fill(); }
}).map;

const page = (paint) => picture(420, 560, (c, W, H) => {
  c.fillStyle = '#f7eedb'; c.fillRect(0, 0, W, H);
  paint(c, W, H);
}).map;
const letterPage = (text, color) => page((c, W, H) => { c.fillStyle = color; c.font = '900 330px "Arial Rounded MT Bold", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(text, W / 2, H * 0.71); });
const applePage = () => page((c, W, H) => {
  const x = W / 2, y = H * 0.54, r = 118;
  c.fillStyle = '#ee3f36'; c.beginPath(); c.arc(x - r * 0.42, y, r * 0.86, 0, TAU); c.arc(x + r * 0.42, y, r * 0.86, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(x, y + r * 0.38, r * 0.78, r * 0.66, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(x - r * 0.72, y - r * 0.32, r * 0.16, r * 0.3, 0.5, 0, TAU); c.fill();
  c.strokeStyle = '#7a4a21'; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - r * 0.62); c.quadraticCurveTo(x + 4, y - r * 1.1, x + 26, y - r * 1.3); c.stroke();
  c.fillStyle = '#3fae52'; c.beginPath(); c.ellipse(x + r * 0.62, y - r * 1.14, r * 0.44, r * 0.2, -0.45, 0, TAU); c.fill();
});
const ballPage = () => page((c, W, H) => {
  const x = W / 2, y = H * 0.52, r = 138, colors = ['#ff5a4e', '#ffd23c', '#37a7e8', '#ffffff', '#46b85a', '#ff9a3c'];
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  colors.forEach((color, i) => { c.fillStyle = color; c.beginPath(); c.moveTo(x - 20, y - 34); c.arc(x - 20, y - 34, r * 2, (i * TAU) / 6, ((i + 1) * TAU) / 6); c.closePath(); c.fill(); });
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x - 20, y - 34, 24, 0, TAU); c.fill(); c.restore();
  c.lineWidth = 8; c.strokeStyle = '#2b4a6b'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
});

export const BOOK = { w: 0.84, h: 1.14, t: 0.12 };

/** 7. A big book standing up, its spine at x = 0. `open(cover, leaf)`, each 0 to 1. Inside: a letter and its picture, twice. */
export function book() {
  const { w, h, t } = BOOK, blue = '#2467bd';
  const face = (map, x, z, turned = false) => { const m = sheet(w - 0.075, h - 0.085, map); m.position.set(x - 0.012, h / 2, z); if (turned) m.rotation.y = Math.PI; return m; };
  const g = group(made([box(w, h, 0.022, w / 2, h / 2, -t / 2, blue), box(w - 0.07, h - 0.08, t - 0.035, w / 2 - 0.012, h / 2, -0.004, '#efe0c2'), box(0.03, h, t + 0.02, -0.004, h / 2, 0, blue)]));
  const last = face(letterPage('B', '#1f9c57'), w / 2, t / 2 - 0.019);
  g.add(last);
  const leaf = new THREE.Group(); leaf.position.set(0, 0, t / 2 - 0.012);
  leaf.add(made([box(w - 0.072, h - 0.082, 0.003, w / 2 - 0.012, h / 2, 0, '#f3e8d2')]), face(letterPage('A', '#d6336c'), w / 2, 0.004), face(ballPage(), w / 2, -0.004, true));
  const cover = new THREE.Group(); cover.position.set(0, 0, t / 2 + 0.004);
  cover.add(made([box(w, h, 0.022, w / 2, h / 2, 0, blue)]));
  const front = sheet(w, h, coverMap()); front.position.set(w / 2, h / 2, 0.0125);
  const apple = face(applePage(), w / 2, -0.0135, true);
  cover.add(front, apple);
  g.add(leaf, cover);
  // The leaf comes to lie ON the open cover: its hinge comes forward as it turns, or the apple page would stand in front of the
  // ball page near the spine. Once it lies there the apple is put away. What a shut book hides is not drawn.
  g.userData.open = (c, l) => {
    cover.rotation.y = -Math.PI * 0.965 * c; leaf.rotation.y = -Math.PI * 0.94 * l;
    leaf.position.z = t / 2 - 0.012 + 0.04 * l;
    leaf.visible = last.visible = c > 0.001; apple.visible = c > 0.001 && l < 0.98;
  };
  g.userData.open(0, 0);
  return g;
}

/** The boy's own book, small, the same picture on it. Its middle at the origin. */
export function smallBook(w = 0.33, h = 0.44) {
  const g = group(made([box(w, h, 0.05, 0, 0, 0, '#2467bd'), box(w - 0.02, h + 0.004, 0.034, 0.012, 0, 0, '#f4ead4')]));
  const front = sheet(w, h, coverMap()); front.position.z = 0.027;
  g.add(front);
  return g;
}

/** A book lying flat, to be put on the desk: its spine to the child. */
export function flatBook(color, w = 0.44) {
  const h = 0.085, d = 0.31;
  return made([box(w, 0.014, d, 0, 0.007, 0, color), box(w, 0.014, d, 0, h - 0.007, 0, color), box(w - 0.03, h - 0.028, d - 0.03, 0, h / 2, -0.012, '#fff6e2'), box(w, h, 0.02, 0, h / 2, d / 2, color), box(w * 0.5, 0.022, 0.006, 0, h / 2, d / 2 + 0.012, '#ffffff')]);
}

/** 8. A pencil, 1 long: its sharp tip at the origin, along +x, six-sided and yellow, a pink end. */
export function pencil(r = 0.046) {
  const turn = { rz: -Math.PI / 2 };
  return made([
    drum(r * 0.32, 0.002, 0.055, 0.0275, 0, 0, '#3b3b45', turn, 12), drum(r * 0.98, r * 0.32, 0.115, 0.1125, 0, 0, '#f2cf9b', turn, 12),
    { geometry: new THREE.CylinderGeometry(r, r, 0.66, 6), matrix: place(0.5, 0, 0, { rz: -Math.PI / 2 }), color: '#ffc21f', flat: true },
    drum(r * 1.04, r * 1.04, 0.075, 0.865, 0, 0, '#c9d2dc', turn, 18), drum(r * 1.09, r * 1.09, 0.012, 0.85, 0, 0, '#aab6c3', turn, 18), drum(r * 1.09, r * 1.09, 0.012, 0.882, 0, 0, '#aab6c3', turn, 18),
    drum(r * 0.94, r * 1.0, 0.09, 0.945, 0, 0, '#ff8fae', turn, 18), ball(r * 0.94, 0.985, 0, 0, '#ff8fae', { sx: 0.4 }),
  ]);
}

/** 9. A soft eraser of two colours, slanted where they meet, 1 wide. Its middle at the origin. */
export function eraser() {
  const half = (color, s) => {
    const k = new THREE.Shape(), r = 0.06, H = 0.21;
    if (s < 0) { k.moveTo(-0.5 + r, -H); k.lineTo(-0.02, -H); k.lineTo(0.1, H); k.lineTo(-0.5 + r, H); k.absarc(-0.5 + r, H - r, r, Math.PI / 2, Math.PI, false); k.lineTo(-0.5, -H + r); k.absarc(-0.5 + r, -H + r, r, Math.PI, Math.PI * 1.5, false); }
    else { k.moveTo(-0.02, -H); k.lineTo(0.5 - r, -H); k.absarc(0.5 - r, -H + r, r, -Math.PI / 2, 0, false); k.lineTo(0.5, H - r); k.absarc(0.5 - r, H - r, r, 0, Math.PI / 2, false); k.lineTo(0.1, H); k.lineTo(-0.02, -H); }
    return thick(k, 0.3, place(0, 0, 0), color, 0.03);
  };
  return group(made([half('#ff8296', -1), half('#4f9fe8', 1)]));
}

/** 10. A round clock, 1 across, its middle at the origin. `set(hours, seconds)`. */
export function clock() {
  const p = picture(640, 640, (c, W) => {
    const m = W / 2;
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(m, m, m, 0, TAU); c.fill();
    for (let i = 0; i < 60; i += 1) { const a = (i * TAU) / 60, big = i % 5 === 0; c.strokeStyle = big ? '#3a3f52' : '#a9b2c2'; c.lineWidth = big ? 11 : 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(m + Math.sin(a) * m * 0.95, m - Math.cos(a) * m * 0.95); c.lineTo(m + Math.sin(a) * m * (big ? 0.88 : 0.915), m - Math.cos(a) * m * (big ? 0.88 : 0.915)); c.stroke(); }
    c.fillStyle = '#2b3350'; c.font = '700 80px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let n = 1; n <= 12; n += 1) { const a = (n * TAU) / 12; c.fillText(String(n), m + Math.sin(a) * m * 0.725, m - Math.cos(a) * m * 0.725 + 5); }
  });
  const g = group(made([
    drum(0.5, 0.5, 0.1, 0, 0, -0.03, '#ef4f3e', { rx: Math.PI / 2 }, 64), hoop(0.468, 0.036, 0, 0, 0.03, '#ef4f3e', {}, TAU, 64),
  ]));
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.45, 48), new THREE.MeshStandardMaterial({ map: p.map, roughness: 1, toneMapped: false, emissive: '#ffffff', emissiveMap: p.map, emissiveIntensity: 0.16 }));
  face.userData.castShadow = false; face.position.z = 0.024;
  const hand = (long, wide, color, z, back = 0.05) => { const h = new THREE.Group(); h.add(made([pad(wide, long + back, 0.014, wide * 0.48, 0, (long - back) / 2, 0, color)], { casts: false })); h.position.z = z; g.add(h); return h; };
  g.add(face);
  const hour = hand(0.21, 0.042, '#2b3350', 0.04), minute = hand(0.335, 0.03, '#2b3350', 0.056), second = hand(0.34, 0.011, '#ef4f3e', 0.07, 0.08);
  g.add(made([drum(0.034, 0.034, 0.05, 0, 0, 0.06, '#ef4f3e', { rx: Math.PI / 2 }, 20)], { casts: false }));
  g.userData.set = (hours, seconds = 0) => { hour.rotation.z = (-hours * TAU) / 12; minute.rotation.z = -hours * TAU; second.rotation.z = (-seconds * TAU) / 60; };
  g.userData.set(2, 0);
  return g;
}

export const BIN = { w: 0.62, high: 0.98, mouth: [0, 0.8, 0.12] };

/** The wooden block the big clock stands in: a hollow in its top, as round as the clock (`r`), so the clock can rock in it. Its foot at the origin; the clock's middle is `up` above that. */
export function clockFoot(r = 0.83, up = 1.07) {
  const s = new THREE.Shape(), a = 0.44, b = 0.52, reach = Math.asin(a / r);
  s.moveTo(-b, 0); s.lineTo(b, 0); s.lineTo(a, up - Math.sqrt(r * r - a * a));
  for (let i = 1; i <= 16; i += 1) { const q = reach - (reach * i) / 8; s.lineTo(Math.sin(q) * r, up - Math.cos(q) * r); }
  s.lineTo(-b, 0);
  return made([thick(s, 0.34, place(0, 0, 0), '#c98544', 0.02), box(1.14, 0.05, 0.4, 0, 0.025, 0, '#a9692f')]);
}

/** 11. A dustbin with a swinging lid. `swing(a)` tips the flap. */
export function dustbin() {
  const green = '#35b06a', deep = '#23864e', body = [], S = Math.SQRT2;
  body.push({ geometry: new THREE.CylinderGeometry(0.29 * S, 0.235 * S, 0.62, 4), matrix: place(0, 0.31, 0, { ry: Math.PI / 4 }), color: green, flat: true, shade: [0.9, 1.04] });
  body.push(pad(0.64, 0.07, 0.62, 0.018, 0, 0.63, 0, deep));
  for (let i = -1; i <= 1; i += 1) body.push(box(0.05, 0.42, 0.02, i * 0.15, 0.31, 0.268, '#58c987', { rx: 0.087 }));
  // The hood: two gable ends with the flap hung between them, and its dark inside.
  const end = new THREE.Shape(); end.moveTo(-0.29, 0); end.lineTo(0.29, 0); end.lineTo(0.07, 0.32); end.lineTo(-0.2, 0.32); end.lineTo(-0.29, 0);
  for (const s of [-1, 1]) body.push(thick(end, 0.045, place(s * 0.285, 0.665, 0, { ry: -Math.PI / 2 }), green, 0.01));
  body.push(box(0.56, 0.05, 0.28, 0, 0.965, -0.065, green), box(0.56, 0.3, 0.03, 0, 0.8, -0.24, green, { rx: 0.28 }), box(0.53, 0.03, 0.5, 0, 0.675, 0, '#17382a'), box(0.53, 0.28, 0.01, 0, 0.81, -0.2, '#17382a', { rx: 0.28 }));
  const g = group(made(body)), flap = new THREE.Group();
  // It hangs on its top edge, sloping out to the front, and swings inwards.
  flap.position.set(0, 0.965, 0.075);
  flap.add(made([pad(0.52, 0.35, 0.025, 0.03, 0, -0.175, 0, '#ffc93c'), pad(0.2, 0.035, 0.03, 0.015, 0, -0.29, 0.012, '#e09a12')]));
  g.add(flap);
  g.userData.swing = (a) => { flap.rotation.x = -0.6 + a; };
  g.userData.swing(0);
  return g;
}

/** 12. A ceiling fan hanging from its bracket: the top of the bracket is at the origin and it hangs down. `spin(angle, blur)`. */
export function fan() {
  const drop = 0.6, g = group(made([drum(0.15, 0.17, 0.05, 0, -0.025, 0, '#d98a2b', {}, 28), drum(0.13, 0.06, 0.09, 0, -0.095, 0, '#f2b134', {}, 28), drum(0.024, 0.024, drop - 0.1, 0, -drop / 2 - 0.05, 0, '#aeb8c4', {}, 14)]));
  const turn = new THREE.Group(); turn.position.y = -drop;
  const parts = [drum(0.13, 0.19, 0.07, 0, -0.015, 0, '#f2b134', {}, 32), drum(0.19, 0.19, 0.06, 0, -0.08, 0, '#f2b134', {}, 32), drum(0.19, 0.1, 0.06, 0, -0.14, 0, '#d98a2b', {}, 32), ball(0.07, 0, -0.17, 0, '#ffe08a', { sy: 0.5 })];
  const blade = new THREE.Shape(); blade.moveTo(0.3, -0.075); blade.bezierCurveTo(0.6, -0.12, 0.9, -0.15, 1.02, -0.13); blade.bezierCurveTo(1.1, -0.1, 1.1, 0.1, 1.02, 0.13); blade.bezierCurveTo(0.9, 0.15, 0.6, 0.12, 0.3, 0.075); blade.lineTo(0.3, -0.075);
  for (let i = 0; i < 3; i += 1) {
    const a = (i * TAU) / 3, m = new THREE.Matrix4().makeRotationY(a);
    const at = (x, y, z, t = {}) => new THREE.Matrix4().multiplyMatrices(m, place(x, y, z, t));
    parts.push({ geometry: new THREE.BoxGeometry(0.24, 0.02, 0.09), matrix: at(0.27, -0.085, 0), color: '#d98a2b' });
    parts.push(thick(blade, 0.022, at(0, -0.075, 0, { rx: Math.PI / 2 - 0.16 }), '#2fa7c9', 0.008));
    const tip = new THREE.Shape(); tip.moveTo(0.94, -0.141); tip.lineTo(1.02, -0.13); tip.bezierCurveTo(1.1, -0.1, 1.1, 0.1, 1.02, 0.13); tip.lineTo(0.94, 0.141); tip.lineTo(0.94, -0.141);
    parts.push(thick(tip, 0.028, at(0, -0.075, 0, { rx: Math.PI / 2 - 0.16 }), '#ffffff', 0.008));
  }
  turn.add(made(parts));
  // The blur of it turning fast: a clear disc of the blades' colour with soft streaks.
  const p = picture(384, 384, (c, W) => {
    const m = W / 2, sweep = c.createConicGradient(0, m, m);
    for (let i = 0; i <= 12; i += 1) sweep.addColorStop(i / 12, i % 2 ? 'rgba(47,167,201,0.72)' : 'rgba(150,216,232,0.42)');
    c.fillStyle = sweep; c.beginPath(); c.arc(m, m, m * 0.985, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = m * 0.12; c.beginPath(); c.arc(m, m, m * 0.915, 0, TAU); c.stroke();
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(m, m, m * 0.16, 0, TAU); c.fill();
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.09, 48), new THREE.MeshBasicMaterial({ map: p.map, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  disc.rotation.x = -Math.PI / 2; disc.userData.castShadow = false; disc.renderOrder = 3;
  const under = new THREE.Group(); under.position.y = -drop - 0.075; under.add(disc);
  g.add(turn, under);
  g.userData.spin = (angle, blur = 0) => {
    turn.rotation.y = -angle; under.rotation.y = -angle * 0.23;
    disc.visible = blur > 0.01; disc.material.opacity = blur;
  };
  g.userData.spin(0.35, 0);
  return g;
}

/* --------------------------------------------- what they are used with -- */

export const NOTE = { w: 1.24, h: 0.92 };

/** The girl's notebook, standing up open to the child: ruled lines, a spiral along the top. Its foot at the origin. */
export function notebook() {
  const { w, h } = NOTE;
  const p = picture(744, 552, (c, W, H) => {
    c.fillStyle = '#f7f1e2'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#86b8e6'; c.lineWidth = 3;
    for (let i = 1; i < 6; i += 1) { const y = H * 0.08 + i * H * 0.155; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.strokeStyle = '#f3a3a3'; c.beginPath(); c.moveTo(W * 0.09, 0); c.lineTo(W * 0.09, H); c.stroke();
  });
  const rings = [];
  for (let i = 0; i < 14; i += 1) rings.push(hoop(0.032, 0.008, -w / 2 + 0.08 + i * ((w - 0.16) / 13), h + 0.005, 0, '#8b95a5', { ry: Math.PI / 2 }));
  const front = sheet(w, h, p.map); front.position.set(0, h / 2, 0.021);
  const g = group(made([box(w + 0.07, h + 0.05, 0.02, 0, h / 2, -0.008, '#ff8a3c'), box(w, h, 0.018, 0, h / 2, 0.011, '#f4ead4'), ...rings, rod([-w * 0.3, h * 0.7, -0.03], [-w * 0.34, 0, -0.36], 0.022, '#c98544', 8), rod([w * 0.3, h * 0.7, -0.03], [w * 0.34, 0, -0.36], 0.022, '#c98544', 8)]), front);
  const marks = slate(w, h, { px: 640 });
  marks.position.set(0, h / 2, 0.026);
  g.add(marks);
  g.userData.marks = marks;
  return g;
}

/** A crumpled ball of paper, its middle at the origin. */
export function paperBall(r = 0.13) {
  const g = new THREE.IcosahedronGeometry(r, 2);
  return made([{ geometry: g, matrix: place(0, 0, 0), color: '#eceef2', shade: [0.72, 1.0], flat: true, lumpy: 0.34 }]);
}

/** A loose sheet of paper lying down, hinged at its back edge so the wind can lift it. */
export function looseSheet(w = 0.42, d = 0.3) {
  const geometry = new THREE.PlaneGeometry(w, d, 1, 10).rotateX(-Math.PI / 2).translate(0, 0, d / 2);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, side: THREE.DoubleSide }));
  const base = geometry.getAttribute('position').array.slice();
  mesh.userData.blow = (t, much) => {
    const p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) { const k = base[i * 3 + 2] / d; p.setY(i, much * k * (0.1 + 0.05 * Math.sin(t * 13 - k * 5)) + 0.004); }
    p.needsUpdate = true; geometry.computeVertexNormals();
  };
  return mesh;
}

/** A small puff or a crumb: many little balls that are placed one by one. */
export const speck = (r, color) => made([{ geometry: new THREE.IcosahedronGeometry(r, 1), matrix: place(0, 0, 0), color }], { casts: false, takes: false });

/** Give back everything a thing was made of. */
export function unmakeThing(thing) {
  const shared = matte();
  thing.traverse((o) => {
    if (!o.isMesh && !o.isSprite) return;
    if (o.isMesh) o.geometry.dispose();
    for (const m of [o.material].flat()) if (m !== shared) { m.map?.dispose?.(); m.dispose(); }
  });
}
