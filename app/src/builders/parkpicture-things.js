/**
 * The things of the picture talk in the park, built like toys: a swing, a
 * slide, a seesaw, a fountain, an ice cream cart, a dog, a flower bed and a
 * watering can, a kite.
 *
 * Every thing stands on the ground at y 0 with its front to +z, in metres, at
 * the size it is shown big. The small ones in the toy park are the same
 * things made with fewer sides (`light(true)`) and then melted into a few
 * pieces (`melt`).
 *
 * Registers nothing; parkpicture.js uses it.
 */

import { mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;

/* --------------------------------------------------------------- stuff -- */

/**
 * Matte colour that can be paled towards the page and lit up, both by a
 * number and both without touching anybody else's: `pale(0..1)`, `lit(0..1)`.
 * The paling is done last of all, on the finished colour, so 1 is exactly the
 * page.
 */
export function stuff(page) {
  const uniforms = { uPale: { value: 0 }, uLit: { value: 0 }, uPage: { value: new THREE.Vector3() } };
  const n = Number.parseInt(page.slice(1), 16);
  uniforms.uPage.value.set((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uPale; uniform float uLit; uniform vec3 uPage;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb * (1.0 + 0.1 * uLit), uPage, uPale);');
  };
  m.customProgramCacheKey = () => 'parkpicture-stuff';
  m.userData.pale = (k) => { uniforms.uPale.value = k; };
  m.userData.lit = (k) => { uniforms.uLit.value = k; };
  return m;
}

let fine = 1;
/** Make what is built next with fewer sides, or with all of them again. */
export const light = (on) => { fine = on ? 0.5 : 1; };
const seg = (n) => Math.max(5, Math.round(n * fine));

export const box = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color, shade: [0.93, 1.03] });
export const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 24) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, seg(sides)), matrix: place(x, y, z, turn), color, shade: [0.92, 1.03] });
export const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.06], across = 16, up = 12) => ({ geometry: new THREE.SphereGeometry(r, seg(across), seg(up)), matrix: place(x, y, z, turn), color, shade });
export const hoop = (r, thick, x, y, z, color, turn = {}, arc = TAU) => ({ geometry: new THREE.TorusGeometry(r, thick, seg(8), seg(28), arc), matrix: place(x, y, z, turn), color });
export const bar = (from, to, r, color, sides = 10) => rod(from, to, r, color, seg(sides));

export function made(parts, paint, { casts = true, takes = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), paint);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}
export const joint = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

/**
 * Melt everything under `root` into one mesh, except what hangs from the
 * joints in `keep`, each of which is melted into one mesh of its own. What is
 * hidden is left out. A person of thirty pieces becomes one or two.
 */
export function melt(root, keep, paint) {
  root.updateMatrixWorld(true);
  const kept = new Set(keep), heads = [root, ...keep], piles = new Map(heads.map((h) => [h, []]));
  const gather = (node, head) => {
    if (!node.visible) return;
    const mine = kept.has(node) ? node : head;
    if (node.isMesh) piles.get(mine).push(node);
    for (const child of node.children) gather(child, mine);
  };
  gather(root, root);
  const inverse = new THREE.Matrix4(), m = new THREE.Matrix4(), fresh = [];
  for (const head of heads) {
    inverse.copy(head.matrixWorld).invert();
    const meshes = piles.get(head);
    let total = 0;
    for (const one of meshes) total += one.geometry.index?.count ?? one.geometry.getAttribute('position').count;
    const position = new Float32Array(total * 3), normal = new Float32Array(total * 3), color = new Float32Array(total * 3);
    let at = 0;
    for (const one of meshes) {
      const g = one.geometry.index ? one.geometry.toNonIndexed() : one.geometry.clone();
      g.applyMatrix4(m.multiplyMatrices(inverse, one.matrixWorld));
      position.set(g.getAttribute('position').array, at); normal.set(g.getAttribute('normal').array, at); color.set(g.getAttribute('color').array, at);
      at += g.getAttribute('position').count * 3;
      g.dispose();
    }
    if (!total) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    const mesh = new THREE.Mesh(g, paint);
    mesh.userData.castShadow = true; mesh.userData.receiveShadow = false;
    fresh.push([head, mesh]);
  }
  // Take the old pieces away, but leave the joints that are kept where they hang.
  const old = [];
  root.traverse((o) => { if (o.isMesh) old.push(o); });
  for (const o of old) { o.removeFromParent(); o.geometry.dispose(); }
  for (const [head, mesh] of fresh) head.add(mesh);
}

/**
 * A soft tube whose line is given afresh each frame: a lead, a kite's string,
 * an arc of water. `lay(at, thick)`: `at(u, out)` is where it is `u` of the
 * way along, `thick(u)` how thick it is there.
 */
export function cord(paint, steps = 14, sides = 6, color = '#ffffff') {
  const n = steps + 1, position = new Float32Array(n * sides * 3), normal = new Float32Array(n * sides * 3), tint = new Float32Array(n * sides * 3), index = [];
  const c = new THREE.Color(color);
  for (let i = 0; i < n * sides; i += 1) tint.set([c.r, c.g, c.b], i * 3);
  for (let i = 0; i < steps; i += 1) for (let j = 0; j < sides; j += 1) {
    const a = i * sides + j, b = i * sides + ((j + 1) % sides), e = a + sides, d = b + sides;
    index.push(a, b, d, a, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, paint);
  mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  const p = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), t = new THREE.Vector3(), UP = new THREE.Vector3(0.031, 0.02, 1).normalize();
  mesh.userData.lay = (at, thick) => {
    for (let i = 0; i < n; i += 1) {
      const u = i / steps, r = thick(u);
      at(u, p); at(Math.min(1, u + 0.02), d); at(Math.max(0, u - 0.02), q); d.sub(q).normalize();
      s.crossVectors(d, UP).normalize(); t.crossVectors(s, d);
      for (let j = 0; j < sides; j += 1) {
        const a = (j * TAU) / sides, x = Math.cos(a), y = Math.sin(a), k = (i * sides + j) * 3;
        const nx = s.x * x + t.x * y, ny = s.y * x + t.y * y, nz = s.z * x + t.z * y;
        position[k] = p.x + nx * r; position[k + 1] = p.y + ny * r; position[k + 2] = p.z + nz * r;
        normal[k] = nx; normal[k + 1] = ny; normal[k + 2] = nz;
      }
    }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  };
  return mesh;
}

/* --------------------------------------------------------------- swing -- */

export const SWING = { top: 1.47, long: 1.02 };

/** A frame of two A's with a beam between, and a seat on two ropes that hangs from `arm`: it swings to +x. */
export function swing(paint) {
  const g = new THREE.Group(), parts = [], { top, long } = SWING, w = 0.95;
  for (const z of [-w, w]) {
    for (const s of [-1, 1]) parts.push(bar([s * 0.47, 0, z * 1.08], [0, top, z], 0.036, '#2f9be0', 14), ball(0.055, s * 0.47, 0.02, z * 1.08, '#1f6fb0', { sy: 0.6 }));
    parts.push(bar([-0.28, 0.6, z * 1.047], [0.28, 0.6, z * 1.047], 0.022, '#2f9be0'), ball(0.062, 0, top, z, '#ffc62e'));
  }
  parts.push(bar([0, top, -w - 0.05], [0, top, w + 0.05], 0.042, '#f0503c', 14));
  g.add(made(parts, paint));
  const arm = joint(g, 0, top, 0), seat = [];
  for (const s of [-1, 1]) seat.push(bar([0, 0, s * 0.215], [0, -long, s * 0.215], 0.013, '#c98a3c', 7), hoop(0.034, 0.012, 0, -0.02, s * 0.215, '#ffc62e'));
  seat.push(box(0.24, 0.045, 0.5, 0, -long, 0, '#ffc62e'));
  arm.add(made(seat, paint));
  return { g, arm };
}

/* --------------------------------------------------------------- slide -- */

export const SLIDE = { high: 0.8, ladder: [[-1.02, 0], [-0.72, 0.8]], rungs: 5 };
export const chuteLine = new THREE.CatmullRomCurve3([[-0.32, 0.8], [-0.1, 0.735], [0.2, 0.5], [0.52, 0.25], [0.82, 0.135], [1.16, 0.12]].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');

export function slide(paint) {
  const g = new THREE.Group(), parts = [], { high, ladder: [a, b], rungs } = SLIDE;
  for (const z of [-0.19, 0.19]) {
    parts.push(bar([a[0], 0, z], [b[0] + 0.12, high + 0.32, z], 0.026, '#7a4fd0', 12), bar([-0.36, 0, z], [-0.36, high + 0.26, z], 0.026, '#7a4fd0', 12));
    parts.push(bar([b[0] + 0.12, high + 0.32, z], [-0.36, high + 0.26, z], 0.024, '#ffc62e', 12), ball(0.036, b[0] + 0.12, high + 0.32, z, '#ffc62e'), ball(0.036, -0.36, high + 0.26, z, '#ffc62e'));
    parts.push(bar([0.62, 0, z * 0.8], [0.62, 0.17, z * 0.8], 0.024, '#7a4fd0'));
  }
  for (let i = 1; i <= rungs; i += 1) { const k = i / (rungs + 0.4); parts.push(bar([a[0] + (b[0] - a[0]) * k, high * k, -0.2], [a[0] + (b[0] - a[0]) * k, high * k, 0.2], 0.022, '#ffc62e')); }
  parts.push(box(0.4, 0.05, 0.44, -0.53, high - 0.025, 0, '#7a4fd0'));
  // The chute: a bed with a round lip each side.
  const N = Math.round(22 * fine) + 4, out = [], p = new THREE.Vector3(), q = new THREE.Vector3(), rows = [];
  for (let i = 0; i <= N; i += 1) {
    chuteLine.getPointAt(i / N, p); chuteLine.getTangentAt(i / N, q);
    const up = [-q.y, q.x];
    rows.push([[0.09, -0.205], [0.095, -0.185], [0, -0.165], [0, 0.165], [0.095, 0.185], [0.09, 0.205], [-0.035, 0.18], [-0.035, -0.18], [0.09, -0.205]].map(([h, z]) => [p.x + up[0] * h, p.y + up[1] * h, z]));
  }
  for (let i = 0; i < N; i += 1) for (let j = 0; j < 8; j += 1) { const A = rows[i][j], B = rows[i][j + 1], C = rows[i + 1][j + 1], D = rows[i + 1][j]; out.push(...A, ...C, ...B, ...A, ...D, ...C); }
  const chute = new THREE.BufferGeometry();
  chute.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); chute.computeVertexNormals();
  parts.push({ geometry: chute, color: '#f4502f' });
  g.add(made(parts, paint));
  return { g };
}

/* -------------------------------------------------------------- seesaw -- */

export const SEESAW = { pivot: 0.37, seat: 0.9 };

export function seesaw(paint) {
  const g = new THREE.Group(), y = SEESAW.pivot;
  g.add(made([
    { geometry: new THREE.CylinderGeometry(0.1, 0.24, y - 0.02, seg(20)), matrix: place(0, y / 2, 0), color: '#8a5fd8', shade: [0.88, 1.05] },
    drum(0.3, 0.32, 0.06, 0, 0.03, 0, '#6d45bd'), drum(0.075, 0.075, 0.36, 0, y, 0, '#ffc62e', { rx: Math.PI / 2 }),
  ], paint));
  const arm = joint(g, 0, y, 0), parts = [box(2.3, 0.06, 0.2, 0, 0.05, 0, '#ffb02e')];
  for (const s of [-1, 1]) {
    parts.push(box(0.36, 0.05, 0.27, s * SEESAW.seat, 0.095, 0, s < 0 ? '#ef4f4a' : '#29a86a'), drum(0.135, 0.135, 0.05, s * 1.08, 0.095, 0, s < 0 ? '#ef4f4a' : '#29a86a'));
    parts.push(bar([s * 0.56, 0.08, 0], [s * 0.56, 0.3, 0], 0.018, '#2f6fb8'), bar([s * 0.56, 0.3, -0.14], [s * 0.56, 0.3, 0.14], 0.021, '#2f6fb8'));
  }
  arm.add(made(parts, paint));
  return { g, arm };
}

/* ------------------------------------------------------------ fountain -- */

export const POOL = { r: 0.78, water: 0.2, nozzle: 0.7 };
const lathe = (points, color, sides = 40) => ({ geometry: new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(...p)), seg(sides)), color, shade: [0.9, 1.05] });

export function fountain(paint) {
  const g = new THREE.Group(), { r, water, nozzle } = POOL;
  g.add(made([
    lathe([[0.001, 0.02], [r + 0.03, 0.0], [r + 0.05, 0.06], [r - 0.01, 0.1], [r, 0.2], [r + 0.07, 0.23], [r + 0.07, 0.29], [r + 0.03, 0.315], [r - 0.06, 0.315], [r - 0.08, 0.28], [r - 0.09, 0.1]], '#f4c9a0'),
    { geometry: new THREE.CircleGeometry(r - 0.07, seg(40)), matrix: place(0, water, 0, { rx: -Math.PI / 2 }), color: '#4db8ee' },
    lathe([[0.14, 0.1], [0.15, 0.22], [0.085, 0.28], [0.075, 0.42], [0.12, 0.47], [0.3, 0.53], [0.34, 0.58], [0.32, 0.6], [0.2, 0.575], [0.06, 0.57], [0.055, nozzle], [0.001, nozzle]], '#ffdfb8', 30),
    { geometry: new THREE.CircleGeometry(0.3, seg(30)), matrix: place(0, 0.585, 0, { rx: -Math.PI / 2 }), color: '#7fd0f5' },
  ], paint));
  return { g };
}

/* ---------------------------------------------------------------- cart -- */

export function coneParts(x, y, z, k = 1, scoop = '#ff8fb6') {
  return [
    { geometry: new THREE.ConeGeometry(0.055 * k, 0.17 * k, seg(14)), matrix: place(x, y - 0.085 * k, z, { rx: Math.PI }), color: '#e5a04c', shade: [1.05, 0.9] },
    ball(0.072 * k, x, y + 0.03 * k, z, scoop, {}, [0.88, 1.06]), ball(0.054 * k, x, y + 0.115 * k, z, '#fff3d6', {}, [0.9, 1.04]), ball(0.02 * k, x, y + 0.18 * k, z, '#e03a3a', {}, [1, 1], 10, 8),
  ];
}

export function cart(paint) {
  const g = new THREE.Group(), parts = [];
  parts.push(box(1.12, 0.46, 0.52, 0, 0.49, 0, '#fff7ea'), box(1.2, 0.05, 0.6, 0, 0.735, 0, '#ff7f9f'), box(1.14, 0.26, 0.535, 0, 0.2, 0, '#5cc4e8'));
  // Two lids on top, a big cone painted on the front.
  parts.push(drum(0.1, 0.1, 0.03, -0.3, 0.77, 0.05, '#5cc4e8'), ball(0.022, -0.3, 0.795, 0.05, '#ffc62e'));
  parts.push(...coneParts(0, 0.53, 0.29, 1.15), ...coneParts(-0.3, 0.53, 0.29, 0.8, '#8bd6a0'), ...coneParts(0.3, 0.53, 0.29, 0.8, '#ffc62e'));
  for (const s of [-1, 1]) {
    const x = s * 0.36;
    parts.push(hoop(0.175, 0.03, x, 0.205, 0.31, '#ef4f4a'), drum(0.04, 0.04, 0.07, x, 0.205, 0.31, '#ffc62e', { rx: Math.PI / 2 }));
    for (let i = 0; i < 4; i += 1) parts.push(box(0.34, 0.02, 0.02, x, 0.205, 0.31, '#ffc62e', { rz: (i * Math.PI) / 4 }));
    for (const z of [-0.25, 0.22]) parts.push(bar([s * 0.54, 0.74, z], [s * 0.54, 1.34, z], 0.016, '#ffffff'));
  }
  // The awning: stripes with round ends hanging at the front.
  const n = 8, w = 1.32 / n;
  for (let i = 0; i < n; i += 1) {
    const x = -0.66 + w * (i + 0.5), c = i % 2 ? '#fffaf0' : '#ef4f4a';
    parts.push(box(w, 0.03, 0.78, x, 1.4, 0, c, { rx: 0.2 }), drum(w / 2, w / 2, 0.03, x, 1.315, 0.39, c, { rx: Math.PI / 2 }, 14));
  }
  g.add(made(parts, paint));
  return { g };
}

/* ----------------------------------------------------------------- dog -- */

/** A round golden dog with floppy brown ears (after the dog of The Greedy Dog), facing +z, 1.2 m to the top of his head. */
export function dog(paint) {
  const coat = '#f0a63c', cream = '#fff0d2', ear = '#9a5a2c', lit = [0.8, 1.06];
  const limb = (a, b, r0, r1, c) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    return [{ geometry: new THREE.CylinderGeometry(r1, r0, L, seg(14), 1, true), matrix: new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), color: c, shade: lit }, ball(r0, ...a, c, {}, lit), ball(r1, ...b, c, {}, lit)];
  };
  const g = new THREE.Group(), body = joint(g);
  body.add(made([
    ball(0.2, 0, 0.56, -0.02, coat, { sx: 0.96, sz: 1.86 }, lit, 22, 16), ball(0.218, 0, 0.578, 0.21, coat, {}, lit, 22, 16), ball(0.205, 0, 0.568, -0.26, coat, {}, lit, 20, 14),
    ball(0.165, 0, 0.535, 0.335, cream, { sx: 0.86, sy: 1.12, sz: 0.62 }, [0.9, 1.04]), ball(0.16, 0, 0.435, 0.02, cream, { sx: 0.78, sy: 0.5, sz: 1.9 }),
    ...limb([0, 0.66, 0.29], [0, 0.875, 0.405], 0.135, 0.122, coat), hoop(0.127, 0.032, 0, 0.79, 0.36, '#e23a3a', { rx: -1.05 }), ball(0.036, 0, 0.72, 0.475, '#ffd23f', { sz: 0.6 }),
  ], paint));
  const legs = [[0.115, 0.25, 0.098], [-0.115, 0.25, 0.098], [0.122, -0.27, 0.128], [-0.122, -0.27, 0.128]].map(([x, z, thigh]) => {
    const leg = joint(body, x, 0.46, z);
    leg.add(made([ball(thigh, 0, -0.02, 0, coat, { sx: 0.82, sy: 1.15 }, lit), drum(0.08, 0.068, 0.36, 0, -0.2, 0, coat, {}, 14), ball(0.088, 0, -0.405, 0.035, cream, { sy: 0.62, sz: 1.32 })], paint));
    return leg;
  });
  const tail = joint(body, 0, 0.67, -0.43);
  tail.add(made([...limb([0, 0, 0], [0, 0.17, -0.2], 0.055, 0.045, coat), ...limb([0, 0.17, -0.2], [0, 0.36, -0.24], 0.045, 0.036, coat), ball(0.05, 0, 0.39, -0.24, cream, { sy: 1.3 })], paint));
  const head = joint(body, 0, 0.86, 0.4);
  head.rotation.order = 'YXZ';
  head.add(made([
    ball(0.225, 0, 0.12, 0.05, coat, { sy: 0.96 }, [0.86, 1.07], 26, 18), ball(0.13, 0, 0.066, 0.25, cream, { sx: 0.98, sy: 0.6, sz: 1.36 }, [0.9, 1.05], 22, 16),
    ball(0.052, 0, 0.1, 0.42, '#2b1d17', { sx: 1.12, sy: 0.84, sz: 0.9 }), ball(0.088, 0, 0.004, 0.2, '#8a2a36', { sx: 0.9, sy: 0.5, sz: 1.4 }), ball(0.1, -0.118, 0.185, 0.19, ear, { sx: 0.42, sy: 1.08 }, [0.92, 1.05]),
    ball(0.1, 0, -0.055, 0.215, cream, { sx: 0.9, sy: 0.4, sz: 1.35, rx: 0.3 }), ball(0.056, 0, -0.04, 0.3, '#f58a9b', { sx: 0.95, sy: 0.32, sz: 1.5, rx: 0.4 }),
    ...[-1, 1].flatMap((s) => [ball(0.06, s * 0.112, 0.17, 0.215, '#ffffff', {}, [0.95, 1]), ball(0.042, s * 0.122, 0.174, 0.244, '#1b1612', {}, [1, 1]), ball(0.014, s * 0.13, 0.194, 0.276, '#ffffff', {}, [1, 1], 8, 6)]),
  ], paint));
  const ears = [-1, 1].map((s) => {
    const e = joint(head, s * 0.175, 0.275, 0);
    e.add(made([ball(0.1, s * 0.03, -0.15, 0, ear, { sx: 0.4, sy: 1.6, sz: 0.98 }, [0.8, 1.05])], paint));
    return e;
  });
  const collar = new THREE.Object3D(); collar.position.set(0, 0.87, 0.25); body.add(collar);
  return { g, body, legs, tail, head, ears, collar };
}

/* ------------------------------------------------- flowers and the can -- */

const PETALS = ['#ff5d8f', '#ffc62e', '#8f5fe0', '#ff7a3c', '#ff5d8f', '#4a9df0', '#ffc62e'];
export const BED = Array.from({ length: 7 }, (_, i) => ({ x: 0.24 + i * 0.15, z: i % 2 ? -0.13 : 0.1, tall: i % 2 ? 0.37 : 0.25 }));

/** A bed of seven flowers, each on a stem that droops (`stem`), with petals that open (`petals`). */
export function flowerBed(paint) {
  const g = new THREE.Group();
  g.add(made([box(1.2, 0.12, 0.5, 0.69, 0.06, 0, '#e5a463'), box(1.1, 0.03, 0.42, 0.69, 0.12, 0, '#7a4a2c')], paint, { takes: true }));
  const flowers = BED.map(({ x, z, tall }, i) => {
    const foot = joint(g, x, 0.12, z);
    foot.add(made([bar([0, 0, 0], [0, tall, 0], 0.014, '#3fa650'), ball(0.06, 0.05, tall * 0.42, 0.01, '#4fbb60', { sx: 1.2, sy: 0.35, sz: 0.6, rz: 0.5 }), ball(0.06, -0.05, tall * 0.32, 0.01, '#4fbb60', { sx: 1.2, sy: 0.35, sz: 0.6, rz: -0.5 })], paint));
    const neck = joint(foot, 0, tall, 0), face = joint(neck, 0, 0.02, 0.02);
    face.rotation.x = 0.35;
    const petals = [];
    for (let k = 0; k < 7; k += 1) {
      const p = joint(face); p.rotation.z = (k * TAU) / 7;
      const tip = joint(p);
      tip.add(made([ball(0.052, 0, 0.082, 0, PETALS[i], { sx: 0.82, sy: 1.25, sz: 0.4 }, [0.92, 1.05], 10, 8)], paint, { casts: false }));
      petals.push(tip);
    }
    face.add(made([ball(0.05, 0, 0, 0.012, PETALS[i] === '#ffc62e' ? '#c96a1e' : '#ffd84d', { sz: 0.6 })], paint));
    const bud = made([ball(0.055, 0, 0.0, 0.01, PETALS[i], { sy: 1.3 }), ball(0.05, 0, -0.045, 0, '#3fa650')], paint);
    neck.add(bud);
    return { foot, neck, petals, face, bud, i };
  });
  return { g, flowers };
}

/** How a flower stands: `open` 0 is a drooping bud, 1 a flower wide open. */
export function bloom(f, open, sway = 0) {
  const s = f.i % 2 ? 1 : -1, w = 1 - open;
  f.foot.rotation.z = s * 0.22 * w + sway;
  f.foot.scale.y = 0.72 + 0.28 * open;
  f.neck.rotation.set(1.0 * w, 0, 0);
  f.bud.visible = open < 0.35; f.face.visible = open > 0.12;
  f.face.scale.setScalar(0.35 + 0.8 * open);
  for (const p of f.petals) p.rotation.x = 1.25 * Math.max(0, 1 - open * 1.1);
}

/** A watering can, its spout to +x; `rose` is where the water leaves. */
export function can(paint) {
  const g = new THREE.Group();
  g.add(made([
    drum(0.105, 0.125, 0.21, 0, 0, 0, '#2f9be0'), hoop(0.106, 0.012, 0, 0.105, 0, '#ffc62e', { rx: Math.PI / 2 }), hoop(0.122, 0.012, 0, -0.09, 0, '#ffc62e', { rx: Math.PI / 2 }),
    bar([0.1, -0.05, 0], [0.3, 0.12, 0], 0.025, '#2f9be0'), { geometry: new THREE.CylinderGeometry(0.065, 0.025, 0.06, seg(16)), matrix: place(0.325, 0.142, 0, { rz: -0.87 }), color: '#ffc62e' },
    hoop(0.1, 0.017, 0, 0.11, 0, '#ffc62e', {}, Math.PI), hoop(0.075, 0.016, -0.12, 0, 0, '#ffc62e', { rz: Math.PI / 2 }, Math.PI),
  ], paint));
  const rose = new THREE.Object3D(); rose.position.set(0.35, 0.165, 0); g.add(rose);
  return { g, rose };
}

/* ---------------------------------------------------------------- kite -- */

/** A diamond kite of four colours, its middle at the origin, its point down; the tail is a chain of bows from `tail`. */
export function kite(paint) {
  const g = new THREE.Group(), face = [], W = 0.27, H = 0.3, L = 0.4;
  const tri = (a, b, c, color) => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); t.computeVertexNormals(); return { geometry: t, color }; };
  const O = [0, 0, 0.05], U = [0, H, 0], D = [0, -L, 0], A = [-W, 0, 0], B = [W, 0, 0];
  face.push(tri(O, U, A, '#ef3b2c'), tri(O, B, U, '#ffb400'), tri(O, A, D, '#1690d8'), tri(O, D, B, '#ee4f96'));
  for (const [p, q] of [[U, B], [B, D], [D, A], [A, U]]) face.push(bar(p, q, 0.011, '#ffffff', 6));
  for (const s of [-1, 1]) face.push(ball(0.03, s * 0.075, 0.03, 0.045, '#3a2414', { sz: 0.4, sy: 1.25 }));
  face.push({ geometry: new THREE.TorusGeometry(0.062, 0.011, 6, 14, Math.PI), matrix: place(0, -0.03, 0.05, { rz: Math.PI }), color: '#3a2414' });
  g.add(made(face, paint, { casts: false }));
  const bows = ['#ef3b2c', '#ffb400', '#1690d8', '#ee4f96', '#7d4bd6'].map((c) => {
    const b = joint(g);
    b.add(made([-1, 1].map((s) => ({ geometry: new THREE.ConeGeometry(0.036, 0.075, seg(8)), matrix: place(s * 0.034, 0, 0, { rz: s * Math.PI / 2 }), color: c })), paint, { casts: false }));
    return b;
  });
  const line = cord(paint, 14, 5, '#ffffff'); g.add(line);
  const at = (u, out, T) => out.set(0.09 * Math.sin(u * 5 - T * 5) * u + 0.16 * u, -L - 0.52 * u, 0.02);
  const p = new THREE.Vector3();
  const wave = (T) => {
    line.userData.lay((u, out) => at(u, out, T), () => 0.007);
    bows.forEach((b, i) => { at((i + 1) / 5, p, T); b.position.copy(p); b.rotation.z = 0.5 * Math.cos(((i + 1) / 5) * 5 - T * 5); });
  };
  wave(0);
  return { g, wave };
}

export function tree(paint, x, y, z, k = 1) {
  return [bar([x, y, z], [x, y + 0.3 * k, z], 0.045 * k, '#b9824e'), ball(0.24 * k, x, y + 0.48 * k, z, '#4fb562'), ball(0.17 * k, x - 0.16 * k, y + 0.38 * k, z + 0.03, '#47aa5a'), ball(0.17 * k, x + 0.16 * k, y + 0.4 * k, z + 0.02, '#5cc06e')];
}
