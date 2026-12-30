/**
 * The things of the means of communication lesson, built big, like toys.
 *
 * A letter, a post box and the postman's bicycle, a telephone, a mobile
 * phone, a radio, a television, a newspaper and a computer; and the drawing
 * of a flower the child has made for Nani, which is the news that goes from
 * one to the other all through the lesson. No maker's name or mark is on any
 * of them, and what looks like writing is only lines: nothing here is to be
 * read.
 *
 * Every thing stands with the middle of its foot at the origin and its front
 * to +z, in metres, at the size it is shown in its own step. The small ones of
 * the first and the last step are the same things made smaller.
 *
 * Registers nothing; sandeshnatak.js uses it.
 */

import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;

export const INK = {
  letter: '#d6336c', telephone: '#e0402f', mobile: '#2563c9', radio: '#d9620c',
  television: '#6b46c1', newspaper: '#3f4a5a', computer: '#0f8a8f', post: '#d92a21',
  paper: '#fffaf0', cream: '#fff2d8', dark: '#2b2f3a', metal: '#c3ccd6', gold: '#f7c531',
};

/* ------------------------------------------------------------- drawing -- */

export const box = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });
export const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 24) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });
export const ball = (r, x, y, z, color, turn = {}) => ({ geometry: new THREE.SphereGeometry(r, 16, 12), matrix: place(x, y, z, turn), color, shade: [0.88, 1.05] });
export const hoop = (r, thick, x, y, z, color, turn = {}, arc = TAU) => ({ geometry: new THREE.TorusGeometry(r, thick, 8, 28, arc), matrix: place(x, y, z, turn), color });

/** A box with round corners, `d` deep, its middle at the origin of the matrix. */
export function pad(w, h, d, r, x, y, z, color, turn = {}) {
  const s = new THREE.Shape(), a = w / 2, b = h / 2;
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false);
  s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false);
  s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false);
  const edge = Math.min(0.025, d * 0.25, r * 0.6);
  const geometry = new THREE.ExtrudeGeometry(s, { depth: d - edge * 2, bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 3, curveSegments: 6 });
  geometry.translate(0, 0, -(d - edge * 2) / 2);
  return { geometry, matrix: place(x, y, z, turn), color };
}

/** Parts as one thing of matte colour. */
export function made(parts, { casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}

/** A canvas and the picture made of it; `draw(paint)` paints it afresh. */
export function picture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const c = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const draw = (how) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; how(c, width, height); map.needsUpdate = true; };
  if (paint) draw(paint);
  return { map, draw };
}

/** A flat picture standing up: `lit` is paper, which the light falls on; not lit is a screen, which shines. */
export function sheet(w, h, map, { lit = true, side = THREE.FrontSide } = {}) {
  const material = lit
    ? new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0, side })
    : new THREE.MeshBasicMaterial({ map, side, toneMapped: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = lit;
  return mesh;
}

const group = (...things) => { const g = new THREE.Group(); g.add(...things); return g; };

/* ---------------------------------------------------- the flower drawing -- */

/** The flower the child draws, as a child draws one: `r` is a petal's reach; `k` is how much of it is drawn yet. */
export function flower(c, x, y, r, k = 1) {
  c.save();
  c.translate(x, y);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (k > 0) {
    const long = r * 2.1 * Math.min(1, k * 4);
    c.strokeStyle = '#2f9e44'; c.lineWidth = r * 0.17;
    c.beginPath(); c.moveTo(0, r * 2.2); c.quadraticCurveTo(r * 0.18, r * 2.2 - long / 2, 0, r * 2.2 - long); c.stroke();
  }
  if (k > 0.22) {
    c.fillStyle = '#40b558';
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.45, r * (1.55 - 0.12 * s), r * 0.44, r * 0.19, -s * 0.5, 0, TAU); c.fill(); }
  }
  const petals = Math.floor(Math.max(0, Math.min(1, (k - 0.3) / 0.6)) * 6 + 0.001);
  for (let i = 0; i < petals; i += 1) {
    const a = (i * TAU) / 6 - Math.PI / 2;
    c.beginPath(); c.arc(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.4, 0, TAU);
    c.fillStyle = i % 2 ? '#ff7fb0' : '#f7548f'; c.fill();
    c.lineWidth = r * 0.05; c.strokeStyle = '#c9286a'; c.stroke();
  }
  if (k > 0.25) {
    c.beginPath(); c.arc(0, 0, r * 0.36, 0, TAU); c.fillStyle = '#ffc928'; c.fill();
    c.lineWidth = r * 0.05; c.strokeStyle = '#d98a00'; c.stroke();
  }
  c.restore();
}

/** A row of make-believe writing: a wavy line. `k` is how much of it is written. */
function scribble(c, x, y, long, k, color = '#5b78c7', high = 7) {
  if (k <= 0) return;
  c.strokeStyle = color; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  const to = long * Math.min(1, k);
  for (let d = 0; d <= to; d += 4) c[d ? 'lineTo' : 'moveTo'](x + d, y + Math.sin(d * 0.16) * high * (0.6 + 0.4 * Math.sin(d * 0.045)));
  c.stroke();
}

/** The drawing by itself: what is handed to Nani at the end. */
export function drawing(w = 0.5, h = 0.6) {
  const p = picture(320, 384, (c, W, H) => {
    c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#8fc7ee'; c.lineWidth = 12; c.strokeRect(14, 14, W - 28, H - 28);
    flower(c, W / 2, H * 0.36, 92);
  });
  const front = sheet(w, h, p.map);
  front.position.z = 0.006;
  return group(front, made([box(w, h, 0.008, 0, 0, 0, INK.paper)], { takes: false }));
}

/* ----------------------------------------------------------- the letter -- */

/** The sheet the child writes on: three panels, the top and the bottom one folding over the middle. */
export function writingSheet(W = 0.74, H = 1.0) {
  const p = picture(384, 520);
  const third = H / 3;
  const panel = (i) => {
    const front = sheet(W, third, p.map), back = made([box(W, third, 0.004, 0, 0, -0.004, '#fff4dc')], { takes: false });
    const uv = front.geometry.getAttribute('uv');
    for (let n = 0; n < uv.count; n += 1) uv.setY(n, (uv.getY(n) + i) / 3);
    return group(front, back);
  };
  const mid = panel(1), top = new THREE.Group(), low = new THREE.Group();
  const topPanel = panel(2), lowPanel = panel(0);
  topPanel.position.y = third / 2; lowPanel.position.y = -third / 2;
  top.position.set(0, third / 2, 0); low.position.set(0, -third / 2, 0);
  top.add(topPanel); low.add(lowPanel);
  const g = group(mid, top, low);
  g.userData = {
    W, H, third,
    /** Draw it as far as it is written: the flower first, then the lines. */
    write(k) {
      const step = Math.round(k * 28) / 28;
      if (g.userData.k === step) return;
      g.userData.k = step;
      p.draw((c, w, h) => {
        c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#f3b9cd'; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24);
        flower(c, w / 2, 122, 78, Math.min(1, step / 0.55));
        for (let i = 0; i < 4; i += 1) scribble(c, 54, 342 + i * 40, i === 3 ? 150 : 276, (step - 0.55) / 0.45 * 4 - i);
      });
    },
    /** Where the pencil's point is, on the sheet, from its middle. */
    point(k, out) {
      if (k < 0.55) {
        const a = k * 34;
        return out.set(Math.cos(a) * 0.12, H * (0.265 - 0.1 * (1 - k / 0.55)) + Math.sin(a) * 0.08, 0.01);
      }
      const row = Math.min(3.99, ((k - 0.55) / 0.45) * 4), i = Math.floor(row);
      return out.set(-W * 0.36 + (row - i) * W * 0.7, H * (0.5 - (342 + i * 40) / 520), 0.01);
    },
    /** 0 is open, 1 is folded in three. */
    fold(k) {
      const a = Math.max(0, Math.min(1, k * 1.7)), b = Math.max(0, Math.min(1, k * 1.7 - 0.7));
      low.rotation.x = -Math.PI * 0.985 * a;
      top.rotation.x = Math.PI * 0.97 * b;
      low.position.z = 0.004; top.position.z = 0.01;
    },
  };
  return g;
}

export function pencil() {
  // Its point at the origin, the rest going up and to the child's left.
  const g = new THREE.Group();
  g.add(made([
    { geometry: new THREE.ConeGeometry(0.03, 0.08, 8), matrix: place(0, 0.04, 0, { rx: Math.PI }), color: '#f2c79a' },
    { geometry: new THREE.ConeGeometry(0.012, 0.03, 8), matrix: place(0, 0.015, 0, { rx: Math.PI }), color: '#2b2f3a' },
    drum(0.03, 0.03, 0.3, 0, 0.23, 0, '#2f9e44', {}, 8), drum(0.031, 0.031, 0.04, 0, 0.4, 0, INK.metal, {}, 8), drum(0.03, 0.03, 0.05, 0, 0.44, 0, '#f27a9a', {}, 10),
  ], { takes: false }));
  return g;
}

/** An envelope, its middle at the origin: the flap's two lines, a stamp, and the flower drawn on it. */
export function envelope(W = 0.86, H = 0.6, stamp = false) {
  const p = picture(516, 360, (c, w, h) => {
    c.fillStyle = '#ffe9bd'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#c0904e'; c.lineWidth = 8; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(6, 8); c.lineTo(w / 2, h * 0.5); c.lineTo(w - 6, 8); c.stroke();
    c.lineWidth = 22; c.strokeStyle = '#d6246a'; c.strokeRect(10, 10, w - 20, h - 20);
    c.save(); c.beginPath(); c.arc(w / 2, h * 0.52, 118, 0, TAU); c.fillStyle = '#fffdf6'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#f3b9cd'; c.stroke(); c.restore();
    flower(c, w / 2, h * 0.42, 56);
    if (stamp) {
      // The stamp, in its corner: a white edge with teeth, and a little sun on blue.
      const x = w - 116, y = 32, a = 84, b = 96;
      c.fillStyle = '#ffffff'; c.strokeStyle = '#b98a94'; c.lineWidth = 5; c.setLineDash([7, 5]); c.fillRect(x, y, a, b); c.strokeRect(x, y, a, b); c.setLineDash([]);
      c.fillStyle = '#4a9be0'; c.fillRect(x + 11, y + 11, a - 22, b - 22);
      c.beginPath(); c.arc(x + a / 2, y + b / 2, 20, 0, TAU); c.fillStyle = '#ffd23f'; c.fill();
    }
  });
  const front = sheet(W, H, p.map);
  front.position.z = 0.0165;
  return group(front, made([box(W, H, 0.03, 0, 0, 0, '#fff0d0')], { takes: false }));
}

/** The post box: round, red, with a slot high in its front and a little door low in it. */
export function postBox(H = 1.42) {
  const r = 0.33, red = INK.post, deep = '#b41f18';
  const slot = H * 0.72;
  const g = group(made([
    drum(r * 1.12, r * 1.16, 0.12, 0, 0.06, 0, INK.dark, {}, 32),
    drum(r, r, H - 0.34, 0, 0.12 + (H - 0.34) / 2, 0, red, {}, 32),
    drum(r * 1.16, r * 1.16, 0.07, 0, H - 0.2, 0, deep, {}, 32),
    { geometry: new THREE.SphereGeometry(r * 1.12, 28, 10, 0, TAU, 0, Math.PI / 2), matrix: place(0, H - 0.165, 0, { sy: 0.46 }), color: red, shade: [0.95, 1.05] },
    pad(0.5, 0.17, 0.09, 0.05, 0, slot, r - 0.015, deep),
    pad(0.4, 0.065, 0.02, 0.03, 0, slot, r + 0.032, '#1d1013'),
    // The white plate with a picture of a letter on it.
    pad(0.3, 0.22, 0.03, 0.03, 0, slot - 0.27, r, '#ffffff'),
  ], { takes: false }));
  const mark = picture(150, 110, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.strokeStyle = red; c.lineWidth = 9; c.lineJoin = 'round';
    c.strokeRect(20, 18, w - 40, h - 36); c.beginPath(); c.moveTo(20, 18); c.lineTo(w / 2, 64); c.lineTo(w - 20, 18); c.stroke();
  });
  const plate = sheet(0.26, 0.19, mark.map);
  plate.position.set(0, slot - 0.27, r + 0.018);
  const door = new THREE.Group();
  door.position.set(-0.17, 0.36, r - 0.02);
  door.add(made([pad(0.34, 0.34, 0.05, 0.04, 0.17, 0, 0, deep), ball(0.026, 0.29, 0, 0.035, INK.gold)], { takes: false }));
  g.add(plate, door);
  g.userData = { slot, r, H, door };
  return g;
}

/* ---------------------------------------------------------- the bicycle -- */

export const BIKE = { wheel: 0.3, back: -0.5, front: 0.52, seat: 0.79, crank: 0.27, arm: 0.1, bar: [0.98, 0.3] };

/** A bicycle that goes towards +z. `userData` has what turns. */
export function bicycle(color = '#1f7a4d') {
  const { wheel, back, front, seat, crank, bar } = BIKE;
  const t = 0.024;
  const frame = made([
    rod([0, crank, 0], [0, wheel, back], t, color, 10), rod([0, crank, 0], [0, seat - 0.06, -0.2], t, color, 10),
    rod([0, wheel, back], [0, seat - 0.16, -0.16], t * 0.8, color, 10),
    rod([0, crank, 0], [0, 0.76, 0.35], t, color, 10), rod([0, seat - 0.16, -0.16], [0, 0.8, 0.34], t, color, 10),
    rod([0, wheel, front], [0, bar[0], bar[1]], t, color, 10),
    rod([-0.25, bar[0], bar[1] - 0.04], [0.25, bar[0], bar[1] - 0.04], t * 0.8, INK.metal, 10),
    rod([-0.25, bar[0], bar[1] - 0.14], [-0.25, bar[0], bar[1] - 0.02], t * 1.25, INK.dark, 10), rod([0.25, bar[0], bar[1] - 0.14], [0.25, bar[0], bar[1] - 0.02], t * 1.25, INK.dark, 10),
    ball(0.12, 0, seat - 0.03, -0.21, '#5a3a24', { sy: 0.4, sz: 1.3 }),
    // The basket in front: an open box of cane.
    box(0.36, 0.02, 0.26, 0, 0.74, 0.55, '#c98b46'), box(0.36, 0.22, 0.02, 0, 0.84, 0.68, '#dba05a'), box(0.36, 0.22, 0.02, 0, 0.84, 0.42, '#dba05a'),
    box(0.02, 0.22, 0.26, -0.17, 0.84, 0.55, '#e0aa66'), box(0.02, 0.22, 0.26, 0.17, 0.84, 0.55, '#e0aa66'),
    ball(0.045, 0, 0.86, 0.72, '#ffe9a0'),
  ]);
  const g = group(frame), wheels = [];
  for (const z of [back, front]) {
    const parts = [hoop(wheel - 0.03, 0.03, 0, 0, 0, INK.dark, { ry: Math.PI / 2 }), drum(0.04, 0.04, 0.06, 0, 0, 0, INK.metal, { rz: Math.PI / 2 }, 12)];
    for (let i = 0; i < 6; i += 1) parts.push(rod([0, -Math.cos(i * 0.5236) * (wheel - 0.04), -Math.sin(i * 0.5236) * (wheel - 0.04)], [0, Math.cos(i * 0.5236) * (wheel - 0.04), Math.sin(i * 0.5236) * (wheel - 0.04)], 0.006, INK.metal, 5));
    const one = made(parts);
    one.position.set(0, wheel, z);
    wheels.push(one); g.add(one);
  }
  const cranks = made([
    drum(0.07, 0.07, 0.02, 0, 0, 0, INK.metal, { rz: Math.PI / 2 }, 16),
    rod([-0.06, 0, 0], [-0.06, BIKE.arm, 0], 0.012, INK.metal, 6), rod([0.06, 0, 0], [0.06, -BIKE.arm, 0], 0.012, INK.metal, 6),
    box(0.1, 0.025, 0.07, -0.1, BIKE.arm, 0, INK.dark), box(0.1, 0.025, 0.07, 0.1, -BIKE.arm, 0, INK.dark),
  ]);
  cranks.position.set(0, crank, 0);
  g.add(cranks);
  g.userData = { wheels, cranks };
  return g;
}

/* --------------------------------------------------------- the telephone -- */

/** The part that is held: a bar with a round cup at each end, its middle at the origin, lying along x, the cups down. */
export function receiver(color = INK.telephone, long = 0.86) {
  const half = long / 2 - 0.12;
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-half, 0, 0), new THREE.Vector3(0, 0.17, 0), new THREE.Vector3(half, 0, 0));
  const parts = [{ geometry: new THREE.TubeGeometry(curve, 14, 0.062, 10), matrix: place(0, 0, 0), color }];
  for (const s of [-1, 1]) parts.push(ball(0.078, s * half, 0, 0, color), drum(0.095, 0.135, 0.1, s * half, -0.05, 0, color), drum(0.105, 0.105, 0.012, s * half, -0.104, 0, INK.dark));
  return made(parts, { takes: false });
}

/** The telephone without its receiver: `userData.rest` is where that lies. */
export function telephone() {
  const color = INK.telephone, deep = '#b92c1e', W = 1.0;
  const side = new THREE.Shape();
  side.moveTo(-0.4, 0.06); side.lineTo(0.44, 0.06); side.lineTo(0.44, 0.17); side.lineTo(0.02, 0.72); side.lineTo(-0.34, 0.72); side.lineTo(-0.4, 0.06);
  const body = new THREE.ExtrudeGeometry(side, { depth: W - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4 });
  body.translate(0, 0, -(W - 0.08) / 2);
  // Drawn from the side (x is forward): turned so that forward is +z.
  const parts = [{ geometry: body, matrix: place(0, 0, 0, { ry: -Math.PI / 2 }), color }];
  for (const x of [-0.38, 0.38]) for (const z of [-0.28, 0.34]) parts.push(drum(0.06, 0.05, 0.06, x, 0.0, z, INK.dark, {}, 12));
  for (const s of [-1, 1]) parts.push(box(0.16, 0.12, 0.2, s * 0.3, 0.8, -0.16, deep), box(0.16, 0.08, 0.05, s * 0.3, 0.88, -0.05, deep), box(0.16, 0.08, 0.05, s * 0.3, 0.88, -0.27, deep));
  const g = group(made(parts));
  // The dial: a cream round with ten finger holes, on the sloping front.
  const dial = new THREE.Group();
  const holes = [drum(0.33, 0.33, 0.03, 0, 0, 0, INK.cream, { rx: Math.PI / 2 }, 40), drum(0.13, 0.13, 0.05, 0, 0, 0.005, INK.gold, { rx: Math.PI / 2 }, 28)];
  for (let i = 0; i < 10; i += 1) { const a = -0.9 + i * 0.56; holes.push(drum(0.05, 0.05, 0.012, Math.cos(a) * 0.235, Math.sin(a) * 0.235, 0.013, '#8a2318', { rx: Math.PI / 2 }, 16)); }
  dial.add(made(holes));
  dial.position.set(0, 0.46, 0.275);
  dial.rotation.x = -(Math.PI / 2 - Math.atan2(0.55, 0.42));
  g.add(dial);
  g.userData = { rest: new THREE.Vector3(0, 0.98, -0.16), dial, plug: new THREE.Vector3(-0.5, 0.24, -0.05) };
  return g;
}

/** A curly cord from one place to another, hanging down between them. `lay(a, b)` puts it there. */
export function curlyCord(color = '#c93526', turns = 22) {
  const RINGS = turns * 9, SIDES = 5, thick = 0.013, wide = 0.036;
  const places = new Float32Array((RINGS + 1) * SIDES * 3), normals = new Float32Array(places.length);
  const index = [];
  for (let i = 0; i < RINGS; i += 1) for (let j = 0; j < SIDES; j += 1) {
    const a = i * SIDES + j, b = i * SIDES + ((j + 1) % SIDES);
    index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(places, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.7, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  mesh.userData.receiveShadow = false;
  const p = new THREE.Vector3(), q = new THREE.Vector3(), along = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3();
  const FRONT = new THREE.Vector3(0, 0, 1);
  mesh.userData.lay = (a, b, sag = 0.3) => {
    const on = (k, out) => { out.lerpVectors(a, b, k); out.y -= sag * 4 * k * (1 - k); return out; };
    for (let i = 0; i <= RINGS; i += 1) {
      const k = i / RINGS, w = k * turns * TAU;
      on(k, p); on(Math.min(1, k + 0.01), q); if (k > 0.99) { on(k - 0.01, q); along.subVectors(p, q); } else along.subVectors(q, p);
      along.normalize();
      u.crossVectors(FRONT, along).normalize(); v.crossVectors(along, u);
      const cw = Math.cos(w), sw = Math.sin(w);
      p.addScaledVector(u, wide * cw).addScaledVector(v, wide * sw);
      // Round the wire: outwards from the coil, and along the cord.
      n.copy(u).multiplyScalar(cw).addScaledVector(v, sw);
      for (let j = 0; j < SIDES; j += 1) {
        const f = (j / SIDES) * TAU, o = (i * SIDES + j) * 3;
        const nx = n.x * Math.cos(f) + along.x * Math.sin(f), ny = n.y * Math.cos(f) + along.y * Math.sin(f), nz = n.z * Math.cos(f) + along.z * Math.sin(f);
        places[o] = p.x + nx * thick; places[o + 1] = p.y + ny * thick; places[o + 2] = p.z + nz * thick;
        normals[o] = nx; normals[o + 1] = ny; normals[o + 2] = nz;
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
  };
  return mesh;
}

/* ------------------------------------------------------------ the mobile -- */

/** A mobile phone, 1 high, its middle at the origin: a bright screen of coloured squares. */
export function mobile() {
  const p = picture(256, 480, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#bfe6ff'); g.addColorStop(1, '#fdf1ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    flower(c, w / 2, 120, 58);
    const colors = ['#ff6b6b', '#ffb52e', '#40b558', '#2f9bea', '#8a63e0', '#f7548f'];
    colors.forEach((color, i) => {
      const x = 30 + (i % 3) * 70, y = 285 + Math.floor(i / 3) * 78;
      c.fillStyle = color; c.beginPath(); c.roundRect(x, y, 56, 56, 15); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath();
      if (i % 3 === 0) c.arc(x + 28, y + 28, 13, 0, TAU); else if (i % 3 === 1) c.roundRect(x + 16, y + 16, 24, 24, 5); else { c.moveTo(x + 28, y + 14); c.lineTo(x + 43, y + 41); c.lineTo(x + 13, y + 41); }
      c.fill();
    });
  });
  const front = sheet(0.46, 0.86, p.map, { lit: false });
  front.position.z = 0.043;
  return group(made([pad(0.54, 1, 0.08, 0.075, 0, 0, 0, INK.mobile), box(0.02, 0.12, 0.03, 0.272, 0.18, 0, '#1b4b9c'), ball(0.018, 0, 0.462, 0.036, INK.dark, { sz: 0.4 }), pad(0.17, 0.17, 0.02, 0.05, -0.12, 0.33, -0.045, '#1b4b9c')], { takes: false }), front);
}

/* ------------------------------------------------------------- the radio -- */

export function radio() {
  const W = 1.5, H = 0.92, D = 0.42, color = '#f07f1e', deep = '#c65a0a';
  const F = D / 2;
  const g = group(made([
    pad(W, H, D, 0.11, 0, H / 2 + 0.05, 0, color),
    pad(W - 0.14, H - 0.14, 0.03, 0.07, 0, H / 2 + 0.05, F, INK.cream),
    // The window the needle goes along.
    pad(0.66, 0.2, 0.03, 0.03, -0.3, H * 0.77 + 0.04, F + 0.014, '#ffe08a'),
    ...[...Array(9)].map((_, i) => box(0.012, i % 2 ? 0.05 : 0.09, 0.006, -0.57 + i * 0.0675, H * 0.77 + 0.07, F + 0.032, '#8a5a1a')),
    // The handle, and the little feet.
    hoop(0.42, 0.034, 0, H + 0.02, 0, deep, { sy: 0.5 }, Math.PI),
    ...[-1, 1].flatMap((s) => [drum(0.05, 0.05, 0.06, s * 0.58, 0.03, 0.08, INK.dark), drum(0.05, 0.05, 0.06, s * 0.58, 0.03, -0.1, INK.dark)]),
    rod([0.62, H + 0.02, -0.12], [0.86, H + 0.52, -0.16], 0.012, INK.metal, 8), ball(0.028, 0.86, H + 0.52, -0.16, INK.metal),
  ]));
  const speaker = made([
    drum(0.31, 0.31, 0.03, 0, 0, 0, deep, { rx: Math.PI / 2 }, 40), drum(0.265, 0.265, 0.02, 0, 0, 0.012, '#5a3a24', { rx: Math.PI / 2 }, 40),
    ...[...Array(19)].map((_, i) => { const n = i ? (i < 7 ? 6 : 12) : 1, r = i ? (i < 7 ? 0.095 : 0.19) : 0, a = (i * TAU) / n; return drum(0.027, 0.027, 0.012, Math.cos(a) * r, Math.sin(a) * r, 0.022, '#e9b27a', { rx: Math.PI / 2 }, 10); }),
  ]);
  speaker.position.set(0.38, H * 0.44 + 0.05, F + 0.016);
  const knob = (x, r) => { const k = made([drum(r, r, 0.08, 0, 0, 0.04, deep, { rx: Math.PI / 2 }, 24), box(0.022, r * 0.8, 0.02, 0, r * 0.45, 0.082, '#ffffff')]); k.position.set(x, H * 0.3 + 0.04, F + 0.012); return k; };
  const turner = knob(-0.5, 0.125), other = knob(-0.14, 0.095);
  const needle = made([box(0.022, 0.17, 0.012, 0, 0, 0, '#d92a21')], { casts: false });
  needle.position.set(-0.55, H * 0.77 + 0.04, F + 0.036);
  g.add(speaker, turner, other, needle);
  g.userData = { speaker, turner, needle, W, H, F };
  return g;
}

/** A note of music, about 0.24 high. */
export function note(color, double) {
  const parts = [ball(0.055, 0, 0, 0, color, { sx: 1.25, sy: 0.9, sz: 0.6, rz: 0.35 }), box(0.02, 0.21, 0.02, 0.058, 0.115, 0, color)];
  if (double) parts.push(ball(0.055, 0.17, 0.02, 0, color, { sx: 1.25, sy: 0.9, sz: 0.6, rz: 0.35 }), box(0.02, 0.21, 0.02, 0.228, 0.135, 0, color), box(0.19, 0.045, 0.022, 0.143, 0.23, 0, color, { rz: 0.12 }));
  else parts.push(box(0.09, 0.04, 0.02, 0.1, 0.19, 0, color, { rz: -0.6 }));
  return made(parts, { casts: false, takes: false });
}

/* -------------------------------------------------------- the television -- */

const NEWS = 'news', STORY = 'story', CARTOON = 'cartoon';

function face(c, x, y, r, skin, mouth) {
  c.fillStyle = skin; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = '#2b1a12';
  for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * 0.38, y - r * 0.05, r * 0.11, 0, TAU); c.fill(); }
  c.beginPath(); c.fillStyle = '#8a2a1c'; c.strokeStyle = '#8a2a1c'; c.lineWidth = r * 0.09; c.lineCap = 'round';
  if (mouth > 0) { c.ellipse(x, y + r * 0.36, r * 0.27, r * 0.24 * mouth, 0, 0, Math.PI); c.fill(); } else { c.arc(x, y + r * 0.2, r * 0.32, 0.35, Math.PI - 0.35); c.stroke(); }
}

const SHOWS = {
  /** A newsreader at a desk, a picture of the day beside her. */
  [NEWS](c, w, h, t) {
    c.fillStyle = '#2f6fc4'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#5a95e2'; c.fillRect(0, 0, w, h * 0.12);
    c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(w * 0.57, h * 0.2, w * 0.36, h * 0.42, 14); c.fill();
    c.fillStyle = '#bfe6ff'; c.fillRect(w * 0.59, h * 0.235, w * 0.32, h * 0.35);
    c.fillStyle = '#ffc928'; c.beginPath(); c.arc(w * 0.83, h * 0.33, 19, 0, TAU); c.fill();
    c.fillStyle = '#51b368'; c.beginPath(); c.ellipse(w * 0.72, h * 0.62, w * 0.13, h * 0.13, 0, Math.PI, TAU); c.fill(); c.fillRect(w * 0.59, h * 0.555, w * 0.32, h * 0.03);
    const x = w * 0.3, y = h * 0.38, nod = Math.sin(t * 5) * 2;
    c.fillStyle = '#2b1a12'; c.beginPath(); c.arc(x, y - 6 + nod, 56, 0, TAU); c.fill(); c.beginPath(); c.roundRect(x - 56, y - 6 + nod, 112, 66, 22); c.fill();
    c.fillStyle = '#e0457b'; c.beginPath(); c.roundRect(x - 78, y + 62, 156, 130, 36); c.fill();
    c.fillStyle = '#e0a878'; c.fillRect(x - 15, y + 36, 30, 34);
    face(c, x, y + nod, 45, '#e8b385', 0.35 + 0.65 * Math.abs(Math.sin(t * 9)));
    c.fillStyle = '#2b1a12'; c.beginPath(); c.arc(x, y - 18 + nod, 47, Math.PI * 1.06, Math.PI * 1.94); c.fill();
    c.fillStyle = '#f4d9a6'; c.fillRect(0, h * 0.78, w, h * 0.22); c.fillStyle = '#d9a95c'; c.fillRect(0, h * 0.78, w, 12);
    c.fillStyle = '#ffffff'; c.save(); c.translate(w * 0.32, h * 0.8); c.rotate(-0.05); c.fillRect(-46, -14, 92, 26); c.restore();
  },
  /** A storybook lies open, and a castle stands up out of it. */
  [STORY](c, w, h, t) {
    c.fillStyle = '#39307a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i += 1) { c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i * 2); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc((i * 83 + 30) % w, (i * 47 + 14) % (h * 0.55), 3 + (i % 3), 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(w * 0.85, h * 0.2, 26, 0, TAU); c.fill();
    const up = Math.min(1, t * 1.8), base = h * 0.74;
    c.save(); c.translate(w / 2, base); c.scale(1, up);
    c.fillStyle = '#f7a8c4'; c.fillRect(-74, -98, 148, 98);
    c.fillStyle = '#ffc6d9'; for (const x of [-106, 70]) c.fillRect(x, -132, 38, 132); c.fillRect(-26, -152, 52, 152);
    c.fillStyle = '#7b57c8'; for (const [x, y, r] of [[-87, -132, 28], [89, -132, 28], [0, -152, 36]]) { c.beginPath(); c.moveTo(x - r, y); c.lineTo(x, y - r * 1.5); c.lineTo(x + r, y); c.fill(); }
    c.fillStyle = '#6b3f2a'; c.beginPath(); c.arc(0, -28, 17, Math.PI, 0); c.lineTo(17, 0); c.lineTo(-17, 0); c.fill();
    c.fillStyle = '#fff1b8'; for (const [x, y] of [[-87, -92], [89, -92], [0, -108], [-46, -62], [46, -62]]) { c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); }
    c.restore();
    c.fillStyle = '#c2453a'; c.beginPath(); c.moveTo(w * 0.08, h * 0.95); c.lineTo(w * 0.16, h * 0.7); c.lineTo(w * 0.84, h * 0.7); c.lineTo(w * 0.92, h * 0.95); c.fill();
    c.fillStyle = '#fffaf0';
    c.beginPath(); c.moveTo(w * 0.11, h * 0.91); c.lineTo(w * 0.18, h * 0.71); c.quadraticCurveTo(w * 0.36, h * 0.67, w * 0.5, h * 0.75); c.lineTo(w * 0.5, h * 0.95); c.quadraticCurveTo(w * 0.34, h * 0.86, w * 0.11, h * 0.91); c.fill();
    c.beginPath(); c.moveTo(w * 0.89, h * 0.91); c.lineTo(w * 0.82, h * 0.71); c.quadraticCurveTo(w * 0.64, h * 0.67, w * 0.5, h * 0.75); c.lineTo(w * 0.5, h * 0.95); c.quadraticCurveTo(w * 0.66, h * 0.86, w * 0.89, h * 0.91); c.fill();
    c.strokeStyle = '#d8c7a4'; c.lineWidth = 4; c.beginPath(); c.moveTo(w * 0.5, h * 0.75); c.lineTo(w * 0.5, h * 0.95); c.stroke();
  },
  /** A round orange cat plays with a ball of wool, and it keeps landing on his head. */
  [CARTOON](c, w, h, t) {
    c.fillStyle = '#ffe27a'; c.fillRect(0, 0, w, h);
    c.save(); c.translate(w / 2, h * 0.5); c.rotate(t * 0.25); c.fillStyle = '#ffd24a';
    for (let i = 0; i < 9; i += 1) { c.rotate(TAU / 9); c.beginPath(); c.moveTo(0, 0); c.lineTo(500, -90); c.lineTo(500, 90); c.fill(); } c.restore();
    c.fillStyle = '#6cc070'; c.fillRect(0, h * 0.84, w, h * 0.16);
    const beat = Math.abs(Math.sin(t * 4)), x = w / 2 + Math.sin(t * 2) * 46, y = h * 0.52 - beat * 16, lean = Math.sin(t * 4) * 0.12;
    c.save(); c.translate(x, y); c.rotate(lean);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#e8821e'; c.lineWidth = 22; c.beginPath(); c.moveTo(52, 84); c.quadraticCurveTo(128, 70, 108 + Math.sin(t * 8) * 16, 8); c.stroke();
    c.fillStyle = '#f79a35'; c.beginPath(); c.ellipse(0, 78, 58, 50, 0, 0, TAU); c.fill();
    c.fillStyle = '#fff0d6'; c.beginPath(); c.ellipse(0, 86, 34, 32, 0, 0, TAU); c.fill();
    c.fillStyle = '#f79a35'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 30, 124, 24, 13, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(s * 72, -34); c.lineTo(s * 62, -96); c.lineTo(s * 18, -62); c.fill(); }
    c.strokeStyle = '#f79a35'; c.lineWidth = 20; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 46, 60); c.lineTo(s * 92, 18 - 26 * Math.sin(t * 8 + s)); c.stroke(); }
    c.beginPath(); c.ellipse(0, -16, 82, 66, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffb9c6'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 62, -44); c.lineTo(s * 57, -80); c.lineTo(s * 33, -60); c.fill(); }
    c.fillStyle = '#ffffff'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 29, -28, 21, 25, 0, 0, TAU); c.fill(); }
    c.fillStyle = '#20140e'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 29 + Math.sin(t * 4) * 7, -26, 11, 0, TAU); c.fill(); }
    c.fillStyle = '#e0457b'; c.beginPath(); c.ellipse(0, -4, 10, 7, 0, 0, TAU); c.fill();
    c.fillStyle = '#8a2318'; c.beginPath(); c.ellipse(0, 10, 30, 14 + 16 * beat, 0, 0, Math.PI); c.fill();
    c.strokeStyle = '#8a4a12'; c.lineWidth = 4; for (const s of [-1, 1]) for (const d of [-7, 7]) { c.beginPath(); c.moveTo(s * 48, 2 + d * 0.4); c.lineTo(s * 96, d * 1.8); c.stroke(); }
    c.restore();
    c.fillStyle = '#4a86e0'; c.beginPath(); c.arc(x + lean * 90, y - 104 - Math.abs(Math.cos(t * 4)) * 34 + 8, 21, 0, TAU); c.fill();
  },
};

/** The television: `userData.show(kind, t)` puts a programme on it. */
export function television() {
  const W = 1.84, H = 1.22, D = 0.34, color = '#8a63d2', deep = '#5b3aa6';
  const p = picture(480, 320);
  const g = group(made([
    pad(W, H, D, 0.12, 0, H / 2 + 0.12, 0, color),
    pad(1.5, H - 0.12, 0.04, 0.08, -0.11, H / 2 + 0.12, D / 2, '#2b2440'),
    drum(0.085, 0.085, 0.08, 0.775, H * 0.74 + 0.1, D / 2 + 0.03, INK.gold, { rx: Math.PI / 2 }), drum(0.085, 0.085, 0.08, 0.775, H * 0.53 + 0.1, D / 2 + 0.03, '#ffffff', { rx: Math.PI / 2 }),
    ...[0, 1, 2, 3].map((i) => box(0.16, 0.022, 0.02, 0.775, 0.26 + i * 0.055, D / 2 + 0.01, deep)),
    ...[-1, 1].map((s) => rod([s * 0.6, 0, 0.06], [s * 0.5, 0.16, 0], 0.04, deep, 10)),
  ]));
  const screen = sheet(1.4, 0.98, p.map, { lit: false });
  screen.position.set(-0.11, H / 2 + 0.12, D / 2 + 0.026);
  g.add(screen);
  let last = null;
  g.userData.show = (kind, t) => {
    const stamp = kind ? `${kind}${Math.floor(t * 15)}` : 'off';
    if (stamp === last) return;
    last = stamp;
    p.draw((c, w, h) => { if (kind) SHOWS[kind](c, w, h, t); else { c.fillStyle = '#4b4564'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.5, 0); c.lineTo(w * 0.2, h); c.lineTo(0, h); c.fill(); } });
  };
  g.userData.show(null, 0);
  g.userData.H = H + 0.12;
  return g;
}

/* --------------------------------------------------------- the newspaper -- */

function newsPage(first) {
  return picture(420, 600, (c, w, h) => {
    c.fillStyle = '#fbf8ef'; c.fillRect(0, 0, w, h);
    const lines = (x, y, wide, n) => { c.fillStyle = '#8b919c'; for (let i = 0; i < n; i += 1) c.fillRect(x, y + i * 19, i === n - 1 ? wide * 0.6 : wide, 8); };
    if (first) {
      c.fillStyle = '#3f4a5a'; c.beginPath(); c.roundRect(34, 34, w - 68, 58, 8); c.fill();
      c.fillStyle = '#d9dde3'; c.fillRect(34, 106, w - 68, 6);
      c.fillStyle = '#bfe6ff'; c.fillRect(34, 130, w - 68, 214);
      c.fillStyle = '#ffc928'; c.beginPath(); c.arc(w - 108, 186, 28, 0, TAU); c.fill();
      c.fillStyle = '#7cc88a'; c.beginPath(); c.ellipse(w * 0.35, 350, 160, 74, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#58b26c'; c.beginPath(); c.ellipse(w * 0.78, 350, 120, 52, 0, Math.PI, TAU); c.fill();
      c.fillStyle = '#fbf8ef'; c.fillRect(0, 344, w, 40);
      flower(c, w * 0.36, 214, 38);
      c.fillStyle = '#fbf8ef'; c.fillRect(34, 344, w - 68, 24);
      lines(34, 384, 164, 10); lines(222, 384, 164, 10);
    } else {
      c.fillStyle = '#6b7686'; c.beginPath(); c.roundRect(34, 34, 210, 30, 6); c.fill();
      lines(34, 88, 164, 11); lines(222, 88, 164, 11);
      c.fillStyle = '#a9dcff'; c.fillRect(34, 316, w - 68, 154);
      // A kite.
      c.save(); c.translate(w / 2, 388); c.rotate(0.3);
      c.fillStyle = '#f2542f'; c.beginPath(); c.moveTo(0, -58); c.lineTo(50, 0); c.lineTo(0, 58); c.lineTo(-50, 0); c.fill();
      c.fillStyle = '#ffc928'; c.beginPath(); c.moveTo(0, -58); c.lineTo(50, 0); c.lineTo(0, 0); c.fill(); c.beginPath(); c.moveTo(0, 58); c.lineTo(-50, 0); c.lineTo(0, 0); c.fill();
      c.strokeStyle = '#3f4a5a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 58); c.quadraticCurveTo(24, 76, 6, 92); c.stroke();
      c.restore();
      lines(34, 492, w - 68, 4);
    }
  });
}

/** A newspaper, its middle at the origin: two pages on one fold. `userData.open(k)`: 0 shut, 1 open wide. */
export function newspaper(W = 0.76, H = 1.0) {
  const g = new THREE.Group(), halves = [];
  for (const s of [-1, 1]) {
    const half = new THREE.Group(), front = sheet(W, H, newsPage(s > 0).map);
    front.position.set(s * W / 2, 0, 0.006);
    half.add(front, made([box(W, H, 0.008, s * W / 2, 0, 0, '#f1ecdd')], { takes: false }));
    halves.push(half); g.add(half);
  }
  g.userData.open = (k) => {
    // The page on the left folds away behind the other one.
    halves[0].rotation.y = (1 - k) * Math.PI * 0.985 * -1 - 0.13 * k;
    halves[1].rotation.y = 0.13 * k;
    halves[0].position.z = -0.012 * (1 - k);
  };
  // A dark edge all round, for when it stands small on something pale: `edge(true)` shows it.
  const rims = halves.map((half, i) => { const m = made([box(W + 0.05, H + 0.1, 0.006, (i ? 1 : -1) * (W / 2 + 0.025), 0, -0.006, '#3f4a5a')], { casts: false, takes: false }); m.visible = false; half.add(m); return m; });
  g.userData.edge = (on) => { for (const m of rims) m.visible = on; };
  g.userData.open(1);
  g.userData.W = W;
  return g;
}

/* ---------------------------------------------------------- the computer -- */

/** The screen of a computer: an email being written, its envelope with the flower, and then only the page it left. */
function mail(c, w, h, { write = 1, gone = false, pop = 1, sent = 0 }) {
  c.fillStyle = '#e4f6f7'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#17a0a6'; c.fillRect(0, 0, w, h * 0.12);
  c.fillStyle = '#ffffff'; for (let i = 0; i < 3; i += 1) { c.beginPath(); c.arc(26 + i * 28, h * 0.06, 8, 0, TAU); c.fill(); }
  if (gone && sent <= 0) return;
  c.save();
  if (gone) {
    // Sent: the envelope smaller, leaning into its flight, with the lines of its speed behind it.
    c.translate(w * 0.58, h * 0.55); c.scale(sent * 0.72, sent * 0.72); c.rotate(-0.1);
    c.strokeStyle = '#17a0a6'; c.lineWidth = 13; c.lineCap = 'round';
    for (const [y, long] of [[-62, 70], [0, 105], [62, 70]]) { c.beginPath(); c.moveTo(-w * 0.41, y); c.lineTo(-w * 0.41 - long, y); c.stroke(); }
  } else { c.translate(w / 2, h * 0.52); c.scale(pop, pop); }
  const ew = w * 0.72, eh = h * 0.68;
  c.fillStyle = '#fff6e2'; c.beginPath(); c.roundRect(-ew / 2, -eh / 2, ew, eh, 16); c.fill();
  c.lineWidth = 9; c.strokeStyle = '#e8497f'; c.stroke();
  c.lineWidth = 6; c.strokeStyle = '#d8b98a'; c.beginPath(); c.moveTo(-ew / 2 + 8, -eh / 2 + 10); c.lineTo(0, 0); c.lineTo(ew / 2 - 8, -eh / 2 + 10); c.stroke();
  c.fillStyle = '#fffdf6'; c.beginPath(); c.arc(0, 4, eh * 0.39, 0, TAU); c.fill(); c.lineWidth = 5; c.strokeStyle = '#f3b9cd'; c.stroke();
  flower(c, 0, -eh * 0.09, eh * 0.185, write);
  c.restore();
}

/** Only the screen part, for Nani's; and with a keyboard and a low desk, for the child's. */
export function computer({ desk = true } = {}) {
  const W = 1.36, H = 0.98, foot = desk ? 0.24 : 0, color = '#e9eef2', teal = '#17a0a6';
  const p = picture(480, 330);
  const up = foot + 0.16;
  const parts = [
    pad(W, H, 0.1, 0.07, 0, up + H / 2, 0, teal),
    box(0.2, 0.2, 0.06, 0, foot + 0.12, -0.05, '#0f7277'), drum(0.3, 0.32, 0.035, 0, foot + 0.018, -0.02, '#0f7277', { sz: 0.6 }, 32),
  ];
  let keys = null;
  if (desk) {
    parts.push(pad(1.96, 0.07, 0.86, 0.02, -0.12, foot - 0.035, 0.16, '#f0b878'));
    for (const x of [-1.0, 0.76]) for (const z of [-0.18, 0.5]) parts.push(drum(0.04, 0.03, foot - 0.07, x, (foot - 0.07) / 2, z, '#c98b46', {}, 12));
    keys = new THREE.Group();
    const caps = [pad(0.86, 0.32, 0.05, 0.04, 0, 0, 0, color)];
    for (let r = 0; r < 4; r += 1) for (let i = 0; i < (r === 3 ? 1 : 9); i += 1) caps.push(r === 3 ? box(0.42, 0.045, 0.03, 0, -0.115, 0.03, '#ffffff') : box(0.07, 0.055, 0.03, -0.34 + i * 0.085, 0.105 - r * 0.072, 0.03, (i + r) % 4 === 0 ? '#9fdadd' : '#ffffff'));
    keys.add(made(caps));
    keys.position.set(-0.42, foot + 0.07, 0.4);
    keys.rotation.x = -1.05;
  }
  const g = group(made(parts));
  if (keys) g.add(keys);
  const screen = sheet(W - 0.13, H - 0.13, p.map, { lit: false });
  screen.position.set(0, up + H / 2, 0.052);
  g.add(screen);
  let last = null;
  g.userData = {
    screenAt: new THREE.Vector3(0, up + H / 2, 0.06), top: up + H, keysAt: keys?.position,
    show(state) {
      const stamp = `${Math.round((state.write ?? 1) * 24)} ${state.gone ? 1 : 0} ${Math.round((state.pop ?? 1) * 24)} ${Math.round((state.sent ?? 0) * 24)}`;
      if (stamp === last) return;
      last = stamp;
      p.draw((c, w, h) => mail(c, w, h, state));
    },
  };
  g.userData.show({});
  return g;
}

/* --------------------------------------------------------------- the sun -- */

/** A smiling morning sun, 1 across its face, its middle at the origin. */
export function sun() {
  const rays = [];
  for (let i = 0; i < 12; i += 1) { const a = (i * TAU) / 12; rays.push({ geometry: new THREE.ConeGeometry(0.085, 0.24, 4), matrix: place(Math.cos(a) * 0.68, Math.sin(a) * 0.68, -0.05, { rz: a - Math.PI / 2, sz: 0.4 }), color: '#ffb52e' }); }
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
  const ring = new THREE.Mesh(mergeParts(rays), paint);
  const head = new THREE.Mesh(mergeParts([
    { geometry: new THREE.CircleGeometry(0.5, 40), matrix: place(0, 0, 0), color: '#ffcf3d' },
    ...[-1, 1].flatMap((s) => [
      { geometry: new THREE.CircleGeometry(0.055, 16), matrix: place(s * 0.17, 0.08, 0.01, { sy: 1.25 }), color: '#5a3412' },
      { geometry: new THREE.CircleGeometry(0.07, 16), matrix: place(s * 0.31, -0.07, 0.01), color: '#ff9f5a' },
    ]),
    { geometry: new THREE.RingGeometry(0.17, 0.205, 24, 1, Math.PI * 1.12, Math.PI * 0.76), matrix: place(0, 0.02, 0.012), color: '#8a3a12' },
  ]), paint);
  for (const m of [ring, head]) { m.userData.castShadow = false; m.userData.receiveShadow = false; }
  const g = group(ring, head);
  g.userData.ring = ring;
  return g;
}

/** Give back everything a thing was made of. */
export function unmakeThing(thing) {
  const shared = flatMaterial();
  thing.traverse((o) => {
    if (!o.isMesh && !o.isSprite) return;
    if (o.isMesh) o.geometry.dispose();
    // A part can carry a LIST of materials (the faces of a box): a list has no `dispose`, so the
    // plain call threw here and the things stayed on the stage after the lesson had ended.
    for (const material of [o.material].flat()) {
      if (!material || material === shared) continue;
      material.map?.dispose?.();
      material.dispose?.();
    }
  });
}
