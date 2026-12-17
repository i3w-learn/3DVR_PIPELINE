/**
 * The snake house: a cool dim gallery with four lit windows in its wall.
 *
 *   reptilehouse   the gallery itself, and the inside of each window: its floor,
 *                  and the painted country behind it, as a museum paints one
 *   reptileglass   the panes: a faint shine that slides as one moves, a bright
 *                  edge, and the dark that lies over a window nobody is
 *                  speaking of
 *   reptileboards  picture boards that hang from the ceiling and light up one
 *                  by one: look, do not knock; do not touch, walk away, tell
 *   tuckin         a tortoise's trick for a model with bones: its head and its
 *                  limbs go in under the shell, and come out again
 *
 * ## Why a wall of windows
 *
 * The lesson says "behind glass", and "the glass keeps us safe". Four boxes on
 * stands in a bare room did not say it: one could walk round them. Here the
 * animals are in their own country, on the other side of a wall, and the glass
 * is the only thing one looks through. The room is kept dim, as these rooms
 * are, so the windows are what is seen, and the one being spoken of is the
 * brightest thing there is.
 *
 * There are no lamps in the sums. A real lamp for each window would be worked
 * out for every dot of everything in the room, which a headset cannot afford.
 * The painted backs shine by themselves, the land's one sun lights the animals
 * and gives them their shadows, and a window is dimmed by darkening its pane.
 *
 * Everything that changes runs on the lesson's clock (lesson-seconds.js).
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { reptilePlan } from './reptile-plan.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const loader = new THREE.TextureLoader();

/** Something painted once on a card of its own. */
function painted(wide, high, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = wide; canvas.height = high;
  paint(canvas.getContext('2d'), wide, high);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const fill = (ctx, W, H, stops) => { const g = ctx.createLinearGradient(0, 0, 0, H); stops.forEach(([at, c]) => g.addColorStop(at, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
/** A range of hills or dunes: a wavy edge, filled to the foot. */
const range = (ctx, W, H, y, high, waves, colour, random) => {
  const p = waves.map(() => random() * TAU);
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 6) ctx.lineTo(x, y - high * waves.reduce((sum, w, i) => sum + Math.sin((x / W) * TAU * w + p[i]) / waves.length, 0));
  ctx.lineTo(W, H); ctx.fill();
};

/** The four countries, left to right: dry scrub, forest, hot rocks, and a pool. */
const COUNTRIES = [
  (ctx, W, H) => {
    const random = seeded(3);
    fill(ctx, W, H, [[0, '#8fc3d8'], [0.45, '#f2e3bd'], [0.6, '#eac98a'], [1, '#c99c5b']]);
    range(ctx, W, H, H * 0.52, 26, [1.3, 2.7], '#c79f78', random);
    range(ctx, W, H, H * 0.62, 20, [0.8, 1.9], '#d9b274', random);
    range(ctx, W, H, H * 0.74, 16, [1.1, 2.3], '#e2bd7d', random);
    for (let i = 0; i < 26; i += 1) { const x = random() * W, y = H * (0.6 + random() * 0.3), s = 6 + random() * 12; ctx.strokeStyle = ['#8c8a4a', '#a39a55', '#6f7440'][i % 3]; ctx.lineWidth = 1.6; for (let k = 0; k < 9; k += 1) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (k - 4) * s * 0.12, y - s * 0.7, x + (k - 4) * s * 0.3, y - s * (0.7 + random() * 0.5)); ctx.stroke(); } }
  },
  (ctx, W, H) => {
    const random = seeded(5);
    fill(ctx, W, H, [[0, '#bfe3a0'], [0.5, '#5fa05a'], [1, '#1f4a2b']]);
    for (let i = 0; i < 12; i += 1) { const x = random() * W, w = 7 + random() * 18; const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#26452a'); g.addColorStop(0.4, '#4c6b40'); g.addColorStop(1, '#1d3822'); ctx.globalAlpha = 0.55 + random() * 0.4; ctx.fillStyle = g; ctx.fillRect(x, 0, w, H); }
    for (let i = 0; i < 620; i += 1) {
      const deep = i / 620, x = random() * W, y = random() * H, s = 8 + random() * 20 * (0.5 + deep);
      ctx.globalAlpha = 0.5 + deep * 0.5;
      ctx.fillStyle = ['#2f6b35', '#3f8a3f', '#5aa648', '#7cc255', '#245a30'][Math.floor(random() * 5)];
      ctx.save(); ctx.translate(x, y); ctx.rotate(random() * TAU); ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.34, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.globalAlpha = 1;
  },
  (ctx, W, H) => {
    const random = seeded(8);
    fill(ctx, W, H, [[0, '#f6b871'], [0.4, '#f9d9a0'], [0.62, '#d98b55'], [1, '#a85f38']]);
    for (const [y, h, c] of [[0.42, 46, '#c9764a'], [0.54, 40, '#b5633c'], [0.68, 30, '#9c5433']]) {
      // Flat-topped hills, banded as these rocks are.
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, H);
      let x = 0; while (x < W) { const w = 40 + random() * 90, top = H * y - random() * h; ctx.lineTo(x, top + 14); ctx.lineTo(x + 10, top); ctx.lineTo(x + w - 12, top + random() * 5); ctx.lineTo(x + w, top + 20); x += w; }
      ctx.lineTo(W, H); ctx.fill();
      ctx.globalAlpha = 0.16; ctx.fillStyle = '#5a2a16'; for (let k = 0; k < 5; k += 1) ctx.fillRect(0, H * y + 8 + k * 13, W, 4); ctx.globalAlpha = 1;
    }
  },
  (ctx, W, H) => {
    const random = seeded(11);
    fill(ctx, W, H, [[0, '#a9dcec'], [0.42, '#e3f3ea'], [0.5, '#7fb9a6'], [1, '#3f8f8f']]);
    range(ctx, W, H, H * 0.46, 22, [1.2, 2.9], '#6f9f78', random);
    range(ctx, W, H, H * 0.52, 14, [2.1, 4.3], '#4f8a5e', random);
    const g = ctx.createLinearGradient(0, H * 0.56, 0, H); g.addColorStop(0, '#9fd6d2'); g.addColorStop(1, '#3a8c94'); ctx.fillStyle = g; ctx.fillRect(0, H * 0.56, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 60; i += 1) { const y = H * (0.58 + random() ** 1.6 * 0.4); ctx.fillRect(random() * W, y, 14 + random() * 46, 1.6); }
    ctx.strokeStyle = '#3f7a45'; for (let i = 0; i < 70; i += 1) { const x = random() < 0.5 ? random() * W * 0.28 : W - random() * W * 0.28, y = H * (0.62 + random() * 0.3), s = 34 + random() * 40; ctx.lineWidth = 2 + random() * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x, y - s * 0.6, x + (random() - 0.5) * 24, y - s); ctx.stroke(); }
  },
];
const GROUND = [['sand', '#f0d6a6', 1.6], ['earth', '#8aa06a', 1.8], ['sand', '#e9a878', 1.5], ['sand', '#e6d9b4', 1.6]];

AFRAME.registerComponent('reptilehouse', {
  init() {
    const { window: pane, hall, middles } = reptilePlan();
    const group = new THREE.Group();
    const add = (geometry, material, casts = false) => { const mesh = new THREE.Mesh(geometry, material); mesh.userData.castShadow = casts; group.add(mesh); return mesh; };
    const wide = hall.right - hall.left, deep = hall.behind - hall.wall, midZ = (hall.behind + hall.wall) / 2;

    // The walls, in pieces round the windows, in the plaster every built thing here wears, painted a dark leaf green.
    const wall = [];
    const sheet = (w, h, x, y, z, turn = 0) => { const g = new THREE.PlaneGeometry(w, h); const uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * w * 0.5, uv.getY(i) * h * 0.5); wall.push(g.rotateY(turn).translate(x, y, z)); };
    sheet(wide, hall.high - pane.top, 0, (hall.high + pane.top) / 2, hall.wall);
    sheet(wide, pane.sill, 0, pane.sill / 2, hall.wall);
    let left = hall.left;
    for (const x of [...middles, null]) { const right = x === null ? hall.right : x - pane.wide / 2; sheet(right - left, pane.top - pane.sill, (left + right) / 2, (pane.top + pane.sill) / 2, hall.wall); if (x !== null) left = x + pane.wide / 2; }
    sheet(deep, hall.high, hall.left, hall.high / 2, midZ, Math.PI / 2);
    sheet(deep, hall.high, hall.right, hall.high / 2, midZ, -Math.PI / 2);
    sheet(wide, hall.high, 0, hall.high / 2, hall.behind, Math.PI);
    const plaster = loader.load('assets/textures/plaster_color.jpg'); plaster.colorSpace = THREE.SRGBColorSpace; plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping;
    const rough = loader.load('assets/textures/plaster_normal.jpg'); rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
    this.maps = [plaster, rough];
    add(joined(wall), new THREE.MeshStandardMaterial({ map: plaster, normalMap: rough, color: '#3d6a58', roughness: 0.95 }));

    // The wood: a deep frame round every window with a sill to lean on, a plinth, and a rail along the other walls.
    const wood = '#6d4526', dark = '#4a2f1b', parts = [];
    const bar = (w, h, d, x, y, z, color = wood) => parts.push({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z), color, shade: [0.86, 1.06] });
    for (const x of middles) {
      bar(pane.wide + 0.24, 0.12, 0.16, x, pane.top + 0.06, hall.wall + 0.05);
      bar(pane.wide + 0.3, 0.09, 0.3, x, pane.sill - 0.045, hall.wall + 0.1);
      for (const s of [-1, 1]) bar(0.12, pane.top - pane.sill, 0.16, x + s * (pane.wide / 2 + 0.06), (pane.top + pane.sill) / 2, hall.wall + 0.05);
      // The inside of the opening, so the glass has a depth.
      bar(pane.wide, 0.05, 0.1, x, pane.top - 0.025, hall.wall - 0.06, dark);
    }
    bar(wide, 0.14, 0.05, 0, 0.07, hall.wall + 0.025, dark); bar(wide, 0.08, 0.04, 0, 1, hall.behind - 0.02); bar(0.04, 0.08, deep, hall.left + 0.02, 1, midZ); bar(0.04, 0.08, deep, hall.right - 0.02, 1, midZ);
    bar(wide, 0.14, 0.05, 0, hall.high - 0.07, hall.wall + 0.03, dark);
    // A bench along the wall behind, for whoever wants to sit.
    bar(2.6, 0.07, 0.42, 0, 0.45, hall.behind - 0.35); for (const s of [-1, 1]) bar(0.09, 0.42, 0.36, s * 1.1, 0.21, hall.behind - 0.35, dark);
    add(mergeParts(parts), flatMaterial());

    // The floor: dark stone flags, with the light of each window lying on them.
    const flags = loader.load('assets/textures/paving_color.jpg'); flags.colorSpace = THREE.SRGBColorSpace; flags.wrapS = flags.wrapT = THREE.RepeatWrapping; flags.repeat.set(wide / 2.4, deep / 2.4);
    this.maps.push(flags);
    add(new THREE.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2).translate(0, 0.012, midZ), new THREE.MeshStandardMaterial({ map: flags, color: '#6f7a76', roughness: 0.8 }));
    const pool = painted(64, 64, (ctx, W, H) => { const g = ctx.createRadialGradient(W / 2, 4, 2, W / 2, 4, W * 0.62); g.addColorStop(0, 'rgba(255,240,205,0.6)'); g.addColorStop(1, 'rgba(255,240,205,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); });
    this.pools = middles.map((x) => {
      const mesh = add(new THREE.PlaneGeometry(2.5, 1.9).rotateX(-Math.PI / 2).translate(x, 0.02, hall.wall + 0.98), new THREE.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      mesh.userData.receiveShadow = false;
      return mesh.material;
    });
    add(new THREE.PlaneGeometry(wide, deep).rotateX(Math.PI / 2).translate(0, hall.high, midZ), new THREE.MeshBasicMaterial({ color: '#1c2a27' }));

    // Each window's own country: a painted back that curves round to the glass, its floor, and its lamp.
    middles.forEach((x, i) => {
      const back = painted(768, 384, COUNTRIES[i]); this.maps.push(back);
      const W = pane.wide / 2 + 0.12, D = pane.deep, steps = 18, position = [], uv = [], index = [];
      for (let k = 0; k <= steps; k += 1) {
        // From the left edge of the glass, round the back, to the right edge: a box with its corners rounded.
        const a = Math.PI * (k / steps), cx = -Math.cos(a), cz = Math.sin(a), q = 0.42;
        const px = Math.sign(cx) * Math.abs(cx) ** q * W, pz = -(Math.abs(cz) ** q) * D;
        for (const [y, v] of [[pane.sill - 0.04, 0], [pane.top + 0.3, 1]]) { position.push(x + px, y, hall.wall - 0.04 + pz); uv.push(k / steps, v); }
        if (k < steps) { const o = k * 2; index.push(o, o + 2, o + 1, o + 2, o + 3, o + 1); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
      const scene = add(g, new THREE.MeshBasicMaterial({ map: back, side: THREE.DoubleSide, fog: false })); scene.userData.receiveShadow = false;
      const [kind, tint, repeat] = GROUND[i];
      const map = loader.load(`assets/textures/${kind}_color.jpg`); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(repeat, repeat * 0.75); this.maps.push(map);
      const floor = new THREE.PlaneGeometry(W * 2, D, 22, 16).rotateX(-Math.PI / 2), p = floor.getAttribute('position');
      // Not a table top: it rises a little towards the back and lies in low waves.
      for (let n = 0; n < p.count; n += 1) { const u = p.getX(n), w = p.getZ(n), far = 0.5 - w / D; p.setY(n, 0.1 * far * far + 0.014 * Math.sin(u * 5 + i * 2) * Math.sin(w * 6 + i)); }
      floor.computeVertexNormals();
      add(floor.translate(x, pane.sill, hall.wall - 0.04 - D / 2), new THREE.MeshStandardMaterial({ map, color: tint, roughness: 1 }));
      const roof = add(new THREE.PlaneGeometry(W * 2, D).rotateX(Math.PI / 2).translate(x, pane.top + 0.28, hall.wall - 0.04 - D / 2), new THREE.MeshBasicMaterial({ color: '#fff3da', fog: false })); roof.userData.receiveShadow = false;
    });
    this.el.setObject3D('mesh', group);
  },

  tick() {
    const now = brightness();
    this.pools.forEach((material, i) => { material.opacity = now[i] ** 1.5; });
  },

  remove() {
    this.el.getObject3D('mesh').traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    for (const map of this.maps) map.dispose();
    this.el.removeObject3D('mesh');
  },
});

/** Flat pieces as one, with their places, normals and pictures' corners. */
function joined(pieces) {
  const position = [], normal = [], uv = [], index = [];
  for (const g of pieces) {
    const first = position.length / 3;
    position.push(...g.getAttribute('position').array); normal.push(...g.getAttribute('normal').array); uv.push(...g.getAttribute('uv').array);
    index.push(...[...g.index.array].map((i) => i + first));
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(index);
  return out;
}

/** How bright each window is at this moment: what its step says, come to from what the step before said. */
const PLAN = reptilePlan();
const now = [0, 0, 0, 0];
function brightness() {
  const step = Math.min(PLAN.lights.length - 1, Math.max(1, stepNumber()));
  const to = PLAN.lights[step], from = PLAN.lights[Math.max(1, step - 1)];
  // More than half way there from the first moment: a step opened while paused shows its own window lit.
  const k = 0.6 + 0.4 * smooth(stepSeconds() / 1.2);
  for (let i = 0; i < 4; i += 1) now[i] = from[i] + (to[i] - from[i]) * k;
  return now;
}

/* ------------------------------------------------------------- reptileglass */

AFRAME.registerComponent('reptileglass', {
  init() {
    const { window: pane, hall, middles } = PLAN;
    const position = [], uv = [], which = [], index = [];
    middles.forEach((x, i) => {
      const w = pane.wide / 2, first = position.length / 3;
      position.push(x - w, pane.sill, hall.wall, x + w, pane.sill, hall.wall, x + w, pane.top, hall.wall, x - w, pane.top, hall.wall);
      uv.push(-w, 0, w, 0, w, pane.top - pane.sill, -w, pane.top - pane.sill);
      which.push(i, i, i, i);
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('aWhich', new THREE.Float32BufferAttribute(which, 1));
    geometry.setIndex(index);
    this.uniforms = { uLit: { value: new THREE.Vector4(1, 1, 1, 1) }, uGleam: { value: -9 }, uHalf: { value: new THREE.Vector2(pane.wide / 2, pane.top - pane.sill) } };
    const vertexShader = /* glsl */ `
      attribute float aWhich; uniform vec4 uLit; varying vec2 vAt; varying float vLit; varying vec3 vWorld;
      void main() {
        vAt = uv; vLit = aWhich < 0.5 ? uLit.x : aWhich < 1.5 ? uLit.y : aWhich < 2.5 ? uLit.z : uLit.w;
        vec4 world = modelMatrix * vec4(position, 1.0); vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`;
    const pane1 = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, vertexShader,
      fragmentShader: 'varying float vLit; void main() { gl_FragColor = vec4(0.015, 0.035, 0.035, 0.78 * (1.0 - vLit)); }',
    }));
    const shine = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader,
      fragmentShader: /* glsl */ `
        varying vec2 vAt; varying float vLit; varying vec3 vWorld; uniform float uGleam; uniform vec2 uHalf;
        float band(float x, float at, float wide) { return smoothstep(wide, 0.0, abs(x - at)); }
        void main() {
          // The room behind one's back, in the glass: slanting bars of a pale light, which slide as the head moves.
          vec3 look = normalize(vWorld - cameraPosition);
          float slide = vWorld.x * 0.55 - look.x * 1.5 + vAt.y * 0.62;
          float bars = band(fract(slide * 0.42), 0.5, 0.11) + 0.6 * band(fract(slide * 0.42), 0.68, 0.04);
          float gleam = band(vAt.x + vAt.y * 0.6, uGleam, 0.22);
          // And its edge, green as the edge of thick glass is.
          float edge = min(min(vAt.x + uHalf.x, uHalf.x - vAt.x), min(vAt.y, uHalf.y - vAt.y));
          float rim = smoothstep(0.035, 0.0, edge);
          vec3 c = vec3(0.75, 0.92, 1.0) * (bars * 0.075 + gleam * 0.5) + vec3(0.35, 0.95, 0.75) * rim * (0.12 + 0.35 * vLit);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    pane1.renderOrder = 7; shine.renderOrder = 8;
    const group = new THREE.Group();
    for (const mesh of [pane1, shine]) { mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; group.add(mesh); }
    this.el.setObject3D('mesh', group);
  },

  tick() {
    const [a, b, c, d] = brightness();
    this.uniforms.uLit.value.set(a, b, c, d);
    // "The glass keeps us safe": a gleam runs across all the panes, twice.
    const t = stepSeconds();
    this.uniforms.uGleam.value = stepNumber() === 2 && t < 6.4 ? -1.6 + ((t % 3.2) / 1.5) * 4.2 : -9;
  },

  remove() {
    this.el.getObject3D('mesh').traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------ reptileboards */

const INK = '#26302c';
const round = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
/** A snake on the ground, as a child would draw one, but in a hurry to be nobody's friend or foe. */
function drawSnake(ctx, x, y, s, flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * flip, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const body = () => { ctx.beginPath(); ctx.moveTo(-95, 18); ctx.bezierCurveTo(-70, -22, -48, 52, -18, 12); ctx.bezierCurveTo(4, -22, 26, 44, 52, 6); ctx.bezierCurveTo(62, -14, 60, -40, 78, -46); };
  ctx.strokeStyle = '#2f6b35'; ctx.lineWidth = 27; body(); ctx.stroke();
  ctx.strokeStyle = '#6cb84a'; ctx.lineWidth = 19; body(); ctx.stroke();
  ctx.setLineDash([3, 17]); ctx.strokeStyle = '#f2d65c'; ctx.lineWidth = 8; body(); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#6cb84a'; ctx.strokeStyle = '#2f6b35'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(88, -50, 22, 14, -0.15, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(94, -54, 3.6, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#d6332b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(109, -50); ctx.lineTo(122, -49); ctx.lineTo(130, -55); ctx.moveTo(122, -49); ctx.lineTo(130, -43); ctx.stroke();
  ctx.restore();
}
/** An open hand, fingers up. */
function drawHand(ctx, x, y, s, turn = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s);
  ctx.fillStyle = '#b97a4e'; ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  for (const [fx, top, w] of [[-34, -78, 20], [-11, -94, 21], [13, -90, 21], [36, -70, 19]]) { round(ctx, fx - w / 2, top, w, 92, w / 2); ctx.fill(); ctx.stroke(); }
  ctx.save(); ctx.translate(-46, 18); ctx.rotate(-0.75); round(ctx, -11, -56, 22, 66, 11); ctx.fill(); ctx.stroke(); ctx.restore();
  round(ctx, -47, -14, 94, 84, 30); ctx.fill(); ctx.stroke();
  ctx.fillRect(-42, -10, 84, 30);
  ctx.restore();
}
/** Somebody: a round head, a body and legs. `arm` is where each hand is, from the shoulder. */
function drawPerson(ctx, x, y, s, { shirt, legs, hair = '#2a1d16', skin = '#b97a4e', stride = 0, arms = [[-26, 46], [26, 46]], long = false, flip = 1 }) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * flip, s);
  ctx.lineCap = 'round';
  ctx.strokeStyle = legs; ctx.lineWidth = 19; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 9, -62); ctx.lineTo(k * 9 + k * stride, -6); ctx.stroke(); }
  ctx.strokeStyle = skin; ctx.lineWidth = 13; arms.forEach(([ax, ay], i) => { const k = i ? 1 : -1; ctx.beginPath(); ctx.moveTo(k * 24, -124); ctx.lineTo(k * 24 + ax, -124 + ay); ctx.stroke(); });
  ctx.fillStyle = shirt; if (long) { ctx.beginPath(); ctx.moveTo(-26, -134); ctx.lineTo(26, -134); ctx.lineTo(40, -28); ctx.lineTo(-40, -28); ctx.closePath(); ctx.fill(); } else { round(ctx, -28, -136, 56, 82, 16); ctx.fill(); }
  ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0, -172, 33, 0, TAU); ctx.fill(); if (long) { round(ctx, -31, -176, 62, 52, 18); ctx.fill(); }
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -165, 26, 0, TAU); ctx.fill();
  ctx.fillStyle = INK; for (const k of [-9, 9]) { ctx.beginPath(); ctx.arc(k + 3, -168, 3.2, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(3, -159, 8, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.restore();
}
const cross = (ctx, W) => { ctx.strokeStyle = '#d6332b'; ctx.lineWidth = 24; ctx.beginPath(); ctx.arc(W / 2, W / 2, W * 0.4, 0, TAU); ctx.moveTo(W / 2 - W * 0.283, W / 2 - W * 0.283); ctx.lineTo(W / 2 + W * 0.283, W / 2 + W * 0.283); ctx.stroke(); };

const BOARDS = {
  /** We look: an eye. */
  look: (ctx, W) => {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(W * 0.14, W * 0.5); ctx.quadraticCurveTo(W * 0.5, W * 0.14, W * 0.86, W * 0.5); ctx.quadraticCurveTo(W * 0.5, W * 0.86, W * 0.14, W * 0.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a4a24'; ctx.beginPath(); ctx.arc(W / 2, W / 2, W * 0.15, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.arc(W / 2, W / 2, W * 0.075, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(W * 0.45, W * 0.44, W * 0.03, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2f9a4a'; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(W * 0.64, W * 0.79); ctx.lineTo(W * 0.73, W * 0.88); ctx.lineTo(W * 0.9, W * 0.68); ctx.stroke();
  },
  /** We do not knock: a fist at a pane, crossed out. */
  knock: (ctx, W) => {
    ctx.fillStyle = '#cfeaf0'; ctx.strokeStyle = '#5f8f8c'; ctx.lineWidth = 8; round(ctx, W * 0.6, W * 0.17, W * 0.15, W * 0.66, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b97a4e'; ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 7; round(ctx, W * 0.1, W * 0.5, W * 0.28, W * 0.15, 24); ctx.fill(); ctx.stroke();
    round(ctx, W * 0.3, W * 0.4, W * 0.24, W * 0.27, 34); ctx.fill(); ctx.stroke();
    for (let k = 0; k < 4; k += 1) { round(ctx, W * 0.46, W * (0.395 + k * 0.068), W * 0.115, W * 0.062, 14); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = '#e0913a'; ctx.lineWidth = 9; ctx.lineCap = 'round'; for (const [a, b, c, d] of [[0.6, 0.33, 0.65, 0.25], [0.56, 0.31, 0.57, 0.22], [0.6, 0.73, 0.65, 0.8]]) { ctx.beginPath(); ctx.moveTo(W * a, W * b); ctx.lineTo(W * c, W * d); ctx.stroke(); }
    cross(ctx, W);
  },
  /** Do not touch it: a hand reaching for a snake, crossed out. */
  touch: (ctx, W) => { drawSnake(ctx, W * 0.5, W * 0.68, 1.45); drawHand(ctx, W * 0.42, W * 0.34, 0.98, Math.PI * 0.9); cross(ctx, W); },
  /** Go away from it, slowly: a child walking off, its footprints behind it, the snake left where it was. */
  away: (ctx, W) => {
    drawSnake(ctx, W * 0.8, W * 0.74, 0.62, -1);
    ctx.fillStyle = '#8a7350'; for (let k = 0; k < 4; k += 1) { ctx.beginPath(); ctx.ellipse(W * (0.62 - k * 0.075), W * (0.83 + (k % 2) * 0.035), 13, 7, 0, 0, TAU); ctx.fill(); }
    drawPerson(ctx, W * 0.27, W * 0.84, 1.42, { shirt: '#e8590c', legs: '#2d5fa8', stride: 13, arms: [[-18, 40], [12, 44]], flip: -1 });
    ctx.strokeStyle = '#2f9a4a'; ctx.fillStyle = '#2f9a4a'; ctx.lineWidth = 20; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W * 0.68, W * 0.2); ctx.lineTo(W * 0.4, W * 0.2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W * 0.31, W * 0.2); ctx.lineTo(W * 0.43, W * 0.13); ctx.lineTo(W * 0.43, W * 0.27); ctx.fill();
  },
  /** Tell a grown-up: the child beside its mother, a picture of the snake in what it says. */
  tell: (ctx, W) => {
    drawPerson(ctx, W * 0.72, W * 0.9, 1.72, { shirt: '#7a3fb0', legs: '#7a3fb0', long: true, arms: [[-38, 74], [20, 60]] });
    drawPerson(ctx, W * 0.34, W * 0.9, 1.14, { shirt: '#e8590c', legs: '#2d5fa8', arms: [[-16, 42], [50, -6]] });
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 7; round(ctx, W * 0.07, W * 0.08, W * 0.43, W * 0.25, 34); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W * 0.27, W * 0.325); ctx.lineTo(W * 0.33, W * 0.41); ctx.lineTo(W * 0.36, W * 0.325); ctx.fill(); ctx.stroke(); ctx.fillRect(W * 0.275, W * 0.3, W * 0.085, W * 0.032);
    drawSnake(ctx, W * 0.275, W * 0.235, 0.66);
  },
};
const SHOWN = { 2: ['look', 'knock'], 7: ['touch', 'away', 'tell'] };

AFRAME.registerComponent('reptileboards', {
  schema: { step: { type: 'int', default: 7 }, y: { type: 'number', default: 1.5 }, z: { type: 'number', default: -2.1 }, size: { type: 'number', default: 0.9 } },

  init() {
    const { step, y, z, size } = this.data;
    const group = new THREE.Group();
    this.boards = PLAN.boards[step].map(([x, at], i) => {
      const map = painted(512, 512, (ctx, W) => { ctx.fillStyle = '#fbf3dd'; ctx.fillRect(0, 0, W, W); ctx.strokeStyle = '#6d4526'; ctx.lineWidth = 22; ctx.strokeRect(11, 11, W - 22, W - 22); BOARDS[SHOWN[step][i]](ctx, W); });
      const hold = new THREE.Group(); hold.position.set(x, PLAN.hall.high, z);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false }));
      const back = new THREE.Mesh(new THREE.BoxGeometry(size + 0.03, size + 0.03, 0.03), new THREE.MeshStandardMaterial({ color: '#6d4526', roughness: 0.9 }));
      const drop = PLAN.hall.high - y;
      face.position.set(0, -drop, 0.017); back.position.set(0, -drop, 0);
      const cords = new THREE.Mesh(mergeParts([-1, 1].map((s) => ({ geometry: new THREE.CylinderGeometry(0.008, 0.008, drop - size / 2, 5), matrix: place(s * size * 0.36, -(drop - size / 2) / 2, 0), color: '#c9ad7a' }))), flatMaterial());
      for (const m of [face, back, cords]) { m.userData.castShadow = false; m.userData.receiveShadow = false; }
      hold.add(face, back, cords); group.add(hold);
      return { hold, face, map, at, late: i };
    });
    this.el.setObject3D('mesh', group);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const t = stepSeconds();
    for (const { hold, face, at, late } of this.boards) {
      // Down in its place from the first; grey until it is spoken of, and then it lights and swings a little.
      const lit = smooth((t - at) / 0.4), since = t - at;
      face.material.color.setScalar(0.34 + 0.66 * lit);
      hold.rotation.x = since > 0 ? 0.11 * Math.sin(since * 5.2) * Math.exp(-since * 1.1) : 0.008 * Math.sin(t * 1.3 + late);
    }
  },

  remove() {
    this.el.getObject3D('mesh').traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    for (const { map } of this.boards) map.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------- tuckin */

AFRAME.registerComponent('tuckin', {
  // Its bones are set by its own movement first, and drawn in after.
  after: ['perform'],

  schema: {
    /** The animal, by its id, and the bones that go in, as their file names them. */
    of: { type: 'string' },
    bones: { type: 'array' },
    /** Seconds of the step it goes in and comes out at, and how long the going in takes. */
    during: { type: 'string', default: '4 7' },
    over: { type: 'number', default: 0.9 },
    /** How much of them is left out when they are in. */
    left: { type: 'number', default: 0.12 },
    /** Bones that peep out first: they come out this many seconds before the rest. */
    peep: { type: 'array', default: [] },
    early: { type: 'number', default: 1 },
  },

  tick() {
    if (!this.found) {
      const root = document.getElementById(this.data.of)?.getObject3D('mesh');
      if (!root) return;
      const find = (name) => root.getObjectByName(name.trim().replace(/\s/g, '_').replace(/[^\w-]/g, ''));
      this.found = this.data.bones.map((name) => ({ bone: find(name), peeps: this.data.peep.includes(name) })).filter((b) => b.bone);
      if (this.found.length < this.data.bones.length) console.warn('[tuckin] some bones were not found');
      [this.from, this.to] = this.data.during.trim().split(/\s+/).map(Number);
    }
    const { over, left, early } = this.data, t = stepSeconds();
    this.found.forEach(({ bone, peeps }, i) => {
      const inside = smooth((t - this.from - i * 0.05) / over) * (1 - smooth((t - this.to + (peeps ? early : -i * 0.12)) / (over * 1.5)));
      bone.scale.setScalar(1 - (1 - left) * inside);
    });
  },
});
