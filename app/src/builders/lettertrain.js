/**
 * A toy train that carries letters, and the table it runs along.
 *
 *   lettertrain  one piece of the train: the engine, or a coach with one letter
 *             painted big on the side the child sees
 *   lettertrack  a long low table of light wood with a track along it
 *
 * Made for the Hindi consonants (tools/build/vyanjan.js): the consonants are
 * a train, one letter to a coach, and what the letter stands for rides on the
 * coach's roof. A coach is a painted wooden block on wheels, as an alphabet train in
 * a toy box is, so the letter has a plain pale panel of its own to be read on
 * and nothing lies across it.
 *
 * The train heads to the child's left (-x) and shows its +z side. The origin
 * of a piece is on top of the rails, under its middle: the lesson moves it
 * along the track with `perform`, and its wheels turn by how far it has gone.
 *
 * ## Bright, and calm
 *
 * Only the coach whose letter is being said is in full colour. The rest of
 * the train is there, in the same colours washed most of the way out to the
 * colour of the page, so that a child's eye has one place to go and can still
 * see that it is a train. `bright` says when a piece is the one: pairs of
 * lesson seconds, "12,22.5,40,51". It fades between the two over `fade`
 * seconds. A piece with no `bright` is bright all the time.
 *
 * Params (lettertrain):
 *   kind    coach | engine | wagon (a flat one, `long` metres, that a sign
 *           can stand on)
 *   char    the letter on a coach's side (its outline must be in
 *           lib/fonts/letters-3d.json)
 *   color   the paint of the coach, and of its letter
 *   page    the colour of the page behind it: what it fades towards
 *   bright  when it is in full colour (see above)
 *   fade    seconds a change of colour takes (default 0.5)
 *   wash    how far towards the page it fades when calm (default 0.76)
 *   waves   the engine: when its driver waves, as `bright` is written
 *
 * ## The roof, and the driver
 *
 * A coach has a low flat roof in the middle of its top (`ROOF` over the top
 * of its sides). What rides on a coach stands ON that roof. The child sits
 * lower than the top of a coach and looks up at it, so anything standing
 * down inside the coach had its feet hidden behind the coach's side: a yak
 * with no hooves, a tomato with its bottom sliced off.
 *
 * The engine has a driver: a round smiling face under a blue cap at the cab
 * window, and one arm, which waves during `waves`.
 *
 * When the coach that is meant rolls to a stop in front of the child, a few
 * small puffs of steam come out by its wheels, as a train's brakes sigh.
 *
 * Params (lettertrack):
 *   length  metres of table and track, centred on the entity (default 26)
 *   top     height of the table top over the floor (default 0.29)
 *   deep    how deep the table is, front to back (default 1.15)
 *   wood, shade, rail   its colours
 */

import { loadOutlines, shapesFor } from './letter3d.js';
import { lessonSeconds } from './lesson-seconds.js';

/** How high the top of the rails is over the top of the table. */
export const RAIL_TOP = 0.06;

/** The sizes of a coach, in metres: also what the lesson's tool sets a picture on top of (tools/build/vyanjan.js). */
export const COACH = { long: 1.3, tall: 0.9, deep: 0.62, floor: 0.22, rim: 0.05, wheel: 0.13 };
/** The flat roof a thing rides on: how far its top is over the top of the coach's sides, and how long and deep it is. */
export const ROOF = { high: 0.14, long: 1.06, deep: 0.46 };
export const ENGINE = { long: 1.62 };

const CREAM = '#fff4dc';
const DARK = '#5b4636';
const GOLD = '#f6b72c';
const SKIN = '#e8ad7c';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);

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

AFRAME.registerComponent('lettertrain', {
  schema: {
    kind: { type: 'string', default: 'coach' },
    long: { type: 'number', default: 2 },
    char: { type: 'string', default: '' },
    color: { type: 'color', default: '#2468d8' },
    page: { type: 'color', default: '#ffffff' },
    bright: { type: 'string', default: '' },
    fade: { type: 'number', default: 0.5 },
    wash: { type: 'number', default: 0.76 },
    waves: { type: 'string', default: '' },
  },

  init() {
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    /** Every paint of this piece: what it is in full colour, and washed out. */
    this.paints = [];
    this.wheels = [];
    this.level = -1;
    const numbers = this.data.bright.split(',').map(Number).filter((n) => Number.isFinite(n));
    this.windows = [];
    for (let i = 0; i + 1 < numbers.length; i += 2) this.windows.push([numbers[i], numbers[i + 1]]);
    const waves = this.data.waves.split(',').map(Number).filter((n) => Number.isFinite(n));
    this.waves = [];
    for (let i = 0; i + 1 < waves.length; i += 2) this.waves.push([waves[i], waves[i + 1]]);

    if (this.data.kind === 'engine') this.engine();
    else if (this.data.kind === 'wagon') this.wagon();
    else this.coach();
    this.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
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
    const { long, tall, deep, floor, rim, wheel } = COACH;
    const colour = this.data.color;
    const body = this.paint(colour);
    const trim = this.paint(new THREE.Color(colour).multiplyScalar(0.72));
    const dark = this.paint(DARK, { rough: 0.7 });
    const panel = this.paint(CREAM, { rough: 0.6, keep: 0.25 });
    const ink = this.paint(new THREE.Color(colour).multiplyScalar(0.86), { rough: 0.4, keep: 0.3 });

    // What it rolls on: a bar under the block, the couplings at each end, and the wheels of the far side.
    const under = [
      block(long * 0.94, 0.08, deep * 0.8, 0.03).translate(0, floor - 0.035, 0),
      block(0.2, 0.05, 0.09, 0.02).translate(-(long / 2 + 0.07), floor - 0.04, 0),
      block(0.2, 0.05, 0.09, 0.02).translate(long / 2 + 0.07, floor - 0.04, 0),
      disc(wheel, 0.07).translate(-long * 0.29, wheel, -deep * 0.44),
      disc(wheel, 0.07).translate(long * 0.29, wheel, -deep * 0.44),
    ];
    this.add(merge(under), dark);
    this.wheel(-long * 0.29, wheel, deep * 0.44, dark, trim, panel);
    this.wheel(long * 0.29, wheel, deep * 0.44, dark, trim, panel);

    // The block, and the lip round its open top.
    this.add(block(long, tall, deep, 0.075), body, 0, floor + tall / 2, 0);
    this.add(block(long + 0.07, rim * 1.5, deep + 0.07, 0.035), trim, 0, floor + tall + rim * 0.25, 0);
    // The flat roof in the middle of its top, for what rides on it to stand on.
    this.add(block(ROOF.long, ROOF.high + 0.04, ROOF.deep, 0.035), body, 0, floor + tall + ROOF.high - (ROOF.high + 0.04) / 2, 0);
    // A coach that is ever the one in front sighs a little steam by its wheels as it stops there.
    if (this.windows.length) this.brakes();

    // The pale panel the letter is read on, a little proud of the side.
    const face = { wide: long - 0.18, tall: tall - 0.13, middle: floor + tall / 2 - 0.008, z: deep / 2 + 0.01 };
    const plate = new THREE.ExtrudeGeometry(roundedRect(face.wide, face.tall, 0.09), { depth: 0.012, bevelEnabled: false, curveSegments: 8 });
    this.add(plate, panel, 0, face.middle, deep / 2 - 0.002);

    if (this.data.char) this.letter(ink, face);
  },

  /** A flat wagon: a low bed on four wheels, with a board along each side. */
  wagon() {
    const { floor, deep, wheel } = COACH;
    const long = this.data.long;
    const body = this.paint(this.data.color);
    const trim = this.paint(new THREE.Color(this.data.color).multiplyScalar(0.72));
    const dark = this.paint(DARK, { rough: 0.7 });
    const pale = this.paint(CREAM, { rough: 0.6, keep: 0.25 });
    const at = long / 2 - 0.3;
    this.add(merge([
      block(long * 0.96, 0.08, deep * 0.8, 0.03).translate(0, floor - 0.035, 0),
      block(0.2, 0.05, 0.09, 0.02).translate(-(long / 2 + 0.07), floor - 0.04, 0),
      block(0.2, 0.05, 0.09, 0.02).translate(long / 2 + 0.07, floor - 0.04, 0),
      disc(wheel, 0.07).translate(-at, wheel, -deep * 0.44),
      disc(wheel, 0.07).translate(at, wheel, -deep * 0.44),
    ]), dark);
    this.wheel(-at, wheel, deep * 0.44, dark, trim, pale);
    this.wheel(at, wheel, deep * 0.44, dark, trim, pale);
    this.add(block(long, 0.1, deep, 0.04), body, 0, floor + 0.05, 0);
    this.add(merge([
      block(long, 0.09, 0.05, 0.02).translate(0, floor + 0.13, deep / 2 - 0.025),
      block(long, 0.09, 0.05, 0.02).translate(0, floor + 0.13, -deep / 2 + 0.025),
    ]), trim);
  },

  /**
   * The letter, as a shallow solid thing on the panel. Every letter is the
   * same size and hangs from the same top line, as it is written: a letter
   * with a tail (झ, ह) has its tail under the line the others stand on, and
   * the panel has room for it.
   */
  async letter(ink, face) {
    const { unitsPerEm, glyphs } = await loadOutlines();
    const glyph = glyphs[this.data.char];
    if (!glyph) { console.warn(`[lettertrain] no outline for "${this.data.char}"`); return; }
    // How big it is written: a letter is 0.56 m from its top line to the line it stands on.
    const em = 0.9;
    const geometry = new THREE.ExtrudeGeometry(shapesFor(glyph, unitsPerEm), {
      depth: 0.03 / em, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 10,
    });
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    geometry.translate(-(box.min.x + box.max.x) / 2, 0, 0);
    /*
     * Every letter hangs from one top line, and has clear panel all round it.
     * A letter that is wider than the others (झ), or has a tail under the
     * line the others stand on (झ, ह), is written a little smaller, until it
     * fits between the top line and the margin at the foot of the panel: it
     * is never pushed up against the top of the panel to make room for its
     * tail.
     */
    const margin = { side: 0.1, top: 0.09, foot: 0.07 };
    const foot = face.middle - face.tall / 2, head = face.middle + face.tall / 2;
    const topLine = head - margin.top;
    const fit = Math.min(1, (face.wide - 2 * margin.side) / ((box.max.x - box.min.x) * em), (topLine - foot - margin.foot) / ((box.max.y - box.min.y) * em));
    const size = em * fit;
    const mesh = new THREE.Mesh(geometry, ink);
    mesh.scale.setScalar(size);
    // A letter that is its full size stands on the line all full-size letters stand on; a smaller one hangs from the same top line.
    const stands = foot + 0.135;
    const headline = Math.min(box.max.y, 0.622) * size; // a knot over the top line (थ, ध, भ, श) stands a hair over it
    const line = fit < 1 || stands + headline > topLine ? topLine - headline : stands;
    mesh.position.set(0, line, face.z);
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    this.group.add(mesh);
  },

  /**
   * The little puffs of steam by a coach's wheels as it comes to a stop in
   * front of the child. They are left in the air where they came out, on the
   * stage and not on the coach.
   */
  brakes() {
    if (!this.el.object3D.parent) return;
    this.sighs = [];
    const shape = new THREE.SphereGeometry(1, 12, 8);
    for (let k = 0; k < 6; k += 1) {
      const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0, depthWrite: false, emissive: '#ffffff', emissiveIntensity: 0.3 }));
      mesh.visible = false;
      mesh.userData.castShadow = false;
      this.el.object3D.parent.add(mesh);
      this.sighs.push({ mesh, age: 9, vx: 0 });
    }
    this.coachX = null;
    this.rolling = 0;
  },

  sigh(o, size, seconds) {
    const moved = this.coachX === null ? 0 : o.position.x - this.coachX;
    this.coachX = o.position.x;
    const speed = seconds > 0 && Math.abs(moved) < 1.2 ? Math.abs(moved) / seconds : 0;
    // It has been rolling, it is the one in colour, and now it has all but stopped: the brakes sigh, once.
    if (speed > 0.5) this.rolling = 0.4;
    else if (this.rolling > 0 && speed < 0.12 && this.level > 0.6 && o.visible) {
      this.rolling = 0;
      this.sighs.forEach((puff, k) => {
        const end = k % 2 ? 1 : -1, n = Math.floor(k / 2);
        puff.age = -n * 0.09;
        puff.vx = end * (0.2 + n * 0.08);
        puff.mesh.position.set(o.position.x + end * (COACH.long * 0.5 + 0.02) * size, o.position.y + (0.1 + n * 0.02) * size, o.position.z + COACH.deep * 0.5 * size);
      });
    } else this.rolling = Math.max(0, this.rolling - seconds);
    for (const puff of this.sighs) {
      if (!o.visible) puff.age = 9;
      puff.age += seconds;
      const life = puff.age / 1.1;
      puff.mesh.visible = life > 0 && life < 1;
      if (!puff.mesh.visible) continue;
      puff.mesh.position.x += puff.vx * seconds * (1 - life);
      puff.mesh.position.y += seconds * 0.3 * (1 - life * 0.5);
      puff.mesh.scale.setScalar((0.05 + 0.1 * Math.sqrt(life)) * size);
      puff.mesh.material.opacity = 0.9 * (1 - life) * Math.min(1, life * 10);
    }
  },

  engine() {
    const long = ENGINE.long;
    const red = this.paint(this.data.color);
    const deepRed = this.paint(new THREE.Color(this.data.color).multiplyScalar(0.72));
    const gold = this.paint(GOLD, { rough: 0.4 });
    const dark = this.paint(DARK, { rough: 0.7 });
    const blue = this.paint('#2f6fd6');
    const cream = this.paint(CREAM, { rough: 0.6, keep: 0.25 });
    const deep = 0.6, floor = 0.3;
    const front = -long / 2;

    // What it rolls on, its far wheels, the coupling behind, and the guard in front.
    const guard = new THREE.Shape();
    guard.moveTo(0, 0); guard.lineTo(-0.2, 0); guard.lineTo(0, 0.2); guard.closePath();
    const under = [
      block(long * 0.96, 0.09, deep * 0.82, 0.03).translate(0, floor - 0.04, 0),
      block(0.2, 0.05, 0.09, 0.02).translate(long / 2 + 0.07, COACH.floor - 0.04, 0),
      new THREE.ExtrudeGeometry(guard, { depth: deep * 0.8, bevelEnabled: false }).translate(front + 0.03, 0.06, -deep * 0.4),
      disc(0.13, 0.07).translate(front + 0.26, 0.13, -deep * 0.44),
      disc(0.13, 0.07).translate(front + 0.6, 0.13, -deep * 0.44),
      disc(0.22, 0.07).translate(front + 1.2, 0.22, -deep * 0.44),
      // The chimney.
      new THREE.CylinderGeometry(0.065, 0.065, 0.24, 20).translate(front + 0.3, floor + 0.6 + 0.1, 0),
      new THREE.CylinderGeometry(0.13, 0.07, 0.13, 20).translate(front + 0.3, floor + 0.6 + 0.28, 0),
    ];
    this.add(merge(under), dark);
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
    ]), red);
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
    this.add(block(cab.long + 0.16, 0.09, deep + 0.14, 0.04), blue, cabX, floor + cab.tall + 0.035, 0);
    this.add(block(cab.long + 0.04, 0.06, deep + 0.04, 0.025), deepRed, cabX, floor + 0.05, 0);
    // The cab's window, on the side the child sees.
    const pane = new THREE.ExtrudeGeometry(roundedRect(0.34, 0.34, 0.07), { depth: 0.012, bevelEnabled: false, curveSegments: 8 });
    this.add(pane, cream, cabX, floor + cab.tall - 0.3, deep / 2 - 0.002);

    this.driver(cabX, floor + cab.tall - 0.3, deep / 2, { blue, dark });
    this.steam(front + 0.3, floor + 0.6 + 0.4);
  },

  /**
   * The driver, at the cab window (its middle is at `x`, `y`, on the side at
   * `z`): a round face that looks at the child and smiles, a blue cap, and
   * one arm out of the window, which waves when the lesson says so.
   */
  driver(x, y, z, { blue, dark }) {
    const skin = this.paint(SKIN, { rough: 0.7, keep: 0.2 });
    const pink = this.paint('#f08a8a', { rough: 0.8, keep: 0.1 });
    const white = this.paint('#ffffff', { rough: 0.5, keep: 0.3 });
    const r = 0.125;
    const at = (g, dx, dy, dz) => g.translate(x + dx, y + dy, z + dz);
    // The head leans out of the window a little: more than half of it is outside.
    const head = new THREE.SphereGeometry(r, 24, 18).scale(1, 1.02, 0.9);
    this.add(merge([at(head, 0, -0.005, 0.045), at(new THREE.SphereGeometry(0.028, 10, 8), -r * 0.98, -0.01, 0.04), at(new THREE.SphereGeometry(0.028, 10, 8), r * 0.98, -0.01, 0.04)]), skin);
    // Two bright eyes and a wide smile.
    const face = z + 0.045 + r * 0.9;
    const smile = new THREE.TorusGeometry(0.05, 0.011, 6, 16, Math.PI * 0.8).rotateZ(Math.PI * 1.1);
    this.add(merge([
      new THREE.SphereGeometry(0.02, 10, 8).scale(1, 1.25, 0.5).translate(x - 0.045, y + 0.022, face - 0.012),
      new THREE.SphereGeometry(0.02, 10, 8).scale(1, 1.25, 0.5).translate(x + 0.045, y + 0.022, face - 0.012),
      smile.translate(x, y - 0.012, face - 0.016),
    ]), dark);
    this.add(merge([
      new THREE.SphereGeometry(0.007, 6, 5).translate(x - 0.04, y + 0.03, face - 0.001),
      new THREE.SphereGeometry(0.007, 6, 5).translate(x + 0.05, y + 0.03, face - 0.001),
    ]), white);
    this.add(merge([
      new THREE.SphereGeometry(0.024, 8, 6).scale(1, 0.7, 0.4).translate(x - 0.078, y - 0.022, face - 0.03),
      new THREE.SphereGeometry(0.024, 8, 6).scale(1, 0.7, 0.4).translate(x + 0.078, y - 0.022, face - 0.03),
    ]), pink);
    // The cap: a blue crown and a peak over the eyes.
    this.add(merge([
      new THREE.SphereGeometry(r * 1.04, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(1, 1.02, 0.92).translate(x, y - 0.002, z + 0.045),
      new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.016, 18, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.8).translate(x, y + 0.062, z + 0.045 + r * 0.62),
    ]), blue);
    // The arm: a sleeve and a hand, turning about the corner of the window.
    this.arm = new THREE.Group();
    this.arm.position.set(x + 0.13, y - 0.12, z + 0.03);
    this.arm.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.17, 10).translate(0, 0.085, 0), blue));
    this.arm.add(new THREE.Mesh(new THREE.SphereGeometry(0.043, 12, 10).translate(0, 0.19, 0), skin));
    // At rest the hand lies on the sill.
    this.armRest = -1.35;
    this.arm.rotation.z = this.armRest;
    this.group.add(this.arm);
  },

  /**
   * Puffs of steam from the chimney while the engine is moving. They are left
   * behind in the air as it goes on, so they hang on the stage beside the
   * engine and not on it.
   */
  steam(x, y) {
    if (!this.el.object3D.parent) return;
    this.chimney = new THREE.Vector3(x, y, 0);
    this.puffs = [];
    const shape = new THREE.SphereGeometry(1, 14, 10);
    for (let k = 0; k < 6; k += 1) {
      const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0, depthWrite: false, emissive: '#ffffff', emissiveIntensity: 0.25 }));
      mesh.visible = false;
      mesh.userData.castShadow = false;
      this.el.object3D.parent.add(mesh);
      this.puffs.push({ mesh, age: 9 });
    }
    this.sincePuff = 0;
    this.lastX = null;
  },

  tick(_, dt) {
    const o = this.el.object3D;
    // Bright or calm, by the seconds of the lesson.
    let level = 1;
    if (this.windows.length) {
      const t = lessonSeconds(), fade = Math.max(0.01, this.data.fade);
      level = 0;
      for (const [from, to] of this.windows) level = Math.max(level, Math.min(clamp01((t - from) / fade), clamp01((to + fade - t) / fade)));
      level = level * level * (3 - 2 * level);
    }
    if (Math.abs(level - this.level) > 0.002) {
      this.level = level;
      for (const { material, full, calm } of this.paints) material.color.copy(calm).lerp(full, level);
    }

    // The wheels turn by how far along the track it is.
    const size = o.scale.x || 1;
    for (const { turning, r } of this.wheels) turning.rotation.z = -o.position.x / (r * size);

    if (this.puffs) this.puff(o, size, Math.min(0.1, dt / 1000));
    if (this.sighs) this.sigh(o, size, Math.min(0.1, dt / 1000));

    // The driver's arm: up and waving during `waves`, down on the sill otherwise. It goes up and comes down over a third of a second.
    if (this.arm) {
      const t = lessonSeconds();
      let up = 0;
      for (const [from, to] of this.waves) up = Math.max(up, Math.min(clamp01((t - from) / 0.3), clamp01((to - t) / 0.3)));
      up = up * up * (3 - 2 * up);
      this.arm.rotation.z = this.armRest + up * (-this.armRest - 0.25 + Math.sin(t * 9) * 0.38);
    }
  },

  puff(o, size, seconds) {
    const moved = this.lastX === null ? 0 : o.position.x - this.lastX;
    this.lastX = o.position.x;
    // Put somewhere else between two steps: that is not moving, and the steam of the place it left is gone.
    const jumped = Math.abs(moved) > 1.2;
    const speed = seconds > 0 && !jumped ? Math.abs(moved) / seconds : 0;
    this.sincePuff += seconds;
    for (const puff of this.puffs) {
      if (jumped || !o.visible || size < 0.05) puff.age = 9;
      puff.age += seconds;
      const life = puff.age / 1.5;
      puff.mesh.visible = life < 1;
      if (life >= 1) continue;
      puff.mesh.position.y += seconds * 0.55 * (1 - life * 0.6) * size;
      puff.mesh.scale.setScalar((0.07 + 0.15 * Math.sqrt(life)) * size);
      puff.mesh.material.opacity = 0.92 * (1 - life) * Math.min(1, life * 8);
    }
    if (o.visible && speed > 0.25 && this.sincePuff > 0.2) {
      const spare = this.puffs.find((puff) => puff.age / 1.5 >= 1);
      if (spare) {
        this.sincePuff = 0;
        spare.age = 0;
        spare.mesh.position.set(o.position.x + this.chimney.x * size, o.position.y + this.chimney.y * size, o.position.z);
        spare.mesh.material.opacity = 0;
        spare.mesh.visible = true;
      }
    }
  },

  remove() {
    this.el.removeObject3D('mesh');
    for (const puff of [...(this.puffs ?? []), ...(this.sighs ?? [])]) { puff.mesh.removeFromParent(); puff.mesh.material.dispose(); }
    for (const { material } of this.paints) material.dispose();
  },
});

AFRAME.registerComponent('lettertrack', {
  schema: {
    length: { type: 'number', default: 26 },
    top: { type: 'number', default: 0.29 },
    deep: { type: 'number', default: 1.15 },
    wood: { type: 'color', default: '#ecc994' },
    shade: { type: 'color', default: '#d9a968' },
    rail: { type: 'color', default: '#8b6248' },
  },

  init() {
    const { length, top, deep, wood, shade, rail } = this.data;
    const group = new THREE.Group();
    const paint = (color, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
    const lay = (geometry, material, shadow = true) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.receiveShadow = true;
      mesh.castShadow = shadow;
      group.add(mesh);
    };

    // The table: a thick top, and a plain body under it set a little back.
    lay(block(length, 0.07, deep, 0.03).translate(0, top - 0.035, 0), paint(wood));
    lay(new THREE.BoxGeometry(length, top - 0.07, deep - 0.12).translate(0, (top - 0.07) / 2, 0), paint(shade));

    // The sleepers, all one thing to draw, and the two rails on them.
    const sleepers = [];
    const gap = 0.3;
    const count = Math.floor(length / gap);
    for (let k = 0; k < count; k += 1) sleepers.push(new THREE.BoxGeometry(0.1, 0.025, 0.74).translate((k - (count - 1) / 2) * gap, top + 0.0125, 0));
    lay(merge(sleepers), paint(shade, 0.8), false);
    const gauge = COACH.deep * 0.44;
    lay(merge([-1, 1].map((side) => new THREE.BoxGeometry(length, RAIL_TOP - 0.025, 0.045).translate(0, top + 0.025 + (RAIL_TOP - 0.025) / 2, side * gauge))), paint(rail, 0.5), false);

    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});
