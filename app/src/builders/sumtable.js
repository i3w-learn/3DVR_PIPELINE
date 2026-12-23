/**
 * The furniture of the four sum lessons (tools/lib/sums.js), drawn here from
 * numbers so that all of it is made of the same stuff and goes together:
 *
 *   sumtable    a table of light wood for the things of a sum to stand on,
 *               with a round front edge; for a sum with tens and ones, an
 *               open shelf along its back for the trays of ten: a board on
 *               two posts, with nothing but the wall behind the ones under it
 *   countcard   the card that stands behind one thing as it is counted: a
 *               solid pale card with a coloured edge, and its count in white
 *               on a band of that colour across the top
 *   tentray     one ten: a shallow tray with a rim, ten balls lying inside it
 *               in two rows of five, and the count so far (10, 20, 30) on a
 *               tab on top
 *   answerslot  the place the answer will be written, while the child is
 *               thinking: a pale tile with a question mark
 *
 * The sums were first laid out with what number land had: a white block for
 * a counter, `countlit` (a see-through wash meant for the back of a pale box,
 * which over a plain wall went muddy) and `tenstray` (a flat tile drawn for a
 * rack, whose balls stood out past its edge). Those are left as they were for
 * the lessons that use them; these are their own.
 */

import { picture, rounded, sheet, solid, write } from './drawn.js';
import { loadOutlines } from './letter3d.js';
import { stepSeconds } from './lesson-seconds.js';

const DEG = Math.PI / 180;

/** Never ringed: none of these is a thing that is counted. */
function noRing() {
  return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
}

/* ---------------------------------------------------------------- table -- */

/** The grain of planed wood: fine streaks along the board, the same on every table. */
let grainPicture = null;
function grain() {
  if (grainPicture) return grainPicture;
  const { canvas, ctx } = sheet(512, 256);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 256);
  // The same streaks each time: a sum of sines stands in for chance.
  for (let i = 0; i < 46; i += 1) {
    const y = ((i * 37) % 256) + Math.sin(i * 1.7) * 3;
    const wave = 2 + (i % 5);
    ctx.strokeStyle = `rgba(150, 92, 30, ${0.05 + ((i * 7) % 10) / 90})`;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const yy = y + Math.sin((x / 512) * Math.PI * 2 * (1 + (i % 3)) + i) * wave;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  grainPicture = picture(canvas);
  grainPicture.wrapS = grainPicture.wrapT = THREE.RepeatWrapping;
  return grainPicture;
}

let woodMaterial = null;
function wood() {
  woodMaterial ??= new THREE.MeshStandardMaterial({ vertexColors: true, map: grain(), roughness: 0.72, metalness: 0 });
  return woodMaterial;
}

AFRAME.registerComponent('sumtable', {
  schema: {
    /** How wide the table is, how deep (front to back), and how high its top is, in metres. */
    width: { type: 'number', default: 4.6 },
    depth: { type: 'number', default: 1 },
    top: { type: 'number', default: 0.8 },
    /** How thick the board of its top is. */
    thick: { type: 'number', default: 0.08 },
    /** The shelf along the back: how far its top is over the table (0: none), and how deep it is. */
    rise: { type: 'number', default: 0 },
    shelfDepth: { type: 'number', default: 0.5 },
    /** How long the shelf is (0: as long as the table), and how far its middle is to the right of the table's. */
    shelfWidth: { type: 'number', default: 0 },
    shelfX: { type: 'number', default: 0 },
    /** The board, the posts of the shelf, the rail under the board, and the legs. */
    wood: { type: 'color', default: '#ecc58a' },
    face: { type: 'color', default: '#e0b274' },
    rail: { type: 'color', default: '#d9a868' },
    leg: { type: 'color', default: '#d09c5a' },
  },

  init() {
    const d = this.data;
    const parts = [];
    const half = d.depth / 2;

    /** A board with a round front edge, its top at `y`, from `back` to `front`. */
    const board = (width, y, back, front, color) => {
      const nose = d.thick / 2;
      parts.push({ w: width, h: d.thick, d: front - nose - back, x: 0, y: y - nose, z: (back + front - nose) / 2, color });
      parts.push({
        geometry: new THREE.CylinderGeometry(nose, nose, width, 14),
        x: 0, y: y - nose, z: front - nose, rz: Math.PI / 2, color,
      });
    };

    board(d.width, d.top, -half, half, d.wood);

    // The rail under the board, set in from its edge, and four legs.
    const railHigh = 0.13;
    const inset = 0.16;
    parts.push({ w: d.width - inset * 2, h: railHigh, d: d.depth - inset * 2, x: 0, y: d.top - d.thick - railHigh / 2, z: 0, color: d.rail });
    const legHigh = d.top - d.thick - railHigh;
    const legWide = 0.11;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        parts.push({
          w: legWide, h: legHigh, d: legWide,
          x: sx * (d.width / 2 - inset - legWide / 2), y: legHigh / 2, z: sz * (half - inset - legWide / 2), color: d.leg,
        });
      }
    }

    // The shelf along the back: a board as long as the table, on a post at each end.
    if (d.rise > 0) {
      const long = d.shelfWidth || d.width;
      const front = -half + d.shelfDepth;
      const slim = d.thick * 0.7;
      const post = 0.07;
      for (const sx of [-1, 1]) {
        parts.push({
          w: post, h: d.rise - slim, d: d.shelfDepth * 0.6,
          x: d.shelfX + sx * (long / 2 - post / 2 - 0.05), y: d.top + (d.rise - slim) / 2, z: -half + d.shelfDepth * 0.5, color: d.face,
        });
      }
      const nose = slim / 2;
      parts.push({ w: long, h: slim, d: d.shelfDepth - nose, x: d.shelfX, y: d.top + d.rise - nose, z: -half + (d.shelfDepth - nose) / 2, color: d.wood });
      parts.push({ geometry: new THREE.CylinderGeometry(nose, nose, long, 14), x: d.shelfX, y: d.top + d.rise - nose, z: front - nose, rz: Math.PI / 2, color: d.wood });
    }

    const mesh = new THREE.Mesh(solid(parts), wood());
    for (const part of parts) part.geometry?.dispose();
    mesh.castShadow = mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  highlightAnchor: noRing,

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- card -- */

/** One picture for each card that looks the same, however many stand in the lesson. */
const cards = new Map();

function cardPicture({ n, color, fill, ink, tab, w, h }) {
  const key = [n, color, fill, ink, tab, w, h].join('|');
  if (!cards.has(key)) {
    cards.set(key, loadOutlines().then((font) => {
      const { canvas, ctx } = sheet(w, h);
      const edge = 12;
      const corner = 30;
      // The card, and the band across its top, cut to the card's round corners.
      ctx.save();
      rounded(ctx, 3, 3, w - 6, h - 6, corner);
      ctx.clip();
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, w, h);
      const band = Math.round(h * tab);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, band);
      ctx.restore();
      // Its edge.
      ctx.strokeStyle = color;
      ctx.lineWidth = edge;
      rounded(ctx, 3 + edge / 2, 3 + edge / 2, w - 6 - edge, h - 6 - edge, corner - edge / 2);
      ctx.stroke();
      // The count: as tall as the band allows, and no wider than the card.
      const text = String(n);
      const cap = Math.min(band * 0.68, ((w - 52) / text.length) * 1.22);
      ctx.fillStyle = ink;
      write(ctx, font, text, w / 2, band / 2 + edge * 0.3, cap);
      return picture(canvas);
    }));
  }
  return cards.get(key);
}

AFRAME.registerComponent('countcard', {
  schema: {
    n: { type: 'int', default: 1 },
    /** The colour of its edge and of the band its count is on, and the pale colour of the card itself. */
    color: { type: 'color', default: '#1557d6' },
    fill: { type: 'color', default: '#cfe3ff' },
    ink: { type: 'color', default: '#ffffff' },
    width: { type: 'number', default: 0.66 },
    height: { type: 'number', default: 0.9 },
    /** How much of its height the band takes. */
    tab: { type: 'number', default: 0.3 },
    /** Degrees it leans to the child's right, about its foot: a card whose thing is about to go. */
    lean: { type: 'number', default: 0 },
  },

  async init() {
    const d = this.data;
    const w = 256;
    const h = Math.round((w * d.height) / d.width);
    const map = await cardPicture({ n: d.n, color: d.color, fill: d.fill, ink: d.ink, tab: d.tab, w, h });
    if (!this.el.parentNode) return;
    const geometry = new THREE.PlaneGeometry(d.width, d.height);
    // Its foot is where it stands.
    geometry.translate(0, d.height / 2, 0);
    // Its colours are the ones the lesson names, not those colours in this room's light.
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false }));
    mesh.rotation.z = -d.lean * DEG;
    // A card is a mark, lit from inside: it takes no shadow and throws none.
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    this.el.setObject3D('mesh', mesh);
  },

  highlightAnchor: noRing,

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- tray -- */

/** A tennis ball's skin: its colour, and the one white seam that winds round it. */
const skins = new Map();
function skin(color) {
  if (!skins.has(color)) {
    const { canvas, ctx } = sheet(256, 128);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let x = -8; x <= 264; x += 4) {
      const y = 64 + Math.sin((x / 256) * Math.PI * 4) * 30;
      if (x === -8) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    skins.set(color, new THREE.MeshStandardMaterial({ map: picture(canvas), roughness: 0.95, metalness: 0 }));
  }
  return skins.get(color);
}

let trayPaint = null;
function trayMaterial() {
  trayPaint ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 });
  return trayPaint;
}

/** A flat colour that is the colour the lesson names, whatever the light. One for each colour. */
const flats = new Map();
function flat(color) {
  if (!flats.has(color)) flats.set(color, new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  return flats.get(color);
}

/** The tab a tray's count is on: a tile with round top corners, in its colour. One picture for each colour. */
const tabs = new Map();
function tabPicture(color) {
  if (!tabs.has(color)) {
    const { canvas, ctx } = sheet(256, 128);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(0, 34);
    ctx.arcTo(0, 0, 34, 0, 34);
    ctx.lineTo(222, 0);
    ctx.arcTo(256, 0, 256, 34, 34);
    ctx.lineTo(256, 128);
    ctx.closePath();
    ctx.fill();
    tabs.set(color, new THREE.MeshBasicMaterial({ map: picture(canvas), alphaTest: 0.5, toneMapped: false }));
  }
  return tabs.get(color);
}

/** How a tray `width` metres wide is made up. Kept in one place: tools/lib/sums.js measures a tray by the same sums. */
export function trayPlan(width) {
  const rim = width * 0.055;
  const pitch = (width - rim * 2) / 5;
  const ball = pitch * 0.93;
  const high = pitch * 2 + rim * 2;
  const deep = ball * 0.55;
  const tab = { wide: width * 0.42, high: width * 0.2 };
  return { rim, pitch, ball, high, deep, tab, whole: high + tab.high };
}

AFRAME.registerComponent('tentray', {
  schema: {
    /** How many tens it is counted as: 1 writes 10 on it, 2 writes 20. */
    n: { type: 'int', default: 1 },
    /** The colour of the tab its count is on; of the tray; of the bed the balls lie on; and of the balls. */
    color: { type: 'color', default: '#1557d6' },
    body: { type: 'color', default: '#d8360c' },
    bed: { type: 'color', default: '#cfe3ff' },
    ball: { type: 'color', default: '#c6da2b' },
    ink: { type: 'color', default: '#ffffff' },
    /** How wide it is, in metres. Its foot (the middle of its bottom edge) is where it stands. */
    width: { type: 'number', default: 1.2 },
    /** Degrees it is tipped back, as a thing stood against a wall is; and degrees it leans to the child's right. */
    tilt: { type: 'number', default: 6 },
    lean: { type: 'number', default: 0 },
    /**
     * A tray that fills as the child watches: the second of its step at
     * which the first ball is in it (below 0: it is full from the start),
     * and how long after it each next one is. Its count is written when the
     * tenth is in.
     */
    fillFrom: { type: 'number', default: -1 },
    fillEvery: { type: 'number', default: 0.3 },
  },

  async init() {
    const d = this.data;
    const { rim, pitch, ball, high, deep, tab } = trayPlan(d.width);

    const leaning = new THREE.Group();
    leaning.rotation.z = -d.lean * DEG;
    const tipped = new THREE.Group();
    tipped.rotation.x = -d.tilt * DEG;
    leaning.add(tipped);
    this.el.setObject3D('mesh', leaning);

    // The tray: a back, and a rim all round that the balls lie inside.
    const parts = [];
    const box = (w, h, dp, x, y, z) => parts.push({ w, h, d: dp, x, y, z, color: d.body });
    box(d.width, high, 0.03, 0, high / 2, -deep / 2);
    box(d.width, rim, deep, 0, rim / 2, 0);
    box(d.width, rim, deep, 0, high - rim / 2, 0);
    box(rim, high, deep, -d.width / 2 + rim / 2, high / 2, 0);
    box(rim, high, deep, d.width / 2 - rim / 2, high / 2, 0);
    const body = new THREE.Mesh(solid(parts), trayMaterial());
    body.castShadow = body.receiveShadow = true;
    tipped.add(body);
    this.body = body;

    // The bed the balls lie on, in the pale colour of its number.
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(d.width - rim * 2, high - rim * 2), flat(d.bed));
    bed.position.set(0, high / 2, -deep / 2 + 0.017);
    bed.userData.castShadow = false;
    bed.userData.receiveShadow = false;
    tipped.add(bed);
    this.bed = bed;

    // The tab its count is written on, standing on the top edge.
    const label = new THREE.Mesh(new THREE.PlaneGeometry(tab.wide, tab.high), tabPicture(d.color));
    label.position.set(0, high + tab.high / 2 - 0.004, -deep / 2 + 0.02);
    label.userData.castShadow = false;
    label.userData.receiveShadow = false;
    tipped.add(label);
    this.label = label;

    // The ten balls, upper row first, left to right: as the eye counts them.
    const round = new THREE.SphereGeometry(ball / 2, 20, 14);
    const place = (i) => [((i % 5) - 2) * pitch, high - rim - pitch / 2 - (i < 5 ? 0 : pitch), -deep / 2 + 0.02 + ball / 2];
    this.balls = [];
    if (d.fillFrom < 0) {
      const all = solid(Array.from({ length: 10 }, (_, i) => { const [x, y, z] = place(i); return { geometry: round, x, y, z }; }));
      round.dispose();
      const mesh = new THREE.Mesh(all, skin(d.ball));
      mesh.castShadow = true;
      tipped.add(mesh);
      this.owned = [all];
    } else {
      for (let i = 0; i < 10; i += 1) {
        const mesh = new THREE.Mesh(round, skin(d.ball));
        mesh.position.set(...place(i));
        mesh.castShadow = true;
        mesh.visible = false;
        tipped.add(mesh);
        this.balls.push(mesh);
      }
      this.owned = [round];
    }

    // Its count, in white on the tab.
    const font = await loadOutlines();
    if (!this.el.parentNode) return;
    const w = 256;
    const h = Math.round((w * tab.high) / tab.wide);
    const { canvas, ctx } = sheet(w, h);
    ctx.fillStyle = d.ink;
    write(ctx, font, String(d.n * 10), w / 2, h / 2 + 2, h * 0.66);
    const count = new THREE.Mesh(
      new THREE.PlaneGeometry(tab.wide, tab.high),
      new THREE.MeshBasicMaterial({ map: picture(canvas), transparent: true, toneMapped: false }),
    );
    count.position.set(0, high + tab.high / 2 - 0.004, -deep / 2 + 0.024);
    count.userData.castShadow = false;
    count.userData.receiveShadow = false;
    count.visible = d.fillFrom < 0;
    tipped.add(count);
    this.count = count;
    this.el.emit('object3dset', { type: 'mesh' });
  },

  /** A tray that fills: each ball is there from its own second, and the count once all ten are. */
  tick() {
    if (!this.balls?.length || !this.el.object3D.visible) return;
    const { fillFrom, fillEvery } = this.data;
    const t = stepSeconds();
    this.balls.forEach((ball, i) => {
      const since = t - (fillFrom + fillEvery * i);
      ball.visible = since >= 0;
      // It lands a little big and settles.
      const k = Math.min(1, Math.max(0, since / 0.22));
      ball.scale.setScalar(1 + 0.3 * Math.sin(Math.PI * k));
    });
    if (this.count) {
      const since = t - (fillFrom + fillEvery * 9 + 0.3);
      const k = Math.min(1, Math.max(0, since / 0.3));
      this.count.visible = since >= 0;
      this.count.scale.setScalar(Math.max(0.001, k * (1 + 0.35 * Math.sin(Math.PI * k))));
    }
  },

  highlightAnchor: noRing,

  remove() {
    for (const geometry of this.owned ?? []) geometry.dispose();
    this.body?.geometry.dispose();
    this.bed?.geometry.dispose();
    this.label?.geometry.dispose();
    this.count?.geometry.dispose();
    this.count?.material.map?.dispose();
    this.count?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- slot -- */

AFRAME.registerComponent('answerslot', {
  schema: {
    width: { type: 'number', default: 0.5 },
    height: { type: 'number', default: 0.6 },
    /** The tile, its dashed edge, and the question mark. */
    fill: { type: 'color', default: '#fff6d6' },
    edge: { type: 'color', default: '#8fcf9f' },
    ink: { type: 'color', default: '#58b673' },
  },

  init() {
    const d = this.data;
    const h = 256;
    const w = Math.max(96, Math.round((h * d.width) / d.height));
    const { canvas, ctx } = sheet(w, h);
    rounded(ctx, 8, 8, w - 16, h - 16, 34);
    ctx.fillStyle = d.fill;
    ctx.fill();
    ctx.setLineDash([22, 16]);
    ctx.lineCap = 'round';
    ctx.lineWidth = 9;
    ctx.strokeStyle = d.edge;
    rounded(ctx, 12, 12, w - 24, h - 24, 30);
    ctx.stroke();
    ctx.setLineDash([]);
    // The one mark that is not in the lesson's own outlines: the browser's bold face writes it.
    ctx.fillStyle = d.ink;
    ctx.font = `800 ${Math.round(h * 0.62)}px "Noto Sans", "Nunito", "Arial Rounded MT Bold", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText('?');
    const tall = (m.actualBoundingBoxAscent ?? h * 0.45) - (m.actualBoundingBoxDescent ?? 0);
    ctx.fillText('?', w / 2, h / 2 + tall / 2);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(d.width, d.height),
      new THREE.MeshBasicMaterial({ map: picture(canvas), transparent: true, toneMapped: false }),
    );
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    this.el.setObject3D('mesh', mesh);
  },

  highlightAnchor: noRing,

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    mesh?.material.map?.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
