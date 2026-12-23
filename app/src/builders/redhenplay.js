/**
 * The Little Red Hen, acted on one plain page (tools/build/storyhen.js).
 *
 *   henstand    the place: one low wide stand close to the child
 *   redhenplay  the whole play: the hen at work on the left and in the middle,
 *               the cat on her cushion, the dog on his mat and the duck in her
 *               tub on the right, and the wheat's journey as she makes it:
 *               grains, a little field, water, shoots, gold wheat, sheaves,
 *               the chakki and its flour, the clay oven and the loaf
 *
 * It is ONE object that stays through all thirteen steps, so nobody jumps when
 * a step changes. Who does what, at which word in which language, is
 * redhen-plan.js; the players are redhen-cast.js.
 *
 * Everything is a plain sum of the seconds into the step (lesson-seconds.js),
 * so every headset sees the same thing and Pause holds it.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { DEG, HALF, TURN, V, Beast, Bird, Hose, POSES, tiny, troupe, ball, clamp01, egg, group, lerp, mesh, mix, paint, quiet, smooth, soft, vivid } from './redhen-cast.js';
import { BOARD, CHAKKI, FIELD, HANDS, HEAP, LAZY, MARKS, OVEN, scoreOf } from './redhen-plan.js';
import { mergeParts, place } from './terrain.js';

/* ------------------------------------------------------------ the score -- */

/** A part's value at `t`: every change so far, each melting into the next. */
function now(list, t, rest = 0) {
  if (!list || !list.length) return rest;
  let v = list[0][1];
  for (let i = 1; i < list.length; i += 1) {
    const [at, to, takes = 0.4] = list[i];
    if (t < at) continue;
    const k = takes > 0 ? smooth((t - at) / takes) : 1;
    v = typeof to === 'number' ? lerp(v, to, k) : to.map((one, j) => lerp(v[j], one, k));
  }
  return v;
}
/** The same for a list of a player's poses by name. */
function poseNow(list, t) {
  const out = {};
  for (const [name, a] of Object.entries(POSES[list[0][1]])) out[name] = [...a];
  for (let i = 1; i < list.length; i += 1) {
    const [at, name, takes = 0.4] = list[i];
    if (t < at) continue;
    const k = smooth((t - at) / takes), to = POSES[name];
    for (const joint of Object.keys(to)) for (let j = 0; j < to[joint].length; j += 1) out[joint][j] = lerp(out[joint][j], to[joint][j], k);
  }
  return out;
}
const during = (t, from, to, soften = 0.15) => clamp01(Math.min((t - from) / soften, (to - t) / soften));
const within = (list, t, soften = 0.2) => (list ?? []).reduce((most, [a, b]) => Math.max(most, during(t, a, b, soften)), 0);
/** 0, a little over 1, then 1: a thing that pops up. */
const pop = (t, at, long = 0.45) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };
const hopOf = (list, t) => (list ?? []).reduce((y, h) => { const u = (t - h) / 0.46; return u > 0 && u < 1 ? Math.max(y, Math.sin(Math.PI * u)) : y; }, 0);
const talking = (list, t) => within(list, t, 0.1) * (0.35 + 0.65 * Math.abs(Math.sin(t * 9.5) * Math.sin(t * 5.3 + 1)));
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };

/** The language being spoken: from the clip that plays, or from the page. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return MARKS[lang] ? lang : 'en';
}

/* ---------------------------------------------------------- small makers -- */

const cylinder = (color, [x, y, z], r0, r1, h, turn = {}, sides = 14) => ({ geometry: new THREE.CylinderGeometry(r1, r0, h, sides), matrix: place(x, y, z, turn), color });
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });

let haloMap = null;
function halo() {
  if (haloMap) return haloMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.72)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  haloMap = new THREE.CanvasTexture(canvas);
  return haloMap;
}
/** A soft light that stands behind a thing. */
function light(parent, color = '#ffd65c') {
  const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })));
  s.visible = false;
  parent.add(s);
  return s;
}
/** `back` metres behind the thing, on the line from the child's eye to it, so it looks centred on it. */
function shine(s, x, y, z, size, much, back = 0.3) { const far = 1 + back / (2.27 - z); s.visible = much > 0.01; s.position.set(x * far, 0.69 + (y - 0.69) * far, z - back); s.scale.setScalar(size); s.material.opacity = much; }

const WHEAT = { stem: '#d99a24', stem2: '#e8b13c', ear: '#eda31b', ear2: '#cf8412', band: '#d8442a' };
/** A tied sheaf: stems drawn in at the red band, ears spread at the top. About 0.74 m tall. */
function sheafMesh() {
  const parts = [];
  for (let i = 0; i < 17; i += 1) {
    const a = i * 2.4, r = Math.sqrt((i + 0.5) / 17);
    const foot = V(Math.cos(a) * r * 0.13, 0, Math.sin(a) * r * 0.1), waist = V(Math.cos(a) * r * 0.062, 0.33, Math.sin(a) * r * 0.05), top = V(Math.cos(a) * r * 0.2, 0.56 + 0.07 * (1 - r), Math.sin(a) * r * 0.14);
    for (const [p, q] of [[foot, waist], [waist, top]]) {
      const d = q.clone().sub(p), m = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(1, 1, 1));
      parts.push({ geometry: new THREE.CylinderGeometry(0.014, 0.014, d.length(), 5, 1, true), matrix: m, color: i % 3 ? WHEAT.stem : WHEAT.stem2 });
    }
    const d = top.clone().sub(waist).normalize(), m = new THREE.Matrix4().compose(top.clone().addScaledVector(d, 0.075), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(0.034, 0.105, 0.034));
    parts.push({ geometry: ball(1, 7, 6), matrix: m, color: i % 2 ? WHEAT.ear : WHEAT.ear2 });
  }
  const band = new THREE.TorusGeometry(0.078, 0.022, 6, 14); band.rotateX(HALF);
  parts.push({ geometry: band, matrix: place(0, 0.33, 0, { sz: 0.85 }), color: WHEAT.band });
  return mesh(mergeParts(parts), vivid());
}

/** A leaf blade that bends over: used for the shoots and the wheat's leaves. */
function blade(long, wide, bend, turn, y, color) {
  const g = new THREE.PlaneGeometry(wide, long, 2, 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const u = clamp01(p.getY(i) / long + 0.5), x = p.getX(i) * (1 - u ** 2.2) * 1.0;
    p.setXYZ(i, x, u * long * (1 - 0.35 * bend * u), bend * long * u * u * 0.8 + Math.abs(x) * 0.3);
  }
  g.computeVertexNormals();
  return { geometry: g, matrix: place(0, y, 0, { ry: turn }), color };
}

/** Wheat that turns from green to gold, from the top down: one line of colour that goes down the plant. */
function wheatStuff(offset, line) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide, toneMapped: false });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uLine = line;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvUp = position.y + ${offset.toFixed(3)};`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;\nuniform float uLine;')
      .replace('#include <color_fragment>', 'vec3 green = vec3(0.23, 0.56, 0.09), gold = vec3(0.92, 0.5, 0.055);\ndiffuseColor.rgb = vColor * mix(green, gold, smoothstep(uLine - 0.12, uLine + 0.12, vUp));');
  };
  m.customProgramCacheKey = () => `hen-wheat-${offset}`;
  return m;
}

/* --------------------------------------------------------------- the play -- */

const ROWS = 3, PER = 8, SEEDS = 5;
const SLOPE = Math.tan(FIELD.tip * DEG);
/** A place on the field: `x` from its middle, `back` from its front edge. */
const NARROW = FIELD.wide / 0.6;
const onField = (x, back, up = 0) => [FIELD.x + x * NARROW, FIELD.front + back * SLOPE + up, FIELD.z + FIELD.deep - back];
const ROW = [0.2, 0.47, 0.74], DITCH = [0.075, 0.335, 0.605];

/** Tiny things throw no shadow of their own: nobody sees it, and it is drawn twice. */
const small = (o) => !o.isInstancedMesh && o.frustumCulled && tiny(o);

AFRAME.registerComponent('redhenplay', {
  schema: {
    hen: { type: 'number', default: 1.17 },
    cat: { type: 'number', default: 1.08 },
    dog: { type: 'number', default: 1.13 },
    duck: { type: 'number', default: 0.98 },
    /** The pale round of light behind: how far across, how high its middle is over the stand, and how far back. */
    round: { type: 'number', default: 2.55 },
    glowAt: { type: 'vec3', default: { x: 0, y: 0.62, z: -1.15 } },
    light: { type: 'color', default: '#fffaf0' },
  },

  init() {
    const d = this.data;
    const root = this.root = new THREE.Group();
    this.round = quiet(mesh(new THREE.CircleGeometry(d.round, 72), glow(d.light), root));
    this.round.position.set(d.glowAt.x, d.glowAt.y, d.glowAt.z);

    this.hen = new Bird(d.hen);
    this.duck = new Bird(d.duck, true);
    this.cat = new Beast(d.cat);
    this.dog = new Beast(d.dog, true);
    const all = [this.hen, this.duck, this.cat, this.dog];
    for (const one of all) root.add(one.root);
    this.troupe = troupe(all, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0 }));
    root.add(this.troupe);
    for (const one of all) one.light = light(root);

    this.buildCorner(root);
    this.buildField(root);
    this.buildThings(root);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.s = V(); this.v = Array.from({ length: 6 }, () => V());
    root.traverse((o) => { if (o.isMesh && o.userData.castShadow === undefined) { o.castShadow = !small(o); if (!o.castShadow) o.userData.castShadow = false; o.receiveShadow = true; } });
    this.el.setObject3D('mesh', root);
    this.scores = new Map();
  },

  /** The cat's cushion, the dog's mat with his bone, the duck's tub: they never move. */
  buildCorner(root) {
    const g = this.corner = group(root);
    const [c, d, k] = [LAZY.cat, LAZY.dog, LAZY.duck];
    const mat = (r, h, color) => ({ geometry: new THREE.CylinderGeometry(r, r, h, 30), matrix: place(d[0], h / 2, d[2], { sz: 0.88 }), color });
    const b = [d[0] - 0.02, 0.05, d[2] + 0.37];
    const tub = new THREE.LatheGeometry([[0, 0], [0.27, 0], [0.3, 0.03], [0.345, 0.19], [0.36, 0.205], [0.352, 0.222], [0.33, 0.21], [0.315, 0.15], [0, 0.15]].map(([r, y]) => new THREE.Vector2(r, y)), 30);
    // All in one: they come and go together.
    mesh(mergeParts([egg('#b98ad8', [c[0], 0.055, c[2]], [0.4, 0.06, 0.34], {}, 1.6), egg('#cda6e6', [c[0], 0.08, c[2]], [0.33, 0.045, 0.27], {}, 1.4),
      mat(0.38, 0.02, '#2f9c95'), mat(0.33, 0.026, '#f6f0dd'), mat(0.27, 0.031, '#2f9c95'),
      { geometry: tub, matrix: place(k[0], 0, k[2]), color: '#3f8fd0' }, { geometry: new THREE.CylinderGeometry(0.324, 0.324, 0.01, 30), matrix: place(k[0], 0.165, k[2]), color: '#9adcf7' },
      cylinder('#fffaf0', b, 0.02, 0.02, 0.15, { rz: HALF, ry: 0.25 }), ...[-1, 1].flatMap((s) => [-1, 1].map((u) => egg('#fffaf0', [b[0] + s * 0.082, b[1] + u * 0.022, b[2] - s * 0.02], [0.03, 0.028, 0.028], {}, 0.7)))]), paint(), g);
    this.ripples = [0, 1].map(() => { const r = quiet(mesh(new THREE.RingGeometry(0.9, 1, 36), glow('#ffffff', 0.6), g)); r.rotation.x = -HALF; r.position.set(k[0], 0.173, k[2]); return r; });
  },

  buildField(root) {
    const g = this.field = group(root);
    // The bed: a soft-cornered block of brown earth, its top sloping up away from the child.
    const w = FIELD.wide, dp = FIELD.deep, r = 0.13;
    const s = new THREE.Shape();
    s.moveTo(-w + r, -dp); s.lineTo(w - r, -dp); s.absarc(w - r, -dp + r, r, -HALF, 0); s.lineTo(w, dp - r); s.absarc(w - r, dp - r, r, 0, HALF); s.lineTo(-w + r, dp); s.absarc(-w + r, dp - r, r, HALF, Math.PI); s.lineTo(-w, -dp + r); s.absarc(-w + r, -dp + r, r, Math.PI, Math.PI * 1.5);
    const bed = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.028, bevelSegments: 2, curveSegments: 6 });
    bed.rotateX(-HALF);
    const p = bed.attributes.position;
    for (let i = 0; i < p.count; i += 1) p.setY(i, clamp01(p.getY(i)) * (FIELD.front + Math.max(0, dp - p.getZ(i)) * SLOPE));
    bed.computeVertexNormals();
    this.earth = new THREE.MeshStandardMaterial({ color: '#84502b', roughness: 1 });
    mesh(bed, this.earth, g).position.set(FIELD.x, 0, FIELD.z);
    const strip = (r0, h, z) => { const b = ball(1, 18, 8); b.translate(-1, 0, 0); b.scale(r0 * NARROW, h, z); return b; };
    const lay = (one, x, back, up) => { one.userData.castShadow = false; one.position.set(...onField(x, back, up)); one.rotation.x = FIELD.tip * DEG; return one; };
    this.furrows = ROW.map((z) => lay(mesh(strip(0.51, 0.012, 0.06), soft('#43230f'), g), 0.51, z, 0.004));
    this.mounds = ROW.map((z) => lay(mesh(strip(0.53, 0.05, 0.085), soft('#9c6135'), g), 0.53, z, 0));
    // Clods, so it reads as earth.
    mesh(mergeParts(Array.from({ length: 34 }, (_, i) => { const q = 0.014 + 0.016 * rnd(i, 3), [x, y, z] = onField((rnd(i) - 0.5) * 1.14, 0.02 + rnd(i, 1) * 0.82, 0.004); return egg(i % 2 ? '#94592f' : '#6f4121', [x, y, z], [q * 1.3, q * 0.8, q], { ry: i }, 0.4); })), paint(), g);
    const wet = this.waterStuff = new THREE.MeshStandardMaterial({ color: '#38a8f4', roughness: 0.15, emissive: '#1478c8', emissiveIntensity: 0.35 });
    this.ditches = DITCH.map((z) => lay(mesh(strip(0.535, 0.02, 0.06), wet, g), 0.52, z, 0.006));
    const lead = ball(1, 12, 20); lead.translate(0, 0, -1); lead.scale(0.055, 0.02, 0.32);
    this.lead = mesh(lead, wet, g); lay(this.lead, 0.5, 0.04, 0.008);
    this.sparks = new THREE.InstancedMesh(ball(1, 6, 4), glow('#ffffff', 0.85), 9); quiet(this.sparks); this.sparks.frustumCulled = false; g.add(this.sparks);

    // The shoots, the wheat and the stubble.
    const many = (geometry, material, n) => { const one = new THREE.InstancedMesh(geometry, material, n); one.frustumCulled = false; root.add(one); return one; };
    const leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
    const shoot = [blade(0.17, 0.052, 0.55, 0.5, 0, '#6cc832'), blade(0.17, 0.052, 0.6, 0.5 + Math.PI, 0, '#58b428'), blade(0.12, 0.04, 0.25, 2.0, 0, '#86da48')];
    this.shoots = many(mergeParts(shoot), leaf, ROWS * PER);
    this.patchShoots = many(mergeParts(shoot.map((x) => ({ ...x, geometry: blade(0.17, 0.052, 0.55, 0, 0, '#fff').geometry }))), leaf, 5);
    this.line = { value: 2 };
    const stalk = [{ geometry: new THREE.CylinderGeometry(0.011, 0.015, 0.8, 5, 1, true), matrix: place(0, 0.4, 0), color: '#ffffff' }, blade(0.4, 0.045, 0.75, 0.6, 0.18, '#f0f0f0'), blade(0.38, 0.045, 0.8, 0.6 + Math.PI, 0.32, '#ffffff'), blade(0.3, 0.04, 0.7, 2.3, 0.46, '#f4f4f4')];
    this.stalks = many(mergeParts(stalk), wheatStuff(0, this.line), ROWS * PER);
    const ear = [], bead = (one) => ({ ...one, geometry: ball(1, 4, 3) });
    for (let i = 0; i < 5; i += 1) for (const a of [0, 1, 2]) { const th = a * (TURN / 3) + i * 1.05; ear.push(bead(egg(a % 2 ? '#e8e8e8' : '#ffffff', [Math.cos(th) * 0.022, 0.03 + i * 0.044, Math.sin(th) * 0.022], [0.023, 0.036, 0.023], { rz: -Math.cos(th) * 0.35 }))); }
    ear.push(bead(egg('#ffffff', [0, 0.255, 0], [0.02, 0.036, 0.02])));
    for (const [a, l] of [[-0.35, 0.14], [0.1, 0.16], [0.42, 0.13]]) ear.push({ geometry: new THREE.CylinderGeometry(0.001, 0.0035, l, 3, 1, true), matrix: place(Math.sin(a) * 0.05, 0.27 + l * 0.35, 0, { rz: -a }), color: '#ffffff' });
    this.ears = many(mergeParts(ear), wheatStuff(0.78, this.line), ROWS * PER); this.ears.userData.castShadow = false;
    this.stubble = many(mergeParts([[-0.02, 0.09], [0.012, 0.11], [0.03, 0.08]].map(([x, h]) => cylinder('#e3b448', [x, h / 2, 0], 0.01, 0.009, h, {}, 6))), paint(), ROWS * PER);
    this.sheaves = [0, 1, 2].map(() => { const one = sheafMesh(); root.add(one); return one; });

    // The grains: big, golden, and few enough to see each one.
    const seed = mergeParts([egg('#f0a215', [0, 0, 0], [0.034, 0.052, 0.031], {}, 0.8), egg('#b56d0c', [0, 0, 0.027], [0.005, 0.042, 0.007], {}, 0.5)]);
    this.grains = many(seed, vivid(), ROWS * SEEDS);
    this.prize = mesh(seed.clone(), vivid(), root); this.prize.scale.setScalar(2.1);
    this.heapLight = light(root); this.prizeLight = light(root);
  },

  buildThings(root) {
    // The watering can.
    const can = this.can = group(root);
    const grip = new THREE.TorusGeometry(0.095, 0.017, 8, 22, Math.PI);
    mesh(mergeParts([
      cylinder('#3fb1a5', [0, 0.115, 0], 0.125, 0.115, 0.22, {}, 20), cylinder('#2c8f86', [0, 0.226, 0], 0.119, 0.119, 0.018, {}, 20), cylinder('#2c8f86', [0, 0.012, 0], 0.13, 0.13, 0.024, {}, 20),
      cylinder('#3fb1a5', [-0.2, 0.16, 0], 0.032, 0.022, 0.24, { rz: 0.85 }), cylinder('#2c8f86', [-0.3, 0.245, 0], 0.026, 0.056, 0.05, { rz: 0.85 }, 18),
      { geometry: grip, matrix: place(0.02, 0.235, 0), color: '#2c8f86' },
    ]), paint(), can);
    this.spout = V(-0.32, 0.26, 0); this.canGrip = V(0.02, 0.33, 0);
    this.stream = new Hose(new THREE.MeshStandardMaterial({ color: '#58bdf8', roughness: 0.15, transparent: true, opacity: 0.86, emissive: '#1478c8', emissiveIntensity: 0.3 }), { r0: 0.034, r1: 0.026, rings: 8, sides: 10, caps: 2 });
    root.add(this.stream.mesh);

    // The sun, with a face.
    const sun = this.sun = group(root, -2.5, 2.1, -0.9);
    this.rays = group(sun);
    const ray = new THREE.ConeGeometry(0.07, 0.17, 10); ray.scale(1, 1, 0.4);
    const bright = glow('#ffffff'); bright.vertexColors = true;
    quiet(mesh(mergeParts(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TURN; return { geometry: ray.clone(), matrix: place(Math.sin(a) * 0.49, Math.cos(a) * 0.49, 0, { rz: -a }), color: '#ffab2b' }; })), bright, this.rays));
    const smile = new THREE.TorusGeometry(0.13, 0.016, 6, 16, Math.PI * 0.8); smile.rotateZ(Math.PI * 1.1);
    quiet(mesh(mergeParts([{ geometry: ball(0.36, 28, 14), matrix: place(0, 0, 0, { sz: 0.3 }), color: '#ffcb2e' }, { geometry: smile, matrix: place(0, -0.02, 0.115), color: '#8a4a12' },
      ...[-1, 1].flatMap((x) => [egg('#6a3610', [x * 0.115, 0.075, 0.115], [0.032, 0.043, 0.013]), egg('#ff9e4d', [x * 0.2, -0.03, 0.095], [0.045, 0.032, 0.014])])]), bright, sun));
    this.sunLight = light(root, '#ffd95a');

    // The sickle: a small curved blade on a round wooden handle.
    const hook = new THREE.TorusGeometry(0.15, 0.026, 6, 28, Math.PI * 1.05);
    const bend = hook.attributes.position;
    // Broad at the handle, thin at the tip.
    for (let i = 0; i < bend.count; i += 1) { const a = Math.atan2(bend.getY(i), bend.getX(i)), u = clamp01((a < -0.6 ? a + TURN : a) / (Math.PI * 1.05)), k = 1 - 0.72 * u, r = Math.hypot(bend.getX(i), bend.getY(i)), q = 0.15 + (r - 0.15) * k; bend.setXYZ(i, (bend.getX(i) / r) * q, (bend.getY(i) / r) * q, bend.getZ(i) * 0.35 * k); }
    hook.computeVertexNormals();
    this.sickle = group(root); this.sickle.rotation.order = 'YXZ';
    mesh(mergeParts([{ geometry: hook, matrix: place(-0.15, 0.09, 0), color: '#aebccb' }, cylinder('#a8662f', [0, 0.0, 0], 0.026, 0.022, 0.2)]), paint(), this.sickle);

    // The chakki: two flat round stones, a wooden peg to turn it, and the flour.
    const mill = this.mill = group(root);
    const speck = (r, y, n, salt) => Array.from({ length: n }, (_, i) => { const a = rnd(i, salt) * TURN, q = Math.sqrt(rnd(i, salt + 1)) * r; return egg('#80858b', [Math.cos(a) * q, y, Math.sin(a) * q], [0.013, 0.004, 0.011], {}, 0.4); });
    const rim = (r, y, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TURN; return { geometry: new THREE.BoxGeometry(0.012, 0.085, 0.02), matrix: place(Math.sin(a) * r, y, Math.cos(a) * r, { ry: a, rz: 0.35 }), color: '#7b8087' }; });
    const stone = (r, y, h, c) => { const g = new THREE.LatheGeometry([[0, h], [r - 0.03, h], [r - 0.008, h - 0.012], [r, h - 0.035], [r, 0.03], [r - 0.012, 0], [0, 0]].map(([x, z]) => new THREE.Vector2(x, z)).reverse(), 32); return { geometry: g, matrix: place(0, y, 0), color: c }; };
    mesh(mergeParts([stone(0.47, 0, 0.13, '#8d9299')]), paint(), mill);
    this.top = group(mill, 0, 0.145, 0);
    mesh(mergeParts([stone(0.39, 0, 0.13, '#adb2b8'), ...rim(0.387, 0.065, 22), ...speck(0.33, 0.131, 26, 3), egg('#4a4a4e', [0, 0.127, 0], [0.075, 0.012, 0.075]), cylinder('#a8662f', [0.24, 0.2, 0], 0.03, 0.026, 0.17), egg('#bf7a3c', [0.24, 0.29, 0], [0.038, 0.032, 0.038])]), paint(), this.top);
    this.dust = soft('#fffdf8', 0.95);
    const ringG = new THREE.TorusGeometry(0.47, 0.085, 7, 32); ringG.rotateX(HALF);
    this.flourRing = mesh(ringG, this.dust, mill);
    this.flourHeap = mesh(mergeParts([egg('#ffffff', [0, 0.02, 0], [0.24, 0.15, 0.17], {}, 1.3), egg('#ffffff', [-0.17, 0.01, 0.0], [0.17, 0.09, 0.13]), egg('#ffffff', [0.18, 0.01, 0.0], [0.17, 0.08, 0.13])]), this.dust, mill); this.flourHeap.position.set(0, 0, 0.44);
    this.fall = new THREE.InstancedMesh(ball(0.02, 6, 4), this.dust, 26); quiet(this.fall); this.fall.frustumCulled = false; root.add(this.fall);
    this.bowl = group(root);
    mesh(new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.13, 0.05], [0.15, 0.1], [0.138, 0.1], [0.11, 0.055], [0, 0.03]].map(([r, y]) => new THREE.Vector2(r, y)), 20), soft('#b5653a'), this.bowl);
    mesh(mergeParts(Array.from({ length: 12 }, (_, i) => egg('#f0a215', [Math.cos(i * 2.4) * 0.09 * Math.sqrt(i / 12), 0.075 + 0.02 * (1 - i / 12), Math.sin(i * 2.4) * 0.09 * Math.sqrt(i / 12)], [0.024, 0.02, 0.034], { ry: i }, 0.5))), paint(), this.bowl);
    this.spill = new THREE.InstancedMesh(mergeParts([egg('#f0a215', [0, 0, 0], [0.019, 0.03, 0.018], {}, 0.5)]), vivid(), 8); this.spill.frustumCulled = false; root.add(this.spill);

    // The clay oven with its fire, the low board, the dough that becomes the loaf, and the wooden shovel.
    const oven = this.oven = group(root, ...OVEN.at); oven.rotation.y = OVEN.turn * DEG;
    const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h - w); s.absarc(0, h - w, w, 0, Math.PI); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 16 }); };
    mesh(mergeParts([
      { geometry: new THREE.SphereGeometry(0.46, 28, 12, 0, TURN, 0, HALF), matrix: place(0, 0.06, 0, { sy: 1.28 }), color: '#cf6d3b', shade: [0.88, 1.04] },
      cylinder('#ad5229', [0, 0.04, 0], 0.5, 0.48, 0.08, {}, 40), cylinder('#ad5229', [0, 0.67, -0.02], 0.09, 0.075, 0.12, {}, 20),
      { geometry: arch(0.235, 0.42), matrix: place(0, 0.08, 0.39), color: '#f0a877' }, { geometry: arch(0.18, 0.35), matrix: place(0, 0.08, 0.402), color: '#4a1c0e' },
    ]), paint(), oven);
    this.fire = quiet(mesh(arch(0.165, 0.32), glow('#ff8a1f', 0.99), oven)); this.fire.position.set(0, 0.085, 0.408);
    this.flames = [-0.08, 0, 0.08].map((x, i) => { const f = quiet(mesh(ball(1, 8, 6), glow(i === 1 ? '#ffe37a' : '#ffc23d'), oven)); f.position.set(x, 0.13, 0.455); return f; });
    this.ovenLight = light(root, '#ff9a3d');
    const board = this.board = group(root, ...BOARD);
    mesh(mergeParts([
      { geometry: new THREE.CylinderGeometry(0.26, 0.26, 0.045, 26), matrix: place(0, 0.2, 0, { sz: 0.8 }), color: '#c98a4e' }, { geometry: new THREE.CylinderGeometry(0.235, 0.235, 0.05, 26), matrix: place(0, 0.2, 0, { sz: 0.78 }), color: '#dda565' },
      ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => cylinder('#a8662f', [x * 0.16, 0.09, z * 0.12], 0.02, 0.026, 0.18)),
    ]), paint(), board);
    this.crust = new THREE.MeshStandardMaterial({ color: '#f6dfb4', roughness: 0.75 });
    this.loaf = group(root);
    this.loafBody = mesh(ball(1, 22, 14), this.crust, this.loaf);
    this.cuts = mesh(mergeParts([-1, 0, 1].map((i) => egg('#ffe7b8', [i * 0.075, 0.107 - Math.abs(i) * 0.013, 0.02], [0.012, 0.012, 0.075], { ry: 0.5, rz: -i * 0.3 }, 0.8))), paint(), this.loaf);
    // A quarter of the loaf: crust outside, soft and pale where it broke.
    const quarter = () => {
      const g = group(root);
      const c = new THREE.SphereGeometry(1, 8, 10, 0, HALF); c.scale(0.18, 0.115, 0.18);
      const cut = (turn) => { const f = new THREE.CircleGeometry(1, 12, -HALF, Math.PI); f.scale(0.18, 0.115, 1); f.rotateY(turn); return f; };
      const m = mesh(mergeParts([{ geometry: c, color: '#c8843c' }, { geometry: cut(-HALF), color: '#fff1d2' }, { geometry: cut(Math.PI), color: '#fff1d2' }]), this.crumb ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, toneMapped: false }), g);
      m.position.set(0.075, 0, -0.075); m.scale.setScalar(1.25);
      return g;
    };
    this.pieces = [0, 1, 2, 3].map(quarter);
    this.shovel = group(root);
    mesh(mergeParts([{ geometry: new THREE.CylinderGeometry(0.17, 0.17, 0.016, 28), matrix: place(0, 0, 0), color: '#d9a066' }, cylinder('#b5763c', [0, 0, 0.42], 0.019, 0.019, 0.56, { rx: HALF })]), paint(), this.shovel);

    // The smell: soft waves of warm air.
    const wave = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => V((i / 16 - 0.5) * 0.44, 0.045 * Math.sin((i / 16) * TURN * 1.5), 0))), 22, 0.018, 5);
    this.waves = quiet(new THREE.InstancedMesh(wave, glow('#f0a24a', 0.85), 12)); this.waves.frustumCulled = false; this.waves.renderOrder = 4; root.add(this.waves);

    // What the three carry when they promise to help, and what they work with at the end.
    this.tools = { sheaf: sheafMesh(), basket: group(null) };
    root.add(this.tools.sheaf, this.tools.basket);
    const hoop = new THREE.TorusGeometry(0.13, 0.014, 8, 24, Math.PI);
    mesh(mergeParts([
      { geometry: new THREE.CylinderGeometry(0.16, 0.115, 0.13, 20), matrix: place(0, 0.065, 0), color: '#c98a4e' }, ...[0.03, 0.075, 0.12].map((y) => { const g = new THREE.TorusGeometry(0.12 + y * 0.34, 0.014, 5, 20); g.rotateX(HALF); return { geometry: g, matrix: place(0, y, 0), color: '#a8662f' }; }),
      { geometry: hoop, matrix: place(0, 0.12, 0, { sy: 1.35 }), color: '#a8662f' }, egg('#d98a35', [-0.045, 0.15, 0.03], [0.085, 0.06, 0.07]), egg('#e39a45', [0.055, 0.15, -0.01], [0.08, 0.06, 0.07]),
    ]), paint(), this.tools.basket);
    this.patch = mesh(mergeParts([egg('#9a6236', [0, 0, 0], [0.27, 0.07, 0.15], {}, 1.3)]), paint(), root); this.patch.position.set(-0.13, 0, 0.27);
  },

  /** Set one instance: where, how big, how turned. */
  put(many, i, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    this.m.compose(this.v[5].set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), this.s.set(sx, sy, sz));
    many.setMatrixAt(i, this.m); many.instanceMatrix.needsUpdate = true;
  },

  score(step) {
    const lang = spoken(), key = `${step} ${lang}`;
    if (!this.scores.has(key)) this.scores.set(key, scoreOf(step, lang));
    return this.scores.get(key);
  },

  tick() {
    if (!this.root || !this.el.object3D.visible) return;
    const step = stepNumber(), t = stepSeconds(), S = this.score(step);
    if (!S) return;
    this.step = step;
    this.canPlace(S, t);
    this.playField(S, t);
    this.playMill(S, t, step);
    this.playBake(S, t);
    this.playBird(this.hen, S.hen, t, step, S);
    this.playBird(this.duck, S.duck, t, step, S);
    this.playBeast(this.cat, S.cat, t, step);
    this.playBeast(this.dog, S.dog, t, step);
    this.playCarried(S, t, step);
    this.playCorner(S, t, step);
    this.troupe.userData.sends();
  },

  /* ------------------------------------------------------------ players -- */

  /** What the birds and the beasts share: place, turn, hops, face. */
  common(who, p, t, step, seed) {
    const at = now(p.at, t), was = now(p.at, t - 0.05), next = now(p.at, t + 0.05);
    const speed = Math.hypot(next[0] - was[0], next[2] - was[2]) / 0.1;
    const shake = p.shakes ? during(t, p.shakes[0], p.shakes[1], 0.18) : 0;
    const hop = hopOf(p.hops, t);
    const sniff = p.sniff !== undefined ? during(t, p.sniff, p.sniff + 9, 0.35) : 0;
    const chew = p.chews ? during(t, p.chews[0], p.chews[1], 0.2) : 0;
    const lit = p.glow !== undefined ? during(t, p.glow - 0.12, p.glow + 1.35, 0.25) : 0;
    who.root.position.set(at[0], at[1] + hop * 0.12, at[2]);
    who.root.rotation.set(0, now(p.yaw, t) * DEG, 0);
    who.root.scale.setScalar(who.size * (1 + 0.13 * lit));
    const s = {
      speed, hop,
      stride: t * 13, walk: clamp01((speed - 0.08) / 0.35),
      breath: Math.sin(t * 2.1 + seed), bob: 0,
      nod: now(p.nod, t) + sniff * (-13 + 4 * Math.sin(t * 15)) + chew * 5 * Math.sin(t * 9 + seed),
      look: now(p.look, t) + shake * 27 * Math.sin((t - (p.shakes?.[0] ?? 0)) * 13),
      tilt: now(p.tilt, t),
      shut: now(p.shut, t), joy: now(p.joy, t), wide: now(p.wide, t), sad: now(p.sad, t),
      gazeX: 0, gazeY: -0.1 * now(p.shut, t), blink: (t + seed * 1.7 + step) % 4.1 > 3.98,
      jaw: Math.max(now(p.jaw, t), talking(p.talk, t) * 0.75, chew * 0.4 * Math.abs(Math.sin(t * 8 + seed)), now(p.joy, t) * 0.34),
      wag: (p.wags ? now(p.wags, t) : 0) * Math.sin(t * 15) * 0.9 + 0.12 * Math.sin(t * 1.2 + seed),
      grab: [0, 0], hold: [[0, 0, 0], [0, 0, 0]],
    };
    const y = who.root.position.y;
    shine(who.light, at[0], y + (who === this.duck ? 0.45 : 0.36), at[2], 1.5, lit * 0.9);
    return s;
  },

  playBird(who, p, t, step, S) {
    const hen = who === this.hen, seed = hen ? 0 : 3;
    const s = this.common(who, p, t, step, seed);
    Object.assign(s, { crouch: now(p.crouch, t) + (p.hops ?? []).reduce((c, h) => Math.max(c, 0.03 * during(t, h - 0.12, h + 0.02, 0.06)), 0), pitch: now(p.pitch, t), sway: 0, neck: 0, poke: 0, tail: Math.sin(t * 2.4) * 0.4 + s.wag * 0.6, scratch: 0, flour: 0 });
    // Her wings, from the named poses.
    const wing = (i) => now((p.wing ?? [[0, 'rest']]).map(([at, name, takes]) => [at, HANDS[hen ? 'hen' : 'duck'][name][i], takes ?? 0.35]), t);
    s.hand = [wing(0), wing(1)];
    const wave = within(p.waves, t);
    const high = s.hand[0][1] > s.hand[1][1] + 0.1 ? 0 : 1;
    s.hand[high][0] += wave * 0.09 * Math.sin(t * 9); s.hand[high][1] += wave * 0.03 * Math.cos(t * 9);
    if (s.walk > 0) { s.sway = 3.5 * s.walk * Math.sin(s.stride); }
    if (p.rub) { const k = during(t, p.rub[0], p.rub[1]); s.hand[0][1] += k * 0.05 * Math.sin(t * 16); s.hand[1][1] -= k * 0.05 * Math.sin(t * 16); }
    if (p.flaps) { const k = during(t, p.flaps[0], p.flaps[1]); for (const h of s.hand) h[1] += k * 0.16 * Math.sin(t * 22) - k * 0.1; }
    for (const b of p.pecks ?? []) { const k = Math.max(0, 1 - Math.abs(t - b - 0.12) / 0.3); const e = smooth(k); s.pitch += e * 66; s.crouch += e * 0.05; s.nod += e * 26; s.poke += e * 0.03; }
    for (const b of p.scratches ?? []) { const u = (t - b) / 0.45; if (u > 0 && u < 1) { s.scratch = Math.sin(u * TURN) * -1.1; s.sway += 6 * Math.sin(u * Math.PI); } }
    if (p.sows) { const k = during(t, p.sows[0], p.sows[1]); s.hand[1][1] += k * 0.035 * Math.sin(t * 22); s.hand[0][1] += k * 0.02; }
    if (p.pats) { const k = during(t, p.pats[0], p.pats[1]); s.hand[0][1] += k * 0.08 * Math.sin(t * 17); s.hand[1][1] -= k * 0.08 * Math.sin(t * 17); s.crouch += k * 0.03; }
    if (p.flour !== undefined) s.flour = t > p.flour ? 1 : 0;
    if (!hen) {
      // In her tub she floats, low in the water, and paddles round when she turns.
      const swim = p.swim === undefined ? 0 : p.swim > 1 ? 1 - smooth((t - p.swim + 0.3) / 0.3) : 1;
      const yaw = who.root.rotation.y, rise = now(p.rise, t);
      who.root.position.y += swim * (0.012 * Math.sin(t * 2.3) - 0.03 + rise * 0.05);
      who.root.position.x += swim * 0.05 * (Math.sin(yaw) - Math.sin(-0.49)); who.root.position.z += swim * 0.05 * (Math.cos(yaw) - Math.cos(-0.49));
      s.neck = (rise - 1) * 0.075 * swim;
    }
    if (hen) this.reachFor(s, S, t);
    else if (S.tools?.work !== undefined) { const k = 1 - smooth((t - S.tools.work) / 0.3); s.grab[0] = k * smooth((t - 0.3) / 0.3); s.hold[0] = this.peg; }
    who.set(s);
  },

  /** Where her wings go when there is work in them. */
  reachFor(s, S, t) {
    const grab = (i, k, at) => { if (k > 0) { s.grab[i] = k; s.hold[i] = at; } };
    if (S.can) {
      const c = S.can, k = smooth((t - c.lift + 0.05) / 0.2) * (1 - smooth((t - c.down - 0.25) / 0.3));
      grab(1, k, this.canAt.handle);
    }
    if (S.sickle) {
      const { take, down } = S.sickle, k = smooth((t - take) / 0.3) * (1 - smooth((t - down - 0.1) / 0.3));
      let u = 0;
      for (const c of S.hen.swings) u = Math.max(u, smooth((t - c + 0.18) / 0.26) * (1 - smooth((t - c - 0.12) / 0.4)));
      this.swing = u;
      grab(1, k, [lerp(-0.68, -1.0, u), lerp(0.36, 0.3, u) - 0.08 * Math.sin(u * Math.PI), lerp(0.56, 0.24, u)]);
    }
    if (S.chakki) {
      const c = S.chakki, k = smooth((t - c.turn[0] + 0.35) / 0.3);
      grab(1, k * (1 - smooth((t - c.turn[1]) / 0.3)), this.peg);
      grab(0, smooth((t - c.pour + 0.25) / 0.25) * (1 - smooth((t - c.pour - 1.7) / 0.35)), this.bowlAt);
    }
    if (S.bake) {
      const b = S.bake, k = smooth((t - b.knead[0]) / 0.2) * (1 - smooth((t - b.pat[1] + 0.12) / 0.14));
      const [x, y, z] = [BOARD[0], 0.33, BOARD[2]];
      const push = Math.sin(t * 10), pat = t > b.pat[0];
      grab(0, k, [x + 0.09, y + (pat ? 0.03 * Math.max(0, push) : 0.045 * push), z - 0.09]);
      grab(1, k, [x + 0.12, y + (pat ? 0.03 * Math.max(0, -push) : -0.045 * push), z + 0.07]);
      const h = smooth((t - b.slide + 0.12) / 0.16) * (1 - smooth((t - b.out - 0.95) / 0.3));
      if (h > 0) grab(1, h, this.shovelEnd);
    }
  },

  playBeast(who, p, t, step) {
    const seed = who === this.cat ? 1 : 2;
    const s = this.common(who, p, t, step, seed);
    s.pose = poseNow(p.pose, t);
    s.run = p.gallop ? during(t, p.gallop[0], p.gallop[1], 0.2) : 0;
    if (s.run > 0) { s.stride = t * 17; who.root.position.y += 0.07 * s.run * Math.abs(Math.sin(t * 8.5)); }
    s.walk = s.run > 0 ? 0 : s.walk;
    if (p.march) { const k = during(t, p.march[0], p.march[1]); s.walk = Math.max(s.walk, k); s.stride = t * 8; who.root.position.y += k * 0.02 * Math.abs(Math.sin(t * 8)); }
    s.ear = now(p.ear, t); s.ears = now(p.ears, t); s.flap = s.run * Math.sin(t * 17) + s.hop * 2;
    const wave = within(p.waves, t, 0.3);
    if (wave > 0) { const a = [-0.36 + 0.07 * Math.sin(t * 8), Math.max(0.42, s.pose.chest[0] + 0.26), 0.18]; for (let j = 0; j < 3; j += 1) s.pose.paw0[j] = lerp(s.pose.paw0[j], a[j], wave); }
    if (s.pose.head[1] < 0.4) s.tilt += (0.4 - s.pose.head[1]) * 40 * (who === this.cat ? Math.sign(now(p.yaw, t)) : -1);
    if (this.canCat && who === this.cat) { const k = this.canCat; for (const i of [0, 1]) { s.grab[i] = k; s.hold[i] = this.canAt.handle; } }
    who.set(s);
  },

  /* ---------------------------------------------------------- the field -- */

  playField(S, t) {
    const f = S.field, h = S.heap ?? {};
    const from = [2, 3].includes(this.step) || S.heap;
    // Leaving: the field sinks away as the chakki comes.
    const gone = this.step === 8 ? 1 - smooth(t / 0.45) : 0;
    const up = f ? (f.rise !== undefined ? pop(t, f.rise, 0.6) : 1) : gone;
    this.field.visible = up > 0.01;
    this.field.scale.set(1, Math.max(0.01, Math.min(1.1, up)), 1);
    this.waterStuff.opacity = 1;
    const wet = f?.wet ? 1 : f?.water !== undefined ? smooth((t - f.water - 0.4) / 2) : this.step === 8 ? 1 : 0;
    this.earth.color.set('#84502b').lerp(new THREE.Color('#69391a'), wet);
    ROW.forEach((_, r) => {
      const dug = f?.furrows ? smooth((t - f.furrows[r] - 0.12) / 0.4) : 0;
      const shut = f?.sown || this.step === 8 ? 1 : f?.close !== undefined ? smooth((t - f.close - r * 0.22) / 0.4) : 0;
      this.furrows[r].visible = dug > 0.01 && shut < 0.95;
      this.furrows[r].scale.set(Math.max(0.01, dug), 1, 1);
      this.mounds[r].visible = shut > 0.01; this.mounds[r].scale.set(1, Math.max(0.01, shut), Math.max(0.3, shut));
      const run = f?.water !== undefined ? smooth((t - f.water - 0.4 - r * 0.22) / 1.9) : 0;
      this.ditches[r].visible = run > 0.01; this.ditches[r].scale.x = Math.max(0.01, run);
    });
    const lead = f?.water !== undefined ? smooth((t - f.water) / 0.7) : 0;
    this.lead.visible = lead > 0.01; this.lead.scale.z = Math.max(0.01, lead);
    this.sparks.visible = lead > 0;
    if (lead > 0) for (let i = 0; i < 9; i += 1) { const r = i % 3, u = (t * 0.28 + i * 0.37) % 1, run = this.ditches[r].scale.x, on = u < run ? Math.sin(Math.PI * Math.min(1, u / Math.max(run, 0.1))) : 0; const [x, y, z] = onField(0.52 - u * 1.04, DITCH[r], 0.02); this.put(this.sparks, i, x, y, z, 0.035 * on + 1e-4, 0.004, 0.009 * on + 1e-4); }

    // Shoots, wheat, stubble.
    const g = f?.grow ? now(f.grow, t) : 0;
    const line = f?.gold ? lerp(1.35, -0.25, clamp01((t - f.gold[0]) / f.gold[1])) : 2;
    this.line.value = line;
    const all = f && (f.shoots !== undefined || f.grow);
    for (const one of [this.shoots, this.stalks, this.ears, this.stubble]) one.visible = Boolean(all) || (one === this.stubble && this.step === 8 && gone > 0.02);
    const any = this.shoots.visible || this.stubble.visible;
    // Only what can be seen is drawn: the shoots go as the wheat comes, the stubble comes with the first cut.
    this.shoots.visible &&= !f.grow || g < 0.37; this.stalks.visible &&= g > 0.11; this.ears.visible &&= g > 0.44; this.stubble.visible &&= this.step === 8 || Boolean(f?.cut && t > f.cut[0]);
    if (any) {
      for (let i = 0; i < ROWS * PER; i += 1) {
        const r = Math.floor(i / PER), k = i % PER, jx = (rnd(i) - 0.5) * 0.04, ry = rnd(i, 2) * 2 - 1;
        const [x, y, z] = onField(-0.47 + (k / (PER - 1)) * 0.94 + jx, ROW[r], 0.02);
        const sprout = f?.shoots !== undefined ? pop(t, f.shoots + (PER - 1 - k) * 0.11 + r * 0.16, 0.4) : 1 - smooth((g - 0.16) / 0.2);
        const sway = 0.035 * Math.sin(t * 1.7 + x * 3 + r) ;
        this.put(this.shoots, i, x, y, z, Math.max(1e-4, sprout * (0.95 + 0.25 * rnd(i, 5))) * (f?.grow ? 1 + g : 1), undefined, undefined, 0, ry * 1.2, sway);
        const tall = 0.84 * smooth((g - 0.12) / 0.12) * g * (0.93 + 0.14 * rnd(i, 7));
        let [px, py, pz, lean, size] = [x, y, z, sway * (1 + g), 1];
        const cut = f?.cut ? t - f.cut[r] - (PER - 1 - k) * 0.045 : -1;
        if (cut > 0) {
          const fall = smooth(cut / 0.4), fly = smooth((cut - 0.32) / 0.45), to = this.sheafAt(r);
          lean += fall * 0.9 * (1 - fly);
          px = lerp(x, to[0], fly); py = lerp(y + 0.05 * fall, to[1] + 0.1, fly) + 0.25 * Math.sin(Math.PI * fly); pz = lerp(z, to[2], fly);
          size = 1 - fly;
        }
        const T = Math.max(1e-4, tall * size);
        this.put(this.stalks, i, px, py, pz, Math.max(1e-4, (0.6 + 0.4 * g) * size * smooth(g * 6)), T, Math.max(1e-4, (0.6 + 0.4 * g) * size), 0, ry, lean);
        const e = Math.max(1e-4, smooth((g - 0.45) / 0.45) * size), nodding = f?.gold && t > f.gold[0] ? 0.16 * Math.sin(t * 2.6 + x * 4) : 0.05 * Math.sin(t * 1.9 + i);
        this.put(this.ears, i, px - Math.sin(lean) * 0.78 * T, py + Math.cos(lean) * 0.78 * T, pz, e * 1.35, e * 1.12, e * 1.35, 0.12, ry, lean + nodding);
        this.put(this.stubble, i, x, y, z, cut > 0 || this.step === 8 ? Math.max(0.01, up) : 1e-4);
      }
    }
    const cuts = f?.cut;
    this.sheaves.forEach((one, r) => {
      const at = this.sheafAt(r), k = cuts ? pop(t, cuts[r] + 0.72, 0.5) : this.step === 8 ? gone : 0;
      one.visible = k > 0.01;
      one.position.set(...at); one.scale.setScalar(0.96 * Math.max(0.01, k)); one.rotation.set(0, r * 0.8, 0.03 * Math.sin(t * 2 + r) * (k < 1 ? 1 : 0.3));
    });
    if (S.sheaf?.left) { const k = pop(t, 0.35, 0.5); const one = this.sheaves[0]; one.visible = true; one.position.set(-1.84, 0, -0.38); one.scale.setScalar(Math.max(0.01, k)); one.rotation.set(0, 0.4, 0.05); }

    // The grains: in a heap, in her apron, falling along the rows.
    const heapUp = h.at !== undefined ? pop(t, h.at, 0.45) : 1;
    this.grains.visible = Boolean(from) && !(this.step > 4);
    if (this.grains.visible) {
      for (let i = 0; i < ROWS * SEEDS; i += 1) {
        const a = i * 2.4, ring = i < 8 ? 0.135 : i < 13 ? 0.072 : 0.015, y0 = i < 8 ? 0.03 : i < 13 ? 0.072 : 0.115;
        let [x, y, z, k, rx, rz] = [HEAP[0] + Math.cos(a) * ring * 1.15, y0, HEAP[2] + Math.sin(a) * ring, 1.12 * heapUp, 0.9 + rnd(i) * 0.6, a];
        if (this.step === 2 && i === 14 && S.prize && t > S.prize.from) k *= smooth((t - S.prize.to - 0.1) / 0.3);
        if (this.step === 4) {
          const u = smooth((t - h.gone - i * 0.02) / 0.4), pouch = this.v[0].set(0, 0.42, 0.32).applyMatrix4(this.hen.root.matrix);
          x = lerp(x, pouch.x, u); y = lerp(y, pouch.y, u) + 0.2 * Math.sin(Math.PI * u); z = lerp(z, pouch.z, u); k *= 1 - smooth((u - 0.75) / 0.25);
          const r = Math.floor(i / SEEDS), c = i % SEEDS, went = r === 1 ? SEEDS - 1 - c : c;
          const at = f.sow[r] + 0.12 + went * 0.25, v = (t - at) / 0.34, to = onField(-0.42 + c * 0.21, ROW[r], 0.028);
          if (v > 0) {
            const from2 = this.hen.handAt[1], w = clamp01(v), start = v < 1 ? from2 : this.v[1].fromArray(to);
            x = lerp(start.x, to[0], w); y = lerp(start.y, to[1], w * w); z = lerp(start.z, to[2], w); k = 1.12; rx = HALF; rz = 0.6 + rnd(i);
            const shut = smooth((t - f.close - r * 0.22) / 0.35); k *= 1 - shut;
          }
        }
        this.put(this.grains, i, x, y, z, Math.max(1e-4, k), undefined, undefined, rx, 0, rz);
      }
    }
    const lit = h.glow ? now(h.glow, t) : 0;
    shine(this.heapLight, HEAP[0], 0.1, HEAP[2], 0.85 + 0.05 * Math.sin(t * 3), lit * 0.9, 0.2);
    this.grains.scale.setScalar(1);
  },

  sheafAt(r) { return onField(-0.4 + r * 0.4, 0.42, 0.01); },

  /* ----------------------------------------------- the chakki and the oven -- */

  playMill(S, t, step) {
    const c = S.chakki, end = S.tools?.work;
    const k = c ? pop(t, c.rise + 0.15, 0.6) : step === 9 ? 1 - smooth(t / 0.4) : end !== undefined ? pop(t, 0.1, 0.5) * (1 - smooth((t - end) / 0.4)) : 0;
    const size = end !== undefined ? 0.62 : 1, at = end !== undefined ? [1.3, 0, 0.17] : CHAKKI;
    this.mill.visible = k > 0.01;
    this.mill.position.set(...at); this.mill.scale.set(size, Math.max(0.01, size * k), size);
    const turn = c ? Math.max(0, t - c.turn[0]) : end !== undefined ? t : 0;
    const angle = turn <= 0 ? 0.5 : 0.5 - 4.0 * (turn < 0.6 ? (turn * turn) / 1.2 : turn - 0.3);
    this.top.rotation.y = -angle;
    this.peg = [at[0] + Math.cos(angle) * 0.24 * size, (0.145 + 0.29) * size, at[2] + Math.sin(angle) * 0.24 * size];
    const flour = c ? smooth((t - c.flour) / 3.2) : step === 9 ? 1 : end !== undefined ? 0.6 : 0;
    this.flourRing.visible = this.flourHeap.visible = flour > 0.01;
    this.flourRing.scale.set(1.02, Math.max(0.01, flour * 0.8), 1.02); this.flourHeap.scale.setScalar(Math.max(0.01, flour)); this.flourRing.position.y = 0.01;
    const falling = c ? during(t, c.flour - 0.1, c.turn[1], 0.3) : 0;
    this.fall.visible = falling > 0.01;
    if (this.fall.visible) for (let i = 0; i < 26; i += 1) { const u = (t * 1.6 + rnd(i)) % 1, a = rnd(i, 4) * TURN, r = 0.4 + 0.12 * Math.sqrt(u); this.put(this.fall, i, at[0] + Math.sin(a) * r, 0.14 - 0.1 * u * u + 0.03 * Math.sin(Math.PI * u), at[2] + Math.cos(a) * r, falling * (0.7 + 0.7 * rnd(i, 9))); }

    // The bowl of grain, tipped into the hole in the middle.
    this.bowl.visible = Boolean(c); this.spill.visible = false;
    if (c) {
      const up = smooth((t - c.pour) / 0.35) * (1 - smooth((t - c.pour - 1.45) / 0.4)), rest = [CHAKKI[0] + 0.26, 0, -0.42], over = [CHAKKI[0] + 0.17, 0.62, CHAKKI[2] - 0.03];
      const b = [0, 1, 2].map((j) => lerp(rest[j], over[j], up));
      this.bowl.position.set(b[0], b[1] + 0.12 * Math.sin(Math.PI * up), b[2]); this.bowl.scale.setScalar(Math.max(0.01, pop(t, 0.4)));
      const tip = smooth((t - c.pour - 0.3) / 0.25) * (1 - smooth((t - c.pour - 1.3) / 0.25));
      this.bowl.rotation.z = tip * 1.25;
      this.bowlAt = [b[0] + 0.12, this.bowl.position.y + 0.04, b[2] - 0.05];
      this.spill.visible = tip > 0.3;
      if (this.spill.visible) for (let i = 0; i < 8; i += 1) { const u = (t * 2.4 + i / 8) % 1; this.put(this.spill, i, lerp(over[0] - 0.13, CHAKKI[0], u) + 0.02 * (rnd(i) - 0.5), lerp(over[1] + 0.02, 0.29, u * u), lerp(over[2], CHAKKI[2], u), 1, 1, 1, i, 0, i * 2); }
    }
  },

  playBake(S, t) {
    const b = S.bake, sink = S.board?.sink;
    const k = b ? pop(t, b.rise + 0.2, 0.6) : sink !== undefined ? 1 - smooth((t - sink) / 0.45) : 0;
    this.oven.visible = this.board.visible = k > 0.01;
    this.oven.scale.set(1, Math.max(0.01, k), 1); this.board.scale.set(1, Math.max(0.01, k), 1);
    const inside = b ? smooth((t - b.slide - 0.2) / 0.35) * (1 - smooth((t - b.out - 0.1) / 0.5)) : 0;
    const flick = 1 + 0.12 * Math.sin(t * 13) + 0.08 * Math.sin(t * 21);
    this.fire.material.color.set('#ff7a1a').lerp(new THREE.Color('#ffb43a'), 0.35 + 0.35 * inside + 0.1 * Math.sin(t * 9));
    this.flames.forEach((f, i) => { const h = (0.07 + 0.025 * Math.sin(t * 11 + i * 2)) * (1 + 0.5 * inside); f.scale.set(0.034, h, 0.012); f.position.y = 0.095 + h * 0.8; });
    shine(this.ovenLight, OVEN.at[0] + 0.32, 0.28, OVEN.at[2] + 0.5, 0.95 * flick, (b ? 0.25 + 0.6 * inside : 0) * k, 0);
    this.shovel.visible = false;
    if (!b) return;
    // The dough: kneaded, patted round, slid in; the golden loaf slid out.
    const board = [BOARD[0], 0.235, BOARD[2]], turn = OVEN.turn * DEG;
    const mouth = [OVEN.at[0] + Math.sin(turn) * 0.2, 0.2, OVEN.at[2] + Math.cos(turn) * 0.2];
    const go = smooth((t - b.slide) / 0.5) * (1 - smooth((t - b.out) / 0.65));
    const baked = smooth((t - b.slide - 0.45) / 0.45);
    const patted = smooth((t - b.pat[0]) / (b.pat[1] - b.pat[0]) / 0.8);
    const knead = during(t, b.knead[0] + 0.1, b.knead[1], 0.15) * Math.sin(t * 10);
    const L = this.loaf;
    L.visible = k > 0.01;
    L.position.set(lerp(board[0], mouth[0], go), lerp(board[1], mouth[1], go), lerp(board[2], mouth[2], go));
    L.rotation.set(0, 0, knead * 0.12);
    const wide = lerp(0.135 + 0.028 * Math.abs(knead), 0.17, patted) + 0.012 * baked, high = lerp(0.13 - 0.045 * Math.abs(knead), 0.085, patted) + 0.03 * baked;
    this.loafBody.scale.set(wide * k, high * k, wide * k); this.loafBody.position.y = high * 0.82;
    this.crust.color.set('#f8e6c2').lerp(new THREE.Color('#d98a35'), baked);
    this.cuts.visible = patted > 0.9; this.cuts.position.y = high * 0.82 - 0.005; this.cuts.scale.set(1, high / 0.115, 1);
    const hold = during(t, b.slide - 0.12, b.out + 1.0, 0.1);
    const dir = this.v[2];
    // The shovel lies under the loaf; its long handle comes back to her wing.
    const hx = -0.72, hy = 0.46, hz = 0.2;
    dir.set(hx + 0.12 * (1 - go) - L.position.x, lerp(hy, 0.42, go) - L.position.y, hz - L.position.z);
    const far = dir.length(); dir.normalize();
    this.shovel.visible = hold > 0.5;
    this.shovel.position.copy(L.position); this.shovel.quaternion.setFromUnitVectors(this.v[3].set(0, 0, 1), dir);
    const grip = Math.min(far, 0.62);
    this.shovelEnd = [L.position.x + dir.x * grip, L.position.y + dir.y * grip, L.position.z + dir.z * grip];
  },

  /* ----------------------------------------------- what is carried and shared -- */

  playCarried(S, t, step) {
    const { v } = this;
    // The first grain, held high.
    const pz = S.prize, held = pz ? pop(t, pz.from, 0.4) * (1 - smooth((t - pz.to) / 0.3)) : 0;
    this.prize.visible = held > 0.01;
    if (this.prize.visible) { v[0].copy(this.hen.handAt[1]); this.prize.position.set(v[0].x + 0.01, v[0].y + 0.13, v[0].z + 0.05); this.prize.scale.setScalar(2.5 * held); this.prize.rotation.set(0, 0.4 * Math.sin(t * 2), 0.1); }
    shine(this.prizeLight, this.prize.position.x, this.prize.position.y, this.prize.position.z, 0.7, pz ? held * 0.9 * smooth((t - pz.from - 0.4) / 0.3) : 0, 0.12);

    // The sun.
    const s = S.sun, risen = s === undefined ? 0 : smooth((t - s) / 0.8);
    this.sun.visible = risen > 0.01;
    this.sun.position.y = 1.35 + 0.8 * risen; this.sun.scale.setScalar(Math.max(0.01, risen * (1 + 0.02 * Math.sin(t * 2.5)))); this.rays.rotation.z = t * 0.12;
    shine(this.sunLight, this.sun.position.x, this.sun.position.y, this.sun.position.z, 2.0, risen * 0.8, 0.1);

    // The sickle, in her wing.
    this.sickle.visible = Boolean(S.sickle);
    if (S.sickle) {
      const { take, down } = S.sickle, k = smooth((t - take - 0.12) / 0.25), u = this.swing ?? 0;
      const rest = v[1].set(-0.28, 0.03, 0.4), hand = v[0].copy(this.hen.handAt[1]);
      const back = smooth((t - down) / 0.35);
      this.sickle.position.lerpVectors(rest, hand, k * (1 - back));
      this.sickle.position.z += 0.05 * k * (1 - back);
      this.sickle.rotation.set(lerp(-1.35, -0.45, k * (1 - back)), 0, lerp(0.3, lerp(0.5, 1.75, u), k * (1 - back)));
      this.sickle.scale.setScalar(Math.max(0.01, pop(t, 0.1) * 1.05));
    }

    // The bread, whole and in four.
    const b = S.bread;
    if (b) {
      const place3 = (mode, out) => {
        if (mode === 'board') return out.set(BOARD[0], 0.235, BOARD[2]);
        const [a, c] = this.hen.handAt;
        if (mode === 'waiter') return out.copy(a).add(v[4].set(0, 0.03, 0.02));
        return out.addVectors(a, c).multiplyScalar(0.5).add(v[4].set(0, -0.015, 0.07));
      };
      const k = smooth(t / 0.4);
      this.loaf.visible = !((b.broken !== undefined && t > b.broken) || (b.gone !== undefined && t > b.gone));
      place3(b.from === 'chest' && step === 13 ? 'chest' : b.from, v[0]); place3(b.in, v[1]);
      this.loaf.position.lerpVectors(v[0], v[1], k);
      this.loaf.rotation.set(b.in === 'waiter' || step === 11 || step === 13 ? 0.5 * k : 0, 0, 0);
      const grow = step === 13 ? pop(t, 0.35, 0.45) : 1;
      this.loafBody.scale.set(0.182 * grow, 0.115 * grow, 0.182 * grow); this.loafBody.position.y = 0.094; this.crust.color.set('#d98a35');
      this.cuts.visible = grow > 0.8; this.cuts.position.y = 0.09; this.cuts.scale.set(1, 1, 1);
      if (step === 10 && t > 0.4) this.loaf.position.y += 0.03 * Math.sin(t * 2.4);
    } else if (!S.bake) this.loaf.visible = false;

    const mouths = [this.hen, this.cat, this.dog, this.duck];
    const show = b?.broken !== undefined ? t > b.broken : S.pieces ? (S.pieces.fly === undefined || t > S.pieces.fly) : false;
    this.pieces.forEach((one, i) => {
      one.visible = show;
      if (!show) return;
      const who = mouths[i], hand = v[0].addVectors(who.handAt[0], who.handAt[1]).multiplyScalar(0.5);
      hand.addScaledVector(v[4].set(Math.sin(who.root.rotation.y), 0, Math.cos(who.root.rotation.y)), 0.055); hand.y += 0.02;
      let size = 1;
      if (b?.broken !== undefined) {
        // Broken: the four quarters come apart in her wings, then each goes across to its own friend.
        const mid = v[1].addVectors(this.hen.handAt[0], this.hen.handAt[1]).multiplyScalar(0.5); mid.z += 0.08; mid.x += 0.04; mid.y += 0.08;
        const open = smooth((t - b.broken) / 0.4), a = i * HALF + 0.785;
        mid.x += Math.cos(a) * 0.12 * open; mid.y += Math.sin(a) * 0.085 * open;
        const at = i === 0 ? b.give[2] + 0.55 : b.give[i - 1], u = smooth((t - at) / 0.5);
        one.position.lerpVectors(mid, hand, u); one.position.y += [0, 0.16, 0.5, 0.56][i] * Math.sin(Math.PI * u); one.position.z += [0, 0.16, -0.5, -0.5][i] * Math.sin(Math.PI * u);
        size = 0.94;
      } else if (S.pieces.fly !== undefined) {
        const mid = v[1].addVectors(this.hen.handAt[0], this.hen.handAt[1]).multiplyScalar(0.5), u = smooth((t - S.pieces.fly - 0.1 * i) / 0.6);
        one.position.lerpVectors(mid, hand, i ? u : 1); one.position.y += [0, 0.12, 0.5, 0.56][i] * Math.sin(Math.PI * u); one.position.z += [0, 0.14, -0.5, -0.5][i] * Math.sin(Math.PI * u);
        size = 0.95 - 0.35 * smooth((t - S.pieces.fly - 1) / 2.4);
        const bye = S.hen.waves?.[0][0] ?? 99; if (t > bye - 0.3) size *= 1 - smooth((t - bye + 0.3) / 0.3);
      } else { const [a, z] = S.pieces.eaten; size = 0.94 * (1 - 0.45 * smooth((t - a) / (z - a))) * (1 - smooth((t - z) / 0.25)); if (size < 0.02) one.visible = false; }
      one.rotation.set(0.35, who.root.rotation.y - 0.24, 0);
      one.scale.setScalar(Math.max(0.01, size));
    });

    // The tools of the promise, then of the work.
    const T = S.tools, { sheaf, basket } = this.tools;
    sheaf.visible = basket.visible = false; this.patch.visible = this.patchShoots.visible = false;
    if (T?.at) {
      const k = T.at.map((x) => pop(t, x, 0.4));
      sheaf.visible = k[1] > 0.01; basket.visible = k[2] > 0.01;
      const d = this.dog.handAt[0]; sheaf.scale.setScalar(Math.max(0.01, 0.68 * k[1])); sheaf.rotation.set(0, 0, 0.18); sheaf.position.set(d.x + 0.05, d.y - 0.25 * k[1], d.z + 0.02);
      const q = this.duck.handAt[1]; basket.scale.setScalar(Math.max(0.01, 1.05 * k[2])); basket.rotation.set(0.12, 0, 0.05 * Math.sin(t * 4)); basket.position.set(q.x, q.y - 0.3 * k[2], q.z + 0.03);
    }
    if (T?.work !== undefined) {
      const k = 1 - smooth((t - T.work) / 0.35);
      sheaf.visible = k > 0.01; const d = this.dog.handAt[0]; sheaf.scale.setScalar(Math.max(0.01, 0.68 * k)); sheaf.rotation.set(0, 0, 0.18); sheaf.position.set(d.x + 0.05, d.y - 0.25, d.z + 0.02);
      const q = this.duck.handAt[1], b = 1 - smooth(t / 0.3); basket.visible = b > 0.01; basket.scale.setScalar(Math.max(0.01, 1.05 * b)); basket.position.set(q.x, q.y - 0.3, q.z + 0.03);
      const up = pop(t, 0.15, 0.4) * k;
      this.patch.visible = this.patchShoots.visible = up > 0.01; this.patch.scale.setScalar(Math.max(0.01, up));
      for (let i = 0; i < 5; i += 1) this.put(this.patchShoots, i, -0.13 + (i - 2) * 0.1, 0.055 - Math.abs(i - 2) * 0.01, 0.27 + (i % 2) * 0.03, Math.max(1e-4, up * (0.75 + 0.75 * smooth((t - 0.7 - i * 0.12) / 2))), undefined, undefined, 0, i * 1.3);
    }
    this.playCan(S, t);
    this.playSmell(S, t);
  },

  /** The watering can: the hen's in step 5, lifted by the cat in step 12, used by her in step 13. */
  playCan(S, t) {
    const c = S.can, T = S.tools;
    this.can.visible = false; this.stream.mesh.visible = false;
    if (c) {
      this.can.visible = true;
      this.can.position.set(...this.canAt.at); this.can.rotation.set(0, 0, this.canAt.tip); this.can.scale.setScalar(1.12 * Math.max(0.01, pop(t, -0.25, 0.4)));
      this.pourTo(onField(0.5, 0.12, 0.02), during(t, c.pour[0] + 0.15, c.pour[1], 0.12));
    } else if (T?.at) {
      const k = pop(t, T.at[0], 0.4), h = this.cat.handAt[0];
      this.can.visible = k > 0.01; this.can.scale.setScalar(Math.max(0.01, 0.95 * k)); this.can.rotation.set(0, 0, 0.08 * Math.sin(t * 4)); this.can.position.set(h.x - 0.02, h.y - 0.31 * k, h.z + 0.02);
    } else if (T?.work !== undefined && this.canCat > 0.01) {
      this.can.visible = true; this.can.scale.set(0.95, 0.95, 0.95); this.can.position.set(...this.canAt.at); this.can.rotation.set(0, Math.PI - 0.25, this.canAt.tip);
      this.pourTo([-0.15, 0.09, 0.27], during(t, 0.75, T.work - 0.15, 0.12));
    }
  },
  pourTo(to, much) {
    this.stream.mesh.visible = much > 0.02;
    if (!this.stream.mesh.visible) return;
    this.can.updateMatrix();
    const a = this.v[0].copy(this.spout).applyMatrix4(this.can.matrix), c = this.v[1].fromArray(to), b = this.v[2].set(lerp(a.x, c.x, 0.75), a.y + 0.01, lerp(a.z, c.z, 0.75));
    this.stream.set(a, b, c, 0.5 + 0.5 * much + 0.05 * Math.sin(stepSeconds() * 16));
  },
  /** Where the can is this moment; worked out before the wings that hold it. */
  canPlace(S, t) {
    const c = S.can, T = S.tools;
    this.canCat = 0;
    let at = [0, 0, 0], tip = 0, yaw = 0, size = 1;
    if (c) {
      const k = smooth((t - c.lift) / 0.35) * (1 - smooth((t - c.down) / 0.45));
      at = [lerp(-0.16, -0.54, k), lerp(0, 0.45, k), lerp(0.36, 0.4, k)];
      tip = 0.75 * smooth((t - c.pour[0]) / 0.25) * (1 - smooth((t - c.pour[1]) / 0.25)); size = 1.12;
    } else if (T?.work !== undefined) {
      this.canCat = smooth((t - 0.05) / 0.3) * (1 - smooth((t - T.work) / 0.3));
      at = [-0.42, 0.34, 0.24]; tip = 0.6 * smooth((t - 0.55) / 0.25) * (1 - smooth((t - T.work + 0.2) / 0.2)); yaw = Math.PI - 0.25; size = 0.95;
    }
    const g = this.v[0].copy(this.canGrip).multiplyScalar(size).applyEuler(this.e.set(0, yaw, tip)).add(this.v[1].fromArray(at));
    this.canAt = { at, tip, handle: g.toArray() };
  },

  playSmell(S, t) {
    const from = S.smell;
    this.waves.visible = from !== undefined && t > from && t < from + 6;
    if (!this.waves.visible) return;
    for (let i = 0; i < 12; i += 1) {
      const u = clamp01((t - from - i * 0.3) / 2.5);
      const to = [this.cat, this.dog, this.duck][i % 3].root.position, e = u * u * (3 - 2 * u) * 0.5 + u * 0.5;
      // Each grows out of the loaf and is gone when it reaches a nose.
      const size = (0.7 + 0.6 * smooth(u * 2)) * Math.min(smooth(u / 0.18), 1 - smooth((u - 0.75) / 0.25));
      this.put(this.waves, i, lerp(BOARD[0] + 0.05, to.x - 0.18, e), lerp(0.42, 0.76 + 0.08 * (i % 3), Math.min(1, e * 1.7)) + 0.04 * Math.sin(u * 9 + i), lerp(0.3, -0.38, smooth(u * 3.4)) + 0.2 * smooth((u - 0.7) / 0.3), Math.max(1e-4, size), undefined, undefined, 0, 0, 0.9 * (1 - smooth(u * 2.6)) - 0.35 * smooth((u - 0.7) / 0.3));
    }
  },

  playCorner(S, t, step) {
    // On the last step nobody is lazy any more: the cushion, the mat and the tub go away.
    const k = step === 13 ? 1 - smooth(t / 0.45) : 1;
    this.corner.visible = k > 0.01; this.corner.scale.set(1, Math.max(0.01, k), 1);
    const spin = S.duck.glow !== undefined && step !== 10 ? during(t, S.duck.glow + 1.0, S.duck.glow + 2.8, 0.4) : 0;
    this.ripples.forEach((r, i) => { const u = (t * (0.3 + 0.5 * spin) + i / 2) % 1; r.scale.setScalar(0.16 + 0.15 * u); r.material.opacity = (0.35 + 0.5 * spin) * Math.sin(Math.PI * u); });
  },

  highlightAnchor() { return { radius: 1, thickness: 0.02, opacity: 0 }; },
  remove() { this.el.removeObject3D('mesh'); },
});

/* ------------------------------------------------------------- the place -- */

AFRAME.registerComponent('henstand', {
  schema: {
    /** Half its width and half its depth, and how high its top is, in metres. */
    wide: { type: 'number', default: 2.45 },
    deep: { type: 'number', default: 0.8 },
    high: { type: 'number', default: 0.56 },
    top: { type: 'color', default: '#b7dc8c' },
    side: { type: 'color', default: '#8fc169' },
  },
  init() {
    const d = this.data;
    const profile = [[0, d.high], [0.93, d.high], [0.97, d.high - 0.008], [0.992, d.high - 0.03], [1, d.high - 0.07], [1.006, d.high * 0.45], [1.012, 0]].map(([r, y]) => new THREE.Vector2(r, y)).reverse();
    const shape = new THREE.LatheGeometry(profile, 64);
    const spot = shape.attributes.position, ink = new Float32Array(spot.count * 3), top = new THREE.Color(d.top), side = new THREE.Color(d.side), foot = new THREE.Color(mix(d.side, '#4f7a3a', 0.35)), c = new THREE.Color();
    for (let i = 0; i < spot.count; i += 1) { const y = spot.getY(i); if (y >= d.high - 0.009) c.copy(top); else c.copy(foot).lerp(side, clamp01(y / (d.high - 0.07))); ink.set([c.r, c.g, c.b], i * 3); }
    shape.setAttribute('color', new THREE.BufferAttribute(ink, 3));
    shape.scale(d.wide, 1, d.deep);
    shape.computeVertexNormals();
    const stand = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
    stand.userData.castShadow = false; stand.castShadow = false; stand.receiveShadow = true;
    this.el.setObject3D('mesh', stand);
  },
  highlightAnchor() { return { radius: this.data.wide, thickness: 0.02, opacity: 0 }; },
  remove() { this.el.removeObject3D('mesh'); },
});
