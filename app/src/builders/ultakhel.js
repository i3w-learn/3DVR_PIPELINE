/**
 * "Opposites" as a small play on one low wide stand
 * (tools/build/opposites.js, page app/stages/ultapage.json).
 *
 *   ultakhel   the stand and the pale round of light behind it; a built girl
 *              who acts every word with her body; the two elephants, the two
 *              trains, the two glasses, the hot cup and the bowl of ice; the
 *              words on the front of the stand, English over Hindi
 *
 * An opposite is only seen when the two stand SIDE BY SIDE. So the first of a
 * pair comes alone, in the middle, with its word; then it moves to the left
 * and its opposite comes in on the right, made the same way and in the same
 * colours, so that only the taught difference differs. As the voice says "the
 * opposite of big", the two light in turn, in the order that language says
 * them.
 *
 *   hello   she walks in and waves; one hand high, one low, and they swap
 *   big     an elephant walks in; she stretches her arms wide and high
 *   small   the same elephant, a quarter as tall; a tiny gap in her fingers
 *   long    an engine and five coaches; a light runs along, she counts along
 *   short   the same engine with one coach, its front in line with the first
 *   full    juice pours up to the brim; her flat hand shows "all the way up"
 *   empty   the same glass with nothing in it, turned upside down: not a drop
 *   hot     a steaming cup; she pulls her hand back and blows on it
 *   cold    a bowl of ice; she touches it and shivers
 *   bye     the four pairs on two shelves, each lit as it is named
 *
 * The four languages say each word at a different moment, so WHEN is in
 * `CUES`, read off the clips. If a clip is recorded again, change its row.
 *
 * Everything is a pure sum of the step's own clock (lesson-seconds.js): every
 * headset shows the same moment, and Pause holds it.
 */

import { loadOutlines } from './letter3d.js';
import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import {
  HALF, TAU, arm, ball, clamp01, cyl, during, flat, foot, glow, hand, hop, lerp, look, made, makeChild, painted, part, pop, ramp, reach, ring, rounded, slab, smooth, spun, stick, walk,
} from './ultakhel-kit.js';

/* ---------------------------------------------------------------- when -- */

/**
 * Seconds into each step at which a word is said.
 * `word`: the step's own word. `first`: the pair's first word when it is said
 * again ("… of BIG"). `opp`: "the opposite". `bye.pairs`: the eight words.
 */
const CUES = {
  en: {
    hello: 2.05, big: 0.95, long: 0.95, full: 1.0, hot: 0.8,
    small: { word: 1.05, opp: 1.85, first: 2.5 }, short: { word: 1.0, opp: 1.65, first: 2.35 },
    empty: { word: 1.0, opp: 1.9, first: 2.8 }, cold: { word: 1.3, opp: 2.0, first: 2.85 },
    bye: { pairs: [0.4, 1.0, 1.8, 2.35, 3.2, 3.65, 4.55, 5.05], done: 5.8 },
  },
  hi: {
    hello: 2.5, big: 0.55, long: 0.55, full: 0.55, hot: 0.55,
    small: { word: 0.72, first: 1.45, opp: 1.95 }, short: { word: 0.72, first: 1.45, opp: 2.0 },
    empty: { word: 0.75, first: 1.4, opp: 1.85 }, cold: { word: 0.7, first: 1.4, opp: 1.9 },
    bye: { pairs: [0.25, 0.85, 2.25, 2.85, 3.95, 4.55, 5.95, 6.55], done: 7.55 },
  },
  mr: {
    hello: 2.6, big: 0.45, long: 0.5, full: 0.45, hot: 0.45,
    small: { word: 0.75, first: 1.55, opp: 2.3 }, short: { word: 0.8, first: 1.65, opp: 2.2 },
    empty: { word: 0.85, first: 2.0, opp: 2.8 }, cold: { word: 0.8, first: 1.55, opp: 2.15 },
    bye: { pairs: [0.2, 1.0, 1.7, 2.5, 3.5, 4.55, 5.85, 6.7], done: 7.65 },
  },
  or: {
    hello: 3.0, big: 0.65, long: 0.65, full: 0.65, hot: 0.65,
    small: { word: 1.0, first: 1.6, opp: 2.15 }, short: { word: 1.05, first: 1.8, opp: 2.5 },
    empty: { word: 1.1, first: 1.65, opp: 2.45 }, cold: { word: 1.0, first: 1.85, opp: 2.7 },
    bye: { pairs: [0.3, 1.0, 1.9, 2.65, 3.5, 4.2, 5.45, 6.2], done: 7.5 },
  },
};

/** The language the class is hearing: the folder of the clip the narrator is playing, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/* --------------------------------------------------------------- where -- */

/** The stand: its top, front, back and width. */
const TOP = 0.62;
const STAND = { front: -2.28, back: -3.95, wide: 10.6 };
/** The shelf at the back: it rises out of the stand for the long train, and higher for the last step. */
const SHELF = { front: -2.8, back: -3.75, wide: 10.4, train: 0.62, bye: 1.3 };
const KID = 1.08;

/** Where a thing must stand to be seen `px` pixels right of the middle in the flat teacher view, `far` metres off. */
const X = (px, far) => (px * far) / 437;

const BIG = { z: -3.05, tall: 1.95, alone: X(35, 3.05), pair: X(-45, 3.05) };
const SMALL = { z: -2.8, x: X(245, 2.8), k: 0.25 };
/** A train's length for each engine or coach. The two fronts stand on one line from the child's eye. */
const UNIT = 0.66;
const LONG = { z: -3.02, front: X(300, 3.02) };
const SHORT = { z: -2.62, front: X(300, 2.62) };
/** LONG stands on the face of the shelf, right under the long train; SHORT on the front of the stand, under the short one. */
const ON = { y: TOP + SHELF.train - 0.05, z: SHELF.front }, LONGPX = -60, SHORTPX = ((SHORT.front - UNIT) * 437) / 2.62;
const GLASS = { z: -2.62, high: 1.42, top: 0.35, foot: 0.27, full: 1.37 };
const PAIR = { left: X(-155, 2.62), right: X(190, 2.62), kid: X(48, 2.9) };
const CUP = { z: -2.72, high: 0.98, r: 0.62, left: X(-190, 2.72), right: X(215, 2.72) };

/* --------------------------------------------------------------- words -- */

const FIRST = '#e4521b', OTHER = '#6b3fc4', TITLE = '#c2185b';
const LETTERS = 0.19, CARD = 0.215;

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** An outline of letters-3d.json as three.js shapes, `shift` font units along the row. */
function shapesFor(glyph, unitsPerEm, shift) {
  const path = new THREE.ShapePath(), s = 1 / unitsPerEm, x = (v) => (v + shift) * s;
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * s);
    else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * s);
    else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s);
    else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s);
    else if (c[0] === 'Z') path.currentPath?.closePath();
  }
  return path.toShapes(false);
}
/** Solid letters, `high` metres tall, standing on their foot and centred on their place. */
function solidWord(text, high, color) {
  const group = new THREE.Group();
  loadOutlines().then(({ unitsPerEm, glyphs }) => {
    const em = high / 0.714, shapes = [];
    let pen = 0;
    for (const char of text) {
      const glyph = glyphs[char];
      if (!glyph) { console.warn(`[ultakhel] no outline for "${char}"`); continue; }
      shapes.push(...shapesFor(glyph, unitsPerEm, pen));
      pen += glyph.advance + 0.05 * unitsPerEm;
    }
    const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.024, bevelSize: 0.02, bevelSegments: 2, curveSegments: 8 });
    geometry.computeBoundingBox();
    const box = geometry.boundingBox, face = new THREE.Color(color);
    geometry.translate(-(box.min.x + box.max.x) / 2, 0, 0);
    const mesh = new THREE.Mesh(geometry, [
      new THREE.MeshStandardMaterial({ color: face, roughness: 0.55, emissive: face, emissiveIntensity: 0.22 }),
      new THREE.MeshStandardMaterial({ color: face.clone().multiplyScalar(0.6), roughness: 0.6 }),
    ]);
    mesh.scale.setScalar(em);
    mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
    group.add(mesh);
  });
  return group;
}
let hindiFace = null;
function loadHindi() {
  hindiFace ??= new FontFace('UltaHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
    .then((face) => { document.fonts.add(face); })
    .catch((error) => console.error('[ultakhel] could not load the Hindi letters', error));
  return hindiFace;
}
/** A Hindi word on a white card as wide as the word, `high` metres tall, hanging from its top edge. The browser draws it, because the browser joins the letters. */
function hindiCard(text, high) {
  const group = new THREE.Group();
  loadHindi().then(() => {
    const H = 256, font = '150px UltaHindi, sans-serif';
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = font;
    const W = Math.ceil(probe.measureText(text).width) + 110;
    const map = painted(W, H, (c) => {
      c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 44); c.fill();
      c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
      c.fillStyle = c.strokeStyle = '#33272b'; c.lineWidth = 5;
      c.fillText(text, W / 2, 178); c.strokeText(text, W / 2, 178);
    });
    const mesh = flat(new THREE.PlaneGeometry((high * W) / H, high), '#ffffff');
    mesh.material.map = map; mesh.material.transparent = true;
    mesh.position.y = -high / 2;
    group.add(mesh);
  });
  return group;
}
/** A word: solid English letters with the Hindi card under them. Its place is the foot of the letters. */
function word(en, hi, color) {
  const g = new THREE.Group(), card = hindiCard(hi, CARD);
  card.position.set(0, -0.03, 0.004);
  g.add(solidWord(en, LETTERS, color), card);
  return g;
}

/** Show a thing at a place, this big. */
function put(thing, x, y, z, k = 1) {
  thing.visible = k > 0.004;
  thing.position.set(x, y, z);
  thing.scale.setScalar(Math.max(0.001, k));
}

/* ------------------------------------------------------------ the set -- */

const CREAM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
function block(w, d, h, r, top, side) {
  const lip = 0.05;
  return made([
    part(rounded(w - 0.05, d - 0.05, r, h - lip), 0, -(h - lip) / 2 - lip, 0, side, { rx: HALF }, [1, 1]),
    part(rounded(w, d, r + 0.02, lip), 0, -lip / 2, 0, top, { rx: HALF }, [1, 1]),
  ], { take: true, material: CREAM });
}

/**
 * The toy elephant, facing +z, 1 tall. `trunk(k)`: 0 hanging with a curl, 1
 * lifted high. The big one and the small one are both this, so that nothing
 * but their size is different.
 */
function elephant() {
  const SKIN = '#8fa6c6', DEEP = '#7088ab', PINK = '#f3a9b9', TOE = '#fff6e6', INK = '#22181c';
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  body.add(made([
    ball(1, 0, 0.5, -0.06, SKIN, { sx: 0.27, sy: 0.265, sz: 0.36 }, [0.84, 1.06]),
    stick([0, 0.56, -0.4], [0, 0.34, -0.48], 0.016, DEEP), ball(0.034, 0, 0.32, -0.485, DEEP, { sy: 1.4 }),
  ]));
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0.27);
  body.add(head);
  const eyes = [], r = 0.225;
  head.add(made([
    ball(r, 0, 0.06, 0, SKIN, { sy: 1.04, sz: 0.95 }, [0.88, 1.06]),
    ...[0, 1, 2].map((i) => stick([(i - 1) * 0.012, 0.28, 0.0], [(i - 1) * 0.045, 0.345, 0.0], 0.0085, DEEP, 6)),
    ...[-1, 1].map((s) => ball(0.036, s * 0.128, -0.02, 0.178, PINK, { sz: 0.4 }, [1, 1])),
    // The smile runs behind the trunk and comes out on both sides of it.
    part(new THREE.TorusGeometry(0.118, 0.011, 7, 26, Math.PI * 0.86), 0, -0.005, 0.176, '#7a2f3c', { rz: Math.PI * 1.07, rx: 0.32 }),
    ...[-1, 1].map((s) => cyl(0.006, 0.021, 0.12, s * 0.098, -0.105, 0.2, TOE, { rx: 2.15, rz: s * 0.1 }, undefined, 10)),
  ]));
  const open = made([-1, 1].flatMap((s) => [
    ball(0.044, s * 0.098, 0.095, 0.183, '#ffffff', { sz: 0.55 }, [1, 1]),
    ball(0.029, s * 0.096, 0.093, 0.203, INK, { sz: 0.5 }, [1, 1]),
    ball(0.0105, s * 0.096 + 0.011, 0.105, 0.217, '#ffffff', {}, [1, 1]),
  ]), { cast: false });
  const shut = made([-1, 1].map((s) => part(new THREE.TorusGeometry(0.034, 0.008, 6, 14, Math.PI), s * 0.098, 0.082, 0.208, INK)), { cast: false });
  head.add(open, shut); eyes.push(open, shut);
  const ears = [-1, 1].map((s) => {
    const e = new THREE.Group();
    e.position.set(s * 0.165, 0.11, -0.03);
    e.add(made([
      ball(1, s * 0.155, -0.02, 0, SKIN, { sx: 0.185, sy: 0.225, sz: 0.032 }, [0.88, 1.05]),
      ball(1, s * 0.16, -0.025, 0.017, PINK, { sx: 0.13, sy: 0.165, sz: 0.026 }, [0.95, 1.03]),
    ]));
    head.add(e);
    return e;
  });
  // The trunk: eight pieces, each hung from the one before.
  const joints = [];
  let from = head;
  for (let i = 0; i < 8; i += 1) {
    const j = new THREE.Group(), wide = 0.072 - i * 0.0052;
    j.position.set(0, i ? -0.058 : 0.02, i ? 0 : 0.205);
    j.add(made([ball(wide, 0, 0, 0, SKIN, {}, [0.94, 1.04]), cyl(wide, wide - 0.0052, 0.058, 0, -0.029, 0, SKIN, {}, [0.96, 1.02], 16), ...(i % 2 ? [ring(wide * 0.985, 0.005, 0, -0.01, 0, DEEP, { rx: HALF })] : []), ...(i === 7 ? [ball(wide - 0.004, 0, -0.058, 0, PINK, { sy: 0.5 })] : [])]));
    from.add(j); joints.push(j); from = j;
  }
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => {
    const l = new THREE.Group();
    l.position.set(s * 0.155, 0.36, f > 0 ? 0.13 : -0.26);
    l.add(made([cyl(0.092, 0.1, 0.34, 0, -0.185, 0, SKIN, {}, [0.86, 1.02], 20), ...[-1, 0, 1].map((k) => ball(0.026, k * 0.048, -0.336, 0.086 - Math.abs(k) * 0.016, TOE, { sz: 0.6 }))]));
    g.add(l);
    return l;
  });
  return {
    group: g,
    pose({ gone = 0, going = 0, trunk = 0, T = 0, happy = 0 }) {
      const p = gone * TAU;
      legs.forEach((l, i) => { l.rotation.x = 0.42 * going * Math.sin(p + (i === 0 || i === 3 ? 0 : Math.PI)); });
      body.position.y = 0.012 * going * Math.abs(Math.sin(p));
      body.rotation.z = 0.03 * going * Math.sin(p);
      ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.y = s * (-0.38 + 0.2 * Math.sin(T * 2.4)) ; });
      head.rotation.x = -0.1 * trunk + 0.02 * Math.sin(T * 1.6); head.rotation.y = 0.32 * (1 - going);
      joints.forEach((j, i) => { const rest = i < 5 ? (i ? -0.02 : -0.24) : -0.42, up = i < 1 ? -0.95 : i < 4 ? -0.16 : -0.42; if (!i) j.rotation.z = -0.95 * trunk; j.rotation.x = lerp(rest, up, trunk) + 0.05 * Math.sin(T * 1.8 - i * 0.5) * (1 - 0.4 * trunk); });
      const shutNow = happy > 0.5 || T % 4.3 < 0.12;
      eyes[0].visible = !shutNow; eyes[1].visible = shutNow;
    },
  };
}

/** A toy train: an engine and `n` coaches, going right. Its place is under the middle of its front end. */
function train(n) {
  const g = new THREE.Group(), RED = '#e5383b', BLUE = '#2f86d6', GOLD = '#ffc93a', DARK = '#3a3347', PALE = '#dff3ff';
  const wheels = [], units = [];
  const wheel = () => made([-1, 1].flatMap((s) => [
    cyl(0.088, 0.088, 0.045, 0, 0, s * 0.165, DARK, { rx: HALF }, [1, 1], 22), cyl(0.05, 0.05, 0.05, 0, 0, s * 0.167, GOLD, { rx: HALF }, [1, 1], 16),
    slab(0.15, 0.018, 0.052, 0, 0, s * 0.167, '#fff4d8'), slab(0.018, 0.15, 0.052, 0, 0, s * 0.167, '#fff4d8'),
  ]));
  const soft = (w, h, r, d, x, y, color, shade) => part(rounded(w, h, r, d), x, y, 0, color, {}, shade);
  for (let i = 0; i <= n; i += 1) {
    const u = new THREE.Group(), parts = [slab(UNIT - 0.09, 0.05, 0.3, 0, 0.125, 0, DARK)];
    if (i === 0) {
      parts.push(
        cyl(0.13, 0.13, 0.34, 0.1, 0.29, 0, RED, { rz: HALF }, [0.86, 1.06], 26), cyl(0.137, 0.137, 0.035, 0.265, 0.29, 0, GOLD, { rz: HALF }, undefined, 26), cyl(0.137, 0.137, 0.03, 0.06, 0.29, 0, GOLD, { rz: HALF }, undefined, 26),
        soft(0.24, 0.38, 0.03, 0.32, -0.165, 0.34, RED, [0.88, 1.05]), soft(0.3, 0.05, 0.022, 0.38, -0.165, 0.545, GOLD), soft(0.14, 0.13, 0.03, 0.33, -0.165, 0.415, PALE, [1, 1]),
        cyl(0.05, 0.036, 0.13, 0.19, 0.465, 0, DARK, {}, undefined, 18), cyl(0.062, 0.062, 0.026, 0.19, 0.53, 0, GOLD, {}, undefined, 18), ball(0.048, 0.03, 0.43, 0, GOLD),
        ball(0.036, 0.285, 0.31, 0, '#fff6c4'), part(rounded(0.09, 0.09, 0.02, 0.3), 0.29, 0.13, 0, GOLD, { rz: 0.5 }),
      );
    } else {
      parts.push(
        soft(UNIT - 0.09, 0.34, 0.05, 0.31, 0, 0.32, BLUE, [0.88, 1.05]), soft(UNIT - 0.05, 0.055, 0.026, 0.36, 0, 0.51, '#fff4d8'), slab(UNIT - 0.1, 0.03, 0.316, 0, 0.215, 0, GOLD),
        ...[-1, 0, 1].map((k) => soft(0.125, 0.13, 0.03, 0.32, k * 0.17, 0.365, PALE, [1, 1])), slab(0.09, 0.03, 0.05, UNIT / 2 - 0.01, 0.125, 0, DARK),
      );
    }
    u.add(made(parts));
    for (const s of [-1, 1]) { const w = wheel(); w.position.set(s * 0.17, 0.09, 0); u.add(w); wheels.push(w); }
    u.position.x = -UNIT * (i + 0.5);
    g.add(u); units.push(u);
  }
  return { group: g, units, n: n + 1, roll: (x) => wheels.forEach((w) => { w.rotation.z = -x / 0.09; }) };
}
/** A piece of track `long` metres, from its right end leftwards. */
function track(long) {
  const parts = [-1, 1].map((s) => slab(long, 0.02, 0.03, -long / 2, 0.026, s * 0.165, '#8a86a0'));
  for (let x = 0.12; x < long; x += 0.24) parts.push(slab(0.09, 0.016, 0.46, -x, 0.008, 0, '#c99a62'));
  return made(parts, { take: true });
}

/** A tall clear glass, alike for full and for empty. `fill(0..1)`: how high the juice stands. */
function glass() {
  const g = new THREE.Group(), turned = new THREE.Group(), { high, top, foot: low, full } = GLASS;
  turned.position.y = high / 2;
  const inner = new THREE.Group();
  inner.position.y = -high / 2;
  turned.add(inner); g.add(turned);
  const clear = (opacity) => new THREE.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(top, low, high, 44, 1, true), clear(0.3));
  wall.position.y = high / 2;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(low * 1.01, low, 0.09, 44), clear(0.72));
  base.position.y = 0.045;
  const line = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const edge = new THREE.MeshBasicMaterial({ color: '#7fb4dc', toneMapped: false });
  const lip = new THREE.Mesh(new THREE.TorusGeometry(top, 0.017, 8, 48), line);
  lip.rotation.x = HALF; lip.position.y = high;
  const heel = new THREE.Mesh(new THREE.TorusGeometry(low, 0.013, 8, 44), edge);
  heel.rotation.x = HALF; heel.position.y = 0.014;
  // The outline of the glass, so that an empty one is seen as clearly as a full one; and a long shine.
  const slope = Math.atan((top - low) / high);
  const sides = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, high, 6), edge); m.position.set(s * (top + low) / 2, high / 2, 0); m.rotation.z = -s * slope; return m; });
  const shine = flat(rounded(0.045, high * 0.62, 0.022), '#ffffff', 0.7);
  shine.position.set(-0.17, high * 0.55, (top + low) / 2 * 0.86); shine.rotation.set(slope, 0, slope * 0.6);
  // The juice: a tube whose upper ring is moved to the level, so its side always lies along the glass.
  const N = 40, at = (y) => (low + (top - low) * (y / high)) * 0.955, bottom = 0.09;
  const pos = new Float32Array((N + 1) * 2 * 3), nor = new Float32Array((N + 1) * 2 * 3), index = [];
  for (let i = 0; i <= N; i += 1) {
    const a = (i / N) * TAU, c = Math.cos(a), s = Math.sin(a);
    pos.set([c * at(bottom), bottom, s * at(bottom)], i * 6); nor.set([c, 0, s, c, 0, s], i * 6);
    if (i < N) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const side = new THREE.BufferGeometry();
  side.setAttribute('position', new THREE.BufferAttribute(pos, 3)); side.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); side.setIndex(index);
  const juice = new THREE.Mesh(side, new THREE.MeshStandardMaterial({ color: '#ff8a00', roughness: 0.35, emissive: '#ff7a00', emissiveIntensity: 0.38, side: THREE.DoubleSide, toneMapped: false }));
  juice.frustumCulled = false;
  const skin = flat(new THREE.CircleGeometry(1, 40), '#ffb13d');
  skin.rotation.x = -HALF;
  inner.add(juice, skin, base, wall, heel, ...sides, shine, lip);
  [juice, skin, base, wall, heel, ...sides, shine, lip].forEach((m, i) => { m.renderOrder = 2 + i; m.userData.castShadow = m === juice || m === base; m.userData.receiveShadow = false; });
  return {
    group: g, turned, sides,
    fill(k) {
      const y = bottom + k * (full - bottom), r = at(y);
      juice.visible = skin.visible = k > 0.004;
      for (let i = 0; i <= N; i += 1) { const a = (i / N) * TAU; pos[i * 6 + 3] = Math.cos(a) * r; pos[i * 6 + 4] = y; pos[i * 6 + 5] = Math.sin(a) * r; }
      side.attributes.position.needsUpdate = true;
      skin.position.y = y; skin.scale.set(r, r, 1);
      return y;
    },
  };
}
/** The jug of juice. Its place is the tip of its spout, and it tips about that. */
function jug() {
  const g = new THREE.Group(), pot = new THREE.Group();
  pot.add(made([
    spun([[0, 0], [0.2, 0], [0.25, 0.08], [0.255, 0.22], [0.19, 0.4], [0.165, 0.5], [0.2, 0.58], [0.18, 0.58], [0.15, 0.5], [0, 0.46]], 0, 0, 0, '#2f9c95', {}, [0.86, 1.08], 34),
    cyl(0.257, 0.259, 0.05, 0, 0.17, 0, '#fff4d8', {}, undefined, 34),
    part(new THREE.ConeGeometry(0.075, 0.16, 16), -0.19, 0.55, 0, '#2f9c95', { rz: 0.95 }),
    part(new THREE.TorusGeometry(0.15, 0.026, 9, 22, Math.PI * 1.05), 0.2, 0.31, 0, '#23807a', { rz: -HALF }),
    part(new THREE.CircleGeometry(0.16, 26), 0, 0.53, 0, '#ff9a1a', { rx: -HALF }, [1, 1]),
  ]));
  pot.position.set(0.25, -0.58, 0);
  g.add(pot);
  return g;
}

/** The round white pot that both the hot cup and the bowl of ice are; the band is its only colour. */
function pot(band, deep) {
  const { high: h, r } = CUP;
  return [
    spun([[0, 0], [r * 0.5, 0], [r * 0.52, 0.05], [r * 0.72, h * 0.22], [r * 0.93, h * 0.5], [r, h * 0.8], [r * 1.02, h], [r * 0.95, h], [r * 0.93, h * 0.8], [r * 0.6, h * 0.6], [0, h * 0.58]], 0, 0, 0, '#fffaf2', {}, [0.86, 1.03], 48),
    spun([[r * 0.905, h * 0.44], [r * 0.955, h * 0.5], [r * 1.022, h * 0.76], [r * 1.0, h * 0.79]], 0, 0, 0, band, {}, [0.95, 1.05], 48),
    part(new THREE.TorusGeometry(r * 0.985, 0.022, 8, 48), 0, h, 0, deep, { rx: HALF }),
  ];
}
const CURLS = 3, BITS = 22;
function hotCup() {
  const g = new THREE.Group(), { high: h, r } = CUP;
  g.add(made([
    ...pot('#f0522d', '#d63c1c'),
    part(new THREE.TorusGeometry(0.21, 0.052, 10, 26, Math.PI * 1.1), r * 0.93, h * 0.58, 0, '#fffaf2', { rz: -HALF - 0.1 }),
    part(new THREE.CircleGeometry(r * 0.95, 40), 0, h * 0.93, 0, '#b8622a', { rx: -HALF }, [1, 1]),
  ], { material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }) }));
  // Three curls of steam: white ribbons that wave as they rise and thin away at the top.
  const curls = Array.from({ length: CURLS }, () => {
    const b = new THREE.BufferGeometry(), index = [];
    b.setAttribute('position', new THREE.BufferAttribute(new Float32Array((BITS + 1) * 6), 3));
    b.setAttribute('color', new THREE.BufferAttribute(new Float32Array((BITS + 1) * 8).fill(1), 4));
    for (let i = 0; i < BITS; i += 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    b.setIndex(index);
    const m = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
    m.frustumCulled = false; m.renderOrder = 12; m.userData.castShadow = false;
    g.add(m);
    return m;
  });
  return {
    group: g,
    steam(T, k) {
      curls.forEach((m, n) => {
        const p = m.geometry.attributes.position, c = m.geometry.attributes.color, x0 = (n - 1) * r * 0.55, tall = (n === 1 ? 0.95 : 0.72) * k;
        for (let i = 0; i <= BITS; i += 1) {
          const u = i / BITS, x = x0 + 0.095 * Math.sin(u * 7.5 - T * 2.1 + n * 2) * (0.3 + u), w = 0.062 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)) ** 0.7;
          p.setXYZ(i * 2, x - w, h * 0.95 + u * tall, 0.1); p.setXYZ(i * 2 + 1, x + w, h * 0.95 + u * tall, 0.1);
          const a = 0.95 * k * Math.min(1, u * 6) * (1 - u) ** 0.6;
          c.setW(i * 2, a); c.setW(i * 2 + 1, a);
        }
        p.needsUpdate = c.needsUpdate = true;
        m.visible = k > 0.01;
      });
    },
  };
}
let flake = null;
function snow() {
  flake ??= painted(128, 128, (c) => {
    c.translate(64, 64); c.strokeStyle = '#ffffff'; c.lineWidth = 9; c.lineCap = 'round';
    for (let i = 0; i < 6; i += 1) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -52); c.moveTo(-15, -46); c.lineTo(0, -31); c.lineTo(15, -46); c.stroke(); }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flake, color: '#4fa8ec', transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  s.renderOrder = 12; s.userData.castShadow = false;
  return s;
}
function iceBowl() {
  const g = new THREE.Group(), { high: h, r } = CUP;
  g.add(made(pot('#2f8fe0', '#2374c2'), { material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }) }));
  const cubes = [], edges = [], a = 0.33;
  for (const [x, y, z, rx, ry, rz] of [[-0.36, 0.95, 0.12, 0.2, 0.5, 0.2], [0.0, 0.96, 0.28, -0.1, 0.2, -0.15], [0.37, 0.95, 0.1, 0.15, -0.5, -0.25], [-0.16, 0.99, -0.25, 0.3, 0.9, 0.1], [0.2, 1.0, -0.22, 0.2, 0.3, 0.3], [-0.17, 1.2, 0.05, 0.25, 0.7, -0.2], [0.19, 1.2, 0.06, 0.1, -0.4, 0.22], [0.02, 1.43, 0.02, 0.3, 0.6, 0.12]]) {
    const turn = { rx, ry, rz };
    cubes.push(part(rounded(a, a, 0.05, a * 0.92), x, y * h, z, '#7cc6f7', turn, [0.88, 1.14]));
    edges.push(part(rounded(a * 0.66, a * 0.66, 0.04, a * 0.94), x, y * h, z, '#c9ebff', turn, [1, 1]));
  }
  g.add(made([...cubes, ...edges], { material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, emissive: '#5db4f0', emissiveIntensity: 0.22, side: THREE.DoubleSide }) }));
  const flakes = Array.from({ length: 9 }, (_, i) => { const s = snow(); g.add(s); s.userData.i = i; return s; });
  return {
    group: g,
    frost(T, k, top = 2.0) {
      flakes.forEach((s, i) => {
        const u = (T * 0.22 + i * 0.37) % 1, x = Math.sin(i * 2.4) * 0.72;
        s.position.set(x + 0.06 * Math.sin(T * 1.5 + i), h * (top - 0.75 * u), 0.3 + 0.1 * Math.cos(i * 2.4));
        s.scale.setScalar(0.13 + 0.04 * (i % 3)); s.material.rotation = T * 0.4 + i;
        s.material.opacity = k * Math.sin(Math.PI * u); s.visible = k > 0.01;
      });
    },
  };
}

/* -------------------------------------------------------------- the play -- */

const NAMES = ['big', 'small', 'long', 'short', 'full', 'empty', 'hot', 'cold'];
const clamp = (v) => Math.max(-1, Math.min(1, v));

AFRAME.registerComponent('ultakhel', {
  schema: {
    /** What happens on each step, in step order. */
    acts: { type: 'string', default: '' },
    /** `key:ENGLISH:हिन्दी`, `|` between them: the title and the eight words. */
    words: { type: 'string', default: '' },
  },

  init() {
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);

    const disc = flat(new THREE.CircleGeometry(2.7, 80), '#f3f0ff');
    disc.position.set(0, 1.5, -4.3);
    const stand = block(STAND.wide, STAND.front - STAND.back, 1.1, 0.3, '#ffd08c', '#ffdfae');
    stand.position.set(0, TOP, (STAND.front + STAND.back) / 2);
    this.shelf = block(SHELF.wide, SHELF.front - SHELF.back, 1.3, 0.16, '#ffd08c', '#ffd69a');
    root.add(disc, stand, this.shelf);
    this.ledge = block(1.95, 0.34, 0.36, 0.06, '#ffd08c', '#ffd69a');

    this.glows = Array.from({ length: 8 }, () => glow('#ffd54a'));
    this.big = elephant(); this.small = elephant();
    this.long = train(5); this.short = train(1);
    this.rails = [track(10), track(10)];
    this.full = glass(); this.empty = glass();
    this.jug = jug();
    this.stream = flat(new THREE.CylinderGeometry(0.034, 0.042, 1, 12), '#ff9a1a');
    this.stream.geometry.translate(0, -0.5, 0);
    this.hot = hotCup(); this.cold = iceBowl();
    this.puffs = Array.from({ length: 4 }, () => glow('#ffffff'));
    this.runner = glow('#fff3a0');
    this.runner.renderOrder = 14;
    this.words = {};
    for (const one of this.data.words.split('|')) {
      const [key, en, hi] = one.split(':');
      this.words[key] = word(en, hi, key === 'title' ? TITLE : NAMES.indexOf(key) % 2 ? OTHER : FIRST);
    }
    this.kid = makeChild();
    this.things = [this.ledge, ...this.glows, this.big.group, this.small.group, this.long.group, this.short.group, ...this.rails, this.full.group, this.empty.group, this.jug, this.stream, this.hot.group, this.cold.group, ...this.puffs, this.runner, ...Object.values(this.words)];
    root.add(...this.things, this.kid.group);
  },

  tick() {
    if (!showing(this.el)) return;
    const index = Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1)), act = this.acts[index];
    const t = stepSeconds(), T = lessonSeconds(), cue = (CUES[spoken()] ?? CUES.en)[act];
    if (cue === undefined) return;
    const { kid } = this;
    this.T = T;

    // Everything put away; each act brings out what it needs.
    for (const g of this.things) { g.visible = false; g.rotation.set(0, 0, 0); }
    this.lights = 0;
    this.rise(0);
    for (const one of [this.full, this.empty]) { one.turned.rotation.set(0, 0, 0); one.turned.position.y = GLASS.high / 2; one.fill(0); one.sides.forEach((m) => { m.visible = true; }); }
    for (const tr of [this.long, this.short]) tr.units.forEach((u) => { u.position.y = 0; });

    kid.group.rotation.set(0, 0, 0); kid.torso.rotation.set(0, 0, 0); kid.head.rotation.set(0, 0, 0);
    kid.group.scale.setScalar(KID);
    kid.torso.position.y = kid.m.hip + 0.004 * Math.sin(T * 2);
    kid.face.middles.position.set(0, 0, 0);
    look(kid, 'open', 'smile');
    for (const i of [0, 1]) { hand(kid, i); kid.arms[i].fist.scale.setScalar(1); arm(kid, i, (i ? 1 : -1) * kid.rest[0], kid.rest[1], kid.rest[2]); }
    foot(kid, 0); foot(kid, 1);

    this[`act_${act}`](t, cue);
    if (kid.face.open.visible && T % 3.9 < 0.12) look(kid, 'shut', kid.face.oh.visible ? 'oh' : kid.face.laugh.visible ? 'laugh' : 'smile');
  },

  /* ---- what every act uses ---- */

  /** The shelf, `h` above the stand; `wide`: how much of its whole width is used. */
  rise(h, wide = 1, x = 0) {
    this.up = h;
    this.shelf.visible = h > 0.002;
    this.shelf.position.set(x, TOP + h, (SHELF.front + SHELF.back) / 2);
    this.shelf.scale.x = wide;
    // Two shelves of small things: no long shadows across the back one.
    this.shelf.receiveShadow = wide === 1;
  },
  /** Say a word: on the front of the stand, under a thing seen `px` to the side. `lit`: seconds at which it hops again. */
  say(key, px, t, at, lit = [], { grow = 0.13, k = 1, y = TOP - 0.05, z = STAND.front, leave = 0 } = {}) {
    let up = 0;
    for (const s of lit) up += hop(t, s, grow, 0.45);
    put(this.words[key], X(px, -z), y - LETTERS * k, z + 0.012, pop(t, at, 0.3) * k * (1 + up) * (1 - leave));
  },
  /** A soft light behind a thing. */
  shine(x, y, z, size, k, color = '#ffd54a', high = size) {
    if (k < 0.01) return;
    const g = this.glows[this.lights++ % this.glows.length];
    g.visible = true; g.position.set(x, y, z); g.scale.set(size, high, 1); g.material.color.set(color); g.material.opacity = 0.95 * clamp01(k);
  },
  stand(x, z, y = TOP) { this.kid.group.position.set(x, y, z); },
  /** Walk from one place to another between two moments. */
  go(t, from, to, t0, t1, y = TOP) {
    const k = ramp(t, t0, t1);
    this.stand(lerp(from[0], to[0], k), lerp(from[1], to[1], k), y);
    walk(this.kid, t, during(t, t0, t1, 0.12), Math.sign(to[0] - from[0]) || 1);
    return k;
  },
  watch(x, y) {
    const { kid } = this, dx = x - kid.group.position.x, dy = y - (kid.group.position.y + (kid.m.neck + kid.m.R) * KID);
    kid.face.middles.position.set(clamp(dx * 2) * kid.face.reach, clamp(dy * 2) * kid.face.reach * 0.75, 0);
    kid.head.rotation.y = clamp(dx * 0.7) * 0.42; kid.head.rotation.x = clamp(-dy * 0.7) * 0.22;
  },
  /** Move hand `i` from rest to a place in her own measure. */
  pose(i, x, y, z, k) {
    if (k <= 0) return;
    const r = this.kid.rest, s = i ? 1 : -1;
    arm(this.kid, i, lerp(s * r[0], x, k), lerp(r[1], y, k), lerp(r[2], z, k));
  },
  cheer(t, at) {
    const k = ramp(t, at, at + 0.35);
    if (k <= 0) return;
    look(this.kid, 'happy', 'laugh');
    this.kid.group.position.y += 0.07 * Math.abs(Math.sin((t - at) * 5)) * during(t, at, at + 3, 0.2);
    for (const i of [0, 1]) this.pose(i, (i ? 1 : -1) * (0.4 + 0.03 * Math.sin(t * 9)), 1.3, 0.08, k);
  },
  /** How much each of a pair is lit as "the opposite of …" is said: [the first, its opposite]. */
  turns(t, cue) {
    const one = (at) => during(t, at, at + 0.95, 0.15);
    return [one(cue.first), Math.max(one(cue.opp), during(t, cue.word, cue.word + 0.6, 0.15) * 0.8)];
  },
  hops: (t, cue, high = 0.09) => [hop(t, cue.first, high, 0.45), hop(t, cue.opp, high, 0.45)],

  /* ---- the acts ---- */

  act_hello(t, cue) {
    const { kid } = this, home = X(0, 2.75);
    const k = this.go(t, [X(-300, 2.9), -2.9], [home, -2.75], 0, 0.95);
    if (k >= 1 || t > 0.8) {
      const w = during(t, 0.75, cue - 0.1, 0.25);
      this.pose(0, -0.4 - 0.07 * Math.sin(t * 8), 1.2, 0.1, w);
      if (w > 0.4) look(kid, 'happy', 'laugh');
    }
    // One hand high, one low; then they change over, and once more.
    const on = during(t, cue - 0.1, 5.6, 0.3);
    if (on > 0) {
      const flip = ramp(t, cue + 0.95, cue + 1.35) - ramp(t, cue + 2.0, cue + 2.4);
      const high = [1 - flip, flip];
      for (const i of [0, 1]) { hand(kid, i, on > 0.5 ? 'level' : 'round'); this.pose(i, (i ? 1 : -1) * 0.36, lerp(0.5, 1.33, high[i]), 0.16, on); }
      this.watch(home + (high[1] - 0.5) * 1.2, TOP + 1.1 + 0.4);
      kid.torso.rotation.z = 0.07 * (high[1] - 0.5) * 2 * on;
      look(kid, 'open', 'laugh');
    }
    this.shine(home, 1.45, -3.2, 3.0, ramp(t, cue, cue + 0.3) * 0.75);
    this.say('title', 0, t, cue, [cue + 1.1, cue + 2.15]);
  },

  act_big(t, cue) {
    const { kid } = this;
    this.go(t, [0, -2.75], [X(-325, 2.85), -2.85], 0, 0.8);
    this.say('title', 0, 1, 0, [], { leave: ramp(t, 0, 0.25) });
    const come = clamp01(t / 1.25), x = lerp(X(640, 3.05), BIG.alone, 1 - (1 - come) ** 1.6), going = during(t, -1, 1.35, 0.25);
    this.elephants(t, x, 1, 0, going, { trunk: during(t, 2.2, 4.8, 0.5), light: during(t, cue, cue + 1.2, 0.2), gone: come * 2.6 });
    this.say('big', 35, t, cue);
    const wide = during(t, Math.max(0.85, cue), 5.2, 0.35);
    this.watch(x, 2.0);
    if (wide > 0) {
      // As wide as she can, and then as high.
      const up = 0.5 + 0.5 * Math.sin((t - 1.4) * 2.3);
      for (const i of [0, 1]) { hand(kid, i, wide > 0.4 ? 'level' : 'round', (i ? 1 : -1) * lerp(0.1, 0.9, up)); this.pose(i, (i ? 1 : -1) * lerp(0.62, 0.42, up), lerp(1.0, 1.4, up), 0.12, wide); }
      look(kid, 'open', 'laugh');
    }
  },
  /** The big elephant at x, this big; and the small one, `little` of its way in. */
  elephants(t, x, k, little, going, { trunk = 0, light = 0, light2 = 0, up = 0, up2 = 0, gone = 0, trunk2 = 0, yaw = 0 } = {}) {
    const { T } = this;
    if (k > 0) {
      put(this.big.group, x, TOP + up, BIG.z, BIG.tall * k);
      this.big.group.rotation.y = -0.62 - 0.6 * going + yaw;
      this.big.pose({ gone, going, trunk, T, happy: trunk });
      this.shine(x, TOP + 1.05, BIG.z - 0.75, 3.7, light * k);
    }
    if (little > 0) {
      put(this.small.group, lerp(X(640, 2.8), SMALL.x, little), TOP + up2, SMALL.z, BIG.tall * SMALL.k * k);
      this.small.group.rotation.y = -0.62 - 0.6 * during(little, -1, 1, 0.1);
      this.small.pose({ gone: little * 7, going: during(little, -1, 1, 0.1), trunk: trunk2, T: T + 1.3, happy: trunk2 });
      this.shine(SMALL.x, TOP + 0.27, SMALL.z - 0.35, 1.25, light2 * k);
    }
  },

  act_small(t, cue) {
    const { kid } = this, [l1, l2] = this.turns(t, cue), [h1, h2] = this.hops(t, cue);
    const move = ramp(t, 0, 0.7), come = smooth(t / Math.min(1.0, cue.word + 0.15));
    this.stand(X(-325, 2.85), -2.85);
    this.elephants(t, lerp(BIG.alone, BIG.pair, move), 1, come, 0.55 * during(t, 0, 0.75, 0.2), { gone: move * 0.6, light: l1, light2: l2, up: h1, up2: h2, trunk2: during(t, 3.6, 5.2, 0.4) });
    this.say('big', lerp(35, -45, move), 1 + t, 0, [1 + cue.first]);
    this.say('small', 245, t, cue.word, [cue.opp]);
    // She bends down, and shows a tiny gap between finger and thumb.
    const down = during(t, cue.word - 0.3, 5.6, 0.4);
    kid.torso.position.y -= 0.13 * down; kid.torso.rotation.x = 0.16 * down;
    foot(kid, 0); foot(kid, 1);
    this.watch(t < cue.first || t > cue.first + 0.9 ? SMALL.x : BIG.pair, t < cue.first || t > cue.first + 0.9 ? 0.9 : 1.9);
    if (down > 0) {
      hand(kid, 0, down > 0.3 ? 'pinch' : 'round');
      kid.arms[0].fist.scale.setScalar(1 + 0.35 * down);
      this.pose(0, -0.4, 0.92 + 0.015 * Math.sin(t * 5), 0.26, down);
      this.pose(1, 0.2, 0.55, 0.22, down);
      if (t > 3.5) look(kid, 'happy', 'smile');
    } else kid.arms[0].fist.scale.setScalar(1);
  },

  act_long(t, cue) {
    const { kid } = this, base = TOP;
    // The elephants make room.
    this.elephants(t, BIG.pair, 1 - ramp(t, 0, 0.3), 1, 0);
    this.say('big', -45, 1, 0, [], { leave: ramp(t, 0, 0.2) }); this.say('small', 245, 1, 0, [], { leave: ramp(t, 0, 0.2) });
    // In it rolls from the left, and stops.
    const roll = clamp01((t - 0.15) / 1.85), x = lerp(X(-600, 3.02), LONG.front, 1 - (1 - roll) ** 2);
    const light = 2.35, run = ramp(t, light, light + 1.1), count = 2.6, each = 0.42;
    this.trainAt(this.long, x, base, LONG.z, 1);
    this.long.units.forEach((u, i) => { const from = 5 - i; u.position.y = hop(t, count + from * each, 0.07, 0.4); });
    put(this.rails[0], 5, base, LONG.z, ramp(t, 0.1, 0.4) > 0.5 ? 1 : 0);
    this.say('long', LONGPX, t, cue);
    const left = LONG.front - UNIT * 6;
    if (t > light && t < light + 1.3) { const r = this.runner; r.visible = true; r.position.set(lerp(left, LONG.front, run), base + 0.33, LONG.z + 0.3); r.scale.set(0.95, 0.95, 1); r.material.opacity = 0.95 * during(t, light, light + 1.25, 0.15); }
    this.shine((left + LONG.front) / 2, base + 0.35, LONG.z - 0.5, 5.2, during(t, light, count + 6 * each + 0.4, 0.3) * 0.7, '#ffd54a', 2.2);
    // She walks along behind it and points at every piece.
    const far = -3.42, go = ramp(t, 0, 0.5), along = clamp01((t - count) / (each * 5)), kx = lerp(left + 0.1, LONG.front - 0.1, along);
    if (t < count) this.stand(lerp(X(-325, 2.85), left + 0.1, go), lerp(-2.85, far, go), base); else this.stand(kx, far, base);
    if (t < 0.5) walk(kid, t, during(t, 0, 0.5, 0.12), 1);
    if (t > count && along < 1) { const p = t * 11; foot(kid, 0, 0, Math.max(0, 0.05 * Math.sin(p))); foot(kid, 1, 0, Math.max(0, -0.05 * Math.sin(p))); }
    const arms = during(t, Math.max(0.6, cue), count - 0.1, 0.3);
    if (arms > 0) { for (const i of [0, 1]) { hand(kid, i, arms > 0.4 ? 'level' : 'round'); this.pose(i, (i ? 1 : -1) * 0.66, 0.98, 0.1, arms); } look(kid, 'open', 'laugh'); }
    if (t > count - 0.2) {
      const on = during(t, count - 0.15, count + each * 6 + 0.3, 0.2), beat = Math.max(0, Math.sin(((t - count) / each) * TAU + 0.6));
      reach(kid, 1, kid.group.position.x + 0.2, base + 0.72 + 0.09 * beat, LONG.z - 0.1, on);
      this.watch(kid.group.position.x + 0.25, base + 0.4);
      if (t > count + each * 6) look(kid, 'happy', 'laugh');
    } else this.watch(x - 0.6, base + 0.3);
  },
  trainAt(tr, x, y, z, k) { put(tr.group, x, y + 0.034 * k, z, k); tr.roll(x); },

  act_short(t, cue) {
    const { kid } = this, lift = ramp(t, 0, 0.45), base = TOP + SHELF.train * lift, [l1, l2] = this.turns(t, cue), [h1, h2] = this.hops(t, cue, 0.07);
    this.rise(SHELF.train * lift);
    // The shelf lifts the long train, and its word goes up with it, to make room for the short one.
    this.trainAt(this.long, LONG.front, base + h1, LONG.z, 1);
    const come = clamp01(t / Math.min(1.1, cue.word + 0.3)), x = lerp(X(-560, 2.62), SHORT.front, 1 - (1 - come) ** 2);
    this.trainAt(this.short, x, TOP + h2, SHORT.z, 1);
    put(this.rails[0], 5, base, LONG.z, 1); put(this.rails[1], 5, TOP, SHORT.z, 1);
    this.shine(LONG.front - UNIT * 3, base + 0.35, LONG.z - 0.5, 5.2, l1 * 0.9, '#ffd54a', 2.2);
    this.shine(SHORT.front - UNIT, TOP + 0.3, SHORT.z - 0.16, 2.1, l2, '#ffd54a', 1.15);
    if (t < 0.2) this.say('long', LONGPX, 1, 0, [], { leave: ramp(t, 0, 0.18) }); else this.say('long', LONGPX, t, 0.25, [cue.first], { ...ON, y: base - 0.05 });
    this.say('short', SHORTPX, t, cue.word, [cue.opp]);
    // Two flat hands close together: only so much.
    const sx = LONG.front - 0.1, on = during(t, cue.word - 0.2, 5.7, 0.35);
    this.stand(sx, -3.42, base);
    this.watch(t > cue.first && t < cue.first + 0.9 ? -1 : SHORT.front - UNIT, base);
    for (const i of [0, 1]) this.pose(i, (i ? 1 : -1) * (0.12 + 0.02 * Math.sin(t * 5)), 0.78, 0.3, on);
    if (on > 0.4) for (const i of [0, 1]) { hand(kid, i, 'level'); kid.arms[i].fist.rotation.set(HALF, 0, (i ? 1 : -1) * HALF); }
    if (t > 3.3) look(kid, 'happy', 'smile');
  },

  act_full(t, cue) {
    const { kid } = this, gone = ramp(t, 0, 0.3), base = SHELF.train * (1 - ramp(t, 0.05, 0.5));
    this.rise(base);
    if (gone < 1) { this.trainAt(this.long, LONG.front, TOP + base, LONG.z, 1 - gone); this.trainAt(this.short, SHORT.front, TOP, SHORT.z, 1 - gone); }
    this.say('long', LONGPX, 1, 0, [], { ...ON, y: ON.y - SHELF.train + base, leave: gone }); this.say('short', SHORTPX, 1, 0, [], { leave: gone });
    put(this.full.group, 0, TOP, GLASS.z, pop(t, 0.05, 0.35));
    // The jug comes, pours to the brim, and goes.
    const from = 0.45, to = 2.0, over = ramp(t, 0.05, 0.4) * (1 - ramp(t, to + 0.1, to + 0.6)), tip = ramp(t, 0.2, 0.48) * (1 - ramp(t, to - 0.12, to + 0.15));
    const level = clamp01((t - from) / (to - from)), y = this.full.fill(level), sy = TOP + GLASS.high + 0.2;
    if (over > 0) { put(this.jug, 0.07 + 0.3 * (1 - over), sy + 1.0 * (1 - over), GLASS.z, 1); this.jug.rotation.z = 1.05 * tip; }
    if (t > from - 0.05 && t < to) { const s = this.stream; put(s, 0.05, sy, GLASS.z, 1); s.scale.set(1, Math.max(0.02, sy - (TOP + y)), 1); }
    this.say('full', 0, t, cue);
    // Her flat hand goes up beside the glass, all the way to the brim.
    this.go(t, [LONG.front - 0.1, -3.42], [X(-150, 2.75), -2.75], 0, 0.85, TOP + base * 0.4);
    const on = during(t, 1.5, 5.4, 0.35), rise = ramp(t, 2.1, 2.9);
    this.watch(0, TOP + lerp(y, GLASS.full, rise));
    if (on > 0) {
      hand(kid, 1, 'level');
      reach(kid, 1, -0.62, TOP + lerp(0.55, GLASS.full + 0.02, rise), GLASS.z + 0.1, on);
      if (rise > 0.8) look(kid, 'open', 'laugh');
    }
    this.shine(0, TOP + 0.8, GLASS.z - 0.6, 2.9, during(t, 2.7, 5.4, 0.3));
  },

  act_empty(t, cue) {
    const { kid } = this, [l1, l2] = this.turns(t, cue), [h1] = this.hops(t, cue);
    const move = ramp(t, 0, 0.6), z = GLASS.z;
    put(this.full.group, lerp(0, PAIR.left, move), TOP + h1, z, 1); this.full.fill(1);
    // The second glass: the same, and nothing in it. Over it goes, and not a drop falls.
    const over = ramp(t, cue.word + 0.1, cue.word + 0.75) - ramp(t, 4.1, 4.75), lift = 0.2 * over;
    put(this.empty.group, PAIR.right, TOP + lift, z, pop(t, 0.05, 0.4));
    // It turns with its mouth to the class, so that they look right into it.
    this.empty.turned.rotation.x = Math.PI * over;
    this.empty.sides.forEach((m) => { m.visible = Math.abs(Math.cos(Math.PI * over)) > 0.85; });
    this.empty.turned.rotation.z = 0.06 * Math.sin(t * 16) * during(t, cue.word + 0.8, 3.9, 0.2);
    this.say('full', lerp(0, -155, move), 1 + t, 0, [1 + cue.first]);
    this.say('empty', 190, t, cue.word, [cue.opp]);
    this.shine(PAIR.left, TOP + 0.75, z - 0.6, 2.7, l1); this.shine(PAIR.right, TOP + 0.8, z - 0.6, 2.7, l2);
    this.go(t, [X(-150, 2.75), -2.75], [PAIR.kid, -2.9], 0, Math.min(0.8, cue.word));
    const hold = during(t, cue.word - 0.1, 4.8, 0.2);
    this.watch(t > cue.first && t < cue.first + 0.8 ? PAIR.left : PAIR.right, 1.5);
    if (hold > 0) {
      // Both hands on the glass while it turns.
      const cy = TOP + lift + GLASS.high / 2, a = Math.PI * over;
      reach(kid, 1, PAIR.right - 0.33, cy - 0.1 * Math.cos(a), z - 0.1 * Math.sin(a) - 0.03, hold);
      reach(kid, 0, PAIR.right - 0.33, cy + 0.1 * Math.cos(a), z + 0.1 * Math.sin(a) + 0.05, hold);
    }
    const shrug = during(t, 4.75, 6.2, 0.25);
    if (shrug > 0) {
      for (const i of [0, 1]) { hand(kid, i, 'level', (i ? 1 : -1) * 0.35); this.pose(i, (i ? 1 : -1) * 0.4, 0.86, 0.22, shrug); }
      kid.head.rotation.z = 0.14 * shrug; kid.torso.position.y += 0.02 * shrug;
      look(kid, 'open', 'laugh'); this.watch(kid.group.position.x, TOP + 1.25);
      kid.head.rotation.z = 0.14 * shrug;
    }
  },

  act_hot(t, cue) {
    const { kid } = this, gone = ramp(t, 0, 0.3), size = pop(t, 0.1, 0.4), z = CUP.z;
    if (gone < 1) { put(this.full.group, PAIR.left, TOP, GLASS.z, 1 - gone); this.full.fill(1); put(this.empty.group, PAIR.right, TOP, GLASS.z, 1 - gone); }
    this.say('full', -155, 1, 0, [], { leave: gone }); this.say('empty', 190, 1, 0, [], { leave: gone });
    const cx = X(35, 2.72);
    put(this.hot.group, cx, TOP, z, size);
    this.hot.steam(this.T, ramp(t, 0.35, 0.9));
    const heat = ramp(t, cue - 0.2, cue + 0.2) * (0.86 + 0.12 * Math.sin(t * 4));
    this.shine(cx, TOP + 0.75, z - 0.7, 3.8, heat, '#ff7a3c'); this.shine(cx, TOP + 1.2, z - 0.68, 2.1, heat * 0.8, '#ffb35a');
    this.say('hot', 35, t, cue);
    const kx = X(-215, 2.8);
    this.go(t, [PAIR.kid, -2.9], [kx, -2.8], 0, 0.7);
    // A hand goes to it … ouch! … and is blown on.
    const touch = 1.75, near = ramp(t, 0.95, touch), back = ramp(t, touch, touch + 0.18), blow = during(t, touch + 0.35, 5.3, 0.3);
    this.watch(cx, 1.4);
    const ex = kx + 0.27, fx = lerp(ex, cx - CUP.r - 0.08, near), hx = lerp(fx, kx + 0.37, back), hy = lerp(lerp(1.2, 1.38, near), TOP + 0.9 * KID, back), hz = lerp(z + 0.05, -2.5, back);
    if (near > 0) reach(kid, 1, hx + 0.02 * Math.sin(t * 40) * during(t, touch, touch + 0.6, 0.1), hy, hz, ramp(t, 0.95, 1.2) * (1 - ramp(t, 5.2, 5.5)));
    if (back > 0) {
      kid.torso.rotation.z = 0.1 * during(t, touch, touch + 0.7, 0.12);
      look(kid, blow > 0.3 ? 'open' : 'shut', t < 5.3 ? 'oh' : 'smile');
      hand(kid, 1, 'level', Math.PI * 0.79); kid.arms[1].fist.scale.setScalar(1.15); kid.head.rotation.y = 0.42 * blow; kid.head.rotation.x = 0.12 * blow;
      kid.face.middles.position.set(0.5 * kid.face.reach, -0.6 * kid.face.reach, 0);
      if (blow > 0) this.puffs.forEach((p, i) => {
        const u = ((t * 1.5 + i / 4) % 1);
        p.visible = true; p.position.set(kx + 0.1 + 0.2 * u, TOP + (kid.m.neck + 0.115) * KID - 0.04 * u, -2.5 + 0.05 * u); p.scale.setScalar(0.07 + 0.13 * u); p.material.opacity = 0.95 * blow * (1 - u); p.renderOrder = 15;
      });
    }
  },

  act_cold(t, cue) {
    const { kid } = this, [l1, l2] = this.turns(t, cue), [h1, h2] = this.hops(t, cue);
    const move = ramp(t, 0, 0.65), z = CUP.z, cx = lerp(X(35, 2.72), CUP.left, move), bx = CUP.right;
    put(this.hot.group, cx, TOP + h1, z, 1); this.hot.steam(this.T, 1);
    put(this.cold.group, bx, TOP + h2, z, pop(t, 0.1, 0.4)); this.cold.frost(this.T, ramp(t, 0.5, 1.1));
    const chill = ramp(t, cue.word - 0.2, cue.word + 0.2);
    this.shine(cx, TOP + 0.75, z - 0.7, 2.9 + 0.6 * l1, 0.55 + 0.4 * l1, '#ff7a3c');
    this.shine(bx, TOP + 0.85, z - 0.7, 3.1 + 0.6 * l2, chill * (0.65 + 0.35 * l2), '#5cc0ff'); this.shine(bx, TOP + 1.2, z - 0.68, 2.0, chill * 0.75, '#ffffff');
    this.say('hot', lerp(35, -190, move), 1 + t, 0, [1 + cue.first]);
    this.say('cold', 215, t, cue.word, [cue.opp]);
    const kx = X(12, 2.62);
    this.go(t, [X(-215, 2.8), -2.8], [kx, -2.62], 0, 0.75);
    // She touches the ice as it is named; brrr! She hugs herself and shivers.
    const near = ramp(t, cue.word - 0.35, cue.word + 0.15), hug = ramp(t, cue.word + 0.55, cue.word + 0.85) * (1 - ramp(t, 5.4, 5.8));
    this.watch(t > cue.first && t < cue.first + 0.8 ? CUP.left : bx, 1.6);
    if (near > 0 && hug < 1) reach(kid, 1, bx - 0.48, TOP + 1.08, z + 0.05, near * (1 - hug));
    if (hug > 0) {
      const q = 0.016 * Math.sin(t * 34) * hug;
      kid.group.position.x += q; kid.torso.rotation.z = 0.02 * Math.sin(t * 31) * hug; kid.torso.position.y -= 0.03 * hug;
      this.pose(0, 0.13, 0.84, 0.21, hug); this.pose(1, -0.13, 0.78, 0.23, hug);
      look(kid, hug > 0.5 ? 'shut' : 'open', 'oh');
      if (t > 4.4) look(kid, 'happy', 'smile');
    }
  },

  act_bye(t, cue) {
    const { kid } = this, up = SHELF.bye * ramp(t, 0, 0.4), base = TOP + up, gone = ramp(t, 0, 0.2), { pairs, done } = cue;
    this.rise(up, 0.39, X(58, 2.8));
    this.say('hot', -190, 1, 0, [], { leave: gone }); this.say('cold', 215, 1, 0, [], { leave: gone });
    this.go(t, [X(12, 2.62), -2.62], [X(-322, 2.52), -2.52], 0, 0.48);
    const zU = -2.98, zD = -2.58, lit = pairs.map((s) => during(t, s, s + 0.62, 0.12)), all = ramp(t, done, done + 0.4);
    const jump = pairs.map((s, i) => hop(t, s, 0.09, 0.45) + hop(t, done + 0.1 + i * 0.05, 0.09, 0.5));
    const come = (i) => pop(t, 0.12 + i * 0.03, 0.3), L = (i) => Math.max(lit[i], all * 0.75);
    const at = [-150, -12, 0, 0, -165, -28, 122, 272];
    // Above: the elephants and the trains.
    const xb = X(at[0], -zU), xs = X(at[1], -zU), tall = 0.8;
    put(this.big.group, xb, base + jump[0], zU, tall * come(0)); this.big.group.rotation.y = -0.4; this.big.pose({ T: this.T });
    put(this.small.group, xs, base + jump[1], zU + 0.05, tall * SMALL.k * come(1)); this.small.group.rotation.y = -0.4; this.small.pose({ T: this.T + 1.3, trunk: 0 });
    const k = 0.44, front = X(322, -zU), ledge = 0.36;
    put(this.ledge, front - UNIT * 3 * k - 0.02, base + ledge * come(2), zU - 0.2, come(2));
    this.trainAt(this.long, front, base + ledge * come(2) + jump[2], zU - 0.2, k * come(2));
    this.trainAt(this.short, front * 0.95, base + jump[3], zU + 0.1, k * come(3));
    // Below: the glasses, the cup and the ice.
    const gk = 0.5, ck = 0.49, xf = X(at[4], -zD), xe = X(at[5], -zD), xh = X(at[6], -zD), xc = X(at[7], -zD);
    put(this.full.group, xf, TOP + jump[4], zD, gk * come(4)); this.full.fill(1);
    put(this.empty.group, xe, TOP + jump[5], zD, gk * come(5)); this.empty.turned.rotation.z = 0;
    // The cup and the bowl are already here: they only move to their places and grow small.
    const shift = ramp(t, 0, 0.4);
    put(this.hot.group, lerp(CUP.left, xh, shift), TOP + jump[6], lerp(CUP.z, zD, shift), lerp(1, ck, shift)); this.hot.steam(this.T, 0.75);
    put(this.cold.group, lerp(CUP.right, xc, shift), TOP + jump[7], lerp(CUP.z, zD, shift), lerp(1, 0.45, shift)); this.cold.frost(this.T, 0.9, 1.5);
    const sx = front - UNIT * 3 * k, ssx = front * 0.95 - UNIT * k;
    const glows = [[xb, base + 0.45, zU - 0.4, 1.6], [xs, base + 0.12, zU - 0.15, 0.7], [sx, base + ledge + 0.12, zU - 0.4, 2.2], [ssx, base + 0.12, zU - 0.02, 1.0], [xf, TOP + 0.36, -2.78, 1.25], [xe, TOP + 0.36, -2.78, 1.25], [xh, TOP + 0.35, -2.78, 1.4], [xc, TOP + 0.4, -2.78, 1.4]];
    glows.forEach(([x, y, z, s], i) => this.shine(x, y, z, s, L(i), i === 6 ? '#ff8a4c' : i === 7 ? '#5cc0ff' : '#ffc62e'));
    const say = (key, px, i, y, z, kk) => this.say(key, px, t, 0.15 + i * 0.03, [pairs[i], done + 0.1 + i * 0.05], { y, z, k: kk, grow: 0.09 });
    const upper = { y: base - 0.055, z: SHELF.front, k: 0.86 }, lower = { y: TOP - 0.05, z: STAND.front, k: 0.76 };
    [at[0], at[1], 143, 283].forEach((px, i) => say(NAMES[i], px, i, upper.y, upper.z, upper.k));
    [at[4], at[5], at[6], at[7]].forEach((px, i) => say(NAMES[i + 4], px, i + 4, lower.y, lower.z, lower.k));
    // She points to each pair as it is named, and at the end she cheers.
    const now = pairs.findLastIndex((s) => t >= s - 0.05), where = glows[Math.max(0, now)];
    if (t < done) { this.watch(where[0], where[1]); reach(kid, 1, kid.group.position.x + 0.45, TOP + (now > 3 ? 0.95 : 1.4), -2.4, ramp(t, 0.7, 0.95)); hand(kid, 1, t > 0.8 ? 'level' : 'round', now > 3 ? -0.1 : 0.7); }
    this.cheer(t, done);
  },

  remove() { this.el.removeObject3D('mesh'); },
});
