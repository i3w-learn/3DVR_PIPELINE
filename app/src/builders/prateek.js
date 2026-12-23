/**
 * The national symbols, each made to do the one thing it is known by, and the
 * stand they are shown on (tools/build/symbols.js, on app/stages/prateekmanch.json).
 *
 *   prateekmanch   the stage: a low round stand, as a thing is shown on in a
 *                  museum, and an arch of pale sky on the page behind it
 *   tiranga        the national flag on its pole: it goes up the pole and
 *                  flies in the wind
 *   mayur          a peacock: he stands side on with his train behind him,
 *                  lifts it, spreads it into the full fan and turns to the child
 *   kamal          a lotus on a little pond beside its round leaf: a bud that
 *                  opens one petal at a time
 *   aam            a ripe mango with its leaves, on a brass dish: one cheek
 *                  comes away and shows what is inside
 *   bargad         a banyan: wide and low, and the roots that hang from its
 *                  branches grow down to the ground
 *
 * The tiger is a model from the library and is not here.
 *
 * Nothing here remembers anything. Every frame is a sum of the second of the
 * step the class is in (lesson-seconds.js), so a paused lesson holds still, a
 * step gone back to plays again from its beginning, and thirty headsets see
 * the flag reach the top of the pole at the same moment. Each thing is given
 * the one step it plays its part in (`step`); shown in any other step it is
 * as it is when the part is over: the flag at the top, the fan open, the
 * flower open.
 *
 * ## The flag
 *
 * It is the flag of India and it is drawn to be exactly that: three bands of
 * the same height, saffron at the top, white, green at the bottom; the Ashoka
 * Chakra in navy blue in the middle of the white band, with twenty-four
 * spokes; three wide to two high. The pole is on the child's left and the
 * cloth flies to the right, so it is never seen back to front; nothing is
 * hung over it or stood in front of it; and its cloth never comes near the
 * stand it is hoisted from.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const lerp = (a, b, k) => a + (b - a) * k;
/** Slow, fast, slow. */
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Fast, then slowing to a stop. */
/** Fast, a little past, and back: a thing settling. */
const outBack = (k) => { const c = clamp01(k) - 1; return 1 + c * c * (2.6 * c + 1.6); };
/** Nothing, up to one, and back to nothing, over 0..1. */
const bump = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI));
/** Nothing below `a`, one above `b`. */
const between = (a, b, v) => smooth((v - a) / (b - a));

/** The same numbers every time, from one seed: where the petals fall must be the same on every headset. */
function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dispose(root) {
  root?.traverse?.((part) => {
    part.geometry?.dispose?.();
    for (const material of [].concat(part.material ?? [])) {
      if (material !== flatMaterial()) material.dispose?.();
    }
  });
}

/** How far into its part a thing is: the step's own second in its step, and "long done" in any other. */
function partSecond(step) {
  return step > 0 && stepNumber() === step ? stepSeconds() : 1e6;
}

/** A mix of two colours, as [r, g, b]. */
function mix(a, b, k) {
  return [lerp(a.r, b.r, k), lerp(a.g, b.g, k), lerp(a.b, b.b, k)];
}

/**
 * A sheet of `cols` by `rows` squares, each corner put where `at(u, v)` says
 * ([x, y, z]) and coloured as `tint(u, v)` says ([r, g, b], linear). u and v
 * run from 0 to 1.
 */
function sheet(cols, rows, at, tint) {
  const positions = [], colours = [], index = [];
  for (let r = 0; r <= rows; r += 1) {
    for (let c = 0; c <= cols; c += 1) {
      const u = c / cols, v = r / rows;
      positions.push(...at(u, v));
      colours.push(...tint(u, v));
    }
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const a = r * (cols + 1) + c, b = a + cols + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------- stage */

AFRAME.registerComponent('prateekmanch', {
  schema: {
    /** Half the stand's width and half its depth, and how tall it is, in metres. */
    wide: { type: 'number', default: 1.45 },
    deep: { type: 'number', default: 0.78 },
    tall: { type: 'number', default: 0.56 },
    side: { type: 'color', default: '#bb6238' },
    lip: { type: 'color', default: '#e9ae78' },
    top: { type: 'color', default: '#f4c98c' },
    band: { type: 'color', default: '#fff1d6' },
    bead: { type: 'color', default: '#27408b' },
    gold: { type: 'color', default: '#e3a72b' },
    /** The arch on the page behind: its colour, half its width, the height its curve begins at, and how far behind the stand it is. */
    arch: { type: 'color', default: '#fff8e8' },
    archWide: { type: 'number', default: 3.9 },
    archSpring: { type: 'number', default: 2.2 },
    archBack: { type: 'number', default: 4.6 },
  },

  init() {
    const d = this.data;
    const parts = [];
    const drum = (radius, height, y, color, shade, open = false) => parts.push({
      geometry: new THREE.CylinderGeometry(1, 1, height, 96, 1, open),
      matrix: place(0, y + height / 2, 0, { sx: d.wide + radius, sz: d.deep + radius }),
      color, shade,
    });
    // The foot, the drum, a pale band under the lip with a row of beads on it, the lip and the top.
    drum(0.07, 0.07, 0, d.lip, [0.9, 1.0]);
    drum(0, d.tall, 0, d.side, [0.78, 1.02], true);
    drum(0.005, 0.11, d.tall - 0.2, d.band, [0.96, 1.02], true);
    const beads = 72;
    for (let i = 0; i < beads; i += 1) {
      const a = (i / beads) * TAU;
      parts.push({
        geometry: new THREE.SphereGeometry(0.024, 10, 8),
        matrix: place(Math.cos(a) * (d.wide + 0.008), d.tall - 0.145, Math.sin(a) * (d.deep + 0.008)),
        color: i % 2 ? d.gold : d.bead,
      });
    }
    drum(0.05, 0.05, d.tall - 0.062, d.lip, [0.94, 1.04]);
    drum(0.022, 0.012, d.tall - 0.012, d.top, [1, 1]);
    // A fine line let into the top, a hand in from its edge: it says the top is a floor to stand on.
    parts.push({
      geometry: new THREE.RingGeometry(0.9, 0.915, 96),
      matrix: place(0, d.tall + 0.0015, 0, { rx: -HALF, sx: d.wide, sy: d.deep }),
      color: d.lip, shade: [1, 1],
    });
    const stand = new THREE.Mesh(mergeParts(parts), flatMaterial());
    this.group = new THREE.Group();
    this.group.add(stand);

    // The arch is part of the page, not a thing in the room: it takes no light and no shadow.
    const w = d.archWide, h = d.archSpring, r = w;
    const shape = new THREE.Shape();
    shape.moveTo(-w, -12);
    shape.lineTo(-w, h);
    shape.bezierCurveTo(-w, h + r * 0.62, -w * 0.46, h + r * 0.9, 0, h + r * 1.08);
    shape.bezierCurveTo(w * 0.46, h + r * 0.9, w, h + r * 0.62, w, h);
    shape.lineTo(w, -12);
    shape.closePath();
    const arch = new THREE.Mesh(
      new THREE.ShapeGeometry(shape, 40),
      new THREE.MeshBasicMaterial({ color: d.arch, toneMapped: false, fog: false }),
    );
    arch.position.set(0, 0, -d.archBack);
    arch.userData.castShadow = false;
    arch.userData.receiveShadow = false;
    arch.renderOrder = -5;
    this.group.add(arch);
    this.el.setObject3D('mesh', this.group);
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

/* -------------------------------------------------------------------- flag */

/** The colours of the flag. */
const FLAG = { saffron: '#ff9933', white: '#ffffff', green: '#138808', navy: '#000080' };

/** The flag's picture: drawn once, and the same one on every pole. */
let flagPicture = null;
function tirangaPicture() {
  if (flagPicture) return flagPicture;
  // Three wide to two high, and a height that divides by three, so each band is the same whole number of dots.
  const w = 1350, h = 900, band = h / 3;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  c.fillStyle = FLAG.saffron; c.fillRect(0, 0, w, band);
  c.fillStyle = FLAG.white; c.fillRect(0, band, w, band);
  c.fillStyle = FLAG.green; c.fillRect(0, band * 2, w, band);

  // The Ashoka Chakra, in the middle of the white band and nearly as high as it:
  // a rim, a hub, twenty-four spokes, and a small bead on the rim between each two.
  const R = (band / 2) * 0.88;
  c.translate(w / 2, h / 2);
  c.fillStyle = FLAG.navy;
  c.beginPath();
  c.arc(0, 0, R, 0, TAU);
  c.arc(0, 0, R * 0.875, 0, TAU, true);
  c.fill();
  c.beginPath();
  c.arc(0, 0, R * 0.175, 0, TAU);
  c.fill();
  for (let i = 0; i < 24; i += 1) {
    c.save();
    c.rotate((i / 24) * TAU);
    c.beginPath();
    c.moveTo(R * 0.14, 0);
    c.lineTo(R * 0.42, R * 0.036);
    c.lineTo(R * 0.885, 0);
    c.lineTo(R * 0.42, -R * 0.036);
    c.closePath();
    c.fill();
    c.restore();
    const a = ((i + 0.5) / 24) * TAU;
    c.beginPath();
    c.arc(Math.cos(a) * R * 0.875, Math.sin(a) * R * 0.875, R * 0.046, 0, TAU);
    c.fill();
  }

  flagPicture = new THREE.CanvasTexture(canvas);
  flagPicture.colorSpace = THREE.SRGBColorSpace;
  flagPicture.anisotropy = 8;
  return flagPicture;
}

AFRAME.registerComponent('tiranga', {
  schema: {
    /** How tall the pole is over the stand, and how wide the cloth is (it is two thirds as high), in metres. */
    pole: { type: 'number', default: 1.72 },
    wide: { type: 'number', default: 1.5 },
    /** The step it is hoisted in, counted from 1 (0: it is always at the top), when the hoist begins and how long it takes. */
    step: { type: 'int', default: 0 },
    riseAt: { type: 'number', default: 0.5 },
    riseFor: { type: 'number', default: 2.8 },
    /** Before the hoist: how far over the stand the cloth's lower edge is. It never comes nearer the stand than this. */
    low: { type: 'number', default: 0.22 },
    /** How far the fly end swings in the wind, as a share of the cloth's width. */
    wave: { type: 'number', default: 0.05 },
    metal: { type: 'color', default: '#e4e7ec' },
    stone: { type: 'color', default: '#e3b98a' },
    gold: { type: 'color', default: '#e8b12e' },
  },

  init() {
    const d = this.data;
    const W = d.wide, H = (W * 2) / 3;
    this.size = { W, H };
    this.group = new THREE.Group();

    // The pole: a stepped foot, the pole, a collar and a gold ball on top.
    const parts = [];
    const round = (radius, height, y, color, shade) => parts.push({ geometry: new THREE.CylinderGeometry(radius, radius, height, 28), matrix: place(0, y + height / 2, 0), color, shade });
    round(0.2, 0.05, 0, d.stone, [0.9, 1.02]);
    round(0.14, 0.05, 0.05, d.stone, [0.92, 1.04]);
    round(0.05, 0.08, 0.1, d.gold, [0.85, 1.05]);
    round(0.021, d.pole - 0.1, 0.1, d.metal, [0.8, 1.05]);
    round(0.034, 0.02, d.pole - 0.012, d.gold, [0.9, 1.05]);
    parts.push({ geometry: new THREE.SphereGeometry(0.042, 16, 12), matrix: place(0, d.pole + 0.045, 0), color: d.gold, shade: [0.8, 1.1] });
    this.group.add(new THREE.Mesh(mergeParts(parts), flatMaterial()));

    // The cloth: its hoist edge on the pole, its top edge at the height it is carried to.
    const geometry = new THREE.PlaneGeometry(W, H, 48, 14);
    geometry.translate(W / 2, -H / 2, 0);
    this.rest = geometry.attributes.position.array.slice();
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3));
    // Its colours are its own and not the light's: the saffron is the same saffron in the sun and in the shade.
    // The folds are drawn on it, a little darker in each hollow.
    const cloth = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: tirangaPicture(), vertexColors: true, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    cloth.userData.receiveShadow = false;
    cloth.frustumCulled = false;
    this.cloth = cloth;
    this.carry = new THREE.Group();
    this.carry.position.x = 0.024;
    this.carry.add(cloth);
    // The two ties that hold it to the pole.
    const ties = [0.012, H - 0.012].map((down) => ({ geometry: new THREE.TorusGeometry(0.026, 0.006, 6, 14), matrix: place(-0.022, -down, 0, { rx: HALF }), color: d.gold }));
    this.carry.add(new THREE.Mesh(mergeParts(ties), flatMaterial()));
    this.group.add(this.carry);

    this.top = d.pole - 0.05;
    this.bottom = d.low + H;

    this.el.setObject3D('mesh', this.group);
    this.pose();
  },

  tick() { this.pose(); },

  pose() {
    if (!this.cloth || !this.el.object3D.visible) return;
    const d = this.data, { W, H } = this.size;
    const part = partSecond(d.step);
    const clock = stepSeconds();
    const up = smooth((part - d.riseAt) / d.riseFor);
    this.carry.position.y = lerp(this.bottom, this.top, up);

    // The wind: light while it is carried up, and full once it is at the top.
    const gust = lerp(0.55, 1, smooth((part - d.riseAt - d.riseFor * 0.6) / 1.4));
    const amp = d.wave * W * gust;
    const position = this.cloth.geometry.attributes.position;
    const colour = this.cloth.geometry.attributes.color;
    const rest = this.rest;
    for (let i = 0; i < position.count; i += 1) {
      const x = rest[i * 3], y = rest[i * 3 + 1];
      const u = x / W, v = -y / H;
      // Pinned at the pole: the further along the cloth, the further it swings.
      const free = 0.1 * u + 0.9 * u * u;
      const one = u * 7.2 - clock * 3.0 + v * 0.9, two = u * 12.6 - clock * 4.5 + 1.3 - v * 1.4;
      const z = amp * free * (Math.sin(one) + 0.36 * Math.sin(two));
      // The fly end hangs a little, and the cloth is a little shorter for its folds.
      const sag = W * 0.03 * u * u * (1 + 0.25 * Math.sin(clock * 1.7));
      position.setXYZ(i, x * (1 - 0.03 * gust * u), y - sag + amp * 0.28 * free * Math.cos(one), z);
      // How steeply the cloth is turned from the light at this place: the hollow of a fold is up to a sixth darker, and no place is lighter than the flag's own colour.
      const turned = (Math.cos(one) + 0.63 * Math.cos(two)) / 1.63;
      const shade = 1 - 0.15 * gust * Math.min(1, free * 2.2) * clamp01(0.5 - 0.6 * turned);
      colour.setXYZ(i, shade, shade, shade);
    }
    position.needsUpdate = true;
    colour.needsUpdate = true;
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- peacock */

/** One feather of the train, a metre long, lying up the page with its eye near the tip. Its face is towards +z. */
function featherGeometry() {
  const parts = [];
  const oval = (rx, ry, x, y, z, color, shade = [1, 1]) => parts.push({ geometry: new THREE.CircleGeometry(1, 22), matrix: place(x, y, z, { sx: rx, sy: ry }), color, shade });
  // The quill, and the long loose green of the feather, paler along its edges.
  parts.push({ geometry: new THREE.BoxGeometry(0.012, 0.9, 0.004), matrix: place(0, 0.45, -0.001), color: '#e6dcb4' });
  oval(0.07, 0.42, 0, 0.46, 0, '#2aa869', [0.7, 1.08]);
  oval(0.042, 0.4, 0, 0.46, 0.0006, '#16804c', [0.7, 1.1]);
  // The eye: green, gold, bronze, bright blue, round a dark heart.
  oval(0.12, 0.146, 0, 0.862, 0.0012, '#4fae3a', [0.9, 1.06]);
  oval(0.1, 0.122, 0, 0.862, 0.0024, '#e3aa1c', [0.95, 1.05]);
  oval(0.08, 0.098, 0, 0.858, 0.0036, '#a4500f');
  oval(0.058, 0.068, 0, 0.85, 0.0048, '#0fa3da');
  oval(0.034, 0.036, 0, 0.842, 0.006, '#141d7a');
  return mergeParts(parts);
}

/** A round tube along a curve that lies in the plane of y and z: `radius(v)` is how thick it is at each place along it. */
function tube(curve, radius, around = 14, along = 18) {
  const side = new THREE.Vector3(1, 0, 0), other = new THREE.Vector3();
  return sheet(around, along, (u, v) => {
    const p = curve.getPoint(v);
    other.crossVectors(curve.getTangent(v), side).normalize();
    const a = u * TAU, r = radius(v);
    return [p.x + r * Math.cos(a), p.y + r * Math.sin(a) * other.y, p.z + r * Math.sin(a) * other.z];
  }, () => [1, 1, 1]);
}

AFRAME.registerComponent('mayur', {
  schema: {
    /** The step he opens his train in, counted from 1 (0: it is always open), and the second he begins. */
    step: { type: 'int', default: 0 },
    openAt: { type: 'number', default: 0.7 },
    /** How he stands before, and after: degrees round from facing the child. */
    turnFrom: { type: 'number', default: 68 },
    turnTo: { type: 'number', default: 8 },
    body: { type: 'color', default: '#143fae' },
  },

  init() {
    const d = this.data;
    this.group = new THREE.Group();
    this.bird = new THREE.Group();
    this.group.add(this.bird);

    const parts = [];
    const blob = (rx, ry, rz, x, y, z, color, opts = {}, shade = [0.72, 1.08], fine = 2) => parts.push({
      geometry: new THREE.IcosahedronGeometry(1, fine), matrix: place(x, y, z, { sx: rx, sy: ry, sz: rz, ...opts }), color, shade,
    });
    const blue = d.body, bright = '#1c5fd4', green = '#1f9459';
    // Body and breast.
    blob(0.13, 0.145, 0.24, 0, 0.44, 0, blue, { rx: -0.3 }, [0.72, 1.08], 3);
    blob(0.118, 0.13, 0.125, 0, 0.485, 0.13, bright, {}, [0.78, 1.06], 3);
    // The neck: one smooth tube, thick where it leaves the breast and slim under the head.
    const neck = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.5, 0.15), new THREE.Vector3(0, 0.63, 0.236), new THREE.Vector3(0, 0.75, 0.238), new THREE.Vector3(0, 0.87, 0.216),
    ]);
    parts.push({ geometry: tube(neck, (v) => lerp(0.086, 0.036, Math.pow(v, 0.8))), color: bright, shade: [0.8, 1.06] });
    // Head, beak, the white above and below the eye, the eye.
    blob(0.05, 0.048, 0.066, 0, 0.885, 0.226, blue, {}, [0.85, 1.08]);
    parts.push({ geometry: new THREE.ConeGeometry(0.018, 0.075, 8), matrix: place(0, 0.876, 0.312, { rx: HALF }), color: '#c9b98f' });
    for (const side of [-1, 1]) {
      blob(0.006, 0.011, 0.03, side * 0.046, 0.908, 0.24, '#ffffff', {}, [1, 1]);
      blob(0.006, 0.009, 0.026, side * 0.047, 0.868, 0.246, '#ffffff', {}, [1, 1]);
      blob(0.012, 0.012, 0.012, side * 0.044, 0.889, 0.256, '#111111', {}, [1, 1]);
    }
    // The crest: a little fan of its own.
    for (const dx of [-0.05, -0.03, -0.01, 0.01, 0.03, 0.05]) {
      parts.push(rod([dx * 0.25, 0.925, 0.205], [dx, 1.02 - Math.abs(dx) * 0.25, 0.196], 0.0035, '#22407a', 4));
      blob(0.014, 0.017, 0.008, dx, 1.028 - Math.abs(dx) * 0.25, 0.196, '#12a59c', {}, [1, 1]);
    }
    for (const side of [-1, 1]) {
      // A wing, folded: buff above, chestnut below.
      blob(0.038, 0.088, 0.17, side * 0.116, 0.475, -0.03, '#cfae7c', { rx: -0.35 }, [0.8, 1.05]);
      blob(0.03, 0.05, 0.14, side * 0.12, 0.41, -0.06, '#9c4f25', { rx: -0.3 }, [0.8, 1.05]);
      // A thigh, a leg and its toes.
      blob(0.052, 0.085, 0.062, side * 0.064, 0.315, -0.012, '#0f3388', {}, [0.8, 1.02]);
      parts.push(rod([side * 0.064, 0.27, -0.012], [side * 0.068, 0.012, 0.0], 0.014, '#8a7458', 6));
      for (const [tx, tz] of [[0, 0.09], [side * 0.052, 0.068], [-side * 0.042, 0.072], [0, -0.042]]) {
        parts.push(rod([side * 0.068, 0.012, 0], [side * 0.068 + tx, 0.01, tz], 0.009, '#8a7458', 5));
      }
    }
    // The green of his back, where the train begins.
    blob(0.1, 0.075, 0.155, 0, 0.54, -0.1, green, { rx: 0.25 }, [0.8, 1.1]);
    blob(0.105, 0.105, 0.075, 0, 0.495, -0.19, '#17804c', {}, [0.8, 1.05]);
    this.bird.add(new THREE.Mesh(mergeParts(parts), flatMaterial()));

    // The train: three rows of feathers, the longest at the back, each row one drawing.
    const feather = featherGeometry();
    this.rows = [
      { count: 21, long: 0.82, reach: 104, back: 0 },
      { count: 18, long: 0.64, reach: 97, back: 0.012 },
      { count: 13, long: 0.46, reach: 86, back: 0.024 },
    ].map((row) => {
      const mesh = new THREE.InstancedMesh(feather, flatMaterial(), row.count);
      mesh.frustumCulled = false;
      mesh.userData.receiveShadow = false;
      this.bird.add(mesh);
      return { ...row, mesh };
    });
    this.pivot = new THREE.Vector3(0, 0.48, -0.205);
    this.matrix = new THREE.Matrix4();
    this.vx = new THREE.Vector3();
    this.vy = new THREE.Vector3();
    this.vz = new THREE.Vector3();
    this.tx = new THREE.Vector3();
    this.tz = new THREE.Vector3();
    this.at = new THREE.Vector3();
    this.size = new THREE.Vector3();

    this.el.setObject3D('mesh', this.group);
    this.pose();
  },

  tick() { this.pose(); },

  pose() {
    if (!this.rows || !this.el.object3D.visible) return;
    const d = this.data;
    const part = partSecond(d.step);
    const clock = stepSeconds();
    const since = part - d.openAt;
    // The train is lifted, and then spread; and he turns to the child as it spreads.
    const lift = smooth(since / 1.15);
    const spread = smooth((since - 0.55) / 1.45);
    this.bird.rotation.y = lerp(d.turnFrom, d.turnTo, smooth((since - 0.45) / 1.9)) * DEG;
    this.bird.position.y = 0.004 * Math.sin(clock * 2.1);
    // Once it is open he shakes it, as a peacock does, every few seconds.
    const beat = part < 1e5 ? since - 3.2 : clock - 1.5;
    const shaking = beat > 0 ? bump((beat % 3.8) / 1.1) : 0;
    const sway = 0.025 * Math.sin(clock * 1.1) * spread;

    for (const row of this.rows) {
      for (let i = 0; i < row.count; i += 1) {
        const share = row.count > 1 ? i / (row.count - 1) - 0.5 : 0;
        // Shut, the train is a long bundle behind him that hangs lower towards its edges; open, it stands up the page.
        const lean = (lerp(97, 11, lift) + (1 - lift) * 16 * Math.abs(share) * 2) * DEG + sway;
        const cos = Math.cos(lean), sin = Math.sin(lean);
        const fan = share * 2 * row.reach * DEG * lerp(0.05, 1, spread) + shaking * 0.022 * Math.sin(clock * 34 + i * 1.7);
        const c = Math.cos(fan), s = Math.sin(fan);
        // Up the feather, across it, and out of its face.
        this.vy.set(s, c * cos, -c * sin);
        this.vx.set(c, -s * cos, s * sin);
        this.vz.set(0, sin, cos);
        // Shut, each feather is turned on its quill to show its face to the side, as the feathers of a folded train lie.
        const roll = (1 - spread) * (share < 0 ? -1 : 1) * (55 + 50 * Math.abs(share)) * DEG;
        const rc = Math.cos(roll), rs = Math.sin(roll);
        this.tx.copy(this.vx).multiplyScalar(rc).addScaledVector(this.vz, -rs);
        this.tz.copy(this.vx).multiplyScalar(rs).addScaledVector(this.vz, rc);
        this.at.copy(this.pivot).addScaledVector(this.vz, row.back + 0.0009 * i);
        this.matrix.makeBasis(this.tx, this.vy, this.tz);
        this.matrix.scale(this.size.set(row.long * (0.72 + (0.28 * row.long) / 0.82), row.long, 1));
        this.matrix.setPosition(this.at);
        row.mesh.setMatrixAt(i, this.matrix);
      }
      row.mesh.instanceMatrix.needsUpdate = true;
    }
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------- lotus */

/** One petal, a metre long, standing up from its foot; its hollow is towards -z. Pale at the foot and deep pink at the tip. */
function petalGeometry(wide, pale, deep) {
  const a = new THREE.Color(pale), b = new THREE.Color(deep);
  return sheet(8, 12, (u, v) => {
    const w = u * 2 - 1;
    const half = wide * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.72)), 0.85) * (1 - 0.25 * v);
    return [w * half, v, -0.55 * half * w * w - 0.1 * v * v * v + 0.06 * Math.sin(Math.PI * v)];
  }, (u, v) => mix(a, b, Math.pow(v, 1.5) * 0.92 + 0.08 * Math.abs(u * 2 - 1)));
}

AFRAME.registerComponent('kamal', {
  schema: {
    /** Half the pond's width and half its depth, in metres; and how long the flower's longest petals are. */
    wide: { type: 'number', default: 0.98 },
    deep: { type: 'number', default: 0.62 },
    petal: { type: 'number', default: 0.44 },
    /** The step it opens in, counted from 1 (0: it is always open), and the second the first petal moves. */
    step: { type: 'int', default: 0 },
    openAt: { type: 'number', default: 0.8 },
    water: { type: 'color', default: '#3d9fe0' },
    rim: { type: 'color', default: '#e9c99b' },
  },

  init() {
    const d = this.data;
    this.group = new THREE.Group();

    // The pond: a low stone lip and the water in it.
    const stone = [{ geometry: new THREE.TorusGeometry(1, 0.05, 10, 80), matrix: place(0, 0.022, 0, { rx: HALF, sx: d.wide, sy: d.deep }), color: d.rim, shade: [0.9, 1.04] }];
    this.group.add(new THREE.Mesh(mergeParts(stone), flatMaterial()));
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.03, 80), new THREE.MeshStandardMaterial({ color: d.water, roughness: 0.5, metalness: 0 }));
    water.scale.set(d.wide, 1, d.deep);
    water.position.y = 0.022;
    water.userData.castShadow = false;
    const shallow = new THREE.Mesh(new THREE.RingGeometry(0.76, 1, 80), new THREE.MeshBasicMaterial({ color: '#c9ecfb', transparent: true, opacity: 0.42, depthWrite: false }));
    shallow.rotation.x = -HALF;
    shallow.scale.set(d.wide, d.deep, 1);
    shallow.position.y = 0.039;
    shallow.userData.castShadow = false;
    shallow.userData.receiveShadow = false;
    this.group.add(water, shallow);

    // Rings going out over the water from the foot of the flower.
    this.rings = [0, 1, 2].map(() => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 56), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
      ring.rotation.x = -HALF;
      ring.position.y = 0.042;
      ring.userData.castShadow = false;
      ring.userData.receiveShadow = false;
      ring.renderOrder = 2;
      this.group.add(ring);
      return ring;
    });

    // The leaves. A lotus leaf is round, with no cut in it: two lie on the water, and one stands over it on its stalk like a little umbrella.
    const L = d.petal;
    const leaves = [];
    const leaf = (x, z, r, y, cup, color) => {
      leaves.push({ geometry: new THREE.ConeGeometry(r, cup, 36, 1, true), matrix: place(x, y + cup / 2, z, { rx: Math.PI }), color, shade: [0.82, 1.08] });
      leaves.push({ geometry: new THREE.CircleGeometry(r * 0.12, 14), matrix: place(x, y + 0.004, z, { rx: -HALF }), color: '#bfe39a' });
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * TAU + x;
        leaves.push(rod([x, y + 0.003, z], [x + Math.cos(a) * r * 0.9, y + cup * 0.9 + 0.003, z + Math.sin(a) * r * 0.9], 0.004, '#7cc46a', 3));
      }
    };
    leaf(-d.wide * 0.56, d.deep * 0.12, d.deep * 0.44, 0.046, 0.012, '#3f9f4a');
    leaf(d.wide * 0.52, d.deep * 0.42, d.deep * 0.3, 0.046, 0.01, '#55b558');
    leaf(d.wide * 0.74, -d.deep * 0.46, L * 0.36, L * 0.42, L * 0.1, '#46a64f');
    leaves.push(rod([d.wide * 0.74, 0.03, -d.deep * 0.46], [d.wide * 0.74, L * 0.43, -d.deep * 0.46], 0.016, '#4c9a3a', 6));
    this.group.add(new THREE.Mesh(mergeParts(leaves), flatMaterial()));

    // The flower, on its stalk: three rings of petals, each petal on a hinge at its foot, round a yellow heart.
    const stalk = L * 0.5;
    this.bloom = new THREE.Group();
    this.bloom.position.y = 0.04 + stalk;
    // Leaning a little towards the child, so that the open flower shows its heart.
    this.bloom.rotation.x = 0.22;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * L / 0.44, 0.04 * L / 0.44, stalk + 0.03, 10), new THREE.MeshStandardMaterial({ color: '#4c9a3a', roughness: 0.7 }));
    stem.position.set(0, 0.03 + stalk / 2, -0.02);
    stem.rotation.x = 0.06;
    this.group.add(stem);
    const stuff = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 });
    this.petals = [
      { count: 9, long: 1, wide: 0.3, shut: 0.14, open: 1.24, out: 0.07, turn: 0, pale: '#ffd3e2', deep: '#ee4f8e' },
      { count: 8, long: 0.9, wide: 0.29, shut: 0.085, open: 0.82, out: 0.05, turn: 0.39, pale: '#ffe1ea', deep: '#f2649c' },
      { count: 6, long: 0.76, wide: 0.27, shut: 0.03, open: 0.4, out: 0.03, turn: 0.2, pale: '#fff0f4', deep: '#f58db4' },
    ].map((ring) => {
      const mesh = new THREE.InstancedMesh(petalGeometry(ring.wide, ring.pale, ring.deep), stuff, ring.count);
      mesh.frustumCulled = false;
      this.bloom.add(mesh);
      // The order they open in: the ones nearest the child first, so that each is seen to go, and round to the back.
      const angles = Array.from({ length: ring.count }, (_, i) => ring.turn + (i / ring.count) * TAU);
      const order = angles.map((_, i) => i).sort((a, b) => Math.cos(angles[b]) - Math.cos(angles[a]));
      const rank = [];
      order.forEach((petal, place) => { rank[petal] = place; });
      return { ...ring, mesh, angles, rank };
    });
    const heart = [];
    heart.push({ geometry: new THREE.CylinderGeometry(0.17 * L, 0.1 * L, 0.2 * L, 22), matrix: place(0, 0.1 * L, 0), color: '#e9c531', shade: [0.82, 1.05] });
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * TAU, r = i ? 0.105 * L : 0;
      heart.push({ geometry: new THREE.SphereGeometry(0.024 * L, 8, 6), matrix: place(Math.cos(a) * r, 0.2 * L, Math.sin(a) * r), color: '#b99a1c' });
    }
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * TAU;
      heart.push({ geometry: new THREE.CylinderGeometry(0.011 * L, 0.011 * L, 0.22 * L, 5), matrix: place(Math.cos(a) * 0.215 * L, 0.13 * L, Math.sin(a) * 0.215 * L, { rz: -Math.cos(a) * 0.35, rx: Math.sin(a) * 0.35 }), color: '#ffdf5e' });
    }
    this.bloom.add(new THREE.Mesh(mergeParts(heart), flatMaterial()));
    this.group.add(this.bloom);

    this.turn = new THREE.Matrix4();
    this.hinge = new THREE.Matrix4();
    this.el.setObject3D('mesh', this.group);
    this.pose();
  },

  tick() { this.pose(); },

  pose() {
    if (!this.petals || !this.el.object3D.visible) return;
    const d = this.data, L = d.petal;
    const part = partSecond(d.step);
    const clock = stepSeconds();
    this.rings.forEach((ring, i) => {
      const a = (((clock * 0.3 + i / 3) % 1) + 1) % 1;
      const reach = 0.2 + 0.76 * a;
      ring.scale.set(d.wide * reach, d.deep * reach, 1);
      ring.material.opacity = 0.5 * Math.sin(a * Math.PI);
    });
    // One petal at a time: round the outer ring, then the next ring in, then the last.
    let begins = d.openAt;
    for (const ring of this.petals) {
      const each = ring === this.petals[0] ? 0.17 : 0.13;
      for (let i = 0; i < ring.count; i += 1) {
        const k = outBack((part - begins - ring.rank[i] * each) / 1.0);
        const angle = lerp(ring.shut, ring.open, k) + 0.018 * Math.sin(clock * 1.2 + i * 1.9);
        this.turn.makeRotationY(ring.angles[i]);
        this.hinge.makeRotationX(angle);
        this.hinge.setPosition(0, 0, ring.out * L);
        this.turn.multiply(this.hinge);
        this.turn.scale(this.grow(L * ring.long));
        ring.mesh.setMatrixAt(i, this.turn);
      }
      ring.mesh.instanceMatrix.needsUpdate = true;
      begins += ring.count * each + 0.12;
    }
    this.bloom.rotation.z = 0.03 * Math.sin(clock * 0.9);
  },

  grow(size) {
    this.size ??= new THREE.Vector3();
    return this.size.setScalar(size);
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------- mango */

/** The colours of a ripe mango: gold, the deeper gold of its foot, the red of the cheek the sun was on, the green left by its stalk, and inside. */
const MANGO = {
  gold: new THREE.Color('#ffb300'), deep: new THREE.Color('#ff8f00'), blush: new THREE.Color('#e2421a'), green: new THREE.Color('#9dbb2c'),
  // The inside is drawn in its own colours whatever the light: deep at the middle, and a pale line just under the skin.
  flesh: new THREE.Color('#ff9800'), heart: new THREE.Color('#ffae17'), rim: new THREE.Color('#ffd966'), scored: '#e06c00',
};

/**
 * Where the point of a ball at (sx, sy, sz) is on a mango `tall` metres high:
 * broad at the shoulder, narrower at the foot, a little bent, and its tip
 * leaning to one side.
 */
function mangoPoint(sx, sy, sz, tall) {
  const fat = 1 + 0.17 * sy - 0.06 * sy * sy;
  return [
    tall * (0.385 * fat * sx + 0.06 * (sy * sy - 0.45) - 0.03 * sy),
    tall * 0.5 * sy * (1 + 0.05 * sx),
    tall * 0.33 * fat * sz,
  ];
}

function mangoSkin(sx, sy, sz) {
  const red = between(0.25, 1.0, 0.55 * sx + 0.55 * sy + 0.25 * sz + 0.2) * 0.8;
  const unripe = between(0.78, 1, sy) * 0.6;
  const base = mix(MANGO.gold, MANGO.deep, between(-0.2, 1, -sy) * 0.8);
  const c = { r: base[0], g: base[1], b: base[2] };
  const withRed = mix(c, MANGO.blush, red);
  return mix({ r: withRed[0], g: withRed[1], b: withRed[2] }, MANGO.green, unripe);
}

/**
 * A part of the mango, as a ball cut across at `cut` (-1..1, along its x):
 * `side` 1 is the cheek beyond the cut and -1 the rest of the fruit. Each has
 * its skin (material 0), and the flat of the cut in the colours of the inside
 * (material 1).
 */
function mangoPart(tall, cut, side) {
  const edge = Math.acos(cut);
  const from = side > 0 ? 0 : edge, to = side > 0 ? edge : Math.PI;
  const skin = sheet(44, 22, (u, v) => {
    const a = lerp(from, to, v), f = u * TAU;
    return mangoPoint(Math.cos(a), Math.sin(a) * Math.cos(f), Math.sin(a) * Math.sin(f), tall);
  }, (u, v) => {
    const a = lerp(from, to, v), f = u * TAU;
    return mangoSkin(Math.cos(a), Math.sin(a) * Math.cos(f), Math.sin(a) * Math.sin(f));
  });
  const ring = Math.sin(edge);
  const face = sheet(44, 10, (u, v) => {
    // Wound the other way for the cheek, so each flat faces out of its own part.
    const f = (side > 0 ? 1 - u : u) * TAU;
    return mangoPoint(cut, ring * v * Math.cos(f), ring * v * Math.sin(f), tall);
  }, (u, v) => {
    const inner = mix(MANGO.heart, MANGO.flesh, v * v);
    return mix({ r: inner[0], g: inner[1], b: inner[2] }, MANGO.rim, between(0.84, 0.98, v));
  });
  const merged = new THREE.BufferGeometry();
  const count = skin.attributes.position.count;
  merged.setAttribute('position', new THREE.Float32BufferAttribute([...skin.attributes.position.array, ...face.attributes.position.array], 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute([...skin.attributes.color.array, ...face.attributes.color.array], 3));
  merged.setIndex([...skin.index.array, ...Array.from(face.index.array, (i) => i + count)]);
  merged.addGroup(0, skin.index.count, 0);
  merged.addGroup(skin.index.count, face.index.count, 1);
  merged.computeVertexNormals();
  skin.dispose();
  face.dispose();
  return merged;
}

/** A mango leaf: long, pointed at both ends, bent over along its length. It lies along +x from its stalk, and bends towards -y. */
function leafGeometry(long, wide, bend) {
  const dark = new THREE.Color('#2f7d32'), light = new THREE.Color('#8bc34a'), tip = new THREE.Color('#256b2b');
  return sheet(8, 14, (u, v) => {
    const w = u * 2 - 1;
    const half = wide * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.8);
    const a = bend * v;
    const along = Math.abs(bend) < 1e-3 ? long * v : (long * Math.sin(a)) / bend;
    const down = Math.abs(bend) < 1e-3 ? 0 : (long * (1 - Math.cos(a))) / bend;
    return [along, -down - 0.28 * half * Math.abs(w), w * half];
  }, (u, v) => {
    const w = Math.abs(u * 2 - 1);
    const green = mix(dark, tip, v);
    return mix({ r: green[0], g: green[1], b: green[2] }, light, w < 0.14 ? 0.75 : 0.12 * (1 - w));
  });
}

AFRAME.registerComponent('aam', {
  schema: {
    /** How tall the fruit is, in metres. */
    tall: { type: 'number', default: 0.62 },
    /** The step a cheek comes off it in, counted from 1 (0: it stays whole), and the second it begins. */
    step: { type: 'int', default: 0 },
    cutAt: { type: 'number', default: 3.6 },
    brass: { type: 'color', default: '#e0a936' },
  },

  init() {
    const d = this.data, T = d.tall;
    this.group = new THREE.Group();

    // The dish: brass, on a foot, as fruit is offered on.
    const profile = [[0, 0], [0.27, 0], [0.29, 0.03], [0.14, 0.07], [0.1, 0.2], [0.13, 0.26], [0.4, 0.33], [0.46, 0.37], [0.44, 0.39], [0.3, 0.345], [0, 0.33]]
      .map(([r, y]) => new THREE.Vector2(r * T, y * T));
    const dish = new THREE.Mesh(new THREE.LatheGeometry(profile, 48), new THREE.MeshStandardMaterial({ color: d.brass, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide }));
    this.group.add(dish);
    this.dishTop = 0.335 * T;

    // The fruit, standing in the dish and leaning a little: the rest of it, and the cheek that will come away.
    const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.4, side: THREE.DoubleSide });
    this.fruit = new THREE.Group();
    this.fruit.position.set(0, this.dishTop + T * 0.485, 0);
    this.fruit.rotation.set(0, -34 * DEG, -9 * DEG, 'YXZ');
    const inside = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
    const CUT = 0.36;
    this.fruit.add(new THREE.Mesh(mangoPart(T, CUT, -1), [skin, inside]));
    this.group.add(this.fruit);
    this.cheek = new THREE.Mesh(mangoPart(T, CUT, 1), [skin, inside]);
    this.group.add(this.cheek);

    // The cheek is scored across and along, as a mango is before it is eaten. The lines lie just inside the fruit until the cheek comes away.
    const ring = Math.sin(Math.acos(CUT));
    const onCut = (sy, sz) => { const p = mangoPoint(CUT, sy, sz, T); return [p[0] - 0.005 * T, p[1], p[2]]; };
    const lines = [];
    const score = (fixed, along) => {
      const half = Math.sqrt(ring * ring - fixed * fixed) * 0.9;
      for (let i = 0; i < 8; i += 1) {
        const a = lerp(-half, half, i / 8), b = lerp(-half, half, (i + 1) / 8);
        lines.push(rod(along ? onCut(a, fixed) : onCut(fixed, a), along ? onCut(b, fixed) : onCut(fixed, b), 0.009 * T, MANGO.scored, 5));
      }
    };
    for (const sz of [-0.5, 0, 0.5]) score(sz * ring, true);
    for (const sy of [-0.6, -0.2, 0.2, 0.6]) score(sy * ring, false);
    const scored = new THREE.Mesh(mergeParts(lines), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    scored.userData.castShadow = false;
    this.cheek.add(scored);

    // Its stalk, and two leaves on it.
    const top = mangoPoint(0, 1, 0, T);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * T / 0.62, 0.02 * T / 0.62, 0.13 * T, 8), new THREE.MeshStandardMaterial({ color: '#6b4a2b', roughness: 0.8 }));
    stalk.position.set(top[0] - 0.012 * T, top[1] + 0.045 * T, top[2]);
    stalk.rotation.z = 0.25;
    this.fruit.add(stalk);
    const green = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55 });
    for (const [long, wide, bend, yaw, roll] of [[0.62, 0.085, -1.5, 14, 152], [0.44, 0.07, 1.1, -22, 42]]) {
      const leaf = new THREE.Mesh(leafGeometry(long * T, wide * T, bend), green);
      leaf.position.set(top[0] - 0.03 * T, top[1] + 0.1 * T, top[2]);
      leaf.rotation.set(0, yaw * DEG, roll * DEG, 'YXZ');
      this.fruit.add(leaf);
    }

    // Where the cheek lies once it has come away: on the stand by the dish, its inside up and towards the child.
    const face = new THREE.Vector3(0, 0.72, 0.69).normalize();
    const along = new THREE.Vector3(0.96, 0, -0.28);
    along.addScaledVector(face, -along.dot(face)).normalize();
    const x = face.clone().negate();
    this.lying = {
      at: new THREE.Vector3(0.74 * T, 0.4 * T * face.y + 0.05 * T, 0.42 * T),
      turn: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, along, x.clone().cross(along))),
    };
    this.held = { at: new THREE.Vector3(), turn: new THREE.Quaternion() };
    this.away = new THREE.Vector3();

    this.el.setObject3D('mesh', this.group);
    this.pose();
  },

  tick() { this.pose(); },

  pose() {
    if (!this.cheek || !this.el.object3D.visible) return;
    const d = this.data, T = d.tall;
    const clock = stepSeconds();
    const part = d.step > 0 && stepNumber() === d.step ? stepSeconds() : -1;
    // A slow rock from side to side: it is a thing that has just been put down.
    this.fruit.rotation.z = (-9 + 1.6 * Math.sin(clock * 1.3)) * DEG;
    this.fruit.updateMatrix();
    this.held.at.copy(this.fruit.position);
    this.held.turn.copy(this.fruit.quaternion);

    // The cheek comes straight out from the fruit, and then goes over onto its back by the dish.
    const since = part - d.cutAt;
    const slide = part < 0 ? 0 : smooth(since / 0.7);
    const over = part < 0 ? 0 : smooth((since - 0.55) / 1.1);
    this.away.set(1, 0, 0).applyQuaternion(this.held.turn).multiplyScalar(0.2 * T * slide);
    this.cheek.position.copy(this.held.at).add(this.away).lerp(this.lying.at, over);
    this.cheek.position.y += 0.12 * T * Math.sin(over * Math.PI);
    this.cheek.quaternion.copy(this.held.turn).slerp(this.lying.turn, over);
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------ banyan */

AFRAME.registerComponent('bargad', {
  schema: {
    /** The step its roots grow down in, counted from 1 (0: they are always down), and the second the first begins. */
    step: { type: 'int', default: 0 },
    growAt: { type: 'number', default: 1.2 },
    bark: { type: 'color', default: '#8d6e4f' },
  },

  init() {
    const d = this.data;
    this.group = new THREE.Group();
    const wood = [];
    // The trunk: one thick stem with others grown into it round its foot, as an old banyan's is.
    wood.push({ geometry: new THREE.CylinderGeometry(0.115, 0.185, 0.56, 12), matrix: place(0, 0.28, 0), color: d.bark, shade: [0.72, 1.05] });
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * TAU + 0.3;
      wood.push(rod([Math.cos(a) * 0.3, 0, Math.sin(a) * 0.22], [Math.cos(a) * 0.07, 0.5, Math.sin(a) * 0.06], 0.05, d.bark, 7));
    }
    // The great limbs, going out sideways more than up.
    const limbs = [[-0.82, 0.74, 0.04], [0.86, 0.76, -0.04], [-0.38, 0.88, -0.2], [0.42, 0.9, 0.16], [0, 0.95, 0], [-1.14, 0.78, 0.06], [1.16, 0.8, -0.02]];
    for (const [x, y, z] of limbs) wood.push(rod([0, 0.5, 0], [x, y, z], 0.052, d.bark, 7));
    this.group.add(new THREE.Mesh(mergeParts(wood.map((part) => ({ shade: [0.75, 1.05], ...part }))), flatMaterial()));

    // The crown: wide and low, in heaps of leaves.
    const greens = ['#3d8f3c', '#4fa446', '#2f7c35', '#5bb04e'];
    const heaps = [
      [-0.86, 0.95, 0.02, 0.5, 0.33, 0.42], [0.9, 0.97, 0, 0.5, 0.33, 0.42], [-0.36, 1.1, -0.06, 0.5, 0.35, 0.46], [0.4, 1.12, 0.04, 0.5, 0.35, 0.46],
      [0, 1.19, 0, 0.44, 0.29, 0.4], [-1.2, 0.86, 0.05, 0.3, 0.23, 0.3], [1.22, 0.88, -0.02, 0.3, 0.23, 0.3], [0.02, 0.98, 0.3, 0.46, 0.27, 0.3],
      [-0.62, 0.9, 0.26, 0.34, 0.24, 0.28], [0.66, 0.92, 0.26, 0.34, 0.24, 0.28],
    ];
    const leaves = heaps.map(([x, y, z, rx, ry, rz], i) => ({
      geometry: new THREE.IcosahedronGeometry(1, 3), matrix: place(x, y, z, { sx: rx, sy: ry, sz: rz }), color: greens[i % greens.length], shade: [0.66, 1.1], lumpy: 0.2,
    }));
    // Its figs: small and red, in among the leaves on the side the child sees.
    const random = dice(77);
    for (let i = 0; i < 16; i += 1) {
      const [x, y, z, rx, ry, rz] = heaps[i % heaps.length];
      const a = (random() - 0.5) * 2.2, b = (random() - 0.35) * 1.1;
      leaves.push({ geometry: new THREE.SphereGeometry(0.024, 8, 6), matrix: place(x + Math.sin(a) * Math.cos(b) * rx * 0.98, y + Math.sin(b) * ry * 0.98, z + Math.cos(a) * Math.cos(b) * rz * 0.98), color: '#d9412b' });
    }
    this.group.add(new THREE.Mesh(mergeParts(leaves), flatMaterial()));

    // The roots that hang from its limbs: where each begins, how far down it goes (to the ground, or part of the way), and how thick it is.
    this.roots = [
      [-1.16, 0.06, 0.7, 0.7, 0.03], [-0.96, -0.1, 0.72, 0.34, 0.012], [-0.74, 0.14, 0.72, 0.72, 0.034], [-0.56, -0.02, 0.76, 0.3, 0.012],
      [-0.42, 0.2, 0.74, 0.42, 0.013], [0.34, 0.2, 0.76, 0.36, 0.012], [0.52, -0.04, 0.78, 0.3, 0.012], [0.74, 0.14, 0.74, 0.74, 0.034],
      [0.94, -0.08, 0.74, 0.4, 0.013], [1.18, 0.05, 0.72, 0.72, 0.03], [-0.2, 0.3, 0.76, 0.26, 0.011], [0.14, 0.32, 0.76, 0.3, 0.011],
    ].map(([x, z, top, long, thick], i) => ({ x, z, top, long, thick, order: [0, 6, 1, 8, 4, 9, 7, 2, 10, 3, 5, 11][i] }));
    const root = new THREE.CylinderGeometry(1, 0.8, 1, 7);
    root.translate(0, -0.5, 0);
    this.rootMesh = new THREE.InstancedMesh(root, new THREE.MeshStandardMaterial({ color: '#a58462', roughness: 0.9 }), this.roots.length);
    this.rootMesh.frustumCulled = false;
    this.group.add(this.rootMesh);
    this.matrix = new THREE.Matrix4();
    this.at = new THREE.Vector3();
    this.turn = new THREE.Quaternion();
    this.spin = new THREE.Euler();
    this.size = new THREE.Vector3();

    this.el.setObject3D('mesh', this.group);
    this.pose();
  },

  tick() { this.pose(); },

  pose() {
    if (!this.rootMesh || !this.el.object3D.visible) return;
    const d = this.data;
    const part = partSecond(d.step);
    const clock = stepSeconds();
    this.roots.forEach((root, i) => {
      const k = smooth((part - d.growAt - root.order * 0.3) / (root.long > 0.5 ? 1.5 : 1.0));
      const reaches = root.long >= root.top - 0.03;
      // One that has reached the ground thickens into a trunk of its own; one still hanging swings a little.
      const thick = root.thick * (reaches ? lerp(0.55, 1, smooth((part - d.growAt - root.order * 0.3 - 1.4) / 1.2)) : 1);
      this.at.set(root.x, root.top, root.z);
      this.spin.set(0, 0, reaches ? 0 : 0.07 * Math.sin(clock * 1.4 + i * 1.3) * k);
      this.turn.setFromEuler(this.spin);
      this.size.set(thick, Math.max(0.001, root.long * k), thick);
      this.matrix.compose(this.at, this.turn, this.size);
      this.rootMesh.setMatrixAt(i, this.matrix);
    });
    this.rootMesh.instanceMatrix.needsUpdate = true;
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});
