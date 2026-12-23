/**
 * The ten things that make the sounds of the "sounds around me" lesson
 * (awaazkhel.js), built from simple shapes like a set of wooden toys: a door
 * bell, a pressure cooker, a telephone, rain on a tin roof, a car, a temple
 * bell, a clock, a train and a door (the clapping children are awaaz-folk.js).
 *
 * Each is made with an ink of its own (`ink`). An ink can be let fade: 0 is
 * the thing in its own colours, 1 is one flat pale colour, which is how a
 * thing is shown before the child has guessed it.
 *
 * Each thing is `{ group, ink, high, wide, mouth, act(s) }`. Its place is the
 * ground under its middle and it faces +z. `mouth` is where its sound comes
 * out (`lean`: which way, a turn from straight up; none if its steam or its
 * hands show that already). `act(s)` puts it in one moment: `s.on` is how loudly it is sounding
 * now (0 to 1), `s.t` a clock, `s.hit` how long ago the last beat fell and
 * `s.n` which beat that was. Nothing is remembered from one moment to the next.
 *
 * Registers nothing.
 */

import { mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2, HALF = Math.PI / 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);

/** A paint for one thing. `ink.fade(k, tint)` lets it go pale: all of its own colours at 0, all `tint` at 1. */
export function makeInk({ rough = 0.62, clear = 1 } = {}) {
  const uPale = { value: 0 }, uTint = { value: new THREE.Vector3(1, 1, 1) };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, side: THREE.DoubleSide });
  if (clear < 1) { m.transparent = true; m.opacity = clear; m.depthWrite = false; }
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uPale = uPale; shader.uniforms.uTint = uTint;
    shader.fragmentShader = `uniform float uPale;\nuniform vec3 uTint;\n${shader.fragmentShader}`
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, uTint, uPale);');
  };
  m.customProgramCacheKey = () => 'awaaz-ink';
  m.fade = (k, tint) => { uPale.value = clamp01(k); uTint.value.set(...tint); };
  return m;
}

/* ------------------------------------------------------------- shapes -- */

const box = (w, h, d, x, y, z, color, turn = {}, shade) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color, shade });
const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 24, shade) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color, shade });
/** A round thing that faces the child: a disc `d` thick. */
const disc = (r, d, x, y, z, color, sides = 32) => drum(r, r, d, x, y, z, color, { rx: HALF }, sides);
const ball = (r, x, y, z, color, turn = {}, shade = [0.88, 1.05], across = 14, up = 9) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const ring = (r, thick, x, y, z, color, turn = {}, sides = 22) => ({ geometry: new THREE.TorusGeometry(r, thick, 5, sides), matrix: place(x, y, z, turn), color });
const spun = (outline, x, y, z, color, turn = {}, shade = [0.86, 1.06], sides = 34) => ({ geometry: new THREE.LatheGeometry(outline.map(([r, h]) => new THREE.Vector2(r, h)), sides), matrix: place(x, y, z, turn), color, shade });

/** A shape cut out of board, `d` thick with soft edges, its middle at z 0. */
function board(shape, d, soft = 0.02, curve = 6) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: d - soft * 2, bevelEnabled: true, bevelThickness: soft, bevelSize: soft, bevelOffset: -soft, bevelSegments: 1, curveSegments: curve });
  g.translate(0, 0, -(d - soft * 2) / 2);
  return g;
}
function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -HALF, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, HALF, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, HALF, Math.PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
const soft = (w, h, d, x, y, z, color, { r = 0.06, turn = {}, shade, edge = 0.02 } = {}) => ({ geometry: board(roundRect(w, h, r), d, edge, r > 0.055 ? 4 : 2), matrix: place(x, y, z, turn), color, shade });
/** A line of points as a board. */
function cut(points, d, edge = 0.02) {
  const s = new THREE.Shape();
  points.forEach((p, i) => { if (!i) s.moveTo(p[0], p[1]); else if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]); else s.lineTo(p[0], p[1]); });
  s.closePath();
  return board(s, d, edge);
}

function made(parts, ink, casts = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), ink);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  return mesh;
}
function hung(x, y, z, ...inside) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(...inside);
  return g;
}

/** A light that comes on: a soft round glow, its own strength. */
let glowMap = null;
export function glow(color) {
  if (!glowMap) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const c = canvas.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    glowMap = new THREE.CanvasTexture(canvas);
    glowMap.colorSpace = THREE.SRGBColorSpace;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  s.userData.castShadow = false;
  s.visible = false;
  return s;
}
export function shine(s, k, size) { s.visible = k > 0.01; s.material.opacity = clamp01(k); s.scale.setScalar(size); }

/* ------------------------------------------------------------- things -- */

const BRASS = '#f2b632', BRASS2 = '#c98a1c', INK = '#33303f', CREAM = '#fff3da', STEEL = '#c5d0da', STEEL2 = '#93a3b3';

/** The door bell: a piece of wall beside a blue door, a brass gong with its little hammer, and under it a big red button. */
function doorbell() {
  const ink = makeInk(), wall = makeInk(), bold = makeInk(), g = new THREE.Group();
  // Before it is guessed, the bell and its button are a dark shape on a pale wall.
  wall.guess = '#bfe0e1'; bold.guess = '#5b9ca6';
  g.add(made([soft(1.0, 1.5, 0.16, -0.16, 0.75, 0, '#ffe2b0', { shade: [0.94, 1.03] }), soft(0.5, 0.5, 0.06, -0.2, 0.4, 0.1, '#ffffff', { r: 0.12, shade: [0.92, 1] })], wall), made([
    // The door: only its near edge, with a panel and its knob.
    soft(0.5, 1.5, 0.1, 0.5, 0.75, -0.01, '#2f7fc4', { r: 0.03 }), soft(0.3, 0.52, 0.03, 0.54, 1.08, 0.045, '#5aa3de', { r: 0.03, edge: 0.008 }), soft(0.3, 0.52, 0.03, 0.54, 0.42, 0.045, '#5aa3de', { r: 0.03, edge: 0.008 }),
    soft(0.09, 1.54, 0.2, 0.3, 0.77, 0, '#8a5230', { r: 0.02 }),
    ball(0.045, 0.4, 0.75, 0.1, BRASS),
  ], ink), made([
    // The wire from the button up to the gong, and the ring of the button.
    rod([-0.2, 0.62, 0.09], [-0.2, 1.1, 0.09], 0.014, '#8a5230', 8),
    ring(0.165, 0.024, -0.2, 0.4, 0.135, BRASS),
  ], bold));
  const button = made([drum(0.14, 0.145, 0.09, 0, 0, 0, '#e8352b', { rx: HALF }, 30), ball(0.14, 0, 0, 0.04, '#f0483c', { sz: 0.35 })], bold);
  const gong = made([spun([[0.001, 0.17], [0.1, 0.16], [0.2, 0.115], [0.265, 0.045], [0.285, 0], [0.262, 0]], 0, 0, 0, BRASS, { rx: HALF }), ball(0.045, 0, 0, 0.17, BRASS2)], bold);
  const hammer = made([rod([0, 0, 0], [0.1, 0.3, 0.02], 0.016, INK, 8), ball(0.05, 0.1, 0.31, 0.02, INK)], bold);
  const gongAt = hung(-0.2, 1.16, 0.09, gong), hammerAt = hung(0.09, 0.86, 0.14, hammer), light = glow('#ff6a4d');
  light.position.set(-0.2, 0.4, 0.3);
  button.position.set(-0.2, 0.4, 0.15);
  g.add(button, gongAt, hammerAt, light);
  return {
    group: g, inks: [ink, wall, bold], high: 1.54, wide: 1.4, mouth: [-0.2, 1.16, 0.3], reach: 0.4, button: [-0.2, 0.4, 0.24],
    act({ t, on, hit, press = 0 }) {
      const k = clamp01(1 - hit / 0.5) * (on > 0 ? 1 : 0);
      button.position.z = 0.15 - 0.055 * Math.max(press, on > 0.05 && hit < 0.35 ? 1 : 0);
      gong.rotation.set(0.05 * on * Math.sin(t * 47), 0.09 * on * Math.sin(t * 41), 0);
      gongAt.scale.setScalar(1 + 0.07 * k);
      hammerAt.rotation.z = -0.3 + 0.62 * on * Math.max(0, Math.cos(hit * 22)) * clamp01(1 - hit / 0.6);
      shine(light, 0.75 * on * (0.6 + 0.4 * k), 0.75);
    },
  };
}

/** A pressure cooker on a red stove: its whistle jumps and spins, and steam rushes out. */
function cooker() {
  const ink = makeInk({ rough: 0.42 }), steam = makeInk({ rough: 1, clear: 0.86 }), flame = makeInk(), g = new THREE.Group(), pot = new THREE.Group();
  g.add(made([
    soft(1.2, 0.2, 0.62, 0, 0.13, 0, '#e4483a', { r: 0.05 }), box(1.1, 0.03, 0.56, 0, 0.242, 0, '#3b3846'),
    ...[-0.45, 0.45].map((x) => drum(0.05, 0.05, 0.04, x, 0.02, 0.2, '#3b3846', {}, 12)), disc(0.06, 0.05, 0, 0.13, 0.32, CREAM, 20), box(0.016, 0.08, 0.02, 0, 0.13, 0.35, INK),
    ...[0, 1, 2, 3].map((i) => box(0.86, 0.03, 0.035, 0, 0.3, 0, '#3b3846', { ry: (i * Math.PI) / 4 + 0.4 })),
  ], ink));
  const fire = made(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU; return { geometry: new THREE.ConeGeometry(0.03, 0.1, 6), matrix: place(Math.cos(a) * 0.27, 0.3, Math.sin(a) * 0.25), color: i % 2 ? '#3f9bff' : '#7cc7ff' }; }), flame, false);
  g.add(fire);
  pot.add(made([
    spun([[0.001, 0], [0.36, 0], [0.42, 0.05], [0.43, 0.12], [0.43, 0.5], [0.45, 0.52], [0.45, 0.56], [0.001, 0.56]], 0, 0, 0, STEEL),
    ring(0.445, 0.018, 0, 0.53, 0, STEEL2, { rx: HALF }), ring(0.433, 0.01, 0, 0.12, 0, STEEL2, { rx: HALF }),
    spun([[0.445, 0.56], [0.44, 0.6], [0.36, 0.665], [0.2, 0.705], [0.001, 0.715]], 0, 0, 0, '#dbe4ec'),
    // The two long black handles, one over the other, and the short one on the far side.
    soft(0.52, 0.1, 0.13, 0.66, 0.62, 0, INK, { r: 0.045 }), soft(0.48, 0.09, 0.13, 0.64, 0.49, 0, '#4a4658', { r: 0.04 }), soft(0.2, 0.09, 0.2, -0.5, 0.49, 0, '#4a4658', { r: 0.04 }),
    drum(0.05, 0.06, 0.06, 0, 0.735, 0, STEEL2, {}, 16), drum(0.026, 0.026, 0.12, 0, 0.8, 0, STEEL2, {}, 12),
    ball(0.035, 0.2, 0.71, 0.12, '#e4483a'), // the little safety plug
    box(0.07, 0.3, 0.012, -0.24, 0.33, 0.366, '#f2f7fb', { ry: -0.58 }), // a shine down the side
  ], ink));
  const whistle = made([drum(0.075, 0.1, 0.13, 0, 0.09, 0, INK, {}, 18), drum(0.085, 0.075, 0.035, 0, 0.17, 0, '#e4483a', {}, 18), ball(0.05, 0, 0.2, 0, '#e4483a'), box(0.25, 0.05, 0.05, 0, 0.1, 0, INK)], ink);
  const whistleAt = hung(0, 0.79, 0, whistle);
  pot.add(whistleAt);
  pot.position.y = 0.32;
  g.add(pot);
  const puffs = Array.from({ length: 12 }, () => { const m = made([ball(0.1, 0, 0, 0, '#ffffff', {}, [0.95, 1.02], 12, 8)], steam, false); m.renderOrder = 3; g.add(m); return m; });
  const TOP = 1.3;
  return {
    group: g, inks: [ink, flame, steam], high: 1.36, wide: 1.55, mouth: null,
    act({ t, on, low = 0 }) {
      const any = Math.max(on, low * 0.35);
      pot.position.set(0.006 * any * Math.sin(t * 60), 0.32 + 0.008 * any * Math.abs(Math.sin(t * 43)), 0);
      whistleAt.position.y = 0.79 + 0.075 * on + 0.02 * any * Math.sin(t * 38);
      whistle.rotation.y = on > 0.02 ? t * 17 : t * 2 * low;
      fire.scale.set(1, 0.9 + 0.2 * Math.sin(t * 13), 1); fire.position.y = 0.3 * (1 - fire.scale.y);
      puffs.forEach((p, i) => {
        // Two jets, one to each side of the whistle, and one straight up.
        const age = (t * 1.5 + i / puffs.length) % 1, way = [-1, 0, 1][i % 3], s = any * (0.45 + 1.55 * age) * Math.min(1, (1 - age) * 3) * (0.55 + 0.45 * on);
        p.visible = s > 0.06;
        p.position.set(way * (0.1 + 0.5 * age), TOP - 0.05 + (way ? 0.26 : 0.3) * age * (0.4 + 0.6 * on), 0.02 * (i % 4));
        p.scale.setScalar(Math.max(0.01, s));
      });
    },
  };
}

/** A big red telephone with a dial: the whole of it trembles and the handset leaps as it rings. */
function phone() {
  const ink = makeInk({ rough: 0.45 }), g = new THREE.Group(), body = new THREE.Group(), RED = '#e63b34', DEEP = '#b9241f';
  body.add(made([
    // The case: wide at the foot, sloping back to the cradle.
    { geometry: cut([[-0.68, 0], [0.68, 0], [0.72, 0, 0.71, 0.08], [0.46, 0.68], [0.43, 0.76, 0.34, 0.76], [-0.34, 0.76], [-0.43, 0.76, -0.46, 0.68], [-0.71, 0.08], [-0.72, 0, -0.68, 0]], 0.6, 0.05), matrix: place(0, 0.04, 0), color: RED, shade: [0.84, 1.06] },
    soft(1.34, 0.07, 0.66, 0, 0.04, 0, DEEP, { r: 0.03 }),
    ...[-0.3, 0.3].map((x) => drum(0.07, 0.09, 0.14, x, 0.85, 0, DEEP, {}, 16)),
    disc(0.31, 0.05, 0, 0.42, 0.31, CREAM, 36), disc(0.105, 0.05, 0, 0.42, 0.355, '#ffcf3f', 26),
  ], ink));
  const dial = made([ring(0.31, 0.016, 0, 0, 0.03, DEEP), ...Array.from({ length: 10 }, (_, i) => { const a = (i / 12) * TAU - 0.5; return disc(0.046, 0.02, Math.cos(a) * 0.215, Math.sin(a) * 0.215, 0.028, INK, 14); })], ink);
  const dialAt = hung(0, 0.42, 0.31, dial);
  const handset = made([
    { geometry: new THREE.TorusGeometry(0.62, 0.075, 9, 26, Math.PI * 0.5), matrix: place(0, -0.46, 0, { rz: Math.PI * 0.25, sy: 1 }), color: RED, shade: [0.9, 1.06] },
    ...[-1, 1].flatMap((s) => [drum(0.13, 0.17, 0.15, s * 0.5, -0.06, 0, RED, { rz: s * 0.16 }, 22), drum(0.172, 0.172, 0.05, s * 0.515, -0.145, 0, DEEP, { rz: s * 0.16 }, 22)]),
  ], ink);
  const handsetAt = hung(0, 1.1, 0, handset);
  body.add(dialAt, handsetAt);
  g.add(body);
  return {
    group: g, inks: [ink], high: 1.34, wide: 1.45, mouth: [0, 1.2, 0.12],
    act({ t, on }) {
      body.rotation.z = 0.035 * on * Math.sin(t * 52); body.position.y = 0.03 * on * Math.abs(Math.sin(t * 26));
      handsetAt.position.y = 1.1 + on * (0.07 + 0.05 * Math.abs(Math.sin(t * 31))); handsetAt.rotation.z = 0.11 * on * Math.sin(t * 44);
    },
  };
}

/** A small house with a roof of wavy tin, and a cloud that rains on it. The drops hit the tin and splash. */
function rain() {
  const ink = makeInk(), wet = makeInk({ rough: 0.35 }), cloudInk = makeInk({ rough: 1 }), g = new THREE.Group();
  const EAVE = 0.56, RIDGE = 0.86, W = 1.42, D = 0.42;
  const parts = [
    soft(1.14, 0.62, 0.62, 0, 0.31, -0.04, '#ffd58a', { r: 0.02, shade: [0.92, 1.03] }), box(1.2, 0.07, 0.7, 0, 0.035, -0.04, '#c98f5a'),
    soft(0.28, 0.44, 0.06, -0.26, 0.26, 0.28, '#b5502f', { r: 0.03 }), ball(0.022, -0.17, 0.26, 0.32, BRASS),
    soft(0.34, 0.27, 0.05, 0.27, 0.33, 0.28, '#ffffff', { r: 0.03 }), box(0.28, 0.21, 0.03, 0.27, 0.33, 0.3, '#7cc7ee'), box(0.02, 0.22, 0.04, 0.27, 0.33, 0.305, '#ffffff'), box(0.29, 0.02, 0.04, 0.27, 0.33, 0.305, '#ffffff'),
  ];
  // The tin: two slopes made of rounded ridges side by side, blue-grey with a pale shine on every other one.
  const slope = Math.hypot(D, RIDGE - EAVE), lean = Math.atan2(RIDGE - EAVE, D), n = 15;
  for (let i = 0; i < n; i += 1) {
    const x = -W / 2 + (i + 0.5) * (W / n);
    for (const s of [1, -1]) parts.push(drum(W / n / 1.7, W / n / 1.7, slope, x, (EAVE + RIDGE) / 2, s * (D / 2), i % 2 ? '#7f9bb5' : '#a9c0d4', { rx: s * (HALF + lean) }, 8));
  }
  parts.push(drum(0.055, 0.055, W + 0.04, 0, RIDGE + 0.01, 0, '#64809b', { rz: HALF }, 12));
  g.add(made(parts, ink));
  const cloud = made([
    ball(0.24, 0, 0.05, 0, '#eaf3fb', {}, [0.72, 1.06]), ball(0.2, -0.29, 0, 0.02, '#e2eef8', {}, [0.72, 1.06]), ball(0.19, 0.3, 0.01, 0.02, '#e2eef8', {}, [0.72, 1.06]),
    ball(0.13, -0.5, -0.05, 0, '#dbe8f4', {}, [0.76, 1.04]), ball(0.13, 0.51, -0.04, 0, '#dbe8f4', {}, [0.76, 1.04]), ball(0.16, 0.13, 0.13, -0.02, '#f2f8fd', {}, [0.84, 1.04]),
  ], cloudInk, false);
  cloud.position.set(0, 1.42, 0);
  g.add(cloud);
  const drop = mergeParts([{ geometry: new THREE.SphereGeometry(0.026, 8, 6), matrix: place(0, 0, 0, { sy: 1.9 }), color: '#1f86e0' }, { geometry: new THREE.ConeGeometry(0.022, 0.07, 8), matrix: place(0, 0.062, 0), color: '#1f86e0' }]);
  const N = 46, drops = new THREE.InstancedMesh(drop, wet, N), dots = new THREE.InstancedMesh(mergeParts([{ geometry: new THREE.SphereGeometry(0.017, 6, 5), matrix: place(0, 0, 0), color: '#3fa3f2' }]), wet, N * 2);
  for (const m of [drops, dots]) { m.frustumCulled = false; m.userData.castShadow = false; m.userData.receiveShadow = false; g.add(m); }
  const M = new THREE.Matrix4(), hide = new THREE.Matrix4().makeScale(0, 0, 0);
  return {
    group: g, inks: [ink, wet, cloudInk], high: 1.62, wide: 1.5, mouth: [0, 0.8, 0.35],
    act({ t, on }) {
      cloud.position.x = 0.012 * Math.sin(t * 1.3); cloud.scale.setScalar(1 + 0.02 * on * Math.sin(t * 6));
      for (let i = 0; i < N; i += 1) {
        const life = 0.62 + 0.16 * ((i * 0.37) % 1), age = (t / life + i * 0.618) % 1, turn = Math.floor(t / life + i * 0.618);
        const x = (((i * 0.7548 + turn * 0.31) % 1) * 2 - 1) * 0.6, z = ((i * 0.5698 + turn * 0.17) % 1) * D * 0.94;
        const roof = RIDGE - (z / D) * (RIDGE - EAVE) + 0.05, shown = i / N < on, fall = 0.7;
        if (shown && age < fall) { const k = age / fall; M.makeTranslation(x, 1.3 + (roof - 1.3) * k * (0.45 + 0.55 * k), z); drops.setMatrixAt(i, M); } else drops.setMatrixAt(i, hide);
        const k = (age - fall) / (1 - fall);
        for (const s of [0, 1]) {
          if (shown && k > 0) { M.makeTranslation(x + (s ? 1 : -1) * 0.075 * k, roof + 0.16 * Math.sin(Math.PI * k) * (s ? 1 : 0.8), z + 0.06 * k); dots.setMatrixAt(i * 2 + s, M); } else dots.setMatrixAt(i * 2 + s, hide);
        }
      }
      drops.instanceMatrix.needsUpdate = true; dots.instanceMatrix.needsUpdate = true;
    },
  };
}

/** A round red car, its nose towards the picture's right and a little to the child. It shakes at each hoot. */
function car() {
  const ink = makeInk({ rough: 0.4 }), g = new THREE.Group(), whole = new THREE.Group(), body = new THREE.Group(), RED = '#e5392f', DEEP = '#b3221c', GLASS = '#a8dcf5';
  const side = cut([[-0.86, 0.22], [-0.9, 0.5, -0.8, 0.58], [-0.62, 0.62], [-0.5, 1.02, -0.3, 1.04], [0.12, 1.04], [0.28, 1.03, 0.42, 0.66], [0.76, 0.6], [0.93, 0.56, 0.9, 0.22]], 0.86, 0.07);
  body.add(made([
    { geometry: side, matrix: place(0, 0, 0), color: RED, shade: [0.84, 1.07] },
    soft(1.84, 0.1, 0.92, 0, 0.23, 0, DEEP, { r: 0.045 }),
    // Windows on both sides, in front and behind.
    ...[-1, 1].flatMap((s) => [
      { geometry: cut([[-0.5, 0.66], [-0.4, 0.95, -0.28, 0.95], [-0.1, 0.95], [-0.1, 0.66]], 0.03, 0.006), matrix: place(0, 0, s * 0.43), color: GLASS },
      { geometry: cut([[-0.03, 0.66], [-0.03, 0.95], [0.08, 0.95], [0.2, 0.95, 0.31, 0.66]], 0.03, 0.006), matrix: place(0, 0, s * 0.43), color: GLASS },
      box(0.09, 0.025, 0.03, 0.0, 0.56, s * 0.44, BRASS), box(0.012, 0.36, 0.02, -0.065, 0.46, s * 0.432, DEEP),
    ]),
    box(0.03, 0.27, 0.66, 0.345, 0.845, 0, GLASS, { rz: 0.42 }), box(0.03, 0.25, 0.6, -0.6, 0.84, 0, GLASS, { rz: -0.3 }),
    ...[-1, 1].flatMap((s) => [drum(0.105, 0.105, 0.07, 0.885, 0.45, s * 0.27, '#ffffff', { rz: HALF }, 22), ball(0.09, 0.91, 0.45, s * 0.27, '#fff2ae', { sx: 0.45 })]),
    soft(0.36, 0.1, 0.05, 0.89, 0.42, 0, INK, { r: 0.045, turn: { ry: HALF } }), soft(0.9, 0.08, 0.1, 0.9, 0.24, 0, STEEL, { r: 0.035, turn: { ry: HALF } }),
  ], ink));
  const wheels = [[-0.5, 1], [0.5, 1], [-0.5, -1], [0.5, -1]].map(([x, s]) => {
    const w = made([disc(0.2, 0.15, 0, 0, 0, INK, 26), disc(0.115, 0.17, 0, 0, 0, STEEL, 20), ...[0, 1, 2].map((i) => box(0.2, 0.03, 0.176, 0, 0, 0, '#ffffff', { rz: (i * Math.PI) / 3 }))], ink);
    w.position.set(x, 0.2, s * 0.4); whole.add(w);
    return w;
  });
  whole.add(body); whole.rotation.y = -0.62;
  g.add(whole);
  return {
    group: g, inks: [ink], high: 1.12, wide: 1.72, mouth: [0.56, 0.62, 0.5], lean: 0.45,
    act({ t, on, roll = 0 }) {
      const e = on > 0.05 ? on : 0;
      body.position.set(0.022 * e * Math.sin(t * 46), 0.05 * e, 0); body.rotation.set(0.035 * e * Math.sin(t * 38), 0, 0.03 * e);
      wheels.forEach((w) => { w.rotation.z = -roll / 0.2; });
    },
  };
}

/** A big brass temple bell between two orange pillars, a garland of marigolds over it. It swings, and its tongue strikes. */
function bell() {
  const ink = makeInk({ rough: 0.45 }), g = new THREE.Group(), PILLAR = '#ea6a34', parts = [];
  for (const s of [-1, 1]) parts.push(drum(0.07, 0.08, 1.4, s * 0.66, 0.72, 0, PILLAR, {}, 18), soft(0.26, 0.12, 0.26, s * 0.66, 0.06, 0, '#c24a1e', { r: 0.03 }), soft(0.22, 0.08, 0.22, s * 0.66, 1.4, 0, '#c24a1e', { r: 0.02 }), ring(0.082, 0.014, s * 0.66, 0.24, 0, BRASS, { rx: HALF }, 18), ring(0.078, 0.014, s * 0.66, 1.26, 0, BRASS, { rx: HALF }, 18));
  parts.push(soft(1.64, 0.13, 0.24, 0, 1.5, 0, PILLAR, { r: 0.04 }), soft(1.46, 0.05, 0.27, 0, 1.585, 0, BRASS, { r: 0.02, edge: 0.01 }));
  // The garland: marigolds in three loops along the beam.
  for (let i = 0; i <= 26; i += 1) { const k = i / 26, x = -0.62 + 1.24 * k, dip = 0.13 * Math.abs(Math.sin(k * Math.PI * 3)); parts.push(ball(0.04, x, 1.44 - dip, 0.14, i % 2 ? '#ffb300' : '#ff8a1f', {}, [0.9, 1.05], 8, 6)); }
  g.add(made(parts, ink));
  const cup = made([
    rod([0, 0, 0], [0, -0.16, 0], 0.02, INK, 8), ring(0.05, 0.018, 0, -0.17, 0, BRASS2, {}, 16),
    spun([[0.001, -0.2], [0.1, -0.21], [0.19, -0.26], [0.235, -0.36], [0.255, -0.54], [0.3, -0.72], [0.395, -0.85], [0.41, -0.89], [0.37, -0.89], [0.27, -0.74], [0.22, -0.52]], 0, 0, 0, BRASS, {}, [0.78, 1.08], 38),
    ring(0.404, 0.022, 0, -0.875, 0, BRASS2, { rx: HALF }), ring(0.25, 0.012, 0, -0.46, 0, BRASS2, { rx: HALF }), ring(0.268, 0.012, 0, -0.6, 0, BRASS2, { rx: HALF }),
  ], ink);
  const tongue = made([rod([0, 0, 0], [0, -0.58, 0], 0.02, INK, 8), ball(0.085, 0, -0.62, 0, '#8a5a12')], ink);
  const tongueAt = hung(0, -0.34, 0, tongue), pivot = hung(0, 1.45, 0, cup, tongueAt);
  g.add(pivot);
  return {
    group: g, inks: [ink], high: 1.62, wide: 1.66, mouth: [0, 0.98, 0.36],
    act({ on, swing = 0 }) { pivot.rotation.z = 0.3 * swing * on; tongueAt.rotation.z = -0.5 * swing * on; },
  };
}

/** A tall clock: a big round face with two hands and a red one that jumps, and under it a pendulum that swings. */
function clock() {
  const ink = makeInk(), g = new THREE.Group(), WOOD = '#9a5a32', DARK = '#74401f';
  g.add(made([
    soft(0.66, 0.92, 0.22, 0, 0.48, -0.06, WOOD, { r: 0.05 }), soft(0.48, 0.68, 0.03, 0, 0.47, 0.055, '#ffe9bf', { r: 0.04, edge: 0.008 }), soft(0.8, 0.12, 0.32, 0, 0.06, -0.04, DARK, { r: 0.03 }),
    disc(0.52, 0.2, 0, 1.08, -0.02, WOOD, 40), ring(0.5, 0.035, 0, 1.08, 0.085, DARK, {}, 40), disc(0.46, 0.03, 0, 1.08, 0.085, '#fffaf0', 40),
    ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU, big = i % 3 === 0; return box(big ? 0.045 : 0.026, big ? 0.1 : 0.06, 0.012, Math.sin(a) * 0.385, 1.08 + Math.cos(a) * 0.385, 0.106, big ? '#6d28d9' : INK, { rz: -a }); }),
  ], ink));
  const hand = (long, wide, color, z) => { const m = made([soft(wide, long, 0.016, 0, long / 2 - 0.05, 0, color, { r: wide * 0.45, edge: 0.005 })], ink, false); m.position.set(0, 1.08, z); g.add(m); return m; };
  hand(0.27, 0.05, INK, 0.118).rotation.z = 1.05; hand(0.36, 0.04, INK, 0.13).rotation.z = 0;
  const red = hand(0.38, 0.022, '#e5392f', 0.142);
  g.add(made([disc(0.04, 0.05, 0, 1.08, 0.13, '#e5392f', 18)], ink, false));
  const bob = made([rod([0, 0, 0], [0, -0.42, 0], 0.013, DARK, 8), disc(0.105, 0.035, 0, -0.42, 0, BRASS, 28), disc(0.06, 0.045, 0, -0.42, 0, '#ffd970', 22)], ink, false);
  const bobAt = hung(0, 0.74, 0.1, bob);
  g.add(bobAt);
  return {
    group: g, inks: [ink], high: 1.6, wide: 1.06, mouth: [0.4, 1.4, 0.1], lean: 0.85,
    act({ on, hit, n, sway = 0 }) {
      const step = (k) => -((k * TAU) / 12);
      const u = clamp01(hit / 0.12), e = u < 1 ? u * u : 1 + 0.16 * Math.sin((hit - 0.12) * 40) * Math.exp(-(hit - 0.12) * 14);
      red.rotation.z = n > 0 ? step(n - 1 + e) - 1 : -1;
      bobAt.rotation.z = 0.36 * sway * Math.min(1, on * 1.2);
    },
  };
}

/** A toy engine and one coach, going right. Steam jets from its horn as it blows. */
function train() {
  const ink = makeInk({ rough: 0.5 }), steam = makeInk({ rough: 1, clear: 0.88 }), g = new THREE.Group(), run = new THREE.Group();
  const GREEN = '#2f9e5b', DEEP = '#1f7a43', RED = '#e5392f', wheels = [];
  run.add(made([
    // The engine: a round boiler, a chimney, a dome, a horn, and the driver's cab.
    soft(1.3, 0.1, 0.5, 0, 0.28, 0, INK, { r: 0.03 }), drum(0.26, 0.26, 0.78, 0.2, 0.58, 0, GREEN, { rz: HALF }, 30, [0.84, 1.08]), ...[0.58, 0.2, -0.14].map((x) => drum(0.27, 0.27, 0.035, x, 0.58, 0, BRASS, { rz: HALF }, 30)),
    drum(0.23, 0.23, 0.03, 0.605, 0.58, 0, INK, { rz: HALF }, 26), ball(0.085, 0.63, 0.62, 0, '#fff2ae', { sx: 0.6 }), ring(0.085, 0.018, 0.625, 0.62, 0, BRASS, { ry: HALF }, 20),
    soft(0.46, 0.72, 0.54, -0.4, 0.68, 0, RED, { r: 0.04 }), soft(0.6, 0.07, 0.66, -0.4, 1.07, 0, '#ffcf3f', { r: 0.03 }), soft(0.27, 0.27, 0.56, -0.4, 0.82, 0, '#a8dcf5', { r: 0.05, edge: 0.01 }),
    drum(0.1, 0.07, 0.27, 0.42, 0.95, 0, INK, {}, 20), drum(0.125, 0.105, 0.06, 0.42, 1.09, 0, RED, {}, 20), ball(0.09, 0.02, 0.84, 0, BRASS),
    { geometry: cut([[0, 0], [0.2, 0], [0.02, 0.2], [0, 0.2]], 0.48, 0.02), matrix: place(0.64, 0.1, 0), color: RED },
    // The coach.
    soft(0.94, 0.1, 0.46, -1.24, 0.28, 0, INK, { r: 0.03 }), soft(0.94, 0.56, 0.52, -1.24, 0.6, 0, '#3f86dc', { r: 0.06 }), soft(1.0, 0.08, 0.6, -1.24, 0.91, 0, '#ffcf3f', { r: 0.035 }),
    ...[-0.29, 0, 0.29].map((x) => soft(0.2, 0.22, 0.54, -1.24 + x, 0.68, 0, '#eaf7ff', { r: 0.04, edge: 0.01 })), box(0.96, 0.04, 0.535, -1.24, 0.46, 0, '#ffffff'), box(0.16, 0.05, 0.08, -0.7, 0.26, 0, INK),
  ], ink));
  // The horn: a brass trumpet on the boiler, its mouth to the front.
  const horn = made([spun([[0.03, 0], [0.032, 0.14], [0.05, 0.22], [0.105, 0.28], [0.09, 0.275], [0.02, 0.2]], 0, 0, 0, BRASS, { rz: -HALF + 0.12, sx: 1.25, sz: 1.25, sy: 1.25 }, [0.9, 1.05], 20), box(0.05, 0.12, 0.05, 0.08, -0.06, 0, INK)], ink), hornAt = hung(-0.42, 1.2, 0.12, horn);
  run.add(hornAt);
  const wheel = (x, r) => { for (const s of [1, -1]) { const w = made([disc(r, 0.06, 0, 0, 0, RED, 24), ring(r, 0.02, 0, 0, 0.02, INK, {}, 24), disc(r * 0.3, 0.09, 0, 0, 0, BRASS, 14), ...[0, 1].map((i) => box(r * 1.8, 0.03, 0.07, 0, 0, 0, '#ffd9d2', { rz: i * HALF }))], ink); w.position.set(x, r + 0.04, s * 0.24); w.userData.r = r; run.add(w); wheels.push(w); } };
  for (const [x, r] of [[0.42, 0.14], [0.1, 0.14], [-0.36, 0.2], [-1.0, 0.13], [-1.48, 0.13]]) wheel(x, r);
  const puffs = Array.from({ length: 12 }, () => { const m = made([ball(0.11, 0, 0, 0, '#ffffff', {}, [0.94, 1.02], 12, 8)], steam, false); m.renderOrder = 3; run.add(m); return m; });
  g.add(run);
  return {
    group: g, inks: [ink, steam], high: 1.34, wide: 2.4, mouth: [-0.06, 1.3, 0.2], lean: 0.6, middle: 0.5,
    act({ t, on, roll = 0, chug = 0 }) {
      run.position.set(roll, 0.012 * Math.max(on, chug) * Math.abs(Math.sin(t * 15)), 0);
      wheels.forEach((w) => { w.rotation.z = -roll / w.userData.r; });
      hornAt.scale.setScalar(1 + on * (0.22 + 0.08 * Math.sin(t * 30)));
      puffs.forEach((p, i) => {
        const jet = i < 5, k = jet ? on : Math.max(on, chug), age = (t * (jet ? 1.7 : 0.9) + i / (jet ? 5 : 7)) % 1, s = k * (0.35 + 1.35 * age) * Math.min(1, (1 - age) * 3) * (jet ? 0.55 : 1);
        p.visible = s > 0.05;
        if (jet) p.position.set(-0.05 + 0.62 * age, 1.24 + 0.2 * age, 0.14); else p.position.set(0.42 - 0.5 * age * (0.4 + k), 1.16 + 0.5 * age, 0);
        p.scale.setScalar(Math.max(0.01, s));
      });
    },
  };
}

/** A wooden door in its frame. It jolts at every knock, and can swing open away from the child. */
function door() {
  const ink = makeInk(), g = new THREE.Group(), W = 0.84, H = 1.42, WOOD = '#a4552c', PALE = '#c87a48', DARK = '#6f3516';
  g.add(made([
    ...[-1, 1].map((s) => soft(0.11, H + 0.1, 0.2, s * (W / 2 + 0.065), (H + 0.1) / 2, 0, '#fff0d2', { r: 0.02 })), soft(W + 0.3, 0.13, 0.24, 0, H + 0.13, 0, '#fff0d2', { r: 0.03 }), soft(W + 0.24, 0.05, 0.34, 0, 0.025, 0.04, '#d9b98a', { r: 0.02 }),
  ], ink));
  const leaf = made([
    soft(W, H, 0.09, W / 2, H / 2 + 0.05, 0, WOOD, { r: 0.02 }),
    ...[1, -1].flatMap((s) => [[0.25, 1.04, 0.52], [0.59, 1.04, 0.52], [0.25, 0.42, 0.46], [0.59, 0.42, 0.46]].map(([x, y, h]) => soft(0.25, h, 0.03, x, y, s * 0.045, PALE, { r: 0.03, edge: 0.01 }))),
    ball(0.05, W - 0.08, 0.73, 0.1, BRASS), disc(0.04, 0.05, W - 0.08, 0.73, 0.06, DARK, 14), ball(0.05, W - 0.08, 0.73, -0.1, BRASS),
  ], ink);
  const hinge = hung(-W / 2, 0, 0, leaf);
  g.add(hinge);
  return {
    group: g, inks: [ink], high: 1.63, wide: 1.16, mouth: [0.13, 1.1, 0.2], lean: -0.75,
    act({ on, hit, open = 0 }) {
      const k = on > 0 ? Math.exp(-hit * 13) : 0;
      hinge.rotation.y = 0.9 * open + 0.075 * k * Math.cos(hit * 60);
      hinge.position.z = -0.03 * k;
    },
  };
}

export const MAKE = { doorbell, cooker, phone, rain, horn: car, bell, clock, train, knock: door };
