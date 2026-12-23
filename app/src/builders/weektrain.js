/**
 * The train of the week: an engine and seven coaches, a day's name painted
 * big on the side of each, and the table and track it runs along.
 *
 *   weektrain   one piece of the train: the engine, or a coach with a word
 *               on the side the child sees
 *   weektrack   the track: two rails on sleepers, lying on the table
 *   weektable   a long low table, plain, for the track to lie on
 *   weekglow    a soft pool of light on the page behind the coach in front
 *
 * Made for the days of the week (tools/build/weektrain.js). A day cannot be
 * shown to a child; that there are seven of them, and that they come in an
 * order and one after another, can: a train is seven things in an order, one
 * after another, that goes past.
 *
 * It is the same toy train as the one the Hindi consonants ride in (a painted
 * wooden block on wheels, a pale panel on its side, an engine with a boiler,
 * a dome and a chimney that puffs), so that the two lessons are plainly one
 * box of toys. This one's coaches are longer and have a roof, because what is
 * on the side is a whole word; and its engine is painted whatever colour the
 * lesson gives it, because here every colour of a coach means a day.
 * Something small rides on each roof (`rider`), a different thing for each
 * day, and a driver looks out of the engine (`driver`): they are what makes
 * one coach's picture different from the next one's, and they move a little
 * all the time.
 *
 * The train heads to the child's left (-x) and shows its +z side. The origin
 * of a piece is on top of the rails, under its middle: the lesson moves it
 * along the track with `perform`, and its wheels turn by how far it has
 * rolled. The lesson also draws the whole train small, to show all of it at
 * once, and changes its size to close in on one coach: the wheels do not turn
 * for that, and the engine does not puff.
 *
 * ## The word
 *
 * A day's name in Hindi has marks that sit over, under and before the letter
 * they belong to (सोमवार, शुक्रवार), and only the browser's own writing of
 * text puts them where they go. So the word is written on a canvas with the
 * lesson's own Devanagari face and laid on the panel as a picture. All seven
 * are written at one size: the size at which the widest of them (`fit`)
 * fills the panel.
 *
 * ## Bright, and calm
 *
 * Only the coach whose day is being said is in full colour. The rest of the
 * train is there, washed most of the way out to the colour of the page, so a
 * child's eye has one place to go and can still see that it is a train.
 * `bright` says when a piece is the one: pairs of lesson seconds,
 * "12,22.5,40,51". It fades between the two over `fade` seconds. A piece
 * with no `bright` is bright all the time.
 *
 * Params (weektrain):
 *   kind    coach | engine
 *   word    the word on a coach's side
 *   fit     every word of the train, with commas between: they are all
 *           written at the size the widest of them needs
 *   color   the paint of the coach, and of its word; or of the engine
 *   page    the colour of the page behind it: what it fades towards
 *   bright  when it is in full colour (see above)
 *   fade    seconds a change of colour takes (default 0.5)
 *   wash    how far towards the page it fades when calm (default 0.72)
 *   flag    true: a little flag stands behind it, as on the last coach of
 *           a train
 *   rider   what rides on a coach's roof, so that every day has a little
 *           thing of its own: bag | ball | book | paint | drum | kite | child
 *   cap     the colour of the roof of the engine's cab
 *   trim    the colour of the engine's bright bits (its bands, dome and lamp)
 *   driver  true: a smiling driver looks out of the engine's cab window
 *   edge    how far to either side of the child (metres) a life-size coach
 *           still has its word: beyond it the word fades out, so that no
 *           half word is left standing at the edge of the picture
 *   toots   the lesson seconds at which the engine toots, with commas
 *           between: it lets three puffs of steam go, standing still
 *
 * Params (weektrack):  length, sleeper, rail, grass (a soft green strip
 *                      under the sleepers; '' for none), plank (true: a
 *                      shelf of its own under it, `thick` thick, for a track
 *                      that is not on the table), stops (true: a red buffer
 *                      at each end, for a short track)
 * Params (weektable):  length, top, deep, wood, shade
 * Params (weekglow):   radius, color, strength, bright, fade
 */

import { lessonSeconds } from './lesson-seconds.js';

/** How high the top of the rails is over the top of the table. */
export const RAIL_TOP = 0.06;

/** The sizes of a coach and of the engine, in metres: also what the lesson's tool lays the train out by. */
export const COACH = { long: 1.5, tall: 0.78, deep: 0.6, floor: 0.2, roof: 0.11, wheel: 0.12 };
export const ENGINE = { long: 1.62 };

const CREAM = '#fff2d6';
const BLUE = '#2f6fd6';
const DARK = '#5b4636';
const GOLD = '#f6b72c';
const SKIN = '#c98d62';
const HAIR = '#3a2a22';
const SMILE = '#8a2f24';

/** How high the tallest rider stands over the ridge of a coach's roof: what the lesson's tool keeps clear over a coach. */
export const RIDER_TALL = 0.42;
/** The riders are modelled a little small and drawn this much bigger. */
const RIDER_SCALE = 1.18;

/** The face the words are written in: the one the lesson's cards use (glyph.js), under a name of its own. */
const FACE = { family: 'WeekDevanagari', url: 'lib/fonts/NotoSansDevanagari-Regular.ttf' };
let face = null;
function loadFace() {
  face ??= new FontFace(FACE.family, `url(${FACE.url})`).load().then(
    (loaded) => { document.fonts.add(loaded); },
    (error) => { console.error(`[weektrain] could not load ${FACE.url}`, error); },
  );
  return face;
}

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);

/** Pairs of numbers out of "12,22.5,40,51". */
function windowsOf(text) {
  const numbers = text.split(',').map(Number).filter((n) => Number.isFinite(n));
  const out = [];
  for (let i = 0; i + 1 < numbers.length; i += 2) out.push([numbers[i], numbers[i + 1]]);
  return out;
}

/** How bright a thing is at lesson second `t`: 1 inside one of its windows, 0 outside, easing over `fade` seconds. */
function levelAt(windows, t, fade) {
  if (!windows.length) return 1;
  let level = 0;
  for (const [from, to] of windows) level = Math.max(level, Math.min(clamp01((t - from) / fade), clamp01((to + fade - t) / fade)));
  return level * level * (3 - 2 * level);
}

/** A flat outline with round corners, `w` by `h`, about its middle. */
function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** A block with soft edges, `w` (x) by `h` (y) by `d` (z), about its middle: a sanded wooden block, not a box. */
function block(w, h, d, r = 0.05) {
  const soft = Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002);
  const g = new THREE.ExtrudeGeometry(roundedRect(w - 2 * soft, h - 2 * soft, Math.max(0.002, r - soft * 0.4)), {
    depth: d - 2 * soft, bevelEnabled: true, bevelThickness: soft, bevelSize: soft, bevelSegments: 3, curveSegments: 5,
  });
  g.translate(0, 0, -(d - 2 * soft) / 2);
  return g;
}

/** A round thing lying along the track (x), `r` round and `long` long. */
const barrel = (r, long, sides = 28) => new THREE.CylinderGeometry(r, r, long, sides).rotateZ(Math.PI / 2);
/** A wheel's shape, its axle across the track (z). */
const disc = (r, thick, sides = 28) => new THREE.CylinderGeometry(r, r, thick, sides).rotateX(Math.PI / 2);

/** A low arched roof, `long` (x) by `deep` (z), `rise` high at its ridge, standing on y = 0. */
function archRoof(long, deep, rise) {
  const s = new THREE.Shape();
  s.moveTo(-deep / 2, 0);
  s.quadraticCurveTo(-deep / 2, rise, 0, rise);
  s.quadraticCurveTo(deep / 2, rise, deep / 2, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: long - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, -(long - 0.04) / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

/** Several shapes as one, so that one colour of a piece is one thing to draw. */
function merge(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const count = parts.reduce((sum, g) => sum + g.attributes.position.count, 0);
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3);
  let at = 0;
  for (const g of parts) {
    position.set(g.attributes.position.array, at * 3);
    normal.set(g.attributes.normal.array, at * 3);
    at += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  return out;
}

AFRAME.registerComponent('weektrain', {
  schema: {
    kind: { type: 'string', default: 'coach' },
    word: { type: 'string', default: '' },
    fit: { type: 'string', default: '' },
    color: { type: 'color', default: '#2468d8' },
    page: { type: 'color', default: '#ffffff' },
    bright: { type: 'string', default: '' },
    fade: { type: 'number', default: 0.5 },
    wash: { type: 'number', default: 0.72 },
    flag: { type: 'boolean', default: false },
    rider: { type: 'string', default: '' },
    cap: { type: 'color', default: BLUE },
    trim: { type: 'color', default: GOLD },
    driver: { type: 'boolean', default: false },
    edge: { type: 'number', default: 2.0 },
    toots: { type: 'string', default: '' },
  },

  init() {
    this.toots = this.data.toots.split(',').map(Number).filter((n) => Number.isFinite(n) && this.data.toots !== '');
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    /** Every paint of this piece: what it is in full colour, and washed out. */
    this.paints = [];
    this.wheels = [];
    this.lastX = null;
    this.lastSize = null;
    this.rolled = 0;
    this.level = -1;
    this.wordShown = -1;
    /** The small things that move by themselves: each is given the seconds of the lesson. */
    this.lively = [];
    this.windows = windowsOf(this.data.bright);

    if (this.data.kind === 'engine') this.engine();
    else this.coach();
    this.group.traverse((o) => { if (o.isMesh && o.userData.castShadow !== false) { o.castShadow = true; o.receiveShadow = true; } });
    this.el.emit('model-loaded', { format: 'built', model: this.group }, false);
  },

  /** One colour of paint. `keep` is how much of itself it keeps when the piece is calm (0: all the way to the wash). */
  paint(color, { rough = 0.48, keep = 0 } = {}) {
    const full = new THREE.Color(color);
    const calm = full.clone().lerp(new THREE.Color(this.data.page), this.data.wash * (1 - keep));
    const material = new THREE.MeshStandardMaterial({ color: full.clone(), roughness: rough, metalness: 0 });
    this.paints.push({ material, full, calm });
    return material;
  },

  add(geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    return mesh;
  },

  /** A wheel on the side the child sees: a tyre, a painted face, and three pale dots that show it turning. */
  wheel(x, r, z, tyre, face, dots) {
    const turning = new THREE.Group();
    turning.position.set(x, r, z);
    turning.add(new THREE.Mesh(disc(r, 0.07), tyre));
    const front = new THREE.Mesh(disc(r * 0.7, 0.02), face);
    front.position.z = 0.03;
    const marks = [disc(r * 0.2, 0.02, 14).translate(0, 0, 0.042)];
    for (let k = 0; k < 3; k += 1) {
      const a = (k * Math.PI * 2) / 3;
      marks.push(disc(r * 0.1, 0.02, 10).translate(Math.cos(a) * r * 0.47, Math.sin(a) * r * 0.47, 0.042));
    }
    turning.add(front, new THREE.Mesh(merge(marks), dots));
    this.group.add(turning);
    this.wheels.push({ turning, r });
  },

  coach() {
    const { long, tall, deep, floor, roof, wheel } = COACH;
    const colour = this.data.color;
    const body = this.paint(colour);
    const trim = this.paint(new THREE.Color(colour).multiplyScalar(0.72));
    const dark = this.paint(DARK, { rough: 0.7 });
    const panel = this.paint(CREAM, { rough: 0.6, keep: 0.3 });

    // What it rolls on: a bar under the block, the couplings at each end, and the wheels of the far side.
    this.add(merge([
      block(long * 0.94, 0.08, deep * 0.8, 0.03).translate(0, floor - 0.035, 0),
      block(0.2, 0.05, 0.09, 0.02).translate(-(long / 2 + 0.07), floor - 0.04, 0),
      block(0.2, 0.05, 0.09, 0.02).translate(long / 2 + 0.07, floor - 0.04, 0),
      disc(wheel, 0.07).translate(-long * 0.31, wheel, -deep * 0.44),
      disc(wheel, 0.07).translate(long * 0.31, wheel, -deep * 0.44),
    ]), dark);
    this.wheel(-long * 0.31, wheel, deep * 0.44, dark, trim, panel);
    this.wheel(long * 0.31, wheel, deep * 0.44, dark, trim, panel);

    // The block, the sill its roof sits on, and the roof.
    this.add(block(long, tall, deep, 0.075), body, 0, floor + tall / 2, 0);
    this.add(merge([
      block(long + 0.08, 0.06, deep + 0.08, 0.028).translate(0, floor + tall + 0.012, 0),
      archRoof(long + 0.02, deep + 0.02, roof).translate(0, floor + tall + 0.03, 0),
    ]), trim);

    // The pale panel the word is read on, a little proud of the side.
    const face = { wide: long - 0.13, tall: tall - 0.15, middle: floor + tall / 2 - 0.012, z: deep / 2 + 0.011 };
    const plate = new THREE.ExtrudeGeometry(roundedRect(face.wide, face.tall, 0.085), { depth: 0.012, bevelEnabled: false, curveSegments: 8 });
    this.add(plate, panel, 0, face.middle, deep / 2 - 0.002);

    if (this.data.word) this.word(new THREE.Color(colour).multiplyScalar(0.7), face);
    if (this.data.flag) this.flag(long / 2 + 0.13, floor - 0.02, floor + tall + 0.03 + roof);
    if (this.data.rider) this.rider(this.data.rider, floor + tall + 0.03 + roof - 0.012);
  },

  /** A mesh of one colour inside `group`. */
  put(group, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  },

  /** A kind round face on the front (+z) of a head `r` round at the origin of `group`: two eyes and a smile. */
  face(group, r, dark, smile) {
    const eye = new THREE.SphereGeometry(r * 0.13, 10, 8);
    this.put(group, merge([eye.clone().translate(-r * 0.36, r * 0.14, r * 0.9), eye.clone().translate(r * 0.36, r * 0.14, r * 0.9)]), dark);
    // The lower half of a ring: a smile.
    const grin = new THREE.TorusGeometry(r * 0.36, r * 0.07, 6, 14, Math.PI).rotateZ(Math.PI).translate(0, -r * 0.16, r * 0.88);
    this.put(group, grin, smile);
  },

  /**
   * What rides on the roof: one small thing for each day, so that the seven
   * coaches are seven little stories and not one picture seven times. It
   * stands on the ridge, no higher than RIDER_TALL, and is painted with the
   * coach's own paints, so it is washed pale when its coach is.
   */
  rider(kind, top) {
    const g = new THREE.Group();
    g.position.set(0, top, 0);
    g.scale.setScalar(RIDER_SCALE);
    this.group.add(g);
    const keep = 0.12;
    const paint = (color, rough = 0.5) => this.paint(color, { rough, keep });
    const dark = paint(DARK, 0.7);

    if (kind === 'bag') {
      // Monday: a school bag, packed and ready.
      const blue = paint('#2f6fd6'), sun = paint(GOLD), deepBlue = paint('#1f4fa8');
      const bag = new THREE.Group();
      g.add(bag);
      this.put(bag, block(0.3, 0.27, 0.17, 0.07).translate(0, 0.135, 0), blue);
      this.put(bag, block(0.315, 0.12, 0.185, 0.05).translate(0, 0.235, 0), deepBlue);
      this.put(bag, merge([
        block(0.17, 0.1, 0.04, 0.02).translate(0, 0.085, 0.09),
        block(0.055, 0.06, 0.03, 0.012).translate(0, 0.185, 0.098),
      ]), sun);
      this.put(bag, new THREE.TorusGeometry(0.05, 0.013, 8, 16, Math.PI).translate(0, 0.292, 0), dark);
      this.lively.push((t) => { bag.rotation.z = 0.05 * Math.sin(t * 2.3); });
    } else if (kind === 'ball') {
      // Tuesday: a ball that will not keep still.
      const colours = [paint('#2f6fd6'), paint('#ffffff'), paint('#e03a2f')];
      const ball = new THREE.Group();
      const r = 0.14;
      for (let c = 0; c < 3; c += 1) {
        const wedges = [0, 3].map((k) => new THREE.SphereGeometry(r, 7, 14, ((c + k) * Math.PI) / 3, Math.PI / 3));
        ball.add(new THREE.Mesh(merge(wedges), colours[c]));
      }
      ball.rotation.set(0.5, 0, 0.35);
      g.add(ball);
      this.lively.push((t) => {
        ball.position.y = r + 0.075 * Math.abs(Math.sin(t * 3.4));
        ball.rotation.y = t * 1.3;
      });
    } else if (kind === 'book') {
      // Wednesday: a book, open at its middle.
      const cover = paint('#d8352a'), page = paint(CREAM, 0.7), ink = paint('#9c8f7c', 0.8);
      const book = new THREE.Group();
      book.position.y = 0.012;
      book.rotation.x = -0.3;
      g.add(book);
      const halves = [];
      for (const side of [-1, 1]) {
        const half = new THREE.Group();
        half.rotation.y = side * -0.3;
        this.put(half, block(0.2, 0.28, 0.022, 0.01).translate(side * 0.1, 0.14, -0.012), cover);
        this.put(half, block(0.18, 0.25, 0.018, 0.008).translate(side * 0.094, 0.14, 0.004), page);
        const lines = [];
        for (let k = 0; k < 4; k += 1) lines.push(new THREE.BoxGeometry(0.12, 0.014, 0.004).translate(side * 0.096, 0.215 - k * 0.048, 0.0145));
        this.put(half, merge(lines), ink);
        book.add(half);
        halves.push({ half, side });
      }
      this.lively.push((t) => { for (const { half, side } of halves) half.rotation.y = side * -(0.3 + 0.08 * Math.sin(t * 1.9)); });
    } else if (kind === 'paint') {
      // Thursday: a palette of paints and a brush.
      const wood = paint('#e9c48f', 0.7);
      const palette = new THREE.Group();
      palette.position.y = 0.17;
      palette.rotation.x = -0.25;
      g.add(palette);
      this.put(palette, new THREE.CylinderGeometry(0.17, 0.17, 0.024, 30).rotateX(Math.PI / 2).scale(1.22, 1, 1), wood);
      this.put(palette, new THREE.CylinderGeometry(0.032, 0.032, 0.03, 16).rotateX(Math.PI / 2).translate(-0.12, -0.07, 0), dark);
      const blobs = ['#e03a2f', '#f6b72c', '#1f9d55', '#2468d8', '#7b3fc4'];
      blobs.forEach((colour, k) => {
        const a = Math.PI * (0.95 - k * 0.2);
        this.put(palette, new THREE.SphereGeometry(0.036, 12, 8).scale(1, 1, 0.5).translate(Math.cos(a) * 0.125 + 0.02, Math.sin(a) * 0.1 - 0.005, 0.014), paint(colour, 0.35));
      });
      const brush = new THREE.Group();
      brush.position.set(0.13, 0.0, 0.05);
      this.put(brush, new THREE.CylinderGeometry(0.012, 0.014, 0.26, 10).translate(0, 0.04, 0), paint('#f6b72c'));
      this.put(brush, new THREE.CylinderGeometry(0.016, 0.016, 0.035, 10).translate(0, -0.105, 0), dark);
      this.put(brush, new THREE.ConeGeometry(0.02, 0.06, 10).rotateX(Math.PI).translate(0, -0.15, 0), paint('#e03a2f', 0.35));
      brush.rotation.z = -0.6;
      palette.add(brush);
      this.lively.push((t) => { brush.rotation.z = -0.6 + 0.16 * Math.sin(t * 2.6); brush.position.y = 0.012 * Math.sin(t * 5.2); });
    } else if (kind === 'drum') {
      // Friday: a little drum, and two sticks that play it.
      const red = paint('#e03a2f'), sun = paint(GOLD), skin = paint(CREAM, 0.7);
      const drum = new THREE.Group();
      drum.rotation.x = 0.3;
      drum.position.y = 0.012;
      g.add(drum);
      this.put(drum, new THREE.CylinderGeometry(0.14, 0.14, 0.17, 28).translate(0, 0.095, 0), red);
      this.put(drum, merge([
        new THREE.CylinderGeometry(0.15, 0.15, 0.032, 28).translate(0, 0.022, 0),
        new THREE.CylinderGeometry(0.15, 0.15, 0.032, 28).translate(0, 0.17, 0),
      ]), sun);
      this.put(drum, new THREE.CylinderGeometry(0.135, 0.135, 0.01, 28).translate(0, 0.19, 0), skin);
      const sticks = [-1, 1].map((side) => {
        const stick = new THREE.Group();
        stick.position.set(side * 0.2, 0.3, 0.02);
        this.put(stick, merge([
          new THREE.CylinderGeometry(0.011, 0.011, 0.2, 8).translate(0, -0.1, 0),
          new THREE.SphereGeometry(0.024, 10, 8).translate(0, -0.2, 0),
        ]), dark);
        drum.add(stick);
        return { stick, side };
      });
      this.lively.push((t) => {
        for (const { stick, side } of sticks) stick.rotation.z = side * -(0.75 + 0.3 * Math.max(0, Math.sin(t * 7 + (side > 0 ? Math.PI : 0))));
      });
    } else if (kind === 'kite') {
      // Saturday: a kite on a short string.
      const sun = paint(GOLD), red = paint('#d62a1a', 0.65), sky = paint('#2f6fd6');
      const kite = new THREE.Group();
      kite.position.set(0.09, 0.19, 0);
      g.add(kite);
      const diamond = new THREE.Shape();
      diamond.moveTo(0, 0.16); diamond.lineTo(0.135, 0.025); diamond.lineTo(0, -0.16); diamond.lineTo(-0.135, 0.025); diamond.closePath();
      this.put(kite, new THREE.ExtrudeGeometry(diamond, { depth: 0.012, bevelEnabled: false }).translate(0, 0, -0.006), red);
      this.put(kite, merge([
        new THREE.BoxGeometry(0.016, 0.32, 0.008).translate(0, 0, 0.009),
        new THREE.BoxGeometry(0.27, 0.016, 0.008).translate(0, 0.025, 0.009),
      ]), sun);
      // The tail: three little bows on a thread, streaming out behind it (the train heads to the left).
      const bows = [];
      const away = { x: 0.905, y: 0.437 };
      for (let k = 0; k < 3; k += 1) {
        const d = 0.065 * (k + 1);
        // A bow is two little triangles, point to point.
        for (const side of [-1, 1]) {
          const half = new THREE.Shape();
          half.moveTo(0, 0); half.lineTo(side * 0.03, 0.022); half.lineTo(side * 0.03, -0.022); half.closePath();
          bows.push(new THREE.ExtrudeGeometry(half, { depth: 0.008, bevelEnabled: false }).rotateZ(0.45).translate(away.x * d, -0.16 + away.y * d, -0.004));
        }
      }
      this.put(kite, new THREE.BoxGeometry(0.21, 0.006, 0.004).rotateZ(Math.atan2(away.y, away.x)).translate(away.x * 0.105, -0.16 + away.y * 0.105, 0), dark);
      this.put(kite, merge(bows), sky);
      kite.rotation.z = -0.35;
      // Its string, from the roof to its middle.
      const string = this.put(g, new THREE.CylinderGeometry(0.004, 0.004, 1, 5).translate(0, 0.5, 0), dark);
      const foot = new THREE.Vector3(-0.3, 0, 0);
      this.lively.push((t) => {
        kite.position.set(0.09 + 0.03 * Math.sin(t * 1.3), 0.19 + 0.01 * Math.sin(t * 2.1), 0);
        kite.rotation.z = -0.35 + 0.1 * Math.sin(t * 1.7);
        const dx = kite.position.x - foot.x, dy = kite.position.y - foot.y;
        string.position.copy(foot);
        string.scale.y = Math.hypot(dx, dy);
        string.rotation.z = -Math.atan2(dx, dy);
      });
    } else if (kind === 'child') {
      // Sunday: a child on the roof, waving to everyone.
      const shirt = paint('#f6b72c'), skin = paint(SKIN, 0.65), hair = paint(HAIR, 0.8), shorts = paint('#2f6fd6'), smile = paint(SMILE);
      const child = new THREE.Group();
      g.add(child);
      this.put(child, block(0.17, 0.16, 0.12, 0.05).translate(0, 0.085, 0), shirt);
      this.put(child, merge([
        new THREE.CylinderGeometry(0.03, 0.03, 0.11, 10).rotateX(Math.PI / 2).translate(-0.045, 0.03, 0.09),
        new THREE.CylinderGeometry(0.03, 0.03, 0.11, 10).rotateX(Math.PI / 2).translate(0.045, 0.03, 0.09),
      ]), shorts);
      const head = new THREE.Group();
      head.position.set(0, 0.245, 0.005);
      child.add(head);
      this.put(head, new THREE.SphereGeometry(0.09, 20, 14), skin);
      this.put(head, new THREE.SphereGeometry(0.097, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5).rotateX(-0.5), hair);
      this.face(head, 0.09, hair, smile);
      // One arm rests; the other is up, and waves.
      this.put(child, new THREE.CylinderGeometry(0.022, 0.022, 0.1, 8).translate(0, -0.05, 0), skin, -0.105, 0.14, 0).rotation.z = -0.25;
      const arm = new THREE.Group();
      arm.position.set(0.095, 0.14, 0);
      this.put(arm, merge([
        new THREE.CylinderGeometry(0.022, 0.022, 0.13, 8).translate(0, 0.065, 0),
        new THREE.SphereGeometry(0.03, 10, 8).translate(0, 0.14, 0),
      ]), skin);
      child.add(arm);
      this.lively.push((t) => {
        arm.rotation.z = -0.55 + 0.4 * Math.sin(t * 6.2);
        head.rotation.z = 0.06 * Math.sin(t * 3.1);
      });
    } else {
      console.warn(`[weektrain] no rider called "${kind}"`);
    }
    g.traverse((o) => { if (o.isMesh) o.userData.rider = true; });
  },

  /** The word, written on the panel. */
  word(ink, face) {
    const W = 1024, H = Math.round((W * face.tall) / face.wide);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    this.wordPaint = new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.6, metalness: 0, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(face.wide, face.tall), this.wordPaint);
    mesh.position.set(0, face.middle, face.z + 0.003);
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    mesh.renderOrder = 2;
    this.group.add(mesh);

    loadFace().then(() => {
      const ctx = canvas.getContext('2d');
      const family = `"${FACE.family}", "Noto Sans Devanagari", sans-serif`;
      const word = this.data.word;
      const all = this.data.fit ? this.data.fit.split(',') : [word];
      // As big as lets the widest word of the train fill the panel: every coach's word is one size.
      let size = H * 0.6;
      ctx.font = `${size}px ${family}`;
      const widest = Math.max(...all.map((one) => ctx.measureText(one).width));
      if (widest > W * 0.9) size *= (W * 0.9) / widest;
      ctx.font = `${size}px ${family}`;
      // In the middle by what is inked, not by the line: the marks over a word (ो, ि) are part of it.
      const m = ctx.measureText(word);
      const y = H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      ctx.clearRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.lineJoin = 'round';
      const colour = `#${ink.getHexString()}`;
      ctx.fillStyle = colour;
      ctx.strokeStyle = colour;
      // The face is a thin one; a line round each letter makes it the weight of a painted sign.
      ctx.lineWidth = size * 0.05;
      ctx.strokeText(word, W / 2, y);
      ctx.fillText(word, W / 2, y);
      texture.needsUpdate = true;
    });
  },

  /**
   * A little flag on a pole, on the coupling behind the last coach: where a
   * train carries the lamp that says "this is the end of me". It stands no
   * higher than the roof, so that the coach's name has the air over it to itself.
   */
  flag(x, foot, top) {
    const dark = this.paint(DARK, { rough: 0.7 });
    const cloth = this.paint(BLUE, { rough: 0.5, keep: 0.15 });
    const pole = top - foot;
    this.add(merge([
      new THREE.CylinderGeometry(0.016, 0.016, pole, 10).translate(0, pole / 2, 0),
      new THREE.SphereGeometry(0.03, 12, 8).translate(0, pole + 0.02, 0),
    ]), dark, x, foot, 0);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.5, -0.15);
    shape.lineTo(0, -0.3);
    shape.closePath();
    const pennant = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: false }).translate(0, 0, -0.007), cloth);
    // It streams out behind: the train heads to the left.
    this.waving = new THREE.Group();
    this.waving.position.set(x, top - 0.015, 0);
    this.waving.add(pennant);
    this.group.add(this.waving);
  },

  engine() {
    const long = ENGINE.long;
    const body = this.paint(this.data.color);
    const sill = this.paint(new THREE.Color(this.data.color).multiplyScalar(0.72));
    const gold = this.paint(this.data.trim, { rough: 0.4 });
    const dark = this.paint(DARK, { rough: 0.7 });
    const cap = this.paint(this.data.cap);
    const cream = this.paint(CREAM, { rough: 0.6, keep: 0.25 });
    const deep = 0.6, floor = 0.3;
    const front = -long / 2;

    // What it rolls on, its far wheels, the coupling behind, and the guard in front.
    const guard = new THREE.Shape();
    guard.moveTo(0, 0); guard.lineTo(-0.2, 0); guard.lineTo(0, 0.2); guard.closePath();
    this.add(merge([
      block(long * 0.96, 0.09, deep * 0.82, 0.03).translate(0, floor - 0.04, 0),
      block(0.2, 0.05, 0.09, 0.02).translate(long / 2 + 0.07, COACH.floor - 0.04, 0),
      new THREE.ExtrudeGeometry(guard, { depth: deep * 0.8, bevelEnabled: false }).translate(front + 0.03, 0.06, -deep * 0.4),
      disc(0.13, 0.07).translate(front + 0.26, 0.13, -deep * 0.44),
      disc(0.13, 0.07).translate(front + 0.6, 0.13, -deep * 0.44),
      disc(0.22, 0.07).translate(front + 1.2, 0.22, -deep * 0.44),
      // The chimney.
      new THREE.CylinderGeometry(0.065, 0.065, 0.24, 20).translate(front + 0.3, floor + 0.6 + 0.1, 0),
      new THREE.CylinderGeometry(0.13, 0.07, 0.13, 20).translate(front + 0.3, floor + 0.6 + 0.28, 0),
    ]), dark);
    this.wheel(front + 0.26, 0.13, deep * 0.44, dark, gold, cream);
    this.wheel(front + 0.6, 0.13, deep * 0.44, dark, gold, cream);
    this.wheel(front + 1.2, 0.22, deep * 0.44, dark, gold, cream);

    // The boiler, and the cab behind it.
    const boiler = { r: 0.3, long: 0.92 };
    const cab = { long: 0.62, tall: 0.92 };
    const cabX = long / 2 - cab.long / 2 - 0.02;
    this.add(merge([
      barrel(boiler.r, boiler.long).translate(front + 0.08 + boiler.long / 2, floor + boiler.r, 0),
      block(cab.long, cab.tall, deep, 0.07).translate(cabX, floor + cab.tall / 2, 0),
    ]), body);
    // The bright bits: the front of the boiler, its bands, the dome, the lamp, the lip of the chimney.
    this.add(merge([
      barrel(boiler.r * 0.82, 0.05).translate(front + 0.07, floor + boiler.r, 0),
      barrel(boiler.r + 0.012, 0.045).translate(front + 0.42, floor + boiler.r, 0),
      barrel(boiler.r + 0.012, 0.045).translate(front + 0.78, floor + boiler.r, 0),
      new THREE.SphereGeometry(0.115, 20, 14).translate(front + 0.6, floor + boiler.r * 2 - 0.02, 0),
      new THREE.CylinderGeometry(0.14, 0.14, 0.03, 20).translate(front + 0.3, floor + 0.6 + 0.355, 0),
      new THREE.SphereGeometry(0.07, 14, 10).translate(front + 0.06, floor + boiler.r * 2 + 0.03, 0),
    ]), gold);
    // The roof of the cab, and the sill it sits on.
    this.add(block(cab.long + 0.16, 0.09, deep + 0.14, 0.04), cap, cabX, floor + cab.tall + 0.035, 0);
    this.add(block(cab.long + 0.04, 0.06, deep + 0.04, 0.025), sill, cabX, floor + 0.05, 0);
    // The cab's window, on the side the child sees.
    const pane = new THREE.ExtrudeGeometry(roundedRect(0.34, 0.34, 0.07), { depth: 0.012, bevelEnabled: false, curveSegments: 8 });
    this.add(pane, cream, cabX, floor + cab.tall - 0.3, deep / 2 - 0.002);
    if (this.data.driver) this.driver(cabX, floor + cab.tall - 0.33, deep / 2 + 0.012);

    this.steam(front + 0.3, floor + 0.6 + 0.4);
  },

  /** The driver, looking out of the cab's window: a round smiling face under a peaked cap. */
  driver(x, y, z) {
    const skin = this.paint(SKIN, { rough: 0.65, keep: 0.12 });
    const hair = this.paint(HAIR, { rough: 0.8, keep: 0.12 });
    const smile = this.paint(SMILE, { keep: 0.12 });
    const hat = this.paint(BLUE, { keep: 0.12 });
    const head = new THREE.Group();
    head.position.set(x, y, z);
    // A head, flattened so that it sits on the pane like a face at a window.
    head.scale.set(1, 1, 0.45);
    this.group.add(head);
    const r = 0.115;
    this.put(head, new THREE.SphereGeometry(r, 22, 16), skin);
    this.face(head, r, hair, smile);
    this.put(head, merge([
      new THREE.SphereGeometry(r * 1.04, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.4),
      new THREE.CylinderGeometry(r * 0.7, r * 0.7, 0.02, 18, 1, false, -Math.PI / 2, Math.PI).translate(0, r * 0.42, r * 0.62),
    ]), hat);
    this.lively.push((t) => { head.rotation.z = 0.07 * Math.sin(t * 2.2); });
  },

  /**
   * Puffs of steam from the chimney while the engine is moving, and when it
   * toots. They are left behind in the air as it goes on, so they hang on the
   * stage beside the engine and not on it.
   */
  steam(x, y) {
    if (!this.el.object3D.parent) return;
    this.chimney = new THREE.Vector3(x, y, 0);
    this.puffs = [];
    const shape = new THREE.SphereGeometry(1, 14, 10);
    for (let k = 0; k < 7; k += 1) {
      const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0, depthWrite: false, emissive: '#ffffff', emissiveIntensity: 0.25 }));
      mesh.visible = false;
      mesh.userData.castShadow = false;
      this.el.object3D.parent.add(mesh);
      this.puffs.push({ mesh, age: 9, size: 1 });
    }
    this.sincePuff = 0;
  },

  tick(_, dt) {
    const o = this.el.object3D;
    const t = lessonSeconds();
    // Bright or calm, by the seconds of the lesson.
    const level = levelAt(this.windows, t, Math.max(0.01, this.data.fade));
    if (Math.abs(level - this.level) > 0.002) {
      this.level = level;
      for (const { material, full, calm } of this.paints) material.color.copy(calm).lerp(full, level);
    }
    for (const move of this.lively) move(t);

    // The wheels turn by how far it has rolled. Being drawn bigger or smaller (the page closing in on a coach, or
    // drawing back) is not rolling, and neither is being put somewhere else between two steps.
    const size = o.scale.x || 1;
    const moved = this.lastX === null ? 0 : o.position.x - this.lastX;
    const grown = this.lastSize === null ? 1 : Math.abs(size - this.lastSize);
    const steady = grown < 0.0004;
    const jumped = Math.abs(moved) > 1.2 * size || grown > 0.08;
    this.lastX = o.position.x;
    this.lastSize = size;
    const rolling = steady && !jumped;
    if (rolling) this.rolled += moved / size;

    // The word: washed with its coach; and, on a life-size coach far to one side, gone, so that the edge of the
    // picture never cuts a word in half. The small train, seen whole, keeps every word.
    if (this.wordPaint) {
      const lifeSize = clamp01((size - 0.6) / 0.3);
      const far = clamp01((Math.abs(o.position.x) - this.data.edge) / 0.9);
      const shown = (1 - this.data.wash * 0.78 * (1 - level)) * (1 - lifeSize * far * far * (3 - 2 * far));
      if (Math.abs(shown - this.wordShown) > 0.003) { this.wordShown = shown; this.wordPaint.opacity = shown; }
    }
    for (const { turning, r } of this.wheels) turning.rotation.z = -this.rolled / r;

    // The flag streams out behind, and flutters.
    if (this.waving) this.waving.rotation.y = 0.16 * Math.sin(t * 5.1) + 0.07 * Math.sin(t * 8.3 + 1);

    if (this.puffs) {
      const seconds = Math.min(0.1, dt / 1000);
      const speed = rolling && seconds > 0 ? Math.abs(moved) / seconds : 0;
      this.puff(o, size, seconds, speed, jumped, this.toots.some((toot) => t >= toot && t < toot + 0.5));
    }
  },

  /** `jumped`: put somewhere else between two steps. That is not moving, and the steam of the place it left is gone. */
  puff(o, size, seconds, speed, jumped, tooting) {
    this.sincePuff += seconds;
    for (const puff of this.puffs) {
      if (jumped || !o.visible || size < 0.05) puff.age = 9;
      puff.age += seconds;
      const life = puff.age / 1.5;
      puff.mesh.visible = life < 1;
      if (life >= 1) continue;
      puff.mesh.position.y += seconds * 0.55 * (1 - life * 0.6) * puff.size;
      puff.mesh.scale.setScalar((0.07 + 0.15 * Math.sqrt(life)) * puff.size);
      puff.mesh.material.opacity = 0.92 * (1 - life) * Math.min(1, life * 8);
    }
    if (o.visible && (speed > 0.25 * size || tooting) && this.sincePuff > (tooting ? 0.14 : 0.2)) {
      const spare = this.puffs.find((puff) => puff.age / 1.5 >= 1);
      if (spare) {
        this.sincePuff = 0;
        spare.age = 0;
        spare.size = size;
        spare.mesh.position.set(o.position.x + this.chimney.x * size, o.position.y + this.chimney.y * size, o.position.z);
        spare.mesh.material.opacity = 0;
        spare.mesh.visible = true;
      }
    }
  },

  remove() {
    this.el.removeObject3D('mesh');
    for (const puff of this.puffs ?? []) { puff.mesh.removeFromParent(); puff.mesh.material.dispose(); }
    for (const { material } of this.paints) material.dispose();
    this.wordPaint?.map?.dispose();
    this.wordPaint?.dispose();
  },
});

AFRAME.registerComponent('weektrack', {
  schema: {
    length: { type: 'number', default: 44 },
    sleeper: { type: 'color', default: '#dcb47a' },
    rail: { type: 'color', default: '#8b6248' },
    grass: { type: 'string', default: '#bfe6a3' },
    plank: { type: 'boolean', default: false },
    thick: { type: 'number', default: 0.12 },
    stops: { type: 'boolean', default: false },
    wood: { type: 'color', default: '#fff6e6' },
  },

  init() {
    const { length, sleeper, rail, grass, plank, thick, stops, wood } = this.data;
    const group = new THREE.Group();
    const paint = (color, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
    const lay = (geometry, material) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.receiveShadow = true;
      mesh.userData.castShadow = false;
      group.add(mesh);
    };

    // The sleepers, all one thing to draw, and the two rails on them. The origin is on the table top.
    const sleepers = [];
    const gap = 0.3;
    const count = Math.floor(length / gap);
    for (let k = 0; k < count; k += 1) sleepers.push(new THREE.BoxGeometry(0.1, 0.025, 0.74).translate((k - (count - 1) / 2) * gap, 0.0125, 0));
    lay(merge(sleepers), paint(sleeper, 0.8));
    // A strip of soft green under them, so the track lies on a little grass and not on a bare shelf.
    if (grass) lay(block(length, 0.014, 0.96, 0.006).translate(0, 0.006, 0), paint(grass, 0.95));
    // A shelf of its own, for a track that is not on the table.
    if (plank) lay(block(length + 0.5, thick, 1.1, Math.min(0.05, thick / 2 - 0.004)).translate(0, -thick / 2, 0), paint(wood, 0.8));
    // A buffer at each end of a short track: where a toy train's line stops.
    if (stops) {
      lay(merge([-1, 1].map((end) => block(0.12, 0.26, 0.62, 0.04).translate(end * (length / 2 + 0.02), 0.13, 0))), paint('#e03a2f', 0.5));
      lay(merge([-1, 1].map((end) => block(0.05, 0.08, 0.5, 0.02).translate(end * (length / 2 - 0.045), 0.17, 0))), paint('#fff2d6', 0.6));
    }
    const gauge = COACH.deep * 0.44;
    lay(merge([-1, 1].map((side) => new THREE.BoxGeometry(length, RAIL_TOP - 0.025, 0.045).translate(0, 0.025 + (RAIL_TOP - 0.025) / 2, side * gauge))), paint(rail, 0.5));

    this.el.setObject3D('mesh', group);
    this.el.emit('model-loaded', { format: 'built', model: group }, false);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('weektable', {
  schema: {
    length: { type: 'number', default: 30 },
    top: { type: 'number', default: 0.5 },
    deep: { type: 'number', default: 1.15 },
    wood: { type: 'color', default: '#fff6e6' },
    shade: { type: 'color', default: '#f6e3c8' },
  },

  init() {
    const { length, top, deep, wood, shade } = this.data;
    const group = new THREE.Group();
    const paint = (color, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
    const lay = (geometry, material) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      group.add(mesh);
    };
    // A thick top, and a plain body under it set a little back.
    lay(block(length, 0.08, deep, 0.035).translate(0, top - 0.04, 0), paint(wood));
    lay(new THREE.BoxGeometry(length, top - 0.08, deep - 0.14).translate(0, (top - 0.08) / 2, 0), paint(shade));
    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('weekglow', {
  schema: {
    radius: { type: 'number', default: 1.5 },
    color: { type: 'color', default: '#fffdf4' },
    strength: { type: 'number', default: 0.9 },
    bright: { type: 'string', default: '' },
    fade: { type: 'number', default: 0.6 },
  },

  init() {
    const { radius, color } = this.data;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const soft = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    soft.addColorStop(0, 'rgba(255,255,255,1)');
    soft.addColorStop(0.45, 'rgba(255,255,255,0.75)');
    soft.addColorStop(0.8, 'rgba(255,255,255,0.18)');
    soft.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = soft;
    ctx.fillRect(0, 0, 256, 256);
    const texture = new THREE.CanvasTexture(canvas);
    this.material = new THREE.MeshBasicMaterial({ map: texture, color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), this.material);
    mesh.userData.castShadow = false;
    mesh.renderOrder = -1;
    this.windows = windowsOf(this.data.bright);
    this.el.setObject3D('mesh', mesh);
    this.el.emit('model-loaded', { format: 'built', model: mesh }, false);
  },

  tick() {
    const t = lessonSeconds();
    const level = levelAt(this.windows, t, Math.max(0.01, this.data.fade));
    // It breathes a very little, as a lamp does.
    this.material.opacity = this.data.strength * level * (0.94 + 0.06 * Math.sin(t * 1.7));
  },

  remove() {
    this.material.map?.dispose();
    this.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
