#!/usr/bin/env node
/**
 * Make the kolam (rangoli) roller: the small brass drum with holes, on a wire
 * fork and a wooden handle, that is filled with powder and rolled along the
 * floor to leave a band of pattern.
 *
 *   node tools/build/kolamroller.js     writes raw/realkolamroller.glb and its record
 *   npm run content:std realkolamroller
 *   npm run content:library
 *
 * No free model shows one (Sketchfab and Poly Haven searched, 2026-12-28), so
 * it is built here at its real size. The numbers are those of the rollers
 * sold today: a drum about 1.5 inches across and 4 inches long (38 mm by
 * 100 mm), a cap at each end, and a wire fork from the two caps to a handle.
 *
 * The holes are painted on the drum and pressed in with a normal map; they
 * are not cut through.
 *
 * The drum lies on the floor along x, its base on y = 0, and shows its
 * pattern to +z. The handle rises behind it, as it is held when rolling.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { Part, bumps, linear, picture, write } from '../lib/makemesh.js';
import { RAW_DIR, ROOT } from '../lib/paths.js';

const ID = 'realkolamroller';

const R = 0.019; // the drum: 38 mm across
const L = 0.1; // and 100 mm long
const TILT = (32 * Math.PI) / 180; // how steeply the handle rises
const BRASS = { base: '#b5892f', light: '#e6c877', dark: '#6a4d14', hole: '#1c1306' };

/** The drum's skin, unrolled: `W` goes once round it, `H` along it. Returns the holes as [x, y] in pixels. */
function holes(W, H) {
  const out = [];
  const waves = 4, period = W / waves, mid = H / 2, reach = H * 0.3;
  // A straight ring of holes near each end.
  for (let i = 0; i < 40; i += 1) for (const y of [H * 0.075, H * 0.925]) out.push([(i + 0.5) * (W / 40), y]);
  // Two waves crossing each other, a chain of pointed ovals round the drum.
  const steps = 14;
  for (let k = 0; k < waves; k += 1) {
    for (let i = 0; i < steps; i += 1) {
      const x = k * period + (i / steps) * period;
      const s = Math.sin((i / steps) * Math.PI * 2) * reach;
      out.push([x, mid + s]);
      if (i % (steps / 2) !== 0) out.push([x, mid - s]); // where the waves cross, one hole, not two
    }
    // A flower of holes in the middle of each oval, and one hole above and below each crossing.
    for (const cx of [k * period + period * 0.25, k * period + period * 0.75]) {
      out.push([cx, mid]);
      for (let p = 0; p < 6; p += 1) out.push([cx + Math.cos((p / 6) * Math.PI * 2) * H * 0.075, mid + Math.sin((p / 6) * Math.PI * 2) * H * 0.075]);
    }
    for (const cx of [k * period, k * period + period / 2]) for (const dy of [-0.2, 0.2]) out.push([cx, mid + dy * H]);
  }
  return out;
}

async function drumPictures() {
  const W = 1024, H = 864, r = 13; // 119 mm round, 100 mm along: a hole about 3 mm
  const dots = holes(W, H);
  // Brushed brass: fine lines round the drum, lighter and darker.
  const lines = [];
  for (let i = 0; i < 70; i += 1) {
    const y = ((i * 131) % 864) + 0.5;
    lines.push(`<rect x="0" y="${y}" width="${W}" height="${1 + (i % 3)}" fill="${i % 2 ? BRASS.light : BRASS.dark}" opacity="${0.1 + (i % 4) * 0.03}"/>`);
  }
  const colour = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="${BRASS.base}"/>
    ${lines.join('')}
    <rect x="0" y="${H * 0.03}" width="${W}" height="4" fill="${BRASS.dark}" opacity="0.6"/>
    <rect x="0" y="${H * 0.97 - 4}" width="${W}" height="4" fill="${BRASS.dark}" opacity="0.6"/>
    ${dots.map(([x, y]) => `<circle cx="${x}" cy="${y + 2}" r="${r + 2.5}" fill="${BRASS.light}" opacity="0.8"/><circle cx="${x}" cy="${y}" r="${r + 1.5}" fill="${BRASS.dark}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${BRASS.hole}"/>`).join('')}
  </svg>`;
  const height = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="#a0a0a0"/>
    ${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000000"/>`).join('')}
  </svg>`;
  return { map: await picture(colour), normal: await bumps(height, 5), count: dots.length };
}

const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n); };

/** A round rod from `a` to `b`, in any direction, its ends shut. (`Part.tube` only runs along x, y or z.) */
function rod(part, a, b, radius, segments = 12) {
  const along = unit(sub(b, a));
  const u = unit(cross(Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], along));
  const v = cross(along, u);
  const at = (end, c, s) => end.map((p, i) => p + (u[i] * c + v[i] * s) * radius);
  for (let i = 0; i < segments; i += 1) {
    const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const n0 = u.map((p, k) => p * c0 + v[k] * s0), n1 = u.map((p, k) => p * c1 + v[k] * s1);
    const base = part.vertex(at(a, c0, s0), n0, [0, 0]);
    part.vertex(at(a, c1, s1), n1, [0, 0]);
    part.vertex(at(b, c1, s1), n1, [0, 0]);
    part.vertex(at(b, c0, s0), n0, [0, 0]);
    part.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  for (const [end, sign] of [[b, 1], [a, -1]]) {
    const n = along.map((p) => p * sign);
    const mid = part.vertex(end, n, [0, 0]);
    for (let i = 0; i <= segments; i += 1) part.vertex(at(end, Math.cos((i / segments) * Math.PI * 2), Math.sin((i / segments) * Math.PI * 2)), n, [0, 0]);
    for (let i = 0; i < segments; i += 1) part.idx.push(...(sign > 0 ? [mid, mid + 1 + i, mid + 2 + i] : [mid, mid + 2 + i, mid + 1 + i]));
  }
  return part;
}

const { map, normal, count } = await drumPictures();

// The drum's skin, with the holes.
const drum = new Part({ name: 'kolamroller-drum', metal: 0.6, rough: 0.42, map, normal });
drum.tube('x', [0, R, 0], R, L, { segments: 48, ends: false });

// Plain brass: a cap at each end, a little wider than the drum, and the boss the wire goes through.
const brass = new Part({ name: 'kolamroller-brass', metal: 0.6, rough: 0.42, color: linear(BRASS.base) });
for (const side of [-1, 1]) {
  brass.tube('x', [side * (L / 2 + 0.001), R, 0], R + 0.0012, 0.008, { segments: 48 });
  brass.tube('x', [side * (L / 2 + 0.0065), R, 0], 0.0045, 0.003, { segments: 20 });
}

// The wire: an axle through the drum, and a fork from its two ends that closes to the handle.
const wire = new Part({ name: 'kolamroller-wire', metal: 0.6, rough: 0.4, color: linear('#7d858c') });
const X = L / 2 + 0.011; // where the wire turns, outside each cap
/** A point `far` along the handle from the axle, `across` to the side. */
const up = (far, across = 0) => [across, R + Math.sin(TILT) * far, -Math.cos(TILT) * far];
const WIRE = 0.0016;
rod(wire, [-X - 0.002, R, 0], [X + 0.002, R, 0], WIRE, 10);
for (const side of [-1, 1]) {
  rod(wire, up(0, side * X), up(0.034, side * X), WIRE, 10);
  rod(wire, up(0.034, side * X), up(0.088, side * 0.004), WIRE, 10);
}
rod(wire, up(0.086), up(0.108), WIRE * 1.6, 10);

// The handle: turned wood, a brass ring where the wire goes in.
const wood = new Part({ name: 'kolamroller-wood', rough: 0.75, color: linear('#7a4a26') });
rod(wood, up(0.104), up(0.112), 0.0062, 20);
rod(wood, up(0.112), up(0.19), 0.0085, 20);
rod(wood, up(0.19), up(0.196), 0.0068, 20);
rod(brass, up(0.098), up(0.106), 0.0068, 20);

const parts = [drum, brass, wire, wood];
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const part of parts) for (let i = 0; i < part.pos.length; i += 1) { min[i % 3] = Math.min(min[i % 3], part.pos[i]); max[i % 3] = Math.max(max[i % 3], part.pos[i]); }
const size = max.map((v, i) => v - min[i]);
const longest = Math.round(Math.max(...size) * 1000) / 1000;

const file = path.join(RAW_DIR, `${ID}.glb`);
await write(file, parts);
const meta = {
  id: ID,
  source: 'Made for this project — tools/build/kolamroller.js',
  licence: 'CC0',
  url: '',
  targetHeight: longest,
  fit: 'longest',
  yaw: 0,
  metallic: true,
  note: 'No free model shows it (searched Sketchfab: kolam roller, rangoli roller, rangoli, kolam, rangoli stencil, pattern roller, muggu, brass roller; and Poly Haven; 2026-12-28). Built by code at the size of the rollers sold today: a brass drum 38 mm across and 100 mm long, on a wire fork and a wooden handle. The holes are painted and pressed in, not cut through.',
};
await fs.writeFile(path.join(RAW_DIR, `${ID}.meta.json`), `${JSON.stringify(meta, null, 2)}\n`);
const faces = parts.reduce((n, part) => n + part.idx.length / 3, 0);
console.log(`${path.relative(ROOT, file)}  ${size.map((v) => `${(v * 100).toFixed(1)} cm`).join(' × ')} (wide × tall × deep), ${faces} faces, ${count} holes`);
