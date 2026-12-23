/**
 * The ten things the words of the anusvar and chandrabindu lesson name, built
 * from simple shapes as one set of toys, each with a small act of its own:
 *
 *   अंगूर grapes that sway    पतंग a kite that climbs on its string
 *   बंदर a monkey that scratches its head    शंख a conch that turns and shines
 *   पंखा a fan that spins     चाँद a round smiling moon
 *   ऊँट a camel that chews    साँप a friendly snake that waves its head
 *   बाँसुरी a flute with notes floating from it    माँ a mother who hugs her boy
 *
 * Each is one unit tall, stands on y = 0 and faces +z, so the lesson can show
 * the same thing large beside its word and small on a shelf at the end. `act`
 * takes the seconds since the thing was named and the lesson's own clock.
 *
 * Registers nothing; anusvarnatak.js uses it.
 */

import { mergeParts, place, rod } from './terrain.js';
import { person, rest, breathe, look, blink, gaze, armTo, show, stride, MOTHER, BOY } from './anusvar-folk.js';

const INK = '#3a2414';
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const UP = new THREE.Vector3(0, 1, 0);
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();

const clay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, side: THREE.DoubleSide });
const shiny = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide });

export function solid(parts, material = clay, cast = true) {
  const m = new THREE.Mesh(mergeParts(parts), material);
  m.userData.castShadow = cast; m.userData.receiveShadow = false;
  return m;
}
export const ball = (r, x, y, z, color, turn = {}, shade = [0.84, 1.05], across = 20, up = 14) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const pill = (r, long, x, y, z, color, turn = {}) => ({ geometry: new THREE.CapsuleGeometry(r, long, 5, 14), matrix: place(x, y, z, turn), color, shade: [0.86, 1.04] });
const can = (top, foot, long, x, y, z, color, turn = {}, sides = 28) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade: [0.86, 1.04] });
const hoop = (r, thick, x, y, z, color, turn = {}, part = Math.PI * 2, n = 40) => ({ geometry: new THREE.TorusGeometry(r, thick, 8, n, part), matrix: place(x, y, z, turn), color });
const pipe = (points, r, color, n = 24) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), n, r, 10), matrix: place(0, 0, 0), color, shade: [0.88, 1.04] });

/** Two bright eyes, a smile and warm cheeks on a round face `r` across, its front at `z`. Returns meshes; the lids are hidden. */
export function smiley(r, { wide = 0.4, up = 0.08, z = 1, cheeks = '#f2907e', white = true, smile = 0.3, lips = '#7a2418' } = {}) {
  const g = new THREE.Group(), y = r * up;
  const eyes = new THREE.Group();
  for (const s of [-1, 1]) {
    if (white) eyes.add(solid([ball(r * 0.19, s * wide * r, y, z - r * 0.05, '#ffffff', { sz: 0.5 }, [1, 1], 16, 12)], clay, false));
    eyes.add(solid([ball(r * (white ? 0.12 : 0.115), s * wide * r, y, z + r * 0.02, '#23150f', { sz: 0.5, sy: 1.1 }, [1, 1], 14, 10), ball(r * 0.04, s * wide * r + r * 0.04, y + r * 0.05, z + r * 0.075, '#ffffff', {}, [1, 1], 8, 6)], clay, false));
  }
  const shut = solid([-1, 1].map((s) => hoop(r * 0.13, r * 0.03, s * wide * r, y - r * 0.04, z + r * 0.03, INK, {}, Math.PI, 14)), clay, false);
  const mouth = [hoop(r * smile, r * 0.035, 0, y - r * 0.24, z + r * 0.0, lips, { rz: Math.PI }, Math.PI, 20)];
  if (cheeks) for (const s of [-1, 1]) mouth.push(ball(r * 0.12, s * r * wide * 1.6, y - r * 0.28, z - r * 0.14, cheeks, { sz: 0.4 }, [1, 1], 12, 8));
  shut.visible = false;
  g.add(eyes, shut, solid(mouth, clay, false));
  g.userData.wink = (T) => { const c = T % 3.7 < 0.13; eyes.visible = !c; shut.visible = c; };
  g.userData.laugh = (on) => { eyes.visible = !on; shut.visible = on; };
  return g;
}

/** A soft round light, `color`, that nothing hides and that hides nothing. */
let soft = null;
export function glow(color, order = 1) {
  if (!soft) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    soft = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, color, transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }));
  m.renderOrder = order; m.userData.castShadow = false; m.userData.receiveShadow = false;
  return m;
}

/** A limb of two bones that bends at the middle: `to(a, b, pole)` sets its ends. */
function limb(r, long, color, end) {
  const g = new THREE.Group();
  const bone = () => solid([pill(r, long / 2, 0, 0, 0, color)]);
  const one = bone(), two = bone(), tip = end ? solid(end) : null;
  g.add(one, two); if (tip) g.add(tip);
  const set = (m, p, q) => { m.position.copy(p).lerp(q, 0.5); m.quaternion.setFromUnitVectors(UP, D.copy(q).sub(p).normalize()); };
  g.userData.to = (ax, ay, az, bx, by, bz, px, py, pz) => {
    A.set(ax, ay, az); B.set(bx, by, bz);
    const half = long / 2, d = Math.min(A.distanceTo(B), long * 0.999);
    C.copy(B).sub(A).normalize();
    const pole = new THREE.Vector3(px, py, pz); pole.addScaledVector(C, -pole.dot(C)).normalize();
    const mid = A.clone().addScaledVector(C, d / 2).addScaledVector(pole, Math.sqrt(Math.max(0, half * half - (d * d) / 4)));
    const hand = A.clone().addScaledVector(C, d);
    set(one, A, mid); set(two, mid, hand);
    if (tip) tip.position.copy(hand);
  };
  return g;
}

/* --------------------------------------------------------------- grapes -- */

function leafShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-0.1, -0.06, -0.2, 0.0, -0.19, 0.08); s.lineTo(-0.27, 0.13); s.bezierCurveTo(-0.24, 0.2, -0.17, 0.22, -0.12, 0.2);
  s.bezierCurveTo(-0.12, 0.28, -0.05, 0.34, 0, 0.38);
  s.bezierCurveTo(0.05, 0.34, 0.12, 0.28, 0.12, 0.2); s.bezierCurveTo(0.17, 0.22, 0.24, 0.2, 0.27, 0.13); s.lineTo(0.19, 0.08);
  s.bezierCurveTo(0.2, 0.0, 0.1, -0.06, 0, 0);
  return s;
}

function grapes() {
  const group = new THREE.Group(), swing = new THREE.Group();
  swing.position.y = 1; group.add(swing);
  const tone = ['#7b2fb5', '#8a3cc4', '#6d27a4', '#9546cc'];
  const parts = [];
  const rows = [[4, 2], [5, 3], [4, 3], [3, 3], [3, 2], [2, 1], [1, 1]];
  let n = 0;
  rows.forEach(([across, deep], j) => {
    for (let k = 0; k < deep; k += 1) {
      const count = Math.max(1, across - (k ? 1 : 0) * (across > 2 ? 1 : 0));
      for (let i = 0; i < count; i += 1) {
        const x = (i - (count - 1) / 2) * 0.158 + (j % 2 ? 0.012 : -0.012), z = 0.1 - k * 0.12 - Math.abs(x) * 0.22;
        parts.push(ball(0.092, x, -0.3 - j * 0.103 + (n % 3) * 0.008, z, tone[(n * 7 + j) % 4], { sy: 1.06 }, [0.72, 1.12], 18, 14));
        n += 1;
      }
    }
  });
  swing.add(solid(parts, shiny));
  // A window of light on each grape at the front.
  const dots = [];
  rows.forEach(([across], j) => { for (let i = 0; i < across; i += 1) { const x = (i - (across - 1) / 2) * 0.158; dots.push(ball(0.018, x - 0.034, -0.262 - j * 0.103, 0.178 - Math.abs(x) * 0.22, '#f0dcff', { sz: 0.4, sy: 1.35, rz: -0.5 }, [1, 1], 8, 6)); } });
  swing.add(solid(dots, clay, false));
  const leaf = (x, y, rz, s, color) => ({ geometry: new THREE.ExtrudeGeometry(leafShape(), { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), matrix: place(x, y, 0.1, { rz, rx: -0.35, sx: s, sy: s }), color, shade: [0.85, 1.1] });
  swing.add(solid([
    pipe([[0, -0.3, 0], [0.01, -0.12, 0], [-0.03, 0, 0]], 0.022, '#8a5a34'),
    leaf(-0.04, -0.17, 1.15, 0.95, '#3fa648'), leaf(0.05, -0.17, -1.0, 1.05, '#57b94c'),
  ]));
  return { group, act: (a, T) => { swing.rotation.z = 0.1 * Math.sin(a * 2.6) * (0.5 + 0.5 * Math.exp(-Math.max(0, a) * 0.3)); swing.rotation.y = 0.25 * Math.sin(T * 0.9); } };
}

/* ----------------------------------------------------------------- kite -- */

function kite() {
  const group = new THREE.Group(), fly = new THREE.Group();
  group.add(fly);
  const W = 0.34, H = 0.33;
  const tri = (pts, color, z = 0) => ({ geometry: new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.012, bevelEnabled: false }), matrix: place(0, 0, z), color, shade: [0.92, 1.05] });
  fly.add(solid([
    tri([[0, H], [-W, 0.03], [0, 0.03]], '#ff5fa2'), tri([[0, H], [0, 0.03], [W, 0.03]], '#ffd23e'),
    tri([[-W, 0.03], [0, -H], [0, 0.03]], '#ffd23e'), tri([[0, 0.03], [0, -H], [W, 0.03]], '#ff5fa2'),
    tri([[0, -H + 0.05], [-0.1, -H - 0.09], [0.1, -H - 0.09]], '#2f8fe0', -0.004),
    { ...rod([0, H, 0.018], [0, -H, 0.018], 0.007, '#8a5a34') },
    pipe([[-W, 0.03, 0.018], [-W * 0.55, 0.14, 0.018], [0, 0.18, 0.018], [W * 0.55, 0.14, 0.018], [W, 0.03, 0.018]], 0.007, '#8a5a34'),
    ball(0.05, 0, 0.03, 0.02, '#2f8fe0', { sz: 0.2 }, [1, 1]),
  ]));
  // The reel the string is wound on stands at the foot.
  const reel = solid([
    can(0.05, 0.05, 0.13, 0, 0.075, 0, '#ff5fa2', { rz: Math.PI / 2 }), can(0.075, 0.075, 0.016, -0.075, 0.075, 0, '#c98a4b', { rz: Math.PI / 2 }), can(0.075, 0.075, 0.016, 0.075, 0.075, 0, '#c98a4b', { rz: Math.PI / 2 }),
    can(0.014, 0.014, 0.3, 0, 0.075, 0, '#8a5a34', { rz: Math.PI / 2 }),
  ]);
  reel.position.set(0.16, 0, 0.02);
  group.add(reel);
  const n = 20, at = new Float32Array((n + 1) * 6), index = [];
  for (let i = 0; i < n; i += 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setIndex(index);
  const string = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#6a5a78', side: THREE.DoubleSide, fog: false }));
  string.frustumCulled = false; string.userData.castShadow = false; string.userData.receiveShadow = false;
  group.add(string);
  return {
    group,
    act: (a, T) => {
      const k = smooth(a / 1.5);
      const x = -0.04 + 0.06 * Math.sin(T * 1.3), y = 0.42 + 0.25 * k + 0.02 * Math.sin(T * 2.1), rz = 0.1 + 0.12 * Math.sin(T * 1.3 + 0.8) + 0.25 * (1 - k);
      fly.position.set(x, y, 0.02); fly.rotation.set(-0.12, 0.2 * Math.sin(T * 0.9), rz);
      reel.rotation.x = a < 1.5 ? a * 9 : 0;
      const bx = x, by = y - 0.03, ex = 0.16, ey = 0.12;
      for (let i = 0; i <= n; i += 1) {
        const u = i / n, px = bx + (ex - bx) * u + 0.1 * Math.sin(Math.PI * u), py = by + (ey - by) * u;
        at.set([px - 0.004, py, 0.045 + 0.02 * u, px + 0.004, py, 0.045 + 0.02 * u], i * 6);
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}

/* --------------------------------------------------------------- monkey -- */

function monkey() {
  const group = new THREE.Group(), BR = '#9a5f34', CR = '#f6d3a4';
  group.add(solid([
    ball(0.22, 0, 0.27, 0, BR, { sy: 1.15, sz: 0.88 }), ball(0.155, 0, 0.26, 0.085, CR, { sy: 1.15, sz: 0.75 }),
    ...[-1, 1].flatMap((s) => [ball(0.115, s * 0.19, 0.13, 0.12, BR, { sx: 1.0, sy: 0.95, sz: 1.25, ry: s * 0.4 }), ball(0.068, s * 0.235, 0.062, 0.26, CR, { sz: 1.35, sy: 0.85, ry: s * 0.35 })]),
    pipe([[-0.1, 0.1, -0.16], [-0.3, 0.08, -0.16], [-0.43, 0.2, -0.12], [-0.42, 0.38, -0.1], [-0.32, 0.43, -0.09], [-0.27, 0.35, -0.08], [-0.33, 0.3, -0.07]], 0.027, BR, 40),
  ]));
  const head = new THREE.Group(); head.position.set(0, 0.5, 0.03); group.add(head);
  head.add(solid([
    ball(0.225, 0, 0.2, 0, BR, { sz: 0.92, sx: 1.05 }, [0.86, 1.06], 28, 20),
    ...[-1, 1].flatMap((s) => [ball(0.088, s * 0.25, 0.2, -0.01, BR, { sz: 0.5 }), ball(0.058, s * 0.255, 0.2, 0.025, '#f2b48c', { sz: 0.45 })]),
    ...[-1, 1].map((s) => ball(0.105, s * 0.078, 0.235, 0.125, CR, { sz: 0.85, sy: 1.05 })),
    ball(0.15, 0, 0.125, 0.115, CR, { sy: 0.72, sz: 0.85, sx: 1.12 }),
    ball(0.02, 0, 0.175, 0.242, '#6a3a1e', { sx: 1.4 }, [1, 1], 10, 8),
    ...[-1, 0, 1].map((s) => ({ geometry: new THREE.ConeGeometry(0.028, 0.1, 8), matrix: place(s * 0.034, 0.435, 0.02, { rz: -s * 0.45 }), color: BR })),
  ]));
  const f = smiley(0.2, { wide: 0.38, up: 0.0, z: 0.215, smile: 0.32, cheeks: null });
  f.position.y = 0.24; head.add(f);
  const smile = solid([hoop(0.075, 0.009, 0, 0.135, 0.243, '#7a2418', { rz: Math.PI, rx: 0.1 }, Math.PI, 20)], clay, false);
  f.children[2].visible = false; head.add(smile);
  const hand = () => [ball(0.055, 0, 0, 0, CR)];
  const L = limb(0.045, 0.36, BR, hand()), R = limb(0.045, 0.56, BR, hand());
  group.add(L, R);
  return {
    group,
    act: (a, T) => {
      const up = smooth((a - 0.5) / 0.5) * (1 - smooth((a - 6) / 0.5));
      const itch = Math.sin(a * 15) * 0.026 * (a % 2.4 < 1.5 ? 1 : 0.1);
      L.userData.to(-0.17, 0.4, 0.06, -0.21, 0.17, 0.24, -1, -0.2, 0.2);
      R.userData.to(0.17, 0.41, 0.03, 0.21 - 0.04 * up + itch * up, 0.17 + 0.68 * up, 0.24 - 0.05 * up, 0.35 + 0.65 * up, -0.9 * (1 - up), -0.5 * (1 - up));
      head.rotation.set(0, 0.06 * Math.sin(T), -0.13 * up + 0.03 * Math.sin(T * 1.6));
      f.userData.wink(T + 0.7);
    },
  };
}

/* ---------------------------------------------------------------- conch -- */

/**
 * A true conch: one tube that winds round an axis and grows by the same share
 * at every turn, so the small turns make the pointed spire and the last makes
 * the body, drawn out below into a long lip.
 */
function conch() {
  const group = new THREE.Group(), turn = new THREE.Group();
  const TURNS = 6, nu = 190, nv = 30, grow = 0.36;
  const pos = [], col = [], idx = [];
  const white = new THREE.Color('#fff6e6'), warm = new THREE.Color('#e9ad72'), pink = new THREE.Color('#ff8fa3'), c = new THREE.Color();
  for (let i = 0; i <= nu; i += 1) {
    const th = (i / nu) * TURNS * Math.PI * 2, W = Math.exp(-grow * (TURNS * Math.PI * 2 - th) / (Math.PI * 1.0) * 0.5);
    for (let j = 0; j <= nv; j += 1) {
      const v = (j / nv) * Math.PI * 2, cv = Math.cos(v), sv = Math.sin(v);
      const low = Math.max(0, -sv);
      const rad = 1.3 * W * (0.42 + 0.44 * cv * (1 - 0.78 * low ** 1.5) - 0.3 * low ** 1.6);
      // Small knobs on the shoulder of the last turns.
      const knob = 1 + 0.05 * Math.max(0, Math.sin(th * 5)) * Math.max(0, sv) ** 2 * Math.max(0, cv);
      const y = W * (-1.42 + 0.4 * Math.max(0, sv) - 1.5 * low);
      pos.push(Math.max(0.0, rad) * knob * Math.cos(th), y * 1.0, Math.max(0.0, rad) * knob * Math.sin(th));
      const seam = Math.max(0, 1 - Math.abs(v - 0.62) * 3.2);
      const band = 0.5 + 0.5 * Math.sin(v * 7);
      c.copy(white).lerp(warm, Math.min(1, 0.95 * seam + 0.24 * band));
      if (i > nu - 6) c.lerp(pink, (i - nu + 6) / 6 * 0.8);
      col.push(c.r, c.g, c.b);
      if (i < nu && j < nv) { const p = i * (nv + 1) + j; idx.push(p, p + nv + 1, p + 1, p + 1, p + nv + 1, p + nv + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  g.computeVertexNormals(); g.computeBoundingBox();
  const b = g.boundingBox, tall = b.max.y - b.min.y;
  g.translate(0, -(b.max.y + b.min.y) / 2, 0); g.scale(1 / tall, 1 / tall, 1 / tall);
  const shell = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide }));
  // The mouth of the shell: its last ring, closed with a soft pink.
  const last = nu * (nv + 1), mouth = [], p = g.attributes.position;
  let mx = 0, my = 0, mz = 0;
  for (let j = 0; j < nv; j += 1) { mx += p.getX(last + j) / nv; my += p.getY(last + j) / nv; mz += p.getZ(last + j) / nv; }
  for (let j = 0; j < nv; j += 1) mouth.push(mx, my, mz - 0.03, p.getX(last + j), p.getY(last + j), p.getZ(last + j), p.getX(last + j + 1), p.getY(last + j + 1), p.getZ(last + j + 1));
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(mouth, 3)); m.computeVertexNormals();
  const hole = new THREE.Mesh(m, new THREE.MeshStandardMaterial({ color: '#f58ba0', roughness: 0.6, side: THREE.DoubleSide }));
  hole.userData.castShadow = false;
  turn.add(shell, hole);
  const lean = new THREE.Group(); lean.position.y = 0.5; lean.rotation.z = -0.42; lean.add(turn); group.add(lean);
  const shine = glow('#ffffff', 6); shine.position.set(-0.1, 0.62, 0.45); group.add(shine);
  return {
    group,
    act: (a, T) => {
      turn.rotation.y = CONCH_FRONT + Math.PI * 2 * smooth((a - 0.4) / 4.4) + 0.12 * Math.sin(a * 1.2);
      const s = Math.max(0, Math.sin(a * 1.8)) ** 3;
      shine.material.opacity = 0.75 * s; shine.scale.setScalar(0.16 + 0.12 * s); shine.position.x = -0.14 + 0.1 * Math.sin(a * 0.9);
    },
  };
}
/** Which way the conch is turned so that its mouth is seen. */
const CONCH_FRONT = -1.9;

/* ------------------------------------------------------------------ fan -- */

function fan() {
  const group = new THREE.Group(), TEAL = '#1fb5c9', CREAM = '#fff4dc';
  group.add(solid([
    can(0.2, 0.23, 0.05, 0, 0.025, 0, '#2c6fd1', {}, 40), can(0.17, 0.2, 0.025, 0, 0.06, 0, '#4a8bea', {}, 40),
    can(0.026, 0.032, 0.3, 0, 0.2, 0, '#e6edf5'), ...[-0.07, 0, 0.07].map((x, i) => ball(0.018, x, 0.065, 0.16, ['#ffd23e', CREAM, '#ff8fb8'][i], { sy: 0.6 })),
  ]));
  const head = new THREE.Group(); head.position.set(0, 0.645, 0); group.add(head);
  const wires = [];
  for (let i = 0; i < 24; i += 1) { const q = (i / 24) * Math.PI * 2, x = Math.cos(q), y = Math.sin(q); wires.push(rod([x * 0.07, y * 0.07, 0.115], [x * 0.335, y * 0.335, 0.03], 0.0035, '#dfe8f0', 5)); }
  head.add(solid([
    hoop(0.34, 0.016, 0, 0, 0.03, '#2c6fd1', {}, Math.PI * 2, 48), hoop(0.215, 0.005, 0, 0, 0.078, '#dfe8f0'), 
    can(0.09, 0.075, 0.16, 0, 0, -0.1, '#2c6fd1', { rx: Math.PI / 2 }), ...wires,
    can(0.07, 0.07, 0.02, 0, 0, 0.118, '#ffd23e', { rx: Math.PI / 2 }),
  ]));
  const blades = new THREE.Group(); head.add(blades);
  const s = new THREE.Shape(); s.moveTo(0.02, -0.03); s.bezierCurveTo(0.1, -0.13, 0.27, -0.13, 0.3, -0.02); s.bezierCurveTo(0.31, 0.08, 0.18, 0.1, 0.02, 0.05); s.closePath();
  blades.add(solid([0, 1, 2].map((i) => ({ geometry: new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), matrix: place(0, 0, 0.02, { rz: (i * Math.PI * 2) / 3 }), color: [TEAL, '#38c7a7', TEAL][i], shade: [0.95, 1.05] }))));
  // Three ribbons on the rim, blown towards the child when it turns.
  const ribbons = [-0.55, 0, 0.55].map((x, i) => { const r = solid([{ geometry: new THREE.BoxGeometry(0.03, 0.2, 0.004), matrix: place(0, -0.1, 0), color: ['#ff8fb8', '#ffd23e', '#ff8fb8'][i] }], clay, false); r.position.set(x * 0.34, -0.34 * Math.sqrt(1 - x * x * 0.34), 0.05); head.add(r); return r; });
  return {
    group,
    act: (a, T) => {
      const t = Math.max(0, a - 0.25), k = smooth(t / 1.2);
      blades.rotation.z = -(t < 1.2 ? 5.5 * t * t : 5.5 * 1.44 + (t - 1.2) * 11);
      head.rotation.y = 0.32 * Math.sin(T * 0.8);
      ribbons.forEach((r, i) => { r.rotation.x = -k * (0.95 + 0.2 * Math.sin(T * 13 + i * 2)); r.rotation.z = 0.08 * Math.sin(T * 9 + i); });
    },
  };
}

/* ----------------------------------------------------------------- moon -- */

function moon() {
  const group = new THREE.Group();
  const halo = glow('#fffbe0', 1); halo.position.set(0, 0.5, -0.3); halo.scale.setScalar(1.75); group.add(halo);
  const body = new THREE.Group(); body.position.y = 0.5; group.add(body);
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: '#fff0b8', emissiveIntensity: 0.22 });
  const spot = (x, y, r) => { const z = Math.sqrt(0.232 - x * x - y * y) * 0.72; return ball(r, x, y, z, '#f3dd9c', { sz: 0.16, ry: Math.atan2(x, z), rx: -Math.atan2(y, z) }, [1, 1], 18, 10); };
  body.add(solid([ball(0.48, 0, 0, 0, '#fff3c4', { sz: 0.72 }, [0.9, 1.03], 40, 28), spot(-0.26, 0.24, 0.07), spot(0.3, 0.2, 0.05), spot(0.2, 0.34, 0.035), spot(-0.3, -0.24, 0.05), spot(0.27, -0.27, 0.065), spot(0.02, 0.38, 0.045)], skin));
  const f = smiley(0.42, { wide: 0.4, up: 0.12, z: 0.335, smile: 0.34 }); body.add(f);
  return { group, act: (a, T) => { body.rotation.z = 0.1 * Math.sin(T * 1.1); body.rotation.y = 0.12 * Math.sin(T * 0.8); halo.material.opacity = 0.75 + 0.2 * Math.sin(T * 2); f.userData.wink(T); } };
}

/* ---------------------------------------------------------------- camel -- */

function camel() {
  const group = new THREE.Group(), walk = new THREE.Group(), TAN = '#dfa65e', DK = '#b67a3a', LT = '#f5d3a0';
  group.add(walk);
  walk.add(solid([
    ball(0.2, 0.08, 0.5, 0, TAN, { sx: 1.45, sy: 0.88, sz: 0.85 }), ball(0.135, 0.1, 0.67, 0, TAN, { sx: 1.0, sy: 1.12, sz: 0.8 }),
    pipe([[-0.13, 0.5, 0], [-0.25, 0.44, 0], [-0.33, 0.52, 0], [-0.34, 0.66, 0], [-0.34, 0.78, 0]], 0.062, TAN, 28),
    pipe([[0.36, 0.55, 0], [0.41, 0.48, 0], [0.42, 0.36, 0]], 0.014, TAN), ball(0.03, 0.42, 0.34, 0, DK, { sy: 1.5 }),
  ]));
  // A bright cloth over the hump, with tassels.
  const cloth = [
    { geometry: new THREE.SphereGeometry(0.2, 26, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), matrix: place(0.1, 0.615, 0, { sx: 0.86, sy: 1.1, sz: 0.92 }), color: '#2f8fe0', shade: [0.9, 1.05] },
    { geometry: new THREE.TorusGeometry(0.192, 0.013, 8, 36), matrix: place(0.1, 0.672, 0, { rx: Math.PI / 2, sx: 0.87, sy: 0.93 }), color: '#ffd23e' },
  ];
  for (let i = 0; i < 14; i += 1) { const q = (i / 14) * Math.PI * 2; cloth.push(ball(0.017, 0.1 + Math.cos(q) * 0.168, 0.64, Math.sin(q) * 0.18, i % 2 ? '#ff8fb8' : '#ffd23e', { sy: 1.5 }, [1, 1], 8, 6)); }
  for (let i = 0; i < 5; i += 1) cloth.push(ball(0.022, 0.1 + Math.sin((i - 2) * 0.42) * 0.155, 0.745 - 0.012 * (i - 2) ** 2, Math.cos((i - 2) * 0.42) * 0.155, '#ffd23e', { sz: 0.4 }, [1, 1], 10, 8));
  walk.add(solid(cloth));
  const legs = [[-0.12, 0.09], [-0.12, -0.09], [0.27, 0.09], [0.27, -0.09]].map(([x, z]) => {
    const leg = new THREE.Group(); leg.position.set(x, 0.43, z);
    leg.add(solid([pill(0.042, 0.13, 0, -0.08, 0, TAN), pill(0.03, 0.17, 0, -0.27, 0, TAN), ball(0.038, 0, -0.18, 0, TAN), ball(0.05, -0.012, -0.4, 0, DK, { sy: 0.6, sx: 1.2 })]));
    walk.add(leg); return leg;
  });
  // The head looks round to the child; the jaw goes round and round.
  const head = new THREE.Group(); head.position.set(-0.34, 0.83, 0.02); head.scale.setScalar(1.32); walk.add(head);
  head.add(solid([
    ball(0.095, 0, 0.02, 0, TAN, { sy: 0.98, sz: 1.05 }), ball(0.07, 0, -0.005, 0.095, LT, { sy: 0.68, sz: 1.05, sx: 1.05 }),
    ...[-1, 1].flatMap((s) => [ball(0.032, s * 0.085, 0.095, -0.02, TAN, { sy: 1.4, sz: 0.5, rz: -s * 0.7 }), ball(0.008, s * 0.022, 0.018, 0.165, '#8a5a34', {}, [1, 1], 8, 6)]),
    ball(0.045, 0, 0.115, 0.0, DK, { sy: 0.6 }),
  ]));
  const jaw = solid([ball(0.058, 0, 0, 0, LT, { sy: 0.55, sz: 1.05, sx: 1.05 }), hoop(0.034, 0.005, 0, 0.012, 0.054, '#7a2418', { rz: Math.PI, sy: 0.6 }, Math.PI, 16)]);
  jaw.position.set(0, -0.05, 0.09); head.add(jaw);
  const f = smiley(0.15, { wide: 0.36, up: 0.0, z: 0.082, cheeks: null }); f.position.y = 0.055; f.children[2].visible = false; head.add(f);
  // Long lashes.
  for (const e of [f.children[0]]) e.add(solid([-1, 1].flatMap((s) => [0, 1, 2].map((i) => rod([s * (0.05 + (i - 1) * 0.012), 0.026, 0.09], [s * (0.05 + (i - 0.6) * 0.02), 0.046, 0.098], 0.0028, INK, 5))), clay, false));
  return {
    group,
    act: (a, T) => {
      const k = 1 - smooth((a - 0.1) / 1.2), step = a * 9;
      walk.position.x = 0.45 * k;
      legs.forEach((leg, i) => { leg.rotation.z = 0.32 * Math.min(1, k * 2) * Math.sin(step + (i === 1 || i === 2 ? Math.PI : 0)); });
      head.rotation.set(0.06 + 0.03 * Math.sin(T * 1.2), -0.42, 0.03 * Math.sin(T));
      jaw.position.x = 0.02 * Math.sin(T * 7); jaw.position.y = -0.05 - 0.013 * (0.5 + 0.5 * Math.cos(T * 7));
      f.userData.wink(T + 1.4);
    },
  };
}

/* ---------------------------------------------------------------- snake -- */

function snake() {
  const group = new THREE.Group();
  const n = 90, m = 14, pos = new Float32Array((n + 1) * (m + 1) * 3), col = [], idx = [];
  const g1 = new THREE.Color('#3fb34f'), g2 = new THREE.Color('#8fd94f'), belly = new THREE.Color('#fdf2b0'), c = new THREE.Color();
  for (let i = 0; i <= n; i += 1) for (let j = 0; j <= m; j += 1) {
    const v = (j / m) * Math.PI * 2;
    c.copy(Math.floor(i / 4) % 2 ? g1 : g2);
    if (i > 52 && Math.cos(v) > 0.55) c.copy(belly);
    col.push(c.r, c.g, c.b);
    if (i < n && j < m) { const p = i * (m + 1) + j; idx.push(p, p + 1, p + m + 1, p + 1, p + m + 2, p + m + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, clay); mesh.frustumCulled = false; group.add(mesh);
  const head = new THREE.Group(); group.add(head);
  head.add(solid([ball(0.135, 0, 0.03, 0.02, '#3fb34f', { sy: 0.86, sz: 1.08, sx: 1.06 }, [0.9, 1.05], 26, 18), ball(0.115, 0, -0.012, 0.055, '#8fd94f', { sy: 0.62, sz: 1.08, sx: 1.05 })]));
  const f = smiley(0.15, { wide: 0.4, up: 0.35, z: 0.14, smile: 0.36 }); f.position.y = 0.02; head.add(f);
  head.add(solid([hoop(0.062, 0.0065, 0, 0.004, 0.176, '#7a2418', { rz: Math.PI, rx: 0.12, sy: 0.75 }, Math.PI, 20)], clay, false));
  const at = [], T1 = new THREE.Vector3(), side = new THREE.Vector3(), front = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= n; i += 1) at.push(new THREE.Vector3());
  return {
    group,
    act: (a, T) => {
      const rise = smooth((a - 0.05) / 0.9), sway = Math.sin(T * 2.0);
      for (let i = 0; i <= n; i += 1) {
        const u = i / n;
        if (u < 0.6) { // coiled
          const w = u / 0.6, q = w * Math.PI * 4.4 - Math.PI * 0.9, r = 0.34 - 0.19 * w;
          at[i].set(Math.cos(q) * r, 0.085 + 0.2 * w * w, Math.sin(q) * r * 0.85);
        } else { // risen
          const w = (u - 0.6) / 0.4;
          at[i].copy(at[54]);
          const e = smooth(w), h = w * (0.2 + 0.36 * rise);
          at[i].x = at[54].x * (1 - e) + 0.09 * Math.sin(w * Math.PI * 1.25) * rise + sway * 0.11 * w * w;
          at[i].z = at[54].z * (1 - e) + 0.05 * w; at[i].y += h;
        }
      }
      for (let i = 0; i <= n; i += 1) {
        T1.copy(at[Math.min(n, i + 1)]).sub(at[Math.max(0, i - 1)]).normalize();
        // Up the neck the pale belly must face the child.
        side.crossVectors(T1, Math.abs(T1.z) > 0.92 ? UP : Z).normalize();
        if (i <= 54) { side.crossVectors(T1, UP).normalize(); }
        front.crossVectors(side, T1).normalize();
        const r = 0.082 * Math.min(1, 0.12 + (i / n) * 5.5) * (i > 54 ? 1 - 0.18 * (i - 54) / 36 : 1);
        for (let j = 0; j <= m; j += 1) {
          const v = (j / m) * Math.PI * 2, k = (i * (m + 1) + j) * 3, cv = Math.cos(v) * r, sv = Math.sin(v) * r;
          pos[k] = at[i].x + front.x * cv + side.x * sv; pos[k + 1] = at[i].y + front.y * cv + side.y * sv; pos[k + 2] = at[i].z + front.z * cv + side.z * sv;
        }
      }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals();
      head.position.copy(at[n]); head.position.y += 0.03; head.position.z += 0.03;
      head.rotation.set(0.05, 0.12 * sway, -0.16 * sway);
      f.userData.wink(T + 2.2);
    },
  };
}

/* ---------------------------------------------------------------- flute -- */

function flute() {
  const group = new THREE.Group(), lie = new THREE.Group();
  lie.position.set(0.02, 0.42, 0); group.add(lie);
  const L = 1.16, R = 0.05, BAM = '#e3b15c', x = (k) => (k - 0.5) * L;
  const parts = [
    can(R, R, L, 0, 0, 0, BAM, { rz: Math.PI / 2 }, 24),
    ...[0.27, 0.93].map((k) => can(R * 1.09, R * 1.09, 0.022, x(k), 0, 0, '#c98f3e', { rz: Math.PI / 2 }, 24)),
    can(R * 0.7, R * 0.7, 0.004, x(1) + 0.001, 0, 0, '#7a4a1c', { rz: Math.PI / 2 }, 20), can(R * 0.7, R * 0.7, 0.004, x(0) - 0.001, 0, 0, '#7a4a1c', { rz: Math.PI / 2 }, 20),
    ball(0.022, x(0.17), 0.008, R * 0.93, '#5a3312', { sx: 1.25, sz: 0.3 }, [1, 1], 14, 8),
  ];
  for (let i = 0; i < 6; i += 1) parts.push(ball(0.017, x(0.4 + i * 0.078), 0.008, R * 0.95, '#5a3312', { sz: 0.3 }, [1, 1], 12, 8));
  for (const k of [0.045, 0.235, 0.965]) [['#ff5fa2', 0], ['#2f8fe0', 0.022], ['#ff5fa2', 0.044]].forEach(([color, d]) => parts.push(can(R * 1.07, R * 1.07, 0.02, x(k) + d - 0.022, 0, 0, color, { rz: Math.PI / 2 }, 24)));
  lie.add(solid(parts, shiny));
  const tassel = solid([rod([0, 0, 0], [0, -0.1, 0], 0.006, '#ff5fa2'), ball(0.022, 0, -0.1, 0, '#ffd23e'), { geometry: new THREE.ConeGeometry(0.036, 0.13, 12), matrix: place(0, -0.175, 0), color: '#ff5fa2', shade: [1.05, 0.9] }]);
  lie.add(tassel); tassel.position.set(x(0.965), -R, 0.01);
  const note = (two, color) => {
    const h = (px) => [ball(0.045, px, 0, 0, color, { sy: 0.76, sz: 0.45, rz: 0.35 }), can(0.008, 0.008, 0.19, px + 0.038, 0.1, 0, color)];
    return solid(two ? [...h(-0.065), ...h(0.065), { geometry: new THREE.BoxGeometry(0.146, 0.034, 0.018), matrix: place(0.038, 0.19, 0), color }]
      : [...h(0), pipe([[0.038, 0.19, 0], [0.075, 0.15, 0], [0.09, 0.1, 0]], 0.012, color, 10)], clay, false);
  };
  const notes = [note(false, '#ff5fa2'), note(true, '#2f8fe0'), note(false, '#8a4bd6')];
  group.add(...notes);
  return {
    group,
    act: (a, T) => {
      lie.rotation.set(0, 0.12 * Math.sin(T * 0.9), 0.5 + 0.06 * Math.sin(T * 1.5));
      tassel.rotation.z = -lie.rotation.z + 0.18 * Math.sin(T * 1.8);
      notes.forEach((m, i) => {
        const t = a - 0.35 - i * 0.8, u = t < 0 ? -1 : (t % 2.4) / 2.4;
        m.visible = u >= 0;
        m.position.set(-0.36 + 0.28 * i * (0.4 + 0.6 * u) + 0.03 * Math.sin(u * 9 + i), 0.36 + i * 0.05 + 0.5 * u, 0.12);
        m.rotation.z = 0.2 * Math.sin(u * 8 + i);
        m.scale.setScalar(Math.max(0.001, 1.15 * smooth(u / 0.18) * (1 - smooth((u - 0.8) / 0.2))));
      });
    },
  };
}

/* --------------------------------------------------------------- mother -- */

function mother() {
  const group = new THREE.Group(), size = 1 / 1.5, inner = new THREE.Group();
  inner.scale.setScalar(size); group.add(inner);
  const ma = person(MOTHER), boy = person(BOY);
  inner.add(ma.group, boy.group);
  return {
    group,
    act: (a, T) => {
      rest(ma); rest(boy); breathe(ma, T); breathe(boy, T);
      const open = smooth(a / 0.45), come = smooth((a - 0.35) / 0.9), hug = smooth((a - 1.1) / 0.5);
      ma.group.position.set(-0.12, 0, 0); ma.group.rotation.y = 0.12 + 0.12 * hug;
      const x = 0.72 - 0.56 * come;
      boy.group.position.set(x, 0, 0.17 + 0.03 * come); boy.group.rotation.y = -1.0 + 0.3 * hug;
      stride(boy, 0.6 * come * 1.2, Math.min(1, 4 * come * (1 - come)), 0.6);
      show(ma, 0, open * (1 - hug), 0.35); show(ma, 1, open * (1 - hug), 0.35);
      const rock = 0.03 * Math.sin(T * 2.2) * hug;
      ma.body.rotation.z = rock - 0.05 * hug; boy.body.rotation.z = rock;
      armTo(ma, 0, 0.13, 0.13, 0.33, hug); armTo(ma, 1, 0.33, 0.2, 0.2, hug);
      armTo(boy, 0, -0.06, 0.24, 0.2, Math.max(hug, 0.7 * come)); armTo(boy, 1, 0.1, 0.24, 0.24, Math.max(hug, 0.7 * come));
      ma.head.rotation.z = -0.2 * hug; ma.head.rotation.y += 0.15 * hug; boy.head.rotation.y = 0.45 * hug; boy.head.rotation.z = 0.12 * hug;
      if (hug > 0.6) { look(ma, 'happy', 'smile'); look(boy, 'happy', 'smile'); } else { blink(ma, T); look(boy, 'open', 'laugh'); gaze(ma, 0.7, -0.7); }
    },
  };
}

/** Each word's thing: how to build it, and how wide it is beside its height of 1. */
export const THINGS = {
  अंगूर: grapes, पतंग: kite, बंदर: monkey, शंख: conch, पंखा: fan,
  चाँद: moon, ऊँट: camel, साँप: snake, बाँसुरी: flute, माँ: mother,
};
