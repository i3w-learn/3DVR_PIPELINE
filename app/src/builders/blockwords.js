/**
 * Letter blocks that slide together into a word, the low stage they do it on,
 * and the toys the words name: the English lesson of three-letter words
 * (tools/build/threeletters.js, on app/stages/blockmanch.json).
 *
 *   blockmanch  the stage: a low oval stand with a painted border, and a pale
 *               oval of light on the page behind it
 *   blockword   the three letter blocks of one word, for the whole lesson. In
 *               its "look" step they drop onto the stand, apart, and each
 *               hops and lights as the voice names it. In its "join" step
 *               they slide together into the word, shine, are read, and step
 *               aside to hang on the left, small, while the thing the word
 *               names comes alive on the right. From the next step on the
 *               word is a small tag in a row along the back. At the very end
 *               each tag comes down to sit over its own thing.
 *   blockpals   "Hello kids!": three blank blocks with faces tumble in and
 *               stack, one, two, three
 *   blockkid    a child made like a soft toy, who waves hello, watches the
 *               blocks come down and claps
 *   wordtoy     what a word names, made by hand in one toy style: a cat that
 *               pops out of the door of a little house and stretches, a dog
 *               that trots in and wags, a sun that rises with a smile and
 *               turning rays, a cup that is filled from a teapot and steams,
 *               a hen that struts in, pecks and lays an egg, a bus that
 *               drives in along a toy street with children at its windows
 *               and toots
 *
 * Nothing here remembers anything. Every frame is a sum of the step the class
 * is on and the second of that step (lesson-seconds.js), so a paused lesson
 * holds still, a step gone back to plays again from its beginning, and thirty
 * headsets see the blocks meet at the same moment.
 *
 * The child's figure and the dog are the ones of the festival and the greedy
 * dog lessons, made again here so the lessons look like one family.
 */

import { loadOutlines } from './letter3d.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/** Noto's cap height, in em. */
const CAP = 0.714;

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const lerp = (a, b, k) => a + (b - a) * k;
/** Slow, fast, slow. */
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Fast, then slowing to a stop. */
const out = (k) => 1 - Math.pow(1 - clamp01(k), 3);
/** Fast, a little past, and back: a thing settling. */
const outBack = (k) => { const c = clamp01(k) - 1; return 1 + c * c * (2.6 * c + 1.6); };
/** Nothing, up to one, and back to nothing, over 0..1. */
const bump = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI));
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** Something that pops: nothing, a little over 1, then 1. */
const pop = (u, long = 0.38) => (u <= 0 ? 0 : u >= long ? 1 : outBack(u / long));
const numbers = (text) => String(text).split(',').map((n) => Number(n.trim())).filter((n) => Number.isFinite(n));
const ball = (r, across = 16, down = 12) => new THREE.SphereGeometry(r, across, down);
const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

/** A value that goes through `keys` ([second, value] pairs), eased from one to the next, held before and after. */
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) {
    if (t < keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
      return v0 + (v1 - v0) * smooth((t - t0) / (t1 - t0));
    }
  }
  return keys[keys.length - 1][1];
}

/** One mesh of plain colours. */
function solid(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** One mesh of its own stuff, that throws a shadow and takes none. */
function made(geometry, material, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

function dispose(root) {
  root?.traverse?.((part) => {
    part.geometry?.dispose?.();
    for (const material of [].concat(part.material ?? [])) if (material !== flatMaterial()) material.dispose?.();
  });
}

/**
 * Whether a thing throws a shadow just now. Something small that hangs high in the air throws
 * its shadow far behind the stand, where it is a grey smudge on the page that belongs to nothing.
 */
function casts(self, root, on) {
  // The scene sets every mesh's shadow itself when a thing is first made (the `shadowed` behaviour),
  // which may be after this has run: one mesh is watched, and all are set again if it was changed.
  if (self.casting === on && (!self.watched || self.watched.castShadow === on)) return;
  self.casting = on;
  self.watched = null;
  root.traverse((part) => {
    if (!part.isMesh) return;
    part.castShadow = on && part.userData.castShadow !== false;
    if (!self.watched && part.userData.castShadow !== false) self.watched = part;
  });
}

/** Whether a thing and everything it is in is on show. */
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** A round limb from one point to another, thicker at one end if asked: a tube with a ball at each end. */
function limb(from, to, r0, r1, color, shade) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const way = b.clone().sub(a);
  const long = way.length();
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize());
  const matrix = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), turn, new THREE.Vector3(1, 1, 1));
  return [
    { geometry: new THREE.CylinderGeometry(r1, r0, long, 14, 1, true), matrix, color, shade },
    { geometry: ball(r0, 14, 10), matrix: place(...from), color, shade },
    { geometry: ball(r1, 14, 10), matrix: place(...to), color, shade },
  ];
}

/** A rectangle `w` by `h` about the origin, its corners rounded to `r`. */
function roundedShape(w, h, r) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 + r, -h / 2);
  shape.lineTo(w / 2 - r, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  shape.lineTo(w / 2, h / 2 - r);
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  shape.lineTo(-w / 2 + r, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  shape.lineTo(-w / 2, -h / 2 + r);
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return shape;
}

/** A slab of that shape, `depth` thick, its middle at the origin. */
function slab(w, h, r, depth, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(roundedShape(w, h, r), bevel
    ? { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 8 }
    : { depth, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** opentype's commands as three.js shapes, in em, y up (see `shapesFor` in letter3d.js). */
function shapesFor(glyph, unitsPerEm) {
  const path = new THREE.ShapePath();
  const s = 1 / unitsPerEm;
  for (const c of glyph.commands) {
    switch (c[0]) {
      case 'M': path.moveTo(c[1] * s, -c[2] * s); break;
      case 'L': path.lineTo(c[1] * s, -c[2] * s); break;
      case 'Q': path.quadraticCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s); break;
      case 'C': path.bezierCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s, c[5] * s, -c[6] * s); break;
      case 'Z': path.currentPath?.closePath(); break;
      default: break;
    }
  }
  return path.toShapes(false);
}

/** A picture drawn once on a canvas. */
function painted(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A soft white streak: the shine that runs along a word as its blocks meet. */
let glintMap = null;
const glint = () => (glintMap ??= painted(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
}));

/** A disc with a soft rim: the oval of light on the page. */
let poolMap = null;
const pool = () => (poolMap ??= painted(256, 256, (c) => {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.9, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
}));

/** How high something is in its hops at the end, 0 to 1: one hop for each second in `when`. */
const hops = (t, when) => when.reduce((sum, at) => sum + bump((t - at) / 0.45), 0);

/** Its own noise, once, at its own second of the step: `lesson-sync` plays the lesson object's `sound`. */
function callAt(self, t, at) {
  if (!(at > 0) || t < at) { self.called = false; return; }
  if (self.called) return;
  self.called = true;
  if (t - at < 0.4) self.el.emit('performer-calls', { id: self.el.id });
}

/* ------------------------------------------------------------------- stage */

AFRAME.registerComponent('blockmanch', {
  schema: {
    /** Half the stand's width and half its depth, and how tall it is, in metres. */
    wide: { type: 'number', default: 1.85 },
    deep: { type: 'number', default: 0.72 },
    tall: { type: 'number', default: 0.55 },
    side: { type: 'color', default: '#f79a2e' },
    lip: { type: 'color', default: '#ffc65a' },
    top: { type: 'color', default: '#ffe9ad' },
    band: { type: 'color', default: '#fff8e6' },
    /** The colours of the beads on the border, in turn. */
    beads: { type: 'string', default: '#2f6fe0,#f0432c,#22a652' },
    /** The oval of light on the page: its colour, half its width and height, how high its middle is, and how far behind the stand. */
    light: { type: 'color', default: '#f3faff' },
    lightWide: { type: 'number', default: 4.3 },
    lightTall: { type: 'number', default: 3.1 },
    lightY: { type: 'number', default: 1.62 },
    lightBack: { type: 'number', default: 3.2 },
  },

  init() {
    const d = this.data;
    const parts = [];
    const drum = (radius, height, y, color, shade, open = false) => parts.push({
      geometry: new THREE.CylinderGeometry(1, 1, height, 96, 1, open),
      matrix: place(0, y + height / 2, 0, { sx: d.wide + radius, sz: d.deep + radius }),
      color, shade,
    });
    drum(0, d.tall, 0, d.side, [0.82, 1.02], true);
    // A painted border under the lip: a pale band with a row of beads on it, in the colours of the blocks.
    drum(0.004, 0.11, d.tall - 0.2, d.band, [0.96, 1.02], true);
    const colours = d.beads.split(',').map((c) => c.trim());
    const count = 60;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * TAU;
      parts.push({
        geometry: new THREE.SphereGeometry(0.027, 10, 8),
        matrix: place(Math.cos(a) * (d.wide + 0.006), d.tall - 0.145, Math.sin(a) * (d.deep + 0.006)),
        color: colours[i % colours.length],
      });
    }
    drum(0.045, 0.044, d.tall - 0.05, d.lip, [0.94, 1.04]);
    drum(0.015, 0.012, d.tall - 0.012, d.top, [1, 1]);
    const stand = new THREE.Mesh(mergeParts(parts), flatMaterial());
    this.group = new THREE.Group();
    this.group.add(stand);

    // The light is part of the page, not a thing in the room: it takes no light and no shadow.
    const light = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ color: d.light, map: pool(), transparent: true, depthWrite: false, toneMapped: false, fog: false }),
    );
    light.scale.set(d.lightWide, d.lightTall, 1);
    light.position.set(0, d.lightY, -d.lightBack);
    light.userData.castShadow = false;
    light.userData.receiveShadow = false;
    light.renderOrder = -5;
    this.group.add(light);
    this.el.setObject3D('mesh', this.group);
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------ blocks */

/** The front of a block is this far in front of its middle, in blocks. */
const FRONT = 0.3;

let blockShape = null, plateShape = null;
/** A toy block one unit across: a rounded cube, and the pale plate let into its front. Shared by every block. */
const blockBody = () => (blockShape ??= (() => { const g = slab(0.9, 0.9, 0.14, 0.5, 0.05); return g; })());
const blockPlate = () => (plateShape ??= (() => { const g = slab(0.7, 0.7, 0.1, 0.02); g.translate(0, 0, FRONT + 0.008); return g; })());

/** How much the pale plate on a block glows of itself, so it is cream and not grey in the shade. */
const PLATE = 0.16;

/** The paint of a toy: a little gloss, and it can be lit from inside. */
const paint = (color, gloss = 0.5) => new THREE.MeshPhysicalMaterial({
  color, roughness: 0.45, metalness: 0, clearcoat: gloss, clearcoatRoughness: 0.3,
  emissive: new THREE.Color(color), emissiveIntensity: 0,
});

/**
 * One block, its middle at its pivot. With a `glyph` its letter stands out of
 * the front plate; with `face` it has two eyes and a smile there instead.
 */
function makeBlock(color, { glyph = null, unitsPerEm = 1000, face = false } = {}) {
  const pivot = new THREE.Group();
  const body = paint(color);
  const plate = new THREE.MeshStandardMaterial({ color: '#fff7e2', roughness: 0.85, metalness: 0, emissive: new THREE.Color('#fff2cf'), emissiveIntensity: PLATE });
  pivot.add(made(blockBody(), body));
  pivot.add(made(blockPlate(), plate, false));
  const lit = [body];
  let eyes = null;
  if (glyph) {
    // Capitals 0.46 of a block tall, their ink in the middle of the plate.
    const f = 0.46 / CAP;
    const g = new THREE.ExtrudeGeometry(shapesFor(glyph, unitsPerEm), {
      depth: 0.05 / f, bevelEnabled: true, bevelThickness: 0.014 / f, bevelSize: 0.01 / f, bevelSegments: 2, curveSegments: 10,
    });
    g.translate(-(glyph.box[0] + glyph.box[2]) / 2 / unitsPerEm, -CAP / 2, 0);
    g.scale(f, f, f);
    g.translate(0, 0, FRONT + 0.03);
    const ink = paint(mix(color, '#000000', 0.08), 0.6);
    pivot.add(made(g, ink, false));
    lit.push(ink);
  }
  if (face) {
    const z = FRONT + 0.03, dark = '#3a2414';
    eyes = solid([-1, 1].flatMap((s) => [
      { geometry: ball(0.062, 14, 10), matrix: place(s * 0.15, 0.07, z, { sz: 0.45 }), color: dark },
      { geometry: ball(0.02, 8, 6), matrix: place(s * 0.15 + 0.022, 0.092, z + 0.025), color: '#ffffff' },
    ]), false);
    pivot.add(eyes);
    pivot.add(solid([
      { geometry: new THREE.TorusGeometry(0.12, 0.022, 6, 20, Math.PI), matrix: place(0, -0.06, z, { rz: Math.PI }), color: '#8a2a1c' },
      ...[-1, 1].map((s) => ({ geometry: ball(0.055, 12, 8), matrix: place(s * 0.25, -0.07, z - 0.01, { sz: 0.3 }), color: '#ff9d8a' })),
    ], false));
  }
  return { pivot, body, plate, lit, eyes };
}

AFRAME.registerComponent('blockword', {
  schema: {
    word: { type: 'string', default: 'CAT' },
    /** One colour for each block, in order. */
    colors: { type: 'string', default: '#2f6fe0,#f0432c,#22a652' },
    /** How big a block is, in metres, standing on the stand; and the air between two standing apart. */
    size: { type: 'number', default: 0.9 },
    gap: { type: 'number', default: 0.2 },
    /** The steps it plays in, counted from 1. */
    look: { type: 'int', default: 0 },
    join: { type: 'int', default: 0 },
    /** The look step: the second each block is named, and the second each hops again for the class to say. */
    beats: { type: 'string', default: '1.1,1.65,2.2' },
    echo: { type: 'string', default: '3.5,4.2,4.9' },
    /** The join step: when the slide begins and how long it takes, when the word is read, when it steps aside and how long that takes. */
    slideAt: { type: 'number', default: 0.35 },
    slideFor: { type: 'number', default: 0.85 },
    readAt: { type: 'number', default: 1.4 },
    /** The second the word hops and lights once more, for the class to read it. 0 for never. */
    rereadAt: { type: 'number', default: 0 },
    leaveAt: { type: 'number', default: 1.95 },
    leaveFor: { type: 'number', default: 0.6 },
    /** Where the word waits beside its thing (its middle, from the entity), and how big its blocks are there. */
    left: { type: 'vec3', default: { x: -0.85, y: 0.95, z: 0 } },
    small: { type: 'number', default: 0.46 },
    /** Where it sits as a tag in the row along the back, and how big its blocks are there. */
    tag: { type: 'vec3', default: { x: 0, y: 2.05, z: -1.05 } },
    tagSize: { type: 'number', default: 0.2 },
    /** The end of the lesson: the step and second it comes down, where to, and how big. 0 for never. */
    finaleStep: { type: 'int', default: 0 },
    finaleAt: { type: 'number', default: 0 },
    finale: { type: 'vec3', default: { x: 0, y: 0.8, z: 0.1 } },
    finaleSize: { type: 'number', default: 0.17 },
    /** The seconds of that step it hops and lights, with its thing. */
    cheers: { type: 'string', default: '' },
  },

  async init() {
    const d = this.data;
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    this.row = new THREE.Group();
    this.group.add(this.row);
    this.beats = numbers(d.beats);
    this.echo = numbers(d.echo);
    this.cheers = numbers(d.cheers);

    const { unitsPerEm, glyphs } = await loadOutlines();
    const chars = [...d.word];
    const colors = d.colors.split(',').map((c) => c.trim());
    for (const char of chars) {
      if (!glyphs[char]) { console.warn(`[blockword] no outline for "${char}"`); return; }
    }
    const n = chars.length;
    this.blocks = chars.map((char, i) => {
      const block = makeBlock(colors[i % colors.length], { glyph: glyphs[char], unitsPerEm });
      this.row.add(block.pivot);
      // In blocks: standing apart, and side by side.
      return { ...block, apart: (i - (n - 1) / 2) * (1 + d.gap / d.size), joined: i - (n - 1) / 2 };
    });
    this.count = n;

    this.shine = new THREE.Sprite(new THREE.SpriteMaterial({ map: glint(), transparent: true, depthWrite: false, opacity: 0 }));
    this.shine.renderOrder = 5;
    this.shine.visible = false;
    this.row.add(this.shine);

    this.ready = true;
    this.pose();
    this.el.emit('model-loaded', { format: 'built', model: this.group }, false);
  },

  tick() { this.pose(); },

  pose() {
    if (!this.ready || !this.el.object3D.visible) return;
    const d = this.data;
    const step = stepNumber();
    const t = stepSeconds();
    const looking = step === d.look;
    const ending = d.finaleStep > 0 && step === d.finaleStep && t >= d.finaleAt;
    const joining = step === d.join;
    const n = this.count;

    // Where the row is, and how big: on the stand, beside its thing, in the row of tags, over its thing at the end.
    const stand = [0, d.size / 2, 0, d.size];
    const beside = [d.left.x, d.left.y, d.left.z, d.small];
    const tag = [d.tag.x, d.tag.y, d.tag.z, d.tagSize];
    const last = [d.finale.x, d.finale.y, d.finale.z, d.finaleSize];
    let from = stand, to = stand, k = 0, hop = 0;
    if (looking) {
      // on the stand
    } else if (joining) {
      from = stand; to = beside;
      k = smooth((t - d.leaveAt) / d.leaveFor);
      hop = bump((t - d.leaveAt) / d.leaveFor) * 0.25;
      if (ending) { from = beside; to = last; k = smooth((t - d.finaleAt) / 0.9); hop = bump((t - d.finaleAt) / 0.9) * 0.2; }
    } else if (ending) {
      from = tag; to = last; k = smooth((t - d.finaleAt) / 0.9); hop = 0;
    } else {
      // A tag: the word of the step before flies up to its place as the next step begins.
      from = beside; to = tag;
      k = step === d.join + 1 ? smooth((t - 0.1) / 0.8) : 1;
      hop = step === d.join + 1 ? bump((t - 0.1) / 0.8) * 0.3 : 0;
    }
    const size = lerp(from[3], to[3], k);
    this.row.position.set(lerp(from[0], to[0], k), lerp(from[1], to[1], k) + hop, lerp(from[2], to[2], k));

    // The join: 0 apart, 1 side by side. The outer blocks come in to the middle one, the first a little before the last.
    const met = d.slideAt + d.slideFor;
    const since = joining ? t - met : 99;
    const spring = since > 0 && since < 0.45 ? Math.sin((since / 0.45) * Math.PI) * (1 - since / 0.45) : 0;
    const flash = bump(since / 0.5);
    const read = joining ? bump((t - d.readAt) / 0.55) + (d.rereadAt > 0 ? bump((t - d.rereadAt) / 0.55) : 0) : 0;
    const atRest = !looking && !joining;
    const cheer = ending ? hops(t, this.cheers) : 0;

    this.blocks.forEach((one, i) => {
      const { pivot } = one;
      let x = one.joined, y = 0, lit = 0, squash = 0, roll = 0, turn = 0, seen = true;
      if (looking) {
        x = one.apart;
        // Down onto the stand, tumbling, one after another, while the voice says "Look".
        const a = (t - 0.08 - i * 0.13) / 0.45;
        seen = a > 0;
        y = (1 - out(a)) * 1.5;
        roll = (1 - out(a)) * (i % 2 ? -1 : 1) * 1.8;
        squash = bump((t - 0.53 - i * 0.13) / 0.3) * 0.12;
        // Named: a hop and a light. And once more after the voice, for the class.
        const named = (t - (this.beats[i] ?? 99) + 0.12) / 0.5;
        const again = (t - (this.echo[i] ?? 99) + 0.12) / 0.5;
        y += 0.3 * bump(named) + 0.22 * bump(again);
        squash += 0.1 * bump((named - 0.92) / 0.5) + 0.08 * bump((again - 0.92) / 0.5);
        lit = Math.max(bump(named / 1.35), 0.8 * bump(again / 1.35));
        turn = 0.07 * Math.sin(t * 0.9 + i * 1.9);
      } else if (joining) {
        const lag = n > 1 ? (i / (n - 1)) * 0.3 : 0;
        const kk = smooth((t - d.slideAt - lag) / (d.slideFor - 0.3));
        x = lerp(one.apart, one.joined, kk);
        // It leans the way it is going, and sits up as it gets there.
        roll = -Math.sign(one.apart) * 0.1 * bump((t - d.slideAt - lag) / (d.slideFor - 0.3));
        lit = Math.max(0.55 * flash, 0.8 * read);
        y = 0.06 * read;
      }
      lit = Math.max(lit, 0.8 * cheer);
      pivot.visible = seen;
      pivot.position.set(x, y - squash * 0.5, -i * 0.004);
      pivot.rotation.set(0, turn, roll);
      pivot.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
      for (const stuff of one.lit) stuff.emissiveIntensity = 0.42 * lit;
      one.plate.emissiveIntensity = PLATE + 0.45 * lit;
    });

    // Beside its thing and in the row the word rides the air a little; on the stand it stands.
    const afloat = atRest ? 1 : joining ? k : 0;
    this.row.position.y += afloat * 0.012 * Math.sin(lessonSeconds() * 1.3 + d.look) + 0.07 * cheer;
    const swell = 1 + 0.1 * read;
    this.row.scale.set(size * swell * (1 + 0.05 * spring), size * swell * (1 - 0.1 * spring), size * swell);
    this.row.position.y += d.size * 0.05 * read;
    casts(this, this.row, looking || (joining && k < 0.4));

    // One soft light running the length of the word as the blocks meet.
    const run = (since - 0.02) / 0.6;
    this.shine.visible = run > 0 && run < 1;
    if (this.shine.visible) {
      this.shine.position.set(lerp(-n / 2, n / 2, smooth(run)), 0.1, FRONT + 0.2);
      this.shine.scale.set(0.42, 1.7, 1);
      this.shine.material.rotation = -0.4;
      this.shine.material.opacity = 0.8 * bump(run);
    }
  },

  remove() {
    this.blocks?.forEach((one) => { one.body.dispose(); one.plate.dispose(); one.lit.forEach((m) => m.dispose()); });
    this.shine?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('blockpals', {
  schema: {
    colors: { type: 'string', default: '#2f6fe0,#f0432c,#22a652' },
    size: { type: 'number', default: 0.56 },
    step: { type: 'int', default: 1 },
    /** The second each block lands: two side by side, and the third on top of them. */
    lands: { type: 'string', default: '2.9,3.25,3.6' },
    /** When the three of them jump for joy. */
    cheerAt: { type: 'number', default: 4.5 },
  },

  init() {
    const d = this.data;
    this.group = new THREE.Group();
    this.lands = numbers(d.lands);
    const colors = d.colors.split(',').map((c) => c.trim());
    const spots = [[-0.52, 0.5], [0.52, 0.5], [0, 1.5]];
    this.pals = colors.slice(0, 3).map((color, i) => {
      const block = makeBlock(color, { face: true });
      this.group.add(block.pivot);
      return { ...block, x: spots[i][0], y: spots[i][1] };
    });
    this.group.scale.setScalar(d.size);
    this.el.setObject3D('mesh', this.group);
    this.tick();
  },

  tick() {
    if (!this.pals || !this.el.object3D.visible) return;
    const d = this.data;
    const here = stepNumber() === d.step;
    const t = here ? stepSeconds() : 99;
    const now = lessonSeconds();
    this.pals.forEach((one, i) => {
      const land = this.lands[i] ?? 0;
      const a = (t - (land - 0.6)) / 0.6;
      one.pivot.visible = a > 0;
      // Down from above, turning over as it comes, and a squash as it lands.
      const fall = 1 - clamp01(a) * clamp01(a);
      const squash = bump((t - land) / 0.32) * 0.16;
      const cheer = Math.abs(Math.sin(clamp01((t - d.cheerAt - i * 0.08) / 1.1) * TAU)) * 0.22;
      one.pivot.position.set(one.x + fall * (i === 2 ? 0.2 : (i ? 0.5 : -0.5)), one.y + fall * 3.2 + cheer * (i === 2 ? 1.6 : 1) - squash * 0.5, 0);
      one.pivot.rotation.z = fall * (i % 2 ? -1 : 1) * 3.6;
      one.pivot.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
      const lit = bump((t - land + 0.05) / 0.7);
      for (const stuff of one.lit) stuff.emissiveIntensity = 0.3 * lit;
      // Each blinks in its own time.
      one.eyes.scale.y = (now * 0.9 + i * 1.7) % 3.3 < 0.12 ? 0.15 : 1;
    });
  },

  remove() {
    this.pals?.forEach((one) => { one.body.dispose(); one.plate.dispose(); });
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------- child */

const INK = '#3a2414';
const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3();

/** One mesh whose whole colour can be changed: the parts are white, a little darker below, and `material.color` dyes them. */
function dyed(parts, material) {
  const mesh = new THREE.Mesh(mergeParts(parts.map((p) => ({ color: '#ffffff', shade: [0.8, 1.04], ...p }))), material);
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const dye = (color) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  const arc = (s, turn, lift = 0) => ({
    geometry: new THREE.TorusGeometry(r * 0.125, r * 0.032, 6, 14, Math.PI),
    matrix: place(s * wide, y + lift, z + r * 0.035, { rz: turn }),
    color: INK,
  });
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => (
    { geometry: new THREE.SphereGeometry(r * 0.2, 16, 12), matrix: place(s * wide, y, z - r * 0.09, { sz: 0.55 }), color: '#ffffff' }
  )), false));
  f.open.userData.middles = solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(r * 0.125, 14, 10), matrix: place(s * wide * 0.96, y - r * 0.015, z + r * 0.015, { sz: 0.55 }), color: '#22140e' },
    { geometry: new THREE.SphereGeometry(r * 0.042, 8, 6), matrix: place(s * wide * 0.96 + r * 0.045, y + r * 0.04, z + r * 0.075), color: '#ffffff' },
  ]), false);
  f.open.add(f.open.userData.middles);
  f.open.userData.reach = r * 0.065;
  // Laughing eyes: two arcs, like little hills. A blink: two short lines.
  f.happy = solid([-1, 1].map((s) => arc(s, 0, -r * 0.05)), false);
  f.shut = solid([-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(r * 0.26, r * 0.045, r * 0.03), matrix: place(s * wide, y - r * 0.02, z + r * 0.035), color: INK })), false);
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], false);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], false);
  f.cheeks = solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.12, 12, 8), matrix: place(s * wide * 1.72, y - r * 0.27, z - r * 0.17, { sz: 0.4 }), color: '#f2907e' })), false);
  return f;
}

/** Show one face: which eyes, which mouth. */
function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'happy', 'shut']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh']) f[m].visible = m === mouth;
}
/** Where open eyes look: -1 is the picture's left, 1 its right; `up` likewise. */
function gaze(who, side = 0, up = 0) {
  const e = who.face.open;
  e.userData.middles.position.set(side * e.userData.reach, up * e.userData.reach * 0.8, 0);
}

/**
 * A child, made like a soft toy: a big round head with a kind face, a small
 * body in a frock or a kurta, two arms that turn at the shoulder. About
 * 1.05 m tall before `size`. Its group's place is the ground under its feet;
 * it faces the class.
 */
function child({ girl, skin, hair, cloth: clothColour, trim: trimColour }) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const cloth = dye(clothColour), trim = dye(trimColour);

  // Legs and shoes.
  body.add(solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), matrix: place(s * 0.062, 0.145, 0), color: girl ? skin : '#fff6e6', shade: [0.86, 1.02] },
    { geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: place(s * 0.064, 0.04, 0.028, { sy: 0.62, sz: 1.45 }), color: girl ? '#d4335c' : '#8a5230' },
  ])));

  // Clothes: a frock, or a kurta.
  const top = girl ? [
    { geometry: new THREE.CylinderGeometry(0.092, 0.228, 0.31, 28), matrix: place(0, 0.365, 0) },
    { geometry: new THREE.CylinderGeometry(0.102, 0.092, 0.09, 22), matrix: place(0, 0.553, 0) },
    { geometry: new THREE.SphereGeometry(0.104, 18, 10), matrix: place(0, 0.588, 0, { sy: 0.42 }) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.098, 0.158, 0.37, 24), matrix: place(0, 0.405, 0) },
    { geometry: new THREE.SphereGeometry(0.1, 18, 10), matrix: place(0, 0.586, 0, { sy: 0.44 }) },
  ];
  body.add(dyed(top, cloth));
  const edge = girl ? [
    { geometry: new THREE.CylinderGeometry(0.222, 0.232, 0.045, 28, 1, true), matrix: place(0, 0.232, 0) },
    { geometry: new THREE.CylinderGeometry(0.097, 0.097, 0.03, 22, 1, true), matrix: place(0, 0.515, 0) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.155, 0.161, 0.04, 24, 1, true), matrix: place(0, 0.24, 0) },
    { geometry: new THREE.BoxGeometry(0.026, 0.17, 0.012), matrix: place(0, 0.5, 0.113, { rx: -0.16 }) },
    ...[0, 1, 2].map((i) => ({ geometry: new THREE.SphereGeometry(0.013, 8, 6), matrix: place(0, 0.45 + i * 0.05, 0.127 - i * 0.008) })),
  ];
  body.add(dyed(edge.map((p) => ({ shade: [0.95, 1.04], ...p })), trim));

  // The head: it turns and tips on the neck.
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0);
  body.add(head);
  const R = 0.2, hy = 0.185;
  const skull = new THREE.Group();
  skull.position.y = hy;
  head.add(skull);
  skull.add(solid([
    { geometry: new THREE.SphereGeometry(R, 36, 26), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.86, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.042, 12, 8), matrix: place(s * 0.196, -0.015, 0, { sx: 0.6 }), color: skin })),
    { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matrix: place(0, -hy + 0.01, 0), color: skin, shade: [0.8, 0.9] },
  ]));
  const locks = [
    // The hair: a cap over the top and the back of the head, tipped back so the forehead shows.
    { geometry: new THREE.SphereGeometry(R * 1.035, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: [0.9, 1.55] },
  ];
  if (girl) {
    // A parting, two bunches high at the sides, a red ribbon on each.
    for (const s of [-1, 1]) {
      locks.push({ geometry: new THREE.SphereGeometry(0.075, 14, 10), matrix: place(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.5] });
      locks.push({ geometry: new THREE.SphereGeometry(0.082, 16, 12), matrix: place(s * 0.232, 0.085, -0.03, { sy: 1.25, rz: s * 0.42 }), color: hair, shade: [0.85, 1.5] });
      locks.push({ geometry: new THREE.SphereGeometry(0.036, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ff3b5c' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ff3b5c' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ff3b5c' });
    }
  } else {
    // Short hair, brushed to one side, a tuft at the crown.
    locks.push({ geometry: new THREE.SphereGeometry(0.1, 16, 10), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: [0.95, 1.5] });
    locks.push({ geometry: new THREE.ConeGeometry(0.035, 0.08, 8), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: [1, 1.5] });
  }
  skull.add(solid(locks));
  const f = face(R);
  Object.values(f).forEach((m) => skull.add(m));

  // Arms: a sleeve, a forearm and a hand, turning at the shoulder.
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.118, 0.558, 0);
    shoulder.add(dyed([{ geometry: new THREE.CapsuleGeometry(0.044, 0.07, 4, 10), matrix: place(0, -0.05, 0) }], cloth));
    shoulder.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.034, 0.15, 4, 10), matrix: place(0, -0.175, 0), color: skin, shade: [0.9, 1.02] },
      { geometry: new THREE.SphereGeometry(0.047, 12, 10), matrix: place(0, -0.285, 0), color: skin },
    ]));
    body.add(shoulder);
    return shoulder;
  });

  const who = { group: g, body, head, face: f, arms, cloth, trim };
  look(who, 'open', 'smile');
  return who;
}

/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward` towards the class. */
function armPose(who, i, lift, forward = 0) {
  V.set((i ? 1 : -1) * Math.sin(lift), -Math.cos(lift), forward).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, V);
}

AFRAME.registerComponent('blockkid', {
  schema: {
    size: { type: 'number', default: 1 },
    girl: { type: 'boolean', default: true },
    skin: { type: 'color', default: '#c98a5c' },
    hair: { type: 'color', default: '#2a1a12' },
    cloth: { type: 'color', default: '#ff5d8f' },
    trim: { type: 'color', default: '#ffd23f' },
    step: { type: 'int', default: 1 },
    /** Seconds of the step: the wave hello, the look up at what is coming down, the clapping. */
    waveAt: { type: 'number', default: 0.4 },
    watchAt: { type: 'number', default: 2.3 },
    clapAt: { type: 'number', default: 4.3 },
    /** Which way the blocks are from the child: 1 to the picture's right. */
    side: { type: 'number', default: 1 },
    /** The second its clapping is heard. 0 for never. */
    callAt: { type: 'number', default: 0 },
  },

  init() {
    const d = this.data;
    this.who = child({ girl: d.girl, skin: d.skin, hair: d.hair, cloth: d.cloth, trim: d.trim });
    this.who.group.scale.setScalar(d.size);
    this.el.setObject3D('mesh', this.who.group);
    this.tick();
  },

  tick() {
    if (!this.who || !showing(this.el)) return;
    const d = this.data, who = this.who;
    const here = stepNumber() === d.step;
    const t = here ? stepSeconds() : 99;
    const now = lessonSeconds();
    callAt(this, here ? t : -1, d.callAt);

    const wave = clamp01(Math.min((t - d.waveAt) / 0.3, (d.waveAt + 1.3 - t) / 0.3));
    const watch = clamp01(Math.min((t - d.watchAt) / 0.4, (d.clapAt - 0.1 - t) / 0.3));
    const clap = ramp(t, d.clapAt, d.clapAt + 0.3);
    const beat = Math.sin((t - d.clapAt) * 13);

    // A little spring in the knees, more when clapping.
    who.body.position.y = 0.012 * Math.abs(Math.sin(now * 2.1)) + clap * 0.045 * Math.abs(Math.sin((t - d.clapAt) * 6.5));
    who.body.rotation.z = 0.03 * Math.sin(now * 1.3);
    who.head.rotation.set(-0.32 * watch, d.side * (0.5 * watch + 0.18 * clap), 0.1 * wave * Math.sin(t * 5));
    gaze(who, d.side * (0.9 * watch + 0.3 * clap), 0.8 * watch);

    // The right arm of the picture waves; then both hands come together in front and clap.
    const rest = 0.22;
    for (const i of [0, 1]) {
      const lift = lerp(rest, 0.95, clap);
      const forward = clap * (0.95 + 0.0 * beat);
      const side = i ? 1 : -1;
      V.set(side * Math.sin(lift) * lerp(1, 0.16 + 0.2 * Math.max(0, beat), clap), -Math.cos(lift), forward).normalize();
      who.arms[i].quaternion.setFromUnitVectors(DOWN, V);
    }
    if (wave > 0) armPose(who, 1, lerp(rest, 2.55 + 0.3 * Math.sin(t * 9), wave), 0.15 * wave);

    const blink = (now * 0.8 + 0.4) % 3.7 < 0.12;
    look(who, clap > 0.5 ? 'happy' : blink ? 'shut' : 'open', clap > 0.5 || wave > 0.5 ? 'laugh' : 'smile');
  },

  remove() {
    this.who?.cloth.dispose();
    this.who?.trim.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* --------------------------------------------------------- the four-legged */

/** A joint: a group hung at a place. */
function joint(parent, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

/** An eye: white, a big dark middle looking a little out to its side, and a spark of light. With `iris`, a ring of colour round the middle. */
function eyeShape(side, r, iris, aside = 0.28) {
  const parts = [{ geometry: ball(r, 18, 14), matrix: place(0, 0, 0), color: '#ffffff', shade: [0.93, 1.0] }];
  if (iris) parts.push({ geometry: ball(r * 0.86, 18, 14), matrix: place(side * r * aside, 0, r * 0.26), color: iris });
  parts.push({ geometry: ball(r * (iris ? 0.6 : 0.64), 14, 10), matrix: place(side * r * aside, r * 0.05, r * (iris ? 0.6 : 0.54)), color: '#1b1612' });
  parts.push({ geometry: ball(r * 0.24, 8, 6), matrix: place(side * r * aside + r * 0.3, r * 0.38, r * 1.02), color: '#ffffff' });
  return mergeParts(parts);
}

/** What eyes are made of: wet, with a little shine. One for all. */
let wet = null;
const eyeStuff = () => (wet ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 }));

/** The dog of the greedy dog story: a round golden dog with floppy ears, a pale muzzle and a red collar. His shapes, and where he bends. */
function dogShapes({ coat = '#e8993c', cream = '#ffddb0', ear = '#8a5230', collar = '#e2463c' } = {}) {
  const lit = [0.8, 1.06];
  const torso = [];
  torso.push({ geometry: ball(0.2, 22, 16), matrix: place(0, 0.56, -0.02, { sx: 0.96, sz: 1.86 }), color: coat, shade: lit });
  torso.push({ geometry: ball(0.218, 22, 16), matrix: place(0, 0.578, 0.21), color: coat, shade: lit });
  torso.push({ geometry: ball(0.205, 20, 14), matrix: place(0, 0.568, -0.26), color: coat, shade: lit });
  torso.push({ geometry: ball(0.165, 18, 12), matrix: place(0, 0.535, 0.335, { sx: 0.86, sy: 1.12, sz: 0.62 }), color: cream, shade: [0.9, 1.04] });
  torso.push({ geometry: ball(0.16, 18, 12), matrix: place(0, 0.435, 0.02, { sx: 0.78, sy: 0.5, sz: 1.9 }), color: cream, shade: [0.86, 1.0] });
  torso.push(...limb([0, 0.66, 0.29], [0, 0.875, 0.405], 0.135, 0.122, coat, lit));
  torso.push({ geometry: new THREE.TorusGeometry(0.127, 0.03, 10, 28), matrix: place(0, 0.79, 0.36, { rx: -1.05 }), color: collar });
  torso.push({ geometry: ball(0.036, 12, 8), matrix: place(0, 0.72, 0.475, { sz: 0.6 }), color: '#ffd23f' });

  const leg = (thigh) => mergeParts([
    { geometry: ball(thigh, 16, 12), matrix: place(0, -0.02, 0, { sx: 0.82, sy: 1.15 }), color: coat, shade: lit },
    { geometry: new THREE.CylinderGeometry(0.08, 0.068, 0.36, 14, 1, true), matrix: place(0, -0.2, 0), color: coat, shade: [0.84, 1.02] },
    { geometry: ball(0.088, 16, 10), matrix: place(0, -0.405, 0.035, { sy: 0.62, sz: 1.32 }), color: cream, shade: [0.88, 1.03] },
  ]);
  const tail1 = mergeParts(limb([0, 0, 0], [0, 0, -0.2], 0.052, 0.042, coat, lit));
  const tail2 = mergeParts([
    ...limb([0, 0, 0], [0, 0, -0.17], 0.042, 0.03, coat, lit),
    { geometry: ball(0.047, 12, 10), matrix: place(0, 0, -0.2, { sz: 1.3 }), color: cream, shade: [0.9, 1.04] },
  ]);

  const head = [];
  head.push({ geometry: ball(0.215, 26, 18), matrix: place(0, 0.11, 0.05, { sy: 0.96 }), color: coat, shade: [0.86, 1.07] });
  head.push({ geometry: ball(0.13, 22, 16), matrix: place(0, 0.066, 0.25, { sx: 0.98, sy: 0.6, sz: 1.36 }), color: cream, shade: [0.9, 1.05] });
  head.push({ geometry: ball(0.052, 14, 10), matrix: place(0, 0.092, 0.42, { sx: 1.12, sy: 0.84, sz: 0.9 }), color: '#2b1d17' });
  head.push({ geometry: ball(0.013, 8, 6), matrix: place(0.016, 0.116, 0.452), color: '#ffffff' });
  head.push({ geometry: ball(0.088, 14, 10), matrix: place(0, 0.004, 0.2, { sx: 0.9, sy: 0.5, sz: 1.4 }), color: '#8a2a36' });
  // The patch over his right eye.
  head.push({ geometry: ball(0.098, 16, 12), matrix: place(-0.118, 0.175, 0.19, { sx: 0.42, sy: 1.08 }), color: ear, shade: [0.92, 1.05] });

  const earShape = (side) => mergeParts([
    { geometry: ball(0.1, 16, 12), matrix: place(side * 0.03, -0.15, 0, { sx: 0.4, sy: 1.6, sz: 0.98 }), color: ear, shade: [0.8, 1.05] },
  ]);
  const jaw = mergeParts([
    { geometry: ball(0.1, 18, 12), matrix: place(0, -0.04, 0.16, { sx: 0.9, sy: 0.42, sz: 1.45 }), color: mix(cream, '#e9c9a4', 0.5), shade: [0.88, 1.02] },
    { geometry: ball(0.062, 14, 10), matrix: place(0, -0.006, 0.19, { sx: 0.95, sy: 0.3, sz: 1.5 }), color: '#f58a9b' },
  ]);

  return {
    torso: mergeParts(torso), front: leg(0.098), hind: leg(0.128), tail1, tail2, head: mergeParts(head),
    eyes: { '-1': eyeShape(-1, 0.06, null, 0.1), 1: eyeShape(1, 0.06, null, 0.1) },
    brow: mergeParts(limb([-0.04, 0, 0], [0.04, 0, 0], 0.014, 0.014, mix(ear, '#3a2214', 0.4))),
    ears: { '-1': earShape(-1), 1: earShape(1) }, jaw,
    dim: {
      tall: 1.2, hip: 0.46, frontZ: 0.25, hindZ: -0.27, legX: [0.115, 0.122],
      neck: [0, 0.86, 0.4], rump: [0, 0.67, -0.43], tail2: 0.2,
      eye: [0.117, 0.16, 0.218], brow: [0.118, 0.238, 0.172], ear: [0.168, 0.265, 0], jaw: [0, 0, 0.08],
      // Floppy ears: they hang, prick a little, or droop.
      earPose(ear, side, s) {
        const up = Math.max(0, s.ears), down = Math.max(0, -s.ears);
        ear.rotation.z = side * (0.17 + 0.8 * up - 0.13 * down + s.flap);
        ear.rotation.x = -0.32 * down + 0.12 * up;
      },
    },
  };
}

/** A cat in the same hand: a round ginger cat with a big head, pointed ears, green eyes, whiskers and a long tail with a pale tip. */
function catShapes({ coat = '#f58a1f', cream = '#fff1da', stripe = '#c7600c', inner = '#ffb3b8' } = {}) {
  const lit = [0.8, 1.06];
  const torso = [];
  torso.push({ geometry: ball(0.17, 22, 16), matrix: place(0, 0.47, -0.02, { sx: 0.95, sz: 1.75 }), color: coat, shade: lit });
  torso.push({ geometry: ball(0.185, 22, 16), matrix: place(0, 0.49, 0.17), color: coat, shade: lit });
  torso.push({ geometry: ball(0.18, 20, 14), matrix: place(0, 0.48, -0.22), color: coat, shade: lit });
  torso.push({ geometry: ball(0.14, 18, 12), matrix: place(0, 0.46, 0.285, { sx: 0.85, sy: 1.1, sz: 0.6 }), color: cream, shade: [0.9, 1.04] });
  torso.push({ geometry: ball(0.13, 18, 12), matrix: place(0, 0.37, 0.0, { sx: 0.75, sy: 0.5, sz: 1.8 }), color: cream, shade: [0.86, 1.0] });
  torso.push(...limb([0, 0.56, 0.23], [0, 0.73, 0.31], 0.12, 0.11, coat, lit));
  // Three stripes over the back.
  for (const z of [-0.2, -0.07, 0.06]) {
    torso.push({ geometry: new THREE.TorusGeometry(0.168, 0.02, 8, 24, Math.PI), matrix: place(0, 0.475, z, { sx: 0.97, sy: 1.02 }), color: stripe });
  }

  const leg = (thigh) => mergeParts([
    { geometry: ball(thigh, 16, 12), matrix: place(0, -0.02, 0, { sx: 0.82, sy: 1.15 }), color: coat, shade: lit },
    { geometry: new THREE.CylinderGeometry(0.064, 0.054, 0.3, 14, 1, true), matrix: place(0, -0.17, 0), color: coat, shade: [0.84, 1.02] },
    { geometry: ball(0.072, 16, 10), matrix: place(0, -0.336, 0.03, { sy: 0.62, sz: 1.3 }), color: cream, shade: [0.88, 1.03] },
  ]);
  const tail1 = mergeParts(limb([0, 0, 0], [0, 0, -0.24], 0.046, 0.04, coat, lit));
  const tail2 = mergeParts([
    ...limb([0, 0, 0], [0, 0, -0.2], 0.04, 0.034, coat, lit),
    { geometry: ball(0.042, 12, 10), matrix: place(0, 0, -0.23, { sz: 1.3 }), color: cream, shade: [0.9, 1.04] },
  ]);

  const head = [];
  head.push({ geometry: ball(0.235, 28, 20), matrix: place(0, 0.13, 0.04, { sx: 1.08, sy: 0.94 }), color: coat, shade: [0.86, 1.07] });
  // Two pale cheeks, a chin, a small pink nose, and the dark of the mouth between.
  for (const s of [-1, 1]) head.push({ geometry: ball(0.085, 18, 12), matrix: place(s * 0.068, 0.045, 0.218, { sx: 1.15, sy: 0.8, sz: 0.8 }), color: cream, shade: [0.92, 1.05] });
  head.push({ geometry: ball(0.058, 14, 10), matrix: place(0, -0.012, 0.2, { sy: 0.7 }), color: cream, shade: [0.9, 1.02] });
  head.push({ geometry: ball(0.03, 12, 8), matrix: place(0, 0.092, 0.285, { sx: 1.3, sy: 0.8 }), color: '#f2707f' });
  head.push({ geometry: ball(0.045, 12, 8), matrix: place(0, 0.018, 0.225, { sx: 0.9, sy: 0.45 }), color: '#8a2a36' });
  // Whiskers, three a side.
  for (const s of [-1, 1]) {
    for (const [dy, dz] of [[0.05, -0.02], [0.0, 0], [-0.05, -0.02]]) {
      head.push(...limb([s * 0.12, 0.05, 0.25], [s * 0.36, 0.05 + dy, 0.2 + dz], 0.006, 0.004, '#fffdf4'));
    }
  }
  // A pointed ear, its pink inside to the front.
  const earShape = (side) => mergeParts([
    { geometry: new THREE.ConeGeometry(0.105, 0.2, 14), matrix: place(0, 0.07, 0, { sz: 0.6 }), color: coat, shade: [0.85, 1.06] },
    { geometry: new THREE.ConeGeometry(0.068, 0.14, 12), matrix: place(side * 0.004, 0.055, 0.04, { sz: 0.4 }), color: inner },
  ]);
  const jaw = mergeParts([
    { geometry: ball(0.06, 16, 10), matrix: place(0, -0.03, 0.13, { sx: 0.95, sy: 0.42, sz: 1.25 }), color: cream, shade: [0.88, 1.02] },
    { geometry: ball(0.036, 12, 8), matrix: place(0, -0.012, 0.15, { sx: 0.95, sy: 0.3, sz: 1.3 }), color: '#f58a9b' },
  ]);

  return {
    torso: mergeParts(torso), front: leg(0.085), hind: leg(0.105), tail1, tail2, head: mergeParts(head),
    eyes: { '-1': eyeShape(-1, 0.074, '#7ccf3c', 0.04), 1: eyeShape(1, 0.074, '#7ccf3c', 0.04) },
    brow: null,
    ears: { '-1': earShape(-1), 1: earShape(1) }, jaw,
    dim: {
      tall: 1.2, hip: 0.38, frontZ: 0.2, hindZ: -0.21, legX: [0.1, 0.105],
      neck: [0, 0.73, 0.3], rump: [0, 0.56, -0.37], tail2: 0.24,
      eye: [0.108, 0.16, 0.205], brow: null, ear: [0.15, 0.3, 0.02], jaw: [0, 0.0, 0.07],
      // Pointed ears: they stand, and turn out a little when it is pleased.
      earPose(ear, side, s) {
        ear.rotation.z = -side * (0.32 + 0.25 * Math.max(0, -s.ears)) + side * 0.06 * Math.sin(s.beat * 0.2);
        ear.rotation.x = 0.1 * Math.max(0, s.ears);
      },
    },
  };
}

/** One four-legged friend put together from its shapes, with a joint wherever it bends. */
function critterRig(shapes) {
  const D = shapes.dim;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const stuff = flatMaterial();
  const part = (geometry, parent, material = stuff) => { const mesh = made(geometry, material); parent.add(mesh); return mesh; };

  part(shapes.torso, body);
  // Legs: front left, front right, back left, back right.
  const legs = [[D.legX[0], D.frontZ, shapes.front], [-D.legX[0], D.frontZ, shapes.front], [D.legX[1], D.hindZ, shapes.hind], [-D.legX[1], D.hindZ, shapes.hind]].map(([x, z, shape]) => {
    const leg = joint(body, x, D.hip, z);
    part(shape, leg);
    return leg;
  });
  const tail = joint(body, ...D.rump);
  tail.rotation.order = 'YXZ';
  part(shapes.tail1, tail);
  const tail2 = joint(tail, 0, 0, -D.tail2);
  tail2.rotation.order = 'YXZ';
  part(shapes.tail2, tail2);

  const head = joint(body, ...D.neck);
  head.rotation.order = 'YXZ';
  part(shapes.head, head);
  const eyes = [1, -1].map((side) => {
    const eye = part(shapes.eyes[side], head, eyeStuff());
    eye.position.set(side * D.eye[0], D.eye[1], D.eye[2]);
    return eye;
  });
  const brows = D.brow ? [1, -1].map((side) => {
    const brow = part(shapes.brow, head);
    brow.position.set(side * D.brow[0], D.brow[1], D.brow[2]);
    brow.rotation.y = side * 0.5;
    return brow;
  }) : [];
  const ears = [1, -1].map((side) => {
    const ear = joint(head, side * D.ear[0], D.ear[1], D.ear[2]);
    part(shapes.ears[side], ear);
    return ear;
  });
  const jaw = joint(head, ...D.jaw);
  part(shapes.jaw, jaw);
  return { root, body, legs, tail, tail2, head, eyes, brows, ears, jaw, dim: D };
}

/** A friend at rest: every number of its pose at ease. */
const atEase = () => ({ swing: [0, 0, 0, 0], lift: [0, 0, 0, 0], bob: 0, flap: 0, bow: 0, nod: 0, look: 0, tilt: 0, jaw: 0, ears: 0, tail: 24, curl: 0.4, wag: 0.12, beat: 0, brow: 0, eyes: 1, shut: false });

/** Legs that go by the ground covered: two at a time, corner to corner. `walk` is how hard (0–1), `gone` how far in strides. */
function trot(s, walk, gone) {
  const phase = gone * TAU;
  [0, Math.PI, Math.PI, 0].forEach((off, i) => {
    s.swing[i] = 0.5 * walk * Math.sin(phase + off);
    s.lift[i] = 0.1 * walk * Math.max(0, Math.cos(phase + off));
  });
  s.bob += 0.014 * walk * Math.abs(Math.sin(phase));
  s.flap = 0.07 * walk * Math.sin(phase * 2);
  s.nod += 3 * walk * Math.sin(phase * 2);
}

/** How the friend is standing at this moment: every joint's angle, from its pose. */
function poseCritter(rig, s) {
  const D = rig.dim;
  // A bow: its chest goes down between its front legs, which shorten; its hips stay where they are.
  const bow = s.bow * 0.3;
  const drop = (D.frontZ - D.hindZ) * Math.sin(bow);
  rig.body.rotation.x = bow;
  rig.body.position.set(0, D.hip - (D.hip * Math.cos(bow) - D.hindZ * Math.sin(bow)) + s.bob, D.hindZ - (D.hip * Math.sin(bow) + D.hindZ * Math.cos(bow)));
  rig.legs.forEach((leg, i) => {
    const front = i < 2;
    // In a bow the front legs reach forward, and are as long as that takes to keep the paws on the ground.
    const reach = front ? s.bow * 0.7 : 0;
    leg.rotation.x = s.swing[i] - bow - reach;
    leg.scale.y = (front ? (1 - drop / D.hip) / Math.cos(reach) : 1) * (1 - s.lift[i]) * (1 + s.bob / D.hip);
  });
  rig.head.rotation.set(s.nod * DEG - bow * 0.8, s.look * DEG, s.tilt * DEG);
  rig.jaw.rotation.x = s.jaw * DEG;
  rig.eyes.forEach((eye) => eye.scale.set(s.eyes, s.eyes * (s.shut ? 0.12 : 1), s.eyes));
  rig.brows.forEach((brow, i) => {
    const side = i ? -1 : 1;
    brow.rotation.z = -side * s.brow * 0.5;
    brow.position.y = D.brow[1] + Math.abs(s.brow) * 0.012 + (s.eyes - 1) * 0.05;
  });
  rig.ears.forEach((ear, i) => D.earPose(ear, i ? -1 : 1, s));
  rig.tail.rotation.set(s.tail * DEG, s.wag * 0.55 * Math.sin(s.beat), 0);
  rig.tail2.rotation.set(s.tail * DEG * s.curl, s.wag * 0.45 * Math.sin(s.beat - 0.9), 0);
}

/* ----------------------------------------------------------------- the toys */

/**
 * Each toy is made facing the class with its feet on the origin, about one
 * unit tall, and says how it stands at second `u` of its act (negative: not
 * yet), or how it idles when it is only looking on (`act` false).
 */

/** The cat, and the little house it pops out of. */
function catToy() {
  const group = new THREE.Group();
  const rig = critterRig(catShapes());
  const cat = new THREE.Group();
  cat.add(rig.root);
  rig.root.scale.setScalar(1 / 1.2);
  group.add(cat);

  // The house: cream walls, a red roof, a round window, a door that swings open.
  const house = new THREE.Group();
  const wall = '#fff0cf', roof = '#e5483a', frame = '#c8743a';
  const wallTop = new THREE.Shape();
  wallTop.moveTo(-0.42, 0); wallTop.lineTo(0.42, 0); wallTop.lineTo(0, 0.34); wallTop.closePath();
  const wallSolid = new THREE.ExtrudeGeometry(wallTop, { depth: 0.52, bevelEnabled: false });
  wallSolid.translate(0, 0, -0.26);
  house.add(solid([
    { geometry: new THREE.BoxGeometry(0.84, 0.62, 0.52), matrix: place(0, 0.31, 0), color: wall, shade: [0.9, 1.04] },
    { geometry: wallSolid, matrix: place(0, 0.62, 0), color: wall, shade: [1.0, 1.05] },
    // The roof: two red slopes, a little wider than the walls.
    { geometry: new THREE.BoxGeometry(0.7, 0.07, 0.66), matrix: place(-0.245, 0.83, 0, { rz: 0.68 }), color: roof, shade: [0.9, 1.06] },
    { geometry: new THREE.BoxGeometry(0.7, 0.07, 0.66), matrix: place(0.245, 0.83, 0, { rz: -0.68 }), color: roof, shade: [0.9, 1.06] },
    { geometry: new THREE.CylinderGeometry(0.035, 0.035, 0.68, 10), matrix: place(0, 1.03, 0, { rx: HALF }), color: mix(roof, '#000000', 0.15) },
    // The doorway, dark inside, with a wooden frame; and a round window over it.
    { geometry: new THREE.BoxGeometry(0.4, 0.5, 0.02), matrix: place(0, 0.25, 0.262), color: '#4a2c20' },
    { geometry: new THREE.CircleGeometry(0.2, 20, 0, Math.PI), matrix: place(0, 0.5, 0.272), color: '#4a2c20' },
    { geometry: new THREE.TorusGeometry(0.21, 0.022, 8, 20, Math.PI), matrix: place(0, 0.5, 0.275), color: frame },
    ...[-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(0.04, 0.5, 0.04), matrix: place(s * 0.21, 0.25, 0.275), color: frame })),
    { geometry: new THREE.CircleGeometry(0.085, 20), matrix: place(0, 0.82, 0.264), color: '#9fd8ff' },
    { geometry: new THREE.TorusGeometry(0.088, 0.016, 8, 20), matrix: place(0, 0.82, 0.268), color: frame },
    // A doorstep.
    { geometry: new THREE.BoxGeometry(0.5, 0.04, 0.14), matrix: place(0, 0.02, 0.33), color: '#d9b98a' },
  ]));
  // The door: hung on the left of the doorway, it swings out.
  const hinge = joint(house, 0.19, 0, 0.285);
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0); leaf.lineTo(0.38, 0); leaf.lineTo(0.38, 0.5); leaf.absarc(0.19, 0.5, 0.19, 0, Math.PI, false); leaf.lineTo(0, 0);
  const leafSolid = new THREE.ExtrudeGeometry(leaf, { depth: 0.03, bevelEnabled: false, curveSegments: 10 });
  leafSolid.translate(-0.38, 0, 0);
  hinge.add(solid([
    { geometry: leafSolid, matrix: place(0, 0, 0), color: '#2aa59a', shade: [0.9, 1.05] },
    { geometry: ball(0.025, 10, 8), matrix: place(-0.31, 0.3, 0.04), color: '#ffd23f' },
  ]));
  const HOUSE = [0.46, 0, -0.5];
  house.position.set(...HOUSE);
  house.rotation.y = -0.22;
  group.add(house);

  const s = atEase();
  return {
    group,
    wide: 0.6,
    pose(u, now, act) {
      Object.assign(s, atEase());
      // The house is there as the word steps aside, and not before: it would stand behind the word's last letter.
      house.visible = act && u > -0.12;
      house.scale.setScalar(Math.max(0.001, 0.95 * pop(u + 0.12, 0.3)));
      s.beat = now * 5;
      s.tail = 62; s.curl = 0.9; s.wag = 0.5;
      s.shut = (now + 0.7) % 3.9 < 0.13;
      s.bob = 0.004 * Math.sin(now * 2.1);
      if (!act) {
        // Looking on: it stands, its tail up and swaying, and looks about a little.
        cat.visible = true;
        cat.position.set(0, 0, 0);
        cat.rotation.y = -0.3;
        cat.scale.setScalar(1);
        s.look = 14 + 8 * Math.sin(now * 0.8);
        s.tilt = 5 * Math.sin(now * 0.6);
        poseCritter(rig, s);
        return;
      }
      // The door swings open; out it comes with a bound, growing as it comes, and turns to the class.
      hinge.rotation.y = 2.0 * ramp(u, 0.1, 0.4);
      const k = ramp(u, 0.3, 1.15);
      const door = [0.4, 0.02, -0.3], here = [-0.22, 0, 0.3];
      cat.visible = u > 0.28;
      cat.position.set(lerp(door[0], here[0], k), lerp(door[1], here[1], k) + 0.28 * bump(clamp01((u - 0.3) / 0.85)), lerp(door[2], here[2], k));
      cat.scale.setScalar(lerp(0.4, 1, out((u - 0.3) / 0.7)));
      cat.rotation.y = lerp(-0.7, -1.0, ramp(u, 0.5, 1.3));
      trot(s, 1 - ramp(u, 0.95, 1.2), u * 2.6);
      // A long stretch: chest down, rump and tail up, eyes shut. Then up again, and a look at the class.
      const stretch = clamp01(Math.min((u - 1.4) / 0.5, (2.8 - u) / 0.45));
      s.bow = smooth(stretch);
      s.shut = s.shut || stretch > 0.5;
      s.tail = 62 + 26 * smooth(stretch);
      s.nod = -14 * smooth(stretch);
      const after = ramp(u, 2.85, 3.3);
      s.look = lerp(30, 46, after) + after * 6 * Math.sin(now * 0.9);
      s.tilt = after * 7 * Math.sin(now * 0.7);
      // A miaow, twice, when the voice is done.
      s.jaw = 26 * (bump((u - 2.25) / 0.45) * 0 + bump((u - 3.35) / 0.5) + bump((u - 4.0) / 0.5));
      s.ears = -0.6 * stretch;
      poseCritter(rig, s);
    },
  };
}

/** The dog: he trots in from the side, turns to the class, wags and barks. */
function dogToy() {
  const group = new THREE.Group();
  const rig = critterRig(dogShapes());
  const dog = new THREE.Group();
  dog.add(rig.root);
  rig.root.scale.setScalar(1 / 1.2);
  group.add(dog);
  const s = atEase();
  return {
    group,
    wide: 0.62,
    pose(u, now, act) {
      Object.assign(s, atEase());
      s.beat = now * 13;
      s.shut = (now + 1.3) % 3.4 < 0.13;
      s.bob = 0.004 * Math.sin(now * 2.3);
      s.tail = 38; s.wag = 0.75; s.brow = 0.6; s.ears = 0.25;
      if (!act) {
        dog.visible = true;
        dog.position.set(0, 0, 0);
        dog.rotation.y = 0.3;
        dog.scale.setScalar(1);
        s.look = -14 + 8 * Math.sin(now * 0.7);
        s.tilt = 6 * Math.sin(now * 0.9);
        s.jaw = 10;
        poseCritter(rig, s);
        return;
      }
      // In at a trot from the back of the stand, growing out of nothing there; then round to face the class.
      const k = ramp(u, 0, 1.5);
      const gone = lerp(0, 0.95, k);
      dog.visible = u > -0.02;
      dog.position.set(lerp(0.62, -0.1, k), 0, lerp(-0.38, 0.12, k));
      dog.scale.setScalar(pop(u, 0.4));
      dog.rotation.y = lerp(-0.95, -0.85, ramp(u, 1.15, 1.9));
      trot(s, 1 - ramp(u, 1.3, 1.6), gone / 0.5);
      s.look = lerp(30, 44, ramp(u, 1.1, 1.9)) + ramp(u, 2, 2.4) * 6 * Math.sin(now * 0.8);
      s.tilt = ramp(u, 2.0, 2.5) * 9 * Math.sin(now * 0.75);
      s.wag = lerp(0.45, 1, ramp(u, 1.3, 1.8));
      // Two barks when the voice is done, his front paws coming off the ground with each.
      const bark = bump((u - 2.25) / 0.36) + bump((u - 2.72) / 0.36);
      s.jaw = 8 + 30 * bark;
      s.nod = -10 * bark;
      s.bob += 0.035 * bark;
      poseCritter(rig, s);
    },
  };
}

/** The sun: a round yellow face with a smile, and rays that turn. It rises from behind the stand. */
function sunToy() {
  const group = new THREE.Group();
  const sun = new THREE.Group();
  group.add(sun);
  const R = 0.31;
  const glowing = new THREE.MeshStandardMaterial({ color: '#ffd132', roughness: 0.6, metalness: 0, emissive: new THREE.Color('#ffb000'), emissiveIntensity: 0.45 });
  const rayStuff = new THREE.MeshStandardMaterial({ color: '#ff9a1f', roughness: 0.6, metalness: 0, emissive: new THREE.Color('#ff7a00'), emissiveIntensity: 0.35 });
  const disc = made(ball(R, 40, 28), glowing, false);
  disc.scale.z = 0.4;
  sun.add(disc);
  // Twelve rays, long and short in turn, going round.
  const rays = new THREE.Group();
  const cone = new THREE.ConeGeometry(0.062, 0.2, 14);
  cone.translate(0, 0.1, 0);
  for (let i = 0; i < 12; i += 1) {
    const ray = made(cone, rayStuff, false);
    const a = (i / 12) * TAU;
    ray.position.set(Math.sin(a) * (R + 0.035), Math.cos(a) * (R + 0.035), 0);
    ray.rotation.z = -a;
    ray.scale.set(1, i % 2 ? 0.7 : 1.08, 0.4);
    rays.add(ray);
  }
  rays.position.z = -0.02;
  sun.add(rays);
  // Its face: two dark eyes that shine, a wide smile, round cheeks.
  const z = R * 0.4;
  const eyes = solid([-1, 1].flatMap((s) => [
    { geometry: ball(0.04, 14, 10), matrix: place(s * 0.105, 0.055, z - 0.008, { sy: 1.2, sz: 0.5 }), color: '#3a2414' },
    { geometry: ball(0.013, 8, 6), matrix: place(s * 0.105 + 0.014, 0.075, z + 0.012), color: '#ffffff' },
  ]), false);
  const happy = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.04, 0.012, 6, 14, Math.PI), matrix: place(s * 0.105, 0.04, z + 0.004), color: '#3a2414' })), false);
  sun.add(eyes, happy);
  sun.add(solid([
    { geometry: new THREE.TorusGeometry(0.105, 0.016, 6, 22, Math.PI), matrix: place(0, -0.035, z - 0.004, { rz: Math.PI }), color: '#8a2a1c' },
    ...[-1, 1].map((s) => ({ geometry: ball(0.045, 12, 8), matrix: place(s * 0.185, -0.055, z - 0.035, { sz: 0.3 }), color: '#ff8a5c' })),
  ], false));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glint(), color: '#ffd84a', transparent: true, depthWrite: false, opacity: 0.6 }));
  halo.position.z = -0.12;
  halo.renderOrder = -1;
  sun.add(halo);
  // Its middle is half a unit up: the whole sun, rays and all, is about one unit across.
  sun.position.y = 0.52;
  sun.scale.setScalar(1 / 1.06);
  return {
    group,
    wide: 1.0,
    pose(u, now, act) {
      rays.rotation.z = -now * 0.5;
      const pulse = 1 + 0.05 * Math.sin(now * 3.1);
      rays.scale.set(pulse, pulse, 1);
      halo.scale.setScalar(1.75 + 0.12 * Math.sin(now * 2.2));
      halo.material.opacity = 0.5 + 0.12 * Math.sin(now * 2.2);
      sun.rotation.z = 0.06 * Math.sin(now * 0.9);
      const blink = (now + 0.5) % 4.1 < 0.14;
      // It beams (eyes shut in a smile) as it comes over the top, and now and then after.
      const beaming = act ? (u > 1.2 && u < 2.3) || (now % 6.3 < 0.9 && u > 3) : now % 5.2 < 0.8;
      eyes.visible = !beaming && !blink;
      happy.visible = beaming;
      // Up from behind the stand, slow and steady, a little past and back.
      const k = outBack((u + 0.1) / 1.7);
      group.position.y = lerp(act ? -1.25 : -1.7, 0, k);
    },
    /** It comes up from behind the stand; it does not pop. */
    rises: true,
  };
}

/** The cup: a big teacup on its saucer. A teapot tips over it and fills it, and it steams. */
function cupToy() {
  const group = new THREE.Group();
  const cup = new THREE.Group();
  group.add(cup);
  const teal = '#18a79f', rim = '#fff8e6', tea = '#b8742f';
  const wall = [[0.13, 0.0], [0.17, 0.02], [0.2, 0.06], [0.265, 0.2], [0.305, 0.38], [0.325, 0.58], [0.33, 0.6], [0.318, 0.612], [0.304, 0.6], [0.285, 0.4], [0.24, 0.22], [0.17, 0.1], [0, 0.09]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const dish = [[0, 0], [0.3, 0], [0.47, 0.04], [0.485, 0.06], [0.47, 0.066], [0.3, 0.03], [0, 0.03]].map(([r, y]) => new THREE.Vector2(r, y));
  cup.add(solid([
    { geometry: new THREE.LatheGeometry(dish, 48), matrix: place(0, 0, 0), color: rim, shade: [0.92, 1.03] },
    { geometry: new THREE.TorusGeometry(0.478, 0.012, 8, 48), matrix: place(0, 0.062, 0, { rx: HALF }), color: teal },
    { geometry: new THREE.LatheGeometry(wall, 48), matrix: place(0, 0.035, 0), color: teal, shade: [0.84, 1.06] },
    { geometry: new THREE.TorusGeometry(0.322, 0.017, 8, 48), matrix: place(0, 0.035 + 0.6, 0, { rx: HALF }), color: rim },
    { geometry: new THREE.TorusGeometry(0.3, 0.012, 8, 48), matrix: place(0, 0.035 + 0.35, 0, { rx: HALF }), color: rim },
    // The handle, to the picture's left.
    { geometry: new THREE.TorusGeometry(0.135, 0.036, 10, 24, Math.PI * 1.25), matrix: place(-0.33, 0.035 + 0.35, 0, { rz: HALF + 0.38 }), color: teal, shade: [0.86, 1.05] },
  ]));
  // Its face, on the front.
  const fz = 0.292;
  const eyes = solid([-1, 1].flatMap((s) => [
    { geometry: ball(0.04, 14, 10), matrix: place(s * 0.105, 0.3, fz - 0.012 - 0.008, { sy: 1.15, sz: 0.5, rx: -0.2 }), color: '#22140e' },
    { geometry: ball(0.013, 8, 6), matrix: place(s * 0.105 + 0.014, 0.318, fz + 0.004), color: '#ffffff' },
  ]), false);
  const happy = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.04, 0.012, 6, 14, Math.PI), matrix: place(s * 0.105, 0.285, fz - 0.012, { rx: -0.2 }), color: '#22140e' })), false);
  cup.add(eyes, happy);
  cup.add(solid([
    { geometry: new THREE.TorusGeometry(0.075, 0.014, 6, 20, Math.PI), matrix: place(0, 0.215, fz - 0.035, { rz: Math.PI, rx: 0.22 }), color: '#fff8e6' },
    ...[-1, 1].map((s) => ({ geometry: ball(0.038, 12, 8), matrix: place(s * 0.175, 0.2, fz - 0.062, { sz: 0.3, ry: s * 0.55 }), color: '#ff9d8a' })),
  ], false));

  // The tea in it: a round of brown that comes up as it is poured.
  const drink = made(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: tea, roughness: 0.25, metalness: 0 }), false);
  drink.rotation.x = -HALF;
  cup.add(drink);
  const inside = (y) => (y < 0.22 ? lerp(0.17, 0.24, (y - 0.1) / 0.12) : y < 0.4 ? lerp(0.24, 0.285, (y - 0.22) / 0.18) : lerp(0.285, 0.304, (y - 0.4) / 0.2));

  // The teapot, over the picture's right of the cup, its spout to the cup.
  const pot = new THREE.Group();
  const red = '#ef4b3f';
  pot.add(solid([
    { geometry: ball(0.21, 28, 20), matrix: place(0, 0, 0, { sy: 0.86 }), color: red, shade: [0.84, 1.06] },
    { geometry: new THREE.CylinderGeometry(0.12, 0.14, 0.03, 24), matrix: place(0, -0.18, 0), color: mix(red, '#000000', 0.12) },
    { geometry: ball(0.105, 20, 10), matrix: place(0, 0.16, 0, { sy: 0.36 }), color: '#ffd23f' },
    { geometry: ball(0.035, 12, 8), matrix: place(0, 0.215, 0), color: '#ffd23f' },
    { geometry: new THREE.TorusGeometry(0.2, 0.013, 8, 36), matrix: place(0, 0.0, 0, { rx: HALF }), color: '#fff8e6' },
    ...limb([-0.16, -0.05, 0], [-0.36, 0.1, 0], 0.062, 0.034, red, [0.86, 1.05]),
    { geometry: new THREE.TorusGeometry(0.125, 0.028, 10, 22, Math.PI * 1.1), matrix: place(0.2, 0.0, 0, { rz: -HALF - 0.16 }), color: red, shade: [0.86, 1.05] },
  ]));
  group.add(pot);
  // What is poured: a thin stream from the spout down into the cup.
  const stream = made(new THREE.CylinderGeometry(0.02, 0.016, 1, 10), new THREE.MeshStandardMaterial({ color: tea, roughness: 0.3, metalness: 0 }), false);
  group.add(stream);

  // Steam: three soft curls that rise from the tea and fade, one after another.
  const curl = new THREE.CatmullRomCurve3([0, 1, 2, 3, 4, 5, 6].map((i) => new THREE.Vector3(0.04 * Math.sin(i * 1.25), i * 0.05, 0)));
  const steam = [0, 1, 2].map((i) => {
    const wisp = new THREE.Mesh(new THREE.TubeGeometry(curl, 20, 0.014, 6), new THREE.MeshBasicMaterial({ color: '#a9bfe6', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    wisp.userData.castShadow = false;
    wisp.userData.receiveShadow = false;
    wisp.position.x = (i - 1) * 0.13;
    cup.add(wisp);
    return wisp;
  });
  const spout = new THREE.Vector3();
  return {
    group,
    wide: 0.95,
    pose(u, now, act) {
      cup.visible = !act || u > 0;
      cup.scale.setScalar(act ? Math.max(0.001, pop(u, 0.4)) : 1);
      // Poured between seconds 0.9 and 2.7 of its act.
      const fill = act ? ramp(u, 1.05, 2.75) : 1;
      const level = lerp(0.12, 0.555, fill);
      drink.position.y = 0.035 + level;
      drink.scale.setScalar(inside(level) * 0.985);
      drink.visible = fill > 0.01;
      const full = fill > 0.98;
      const blink = (now + 1.1) % 4.3 < 0.13;
      eyes.visible = !full && !blink;
      happy.visible = full;
      cup.rotation.z = full ? 0.035 * Math.sin(now * 1.6) : 0;
      steam.forEach((wisp, i) => {
        const a = ((now * 0.42 + i / 3) % 1);
        wisp.visible = full;
        wisp.position.y = 0.6 + a * 0.3;
        wisp.scale.set(1 + a * 0.6, 0.8 + a * 0.7, 1);
        wisp.material.opacity = 0.85 * bump(a) * (act ? ramp(u, 2.7, 3.2) : 1);
      });
      pot.visible = act && u > 0.25 && u < 3.36;
      stream.visible = false;
      if (!pot.visible) return;
      // The pot comes in from above, tips, pours, sits up and goes.
      const here = ramp(u, 0.3, 0.8), gone = ramp(u, 3.0, 3.36);
      const tip = clamp01(Math.min((u - 0.75) / 0.35, (2.85 - u) / 0.3));
      pot.position.set(0.47 + 0.1 * gone, 1.02 + 0.5 * (1 - here) + 0.45 * gone, 0.02);
      pot.rotation.z = 0.72 * smooth(tip);
      pot.scale.setScalar(here * (1 - gone));
      if (u > 1.0 && u < 2.8 && tip > 0.9) {
        pot.updateMatrix();
        spout.set(-0.375, 0.11, 0).applyMatrix4(pot.matrix);
        const foot = 0.035 + level;
        stream.visible = true;
        stream.position.set(spout.x - 0.012, (spout.y + foot) / 2, spout.z);
        stream.scale.set(1 + 0.2 * Math.sin(now * 23), Math.max(0.01, spout.y - foot), 1);
      }
    },
  };
}

/** The hen: she struts in, pecks, sits down, and gets up from an egg. */
function henToy() {
  const group = new THREE.Group();
  const hen = new THREE.Group();
  group.add(hen);
  const body = new THREE.Group();
  hen.add(body);
  const coat = '#e0652b', dark = '#a63f18', pale = '#ffb469', red = '#e5332d', yellow = '#ffb81f';
  body.add(solid([
    { geometry: ball(0.28, 28, 20), matrix: place(0, 0.5, -0.02, { sx: 0.86, sy: 0.9, sz: 1.12 }), color: coat, shade: [0.8, 1.07] },
    { geometry: ball(0.2, 22, 16), matrix: place(0, 0.45, 0.19, { sx: 0.9 }), color: pale, shade: [0.88, 1.04] },
    // The tail: three feathers standing up at the back.
    ...[-1, 0, 1].map((i) => ({ geometry: ball(0.15, 14, 10), matrix: place(i * 0.06, 0.74, -0.3 - Math.abs(i) * 0.02, { sx: 0.24, sy: 1.25, sz: 0.55, rx: -0.55, rz: -i * 0.3 }), color: i ? dark : mix(dark, '#000000', 0.15), shade: [0.85, 1.1] })),
  ]));
  const wings = [-1, 1].map((s) => {
    const wing = joint(body, s * 0.215, 0.6, -0.02);
    wing.add(solid([
      { geometry: ball(0.19, 18, 14), matrix: place(s * 0.02, -0.11, -0.03, { sx: 0.3, sy: 0.74, sz: 1.08, rx: 0.2 }), color: dark, shade: [0.84, 1.08] },
    ]));
    return wing;
  });
  // The neck and head: she pecks from here.
  const neck = joint(body, 0, 0.62, 0.17);
  neck.add(solid([
    ...limb([0, -0.04, 0], [0, 0.2, 0.07], 0.12, 0.095, coat, [0.84, 1.06]),
    { geometry: ball(0.135, 24, 18), matrix: place(0, 0.26, 0.09), color: coat, shade: [0.86, 1.07] },
    // The comb, the beak, the wattle.
    ...[[0.0, 0.4, 0.05, 0.05], [0, 0.415, 0.105, 0.058], [0, 0.4, 0.16, 0.046]].map(([x, y, z, r]) => ({ geometry: ball(r, 12, 10), matrix: place(x, y, z, { sx: 0.6 }), color: red, shade: [0.9, 1.06] })),
    { geometry: new THREE.ConeGeometry(0.05, 0.13, 12), matrix: place(0, 0.255, 0.26, { rx: HALF, sy: 1 }), color: yellow, shade: [0.9, 1.05] },
    { geometry: ball(0.04, 12, 10), matrix: place(0, 0.165, 0.185, { sx: 0.7, sy: 1.35 }), color: red },
  ]));
  const eyes = made(mergeParts([-1, 1].flatMap((s) => [
    { geometry: ball(0.036, 14, 10), matrix: place(s * 0.1, 0.295, 0.15, { sx: 0.6 }), color: '#ffffff' },
    { geometry: ball(0.022, 12, 8), matrix: place(s * 0.117, 0.298, 0.162, { sx: 0.6 }), color: '#1b1612' },
    { geometry: ball(0.008, 6, 6), matrix: place(s * 0.128, 0.308, 0.17), color: '#ffffff' },
  ])), eyeStuff(), false);
  neck.add(eyes);
  // Two thin yellow legs with three toes.
  const legs = [-1, 1].map((s) => {
    const leg = joint(hen, s * 0.1, 0.27, 0.0);
    leg.add(solid([
      { geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.26, 8), matrix: place(0, -0.13, 0), color: yellow },
      ...[-0.5, 0, 0.5].map((a) => ({ geometry: new THREE.CylinderGeometry(0.014, 0.018, 0.1, 6), matrix: place(Math.sin(a) * 0.045, -0.262, 0.045 * Math.cos(a), { rx: HALF, ry: 0, rz: -a }), color: yellow })),
    ]));
    return leg;
  });
  // The egg, and three grains to peck at.
  const egg = made(ball(0.1, 22, 16), new THREE.MeshStandardMaterial({ color: '#fff6e2', roughness: 0.55, metalness: 0 }));
  egg.scale.set(1, 1.28, 1);
  group.add(egg);
  const grain = solid([[0.0, 0.03], [0.06, -0.03], [-0.05, -0.02]].map(([x, z]) => ({ geometry: ball(0.02, 8, 6), matrix: place(x, 0.012, z, { sy: 0.6 }), color: '#f2c84b' })), false);
  group.add(grain);
  hen.scale.setScalar(1 / 1.12);

  return {
    group,
    wide: 0.62,
    pose(u, now, act) {
      const blink = (now + 0.2) % 3.1 < 0.12;
      eyes.scale.y = blink ? 0.15 : 1;
      let x = -0.05, z = 0.1, walk = 0, gone = 0, peck = 0, sit = 0, hop = 0, flap = 0, yaw = 0.5, shown = 1, eggShown = 1;
      if (act) {
        // In from the right; two pecks at the grain; down she sits; up with a flutter, a step aside, and there is an egg.
        const k = ramp(u, 0, 1.3);
        gone = 0.72 * k;
        walk = 1 - ramp(u, 1.15, 1.4);
        x = lerp(0.5, -0.05, k);
        z = lerp(-0.36, 0.1, k);
        yaw = lerp(-0.88, -0.9, ramp(u, 0.9, 1.4));
        peck = bump((u - 1.45) / 0.42) + bump((u - 1.95) / 0.42);
        sit = clamp01(Math.min((u - 2.5) / 0.3, (3.55 - u) / 0.2));
        hop = bump((u - 3.55) / 0.5);
        const aside = ramp(u, 3.55, 4.05);
        x -= 0.34 * aside;
        yaw = lerp(yaw, 0.55, ramp(u, 3.6, 4.3));
        flap = bump((u - 3.5) / 0.9) + 0.6 * bump((u - 4.6) / 0.6);
        shown = pop(u, 0.4);
        eggShown = ramp(u, 3.5, 3.6);
        walk = Math.max(walk, bump((u - 3.55) / 0.5));
        gone += 0.34 * aside;
      } else {
        x = -0.08;
        yaw = 0.35;
        peck = bump(((now * 0.5) % 2.6) / 0.42);
      }
      const phase = (gone / 0.24) * TAU;
      hen.visible = shown > 0.01;
      hen.position.set(x, 0, z);
      hen.rotation.y = yaw;
      hen.scale.setScalar(shown / 1.12);
      body.position.set(0, 0.016 * walk * Math.abs(Math.sin(phase)) - 0.15 * sit + 0.16 * hop + 0.004 * Math.sin(now * 2.4), 0);
      body.rotation.x = 0.42 * peck + 0.05 * sit;
      body.rotation.z = 0.05 * sit * Math.sin(now * 17);
      neck.rotation.x = 0.95 * peck + 0.1 * walk * Math.sin(phase * 2) - 0.1 * sit;
      legs.forEach((leg, i) => {
        leg.rotation.x = 0.55 * walk * Math.sin(phase + i * Math.PI);
        leg.scale.y = 1 - 0.5 * sit + 0.1 * hop;
      });
      wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (0.1 + 0.9 * flap * Math.abs(Math.sin(now * 16)) + 0.12 * sit); });
      egg.visible = eggShown > 0.01;
      egg.scale.set(eggShown, 1.28 * eggShown, eggShown);
      egg.position.set(act ? -0.05 : 0.17, 0.125 * eggShown, act ? 0.13 : 0.22);
      grain.visible = act && u > 0.8 && u < 2.45;
      grain.position.set(-0.36, 0, 0.36);
    },
  };
}

/** One head at a bus window: a round face with hair, two eyes and a smile. */
function busHead(skin, hair, capped) {
  const r = 0.085;
  const parts = [
    { geometry: ball(r, 20, 14), matrix: place(0, 0, 0, { sz: 0.8 }), color: skin, shade: [0.88, 1.05] },
    { geometry: new THREE.SphereGeometry(r * 1.12, 18, 10, 0, TAU, 0, Math.PI * 0.46), matrix: place(0, 0.002, -0.004, { rx: -0.45, sz: 0.9 }), color: capped ? '#2e6fd0' : hair, shade: [0.9, 1.3] },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(r * 0.14, 10, 8), matrix: place(s * r * 0.36, -r * 0.02, r * 0.74, { sz: 0.5 }), color: '#22140e' },
      { geometry: ball(r * 0.14, 10, 8), matrix: place(s * r * 0.62, -r * 0.34, r * 0.6, { sz: 0.4 }), color: '#f2907e' },
    ]),
    { geometry: new THREE.TorusGeometry(r * 0.2, r * 0.045, 6, 14, Math.PI), matrix: place(0, -r * 0.3, r * 0.74, { rz: Math.PI }), color: '#8a2a1c' },
  ];
  if (capped) parts.push({ geometry: new THREE.CylinderGeometry(r * 0.75, r * 0.75, r * 0.12, 16, 1, false, 0, Math.PI), matrix: place(0, r * 0.42, r * 0.5, { ry: -HALF }), color: '#2e6fd0' });
  return solid(parts, false);
}

/** The bus: a bright toy bus seen from the side, children at its windows. It drives in along its street and toots. */
function busToy() {
  const group = new THREE.Group();
  const bus = new THREE.Group();
  group.add(bus);
  const red = '#e8402f', cream = '#fff3d6', yellow = '#ffc928', glass = '#bfe6ff', dark = '#2b2b33';
  const car = new THREE.Group();
  bus.add(car);
  const L = 1.56, H = 0.6, D = 0.5, y0 = 0.2;
  const xs = [-0.5, -0.17, 0.14, 0.45];
  car.add(solid([
    { geometry: slab(L, H, 0.13, D, 0.02), matrix: place(0, y0 + H / 2, 0), color: red, shade: [0.84, 1.06] },
    { geometry: slab(L - 0.1, 0.09, 0.045, D - 0.04), matrix: place(0, y0 + H + 0.035, 0), color: cream, shade: [0.94, 1.04] },
    // A yellow band along its side, a bumper at each end, a lamp at the front.
    { geometry: new THREE.BoxGeometry(L + 0.012, 0.06, D + 0.052), matrix: place(0, y0 + 0.17, 0), color: yellow },
    { geometry: new THREE.BoxGeometry(0.06, 0.07, D + 0.06), matrix: place(-L / 2 - 0.01, y0 + 0.05, 0), color: '#c9ced6' },
    { geometry: new THREE.BoxGeometry(0.06, 0.07, D + 0.06), matrix: place(L / 2 + 0.01, y0 + 0.05, 0), color: '#c9ced6' },
    // The windscreen wraps the front; then four windows along the side, and the door at the back.
    { geometry: new THREE.BoxGeometry(0.03, 0.26, D - 0.1), matrix: place(-L / 2 - 0.012, y0 + 0.4, 0), color: glass },
    ...xs.map((x) => ({ geometry: slab(0.25, 0.25, 0.05, 0.02), matrix: place(x, y0 + 0.4, D / 2 + 0.022), color: glass })),
    ...xs.map((x) => ({ geometry: slab(0.25, 0.25, 0.05, 0.02), matrix: place(x, y0 + 0.4, -D / 2 - 0.022), color: glass })),
    { geometry: slab(0.17, 0.42, 0.04, 0.02), matrix: place(0.67, y0 + 0.31, D / 2 + 0.022), color: mix(red, '#000000', 0.18) },
    { geometry: slab(0.11, 0.16, 0.03, 0.02), matrix: place(0.67, y0 + 0.4, D / 2 + 0.03), color: glass },
  ]));
  const lamp = made(ball(0.045, 14, 10), new THREE.MeshStandardMaterial({ color: '#fff3a8', roughness: 0.4, emissive: new THREE.Color('#ffd84a'), emissiveIntensity: 0.3 }), false);
  lamp.position.set(-L / 2 - 0.02, y0 + 0.16, D / 2 - 0.1);
  car.add(lamp);
  // Who is aboard: the driver in a cap at the front, three children behind.
  const people = [['#c98a5c', '#2a1a12', true], ['#e0a878', '#3a2414', false], ['#b97a4e', '#1c120c', false], ['#d99a6c', '#4a2c1a', false]];
  const heads = xs.map((x, i) => {
    const head = busHead(...people[i]);
    head.position.set(x, y0 + 0.36, D / 2 + 0.02);
    car.add(head);
    return head;
  });
  // Wheels: they turn by the ground it covers.
  const wheelShape = mergeParts([
    { geometry: new THREE.CylinderGeometry(0.15, 0.15, 0.1, 28), matrix: place(0, 0, 0, { rx: HALF }), color: dark },
    { geometry: new THREE.CylinderGeometry(0.075, 0.075, 0.104, 20), matrix: place(0, 0, 0, { rx: HALF }), color: yellow },
    ...[0, 1, 2, 3].map((i) => ({ geometry: ball(0.016, 8, 6), matrix: place(Math.cos(i * HALF) * 0.045, Math.sin(i * HALF) * 0.045, 0.055), color: dark })),
  ]);
  const wheels = [[-0.46, 1], [0.44, 1], [-0.46, -1], [0.44, -1]].map(([x, side]) => {
    const wheel = made(wheelShape, flatMaterial());
    wheel.position.set(x, 0.15, side * (D / 2 - 0.03));
    bus.add(wheel);
    return wheel;
  });
  // Its street: a strip of grey with white dashes, laid along the stand as it comes.
  const road = new THREE.Group();
  const lane = solid([
    { geometry: new THREE.BoxGeometry(3.0, 0.012, 0.66), matrix: place(0, 0.006, 0), color: '#6b7280', shade: [1, 1] },
    ...[-1.2, -0.6, 0, 0.6, 1.2].map((x) => ({ geometry: new THREE.BoxGeometry(0.3, 0.014, 0.05), matrix: place(x, 0.008, 0), color: '#fffdf2' })),
  ], false);
  lane.userData.receiveShadow = true;
  road.add(lane);
  group.add(road);
  return {
    group,
    wide: 1.56,
    road,
    pose(u, now, act, toot = 0) {
      road.visible = act;
      let x = 0, gone = 0, shown = 1, rock = 0;
      if (act) {
        // In from the right, slowing to a stop, with a nod forward as it does.
        // It is small while it is far along its street and grows as it comes, so it is never out over the edge of the stand.
        const k = out((u + 0.05) / 1.9);
        gone = 0.8 * k;
        x = 0.8 - gone;
        shown = u < -0.05 ? 0 : lerp(0.2, 1, out((u + 0.05) / 1.5));
        rock = bump((u - 1.55) / 0.7) * 0.035;
        road.scale.set(ramp(u, -0.45, 0.1), 1, 1);
      }
      bus.visible = shown > 0.01;
      bus.position.set(x, 0, 0);
      bus.scale.setScalar(shown);
      // A toot: the whole bus bounces twice, and its lamp flashes.
      const bounce = bump(toot / 0.3) + bump((toot - 0.36) / 0.3);
      car.position.y = 0.012 * Math.sin(now * 9) * (act && u < 1.6 ? 1 : 0.25) + 0.05 * bounce;
      car.rotation.z = rock;
      car.scale.set(1 + 0.03 * bounce, 1 - 0.05 * bounce, 1);
      lamp.material.emissiveIntensity = 0.3 + 1.6 * bounce;
      wheels.forEach((wheel) => { wheel.rotation.z = gone / 0.15; });
      heads.forEach((head, i) => {
        head.position.y = y0 + 0.36 + 0.012 * Math.sin(now * 3.2 + i * 1.7) + 0.03 * bounce;
        head.rotation.z = 0.12 * Math.sin(now * 1.7 + i * 2.1);
      });
    },
  };
}

const TOYS = { cat: catToy, dog: dogToy, sun: sunToy, cup: cupToy, hen: henToy, bus: busToy };

AFRAME.registerComponent('wordtoy', {
  schema: {
    kind: { type: 'string', default: 'cat' },
    /** How many metres one of the toy's own units is, in its act. */
    size: { type: 'number', default: 1 },
    /** Its act: the step, the second it begins, and where (from the entity). */
    step: { type: 'int', default: 0 },
    at: { type: 'number', default: 2.1 },
    spot: { type: 'vec3', default: { x: 0.8, y: 0, z: 0.1 } },
    /** The second of its act's step it is heard. 0 for never. */
    callAt: { type: 'number', default: 0 },
    /** "Hello kids!": the step and second it peeps in, where, and how big. */
    peepStep: { type: 'int', default: 0 },
    peepAt: { type: 'number', default: 4 },
    peep: { type: 'vec3', default: { x: 0, y: 2, z: -1 } },
    peepSize: { type: 'number', default: 0.4 },
    /** The end: the step and second it comes back, where, and how big. */
    finaleStep: { type: 'int', default: 0 },
    finaleAt: { type: 'number', default: 0 },
    finale: { type: 'vec3', default: { x: 0, y: 0, z: 0.1 } },
    finaleSize: { type: 'number', default: 0.5 },
    /** The second of the last step everything is heard once more (the bus toots goodbye). 0 for never. */
    tootAt: { type: 'number', default: 0 },
    /** The seconds of the last step it hops, with its word. */
    cheers: { type: 'string', default: '' },
  },

  init() {
    const d = this.data;
    const build = TOYS[d.kind];
    if (!build) { console.warn(`[wordtoy] no toy called "${d.kind}"`); return; }
    this.toy = build();
    this.cheers = numbers(d.cheers);
    this.root = new THREE.Group();
    this.root.add(this.toy.group);
    this.el.setObject3D('mesh', this.root);
    this.tick();
  },

  tick() {
    if (!this.toy || !this.el.object3D.visible) return;
    const d = this.data;
    const step = stepNumber(), t = stepSeconds(), now = lessonSeconds();
    const own = step === d.step;
    const ending = d.finaleStep > 0 && step === d.finaleStep && t >= d.finaleAt;
    const root = this.root;
    let toot = -1;
    if (own) {
      callAt(this, ending && d.tootAt > 0 ? -1 : t, d.callAt);
      if (d.tootAt > 0) {
        if (t >= d.tootAt && !this.tooted && t - d.tootAt < 0.4) this.el.emit('performer-calls', { id: this.el.id });
        this.tooted = t >= d.tootAt;
        toot = t - d.tootAt;
      }
      if (d.callAt > 0 && toot < 0) toot = t - d.callAt;
    }
    if (own && !ending) {
      // Its act.
      root.visible = true;
      root.position.set(d.spot.x, d.spot.y, d.spot.z);
      root.scale.setScalar(d.size);
      // A street runs across the middle of the stand, whatever the place of the bus on it.
      if (this.toy.road) this.toy.road.position.x = -d.spot.x / d.size;
      this.toy.pose(t - d.at, now, true, toot);
    } else if (own) {
      // Its act is over and everyone is coming back: it goes to its own place in the row, and is as small as the rest.
      const k = smooth((t - d.finaleAt) / 0.9);
      root.visible = true;
      root.position.set(lerp(d.spot.x, d.finale.x, k), lerp(d.spot.y, d.finale.y, k) + 0.16 * d.finaleSize * hops(t, this.cheers), lerp(d.spot.z, d.finale.z, k));
      root.scale.setScalar(lerp(d.size, d.finaleSize, k));
      this.toy.pose(99, now, true, toot);
      if (this.toy.road) this.toy.road.visible = false;
    } else if (step === d.peepStep) {
      // A look in from the back, small, while the lesson is being said.
      const u = t - d.peepAt;
      root.visible = u > 0;
      root.position.set(d.peep.x, d.peep.y + 0.025 * Math.sin(now * 2 + d.peep.x), d.peep.z);
      root.scale.setScalar(d.peepSize * pop(u, 0.45));
      this.toy.pose(99, now, false);
    } else if (step === d.finaleStep) {
      // Back at the end, small, in its place in the row.
      const u = t - d.finaleAt;
      root.visible = u > 0;
      root.position.set(d.finale.x, d.finale.y + 0.16 * d.finaleSize * hops(t, this.cheers), d.finale.z);
      root.scale.setScalar(d.finaleSize * (this.toy.rises ? 1 : pop(u, 0.45)));
      this.toy.pose(u, now, false);
    } else {
      root.visible = false;
    }
    casts(this, root, own || (step === d.finaleStep && step !== d.peepStep));
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});
