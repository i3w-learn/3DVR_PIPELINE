/**
 * The eight things of the "A and An" lesson (tools/build/aan.js), each made
 * by hand of simple shapes in one toy style, and each with a small part to
 * play:
 *
 *   an apple      drops onto the stand, bounces and rocks; its leaf waves
 *   a ball        bounces in from the side, rolling as it comes
 *   an egg        comes up at the edge of the stand and rolls in, wobbles,
 *                 cracks, and a chick peeps out and ducks back in; after the
 *                 voice the chick comes out again and stays
 *   a cat         leaps up onto the stand, turns to the child and sits; tips
 *                 her head
 *   an umbrella   drops in shut, pops open and spins
 *   a dog         jumps up onto the stand, trots to the middle, turns to the
 *                 child, barks twice and wags
 *   an owl        flies down and in, folds its wings, blinks and looks about
 *   a kite        swoops in on its string and rides the wind over its reel
 *
 * Each thing's words are written just over it, so nothing here hops or flies
 * up into them: the bounces are low once a thing is under its words.
 *
 *   aanthing   one of them. Big (`mode: act`) it plays its part in its own
 *              step; small (`mode: mini`) it stands with the others on the
 *              first step and the last, and on the last it lights and hops
 *              as the voice names it and again when everyone cheers.
 *
 * Every frame is a sum of the second of the step the class is in
 * (lesson-seconds.js): a paused lesson holds still, a step gone back to plays
 * again from its beginning, and every headset sees the egg crack at the same
 * moment. The four voices name the things at different seconds on the last
 * step, so those seconds are given for each language and the one being
 * spoken is used.
 *
 * Each thing is drawn one unit tall, standing on its entity's own place and
 * facing +z (the child), and the whole is drawn `tall` metres. The cat is the
 * cat of the young-ones lesson and the dog the dog of The Greedy Dog, both
 * put together again here in fewer pieces.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const out = (k) => 1 - Math.pow(1 - clamp01(k), 3);
const outBack = (k) => { const c = clamp01(k) - 1; return 1 + c * c * (2.6 * c + 1.6); };
const bump = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI));
const ball = (r, across = 20, down = 14) => new THREE.SphereGeometry(r, across, down);

/** The language the class is hearing: the folder of the clip being played (as space-labels.js reads it), or the page's own. */
export function spokenLanguage() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/** A table written as JSON, one entry for each language: what it says for the language being spoken (English's, if it has none). */
export function forLanguage(text) {
  let table = {};
  try { table = JSON.parse(text || '{}'); } catch { table = {}; }
  return () => table[spokenLanguage()] ?? table.en ?? Object.values(table)[0];
}

/** What every thing here is made of: its colours are painted on its corners, and it has a little shine, as a painted toy has. */
let stuff = null;
const toyStuff = () => (stuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0, side: THREE.DoubleSide }));

/** One coloured piece: a shape, where it goes, and how much darker its foot is than its top. */
const P = (geometry, color, at = [0, 0, 0], how = {}, shade = [0.86, 1.05]) => ({ geometry, matrix: place(at[0], at[1], at[2], how), color, shade });
/** The same piece, moved as a whole by `matrix` (for a piece that belongs to a part that is itself turned). */
const within = (matrix, piece) => ({ ...piece, matrix: matrix.clone().multiply(piece.matrix) });
const made = (parts) => new THREE.Mesh(mergeParts(parts), toyStuff());
const joint = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

/**
 * A skin stretched over a grid: `at(u, v)` says where the corner at `u`
 * (round, 0–1) and `v` (along, 0–1) is. For shapes a lathe cannot turn: an
 * egg shell with a broken edge, an umbrella's panel with a scalloped hem.
 */
function skin(across, along, at, turned = false) {
  const spots = [];
  for (let j = 0; j <= along; j += 1) for (let i = 0; i <= across; i += 1) spots.push(...at(i / across, j / along, i, j));
  const index = [];
  const row = across + 1;
  for (let j = 0; j < along; j += 1) {
    for (let i = 0; i < across; i += 1) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      // `turned`: the skin's outside is its other face (a dome seen from above, not an egg seen from outside).
      if (turned) index.push(a, b, c, b, d, c); else index.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(spots), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Up and down again: the height of hop number n of a row of hops, each `[high, long]`, at second `u` after the first begins. -1 once they are over. */
function hops(u, list) {
  let from = 0;
  for (const [high, long] of list) {
    if (u < from + long) { const p = (u - from) / long; return high * 4 * p * (1 - p); }
    from += long;
  }
  return -1;
}
const hopsLong = (list) => list.reduce((sum, [, long]) => sum + long, 0);
/** A thing landing: it is squashed for a moment at each second in `at`. */
const landed = (u, at, hard = 0.14) => 1 - hard * Math.max(...at.map((when) => bump((u - when + 0.05) / 0.2)));

/* ----------------------------------------------------------------- apple -- */

function makeApple() {
  const root = new THREE.Group();
  // Widest above its middle, drawn in to a narrow foot, with a dip in the top for the stalk.
  const outline = [[0, 0.05], [0.08, 0.02], [0.17, 0], [0.26, 0.022], [0.35, 0.1], [0.43, 0.24], [0.485, 0.41], [0.5, 0.57], [0.47, 0.71], [0.39, 0.81], [0.28, 0.862], [0.17, 0.865], [0.08, 0.83], [0, 0.79]];
  const curve = new THREE.SplineCurve(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const body = made([
    P(new THREE.LatheGeometry(curve.getPoints(48), 48), '#e3342b', [0, 0, 0], {}, [0.76, 1.1]),
    // Where the light catches it, and the paler cheek an apple has.
    P(ball(0.5, 16, 12), '#ff8a75', [-0.2, 0.62, 0.36], { sx: 0.2, sy: 0.3, sz: 0.1, rz: 0.4 }, [1, 1]),
    P(ball(0.5, 12, 8), '#ffd9cf', [-0.21, 0.69, 0.382], { sx: 0.07, sy: 0.12, sz: 0.05, rz: 0.4 }, [1, 1]),
    P(new THREE.CylinderGeometry(0.022, 0.03, 0.26, 10), '#6b4423', [0.02, 0.91, 0], { rz: -0.18 }, [0.9, 1.05]),
  ]);
  root.add(body);
  // The leaf, its face to the child, on the stalk.
  const leaf = joint(root, 0.035, 0.93, 0.01);
  leaf.add(made([
    P(ball(0.5, 20, 12), '#46a94a', [0.17, 0, 0], { sx: 0.34, sy: 0.17, sz: 0.04 }, [0.9, 1.08]),
    P(new THREE.CylinderGeometry(0.007, 0.007, 0.3, 6), '#2f7d35', [0.17, 0, 0.021], { rz: Math.PI / 2 }, [1, 1]),
  ]));
  return {
    root,
    pose(s) { leaf.rotation.z = 0.5 + 0.1 * Math.sin(s.t * 2.6 + s.seed) + 0.4 * (s.joy ?? 0); },
  };
}

/* ------------------------------------------------------------------ ball -- */

function makeBall() {
  const root = new THREE.Group();
  const roll = joint(root, 0, 0.5, 0);
  const tilt = joint(roll);
  tilt.rotation.set(0.5, 0, 0.28);
  // No white: a white piece is lost on the pale page, and the ball looks bitten.
  const colours = ['#e3342b', '#ffd43b', '#2f9e44', '#7950f2', '#ff922b', '#15aabf'];
  const parts = colours.map((color, i) => P(new THREE.SphereGeometry(0.5, 10, 20, (i * TAU) / 6, TAU / 6), color, [0, 0, 0], {}, [0.84, 1.06]));
  parts.push(P(new THREE.SphereGeometry(0.504, 20, 5, 0, TAU, 0, 0.24), '#fff3bf', [0, 0, 0], {}, [1, 1]));
  parts.push(P(new THREE.SphereGeometry(0.504, 20, 5, 0, TAU, Math.PI - 0.24, 0.24), '#fff3bf', [0, 0, 0], {}, [1, 1]));
  tilt.add(made(parts));
  return {
    root,
    // It turns by how far it has rolled, and afterwards slowly on the spot, so every colour comes round.
    pose(s) { roll.rotation.set(0, s.t * 0.5 + s.seed, -(s.rolled ?? 0)); },
  };
}

/* ------------------------------------------------------------------- egg -- */

/** How wide the egg is at `v` of the way up it, and how high that is. */
const eggAt = (v) => { const a = v * Math.PI; return [0.372 * Math.sin(a) * (1 + 0.2 * Math.cos(a)), 0.5 * (1 - Math.cos(a))]; };
const CRACK = 0.61;
/** The broken edge: up and down by turns round the egg. */
const tooth = (i) => CRACK + (i % 2 ? 0.045 : -0.035);

function makeEgg() {
  const root = new THREE.Group();
  const across = 28;
  const shell = (from, to) => skin(across, 12, (u, v, i) => {
    const [r, y] = eggAt(lerp(from(i), to(i), v));
    return [r * Math.cos(u * TAU), y, r * Math.sin(u * TAU)];
  });
  const [, hingeY] = eggAt(CRACK);
  const [hingeR] = eggAt(CRACK);
  root.add(made([P(shell(() => 0, tooth), '#eec08c', [0, 0, 0], {}, [0.78, 1.05])]));
  // The top of the shell is hinged at the back, so it lifts towards the child like a lid.
  const lid = joint(root, 0, hingeY, -hingeR);
  const top = shell(tooth, () => 1);
  top.translate(0, -hingeY, hingeR);
  lid.add(made([P(top, '#f3ca98', [0, 0, 0], {}, [0.92, 1.05])]));

  // The chick: a round yellow head with two bright eyes and a little beak.
  const chick = joint(root, 0, 0.5, 0.03);
  chick.add(made([
    P(ball(0.21, 24, 18), '#ffd43b', [0, 0, 0], {}, [0.86, 1.06]),
    P(ball(0.03, 12, 10), '#2a1c14', [-0.078, 0.045, 0.183]),
    P(ball(0.03, 12, 10), '#2a1c14', [0.078, 0.045, 0.183]),
    P(ball(0.011, 8, 6), '#ffffff', [-0.07, 0.057, 0.207], {}, [1, 1]),
    P(ball(0.011, 8, 6), '#ffffff', [0.086, 0.057, 0.207], {}, [1, 1]),
    P(new THREE.ConeGeometry(0.034, 0.075, 12), '#f76707', [0, -0.012, 0.225], { rx: Math.PI / 2 }, [1, 1]),
    P(ball(0.5, 10, 8), '#ffe066', [0, 0.2, 0], { sx: 0.05, sy: 0.09, sz: 0.05 }, [1, 1]),
  ]));
  return {
    root,
    pose(s) {
      const open = s.open ?? 0;
      lid.rotation.x = -open * 1.3;
      chick.visible = open > 0.12;
      chick.position.y = 0.46 + 0.31 * smooth((open - 0.12) / 0.3) + 0.012 * Math.sin(s.t * 9) * open;
      chick.rotation.z = 0.12 * Math.sin(s.t * 3.2) * open;
    },
  };
}

/* ------------------------------------------------------------------- cat -- */

function makeCat(coat = '#ef9440', stripe = '#c9651b', bib = '#fff4e2', pink = '#f58fa2', iris = '#7cc36a') {
  const root = new THREE.Group();
  const ink = '#2a1c14';
  const soft = [0.86, 1.05];
  const B = (color, at, scale, turn = [0, 0, 0], across = 24, down = 18) => P(ball(0.5, across, down), color, at, { sx: scale[0], sy: scale[1], sz: scale[2], rx: turn[0], ry: turn[1], rz: turn[2] }, soft);

  // Her body: a pear, round haunches, her front legs straight down in front, and her white front.
  const body = joint(root);
  const parts = [B(coat, [0, 0.28, -0.03], [0.54, 0.56, 0.54]), B(coat, [0, 0.42, 0.01], [0.42, 0.4, 0.42])];
  for (const s of [-1, 1]) {
    parts.push(B(coat, [s * 0.18, 0.15, -0.03], [0.27, 0.3, 0.36]));
    parts.push(B(bib, [s * 0.185, 0.035, 0.13], [0.13, 0.07, 0.2]));
    parts.push(P(new THREE.CylinderGeometry(0.05, 0.058, 0.26, 18), coat, [s * 0.085, 0.17, 0.185], {}, soft));
    parts.push(B(coat, [s * 0.085, 0.3, 0.178], [0.104, 0.13, 0.11]));
    parts.push(B(bib, [s * 0.085, 0.04, 0.215], [0.135, 0.085, 0.17]));
  }
  parts.push(B(bib, [0, 0.4, 0.105], [0.25, 0.34, 0.25]), B(bib, [0, 0.5, 0.15], [0.2, 0.13, 0.15]));
  body.add(made(parts));

  // Her tail: round her side to the front, striped, with a pale tip. It sways from where it leaves her.
  const tail = joint(root, 0, 0.07, -0.25);
  const way = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0.02), new THREE.Vector3(0.17, 0, -0.03), new THREE.Vector3(0.31, -0.01, 0.12),
    new THREE.Vector3(0.33, 0, 0.3), new THREE.Vector3(0.25, 0.03, 0.43),
  ]);
  const tailParts = [P(new THREE.TubeGeometry(way, 40, 0.048, 14), coat, [0, 0, 0], {}, [1, 1])];
  for (const [from, to] of [[0.3, 0.38], [0.5, 0.58], [0.7, 0.78]]) {
    const piece = new THREE.CatmullRomCurve3(Array.from({ length: 5 }, (_, i) => way.getPoint(from + ((to - from) * i) / 4)));
    tailParts.push(P(new THREE.TubeGeometry(piece, 8, 0.0505, 14), stripe, [0, 0, 0], {}, [1, 1]));
  }
  const end = way.getPoint(1);
  tailParts.push(B(bib, [end.x, end.y, end.z], [0.108, 0.108, 0.13]));
  tail.add(made(tailParts));

  // Her head, on her neck: it turns and tips there.
  const head = joint(root, 0, 0.56, 0.05);
  head.rotation.order = 'YXZ';
  const face = [B(coat, [0, 0.17, 0.02], [0.47, 0.41, 0.42], [0, 0, 0], 36, 26)];
  for (const e of [-1, 1]) {
    // An ear, pink inside.
    const ear = place(e * 0.135, 0.325, 0, { rx: -0.12, rz: -e * 0.3 });
    face.push(within(ear, P(new THREE.ConeGeometry(0.078, 0.17, 20), coat, [0, 0.05, 0], { sz: 0.6 }, soft)));
    face.push(within(ear, P(new THREE.ConeGeometry(0.05, 0.115, 16), pink, [0, 0.04, 0.022], { sz: 0.45 }, [1, 1])));
    // A round cheek, three whiskers out from it, and the soft ball of fur low on that side of her face.
    face.push(B(bib, [e * 0.052, 0.1, 0.2], [0.125, 0.1, 0.1]));
    for (const up of [-1, 0, 1]) {
      face.push(P(new THREE.CylinderGeometry(0.0035, 0.002, 0.17, 5), '#fffaf0', [e * 0.165, 0.103 + up * 0.016, 0.2], { ry: e * 0.22, rz: e * (Math.PI / 2 + up * 0.2) }, [1, 1]));
    }
    face.push(B(coat, [e * 0.135, 0.115, 0.03], [0.24, 0.2, 0.3]));
    // Her mouth: two little curves under her nose.
    face.push(P(new THREE.TorusGeometry(0.024, 0.0048, 6, 14, Math.PI), ink, [e * 0.024, 0.099, 0.246], { rx: Math.PI + 0.2 }, [1, 1]));
  }
  face.push(B(bib, [0, 0.07, 0.185], [0.085, 0.07, 0.09]));
  face.push(B(pink, [0, 0.128, 0.247], [0.046, 0.032, 0.03]));
  for (const x of [-0.06, 0, 0.06]) face.push(B(stripe, [x, x ? 0.343 : 0.35, x ? 0.122 : 0.127], [0.03, 0.03, x ? 0.095 : 0.12], [0.52, x * 2.2, 0], 14, 10));
  head.add(made(face));

  // Her eyes: big, round and open, a spark in each. Shut, each is a little smile.
  const eyes = [-1, 1].map((e) => {
    const eye = joint(head, e * 0.098, 0.195, 0.18);
    eye.rotation.set(-0.08, e * 0.3, 0);
    const open = made([
      B(iris, [0, 0, 0], [0.1, 0.108, 0.06]),
      B(ink, [0, 0, 0.012], [0.068, 0.082, 0.05]),
      P(ball(0.5, 10, 8), '#ffffff', [-0.016, 0.022, 0.034], { sx: 0.026, sy: 0.026, sz: 0.014 }, [1, 1]),
    ]);
    const shut = made([P(new THREE.TorusGeometry(0.036, 0.0075, 6, 16, Math.PI), ink, [0, -0.012, 0.03], {}, [1, 1])]);
    eye.add(open, shut);
    return { open, shut };
  });

  return {
    root,
    pose(s) {
      const t = s.t, k = s.seed * 1.37;
      const joy = s.joy ?? 0;
      head.rotation.set(
        Math.sin((t + k) * 0.9) * 0.03 + joy * 0.08,
        (s.look ?? 0) * DEG + Math.sin((t + k) * 0.6) * 0.05 * (1 - joy),
        -(s.tip ?? 0) * DEG + joy * Math.sin(t * 5) * 0.07,
      );
      const blink = (t + k * 2.1) % 3.4 > 3.22;
      for (const eye of eyes) {
        eye.shut.visible = joy > 0.5;
        eye.open.visible = joy <= 0.5;
        eye.open.scale.y = blink ? 0.12 : 1;
      }
      tail.rotation.y = Math.sin(((t + k) / 2.2) * TAU) * 0.12;
      body.scale.set(1, 1 + Math.sin(((t + k) / 2.8) * TAU) * 0.012, 1);
    },
  };
}

/* -------------------------------------------------------------- umbrella -- */

function makeUmbrella() {
  const root = new THREE.Group();
  const wood = '#8a5a34';
  const turn = joint(root);
  turn.add(made([
    P(new THREE.CylinderGeometry(0.017, 0.017, 0.9, 10), '#9aa5b1', [0, 0.52, 0], {}, [0.9, 1.05]),
    // The handle: a hook at the foot of it, turned up at the end.
    P(new THREE.TorusGeometry(0.052, 0.026, 10, 20, Math.PI), wood, [0.052, 0.07, 0], { rz: Math.PI }, [1, 1]),
    P(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 10), wood, [0.104, 0.092, 0], {}, [1, 1]),
    P(ball(0.028, 10, 8), wood, [0.104, 0.118, 0], {}, [1, 1]),
    P(new THREE.ConeGeometry(0.02, 0.07, 10), wood, [0, 0.975, 0], {}, [1, 1]),
  ]));

  // The cover: eight panels of a dome, each with a hem that dips between its two ribs. It hangs from the tip, so it folds down along the stick.
  const cover = joint(turn, 0, 0.955, 0);
  const R = 0.6, REACH = 1.2, PANELS = 8;
  const colours = ['#e0306f', '#f7b500', '#0b9b6c', '#6741d9', '#f76707', '#f7b500', '#e0306f', '#0c8599'];
  const parts = [];
  for (let n = 0; n < PANELS; n += 1) {
    const panel = skin(6, 9, (u, v) => {
      const round = ((n + u) / PANELS) * TAU;
      const down = v * (REACH - 0.11 * Math.sin(u * Math.PI) * v * v);
      return [R * Math.sin(down) * Math.cos(round), R * (Math.cos(down) - 1), R * Math.sin(down) * Math.sin(round)];
    }, true);
    parts.push(P(panel, colours[n % colours.length], [0, 0, 0], {}, [0.74, 0.96]));
    const a = (n / PANELS) * TAU;
    parts.push(P(ball(0.02, 8, 6), '#9aa5b1', [R * Math.sin(REACH) * Math.cos(a), R * (Math.cos(REACH) - 1), R * Math.sin(REACH) * Math.sin(a)], {}, [1, 1]));
  }
  cover.add(made(parts));

  return {
    root,
    pose(s) {
      const open = s.open ?? 1;
      // Shut, it is long and thin against the stick; open, it springs out a little too far and settles.
      cover.scale.set(Math.max(0.09, open), 1 + (1 - Math.min(1, open)) * 1.35, Math.max(0.09, open));
      turn.rotation.y = s.spun ?? s.t * 0.9;
      // Tipped a little towards the child, as one is held: its top and all its colours are seen, not its underside.
      root.rotation.x = 0.22;
      root.rotation.z = (s.lean ?? 0.06) * Math.sin(s.t * 1.3 + s.seed);
    },
  };
}

/* ------------------------------------------------------------------- dog -- */

/** How tall the dog stands, in the units he is drawn in, to the top of his head; and where his joints are. */
const DOG_TALL = 1.2;
const HIP = 0.46, FRONT_Z = 0.25, HIND_Z = -0.27;
const NECK = [0, 0.86, 0.4], RUMP = [0, 0.67, -0.43], EYE = [0.117, 0.16, 0.218], BROW = 0.238;

/** A round limb from one point to another: a tube with a ball at each end. */
function limb(from, to, r0, r1, color, shade) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const way = b.clone().sub(a);
  const long = way.length();
  const turned = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize());
  const matrix = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), turned, new THREE.Vector3(1, 1, 1));
  return [
    { geometry: new THREE.CylinderGeometry(r1, r0, long, 14, 1, true), matrix, color, shade },
    { geometry: ball(r0, 14, 10), matrix: place(...from), color, shade },
    { geometry: ball(r1, 14, 10), matrix: place(...to), color, shade },
  ];
}

function makeDog(coat = '#e8993c', cream = '#ffddb0', ear = '#8a5230', collar = '#1c7ed6') {
  const root = new THREE.Group();
  const all = joint(root);
  all.scale.setScalar(1 / DOG_TALL);
  const body = joint(all);
  const lit = [0.8, 1.06];
  const mix = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

  // His body: a long barrel, a deep chest and a round rump, a pale bib and belly, a short strong neck and his collar.
  const torso = [
    { geometry: ball(0.2, 22, 16), matrix: place(0, 0.56, -0.02, { sx: 0.96, sz: 1.86 }), color: coat, shade: lit },
    { geometry: ball(0.218, 22, 16), matrix: place(0, 0.578, 0.21), color: coat, shade: lit },
    { geometry: ball(0.205, 20, 14), matrix: place(0, 0.568, -0.26), color: coat, shade: lit },
    { geometry: ball(0.165, 18, 12), matrix: place(0, 0.535, 0.335, { sx: 0.86, sy: 1.12, sz: 0.62 }), color: cream, shade: [0.9, 1.04] },
    { geometry: ball(0.16, 18, 12), matrix: place(0, 0.435, 0.02, { sx: 0.78, sy: 0.5, sz: 1.9 }), color: cream, shade: [0.86, 1.0] },
    ...limb([0, 0.66, 0.29], [0, 0.875, 0.405], 0.135, 0.122, coat, lit),
    { geometry: new THREE.TorusGeometry(0.127, 0.03, 10, 28), matrix: place(0, 0.79, 0.36, { rx: -1.05 }), color: collar },
    { geometry: ball(0.036, 12, 8), matrix: place(0, 0.72, 0.475, { sz: 0.6 }), color: '#ffd23f' },
  ];
  body.add(made(torso));

  // A leg, hung from its top: a round thigh, a straight leg, a pale paw turned forward.
  const legShape = (thigh) => mergeParts([
    { geometry: ball(thigh, 16, 12), matrix: place(0, -0.02, 0, { sx: 0.82, sy: 1.15 }), color: coat, shade: lit },
    { geometry: new THREE.CylinderGeometry(0.08, 0.068, 0.36, 14, 1, true), matrix: place(0, -0.2, 0), color: coat, shade: [0.84, 1.02] },
    { geometry: ball(0.088, 16, 10), matrix: place(0, -0.405, 0.035, { sy: 0.62, sz: 1.32 }), color: cream, shade: [0.88, 1.03] },
  ]);
  const front = legShape(0.098), hind = legShape(0.128);
  const legs = [[0.115, FRONT_Z, front], [-0.115, FRONT_Z, front], [0.122, HIND_Z, hind], [-0.122, HIND_Z, hind]].map(([x, z, shape]) => {
    const leg = joint(body, x, HIP, z);
    leg.add(new THREE.Mesh(shape, toyStuff()));
    return leg;
  });

  // His tail in two pieces, pointing straight back: the root, and the end with its pale tip.
  const tail = joint(body, ...RUMP);
  tail.rotation.order = 'YXZ';
  tail.add(made(limb([0, 0, 0], [0, 0, -0.2], 0.052, 0.042, coat, lit)));
  const tail2 = joint(tail, 0, 0, -0.2);
  tail2.rotation.order = 'YXZ';
  tail2.add(made([
    ...limb([0, 0, 0], [0, 0, -0.17], 0.042, 0.03, coat, lit),
    { geometry: ball(0.047, 12, 10), matrix: place(0, 0, -0.2, { sz: 1.3 }), color: cream, shade: [0.9, 1.04] },
  ]));

  // His head, from where it turns on his neck: a round skull, a pale muzzle, a black nose, the inside of his mouth, a patch over one eye.
  const head = joint(body, ...NECK);
  head.rotation.order = 'YXZ';
  head.add(made([
    { geometry: ball(0.215, 26, 18), matrix: place(0, 0.11, 0.05, { sy: 0.96 }), color: coat, shade: [0.86, 1.07] },
    { geometry: ball(0.13, 22, 16), matrix: place(0, 0.066, 0.25, { sx: 0.98, sy: 0.6, sz: 1.36 }), color: cream, shade: [0.9, 1.05] },
    { geometry: ball(0.052, 14, 10), matrix: place(0, 0.092, 0.42, { sx: 1.12, sy: 0.84, sz: 0.9 }), color: '#2b1d17' },
    { geometry: ball(0.013, 8, 6), matrix: place(0.016, 0.116, 0.452), color: '#ffffff' },
    { geometry: ball(0.088, 14, 10), matrix: place(0, 0.004, 0.2, { sx: 0.9, sy: 0.5, sz: 1.4 }), color: '#8a2a36' },
    { geometry: ball(0.098, 16, 12), matrix: place(-0.118, 0.175, 0.19, { sx: 0.42, sy: 1.08 }), color: ear, shade: [0.92, 1.05] },
  ]));
  const eyes = [1, -1].map((side) => {
    const eye = made([
      { geometry: ball(0.056, 18, 14), matrix: place(0, 0, 0), color: '#ffffff', shade: [0.93, 1.0] },
      { geometry: ball(0.036, 14, 10), matrix: place(side * 0.016, 0.004, 0.03), color: '#1b1612' },
      { geometry: ball(0.013, 8, 6), matrix: place(side * 0.03, 0.022, 0.056), color: '#ffffff' },
    ]);
    eye.position.set(side * EYE[0], EYE[1], EYE[2]);
    head.add(eye);
    return eye;
  });
  const brows = [1, -1].map((side) => {
    const brow = made(limb([-0.04, 0, 0], [0.04, 0, 0], 0.014, 0.014, mix(ear, '#3a2214', 0.4)));
    brow.position.set(side * 0.118, BROW, 0.172);
    brow.rotation.y = side * 0.5;
    head.add(brow);
    return brow;
  });
  const ears = [1, -1].map((side) => {
    const flap = joint(head, side * 0.168, 0.265, 0);
    flap.add(made([{ geometry: ball(0.1, 16, 12), matrix: place(side * 0.03, -0.15, 0, { sx: 0.4, sy: 1.6, sz: 0.98 }), color: ear, shade: [0.8, 1.05] }]));
    return flap;
  });
  // His lower jaw, from its hinge, with his tongue lying in it.
  const jaw = joint(head, 0, 0, 0.08);
  jaw.add(made([
    { geometry: ball(0.1, 18, 12), matrix: place(0, -0.04, 0.16, { sx: 0.9, sy: 0.42, sz: 1.45 }), color: mix(cream, '#e9c9a4', 0.5), shade: [0.88, 1.02] },
    { geometry: ball(0.062, 14, 10), matrix: place(0, -0.006, 0.19, { sx: 0.95, sy: 0.3, sz: 1.5 }), color: '#f58a9b' },
  ]));

  return {
    root,
    pose(s) {
      const t = s.t;
      const walk = s.walk ?? 0;
      // His legs go by the ground he has covered: two at a time, corner to corner, as a dog trots.
      const phase = ((s.gone ?? 0) / 0.5) * TAU;
      const bob = 0.014 * walk * Math.abs(Math.sin(phase)) + 0.004 * Math.sin(t * 2.3 + s.seed);
      body.position.y = bob;
      [0, Math.PI, Math.PI, 0].forEach((off, i) => {
        legs[i].rotation.x = 0.5 * walk * Math.sin(phase + off);
        legs[i].scale.y = (1 - 0.1 * walk * Math.max(0, Math.cos(phase + off))) * (1 + bob / HIP);
      });
      head.rotation.set(((s.nod ?? 0) + 1.2 * Math.sin(t * 1.9 + s.seed) + 3 * walk * Math.sin(phase * 2)) * DEG, (s.look ?? 0) * DEG, (s.tilt ?? 0) * DEG);
      jaw.rotation.x = (s.jaw ?? 6) * DEG;
      const shut = (t + s.seed * 1.7) % 3.7 < 0.13;
      eyes.forEach((eye) => eye.scale.set(1, shut ? 0.12 : 1, 1));
      brows.forEach((brow, i) => { brow.rotation.z = -(i ? -1 : 1) * 0.3; brow.position.y = BROW + 0.006; });
      ears.forEach((flap, i) => {
        const side = i ? -1 : 1;
        flap.rotation.z = side * (0.17 + 0.3 * (s.perk ?? 0) + 0.07 * walk * Math.sin(phase * 2));
      });
      const wag = s.wag ?? 0.3;
      tail.rotation.set((s.tail ?? 34) * DEG, wag * 0.55 * Math.sin(t * 13), 0);
      tail2.rotation.set((s.tail ?? 34) * DEG * 0.4, wag * 0.45 * Math.sin(t * 13 - 0.9), 0);
    },
  };
}

/* ------------------------------------------------------------------- owl -- */

function makeOwl() {
  const root = new THREE.Group();
  const brown = '#9a6a3e', dark = '#6e4626', cream = '#ffe8c2', beak = '#f59f00';
  const soft = [0.84, 1.06];
  const B = (color, at, scale, turn = [0, 0, 0], shade = soft) => P(ball(0.5, 26, 18), color, at, { sx: scale[0], sy: scale[1], sz: scale[2], rx: turn[0], ry: turn[1], rz: turn[2] }, shade);

  // A round body, a pale front with three rows of feather tips, and two feet.
  const body = joint(root);
  const parts = [B(brown, [0, 0.36, 0], [0.66, 0.7, 0.6]), B(cream, [0, 0.33, 0.09], [0.47, 0.52, 0.46])];
  for (const [y, n] of [[0.44, 3], [0.34, 4], [0.24, 3]]) {
    for (let i = 0; i < n; i += 1) {
      const x = (i - (n - 1) / 2) * 0.1;
      parts.push(P(new THREE.TorusGeometry(0.034, 0.008, 6, 12, Math.PI), brown, [x, y, 0.315 - Math.abs(x) * 0.22], { rx: Math.PI - 0.15 }, [1, 1]));
    }
  }
  for (const s of [-1, 1]) {
    for (const toe of [-1, 0, 1]) parts.push(P(ball(0.5, 10, 8), beak, [s * 0.12 + toe * 0.036, 0.022, 0.2], { sx: 0.045, sy: 0.04, sz: 0.13, ry: toe * 0.3 }, [1, 1]));
  }
  body.add(made(parts));

  // A wing each side, hung from its shoulder: it lies along the body, and lifts out and up to flap.
  const wings = [-1, 1].map((s) => {
    const wing = joint(root, s * 0.27, 0.56, -0.02);
    wing.add(made([
      B(dark, [s * 0.05, -0.22, 0], [0.16, 0.52, 0.4], [0, 0, s * 0.12]),
      B(brown, [s * 0.066, -0.16, 0.03], [0.13, 0.34, 0.3], [0, 0, s * 0.12]),
    ]));
    return wing;
  });

  // A big round head with two tufts, a pale disc round each eye, and a small beak.
  const head = joint(root, 0, 0.74, 0.02);
  head.rotation.order = 'YXZ';
  const face = [B(brown, [0, 0, 0], [0.68, 0.52, 0.56])];
  for (const s of [-1, 1]) {
    face.push(P(new THREE.ConeGeometry(0.07, 0.17, 14), dark, [s * 0.2, 0.22, 0], { rz: -s * 0.45, sz: 0.7 }, [0.95, 1.05]));
    face.push(B(cream, [s * 0.13, 0.01, 0.2], [0.3, 0.3, 0.16], [0, s * 0.28, 0], [0.95, 1.03]));
    // A warm cheek under each eye: an owl that is pleased to see you.
    face.push(B('#ffb59a', [s * 0.21, -0.1, 0.2], [0.09, 0.055, 0.05], [0, s * 0.5, 0], [1, 1]));
  }
  face.push(P(new THREE.ConeGeometry(0.036, 0.09, 12), beak, [0, -0.06, 0.29], { rx: Math.PI - 0.35 }, [1, 1]));
  face.push(P(new THREE.TorusGeometry(0.05, 0.007, 6, 14, Math.PI * 0.7), dark, [0, -0.115, 0.268], { rx: Math.PI + 0.25, rz: Math.PI * 0.15 }, [1, 1]));
  head.add(made(face));
  const eyes = [-1, 1].map((s) => {
    const eye = made([
      P(ball(0.5, 20, 14), '#ffd43b', [0, 0, 0], { sx: 0.17, sy: 0.17, sz: 0.07 }, [1, 1]),
      P(ball(0.5, 18, 12), '#1b1612', [0, 0, 0.022], { sx: 0.105, sy: 0.105, sz: 0.05 }, [1, 1]),
      P(ball(0.5, 10, 8), '#ffffff', [-0.026, 0.03, 0.045], { sx: 0.036, sy: 0.036, sz: 0.018 }, [1, 1]),
    ]);
    eye.position.set(s * 0.13, 0.015, 0.262);
    eye.rotation.y = s * 0.24;
    head.add(eye);
    return eye;
  });

  return {
    root,
    pose(s) {
      const t = s.t;
      const flap = s.flap ?? 0;
      const beat = Math.sin(t * 15);
      wings.forEach((wing, i) => {
        const side = i ? 1 : -1;
        // Folded, it lies along the body; flapping, it is out to the side and beating.
        wing.rotation.z = side * (0.05 + flap * (1.25 + 0.55 * beat));
        wing.rotation.x = flap * 0.2;
      });
      head.rotation.set((s.nod ?? 0) * DEG, (s.look ?? 0) * DEG + 0.03 * Math.sin(t * 0.7 + s.seed), (s.tip ?? 0) * DEG);
      const blink = (t + s.seed * 2.3) % 3.1 > 2.95 || (s.wink ?? 0) > 0.5;
      eyes.forEach((eye) => eye.scale.set(1, blink ? 0.1 : 1, 1));
      body.scale.set(1, 1 + 0.012 * Math.sin(t * 2.1 + s.seed), 1);
    },
  };
}

/* ------------------------------------------------------------------ kite -- */

function makeKite() {
  const root = new THREE.Group();
  // The reel the string is wound on stands on the ground; the kite rides over it.
  const reel = joint(root, -0.26, 0, 0.12);
  reel.add(made([
    P(new THREE.CylinderGeometry(0.045, 0.045, 0.13, 16), '#ffd43b', [0, 0.062, 0], { rz: Math.PI / 2 }, [0.9, 1.05]),
    P(new THREE.CylinderGeometry(0.062, 0.062, 0.016, 18), '#d9480f', [-0.07, 0.062, 0], { rz: Math.PI / 2 }, [1, 1]),
    P(new THREE.CylinderGeometry(0.062, 0.062, 0.016, 18), '#d9480f', [0.07, 0.062, 0], { rz: Math.PI / 2 }, [1, 1]),
  ]));

  const kite = joint(root, 0.06, 0.66, 0);
  const W = 0.27, UP = 0.3, DOWN = 0.38, T = 0.012;
  const quarter = (a, b, color) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(...a); shape.lineTo(...b); shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false });
    return P(g, color, [0, 0, -T / 2], {}, [1, 1]);
  };
  const sail = [
    quarter([W, 0], [0, UP], '#ffd43b'), quarter([0, UP], [-W, 0], '#e64980'),
    quarter([-W, 0], [0, -DOWN], '#ffd43b'), quarter([0, -DOWN], [W, 0], '#e64980'),
    // Its two sticks, seen through the paper.
    P(new THREE.BoxGeometry(0.012, UP + DOWN, 0.006), '#7a4a1e', [0, (UP - DOWN) / 2, T / 2 + 0.003], {}, [1, 1]),
    P(new THREE.BoxGeometry(W * 2, 0.012, 0.006), '#7a4a1e', [0, 0, T / 2 + 0.003], {}, [1, 1]),
  ];
  kite.add(made(sail));

  // Its tail: four short lengths of string, a paper bow on each, each hung from the one above.
  const bows = ['#12b886', '#7950f2', '#f76707', '#1c7ed6'];
  const links = [];
  let hang = joint(kite, 0, -DOWN, 0);
  for (const color of bows) {
    const bow = (side) => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0); shape.lineTo(side * 0.06, 0.028); shape.lineTo(side * 0.06, -0.028); shape.closePath();
      return P(new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false }), color, [0, -0.07, -0.004], {}, [1, 1]);
    };
    hang.add(made([P(new THREE.CylinderGeometry(0.004, 0.004, 0.075, 5), '#5c6770', [0, -0.0375, 0], {}, [1, 1]), bow(-1), bow(1)]));
    links.push(hang);
    hang = joint(hang, 0, -0.075, 0);
  }

  // The string: a thin thread from the reel up to the middle of the kite, drawn again each frame.
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 5), new THREE.MeshBasicMaterial({ color: '#7b8794' }));
  string.userData.castShadow = false;
  root.add(string);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  return {
    root,
    pose(s) {
      const t = s.t;
      const fly = s.fly ?? [0, 0];
      kite.position.set(0.06 + fly[0] + 0.035 * Math.sin(t * 1.1 + s.seed), 0.66 + fly[1] + 0.022 * Math.sin(t * 1.7 + s.seed), 0);
      kite.rotation.z = (s.bank ?? 0) - 0.2 + 0.1 * Math.sin(t * 1.1 + 0.6 + s.seed);
      links.forEach((link, i) => { link.rotation.z = 0.2 + 0.32 * Math.sin(t * 3.4 - i * 0.9 + s.seed) - kite.rotation.z * (i ? 0 : 1); });
      reel.visible = (s.reel ?? 1) > 0.01;
      reel.scale.setScalar(Math.max(0.001, s.reel ?? 1));
      a.set(reel.position.x, 0.1, reel.position.z);
      b.copy(kite.position);
      string.visible = reel.visible;
      string.position.copy(a).add(b).multiplyScalar(0.5);
      string.scale.set(1, a.distanceTo(b), 1);
      string.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    },
  };
}

const MAKERS = { apple: makeApple, ball: makeBall, egg: makeEgg, cat: makeCat, umbrella: makeUmbrella, dog: makeDog, owl: makeOwl, kite: makeKite };

/* ------------------------------------------------------------ their parts -- */

/**
 * Each thing's own part in its own step: where it is (metres from its place),
 * how it is turned and squashed, and what it is doing, at second `u` after it
 * begins to arrive and second `e` after its second turn begins (`e` < 0
 * before that). `tall` is how tall it is drawn, in metres.
 */
const PARTS = {
  apple(u, e, tall) {
    // Its bounces are low: its words are written just over it.
    const fall = 0.4, row = [[0.11, 0.26], [0.04, 0.18]];
    let y = u < fall ? 1.6 * (1 - (u / fall) ** 2) : Math.max(0, hops(u - fall, row));
    const rock = u > fall ? 0.2 * Math.exp(-2.4 * (u - fall)) * Math.sin(10 * (u - fall)) : 0;
    let squash = landed(u, [fall, fall + 0.26]);
    let roll = rock;
    if (e >= 0) { const hop = hops(e, [[0.08, 0.3], [0.03, 0.18]]); y += Math.max(0, hop); squash *= landed(e, [0.3]); roll += 0.16 * Math.exp(-2 * e) * Math.sin(9 * e); }
    return { y: y * tall, roll, squash, toy: { joy: e >= 0 ? bump(e / 0.9) : 0 } };
  },

  ball(u, e, tall) {
    // High while it is still far off, low once it is under its words.
    const row = [[0.5, 0.4], [0.24, 0.32], [0.1, 0.24], [0.04, 0.16]];
    const long = hopsLong(row);
    const k = clamp01(u / long);
    const x = -3.6 * (1 - k) * (1 - k);
    let y = Math.max(0, hops(u, row));
    let squash = landed(u, [0.4, 0.72, 0.96, 1.12], 0.12);
    if (e >= 0) { y += Math.max(0, hops(e, [[0.12, 0.3], [0.06, 0.22], [0.03, 0.16]])); squash *= landed(e, [0.3, 0.52], 0.12); }
    return { x, y: y * tall, squash, toy: { rolled: (x + 3.6) / (tall / 2) } };
  },

  egg(u, e, tall) {
    // It comes up at the edge of the stand (nothing rolls on air) and rolls in to the middle.
    const come = 0.85;
    const k = out(u / come);
    const x = 1.4 * (1 - k);
    let roll = -(1 - k) * 2.2 * Math.sin(u * 9) * 0.25 - (1 - k) * 0.5;
    if (u > come) roll = 0.17 * Math.sin((u - come) * 15) * Math.exp(-3.2 * (u - come));
    // It cracks, the top lifts and the chick peeps; then the top comes down again, not quite shut.
    let open = 0;
    if (u > 1.15) open = Math.max(0.09 * smooth((u - 1.15) / 0.1), 0.52 * outBack((u - 1.2) / 0.3) * (1 - smooth((u - 1.95) / 0.3)));
    let y = 0;
    if (e >= 0) {
      // After the voice the top lifts again, and this time the chick stays out to look at the class.
      open = Math.max(open, 0.62 * outBack(e / 0.3));
      y = 0.05 * bump(e / 0.3);
    }
    return { x, y: y * tall, roll, squash: 1, size: outBack(u / 0.22), toy: { open } };
  },

  cat(u, e, tall) {
    // One long leap up onto the stand, and one small hop to the middle, under where her words will be.
    const row = [[0.42, 0.42], [0.06, 0.34]];
    const long = hopsLong(row);
    const x = u < 0.42 ? lerp(-3.6, -1.1, u / 0.42) : lerp(-1.1, 0, clamp01((u - 0.42) / 0.34));
    const y = Math.max(0, hops(u, row));
    const yaw = 62 * (1 - smooth((u - long) / 0.3));
    const tip = 14 * bump((u - 1.25) / 0.6);
    const joy = e >= 0 ? smooth(e / 0.25) * (1 - smooth((e - 1.5) / 0.3)) : 0;
    return { x, y: y * tall, yaw, squash: landed(u, [0.42, long]) , toy: { tip, joy, look: -yaw * 0.6 } };
  },

  umbrella(u, e) {
    const fall = 0.3;
    const y = u < fall ? 1.3 * (1 - (u / fall) ** 2) : Math.max(0, hops(u - fall, [[0.06, 0.16]]));
    let open = 0.09 + 0.91 * outBack((u - 0.55) / 0.38);
    let spun = 1.25 * Math.max(0, u - 0.6) + 2.2 * smooth((u - 0.55) / 0.7);
    if (e >= 0) {
      // It shuts with a snap and pops open again.
      const shut = smooth(e / 0.22) * (1 - outBack((e - 0.5) / 0.38));
      open = lerp(open, 0.09, clamp01(shut));
      spun += 3.2 * smooth((e - 0.5) / 0.9);
    }
    return { y, squash: landed(u, [fall], 0.08), toy: { open, spun, lean: 0.045 } };
  },

  dog(u, e, tall) {
    // He jumps up onto the stand from the side, and trots to the middle.
    const jump = 0.45, come = 1.2, from = -3.7, lands = -1.4;
    const k = clamp01((u - jump) / (come - jump));
    const trot = -lands * (k - 0.25 * k * k) / 0.75;
    const x = u < jump ? lerp(from, lands, u / jump) : lands + trot;
    const walking = u < jump ? 0.55 : 1 - smooth((u - come + 0.12) / 0.2);
    const yaw = lerp(90, 46, smooth((u - come) / 0.35));
    const bark = (at) => bump((u - at) / 0.22);
    let jaw = 7 + 20 * Math.max(bark(1.6), bark(1.87));
    let wag = u > come ? 0.9 : 0.25;
    let y = Math.max(0, hops(u, [[0.3, jump]]));
    if (e >= 0) {
      jaw = Math.max(jaw, 7 + 22 * Math.max(bump(e / 0.22), bump((e - 0.28) / 0.22)));
      wag = 1.2;
      y = Math.max(0, hops(e, [[0.1, 0.26], [0.07, 0.22]]));
    }
    return {
      x, y: y * tall, yaw, squash: landed(u, [jump], 0.08),
      toy: { walk: walking, gone: (u < jump ? u * 1.2 : trot) / tall, look: -34 * smooth((u - come) / 0.4), jaw, wag, tail: u > come ? 44 : 30, perk: u > come ? 0.5 : 0 },
    };
  },

  owl(u, e, tall) {
    const come = 1.0;
    const k = clamp01(u / come);
    // Down first and then in low from the right: it never crosses the place its words are written.
    const x = 3.7 * (1 - smooth(k));
    let y = 1.1 * (1 - k) ** 3 + 0.08 * Math.sin(k * Math.PI);
    let flap = 1 - smooth((u - come) / 0.22);
    const yaw = -38 * (1 - smooth((u - come + 0.2) / 0.35));
    // It looks one way and then the other, as an owl does, and comes back to the child.
    const turn = (u - 1.3) / 0.7;
    const look = turn > 0 && turn < 1 ? 32 * Math.sin(turn * TAU) : 0;
    if (e >= 0) { flap = Math.max(flap, bump(e / 0.75)); y += 0.035 * bump(e / 0.75); }
    return { x, y: y * tall, yaw, squash: landed(u, [come], 0.12), toy: { flap, look, nod: e >= 0 ? 8 * bump((e - 0.8) / 0.4) : 0 } };
  },

  kite(u, e) {
    const come = 1.1;
    const k = clamp01(u / come);
    // In low from the left, under where its words will be, and up into its place.
    const fly = [-2.6 * (1 - smooth(k)), 0.4 * (1 - k) * (1 - k) - 0.15 * Math.sin(k * Math.PI)];
    let bank = -0.55 * (1 - smooth(k)) + 0.25 * Math.sin(k * Math.PI * 2) * (1 - k);
    if (e >= 0 && e < 1.1) {
      // A little loop on the wind.
      const a = smooth(e / 1.1) * TAU;
      fly[0] += 0.16 * Math.sin(a);
      fly[1] += 0.03 * (1 - Math.cos(a)) - 0.07 * Math.sin(a);
      bank += 0.4 * Math.sin(a);
    }
    return { squash: 1, toy: { fly, bank, reel: outBack((u - 0.25) / 0.35) } };
  },
};

/** What each does while it only stands with the others: next to nothing. */
const RESTS = {
  apple: () => ({}), ball: () => ({}), egg: () => ({ open: 0 }),
  cat: (joy) => ({ joy: joy > 0.5 ? 1 : 0 }),
  umbrella: (joy, t) => ({ open: 1, spun: t * 0.7 + joy * 2.5, lean: 0.04 }),
  dog: (joy) => ({ look: -32, jaw: 7 + 14 * joy, wag: 0.35 + joy, tail: 40, perk: 0.4 }),
  owl: (joy) => ({ flap: 0.8 * joy }),
  kite: (joy) => ({ fly: [0, 0.05 * joy], bank: 0.3 * joy, reel: 1 }),
};
/** How it is turned while it stands with the others, in degrees. */
const REST_YAW = { dog: 44 };

/** A soft round of warm light, for the moment a thing is named. Drawn once. */
let glowPicture = null;
function glow() {
  if (glowPicture) return glowPicture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 221, 87, 0.95)');
  g.addColorStop(0.55, 'rgba(255, 221, 87, 0.6)');
  g.addColorStop(1, 'rgba(255, 221, 87, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  glowPicture = new THREE.CanvasTexture(canvas);
  glowPicture.colorSpace = THREE.SRGBColorSpace;
  return glowPicture;
}

AFRAME.registerComponent('aanthing', {
  schema: {
    kind: { type: 'string', default: 'apple' },
    /** How tall it is drawn, in metres. */
    tall: { type: 'number', default: 1 },
    /** `act`: big, playing its part in its own step. `mini`: small, standing with the others. */
    mode: { type: 'string', default: 'act' },
    /** Big: the second of the step it begins to arrive, and (for each language) the second its second turn begins, after the voice. */
    at: { type: 'number', default: 0.3 },
    encore: { type: 'string', default: '' },
    /** Small: which of the eight it is (they come one after another), which step is the last, and for each language the second it is named there and the second everyone cheers. */
    slot: { type: 'int', default: 0 },
    last: { type: 'int', default: 0 },
    named: { type: 'string', default: '' },
    cheer: { type: 'string', default: '' },
    /** Small: how high it hops when it is named, and when everyone cheers, in metres. */
    hop: { type: 'number', default: 0.14 },
    cheerHop: { type: 'number', default: 0.2 },
    /** A different number for each, so that no two blink or sway together. */
    seed: { type: 'number', default: 0 },
  },

  init() {
    const d = this.data;
    const make = MAKERS[d.kind];
    if (!make) { console.warn(`[aanthing] no "${d.kind}"`); return; }
    this.toy = make();
    this.toy.root.scale.setScalar(d.tall);
    // It is moved as a whole by `mover`, and squashed from its foot by `soft`.
    this.mover = new THREE.Group();
    this.soft = new THREE.Group();
    this.soft.add(this.toy.root);
    this.mover.add(this.soft);
    const group = new THREE.Group();
    group.add(this.mover);

    if (d.mode === 'mini') {
      this.light = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), transparent: true, depthWrite: false, opacity: 0 }));
      this.light.userData.castShadow = false;
      this.light.renderOrder = -1;
      this.light.visible = false;
      group.add(this.light);
    }
    this.encore = forLanguage(d.encore);
    this.named = forLanguage(d.named);
    this.cheer = forLanguage(d.cheer);
    this.el.setObject3D('mesh', group);
    this.tick();
  },

  tick() {
    if (!this.toy || !this.el.object3D.visible) return;
    const d = this.data;
    const t = stepSeconds();
    if (d.mode === 'mini') this.small(t); else this.big(t);
  },

  /** Big: its own part. */
  big(t) {
    const d = this.data;
    const u = t - d.at;
    this.mover.visible = u >= 0;
    if (u < 0) return;
    const e = t - (Number(this.encore()) || 1e9);
    const s = PARTS[d.kind](u, e, d.tall);
    this.mover.position.set(s.x ?? 0, s.y ?? 0, 0);
    this.mover.rotation.set(0, (s.yaw ?? 0) * DEG, s.roll ?? 0);
    const squash = s.squash ?? 1;
    const size = Math.max(0.001, s.size ?? 1);
    this.soft.scale.set(size / Math.sqrt(squash), size * squash, size / Math.sqrt(squash));
    this.toy.pose({ t, seed: d.seed, ...s.toy });
  },

  /** Small: it comes up in its turn; on the last step it lights and hops as it is named, and again when everyone cheers. */
  small(t) {
    const d = this.data;
    const last = stepNumber() === d.last;
    // On the first step they come up one after another; on the last they are all there, for the voice names the first at once.
    const born = last ? -1 : 0.45 + d.slot * 0.24;
    const up = outBack((t - born) / 0.42);
    this.mover.visible = t >= born;
    let hop = 0, lit = 0;
    if (last) {
      const named = Number(this.named());
      const cheer = Number(this.cheer());
      if (Number.isFinite(named)) { hop = Math.max(hop, d.hop * hops(t - named + 0.08, [[1, 0.4], [0.35, 0.24]])); lit = Math.max(lit, bump((t - named + 0.1) / 1.0)); }
      if (Number.isFinite(cheer)) { hop = Math.max(hop, d.cheerHop * hops(t - cheer - d.slot * 0.03, [[1, 0.4], [1, 0.4], [0.5, 0.26]])); lit = Math.max(lit, 0.7 * bump((t - cheer) / 1.3)); }
    }
    hop = Math.max(0, hop);
    const size = Math.max(0.001, up) * (1 + 0.08 * lit);
    this.mover.position.set(0, hop, 0);
    this.mover.rotation.set(0, (REST_YAW[d.kind] ?? 0) * DEG, 0);
    this.soft.scale.setScalar(size);
    this.toy.pose({ t, seed: d.seed, ...RESTS[d.kind](lit, t) });
    if (this.light) {
      this.light.visible = lit > 0.01;
      this.light.position.set(0, d.tall * 0.5 + hop, -0.12);
      this.light.scale.setScalar(d.tall * 1.75);
      this.light.material.opacity = 0.6 * lit;
    }
  },

  highlightAnchor() { return { radius: this.data.tall * 0.5, thickness: 0.02, opacity: 0 }; },

  remove() {
    this.el.getObject3D('mesh')?.traverse((part) => { part.geometry?.dispose(); if (part.material && part.material !== stuff) part.material.dispose?.(); });
    this.el.removeObject3D('mesh');
  },
});
