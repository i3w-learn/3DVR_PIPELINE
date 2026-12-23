/**
 * "Greater than, less than, equal" as a little play with ten mangoes and a
 * parrot, on one plain page (tools/build/comparenumbers.js, page
 * app/stages/tulnapage.json).
 *
 *   tulnakhel   a round of light, one low stand, ten toy mangoes in two
 *               towers, a big number over each, and a green parrot between
 *
 * MORE is seen as TALLER: every mango is the same size and lies on the one
 * below it. The parrot loves mangoes, so his open beak turns to the bigger
 * tower; and the sign between the numbers is his beak: two bars hinged at one
 * end, of the beak's own colour, that rise from it and open as it opens. When
 * the towers are level he cannot choose. He shuts his beak and smiles, and
 * the same two bars lie level: =.
 *
 * There are always ten mangoes (7 and 3, 2 and 8, 5 and 5), so nothing comes
 * from nowhere: between one pair and the next they hop from tower to tower.
 *
 *   hello   he flies in and waves; a tall tower, a short one; they clear
 *   look    the two towers are built, or changed, each at its number
 *   say     the sign and its word. The mangoes that have a partner in the
 *           other tower turn one soft colour in both; the extra ones shine
 *
 * When each word is said is in tulnakhel-plan.js. Everything here is a sum of
 * the step's own clock (lesson-seconds.js): every headset shows the same
 * moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { mergeParts, place } from './terrain.js';
import { ACTS, LEFT, RIGHT, SIGN, TIMES, WORDS } from './tulnakhel-plan.js';

/* ------------------------------------------------------------- the plan -- */

/** The stand's top, and the line the towers stand on. */
const TOP = 0.24;
const LINE = -2.2;
/** How far each tower is to the side, how much each mango adds, and half a mango's height. */
const SIDE = 1.16;
const PITCH = 0.163;
const HALF = 0.09;
/** The numbers and the sign share one line; the word and its Hindi stand under the sign. */
const NUMBER = { y: 1.615, h: 0.77 };
const SIGN_Y = NUMBER.y + NUMBER.h / 2;
const WORD = { y: 1.37, h: 0.2 };
const HINDI_Y = 1.19;

/* ------------------------------------------------------------ small sums -- */

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.25) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.25 * Math.sin(Math.PI * u)); };
/** A small jump on the spot, begun at `from`. */
const jump = (t, from, high, long = 0.42) => { const u = (t - from) / long; return u <= 0 || u >= 1 ? 0 : high * Math.sin(Math.PI * u); };

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** The language the class hears: a headset is only told it by the clip that plays (see space-labels.js). */
function spokenLanguage() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang;
}

/* ---------------------------------------------------- shapes and colours -- */

const quiet = (mesh, casts = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = false; return mesh; };
const paint = (rough = 0.62) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0 });
const ball = (x, y, z, sx, sy, sz, color, turn = {}, shade = [0.84, 1.05], fine = 18) => ({ geometry: new THREE.SphereGeometry(1, fine, Math.round(fine * 0.72)), matrix: place(x, y, z, { sx, sy, sz, ...turn }), color, shade });

/** A flat shape with round corners, `w` by `h`, its middle at 0. */
function roundRect(w, h, r) {
  const s = new THREE.Shape();
  const a = w / 2 - r, b = h / 2 - r;
  s.absarc(a, b, r, 0, Math.PI / 2, false);
  s.absarc(-a, b, r, Math.PI / 2, Math.PI, false);
  s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5, false);
  s.absarc(a, -b, r, Math.PI * 1.5, TAU, false);
  s.closePath();
  return s;
}
/** That shape as a slab lying down, its top at 0, `thick` thick. */
function slab(w, d, r, thick, bevel = 0.018) {
  const g = new THREE.ExtrudeGeometry(roundRect(w - bevel * 2, d - bevel * 2, r), { depth: thick - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 20 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -thick + bevel, 0);
  return g;
}

let glowMap = null;
/** A soft round of light, for behind the mangoes that are extra. */
function glow(color) {
  if (!glowMap) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    glowMap = new THREE.CanvasTexture(canvas);
  }
  const m = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowMap, color, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  m.visible = false;
  return m;
}

/* ----------------------------------------------------------- the mangoes -- */

/** One toy mango lying on its side: fat at the stem, a small nose at the other end, gold with a red cheek. */
function mangoGeometry() {
  const g = new THREE.SphereGeometry(1, 24, 16);
  g.rotateZ(Math.PI / 2);
  const p = g.getAttribute('position');
  const colour = new Float32Array(p.count * 3);
  const gold = new THREE.Color('#ff9d00'), red = new THREE.Color('#e8330c'), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), ring = Math.hypot(p.getY(i), p.getZ(i)) || 1;
    // Plumper than a ball: the sides stay full almost to the ends.
    const plump = (1 - Math.abs(x) ** 2.7) ** 0.45 / ring;
    const y = p.getY(i) * (ring > 0.01 ? plump : 0), z = p.getZ(i) * (ring > 0.01 ? plump : 0);
    const fat = 1 - 0.09 * x - 0.1 * x * x * x;
    const nose = x > 0.5 ? (x - 0.5) * 0.09 : 0;
    p.setXYZ(i, x * 0.165, (y * fat - nose) * HALF, z * fat * 0.09);
    c.copy(gold).lerp(red, 0.8 * smooth((-x * 0.8 + y * 0.45 - 0.05) / 0.95)).multiplyScalar(0.88 + 0.14 * (y + 1) / 2);
    colour.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

/** The mango's skin, which can take on another colour by `blend` (0 to 1). */
function mangoSkin() {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, emissive: new THREE.Color('#ffc21a'), emissiveIntensity: 0 });
  const dye = { uDye: { value: new THREE.Color('#8fd31f') }, uBlend: { value: 0 } };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, dye);
    shader.fragmentShader = `uniform vec3 uDye;\nuniform float uBlend;\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, uDye, uBlend);');
  };
  return { material: m, blend: dye.uBlend };
}

/**
 * Which mango is where: ten of them, by number, from the bottom up. The five
 * that cross at "2 and 8" are the top five of the seven, top one first; the
 * three that come back at "5 and 5" are the top three of the eight.
 */
const PILES = {
  0: [[0, 1, 2, 3, 4, 5, 6, 7], [8, 9]],
  7: [[0, 1, 2, 3, 4, 5, 6], [7, 8, 9]],
  2: [[0, 1], [7, 8, 9, 6, 5, 4, 3, 2]],
  5: [[0, 1, 2, 3, 4], [7, 8, 9, 6, 5]],
};
const level = (i) => TOP + HALF + i * PITCH;

/* ------------------------------------------------------------ the parrot -- */

const GREEN = '#41b649', DEEP = '#2a9440', LIME = '#c9eb74', INK = '#2b2320';

/** A tapered solid along a line of rings: [y, z, half width, half height]. */
function loft(rings, sides = 14) {
  const position = [], index = [];
  rings.forEach(([y, z, w, h]) => {
    for (let k = 0; k <= sides; k += 1) { const a = (k / sides) * TAU; position.push(Math.cos(a) * w, y + Math.sin(a) * h, z); }
  });
  for (let r = 0; r < rings.length - 1; r += 1) {
    for (let k = 0; k < sides; k += 1) {
      const a = r * (sides + 1) + k, b = a + sides + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** He looks along +z, stands on 0 and is 0.82 tall. */
function parrot() {
  const p = { group: new THREE.Group(), body: new THREE.Group(), head: new THREE.Group() };
  const skin = paint(0.7), shiny = paint(0.3);
  const add = (to, parts, material = skin, casts = true) => { const m = quiet(new THREE.Mesh(mergeParts(parts), material), casts); to.add(m); return m; };
  p.group.add(p.body);

  add(p.body, [
    ball(0, 0.3, 0, 0.2, 0.265, 0.185, GREEN, {}, [0.84, 1.05], 40),
    ball(0, 0.27, 0.062, 0.155, 0.2, 0.14, LIME, {}, [0.9, 1.04], 40),
    // The long tail, down and back.
    ball(0, 0.16, -0.27, 0.05, 0.026, 0.23, '#2f86d6', { rx: -0.42 }),
    ball(-0.045, 0.17, -0.23, 0.045, 0.026, 0.19, DEEP, { rx: -0.42, ry: 0.13 }),
    ball(0.045, 0.17, -0.23, 0.045, 0.026, 0.19, DEEP, { rx: -0.42, ry: -0.13 }),
    // The rose ring round his neck.
    { geometry: new THREE.TorusGeometry(0.145, 0.028, 8, 28), matrix: place(0, 0.47, 0.012, { rx: Math.PI / 2 }), color: '#f2679b' },
  ]);
  p.feet = add(p.group, [-1, 1].flatMap((s) => [-0.028, 0, 0.028].map((d) => ball(s * 0.08 + d, 0.018, 0.12 + (d ? 0 : 0.012), 0.018, 0.018, 0.055, '#f0913a'))));

  p.wings = [-1, 1].map((s) => {
    const w = new THREE.Group();
    w.position.set(s * 0.17, 0.43, -0.01);
    add(w, [
      ball(s * 0.02, -0.15, 0, 0.038, 0.19, 0.115, DEEP),
      ball(s * 0.034, -0.11, 0.01, 0.034, 0.12, 0.085, '#58c75c'),
      ball(s * 0.022, -0.28, -0.03, 0.028, 0.085, 0.055, '#2f86d6'),
    ]);
    p.body.add(w);
    return w;
  });

  p.head.position.set(0, 0.6, 0.02);
  p.body.add(p.head);
  add(p.head, [
    ball(0, 0, 0, 0.198, 0.185, 0.185, GREEN, {}, [0.84, 1.05], 30),
    ball(0, 0.19, -0.02, 0.022, 0.06, 0.03, DEEP, { rx: -0.5 }),
    ball(0, 0.175, -0.065, 0.02, 0.055, 0.028, DEEP, { rx: -0.95 }),
    ...[-1, 1].map((s) => ball(s * 0.17, -0.044, 0.078, 0.034, 0.025, 0.02, '#ff9db4', { ry: s * 1.15 }, [1, 1])),
  ]);
  p.eyes = [-1, 1].map((s) => {
    const e = new THREE.Group();
    e.position.set(s * 0.118, 0.052, 0.112);
    e.rotation.y = s * 0.8;
    const open = add(e, [ball(0, 0, 0, 0.062, 0.066, 0.036, '#ffffff', {}, [1, 1])], shiny, false);
    const pupil = add(e, [ball(0, 0, 0.026, 0.036, 0.041, 0.018, INK, {}, [1, 1]), ball(0.012, 0.016, 0.042, 0.012, 0.012, 0.006, '#ffffff', {}, [1, 1])], shiny, false);
    const shut = add(e, [{ geometry: new THREE.TorusGeometry(0.042, 0.0095, 6, 14, Math.PI), matrix: place(0, -0.012, 0.03), color: INK }], shiny, false);
    p.head.add(e);
    return { open, pupil, shut, side: s };
  });
  // His smile, on both sides of the shut beak.
  // Laid on the round of his head and rising toward each cheek, so that it is a smile from the side too.
  const curve = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => {
    const u = i / 6 - 1, x = 0.142 * u, y = -0.112 + 0.066 * u * u;
    return new THREE.Vector3(x, y, 0.187 * Math.sqrt(1 - (x / 0.2) ** 2 - (y / 0.187) ** 2));
  })), 30, 0.0088, 6);
  p.smile = add(p.head, [{ geometry: curve, color: INK }], shiny, false);

  p.beak = new THREE.Group();
  p.beak.position.set(0, -0.012, 0.14);
  p.head.add(p.beak);
  const part = (rings) => add(p.beak, [{ geometry: loft(rings), color: SIGN, shade: [0.86, 1.08] }], shiny);
  p.upper = part([[0, 0, 0.078, 0.052], [0.012, 0.08, 0.075, 0.052], [0.01, 0.16, 0.058, 0.045], [-0.012, 0.225, 0.036, 0.034], [-0.05, 0.262, 0.016, 0.02], [-0.085, 0.268, 0.002, 0.004]]);
  p.lower = part([[-0.03, 0, 0.066, 0.034], [-0.042, 0.07, 0.062, 0.034], [-0.044, 0.14, 0.046, 0.028], [-0.036, 0.195, 0.026, 0.02], [-0.02, 0.225, 0.002, 0.003]]);
  p.tongue = add(p.beak, [ball(0, -0.012, 0.07, 0.036, 0.014, 0.06, '#ff8fa6', {}, [1, 1])], shiny, false);
  return p;
}

/** Stand him as `k` says. `turn` is -1 (the left tower) to 1 (the right); `open` is his beak. */
function pose(p, { x = 0, y = 0, z = 0, size = 1, turn = 0, open = 0, wave = 0, flap = 0, tilt = 0, lean = 0, joy = false, shut = false }, T) {
  p.group.position.set(x, TOP + y, LINE - 0.1 + z);
  p.group.scale.setScalar(size * 0.93);
  p.group.rotation.y = turn * 0.95;
  p.body.rotation.x = lean * 0.2;
  p.body.scale.set(1, 1 + 0.012 * Math.sin(T * 2.4), 1);
  p.head.rotation.set(-0.06 * open, turn * 0.4, tilt * 0.2);
  p.upper.rotation.x = -0.56 * open;
  p.lower.rotation.x = 0.56 * open;
  p.lower.scale.setScalar(1 + 0.18 * open);
  p.tongue.visible = open > 0.35;
  p.smile.visible = open < 0.2;
  const beat = Math.sin(T * 17);
  p.wings.forEach((w, i) => {
    const s = i ? 1 : -1;
    w.rotation.z = s * (0.1 + flap * (1.35 + 0.75 * beat) + (i === 1 ? wave * (2.2 + 0.35 * Math.sin(T * 9)) : 0));
  });
  const blink = shut || (T % 3.7) > 3.58;
  p.eyes.forEach((e) => {
    const closed = blink || joy;
    e.open.visible = e.pupil.visible = !closed;
    e.shut.visible = closed;
    e.shut.rotation.z = blink && !joy ? Math.PI : 0;
    e.shut.position.y = blink && !joy ? 0.02 : 0;
    e.pupil.position.x = -e.side * 0.012;
  });
}

/* -------------------------------------------------- numbers, sign, words -- */

/** The outline of one letter or digit as shapes, in em (see letter3d.js: y comes pointing down). */
function shapesFor(glyph, unitsPerEm) {
  const path = new THREE.ShapePath();
  const s = 1 / unitsPerEm;
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(c[1] * s, -c[2] * s);
    else if (c[0] === 'L') path.lineTo(c[1] * s, -c[2] * s);
    else if (c[0] === 'Q') path.quadraticCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s);
    else if (c[0] === 'C') path.bezierCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s, c[5] * s, -c[6] * s);
    else if (c[0] === 'Z') path.currentPath?.closePath();
  }
  return path.toShapes(false);
}
const pair = (color) => [
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: new THREE.Color(color), emissiveIntensity: 0 }),
  new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.62), roughness: 0.5 }),
];

/** A number or a word in solid letters, `h` tall, about its own middle and standing on 0. */
function solidText(text, h, color, font, depth = 0.1, gap = 0.12) {
  const em = h / 0.714;
  const group = new THREE.Group(), materials = pair(color);
  let pen = 0;
  const made = [...text].map((char) => {
    const g = new THREE.ExtrudeGeometry(shapesFor(font.glyphs[char], font.unitsPerEm), { depth, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.018, bevelSegments: 3, curveSegments: 10 });
    g.computeBoundingBox();
    const low = g.boundingBox.min.x, wide = g.boundingBox.max.x - low;
    g.translate(pen - low, 0, -depth / 2);
    pen += wide + gap;
    return g;
  });
  for (const g of made) {
    g.translate(-(pen - gap) / 2, 0, 0);
    g.scale(em, em, em);
    group.add(quiet(new THREE.Mesh(g, materials)));
  }
  group.visible = false;
  return { group, face: materials[0] };
}

/** Half the angle of the sign's mouth, and how long and thick its two bars are. */
const MOUTH = 0.44;
const BAR = { long: 0.66, thick: 0.125 };

/** The sign: two bars that can be a beak opening either way, or lie level. */
function signBars() {
  const group = new THREE.Group(), materials = pair(SIGN);
  const g = new THREE.ExtrudeGeometry(roundRect(BAR.long - 0.03, BAR.thick - 0.03, BAR.thick / 2 - 0.016), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -0.03);
  const bars = [1, -1].map((s) => { const m = quiet(new THREE.Mesh(g, materials)); m.position.z = s * 0.0015; group.add(m); return m; });
  group.visible = false;
  return { group, bars, face: materials[0] };
}
/** `way` is the side its open mouth is on: -1 left (>), 1 right (<), 0 level (=). `open` is 0 to 1. */
function poseSign(sign, way, open) {
  sign.bars.forEach((bar, i) => {
    const s = i ? -1 : 1;
    if (!way) { bar.rotation.z = 0; bar.position.x = 0; bar.position.y = s * 0.135 * open; return; }
    const a = MOUTH * open, half = (BAR.long - BAR.thick) / 2;
    bar.rotation.z = s * way * a;
    bar.position.x = way * (half * Math.cos(a) - half * Math.cos(MOUTH));
    bar.position.y = s * half * Math.sin(a);
  });
}

let hindiFace = null;
function loadHindi() {
  hindiFace ??= new FontFace('TulnaHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
    .then((face) => { document.fonts.add(face); })
    .catch((error) => console.error('[tulnakhel] could not load the Hindi letters', error));
  return hindiFace;
}
/** A Hindi word, drawn by the browser, which joins the letters; a little bolder than the font is. */
function hindiCard(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.font = '190px TulnaHindi, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  ctx.fillStyle = ctx.strokeStyle = '#33272b';
  ctx.lineWidth = 7;
  ctx.fillText(text, 512, 250); ctx.strokeText(text, 512, 250);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.42), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false, fog: false })));
  mesh.visible = false;
  return { group: mesh };
}

/* -------------------------------------------------------------- the play -- */

AFRAME.registerComponent('tulnakhel', {
  init() {
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);

    this.moon = quiet(new THREE.Mesh(new THREE.CircleGeometry(2.85, 72), new THREE.MeshBasicMaterial({ color: '#f3f8ff', fog: false, toneMapped: false })));
    this.moon.position.set(0, 1.02, -3.6);
    root.add(this.moon);

    const stand = new THREE.Mesh(mergeParts([
      { geometry: slab(3.5, 1.15, 0.5, 0.07), matrix: place(0, TOP, -2.3), color: '#ffe0a8' },
      { geometry: slab(3.36, 1.02, 0.45, 0.15), matrix: place(0, TOP - 0.065, -2.3), color: '#e0a050' },
    ]), paint(0.9));
    stand.userData.castShadow = false;
    stand.userData.receiveShadow = true;
    root.add(stand);

    const shape = mangoGeometry();
    const leaf = mergeParts([
      { geometry: new THREE.CylinderGeometry(0.0075, 0.0095, 0.034, 7), matrix: place(-0.175, 0.012, 0, { rz: 1.25 }), color: '#7a5226' },
      ball(-0.142, 0.05, 0.045, 0.05, 0.011, 0.021, '#3fae3f', { rz: 0.5, rx: 0.5 }, [1, 1]),
    ]);
    const green = paint(0.7);
    this.mangoes = Array.from({ length: 10 }, () => {
      const skin = mangoSkin(), g = new THREE.Group();
      g.add(quiet(new THREE.Mesh(shape, skin.material), true), quiet(new THREE.Mesh(leaf, green)));
      root.add(g);
      return { group: g, skin };
    });
    this.halo = glow('#ffd23c');
    root.add(this.halo);

    this.bird = parrot();
    root.add(this.bird.group);
    this.sign = signBars();
    root.add(this.sign.group);
    this.write();
  },

  /** The numbers and words, once the outlines of the letters are here. */
  async write() {
    const [font] = await Promise.all([loadOutlines(), loadHindi()]);
    if (!this.el.parentNode) return;
    const keep = (o) => { this.root.add(o.group); return o; };
    const numbers = (color, list) => Object.fromEntries(list.map((n) => [n, keep(solidText(String(n), NUMBER.h, color, font))]));
    this.left = numbers(LEFT, [7, 2, 5]);
    this.right = numbers(RIGHT, [3, 8, 5]);
    this.words = Object.fromEntries(Object.entries(WORDS).map(([key, [en, hi]]) => [key, { en: keep(solidText(en, WORD.h, SIGN, font, 0.07, 0.11)), hi: keep(hindiCard(hi)) }]));
    this.el.emit('object3dset', { type: 'mesh' });
  },

  tick() {
    if (!showing(this.el)) return;
    this.moon.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    if (!this.words) return;
    const step = Math.max(1, Math.min(ACTS.length, stepNumber()));
    const now = ACTS[step - 1], was = ACTS[step - 2];
    const at = (TIMES[spokenLanguage()] ?? TIMES.en)[step - 1];
    const t = stepSeconds(), T = lessonSeconds();

    for (const m of this.mangoes) { m.group.visible = false; m.skin.blend.value = 0; m.skin.material.emissiveIntensity = 0; }
    for (const o of [...Object.values(this.left), ...Object.values(this.right)]) { o.group.visible = false; o.face.emissiveIntensity = 0; }
    for (const w of Object.values(this.words)) { w.en.group.visible = false; w.hi.group.visible = false; }
    this.sign.group.visible = false;
    this.halo.visible = false;

    if (now.act === 'hello') this.hello(t, T, at);
    else if (now.act === 'look') this.look(t, T, at, now, was);
    else this.say(t, T, at, now);
  },

  /** Stand mango `id` in a tower (-1 left, 1 right) at place `i` from the bottom. */
  put(id, side, i, { up = 0, size = 1, squash = 0 } = {}) {
    const g = this.mangoes[id].group;
    g.visible = size > 0.01;
    g.position.set(side * SIDE, level(i) + up, LINE);
    g.rotation.set(0, 0, i % 2 ? 0.03 : -0.02);
    g.scale.set(size * (1 + squash * 0.5), size * (1 - squash), size * (1 + squash * 0.5));
  },
  /** Mango `id` drops onto its tower and is there at `land`. */
  drop(id, side, i, t, land) {
    const u = (t - land) / 0.2 + 1;
    if (u <= 0) return;
    const after = t - land;
    if (after < 0) this.put(id, side, i, { up: 0.24 * (1 - u * u), size: smooth(u * 1.7) });
    else this.put(id, side, i, { squash: after < 0.6 ? 0.16 * Math.exp(-7 * after) * Math.cos(20 * after) : 0 });
  },
  /** Mango `id` hops from one place to another between `from` and `to`, turning over once. */
  cross(id, a, b, t, from, to) {
    if (t <= from) { this.put(id, a[0], a[1]); return; }
    if (t >= to) { this.drop(id, b[0], b[1], t, to); return; }
    const u = (t - from) / (to - from), k = smooth(u) * 0.4 + u * 0.6;
    this.put(id, a[0], a[1]);
    const g = this.mangoes[id].group, y0 = level(a[1]), y1 = level(b[1]);
    g.position.set(mix(a[0], b[0], k) * SIDE, mix(y0, y1, k) + (0.3 + 0.5 * Math.abs(y1 - y0)) * 4 * u * (1 - u), LINE + 0.22 * Math.sin(Math.PI * u));
    g.rotation.z = -b[0] * TAU * smooth(u);
  },
  /** A number over its tower: `size` 0 to 1, `hop` in metres, `lit` 0 to 1. */
  number(side, n, size, hop = 0, lit = 0) {
    const o = (side < 0 ? this.left : this.right)[n];
    if (!o || size <= 0.01) return;
    o.group.visible = true;
    o.group.position.set(side * SIDE, NUMBER.y + hop + NUMBER.h * 0.5 * (1 - size), LINE);
    o.group.scale.setScalar(size);
    o.face.emissiveIntensity = 0.3 * lit;
  },
  light(id, k) { this.mangoes[id].skin.material.emissiveIntensity = Math.max(this.mangoes[id].skin.material.emissiveIntensity, k); },
  /** The sign and its word, `k` from 0 (shut, at his beak) to 1 (open, in its place). */
  showSign(key, k, size, hop = 0, wordSize = size) {
    if (size > 0.01) {
      const way = { greater: -1, less: 1, equal: 0 }[key], g = this.sign.group;
      g.visible = true;
      g.position.set(mix(way * 0.42, 0, k), mix(TOP + 0.62, SIGN_Y, k) + hop, LINE + mix(0.2, 0, k));
      g.scale.setScalar(size * mix(0.45, 1, k));
      poseSign(this.sign, way, mix(0.35, 1, k));
      this.sign.face.emissiveIntensity = 0;
    }
    if (wordSize > 0.01) {
      const { en, hi } = this.words[key];
      en.group.visible = hi.group.visible = true;
      en.group.position.set(0, WORD.y + WORD.h * 0.5 * (1 - wordSize), LINE);
      hi.group.position.set(0, HINDI_Y, LINE);
      en.group.scale.setScalar(wordSize);
      hi.group.scale.setScalar(wordSize);
    }
  },

  /** The soft light behind the mangoes that have no partner. It stands a little farther off, so it is moved out along the child's own line of sight. */
  shine({ l, r }, k) {
    const both = Math.min(l, r), n = Math.max(l, r) - both, h = this.halo, z = LINE - 0.12, far = z / LINE;
    h.visible = n > 0 && k > 0.01;
    if (!h.visible) return;
    h.position.set(Math.sign(r - l) * (SIDE + 0.005) * far, 1.25 + (level(both + (n - 1) / 2) - 1.25) * far, z);
    h.scale.set(0.74, n * PITCH + 0.42, 1);
    h.material.opacity = 0.85 * k;
  },

  /** Step 1: he flies in and waves; a tall tower, a short one; they clear. */
  hello(t, T, at) {
    const clear = Math.max(7.3, at.b + 1.7);
    const [tall, short] = PILES[0];
    const goes = (i, n) => 1 - ramp(t, clear + (n - 1 - i) * 0.07, clear + (n - 1 - i) * 0.07 + 0.25);
    const stand = (ids, side, when, gap) => ids.forEach((id, i) => {
      if (t < clear) this.drop(id, side, i, t, when + 0.1 + i * gap); else this.put(id, side, i, { size: goes(i, ids.length), up: 0.12 * (1 - goes(i, ids.length)) });
      this.light(id, 0.22 * during(t, when, when + 0.9));
    });
    stand(tall, -1, at.a, 0.075);
    stand(short, 1, at.b, 0.12);
    const down = ramp(t, at.a - 1.0, at.a - 0.35), come = ramp(t, -0.15, 0.75);
    const air = 1 - down;
    const turn = -during(t, at.a - 0.05, at.b - 0.05, 0.25) + during(t, at.b - 0.05, at.b + 0.85, 0.3) - during(t, at.b + 0.85, clear + 0.4, 0.35);
    const hungry = during(t, at.a, at.b - 0.05, 0.2) + during(t, at.b + 0.95, clear + 0.2, 0.25);
    pose(this.bird, {
      x: mix(-2.3, 0, come), y: air * (0.42 + 0.05 * Math.sin(T * 3.2)) + 1.0 * (1 - come), z: 0.25 * air,
      size: 1 + 0.35 * air, turn, open: hungry, flap: Math.max(1 - ramp(t, 0.6, 0.85), air * down * 3, 0),
      wave: during(t, 0.6, at.a - 1.0, 0.3), tilt: 0.7 * during(t, 0.7, at.a - 1.0) * Math.sin(T * 4), joy: during(t, 1.0, at.a - 1.1) > 0.5,
    }, T);
  },

  /** Steps 2, 4 and 6: the towers are built, or changed, each at its number. */
  look(t, T, at, now, was) {
    const [ls, rs] = PILES[now.l];
    const old = 1 - ramp(t, 0, 0.22);
    // After the voice, once more without words: each tower is counted by its own mangoes, from the bottom up.
    const slow = at.b + 1.35, step = 0.13, second = slow + now.l * step + 0.3;
    const again = (side, i) => jump(t, (side < 0 ? slow : second) + i * step, 0.05, 0.3);
    if (!was.l) {
      ls.forEach((id, i) => this.drop(id, -1, i, t, at.a + 0.06 + i * 0.085));
      rs.forEach((id, i) => this.drop(id, 1, i, t, at.b + 0.06 + i * 0.13));
    } else {
      const [lWas, rWas] = PILES[was.l];
      const toRight = now.r > was.r, from = toRight ? lWas : rWas, to = toRight ? rs : ls;
      const movers = from.filter((id) => to.includes(id)).reverse();
      for (const [side, ids] of [[-1, ls], [1, rs]]) ids.forEach((id, i) => { if (!movers.includes(id)) this.put(id, side, i); });
      const first = Math.max(0.03, at.a - 0.55), lastLeaves = at.a + (toRight ? 0.05 : -0.05), lastLands = toRight ? at.b + 0.2 : Math.max(at.a + 0.35, first + 0.7);
      movers.forEach((id, i) => {
        const k = i / (movers.length - 1), side = toRight ? -1 : 1;
        this.cross(id, [side, from.indexOf(id)], [-side, to.indexOf(id)], t, mix(first, Math.max(lastLeaves, first + 0.25), k), mix(first + 0.45, lastLands, k));
      });
      this.number(-1, was.l, old); this.number(1, was.r, old);
      this.showSign(was.sign, 1, old);
      this.shine(was, old);
      for (const ids of [lWas, rWas]) ids.forEach((id, i) => { if (i < Math.min(was.l, was.r)) this.mangoes[id].skin.blend.value = 0.92 * old; });
    }
    if (t > slow) for (const [side, ids] of [[-1, ls], [1, rs]]) ids.forEach((id, i) => {
      const k = again(side, i);
      this.mangoes[id].group.scale.setScalar(1 + k * 1.6);
      this.light(id, k * 7);
    });
    this.number(-1, now.l, pop(t, at.a + 0.02), jump(t, slow + (now.l - 1) * step, 0.06), during(t, slow, slow + now.l * step));
    this.number(1, now.r, pop(t, at.b + 0.02), jump(t, second + (now.r - 1) * step, 0.06), during(t, second, second + now.r * step));

    const start = { greater: -1, less: 1 }[was.sign] ?? 0;
    const turn = start * (1 - ramp(t, 0, 0.25))
      - during(t, at.a - 0.1, at.b - 0.02, 0.2) + during(t, at.b - 0.02, at.b + 0.95, 0.24)
      - 0.85 * during(t, slow - 0.1, second - 0.1, 0.25) + 0.85 * during(t, second - 0.1, second + now.r * step + 0.25, 0.25);
    pose(this.bird, { x: start * 0.1 * (1 - ramp(t, 0, 0.3)), lean: Math.abs(start) * (1 - ramp(t, 0, 0.25)), turn: Math.max(-1, Math.min(1, turn)), open: Math.abs(start) * (1 - ramp(t, 0, 0.2)), tilt: 0.5 * during(t, at.b + 1, slow) }, T);
  },

  /** Steps 3, 5 and 7: the sign between them, its word, and why. */
  say(t, T, at, now) {
    const [ls, rs] = PILES[now.l], both = Math.min(now.l, now.r), equal = now.l === now.r;
    const way = Math.sign(now.r - now.l);
    const sum = Math.max(at.a, at.b, at.s) + 1.1;
    const same = ramp(t, at.s + 0.1, at.s + 0.5);
    for (const [side, ids, when] of [[-1, ls, at.a], [1, rs, at.b]]) {
      const lit = during(t, when - 0.02, when + 0.55, 0.15);
      ids.forEach((id, i) => {
        // It hops at its number. Then level by level: partners together, and the extra ones one by one.
        const extra = i >= both, turnOf = sum + 0.1 + i * 0.2;
        const up = jump(t, when, 0.09, 0.38) + (equal ? jump(t, at.s + 0.02, 0.09, 0.4) + jump(t, sum + 1.5, 0.09, 0.4) + jump(t, sum + 1.95, 0.09, 0.4) : 0);
        this.put(id, side, i, { up, size: 1 + 0.09 * during(t, turnOf, turnOf + 0.36, 0.16) });
        this.light(id, 0.25 * lit + (extra ? same * (0.3 + 0.08 * Math.sin(T * 4)) : 0.12 * during(t, turnOf, turnOf + 0.36, 0.16)));
        this.mangoes[id].skin.blend.value = extra ? 0 : same * 0.92;
      });
      this.number(side, side < 0 ? now.l : now.r, 1 + 0.06 * lit, jump(t, when, 0.09, 0.38) + (equal ? jump(t, at.s + 0.02, 0.09, 0.4) : 0), lit);
    }
    this.shine(now, same);
    this.showSign(now.sign, ramp(t, at.s - 0.08, at.s + 0.34), pop(t, at.s - 0.1, 0.4), jump(t, sum + 1.6, 0.06), pop(t, at.s + 0.12, 0.35));

    if (equal) {
      // Left? Right? He cannot choose: he shuts his beak and smiles, and flaps for joy.
      const settle = Math.max(at.b, at.s) + 0.55, party = during(t, sum + 1.45, sum + 2.4, 0.2);
      const turn = -during(t, at.a - 0.1, at.b - 0.05, 0.22) + during(t, at.b - 0.05, settle, 0.22);
      pose(this.bird, { turn, open: 0.75 * during(t, at.a, settle - 0.1, 0.2), tilt: 0.8 * during(t, settle, 6.6, 0.4) * Math.sin(T * 2.2), joy: t > settle + 0.15, flap: 0.55 * party, y: 0.05 * party * Math.abs(Math.sin(T * 8)) }, T);
      return;
    }
    // His open beak goes to the bigger tower and stays; at the end he snaps at the air twice, he is so hungry.
    const glance = -0.45 * during(t, at.a - 0.05, Math.min(at.s, at.b) - 0.1, 0.2) + (at.b < at.s ? 0.45 * during(t, at.b - 0.05, at.s - 0.1, 0.2) : 0);
    const go = ramp(t, at.s - 0.12, at.s + 0.22), snap = during(t, sum + 1.55, sum + 1.85, 0.15) + during(t, sum + 1.95, sum + 2.25, 0.15);
    pose(this.bird, { x: way * 0.1 * go, turn: glance * (1 - go) + way * go, open: ramp(t, at.s - 0.05, at.s + 0.22) * (1 - 0.85 * snap), lean: go, flap: 0.12 * during(t, at.s, at.s + 0.7) }, T);
  },

  remove() { this.el.removeObject3D('mesh'); },
});
