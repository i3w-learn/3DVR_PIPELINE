/**
 * The page of the "A and An" lesson (tools/build/aan.js, on
 * app/stages/aanmanch.json), and the words on it. The eight things the words
 * are said of are app/src/builders/aanthings.js.
 *
 *   aanstand   the stage: a low oval stand close to the child, and a pale
 *              round of light on the page behind it
 *   aantier    a second, smaller tier at the back of the stand, for the two
 *              steps on which all eight things stand together: four in front
 *              and four behind and above them
 *   aantag     the little word itself, "a" or "an", on a tag such as is tied
 *              to a parcel: white letters on a blue card for "a", on an
 *              orange one for "an". It flies in when the voice says it.
 *   aanlabel   a thing's two words, over the thing: the tag, and the thing's
 *              name beside it in solid letters ("an" "apple"). The tag flies
 *              in as the thing is named. When the voice says what the name
 *              begins with, its first letter lights, grows and takes its
 *              colour: orange for a, e, i, o, u, blue for any other. When the
 *              voice says "so we say AN", the tag and that letter beat
 *              together, in the one colour: that is the whole rule.
 *   aanrule    the rule, once: a e i o u come up pale and each wakes, big and
 *              orange, as it is named; the "an" tag flies in over them. Then
 *              they draw aside, a few other letters come up blue, and the "a"
 *              tag flies in over those.
 *   aanroll    for the last step: a tag, and beside it the name of each of
 *              its four things in turn, as the voice goes through them.
 *
 * The four voices say the same things at different seconds, so every moment
 * here is given once for each language, and the language being spoken (the
 * folder of the clip that is playing) chooses. Every frame is a sum of the
 * second of the step (lesson-seconds.js): Pause holds it, and a step gone
 * back to plays again from its beginning.
 *
 * The letters are the solid ones of lib/fonts/letters-3d.json (`loadOutlines`
 * in letter3d.js), in small letters, as a child reads them in a book.
 */

import { forLanguage } from './aanthings.js';
import { loadOutlines } from './letter3d.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const out = (k) => 1 - Math.pow(1 - clamp01(k), 3);
const outBack = (k) => { const c = clamp01(k) - 1; return 1 + c * c * (2.6 * c + 1.6); };
const bump = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI));

/** The letter font's own measures, in em: how tall a capital is, a small letter, a tall small letter, and how far a tail hangs. */
const FONT = { cap: 0.717, x: 0.546, up: 0.76, down: 0.24 };
/** A little air between two letters: solid letters set as type is touch at their rounded edges. */
const TRACK = 0.035;
const SPACE = 0.3;

function dispose(root) {
  root?.traverse?.((part) => {
    part.geometry?.dispose?.();
    for (const material of [].concat(part.material ?? [])) material.dispose?.();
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

/** The two things a solid shape is made of: its face, and its sides, which are the same colour in shade. */
function solidStuff(color, card = false) {
  // A letter has a little shine, as a painted toy has. A card has none: the sky's shine on so wide a flat face washes its colour out.
  const face = card
    ? new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, envMapIntensity: 0.25, emissive: new THREE.Color(color), emissiveIntensity: 0 })
    : new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35, emissive: new THREE.Color(color), emissiveIntensity: 0 });
  const shade = new THREE.Color(color).multiplyScalar(0.6);
  const side = new THREE.MeshStandardMaterial({ color: shade, roughness: 0.6, metalness: 0, envMapIntensity: 0.4, emissive: shade.clone(), emissiveIntensity: 0 });
  return { face, side };
}
/** Paint a solid shape another colour, and light it from inside by `lit` (0–1). */
function paint(one, color, lit = 0) {
  one.face.color.copy(color);
  one.face.emissive.copy(color);
  one.side.color.copy(color).multiplyScalar(0.6);
  one.side.emissive.copy(one.side.color);
  one.face.emissiveIntensity = 0.5 * lit;
  one.side.emissiveIntensity = 0.2 * lit;
}

/**
 * One solid letter, `em` metres to the em. It turns and swells about its own
 * heart: `pivot` is at the middle of its width and half-way up a small
 * letter. `mid` is how far that is from where the pen stood, in metres.
 */
function solidLetter(glyph, unitsPerEm, em, depth, color) {
  const geometry = new THREE.ExtrudeGeometry(shapesFor(glyph, unitsPerEm), {
    depth: depth / em, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.014, bevelSegments: 3, curveSegments: 14,
  });
  const mid = (glyph.box[0] + glyph.box[2]) / 2 / unitsPerEm;
  geometry.translate(-mid, -FONT.x / 2, 0);
  const { face, side } = solidStuff(color);
  const mesh = new THREE.Mesh(geometry, [face, side]);
  mesh.scale.setScalar(em);
  // Words hang in the air over the thing they name: their shadows would only fall across it.
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  const pivot = new THREE.Group();
  pivot.add(mesh);
  return { pivot, face, side, mid: mid * em, wide: ((glyph.box[2] - glyph.box[0]) / unitsPerEm) * em };
}

/**
 * A word of solid letters, set as type is, its first letter's pen at the
 * group's own place and the line it stands on at y = 0. `gap`, if given, is
 * clear air between one letter and the next in place of the type's own
 * spacing: for letters shown as letters, not as a word.
 */
function setWord(font, text, em, depth, color, gap = null) {
  const group = new THREE.Group();
  const letters = [];
  let pen = 0;
  for (const char of text) {
    if (char === ' ') { pen += SPACE * em; continue; }
    const glyph = font.glyphs[char];
    if (!glyph) { console.warn(`[aanplay] no outline for "${char}"`); continue; }
    const one = solidLetter(glyph, font.unitsPerEm, em, depth, color);
    const x = gap === null ? pen + one.mid : pen + one.wide / 2;
    one.pivot.position.set(x, (FONT.x / 2) * em, 0);
    one.x = x;
    one.y = (FONT.x / 2) * em;
    group.add(one.pivot);
    letters.push(one);
    pen += gap === null ? (glyph.advance / font.unitsPerEm + TRACK) * em : one.wide + gap;
  }
  const wide = pen - (gap === null ? TRACK * em : gap);
  return { group, letters, wide };
}

/**
 * The tag: a card with its two left corners cut off and a hole punched there
 * for the string, the little word on it in white. `pivot` is at the middle of
 * the card; the line the word stands on is `base` metres under that.
 */
function setTag(font, article, em, color) {
  const word = setWord(font, article, em, 0.05 * em, '#ffffff');
  const padLeft = 0.46 * em, padRight = 0.3 * em;
  const wide = padLeft + word.wide + padRight;
  const low = -0.25 * em, high = 0.8 * em, cut = 0.27 * em, r = 0.09 * em;
  const shape = new THREE.Shape();
  shape.moveTo(cut, low);
  shape.lineTo(wide - r, low);
  shape.quadraticCurveTo(wide, low, wide, low + r);
  shape.lineTo(wide, high - r);
  shape.quadraticCurveTo(wide, high, wide - r, high);
  shape.lineTo(cut, high);
  shape.lineTo(0, high - cut);
  shape.lineTo(0, low + cut);
  shape.closePath();
  const hole = new THREE.Path();
  const holeAt = [0.2 * em, (low + high) / 2];
  hole.absarc(holeAt[0], holeAt[1], 0.062 * em, 0, TAU, true);
  shape.holes.push(hole);
  const thick = 0.075 * em;
  const { face, side } = solidStuff(color, true);
  const card = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: 0.012 * em, bevelSize: 0.012 * em, bevelSegments: 2, curveSegments: 14 }),
    [face, side],
  );
  card.userData.castShadow = false;
  card.userData.receiveShadow = false;
  // The string: a loop of pale cord through the hole.
  const cord = new THREE.Mesh(
    new THREE.TorusGeometry(0.11 * em, 0.016 * em, 8, 24),
    new THREE.MeshStandardMaterial({ color: '#fff3d6', roughness: 0.8, metalness: 0 }),
  );
  cord.position.set(holeAt[0] - 0.085 * em, holeAt[1] + 0.07 * em, thick / 2);
  cord.rotation.set(0.5, 0.9, 0);
  cord.userData.castShadow = false;
  word.group.position.set(padLeft, 0, thick + 0.012 * em);

  const inner = new THREE.Group();
  inner.add(card, cord, word.group);
  const base = (low + high) / 2;
  inner.position.set(-wide / 2, -base, 0);
  const pivot = new THREE.Group();
  pivot.add(inner);
  return { pivot, wide, tall: high - low, base, face, side, color: new THREE.Color(color) };
}

/**
 * A tag on its way in: how far from its place it still is and how it is
 * tipped, `k` of the way through its flight (0–1). It comes from `from` (-1
 * the child's left, 1 their right), swooping down, and flutters as it comes.
 */
function flight(k, from) {
  const c = clamp01(k);
  return {
    x: from * 2.7 * (1 - out(c)),
    y: 0.95 * (1 - c) * (1 - c) + 0.16 * Math.sin(c * TAU) * (1 - c),
    roll: -from * 0.55 * (1 - smooth(c)) + 0.2 * Math.sin(c * 17) * (1 - c),
    size: 0.72 + 0.28 * out(c),
  };
}
/** How long a tag's flight takes, in seconds, and the little spring it lands with. */
const FLIGHT = 0.75;
const landing = (since) => 1 + 0.14 * bump(since / 0.32);

/** Set a tag where it is at second `t`, having set off for `home` at second `leaves`; `beat` (0–1) swells and lights it. */
function poseTag(tag, t, leaves, from, home, size, beat) {
  const k = (t - leaves) / FLIGHT;
  tag.pivot.visible = k > 0;
  if (k <= 0) return;
  const f = flight(k, from);
  tag.pivot.position.set(home[0] + f.x, home[1] + f.y, home[2] ?? 0);
  tag.pivot.rotation.z = f.roll + 0.025 * Math.sin(t * 1.3 + from);
  tag.pivot.scale.setScalar(size * f.size * landing(t - leaves - FLIGHT) * (1 + 0.2 * beat));
  tag.face.emissiveIntensity = 0.3 * beat;
  tag.side.emissiveIntensity = 0.15 * beat;
}

/* ------------------------------------------------------------------- stage */

/** A low oval drum with a rounded shoulder: `top` on top, `side` round it, a deeper `foot`. */
function drum(wide, deep, high, top, side, foot) {
  const lip = 0.05;
  const profile = [
    [0, high], [1 - lip * 1.4, high], [1 - lip * 0.6, high - 0.008], [1 - lip * 0.15, high - 0.03], [1, high - 0.07],
    [1.006, high * 0.45], [1.012, 0],
  ].map(([r, y]) => new THREE.Vector2(r, Math.max(0, y))).reverse();
  const shape = new THREE.LatheGeometry(profile, 96);
  const colours = [new THREE.Color(top), new THREE.Color(side), new THREE.Color(foot)];
  const spot = shape.attributes.position;
  const paintOn = new Float32Array(spot.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < spot.count; i += 1) {
    const y = spot.getY(i);
    if (y >= high - 0.009) c.copy(colours[0]);
    else c.copy(colours[2]).lerp(colours[1], clamp01(y / Math.max(0.01, high - 0.07)));
    paintOn.set([c.r, c.g, c.b], i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(paintOn, 3));
  shape.scale(wide, 1, deep);
  shape.computeVertexNormals();
  return new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }));
}

AFRAME.registerComponent('aanstand', {
  schema: {
    /** Half its width and half its depth, and how high its top is, in metres. */
    wide: { type: 'number', default: 1.8 },
    deep: { type: 'number', default: 0.72 },
    high: { type: 'number', default: 0.42 },
    top: { type: 'color', default: '#ffeccb' },
    side: { type: 'color', default: '#5cbfa5' },
    foot: { type: 'color', default: '#3f9f88' },
    /** The round of light on the page behind: its radius (0: none), where its middle is from the stand's, and its colour. */
    glow: { type: 'number', default: 0 },
    glowAt: { type: 'vec3', default: { x: 0, y: 1.5, z: -3.2 } },
    glowColor: { type: 'color', default: '#f4fff8' },
  },

  init() {
    const d = this.data;
    const group = new THREE.Group();
    group.add(drum(d.wide, d.deep, d.high, d.top, d.side, d.foot));
    if (d.glow > 0) {
      // Part of the page, not a thing in the room: flat, unlit, and far enough back that nothing is ever behind it.
      const disc = new THREE.Mesh(new THREE.CircleGeometry(d.glow, 96), new THREE.MeshBasicMaterial({ color: d.glowColor, fog: false, toneMapped: false }));
      disc.position.set(d.glowAt.x, d.glowAt.y, d.glowAt.z);
      disc.userData.castShadow = false;
      disc.userData.receiveShadow = false;
      disc.renderOrder = -5;
      group.add(disc);
    }
    this.el.setObject3D('mesh', group);
  },

  highlightAnchor() { return { radius: this.data.wide, thickness: 0.04, opacity: 0 }; },
  remove() { dispose(this.el.getObject3D('mesh')); this.el.removeObject3D('mesh'); },
});

AFRAME.registerComponent('aantier', {
  schema: {
    wide: { type: 'number', default: 1.6 },
    deep: { type: 'number', default: 0.34 },
    high: { type: 'number', default: 0.45 },
    top: { type: 'color', default: '#ffeccb' },
    side: { type: 'color', default: '#7fd0ba' },
    foot: { type: 'color', default: '#5cbfa5' },
    /** The step on which it is seen to grow up out of the stand, and the second of that step it begins at. On any other step it is simply there. */
    grows: { type: 'int', default: 1 },
    at: { type: 'number', default: 0.1 },
  },

  init() {
    const d = this.data;
    this.tier = drum(d.wide, d.deep, d.high, d.top, d.side, d.foot);
    const group = new THREE.Group();
    group.add(this.tier);
    this.el.setObject3D('mesh', group);
    this.tick();
  },

  tick() {
    if (!this.tier || !this.el.object3D.visible) return;
    const up = stepNumber() === this.data.grows ? out((stepSeconds() - this.data.at) / 0.35) : 1;
    this.tier.scale.set(1, Math.max(0.02, up), 1);
  },

  highlightAnchor() { return { radius: this.data.wide, thickness: 0.04, opacity: 0 }; },
  remove() { dispose(this.el.getObject3D('mesh')); this.el.removeObject3D('mesh'); },
});

/* --------------------------------------------------------------- the tags */

AFRAME.registerComponent('aantag', {
  schema: {
    article: { type: 'string', default: 'a' },
    /** How tall a capital letter would be on it, in metres: the card is nearly one and a half times that. */
    cap: { type: 'number', default: 0.4 },
    color: { type: 'color', default: '#1f6fd6' },
    /** Which side it flies in from: -1 the child's left, 1 their right. */
    from: { type: 'number', default: -1 },
    /** For each language: the second the voice says it, and the second of a last beat. */
    said: { type: 'string', default: '' },
    again: { type: 'string', default: '' },
  },

  async init() {
    const d = this.data;
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    const font = await loadOutlines();
    this.tag = setTag(font, d.article, d.cap / FONT.cap, d.color);
    this.group.add(this.tag.pivot);
    this.said = forLanguage(d.said);
    this.again = forLanguage(d.again);
    this.ready = true;
    this.tick();
    this.el.emit('model-loaded', { format: 'built', model: this.group }, false);
  },

  tick() {
    if (!this.ready || !this.el.object3D.visible) return;
    const t = stepSeconds();
    const said = Number(this.said()) || 0.5;
    const again = Number(this.again()) || 1e9;
    const beat = Math.max(bump((t - said) / 0.5), bump((t - again) / 0.45), bump((t - again - 0.5) / 0.45));
    poseTag(this.tag, t, said - FLIGHT + 0.1, this.data.from, [0, 0, 0], 1, beat);
  },

  highlightAnchor() { return { radius: this.data.cap, thickness: 0.02, opacity: 0 }; },
  remove() { dispose(this.group); this.el.removeObject3D('mesh'); },
});

/* -------------------------------------------------------------- the label */

AFRAME.registerComponent('aanlabel', {
  schema: {
    article: { type: 'string', default: 'an' },
    word: { type: 'string', default: 'apple' },
    cap: { type: 'number', default: 0.3 },
    /** The colour of "an" and of a, e, i, o, u; the colour of "a" and of every other letter; and the ink the rest of a name is written in. */
    warm: { type: 'color', default: '#f76707' },
    cool: { type: 'color', default: '#1f6fd6' },
    ink: { type: 'color', default: '#2d3142' },
    /** The second the tag lands and the name is written. */
    nameAt: { type: 'number', default: 0.95 },
    /** For each language: the second the voice says the first letter, and the second it says the little word. */
    times: { type: 'string', default: '' },
    /** The last second of the step anything may begin at. */
    until: { type: 'number', default: 7.5 },
  },

  async init() {
    const d = this.data;
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    const font = await loadOutlines();
    const em = d.cap / FONT.cap;
    this.em = em;
    this.hue = new THREE.Color(d.article === 'an' ? d.warm : d.cool);
    this.ink = new THREE.Color(d.ink);
    this.tag = setTag(font, d.article, em, d.article === 'an' ? d.warm : d.cool);
    this.word = setWord(font, d.word, em, 0.15 * em, d.ink);
    const gap = 0.26 * em;
    const left = -(this.tag.wide + gap + this.word.wide) / 2;
    this.tagHome = [left + this.tag.wide / 2, this.tag.base, 0];
    this.word.group.position.set(left + this.tag.wide + gap, 0, 0);
    this.group.add(this.tag.pivot, this.word.group);
    this.times = forLanguage(d.times);
    this.colour = new THREE.Color();
    this.ready = true;
    this.tick();
    this.el.emit('model-loaded', { format: 'built', model: this.group }, false);
  },

  tick() {
    if (!this.ready || !this.el.object3D.visible) return;
    const d = this.data;
    const t = stepSeconds();
    const [letterAt, tagAt] = this.times() ?? [3, 4.5];
    const echo = Math.min(tagAt + 2.3, d.until);

    // "So we say AN": the tag beats twice, and once more after the voice for the class to say it.
    const beat = Math.max(bump((t - tagAt + 0.05) / 0.45), bump((t - tagAt - 0.48) / 0.45), bump((t - echo) / 0.55));
    poseTag(this.tag, t, d.nameAt - FLIGHT, d.article === 'an' ? 1 : -1, this.tagHome, 1, beat);

    // The name is written a letter at a time as the tag lands.
    this.word.letters.forEach((one, i) => {
      const k = (t - (d.nameAt - 0.12) - i * 0.05) / 0.3;
      one.pivot.visible = k > 0;
      if (k <= 0) return;
      let size = outBack(k), lift = 0, lit = 0;
      if (i === 0) {
        // "Apple begins with A": it lights, grows and hops, and keeps its colour. It hops clear of the line more than it
        // grows: a small u or o or c grown big where it stood is a capital, and the word would read "Umbrella".
        const woke = smooth((t - letterAt + 0.1) / 0.22);
        const hop = bump((t - letterAt + 0.1) / 0.85);
        size *= 1 + 0.18 * hop;
        lift = 0.55 * hop + 0.18 * beat;
        lit = Math.max(hop, beat);
        paint(one, this.colour.copy(this.ink).lerp(this.hue, woke), lit);
        one.pivot.position.z = 0.04 * this.em * lit;
      }
      one.pivot.position.y = one.y + lift * this.em;
      one.pivot.scale.setScalar(size);
    });
  },

  highlightAnchor() { return { radius: this.data.cap, thickness: 0.02, opacity: 0 }; },
  remove() { dispose(this.group); this.el.removeObject3D('mesh'); },
});

/* --------------------------------------------------------------- the rule */

AFRAME.registerComponent('aanrule', {
  schema: {
    vowels: { type: 'string', default: 'aeiou' },
    others: { type: 'string', default: 'bcdk' },
    /** How tall a capital would be among the big letters, and on a tag, in metres. */
    cap: { type: 'number', default: 0.62 },
    tagCap: { type: 'number', default: 0.36 },
    warm: { type: 'color', default: '#f76707' },
    cool: { type: 'color', default: '#1f6fd6' },
    pale: { type: 'color', default: '#b4c7bd' },
    /** Clear air between two big letters. */
    gap: { type: 'number', default: 0.14 },
    /** The line the letters stand on: at first, and once the two groups stand side by side; and how high the tags are over those. */
    base: { type: 'number', default: 0.4 },
    base2: { type: 'number', default: 0.55 },
    tagUp: { type: 'number', default: 1.12 },
    tagUp2: { type: 'number', default: 0.62 },
    /** Side by side: how far each group's middle is from the middle of the page, and how much of its size a letter keeps. */
    aside: { type: 'number', default: 0.86 },
    small: { type: 'number', default: 0.56 },
    /** For each language: { v: the seconds a, e, i, o, u are said, an: "we say AN", other: "the other letters", a: "we say A" }. */
    times: { type: 'string', default: '' },
    until: { type: 'number', default: 10 },
  },

  async init() {
    const d = this.data;
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    const font = await loadOutlines();
    const em = d.cap / FONT.cap;
    this.em = em;
    const row = (text, color) => {
      const word = setWord(font, text, em, 0.11 * em, color, d.gap);
      // Its middle at the holder's own place, so that it shrinks towards its middle.
      const holder = new THREE.Group();
      word.group.position.x = -word.wide / 2;
      holder.add(word.group);
      this.group.add(holder);
      return { holder, letters: word.letters, wide: word.wide };
    };
    this.vowels = row(d.vowels, d.pale);
    this.others = row(d.others, d.cool);
    this.tagAn = setTag(font, 'an', d.tagCap / FONT.cap, d.warm);
    this.tagA = setTag(font, 'a', d.tagCap / FONT.cap, d.cool);
    this.group.add(this.tagAn.pivot, this.tagA.pivot);
    this.pale = new THREE.Color(d.pale);
    this.warm = new THREE.Color(d.warm);
    this.cool = new THREE.Color(d.cool);
    this.colour = new THREE.Color();
    this.times = forLanguage(d.times);
    this.ready = true;
    this.tick();
    this.el.emit('model-loaded', { format: 'built', model: this.group }, false);
  },

  tick() {
    if (!this.ready || !this.el.object3D.visible) return;
    const d = this.data;
    const t = stepSeconds();
    const T = this.times() ?? { v: [1.6, 2.2, 2.8, 3.5, 4.0], an: 5, other: 5.7, a: 7.3 };
    const echo = Math.min(T.a + 1.6, d.until);

    // "With the other letters": the five draw aside to the right and make room.
    const m = smooth((t - (T.other - 0.55)) / 0.6);
    const size = lerp(1, d.small, m);
    const line = lerp(d.base, d.base2, m);
    this.vowels.holder.position.set(lerp(0, d.aside, m), line, 0);
    this.vowels.holder.scale.setScalar(size);

    const anBeat = Math.max(bump((t - T.an + 0.05) / 0.5), bump((t - T.an - 0.55) / 0.45), bump((t - echo - 0.5) / 0.5));
    this.vowels.letters.forEach((one, i) => {
      // Each comes up pale and small, and wakes as it is named: big, orange, with a hop.
      const up = outBack((t - 0.3 - i * 0.09) / 0.32);
      const said = T.v[i] ?? T.v[T.v.length - 1];
      const woke = smooth((t - said + 0.1) / 0.2);
      const hop = bump((t - said + 0.1) / 0.7);
      const wave = bump((t - T.an - i * 0.07) / 0.45);
      one.pivot.visible = up > 0;
      // It hops more than it grows: a small u or o grown big beside its fellows is a capital.
      one.pivot.scale.setScalar(Math.max(0.001, up) * lerp(0.74, 1, woke));
      one.pivot.position.y = one.y + (0.34 * hop + 0.1 * wave) * this.em;
      paint(one, this.colour.copy(this.pale).lerp(this.warm, woke), Math.max(hop, 0.6 * wave));
    });
    poseTag(this.tagAn, t, T.an - FLIGHT + 0.1, 1, [lerp(0, d.aside, m), line + lerp(d.tagUp, d.tagUp2, m)], lerp(1, 0.86, m), anBeat);

    // The other letters come up blue, one after another, to the left.
    this.others.holder.position.set(-d.aside, d.base2, 0);
    this.others.holder.scale.setScalar(d.small);
    const aBeat = Math.max(bump((t - T.a + 0.05) / 0.5), bump((t - T.a - 0.55) / 0.45), bump((t - echo) / 0.5));
    this.others.letters.forEach((one, i) => {
      const born = T.other + 0.12 + i * 0.2;
      const up = outBack((t - born) / 0.32);
      const hop = bump((t - born) / 0.6);
      const wave = bump((t - T.a - i * 0.07) / 0.45);
      one.pivot.visible = up > 0;
      one.pivot.scale.setScalar(Math.max(0.001, up));
      one.pivot.position.y = one.y + (0.26 * hop + 0.1 * wave) * this.em;
      paint(one, this.cool, Math.max(0.7 * hop, 0.6 * wave));
    });
    poseTag(this.tagA, t, T.a - FLIGHT + 0.1, -1, [-d.aside, d.base2 + d.tagUp2], 0.86, aBeat);
  },

  highlightAnchor() { return { radius: 1, thickness: 0.02, opacity: 0 }; },
  remove() { dispose(this.group); this.el.removeObject3D('mesh'); },
});

/* --------------------------------------------------------------- the roll */

AFRAME.registerComponent('aanroll', {
  schema: {
    article: { type: 'string', default: 'a' },
    /** The names of its things, in the order the voice says them. */
    words: { type: 'string', default: 'ball,cat,dog,kite' },
    /** How tall a capital would be in a name, and on the tag, in metres; and how high the middle of the tag is over the line the names stand on. */
    cap: { type: 'number', default: 0.2 },
    tagCap: { type: 'number', default: 0.34 },
    tagUp: { type: 'number', default: 0.5 },
    warm: { type: 'color', default: '#f76707' },
    cool: { type: 'color', default: '#1f6fd6' },
    ink: { type: 'color', default: '#2d3142' },
    /** For each language: the second each name is said, in order; and the second everyone cheers. */
    times: { type: 'string', default: '' },
    cheer: { type: 'string', default: '' },
  },

  async init() {
    const d = this.data;
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    const font = await loadOutlines();
    const em = d.cap / FONT.cap;
    this.em = em;
    const hue = d.article === 'an' ? d.warm : d.cool;
    this.tag = setTag(font, d.article, d.tagCap / FONT.cap, hue);
    this.group.add(this.tag.pivot);
    this.words = d.words.split(',').map((text) => {
      const word = setWord(font, text.trim(), em, 0.15 * em, d.ink);
      // Its first letter is in the tag's own colour from the start: the lesson has taught why.
      if (word.letters[0]) paint(word.letters[0], new THREE.Color(hue));
      // It swells from the middle of its own width, half-way up a small letter.
      word.group.position.set(-word.wide / 2, -(FONT.x / 2) * em, 0);
      const holder = new THREE.Group();
      holder.position.set(0, (FONT.x / 2) * em, 0);
      holder.add(word.group);
      this.group.add(holder);
      return { holder };
    });
    this.times = forLanguage(d.times);
    this.cheer = forLanguage(d.cheer);
    this.ready = true;
    this.tick();
    this.el.emit('model-loaded', { format: 'built', model: this.group }, false);
  },

  tick() {
    if (!this.ready || !this.el.object3D.visible) return;
    const d = this.data;
    const t = stepSeconds();
    const times = this.times() ?? [];
    const cheer = Number(this.cheer()) || 1e9;

    // The tag is there from the start, and beats each time one of its things is named, and twice when everyone cheers.
    let beat = Math.max(bump((t - cheer) / 0.45), bump((t - cheer - 0.45) / 0.45));
    for (const at of times) beat = Math.max(beat, 0.8 * bump((t - at + 0.08) / 0.5));
    const up = 1;
    this.tag.pivot.position.set(0, d.tagUp, 0);
    this.tag.pivot.rotation.z = 0.025 * Math.sin(t * 1.3 + d.tagUp);
    this.tag.pivot.scale.setScalar(Math.max(0.001, up) * (1 + 0.16 * beat));
    this.tag.face.emissiveIntensity = 0.3 * beat;
    this.tag.side.emissiveIntensity = 0.15 * beat;

    this.words.forEach((word, i) => {
      const from = times[i] ?? 1e9;
      const to = times[i + 1] ?? cheer;
      // Up as it is said; away just before the next one, and the last of the four when everyone cheers: the things hop then, and want the room.
      const size = outBack((t - from + 0.08) / 0.3) * (1 - smooth((t - to + 0.2) / 0.12));
      word.holder.visible = size > 0.01;
      word.holder.scale.setScalar(Math.max(0.001, size));
    });
  },

  highlightAnchor() { return { radius: this.data.cap, thickness: 0.02, opacity: 0 }; },
  remove() { dispose(this.group); this.el.removeObject3D('mesh'); },
});
