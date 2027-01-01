/**
 * The traffic of "Safe on the road": a yellow and black auto-rickshaw with its driver, a small car, a bus with
 * children in it. Each is one net (sadak-forge.js) that looks along -x, its wheels on the ground at y 0, and one more
 * thin layer for its glass.
 *
 * PAINT. The colours, the edges of windows and doors, the lines and handles are worked out in the shader from the
 * place on the body, so they stay sharp however near one looks; the sheet metal itself is a smooth shell. A window is a
 * real hole: one sees the driver through it.
 *
 * LIFE. `show` tells a vehicle how far it has gone (its wheels turn), how it nods when it brakes, how its engine trembles, which
 * of its lamps are lit and whither its driver looks. Where it goes is in sadak-traffic.js.
 */
import { shadowOf } from './bhedbaada-light.js';
import { Forge } from './sadak-forge.js';
import { TAU, U, V, clamp01, quiet, smooth } from './sadak-stuff.js';

const HEAD = `
float rb(vec2 p, vec2 c, vec2 h, float r) { vec2 q = abs(p - c) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float inn(float d) { return clamp(0.5 - d / max(fwidth(d), 0.0008), 0.0, 1.0); }
float line(float d, float w) { return inn(abs(d) - w); }
float most(float a, float b, float k) { return log(exp(k * a) + exp(k * b)) / k; }
/** What the body is at p: colour, how rough, how much bare metal, the open doors and arches, the glass, the brake glass. */
struct Skin { vec3 c; float rough; float metal; float hole; float pane; float tail; };
`;
/** The cyclist is made in sadak-ride.js; here is only how much room he takes. */
/** Each vehicle: how long, wide and high it is, where its wheels are [x, radius, z], its lamps, its shell and its paint. */
export const KINDS = {
  cycle: { long: 1.66, wide: 0.5, high: 1.72, wheels: [[0, 0.33]], tail: [0.62, 0.62, 0.05], lamp: [-0.62, 0.86, 0] },
  auto: {
    long: 2.12, wide: 1.0, high: 1.54, wheels: [[-0.76, 0.2, 0, 0.1], [0.6, 0.2, 0.43, 0.1], [0.6, 0.2, -0.43, 0.1]], tail: [1.0, 0.56, 0.42], lamp: [-1.06, 0.66, 0], panes: [0.94, 1.33, -0.43, 0.84],
    shell: { belt: 0.9, top: 1.54, lean: 0.1, corner: 4.6, rows: [[-1.045, 0.5, 0.56, 0.02, 2], [-1.035, 0.4, 0.66, 0.16, 2.2], [-1.0, 0.33, 0.74, 0.26, 2.4], [-0.93, 0.33, 0.82, 0.35, 2.7], [-0.84, 0.34, 0.885, 0.42, 3.1], [-0.76, 0.34, 0.93, 0.455, 3.5], [-0.68, 0.32, 1.09, 0.475, 3.8], [-0.6, 0.25, 1.25, 0.485, 4.2], [-0.53, 0.25, 1.375, 0.49, 4.4], [-0.45, 0.25, 1.45, 0.495], [-0.3, 0.25, 1.5, 0.5], [0, 0.25, 1.535, 0.5], [0.4, 0.25, 1.535, 0.5], [0.7, 0.26, 1.5, 0.5], [0.86, 0.28, 1.44, 0.49], [0.95, 0.31, 1.36, 0.47], [1.0, 0.37, 1.24, 0.43], [1.025, 0.5, 1.06, 0.35], [1.03, 0.7, 0.86, 0.1]] },
    paint: `
  vec3 yellow = vec3(0.70, 0.29, 0.004), ink = vec3(0.010, 0.011, 0.013); float side = smoothstep(0.35, 0.6, abs(n.z)), ax = abs(p.z);
  float door = rb(p.xy, vec2(-0.27, 0.79), vec2(0.215, 0.46), 0.07), back = rb(p.xy, vec2(0.4, 0.93), vec2(0.335, 0.315), 0.08), arch = length(p.xy - vec2(0.6, 0.2)) - 0.245;
  float open = max(max(inn(door), inn(back)) * step(0.3, ax), inn(arch) * step(0.3, ax)); s.hole = open;
  // The hood of black cloth above, with its seams; the front frame and the body in yellow.
  float hood = smoothstep(1.262, 1.268, p.y + 0.0) * smoothstep(-0.5, -0.49, p.x) + smoothstep(0.1, 0.11, p.x) * smoothstep(1.262, 1.268, p.y); hood = clamp(hood, 0.0, 1.0); float ribs = line(abs(p.x - 0.06), 0.004) + line(abs(p.x - 0.56), 0.004);
  s.c = mix(yellow, ink * 1.5, hood); s.rough = mix(0.28, 0.72, hood); s.c *= mix(1.0, 0.55, hood * ribs) * mix(1.0, 0.9 + 0.2 * sin(p.x * 260.0) * sin(p.z * 260.0 + p.y * 260.0), hood * 0.6);
  float skirt = inn(p.y - 0.335); s.c = mix(s.c, ink, skirt); s.rough = mix(s.rough, 0.45, skirt); // Two thin painted lines along the side, white and red, and a row of small flowers between them.
  float band = side * step(-0.03, p.x) * inn(back * -1.0 + 0.012); s.c = mix(s.c, vec3(0.86, 0.84, 0.78), band * line(p.y - 0.405, 0.006)); s.c = mix(s.c, vec3(0.62, 0.03, 0.02), band * line(p.y - 0.545, 0.006)); vec2 fl = vec2(fract((p.x + 0.02) / 0.085) - 0.5, (p.y - 0.475) / 0.085); float fr = length(fl), fa = atan(fl.y, fl.x); float petal = inn((fr - 0.2 - 0.1 * cos(fa * 5.0)) * 0.085) * step(0.045, min(p.x + 0.03, 0.96 - p.x)) * inn(-arch + 0.03); s.c = mix(s.c, mix(vec3(0.75, 0.05, 0.05), vec3(0.95, 0.9, 0.8), step(fr, 0.09)), side * petal * step(-0.02, p.x));
  float rim = max(max(line(door, 0.011), line(back, 0.011)) * step(0.3, ax), line(arch, 0.012) * step(0.3, ax)); s.c = mix(s.c, ink, rim); s.rough = mix(s.rough, 0.5, rim);
  // The wind screen: glass in a black frame. The small window at the back.
  float ws = rb(vec2(p.z, p.y), vec2(0.0, 1.135), vec2(0.385, 0.175), 0.06) , front = step(p.x, -0.44) * step(0.15, -n.x); s.pane = front * inn(ws); s.c = mix(s.c, ink, front * line(ws, 0.02)); float rw = rb(vec2(p.z, p.y), vec2(0.0, 1.13), vec2(0.24, 0.1), 0.05), rear = step(0.8, p.x) * step(0.3, n.x); s.pane = max(s.pane, rear * inn(rw)); s.c = mix(s.c, vec3(0.3), rear * line(rw, 0.012));
  // The mask in front: a pale line round the nose.
  s.c = mix(s.c, vec3(0.86, 0.84, 0.78), step(p.x, -0.62) * line(p.y - 0.905 + 0.02 * ax, 0.007) * step(p.y, 0.95) * (1.0 - front * inn(ws))); s.tail = 0.0;`,
  },
  car: {
    long: 2.76, wide: 1.2, high: 1.22, wheels: [[-0.86, 0.235, 0.53, 0.14], [-0.86, 0.235, -0.53, 0.14], [0.86, 0.235, 0.53, 0.14], [0.86, 0.235, -0.53, 0.14]], tail: [1.3, 0.63, 0.5], lamp: [-1.36, 0.53, 0.4], panes: [0.76, 1.12, null, null],
    shell: { belt: 0.74, top: 1.22, lean: 0.24, corner: 4.2, rows: [[-1.385, 0.42, 0.5, 0.2, 2.4], [-1.375, 0.33, 0.57, 0.4, 2.8], [-1.34, 0.27, 0.62, 0.5, 3.2], [-1.26, 0.22, 0.665, 0.55, 3.6], [-1.1, 0.2, 0.705, 0.58], [-0.86, 0.19, 0.73, 0.595], [-0.64, 0.19, 0.752, 0.6], [-0.54, 0.19, 0.8, 0.6], [-0.42, 0.19, 0.93, 0.6], [-0.28, 0.19, 1.07, 0.6], [-0.14, 0.19, 1.155, 0.6], [0.02, 0.19, 1.2, 0.6], [0.3, 0.19, 1.22, 0.6], [0.6, 0.19, 1.2, 0.6], [0.84, 0.19, 1.14, 0.6], [1.0, 0.19, 1.05, 0.595], [1.12, 0.2, 0.94, 0.585], [1.22, 0.22, 0.82, 0.565], [1.3, 0.26, 0.74, 0.52], [1.35, 0.32, 0.67, 0.44], [1.37, 0.42, 0.56, 0.24]] },
    paint: `
  vec3 teal = vec3(0.022, 0.30, 0.31), cream = vec3(0.82, 0.76, 0.62), ink = vec3(0.018, 0.02, 0.022); float side = smoothstep(0.35, 0.6, abs(n.z)), ax = abs(p.z);
  // The windows at the side follow the roof; a slim post stands between them.
  float up = p.y - 0.775, glass = most(most(-0.415 + up * 0.95 - p.x, p.x - 1.0 + up * 0.62, 60.0), most(0.775 - p.y, p.y - 1.085, 60.0), 60.0), post = abs(p.x - 0.27) - 0.026, win = most(glass, -post, 90.0), on = step(0.34, ax) * side;
  float arch = min(length(p.xy - vec2(-0.86, 0.235)), length(p.xy - vec2(0.86, 0.235))) - 0.275; s.hole = inn(arch) * step(0.36, ax) * step(0.18, abs(n.z) + 0.2);
  float ws = rb(vec2(p.z, p.x), vec2(0.0, -0.375), vec2(0.435 - 0.13 * smoothstep(-0.55, -0.15, p.x), 0.185), 0.06), front = step(p.x, -0.1) * step(0.2, n.y) * step(ax, 0.47), bw = rb(vec2(p.z, p.x), vec2(0.0, 1.06), vec2(0.37 + 0.06 * smoothstep(0.95, 1.18, p.x), 0.115), 0.05), rear = step(0.85, p.x) * step(0.2, n.y);
  s.pane = max(on * inn(win), max(front * inn(ws), rear * inn(bw)));
  float roof = smoothstep(1.098, 1.102, p.y); s.c = mix(teal, cream, roof); s.rough = 0.2; float frame = max(on * line(win, 0.012), max(front * line(ws, 0.014), rear * line(bw, 0.014))); s.c = mix(s.c, ink, frame); s.rough = mix(s.rough, 0.5, frame);
  // The gaps round the doors, thin and dark; the handles; a bright strip along the side; the sill and the bumpers.
  float lowdoor = rb(p.xy, vec2(-0.085, 0.51), vec2(0.355, 0.27), 0.06), reardoor = rb(p.xy, vec2(0.545, 0.51), vec2(0.265, 0.27), 0.06), gap = max(line(lowdoor, 0.0035), line(reardoor, 0.0035)) * step(p.y, 0.77) * inn(-arch + 0.012); s.c = mix(s.c, teal * 0.22, on * gap); float bonnet = line(abs(p.x + 0.6) + 0.0, 0.0035) * step(0.6, n.y) * step(ax, 0.5); s.c = mix(s.c, teal * 0.25, bonnet);
  float grip = inn(rb(p.xy, vec2(0.19, 0.68), vec2(0.05, 0.011), 0.01)) + inn(rb(p.xy, vec2(0.74, 0.68), vec2(0.045, 0.011), 0.01)), strip = line(p.y - 0.475, 0.009) * inn(-arch + 0.02) * step(-1.2, p.x) * step(p.x, 1.2); grip = clamp(max(grip, strip) * on, 0.0, 1.0); s.c = mix(s.c, vec3(0.72), grip); s.metal = 0.9 * grip;
  float sill = inn(p.y - 0.262); s.c = mix(s.c, ink * 1.6, sill); s.rough = mix(s.rough, 0.6, sill); s.c = mix(s.c, ink, line(arch, 0.012) * on);
  // The lamps behind go round the corner, so that they are seen from the side too. In front a grille of bright bars.
  float tail = inn(rb(vec2(p.x, p.y), vec2(1.31, 0.625), vec2(0.088, 0.062), 0.03)) * step(0.38, ax); s.tail = tail; s.c = mix(s.c, vec3(0.42, 0.012, 0.01), tail); float grille = step(p.x, -1.1) * step(0.3, -n.x) * inn(rb(vec2(p.z, p.y), vec2(0.0, 0.5), vec2(0.25, 0.045), 0.03)); s.c = mix(s.c, mix(ink, vec3(0.6), inn(abs(fract(p.y * 33.0) - 0.5) - 0.14)), grille);`,
  },
  bus: {
    long: 4.9, wide: 1.6, high: 2.3, wheels: [[-1.5, 0.31, 0.68, 0.2], [-1.5, 0.31, -0.68, 0.2], [1.42, 0.31, 0.68, 0.2], [1.42, 0.31, -0.68, 0.2]], tail: [2.41, 0.85, 0.72], lamp: [-2.44, 0.72, 0.52], panes: [1.0, 1.9, -2.2, 2.2],
    shell: { belt: 1.2, top: 2.3, lean: 0.06, corner: 7.5, rows: [[-2.46, 0.8, 1.6, 0.4, 3], [-2.45, 0.5, 2.02, 0.64, 4.6], [-2.41, 0.38, 2.15, 0.72, 5.5], [-2.32, 0.32, 2.23, 0.77, 6.5], [-2.15, 0.3, 2.28, 0.795], [-1.6, 0.3, 2.3, 0.8], [0, 0.3, 2.3, 0.8], [1.6, 0.3, 2.3, 0.8], [2.2, 0.3, 2.28, 0.795], [2.36, 0.33, 2.22, 0.77], [2.43, 0.4, 2.12, 0.71], [2.455, 0.54, 1.94, 0.6], [2.46, 0.9, 1.5, 0.3, 3]] },
    paint: `
  vec3 cream = vec3(0.83, 0.75, 0.56), sea = vec3(0.028, 0.17, 0.40), sun = vec3(0.90, 0.40, 0.05), ink = vec3(0.018, 0.02, 0.024); float side = smoothstep(0.35, 0.6, abs(n.z)), ax = abs(p.z), on = side * step(0.5, ax);
  // Five windows for the children, one for the driver, each with a round corner and a bar across.
  float wx = (p.x + 1.27) / 0.68, cell = floor(wx), fx = (fract(wx) - 0.5) * 0.68, win = rb(vec2(fx, p.y), vec2(0.0, 1.47), vec2(0.295, 0.31), 0.07), row = step(0.0, wx) * step(cell, 4.0); float cab = rb(p.xy, vec2(-1.86, 1.42), vec2(0.36, 0.38), 0.09); float open = max(inn(win) * row, inn(cab)) * on;
  float arch = min(length(p.xy - vec2(-1.5, 0.31)), length(p.xy - vec2(1.42, 0.31))) - 0.37; s.hole = max(open, inn(arch) * on); float ws = rb(vec2(p.z, p.y), vec2(0.0, 1.45), vec2(0.66, 0.42), 0.12), front = step(p.x, -2.2) * step(0.3, -n.x), rear = step(2.2, p.x) * step(0.3, n.x); s.pane = max(front * inn(ws), rear * inn(rb(vec2(p.z, p.y), vec2(0.0, 1.55), vec2(0.5, 0.28), 0.1)));
  float wave = 0.98 + 0.05 * sin(p.x * 1.6 + 0.6); s.c = mix(sea, cream, smoothstep(wave - 0.003, wave + 0.003, p.y)); s.c = mix(s.c, sun, line(p.y - wave - 0.035, 0.022)); s.c = mix(s.c, vec3(0.9, 0.88, 0.8), line(p.y - wave + 0.028, 0.008)); s.rough = 0.27; s.c = mix(s.c, cream * 1.06, smoothstep(1.95, 1.955, p.y)); s.c = mix(s.c, sea, line(p.y - 1.95, 0.012));
  float frame = max(line(win, 0.016) * row, line(cab, 0.016)) * on; frame = max(frame, front * line(ws, 0.022)); s.c = mix(s.c, ink, frame); s.rough = mix(s.rough, 0.5, frame); float bar = line(p.y - 1.62, 0.009) * inn(win) * row * on; s.hole *= 1.0 - bar; s.c = mix(s.c, vec3(0.7), bar); s.metal = bar * 0.8;
  float skirt = inn(p.y - 0.39); s.c = mix(s.c, ink * 1.8, skirt); s.rough = mix(s.rough, 0.55, skirt); s.c = mix(s.c, ink, line(arch, 0.02) * on); float flap = line(rb(p.xy, vec2(0.35, 0.66), vec2(0.3, 0.17), 0.03), 0.004) * on; s.c = mix(s.c, sea * 0.4, flap);
  float tail = inn(rb(p.xy, vec2(2.4, 0.83), vec2(0.06, 0.12), 0.03)) * step(0.55, ax); s.tail = tail; s.c = mix(s.c, vec3(0.42, 0.012, 0.01), tail);`,
  },
};

/** Somebody small and simple who sits in a vehicle: his head can turn round (part 7). `hands`: where they hold on. */
export function sitter(f, { x, y, z, size = 1, yaw = 0, skin = '#a8714b', shirt = '#b99a62', hair = '#1b1412', tache = false, bun = false, cap = null, hands = null, joy = 1, fine = 1 }) {
  const s = size, face = [7, x, 0, z], m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(s, s, s)), how = (color, more = {}) => ({ color, part: face, matrix: m, ...more }), n = Math.round(9 * fine), k = Math.round(14 * fine), few = (v) => Math.max(3, Math.round(v * fine));
  // The head: a little narrower at the chin, warm cheeks, ears, a nose, eyes that shine, a smile.
  f.net(n, k, (i, j) => { const v = (i / n) * Math.PI, a = (j / k) * TAU, q = Math.sin(v), yy = Math.cos(v), jaw = 1 - 0.16 * smooth((-yy - 0.1) / 0.9), full = 1 + 0.05 * Math.exp(-((yy + 0.25) ** 2) / 0.08) * Math.max(0, Math.cos(a)); return [Math.sin(a) * q * 0.136 * jaw, yy * 0.15, Math.cos(a) * q * 0.138 * full]; }, how(skin, { ring: true, shade: (p, l) => 0.94 + 0.08 * l.y }));
  for (const e of [-1, 1]) { f.ball(e * 0.137, -0.01, -0.005, 0.018, 0.034, 0.022, how(skin), 3, few(6)); f.ball(e * 0.05, 0.02, 0.1215, 0.028, 0.03, 0.0125, how('#f4ece0'), 3, few(9)); f.ball(e * 0.048, 0.018, 0.1295, 0.0215, 0.0245, 0.0085, how('#351a0b'), 3, few(8)); f.ball(e * 0.048, 0.017, 0.1345, 0.012, 0.0145, 0.0055, how('#0b0605'), 3, few(6)); f.ball(e * 0.048 - 0.0065, 0.027, 0.1385, 0.0052, 0.0062, 0.0022, how('#ffffff'), 3, few(4)); f.bar([[e * 0.024, 0.066, 0.128], [e * 0.052, 0.076, 0.123], [e * 0.083, 0.065, 0.108]], (q) => 0.0062 * Math.sin(Math.PI * (0.18 + 0.7 * q)) + 0.001, how(hair), 4, few(4)); }
  f.ball(0, -0.014, 0.14, 0.02, 0.018, 0.019, how(skin), few(4), few(7)); if (tache) f.bar([[-0.062, -0.052, 0.123], [-0.03, -0.04, 0.14], [0, -0.043, 0.145], [0.03, -0.04, 0.14], [0.062, -0.052, 0.123]], (q) => 0.003 + 0.0125 * Math.sin(Math.PI * q) ** 0.7, how(hair), 5, few(9)); f.bar([[-0.045 * joy, -0.066, 0.124], [-0.022, -0.082, 0.131], [0.022, -0.082, 0.131], [0.045 * joy, -0.066, 0.124]], (q) => 0.0015 + 0.0062 * Math.sin(Math.PI * q), how('#a63f3a'), 4, few(7));
  // Hair: a cap of it that ends high over the brow and low in the neck.
  f.net(few(5), k, (i, j) => { const last = few(5), a = (j / k) * TAU, back = 0.5 - 0.5 * Math.cos(a), end = mixed(0.27, 0.66, smooth(back * 1.5)) + 0.012 * Math.sin(a * 9), v = (i / last) * end * Math.PI, r = i === last ? 1.0 : 1.075 + 0.014 * Math.sin(a * 13 + i); return [Math.sin(a) * Math.sin(v) * 0.139 * r, Math.cos(v) * 0.153 * r, Math.cos(a) * Math.sin(v) * 0.141 * r]; }, how(cap ?? hair, { ring: true, shade: (p, l) => 0.8 + 0.5 * Math.max(0, l.y) })); if (bun) f.ball(0, 0.02, -0.165, 0.058, 0.055, 0.05, how(hair), 6, 10); if (cap) f.net(1, 10, (i, j) => { const a = (j / 10 - 0.5) * 2.0; return [Math.sin(a) * (0.13 + 0.055 * i * Math.cos(a)), 0.062 + 0.012 * i, Math.cos(a) * (0.135 + 0.075 * i)]; }, how(cap));
  // Neck, shoulders, chest; arms that hold on.
  const b = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(s, s, s)), of = (color, more = {}) => ({ color, matrix: b, ...more }); f.bar([[0, -0.12, -0.012], [0, -0.2, -0.012]], 0.048, of(skin), 8, 2);
  f.net(7, few(11), (i, j) => { const [yy, w, d] = [[-0.165, 0.05, 0.05], [-0.18, 0.085, 0.066], [-0.2, 0.135, 0.078], [-0.235, 0.165, 0.09], [-0.32, 0.158, 0.1], [-0.44, 0.15, 0.108], [-0.56, 0.158, 0.112], [-0.62, 0.15, 0.1]][i], a = (j / few(11)) * TAU; return [Math.sin(a) * w, yy, Math.cos(a) * d - 0.012]; }, of(shirt, { ring: true, flip: false, shade: (p, l) => 0.9 + 0.12 * l.y }));
  if (hands) hands.forEach((h, i) => { const e = i ? 1 : -1, a = V(e * 0.158, -0.232, -0.01).applyMatrix4(b), w = V(...h), mid = a.clone().lerp(w, 0.5).add(V(0, -0.075, 0)).addScaledVector(V(e, 0, 0).transformDirection(b), 0.045), sleeve = a.clone().lerp(mid, 0.66), P3 = (v) => [v.x, v.y, v.z]; f.bar([P3(a), P3(mid), P3(w)], (q) => 0.036 - 0.013 * q, { color: skin }, 6, 6); f.bar([P3(a.clone().add(V(0, 0.012, 0))), P3(a.clone().lerp(mid, 0.4)), P3(sleeve)], (q) => 0.05 - 0.004 * q, { color: shirt }, 7, 4); f.ball(w.x, w.y, w.z, 0.033, 0.029, 0.036, { color: skin }, 4, 7); });
}
const mixed = (a, b, k) => a + (b - a) * k;

/** All parts of one vehicle that are not its shell. */
const FITTINGS = {
  auto(f) {
    const ink = '#1c1d20', seat = '#7a2f28'; // Floor, the driver's seat, the bench behind with its back, the wall between.
    f.block(0.1, 0.285, 0, 1.7, 0.03, 0.86, 0.01, { color: '#3b3a38' }, 1); f.block(-0.19, 0.42, 0, 0.3, 0.26, 0.5, 0.05, { color: seat }, 2); f.block(0.0, 0.78, 0, 0.05, 0.5, 0.6, 0.02, { color: '#33302e' }, 1); f.block(0.48, 0.5, 0, 0.42, 0.16, 0.86, 0.06, { color: seat }, 2); f.block(0.74, 0.83, 0, 0.13, 0.6, 0.86, 0.05, { color: seat }, 2); for (const z of [-0.2, 0, 0.2]) f.bar([[0.665, 0.62, z], [0.66, 0.85, z], [0.672, 1.08, z]], 0.006, { color: '#c9a24a' }, 4, 4);
    // Handle bar, its lamp box and grips; the nose with the round lamp in its bright ring; the fender over the front wheel.
    f.bar([[-0.76, 0.36, 0], [-0.68, 0.8, 0]], 0.022, { color: ink }, 7, 3); f.bar([[-0.615, 0.86, -0.27], [-0.665, 0.84, -0.1], [-0.665, 0.84, 0.1], [-0.615, 0.86, 0.27]], 0.0125, { color: '#cfd3d2', part: [5, 0, 0, 0] }, 7, 9); for (const z of [-1, 1]) f.bar([[-0.632, 0.852, z * 0.2], [-0.612, 0.862, z * 0.285]], 0.0195, { color: ink }, 8, 2);
    f.lathe([-1.03, 0.655, 0], [-1, 0.03, 0], [[0.094, -0.02], [0.098, 0.012], [0.09, 0.026], [0.08, 0.022]], 18, { color: '#d9dcda', part: [5, 0, 0, 0] }); f.lathe([-1.03, 0.655, 0], [-1, 0.03, 0], [[0.082, 0.02], [0.062, 0.034], [0.03, 0.041], [0, 0.043]], 18, { color: '#fdf6df', part: [4, 0, 0, 0] });
    f.net(8, 6, (i, j) => { const a = -0.35 + (i / 8) * 2.6, u = j / 6 * 2 - 1, r = 0.232 - 0.02 * u * u; return [-0.76 - Math.cos(a) * r, 0.2 + Math.sin(a) * r, u * 0.075]; }, { color: '#c98a10', flip: true }); for (const z of [-1, 1]) { f.ball(-0.97, 0.79, z * 0.24, 0.026, 0.024, 0.026, { color: '#e8841a', part: [6, 0, 0, 0] }, 5, 8); f.bar([[-0.62, 0.97, z * 0.47], [-0.66, 1.04, z * 0.6]], 0.007, { color: ink }, 5, 2); f.ball(-0.655, 1.09, z * 0.6, 0.014, 0.062, 0.042, { color: ink }, 6, 10); f.ball(-0.643, 1.09, z * 0.6, 0.006, 0.05, 0.033, { color: '#c8d6de', part: [5, 0, 0, 0] }, 5, 9); f.block(1.0, 0.56, z * 0.415, 0.07, 0.13, 0.1, 0.02, { color: '#b01512', part: [3, 0, 0, 0] }, 2); }
    f.bar([[1.03, 0.36, -0.42], [1.06, 0.36, 0], [1.03, 0.36, 0.42]], 0.022, { color: '#cfd3d2', part: [5, 0, 0, 0] }, 7, 6); f.block(0.1, 1.0, 0, 0.01, 0.01, 0.01, 0.001, { color: ink }, 1);
    // A string of marigolds hangs across the wind screen.
    for (let i = 0; i < 17; i += 1) { const u = i / 8 - 1; f.ball(-0.575 - 0.1 * (1 - u * u) * 0.6, 1.345 - 0.15 * (1 - u * u), u * 0.4, 0.026, 0.024, 0.026, { color: i % 3 === 1 ? '#f3b61f' : '#ea6a12' }, 3, 6); }
    sitter(f, { x: -0.15, y: 1.15, z: 0, size: 0.96, yaw: -Math.PI / 2, skin: '#a06a45', shirt: '#b8975c', tache: true, fine: 1, hands: [[-0.622, 0.873, -0.245], [-0.622, 0.873, 0.245]] }); for (const z of [-1, 1]) f.bar([[-0.13, 0.56, z * 0.08], [-0.41, 0.58, z * 0.12], [-0.48, 0.32, z * 0.12]], (q) => 0.062 - 0.02 * q, { color: '#5d5236' }, 8, 8);
  },
  car(f) {
    f.block(0.1, 0.3, 0, 2.0, 0.03, 1.0, 0.01, { color: '#26282a' }, 1); for (const z of [-0.26, 0.26]) { f.block(0.12, 0.52, z, 0.44, 0.16, 0.42, 0.06, { color: '#8c7a63' }, 2); f.block(0.34, 0.76, z, 0.12, 0.46, 0.4, 0.05, { color: '#8c7a63' }, 2); f.block(0.35, 1.02, z, 0.07, 0.12, 0.2, 0.03, { color: '#8c7a63' }, 2); } f.block(0.86, 0.72, 0, 0.14, 0.42, 1.0, 0.05, { color: '#8c7a63' }, 2); f.block(-0.52, 0.7, 0, 0.2, 0.14, 1.0, 0.04, { color: '#2a2c2e' }, 2);
    // The steering wheel is on the right hand side, as in all cars here.
    f.net(14, 5, (i, j) => { const a = (i / 14) * TAU, b = (j / 5) * TAU, r = 0.13 + 0.012 * Math.cos(b), h = 0.012 * Math.sin(b); return [-0.36 + 0.5 * Math.sin(a) * r * 0.8 - h * 0.8, 0.83 + Math.sin(a) * r * 0.86 + h * 0.5, -0.26 + Math.cos(a) * r]; }, { color: '#1c1d20', ring: true }); sitter(f, { x: 0.13, y: 0.96, z: -0.26, size: 0.86, yaw: -Math.PI / 2, skin: '#b98058', shirt: '#c9566a', bun: true, fine: 0.7, hands: [[-0.33, 0.87, -0.38], [-0.33, 0.87, -0.14]] });
    for (const z of [-1, 1]) { f.lathe([-1.335, 0.545, z * 0.42], [-1, 0.02, z * 0.28], [[0.074, -0.03], [0.078, 0.004], [0.07, 0.018], [0.062, 0.014]], 16, { color: '#d9dcda', part: [5, 0, 0, 0] }); f.lathe([-1.335, 0.545, z * 0.42], [-1, 0.02, z * 0.28], [[0.064, 0.012], [0.044, 0.024], [0, 0.031]], 16, { color: '#fdf6df', part: [4, 0, 0, 0] }); f.ball(-1.26, 0.43, z * 0.535, 0.036, 0.02, 0.02, { color: '#e8841a', part: [6, 0, 0, 0] }, 5, 8); f.block(-0.43, 0.83, z * 0.655, 0.07, 0.09, 0.09, 0.03, { color: '#0c5557' }, 2); }
    for (const s of [-1, 1]) f.bar([[s * 1.24, 0.35, -0.6], [s * 1.38, 0.35, -0.5], [s * 1.415, 0.35, -0.2], [s * 1.415, 0.35, 0.2], [s * 1.38, 0.35, 0.5], [s * 1.24, 0.35, 0.6]], 0.034, { color: '#cfd3d2', part: [5, 0, 0, 0] }, 8, 18);
  },
  bus(f) {
    f.block(0, 0.42, 0, 4.7, 0.05, 1.46, 0.01, { color: '#3a3a3c' }, 1); f.block(0.3, 1.22, -0.0, 3.6, 0.03, 0.03, 0.01, { color: '#8a8d8e' }, 1); for (let i = 0; i < 5; i += 1) for (const z of [-0.46, 0.46]) f.block(-0.72 + i * 0.68, 1.0, z, 0.1, 0.62, 0.56, 0, { color: '#9a5a3c' }, 0); f.block(-2.1, 0.95, 0, 0.3, 0.2, 1.3, 0.05, { color: '#2b2d30' }, 1); f.net(14, 5, (i, j) => { const a = (i / 14) * TAU, b = (j / 5) * TAU, r = 0.2 + 0.014 * Math.cos(b), h = 0.014 * Math.sin(b); return [-2.02 + Math.sin(a) * r * 0.8 - h * 0.5, 1.12 + Math.sin(a) * r * 0.5 + h * 0.8, -0.4 + Math.cos(a) * r]; }, { color: '#1c1d20', ring: true });
    sitter(f, { x: -1.66, y: 1.5, z: -0.4, size: 1.06, yaw: -Math.PI / 2, skin: '#9c6842', shirt: '#b8975c', tache: true, fine: 0.62, hands: [[-1.98, 1.2, -0.58], [-1.98, 1.2, -0.24]] }); [['#d8a53a', '#b77d54', true, -0.92], ['#4f8f6a', '#8f5d3c', false, 0.62]].forEach(([shirt, skin, bun, x], i) => sitter(f, { x, y: 1.4 + 0.02 * i, z: -0.5, size: 0.92, yaw: Math.PI - 0.5 + 0.25 * i, shirt, skin, bun, fine: 0.5 }));
    for (const z of [-1, 1]) { f.lathe([-2.43, 0.72, z * 0.56], [-1, 0, 0], [[0.1, -0.03], [0.105, 0.012], [0.09, 0.026]], 16, { color: '#d9dcda', part: [5, 0, 0, 0] }); f.lathe([-2.43, 0.72, z * 0.56], [-1, 0, 0], [[0.092, 0.016], [0.06, 0.036], [0, 0.044]], 16, { color: '#fdf6df', part: [4, 0, 0, 0] }); f.ball(-2.33, 0.95, z * 0.77, 0.045, 0.03, 0.025, { color: '#e8841a', part: [6, 0, 0, 0] }, 5, 8); f.bar([[-2.36, 1.9, z * 0.76], [-2.5, 1.86, z * 0.86], [-2.5, 1.7, z * 0.88]], 0.011, { color: '#1c1d20' }, 5, 6); f.block(-2.5, 1.58, z * 0.88, 0.035, 0.25, 0.14, 0.015, { color: '#1c1d20' }, 1); }
    for (const s of [-1, 1]) f.bar([[s * 2.28, 0.4, -0.8], [s * 2.45, 0.4, -0.7], [s * 2.5, 0.4, 0], [s * 2.45, 0.4, 0.7], [s * 2.28, 0.4, 0.8]], 0.05, { color: '#3a3d40' }, 7, 14); for (const z of [-0.5, 0.5]) f.bar([[-1.2, 2.34, z], [1.8, 2.34, z]], 0.014, { color: '#9da1a0', part: [5, 0, 0, 0] }, 5, 2);
  },
};
function wheel(f, x, r, z, w) { const s = z < 0 ? -1 : 1; for (const e of z === 0 ? [1, -1] : [s]) f.lathe([x, r, z], [0, 0, e], [[0, w * 0.44], [r * 0.2, w * 0.4], [r * 0.52, w * 0.24], [r * 0.62, w * 0.48], [r * 0.88, w * 0.51], [r, w * 0.3], [r, z === 0 ? 0 : -w * 0.4]].reverse(), 16, { color: '#ffffff', part: [2, x, r, 0] }); }

const MOVES = `
attribute vec4 part; uniform float spin; uniform float nod; uniform float shake; uniform float roll; uniform float turned; varying vec4 vPart; varying vec3 vSpot; varying vec3 vWay;
void moved(inout vec3 p, inout vec3 n) {
  if (abs(part.x - 2.0) < 0.5) { float c = cos(spin), s = sin(spin); vec2 q = p.xy - part.yz; p.xy = part.yz + vec2(q.x * c - q.y * s, q.x * s + q.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); return; }
  if (abs(part.x - 7.0) < 0.5) { float c = cos(turned), s = sin(turned); vec2 q = p.xz - part.yw; p.xz = part.yw + vec2(q.x * c + q.y * s, -q.x * s + q.y * c); n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c); }
  float c = cos(nod), s = sin(nod); vec2 q = p.xy - vec2(0.0, 0.3); p.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c + 0.3); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); p.y += shake * (0.6 + 0.4 * p.x); p.z += roll * p.y; }`;

export class Vehicle {
  constructor(set, name) {
    const kind = this.kind = KINDS[name], f = new Forge(); this.name = name; this.group = new THREE.Group(); set.add(this.group); f.shell(kind.shell.rows, kind.shell); const shellEnd = f.index.length; for (const [x, r, z, w] of kind.wheels) wheel(f, x, r, z, w); FITTINGS[name](f);
    const u = this.u = { spin: { value: 0 }, nod: { value: 0 }, shake: { value: 0 }, roll: { value: 0 }, turned: { value: 0 }, brake: { value: 0 }, lamp: { value: 0 }, blink: { value: 0 }, warm: { value: 0 }, beat: U.beat }, whole = f.done();
    const m = this.stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, envMapIntensity: 0.55, side: THREE.DoubleSide, alphaToCoverage: true }); m.userData.leafFinished = true;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${MOVES}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  vec3 there = position; vSpot = position; vWay = normal; vPart = part; moved(there, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = there;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vPart; varying vec3 vSpot; varying vec3 vWay; uniform float brake; uniform float lamp; uniform float blink; uniform float warm; uniform float beat; float gRough = 0.6, gMetal = 0.0, gTail = 0.0; float is(float k) { return 1.0 - step(0.5, abs(vPart.x - k)); }${HEAD}\nSkin skinAt(vec3 p, vec3 n) { Skin s; s.c = vec3(0.5); s.rough = 0.3; s.metal = 0.0; s.hole = 0.0; s.pane = 0.0; s.tail = 0.0; ${kind.paint} return s; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 p = vSpot, n = normalize(vWay); float body = is(0.0);
    if (body > 0.5) { Skin s = skinAt(p, n); float open = max(s.hole, s.pane); diffuseColor.a = 1.0 - open; if (diffuseColor.a < 0.02) discard; diffuseColor.rgb = s.c; gRough = s.rough; gMetal = s.metal; gTail = s.tail; if (!gl_FrontFacing) { diffuseColor.rgb = vec3(0.05, 0.047, 0.045); gRough = 0.9; gMetal = 0.0; gTail = 0.0; } diffuseColor.rgb *= mix(0.6, 1.0, smoothstep(0.16, 0.6, p.y)); }
    else if (is(2.0) > 0.5) { vec2 q = (p.xy - vPart.yz) / vPart.z; float r = length(q), a = atan(q.y, q.x), w = max(fwidth(r), 0.004), tyre = smoothstep(0.61 - w, 0.61 + w, r), hole = smoothstep(0.075 + w, 0.075 - w, length(vec2(r - 0.4, (fract(a / 6.2831853 * 6.0) - 0.5) * 6.2831853 / 6.0 * 0.4))); vec3 rimC = mix(vec3(0.62, 0.63, 0.62), vec3(0.02), hole); rimC = mix(rimC, vec3(0.8), smoothstep(0.2 + w, 0.2 - w, r)); vec3 rubber = vec3(0.009, 0.009, 0.010) * (1.0 + 0.6 * smoothstep(w, 0.0, abs(r - 0.78) - 0.008)); diffuseColor.rgb = mix(rimC, rubber, tyre); gRough = mix(0.3, 0.85, tyre); gMetal = 0.7 * (1.0 - tyre) * (1.0 - hole); }
    else { gRough = mix(0.62, 0.24, is(5.0) + is(4.0) + is(3.0) + is(6.0)); gMetal = 0.85 * is(5.0); gTail = is(3.0); if (is(7.0) > 0.5) gRough = 0.55; } }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gTail * vec3(1.0, 0.045, 0.02) * (0.1 + 1.9 * brake) + is(4.0) * vec3(1.0, 0.9, 0.66) * (0.12 + 1.6 * lamp) + is(6.0) * vec3(1.0, 0.42, 0.04) * (0.08 + 1.8 * blink) + is(0.0) * diffuseColor.rgb * 0.22 * warm;');
    }; m.customProgramCacheKey = () => `sadak-car-${name}-3`;
    this.mesh = shadowOf(quiet(new THREE.Mesh(whole, m), true, true), name === 'bus' ? 0.16 : 0.1);
    // The glass: the same shell once more, only where the panes are; it shows the sky, and more of it the flatter one looks.
    const pane = this.pane = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, extensions: { derivatives: true }, vertexShader: `${MOVES}\nvarying vec3 vEye; varying vec3 vNow; void main() { vec3 p = position, n = normal; vSpot = position; vWay = normal; vPart = part; moved(p, n); vec4 w = modelMatrix * vec4(p, 1.0); vEye = w.xyz - cameraPosition; vNow = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec4 vPart; varying vec3 vSpot; varying vec3 vWay; varying vec3 vEye; varying vec3 vNow; ${HEAD}\nSkin skinAt(vec3 p, vec3 n) { Skin s; s.c = vec3(0.5); s.rough = 0.3; s.metal = 0.0; s.hole = 0.0; s.pane = 0.0; s.tail = 0.0; ${kind.paint} return s; }
void main() { if (!gl_FrontFacing) discard; Skin s = skinAt(vSpot, normalize(vWay)); float a = s.pane; if (a < 0.02) discard; vec3 n = normalize(vNow), v = normalize(vEye), r = reflect(v, n); float f = 0.1 + 0.8 * pow(1.0 - abs(dot(n, v)), 3.0); vec3 sky = mix(vec3(0.80, 0.74, 0.64), vec3(0.42, 0.62, 0.80), smoothstep(0.0, 0.6, r.y)); float streak = smoothstep(0.06, 0.0, abs(fract((vSpot.x + vSpot.y * 0.6 + vSpot.z) * 1.4) - 0.5) - 0.13) * 0.16; gl_FragColor = vec4(sky, a * clamp(f + streak, 0.0, 0.85));
      #include <colorspace_fragment>
}` });
    const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'part']) g.setAttribute(k, whole.getAttribute(k)); { const p = whole.getAttribute('position'), all = whole.index.array, few = []; for (let i = 0; i < shellEnd; i += 3) { const [x, y] = [0, 1].map((k) => [0, 1, 2].map((c) => p.getComponent(all[i + c], k))); if (Math.max(...y) > kind.panes[0] && Math.min(...y) < kind.panes[1] && (kind.panes[2] === null || Math.min(...x) < kind.panes[2] || Math.max(...x) > kind.panes[3])) few.push(all[i], all[i + 1], all[i + 2]); } g.setIndex(few); } this.glass = quiet(new THREE.Mesh(g, pane), false); this.glass.renderOrder = 3; this.glass.userData.noMirror = true; for (const o of [this.mesh, this.glass]) { o.geometry.computeBoundingSphere(); o.geometry.boundingSphere.radius += 0.3; /* it bows and rolls a little; whoever stands behind the child need not be drawn */ o.frustumCulled = true; this.group.add(o); }
  }
  /** `v`: { x, z, y, dir (-1 to the left, 1 to the right), way (metres gone), nod, shake, roll, brake, lamp, blink, look, warm }. */
  show(v) { const { group, u, kind } = this; group.position.set(v.x, v.y, v.z); group.rotation.y = v.dir > 0 ? Math.PI : 0; u.spin.value = v.way / kind.wheels[0][1]; for (const k of ['nod', 'shake', 'roll', 'brake', 'lamp', 'blink', 'warm']) u[k].value = v[k] ?? 0; u.turned.value = v.look ?? 0; }
  /** A lamp's place in the set: 'tail' or 'lamp', on the side that is seen. */
  spot(which) { const [x, y, z] = this.kind[which], d = this.group.rotation.y ? -1 : 1, p = this.group.position; return [p.x + x * d, p.y + y, p.z + z]; }
  remove() { this.stuff.dispose(); this.pane.dispose(); this.glass.geometry.dispose(); }
}
export { clamp01 };
