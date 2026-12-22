/**
 * The storybook forest that the race of the hare and the tortoise runs
 * through (tools/build/storyharetortoise.js, app/stages/daudpath.json).
 *
 *   forestset   one scene of the story, whole: a dell in an old forest. The
 *               ground of leaf litter and moss, a wide sandy path winding
 *               through it and away, big old trees with thick roots and a
 *               leafy crown, bushes, ferns, tufts of grass and clumps of
 *               flowers, fallen trunks, red toadstools, beams of sunlight,
 *               and a far wood of flat picture trees paling into the mist
 *   forestbed   one model stood in many places (flowers along the path):
 *               drawn in one go, and not at all from another scene
 *   forestsky   the light between the trunks: a soft pale glow low down,
 *               leaf green overhead, in place of an open sky
 *
 * Manas, 22 December 2026, of the race on a picture-book farm: "this should
 * be made some real and cool like this" (a story film: a lush forest, huge
 * old trees with thick roots, soft green light, a wide sandy path winding
 * away into the distance, flowers and butterflies along it), "because the
 * path look so small". So the race is in a forest now, and the path is wide,
 * long, and seen going on and on.
 *
 * ## Why the trees are grown here and not downloaded
 *
 * The real tree models in the library are slender and thin-leaved: fine for
 * a yard, but a forest of them is twigs. A storybook forest wants trunks a
 * child cannot put their arms round, roots like knees, and a crown that
 * closes overhead. A tree like that is a shape a computer can grow: a trunk
 * swept up a bent line, swelling into ridges at the foot; roots creeping out
 * over the ground; a few great limbs; and a crown of flat sprays of leaves,
 * each cut out of one small picture of leaves that is painted here once.
 * A whole forest of them is drawn in a handful of instructions and
 * downloads nothing.
 *
 * ## The story is told in scenes that are far apart
 *
 * Each scene (the start, the tree where the hare sleeps, the finish) is its
 * own dell, a long way from the others; the view cuts from one to the next
 * (behaviours/travel.js). A scene the child is not in is not drawn at all:
 * each `forestset` and `forestbed` hides itself when the child is further
 * off than its `reach`.
 *
 * The shape of the ground and of the path is in raceforest-plan.js, which
 * the lesson's tool reads too.
 */

import { skyDome } from './drawn.js';
import { heightAt, offLine, rows, seeded, through } from './raceforest-plan.js';

const V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;

/** Where the child is in the land now: the land slides under them (travel.js), so it is the land's own place, turned round. */
function childIn(el) {
  const land = el.parentNode?.object3D;
  return land ? { x: -land.position.x, z: -land.position.z } : { x: 0, z: 0 };
}

/* ----------------------------------------------------------- pictures -- */

/**
 * A picture with a cut-out shape, from two drawings: one of the colours, with
 * no gaps in it, and one of the shape. Made this way (and not by drawing on a
 * clear sheet) the colour under the cut-away part is leaf colour too, so the
 * edge of a leaf is not rimmed in black, near or far.
 */
function cutOut(width, height, drawColour, drawShape) {
  const sheet = (draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    draw(ctx);
    return ctx.getImageData(0, 0, width, height).data;
  };
  const colour = sheet(drawColour);
  const shape = sheet(drawShape);
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    // Stored bottom row first, as a picture for the graphics chip is.
    const from = (height - 1 - y) * width * 4, to = y * width * 4;
    for (let x = 0; x < width * 4; x += 4) {
      data[to + x] = colour[from + x]; data[to + x + 1] = colour[from + x + 1]; data[to + x + 2] = colour[from + x + 2];
      data[to + x + 3] = shape[from + x + 3];
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

const shared = {};
/** A picture painted once and used by every scene of the forest. */
const once = (name, make) => { shared[name] ??= make(); return shared[name]; };

/** One pointed leaf, lying along the pen's own x. */
function leaf(ctx, long, wide) {
  ctx.beginPath();
  ctx.moveTo(-long / 2, 0);
  ctx.quadraticCurveTo(-long * 0.05, -wide, long / 2, 0);
  ctx.quadraticCurveTo(-long * 0.05, wide, -long / 2, 0);
  ctx.closePath();
}

/** A spray of leaves: what every card of a crown is cut out of. Pale, so each tree can be dyed its own green. */
function leafPicture() {
  const S = 512;
  const random = seeded(71);
  const leaves = [];
  for (let i = 0; i < 330; i += 1) {
    const a = random() * TAU;
    const d = Math.sqrt(random()) * 206;
    leaves.push({ x: S / 2 + Math.cos(a) * d, y: S / 2 + Math.sin(a) * d, long: 34 + random() * 26, wide: 10 + random() * 6, turn: a + (random() - 0.5) * 1.8, tone: random() });
  }
  const each = (ctx, paint) => {
    for (const l of leaves) {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.turn);
      paint(ctx, l);
      ctx.restore();
    }
  };
  return cutOut(S, S, (ctx) => {
    ctx.fillStyle = '#c3cf9e';
    ctx.fillRect(0, 0, S, S);
    each(ctx, (c, l) => {
      const light = Math.round(168 + l.tone * 87);
      c.fillStyle = `rgb(${Math.round(light * 0.93)}, ${light}, ${Math.round(light * 0.74)})`;
      leaf(c, l.long, l.wide); c.fill();
      c.strokeStyle = `rgba(60, 96, 36, 0.45)`; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(-l.long / 2, 0); c.lineTo(l.long / 2, 0); c.stroke();
    });
  }, (ctx) => {
    ctx.fillStyle = '#fff';
    each(ctx, (c, l) => { leaf(c, l.long, l.wide); c.fill(); });
  });
}

/** Bark: long wavy furrows, a few knots. Pale, to be dyed. */
function barkPicture() {
  const W = 128, H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const random = seeded(29);
  ctx.fillStyle = '#d9cbb8';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i += 1) {
    const x = random() * W;
    const dark = random() < 0.62;
    ctx.strokeStyle = dark ? `rgba(70, 44, 24, ${0.25 + random() * 0.4})` : `rgba(255, 244, 220, ${0.2 + random() * 0.3})`;
    ctx.lineWidth = 1.2 + random() * (dark ? 4.5 : 3);
    ctx.lineCap = 'round';
    const lean = (random() - 0.5) * 18;
    const y0 = random() * H, long = 50 + random() * 150;
    // Drawn three times, a picture's width apart, so the furrows join where the picture repeats round the trunk and up it.
    for (const [dx, dy] of [[0, 0], [-W, 0], [W, 0], [0, -H], [0, H]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y0 + dy);
      ctx.bezierCurveTo(x + dx + lean, y0 + dy + long * 0.33, x + dx - lean, y0 + dy + long * 0.66, x + dx + lean * 0.4, y0 + dy + long);
      ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/**
 * What grows low, four pictures side by side: a fern, a tuft of grass, and
 * two clumps of flowers (one of warm colours, one of cool).
 */
const LOW_KINDS = 4;
function undergrowthPicture() {
  const C = 256, W = C * LOW_KINDS, H = 256;
  const random = seeded(43);
  const fronds = [];
  for (let i = 0; i < 9; i += 1) {
    const lean = -1.25 + (i / 8) * 2.5 + (random() - 0.5) * 0.18;
    fronds.push({ lean, long: 150 + random() * 80 - Math.abs(lean) * 24, bend: 0.5 + random() * 0.5, tone: random() });
  }
  const blades = (cx, count, spread, low) => Array.from({ length: count }, () => ({
    x: cx + (random() - 0.5) * spread, lean: (random() - 0.5) * spread, top: low + random() * (H - low - 16) * 0.9, wide: 3 + random() * 5, tone: random(),
  }));
  const grass = blades(C * 1.5, 70, 150, 12);
  // The flowers: each a stalk up from the foot of the picture and a head of petals round a middle.
  const WARM = ['#ff4d3d', '#ffb21f', '#ffe14a', '#ff7fb0', '#ffffff', '#ff8a3c'];
  const COOL = ['#9a5cf0', '#4f8dff', '#ff8fd0', '#ffffff', '#c58bff', '#ffe14a'];
  const clump = (cell, colours) => {
    const cx = C * (cell + 0.5);
    const heads = [];
    for (let i = 0; i < 11; i += 1) {
      const x = cx + (random() - 0.5) * 190;
      heads.push({ x, y: 36 + random() * 130, r: 17 + random() * 9, colour: colours[i % colours.length], foot: cx + (x - cx) * 0.45, petals: 5 + Math.floor(random() * 3), turn: random() * TAU });
    }
    // The low ones last, so they are in front.
    heads.sort((p, q) => p.y - q.y);
    return { leaves: blades(cx, 34, 170, 120), heads };
  };
  const clumps = [clump(2, WARM), clump(3, COOL)];

  /** One frond: a stalk arching up and over from the foot, with leaflets either side that shorten to its tip. */
  const frond = (ctx, f, paint) => {
    const x0 = C / 2, y0 = H - 4;
    const at = (t) => {
      const up = f.long * t;
      const a = f.lean * (0.35 + f.bend * t);
      return [x0 + Math.sin(a) * up, y0 - Math.cos(a) * up * (1 - 0.18 * t * Math.abs(f.lean))];
    };
    for (let k = 0; k <= 15; k += 1) {
      const t = 0.1 + (k / 15) * 0.9;
      const [x, y] = at(t), [bx, by] = at(t + 0.03);
      const way = Math.atan2(by - y, bx - x);
      const long = f.long * 0.2 * (1 - t * 0.82) + 4;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(way + side * 1.15);
        ctx.translate(long / 2, 0);
        paint(ctx, long, f, k);
        ctx.restore();
      }
    }
  };
  const blade = (ctx, b) => {
    ctx.beginPath();
    ctx.moveTo(b.x - b.wide, H);
    ctx.quadraticCurveTo(b.x + b.lean * 0.35, H * 0.55, b.x + b.lean, b.top);
    ctx.quadraticCurveTo(b.x + b.lean * 0.35 + b.wide * 0.6, H * 0.55, b.x + b.wide, H);
    ctx.closePath();
  };
  const green = (ctx, b) => {
    const g = Math.round(140 + b.tone * 80);
    const shade = ctx.createLinearGradient(0, H, 0, b.top);
    shade.addColorStop(0, `rgb(${Math.round(g * 0.3)}, ${Math.round(g * 0.55)}, ${Math.round(g * 0.18)})`);
    shade.addColorStop(0.6, `rgb(${Math.round(g * 0.55)}, ${g}, ${Math.round(g * 0.25)})`);
    shade.addColorStop(1, `rgb(${Math.round(g * 0.85)}, ${Math.min(255, g + 30)}, ${Math.round(g * 0.35)})`);
    ctx.fillStyle = shade;
    blade(ctx, b); ctx.fill();
  };
  const stalk = (ctx, h) => {
    ctx.beginPath();
    ctx.moveTo(h.foot, H);
    ctx.quadraticCurveTo(h.foot, (H + h.y) / 2, h.x, h.y);
    ctx.stroke();
  };
  const head = (ctx, h, paint) => {
    for (let k = 0; k < h.petals; k += 1) {
      const a = h.turn + (k / h.petals) * TAU;
      ctx.beginPath();
      ctx.ellipse(h.x + Math.cos(a) * h.r * 0.55, h.y + Math.sin(a) * h.r * 0.55, h.r * 0.52, h.r * 0.36, a, 0, TAU);
      paint(ctx, 'petal');
    }
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.3, 0, TAU);
    paint(ctx, 'middle');
  };
  return cutOut(W, H, (ctx) => {
    ctx.fillStyle = '#5aa83c';
    ctx.fillRect(0, 0, W, H);
    for (const f of fronds) {
      frond(ctx, f, (c, long, fr, k) => {
        const g = Math.round(150 + fr.tone * 60 + (k % 2) * 12);
        c.fillStyle = `rgb(${Math.round(g * 0.48)}, ${g}, ${Math.round(g * 0.3)})`;
        leaf(c, long, long * 0.26); c.fill();
      });
    }
    for (const b of grass) green(ctx, b);
    for (const { leaves, heads } of clumps) {
      for (const b of leaves) green(ctx, b);
      ctx.strokeStyle = '#3f8a2c'; ctx.lineWidth = 5;
      for (const h of heads) stalk(ctx, h);
      for (const h of heads) {
        // Under each head a ring of its own colour, wider than the head: the edge of a petal then fades to its own colour, not to leaf green.
        ctx.fillStyle = h.colour;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 1.25, 0, TAU); ctx.fill();
        head(ctx, h, (c, part) => {
          c.fillStyle = part === 'petal' ? h.colour : (h.colour === '#ffe14a' || h.colour === '#ffb21f' ? '#b8601a' : '#ffd93b');
          c.fill();
          if (part === 'petal') { c.strokeStyle = 'rgba(0, 0, 0, 0.12)'; c.lineWidth = 1.5; c.stroke(); }
        });
      }
    }
  }, (ctx) => {
    ctx.fillStyle = '#fff';
    for (const f of fronds) frond(ctx, f, (c, long) => { leaf(c, long, long * 0.26); c.fill(); });
    for (const b of grass) { blade(ctx, b); ctx.fill(); }
    for (const { leaves, heads } of clumps) {
      for (const b of leaves) { blade(ctx, b); ctx.fill(); }
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
      for (const h of heads) stalk(ctx, h);
      for (const h of heads) head(ctx, h, (c) => c.fill());
    }
  });
}

/** A toadstool's skin: the left half its red cap with white spots, the right half its pale stalk. */
function toadstoolPicture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const random = seeded(5);
  ctx.fillStyle = '#e0322a'; ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#fff8ee';
  for (let i = 0; i < 13; i += 1) { ctx.beginPath(); ctx.arc(4 + random() * 56, 4 + random() * 56, 3 + random() * 4, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#f6ecd6'; ctx.fillRect(64, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A beam of sunlight: bright along its middle, fading to nothing at its sides, at the leaves it comes through and at the ground. */
function beamPicture() {
  const W = 64, H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(W, H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const across = Math.sin((x / (W - 1)) * Math.PI) ** 2;
      const v = y / (H - 1); // 0 at the top of the picture
      const along = Math.min(1, v / 0.25) * Math.min(1, (1 - v) / 0.3);
      // A few streaks in it, as light through leaves has.
      const streak = 0.72 + 0.28 * Math.sin(x * 0.9) * Math.sin(x * 0.37 + 1);
      const light = Math.round(255 * across * along * streak);
      const i = (y * W + x) * 4;
      image.data[i] = light; image.data[i + 1] = light; image.data[i + 2] = light; image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Four whole trees, side by side: what the far wood is stood up from. Painted with the light on their left, as the sun is. */
const FAR_KINDS = 4;
function farTreesPicture() {
  const CW = 256, H = 512, W = CW * FAR_KINDS;
  const random = seeded(97);
  const trees = [];
  for (let n = 0; n < FAR_KINDS; n += 1) {
    const cx = n * CW + CW / 2;
    const top = 30 + random() * 26, low = 300 + random() * 50;
    const clumps = [];
    const count = 90;
    for (let i = 0; i < count; i += 1) {
      const a = random() * TAU, d = Math.sqrt(random());
      const x = cx + Math.cos(a) * d * 100, y = (top + low) / 2 + Math.sin(a) * d * ((low - top) / 2);
      clumps.push({ x, y, r: 18 + random() * 20, tone: random() });
    }
    // The low ones first, so the crown is lit from the top down.
    clumps.sort((p, q) => q.y - p.y);
    trees.push({ cx, top, low, clumps, lean: (random() - 0.5) * 22, wide: 8 + random() * 5 });
  }
  const trunk = (ctx, t) => {
    ctx.beginPath();
    ctx.moveTo(t.cx - t.wide * 1.9, H);
    ctx.quadraticCurveTo(t.cx - t.wide * 0.9, H - 30, t.cx - t.wide * 0.75 + t.lean * 0.3, H - 90);
    ctx.lineTo(t.cx - t.wide * 0.5 + t.lean, t.low - 70);
    ctx.lineTo(t.cx + t.wide * 0.5 + t.lean, t.low - 70);
    ctx.lineTo(t.cx + t.wide * 0.75 + t.lean * 0.3, H - 90);
    ctx.quadraticCurveTo(t.cx + t.wide * 0.9, H - 30, t.cx + t.wide * 1.9, H);
    ctx.closePath();
  };
  return cutOut(W, H, (ctx) => {
    ctx.fillStyle = '#4f9a3a';
    ctx.fillRect(0, 0, W, H);
    for (const t of trees) {
      const bark = ctx.createLinearGradient(t.cx - t.wide * 2, 0, t.cx + t.wide * 2, 0);
      bark.addColorStop(0, '#8f6a45'); bark.addColorStop(0.45, '#775234'); bark.addColorStop(1, '#553a25');
      ctx.fillStyle = bark;
      ctx.fillRect(t.cx - CW / 2, t.low - 80, CW, H - t.low + 80);
      for (const c of t.clumps) {
        // Lighter towards the top of the crown and on its left, where the sun is; darker underneath.
        const high = 1 - (c.y - t.top) / (t.low - t.top);
        const lit = clamp01(0.18 + high * 0.62 + (t.cx - c.x) / 300 + (c.tone - 0.5) * 0.3);
        const r = Math.round(mix(38, 150, lit)), g = Math.round(mix(104, 205, lit)), b = Math.round(mix(44, 70, lit));
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(215, 240, 130, ${0.1 + lit * 0.22})`;
        ctx.beginPath(); ctx.arc(c.x - c.r * 0.22, c.y - c.r * 0.26, c.r * 0.62, 0, TAU); ctx.fill();
      }
    }
  }, (ctx) => {
    ctx.fillStyle = '#fff';
    for (const t of trees) {
      trunk(ctx, t); ctx.fill();
      for (const c of t.clumps) { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, TAU); ctx.fill(); }
    }
  });
}

/**
 * A cut-out picture thins as it shrinks: far off, each dot of the screen is the average of many leaves and gaps, half
 * there, and a crown fades to a pale ghost of itself against the mist. This keeps the same share of a card leaf at
 * every distance, by counting a far card's half-there dots as more there (as scene/foliage.js does for the leaves of
 * real models; told here that it is done, that system leaves these alone). `thick` is how much more, for each halving.
 */
function keepLeaves(material, thick) {
  material.userData.leafFinished = true;
  material.alphaToCoverage = true;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      // A card seen from behind is lit as it is from in front: its light is the crown's, not its own two faces'.
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n normal *= faceDirection;\n#endif',
    ).replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      #ifdef USE_MAP
        vec2 leafTexel = vMapUv * vec2( textureSize( map, 0 ) );
        vec2 leafDx = dFdx( leafTexel ), leafDy = dFdy( leafTexel );
        float leafLevel = max( 0.0, 0.5 * log2( max( dot( leafDx, leafDx ), dot( leafDy, leafDy ) ) ) );
        diffuseColor.a *= 1.0 + leafLevel * ${thick.toFixed(2)};
      #endif`,
    );
  };
  material.customProgramCacheKey = () => `forestleaf${thick}`;
  return material;
}

/* ------------------------------------------------------------ growing -- */

/** A heap of corners, colours and so on that becomes one mesh. */
const heap = () => ({ position: [], normal: [], uv: [], color: [], index: [] });

function meshOf(buf, material, colourSize = 3) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(buf.position, 3));
  if (buf.normal.length) geometry.setAttribute('normal', new THREE.Float32BufferAttribute(buf.normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(buf.color, colourSize));
  geometry.setIndex(buf.index);
  if (!buf.normal.length) geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return new THREE.Mesh(geometry, material);
}

const T = new V3(), N = new V3(), B = new V3(), D = new V3(), P = new V3();

/**
 * A round limb swept along a line of places, each with its own thickness:
 * a trunk, a root, a bough. `swell(angle, i)` is how much fatter it is on
 * that side at place `i` (the ridges at the foot of a trunk); `tint(place,
 * i)` is its colour there, written into `rgb`.
 */
function sweep(buf, line, round, { swell = null, tint, wrap = 1, grain = 0.45 }) {
  const first = buf.position.length / 3;
  const rgb = [1, 1, 1];
  let gone = 0;
  let started = false;
  line.forEach((here, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    T.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
    if (!started) { N.set(1, 0, 0); if (Math.abs(T.x) > 0.9) N.set(0, 0, 1); started = true; }
    N.addScaledVector(T, -N.dot(T)).normalize();
    B.crossVectors(T, N);
    if (i) gone += Math.hypot(here.x - line[i - 1].x, here.y - line[i - 1].y, here.z - line[i - 1].z);
    for (let k = 0; k <= round; k += 1) {
      const angle = (k / round) * TAU;
      D.set(0, 0, 0).addScaledVector(N, Math.cos(angle)).addScaledVector(B, Math.sin(angle));
      const r = here.r * (swell ? swell(angle, i) : 1);
      P.set(here.x + D.x * r, here.y + D.y * r, here.z + D.z * r);
      buf.position.push(P.x, P.y, P.z);
      buf.normal.push(D.x, D.y, D.z);
      buf.uv.push((k / round) * wrap, gone * grain);
      tint(rgb, P, i, angle);
      buf.color.push(rgb[0], rgb[1], rgb[2]);
    }
  });
  const ring = round + 1;
  for (let i = 0; i + 1 < line.length; i += 1) {
    for (let k = 0; k < round; k += 1) {
      const a = first + i * ring + k, b = a + 1, c = a + ring, d = c + 1;
      buf.index.push(a, b, c, b, d, c);
    }
  }
}

/** A flat card of leaves at `at`, facing the way `out`, `half` metres from its middle to its side, turned `roll` in its own plane. Its corners are lit as if they looked `lit`. */
const U = new V3(), W = new V3(), UP = new V3(0, 1, 0);
function card(buf, at, out, half, roll, lit, low, high, uv = [0, 0, 1, 1]) {
  U.crossVectors(out, Math.abs(out.y) > 0.92 ? T.set(1, 0, 0) : UP).normalize();
  W.crossVectors(U, out).normalize();
  const c = Math.cos(roll), s = Math.sin(roll);
  const first = buf.position.length / 3;
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const ax = u * c - v * s, ay = u * s + v * c;
    const x = at.x + (U.x * ax + W.x * ay) * half, y = at.y + (U.y * ax + W.y * ay) * half, z = at.z + (U.z * ax + W.z * ay) * half;
    buf.position.push(x, y, z);
    buf.normal.push(lit.x, lit.y, lit.z);
    buf.uv.push(u < 0 ? uv[0] : uv[2], v < 0 ? uv[1] : uv[3]);
    // The corners that came out higher are lighter: every spray is bright on top and deep underneath.
    const k = clamp01(0.5 + (W.y * ay + U.y * ax) * 0.5);
    buf.color.push(mix(low[0], high[0], k), mix(low[1], high[1], k), mix(low[2], high[2], k));
  }
  // Wound so that the side that looks `out` is its front: the light then falls on it as `lit` says.
  buf.index.push(first, first + 2, first + 1, first, first + 3, first + 2);
}

/** The greens of a crown: deep underneath, bright leaf green, and sunlit yellow-green on top. */
const DEEP = [0.05, 0.2, 0.08];
const LEAF = [0.14, 0.38, 0.1];
const SUNLIT = [0.31, 0.56, 0.14];
/** The browns of a trunk, and the moss at its foot. */
const BARK_DARK = [0.26, 0.16, 0.1];
const BARK = [0.47, 0.3, 0.17];
const BARK_LIT = [0.62, 0.43, 0.25];
const MOSS = [0.3, 0.46, 0.14];

/** A ball of leaves: sprays set all round a middle, each facing out. */
function puff(leaves, random, centre, r, crown, shade = 1) {
  const cards = 9 + Math.floor(random() * 4);
  const at = new V3(), out = new V3(), lit = new V3();
  for (let i = 0; i < cards; i += 1) {
    // All round, but few looking straight down: nobody sees the underside of a crown but as shade.
    const y = -0.3 + random() * 1.3, a = random() * TAU;
    const flat = Math.sqrt(Math.max(0, 1 - Math.min(1, y) ** 2));
    out.set(Math.cos(a) * flat, Math.min(1, y), Math.sin(a) * flat).normalize();
    at.copy(centre).addScaledVector(out, r * (0.45 + random() * 0.25));
    // Lit as part of the whole crown, not as a flat board: its facing leans up and out from the middle of the tree.
    lit.copy(out).multiplyScalar(0.7).add(T.set((at.x - crown.x) / crown.r, 0.55 + (at.y - crown.y) / crown.r, (at.z - crown.z) / crown.r)).normalize();
    // How high in the crown it is: the top is sunlit, the underside deep.
    const high = clamp01(0.5 + (at.y - crown.y) / (crown.r * 1.1) + (random() - 0.5) * 0.3);
    const lowTone = [mix(DEEP[0], LEAF[0], high) * shade, mix(DEEP[1], LEAF[1], high) * shade, mix(DEEP[2], LEAF[2], high) * shade];
    const highTone = [mix(LEAF[0], SUNLIT[0], high) * shade, mix(LEAF[1], SUNLIT[1], high) * shade, mix(LEAF[2], SUNLIT[2], high) * shade];
    card(leaves, at, out, r * (0.78 + random() * 0.3), random() * TAU, lit, lowTone, highTone);
  }
}

/**
 * How each kind of tree is built, at size 1: how thick its trunk is at a
 * child's shoulder, where it forks, how tall it is, how wide its crown, how
 * many great limbs, roots and balls of leaves, and how many sides its trunk
 * is drawn with.
 *
 *   0  a forest giant, close by: thick roots, full crown
 *   1  the same further off, drawn more lightly: no roots creeping out
 *   2  a slim young tree
 *   3  the old tree the hare sleeps under: the thickest of all, with two
 *      great roots like arms, held out towards the path (`turn`)
 *   4  a giant with a clean high trunk and its crown far overhead: for
 *      beside the path, where a low crown would hide the story
 */
const KINDS = [
  { thick: 0.5, fork: 4.6, tall: 12.5, crown: 4.8, limbs: 4, roots: 6, puffs: 12, round: 12, creep: 1 },
  { thick: 0.44, fork: 5, tall: 13, crown: 4.6, limbs: 3, roots: 5, puffs: 7, round: 8, creep: 0 },
  { thick: 0.2, fork: 4, tall: 9.5, crown: 2.7, limbs: 2, roots: 4, puffs: 5, round: 7, creep: 0 },
  { thick: 0.82, fork: 4.2, tall: 13.5, crown: 6.4, limbs: 5, roots: 7, puffs: 17, round: 16, creep: 1.25 },
  { thick: 0.56, fork: 6.8, tall: 15, crown: 5.2, limbs: 4, roots: 6, puffs: 12, round: 12, creep: 1 },
];

/** Grow one tree into the two heaps (`wood`, `leaves`). `ground(x, z)` is how high the land is. */
function growTree(wood, leaves, ground, { x, z, size = 1, seed = 1, kind = 0, turn = 0 }) {
  const K = KINDS[kind] ?? KINDS[0];
  const random = seeded(seed * 131 + 7);
  const y0 = ground(x, z);
  const R = K.thick * size;
  const fork = K.fork * size * (0.9 + random() * 0.2);
  const tall = K.tall * size * (0.92 + random() * 0.16);
  const lean = { x: (random() - 0.5) * 0.9 * size, z: (random() - 0.5) * 0.9 * size };

  // Where its roots go out: evenly round, each a little off. The old tree's first two are the arms it holds out to the path.
  const roots = [];
  // `turn` is a yaw as the lessons write it: 0 towards the child (+z), 90 to their right.
  const facing = (turn * Math.PI) / 180 - Math.PI / 2;
  for (let j = 0; j < K.roots; j += 1) {
    let a = (j / K.roots) * TAU + (random() - 0.5) * 0.5;
    let big = 0.75 + random() * 0.5;
    if (kind === 3 && j < 2) { a = facing + (j ? 0.8 : -0.8); big = 1.35; }
    else if (kind === 3) a = facing + 1.8 + ((j - 2) / (K.roots - 3)) * (TAU - 3.6) + (random() - 0.5) * 0.25;
    roots.push({ a, big });
  }
  const sharp = kind === 3 ? 16 : 10;
  const ridge = (angle) => roots.reduce((sum, root) => sum + root.big * Math.max(0, Math.cos(angle - root.a)) ** sharp, 0);

  // The trunk, from under the ground to its fork: swelling into ridges at its foot.
  const rise = [-0.5, 0, 0.3, 0.7, 1.3, 2.2, 3.3, fork / size].map((h) => h * size);
  const flare = [1.7, 1.45, 0.95, 0.5, 0.22, 0.07, 0, 0];
  const fat = [1.22, 1.14, 1.07, 1.02, 0.98, 0.93, 0.88, 0.8];
  const trunkAt = (h) => {
    const k = clamp01(h / tall);
    return { x: x + lean.x * k ** 1.6 + Math.sin(k * 5 + seed) * 0.12 * size * k, z: z + lean.z * k ** 1.6 + Math.cos(k * 4 + seed) * 0.12 * size * k };
  };
  const dim = kind === 3 ? 0.72 : 1;
  const barkTint = (rgb, p) => {
    const h = p.y - y0;
    // Moss low down, dark at the very foot, warming and paling up the trunk.
    const up = clamp01(h / (tall * 0.6));
    const moss = clamp01(1 - h / (1.1 * size)) * 0.6;
    for (let c = 0; c < 3; c += 1) rgb[c] = mix(mix(BARK[c], BARK_LIT[c], up * 0.6) * dim, MOSS[c], moss) * (h < 0.15 ? 0.78 : 1);
  };
  sweep(wood, rise.map((h, i) => ({ ...trunkAt(h), y: y0 + h, r: R * fat[i] })), K.round, {
    swell: (angle, i) => 1 + flare[i] * ridge(angle),
    tint: barkTint, wrap: Math.max(2, Math.round(R * 5)), grain: 0.3,
  });

  // The roots that creep out over the ground from each ridge, for a tree seen close.
  if (K.creep) {
    for (const [j, root] of roots.entries()) {
      // The old tree's two arms are ridges of the trunk itself and end at the path: they do not creep on across it.
      if (kind === 3 && j < 2) continue;
      const long = K.creep * root.big * (0.8 + random() * 0.5);
      const far = kind === 3 ? 0.55 : 1;
      const line = [];
      let a = root.a;
      const reach = [1.25, 2.1, 3.0, 4.0, 5.1].map((d) => d * R * (0.75 + long * 0.35) * far);
      const high = [0.5, 0.3, 0.17, 0.07, -0.16], thick = [0.36, 0.27, 0.2, 0.13, 0.05];
      reach.forEach((d, i) => {
        a += (random() - 0.5) * 0.28;
        const rx = x + Math.cos(a) * d, rz = z - Math.sin(a) * d;
        line.push({ x: rx, y: ground(rx, rz) + high[i] * R * 1.6 * root.big, z: rz, r: thick[i] * R * root.big });
      });
      sweep(wood, line, 7, { tint: barkTint, wrap: 1, grain: 0.5 });
    }
  }

  // The crown: where its middle is, and how far it spreads.
  const top = trunkAt(tall);
  const crown = { x: top.x, y: y0 + fork + (tall - fork) * 0.55, z: top.z, r: K.crown * size };
  const dark = (rgb, p) => { const k = clamp01((p.y - y0 - fork) / (tall - fork)); for (let c = 0; c < 3; c += 1) rgb[c] = mix(BARK[c], BARK_DARK[c], 0.35 + k * 0.5); };

  // The leader: the trunk going on up into the crown.
  const forkAt = trunkAt(fork);
  sweep(wood, [0, 0.35, 0.7, 1].map((k) => ({ ...trunkAt(fork + (tall - fork) * 0.8 * k), y: y0 + fork + (tall - fork) * 0.8 * k, r: R * mix(0.74, 0.1, k) })), Math.max(6, K.round - 4), { tint: dark, wrap: 2, grain: 0.3 });

  // The great limbs, each reaching up and out to hold a part of the crown.
  const centres = [];
  const first = random() * TAU;
  for (let j = 0; j < K.limbs; j += 1) {
    const a = first + (j / K.limbs) * TAU + (random() - 0.5) * 0.6;
    const out = crown.r * (0.55 + random() * 0.3), up = (tall - fork) * (0.3 + random() * 0.4);
    const from = fork * (0.82 + random() * 0.16);
    const foot = trunkAt(from);
    const line = [0, 0.3, 0.62, 1].map((k) => ({
      x: foot.x + Math.cos(a) * out * k ** 0.85, y: y0 + from + up * k ** 1.4 + (k > 0 ? 0.25 * size : 0), z: foot.z - Math.sin(a) * out * k ** 0.85,
      r: R * mix(0.5, 0.07, k ** 0.8),
    }));
    sweep(wood, line, 6, { tint: dark, wrap: 1, grain: 0.4 });
    centres.push(line[3], line[2]);
  }

  // Leaves: a ball at the end of each limb and half-way along it, one on the leader, and the rest filling the crown.
  centres.push({ x: top.x, y: y0 + tall * 0.94, z: top.z });
  const at = new V3();
  for (let n = 0; n < K.puffs; n += 1) {
    const given = centres[n];
    if (given) at.set(given.x, given.y + 0.5 * size, given.z);
    else {
      const a = random() * TAU, d = Math.sqrt(random()) * crown.r * 0.8;
      at.set(crown.x + Math.cos(a) * d, crown.y + (random() - 0.35) * (tall - fork) * 0.55, crown.z + Math.sin(a) * d);
    }
    puff(leaves, random, at, size * (1.75 + random() * 0.85) * (kind === 2 ? 0.72 : 1), crown);
  }
  return { foot: forkAt, crown };
}

/* ---------------------------------------------------------- forestset -- */

/** A tree nearer the middle of its scene than this throws a shadow. */
const SHADOWS_TO = 21;

/** Gentle unevenness over the ground: a few waves laid over one another. 0 to 1. */
const patch = (x, z) => clamp01(0.5 + 0.25 * Math.sin(x * 0.21 + 1.3) * Math.cos(z * 0.17 - 0.4) + 0.2 * Math.sin(x * 0.53 - z * 0.41 + 2.1) + 0.14 * Math.cos(x * 0.93 + z * 0.77));

const loader = new THREE.TextureLoader();
function photo(file, colour = true) {
  const texture = loader.load(`assets/textures/${file}`);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

AFRAME.registerComponent('forestset', {
  schema: {
    /** The middle of the path: "x z, x z, …", from the entity, in metres; and how wide it is. */
    path: { type: 'string', default: '' },
    pathWide: { type: 'number', default: 3 },
    /** The dell the scene lies in: "x z level far high" (raceforest-plan.js `heightAt`). */
    dell: { type: 'string', default: '0 0 12 60 4' },
    /** The trees: "x z size seed kind turn, …". */
    trees: { type: 'string', default: '' },
    /** Bushes: "x z size seed, …". */
    bushes: { type: 'string', default: '' },
    /** What grows low: "x z high kind, …". Kind 0 is a fern, 1 a tuft of grass, 2 and 3 clumps of flowers. The lesson's tool says where: none between the child and the story. */
    low: { type: 'string', default: '' },
    /** Fallen trunks: "x z long thick turn seed, …". */
    logs: { type: 'string', default: '' },
    /** Clumps of red toadstools: "x z size seed, …". */
    toadstools: { type: 'string', default: '' },
    /** Beams of sunlight through the leaves: where each lands, how wide it is and how long, "x z wide long, …"; and the way to the sun. */
    shafts: { type: 'string', default: '' },
    sun: { type: 'vec3', default: { x: -11.8, y: 12.5, z: 7 } },
    /** The far wood of picture trees: how many, and from how far to how far. */
    far: { type: 'int', default: 380 },
    farFrom: { type: 'number', default: 29 },
    farTo: { type: 'number', default: 92 },
    /** How far the ground is laid, in metres from the entity. */
    size: { type: 'number', default: 130 },
    seed: { type: 'int', default: 3 },
    /** The child further off than this, the whole scene is not drawn. */
    reach: { type: 'number', default: 110 },
    sand: { type: 'color', default: '#f0cf96' },
  },

  init() {
    const data = this.data;
    this.dell = rows(data.dell)[0] ?? [0, 0, 12, 60, 4];
    this.ground = (x, z) => heightAt(this.dell, x, z);
    this.line = data.path ? through(rows(data.path).map(([x, z]) => [x, z]), 10) : [];
    this.trees = rows(data.trees).map(([x, z, size = 1, seed = 1, kind = 0, turn = 0]) => ({ x, z, size, seed, kind, turn }));
    this.group = new THREE.Group();
    this.made = [];
    const add = (mesh, { cast = true, receive = true } = {}) => {
      mesh.userData.castShadow = cast;
      mesh.userData.receiveShadow = receive;
      this.group.add(mesh);
      this.made.push(mesh);
      return mesh;
    };

    add(this.floor(), { cast: false });
    if (this.line.length) add(this.sandPath(), { cast: false });
    this.grow(add);
    if (this.data.low) add(this.undergrowth(), { cast: false, receive: false });
    if (this.data.logs) add(this.fallen());
    if (this.data.toadstools) add(this.shrooms());
    if (this.data.shafts) add(this.beams(), { cast: false, receive: false });
    this.farWood = add(this.wood(), { cast: false, receive: false });
    this.el.setObject3D('forestset', this.group);
    this.faced = null;
  },

  /** The ground: leaf litter and moss, level in the dell and rising round it. */
  floor() {
    const { size } = this.data;
    const RINGS = 52, ROUND = 96;
    const buf = heap();
    // Green moss where the light falls, brown litter between: the photograph is of fallen leaves, and is dyed.
    const moss = [0.5, 0.92, 0.34], litter = [0.96, 0.78, 0.52], shade = [0.42, 0.62, 0.34];
    for (let i = 0; i <= RINGS; i += 1) {
      // Rings close together near the middle, where the child is, and wide apart far off.
      const r = size * (i / RINGS) ** 1.9;
      for (let k = 0; k <= ROUND; k += 1) {
        const a = (k / ROUND) * TAU;
        const x = Math.sin(a) * r, z = Math.cos(a) * r;
        buf.position.push(x, this.ground(x, z), z);
        buf.uv.push(x / 3.4, z / 3.4);
        const m = patch(x, z), deep = patch(z * 0.6 + 9, x * 0.6 - 4);
        for (let c = 0; c < 3; c += 1) buf.color.push(mix(mix(litter[c], moss[c], clamp01(m * 1.7 - 0.45)), shade[c], deep * 0.5));
      }
    }
    const ring = ROUND + 1;
    for (let i = 0; i < RINGS; i += 1) {
      for (let k = 0; k < ROUND; k += 1) {
        const a = i * ring + k, b = a + 1, c = a + ring, d = c + 1;
        buf.index.push(a, c, b, b, c, d);
      }
    }
    const material = new THREE.MeshStandardMaterial({
      map: photo('dryleaves_color.jpg'), normalMap: photo('dryleaves_normal.jpg', false), normalScale: new THREE.Vector2(0.6, 0.6),
      vertexColors: true, roughness: 1, metalness: 0,
    });
    return meshOf(buf, material);
  },

  /** The path: sand, a little uneven in colour and in width, its edges fading into the leaves. */
  sandPath() {
    const { pathWide } = this.data;
    const buf = heap();
    const sand = new THREE.Color(this.data.sand);
    // Across the path: clear, edge, a third in, middle, a third in, edge, clear.
    const across = [-1.34, -0.96, -0.5, 0, 0.5, 0.96, 1.34];
    const solid = [0, 1, 1, 1, 1, 1, 0];
    const tone = [0.78, 0.86, 1, 1.05, 1, 0.86, 0.78];
    let gone = 0;
    this.line.forEach(([x, z], i) => {
      const [ax, az] = this.line[Math.max(0, i - 1)], [bx, bz] = this.line[Math.min(this.line.length - 1, i + 1)];
      const long = Math.hypot(bx - ax, bz - az) || 1;
      const sx = (bz - az) / long, sz = -(bx - ax) / long;
      if (i) gone += Math.hypot(x - this.line[i - 1][0], z - this.line[i - 1][1]);
      // A little wider here, a little narrower there, as a trodden path is.
      // And wider the further off it is (a storybook's licence): it is still a ribbon where it goes into the mist.
      const half = (pathWide / 2) * (1 + 0.05 * Math.sin(gone * 0.9) + 0.04 * Math.sin(gone * 2.3 + 1)) * (1 + Math.max(0, Math.hypot(x, z) - 14) / 60);
      across.forEach((k, n) => {
        const px = x + sx * half * k, pz = z + sz * half * k;
        buf.position.push(px, this.ground(px, pz) + (solid[n] ? 0.022 : 0.012), pz);
        buf.normal.push(0, 1, 0);
        buf.uv.push(px / 2.6, pz / 2.6);
        const worn = tone[n] * (0.92 + 0.14 * patch(px * 2.2, pz * 2.2));
        buf.color.push(sand.r * worn, sand.g * worn, sand.b * worn, solid[n]);
      });
    });
    const row = across.length;
    for (let i = 0; i + 1 < this.line.length; i += 1) {
      for (let n = 0; n + 1 < row; n += 1) {
        const a = i * row + n, b = a + 1, c = a + row, d = c + 1;
        buf.index.push(a, c, b, b, c, d);
      }
    }
    const material = new THREE.MeshStandardMaterial({
      map: photo('plaster_color.jpg'), vertexColors: true, roughness: 1, metalness: 0,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const mesh = meshOf(buf, material, 4);
    // Before the dark patches under the animals, which are see-through too and lie on it.
    mesh.renderOrder = -5;
    return mesh;
  },

  /**
   * Every tree and bush: the near ones in one pair of meshes, which throw shadows; the further ones in another, which
   * do not (the sun's shadow is only worked out for the twenty metres round the child: scene-look.js).
   */
  grow(add) {
    const bark = new THREE.MeshStandardMaterial({ map: once('bark', barkPicture), vertexColors: true, roughness: 1, metalness: 0 });
    const leafy = keepLeaves(new THREE.MeshStandardMaterial({ map: once('leaf', leafPicture), vertexColors: true, roughness: 1, metalness: 0, alphaTest: 0.42, side: THREE.DoubleSide }), 0.4);
    const lots = [{ wood: heap(), leaves: heap() }, { wood: heap(), leaves: heap() }];
    for (const tree of this.trees) {
      const lot = lots[Math.hypot(tree.x, tree.z) < SHADOWS_TO ? 0 : 1];
      growTree(lot.wood, lot.leaves, this.ground, tree);
    }
    const at = new V3();
    for (const [x, z, size = 1, seed = 1] of rows(this.data.bushes)) {
      const random = seeded(seed * 53 + 11);
      const lot = lots[Math.hypot(x, z) < SHADOWS_TO ? 0 : 1];
      const crown = { x, y: this.ground(x, z) + 0.2 * size, z, r: 1.1 * size };
      const balls = 2 + Math.floor(random() * 2);
      for (let n = 0; n < balls; n += 1) {
        at.set(x + (random() - 0.5) * 0.9 * size, crown.y + (0.25 + random() * 0.3) * size, z + (random() - 0.5) * 0.9 * size);
        puff(lot.leaves, random, at, size * (0.55 + random() * 0.25), crown, 0.9);
      }
    }
    lots.forEach((lot, n) => {
      if (lot.wood.position.length) add(meshOf(lot.wood, bark), { cast: n === 0 });
      // Leaves take no shadow: a spray on a flat card would shade itself in stripes. Their shade is in their colour.
      if (lot.leaves.position.length) add(meshOf(lot.leaves, leafy), { cast: n === 0, receive: false });
    });
  },

  /** Ferns, tufts of grass and clumps of flowers: two crossed cards each, all in one mesh. */
  undergrowth() {
    const random = seeded(this.data.seed * 17 + 3);
    const buf = heap();
    const out = new V3(), lit = new V3(0, 1, 0), at = new V3();
    for (const [x, z, high = 0.5, kind = 1] of rows(this.data.low)) {
      const y = this.ground(x, z);
      const turn = random() * Math.PI;
      // Leaves vary in tone; flowers keep the colours they were painted.
      const tone = kind < 2 ? 0.8 + random() * 0.35 : 1.08;
      const colour = [tone, tone, tone * (kind < 2 ? 0.9 : 1)];
      const cell = [kind / LOW_KINDS + 0.004, 0, (kind + 1) / LOW_KINDS - 0.004, 1];
      for (let n = 0; n < 2; n += 1) {
        out.set(Math.cos(turn + (n * Math.PI) / 2), 0, Math.sin(turn + (n * Math.PI) / 2));
        at.set(x, y + high / 2 - 0.02, z);
        card(buf, at, out, high / 2, 0, lit, colour, colour, cell);
      }
    }
    const material = keepLeaves(new THREE.MeshStandardMaterial({ map: once('undergrowth', undergrowthPicture), vertexColors: true, roughness: 1, metalness: 0, alphaTest: 0.4, side: THREE.DoubleSide }), 0.3);
    return meshOf(buf, material);
  },

  /** Fallen trunks, mossy on top, with pale sawn ends. */
  fallen() {
    const buf = heap();
    for (const [x, z, long = 2.4, thick = 0.3, turn = 0, seed = 1] of rows(this.data.logs)) {
      const random = seeded(seed * 77 + 1);
      const a = (turn * Math.PI) / 180;
      const y = this.ground(x, z) + thick * 0.82;
      const line = [];
      for (let i = 0; i <= 5; i += 1) {
        const k = i / 5 - 0.5;
        const bow = (0.25 - k * k) * (random() - 0.5) * 0.5;
        line.push({ x: x + Math.cos(a) * k * long - Math.sin(a) * bow, y, z: z - Math.sin(a) * k * long - Math.cos(a) * bow, r: thick * (1.06 - 0.12 * (i / 5)) });
      }
      sweep(buf, line, 10, {
        swell: (angle) => 1 + 0.06 * Math.sin(angle * 5 + seed),
        tint: (rgb, p) => { const top = clamp01((p.y - y) / thick); for (let c = 0; c < 3; c += 1) rgb[c] = mix(BARK[c] * 0.85, MOSS[c], top * 0.85); },
        wrap: 2, grain: 0.4,
      });
      // The two ends: a pale round of wood.
      for (const end of [0, 5]) {
        const first = buf.position.length / 3;
        const here = line[end], sign = end ? 1 : -1;
        buf.position.push(here.x, here.y, here.z);
        buf.normal.push(Math.cos(a) * sign, 0, -Math.sin(a) * sign);
        buf.uv.push(0.5, 0.5);
        buf.color.push(1.25, 1.02, 0.7);
        for (let k = 0; k <= 10; k += 1) {
          const angle = (k / 10) * TAU;
          buf.position.push(here.x - Math.sin(a) * Math.cos(angle) * here.r * 0.98, here.y + Math.sin(angle) * here.r * 0.98, here.z - Math.cos(a) * Math.cos(angle) * here.r * 0.98);
          buf.normal.push(Math.cos(a) * sign, 0, -Math.sin(a) * sign);
          buf.uv.push(0.5 + Math.cos(angle) * 0.2, 0.5 + Math.sin(angle) * 0.2);
          buf.color.push(1.0, 0.78, 0.5);
        }
        for (let k = 0; k < 10; k += 1) buf.index.push(first, first + 1 + k, first + 2 + k);
      }
    }
    const material = new THREE.MeshStandardMaterial({ map: once('bark', barkPicture), vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide });
    return meshOf(buf, material);
  },

  /** Red toadstools with white spots, a few to a clump. */
  shrooms() {
    const buf = heap();
    for (const [x, z, size = 1, seed = 1] of rows(this.data.toadstools)) {
      const random = seeded(seed * 31 + 9);
      const count = 3 + Math.floor(random() * 3);
      for (let n = 0; n < count; n += 1) {
        const a = random() * TAU, d = n ? (0.12 + random() * 0.22) * size : 0;
        const mx = x + Math.cos(a) * d, mz = z + Math.sin(a) * d;
        const y = this.ground(mx, mz);
        const tall = (n ? 0.1 + random() * 0.12 : 0.24) * size, cap = tall * (0.62 + random() * 0.2);
        const lean = (random() - 0.5) * 0.25, way = random() * TAU;
        const SIDES = 8;
        // The stalk, then the cap: rings of corners up a curve, the cap's top a point.
        const rings = [
          [0, tall * 0.2, 1], [tall * 0.78, tall * 0.15, 1],
          [tall * 0.74, cap, 0], [tall * 0.92, cap * 0.86, 0], [tall * 1.12, cap * 0.5, 0], [tall * 1.2, 0.001, 0],
        ];
        const first = buf.position.length / 3;
        rings.forEach(([h, r, stalk]) => {
          for (let k = 0; k <= SIDES; k += 1) {
            const angle = (k / SIDES) * TAU;
            const px = mx + Math.cos(angle) * r + Math.cos(way) * lean * h, pz = mz + Math.sin(angle) * r + Math.sin(way) * lean * h;
            buf.position.push(px, y + h, pz);
            // The cap's skin is laid on from above; the stalk's is the plain half of the picture.
            if (stalk) buf.uv.push(0.75, 0.5);
            else buf.uv.push(0.25 + (Math.cos(angle) * r) / cap * 0.22, 0.5 + (Math.sin(angle) * r) / cap * 0.44);
            buf.color.push(1, 1, 1);
          }
        });
        const ring = SIDES + 1;
        for (let i = 0; i + 1 < rings.length; i += 1) {
          if (i === 1) continue; // the stalk does not join the cap's rim: the cap overhangs it
          for (let k = 0; k < SIDES; k += 1) {
            const p = first + i * ring + k, q = p + 1, r2 = p + ring, t = r2 + 1;
            buf.index.push(p, r2, q, q, r2, t);
          }
        }
      }
    }
    const material = new THREE.MeshStandardMaterial({ map: once('toadstool', toadstoolPicture), vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
    return meshOf(buf, material);
  },

  /** Beams of sunlight slanting down through the leaves: each a flat sheet of light, lying along the way the sun shines and turned to the child. */
  beams() {
    const buf = heap();
    const sun = new V3(this.data.sun.x, this.data.sun.y, this.data.sun.z).normalize();
    const across = new V3(), look = new V3();
    for (const [x, z, wide = 1.6, long = 11] of rows(this.data.shafts)) {
      const y = this.ground(x, z);
      // Square to the line from where the child stands in this scene to the beam's middle.
      look.set(x + sun.x * long * 0.5, y + sun.y * long * 0.5 - 1.25, z + sun.z * long * 0.5).normalize();
      across.crossVectors(sun, look).normalize().multiplyScalar(wide / 2);
      const first = buf.position.length / 3;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const side = u ? 1 : -1;
        buf.position.push(x + sun.x * long * v + across.x * side, y - 0.3 + sun.y * long * v + across.y * side, z + sun.z * long * v + across.z * side);
        buf.normal.push(0, 1, 0);
        buf.uv.push(u, v);
        buf.color.push(1, 1, 1);
      }
      buf.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    const material = new THREE.MeshBasicMaterial({
      map: once('beam', beamPicture), color: '#fff3c4', transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending,
      depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false,
    });
    const mesh = meshOf(buf, material);
    mesh.renderOrder = 6;
    return mesh;
  },

  /** The far wood: flat pictures of trees, stood on the rising ground all round and turned to face the child. */
  wood() {
    const { far, farFrom, farTo, seed, pathWide } = this.data;
    const random = seeded(seed * 29 + 5);
    this.cards = [];
    let tries = 0;
    while (this.cards.length < far && tries < far * 20) {
      tries += 1;
      const a = random() * TAU, d = farFrom + random() ** 1.7 * (farTo - farFrom);
      const x = Math.sin(a) * d, z = -Math.cos(a) * d;
      if (this.line.length && offLine(this.line, x, z) < pathWide / 2 + 3.5) continue;
      if (this.trees.some((t) => Math.hypot(x - t.x, z - t.z) < 4)) continue;
      const tall = 14 + random() * 8;
      this.cards.push({ x, z, y: this.ground(x, z) - 0.4, tall, wide: tall * 0.5, kind: Math.floor(random() * FAR_KINDS), tone: 0.82 + random() * 0.3, flip: random() < 0.5 });
    }
    const buf = heap();
    for (const c of this.cards) {
      const first = buf.position.length / 3;
      const u0 = (c.kind + (c.flip ? 1 : 0)) / FAR_KINDS, u1 = (c.kind + (c.flip ? 0 : 1)) / FAR_KINDS;
      for (const [u, v] of [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]) {
        buf.position.push(c.x, c.y + v * c.tall, c.z);
        buf.uv.push(u, v);
        buf.color.push(c.tone, c.tone, c.tone * 0.96);
      }
      buf.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    const material = keepLeaves(new THREE.MeshBasicMaterial({ map: once('farTrees', farTreesPicture), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide }), 0.12);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(buf.position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(buf.color, 3));
    geometry.setIndex(buf.index);
    geometry.boundingSphere = new THREE.Sphere(new V3(0, 8, 0), farTo + 30);
    return new THREE.Mesh(geometry, material);
  },

  /** Turn every picture tree to face where the child is now. */
  face(cx, cz) {
    const position = this.farWood.geometry.getAttribute('position');
    this.cards.forEach((c, i) => {
      const dx = cx - c.x, dz = cz - c.z;
      const long = Math.hypot(dx, dz) || 1;
      // Across the line from the tree to the child.
      const sx = (-dz / long) * (c.wide / 2), sz = (dx / long) * (c.wide / 2);
      position.setXYZ(i * 4, c.x - sx, c.y, c.z - sz);
      position.setXYZ(i * 4 + 1, c.x + sx, c.y, c.z + sz);
      position.setXYZ(i * 4 + 2, c.x + sx, c.y + c.tall, c.z + sz);
      position.setXYZ(i * 4 + 3, c.x - sx, c.y + c.tall, c.z - sz);
    });
    position.needsUpdate = true;
  },

  tick() {
    if (!this.group) return;
    const child = childIn(this.el);
    const here = this.el.object3D.position;
    const x = child.x - here.x, z = child.z - here.z;
    const seen = Math.hypot(x, z) < this.data.reach;
    if (this.group.visible !== seen) this.group.visible = seen;
    if (!seen) return;
    if (!this.faced || Math.hypot(x - this.faced.x, z - this.faced.z) > 0.6) {
      this.face(x, z);
      this.faced = { x, z };
    }
  },

  remove() {
    for (const mesh of this.made ?? []) {
      mesh.geometry.dispose();
      for (const name of ['map', 'normalMap']) { const t = mesh.material[name]; if (t && !Object.values(shared).includes(t)) t.dispose(); }
      mesh.material.dispose();
    }
    this.el.removeObject3D('forestset');
  },
});

/* ---------------------------------------------------------- forestbed -- */

/**
 * One model, stood in many places: a drift of daisies along the path.
 *
 *   model   a model's id
 *   spots   "x z size turn y, …": where each stands (from the entity), how
 *           much it is grown, how far it is turned, in degrees, and how high
 *           the ground is there
 *   reach   the child further off than this, none of it is drawn
 *
 * As `planted` (builders/cosyfarm.js): the model is fetched once and drawn in
 * all its places with one instruction. But a `planted` field is always
 * drawn, wherever the child looks; this knows where its flowers are, so it
 * is skipped when they are behind the child, or in another scene.
 */
AFRAME.registerComponent('forestbed', {
  schema: {
    model: { type: 'string' },
    spots: { type: 'string', default: '' },
    reach: { type: 'number', default: 70 },
  },

  init() {
    const spots = rows(this.data.spots).filter((spot) => spot.length >= 2);
    if (!this.data.model || !spots.length) return;
    this.middle = { x: spots.reduce((sum, s) => sum + s[0], 0) / spots.length, z: spots.reduce((sum, s) => sum + s[1], 0) / spots.length };

    const source = document.createElement('a-entity');
    source.setAttribute('visible', false);
    source.addEventListener('model-loaded', () => {
      const root = source.getObject3D('mesh');
      if (!root) return;
      root.updateMatrixWorld(true);
      const undo = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const group = new THREE.Group();
      const spotAt = new THREE.Matrix4(), whole = new THREE.Matrix4(), turn = new THREE.Quaternion();
      root.traverse((mesh) => {
        if (!mesh.isMesh) return;
        const within = new THREE.Matrix4().multiplyMatrices(undo, mesh.matrixWorld);
        const many = new THREE.InstancedMesh(mesh.geometry, mesh.material, spots.length);
        spots.forEach(([x, z, size = 1, degrees = 0, y = 0], i) => {
          turn.setFromAxisAngle(UP, THREE.MathUtils.degToRad(degrees));
          spotAt.compose(new V3(x, y, z), turn, new V3(size, size, size));
          many.setMatrixAt(i, whole.multiplyMatrices(spotAt, within));
        });
        many.instanceMatrix.needsUpdate = true;
        many.computeBoundingSphere();
        group.add(many);
      });
      this.group = group;
      this.el.setObject3D('forestbed', group);
      source.removeObject3D('mesh');
      source.remove();
    }, { once: true });
    source.setAttribute('gltf-model', `assets/models/${this.data.model}.glb`);
    this.el.appendChild(source);
  },

  tick() {
    if (!this.group) return;
    const child = childIn(this.el);
    const here = this.el.object3D.position;
    const seen = Math.hypot(child.x - here.x - this.middle.x, child.z - here.z - this.middle.z) < this.data.reach;
    if (this.group.visible !== seen) this.group.visible = seen;
  },

  remove() {
    this.el.removeObject3D('forestbed');
  },
});

/* ---------------------------------------------------------- forestsky -- */

/**
 * What is seen between the trunks and through the gaps in the leaves: not a
 * blue sky with a horizon of fields, but the forest's own light, pale and
 * warm low down where the far trees melt into mist, leaf green overhead. It
 * stays over the child's head wherever they are in the land.
 */
AFRAME.registerComponent('forestsky', {
  schema: {
    top: { type: 'color', default: '#8fcf8a' },
    low: { type: 'color', default: '#f2f6d6' },
    radius: { type: 'number', default: 240 },
  },

  init() {
    this.dome = skyDome({ top: this.data.top, low: this.data.low, radius: this.data.radius, reach: 1.7 });
    this.dome.userData.castShadow = false;
    this.dome.userData.receiveShadow = false;
    this.el.setObject3D('forestsky', this.dome);
  },

  tick() {
    const land = this.el.parentNode?.object3D;
    if (land) this.el.object3D.position.copy(land.position).negate();
    // "Eyes on me" blacks the sky out; this one goes dark with it.
    this.dome.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
  },

  remove() {
    this.dome.geometry.dispose();
    this.dome.material.dispose();
    this.el.removeObject3D('forestsky');
  },
});
