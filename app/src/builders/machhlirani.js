/**
 * मछली जल की रानी है as a little play in clear water
 * (tools/build/kavitamachhli.js). Nothing else is in the place.
 *
 *   machhlirani   the water seen from the side, as if through the glass of a
 *                 big tank (one blue, a bright line where its surface is, pale
 *                 sand, a few water plants, slow bubbles), the FISH QUEEN with
 *                 her crown, three tiny fish, a child kneeling on a little
 *                 jetty over the water, and the line of the poem written in
 *                 the air above
 *
 * Every line is ACTED at its word: she swims in at "मछली" and her crown shines
 * at "रानी"; she loops through glowing water at "पानी"; a finger touches her and
 * she darts behind the plant at "डर"; two cupped hands lift her out at "बाहर",
 * where she gasps, pale, and is put straight back in the next step. She is
 * never shown dead, nor with shut or crossed eyes.
 *
 * WHEN each word is said is given by the builder for each language (`times`):
 * the Hindi clips are the bare line, the others add its meaning.
 *
 * She looks along +z of her own group, her tail behind her; her fins are
 * sheets bent afresh each frame, so they are soft. The child's arms are
 * worked out from shoulder to hand, wherever the hand has to be.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (k, a, b) => (k < a ? a : k > b ? b : k);
const clamp01 = (k) => clamp(k, 0, 1);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
const mixAll = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, eased over `soft` seconds at each end. */
const during = (t, from, to, soft = 0.3) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
/** Up and down again, once, between two moments. */
const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)));

/** The language being heard: the folder of the clip the narrator is playing, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const once = (make) => { let made = null; return () => (made ??= make()); };
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };
function solid(parts, { shadow = false, material = flatMaterial() } = {}) {
  const mesh = quiet(new THREE.Mesh(mergeParts(parts), material));
  mesh.userData.castShadow = shadow;
  return mesh;
}
function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 4;
  return picture;
}
const ball = (r, x, y, z, color, turn = {}, shade = [0.88, 1.05], across = 16, up = 12) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const pill = (r, long, x, y, z, color, turn = {}, shade = [0.88, 1.04]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 4, 10), matrix: place(x, y, z, turn), color, shade });

/* ------------------------------------------------- where everything is -- */

/**
 * In metres from the child's feet; the eye is at 1.25. On the flat picture a
 * thing `d` away is 437/d pixels a metre and eye level is at y = 360.
 */
const TOP = 1.685; // the surface
const SAND = 0.05;
const NEAR = -1.9, FAR = -4.0; // the glass, and the back of the water
const WEED = [-1.86, SAND, -2.72];
/** The queen's places: x, y, z, and which way she looks (0 at us, 90 to the right). */
const PEEP = [-1.66, 0.9, -3.12, 46];
/** Out in front of the plant, all of her in the clear: where the first step leaves her and the second finds her. */
const CLEAR = [-0.7, 0.9, -2.5, 43];
const HOME = [0.02, 0.87, -2.3, 43];
/** Up near the surface, where a finger from the jetty can touch her. */
const TOUCH = [0.26, 1.24, -2.6, -42];
/** Half out of the water beside the jetty, where two hands can take her; and held up over it. */
const RISE = [0.34, 1.46, -2.42, -26];
const LIFT = [0.37, 2.31, -2.5, -42];
/** The child's arm from shoulder to wrist, straight. It never grows: who is to be touched comes within its reach. */
const ARM = 0.62;
/** From the wrist to the tip of the pointing finger. */
const FINGER = 0.27;
const DOCK = { x: 1.42, y: TOP + 0.12, z: -2.78 };
const VERSE = { x: -1.72, y: 2.98, z: -3.0, row: 0.5, tall: 0.25 };
/** How big the queen is drawn. */
const SIZE = 1.04;

/* ----------------------------------------------------------- pictures -- */

const softPicture = once(() => paint(256, 256, (ctx, s) => {
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
}));
const glintPicture = once(() => paint(128, 128, (ctx, s) => {
  ctx.fillStyle = '#fffbe0';
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU - Math.PI / 2, r = i % 2 ? 9 : 60;
    ctx.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
}));
const bubblePicture = once(() => paint(128, 128, (ctx, s) => {
  const m = s / 2;
  const g = ctx.createRadialGradient(m, m, m * 0.3, m, m, m * 0.92);
  g.addColorStop(0, 'rgba(255,255,255,0.12)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.3)');
  g.addColorStop(1, 'rgba(255,255,255,0.95)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(m, m, m * 0.92, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.ellipse(m * 0.64, m * 0.6, m * 0.2, m * 0.13, -0.7, 0, TAU); ctx.fill();
}));
/** Light in the water: pale at the top, the one blue below. */
const waterPicture = once(() => paint(8, 256, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#7fd3f3');
  g.addColorStop(0.3, '#44b2e6');
  g.addColorStop(1, '#2796d6');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}));
/**
 * Her skin, wrapped round her from nose (top of the picture) to tail: gold,
 * redder along the back, cream below, with rows of soft scales behind the face.
 * Across the picture is once round her: the back is at a quarter, the belly at three.
 */
const skinPicture = once(() => paint(1024, 512, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, w, 0);
  const stops = [[0, '#ff8410'], [0.13, '#fb6c0c'], [0.25, '#e84e08'], [0.37, '#fb6c0c'], [0.5, '#ff8410'], [0.62, '#ffa632'], [0.75, '#ffd98c'], [0.88, '#ffa632'], [1, '#ff8410']];
  stops.forEach(([k, c]) => g.addColorStop(k, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const rows = 11, across = 32, from = h * 0.42, step = (h * 0.56) / rows, wide = w / across;
  for (let r = rows - 1; r >= 0; r -= 1) {
    const y = from + r * step;
    for (let i = -1; i <= across; i += 1) {
      const x = (i + (r % 2) / 2 + 0.5) * wide;
      const belly = Math.abs(((x / w + 1) % 1) - 0.75) < 0.13;
      if (belly) continue;
      ctx.beginPath(); ctx.arc(x, y, wide * 0.52, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(190,50,0,0.5)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - 3, wide * 0.4, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,232,150,0.5)'; ctx.stroke();
    }
  }
  const face = ctx.createLinearGradient(0, 0, 0, h * 0.42);
  face.addColorStop(0, 'rgba(255,160,40,0.4)'); face.addColorStop(1, 'rgba(255,160,40,0)');
  ctx.fillStyle = face; ctx.fillRect(0, 0, w, h * 0.42);
}));
function sprite(picture, color = '#ffffff') {
  const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: picture, color, transparent: true, depthWrite: false, toneMapped: false, fog: false })));
  s.visible = false;
  return s;
}
function shine(s, x, y, z, size, strength) {
  s.visible = strength > 0.01 && size > 0.002;
  s.position.set(x, y, z); s.scale.set(size, size, 1);
  s.material.opacity = clamp01(strength);
}

/* ---------------------------------------------------------------- fins -- */

const HEART = 17;
/** Where the bubbles of the heart sit: evenly along its line. */
const heartSpots = once(() => {
  const line = Array.from({ length: 401 }, (_, i) => {
    const a = (i / 400) * TAU;
    return [16 * Math.sin(a) ** 3, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)];
  });
  const gone = [0];
  for (let i = 1; i < line.length; i += 1) gone.push(gone[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return Array.from({ length: HEART }, (_, k) => line[gone.findIndex((g) => g >= (gone[400] * k) / HEART)]);
});

const FIN_ROOT = new THREE.Color('#f25a08'), FIN_MID = new THREE.Color('#ff8a1c'), FIN_TIP = new THREE.Color('#ffcf73');
/**
 * A soft fin: a fan of rays from a root line. `a` and `b` are the two ends of
 * the root [back, up], `from` and `to` the angles of the first and the last
 * ray (0 straight back, 90 up), `long(k)` how long the ray `k` of the way is.
 */
function fin({ a, b, from, to, long, rays = 9, material, across = 27, out = 8, colors = [FIN_ROOT, FIN_MID, FIN_TIP] }) {
  const count = (across + 1) * (out + 1);
  const geometry = new THREE.BufferGeometry();
  const position = new Float32Array(count * 3), color = new Float32Array(count * 3), index = [];
  const c = new THREE.Color();
  for (let i = 0; i <= across; i += 1) {
    for (let j = 0; j <= out; j += 1) {
      const s = j / out, at = i * (out + 1) + j;
      c.copy(colors[0]).lerp(colors[1], smooth(s * 2)).lerp(colors[2], smooth((s - 0.45) * 1.9));
      const ray = 0.9 + 0.13 * Math.cos((i / across) * rays * TAU);
      color.set([c.r * ray, c.g * ray, c.b * ray], at * 3);
      if (i < across && j < out) { const d = at + out + 1; index.push(at, d, at + 1, at + 1, d, d + 1); }
    }
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geometry.setIndex(index);
  const mesh = quiet(new THREE.Mesh(geometry, material));
  mesh.frustumCulled = false;
  /** Bend it: `t` the clock, `sway` how far the tips go, `droop` 0 spread to 1 hanging, `fold` how closed the fan is. */
  mesh.bend = (t, sway, droop = 0, fold = 0) => {
    for (let i = 0; i <= across; i += 1) {
      const k = i / across, mid = (from + to) / 2;
      const angle = mix(mix(from, to, k), mid, fold) * DEG;
      const L = long(k) * (1 + 0.035 * Math.cos(k * rays * TAU));
      for (let j = 0; j <= out; j += 1) {
        const s = j / out, n = (i * (out + 1) + j) * 3;
        const back = mix(a[0], b[0], k) + Math.cos(angle) * L * s;
        let up = mix(a[1], b[1], k) + Math.sin(angle) * L * s;
        up -= droop * L * s * s * 0.75;
        position[n] = sway * s ** 1.4 * Math.sin(t - s * 2.4 + k * 1.6);
        position[n + 1] = up;
        position[n + 2] = -back;
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  mesh.bend(0, 0);
  return mesh;
}

/* ----------------------------------------------------------- the queen -- */

const RX = 0.4, RY = 0.43, RZ = 0.6;
/** A place on her skin: `round` degrees to her side from the nose, `up` degrees above; `proud` times her size. */
function onSkin(round, up, proud = 1) {
  const a = round * DEG, e = up * DEG;
  return [RX * Math.sin(a) * Math.cos(e) * proud, RY * Math.sin(e) * proud, RZ * Math.cos(a) * Math.cos(e) * proud];
}

function fishQueen() {
  const group = new THREE.Group(); // her place and heading
  group.rotation.order = 'YXZ';
  const body = new THREE.Group(); // wriggles, breathes
  body.scale.setScalar(SIZE);
  group.add(body);

  const skin = new THREE.MeshStandardMaterial({ map: skinPicture(), roughness: 0.42, metalness: 0 });
  const fins = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
  const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  const own = plain.clone(); // eyes and mouth: they keep their colours when she goes pale
  const gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.15, side: THREE.DoubleSide, emissive: '#ffb400', emissiveIntensity: 0.12 });

  // The body: a plump ball, drawn in towards the tail.
  const g = new THREE.SphereGeometry(1, 48, 32);
  g.rotateX(Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    let x = p.getX(i) * RX, y = p.getY(i) * RY, z = p.getZ(i) * RZ;
    if (z < 0) {
      const k = -z / RZ;
      x *= 1 - 0.38 * k ** 1.6; y *= 1 - 0.36 * k ** 1.6; z *= 1.2;
    }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  const trunk = quiet(new THREE.Mesh(g, skin));
  trunk.userData.castShadow = true;
  body.add(trunk);

  // The tail: two soft fans side by side, long at top and bottom.
  const tails = [-1, 1].map((s) => {
    const holder = new THREE.Group();
    holder.position.set(0, 0, -0.62);
    holder.userData.side = s;
    const f = fin({ a: [0, -0.07], b: [0, 0.07], from: -58, to: 58, long: (k) => 0.5 + 0.34 * Math.abs(2 * k - 1) ** 1.5, material: fins, rays: 11, across: 33 });
    f.userData.castShadow = s > 0;
    holder.add(f); holder.fin = f;
    body.add(holder);
    return holder;
  });
  const dorsal = fin({ a: [-0.02, 0.38], b: [0.46, 0.24], from: 98, to: 42, long: (k) => 0.3 * (1 - 0.45 * k) + 0.05 * Math.sin(k * Math.PI), material: fins, rays: 8 });
  body.add(dorsal);
  // The side fins, her hands: they fan, and one of them waves.
  const hands = [-1, 1].map((s) => {
    const holder = new THREE.Group();
    holder.position.set(s * RX * 0.93, -0.13, 0.06);
    holder.userData.side = s; holder.rotation.order = 'ZYX';
    const f = fin({ a: [0, -0.05], b: [0, 0.05], from: -42, to: 34, long: (k) => 0.36 * (0.72 + 0.4 * Math.sin(Math.PI * (0.15 + 0.7 * k))), material: fins, rays: 6, across: 20 });
    holder.add(f); holder.fin = f;
    body.add(holder);
    return holder;
  });
  const under = [-1, 1].map((s) => {
    const f = fin({ a: [0.02, -0.36], b: [0.16, -0.34], from: -78, to: -34, long: () => 0.24, material: fins, rays: 5, across: 15, out: 6 });
    const holder = new THREE.Group();
    holder.position.x = s * 0.1; holder.rotation.z = s * 0.25; holder.add(f); holder.fin = f;
    body.add(holder);
    return holder;
  });

  // The gills: a rounded cover on each cheek, hinged at its front, pink under it.
  const gills = [-1, 1].map((s) => {
    const [x, y, z] = onSkin(82, -3, 0.985);
    const holder = new THREE.Group();
    holder.position.set(s * x, y, z + 0.1);
    holder.rotation.y = s * 6 * DEG;
    const inside = solid([ball(0.135, s * 0.012, 0, -0.14, '#e2525c', { sx: 0.16, sy: 1.12 }, [1, 1])], { material: plain });
    const cover = new THREE.Group();
    cover.add(solid([ball(0.15, s * 0.016, 0, -0.13, '#f9700f', { sx: 0.2, sy: 1.15 }, [0.9, 1.1], 22, 14)], { material: plain }));
    holder.add(inside, cover); holder.cover = cover; holder.userData.side = s;
    body.add(holder);
    return holder;
  });

  // The face.
  const INK = '#3a1a0c';
  const face = new THREE.Group(); body.add(face);
  const eyes = [-1, 1].map((s) => {
    const [x, y, z] = onSkin(s * 27, 14, 0.93);
    const eye = new THREE.Group();
    eye.position.set(x, y, z);
    eye.rotation.set(-0.12, s * 0.34, 0);
    const white = solid([ball(0.135, 0, 0, 0, '#ffffff', { sz: 0.62 }, [0.97, 1], 22, 16)], { material: own });
    const dark = solid([
      ball(0.09, 0, 0, 0.052, '#6b3410', { sz: 0.5 }, [1, 1], 20, 14),
      ball(0.071, 0, 0, 0.066, '#170b06', { sz: 0.5 }, [1, 1], 18, 12),
      ball(0.026, 0.028, 0.034, 0.097, '#ffffff', { sz: 0.5 }, [1, 1], 10, 8),
      ball(0.012, -0.026, -0.03, 0.1, '#ffffff', { sz: 0.5 }, [1, 1], 8, 6),
    ], { material: own });
    eye.add(white, dark);
    const happy = solid([{ geometry: new THREE.TorusGeometry(0.088, 0.02, 8, 20, Math.PI), matrix: place(x * 1.06, y - 0.045, z + 0.075, { ry: s * 0.42, rx: -0.12 }), color: INK }], { material: own });
    const shut = solid([{ geometry: new THREE.TorusGeometry(0.1, 0.014, 6, 18, Math.PI * 0.7), matrix: place(x * 1.06, y + 0.06, z + 0.07, { ry: s * 0.42, rz: Math.PI * 1.15 }), color: INK }], { material: own });
    const brow = new THREE.Group();
    brow.position.set(x * 1.0, y + 0.165, z + 0.0);
    brow.add(solid([pill(0.014, 0.1, 0, 0, 0, '#b5430c', { rz: Math.PI / 2, ry: s * 0.4 }, [1, 1])], { material: own }));
    brow.userData.side = s;
    face.add(eye, happy, shut, brow);
    return { eye, dark, happy, shut, brow, s };
  });
  const [, my, mz] = onSkin(0, -17, 1);
  const smile = solid([{ geometry: new THREE.TorusGeometry(0.1, 0.017, 8, 22, Math.PI), matrix: place(0, my + 0.045, mz + 0.012, { rz: Math.PI, rx: 0.16 }), color: '#8a2410' }], { material: own });
  const laugh = solid([
    { geometry: new THREE.SphereGeometry(0.115, 22, 12, 0, TAU, Math.PI / 2, Math.PI / 2), matrix: place(0, my + 0.045, mz - 0.01, { sz: 0.4, rx: 0.1 }), color: '#7a1a14' },
    { geometry: new THREE.CircleGeometry(0.113, 22), matrix: place(0, my + 0.045, mz - 0.01, { rx: Math.PI / 2 + 0.1, sy: 0.4 }), color: '#7a1a14' },
    ball(0.062, 0, my - 0.03, mz + 0.0, '#ff8a90', { sy: 0.5, sz: 0.62 }, [1, 1]),
  ], { material: own });
  const gasp = new THREE.Group();
  gasp.position.set(0, my - 0.005, mz + 0.004);
  gasp.add(solid([
    { geometry: new THREE.TorusGeometry(0.06, 0.02, 10, 24), matrix: place(0, 0, 0), color: '#f2703c' },
    ball(0.058, 0, 0, -0.012, '#7a1a14', { sz: 0.3 }, [1, 1]),
  ], { material: own }));
  const cheeks = solid([-1, 1].map((s) => { const [x, y, z] = onSkin(s * 50, -13, 0.985); return ball(0.062, x, y, z, '#ff7f73', { sz: 0.3, ry: s * 0.85 }, [1, 1]); }), { material: own });
  face.add(smile, laugh, gasp, cheeks);

  // The crown: a gold band, five points with a pearl on each, three jewels.
  const crown = new THREE.Group();
  crown.position.set(0, 0.395, 0.14); crown.rotation.x = 0.16;
  const R = 0.165, parts = [
    { geometry: new THREE.CylinderGeometry(R * 1.04, R * 0.96, 0.075, 30, 1, true), matrix: place(0, 0.03, 0), color: '#ffc81e', shade: [0.86, 1.05] },
    { geometry: new THREE.TorusGeometry(R * 0.97, 0.014, 8, 30), matrix: place(0, -0.004, 0, { rx: Math.PI / 2 }), color: '#f2a90c' },
  ];
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU + Math.PI / 2;
    const x = Math.cos(a) * R * 1.05, z = Math.sin(a) * R * 1.05;
    parts.push({ geometry: new THREE.ConeGeometry(0.066, 0.14, 4), matrix: place(x, 0.125, z, { ry: -a + Math.PI / 4, sx: 0.95, sz: 0.95 }), color: '#ffd23a', shade: [0.88, 1.06] });
    parts.push(ball(0.024, x * 1.04, 0.202, z * 1.04, '#fff6dc', {}, [0.95, 1.02], 10, 8));
    parts.push(ball(0.02, Math.cos(a) * R * 1.03, 0.035, Math.sin(a) * R * 1.03, ['#e8336d', '#3b7fe0', '#2fae66'][i % 3], {}, [1, 1.05], 10, 8));
  }
  crown.add(solid(parts, { material: gold }));
  body.add(crown);

  const q = { group, body, tails, dorsal, hands, under, gills, eyes, smile, laugh, gasp, cheeks, crown, gold, paints: [skin, fins, plain] };
  const DULL = new THREE.Color('#bfa598'), WHITE = new THREE.Color('#ffffff');
  /** Her colour: 0 bright gold, 1 faded: a dull orange, still solid and darker than the cream air behind her. */
  q.pale = (k) => {
    for (const m of q.paints) {
      m.color.copy(WHITE).lerp(DULL, k);
      m.emissive.set('#a58a78'); m.emissiveIntensity = 0.3 * k;
    }
  };
  /** Which face: eyes 'open', 'happy' or 'shut' (a blink), mouth 'smile', 'laugh' or 'gasp'. */
  q.look = (eyesAre, mouth, { wide = 0, side = 0, up = 0, worry = 0, gape = 1 } = {}) => {
    for (const e of eyes) {
      e.eye.visible = eyesAre === 'open'; e.happy.visible = eyesAre === 'happy'; e.shut.visible = eyesAre === 'shut';
      e.eye.scale.setScalar(1 + 0.24 * wide);
      e.dark.scale.set(1 - 0.24 * wide, 1 - 0.24 * wide, 1);
      e.dark.position.set(side * 0.034, up * 0.036, 0.004);
      e.brow.visible = worry > 0.03;
      e.brow.rotation.z = -e.s * 0.42 * worry;
      e.brow.position.y = onSkin(29, 14, 0.93)[1] + 0.165 + 0.035 * wide;
    }
    smile.visible = mouth === 'smile'; laugh.visible = mouth === 'laugh'; gasp.visible = mouth === 'gasp';
    gasp.scale.set(gape, gape, 1);
  };
  return q;
}

/* ---------------------------------------------------------- tiny fish -- */

function tinyFish(color, fins) {
  const group = new THREE.Group(); group.rotation.order = 'YXZ';
  group.add(solid([
    ball(0.1, 0, 0, 0, color, { sx: 0.7, sy: 0.85, sz: 1.25 }, [0.85, 1.12], 20, 14),
    { geometry: new THREE.ConeGeometry(0.05, 0.1, 3), matrix: place(0, 0.09, -0.02, { rx: -0.7, sx: 0.3 }), color: fins },
    ...[-1, 1].flatMap((s) => [
      ball(0.032, s * 0.046, 0.022, 0.075, '#ffffff', {}, [1, 1], 12, 10),
      ball(0.019, s * 0.055, 0.024, 0.098, '#1c1009', {}, [1, 1], 10, 8),
      { geometry: new THREE.ConeGeometry(0.035, 0.08, 3), matrix: place(s * 0.082, -0.02, -0.01, { rz: s * 1.9, rx: -0.4, sz: 0.4 }), color: fins },
    ]),
    { geometry: new THREE.TorusGeometry(0.024, 0.0055, 6, 12, Math.PI), matrix: place(0, -0.02, 0.118, { rz: Math.PI, rx: 0.2 }), color: '#6a1a24' },
  ]));
  const tail = new THREE.Group(); tail.position.z = -0.11;
  tail.add(solid([-1, 1].map((s) => ball(0.06, 0, s * 0.042, -0.05, fins, { sx: 0.16, sy: 0.62, sz: 1.1, rx: s * 0.7 }, [0.9, 1.1], 12, 8))));
  group.add(tail);
  return { group, tail };
}

/* ----------------------------------------------------------- the child -- */

const SKIN = '#c98a5a', HAIR = '#2b1812', DRESS = '#e8437e', TRIM = '#ffd34d', DARK = '#3a2013';

function childFace(r, head) {
  const f = {}, wide = r * 0.38, y = -r * 0.06, z = r * 0.88;
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => ball(r * 0.205, s * wide, y, z - r * 0.09, '#ffffff', { sz: 0.55 }, [1, 1]))));
  f.middles = solid([-1, 1].flatMap((s) => [
    ball(r * 0.132, s * wide * 0.96, y, z + r * 0.012, '#22140e', { sz: 0.55 }, [1, 1], 14, 10),
    ball(r * 0.044, s * wide * 0.96 + r * 0.045, y + r * 0.05, z + r * 0.078, '#ffffff', {}, [1, 1], 8, 6),
  ]));
  f.open.add(f.middles);
  f.happy = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(r * 0.13, r * 0.034, 6, 16, Math.PI), matrix: place(s * wide, y - r * 0.05, z + r * 0.035), color: DARK })));
  f.shut = solid([-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(r * 0.27, r * 0.045, r * 0.03), matrix: place(s * wide, y - r * 0.02, z + r * 0.035), color: DARK })));
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }]);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ]);
  f.oh = solid([{ geometry: new THREE.CircleGeometry(r * 0.1, 18), matrix: place(0, y - r * 0.42, z + r * 0.02, { sy: 1.15 }), color: '#6a1814' }]);
  f.sorry = solid([{ geometry: new THREE.TorusGeometry(r * 0.15, r * 0.032, 6, 18, Math.PI), matrix: place(0, y - r * 0.52, z + r * 0.0, { sy: 0.7 }), color: '#8a2a1c' }]);
  f.brows = [-1, 1].map((s) => {
    const b = new THREE.Group(); b.position.set(s * wide, y + r * 0.3, z - r * 0.02);
    b.add(solid([pill(r * 0.024, r * 0.17, 0, 0, 0, DARK, { rz: Math.PI / 2 }, [1, 1])])); b.userData.s = s;
    return b;
  });
  f.always = solid([...[-1, 1].map((s) => ball(r * 0.12, s * wide * 1.7, y - r * 0.27, z - r * 0.17, '#f0877a', { sz: 0.4 }, [1, 1])), ball(r * 0.052, 0, y - r * 0.14, z + r * 0.05, '#b97a4c', { sy: 0.8 }, [1, 1])]);
  head.add(f.open, f.happy, f.shut, f.smile, f.laugh, f.oh, f.sorry, ...f.brows, f.always);
  return f;
}

const DOWN = new THREE.Vector3(0, -1, 0);
const A = new THREE.Vector3(), B = new THREE.Vector3(), E = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3();
/** Lay `mesh` (one metre long, hanging down from its place) from `a` to `b`. */
function stretch(mesh, a, b) {
  D.copy(b).sub(a);
  const long = D.length();
  mesh.position.copy(a);
  mesh.quaternion.setFromUnitVectors(DOWN, D.divideScalar(Math.max(1e-5, long)));
  mesh.scale.set(1, long, 1);
}

/** The child, kneeling, sat back on the heels; the group's place is the plank under the knees. */
function child() {
  const group = new THREE.Group(), lean = new THREE.Group(), body = new THREE.Group();
  group.add(lean); lean.add(body);
  const R = 0.25, T = 0.46, HIP = 0.14;
  group.add(solid([
    // the frock, spread over the knees, and the two knees peeping out of it
    { geometry: new THREE.CylinderGeometry(0.17, 0.34, 0.26, 28), matrix: place(0, 0.13, 0.03), color: DRESS, shade: [0.8, 1.02] },
    { geometry: new THREE.TorusGeometry(0.335, 0.018, 8, 30), matrix: place(0, 0.02, 0.03, { rx: Math.PI / 2 }), color: TRIM },
    ...[-1, 1].map((s) => ball(0.075, s * 0.13, 0.06, 0.33, SKIN, { sz: 1.2 })),
  ], { shadow: true }));
  lean.position.y = HIP;
  body.add(solid([
    { geometry: new THREE.CylinderGeometry(0.135, 0.185, T, 24), matrix: place(0, T / 2, 0), color: DRESS, shade: [0.88, 1.04] },
    ball(0.137, 0, T, 0, DRESS, { sy: 0.45 }),
    { geometry: new THREE.TorusGeometry(0.168, 0.018, 8, 26), matrix: place(0, 0.16, 0, { rx: Math.PI / 2 }), color: TRIM },
    ...[-1, 1].map((s) => ball(0.085, s * 0.155, T - 0.05, 0, DRESS, { sy: 0.85 })),
    pill(0.06, 0.05, 0, T + 0.05, 0, SKIN),
  ], { shadow: true }));
  const head = new THREE.Group(); head.position.y = T + 0.05; body.add(head);
  const skull = new THREE.Group(); skull.position.y = R * 0.92; head.add(skull);
  skull.add(solid([
    ball(R, 0, 0, 0, SKIN, { sy: 0.96, sz: 0.95 }, [0.88, 1.05], 32, 22),
    ...[-1, 1].map((s) => ball(R * 0.2, s * R * 0.98, -R * 0.08, 0, SKIN, { sx: 0.6 })),
    { geometry: new THREE.SphereGeometry(R * 1.04, 30, 14, 0, TAU, 0, Math.PI * 0.53), matrix: place(0, 0, -R * 0.02, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: HAIR, shade: [0.9, 1.5] },
    ...[-1, 1].flatMap((s) => [
      ball(R * 0.38, s * R * 0.42, R * 0.575, R * 0.585, HAIR, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5]),
      ball(R * 0.36, s * R * 0.92, R * 0.68, -R * 0.2, HAIR, {}, [0.88, 1.5]), // a puff of hair on each side
      { geometry: new THREE.TorusGeometry(R * 0.2, R * 0.065, 8, 18), matrix: place(s * R * 0.72, R * 0.55, -R * 0.13, { ry: s * 0.95, rx: -0.5 }), color: TRIM },
    ]),
  ], { shadow: true }));
  const face = childFace(R, skull);

  const root = new THREE.Group(); // arms and hands, in the room
  const limb = (r, color) => {
    const m = solid([{ geometry: new THREE.CylinderGeometry(r * 1.05, r * 0.95, 1, 14, 1, true), matrix: place(0, -0.5, 0), color, shade: [0.94, 1.03] }], { shadow: true });
    return m;
  };
  const arms = [-1, 1].map((s) => {
    const arm = { s, upper: limb(0.055, SKIN), lower: limb(0.052, SKIN), elbow: solid([ball(0.057, 0, 0, 0, SKIN)]), hand: new THREE.Group() };
    // Three hands: open for a wave, one finger out, cupped.
    const fingers = (list) => list.map(([x, y, z, rx, rz, long, r = 0.022]) => pill(r, long, x, y, z, SKIN, { rx, rz }, [0.95, 1.05]));
    arm.open = solid([ball(0.068, 0, -0.045, 0, SKIN, { sz: 0.55, sy: 1.05 }), ...fingers([[-0.045, -0.125, 0, 0, -0.25, 0.05], [-0.016, -0.14, 0, 0, -0.08, 0.06], [0.016, -0.14, 0, 0, 0.08, 0.06], [0.045, -0.125, 0, 0, 0.25, 0.05], [-s * 0.082, -0.05, 0, 0, -s * 0.95, 0.04]])]);
    arm.point = solid([ball(0.066, 0, -0.045, 0, SKIN, { sz: 0.85 }), ...fingers([[0, -0.15, 0.01, 0, 0, 0.1, 0.024], [-0.035, -0.095, 0.03, 0.5, 0, 0.015], [0.035, -0.095, 0.03, 0.5, 0, 0.015], [-s * 0.06, -0.06, 0.03, 0, -s * 0.5, 0.03]])]);
    arm.hand.add(arm.open, arm.point);
    // A cupped hand lies level, whatever the arm does: a shallow bowl, its fingers curling up in front.
    arm.cup = solid([
      { geometry: new THREE.SphereGeometry(0.15, 22, 10, 0, TAU, Math.PI * 0.5, Math.PI * 0.5), matrix: place(0, 0.06, 0, { sy: 0.62, sz: 0.8 }), color: SKIN, shade: [0.86, 1.04] },
      ...[-0.1, -0.035, 0.03, 0.095].map((x) => pill(0.028, 0.075, x, 0.03, 0.112, SKIN, { rx: 0.35 }, [0.95, 1.05])),
    ]);
    root.add(arm.upper, arm.lower, arm.elbow, arm.hand, arm.cup);
    return arm;
  });
  return { group, lean, body, head, face, arms, root, T, R };
}

/* ---------------------------------------------------------- the writing -- */

let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('MachhliHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch(() => {}));
const INKY = '#23406b';
/** The lines, in two short rows each; the key word in its own colour. */
const LINES = {
  one: [[['मछली', '#e8590c'], [' जल की', INKY]], [['रानी है,', INKY]]],
  two: [[['जीवन उसका', INKY]], [['पानी', '#0b86c9'], [' है।', INKY]]],
  three: [[['हाथ लगाओ', INKY]], [['डर', '#c2255c'], [' जाएगी,', INKY]]],
  four: [[['बाहर', '#c2255c'], [' निकालो', INKY]], [['मर जाएगी।', INKY]]],
  home: [[['पानी', '#0b86c9'], [' ही उसका', INKY]], [['घर है।', INKY]]],
  bye: [[['टाटा,', INKY]], [['मछली', '#e8590c'], [' रानी!', INKY]]],
};
/** Two rows of Hindi, set by the browser's own shaper so every vowel sign sits right. */
function writing(rows, tall) {
  const S = 150, PAD = 60, ROW = S * 1.5;
  const canvas = document.createElement('canvas');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  mesh.visible = false;
  loadHindi().then(() => {
    const ctx = canvas.getContext('2d'), font = `${S}px "MachhliHindi", sans-serif`;
    ctx.font = font;
    const widths = rows.map((bits) => bits.map(([text]) => ctx.measureText(text).width));
    const wides = widths.map((w) => w.reduce((a, b) => a + b, 0));
    canvas.width = Math.ceil(Math.max(...wides) + PAD * 2);
    canvas.height = Math.ceil(S * 0.7 + ROW * rows.length + S * 0.25);
    ctx.font = font; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.textBaseline = 'alphabetic';
    rows.forEach((bits, r) => {
      let x = (canvas.width - wides[r]) / 2;
      const y = S * 1.3 + r * ROW;
      bits.forEach(([text, color], i) => {
        ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = S * 0.055;
        ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
        x += widths[r][i];
      });
    });
    map.needsUpdate = true;
    const metre = tall / (S * 0.62);
    mesh.userData.wide = canvas.width * metre; mesh.userData.high = canvas.height * metre;
    mesh.userData.ready = true;
  });
  return mesh;
}

/* ------------------------------------------------------------ the play -- */

/**
 * Along a path: `keys` are [second, x, y, z, yaw, pitch, roll, stop], and it
 * passes through them smoothly; at one with `stop` it comes to rest.
 */
function along(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0].slice(1, 7).map((v) => v ?? 0);
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1, 7).map((v) => v ?? 0);
  let i = 0;
  while (t > keys[i + 1][0]) i += 1;
  const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = (t - a[0]) / h;
  const slope = (j, c) => {
    const k = keys[j];
    if (j === 0 || j === n - 1 || k[7]) return 0;
    return ((keys[j + 1][c] ?? 0) - (keys[j - 1][c] ?? 0)) / (keys[j + 1][0] - keys[j - 1][0]);
  };
  const out = [];
  for (let c = 1; c <= 6; c += 1) {
    const p = a[c] ?? 0, q = b[c] ?? 0, m = slope(i, c) * h, l = slope(i + 1, c) * h;
    out.push((2 * u ** 3 - 3 * u * u + 1) * p + (u ** 3 - 2 * u * u + u) * m + (-2 * u ** 3 + 3 * u * u) * q + (u ** 3 - u * u) * l);
  }
  return out;
}
const STOP = true;

AFRAME.registerComponent('machhlirani', {
  schema: {
    /** What each step plays, in order. */
    acts: { type: 'string', default: '' },
    /** When the words are said: { act: { language: [seconds…] } }. */
    times: { type: 'string', default: '{}' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.times = JSON.parse(this.data.times);
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);

    /* The water. */
    const sea = new THREE.Group(); this.sea = sea; root.add(sea);
    const plainPaint = (o) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, ...o });
    // Its back reaches up behind the surface as far as the bright line in front, as seen from the child's eye.
    const top = 1.25 + ((TOP - 1.25) * FAR) / NEAR;
    const back = quiet(new THREE.Mesh(new THREE.PlaneGeometry(60, top + 1), plainPaint({ map: waterPicture() })));
    back.position.set(0, (top - 1) / 2, FAR);
    // The surface from below, and its bright edge.
    const lid = quiet(new THREE.Mesh(new THREE.PlaneGeometry(60, NEAR - FAR), plainPaint({ color: '#d8f5ff', transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide })));
    lid.rotation.x = Math.PI / 2; lid.position.set(0, TOP, (NEAR + FAR) / 2); lid.renderOrder = 3;
    const line = quiet(new THREE.Mesh(new THREE.BoxGeometry(60, 0.022, 0.02), plainPaint({ color: '#f2fcff' })));
    line.position.set(0, TOP, NEAR);
    const sand = solid([
      { geometry: new THREE.PlaneGeometry(60, NEAR - FAR), matrix: place(0, SAND, (NEAR + FAR) / 2, { rx: -Math.PI / 2 }), color: '#ffe0a0' },
      { geometry: new THREE.PlaneGeometry(60, 0.5), matrix: place(0, SAND - 0.25, NEAR), color: '#f0cc8a' },
      // a few low swells, so that it is sand
      ...[[-0.9, -3.5, 1.5], [1.5, -3.6, 1.8], [-3.6, -3.4, 1.6], [4.2, -3.5, 1.7]].map(([x, z, s]) => ball(1, x, SAND - 0.03, z, '#ffebbd', { sx: s * 0.6, sy: 0.1, sz: 0.34 }, [0.94, 1.02], 24, 10)),
    ]);
    sand.userData.receiveShadow = true;
    sea.add(back, sand, line, lid);

    // Water plants: broad soft leaves from one root, each swaying from its foot.
    this.leaves = [];
    const leaf = (long, wide, color) => {
      const g = new THREE.PlaneGeometry(1, 1, 4, 14), p = g.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        const u = p.getX(i) * 2, v = p.getY(i) + 0.5;
        const w = wide * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.62))) * (v > 0.75 ? Math.sqrt(Math.max(0, 1 - ((v - 0.75) / 0.25) ** 2)) : 1);
        p.setXYZ(i, u * w + 0.05 * Math.sin(v * 5), v * long, 0.05 * (1 - u * u) + 0.16 * v * v);
      }
      g.computeVertexNormals();
      return solid([{ geometry: g, color, shade: [0.68, 1.12] }], { shadow: true });
    };
    const plant = (x, z, s, list) => list.forEach(([dx, dz, turn, tilt, long, wide, color], i) => {
      const holder = new THREE.Group();
      holder.position.set(x + dx * s, SAND - 0.02, z + dz * s);
      holder.rotation.y = turn; holder.add(leaf(long * s, wide * s, color));
      holder.userData.tilt = tilt; holder.userData.beat = i * 1.3 + x;
      sea.add(holder); this.leaves.push(holder);
    });
    const G = ['#2fa866', '#3fbf72', '#249058', '#58cf82'];
    plant(WEED[0], WEED[2], 1, [
      [-0.2, -0.05, 0.25, 0.2, 1.3, 0.12, G[2]], [0.12, -0.06, -0.15, -0.1, 1.42, 0.13, G[0]], [-0.05, 0.0, 0.1, 0.05, 1.25, 0.125, G[1]],
      [-0.26, 0.04, 0.3, 0.32, 0.9, 0.1, G[3]], [0.2, 0.04, -0.3, -0.26, 0.86, 0.1, G[3]], [0.03, 0.08, 0, -0.04, 0.72, 0.1, G[1]],
    ]);
    plant(2.35, -3.3, 0.85, [[-0.12, 0, 0.2, 0.18, 1.2, 0.11, G[0]], [0.1, -0.03, -0.2, -0.12, 1.4, 0.12, G[2]], [0, 0.05, 0, 0.02, 0.85, 0.1, G[3]]]);
    plant(-3.5, -3.4, 0.8, [[-0.12, 0, 0.2, 0.18, 1.25, 0.11, G[0]], [0.1, -0.03, -0.2, -0.12, 1.1, 0.12, G[1]], [0, 0.05, 0, 0.02, 0.8, 0.1, G[3]]]);

    // The jetty: three planks on two posts.
    const [jx, jy, jz] = [DOCK.x + 0.12, DOCK.y, DOCK.z];
    const jetty = solid([
      ...[-0.27, 0, 0.27].map((z, i) => ({ geometry: new THREE.BoxGeometry(1.12, 0.06, 0.25), matrix: place(jx, jy - 0.03, jz + z), color: ['#c98d52', '#d39a5e', '#dba668'][i] })),
      ...[-0.42, 0.42].map((x) => ({ geometry: new THREE.CylinderGeometry(0.05, 0.055, TOP - SAND, 14), matrix: place(jx + x, (TOP + SAND) / 2, jz - 0.12), color: '#b07a45', shade: [0.8, 1] })),
      ...[-0.42, 0.42].map((x) => ({ geometry: new THREE.BoxGeometry(0.09, 0.07, 0.8), matrix: place(jx + x, jy - 0.09, jz), color: '#b07a45' })),
    ]);
    sea.add(jetty);

    /* The players. */
    this.queen = fishQueen(); root.add(this.queen.group);
    this.minis = [tinyFish('#ff6f91', '#ffb3c4'), tinyFish('#27c9a4', '#9df0d8'), tinyFish('#9b6bf2', '#cdb4ff')];
    this.minis.forEach((m) => root.add(m.group));
    this.kid = child(); root.add(this.kid.group, this.kid.root);
    this.kid.group.position.set(DOCK.x, DOCK.y, DOCK.z + 0.02);

    /* Light, bubbles, drops, the heart of bubbles. */
    this.glow = sprite(softPicture(), '#d9fbff'); this.glow.renderOrder = -2;
    this.crownLight = sprite(softPicture(), '#ffe66a');
    this.glints = [0, 1, 2, 3, 4].map(() => sprite(glintPicture()));
    this.bubbles = Array.from({ length: 11 }, () => sprite(bubblePicture()));
    this.breath = Array.from({ length: 14 }, () => sprite(bubblePicture()));
    this.heart = Array.from({ length: HEART }, () => sprite(bubblePicture(), '#ffb3d0'));
    this.drops = Array.from({ length: 9 }, () => { const s = sprite(softPicture(), '#bfeeff'); return s; });
    root.add(this.glow, this.crownLight, ...this.glints, ...this.bubbles, ...this.breath, ...this.heart, ...this.drops);

    this.words = {};
    for (const [key, rows] of Object.entries(LINES)) {
      const w = writing(rows, VERSE.tall);
      w.position.set(VERSE.x, VERSE.y - VERSE.row / 2 + 0.05, VERSE.z);
      root.add(w); this.words[key] = w;
    }
  },

  /** Show one written line from `since` to `until`. */
  write(key, t, since, until = Infinity) {
    const w = this.words[key];
    if (!w?.userData.ready || t < since || t > until) return;
    const u = clamp01((t - since) / 0.3), pop = (0.75 + 0.25 * smooth(u)) * (1 + 0.08 * Math.sin(Math.PI * u));
    w.visible = true;
    w.scale.set(w.userData.wide * pop, w.userData.high * pop, 1);
    w.material.opacity = Math.min(1, u * 2, clamp01((until - t) / 0.12));
  },

  tick() {
    if (!showing(this.el)) return;
    this.sea.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    const act = this.acts[Math.max(0, stepNumber() - 1)] ?? 'hello';
    const t = stepSeconds(), T = lessonSeconds();
    const said = this.times[act]?.[spoken()] ?? this.times[act]?.en ?? [];
    const { queen, kid, minis } = this;

    for (const w of Object.values(this.words)) w.visible = false;
    for (const s of [this.glow, this.crownLight, ...this.glints, ...this.breath, ...this.heart, ...this.drops]) s.visible = false;

    /* What everybody is doing; each act changes what it needs. */
    const F = {
      at: [...HOME, 0, 0], speed: 0.35, pale: 0, droop: 0, wave: 0, eyes: 'open', mouth: 'smile', wide: 0, side: 0, up: 0, worry: 0, gape: 1,
      shine: 0, glow: 0, gill: 0.25 + 0.25 * Math.sin(T * 2.2), breath: 0,
    };
    const C = {
      lean: 0, bow: 0, turn: -30, headTurn: 0, headTip: 0, eyes: 'open', mouth: 'smile', worry: 0,
      // Hands at rest on the knees.
      left: [DOCK.x - 0.2, DOCK.y + 0.24, DOCK.z + 0.3], right: [DOCK.x + 0.1, DOCK.y + 0.24, DOCK.z + 0.36],
      leftIs: 'open', rightIs: 'open', behind: 0,
      slide: 0, tip: 0, // how far she has shuffled to the edge; 1: it is the fingertip that goes to `left`
    };
    // The tiny fish keep to three places of their own, idling.
    const M = [[1.34, 0.52, -2.55, -50], [-0.95, 1.42, -3.5, 50], [1.4, 1.12, -2.62, -60]].map(([x, y, z, yaw], i) => ({
      at: [x + 0.07 * Math.sin(T * 0.7 + i * 2), y + 0.05 * Math.sin(T * 1.1 + i * 1.7), z, yaw + 12 * Math.sin(T * 0.5 + i), 0], speed: 0.4,
    }));

    const [HX, HY, HZ] = [DOCK.x - 0.54, DOCK.y + 0.8, DOCK.z + 0.32];
    const waving = (k) => {
      if (k <= 0) return;
      C.left = mixAll(C.left, [HX + 0.1 * Math.sin(T * 8), HY + 0.02 * Math.cos(T * 16), HZ], smooth(k));
    };
    const handsBehind = (k) => {
      C.left = mixAll(C.left, [DOCK.x - 0.12, DOCK.y + 0.3, DOCK.z - 0.24], k);
      C.right = mixAll(C.right, [DOCK.x + 0.12, DOCK.y + 0.3, DOCK.z - 0.24], k);
    };

    /* ------ the acts of the lines, each on the seconds its words are said */

    /** She swims in from the plant to the front; at `rani` her crown shines and the tiny fish bow. */
    const swimsIn = (machhli, rani, start = PEEP) => {
      const there = Math.max(rani + 0.15, machhli + 0.8);
      F.at = along([
        [machhli - 0.05, ...start, 0, 0, STOP], ...(start === PEEP ? [[mix(machhli, there, 0.3), -1.25, 0.94, -2.95, 80, -3, 6]] : []),
        [mix(machhli, there, 0.72), -0.4, 0.9, -2.42, 66, 2, 4], [there, ...HOME, 0, 0, STOP],
      ], t);
      F.speed = 0.35 + 1.1 * during(t, machhli, there, 0.2);
      F.mouth = t > machhli ? 'laugh' : 'smile';
      F.shine = during(t, rani - 0.05, rani + 5.2, 0.25);
      if (t > rani) { F.at[1] += 0.03 * Math.sin((t - rani) * 2); F.wave = 0.35 * bell(t, rani, rani + 2.4); }
      const bow = during(t, rani + 0.1, rani + 2.6, 0.3) + during(t, rani + 3.4, rani + 5, 0.3);
      M.forEach((m, i) => {
        const place = [[1.3, 0.5, -2.42, -62], [-0.98, 1.2, -2.6, 60], [1.36, 1.06, -2.55, -66]][i];
        const late = i === 1 && start === CLEAR ? 0.5 : 0; // once her tail has gone by
        m.at = mixAll(m.at, [...place, 0], ramp(t, machhli + late, rani + 0.1 + late));
        m.at[4] = 42 * bow; m.at[1] -= 0.05 * bow;
      });
      if (t > rani) { C.eyes = 'happy'; C.mouth = 'laugh'; }
    };
    /** The green one keeps to the left, past the plant, not behind the queen's crown, when she is at CLEAR. */
    const aside = (k) => { M[1].at[0] -= 2.1 * k; M[1].at[1] += 0.04 * k; };
    /** Round through the water, starting and ending at the front. `from` to `to` seconds, `times` rounds. */
    const loops = (from, to, times = 1, start = HOME) => {
      const long = to - from, ease = Math.min(0.3, long * 0.15);
      if (t <= from - 0.001) return false;
      const u = clamp01((t - from) / long), a = u * TAU * times;
      const go = Math.min(1, (t - from) / ease), stay = 1 - ramp(t, to - ease * 1.6, to);
      const rx = 0.86, rz = 0.24, k = Math.min(smooth(go), stay);
      // A lying figure of eight: at both ends she turns towards us, so we never see only her back.
      const yaw = Math.atan2(rx * Math.cos(a), 2 * rz * -Math.cos(2 * a)) / DEG;
      F.at = [
        start[0] - 0.08 * k + rx * Math.sin(a), start[1] + (0.1 + 0.15 * Math.sin(a * 2)) * k, start[2] - (0.5 + rz * Math.sin(2 * a)) * k,
        mix(start[3], yaw, k), -5 * Math.cos(a * 2) * k, -14 * Math.cos(a) * k,
      ];
      F.speed = 0.35 + 1.2 * k;
      if (u < 1) { F.eyes = 'happy'; F.mouth = 'laugh'; }
      return true;
    };
    const inWater = (paani, to, much = 1) => {
      F.glow = Math.max(F.glow, during(t, paani - 0.1, to, 0.4) * much);
      F.breath = Math.max(F.breath, during(t, paani, to, 0.3));
      const beat = during(t, paani, to, 0.3);
      F.gill = mix(F.gill, 0.5 + 0.5 * Math.sin(T * 5.5), beat);
    };
    /** A finger comes down and touches her side at `touch`; at `dar` she is off behind the plant and peeps out. */
    const touched = (haath, touch, dar, hide = 0.55, until = dar + 1.2) => { // all is still again at `until`
      const near = ramp(t, haath - 0.1, touch - 0.1);
      F.at = mixAll([...HOME, 0, 0], [...TOUCH, 0, 0], near);
      const finger = [TOUCH[0] + 0.25, TOUCH[1] + 0.27, TOUCH[2] + 0.25]; // the place on her side
      const over = [0.7, TOP + 0.3, -2.5];
      const down = ramp(t, haath - 0.1, touch), up = ramp(t, until - Math.min(0.85, (until - dar) * 0.8), until);
      C.left = down < 1 ? mixAll(mixAll(C.left, over, clamp01(down * 2.2)), finger, clamp01(down * 2 - 1)) : mixAll(finger, C.left, up);
      C.leftIs = down > 0.05 && up < 0.75 ? 'point' : 'open';
      const bend = Math.min(ramp(t, haath - 0.2, touch), 1 - up);
      C.lean = 40 * bend; C.turn = -34; C.slide = bend; C.tip = Math.min(ramp(down, 0.4, 1), 1 - up);
      C.mouth = t < dar ? 'smile' : 'oh'; C.worry = 0.7 * ramp(t, dar, dar + 0.3);
      this.splash(t, [haath + 0.55 * (touch - haath)], [0.62, TOP, -2.45]);
      if (t > touch) { F.side = 0.8; F.up = 0.7; F.mouth = 'gasp'; F.gape = 0.7; F.wide = ramp(t, touch, dar) * 0.6; F.at[5] = 5 * bell(t, touch, dar); }
      if (t >= dar) {
        F.at = along([
          [dar, ...TOUCH, 0, 0], [dar + hide * 0.45, -0.95, 1.05, -2.95, -84, 0, 14], [dar + hide, -2.1, 0.94, -3.3, -40, 0, 4], [Math.min(dar + hide + 0.45, until), ...PEEP, 0, 0, STOP],
        ], t);
        F.speed = 0.4 + 2 * during(t, dar - 0.05, dar + hide + 0.2, 0.1);
        F.wide = 1; F.mouth = 'gasp'; F.gape = 0.75; F.worry = 1; F.side = 0.5; F.up = 0.25;
        this.puff(t - dar, TOUCH);
        // The tiny fish scatter to the far side.
        M.forEach((m, i) => { m.at[0] += (0.25 + 0.1 * i) * during(t, dar, dar + 3, 0.4); });
      } else if (t < touch) { F.side = 0.3; F.up = 0.4 * near; }
    };
    /**
     * She comes up to the hands at the edge of the jetty, and they lift her just over the surface
     * (`from` to `out`); at `mar` she gasps, pale. `start`: where she is before she comes up.
     */
    const lifted = (from, out, mar, start = TOUCH) => {
      const k = ramp(t, from, out), near = ramp(t, from > 0 ? Math.max(0, from - 0.55) : from - 0.5, from);
      const hold = [LIFT[0], LIFT[1] + 0.012 * Math.sin(T * 1.6), LIFT[2], LIFT[3]];
      F.at = [...mixAll(mixAll(start, RISE, near), hold, k), 0, 0];
      const weak = ramp(t, mar - 0.1, mar + 0.6);
      F.at[4] = 13 * weak; // she looks down at the water
      F.pale = weak; F.droop = Math.max(0.35 * k, weak); F.speed = mix(0.5, 0.12, k);
      F.mouth = 'gasp'; F.gape = 0.75 + 0.35 * Math.sin(T * 4.2) * weak; F.gill = 0.5 + 0.5 * Math.sin(T * 4.2);
      F.wide = 0.35 * (1 - weak); F.worry = Math.max(0.5 * k, weak); F.up = -0.85 * weak; F.side = -0.25 * weak;
      this.cupping(C, F.at, near, k);
      C.lean = 38 * near - 36 * k; C.turn = -48 - 14 * k; C.headTurn = 26 * k; C.slide = near;
      C.mouth = weak > 0.2 ? 'sorry' : 'oh'; C.worry = ramp(t, from, mar);
      this.splash(t, [mix(from, out, 0.6), mix(from, out, 0.6) + 0.5, mix(from, out, 0.6) + 1.1], [RISE[0] + 0.05, TOP, -2.3]);
    };
    /** The hands put her back at once: bright again, a deep gulp. Returns when she is swimming free. */
    const putBack = (from, long = 0.8) => {
      // Down to the surface in the hands; there they let go, and she swims down by herself.
      const k = ramp(t, from, from + long * 0.6), swim = ramp(t, from + long * 0.5, from + long), end = [0, 0.92, -2.4, -34];
      const free = ramp(t, from + long * 0.6, from + long + 0.3);
      const well = ramp(t, from + long * 0.6, from + long + 0.6);
      F.at = [...mixAll(mixAll(LIFT, RISE, k), end, swim), 13 * (1 - k), 0];
      F.pale = 1 - well; F.droop = 1 - ramp(t, from + long * 0.5, from + long + 0.3);
      const gulp = t > from + long * 0.75 && t < from + long + 0.6;
      F.mouth = swim < 1 || gulp ? 'gasp' : 'laugh'; F.gape = gulp ? 1 + 0.5 * bell(t, from + long * 0.75, from + long + 0.6) : 0.85;
      F.gill = 0.5 + 0.5 * Math.sin(T * (gulp ? 9 : 5)); F.worry = 1 - well; F.up = -0.8 * (1 - k);
      F.breath = ramp(t, from + long * 0.8, from + long + 0.3) * (1 - ramp(t, from + long + 3, from + long + 4));
      this.cupping(C, mixAll(LIFT, RISE, k), 1 - free, 1 - k);
      C.lean = 2 + 36 * k - 38 * free; C.turn = mix(-62 + 14 * k, -36, free); C.headTurn = 26 * (1 - k); C.slide = 1 - free;
      C.worry = 1 - well; C.mouth = well > 0.5 ? 'smile' : 'sorry';
      this.splash(t, [from + long * 0.35, from + long * 0.35 + 0.15], [RISE[0], TOP, -2.3]);
      return from + long + 0.5;
    };
    /** The tiny fish swim round her. */
    const roundHer = (k, centre = HOME) => M.forEach((m, i) => {
      // A wreath round her, seen whole: over her crown and under her, never across her face.
      const a = T * 0.95 + (i / 3) * TAU, dx = Math.cos(a), dy = -Math.sin(a);
      const yaw = 90 * clamp(dx * 2.5, -1, 1);
      m.at = mixAll(m.at, [centre[0] - 0.04 + 1.12 * Math.sin(a), centre[1] + 0.06 + 0.6 * Math.cos(a), centre[2] - 0.42, yaw, -28 * dy], k);
      m.speed = 0.4 + 0.8 * k;
    });
    const pleased = (from) => {
      const k = ramp(t, from, from + 0.5);
      handsBehind(k); C.turn = mix(C.turn, -22, k); C.lean *= 1 - k;
      if (t > from + 0.2) { C.eyes = 'happy'; C.mouth = 'smile'; C.headTip = 11 * Math.max(0, Math.sin((t - from) * 4.4)) * during(t, from + 0.3, from + 3.6, 0.3); }
    };

    /* ------ the steps */
    switch (act) {
      case 'hello': {
        const [machhli] = said;
        waving(during(t, 0.2, machhli + 0.2, 0.3) + during(t, machhli + 3.6, 99, 0.4));
        C.mouth = 'laugh'; C.turn = -14;
        this.write('one', t, machhli);
        const out = machhli + 1.5;
        aside(ramp(t, out + 0.6, out + 2.4));
        // She comes in from the side, peeps out from behind the plant, then swims clear of it, waves a fin, and waits there.
        F.at = along([[machhli - 0.35, -6.2, 0.95, -3.5, 90, 0, 0, STOP], [machhli + 0.8, ...PEEP, 0, 0, STOP], [out, ...PEEP, 0, 0, STOP], [out + 0.6, -1.25, 0.94, -2.9, 66, -2, 4], [out + 1.5, ...CLEAR, 0, 0, STOP]], t);
        F.at[0] += 0.02 * Math.sin(T * 1.6); F.at[5] = 5 * Math.sin(T * 1.6) * ramp(t, machhli, machhli + 1);
        F.speed = 0.4 + during(t, machhli - 0.3, machhli + 0.8, 0.2) + 0.8 * during(t, out, out + 1.5, 0.2);
        F.wave = during(t, machhli + 0.8, 99, 0.4); F.mouth = t > machhli + 0.5 ? 'laugh' : 'smile';
        F.shine = 0.7 * during(t, machhli + 1, machhli + 5, 0.4);
        if (t > machhli) C.look = F.at;
        break;
      }
      case 'one':
        aside(1);
        swimsIn(...said, CLEAR);
        this.write('one', t, Math.max(0, said[0] - 0.15));
        break;
      case 'two': {
        const [paani, again] = said;
        this.write('two', t, 0.1);
        F.mouth = 'smile';
        const end = again + 2.5;
        inWater(paani, 99);
        if (t < end) { loops(paani - 0.1, end, 2); } else { F.mouth = 'laugh'; F.speed = 0.6; }
        C.eyes = t > paani ? 'happy' : 'open'; C.mouth = 'laugh';
        break;
      }
      case 'three': {
        const [haath, touch, dar] = said;
        this.write('three', t, 0.05);
        touched(haath, touch, dar);
        // Later, when it is quiet, she comes out again, near the hands' place.
        if (t > 5.6) {
          const k = [5.6, ...PEEP, 0, 0, STOP];
          F.at = along([k, [6.3, -1.0, 0.96, -2.95, 76, 0, 5], [7.0, 0, 0.96, -2.55, 20, 0, 0], [7.5, ...TOUCH, 0, 0, STOP]], t);
          F.wide = 0.3 * (1 - ramp(t, 5.6, 6.6)); F.mouth = 'smile'; F.worry = 1 - ramp(t, 5.6, 6.2); F.side = 0; F.up = 0; F.speed = 0.8;
        } else if (t > dar + 2) F.at[0] += 0.05 * Math.sin((t - dar - 2) * 2.2);
        break;
      }
      case 'four': {
        const [baahar, out, mar] = said;
        this.write('four', t, 0.05);
        lifted(baahar, out, mar);
        break;
      }
      case 'five': {
        const [stay, home, ghar] = said;
        if (t < stay) { lifted(-3, -2, -1.5); } else {
          const free = putBack(stay);
          if (t > free) {
            const start = [0, 0.92, -2.4, -34], k = ramp(t, free, free + 0.5);
            const from = [...start, 0, 0];
            // She turns to the front, and round she goes.
            const s2 = free + 0.45;
            if (t < s2) F.at = mixAll(from, [...HOME, 0, 0], k); else if (!loops(s2, s2 + 2.8)) F.at = [...HOME, 0, 0];
            if (t > s2 + 2.8) { F.at = [...HOME, 0, 0]; F.mouth = 'laugh'; F.eyes = Math.sin(t * 1.3) > 0.2 ? 'happy' : 'open'; }
            inWater(free, 99, 0.75);
          }
        }
        roundHer(ramp(t, ghar - 0.5, ghar + 0.8));
        if (t > stay + 1.5) pleased(Math.max(stay + 1.5, home));
        this.write('home', t, home - 0.05);
        break;
      }
      case 'six': {
        const [one, rani, two, paani, three, dar, four, mar, back] = said;
        if (t < two - 0.1) {
          // While the class is called she is at the plant; the child waves them in.
          swimsIn(one, rani);
          if (t < one - 0.1) {
            // From the middle, where the last step left her, back to the plant.
            F.at = along([[0.1, ...HOME, 0, 0, STOP], [0.75, -0.7, 0.92, -2.75, -62, 0, 6], [1.35, -1.75, 0.92, -3.15, -30, 0, 0], [one - 0.2, ...PEEP, 0, 0, STOP]], t);
            F.speed = 0.4 + 0.9 * during(t, 0.1, 1.5, 0.2);
            F.shine = 0; roundHer(1 - ramp(t, 0, 0.9)); handsBehind(1 - ramp(t, 0, 0.3));
          }
          waving(during(t, 0.2, one, 0.25)); if (t < one) C.mouth = 'laugh';
          this.write('one', t, one - 0.05, two - 0.1);
        } else if (t < three - 0.1) {
          this.write('two', t, two - 0.05, three - 0.1);
          loops(two - 0.1, three - 0.12);
          inWater(two, three, 1.0);
          C.eyes = 'happy'; C.mouth = 'laugh';
        } else if (t < four - 0.35) {
          this.write('three', t, three - 0.05, four);
          touched(three, mix(three, dar, 0.75), dar, Math.min(0.4, (four - 0.35 - dar) * 0.7), four - 0.35);
        } else if (t < back) {
          this.write(t < four - 0.05 ? 'three' : 'four', t, t < four - 0.05 ? three - 0.05 : four - 0.05, t < four - 0.05 ? four : back + 0.95);
          const from = four + 0.3;
          if (t < from) {
            F.at = along([[four - 0.35, ...PEEP, 0, 0], [four - 0.05, -0.95, 0.98, -2.9, 40, 0, 0], [from, ...RISE, 0, 0, STOP]], t);
            F.speed = 1.2; F.wide = 0.4;
            const near = ramp(t, four - 0.35, from);
            this.cupping(C, RISE, near, 0); C.lean = 38 * near; C.turn = mix(-30, -48, near); C.slide = near; C.mouth = 'smile';
          } else lifted(from, Math.max(from + 0.45, mar - 0.1), mar, RISE);
        } else {
          const free = putBack(back, 0.65);
          this.write('four', t, 0, back + 0.95); // it stays until the next line takes its place
          if (t > back + 0.9) this.write('one', t, back + 0.9);
          if (t > free) {
            const s2 = free + 0.4;
            if (t < s2) F.at = mixAll([0, 0.92, -2.4, -34, 0, 0], [...HOME, 0, 0], ramp(t, free, s2)); else loops(s2, s2 + 2.8);
            if (t > s2 + 2.8) { F.at = [...HOME, 0, 0]; F.mouth = 'laugh'; F.wave = 0.7 * during(t, s2 + 3, 99, 0.4); F.shine = 0.8 * during(t, s2 + 2.8, 99); }
            inWater(free, 99, 0.75);
            roundHer(ramp(t, free + 0.6, free + 2));
            pleased(free + 0.2);
          }
        }
        break;
      }
      case 'bye':
      default: {
        const [tata, rani] = said;
        roundHer(1 - ramp(t, 0, 0.9)); handsBehind(1 - ramp(t, 0, 0.5));
        waving(during(t, tata - 0.4, 99, 0.35)); C.mouth = 'laugh'; C.turn = -12;
        this.write('bye', t, tata - 0.1);
        const near = [0.3, 0.86, -2.05, -30], off = 5.3;
        F.at = along([
          [0, ...HOME, 0, 0, STOP], [1.1, ...near, 0, 0, STOP], [off, ...near, 0, 0, STOP],
          // Well in front of the jetty (its posts stand at z = -2.9); there she stops and looks back at us.
          [off + 0.6, 0.75, 0.86, -2.18, 66, 0, -6], [off + 1.2, 1.12, 0.88, -2.2, 10, 0, 0, STOP],
        ], t);
        F.wave = during(t, tata - 0.1, off, 0.3) + ramp(t, off + 0.8, off + 1.2); F.mouth = 'laugh'; F.speed = 0.4 + 1.0 * during(t, off, off + 1.1, 0.3);
        if (t > rani && t < rani + 1) { F.mouth = 'gasp'; F.gape = 0.6; }
        this.bubbleHeart(t - rani - 0.15, near, 1 - ramp(t, off - 0.1, off + 0.4));
        M[1].at[0] -= 0.95 * ramp(t, 0, 1.4); // out of the way of the heart
        M.forEach((m, i) => {
          // The two at the jetty set off first, so that they lead her and are not behind her face.
          const from = off + (i === 1 ? 0 : -0.55);
          const go = ramp(t, from + 0.25 + i * 0.12, from + 2 + i * 0.12);
          m.at[0] += 4.6 * go; m.at[3] = mix(m.at[3], 95, ramp(t, from, from + 0.35)); m.speed = 0.4 + go;
        });
        break;
      }
    }

    this.poseQueen(F, T, t);
    this.poseMinis(M, T);
    this.poseChild(C, F, T);
    this.poseWater(F, T, t);
  },

  /** Drops flung up where something goes through the surface, at each of `when`. */
  splash(t, when, [x, y, z]) {
    when.forEach((w, n) => {
      for (let i = 0; i < 3; i += 1) {
        const u = (t - w) / 0.6; const d = this.drops[(n * 3 + i) % this.drops.length];
        if (u <= 0 || u >= 1) continue;
        shine(d, x + (i - 1) * (0.12 + 0.3 * u), y + 0.02 + (0.26 + 0.1 * (i % 2)) * 4 * u * (1 - u) * 0.8, z + 0.1, 0.075, 1 - u * 0.5);
      }
    });
  },
  /** The bubbles she leaves when she darts off. */
  puff(u, [x, y, z]) {
    if (u <= 0 || u > 1.6) return;
    this.breath.forEach((b, i) => {
      const a = i * 2.4, k = u / 1.6;
      shine(b, x - 0.9 * ((i * 0.37) % 1) + 0.12 * Math.cos(a), y + 0.25 * Math.sin(a) + 0.5 * k, z + 0.1, 0.05 + 0.04 * (i % 3), during(u, 0, 1.6, 0.25));
    });
  },
  /** A heart made of bubbles: it grows from her mouth and rises. */
  bubbleHeart(u, [x, y, z], fade = 1) {
    if (u <= 0 || fade <= 0) return;
    const grow = ramp(u, 0, 1.0), up = ramp(u, 0.2, 3.4);
    this.heart.forEach((b, i) => {
      const s = 0.0185 * grow, [hx, hy] = heartSpots()[i];
      shine(b, x - 0.3 - 0.72 * grow + hx * s, y - 0.05 + 0.18 * grow + 0.2 * up + hy * s, z + 0.05, 0.135 * (0.4 + 0.6 * grow), Math.min(1, u * 4) * fade);
    });
  },
  /** Both hands on her, `k` of the way there: at her sides when `under` is 0, cupped under her at 1,
   *  a little behind her middle: near enough for the arms, and her face is not over the child's. */
  cupping(C, [x, y, z, yaw], k, under) {
    if (k <= 0) return;
    // Towards her tail, and out from her side towards us.
    const a = yaw * DEG, back = [-Math.sin(a), -Math.cos(a)], out = [Math.cos(a), -Math.sin(a)];
    const spot = (along, side, up) => [x + back[0] * along + out[0] * side, y + up, z + back[1] * along + out[1] * side];
    C.right = mixAll(C.right, spot(mix(0.2, 0.3, under), mix(0.43, 0.31, under), mix(0.12, -0.29, under)), k);
    C.left = mixAll(C.left, spot(0.3, mix(-0.3, 0.04, under), mix(0.12, -0.42, under)), k);
    if (k > 0.25) { C.leftIs = 'cup'; C.rightIs = 'cup'; }
  },

  poseQueen(F, T, t) {
    const q = this.queen, [x, y, z, yaw, pitch, roll] = F.at;
    q.group.position.set(x, y + 0.012 * Math.sin(T * 1.8) * (1 - F.pale), z);
    // The clock of her tail runs on whatever her speed; faster is a wider, quicker beat.
    const beat = T * 5 + (F.speed > 0.6 ? 5 * t : 0);
    q.group.rotation.set(pitch * DEG, (yaw + 2.5 * Math.sin(beat)) * DEG, roll * DEG);
    const breathe = 1 + 0.012 * Math.sin(T * 2.2);
    q.body.scale.set(SIZE * breathe, SIZE * breathe, SIZE);
    const sway = 0.06 + 0.06 * Math.min(1.4, F.speed), d = F.droop;
    q.tails.forEach((h) => {
      h.rotation.y = h.userData.side * (0.26 - 0.12 * d) + 0.16 * F.speed * Math.sin(beat - 0.8);
      h.fin.bend(beat - 1.2 + h.userData.side * 0.3, sway, d * 0.75, 0.3 * d);
    });
    q.dorsal.bend(T * 2.6, 0.035 + 0.02 * F.speed, d * 1.0, 0.3 * d);
    q.hands.forEach((h) => {
      const s = h.userData.side;
      const fan = 0.5 + 0.2 * Math.sin(T * 3.2 + (s > 0 ? 0.6 : 0));
      // The waving fin is the one nearer to us and in front: it stands up and out and goes to and fro.
      const w = (yaw >= 0 && yaw < 180 ? s < 0 : s > 0) ? smooth(F.wave) : 0;
      h.rotation.set(mix(0.1 + 0.55 * d, 0, w), s * mix(-fan * (1 - 0.6 * d), -1.35, w), s * w * (0.95 + 0.4 * Math.sin(T * 8)));
      h.scale.setScalar(1 + 0.35 * w);
      h.fin.bend(T * 4 + s, 0.035, d * 1.1, 0.25 * d);
    });
    q.under.forEach((h) => h.fin.bend(T * 3, 0.03, d * 0.3, 0.3 * d));
    q.gills.forEach((g) => { g.cover.rotation.y = -g.userData.side * 0.42 * clamp01(F.gill); });
    q.pale(F.pale);
    let eyes = F.eyes;
    if (eyes === 'open' && F.wide < 0.2 && F.pale < 0.1 && F.worry < 0.05 && F.mouth !== 'gasp' && (T + 1.1) % 3.7 < 0.12) eyes = 'shut';
    q.look(eyes, F.mouth, F);
    q.cheeks.visible = F.pale < 0.5;
    q.gold.emissiveIntensity = 0.12 + 0.55 * F.shine * (0.75 + 0.25 * Math.sin(T * 6));
    if (F.shine > 0) {
      q.group.updateWorldMatrix(true, true);
      A.set(0, 0.12, 0); q.crown.localToWorld(A); this.el.object3D.worldToLocal(A);
      shine(this.crownLight, A.x, A.y + 0.03, A.z - 0.4, 1.0 + 0.1 * Math.sin(T * 5), 0.75 * F.shine);
      this.glints.forEach((g, i) => {
        const a = (-0.25 + (i / 4) * 1.5) * Math.PI - 0.25 * Math.PI + Math.PI * 0.0, beatOf = Math.max(0, Math.sin(T * 4.2 + i * 1.9));
        shine(g, A.x + 0.3 * Math.cos(a), A.y + 0.05 + 0.2 * Math.sin(a), A.z + 0.2, 0.05 + 0.13 * beatOf, F.shine * beatOf);
      });
    }
    shine(this.glow, x, y, z - 0.6, 3.3 + 0.2 * Math.sin(T * 3), 0.95 * F.glow);
    if (F.breath > 0 && !this.breath[0].visible) {
      A.set(0, -0.08, RZ * 1.02).applyEuler(q.group.rotation).multiplyScalar(SIZE);
      this.breath.forEach((b, i) => {
        const k = (T * 0.42 + i / this.breath.length) % 1, a = i * 2.39;
        const top = Math.min(TOP - 0.05, y + 0.9);
        shine(b, x + A.x * 0.9 + 0.55 * Math.sin(a) * (0.3 + 0.7 * k), mix(y - 0.15, top, k), z + 0.2 + 0.2 * Math.cos(a), 0.05 + 0.028 * (i % 4), F.breath * Math.min(1, 5 * k, 5 * (1 - k)));
      });
    }
  },

  poseMinis(M, T) {
    this.minis.forEach((m, i) => {
      const [x, y, z, yaw, pitch] = M[i].at;
      m.group.position.set(x, y, z);
      m.group.rotation.set(pitch * DEG, (yaw + 5 * Math.sin(T * 7 + i)) * DEG, 0);
      m.group.scale.setScalar(1.25);
      m.tail.rotation.y = (0.3 + 0.25 * M[i].speed) * Math.sin(T * (7 + 5 * (M[i].speed > 0.7 ? 1 : 0)) + i);
    });
  },

  poseChild(C, F, T) {
    const k = this.kid, f = k.face;
    k.group.position.x = DOCK.x - 0.15 * C.slide;
    k.lean.rotation.set(0, 0, (C.lean + 0.8 * Math.sin(T * 1.3)) * DEG);
    k.body.rotation.y = C.turn * DEG;
    k.body.scale.y = 1 + 0.008 * Math.sin(T * 1.9);
    // The head keeps nearly upright, and tips towards the fish.
    k.head.rotation.set((8 + C.headTip) * DEG, (C.headTurn - 8) * DEG, -C.lean * 0.45 * DEG);
    const eyes = C.eyes === 'open' && C.worry < 0.2 && (T + 2.3) % 4.1 < 0.12 ? 'shut' : C.eyes;
    f.open.visible = eyes === 'open'; f.happy.visible = eyes === 'happy'; f.shut.visible = eyes === 'shut';
    for (const m of ['smile', 'laugh', 'oh', 'sorry']) f[m].visible = C.mouth === m;
    for (const b of f.brows) { b.rotation.z = -b.userData.s * (0.42 * C.worry - 0.12); b.position.y = k.R * (0.24 + 0.05 * C.worry); }
    // Eyes on the queen: she is to the child's own right.
    const up = clamp((F.at[1] - 2.3) * 0.8, -1, 0.3), side = clamp((F.at[0] - DOCK.x) * 0.6, -1, 1);
    f.middles.position.set(side * k.R * 0.06, up * k.R * 0.055, 0);

    k.group.updateWorldMatrix(true, true);
    for (const [arm, to, is] of [[k.arms[0], C.left, C.leftIs], [k.arms[1], C.right, C.rightIs]]) {
      A.set(arm.s * 0.175, k.T - 0.055, 0.0); k.body.localToWorld(A); this.el.object3D.worldToLocal(A);
      B.set(...to);
      D.copy(B).sub(A);
      // As far as the arm reaches, and no further.
      const far = Math.min(ARM, Math.max(0.05, D.length() - (is === 'point' ? FINGER * C.tip : 0))), half = clamp(far * 0.505, 0.24, ARM * 0.505);
      D.normalize(); B.copy(A).addScaledVector(D, far);
      P.set(arm.s * 0.5, -0.8, -0.25); P.addScaledVector(D, -P.dot(D)).normalize();
      E.copy(A).lerp(B, 0.5).addScaledVector(P, Math.sqrt(Math.max(0, half * half - (far * far) / 4)));
      const shoulder = A.clone(), elbow = E.clone(), hand = B.clone();
      stretch(arm.upper, shoulder, elbow); stretch(arm.lower, elbow, hand);
      arm.elbow.position.copy(elbow);
      arm.hand.scale.setScalar(is === 'point' ? 1.35 : 1.1); arm.hand.position.copy(hand); arm.hand.quaternion.copy(arm.lower.quaternion);
      arm.hand.visible = is !== 'cup'; arm.open.visible = is === 'open'; arm.point.visible = is === 'point';
      arm.cup.visible = is === 'cup'; arm.cup.position.copy(hand);
    }
  },

  poseWater(F, T) {
    for (const h of this.leaves) h.rotation.z = h.userData.tilt + 0.05 * Math.sin(T * 1.1 + h.userData.beat);
    const spots = [[-2.7, -3.3], [-1.35, -3.5], [2.05, -3.4], [0.75, -3.6], [2.9, -3.2]];
    this.bubbles.forEach((b, i) => {
      const [x, z] = spots[i % spots.length], k = (T * (0.085 + 0.012 * (i % 3)) + i * 0.273) % 1;
      shine(b, x + 0.05 * Math.sin(T * 1.6 + i * 2), mix(SAND + 0.05, TOP - 0.05, k), z, 0.055 + 0.03 * (i % 3), 0.85 * Math.min(1, 8 * k, 12 * (1 - k)));
    });
  },

  remove() { this.el.removeObject3D('mesh'); },
});
