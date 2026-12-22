/**
 * Small things for the race through the cosy farm (the story of the hare
 * and the tortoise, tools/build/storyharetortoise.js).
 *
 *   raceline    the line painted across the path at the start (a white band)
 *               or at the finish (black and white squares)
 *   confetti    scraps of coloured paper thrown up over the winner, turning as
 *               they fall, for as long as the animals cheer
 *   dustpuffs   dust at a runner's heels
 *   finishtape  the ribbon across the finish, which the winner walks through
 *   napping     the hare asleep: his eyes shut, his chest rising and falling,
 *               and "Z z z" floating up from his head
 *   plodding    the tortoise's walk. His model has no bones and no walk of its
 *               own (its one clip moves only the head): this gives him legs
 *               that step in time with the ground he covers, a shell that
 *               rocks, a head that bobs and looks about, and breath
 *   acting      the hare's body, over his own clips: he lies down by folding
 *               his legs under him, sits up tall, hangs his head, and his
 *               ears and head are never still
 *
 * All are drawn here, in the plain bright colours of the farm they lie in
 * (builders/cosyfarm.js), and download nothing.
 */

import { placeAt, partSecond, readWalk, walkedAt } from '../behaviours/perform.js';
import { solid } from './drawn.js';
import { stepSeconds } from './lesson-seconds.js';

/** The same scraps every time. */
function seeded(seed) {
  let s = Math.floor(seed) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/**
 * `plodding` and `acting` move another object's body and draw nothing of
 * their own. Every object of a lesson is expected to have a shape, though (the
 * walk through the lessons, tools/check/browser/lessons.js, takes one with
 * none for a model that failed to draw): so each is given a speck that is
 * never drawn, where its animal begins.
 */
function speck(el) {
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.MeshBasicMaterial({ visible: false }));
  mark.userData.castShadow = false;
  mark.userData.receiveShadow = false;
  el.setObject3D('mesh', mark);
}
function unspeck(el) {
  const mark = el.getObject3D('mesh');
  mark?.geometry?.dispose();
  mark?.material?.dispose();
  el.removeObject3D('mesh');
}

/* ------------------------------------------------------------- raceline -- */

AFRAME.registerComponent('raceline', {
  schema: {
    /** `start`: a white band. `finish`: squares, black and white. */
    kind: { type: 'string', default: 'start' },
    /** Metres from one edge of the path to the other, and metres along the path. */
    wide: { type: 'number', default: 2 },
    deep: { type: 'number', default: 0.22 },
    /** For the finish: how many squares across. */
    squares: { type: 'int', default: 10 },
  },

  init() {
    const { kind, wide, deep, squares } = this.data;
    const parts = [];
    if (kind === 'finish') {
      // Two rows of squares, laid along the entity's own X: across the path.
      const side = wide / squares;
      for (let row = 0; row < 2; row += 1) {
        for (let k = 0; k < squares; k += 1) {
          parts.push({ w: side, h: 0.012, d: side, x: -wide / 2 + side * (k + 0.5), y: 0, z: (row - 0.5) * side, color: (k + row) % 2 ? '#fbfaf2' : '#2a2a30' });
        }
      }
    } else {
      parts.push({ w: wide, h: 0.012, d: deep, x: 0, y: 0, z: 0, color: '#fffdf2' });
    }
    const mesh = new THREE.Mesh(solid(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
    mesh.userData.castShadow = false;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------- confetti -- */

const COLOURS = ['#e8413a', '#f6b21b', '#2a86e0', '#35b25b', '#f2742b', '#e0489b', '#8a55d6', '#fff6d6'];

/**
 * Scraps of paper thrown up from the ground round the entity, again and again.
 *
 * Where a scrap is, is a plain sum of how many seconds into the step the
 * class is (lesson-seconds.js): every headset sees the same paper in the same
 * place, and the teacher's Pause holds it in the air.
 */
AFRAME.registerComponent('confetti', {
  schema: {
    /** The second of the step at which the first handful goes up. */
    from: { type: 'number', default: 0 },
    /** The second after which no more is thrown: what is in the air comes down, and that is the end of it (-1: it goes on). So that the paper is not cut off in the air when the step changes. */
    to: { type: 'number', default: -1 },
    count: { type: 'int', default: 110 },
    /** Metres either side of the entity the scraps are thrown from, across and deep. */
    wide: { type: 'number', default: 2.4 },
    deep: { type: 'number', default: 1.2 },
    /** How high a scrap is thrown, in metres, and how long it is in the air, in seconds. */
    high: { type: 'number', default: 2.3 },
    air: { type: 'number', default: 2.8 },
    size: { type: 'number', default: 0.075 },
    seed: { type: 'int', default: 5 },
  },

  init() {
    const { count, wide, deep, high, air, size, seed } = this.data;
    const random = seeded(seed);
    const scrap = new THREE.PlaneGeometry(size, size * 1.5);
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, fog: false });
    this.mesh = new THREE.InstancedMesh(scrap, material, count);
    this.mesh.frustumCulled = false;
    this.mesh.userData.castShadow = false;
    this.mesh.userData.receiveShadow = false;
    const colour = new THREE.Color();
    this.scraps = [];
    for (let i = 0; i < count; i += 1) {
      this.mesh.setColorAt(i, colour.set(COLOURS[i % COLOURS.length]));
      this.scraps.push({
        x: (random() * 2 - 1) * wide, z: (random() * 2 - 1) * deep,
        // Thrown a little outwards, and each a little later than the last: a shower, not a blink.
        dx: (random() * 2 - 1) * 0.5, dz: (random() * 2 - 1) * 0.4,
        top: high * (0.6 + random() * 0.4),
        late: random() * air,
        spin: 2 + random() * 5, tumble: 3 + random() * 6, turn: random() * 6.28,
        sway: 0.08 + random() * 0.14,
      });
    }
    this.mesh.instanceColor.needsUpdate = true;
    this.placeAt = new THREE.Matrix4();
    this.where = new THREE.Vector3();
    this.turned = new THREE.Quaternion();
    this.lean = new THREE.Euler();
    this.big = new THREE.Vector3();
    this.el.setObject3D('mesh', this.mesh);
  },

  tick() {
    if (!this.mesh || !showing(this.el)) return;
    const { from, to, air } = this.data;
    const t = stepSeconds() - from;
    this.scraps.forEach((scrap, i) => {
      const since = t - scrap.late;
      // Not thrown yet, or not thrown again after the last throw: no size at all.
      const thrown = scrap.late + Math.floor(since / air) * air;
      const k = since < 0 || (to >= 0 && thrown > to - from) ? -1 : (since % air) / air;
      if (k < 0) {
        this.placeAt.makeScale(0, 0, 0);
      } else {
        // Up quickly, and a slow flutter down: three tenths of the time rising, the rest falling.
        const up = k < 0.3 ? Math.sin((k / 0.3) * Math.PI / 2) : 1 - ((k - 0.3) / 0.7) ** 1.6;
        const sway = Math.sin(since * 3.1 + scrap.turn) * scrap.sway * Math.min(1, k * 3);
        this.where.set(scrap.x + scrap.dx * k + sway, 0.05 + scrap.top * up, scrap.z + scrap.dz * k);
        this.lean.set(since * scrap.tumble, scrap.turn + since * scrap.spin, 0);
        // Small as it leaves the ground and as it lands, so none blinks in or out.
        const grown = Math.min(1, k * 12, (1 - k) * 8);
        this.placeAt.compose(this.where, this.turned.setFromEuler(this.lean), this.big.setScalar(grown));
      }
      this.mesh.setMatrixAt(i, this.placeAt);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  },

  remove() {
    this.mesh?.geometry.dispose();
    this.mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------- dustpuffs -- */

/**
 * Puffs of dust kicked up off the path by a runner: where he starts, and
 * where he pulls up.
 *
 *   puffs   "t x z, t x z, …": the second of the step each puff is kicked
 *           up, and where, in the land's own metres
 *   size    how big a puff grows, in metres across
 *   life    how many seconds a puff lasts
 *
 * A puff is three pale lumps that swell, drift up and are gone: drawn solid,
 * like the clouds of this farm, not as smoke. When each is, is a plain sum
 * of the step's seconds, as everything here is.
 */
AFRAME.registerComponent('dustpuffs', {
  schema: {
    puffs: { type: 'string', default: '' },
    size: { type: 'number', default: 0.34 },
    life: { type: 'number', default: 0.9 },
    color: { type: 'color', default: '#f4e7c6' },
  },

  init() {
    this.puffs = this.data.puffs
      .split(',')
      .map((one) => one.trim().split(/\s+/).map(Number))
      .filter((one) => one.length === 3 && one.every(Number.isFinite));
    if (!this.puffs.length) return;
    const random = seeded(17);
    this.lumps = [];
    for (const [t, x, z] of this.puffs) {
      for (let k = 0; k < 3; k += 1) {
        this.lumps.push({ t: t + k * 0.05, x: x + (random() - 0.5) * 0.3, z: z + (random() - 0.5) * 0.3, big: 0.6 + random() * 0.5, up: 0.25 + random() * 0.35, turn: random() * 6 });
      }
    }
    const material = new THREE.MeshStandardMaterial({ color: this.data.color, flatShading: true, roughness: 1, metalness: 0, emissive: new THREE.Color('#b9a982'), emissiveIntensity: 0.35 });
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), material, this.lumps.length);
    this.mesh.frustumCulled = false;
    this.mesh.userData.castShadow = false;
    this.mesh.userData.receiveShadow = false;
    this.placeAt = new THREE.Matrix4();
    this.where = new THREE.Vector3();
    this.turned = new THREE.Quaternion();
    this.lean = new THREE.Euler();
    this.big = new THREE.Vector3();
    this.el.setObject3D('mesh', this.mesh);
  },

  tick() {
    if (!this.mesh || !showing(this.el)) return;
    const { size, life } = this.data;
    const now = stepSeconds();
    this.lumps.forEach((lump, i) => {
      const k = (now - lump.t) / life;
      if (k <= 0 || k >= 1) {
        this.placeAt.makeScale(0, 0, 0);
      } else {
        // Out quickly, then thinning away to nothing.
        const grown = size * lump.big * Math.sin(Math.PI * Math.sqrt(k));
        this.where.set(lump.x, 0.08 + grown * 0.35 + lump.up * k, lump.z);
        this.lean.set(0, lump.turn + k, 0);
        this.placeAt.compose(this.where, this.turned.setFromEuler(this.lean), this.big.setScalar(Math.max(grown, 0.0001)));
      }
      this.mesh.setMatrixAt(i, this.placeAt);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  },

  remove() {
    this.mesh?.geometry.dispose();
    this.mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------- finishtape -- */

/**
 * The ribbon across the finish: a red tape between two low stakes, which the
 * winner walks through.
 *
 *   wide   metres from stake to stake, across the path (the entity's own X)
 *   high   how high the tape is
 *   cut    the second of the step at which the winner breaks it: its two
 *          halves swing down from their stakes and hang. Left out, it is
 *          whole; a second before the step began (-1), it is already down
 */
AFRAME.registerComponent('finishtape', {
  schema: {
    wide: { type: 'number', default: 2.3 },
    high: { type: 'number', default: 0.34 },
    cut: { type: 'number', default: 100000 },
    color: { type: 'color', default: '#e02b2b' },
    stake: { type: 'color', default: '#b98a4f' },
  },

  init() {
    const { wide, high, color, stake } = this.data;
    const group = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: stake, roughness: 1, metalness: 0 });
    const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
    this.halves = [-1, 1].map((side) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, high + 0.14, 6), wood);
      post.position.set((side * wide) / 2, (high + 0.14) / 2, 0);
      // Half the tape, hung from its stake: it turns about the stake when the tape is broken.
      const hinge = new THREE.Group();
      hinge.position.set((side * wide) / 2, high, 0);
      const half = new THREE.Mesh(new THREE.BoxGeometry(wide / 2, 0.09, 0.012), cloth);
      half.position.set((-side * wide) / 4, 0, 0);
      hinge.add(half);
      group.add(post, hinge);
      return { hinge, side };
    });
    this.el.setObject3D('mesh', group);
  },

  tick() {
    if (!this.halves || !showing(this.el)) return;
    const since = stepSeconds() - this.data.cut;
    const k = since <= 0 ? 0 : Math.min(1, since / 0.55);
    const fallen = k * k * (3 - 2 * k);
    // Carried forward by the one who broke it, then swinging to rest.
    const swing = since <= 0 ? 0 : Math.sin(Math.min(since, 2.4) * 5) * 0.35 * Math.max(0, 1 - since / 2.4);
    for (const { hinge, side } of this.halves) {
      hinge.rotation.set(0, side * (fallen * 0.5 + swing * fallen), side * fallen * 1.35);
    }
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/* -------------------------------------------------------------- napping -- */

/**
 * The hare, asleep.
 *
 * His model (realhare) has one face, and its eyes are open: lying flopped on
 * a bale with "Z z z" over him and his eyes wide open, he does not look
 * asleep to a three-year-old. This shuts them, for as long as he sleeps:
 *
 *   - His eye is PAINTED on the picture his body is drawn with (the white
 *     ring and the black of it), the same patch of the picture for both
 *     sides of his head. While he sleeps his body is drawn with a copy of
 *     that picture in which the patch is fur again, with one dark curved
 *     line across it where the lids meet, and three lashes: a closed eye as
 *     a picture book draws it. Awake, it is his own picture again, at once.
 *   - The shiny black bead that stands out of each eye is a separate small
 *     mesh (its material is called "puple"): hidden while he sleeps.
 *   - His chest swells and sinks, slowly: the bone of his ribs is made a
 *     little wider and the bone after it as much narrower, so that only the
 *     ribs grow and his head and front legs do not.
 *   - "Z z z": three letters that float up from his head one after another,
 *     growing as they rise, and fade. Drawn here as strokes, not with a
 *     font, so they are as bold on a headset as on a laptop. `lean` says how
 *     far to one side they drift on the way up, so that they rise clear of
 *     the word that hangs in the sky over him.
 *
 *   of      the sleeper, by its id
 *   from    the second of the step he falls asleep at (left out: asleep as the step begins)
 *   to      the second he wakes at (left out: he sleeps the step through)
 *
 * Everything is a plain sum of the step's seconds (lesson-seconds.js), so it
 * is the same on every headset, and Back to the step plays it again.
 *
 * The entity stands where the letters leave his head; it does not move with him.
 */

/**
 * Where his eye is on the hare's picture, as shares of the picture's width.
 * It is in two places: the SOCKET (a white ring with black inside it, painted
 * on the side of his head) and the BALL that sits in it (peach, with an
 * orange rim; a round island of the picture that nothing else is drawn from).
 */
const SOCKET = { u: 0.3535, v: 0.8795, r: 0.064 };
const BALL = { u: 0.8721, v: 0.8389, r: 0.0955 };
/**
 * The line where the closed lids meet, across the part of the ball that
 * stands out of his head. On the ball's island of the picture his nose is
 * `forward` degrees round from the picture's own right-hand side, and the top
 * of his head a quarter turn on from that. The line runs from the front
 * corner of the eye to the back one, the front `tilt` degrees the lower, and
 * sags in the middle towards his chin: a sleeper's eye, not a smiling one.
 */
const LID = { u: 0.8565, v: 0.8585, forward: -60, tilt: 25, half: 0.034, sag: 0.014, thick: 0.0095, ink: '#2b1d17' };
/** The bones of his ribs and of his shoulders, as three.js names them once the model is loaded. */
const RIBS = 'body002_08';
const SHOULDERS = 'body001_09';

/** The hare's picture with the eyes painted shut: made once, and shared by every hare that sleeps. */
let shutEyes = null;

function paintShut(open) {
  const image = open.image;
  const W = image.width, H = image.height;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, W, H);

  // 1. Fur over the socket. Each spot inside the patch takes its colour from the fur at the patch's rim: from the two
  // ends of the level line through it and the two ends of the upright one, each pair mixed by how far along it is.
  const cx = Math.round(SOCKET.u * W), cy = Math.round(SOCKET.v * H), R = SOCKET.r * W;
  const reach = Math.ceil(R) + 2, side = reach * 2 + 1;
  const patch = ctx.getImageData(cx - reach, cy - reach, side, side);
  const was = new Uint8ClampedArray(patch.data);
  const rim = (x, y, c) => was[(Math.round(y + reach) * side + Math.round(x + reach)) * 4 + c];
  for (let y = -reach; y <= reach; y += 1) {
    for (let x = -reach; x <= reach; x += 1) {
      const r = Math.hypot(x, y);
      if (r >= R) continue;
      const across = Math.sqrt(R * R - y * y), upright = Math.sqrt(R * R - x * x);
      const kx = (x + across) / (2 * across), ky = (y + upright) / (2 * upright);
      // Soft at the rim, so no edge shows.
      const cover = Math.min(1, (R - r) / (R * 0.16));
      const i = ((y + reach) * side + x + reach) * 4;
      for (let c = 0; c < 3; c += 1) {
        const fur = (rim(-across, y, c) * (1 - kx) + rim(across, y, c) * kx + rim(x, -upright, c) * (1 - ky) + rim(x, upright, c) * ky) / 2;
        patch.data[i + c] = was[i + c] + (fur - was[i + c]) * cover;
      }
    }
  }
  ctx.putImageData(patch, cx - reach, cy - reach);

  // 2. The ball becomes the lid over it: the colour of the fur round the socket, all over.
  const fur = [0, 0, 0];
  for (let n = 0; n < 48; n += 1) {
    const a = (n / 48) * Math.PI * 2;
    for (let c = 0; c < 3; c += 1) fur[c] += rim(Math.cos(a) * R, Math.sin(a) * R, c) / 48;
  }
  ctx.fillStyle = `rgb(${fur.map(Math.round).join(',')})`;
  ctx.beginPath();
  ctx.arc(BALL.u * W, BALL.v * H, BALL.r * W, 0, Math.PI * 2);
  ctx.fill();

  // 3. The line where the lids meet, and three lashes below it.
  const turn = (degrees) => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  const along = turn(LID.forward - LID.tilt);
  const down = turn(LID.forward - LID.tilt - 90); // towards his chin
  const spot = (k, off) => [(LID.u + along[0] * k * LID.half + down[0] * off) * W, (LID.v + along[1] * k * LID.half + down[1] * off) * H];
  // A curve through the two corners that is `sag` lower in the middle.
  const curve = (k) => spot(k, LID.sag * (1 - k * k));
  ctx.strokeStyle = LID.ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = LID.thick * W;
  ctx.beginPath();
  for (let n = 0; n <= 24; n += 1) {
    const [x, y] = curve(-1 + n / 12);
    if (n) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.lineWidth = LID.thick * W * 0.62;
  for (const k of [-0.55, 0, 0.55]) {
    const [x, y] = curve(k);
    const [tx, ty] = spot(k * 1.25, LID.sag * (1 - k * k) + LID.thick * 1.6);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
  }

  const shut = new THREE.CanvasTexture(canvas);
  for (const key of ['flipY', 'colorSpace', 'wrapS', 'wrapT', 'minFilter', 'magFilter', 'anisotropy', 'channel', 'generateMipmaps']) shut[key] = open[key];
  shut.needsUpdate = true;
  return shut;
}

/** One letter Z, as three thick strokes with a dark edge. */
function zLetter() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const draw = (width, ink) => {
    ctx.lineWidth = width; ctx.strokeStyle = ink;
    ctx.beginPath(); ctx.moveTo(40, 40); ctx.lineTo(120, 40); ctx.lineTo(40, 120); ctx.lineTo(120, 120); ctx.stroke();
  };
  draw(46, '#1d2a5c');
  draw(24, '#ffe680');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const eased = (k) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); };

AFRAME.registerComponent('napping', {
  // His bones are set by his own part first (behaviours/perform.js), and his ribs widened after.
  after: ['perform'],

  schema: {
    of: { type: 'string' },
    from: { type: 'number', default: -1 },
    to: { type: 'number', default: 100000 },
    /** The letters: how big the biggest is (metres), how far they rise and drift sideways, and how many seconds one takes. */
    size: { type: 'number', default: 0.9 },
    rise: { type: 'number', default: 1.5 },
    lean: { type: 'number', default: 0.7 },
    every: { type: 'number', default: 3.4 },
    /** How much wider his ribs are at the top of a breath (0.06: six parts in a hundred), and how many seconds a breath takes. */
    breath: { type: 'number', default: 0.06 },
    breathEvery: { type: 'number', default: 3.4 },
    /** How many seconds he had been asleep already when the step began: his breath and the letters go on from there. */
    lead: { type: 'number', default: 0 },
    /** true: the letters only (his eyes and his breath are another's to keep: the letters left over a place he has just gone from). */
    letters: { type: 'boolean', default: false },
  },

  init() {
    this.map = zLetter();
    this.letters = [0, 1, 2].map(() => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.map, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
      sprite.userData.castShadow = false;
      sprite.renderOrder = 5;
      sprite.scale.setScalar(0.0001);
      return sprite;
    });
    const group = new THREE.Group();
    group.add(...this.letters);
    this.el.setObject3D('mesh', group);
    /** The sleeper's parts, once his model has arrived. */
    this.hare = null;
    this.shut = null;
  },

  /** Find his body, the beads of his eyes and the bones of his chest; and have the picture with shut eyes ready. */
  find() {
    const root = document.getElementById(this.data.of)?.getObject3D('mesh');
    if (!root) return null;
    const hare = { body: null, open: null, beads: [], ribs: root.getObjectByName(RIBS) ?? null, shoulders: root.getObjectByName(SHOULDERS) ?? null };
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material?.name === 'puple') hare.beads.push(o);
      else if (o.material?.emissiveMap?.image && !hare.body) hare.body = o;
    });
    if (hare.body) {
      hare.open = hare.body.material.emissiveMap;
      if (!shutEyes) {
        try {
          shutEyes = { picture: paintShut(hare.open), users: 0 };
          // Sent to the graphics chip now, not at the moment he shuts his eyes.
          this.el.sceneEl.renderer?.initTexture?.(shutEyes.picture);
        } catch (error) {
          console.warn(`[napping] the hare's eyes could not be painted shut: ${error.message}`);
        }
      }
      if (shutEyes) { shutEyes.users += 1; this.shut = shutEyes; }
    } else {
      console.warn(`[napping] ${this.data.of}: no body with a picture to paint shut eyes on`);
    }
    return hare;
  },

  /** His eyes: shut, or his own again. */
  eyes(shut) {
    const { hare } = this;
    if (hare.body && this.shut) hare.body.material.emissiveMap = shut ? this.shut.picture : hare.open;
    for (const bead of hare.beads) bead.visible = !shut;
  },

  tick() {
    if (!showing(this.el)) return;
    if (!this.hare) { this.hare = this.find(); if (!this.hare) return; }
    const { from, to, size, rise, lean, every, breath, breathEvery, lead } = this.data;
    const t = stepSeconds();
    const slept = t + lead;
    const asleep = t >= from && t < to;
    if (asleep !== this.asleep && !this.data.letters) { this.asleep = asleep; this.eyes(asleep); }

    // Breathing: in over the first half of each breath, out over the second. None while he is awake.
    const { ribs, shoulders } = this.hare;
    if (ribs && shoulders && !this.data.letters) {
      const deep = asleep ? eased((t - from) / 1.5) : 0;
      const wide = 1 + breath * deep * (0.5 - 0.5 * Math.cos((slept * Math.PI * 2) / breathEvery));
      ribs.scale.set(wide, 1, wide);
      shoulders.scale.set(1 / wide, 1, 1 / wide);
    }

    // The letters begin a moment after his eyes shut, and are gone a moment after they open.
    const there = eased((t - from - 0.2) / 0.4) * (1 - eased((t - to) / 0.25));
    this.letters.forEach((sprite, i) => {
      const k = (((slept / every) + i / 3) % 1 + 1) % 1;
      sprite.position.set(lean * k + Math.sin(k * Math.PI * 2) * 0.07, k * rise, 0);
      sprite.scale.setScalar(Math.max(0.0001, size * (0.42 + k * 0.58) * there));
      sprite.material.opacity = Math.min(1, k * 7) * (1 - eased((k - 0.72) / 0.28));
    });
  },

  remove() {
    if (this.hare && !this.data.letters) {
      if (this.asleep) this.eyes(false);
      const { ribs, shoulders } = this.hare;
      ribs?.scale.set(1, 1, 1);
      shoulders?.scale.set(1, 1, 1);
    }
    if (this.shut) {
      this.shut.users -= 1;
      if (this.shut.users <= 0) { this.shut.picture.dispose(); if (shutEyes === this.shut) shutEyes = null; }
    }
    for (const sprite of this.letters) sprite.material.dispose();
    this.map.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------- plodding -- */

/**
 * The tortoise, walking.
 *
 * His model (realtortoise) is a scan with a stored animation, and the
 * animation is only his head looking about: his legs never move. Slid along
 * the path he is a toy pulled on a string. So he is given what a rigged model
 * has, here, when he loads: a few bones (four legs, the shell, the neck, the
 * head, the tail), and each corner of his skin tied to the bones near it by
 * where it is on his body. Then his legs are stepped by sum:
 *
 *   - How far he has gone along his path (behaviours/perform.js `walkedAt`)
 *     says where in its stride each leg is. A foot on the ground goes back
 *     under him exactly as fast as he goes forward, so it stays where it was
 *     put down; then it lifts, swings forward and is put down again. The
 *     legs go in pairs, corner to corner, as a tortoise's do. He slows: they
 *     slow. He stops: they stop, and any foot in the air is set down.
 *   - Turning where he stands counts as walking (`pivot`), so he steps round.
 *   - His shell rocks from side to side and dips a little with each step; his
 *     head pushes forward and back with it.
 *   - Standing or walking he breathes, his head wanders, and it turns to look
 *     where the story says (`looks`); `rise` has him push up tall on his legs.
 *
 * All of it is a plain sum of the step's seconds and of his written path, so
 * it is the same on every headset and holds still on Pause. `walked` (metres
 * gone before this step) and `lead` (seconds gone) carry his stride and his
 * breath over from the step before: a new step's tortoise does not start
 * again from the first frame.
 *
 *   of       the tortoise, by its id
 *   stride   metres of ground for one whole turn of his four legs
 *   looks    "second yaw pitch over, …": where his head turns (degrees, to
 *            his own left and up), reached `over` seconds after that second
 *   rise     "second share over, …": how tall he stands (0: as he is, 1: up on his toes)
 *   nod      how much of the model's own head movement is laid on top (0 to 1)
 */

/** Where his parts are, in the model's own metres (he is 0.3 m tall, facing +z). Found by looking at where his corners lie. */
const TORT = {
  front: { pivot: [0.15, 0.075, 0.225], foot: [0.235, 0, 0.265] },
  back: { pivot: [0.13, 0.07, -0.165], foot: [0.17, 0, -0.17] },
  neck: [0, 0.115, 0.205],
  head: [0, 0.135, 0.255],
  tail: [0, 0.085, -0.265],
  /** The share of a stride each foot is on the ground for, and how high it lifts between. */
  down: 0.7,
  lift: 0.028,
  /** When in the stride each leg sets down: front left and back right together, then the other two. */
  when: { FL: 0, BR: 0.06, FR: 0.5, BL: 0.56 },
};

const ramp = (a, b, v) => { const k = (v - a) / (b - a); const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); };

/** How much each corner of his skin belongs to each bone, by where it is: [front leg, back leg, neck, head, tail] (the rest is shell). */
function tortoiseShares(x, y, z) {
  const side = Math.abs(x);
  const front = ramp(0.112, 0.15, side) * ramp(0.203, 0.235, z) * ramp(0.155, 0.11, y);
  const back = ramp(0.095, 0.13, side) * ramp(-0.085, -0.115, z) * ramp(-0.265, -0.238, z) * ramp(0.094, 0.064, y);
  const throat = ramp(0.092, 0.06, side) * ramp(0.2, 0.238, z) * ramp(0.228, 0.2, y);
  const head = throat * ramp(0.245, 0.278, z);
  const tail = ramp(0.045, 0.025, side) * ramp(-0.262, -0.288, z) * ramp(0.115, 0.095, y);
  return [front, back, throat - head, head, tail];
}

/** "a b c, a b c" as rows of numbers. */
const rows = (text) => String(text ?? '').split(',').map((one) => one.trim().split(/\s+/).map(Number)).filter((one) => one.length > 1 && one.every(Number.isFinite));

/** A number led from one value to the next: each row is [second, value…, over]; it is on its way for `over` seconds from that second. */
function led(list, t, n, out) {
  for (let k = 0; k < n; k += 1) out[k] = 0;
  for (const row of list) {
    const over = row[n + 1] ?? 0.6;
    const share = over > 0 ? eased((t - row[0]) / over) : t >= row[0] ? 1 : 0;
    if (share <= 0) break;
    for (let k = 0; k < n; k += 1) out[k] += (row[k + 1] - out[k]) * share;
  }
  return out;
}

AFRAME.registerComponent('plodding', {
  after: ['perform'],

  schema: {
    of: { type: 'string' },
    stride: { type: 'number', default: 0.4 },
    /** A turn on the spot: metres walked for each radian turned. */
    pivot: { type: 'number', default: 0.42 },
    walked: { type: 'number', default: 0 },
    lead: { type: 'number', default: 0 },
    looks: { type: 'string', default: '' },
    rise: { type: 'string', default: '' },
    nod: { type: 'number', default: 0.5 },
  },

  init() {
    speck(this.el);
    this.rig = null;
    this.looks = rows(this.data.looks);
    this.rise = rows(this.data.rise);
    this.look = [0, 0];
    this.tall = [0];
    this.turn = new THREE.Quaternion();
    this.lean = new THREE.Euler();
    this.arm = new THREE.Vector3();
  },

  /** Give him bones, and tie his skin to them. Done once, when his model is there. */
  build() {
    const el = document.getElementById(this.data.of);
    const root = el?.getObject3D('mesh');
    const score = el?.components.perform?.read;
    if (!root || !score) return null;
    let skin = null;
    root.traverse((o) => { if (o.isMesh && !skin) skin = o; });
    if (!skin) return null;
    if (skin.isSkinnedMesh) { console.warn(`[plodding] ${this.data.of} has bones of its own`); return null; }

    root.updateMatrixWorld(true);
    // His corners in the model's own metres: from the mesh's own space to the model's.
    const toModel = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(skin.matrixWorld);
    const geometry = skin.geometry;
    const corners = geometry.attributes.position;
    const index = new Uint16Array(corners.count * 4), weight = new Float32Array(corners.count * 4);
    const at = new THREE.Vector3();
    // Bones: 0 shell, 1 to 4 legs (front left, front right, back left, back right), 5 neck, 6 head, 7 tail.
    for (let i = 0; i < corners.count; i += 1) {
      at.fromBufferAttribute(corners, i).applyMatrix4(toModel);
      const [front, back, neck, head, tail] = tortoiseShares(at.x, at.y, at.z);
      const left = at.x > 0;
      const all = [[front ? (left ? 1 : 2) : 0, front], [back ? (left ? 3 : 4) : 0, back], [5, neck], [6, head], [7, tail]].filter((one) => one[1] > 0.002).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const used = Math.min(1, all.reduce((sum, one) => sum + one[1], 0));
      const scale = all.length ? used / all.reduce((sum, one) => sum + one[1], 0) : 0;
      index[i * 4] = 0; weight[i * 4] = 1 - used;
      all.forEach(([bone, share], k) => { index[i * 4 + 1 + k] = bone; weight[i * 4 + 1 + k] = share * scale; });
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4));

    const bone = (parent, [x, y, z], from = [0, 0, 0]) => { const b = new THREE.Bone(); b.position.set(x - from[0], y - from[1], z - from[2]); parent.add(b); return b; };
    const base = new THREE.Group();
    root.add(base);
    const shell = bone(base, [0, 0, 0]);
    const mirror = ([x, y, z]) => [-x, y, z];
    const legs = [
      { name: 'FL', ...TORT.front, side: 1, fore: true },
      { name: 'FR', pivot: mirror(TORT.front.pivot), foot: mirror(TORT.front.foot), side: -1, fore: true },
      { name: 'BL', ...TORT.back, side: 1, fore: false },
      { name: 'BR', pivot: mirror(TORT.back.pivot), foot: mirror(TORT.back.foot), side: -1, fore: false },
    ].map((leg) => ({ ...leg, bone: bone(base, leg.pivot), reach: new THREE.Vector3(leg.foot[0] - leg.pivot[0], leg.foot[1] - leg.pivot[1], leg.foot[2] - leg.pivot[2]) }));
    const neck = bone(shell, TORT.neck);
    const head = bone(neck, TORT.head, TORT.neck);
    const tail = bone(shell, TORT.tail);

    const skinned = new THREE.SkinnedMesh(geometry, skin.material);
    skinned.name = skin.name;
    skinned.position.copy(skin.position); skinned.quaternion.copy(skin.quaternion); skinned.scale.copy(skin.scale);
    skinned.morphTargetInfluences = skin.morphTargetInfluences ? [...skin.morphTargetInfluences] : undefined;
    skinned.morphTargetDictionary = skin.morphTargetDictionary;
    skinned.castShadow = skin.castShadow; skinned.receiveShadow = skin.receiveShadow;
    skinned.userData = skin.userData; skinned.renderOrder = skin.renderOrder; skinned.layers.mask = skin.layers.mask;
    // His legs reach outside the box he was measured in.
    skinned.frustumCulled = false;
    skin.parent.add(skinned);
    skin.parent.remove(skin);
    root.updateMatrixWorld(true);
    skinned.bind(new THREE.Skeleton([shell, ...legs.map((leg) => leg.bone), neck, head, tail]));

    // The model's own clip: his head looking about. Read here, by hand, so that it can be laid on as lightly as wanted.
    const clip = (root.animations ?? [])[0];
    const track = clip?.tracks.find((one) => one.name.endsWith('.morphTargetInfluences'));
    const own = track && skinned.morphTargetInfluences ? { read: track.createInterpolant(), long: clip.duration } : null;

    const size = el.object3D.scale.y || 1;
    return { el, skinned, shell, legs, neck, head, tail, own, size, walk: readWalk(score, this.data.pivot), score };
  },

  tick() {
    if (!showing(this.el)) return;
    if (!this.rig) { this.rig = this.build(); if (!this.rig) return; }
    const { rig, data } = this;
    if (!rig.el.object3D.visible) return;
    const t = stepSeconds();
    const life = t + data.lead;

    // How far he has gone, and how fast he is going: in strides.
    const far = data.walked + walkedAt(rig.walk, t);
    const pace = (walkedAt(rig.walk, t + 0.06) - walkedAt(rig.walk, t - 0.06)) / 0.12;
    const going = ramp(0.005, 0.07, pace);
    const stride = far / data.stride;
    // The stride in his own metres: he is drawn `size` times as big as his model.
    const half = (TORT.down * data.stride) / rig.size / 2;

    led(this.rise, t, 1, this.tall);
    const tall = this.tall[0];

    for (const leg of rig.legs) {
      const p = (((stride - TORT.when[leg.name]) % 1) + 1) % 1;
      let back, up = 0;
      if (p < TORT.down) back = half * (1 - (2 * p) / TORT.down);
      else {
        // Through the air: it leaves the ground going back as fast as the ground does, and is set down going so again.
        const u = (p - TORT.down) / (1 - TORT.down), u2 = u * u, u3 = u2 * u;
        const m = ((-2 * half) / TORT.down) * (1 - TORT.down);
        back = (2 * u3 - 3 * u2 + 1) * -half + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * half + (u3 - u2) * m;
        up = TORT.lift * Math.sin(Math.PI * u) ** 2 * going;
      }
      // A front leg rows a little, out and round; a back leg swings under him.
      const swing = leg.fore ? this.lean.set(0, -leg.side * back * 3.2, 0) : this.lean.set(-back * 2.4, 0, 0);
      leg.bone.quaternion.setFromEuler(swing);
      this.arm.copy(leg.reach).applyQuaternion(leg.bone.quaternion);
      // The foot is where the stride says, whatever the leg's turn did: the bone is moved to make it so.
      leg.bone.position.set(
        leg.pivot[0] + leg.reach.x - this.arm.x,
        leg.pivot[1] + leg.reach.y - this.arm.y + up,
        leg.pivot[2] + leg.reach.z - this.arm.z + back + (leg.fore ? 0.008 : 0),
      );
    }

    // His shell: over the feet that are down, dipping twice a stride; and his breath.
    const turnOf = stride * Math.PI * 2;
    const breath = Math.sin(life * 1.9);
    rig.shell.position.set(
      Math.sin(turnOf) * 0.0035 * going,
      (0.5 - 0.5 * Math.cos(turnOf * 2)) * -0.004 * going + breath * 0.0012 + tall * 0.045,
      0,
    );
    rig.shell.quaternion.setFromEuler(this.lean.set(
      (Math.sin(turnOf * 2 + 0.6) * 0.012 * going) - tall * 0.13,
      Math.sin(turnOf + 0.5) * 0.028 * going,
      Math.sin(turnOf) * -0.034 * going,
    ));

    // His head: pushed forward and back with the walk, wandering a little always, and turned to look where the story says.
    led(this.looks, t, 2, this.look);
    const wander = Math.sin(life * 0.47 + 1.3) * 0.11 + Math.sin(life * 1.03) * 0.05;
    const yaw = this.look[0] * (Math.PI / 180) + wander * (1 - 0.6 * going);
    const pitch = -this.look[1] * (Math.PI / 180) + Math.sin(life * 0.61) * 0.04 - tall * 0.2;
    const push = Math.sin(turnOf * 2 - 0.8) * going;
    rig.neck.position.set(TORT.neck[0], TORT.neck[1] + breath * 0.001, TORT.neck[2] + push * 0.007 + breath * 0.0015);
    rig.neck.quaternion.setFromEuler(this.lean.set(pitch * 0.45 + push * 0.03, yaw * 0.45, 0, 'YXZ'));
    rig.head.quaternion.setFromEuler(this.lean.set(pitch * 0.55 - push * 0.045, yaw * 0.55, yaw * -0.12, 'YXZ'));
    rig.tail.quaternion.setFromEuler(this.lean.set(0, Math.sin(life * 2.3) * 0.16 + Math.sin(turnOf) * 0.2 * going, 0));
    this.lean.order = 'XYZ';

    // The model's own head movement, lightly.
    if (rig.own && data.nod > 0) {
      const now = rig.own.read.evaluate((life * 0.6) % rig.own.long);
      const into = rig.skinned.morphTargetInfluences;
      for (let k = 0; k < into.length; k += 1) into[k] = (now[k] ?? 0) * data.nod;
    }
  },

  remove() {
    // (His bones go with his model.)
    unspeck(this.el);
  },
});

/* --------------------------------------------------------------- acting -- */

/**
 * The hare's body, acting.
 *
 * His model has three clips (sitting, a lolloping walk, a run) and they are
 * good; but the story also has him sit up tall and boast, crouch for the
 * start, yawn, lie down, sleep, wake and hang his head, and for those there
 * is no clip. Tilting the whole model does not do: a hare tipped over and
 * sunk into the ground is not a hare lying down. He has bones, so he is
 * posed: each pose below is a set of turns laid on top of whatever his clip
 * is doing (degrees about each bone's own axes; for all his bones the first
 * is "nod forward"), and he is led from pose to pose smoothly.
 *
 *   lie      down on his belly: his chest to the ground, forelegs folded out
 *            in front, haunches tucked, head low over his paws, ears laid back
 *   tall     up on his hind legs, paws held to his chest: showing off
 *   crouch   gathered to spring, ears half back
 *   stretch  forelegs out, chest low, nose in the air: a yawn
 *   droop    his head hung and his ears flopped out: ashamed
 *
 * The score (as text, like a part in perform.js):
 *
 *   poses   [{ t, pose, over, head, ears, still }]: from second `t` he goes to
 *           that pose over `over` seconds; his head follows `head` seconds
 *           later and his ears `ears` seconds later (a body settles first, and
 *           the ears are the last thing down). `pose: "sit"` is his clip as it
 *           is. `still`: in this pose he does not twitch (asleep).
 *   looks   [{ t, yaw, pitch, over }]: where his head turns (degrees to his
 *           own left, and up)
 *   lead    seconds of the lesson gone by when the step began, so that his
 *           twitching goes on from the step before
 *
 * And always, unless `still`: an ear flicks now and then, his head is never
 * quite at rest, and when he hops his ears are left behind a little and
 * follow (read off his written path, so it is the same on every headset).
 *
 * A bone that his clip does not move keeps what was last written to it, so
 * each turn is laid on what the clip left, not on last frame's result.
 */
const SIDES = (name, turn) => ({ [`${name}L`]: turn, [`${name}R`]: [turn[0], -(turn[1] ?? 0), -(turn[2] ?? 0)] });
const HARE_POSES = {
  sit: {},
  lie: {
    body004: [31], ...SIDES('BackLeg001', [-31]), tail001: [-20], body003: [8], body002: [4],
    neck002: [-17], neck001: [-10], Head001: [5],
    ...SIDES('FrontLeg001', [-10]), ...SIDES('FrontLeg002', [58]), ...SIDES('FrontLeg003', [-135]), ...SIDES('FrontLeg004', [30]), ...SIDES('FrontLeg005', [35]),
    ...SIDES('ear001', [-70]), ...SIDES('ear002', [-14]),
  },
  tall: {
    body004: [-30], ...SIDES('BackLeg001', [30]), body003: [-6], neck002: [19], neck001: [9], Head001: [4],
    ...SIDES('FrontLeg002', [25]), ...SIDES('FrontLeg003', [-75]), ...SIDES('FrontLeg004', [45]), ...SIDES('ear001', [6]),
  },
  crouch: {
    body004: [13], ...SIDES('BackLeg001', [-13]), neck002: [-12], neck001: [-6], Head001: [4],
    ...SIDES('FrontLeg002', [22]), ...SIDES('FrontLeg003', [-44]), ...SIDES('FrontLeg004', [14]), ...SIDES('FrontLeg005', [10]),
    ...SIDES('ear001', [-38]), ...SIDES('ear002', [-8]),
  },
  stretch: {
    body004: [20], ...SIDES('BackLeg001', [-20]), body003: [6], neck002: [-34], neck001: [-22], Head001: [-26],
    ...SIDES('FrontLeg002', [-8]), ...SIDES('FrontLeg003', [-62]), ...SIDES('FrontLeg004', [22]), ...SIDES('FrontLeg005', [28]), ...SIDES('ear001', [-40]),
  },
  droop: {
    body004: [6], ...SIDES('BackLeg001', [-6]), neck002: [22], neck001: [13], Head001: [12],
    ...SIDES('ear001', [-34, 0, -52]), ...SIDES('ear002', [-12, 0, -14]),
  },
};
/** Which of his bones follow late: his head and neck, and his ears. */
const partOf = (name) => (name.startsWith('ear') ? 'ears' : /^(neck|Head)/.test(name) ? 'head' : 'body');
/** A bone as three.js names it once loaded ("body.004_02" is "body004_02"): found by how its name begins. */
function boneNamed(root, name) {
  let found = null;
  root.traverse((o) => { if (!found && o.isBone && o.name.startsWith(`${name}_`)) found = o; });
  return found;
}

AFRAME.registerComponent('acting', {
  after: ['perform'],

  schema: {
    of: { type: 'string' },
    score: { type: 'string', default: '{}' },
  },

  init() {
    speck(this.el);
    this.score = JSON.parse(this.data.score);
    this.body = null;
    this.turned = new THREE.Quaternion();
    this.lean = new THREE.Euler();
    this.here = { x: 0, y: 0, z: 0 };
  },

  find() {
    const el = document.getElementById(this.data.of);
    const root = el?.getObject3D('mesh');
    if (!root) return null;
    const names = new Set(['neck002', 'neck001', 'Head001', 'ear001L', 'ear001R', 'ear002L', 'ear002R']);
    for (const pose of Object.values(HARE_POSES)) for (const name of Object.keys(pose)) names.add(name);
    const bones = [];
    for (const name of names) {
      const bone = boneNamed(root, name);
      if (bone) bones.push({ name, bone, part: partOf(name), under: bone.quaternion.clone(), wrote: new THREE.Quaternion(NaN, 0, 0, 1), turn: [0, 0, 0] });
    }
    if (!bones.length) { console.warn(`[acting] ${this.data.of}: none of the hare's bones were found`); return null; }
    return { el, bones, path: el.components.perform ?? null };
  },

  tick() {
    if (!showing(this.el)) return;
    if (!this.body) { this.body = this.find(); if (!this.body) return; }
    const { body, score } = this;
    const t = stepSeconds();
    const life = t + (score.lead ?? 0);

    // Where his head is turned.
    let yaw = 0, pitch = 0;
    for (const look of score.looks ?? []) {
      const share = eased((t - look.t) / (look.over ?? 0.5));
      if (share <= 0) break;
      yaw += ((look.yaw ?? 0) - yaw) * share;
      pitch += ((look.pitch ?? 0) - pitch) * share;
    }
    // Never quite at rest; and his ears, left behind by a hop.
    // (Not when he is in a pose marked `still`: asleep. He goes still, and stirs again, as he goes into the pose and out of it.)
    let awake = 1;
    for (const change of score.poses ?? []) {
      const share = eased((t - change.t) / (change.over ?? 0.6));
      if (share > 0) awake += ((change.still ? 0 : 1) - awake) * share;
    }
    yaw += (Math.sin(life * 0.9 + 0.4) * 5 + Math.sin(life * 2.1) * 2) * awake;
    pitch += Math.sin(life * 1.3) * 2 * awake;
    let rising = 0;
    const part = body.path;
    if (part?.read && awake > 0) {
      const at = (when) => placeAt(part.read, partSecond(part.score.loop, Math.max(0, when)), this.here).y;
      rising = (at(t + 0.02) - at(t - 0.1)) / 0.12;
    }
    const swept = Math.max(-34, Math.min(30, -rising * 11));

    for (const one of body.bones) {
      // The pose he is in, or between: each change is on its way for `over` seconds, his head and ears a little after his body.
      const { turn } = one;
      turn[0] = 0; turn[1] = 0; turn[2] = 0;
      for (const change of score.poses ?? []) {
        const share = eased((t - change.t - (one.part === 'body' ? 0 : change[one.part] ?? 0)) / (change.over ?? 0.6));
        if (share <= 0) continue;
        const to = HARE_POSES[change.pose]?.[one.name];
        for (let k = 0; k < 3; k += 1) turn[k] += ((to?.[k] ?? 0) - turn[k]) * share;
      }
      if (one.name === 'neck002' || one.name === 'neck001') { turn[0] -= pitch * 0.3; turn[1] += yaw * 0.3; }
      // (His head bone lies along his nose: to turn it left is to roll it about its third axis.)
      if (one.name === 'Head001') { turn[0] -= pitch * 0.4; turn[2] -= yaw * 0.4; }
      if (one.part === 'ears') {
        const left = one.name.endsWith('L');
        // A flick of one ear, now and then: which ear and when is a plain sum of the clock.
        const slot = Math.floor(life / 1.7), into = life / 1.7 - slot;
        const chosen = ((slot * 7 + 3) % 5 < 2) && (slot % 2 === 0) === left;
        const flick = chosen && into < 0.22 ? Math.sin((into / 0.22) * Math.PI) : 0;
        turn[0] += (swept * (one.name.startsWith('ear001') ? 0.6 : 0.4) + flick * (one.name.startsWith('ear001') ? -16 : -6)) * awake;
        turn[2] += Math.sin(life * 0.7 + (left ? 0 : 1.9)) * 2.5 * awake * (left ? 1 : -1);
      }

      // What his clip left in the bone: unless nothing has written to it since this did.
      const { bone } = one;
      if (!bone.quaternion.equals(one.wrote)) one.under.copy(bone.quaternion);
      const DEG = Math.PI / 180;
      bone.quaternion.copy(one.under).multiply(this.turned.setFromEuler(this.lean.set(turn[0] * DEG, turn[1] * DEG, turn[2] * DEG)));
      one.wrote.copy(bone.quaternion);
    }
  },

  remove() {
    for (const one of this.body?.bones ?? []) if (one.bone.quaternion.equals(one.wrote)) one.bone.quaternion.copy(one.under);
    unspeck(this.el);
  },
});
