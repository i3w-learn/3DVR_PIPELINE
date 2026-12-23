/**
 * The things of "Sorting by colour" (rangtub.js), hand-built in one toy style:
 * the tub, the basket, and a shirt, a bucket, a towel, a ball, a duck and a
 * mug. Each thing is ONE colour all over, with only lighter and darker of the
 * same colour on it, because its colour is what is being taught.
 *
 * Every thing is about 1 m tall, its middle at 0, and faces +z.
 * Registers nothing; rangtub.js uses it.
 */

import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
/** The same colour, lighter (k above 0) or darker (below). Darkening keeps the hue pure. */
export function tone(color, k) {
  const c = new THREE.Color(color);
  if (k >= 0) k *= 0.55;
  if (k >= 0) c.lerp(new THREE.Color('#ffffff'), k); else c.multiplyScalar(1 + k);
  return `#${c.getHexString()}`;
}
const blob = (x, y, z, sx, sy, sz, color, turn = {}, shade = [0.9, 1.03], fine = 22) => ({ geometry: new THREE.SphereGeometry(1, fine, Math.round(fine * 0.7)), matrix: place(x, y, z, { sx, sy, sz, ...turn }), color, shade });
const lathe = (points, color, shade = [0.9, 1.02], at = [0, 0, 0], around = 40) => ({ geometry: new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), around), matrix: place(...at), color, shade });

/** A flat outline made thick and soft at the edges, its middle at z 0. */
function puffed(shape, depth, bevel, x, y, z, color, turn = {}, shade = [0.86, 1.03]) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 10 });
  geometry.translate(0, 0, -depth / 2);
  return { geometry, matrix: place(x, y, z, turn), color, shade };
}
function box(w, h, r) {
  const a = w / 2 - r, b = h / 2 - r, s = new THREE.Shape();
  s.absarc(a, b, r, 0, Math.PI / 2, false); s.absarc(-a, b, r, Math.PI / 2, Math.PI, false);
  s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5, false); s.absarc(a, -b, r, Math.PI * 1.5, TAU, false);
  s.closePath();
  return s;
}

function shirt(c) {
  const s = new THREE.Shape();
  s.moveTo(-0.27, -0.44); s.lineTo(0.27, -0.44); s.lineTo(0.27, 0.06);
  s.lineTo(0.41, -0.06); s.quadraticCurveTo(0.5, 0.0, 0.55, 0.12);
  s.quadraticCurveTo(0.4, 0.36, 0.18, 0.44); s.quadraticCurveTo(0, 0.24, -0.18, 0.44);
  s.quadraticCurveTo(-0.4, 0.36, -0.55, 0.12); s.quadraticCurveTo(-0.5, 0.0, -0.41, -0.06);
  s.lineTo(-0.27, 0.06); s.closePath();
  const collar = new THREE.CatmullRomCurve3([[-0.19, 0.45, 0.02], [-0.12, 0.36, 0.09], [0, 0.31, 0.11], [0.12, 0.36, 0.09], [0.19, 0.45, 0.02]].map((p) => new THREE.Vector3(...p)));
  const cuff = (q) => ({ geometry: new THREE.CapsuleGeometry(0.035, 0.17, 4, 10), matrix: place(q * 0.485, 0.02, 0, { rz: q * -0.65, sz: 2.4 }), color: tone(c, 0.22) });
  return [
    puffed(s, 0.09, 0.045, 0, 0, 0, c),
    { geometry: new THREE.TubeGeometry(collar, 20, 0.036, 8), matrix: place(0, 0, 0), color: tone(c, 0.22) },
    cuff(-1), cuff(1),
    { geometry: new THREE.CapsuleGeometry(0.03, 0.54, 4, 10), matrix: place(0, -0.44, 0, { rz: Math.PI / 2, sz: 2.9 }), color: tone(c, -0.16) },
    // A pocket with its hem.
    puffed(box(0.17, 0.16, 0.03), 0.01, 0.012, 0.13, 0.05, 0.097, tone(c, -0.13)),
    puffed(box(0.18, 0.035, 0.015), 0.012, 0.01, 0.13, 0.13, 0.103, tone(c, 0.22)),
  ];
}
function bucket(c) {
  const hoop = new THREE.TorusGeometry(0.405, 0.026, 10, 40, Math.PI);
  return [
    lathe([[0.001, -0.5], [0.27, -0.5], [0.3, -0.47], [0.4, 0.2]], c),
    lathe([[0.4, 0.2], [0.445, 0.2], [0.455, 0.235], [0.445, 0.27], [0.4, 0.27], [0.38, 0.23]], tone(c, 0.2)),
    lathe([[0.385, 0.25], [0.27, -0.42], [0.001, -0.42]], tone(c, -0.42)),
    lathe([[0.352, -0.13], [0.372, -0.13], [0.385, -0.06], [0.366, -0.05]], tone(c, 0.2)),
    // The handle stands up, leaning back a little.
    { geometry: hoop, matrix: place(0, 0.21, 0, { rx: -0.28, sy: 0.78 }), color: tone(c, -0.2) },
    { geometry: new THREE.CapsuleGeometry(0.048, 0.2, 5, 12), matrix: place(0, 0.515, -0.09, { rz: Math.PI / 2 }), color: tone(c, 0.3) },
    ...[-1, 1].map((q) => blob(q * 0.425, 0.225, 0, 0.045, 0.045, 0.045, tone(c, -0.2), {}, [1, 1], 12)),
  ];
}
function towel(c) {
  // Folded in three over itself: the back fall is the longest, and shows its fringe.
  const parts = [
    puffed(box(0.86, 0.8, 0.05), 0.03, 0.03, 0, 0.0, -0.07, tone(c, -0.12)),
    puffed(box(0.86, 0.68, 0.05), 0.035, 0.035, 0, 0.09, 0.0, tone(c, -0.05)),
    puffed(box(0.86, 0.5, 0.05), 0.04, 0.04, 0, 0.2, 0.08, c),
    { geometry: new THREE.CapsuleGeometry(0.115, 0.7, 6, 16), matrix: place(0, 0.41, 0.0, { rz: Math.PI / 2, sx: 0.72 }), color: c, shade: [0.94, 1.04] },
    ...[0.02, 0.085].map((y) => ({ geometry: new THREE.BoxGeometry(0.9, 0.032, 0.012), matrix: place(0, y, 0.142), color: tone(c, 0.7) })),
    { geometry: new THREE.BoxGeometry(0.88, 0.03, 0.012), matrix: place(0, -0.18, 0.054), color: tone(c, 0.7) },
    { geometry: new THREE.BoxGeometry(0.88, 0.022, 0.012), matrix: place(0, -0.325, -0.022), color: tone(c, 0.7) },
  ];
  for (let i = 0; i < 13; i += 1) parts.push({ geometry: new THREE.CapsuleGeometry(0.018, 0.085, 3, 8), matrix: place(-0.408 + i * 0.068, -0.465, -0.07, { rz: 0.09 * Math.sin(i * 2.3) }), color: tone(c, i % 2 ? 0.2 : -0.02) });
  return parts;
}
function ball(c) {
  const band = (y, w, color) => {
    const pts = [];
    for (let i = 0; i <= 8; i += 1) { const a = y + ((i / 8) - 0.5) * w; pts.push([0.503 * Math.cos(a), 0.503 * Math.sin(a)]); }
    return lathe(pts, color, [1, 1], [0, 0, 0], 48);
  };
  const turned = (part) => { part.matrix = place(0, 0, 0, { rx: 0.45, rz: 0.5 }).multiply(part.matrix); return part; };
  return [blob(0, 0, 0, 0.5, 0.5, 0.5, c, {}, [0.88, 1.03], 40), turned(band(0, 0.34, tone(c, 0.26))), turned(band(1.45, 0.34, tone(c, 0.26))),
    blob(-0.19, 0.24, 0.375, 0.07, 0.045, 0.03, tone(c, 1.2), { rz: 0.6 }, [1, 1], 14)];
}
function duck(c) {
  // Side on, looking to the right, then turned toward the child by `yaw` in LOOKS.
  const dark = '#26160c';
  return [
    blob(-0.04, -0.2, 0, 0.43, 0.29, 0.31, c, {}, [0.92, 1.03], 28),
    blob(-0.4, -0.02, 0, 0.17, 0.11, 0.14, c, { rz: -0.75 }, [0.95, 1.05]),
    blob(0.17, 0.2, 0, 0.265, 0.26, 0.25, c, {}, [0.88, 1.04], 28),
    blob(0.13, 0.46, 0, 0.05, 0.075, 0.04, c, { rz: 0.5 }, [1, 1.05], 12),
    ...[-1, 1].map((q) => blob(-0.1, -0.15, q * 0.27, 0.23, 0.145, 0.07, tone(c, -0.08), { rz: -0.28 }, [0.9, 1.06])),
    blob(0.45, 0.135, 0, 0.12, 0.042, 0.115, '#ff8a00', { rz: 0.1 }, [1, 1.05], 16),
    blob(0.43, 0.09, 0, 0.09, 0.03, 0.085, '#e06a00', { rz: -0.12 }, [1, 1], 16),
    ...[-1, 1].flatMap((q) => [
      blob(0.335, 0.265, q * 0.145, 0.04, 0.055, 0.03, dark, { ry: q * -0.85 }, [1, 1], 14),
      blob(0.365, 0.29, q * 0.152, 0.015, 0.018, 0.012, '#ffffff', {}, [1, 1], 8),
    ]),
  ];
}
function mug(c) {
  return [
    lathe([[0.001, -0.45], [0.33, -0.45], [0.36, -0.41], [0.36, 0.42]], c),
    lathe([[0.36, 0.42], [0.365, 0.45], [0.34, 0.465], [0.315, 0.45], [0.315, 0.42]], tone(c, 0.22)),
    lathe([[0.312, 0.41], [0.308, -0.38], [0.001, -0.38]], tone(c, -0.42)),
    lathe([[0.36, -0.13], [0.368, -0.125], [0.368, 0.07], [0.36, 0.075]], tone(c, 0.3), [1, 1]),
    { geometry: new THREE.TorusGeometry(0.2, 0.05, 12, 28, Math.PI * 1.1), matrix: place(0.36, 0.0, 0, { rz: -Math.PI * 0.55, sy: 1.0 }), color: c, shade: [0.86, 1.02] },
  ];
}
const MAKE = { shirt, bucket, towel, ball, duck, mug };
/** How each stands when it is shown: [pitch, yaw, roll]. A cup and a bucket are tipped so the inside is seen. */
export const LOOKS = { shirt: [0, -0.12, 0], bucket: [0.3, 0, 0], towel: [0, -0.22, 0], ball: [0, 0, 0], duck: [0.1, -0.5, 0], mug: [0.28, -0.25, 0] };

export const paint = (rough = 0.6) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, side: THREE.DoubleSide, toneMapped: false, emissive: new THREE.Color('#000000') });
export function solid(parts, material, casts = true, takes = false) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes;
  return mesh;
}
/** One thing: `turn` is where it is and how it is turned; the solid inside keeps its own look. */
export function makeThing(kind, color) {
  const mat = paint(kind === 'towel' || kind === 'shirt' ? 0.85 : 0.5), mesh = solid(MAKE[kind](color), mat);
  mat.emissive.set(color); mat.emissiveIntensity = 0;
  const turn = new THREE.Group();
  mesh.rotation.set(...LOOKS[kind]);
  turn.add(mesh);
  return { kind, turn, mesh, mat };
}

/**
 * A round tub 1 m across. It stands flat, and its mouth is cut on a slope, low
 * in front and high behind, so a child sitting before it sees inside.
 */
export const TUB = { high: 0.6, slope: 0.36 };
function sloped(geometry, high, slope) {
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) p.setY(i, p.getY(i) * (1 - (slope * p.getZ(i)) / high));
  geometry.computeVertexNormals();
  return geometry;
}
function vessel(parts, high, slope) { return parts.map((p) => ({ ...p, geometry: sloped(p.geometry.clone().applyMatrix4(p.matrix), high, slope), matrix: place(0, 0, 0) })); }
export function makeTub(color) {
  const h = TUB.high, mat = paint(0.45), lip = paint(0.35), group = new THREE.Group();
  mat.emissive.set(color); mat.emissiveIntensity = 0; lip.emissiveIntensity = 0;
  group.add(solid(vessel([
    lathe([[0.001, 0], [0.33, 0], [0.365, 0.03], [0.4, h * 0.4], [0.455, h * 0.94]], color, [0.8, 1.02]),
    lathe([[0.45, h * 0.96], [0.37, h * 0.36], [0.001, h * 0.36]], tone(color, -0.38), [0.85, 1.1]),
    lathe([[0.4, h * 0.4], [0.418, h * 0.41], [0.422, h * 0.48], [0.408, h * 0.5]], tone(color, 0.16)),
  ], h, TUB.slope), mat));
  group.add(solid(vessel([lathe([[0.435, h * 0.93], [0.47, h * 0.92], [0.5, h * 0.96], [0.495, h * 1.02], [0.46, h * 1.04], [0.435, h]], tone(color, 0.14), [1, 1], [0, 0, 0], 56)], h, TUB.slope), lip));
  return { group, mat, lip };
}

/** A cane basket 1 m across, 0.62 high, sloped a little the same way. */
export const BASKET = { high: 0.62, slope: 0.2 };
export function makeBasket() {
  const h = BASKET.high, parts = [
    lathe([[0.001, 0], [0.36, 0], [0.38, 0.03], [0.455, h * 0.95]], '#b98450', [0.8, 1]),
    lathe([[0.44, h * 0.97], [0.36, h * 0.12], [0.001, h * 0.12]], '#7d5530', [0.8, 1.1]),
  ];
  // The weave: fat canes that go over and under.
  const rows = 6, posts = 22;
  for (let r = 0; r < rows; r += 1) {
    const y = h * (0.09 + 0.145 * r), rad = 0.385 + 0.075 * ((y - 0.03) / h);
    for (let k = 0; k < posts; k += 1) {
      if ((k + r) % 2) continue;
      const a = (k / posts) * TAU;
      parts.push({ geometry: new THREE.SphereGeometry(1, 9, 6), matrix: place(Math.sin(a) * rad, y, Math.cos(a) * rad, { ry: a, sx: 0.085, sy: 0.043, sz: 0.026 }), color: r % 2 ? '#d9a467' : '#cf9758', shade: [0.85, 1.05] });
    }
  }
  for (const [y, rr, c] of [[h * 0.98, 0.462, '#dcab70'], [0.03, 0.385, '#a87544']]) parts.push({ geometry: new THREE.TorusGeometry(rr, 0.034, 10, 44), matrix: place(0, y, 0, { rx: Math.PI / 2 }), color: c });
  const mesh = solid(vessel(parts, h, BASKET.slope), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, toneMapped: false }));
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
