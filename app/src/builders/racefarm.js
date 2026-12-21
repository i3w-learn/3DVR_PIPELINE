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
 *
 * All are drawn here, in the plain bright colours of the farm they lie in
 * (builders/cosyfarm.js), and download nothing.
 */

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
    const { from, air } = this.data;
    const t = stepSeconds() - from;
    this.scraps.forEach((scrap, i) => {
      const since = t - scrap.late;
      // Not thrown yet: no size at all.
      const k = since < 0 ? -1 : (since % air) / air;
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
    const { from, to, size, rise, lean, every, breath, breathEvery } = this.data;
    const t = stepSeconds();
    const asleep = t >= from && t < to;
    if (asleep !== this.asleep) { this.asleep = asleep; this.eyes(asleep); }

    // Breathing: in over the first half of each breath, out over the second. None while he is awake.
    const { ribs, shoulders } = this.hare;
    if (ribs && shoulders) {
      const deep = asleep ? eased((t - from) / 1.5) : 0;
      const wide = 1 + breath * deep * (0.5 - 0.5 * Math.cos((t * Math.PI * 2) / breathEvery));
      ribs.scale.set(wide, 1, wide);
      shoulders.scale.set(1 / wide, 1, 1 / wide);
    }

    // The letters begin a moment after his eyes shut, and are gone a moment after they open.
    const there = eased((t - from - 0.2) / 0.4) * (1 - eased((t - to) / 0.25));
    this.letters.forEach((sprite, i) => {
      const k = (((t / every) + i / 3) % 1 + 1) % 1;
      sprite.position.set(lean * k + Math.sin(k * Math.PI * 2) * 0.07, k * rise, 0);
      sprite.scale.setScalar(Math.max(0.0001, size * (0.42 + k * 0.58) * there));
      sprite.material.opacity = Math.min(1, k * 7) * (1 - eased((k - 0.72) / 0.28));
    });
  },

  remove() {
    if (this.hare) {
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
