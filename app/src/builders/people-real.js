/**
 * People drawn to the measure of real ones.
 *
 * The school's people are models of real people now (people-model.js).
 * These are who stands in for one whose model could not be fetched, so that
 * a headset on a bad day still has a school with children in it.
 *
 * The figures in people.js are toys on purpose: a head a quarter of the
 * body, two dots for eyes. That is right for a body-parts lesson, and wrong
 * for a school yard, where the child is looking at other children. These
 * are measured from life instead:
 *
 *  - **A child of four or five is five and a half heads tall**, with a round
 *    tummy, short arms and legs a little under half their height. The
 *    teacher is seven and a half heads tall, with an adult's long legs.
 *  - **A head is not a ball.** It is wider at the top than at the jaw and
 *    longer front to back than side to side, the eyes are half way down it,
 *    and there are brows, a nose, ears and lips where a face has them.
 *  - **Clothes are sewn.** A shirt has a collar, short sleeves with a hem
 *    and a placket down the front; shorts end in a hem above the knee; a
 *    pinafore's skirt is pleated; a saree is pleated in front, bordered at
 *    the foot, and its pallu goes across the chest, over the left shoulder
 *    and down the back.
 *  - **Hair has a shape**: a parting, a fringe, plaits tied with ribbon, a
 *    bun with flowers round it.
 *  - **A hand has a thumb.**
 *
 * It is still built from a few dozen simple shapes and still one mesh: a
 * boy is about 2,700 triangles, a girl with plaits and a bag 3,200, the
 * teacher 3,100 (the toy in rig mode was 2,300 to 2,700). What comes back
 * is what people-rig.js asks for: parts that each name the bone
 * that carries them, where the joints are, and the lengths a walk needs.
 *
 * Every number below is a share of the figure's height unless it says not.
 */

import { place } from './terrain.js';

const HAIR = '#1b1412';
const UP = new THREE.Vector3(0, 1, 0);

/** What somebody is wearing, when nobody says. */
const WEAR = {
  boy: { shirt: '#e9f1f8', shorts: '#2c3e63', sandals: '#3a2c24' },
  girl: { shirt: '#f4f1ea', pinafore: '#2c3e63', sandals: '#3a2c24', hair: 'plaits', ribbon: '#d9362b' },
  woman: { blouse: '#9c2f5c', saree: '#d9558c', border: '#f0c85a', sandals: '#5a3a2a', bangles: '#2f8a4f' },
};

/**
 * @param {object} who
 * @param {number} who.height   metres
 * @param {'boy'|'girl'|'woman'} who.kind
 * @param {string} who.skin
 * @param {object} [who.wear]   colours and choices laid over `WEAR` for the kind:
 *   `shirt`, `shorts`, `pinafore` or `frock` (a girl wears one or the other),
 *   `hair` ('plaits', 'bunches' or 'bob'), `ribbon`, `backpack`, `pocket`, `bottle`
 */
export function realFigure({ height: h, kind = 'boy', skin = '#b9825a', wear = {} }) {
  const look = { ...WEAR[kind], ...wear };
  const grown = kind === 'woman';
  const parts = [];
  const v = (p) => new THREE.Vector3(p[0] * h, p[1] * h, p[2] * h);

  /* -- the shapes everything is made of ---------------------------------- */

  const ball = (bone, color, at, r, fine = 1, shade = [0.84, 1.05], turn = {}) => parts.push({
    geometry: new THREE.IcosahedronGeometry(1, fine), bone, color, shade,
    matrix: place(at[0] * h, at[1] * h, at[2] * h, { sx: r[0] * h, sy: r[1] * h, sz: r[2] * h, ...turn }),
  });
  const block = (bone, color, at, size, turn = {}) => parts.push({
    geometry: new THREE.BoxGeometry(size[0] * h, size[1] * h, size[2] * h), bone, color,
    matrix: place(at[0] * h, at[1] * h, at[2] * h, turn),
  });
  /** A length of limb from one place to another, `r0` thick where it starts and `r1` where it ends. */
  const limb = (bone, color, from, to, r0, r1, sides = 8, shade = [0.84, 1.04]) => {
    const a = v(from), b = v(to), along = b.clone().sub(a);
    parts.push({
      geometry: new THREE.CylinderGeometry(r1 * h, r0 * h, along.length(), sides, 1, true), bone, color, shade,
      matrix: new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, along.clone().normalize()), new THREE.Vector3(1, 1, 1)),
    });
  };
  /** A shape turned on a lathe: `profile` is [how far out, how high] from the foot of it up. */
  const turned = (bone, color, profile, { deep = 0.74, sides = 12, flat = false, shade = [0.82, 1.05], z = 0 } = {}) => parts.push({
    geometry: new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r * h, y * h)), sides), bone, color, shade, flat,
    matrix: place(0, 0, z * h, { sz: deep }),
  });
  /** A strip of cloth through a row of places, each with the way to its edge from its middle. */
  const cloth = (bone, color, row) => {
    const position = [];
    for (let i = 0; i < row.length - 1; i += 1) {
      const [a, wa] = row[i], [b, wb] = row[i + 1];
      const corners = [[a, wa, -1], [a, wa, 1], [b, wb, 1], [a, wa, -1], [b, wb, 1], [b, wb, -1]];
      for (const [c, w, side] of corners) position.push((c[0] + side * w[0]) * h, (c[1] + side * w[1]) * h, (c[2] + side * w[2]) * h);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.computeVertexNormals();
    parts.push({ geometry, bone, color, shade: [0.86, 1.06] });
  };
  const side = (s) => (s > 0 ? 'R' : 'L');

  /* -- the measure of this body ------------------------------------------ */

  const m = grown
    ? { headW: 0.052, headH: 0.0665, crown: 0.992, neck: 0.024, shoulderY: 0.815, shoulderX: 0.108, chest: 0.088, waist: 0.074, waistY: 0.645, hips: 0.1, hipY: 0.515, hipX: 0.052, knee: 0.285, thigh: [0.05, 0.036], shin: [0.033, 0.021], elbowY: 0.635, handY: 0.462, arm: [0.025, 0.021], fore: [0.02, 0.016], foot: 0.066, deep: 0.7 }
    : { headW: 0.074, headH: 0.091, crown: 0.988, neck: 0.029, shoulderY: 0.765, shoulderX: 0.103, chest: 0.097, waist: 0.094, waistY: 0.56, hips: 0.098, hipY: 0.45, hipX: 0.054, knee: 0.245, thigh: [0.043, 0.035], shin: [0.032, 0.023], elbowY: 0.605, handY: 0.455, arm: [0.027, 0.023], fore: [0.022, 0.018], foot: 0.07, deep: 0.76 };
  const ankle = 0.04;
  const W = m.headW, H = m.headH, D = W * 1.13;
  const headY = m.crown - H, chin = headY - H;
  const neckY = m.shoulderY + 0.022;

  const joints = { hips: [0, m.hipY * h, 0], chest: [0, (m.hipY + 0.05) * h, 0], head: [0, neckY * h, 0] };

  /* -- legs and feet ------------------------------------------------------ */

  const shortsTo = m.knee + (m.hipY - m.knee) * 0.3;
  for (const s of [-1, 1]) {
    const hip = [s * m.hipX, m.hipY, 0], knee = [s * (m.hipX + 0.003), m.knee, 0], foot = [s * (m.hipX + 0.005), ankle, 0];
    const thigh = `thigh${side(s)}`, shin = `shin${side(s)}`, sole = `foot${side(s)}`;
    // Under a saree only the shin ever shows, pushing the cloth out as she
    // steps: it is drawn in the saree's colour, and the thigh is not drawn.
    const bare = grown ? look.saree : skin;
    if (!grown) limb(thigh, bare, hip, knee, m.thigh[0], m.thigh[1]);
    if (look.shorts) {
      // Shorts to just above the knee, with a turned hem.
      const hem = [s * (m.hipX + 0.002), shortsTo, 0];
      limb(thigh, look.shorts, hip, hem, m.thigh[0] + 0.012, m.thigh[1] + 0.014, 9, [0.8, 1.04]);
      limb(thigh, look.shorts, hem, [hem[0], shortsTo - 0.012, 0], m.thigh[1] + 0.016, m.thigh[1] + 0.016, 9, [0.72, 0.82]);
    }
    if (!grown) ball(shin, bare, knee, [m.thigh[1] * 0.98, m.thigh[1] * 0.98, m.thigh[1] * 0.98]);
    limb(shin, bare, grown ? [knee[0], m.knee * 0.62, 0] : knee, foot, m.shin[0], m.shin[1]);
    // The foot, in a sandal: a sole under it and a strap across it.
    ball(sole, skin, [foot[0], 0.024, 0.026], [0.027, 0.02, m.foot]);
    ball(sole, skin, [foot[0], 0.03, -0.012], [0.024, 0.026, 0.03], 0);
    block(sole, look.sandals, [foot[0], 0.005, 0.026], [0.06, 0.01, m.foot * 2.05]);
    block(sole, look.sandals, [foot[0], 0.03, 0.05], [0.062, 0.022, 0.018]);
    joints[thigh] = hip.map((n) => n * h); joints[shin] = knee.map((n) => n * h); joints[sole] = foot.map((n) => n * h);
  }

  /* -- the body and what is on it ----------------------------------------- */

  const top = look.blouse ?? look.frock ?? look.shirt;
  // The seat: shorts, or what is under a skirt.
  turned('hips', look.shorts ?? look.pinafore ?? look.frock ?? look.saree, [[0, m.hipY - 0.062], [m.hips * 0.62, m.hipY - 0.052], [m.hips, m.hipY - 0.01], [m.hips, m.hipY + 0.04], [m.waist * 1.03, m.waistY - 0.03], [m.waist * 1.03, m.waistY - 0.012]], { deep: m.deep });

  if (grown) {
    // A short blouse, a bare waist under it, and the saree tucked in below.
    turned('chest', skin, [[m.waist, m.waistY - 0.02], [m.waist * 0.97, m.waistY + 0.03], [m.chest * 0.93, m.waistY + 0.065]], { deep: m.deep });
    turned('chest', top, [[m.chest * 0.93, m.waistY + 0.055], [m.chest, m.waistY + 0.1], [m.chest * 0.97, m.shoulderY - 0.035], [m.chest * 0.72, m.shoulderY + 0.012], [m.neck * 1.25, neckY + 0.004]], { deep: m.deep });
    // The saree: wrapped to the ankle, wider at the foot, with a border.
    const wrap = [[m.waist * 1.06, m.waistY - 0.005], [m.hips * 1.07, m.hipY + 0.005], [m.hips * 1.16, m.knee], [0.142, 0.034]];
    turned('hips', look.saree, wrap, { deep: 0.82, sides: 16, shade: [0.74, 1.04] });
    turned('hips', look.border, [[0.1455, 0.034], [0.1385, 0.082]], { deep: 0.82, sides: 16, shade: [0.95, 1.05] });
    // The pleats, down the front: five folds of cloth, fanning out to the foot.
    for (let i = -2; i <= 2; i += 1) {
      limb('hips', look.saree, [i * 0.011, m.waistY - 0.02, m.waist * 0.8], [i * 0.021, 0.05, 0.128], 0.01, 0.016, 5, [i % 2 ? 0.66 : 0.82, i % 2 ? 0.86 : 1.02]);
    }
    // The pallu: up from the right hip across the chest, gathered over the
    // left shoulder, and hanging down the back with its border at the end.
    const f = m.chest * m.deep;
    cloth('chest', look.saree, [
      [[0.074, m.waistY - 0.01, f * 1.0], [0.04, -0.055, 0.014]],
      [[0.026, m.waistY + 0.08, f * 1.16], [0.046, -0.05, 0]],
      [[-0.035, m.shoulderY - 0.058, f * 1.14], [0.046, -0.04, -0.004]],
      [[-0.084, m.shoulderY + 0.016, f * 0.5], [0.03, -0.008, 0.012]],
      [[-0.09, m.shoulderY + 0.022, -f * 0.3], [0.03, 0, 0]],
      [[-0.086, m.shoulderY - 0.05, -f * 1.12], [0.044, 0, 0]],
      [[-0.08, m.waistY - 0.02, -f * 1.3], [0.056, 0, 0]],
      [[-0.076, m.hipY - 0.03, -f * 1.38], [0.062, 0, 0]],
    ]);
    cloth('chest', look.border, [
      [[-0.076, m.hipY - 0.03, -f * 1.385], [0.063, 0, 0]],
      [[-0.075, m.hipY - 0.075, -f * 1.39], [0.064, 0, 0]],
    ]);
  } else {
    // A shirt: let out over the waist, with a collar and a placket.
    const bodice = look.pinafore ?? look.frock;
    turned('chest', look.shirt ?? top, [[m.waist * 0.99, m.waistY - 0.03], [m.waist, m.waistY], [m.chest, m.waistY + 0.1], [m.chest * 0.98, m.shoulderY - 0.02], [m.chest * 0.7, m.shoulderY + 0.02], [m.neck * 1.3, neckY + 0.006]], { deep: m.deep });
    if (!look.frock) {
      for (const s of [-1, 1]) block('chest', look.shirt, [s * 0.021, neckY + 0.002, m.chest * m.deep * 0.56], [0.036, 0.012, 0.024], { rz: s * 0.5, rx: 0.5 });
      if (!bodice) block('chest', '#c9d3de', [0, m.waistY + 0.085, m.chest * m.deep * 1.0], [0.012, 0.21, 0.004], { rx: -0.03 });
    }
    if (bodice) {
      // A pinafore (or a frock): the bodice over the shirt, and a skirt to the knee.
      const up = look.frock ? m.shoulderY + 0.016 : m.shoulderY - 0.035;
      turned('chest', bodice, [[m.waist * 1.05, m.waistY - 0.01], [m.chest * 1.04, m.waistY + 0.1], [m.chest * 1.03, up - 0.03], [m.chest * (look.frock ? 0.72 : 0.99), up]], { deep: m.deep });
      if (!look.frock) for (const s of [-1, 1]) limb('chest', bodice, [s * 0.055, up - 0.01, 0.05], [s * 0.06, m.shoulderY + 0.03, 0], 0.016, 0.016, 5);
      // Pleats: a skirt of flat panels catches the light as folded cloth does.
      turned('hips', bodice, [[0.176, m.knee + 0.035], [0.15, m.knee + 0.12], [m.waist * 1.07, m.waistY - 0.012]], { deep: 0.84, sides: 16, flat: true, shade: [0.72, 1.04] });
      turned('hips', look.trim ?? bodice, [[0.179, m.knee + 0.022], [0.177, m.knee + 0.037]], { deep: 0.84, sides: 16, flat: true, shade: [0.6, 0.72] });
    }
  }

  /* -- arms and hands ----------------------------------------------------- */

  for (const s of [-1, 1]) {
    const shoulder = [s * m.shoulderX, m.shoulderY, 0], elbow = [s * (m.shoulderX + 0.011), m.elbowY, 0], hand = [s * (m.shoulderX + 0.021), m.handY, 0];
    const arm = `arm${side(s)}`, fore = `fore${side(s)}`;
    limb(arm, skin, shoulder, elbow, m.arm[0], m.arm[1], 7);
    // A short sleeve with a hem, and the round of the shoulder inside it.
    const cuff = [s * (m.shoulderX + 0.0055), m.shoulderY - (m.shoulderY - m.elbowY) * 0.5, 0];
    const loose = grown ? 0.004 : 0.006;
    ball(arm, top, shoulder, [m.arm[0] + loose - 0.002, m.arm[0] + loose - 0.002, m.arm[0] + loose - 0.002]);
    limb(arm, top, shoulder, cuff, m.arm[0] + loose, m.arm[0] + loose, 8, [0.8, 1.04]);
    limb(arm, top, cuff, [cuff[0], cuff[1] - 0.009, 0], m.arm[0] + loose + 0.002, m.arm[0] + loose + 0.002, 8, [0.72, 0.84]);
    ball(fore, skin, elbow, [m.arm[1] * 0.98, m.arm[1] * 0.98, m.arm[1] * 0.98], 0);
    limb(fore, skin, elbow, [hand[0], hand[1] + 0.022, 0], m.fore[0], m.fore[1], 7);
    // A hand: the palm, the fingers together, and a thumb turned forwards.
    ball(fore, skin, [hand[0], hand[1] + 0.004, 0], [0.011, 0.023, 0.019]);
    ball(fore, skin, [hand[0], hand[1] - 0.026, 0.002], [0.009, 0.018, 0.016], 0);
    ball(fore, skin, [hand[0] - s * 0.004, hand[1] - 0.004, 0.021], [0.007, 0.017, 0.007], 0, [0.84, 1.05], { rx: 0.5 });
    if (look.bangles) {
      for (const up of [0.03, 0.038]) parts.push({ geometry: new THREE.TorusGeometry((m.fore[1] + 0.004) * h, 0.0032 * h, 4, 10), bone: fore, color: look.bangles, matrix: place(hand[0] * h, (hand[1] + up) * h, 0, { rx: Math.PI / 2 }) });
    }
    joints[arm] = shoulder.map((n) => n * h); joints[fore] = elbow.map((n) => n * h); joints[`hand${side(s)}`] = hand.map((n) => n * h);
  }

  /* -- the head ----------------------------------------------------------- */

  limb('head', skin, [0, m.shoulderY, 0], [0, chin + H * 0.3, 0], m.neck * 1.08, m.neck, 8);
  // Wider at the temples than at the jaw, and longer from front to back.
  const skull = [[0, -1], [0.44, -0.93], [0.74, -0.7], [0.91, -0.36], [1, 0.04], [0.9, 0.44], [0.64, 0.77], [0.3, 0.955], [0, 1]];
  parts.push({
    geometry: new THREE.LatheGeometry(skull.map(([r, y]) => new THREE.Vector2(r * W * h, y * H * h)), 14), bone: 'head', color: skin, shade: [0.88, 1.04],
    matrix: place(0, headY * h, 0, { sz: D / W }),
  });
  const face = (color, x, y, z, r, turn, shade = [1, 1], fine = 1) => ball('head', color, [x * W, headY + y * H, z * D], [r[0] * W, r[1] * W, r[2] * W], fine, shade, turn);
  for (const s of [-1, 1]) {
    face('#f4efe6', s * 0.4, -0.06, 0.872, [0.17, 0.1, 0.06]);
    face('#2a1a12', s * 0.4, -0.06, 0.912, [0.088, 0.088, 0.04], {}, [1, 1], 0);
    face(HAIR, s * 0.41, 0.19, 0.9, [0.21, 0.038, 0.05], { rz: -s * 0.12 }, [1, 1], 0);
    face(skin, s * 0.99, -0.14, -0.04, [0.07, 0.19, 0.12], {}, [0.8, 1]);
  }
  face(skin, 0, -0.36, 0.955, [0.115, 0.15, 0.13], {}, [0.84, 0.98]);
  // Lips, closed, turned up a little at the corners.
  parts.push({
    geometry: new THREE.TorusGeometry(0.34 * W * h, 0.032 * W * h, 4, 8, Math.PI * 0.62), bone: 'head', color: '#9a4b45',
    matrix: place(0, (headY - 0.36 * H) * h, 0.8 * D * h, { rz: Math.PI * 1.19 }),
  });
  if (grown) face('#c81f2c', 0, 0.36, 0.955, [0.055, 0.055, 0.03]);

  // Hair: a cap of it, drawn down over the back of the head, a parting and a fringe.
  const hair = (at, r, turn, fine = 1) => ball('head', HAIR, [at[0] * W, headY + at[1] * H, at[2] * D], [r[0] * W, r[1] * W, r[2] * W], fine, [0.85, 1.45], turn);
  parts.push({
    geometry: new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), bone: 'head', color: HAIR, shade: [0.85, 1.4],
    matrix: place(0, (headY + 0.05 * H) * h, -0.05 * D * h, { rx: -0.62, sx: W * 1.09 * h, sy: H * 1.07 * h, sz: D * 1.09 * h }),
  });
  const part = kind === 'boy' ? -0.42 : 0;
  block('head', '#6e4a34', [part * W, headY + H * (kind === 'boy' ? 0.885 : 0.972), D * 0.45], [W * 0.03, H * 0.05, D * 0.3], { rx: 0.55, rz: part * 0.7 });
  if (kind === 'boy') {
    hair([0.18, 0.62, 0.72], [0.72, 0.2, 0.3], { rz: -0.22, rx: 0.3 });
  } else {
    // Combed back from the parting to either side.
    for (const s of [-1, 1]) hair([s * 0.36, 0.5, 0.68], [0.4, 0.2, 0.28], { rz: s * 0.5, rx: 0.2 });
    hair([0, -0.3, -0.72], [0.82, 0.75, 0.42]);
  }
  if (grown) {
    // A bun low on the back of the head, and a string of white flowers round it.
    hair([0, -0.25, -1.12], [0.46, 0.44, 0.4]);
    parts.push({ geometry: new THREE.TorusGeometry(0.4 * W * h, 0.085 * W * h, 5, 12), bone: 'head', color: '#f6f1e2', matrix: place(0, (headY - 0.25 * H) * h, -1.06 * D * h) });
  } else if (look.hair === 'plaits') {
    for (const s of [-1, 1]) {
      const from = [s * W * 0.78, headY - H * 0.5, -D * 0.5], to = [s * W * 1.0, m.shoulderY - 0.075, -D * 0.2];
      limb('head', HAIR, from, to, 0.017, 0.012, 6, [0.85, 1.4]);
      ball('head', look.ribbon, to, [0.019, 0.013, 0.019]);
      ball('head', HAIR, [to[0], to[1] - 0.022, to[2]], [0.011, 0.02, 0.011], 0, [0.85, 1.4]);
    }
  } else if (look.hair === 'bunches') {
    for (const s of [-1, 1]) {
      ball('head', look.ribbon, [s * W * 1.0, headY + H * 0.28, -D * 0.2], [0.014, 0.014, 0.014], 0);
      hair([s * 1.28, 0.1, -0.22], [0.26, 0.42, 0.28], { rz: s * 0.5 });
    }
  }

  /* -- what they carry ---------------------------------------------------- */

  const back = -(m.chest * m.deep);
  if (look.backpack) {
    // A school bag: soft, a pocket on the front of it, a strap over each shoulder.
    const y = (m.shoulderY + m.waistY) / 2 + 0.005, z = back - 0.048;
    ball('chest', look.backpack, [0, y, z], [0.085, 0.108, 0.055], 1, [0.74, 1.06]);
    ball('chest', look.pocket ?? look.backpack, [0, y - 0.035, z - 0.04], [0.058, 0.05, 0.028], 1, [0.8, 1.02]);
    limb('chest', '#2b2f38', [-0.02, y + 0.105, z + 0.01], [0.02, y + 0.105, z + 0.01], 0.008, 0.008, 5);
    for (const s of [-1, 1]) {
      const over = [s * 0.062, m.shoulderY + 0.03, 0.004];
      limb('chest', look.backpack, [s * 0.058, y + 0.08, z + 0.035], over, 0.012, 0.012, 5, [0.7, 0.9]);
      limb('chest', look.backpack, over, [s * 0.078, y - 0.05, m.chest * m.deep * 0.86], 0.012, 0.012, 5, [0.7, 0.9]);
      limb('chest', look.backpack, [s * 0.078, y - 0.05, m.chest * m.deep * 0.86], [s * 0.074, y - 0.075, back - 0.01], 0.01, 0.01, 5, [0.7, 0.9]);
    }
  }
  if (look.bottle) {
    // A water bottle on a strap across the body.
    limb('chest', '#2b2f38', [-0.07, m.shoulderY + 0.022, 0], [0.1, m.hipY + 0.04, 0.03], 0.006, 0.006, 5);
    limb('chest', look.bottle, [0.112, m.hipY - 0.03, 0.03], [0.112, m.hipY + 0.05, 0.03], 0.025, 0.025, 9);
    limb('chest', '#f5f1e6', [0.112, m.hipY + 0.05, 0.03], [0.112, m.hipY + 0.072, 0.03], 0.016, 0.014, 8);
  }

  return {
    groups: { all: parts },
    joints,
    size: {
      h, young: !grown, head: W * h, headY: headY * h, hipY: m.hipY * h, shoulderY: m.shoulderY * h,
      hipWide: m.hipX * h, ankle: ankle * h, heel: 0.042 * h, ball: 0.072 * h,
    },
  };
}
