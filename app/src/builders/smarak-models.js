/**
 * Five monuments of India as hand-built toy models, for the monuments lesson.
 *
 *   tajMahal, qutubMinar, indiaGate, charminar, gatewayOfIndia
 *
 * The library has scans of these (realtajmahalb and the others): heavy, and
 * each in its own style. These are drawn from their true parts in one soft
 * style, light enough that all five can stand in a row.
 *
 * Every model stands on y = 0, faces +z, and is built in its own units
 * (`tall` says how many units high it is); the play scales it. Each is drawn
 * with materials of its own that can be lit without a lamp:
 *
 *   glow    an even warm light, 0 to about 0.5
 *   sweep   a soft band of light that passes over it from left to right (0 to 1)
 *   climb   everything below this height (in the model's units) is warm, with
 *           a bright edge at the top of it
 *
 * Registers nothing; smarakplay.js uses it.
 */

import { mergeParts, place } from './terrain.js';

const PI = Math.PI;

/* ------------------------------------------------------- lit materials -- */

/** A plain matt paint with a light of its own (see above). `warm` is the colour of that light. */
function litPaint(warm, wide) {
  const lamp = {
    glow: { value: 0 }, sweep: { value: -1 }, climb: { value: -1 }, edge: { value: 0 },
    warm: { value: new THREE.Color(warm) }, wide: { value: wide },
  };
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
  paint.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uGlow: lamp.glow, uSweep: lamp.sweep, uClimb: lamp.climb, uEdge: lamp.edge, uWarm: lamp.warm, uWide: lamp.wide });
    shader.vertexShader = `varying vec3 vMade;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vMade = position;');
    shader.fragmentShader = `varying vec3 vMade;\nuniform float uGlow, uSweep, uClimb, uEdge, uWide;\nuniform vec3 uWarm;\n${shader.fragmentShader}`.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
  float lampBand = smoothstep(uWide * 0.24, 0.0, abs(vMade.x + vMade.y * 0.45 - mix(-uWide * 0.8, uWide * 1.25, uSweep))) * step(0.0, uSweep);
  float lampUp = (1.0 - smoothstep(uClimb - 0.25, uClimb, vMade.y)) * step(0.0, uClimb);
  float lampEdge = smoothstep(0.75, 0.0, abs(vMade.y - uClimb + 0.35)) * uEdge * step(0.0, uClimb);
  totalEmissiveRadiance += uWarm * (uGlow + lampBand * 0.55 + lampUp * 0.09 + lampEdge * 0.42);`,
    );
  };
  paint.userData.lamp = lamp;
  return paint;
}

/** A model: a group holding its pieces, and the lamps they are lit by. */
function model(tall, warm, wide, pieces) {
  const group = new THREE.Group(), lamps = [];
  const parts = pieces.map(({ parts: list, at = [0, 0, 0] }) => {
    const paint = litPaint(warm, wide);
    lamps.push(paint.userData.lamp);
    const mesh = new THREE.Mesh(mergeParts(list), paint);
    mesh.position.set(...at);
    mesh.userData.castShadow = true;
    mesh.userData.receiveShadow = true;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  });
  return { group, tall, lamps, parts };
}

/* -------------------------------------------------------------- shapes -- */

const box = (w, h, d, x, y, z, color, turn) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y + h / 2, z, turn), color });
const post = (top, foot, h, x, y, z, color, sides = 16, turn) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y + h / 2, z, turn), color, flat: sides <= 8 });
const ball = (r, x, y, z, color, turn) => ({ geometry: new THREE.SphereGeometry(r, 12, 8), matrix: place(x, y, z, turn), color });
const turned = (points, x, y, z, color, sides = 20) => ({ geometry: new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), sides), matrix: place(x, y, z), color, shade: [0.9, 1.03] });

/** An onion dome: a little narrower at its foot, full below the middle, drawn up to a point. */
const onion = (r, h, x, y, z, color, sides = 28) => turned(
  [[0.84, 0], [0.95, 0.1], [1, 0.24], [0.97, 0.38], [0.86, 0.53], [0.67, 0.67], [0.43, 0.79], [0.22, 0.88], [0.09, 0.95], [0, 1]].map(([a, b]) => [a * r, b * h]), x, y, z, color, sides);
/** The gold spike on a dome. */
const spike = (s, x, y, z, color = '#e6ad3a') => [
  post(s * 0.05, s * 0.08, s * 0.9, x, y - s * 0.06, z, color, 8), ball(s * 0.17, x, y + s * 0.12, z, color), ball(s * 0.12, x, y + s * 0.42, z, color),
  { geometry: new THREE.ConeGeometry(s * 0.07, s * 0.36, 8), matrix: place(x, y + s * 0.96, z), color },
];

/** The outline of an arched opening `w` wide and `h` high whose sides stand straight to `spring`: pointed, or round. */
function archOf(target, w, h, spring, round, y0 = 0) {
  const a = w / 2;
  target.moveTo(-a, y0);
  target.lineTo(-a, y0 + spring);
  if (round) target.absellipse(0, y0 + spring, a, h - spring, PI, 0, true);
  else {
    target.bezierCurveTo(-a, y0 + spring + (h - spring) * 0.52, -a * 0.52, y0 + h - (h - spring) * 0.16, 0, y0 + h);
    target.bezierCurveTo(a * 0.52, y0 + h - (h - spring) * 0.16, a, y0 + spring + (h - spring) * 0.52, a, y0 + spring);
  }
  target.lineTo(a, y0);
  target.lineTo(-a, y0);
  return target;
}
/** A wall `w` × `h`, `d` thick, with an arch cut right through it, standing at a place and turned. Its front is at z = d. */
function archWall(w, h, d, arch, x, y, z, color, turn) {
  const shape = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([a, b]) => new THREE.Vector2(a, b)));
  shape.holes.push(archOf(new THREE.Path(), arch.w, arch.h, arch.spring, arch.round, 0.001));
  return { geometry: new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 10 }), matrix: place(x, y, z, turn), color };
}
/** The back of a niche, or a painted opening: an arch, flat. */
const archFace = (arch, x, y, z, color, turn) => ({ geometry: new THREE.ShapeGeometry(archOf(new THREE.Shape(), arch.w, arch.h, arch.spring, arch.round), 10), matrix: place(x, y, z, turn), color });
/** The raised band round an arch. */
function archBand(arch, thick, d, x, y, z, color, turn) {
  const shape = archOf(new THREE.Shape(), arch.w + thick * 2, arch.h + thick * 1.4, arch.spring, arch.round);
  shape.holes.push(archOf(new THREE.Path(), arch.w, arch.h, arch.spring, arch.round, 0.001));
  return { geometry: new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 10 }), matrix: place(x, y, z, turn), color };
}
/** A small open kiosk: a floor, six posts, an eave and a dome. */
function kiosk(x, y, z, r, high, color, dome = color, sides = 6) {
  const parts = [post(r * 1.12, r * 1.12, r * 0.18, x, y, z, color, 16), post(r * 1.32, r * 1.06, r * 0.2, x, y + high, z, color, 16), onion(r * 1.0, r * 1.45, x, y + high + r * 0.18, z, dome, 18)];
  for (let i = 0; i < sides; i += 1) { const a = ((i + 0.5) / sides) * PI * 2; parts.push(post(r * 0.13, r * 0.13, high, x + Math.cos(a) * r * 0.84, y, z + Math.sin(a) * r * 0.84, color, 6)); }
  return parts;
}

/* ------------------------------------------------------------ the Taj -- */

/** White marble on a square platform: the great onion dome, four domed kiosks round it, the tall arch in front with small ones in two storeys, four slim minarets. */
export function tajMahal() {
  const W = '#f7f6f2', LINE = '#cfd6e2', DEEP = '#8fa3c2', DARK = '#566f96', GOLD = '#e6ad3a';
  const p = [];
  // The platform, its rim, and the steps in front.
  p.push(box(12.4, 0.85, 8.4, 0, 0, 0, '#eceae4'), box(12.7, 0.14, 8.7, 0, 0.85, 0, W), box(12.7, 0.12, 8.7, 0, 0, 0, LINE));
  p.push(box(1.9, 0.62, 0.3, 0, 0, 4.4, LINE), box(1.9, 0.32, 0.6, 0, 0, 4.5, LINE));
  for (let i = -6; i <= 6; i += 1) if (Math.abs(i) > 1) p.push(archFace({ w: 0.56, h: 0.6, spring: 0.32 }, i * 0.92, 0.13, 4.215, '#c3cddb'));
  // The tomb: a square with its corners cut.
  const Y = 0.99, H = 3.75, S = 3.45, C = 1.05, D = 2.7;
  const plan = new THREE.Shape([[-S + C, -D], [S - C, -D], [S, -D + C], [S, D - C], [S - C, D], [-S + C, D], [-S, D - C], [-S, -D + C]].map(([a, b]) => new THREE.Vector2(a, b)));
  const block = (h, y, grow, color) => ({ geometry: new THREE.ExtrudeGeometry(plan, { depth: h, bevelEnabled: false }), matrix: new THREE.Matrix4().makeTranslation(0, y, 0).multiply(new THREE.Matrix4().makeRotationX(-PI / 2)).multiply(new THREE.Matrix4().makeScale(grow, grow, 1)), color });
  p.push(block(H, Y, 1, W), block(0.16, Y + H - 0.12, 1.025, W), block(0.12, Y + H * 0.48, 1.012, LINE), block(0.3, Y + H, 0.985, W));
  // The front: a tall frame with the great pointed arch deep in it.
  const great = { w: 1.62, h: 3.05, spring: 1.75 };
  p.push(archWall(2.55, 4.45, 0.42, great, 0, Y, D - 0.02, W), archFace({ w: 1.7, h: 3.1, spring: 1.75 }, 0, Y, D + 0.03, DEEP));
  p.push(archBand(great, 0.1, 0.06, 0, Y, D + 0.4, LINE), box(2.7, 0.14, 0.52, 0, Y + 4.4, D + 0.16, W));
  p.push(archFace({ w: 0.78, h: 1.4, spring: 0.9 }, 0, Y, D + 0.05, DARK), archFace({ w: 0.7, h: 0.75, spring: 0.35 }, 0, Y + 1.72, D + 0.05, DARK));
  for (const s of [-1, 1]) {
    p.push(post(0.1, 0.12, 4.85, s * 1.34, Y, D + 0.36, W, 8), onion(0.16, 0.34, s * 1.34, Y + 4.85, D + 0.36, W, 10));
    // Small arches, two storeys, beside it and round the cut corners.
    for (const [i, up] of [0.18, 1.98].entries()) {
      const small = { w: 0.72, h: 1.32, spring: 0.72 };
      const spots = [[s * 1.86, D, 0, 0.94], [s * (S - C / 2), D - C / 2, s * PI / 4, 1.2]];
      for (const [x, z, ry, w] of spots) {
        const turn = { ry }, nx = Math.sin(ry), nz = Math.cos(ry);
        p.push(archWall(w, 1.6, 0.12, small, x - nx * 0.01, Y + up, z - nz * 0.01, W, turn), archFace(small, x + nx * 0.02, Y + up, z + nz * 0.02, i ? '#9fb0c8' : DEEP, turn));
      }
      for (const z of [-1, 0.0, 1]) p.push(archWall(0.95, 1.6, 0.12, small, s * (S - 0.01), Y + up, z * 1.05, W, { ry: s * PI / 2 }), archFace(small, s * (S + 0.02), Y + up, z * 1.05, DEEP, { ry: s * PI / 2 }));
    }
  }
  // The great dome on its drum, and the kiosks.
  const T = Y + H + 0.28;
  p.push(post(1.5, 1.56, 1.0, 0, T, 0, W, 32), post(1.66, 1.6, 0.12, 0, T + 0.88, 0, LINE, 32), onion(1.9, 3.0, 0, T + 0.98, 0, W, 36), turned([[0.52, 0], [0.34, 0.14], [0, 0.34]], 0, T + 3.55, 0, LINE), ...spike(0.72, 0, T + 3.95, 0, GOLD));
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(...kiosk(x * 2.25, T, z * 1.72, 0.56, 0.82, W), ...spike(0.26, x * 2.25, T + 1.72, z * 1.72, GOLD));
  // Four slim minarets.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const a = x * 5.6, b = z * 3.6;
    p.push(post(0.46, 0.5, 0.2, a, 0.98, b, LINE, 16), post(0.24, 0.37, 5.1, a, 1.1, b, W, 16));
    for (const h of [2.75, 4.35, 6.12]) p.push(post(0.46, 0.3, 0.17, a, h, b, W, 16), post(0.46, 0.46, 0.08, a, h + 0.17, b, LINE, 16));
    p.push(...kiosk(a, 6.36, b, 0.29, 0.44, W), ...spike(0.18, a, 7.24, b, GOLD));
  }
  return model(9.75, '#fff6e2', 13, [{ parts: p }]);
}

/* ------------------------------------------------------- the Qutub Minar -- */

/** A fluted drum: ribs all round, by turns round and sharp as on the real one, so it needs `sides` a multiple of 48. */
function fluted(top, foot, h, y, color, deep = 0.07, ribs = 16) {
  const g = new THREE.CylinderGeometry(top, foot, h, ribs * 6, 1, true), at = g.getAttribute('position');
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i), z = at.getZ(i), a = Math.atan2(z, x), k = 1 - deep + deep * 1.5 * Math.abs(Math.cos((a * ribs) / 2)) ** 0.8;
    at.setX(i, x * k); at.setZ(i, z * k);
  }
  return { geometry: g, matrix: place(0, y + h / 2, 0), color, flat: true };
}
/** One very tall tower that narrows as it goes up: five storeys, a ring balcony after each, the top two paler. */
export function qutubMinar() {
  const RED = '#c65a3a', DEEP = '#a8442b', SAND = '#e39a6c', PALE = '#f0d9ba', CREAM = '#f7e9d2';
  const p = [post(1.62, 1.7, 0.26, 0, 0, 0, SAND, 32), post(1.44, 1.48, 0.2, 0, 0.26, 0, DEEP, 32)];
  // [height, foot, top, colour, band]
  const floors = [[4.0, 1.2, 0.94, RED, SAND], [2.75, 0.88, 0.72, '#cd6340', SAND], [2.25, 0.67, 0.555, '#d26b47', SAND], [1.75, 0.51, 0.435, PALE, RED], [1.6, 0.4, 0.32, CREAM, RED]];
  const tops = [];
  let y = 0.46;
  floors.forEach(([h, foot, top, color, band], i) => {
    p.push(fluted(top, foot, h, y, color, i > 2 ? 0.035 : 0.075));
    // Two carved bands round each storey.
    for (const k of i ? [0.42] : [0.24, 0.5, 0.76]) { const r = foot + (top - foot) * k; p.push(post(r * 1.045, r * 1.05, 0.2, 0, y + h * k, 0, band, 32), post(r * 1.075, r * 1.075, 0.05, 0, y + h * k + 0.2, 0, i > 2 ? CREAM : DEEP, 32)); }
    y += h;
    tops.push(y);
    // The balcony: it swells out in steps, and has a rail.
    const last = i === floors.length - 1, r = top;
    if (!last) {
      p.push(post(r * 1.18, r * 1.0, 0.14, 0, y - 0.3, 0, band, 28), post(r * 1.4, r * 1.16, 0.18, 0, y - 0.17, 0, i > 2 ? PALE : RED, 28), post(r * 1.5, r * 1.5, 0.08, 0, y, 0, band, 28));
      p.push({ geometry: new THREE.CylinderGeometry(r * 1.43, r * 1.43, 0.22, 28, 1, true), matrix: place(0, y + 0.18, 0), color: i > 2 ? CREAM : SAND }, { geometry: new THREE.TorusGeometry(r * 1.45, 0.035, 5, 28), matrix: place(0, y + 0.3, 0, { rx: PI / 2 }), color: band });
    } else p.push(post(r * 1.22, r * 1.02, 0.16, 0, y - 0.05, 0, band, 28), post(r * 1.12, r * 1.12, 0.14, 0, y + 0.11, 0, CREAM, 28), turned([[r * 0.8, 0], [r * 0.62, 0.16], [0, 0.26]], 0, y + 0.24, 0, PALE));
  });
  const door = { w: 0.5, h: 1.05, spring: 0.62 };
  p.push(archWall(0.86, 1.4, 0.3, door, 0, 0.46, 1.0, SAND), archFace(door, 0, 0.46, 1.17, '#5f2417'));
  const made = model(y + 0.5, '#ff9a3a', 4, [{ parts: p }]);
  made.tops = tops;
  return made;
}

/* -------------------------------------------------------- the India Gate -- */

/** One big round-headed arch of pale stone, stepped at the top, with a shallow bowl on it and a smaller opening in each side. */
export function indiaGate() {
  const STONE = '#cf9c5a', LIGHT = '#e3b97c', LINE = '#ab773d', DEEP = '#7c5028', BASE = '#c4744a';
  const p = [box(8.0, 0.22, 3.9, 0, 0, 0, LINE)];
  const arch = { w: 2.95, h: 5.75, spring: 4.25, round: true }, B = 0.22, D = 2.5;
  // The body, with the arch right through it: base courses, piers, the wall over the arch.
  p.push(archWall(6.7, 6.9, D, arch, 0, B, -D / 2, STONE));
  for (const s of [-1, 1]) {
    p.push(box(2.12, 0.75, D + 0.36, s * 2.5, B, 0, BASE), box(2.02, 0.16, D + 0.24, s * 2.5, B + 0.75, 0, LINE));
    p.push(box(2.0, 0.16, D + 0.22, s * 2.45, B + 4.1, 0, LIGHT), box(1.94, 0.1, D + 0.14, s * 2.45, B + 3.94, 0, LINE));
    for (const f of [-1, 1]) p.push(box(1.1, 2.4, 0.08, s * 2.45, B + 1.25, f * (D / 2 + 0.02), LIGHT));
    // The smaller opening in the side.
    const side = { w: 1.05, h: 3.1, spring: 2.45, round: true };
    p.push(archFace(side, s * 3.36, B + 0.02, 0, DEEP, { ry: s * PI / 2 }), archBand(side, 0.14, 0.09, s * 3.34, B, 0, LIGHT, { ry: s * PI / 2 }));
  }
  for (const [z, ry] of [[D / 2 - 0.02, 0], [-D / 2 + 0.02, PI]]) {
    p.push(archBand(arch, 0.24, 0.1, 0, B, z, LIGHT, { ry }));
    if (!ry) p.push(box(0.42, 0.5, 0.2, 0, B + 5.77, z + 0.08, LIGHT));
  }
  // The cornice, a row of round suns under it, and the steps of the top.
  const T = B + 6.9;
  p.push(box(6.9, 0.14, D + 0.2, 0, T - 0.62, 0, LINE), box(7.25, 0.2, D + 0.55, 0, T - 0.02, 0, LIGHT), box(7.55, 0.16, D + 0.85, 0, T + 0.18, 0, LINE));
  for (let i = -4; i <= 4; i += 1) p.push({ geometry: new THREE.CylinderGeometry(0.15, 0.15, 0.07, 14), matrix: place(i * 0.7, T - 0.26, D / 2 + 0.03, { rx: PI / 2 }), color: LIGHT });
  p.push(box(6.1, 1.0, D - 0.1, 0, T + 0.34, 0, STONE), box(6.3, 0.14, D + 0.1, 0, T + 1.34, 0, LIGHT));
  p.push(box(4.7, 0.55, D - 0.5, 0, T + 1.48, 0, STONE), box(4.85, 0.12, D - 0.35, 0, T + 2.03, 0, LIGHT), box(3.3, 0.4, D - 0.85, 0, T + 2.15, 0, STONE));
  p.push(turned([[0, 0], [0.7, 0], [0.6, 0.1], [0.62, 0.2], [0.92, 0.38], [0.98, 0.5], [0.88, 0.52], [0, 0.46]], 0, T + 2.55, 0, LIGHT, 26));
  return model(T + 3.05, '#ffcf82', 8, [{ parts: p }]);
}

/* --------------------------------------------------------- the Charminar -- */

/** A square pale building with a big pointed arch in each side and a tall minaret at each corner. The minarets are pieces of their own (`parts[1..4]`), in the order they are met from left to right once the model is turned by `turn`. */
export function charminar() {
  const WALL = '#e4c588', LIGHT = '#f7e5bd', LINE = '#c89f5f', DEEP = '#8f6838';
  const p = [box(5.6, 0.24, 5.6, 0, 0, 0, LINE), box(5.1, 0.18, 5.1, 0, 0.24, 0, LIGHT)];
  const Y = 0.42, S = 2.05, arch = { w: 2.15, h: 3.0, spring: 1.6 };
  for (let i = 0; i < 4; i += 1) {
    const ry = (i * PI) / 2, turn = { ry }, nx = Math.sin(ry), nz = Math.cos(ry);
    const on = (out, across = 0) => [nx * out + nz * across, nz * out - nx * across];
    let [x, z] = on(S - 0.42);
    p.push(archWall(4.1, 3.75, 0.42, arch, x, Y, z, WALL, turn));
    [x, z] = on(S - 0.03); p.push(archBand(arch, 0.2, 0.12, x, Y, z, LIGHT, turn));
    // Over the arches: a row of little arches, a rail, and a second smaller row.
    const row = (n, y, w, h, wide) => {
      for (let k = 0; k < n; k += 1) {
        const a = (k - (n - 1) / 2) * wide, small = { w, h, spring: h * 0.55 };
        const [fx, fz] = on(S + 0.02, a), [bx, bz] = on(S - 0.04, a);
        p.push(archFace(small, fx, y, fz, DEEP, turn), archBand(small, 0.06, 0.09, bx, y, bz, LIGHT, turn));
      }
    };
    row(7, Y + 4.0, 0.34, 0.66, 0.5);
    row(9, Y + 5.12, 0.22, 0.34, 0.39);
  }
  p.push(box(4.35, 0.16, 4.35, 0, Y + 3.7, 0, LINE), box(4.1, 1.05, 4.1, 0, Y + 3.8, 0, WALL), box(4.5, 0.18, 4.5, 0, Y + 4.82, 0, LIGHT), box(4.08, 0.58, 4.08, 0, Y + 5.0, 0, WALL), box(4.3, 0.12, 4.3, 0, Y + 5.56, 0, LINE));
  // The minarets.
  const minaret = () => {
    const m = [post(0.5, 0.56, 0.5, 0, 0, 0, LIGHT, 12), post(0.36, 0.45, 8.2, 0, 0.4, 0, WALL, 12)];
    for (const [h, r] of [[2.0, 0.5], [3.75, 0.56], [5.45, 0.66], [7.0, 0.6], [8.35, 0.54]]) {
      m.push(post(r, 0.4, 0.22, 0, h, 0, LIGHT, 18), post(r * 1.04, r * 1.04, 0.08, 0, h + 0.22, 0, LINE, 18));
      if (h > 5) m.push({ geometry: new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.22, 18, 1, true), matrix: place(0, h + 0.4, 0), color: LIGHT });
    }
    for (const h of [6.05, 7.5]) for (let i = 0; i < 6; i += 1) { const a = (i / 6) * PI * 2; m.push(archFace({ w: 0.2, h: 0.6, spring: 0.36 }, Math.sin(a) * 0.405, h, Math.cos(a) * 0.405, DEEP, { ry: a })); }
    m.push(...kiosk(0, 8.62, 0, 0.36, 0.5, LIGHT), ...spike(0.3, 0, 9.76, 0));
    return m;
  };
  const turn = 0.3, seen = turn + 0.25, corners = [[-S, -S], [S, -S], [S, S], [-S, S]]
    .sort((a, b) => (a[0] * Math.cos(seen) + a[1] * Math.sin(seen)) - (b[0] * Math.cos(seen) + b[1] * Math.sin(seen)));
  const made = model(10.15, '#ffc459', 7, [{ parts: p }, ...corners.map(([x, z]) => ({ parts: minaret(), at: [x * 1.04, 0.3, z * 1.04] }))]);
  made.turn = turn;
  return made;
}

/* -------------------------------------------------- the Gateway of India -- */

/** A broad gateway of yellow-brown stone: one tall pointed arch, a smaller one either side, four turrets on the middle block. */
export function gatewayOfIndia() {
  const STONE = '#d0923f', LIGHT = '#e6b061', LINE = '#a9702c', DEEP = '#74481e';
  const p = [box(11.4, 0.2, 4.5, 0, 0, 0, LINE), box(11.0, 0.2, 4.1, 0, 0.2, 0, LIGHT)];
  const Y = 0.4, great = { w: 2.3, h: 4.35, spring: 2.75 }, less = { w: 1.35, h: 2.75, spring: 1.7 };
  p.push(archWall(4.7, 5.9, 3.1, great, 0, Y, -1.55, STONE), archBand(great, 0.22, 0.1, 0, Y, 1.53, LIGHT));
  // A square frame round the great arch, and a carved band over it.
  p.push(box(3.3, 0.12, 0.12, 0, Y + 4.78, 1.56, LIGHT), ...[-1, 1].map((s) => box(0.12, 4.8, 0.12, s * 1.6, Y, 1.56, LIGHT)));
  for (let i = -3; i <= 3; i += 1) p.push(archFace({ w: 0.3, h: 0.52, spring: 0.3 }, i * 0.46, Y + 5.04, 1.565, DEEP));
  p.push(box(4.95, 0.16, 3.35, 0, Y + 5.68, 0, LIGHT), box(5.15, 0.16, 3.55, 0, Y + 5.84, 0, LINE), box(4.6, 0.5, 3.0, 0, Y + 6.0, 0, STONE), box(4.75, 0.12, 3.15, 0, Y + 6.5, 0, LIGHT));
  for (const s of [-1, 1]) {
    p.push(archWall(3.0, 3.95, 2.6, less, s * 3.82, Y, -1.3, STONE), archBand(less, 0.17, 0.09, s * 3.82, Y, 1.28, LIGHT));
    p.push(box(3.1, 0.14, 2.85, s * 3.84, Y + 3.7, 0, LIGHT), box(3.25, 0.15, 3.05, s * 3.86, Y + 3.84, 0, LINE), box(2.95, 0.34, 2.55, s * 3.8, Y + 3.98, 0, STONE), box(3.05, 0.1, 2.65, s * 3.82, Y + 4.3, 0, LIGHT));
    for (let i = -1; i <= 1; i += 1) p.push(archFace({ w: 0.3, h: 0.46, spring: 0.26 }, s * 3.85 + i * 0.6, Y + 3.05, 1.305, DEEP));
    p.push(post(0.2, 0.24, 4.6, s * 5.2, Y, 1.2, LIGHT, 8), onion(0.24, 0.42, s * 5.2, Y + 4.6, 1.2, LIGHT, 12));
    // Its turrets rise from the ground at the corners of the middle block.
    for (const f of [-1, 1]) {
      const x = s * 2.32, z = f * 1.5;
      p.push(post(0.4, 0.46, 6.4, x, Y, z, STONE, 8));
      for (const h of [0.5, 2.9, 5.0]) p.push(post(0.5, 0.5, 0.14, x, Y + h, z, LIGHT, 8));
      p.push(post(0.6, 0.42, 0.24, x, Y + 6.3, z, LIGHT, 8), ...kiosk(x, Y + 6.54, z, 0.4, 0.62, LIGHT), ...spike(0.24, x, Y + 7.8, z, LINE));
    }
  }
  return model(Y + 8.15, '#ffc05a', 12, [{ parts: p }]);
}
