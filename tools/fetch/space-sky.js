#!/usr/bin/env node
/**
 * Station 1 helper — the sky round the solar system, and the Earth's clouds.
 *
 * The first sky was Solar System Scope's star plate. It is a fine plate and a
 * very dark one: a grey-blue smudge where the Milky Way should be. What the
 * land needed was the Milky Way as it is in a long photograph — a warm glow
 * with brown lanes of dust across it — and nothing we could paint by hand
 * looks like that.
 *
 * NASA publishes exactly that picture: the Scientific Visualization Studio's
 * "Deep Star Maps 2020", built from the Gaia catalogue. It comes as the Milky
 * Way glow ON ITS OWN, with no stars in it, which is what we want — the stars
 * are drawn by the app as real points of light (see `starfield` in
 * builders/space.js), and a star that is in the picture as well would be a
 * blurred blob beside every sharp one.
 *
 * Three things are done to it here, once, on a laptop, so the headset does
 * none of them:
 *
 * - **The grain is taken out.** The map is built by counting stars, and where
 *   there are few to count it is speckled, pixel by pixel, like a photograph
 *   taken in the dark. Stretched round a sky that speckle is a fizz over all
 *   of it. The dim parts are smoothed until it is gone; the bright parts,
 *   where the dust lanes are, are left nearly as sharp as they came.
 * - **The floor is cut off.** What is left of the faint grey everywhere would
 *   be a fog on a headset's screen, which cannot show true black. Everything
 *   under the black point becomes black.
 * - **A little colour is put in the empty parts.** Teal, violet and a warm
 *   rose, as soft clouds, far fainter than the Milky Way. Real space has such
 *   clouds; these are placed by hand, to be looked at, and are not a map of
 *   anything.
 * - **It is shrunk to what ships**: 4096 pixels round the whole sky.
 *
 * The cloud map for the Earth is Solar System Scope's, like the other planet
 * maps, and is only resized.
 *
 * As everywhere in intake: the source and the licence are written down beside
 * the download, at the moment of download (the `.meta.json` sidecars).
 *
 * Needs `sips`, which every Mac has, to read NASA's EXR file.
 *
 * Usage:
 *   node tools/fetch/space-sky.js
 *   node tools/fetch/space-sky.js --force      download again
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import sharp from 'sharp';

import { APP_DIR, RAW_DIR, relative } from '../lib/paths.js';

const run = promisify(execFile);

const rawDir = path.join(RAW_DIR, 'planets');
const outDir = path.join(APP_DIR, 'assets', 'planets');
const force = process.argv.includes('--force');

const WIDTH = 4096;
const HEIGHT = WIDTH / 2;

/**
 * Where the sky is turned to in the land (the same three numbers as the
 * `starfield` prop in app/stages/solar.json). Only used here to say where the
 * colour clouds go as the child sees them; the Milky Way itself is turned by
 * the app.
 */
const SKY = { coreAzimuth: 34, coreElevation: -30, bandRoll: -46 };

/**
 * The colour clouds: where (degrees right of straight ahead, degrees up), how
 * wide, what colour, how strong. Strength 1 would be as bright as the screen
 * goes; these stay far under the Milky Way's own glow.
 */
const CLOUDS = [
  { az: -38, el: 16, spread: 42, colour: [0.10, 0.62, 0.58], strength: 0.27, seed: 11 }, // teal, front left
  { az: 62, el: 34, spread: 36, colour: [0.42, 0.26, 0.86], strength: 0.25, seed: 23 }, // violet, up to the right
  { az: 8, el: 58, spread: 30, colour: [0.12, 0.50, 0.72], strength: 0.16, seed: 37 }, // blue-teal, overhead
  { az: -4, el: -26, spread: 30, colour: [0.08, 0.56, 0.40], strength: 0.17, seed: 29 }, // green, low in front
  { az: 128, el: 6, spread: 38, colour: [0.08, 0.58, 0.50], strength: 0.21, seed: 41 }, // green-teal, right and behind
  { az: -140, el: 22, spread: 40, colour: [0.50, 0.24, 0.78], strength: 0.21, seed: 53 }, // violet, left and behind
  { az: 178, el: -18, spread: 34, colour: [0.80, 0.34, 0.30], strength: 0.14, seed: 67 }, // warm rose, behind
  { az: -84, el: -30, spread: 30, colour: [0.74, 0.40, 0.22], strength: 0.12, seed: 71 }, // amber, low on the left
];

async function main() {
  await fs.mkdir(rawDir, { recursive: true });
  await fs.mkdir(outDir, { recursive: true });

  await milkyWay();
  await earthClouds();

  console.log('\nCredit is generated from the sidecars — run npm run content:library and content:credits.');
}

async function download(url, file) {
  if (!force && (await exists(file))) return false;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} → ${response.status}`);
  await fs.writeFile(file, Buffer.from(await response.arrayBuffer()));
  return true;
}

async function milkyWay() {
  const exr = path.join(rawDir, 'milkyway_2020_4k.exr');
  const png = path.join(rawDir, 'milkyway_2020_4k.png');
  const shipped = path.join(outDir, 'milkyway.webp');

  const fresh = await download('https://svs.gsfc.nasa.gov/vis/a000000/a004800/a004851/milkyway_2020_4k.exr', exr);
  if (fresh || !(await exists(png))) await run('sips', ['-s', 'format', 'png', exr, '--out', png]);

  // Two copies: one barely smoothed, for where the Milky Way is bright, and
  // one smoothed hard, for where it is not. See "the grain" above.
  const sized = () => sharp(png).resize(WIDTH, HEIGHT, { fit: 'fill' }).removeAlpha();
  const crisp = calmPoles(await sized().blur(0.8).raw().toBuffer(), 1);
  const calm = calmPoles(await sized().blur(4.5).raw().toBuffer(), 5);
  const tint = await clouds();

  // A plain random number per pixel, the same every run: a grain of less than
  // one step of brightness. Without it the faint colour clouds, which change
  // by a step every few hundred pixels, show their steps as bands.
  let seed = 20261216;
  const grain = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const BLACK = 15; // everything this dim or dimmer is black
  const GAIN = 1.22;
  const SATURATE = 1.3;
  // The wide grey halo round the Milky Way is pulled down and its bright
  // middle left alone: a glowing band on a black sky, not a grey sky.
  const deepen = (level) => 255 * (Math.min(255, level) / 255) ** 1.22;

  const out = Buffer.alloc(WIDTH * HEIGHT * 3);
  for (let i = 0; i < WIDTH * HEIGHT; i += 1) {
    // How bright the sky is hereabouts decides which copy is used.
    const about = 0.3 * calm[i * 3] + 0.59 * calm[i * 3 + 1] + 0.11 * calm[i * 3 + 2];
    const keep = smooth(BLACK + 14, BLACK + 60, about);
    const from = (channel) => calm[i * 3 + channel] + (crisp[i * 3 + channel] - calm[i * 3 + channel]) * keep;

    let r = deepen(Math.max(0, from(0) - BLACK) * GAIN);
    let g = deepen(Math.max(0, from(1) - BLACK) * GAIN);
    let b = deepen(Math.max(0, from(2) - BLACK) * GAIN);

    // Richer browns and ambers: push each colour away from the grey it sits on.
    const grey = 0.3 * r + 0.59 * g + 0.11 * b;
    r = grey + (r - grey) * SATURATE;
    g = grey + (g - grey) * SATURATE;
    b = grey + (b - grey) * SATURATE;

    // The clouds show where the sky is empty and give way where the Milky Way
    // is, or its dark lanes fill up with teal.
    const room = 1 - Math.min(1, grey / 90);
    const n = grain() - 0.5;
    out[i * 3] = clamp(r + tint[i * 3] * room + n);
    out[i * 3 + 1] = clamp(g + tint[i * 3 + 1] * room + n);
    out[i * 3 + 2] = clamp(b + tint[i * 3 + 2] * room + n);
  }

  await sharp(out, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } }).webp({ quality: 94, effort: 6 }).toFile(shipped);

  await sidecar('milkyway', {
    source: 'NASA/Goddard Space Flight Center Scientific Visualization Studio — Deep Star Maps 2020 (milkyway_2020_4k.exr); Gaia DR2: ESA/Gaia/DPAC',
    licence: 'Public domain (NASA) — credit requested',
    url: 'https://svs.gsfc.nasa.gov/4851',
    notes: 'the Milky Way with no stars in it, in sky (celestial) coordinates; grain smoothed, black point cut, colour clouds added by tools/fetch/space-sky.js; ships as WebP in app/assets/planets/',
  });

  const { size } = await fs.stat(shipped);
  console.log(`  ✓ milkyway      ${WIDTH}px  ${(size / 1024).toFixed(0)} KB  public domain (NASA)`);
}

/**
 * Smooth the top and bottom of the map sideways, more and more towards the edge.
 *
 * A flat map of a ball gives the same number of pixels to every row, and the
 * rows at the top and bottom go round a smaller and smaller circle of sky: at
 * the very edge, four thousand pixels all meet at one point. Speckle that is
 * round near the middle of the map is, up there, thin wedges, and the pole of
 * the sky had a dark star of streaks round it. Smoothing each row by the same
 * width ON THE SKY — which is more and more pixels as the row shrinks — takes
 * the wedges out. `width` is in pixels, as it would be at the middle.
 */
function calmPoles(pixels, width) {
  const row = new Float64Array(WIDTH * 3);

  // The map's first row is nearly black, a rim left by whoever made it.
  pixels.copy(pixels, 0, WIDTH * 3, WIDTH * 6);

  for (let y = 0; y < HEIGHT; y += 1) {
    const shrink = Math.cos(Math.PI / 2 - ((y + 0.5) / HEIGHT) * Math.PI);
    if (shrink > 0.6) continue;
    const reach = Math.min(WIDTH / 2 - 1, Math.round(width / shrink));
    const start = y * WIDTH * 3;

    // A running average round the row, done twice: once is a hard-edged
    // smear, twice is a soft one.
    for (let pass = 0; pass < 2; pass += 1) {
      for (let channel = 0; channel < 3; channel += 1) {
        let sum = 0;
        for (let x = -reach; x <= reach; x += 1) sum += pixels[start + ((x + WIDTH) % WIDTH) * 3 + channel];
        for (let x = 0; x < WIDTH; x += 1) {
          row[x * 3 + channel] = sum / (reach * 2 + 1);
          sum += pixels[start + ((x + reach + 1) % WIDTH) * 3 + channel] - pixels[start + ((x - reach + WIDTH) % WIDTH) * 3 + channel];
        }
      }
      for (let i = 0; i < WIDTH * 3; i += 1) pixels[start + i] = row[i];
    }
  }

  return pixels;
}

/**
 * The colour clouds, as a picture the size of the sky: red, green, blue, 0–255.
 *
 * Worked out small and stretched, because a cloud has no fine detail and the
 * stretch is what makes it soft. The pattern is read off a ball, not off the
 * flat picture: a pattern laid on the flat picture is pinched to a point at
 * the top and bottom of the sky and has a seam down the back.
 */
async function clouds() {
  const w = 1024, h = 512;
  const small = Buffer.alloc(w * h * 3);
  const toView = skyTurn();

  for (let y = 0; y < h; y += 1) {
    const dec = Math.PI / 2 - ((y + 0.5) / h) * Math.PI;
    for (let x = 0; x < w; x += 1) {
      // The plate's own direction for this pixel (see `starfield`)…
      const ra = (0.5 - (x + 0.5) / w) * Math.PI * 2;
      const local = [-Math.cos(ra) * Math.cos(dec), Math.sin(dec), Math.sin(ra) * Math.cos(dec)];
      // …and where the child sees that part of the sky.
      const d = apply(toView, local);

      let r = 0, g = 0, b = 0;
      for (const cloud of CLOUDS) {
        const centre = direction(cloud.az, cloud.el);
        const apart = Math.acos(Math.max(-1, Math.min(1, d[0] * centre[0] + d[1] * centre[1] + d[2] * centre[2]))) * 180 / Math.PI;
        const near = Math.exp(-((apart / cloud.spread) ** 2));
        if (near < 0.01) continue;
        // Wisps, not a disc: the cloud is only there where the pattern is high.
        const wisp = fbm(d[0] * 2.1 + cloud.seed, d[1] * 2.1 - cloud.seed, d[2] * 2.1 + cloud.seed * 0.5);
        const amount = near * smooth(0.34, 0.78, wisp) * cloud.strength * 255;
        r += cloud.colour[0] * amount; g += cloud.colour[1] * amount; b += cloud.colour[2] * amount;
      }
      const i = (y * w + x) * 3;
      small[i] = clamp(r); small[i + 1] = clamp(g); small[i + 2] = clamp(b);
    }
  }

  return sharp(small, { raw: { width: w, height: h, channels: 3 } }).resize(WIDTH, HEIGHT, { kernel: 'cubic' }).blur(6).raw().toBuffer();
}

/** Straight ahead is -z, right is +x, up is +y: the child's own view. */
function direction(azimuth, elevation) {
  const az = azimuth * Math.PI / 180, el = elevation * Math.PI / 180;
  return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
}

/**
 * The turn that takes the plate's own directions to the child's view: the
 * middle of the Milky Way to where `SKY` says, the band leaning as it says.
 * The same sum as `skyTurn` in builders/space.js; keep the two in step.
 */
function skyTurn() {
  const rad = Math.PI / 180;
  const galactic = (ra, dec) => [-Math.cos(ra * rad) * Math.cos(dec * rad), Math.sin(dec * rad), Math.sin(ra * rad) * Math.cos(dec * rad)];
  const core = galactic(266.405, -28.936);
  const pole = galactic(192.859, 27.128);

  const p = direction(SKY.coreAzimuth, SKY.coreElevation);
  const right = unit(cross(p, [0, 1, 0]));
  const up = cross(right, p);
  const roll = SKY.bandRoll * rad;
  const along = [0, 1, 2].map((i) => Math.cos(roll) * right[i] + Math.sin(roll) * up[i]);
  const normal = unit(cross(p, along));

  // Columns: where the plate's three own axes end up.
  const a = [core, cross(pole, core), pole];
  const b = [p, cross(normal, p), normal];
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let row = 0; row < 3; row += 1) for (let col = 0; col < 3; col += 1) for (let k = 0; k < 3; k += 1) m[row][col] += b[k][row] * a[k][col];
  return m;
}

const apply = (m, v) => [0, 1, 2].map((row) => m[row][0] * v[0] + m[row][1] * v[1] + m[row][2] * v[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v); return v.map((n) => n / l); };
const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A soft random pattern in space, 0–1: five layers, each twice as fine and half as strong. */
function fbm(x, y, z) {
  let sum = 0, size = 0.5, total = 0;
  for (let octave = 0; octave < 5; octave += 1) {
    sum += size * noise(x, y, z);
    total += size;
    x *= 2.03; y *= 2.03; z *= 2.03; size *= 0.5;
  }
  return sum / total;
}

function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const at = (i, j, k) => hash(xi + i, yi + j, zi + k);
  const mix = (a, b, t) => a + (b - a) * t;
  return mix(
    mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v),
    mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v),
    w
  );
}

function hash(x, y, z) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

async function earthClouds() {
  const original = path.join(rawDir, '2k_earth_clouds.jpg');
  const shipped = path.join(outDir, 'earth-clouds.webp');

  await download('https://www.solarsystemscope.com/textures/download/2k_earth_clouds.jpg', original);

  // One channel is all it is: white where there is cloud, black where not.
  await sharp(original).resize(1024, 512, { fit: 'fill' }).greyscale().webp({ quality: 80 }).toFile(shipped);

  await sidecar('earth-clouds', {
    source: 'Solar System Scope — solarsystemscope.com/textures — 2k_earth_clouds.jpg',
    licence: 'CC-BY',
    url: 'https://www.solarsystemscope.com/textures/',
    notes: 'equirectangular cloud cover, white on black; ships as WebP in app/assets/planets/',
  });

  const { size } = await fs.stat(shipped);
  console.log(`  ✓ earth-clouds  1024px  ${(size / 1024).toFixed(0)} KB  CC-BY`);
}

async function sidecar(id, { source, licence, url, notes }) {
  await fs.writeFile(
    path.join(rawDir, `${id}.meta.json`),
    `${JSON.stringify({ id: `planet-${id}`, source, licence, url, maps: ['color'], notes }, null, 2)}\n`,
    'utf8'
  );
}

async function exists(file) {
  return fs.access(file).then(() => true, () => false);
}

await main();
console.log(`Written to ${relative(outDir)}.`);
