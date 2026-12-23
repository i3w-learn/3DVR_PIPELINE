/**
 * Letters that join into a word, and the small stage they do it on: the Hindi
 * word lesson of three letters (tools/build/teenakshar.js, on
 * app/stages/teenmanch.json).
 *
 *   wordmanch   the stage: a low round stand with a painted border, and a
 *               paler arch on the page behind it
 *   wordjoin    the letters of one word. In its "look" step they come down
 *               one at a time, apart, as the voice names them; in its "join"
 *               step the same letters slide together until their top lines
 *               are one line, click, and go up to hang over the stand as the
 *               word, leaving the stand free for the thing the word names
 *   jointiles   the same idea with no letters in it, for "Hello kids!": three
 *               blank tiles, each hanging from its own short line, come in
 *               and join under one line
 *   lotuspond   a little round pond with lily pads on it and, if asked, a
 *               lotus that comes up as a bud and opens
 *   saltplate   a plate that salt is shaken onto: the grains fall and the
 *               heap grows
 *   honeypot    a pot of honey running over, a dipper lifted out of it on a
 *               thread of honey, and two bees going round
 *
 * Nothing here remembers anything. Every frame is a sum of the second of the
 * step the class is in (lesson-seconds.js), so a paused lesson holds still,
 * a step gone back to plays again from its beginning, and thirty headsets
 * show the same letters meet at the same moment.
 *
 * ## Why the letters are not `letter3d`
 *
 * `letter3d` is one letter that falls once and then floats on its own. A
 * word needs its letters to move as a row: to slide by exactly the distance
 * that brings their top lines together, to squash and spring as one thing
 * when they meet, and to rise and shrink together. They also stand on a
 * stand here, not over a beach, so the shadow `letter3d` lays on the ground
 * would be inside the stand. The outlines are the same ones
 * (lib/fonts/letters-3d.json, through `loadOutlines`).
 *
 * `wordjoin` does no shaping: one outline per character. That is right for
 * words with no matra and no half letter, and only for those.
 */

import { loadOutlines } from './letter3d.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;

/** How high a Hindi letter's top line is over its foot, in em (Noto Sans Devanagari). */
const TOP_LINE = 0.622;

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
const numbers = (text) => String(text).split(',').map((n) => Number(n.trim())).filter((n) => Number.isFinite(n));

function dispose(root) {
  root?.traverse?.((part) => {
    part.geometry?.dispose?.();
    for (const material of [].concat(part.material ?? [])) if (material !== flatMaterial()) material.dispose?.();
  });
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

/** A four-pointed star, gold with a white heart: drawn once, shared. It has to show on a pale page, so it is not a glow. */
let starTexture = null;
function star() {
  if (starTexture) return starTexture;
  const size = 128, mid = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const points = (long, short) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 ? short : long, a = (i * Math.PI) / 4 - HALF;
      ctx[i ? 'lineTo' : 'moveTo'](mid + Math.cos(a) * r, mid + Math.sin(a) * r);
    }
    ctx.closePath();
  };
  points(60, 15);
  ctx.fillStyle = '#ffb300';
  ctx.fill();
  points(40, 9);
  ctx.fillStyle = '#fff6c8';
  ctx.fill();
  starTexture = new THREE.CanvasTexture(canvas);
  starTexture.colorSpace = THREE.SRGBColorSpace;
  return starTexture;
}

/** A soft white streak, for the glint that runs along the top line. */
let glintTexture = null;
function glint() {
  if (glintTexture) return glintTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  // A round glow, squashed flat: long along the line, thin across it.
  ctx.translate(64, 16);
  ctx.scale(1, 0.25);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-64, -64, 128, 128);
  glintTexture = new THREE.CanvasTexture(canvas);
  glintTexture.colorSpace = THREE.SRGBColorSpace;
  return glintTexture;
}

/* ------------------------------------------------------------------- stage */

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

AFRAME.registerComponent('wordmanch', {
  schema: {
    /** Half the stand's width and half its depth, and how tall its drum is, in metres. */
    wide: { type: 'number', default: 1.9 },
    deep: { type: 'number', default: 1.0 },
    tall: { type: 'number', default: 0.8 },
    side: { type: 'color', default: '#c8613a' },
    lip: { type: 'color', default: '#f2a26b' },
    top: { type: 'color', default: '#ffd08c' },
    band: { type: 'color', default: '#fff1d2' },
    /** A name plate let into the border at the front, this wide and this tall: the beads stop either side of it. 0 for none. */
    plate: { type: 'number', default: 0 },
    plateTall: { type: 'number', default: 0.2 },
    plateColor: { type: 'color', default: '#fff4d9' },
    /** The arch on the page behind: its colour, half its width, the height its curve begins at, and how far behind the stand it is. */
    arch: { type: 'color', default: '#fffaec' },
    archWide: { type: 'number', default: 4.3 },
    archSpring: { type: 'number', default: 2.6 },
    archBack: { type: 'number', default: 4.6 },
  },

  init() {
    const d = this.data;
    const parts = [];
    const drum = (radius, height, y, color, shade, open = false) => parts.push({
      geometry: new THREE.CylinderGeometry(1, 1, height, 96, 1, open),
      matrix: place(0, y + height / 2, 0, { sx: d.wide + radius, sz: d.deep + radius }),
      color, shade,
    });
    drum(0, d.tall, 0, d.side, [0.8, 1.02], true);
    // A painted border under the lip: a pale band with a row of beads on it, as round a dholak.
    drum(0.004, 0.13, d.tall - 0.23, d.band, [0.96, 1.02], true);
    const beads = 64;
    for (let i = 0; i < beads; i += 1) {
      const a = (i / beads) * TAU;
      const x = Math.cos(a) * (d.wide + 0.006), z = Math.sin(a) * (d.deep + 0.006);
      if (d.plate > 0 && z > 0 && Math.abs(x) < d.plate / 2 + 0.09) continue;
      parts.push({ geometry: new THREE.SphereGeometry(0.03, 10, 8), matrix: place(x, d.tall - 0.165, z, { sx: 1, sy: 1, sz: 1 }), color: i % 2 ? d.side : '#2f9e8f' });
    }
    if (d.plate > 0) {
      // The plate is flat and the drum is not: it stands a finger proud of it at its ends, as a plate screwed to a drum does.
      const y = d.tall - 0.165, h = d.plateTall;
      const slab = (w, tall, r, depth) => new THREE.ExtrudeGeometry(roundedShape(w, tall, r), { depth, bevelEnabled: false, curveSegments: 10 });
      parts.push({ geometry: slab(d.plate + 0.05, h + 0.05, h * 0.42, 0.024), matrix: place(0, y, d.deep - 0.006), color: d.side, shade: [1, 1] });
      parts.push({ geometry: slab(d.plate, h, h * 0.36, 0.012), matrix: place(0, y, d.deep + 0.018), color: d.plateColor, shade: [1, 1] });
    }
    drum(0.05, 0.05, d.tall, d.lip, [0.94, 1.04]);
    drum(0.02, 0.012, d.tall + 0.05, d.top, [1, 1]);
    const stand = new THREE.Mesh(mergeParts(parts), flatMaterial());
    this.group = new THREE.Group();
    this.group.add(stand);

    // The arch is part of the page, not a thing in the room: it takes no light and no shadow.
    const w = d.archWide, h = d.archSpring, r = w;
    const shape = new THREE.Shape();
    shape.moveTo(-w, -12);
    shape.lineTo(-w, h);
    shape.bezierCurveTo(-w, h + r * 0.62, -w * 0.46, h + r * 0.9, 0, h + r * 1.08);
    shape.bezierCurveTo(w * 0.46, h + r * 0.9, w, h + r * 0.62, w, h);
    shape.lineTo(w, -12);
    shape.closePath();
    const arch = new THREE.Mesh(
      new THREE.ShapeGeometry(shape, 40),
      new THREE.MeshBasicMaterial({ color: d.arch, toneMapped: false, fog: false }),
    );
    arch.position.set(0, 0, -d.archBack);
    arch.userData.castShadow = false;
    arch.userData.receiveShadow = false;
    arch.renderOrder = -5;
    this.group.add(arch);
    this.el.setObject3D('mesh', this.group);
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- letters */

AFRAME.registerComponent('wordjoin', {
  schema: {
    word: { type: 'string', default: 'कमल' },
    /** One colour for each letter, in order. */
    colors: { type: 'string', default: '#e5383b,#2667d9,#1f9d4d' },
    /** Metres from a letter's foot to its top line, while the letters stand apart. */
    tall: { type: 'number', default: 0.8 },
    /** How much of that size the joined word keeps once it has gone up. */
    small: { type: 'number', default: 0.68 },
    /** Clear air between two letters standing apart. */
    gap: { type: 'number', default: 0.3 },
    depth: { type: 'number', default: 0.085 },
    /** Metres from the entity up to the letters' feet: standing apart, and as the word. */
    hover: { type: 'number', default: 0.2 },
    rise: { type: 'number', default: 1.05 },
    /** The steps it plays in, counted from 1. */
    look: { type: 'int', default: 0 },
    join: { type: 'int', default: 0 },
    /** The second each letter has landed by in the look step, and the second each is lit again after the voice is done. */
    beats: { type: 'string', default: '1.05,1.5,1.95' },
    echo: { type: 'string', default: '3.3,4.0,4.7' },
    /** The join step: when the slide begins and how long it takes; when the word goes up and how long that takes. */
    slideAt: { type: 'number', default: 0.35 },
    slideFor: { type: 'number', default: 0.8 },
    riseAt: { type: 'number', default: 1.65 },
    riseFor: { type: 'number', default: 0.7 },
  },

  async init() {
    const d = this.data;
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    this.row = new THREE.Group();
    this.group.add(this.row);
    this.beats = numbers(d.beats);
    this.echo = numbers(d.echo);

    const { unitsPerEm, glyphs } = await loadOutlines();
    const chars = [...d.word];
    const colors = d.colors.split(',').map((c) => c.trim());
    const em = d.tall / TOP_LINE;
    const unit = em / unitsPerEm;
    for (const char of chars) {
      if (!glyphs[char]) { console.warn(`[wordjoin] no outline for "${char}"`); return; }
    }

    // Where each letter's middle is: standing apart, and set as type is.
    const widths = chars.map((c) => (glyphs[c].box[2] - glyphs[c].box[0]) * unit);
    const all = widths.reduce((sum, w) => sum + w, 0) + d.gap * (chars.length - 1);
    let left = -all / 2;
    const apart = widths.map((w) => { const mid = left + w / 2; left += w + d.gap; return mid; });
    let pen = 0, right = 0;
    const set = chars.map((c) => { const { advance, box } = glyphs[c]; const mid = pen + (box[0] + box[2]) / 2; right = pen + box[2]; pen += advance; return mid; });
    const centre = (glyphs[chars[0]].box[0] + right) / 2;
    const joined = set.map((mid) => (mid - centre) * unit);
    this.wordWide = (right - glyphs[chars[0]].box[0]) * unit;
    /** Where two letters meet along the top line. */
    this.seams = [];
    pen = 0;
    chars.forEach((c, i) => { pen += glyphs[c].advance; if (i < chars.length - 1) this.seams.push((pen - centre) * unit); });

    this.letters = chars.map((char, i) => {
      const glyph = glyphs[char];
      const geometry = new THREE.ExtrudeGeometry(shapesFor(glyph, unitsPerEm), {
        depth: d.depth / em, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.016, bevelSegments: 3, curveSegments: 14,
      });
      geometry.computeBoundingBox();
      const box = geometry.boundingBox;
      // Its middle (left to right) and the middle of its height are at the pivot, so it swells about its own heart.
      geometry.translate(-(glyph.box[0] + glyph.box[2]) / 2 / unitsPerEm, -TOP_LINE / 2, -(box.min.z + box.max.z) / 2);
      const color = colors[i % colors.length];
      const face = new THREE.MeshPhysicalMaterial({
        color, roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35,
        emissive: new THREE.Color(color), emissiveIntensity: 0,
      });
      const shade = new THREE.Color(color).multiplyScalar(0.6);
      const side = new THREE.MeshPhysicalMaterial({ color: shade, roughness: 0.45, metalness: 0, emissive: shade.clone(), emissiveIntensity: 0 });
      const mesh = new THREE.Mesh(geometry, [face, side]);
      mesh.scale.setScalar(em);
      mesh.userData.receiveShadow = false;
      const pivot = new THREE.Group();
      pivot.add(mesh);
      this.row.add(pivot);
      // Each a hair behind the one before: their top lines overlap where they meet, and two faces in one plane flicker.
      return { pivot, face, side, apart: apart[i], joined: joined[i], back: -i * 0.012 };
    });

    // A star at each place two letters meet, and a streak of light for the top line.
    this.stars = this.seams.map(() => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: star(), transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
      sprite.renderOrder = 6;
      sprite.visible = false;
      this.row.add(sprite);
      return sprite;
    });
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
    const joining = step === d.join;
    const mid = d.tall / 2;

    // The join: 0 apart, 1 together; and the rise: 0 on the stand, 1 hung up as the word.
    const met = d.slideAt + d.slideFor;
    const k = looking ? 0 : joining ? smooth((t - d.slideAt) / d.slideFor) : 1;
    const up = looking ? 0 : joining ? smooth((t - d.riseAt) / d.riseFor) : 1;
    const since = joining ? t - met : 99;
    // The click: the row squashes and springs as the letters meet.
    const spring = since > 0 && since < 0.45 ? Math.sin((since / 0.45) * Math.PI) * (1 - since / 0.45) : 0;
    const flash = bump(since / 0.5);

    this.letters.forEach((one, i) => {
      const { pivot, face, side } = one;
      let seen = true, drop = 0, size = 1, lit = 0, lift = 0;
      if (looking) {
        const land = this.beats[i] ?? this.beats[this.beats.length - 1] ?? 0;
        const a = (t - (land - 0.5)) / 0.5;
        seen = a > 0;
        drop = (1 - outBack(a)) * 0.85;
        size = 0.5 + 0.5 * out(a);
        const landed = bump((t - land + 0.1) / 0.75);
        const again = bump((t - (this.echo[i] ?? 99)) / 0.8);
        lit = Math.max(landed, again);
        size *= 1 + 0.07 * landed + 0.12 * again;
        lift = 0.05 * again;
      }
      // Standing apart each letter is a little alive; in the word they hold still, or the line would break at every join.
      const loose = 1 - k;
      const bob = loose * 0.022 * Math.sin(t * 1.5 + i * 1.3);
      pivot.visible = seen;
      pivot.position.set(lerp(one.apart, one.joined, k), mid + drop + bob + lift, one.back);
      pivot.rotation.y = loose * 0.09 * Math.sin(t * 0.85 + i * 1.9);
      pivot.scale.setScalar(size);
      face.emissiveIntensity = 0.34 * lit + 0.3 * flash;
      side.emissiveIntensity = 0.12 * lit + 0.1 * flash;
    });

    const scale = lerp(1, d.small, up);
    this.row.position.y = lerp(d.hover, d.rise, up) + up * 0.012 * Math.sin(t * 1.3);
    this.row.scale.set(scale * (1 + 0.05 * spring), scale * (1 - 0.1 * spring), scale);

    // Stars where the letters met, growing and going out; and the streak running the length of the top line.
    this.stars.forEach((sprite, i) => {
      const a = (since - i * 0.06) / 0.7;
      sprite.visible = a > 0 && a < 1;
      if (!sprite.visible) return;
      const grow = out(a * 1.6);
      sprite.position.set(this.seams[i], d.tall + 0.02, d.depth / 2 + 0.06);
      sprite.scale.setScalar(d.tall * (0.25 + 0.5 * grow));
      sprite.material.opacity = a < 0.6 ? 1 : 1 - (a - 0.6) / 0.4;
      sprite.material.rotation = a * 1.2;
    });
    const run = (since - 0.05) / 0.6;
    this.shine.visible = run > 0 && run < 1;
    if (this.shine.visible) {
      this.shine.position.set(lerp(-this.wordWide / 2, this.wordWide / 2, smooth(run)), d.tall - 0.035, d.depth / 2 + 0.03);
      this.shine.scale.set(d.tall * 1.1, d.tall * 0.3, 1);
      this.shine.material.opacity = 0.95 * bump(run);
    }
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------- tiles */

/** How wide a tile's bit of line is, in tiles. */
const LINE = 1.3;

AFRAME.registerComponent('jointiles', {
  schema: {
    colors: { type: 'string', default: '#e5383b,#2667d9,#1f9d4d' },
    /** How wide and tall one tile is, and the air between two before they join. */
    size: { type: 'number', default: 0.42 },
    gap: { type: 'number', default: 0.32 },
    step: { type: 'int', default: 1 },
    beats: { type: 'string', default: '2.2,2.65,3.1' },
    joinAt: { type: 'number', default: 4.3 },
  },

  init() {
    const d = this.data;
    const s = d.size;
    this.group = new THREE.Group();
    this.beats = numbers(d.beats);
    const colors = d.colors.split(',').map((c) => c.trim());
    const rounded = roundedShape;
    const solid = (shape, depth) => {
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 10 });
      g.translate(0, 0, -depth / 2);
      return g;
    };
    const pitch = s + d.gap;
    this.tiles = colors.slice(0, 3).map((color, i) => {
      const pivot = new THREE.Group();
      const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.3, emissive: new THREE.Color(color), emissiveIntensity: 0 });
      const tile = new THREE.Mesh(solid(rounded(s, s, s * 0.22), 0.07), paint);
      // Its own bit of top line, wider than it is, as a letter's is: joined, the three bits are one line and the tiles under it still stand apart.
      const bar = new THREE.Mesh(solid(rounded(s * LINE, s * 0.1, s * 0.03), 0.07), paint);
      bar.position.y = s * 0.69;
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(s * 0.12, s * 0.2, 0.06), paint);
      stalk.position.y = s * 0.57;
      for (const mesh of [tile, bar, stalk]) mesh.userData.receiveShadow = false;
      pivot.add(tile, bar, stalk);
      this.group.add(pivot);
      return { pivot, paint, apart: (i - 1) * pitch, joined: (i - 1) * s * LINE };
    });
    this.stars = [-LINE / 2, LINE / 2].map((x) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: star(), transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
      sprite.position.set(x * s, s * 1.19, 0.12);
      sprite.renderOrder = 6;
      this.group.add(sprite);
      return sprite;
    });
    this.el.setObject3D('mesh', this.group);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const d = this.data;
    const here = stepNumber() === d.step;
    const t = here ? stepSeconds() : 99;
    const k = smooth((t - d.joinAt) / 0.8);
    const since = t - (d.joinAt + 0.8);
    const spring = since > 0 && since < 0.45 ? Math.sin((since / 0.45) * Math.PI) * (1 - since / 0.45) : 0;
    this.tiles.forEach((one, i) => {
      const land = this.beats[i] ?? 0;
      const a = (t - (land - 0.45)) / 0.45;
      one.pivot.visible = a > 0;
      const lit = bump((t - land + 0.1) / 0.7);
      one.pivot.position.set(lerp(one.apart, one.joined, k), d.size / 2 + (1 - outBack(a)) * 0.7 + (1 - k) * 0.02 * Math.sin(t * 1.5 + i * 1.3), -i * 0.008);
      one.pivot.scale.setScalar((0.5 + 0.5 * out(a)) * (1 + 0.08 * lit));
      one.paint.emissiveIntensity = 0.3 * lit + 0.25 * bump(since / 0.5);
    });
    this.group.scale.set(1 + 0.05 * spring, 1 - 0.1 * spring, 1);
    this.stars.forEach((sprite, i) => {
      const a = (since - i * 0.06) / 0.7;
      sprite.visible = a > 0 && a < 1;
      if (!sprite.visible) return;
      sprite.scale.setScalar(d.size * (0.3 + 0.55 * out(a * 1.6)));
      sprite.material.opacity = a < 0.6 ? 1 : 1 - (a - 0.6) / 0.4;
      sprite.material.rotation = a * 1.2;
    });
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

/* -------------------------------------------------------------------- pond */

/** One lotus petal for a length of 1, standing up from its foot at the origin, its hollow towards +z. */
function petalGeometry(wide) {
  const rows = 12, cols = 6;
  const positions = [], colours = [], index = [];
  const foot = new THREE.Color('#fff3f8'), heart = new THREE.Color('#f78fc0'), tip = new THREE.Color('#e0408f');
  const tint = new THREE.Color();
  for (let r = 0; r <= rows; r += 1) {
    const u = r / rows;
    const w = u < 0.55 ? 0.3 + 0.7 * Math.sin((u / 0.55) * HALF) : Math.pow(Math.cos(((u - 0.55) / 0.45) * HALF), 0.75);
    for (let c = 0; c <= cols; c += 1) {
      const v = (c / cols) * 2 - 1;
      // Hollowed like a spoon, and leaning back a little at the tip.
      positions.push(v * wide * w, u, -0.16 * (1 - v * v) * w - 0.1 * u * u);
      if (u < 0.5) tint.copy(foot).lerp(heart, u / 0.5); else tint.copy(heart).lerp(tip, (u - 0.5) / 0.5);
      colours.push(tint.r, tint.g, tint.b);
    }
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const a = r * (cols + 1) + c, b = a + cols + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

AFRAME.registerComponent('lotuspond', {
  schema: {
    /** Half the pond's width and half its depth, in metres. */
    wide: { type: 'number', default: 1.1 },
    deep: { type: 'number', default: 0.68 },
    water: { type: 'color', default: '#2f9be0' },
    rim: { type: 'color', default: '#fff4d8' },
    /** Lily pads as "x z radius turn", parted by commas. */
    pads: { type: 'string', default: '-0.72 0.2 0.2 40, 0.7 -0.22 0.17 200, 0.5 0.34 0.13 120' },
    /** A lotus in the middle: how long its longest petals are (0 for none), and the step and second it begins to open. */
    lotus: { type: 'number', default: 0 },
    step: { type: 'int', default: 0 },
    openAt: { type: 'number', default: 3 },
    /** Where the rings on the water spread from: "x z". */
    ripple: { type: 'string', default: '0 0' },
  },

  init() {
    const d = this.data;
    this.group = new THREE.Group();
    const parts = [];
    // The stone lip of the pond, and the water inside it.
    parts.push({ geometry: new THREE.TorusGeometry(1, 0.045, 10, 72), matrix: place(0, 0.02, 0, { rx: HALF, sx: d.wide, sy: d.deep, sz: 1 }), color: d.rim, shade: [0.92, 1.04] });
    const stone = new THREE.Mesh(mergeParts(parts), flatMaterial());
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 0.03, 72),
      new THREE.MeshStandardMaterial({ color: d.water, roughness: 0.55, metalness: 0 }),
    );
    water.scale.set(d.wide, 1, d.deep);
    water.position.y = 0.02;
    water.userData.castShadow = false;
    // A paler shallow round the edge, so the water has a depth to it.
    const shallow = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 72), new THREE.MeshBasicMaterial({ color: '#bfe9fb', transparent: true, opacity: 0.4, depthWrite: false }));
    shallow.rotation.x = -HALF;
    shallow.scale.set(d.wide, d.deep, 1);
    shallow.position.y = 0.037;
    shallow.userData.castShadow = false;
    shallow.userData.receiveShadow = false;
    this.group.add(stone, water, shallow);

    // Rings going out over the water, one after another.
    const [rx, rz] = numbers(d.ripple.replace(/\s+/g, ','));
    this.rings = [0, 1, 2].map(() => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
      ring.rotation.x = -HALF;
      ring.position.set(rx || 0, 0.04, rz || 0);
      ring.userData.castShadow = false;
      ring.userData.receiveShadow = false;
      ring.renderOrder = 2;
      this.group.add(ring);
      return ring;
    });

    // Lily pads: round leaves with a slit, lying on the water.
    const leaves = [];
    for (const pad of d.pads.split(',').map((p) => p.trim()).filter(Boolean)) {
      const [x, z, radius, turn] = pad.split(/\s+/).map(Number);
      leaves.push({ geometry: new THREE.CylinderGeometry(radius, radius, 0.012, 28, 1, false, 0.3, TAU - 0.6), matrix: place(x, 0.046, z, { ry: (turn * Math.PI) / 180 }), color: leaves.length % 2 ? '#3f9f4a' : '#58b85a', shade: [0.95, 1.05] });
    }
    if (leaves.length) this.group.add(new THREE.Mesh(mergeParts(leaves), flatMaterial()));

    if (d.lotus > 0) this.flower();
    this.el.setObject3D('mesh', this.group);
    this.age = 0;
  },

  /** The lotus: three rings of petals, each petal on a hinge at its foot, round a yellow heart. */
  flower() {
    const L = this.data.lotus;
    this.bloom = new THREE.Group();
    // Held over the water on its stalk, as a lotus is (a water lily lies on it).
    const stalk = L * 0.2;
    this.bloom.position.y = 0.04 + stalk;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * L, 0.045 * L, stalk + 0.02, 10), new THREE.MeshStandardMaterial({ color: '#4c9a3a', roughness: 0.7 }));
    stem.position.y = 0.03 + stalk / 2;
    this.group.add(stem);
    // Leaning a little towards the child, so the open flower shows its heart.
    this.bloom.rotation.x = 0.2;
    const stuff = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55 });
    const rings = [
      { count: 9, long: 1, wide: 0.3, shut: 0.16, open: 1.08, turn: 0 },
      { count: 8, long: 0.88, wide: 0.28, shut: 0.1, open: 0.68, turn: 0.4 },
      { count: 6, long: 0.74, wide: 0.26, shut: 0.04, open: 0.3, turn: 0.2 },
    ];
    this.petals = [];
    rings.forEach((ring, n) => {
      const geometry = petalGeometry(ring.wide);
      for (let i = 0; i < ring.count; i += 1) {
        const spoke = new THREE.Group();
        spoke.rotation.y = ring.turn + (i / ring.count) * TAU;
        const hinge = new THREE.Group();
        hinge.position.z = 0.05 * L * (3 - n) * 0.5;
        const petal = new THREE.Mesh(geometry, stuff);
        petal.scale.setScalar(L * ring.long);
        // Its hollow faces the middle of the flower.
        petal.rotation.y = Math.PI;
        hinge.add(petal);
        spoke.add(hinge);
        this.bloom.add(spoke);
        this.petals.push({ hinge, ring, n });
      }
    });
    const heart = [];
    heart.push({ geometry: new THREE.CylinderGeometry(0.16 * L, 0.11 * L, 0.2 * L, 20), matrix: place(0, 0.1 * L, 0), color: '#f6c531', shade: [0.85, 1.05] });
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * TAU;
      heart.push({ geometry: new THREE.CylinderGeometry(0.012 * L, 0.012 * L, 0.2 * L, 5), matrix: place(Math.cos(a) * 0.2 * L, 0.14 * L, Math.sin(a) * 0.2 * L, { rz: -Math.cos(a) * 0.3, rx: Math.sin(a) * 0.3 }), color: '#ffdf5e' });
    }
    this.bloom.add(new THREE.Mesh(mergeParts(heart), flatMaterial()));
    this.group.add(this.bloom);
  },

  tick(_, dt) {
    if (!this.el.object3D.visible) return;
    this.age += dt / 1000;
    const d = this.data;
    const t = stepSeconds();
    this.rings.forEach((ring, i) => {
      const a = ((t * 0.32 + i / 3) % 1 + 1) % 1;
      const reach = 0.25 + 0.72 * a;
      ring.scale.set(d.wide * reach, d.deep * reach, 1);
      ring.material.opacity = 0.5 * Math.sin(a * Math.PI);
    });
    if (!this.petals) return;
    // Shut as a bud until its moment, then the outer petals first.
    const here = stepNumber() === d.step;
    this.petals.forEach(({ hinge, ring, n }) => {
      const k = here ? smooth((t - d.openAt - n * 0.35) / 1.5) : 1;
      hinge.rotation.x = lerp(ring.shut, ring.open, k) + 0.02 * Math.sin(t * 1.1 + n);
    });
    this.bloom.rotation.z = 0.03 * Math.sin(t * 0.9);
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

/* -------------------------------------------------------------------- salt */

AFRAME.registerComponent('saltplate', {
  schema: {
    /** The plate's radius, and how tall the heap is when it is all there. */
    radius: { type: 'number', default: 0.46 },
    heap: { type: 'number', default: 0.26 },
    plate: { type: 'color', default: '#3f8fd8' },
    /** Where the grains leave the shaker, from the middle of the plate: "x y z". */
    from: { type: 'string', default: '0.2 0.62 0' },
    step: { type: 'int', default: 0 },
    /** The second the salt begins to fall, and how long the heap takes to grow. */
    pourAt: { type: 'number', default: 3 },
    pourFor: { type: 'number', default: 3.2 },
  },

  init() {
    const d = this.data;
    const R = d.radius;
    this.group = new THREE.Group();
    // A shallow dish, blue with a white rim, turned on a lathe.
    const dish = [[0, 0], [R * 0.62, 0], [R * 0.9, 0.045], [R, 0.085], [R * 0.97, 0.1], [R * 0.86, 0.06], [R * 0.6, 0.028], [0, 0.028]].map(([x, y]) => new THREE.Vector2(x, y));
    const parts = [
      { geometry: new THREE.LatheGeometry(dish, 56), color: d.plate, shade: [0.9, 1.05] },
      { geometry: new THREE.TorusGeometry(R * 0.985, 0.014, 8, 56), matrix: place(0, 0.094, 0, { rx: HALF }), color: '#ffffff' },
    ];
    this.group.add(new THREE.Mesh(mergeParts(parts), flatMaterial()));

    // The heap: a soft white hill.
    const hill = [];
    for (let i = 0; i <= 12; i += 1) {
      const u = i / 12;
      hill.push(new THREE.Vector2(R * 0.62 * (1 - u * u * 0.15) * Math.cos(u * HALF) + 0.002, d.heap * Math.sin(u * HALF)));
    }
    this.hill = new THREE.Mesh(new THREE.LatheGeometry(hill, 40), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, emissive: '#dfe9f5', emissiveIntensity: 0.25 }));
    this.hill.position.y = 0.03;
    this.group.add(this.hill);

    // The grains in the air: each falls from the shaker to the heap, over and over, a little apart from the rest.
    const [fx, fy, fz] = numbers(d.from.replace(/\s+/g, ','));
    this.from = new THREE.Vector3(fx, fy, fz);
    const count = 72;
    this.grains = new THREE.InstancedMesh(new THREE.SphereGeometry(0.016, 6, 5), new THREE.MeshStandardMaterial({ color: '#f1f5fa', roughness: 0.7, emissive: '#aebfd4', emissiveIntensity: 0.25 }), count);
    this.grains.userData.castShadow = false;
    this.grains.userData.receiveShadow = false;
    this.grains.frustumCulled = false;
    this.seeds = Array.from({ length: count }, (_, i) => {
      const n = Math.sin(i * 12.9898) * 43758.5453, m = Math.sin(i * 78.233) * 12543.123;
      return { phase: n - Math.floor(n), spread: (m - Math.floor(m)) * TAU, far: 0.02 + 0.09 * ((i * 0.618) % 1) };
    });
    this.group.add(this.grains);
    this.matrix = new THREE.Matrix4();
    this.el.setObject3D('mesh', this.group);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const d = this.data;
    const here = stepNumber() === d.step;
    const t = stepSeconds();
    const grown = here ? clamp01((t - d.pourAt - 0.35) / d.pourFor) : 1;
    const size = 0.12 + 0.88 * out(grown);
    this.hill.scale.set(0.35 + 0.65 * size, size, 0.35 + 0.65 * size);
    const pouring = !here || t > d.pourAt;
    const top = 0.03 + d.heap * size;
    this.seeds.forEach((seed, i) => {
      const a = ((t * 1.25 + seed.phase) % 1 + 1) % 1;
      // Falling faster as it goes, and drifting out from the shaker's mouth.
      const fall = a * a;
      const x = this.from.x * (1 - fall) + Math.cos(seed.spread) * seed.far * a;
      const z = this.from.z * (1 - fall) + Math.sin(seed.spread) * seed.far * a;
      const y = lerp(this.from.y, top * 0.8, fall);
      const s = pouring ? 1 : 0.0001;
      this.matrix.makeScale(s, s, s).setPosition(x, y, z);
      this.grains.setMatrixAt(i, this.matrix);
    });
    this.grains.instanceMatrix.needsUpdate = true;
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------- honey */

AFRAME.registerComponent('honeypot', {
  schema: {
    /** How tall the pot is, in metres. */
    tall: { type: 'number', default: 0.56 },
    clay: { type: 'color', default: '#b9652f' },
    band: { type: 'color', default: '#8c4720' },
    honey: { type: 'color', default: '#ffb300' },
    bees: { type: 'int', default: 2 },
  },

  init() {
    const d = this.data;
    const k = d.tall / 0.66;
    this.group = new THREE.Group();
    const inner = new THREE.Group();
    inner.scale.setScalar(k);
    this.group.add(inner);

    // The pot: round in the belly, a collar at the neck.
    const outline = [[0, 0], [0.19, 0], [0.3, 0.05], [0.365, 0.17], [0.38, 0.3], [0.35, 0.43], [0.285, 0.53], [0.25, 0.575], [0.3, 0.6], [0.31, 0.64], [0.27, 0.66], [0.22, 0.655], [0.2, 0.6], [0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y));
    const parts = [
      { geometry: new THREE.LatheGeometry(outline, 48), color: d.clay, shade: [0.82, 1.06] },
      { geometry: new THREE.TorusGeometry(0.378, 0.02, 8, 48), matrix: place(0, 0.3, 0, { rx: HALF }), color: d.band },
      { geometry: new THREE.TorusGeometry(0.262, 0.016, 8, 48), matrix: place(0, 0.555, 0, { rx: HALF }), color: d.band },
    ];
    inner.add(new THREE.Mesh(mergeParts(parts), flatMaterial()));

    // The honey: full to the brim and running over in three slow runs down the side.
    this.gold = new THREE.MeshPhysicalMaterial({ color: d.honey, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, emissive: new THREE.Color('#e08a00'), emissiveIntensity: 0.45 });
    const pool = new THREE.Mesh(new THREE.SphereGeometry(0.235, 28, 12, 0, TAU, 0, HALF), this.gold);
    pool.scale.y = 0.46;
    pool.position.y = 0.63;
    inner.add(pool);
    this.runs = [[-0.55, 0.36], [0.3, 0.22], [1.2, 0.3]].map(([turn, long]) => {
      const spoke = new THREE.Group();
      spoke.rotation.y = turn;
      const run = new THREE.Group();
      run.position.set(0, 0.645, 0.3);
      const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 1, 12), this.gold);
      thread.position.y = -0.5;
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.066, 14, 10), this.gold);
      const strand = new THREE.Group();
      strand.add(thread);
      run.add(strand, drop);
      spoke.add(run);
      inner.add(spoke);
      return { strand, drop, long };
    });

    // The dipper, lifted out on a thread of honey.
    this.dipper = new THREE.Group();
    const wood = [{ geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.3, 8), matrix: place(0, 0.26, 0), color: '#b9813f' }];
    const head = new THREE.Group();
    for (let i = 0; i < 4; i += 1) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05 - Math.abs(i - 1.5) * 0.009, 0.019, 8, 20), this.gold);
      ring.rotation.x = HALF;
      ring.position.y = 0.02 + i * 0.036;
      head.add(ring);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), this.gold);
    core.scale.y = 1.5;
    core.position.y = 0.075;
    head.add(core);
    this.dipper.add(new THREE.Mesh(mergeParts(wood), flatMaterial()), head);
    this.dipper.rotation.z = -1.3;
    this.thread = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 1, 8), this.gold);
    inner.add(this.dipper, this.thread);

    // The bees: fat, striped, with big eyes, and wings that beat.
    this.wingStuff = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#bfe6ff', emissiveIntensity: 0.35, transparent: true, opacity: 0.8, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false });
    this.bees = Array.from({ length: d.bees }, (_, n) => {
      const bee = this.bee(0.28);
      inner.add(bee.root);
      return { ...bee, n };
    });
    this.el.setObject3D('mesh', this.group);
  },

  /** One bee, `size` metres long, looking along +z. */
  bee(size) {
    const s = size / 1.04;
    const yellow = '#ffc91f', brown = '#4a2c14';
    const parts = [];
    const bands = [0, 0.24, 0.39, 0.56, 0.71, 0.87, 1];
    bands.slice(0, -1).forEach((from, i) => {
      const ring = new THREE.SphereGeometry(1, 24, 6, 0, TAU, from * Math.PI, (bands[i + 1] - from) * Math.PI);
      ring.rotateX(HALF);
      ring.scale(0.3, 0.3, 0.42);
      parts.push({ geometry: ring, matrix: place(0, 0, -0.1), color: i % 2 ? brown : yellow });
    });
    parts.push({ geometry: new THREE.SphereGeometry(0.215, 20, 14), matrix: place(0, 0.03, 0.31), color: yellow, shade: [0.94, 1.04] });
    for (const side of [-1, 1]) {
      parts.push({ geometry: new THREE.SphereGeometry(0.082, 14, 10), matrix: place(side * 0.1, 0.085, 0.47), color: '#ffffff' });
      parts.push({ geometry: new THREE.SphereGeometry(0.046, 12, 8), matrix: place(side * 0.105, 0.08, 0.525), color: '#1d1410' });
    }
    parts.push({ geometry: new THREE.ConeGeometry(0.05, 0.14, 10), matrix: place(0, 0, -0.56, { rx: -HALF }), color: brown });
    const root = new THREE.Group();
    const body = new THREE.Group();
    body.scale.setScalar(s);
    body.add(new THREE.Mesh(mergeParts(parts), flatMaterial()));
    const blade = new THREE.SphereGeometry(1, 14, 8);
    blade.scale(0.24, 0.022, 0.15);
    blade.translate(0.24, 0, 0);
    const wings = [-1, 1].map((side) => {
      const hinge = new THREE.Group();
      hinge.position.set(side * 0.08, 0.25, -0.08);
      const wing = new THREE.Mesh(blade, this.wingStuff);
      wing.rotation.y = side < 0 ? Math.PI - 0.5 : 0.5;
      wing.renderOrder = 3;
      wing.userData.castShadow = false;
      hinge.add(wing);
      body.add(hinge);
      return { hinge, side };
    });
    root.add(body);
    return { root, wings };
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const t = stepSeconds();
    // The runs of honey creep down and gather back, never quite the same length twice running.
    this.runs.forEach(({ strand, drop, long }, i) => {
      const reach = long * (0.72 + 0.28 * Math.sin(t * 0.7 + i * 2.1));
      strand.scale.y = reach;
      drop.position.y = -reach;
    });
    // The dipper rides up and down over the pot, and the thread of honey keeps hold of it.
    const lift = 0.735 + 0.025 * Math.sin(t * 1.25);
    this.dipper.position.set(0.02, lift, 0.02);
    const foot = 0.66;
    this.thread.scale.y = Math.max(0.02, lift - foot + 0.02);
    this.thread.position.set(0.02, (lift + foot) / 2 + 0.01, 0.02);
    // The bees go round the pot's belly, one higher and one lower, nose first: never up over it, where the word is.
    this.bees.forEach(({ root, wings, n }) => {
      const way = n % 2 ? -1 : 1;
      const a = way * (t * 1.15) + n * 2.4;
      const far = 0.62 + 0.05 * Math.sin(t * 1.7 + n);
      root.position.set(Math.cos(a) * far, 0.3 + n * 0.24 + 0.04 * Math.sin(t * 2.3 + n * 1.7), Math.sin(a) * far * 0.8);
      root.rotation.y = -a + (way > 0 ? 0 : Math.PI);
      const beat = 0.55 + 0.4 * Math.sin(t * 46 + n);
      for (const { hinge, side } of wings) hinge.rotation.z = side * beat;
    });
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});
