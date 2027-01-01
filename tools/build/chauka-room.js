// The kitchen of "Aloo Kachaloo" (app/src/builders/chauka*.js) as a photograph all round, taken from where the child
// stands: a home kitchen late in the afternoon, seen from the height of the worktop, sharp only near to us.
//   app/assets/textures/chauka_room.webp    all that is far: walls, window, shelf, brass, jars, chillies, the room behind.
//                                           Its middle has more dots than its sides (see `across` below)
//   app/assets/textures/chauka_glow.webp    the light on the worktop: colour, the light of the sky and the room; alpha (a half to 1),
//                                           where the low sun falls through the window
// Every ray of light is followed as it goes through the room (sun, sky in the window, off the walls, off the brass),
// some hundred times for each dot. The room is written here as numbers; its wood and plaster are photographs of the
// project (docs/CREDITS.md). Google Chrome is needed; it takes a few minutes:
//   node tools/build/chauka-room.js                    (SMALL=1: a small rough one; ONLY=room or glow; RAYS=how many; OUT=a folder)
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const SMALL = Boolean(process.env.SMALL), OUT = process.env.OUT ?? 'app/assets/textures', RAYS = Number(process.env.RAYS ?? (SMALL ? 48 : 420)), ONLY = process.env.ONLY ?? '';
const SIZE = process.env.WIDE ? [Number(process.env.WIDE), Number(process.env.WIDE) / 2] : SMALL ? [1024, 512] : [4096, 2048], GLOW = SMALL ? [128, 64] : [512, 256];

/** The measures the play shares (chauka-room-plan in chauka-place.js has the same numbers). */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
out vec4 result; uniform vec2 size; uniform float turn; uniform int what; uniform sampler2D wood; uniform sampler2D lime;
const float PI = 3.14159265;
const float TOP = 0.56, BACK = -4.4, LEFT = -3.3;            // the worktop, the wall behind it, the wall with the window
const vec3 EYE = vec3(0.0, 1.26, 0.22);
const vec3 SUN = vec3(-0.755, 0.355, 0.552);                  // towards the sun
const vec3 SUNLIGHT = vec3(1.0, 0.68, 0.36) * 13.0;
const float LENS = ${Number(process.env.LENS ?? 0.018).toFixed(4)};
uint seed; float rnd() { seed = seed * 747796405u + 2891336453u; uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u; w = (w >> 22u) ^ w; return float(w) / 4294967296.0; }
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); } float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return 0.5 * n2(p) + 0.27 * n2(p * 2.1 + 3.7) + 0.15 * n2(p * 4.3 + 9.1) + 0.08 * n2(p * 8.7 + 1.3); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float ell(vec3 p, vec3 r) { float k = length(p / r), q = length(p / (r * r)); return k * (k - 1.0) / max(q, 1e-5); }
float cap(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * h) - r; }

/* pots: turned shapes, the wall as thick as brass is; seen as a line in (radius, height) */
float taper(vec2 q, float y0, float y1, float r0, float r1) { return max((q.x - mix(r0, r1, clamp((q.y - y0) / (y1 - y0), 0.0, 1.0))) * 0.86, max(y0 - q.y, q.y - y1)); }
float pot(vec3 p, float R, float H, float neck, float lip) {
  // A lota: a round belly on a ring of a foot, a short neck, and a thick rolled rim (seen from below it must not spread like a cloth); hollow above.
  vec2 q = vec2(length(p.xz), p.y); float d = ell(p - vec3(0.0, H * 0.405, 0.0), vec3(R * 0.98, H * 0.4, R * 0.98)); d = smin(d, taper(q, 0.0, H * 0.07, R * 0.56, R * 0.5), 0.02);
  d = smin(d, taper(q, H * 0.66, H * 0.95, neck, neck), 0.09); d = smin(d, length(vec2(q.x - neck - lip * 0.4, q.y - H * 0.95)) - lip * 0.62, 0.035); return max(d, -max(q.x - neck + 0.04, H * 0.7 - q.y)); }
float jar(vec3 p, float R, float H) { vec2 q = vec2(length(p.xz), p.y); float s = q.y / H, line = R * (0.74 + 0.3 * sin(PI * clamp(s * 0.92 + 0.12, 0.0, 1.0)) - 0.24 * smoothstep(0.72, 0.95, s)); float d = max((q.x - line) * 0.8, max(-q.y, q.y - H)) - 0.012; float rim = length(vec2(q.x - R * 0.8, q.y - H)) - 0.035; d = min(d, rim); float lid = length(vec2(q.x, (q.y - H - 0.02) * 2.4)) - R * 0.84; lid = max(lid * 0.45, -(q.y - H)); float knob = length(vec3(p.x, p.y - H - R * 0.42, p.z)) - R * 0.17; return min(d, smin(lid, knob, 0.05)); }

const float SHELF = 2.66, FRONT = -3.5;
float tulsi(vec3 p) {
  // Three stems and many small leaves, on the sill.
  float d = 1e3; for (int i = 0; i < 5; i += 1) { float a = float(i) * 1.257 + 0.4; vec3 tip = vec3(sin(a) * 0.34, 1.1 + 0.2 * hash(float(i) + 3.0), cos(a) * 0.4); d = min(d, cap(p, vec3(0), tip, 0.014)); }
  for (int i = 0; i < 46; i += 1) { float f = float(i), a = f * 2.4, h = 0.28 + 1.05 * hash(f + 0.5), r = (0.12 + 0.34 * hash(f + 9.5)) * (0.5 + h * 0.6); vec3 c = vec3(sin(a) * r * 0.9, h, cos(a) * r * 1.1), q = p - c; float t = hash(f + 5.0) * 6.28, u = 0.5 * (hash(f + 6.0) - 0.5); q.xz = mat2(cos(t), -sin(t), sin(t), cos(t)) * q.xz; q.xy = mat2(cos(u), -sin(u), sin(u), cos(u)) * q.xy; d = min(d, ell(q, vec3(0.145, 0.018, 0.082)) * 0.8); } return d; }
vec2 pick(vec2 a, float d, float id) { return d < a.x ? vec2(d, id) : a; }
/** How far to the nearest thing, and what it is. */
vec2 room(vec3 p) {
  vec2 r = vec2(p.z - BACK, 1.0); r = pick(r, p.y + 5.2, 10.0); r = pick(r, 8.6 - p.y, 2.0); r = pick(r, 8.6 - p.x, 2.0); r = pick(r, 9.0 - p.z, 2.0);
  // The wall with two windows in it: a small one beside the wall behind, a large one beside us.
  float slab = p.x - LEFT, h1 = max(max(abs(p.z + 3.08) - 0.68, abs(p.y - 3.9) - 2.75), -(p.x + 6.0)), h2 = max(abs(p.z - 0.75) - 1.7, abs(p.y - 3.9) - 2.75); slab = max(max(slab, -(p.x + 4.3)), -min(h1, h2)); r = pick(r, slab, 1.0);
  if (p.x < LEFT + 1.0) {
    // Frames of old painted wood, and thin bars.
    vec3 q = vec3(p.x + 3.62, p.y - 3.9, p.z + 3.08); float f = max(box(q, vec3(0.09, 2.75, 0.68), 0.01), -box(q, vec3(0.4, 2.63, 0.57), 0.0)); f = min(f, box(q, vec3(0.05, 2.7, 0.045), 0.01)); f = min(f, box(vec3(q.x, abs(q.y) - 0.92, q.z), vec3(0.045, 0.045, 0.66), 0.01));
    q = vec3(p.x + 3.62, p.y - 3.9, p.z - 0.75); float g = max(box(q, vec3(0.09, 2.75, 1.7), 0.01), -box(q, vec3(0.4, 2.62, 1.57), 0.0)); g = min(g, box(vec3(q.x, q.y, abs(q.z) - 0.0), vec3(0.05, 2.7, 0.05), 0.01)); g = min(g, box(vec3(q.x, q.y - 1.35, q.z), vec3(0.045, 0.045, 1.66), 0.01)); r = pick(r, min(f, g), 8.0);
    // A tulsi in a clay pot on the sill.
    vec3 t = p - vec3(-3.58, 1.15, -2.98); float near = length(t - vec3(0, 0.95, 0)) - 1.15; if (near < 0.15) { vec2 c = vec2(length(t.xz), t.y); float w = max((c.x - 0.21 - 0.12 * clamp(c.y / 0.46, 0.0, 1.0)) * 0.95, max(-c.y, c.y - 0.46)); w = min(w, length(vec2(c.x - 0.33, clamp(c.y, 0.4, 0.47) - c.y)) - 0.028); r = pick(r, w, 6.0); r = pick(r, tulsi(t - vec3(0, 0.42, 0)), 9.0); } else r = pick(r, near, 9.0);
  }
  // The worktop with its cupboards, and a stone edge along the wall.
  float w = box(p - vec3(1.65, TOP - 0.11, -2.475), vec3(5.0, 0.11, 1.925), 0.03); r = pick(r, w, 3.0); r = pick(r, box(p - vec3(1.65, -2.6, -2.6), vec3(4.9, 2.95, 1.75), 0.02), 11.0);
  // The shelf.
  if (p.x > 0.4 && p.x < 6.2 && p.y > 0.9 && p.y < 4.6 && p.z < -2.9) {
    r = pick(r, box(p - vec3(2.95, SHELF - 0.05, -3.95), vec3(1.92, 0.05, 0.45), 0.012), 4.0); vec3 w3 = vec3(abs(p.x - 2.95) - 1.35, p.y - SHELF + 0.1, p.z - BACK); r = pick(r, max(max(abs(w3.x) - 0.045, -w3.z), max(w3.y, (w3.z / 0.68 - w3.y / 0.6 - 1.0) * 0.44)), 4.0);
    float b = pot(p - vec3(1.7, SHELF, -3.93), 0.43, 0.76, 0.25, 0.07); b = min(b, pot(p - vec3(2.56, SHELF, -3.94), 0.34, 0.61, 0.19, 0.058)); b = min(b, pot(p - vec3(3.25, SHELF, -3.9), 0.26, 0.47, 0.145, 0.048)); r = pick(r, b, 5.0);
    float j = jar(p - vec3(3.9, SHELF, -3.94), 0.31, 0.68); j = min(j, jar(p - vec3(4.5, SHELF, -3.92), 0.24, 0.5)); r = pick(r, j, 6.0);
    // Red chillies on a string, from the front of the shelf.
    vec3 c = p - vec3(3.55, SHELF - 0.02, FRONT + 0.06); float n = box(c + vec3(0, 0.62, 0), vec3(0.26, 0.66, 0.2), 0.05); if (n < 0.1) { r = pick(r, cap(c, vec3(0), vec3(0, -1.0, 0), 0.008), 12.0); for (int i = 0; i < 26; i += 1) { float f = float(i), a = f * 2.399, y = -0.16 - 0.036 * f; vec3 s = vec3(0, y, 0), m = s + vec3(sin(a) * 0.1, -0.05, cos(a) * 0.09), e = m + vec3(sin(a + 0.4) * (0.05 + 0.05 * hash(f)), -0.13 - 0.05 * hash(f + 2.0), cos(a + 0.4) * 0.05); float d = smin(cap(c, s, m, 0.024), cap(c, m, e, 0.019 * (1.0 - 0.45 * clamp((m.y - c.y) / 0.15, 0.0, 1.0))), 0.03); r = pick(r, d * 0.9, 7.0); } } else r = pick(r, n, 7.0);
  } else if (p.z < 3.0) { r = pick(r, max(0.12, box(p - vec3(3.3, 2.75, -3.6), vec3(2.8, 1.8, 0.68), 0.0)), 1.0); }
  // The room behind: a cupboard, a stool with a water pot, a door frame.
  if (p.x > 5.0 || p.z > 3.0) { r = pick(r, box(p - vec3(7.7, -0.6, 2.4), vec3(0.8, 4.6, 1.9), 0.03), 11.0); r = pick(r, box(p - vec3(-1.6, -3.6, 7.4), vec3(0.9, 0.08, 0.9), 0.03), 4.0); r = pick(r, box(vec3(abs(p.x + 1.6) - 0.75, p.y + 4.4, abs(p.z - 7.4) - 0.75), vec3(0.07, 0.8, 0.07), 0.02), 4.0); r = pick(r, pot(p - vec3(-1.6, -3.52, 7.4), 0.95, 1.7, 0.42, 0.16), 6.0); vec3 q = p - vec3(4.0, 0.0, 8.95); r = pick(r, max(box(q, vec3(2.2, 5.3, 0.2), 0.03), -box(q, vec3(1.9, 5.0, 1.0), 0.0)), 8.0); }
  else r = pick(r, max(0.1, min(5.05 - p.x, 3.05 - p.z)), 1.0);
  return r;
}
float dist(vec3 p) { return room(p).x; }
vec3 lean(vec3 p) { vec2 e = vec2(0.0012, -0.0012); return normalize(e.xyy * dist(p + e.xyy) + e.yyx * dist(p + e.yyx) + e.yxy * dist(p + e.yxy) + e.xxx * dist(p + e.xxx)); }
/** Where a ray meets something; what; or 0 if it leaves by the window or the door. */
float march(vec3 o, vec3 d, float far, out float t) {
  t = 0.004; for (int i = 0; i < 150; i += 1) { vec3 p = o + d * t; if (p.x < -4.6 || p.x > 9.5 || p.z > 9.6) return 0.0; vec2 r = room(p); if (r.x < 0.0007 * (1.0 + t * 0.3)) return r.y; t += r.x * 0.92; if (t > far) return 0.0; } return room(o + d * t).y; }
bool open(vec3 o, vec3 d, float far) { float t; return march(o, d, far, t) == 0.0; }
/** What is seen outside: a gold sky low down, blue higher, trees out of focus. */
vec3 sky(vec3 d) {
  float y = d.y, near = max(0.0, dot(d, SUN)); vec3 c = mix(vec3(1.0, 0.8, 0.52) * 5.2, vec3(0.62, 0.78, 1.0) * 3.4, smoothstep(0.05, 0.7, y)); c += vec3(1.0, 0.72, 0.38) * (5.0 * pow(near, 14.0) + 2.0 * pow(near, 3.0));
  vec2 q = vec2(atan(d.z, -d.x) * 6.0, y * 7.0); float t = fbm(q * 1.3) + 0.35 * fbm(q * 4.0), line = 0.1 + 0.32 * fbm(vec2(q.x * 0.7, 3.0)); float leaf = smoothstep(line + 0.06, line - 0.05, y + 0.1 * (t - 0.6)); c *= 1.55; vec3 green = mix(vec3(0.1, 0.2, 0.05), vec3(0.75, 0.85, 0.22), smoothstep(0.45, 1.0, t)) * 1.7; return mix(c, green, leaf * 0.92); }
const vec3 DOOR = vec3(1.0, 0.88, 0.72) * 5.0;
vec3 out0(vec3 o, vec3 d) { if (d.z > 0.0 && o.z + 0.0 < 9.0) { float t = (8.99 - o.z) / d.z; vec3 p = o + d * t; if (abs(p.x - 4.0) < 1.9 && abs(p.y) < 5.0) return DOOR; } return d.x < 0.0 ? sky(d) : vec3(0.0); }
struct Stuff { vec3 color; float rough; vec3 shine; bool metal; };
Stuff stuffOf(float id, inout vec3 n, vec3 p) {
  Stuff s = Stuff(vec3(0.6), 0.9, vec3(0.03), false);
  if (id < 1.5) {
    // Lime wash: cream above, a quiet green below, laid on by hand; worn a little.
    vec2 q = p.z < BACK + 0.02 ? p.xy : p.zy; float cloud = fbm(q * 0.8) - 0.5, fine = texture(lime, q * 0.35).r - 0.83, brush = n2(vec2(q.x * 3.0 + 2.0 * n2(q), q.y * 14.0)) - 0.5; float line = 2.36 + 0.02 * (n2(vec2(q.x * 3.0, 1.0)) - 0.5) + 0.008 * (n2(vec2(q.x * 17.0, 4.0)) - 0.5);
    vec3 up = vec3(0.86, 0.77, 0.60), low = vec3(0.42, 0.53, 0.38); s.color = mix(low, up, smoothstep(line - 0.006, line + 0.006, q.y)); s.color *= 1.0 + 0.2 * cloud + 0.9 * fine + 0.05 * brush; s.color = mix(s.color, vec3(0.2, 0.36, 0.33), smoothstep(0.022, 0.014, abs(q.y - line - 0.02)) * 0.75);
    float low0 = smoothstep(0.7, 0.0, q.y - TOP) * step(p.z, BACK + 0.02); s.color *= 1.0 - 0.22 * low0 * fbm(q * 3.0); vec2 e = vec2(0.03, 0.0); float h = fbm(q * 2.2), hx = fbm((q + e.xy) * 2.2), hy = fbm((q + e.yx) * 2.2); vec3 b = p.z < BACK + 0.02 ? vec3(h - hx, h - hy, 0.0) : vec3(0.0, h - hy, h - hx); n = normalize(n + b * 0.9); }
  else if (id < 2.5) s.color = vec3(0.72, 0.64, 0.5) * (0.9 + 0.2 * fbm(p.xy + p.zz));
  else if (id < 3.5) { s.color = vec3(0.085, 0.086, 0.078) * (0.8 + 0.4 * fbm(p.xz * 3.0)); s.shine = vec3(0.045); s.rough = 0.24 + 0.16 * fbm(p.xz * 5.0); }
  else if (id < 4.5) { vec2 q = abs(n.y) > 0.5 ? p.zx : p.yx; vec3 c = pow(texture(wood, vec2(q.x * 0.9 + 0.31, q.y * 0.42)).rgb, vec3(2.2)); s.color = c * vec3(1.5, 1.05, 0.72) * 1.25; s.rough = 0.6; }
  else if (id < 5.5) { s.metal = true; float a = n2(vec2(p.y * 23.0, p.x * 0.7 + 4.0)); s.shine = mix(vec3(0.95, 0.68, 0.29), vec3(0.70, 0.42, 0.16), 0.3 * fbm(p.xy * 2.6 + p.z * 2.0)); s.rough = 0.12 + 0.05 * a;
    // The belly is polished and has the windows in it; neck and rim are worn dull by hands, so that the rim is one ring and no row of bright folds.
    float k = p.z < -3.0 ? (p.y - SHELF) / (p.x < 2.17 ? 0.76 : p.x < 2.93 ? 0.61 : 0.47) : 0.0; s.rough = mix(s.rough, 0.62, smoothstep(0.66, 0.74, k)); s.shine *= mix(1.0, 0.42, smoothstep(0.68, 0.76, k) * smoothstep(0.9, 0.84, k)); s.shine *= mix(1.0, 1.15, smoothstep(0.88, 0.92, k)); n = normalize(n + vec3(0.0, 0.016 * sin(p.y * 260.0), 0.0) + 0.01 * (vec3(n2(p.yz * 5.0), n2(p.zx * 5.0), n2(p.xy * 5.0)) - 0.5)); }
  else if (id < 6.5) { float ring = n2(vec2(p.y * 46.0, 2.0)); s.color = vec3(0.50, 0.205, 0.095) * (0.72 + 0.5 * fbm(p.xy * 4.0 + p.z) + 0.12 * (ring - 0.5)); s.rough = 0.95; }
  else if (id < 7.5) { s.color = mix(vec3(0.42, 0.018, 0.008), vec3(0.16, 0.008, 0.006), fbm(p.xy * 7.0 + p.z * 5.0)); s.shine = vec3(0.05); s.rough = 0.3; }
  else if (id < 8.5) { float w = fbm(p.zy * vec2(9.0, 2.0) + p.x); s.color = mix(vec3(0.13, 0.33, 0.35), vec3(0.42, 0.33, 0.22), smoothstep(0.6, 0.75, w)) * (0.8 + 0.4 * n2(p.zy * vec2(40.0, 6.0))); s.rough = 0.55; s.shine = vec3(0.04); }
  else if (id < 9.5) { s.color = mix(vec3(0.075, 0.2, 0.035), vec3(0.2, 0.34, 0.07), n2(p.xy * 6.0 + p.z * 5.0)); s.rough = 0.5; s.shine = vec3(0.04); }
  else if (id < 10.5) { vec2 q = p.xz * 0.55, c = floor(q), f = abs(fract(q) - 0.5); float gap = smoothstep(0.47, 0.485, max(f.x, f.y)); s.color = mix(vec3(0.36, 0.17, 0.1) * (0.8 + 0.4 * hash2(c)), vec3(0.2, 0.16, 0.12), gap); s.rough = 0.5; s.shine = vec3(0.04); }
  else if (id < 11.5) { float x = abs(n.x) > 0.5 ? p.z : p.x, plank = floor(x / 0.62), in0 = fract(x / 0.62); vec3 c = pow(texture(wood, vec2(0.06 + 0.36 * in0, p.y * 0.19 + 0.37 * hash(plank))).rgb, vec3(2.2)); c = mix(vec3(0.115), c, 0.5); s.color = c * vec3(1.5, 0.86, 0.5) * (0.85 + 0.3 * hash(plank + 7.0)) * (1.0 - 0.75 * smoothstep(0.485, 0.497, abs(in0 - 0.5))); s.rough = 0.5; s.shine = vec3(0.04); }
  else s.color = vec3(0.4, 0.3, 0.18);
  s.color = clamp(s.color, 0.0, 0.9); return s; }
vec3 around(vec3 n) { float a = rnd() * 2.0 * PI, z = rnd() * 2.0 - 1.0, r = sqrt(max(0.0, 1.0 - z * z)); return normalize(n * 1.0001 + vec3(r * cos(a), r * sin(a), z)); }
vec3 tilted(vec3 n, float rough) { float a = rough * rough, u = rnd(), c = sqrt((1.0 - u) / (1.0 + (a * a - 1.0) * u)), s = sqrt(max(0.0, 1.0 - c * c)), f = rnd() * 2.0 * PI; vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, t); return normalize(n * c + (t * cos(f) + b * sin(f)) * s); }
/** The sun is a small round, a little soft from the haze. */
vec3 sunRay() { float a = rnd() * 2.0 * PI, r = 0.02 * sqrt(rnd()); vec3 t = normalize(cross(SUN, vec3(0, 1, 0))), b = cross(SUN, t); return normalize(SUN + t * cos(a) * r + b * sin(a) * r); }
/** Light that comes to a dull place straight from the sun, from the windows and from the door. */
vec3 straight(vec3 p, vec3 n) {
  vec3 l = vec3(0.0), s = sunRay(); float c = dot(n, s); if (c > 0.0 && open(p + n * 0.003, s, 30.0)) l += SUNLIGHT * c / PI * 1.0;
  // One place in one of the openings, each as often as it is large.
  float u = rnd(), v = rnd(), w = rnd(); vec3 q, m; float area; if (w < 0.24) { q = vec3(-4.2, 1.15 + 5.5 * v, -3.76 + 1.36 * u); m = vec3(1, 0, 0); area = 5.5 * 1.36 / 0.24; } else if (w < 0.76) { q = vec3(-4.2, 1.15 + 5.5 * v, -0.95 + 3.4 * u); m = vec3(1, 0, 0); area = 5.5 * 3.4 / 0.52; } else { q = vec3(2.1 + 3.8 * u, -5.0 + 10.0 * v, 8.99); m = vec3(0, 0, -1); area = 3.8 * 10.0 / 0.24; }
  vec3 d = q - p; float r2 = dot(d, d); d /= sqrt(r2); float a = dot(n, d), b = -dot(m, d); if (a > 0.0 && b > 0.0 && open(p + n * 0.003, d, sqrt(r2) - 0.02)) l += min(vec3(9.0), (w < 0.76 ? sky(d) : DOOR) * a * b * area / (PI * r2)); return l; }
vec3 follow(vec3 o, vec3 d, bool dull) {
  vec3 got = vec3(0.0), left = vec3(1.0);
  for (int i = 0; i < 6; i += 1) {
    float t, id = march(o, d, 40.0, t); if (id == 0.0) { if (!dull) got += left * min(vec3(i == 0 ? 60.0 : 14.0), out0(o, d)); break; }
    vec3 p = o + d * t; if (id == 2.0 && p.z > 8.97 && abs(p.x - 4.0) < 1.9 && abs(p.y) < 5.0) { if (!dull) got += left * DOOR; break; } vec3 n = lean(p); if (dot(n, d) > 0.0) n = -n; vec3 plain = n; Stuff s = stuffOf(id, n, p); if (dot(n, d) > -0.02) n = plain;
    float f = pow(1.0 - clamp(-dot(n, d), 0.0, 1.0), 5.0); vec3 F = s.shine + (max(vec3(1.0 - s.rough), s.shine) - s.shine) * f; float k = s.metal ? 1.0 : clamp(max(F.r, max(F.g, F.b)) * 1.6, 0.04, 0.8);
    if (rnd() < k) { vec3 h = tilted(n, s.rough), r = reflect(d, h); if (dot(r, plain) <= 0.0) break; left *= F / k; o = p + plain * 0.004; d = r; dull = false; }
    else { left *= s.color * (s.metal ? 0.0 : 1.0) / (1.0 - k); got += left * straight(p, n); d = around(n); o = p + plain * 0.004; dull = true; if (id == 9.0 && rnd() < 0.35) { d = -d; o = p - plain * 0.03; } }
    float q = max(left.r, max(left.g, left.b)); if (i > 2) { if (rnd() > q) break; left /= q; } } return got; }
/** The picture is finer in the middle: from a place across it (-1 to 1) to the way one looks. */
float across(float u) { return PI * u * (0.45 + 0.55 * u * u); }
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy); seed = uint(px.x) * 1973u + uint(px.y) * 9277u + uint(turn) * 26699u + 1u; for (int i = 0; i < 3; i += 1) rnd(); vec2 at = (gl_FragCoord.xy + vec2(rnd(), rnd()) - 0.5) / size;
  if (what == 0) {
    float lon = across(at.x * 2.0 - 1.0), lat = (at.y - 0.5) * PI; vec3 d = vec3(sin(lon) * cos(lat), sin(lat), -cos(lon) * cos(lat));
    // A lens that is sharp two metres away; what is far is soft.
    vec3 side = normalize(vec3(-d.z, 0.0, d.x) + vec3(1e-5)), up = cross(side, d); float a = rnd() * 2.0 * PI, r = LENS * sqrt(rnd()); vec3 o = EYE + (side * cos(a) + up * sin(a)) * r, f = EYE + d * 2.0; result = vec4(min(follow(o, normalize(f - o), false), vec3(40.0)), 1.0);
  } else {
    vec3 p = vec3(mix(LEFT, 6.65, at.x), TOP + 0.002, mix(BACK, -0.55, at.y)), n = vec3(0, 1, 0), l = vec3(0.0);
    vec3 d = around(n); l = min(follow(p + n * 0.003, d, true), vec3(9.0)); float u = rnd(), v = rnd(), w = rnd(); vec3 q, m; float area; if (w < 0.24) { q = vec3(-4.2, 1.15 + 5.5 * v, -3.76 + 1.36 * u); m = vec3(1, 0, 0); area = 5.5 * 1.36 / 0.24; } else if (w < 0.76) { q = vec3(-4.2, 1.15 + 5.5 * v, -0.95 + 3.4 * u); m = vec3(1, 0, 0); area = 5.5 * 3.4 / 0.52; } else { q = vec3(2.1 + 3.8 * u, -5.0 + 10.0 * v, 8.99); m = vec3(0, 0, -1); area = 3.8 * 10.0 / 0.24; }
    vec3 e = q - p; float r2 = dot(e, e); e /= sqrt(r2); float a = dot(n, e), b = -dot(m, e); if (a > 0.0 && b > 0.0 && open(p + n * 0.003, e, sqrt(r2) - 0.02)) l += min(vec3(9.0), (w < 0.76 ? sky(e) : DOOR) * a * b * area / (PI * r2)); result = vec4(l, open(p + n * 0.003, sunRay(), 30.0) ? 1.0 : 0.0);
  } }`;

/* ---- from light to a picture ---- */

/** The film curve the lesson is shown through (ACES, as three.js has it), so that what is far and what is near are of one piece. */
function film([r, g, b], bright) {
  const k = bright / 0.6, R = r * k, G = g * k, B = b * k, a = [0.59719 * R + 0.35458 * G + 0.04823 * B, 0.076 * R + 0.90834 * G + 0.01566 * B, 0.0284 * R + 0.13383 * G + 0.83777 * B].map((v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081));
  return [1.60475 * a[0] - 0.53108 * a[1] - 0.07367 * a[2], -0.10208 * a[0] + 1.10813 * a[1] - 0.00605 * a[2], -0.00327 * a[0] - 0.07276 * a[1] + 1.07602 * a[2]].map((v) => Math.max(0, Math.min(1, v)));
}
const seen = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** Single bright dots are drawn down to their neighbours; what is left of the grain is smoothed where the picture is soft. */
function calm(a, W, H) {
  const out = new Float32Array(a.length), at = (i, j) => (Math.max(0, Math.min(H - 1, j)) * W + ((i + W) % W)) * 4, L = (k) => 0.3 * a[k] + 0.6 * a[k + 1] + 0.1 * a[k + 2];
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const k = at(i, j), list = []; for (let y = -1; y <= 1; y += 1) for (let x = -1; x <= 1; x += 1) if (x || y) list.push(L(at(i + x, j + y))); list.sort((p, q) => p - q); const l = L(k), top = list[6] * 1.25 + 0.01, f = l > top ? top / l : 1; for (let c = 0; c < 4; c += 1) out[k + c] = a[k + c] * (c < 3 ? f : 1); }
  const two = Float32Array.from(out), R = W > 2000 ? 4 : 2, S = W > 2000 ? 0.09 : 0.14; for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const k = at(i, j), l = Math.log(0.02 + 0.3 * out[k] + 0.6 * out[k + 1] + 0.1 * out[k + 2]); let s = 0, r = 0, g = 0, b = 0; for (let y = -R; y <= R; y += 1) for (let x = -R; x <= R; x += 1) { const q = at(i + x, j + y), m = Math.log(0.02 + 0.3 * out[q] + 0.6 * out[q + 1] + 0.1 * out[q + 2]), w = Math.exp(-((m - l) ** 2) / (2 * S * S) - (x * x + y * y) / (R * R)); s += w; r += w * out[q]; g += w * out[q + 1]; b += w * out[q + 2]; } two[k] = r / s; two[k + 1] = g / s; two[k + 2] = b / s; }
  if (W <= 2000) return two;
  // Everything in this picture is out of focus, so a last soft pass along each side takes the grain and nothing else.
  const soft = (a, dx, dy) => { const o = new Float32Array(a.length); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const k = at(i, j), l = Math.log(0.02 + 0.3 * a[k] + 0.6 * a[k + 1] + 0.1 * a[k + 2]); let s = 0, r = 0, g = 0, b = 0; for (let n = -9; n <= 9; n += 1) { const q = at(i + n * dx, j + n * dy), m = Math.log(0.02 + 0.3 * a[q] + 0.6 * a[q + 1] + 0.1 * a[q + 2]), w = Math.exp(-((m - l) ** 2) / 0.05 - (n * n) / 36); s += w; r += w * a[q]; g += w * a[q + 1]; b += w * a[q + 2]; } o[k] = r / s; o[k + 1] = g / s; o[k + 2] = b / s; } return o; }; const even = (a, dx, dy) => { const o = new Float32Array(a.length), w = Array.from({ length: 13 }, (_, n) => Math.exp(-((n - 6) ** 2) / 13)), all = w.reduce((p, q) => p + q, 0); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const k = at(i, j); for (let c = 0; c < 3; c += 1) { let s = 0; for (let n = 0; n < 13; n += 1) s += w[n] * a[at(i + (n - 6) * dx, j + (n - 6) * dy) + c]; o[k + c] = s / all; } } return o; };
  // Last an even one, so that no edge is frayed.
  return even(even(soft(soft(two, 1, 0), 0, 1), 1, 0), 0, 1);
}
const KEEP = process.env.KEEP ?? OUT, light = async (name) => { const b = await fs.readFile(path.join(KEEP, name)); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
/** How bright the photograph is taken. */
const BRIGHT = Number(process.env.BRIGHT ?? 0.98);
async function develop() {
  if (ONLY !== 'glow') { const [W, H] = SIZE, a = calm(await light('chauka_room.f32'), W, H), out = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i += 1) film([a[i * 4] * 1.06, a[i * 4 + 1] * 0.985, a[i * 4 + 2] * 0.96], BRIGHT).forEach((v, c) => { out[i * 3 + c] = Math.max(0, Math.min(255, Math.round(seen(v) * 255 + Math.random() - 0.5))); }); await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 93, smartSubsample: true }).toFile(path.join(OUT, 'chauka_room.webp')); }
  if (ONLY !== 'room') {
    // Softened first, each number by itself. Alpha goes from a half to 1: a dot that is nearly clear would lose its colour on the way.
    const [W, H] = GLOW, raw = await light('chauka_glow.f32'), a = new Float32Array(raw.length), R = W > 200 ? 3 : 1, out = Buffer.alloc(W * H * 4); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) for (let c = 0; c < 4; c += 1) { let s = 0, n = 0; for (let y = -R; y <= R; y += 1) for (let x = -R; x <= R; x += 1) { const w = Math.exp(-(x * x + y * y) / (c < 3 ? R * R : 1.6)); s += w * raw[(Math.max(0, Math.min(H - 1, j + y)) * W + Math.max(0, Math.min(W - 1, i + x))) * 4 + c]; n += w; } a[(j * W + i) * 4 + c] = s / n; }
    for (let i = 0; i < W * H; i += 1) { for (let c = 0; c < 3; c += 1) out[i * 4 + c] = Math.round(255 * Math.sqrt(Math.min(1, (a[i * 4 + c] * BRIGHT) / 3))); out[i * 4 + 3] = 128 + Math.round(Math.min(1, a[i * 4 + 3]) * 127); } await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 92, alphaQuality: 96 }).toFile(path.join(OUT, 'chauka_glow.webp'));
  }
}
if (process.env.DEVELOP) { await develop(); process.exit(0); }

const data64 = async (file) => `data:image/png;base64,${(await sharp(file).resize(512, 512, { fit: 'fill' }).png().toBuffer()).toString('base64')}`;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage(); page.on('console', (m) => console.log(m.text())); page.on('pageerror', (e) => console.error(e.message)); await page.goto('about:blank');
  await page.evaluate(async ({ code, wood, lime }) => {
    const c = document.createElement('canvas'), g = c.getContext('webgl2'); window.g = g; if (!g.getExtension('EXT_color_buffer_float')) throw new Error('no float pictures'); g.getExtension('EXT_float_blend');
    const make = (type, text) => { const s = g.createShader(type); g.shaderSource(s, text); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s; }, p = g.createProgram(); g.attachShader(p, make(g.VERTEX_SHADER, '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }')); g.attachShader(p, make(g.FRAGMENT_SHADER, code)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); g.useProgram(p); window.p = p;
    for (const [n, name, src] of [[0, 'wood', wood], [1, 'lime', lime]]) { const im = new Image(); im.src = src; await im.decode(); const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.MIRRORED_REPEAT); g.uniform1i(g.getUniformLocation(p, name), n); }
    g.activeTexture(g.TEXTURE5);
    window.take = async (what, W, H, rays) => {
      const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, W, H, 0, g.RGBA, g.FLOAT, null); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.enable(g.SCISSOR_TEST); g.uniform2f(g.getUniformLocation(p, 'size'), W, H); g.uniform1i(g.getUniformLocation(p, 'what'), what);
      const S = 256, one = new Float32Array(4); let at = performance.now(); for (let r = 0; r < rays; r += 1) { g.uniform1f(g.getUniformLocation(p, 'turn'), r); for (let y = 0; y < H; y += S) for (let x = 0; x < W; x += S * 2) { g.scissor(x, y, S * 2, S); g.drawArrays(g.TRIANGLES, 0, 3); } g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, one); if (r % 16 === 15) await new Promise((q) => setTimeout(q, 0)); if (performance.now() - at > 15000) { console.log(`${r + 1} of ${rays}`); at = performance.now(); } }
      window.done = { W, H, rays }; const e = g.getError(); if (e) console.log('gl error', e);
    };
    window.part = (y, h) => { const { W, rays } = window.done, a = new Float32Array(W * h * 4), b = new Uint16Array(W * h * 4); g.readPixels(0, y, W, h, g.RGBA, g.FLOAT, a); for (let i = 0; i < a.length; i += 1) b[i] = Math.min(65535, Math.round(Math.sqrt(Math.max(0, a[i] / rays)) * 9000)); const u = new Uint8Array(b.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  }, { code: HEAD, wood: await data64('app/assets/textures/panghat_wood.jpg'), lime: await data64('app/assets/textures/plaster_color.jpg') });
  /** One picture as light, not yet as colour. */
  const take = async (what, [W, H], rays) => { const at = Date.now(); await page.evaluate(([a, w, h, r]) => window.take(a, w, h, r), [what, W, H, rays]); const all = new Float32Array(W * H * 4), step = 128; for (let y = 0; y < H; y += step) { const b = Buffer.from(await page.evaluate(([a, h]) => window.part(a, h), [y, Math.min(step, H - y)]), 'base64'), u = new Uint16Array(b.buffer, b.byteOffset, b.length / 2); for (let j = 0; j < Math.min(step, H - y); j += 1) for (let i = 0; i < W * 4; i += 1) all[(H - 1 - y - j) * W * 4 + i] = (u[j * W * 4 + i] / 9000) ** 2; } console.log(`${W} x ${H}, ${rays} rays a dot: ${Math.round((Date.now() - at) / 1000)} s`); return all; };
  await fs.mkdir(OUT, { recursive: true });
  if (ONLY !== 'glow') { const a = await take(0, SIZE, RAYS); await fs.writeFile(path.join(KEEP, 'chauka_room.f32'), Buffer.from(a.buffer)); }
  if (ONLY !== 'room') { const a = await take(1, GLOW, RAYS * 3); await fs.writeFile(path.join(KEEP, 'chauka_glow.f32'), Buffer.from(a.buffer)); }
} finally { await browser.close(); }
await develop();
