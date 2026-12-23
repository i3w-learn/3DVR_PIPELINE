/**
 * An animal that does what the voice is saying about it.
 *
 * "The duck swims in water", said over a duck standing on a tree stump, teaches
 * a child that the words and the world have nothing to do with each other. So
 * a lesson can give a living thing a small part to play: the crow flies in and
 * lands as it is named, the hen gets up off her eggs, the penguin flaps, does
 * not fly, and goes for a swim.
 *
 * The part is written in the lesson (by its tool, tools/build/birds.js) as a
 * score, and this plays it:
 *
 *   moves  the pieces of the model's own animation it uses, by name:
 *            { fly: { clip, from, to, speed }, caw: { clip, from, to, once } }
 *          `from`/`to` are seconds in the clip (the whole clip if left out);
 *          `once` plays it through and holds the last moment; `back` plays it
 *          there and back again, for a wing beat that was only filmed one way;
 *          a move with no length (`from` = `to`) is a pose.
 *   play   when each move begins: [{ t, move, fade }]. `fade` is how many
 *          seconds it takes to melt from the move before (default 0.25).
 *   path   where it is: [{ t, at: [x, y, z], yaw, pitch, roll, size, arc, stop }]
 *          in the land's own metres and degrees. Between two places it goes by
 *          a smooth curve. Left without a `yaw` it looks the way it is going
 *          (`nose` is how many degrees the model's own front is off). `stop`
 *          comes to rest there; `arc` is a hop of that many metres on the way
 *          to the next place.
 *   bank   how far it leans into a turn (0: not at all). A flier or a swimmer.
 *   climb  true: its nose goes up and down with the way it is going.
 *   bob    { high, every }  metres it rides up and down, and seconds for one.
 *   calls  the second at which it makes its own noise (the lesson object's
 *          `sound`), once each time it is shown. After the voice has finished:
 *          an animal does not talk over the sentence about it.
 *   tint   [red, green, blue]: how much of its own colours it is drawn with (1 is
 *          as it is): a young one, paler than its mother, from the one model.
 *          Or { name: [red, green, blue] }: only the materials of those names
 *          (a black cat made ginger, its eyes left as they are).
 *   bend   { bone: [pitch, yaw, roll, size] }: degrees a bone of the model is
 *          turned further than its clip turns it, about its own joint and in
 *          the animal's own directions (as `pitch`, `yaw` and `roll` on the
 *          path are): a cat filmed washing a paw with its head down, made to
 *          lift its head and look at us. `size` (left out: 1) draws what
 *          hangs from the bone that much bigger: a kitten's big head.
 *   sway   { bone: [pitch, yaw, roll, every, lead] }: the bone swings that
 *          many degrees to either side of where its clip (and `bend`) leave
 *          it, there and back once every `every` seconds (`lead`: how many
 *          seconds into a swing it begins). A tail that swishes and ears that
 *          flick on a model that was given no movement of its own.
 *   nod    { bone: [pitch, yaw, roll, from, to] }: the bone is turned that
 *          many degrees further, little by little between seconds `from` and
 *          `to` of the step, and stays so: a mother who lowers her head to
 *          her young one when it has come to her. Or a list of such turns,
 *          one after another, each added to those before it.
 *   wash   { color, amount }: it is drawn part of the way to a plain colour
 *          (`amount` 0 to 1), as a thing is on a page when it is not the one
 *          being talked about: a bird named earlier, still in the tree, pale
 *          against the page behind it.
 *   plumage  a rim of light round it, a gloss on it, or a parakeet's green
 *          coat: see plumage.js. A very large bird, close to the child.
 *   loop   [from, to]: after second `to` it goes back to second `from`, for a
 *          step that is held longer than the part lasts.
 *   hide   names of pieces of the model that are not part of the thing and
 *          are not drawn: the patch of ground a spinning top was modelled on.
 *   exact  true: it never goes past a place it is given (see below).
 *
 * More, for an animal that must move smoothly from step to step. A part that
 * names none of these is played as it always was:
 *
 *   clock   'lesson': the part is played by the seconds of the whole lesson,
 *           not of the step, so it does not begin again when a step does. For
 *           a thing shown through several steps that only goes round and
 *           round (it needs a `loop`): a deer standing and looking about, a
 *           butterfly on its ring.
 *   stride  on a move: how many metres of ground one turn of its clip covers.
 *           The clip is then turned by how far the animal has gone along its
 *           path, not by the clock: its feet keep pace with the ground at any
 *           speed, slow down as it slows, and stand still when it stands.
 *   walked  how many metres it had gone already when its step began: the next
 *           step's animal begins its stride where the last one left off.
 *   lead    on a move: how many seconds of it had gone by already when it
 *           begins. A clip that plays round and round by the clock begins that
 *           far in, so a hare standing through two steps does not start his
 *           breath again at the change.
 *   squash  at a place on the path: how tall it is drawn there (1: as it is;
 *           0.85: squashed), growing as much wider as it gets shorter.
 *   stretch how much taller than that it is drawn at the top of a hop (`arc`):
 *           with `squash` at both ends of the hop, it gathers, stretches out
 *           in the air and lands softly.
 *
 * ## A place it passes through, and going past it
 *
 * At a place that is not a `stop` it keeps moving, and how fast it is moving
 * there is taken from the stretch before and the stretch after, the shorter
 * of the two counting for more. That is what makes a flight round a bend
 * smooth. It also means a quick change just before a long steady stretch
 * arrives still changing fast, carries on past the place it was given, and
 * comes back: a mouse turned nose-up in half a second, to climb for two,
 * went on turning for another 45 degrees, onto its back. The same happens to
 * where it is: told to wait at a place and then leave, it drifts off the
 * place while it waits.
 *
 * `exact: true` stops that for the whole part: between two places, nothing
 * about it (where it is, how it is turned, its size) goes outside what the
 * two places say. A number that is the same at two places running stays so
 * between them. Without `exact` a part is played as it always has been:
 * many parts were set by eye on the looser curve, so it is not the rule for
 * all. The other cure is to make each such place a `stop`.
 *
 * ## The same on every headset, and still when paused
 *
 * Where the animal is, is a plain sum of how many seconds into the step the
 * class is (lesson-seconds.js). So thirty headsets show the same crow land at
 * the same moment, the teacher's Pause stops it in the air, and Resume lets it
 * go on. It also means that a step opened while paused shows second 0, so
 * every part must be a good picture from its first moment: the crow is
 * already coming in over the water, not waiting out of sight.
 */

import { lessonSeconds, stepSeconds } from '../builders/lesson-seconds.js';
import { plumage } from './plumage.js';

const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/** The channels a place on the path may name, and what each is when no place names it. */
const REST = { pitch: 0, roll: 0, size: 1 };

/** The same angle as `to`, written the way round that is nearest to `from`. Radians. */
const nearest = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * One number that goes smoothly through given values at given times. Each
 * piece is a curve that leaves one value at the slope it arrived with, so
 * there is no corner at a place it passes through; at a `stop` the slope is
 * nothing, and it settles.
 */
function channel(times, values, stops, loopAt, exact = false) {
  const n = times.length;
  const slope = new Float64Array(n);
  /** The plain slope of the piece from place `i` to the next. */
  const straight = (i) => (values[i + 1] - values[i]) / (times[i + 1] - times[i]);
  for (let i = 0; i < n; i += 1) {
    if (stops[i] || i === 0 || i === n - 1) continue;
    // The slope a place has between its neighbours, each side weighed by how short it is:
    // a quick hop next to a long glide must not throw the glide off its line.
    const a = times[i] - times[i - 1], b = times[i + 1] - times[i];
    slope[i] = (((values[i] - values[i - 1]) / a) * b + ((values[i + 1] - values[i]) / b) * a) / (a + b);
    if (exact) slope[i] = within(slope[i], straight(i - 1), straight(i));
  }
  if (n > 1) {
    if (!stops[0]) slope[0] = (values[1] - values[0]) / (times[1] - times[0]);
    if (!stops[n - 1]) slope[n - 1] = (values[n - 1] - values[n - 2]) / (times[n - 1] - times[n - 2]);
  }
  // Where a loop closes, it leaves at the slope it came round with.
  if (loopAt >= 0 && !stops[n - 1]) {
    // The last piece runs on into the first of the loop: for `exact` the place where they meet is held to both.
    if (exact) slope[loopAt] = within(slope[loopAt], straight(n - 2), straight(loopAt));
    slope[n - 1] = slope[loopAt];
  }
  return { values, slope };
}

/**
 * A slope that cannot carry the curve past the places on either side of it
 * (`exact`). `came` and `goes` are the plain slopes of the two pieces that
 * meet there. Where the number turns back, or stays as it is on one side, it
 * is at rest; otherwise it is no steeper than three times the gentler piece,
 * which is as steep as a curve of this kind can be and still not go past.
 */
function within(slope, came, goes) {
  if (came * goes <= 0) return 0;
  const most = 3 * Math.min(Math.abs(came), Math.abs(goes));
  return Math.abs(slope) > most ? Math.sign(slope) * most : slope;
}

/** Which piece of the path second `t` is in, and how far through it. */
function piece(times, t) {
  const last = times.length - 1;
  if (last < 1 || t <= times[0]) return [0, 0, 0];
  if (t >= times[last]) return [last - 1, 1, times[last] - times[last - 1]];
  let i = 0;
  while (t >= times[i + 1]) i += 1;
  const long = times[i + 1] - times[i];
  return [i, (t - times[i]) / long, long];
}

/** A channel's value in piece `i`, `u` of the way through it, the piece being `long` seconds. */
function valueAt({ values, slope }, i, u, long) {
  if (!long) return values[i];
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * values[i] + (u3 - 2 * u2 + u) * long * slope[i]
    + (3 * u2 - 2 * u3) * values[i + 1] + (u3 - u2) * long * slope[i + 1];
}

/** How fast it is changing there, per second. */
function speedAt({ values, slope }, i, u, long) {
  if (!long) return 0;
  const u2 = u * u;
  return ((6 * u2 - 6 * u) * (values[i] - values[i + 1])) / long + (3 * u2 - 4 * u + 1) * slope[i] + (3 * u2 - 2 * u) * slope[i + 1];
}

/**
 * The path as numbers: a channel each for where it is and how it is turned.
 * Exported for what follows an animal about (the rings a duck leaves).
 */
export function readPath(score) {
  const path = score.path;
  const times = path.map((p) => p.t);
  const stops = path.map((p) => Boolean(p.stop));
  const loopAt = score.loop ? times.findIndex((t) => Math.abs(t - score.loop[0]) < 1e-6) : -1;
  const track = (values, still = stops) => channel(times, values, still, loopAt, Boolean(score.exact));
  const out = { times, arcs: path.map((p) => p.arc ?? 0), loop: score.loop ?? null };
  ['x', 'y', 'z'].forEach((axis, k) => { out[axis] = track(path.map((p) => p.at[k])); });

  // Which way it looks at each place: as told, or the way it is going there.
  const nose = (score.nose ?? 0) * DEG;
  const yaw = [];
  path.forEach((p, i) => {
    let a;
    if (p.yaw !== undefined) a = p.yaw * DEG;
    else {
      let dx = out.x.slope[i], dz = out.z.slope[i];
      if (Math.hypot(dx, dz) < 1e-4) {
        // At rest there: the way it came, or the way it will go.
        const [from, to] = i > 0 ? [path[i - 1], p] : [p, path[i + 1] ?? p];
        dx = to.at[0] - from.at[0]; dz = to.at[2] - from.at[2];
      }
      a = Math.hypot(dx, dz) < 1e-4 ? (yaw[i - 1] ?? 0) : Math.atan2(dx, dz) + nose;
    }
    yaw.push(i ? nearest(yaw[i - 1], a) : a);
  });
  // Round a loop the last look and the first may be a full turn apart; that is one look, and the slope is the same.
  out.yaw = track(yaw);
  for (const [name, rest] of Object.entries(REST)) {
    const scale = name === 'size' ? 1 : DEG;
    let held = rest;
    out[name] = track(path.map((p) => { held = p[name] ?? (name === 'size' ? held : rest); return held * scale; }));
  }
  // Squashed and stretched: only for a path that asks. At a place that does not say, it is as it is.
  if (path.some((p) => p.squash !== undefined)) out.squash = track(path.map((p) => p.squash ?? 1));
  return out;
}

/**
 * How far along the ground the path has gone by each moment of it, sixty times
 * a second: for a move with a `stride`, and for whatever else must keep pace
 * with the animal's feet. A hop's height is not ground covered. `pivot` counts
 * a turn on the spot as walking too: that many metres for each radian turned
 * (the distance from the middle of the animal to its feet), so that one
 * turning where it stands steps round and does not swivel.
 */
export function readWalk(read, pivot = 0) {
  const from = read.times[0], to = read.times[read.times.length - 1];
  const n = Math.max(1, Math.ceil((to - from) * 60));
  const far = new Float64Array(n + 1);
  let px = 0, pz = 0, pyaw = 0;
  for (let k = 0; k <= n; k += 1) {
    const [i, u, long] = piece(read.times, from + ((to - from) * k) / n);
    const x = valueAt(read.x, i, u, long), z = valueAt(read.z, i, u, long), yaw = valueAt(read.yaw, i, u, long);
    if (k) far[k] = far[k - 1] + Math.hypot(x - px, z - pz) + Math.abs(yaw - pyaw) * pivot;
    px = x; pz = z; pyaw = yaw;
  }
  return { from, to, far, loop: read.loop };
}

/** Metres gone by second `t` of the path. */
function farAt({ from, to, far }, t) {
  const last = far.length - 1;
  if (t <= from || to <= from) return 0;
  if (t >= to) return far[last];
  const k = ((t - from) / (to - from)) * last, i = Math.floor(k);
  return far[i] + (far[i + 1] - far[i]) * (k - i);
}

/** Metres gone by second `step` of the step: round a loop it goes on adding up, lap after lap. */
export function walkedAt(walk, step) {
  const { loop } = walk;
  if (!loop || step <= loop[1]) return farAt(walk, Math.max(0, step));
  const long = loop[1] - loop[0], lap = farAt(walk, loop[1]) - farAt(walk, loop[0]);
  const laps = Math.floor((step - loop[0]) / long);
  return farAt(walk, loop[0] + ((step - loop[0]) % long)) + laps * lap;
}

/** Second `t` of the step as a second of the part: past the end of its loop it is back in the loop. */
export function partSecond(loop, t) {
  if (!loop || t <= loop[1]) return Math.max(0, t);
  return loop[0] + ((t - loop[0]) % (loop[1] - loop[0]));
}

/** Where the path is at second `t` of the part, written into `out` ({x, y, z}). */
export function placeAt(read, t, out) {
  const [i, u, long] = piece(read.times, t);
  out.x = valueAt(read.x, i, u, long);
  out.y = valueAt(read.y, i, u, long) + read.arcs[i] * 4 * u * (1 - u);
  out.z = valueAt(read.z, i, u, long);
  return out;
}

AFRAME.registerComponent('perform', {
  /** The score, as text: A-Frame would otherwise try to read its braces as a style. */
  schema: { type: 'string', default: '' },

  init() {
    this.score = JSON.parse(this.data);
    this.read = readPath(this.score);
    this.euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this.euler2 = new THREE.Euler(0, 0, 0, 'YXZ');
    this.whole = this.el.object3D.scale.clone();
    this.actions = null;
    /** For a move with a `stride`: how far the path goes (made when such a move is bound), and how far it has gone now. */
    this.walk = null;
    this.far = 0;
    /** Whether it has called yet since its step began. */
    this.called = false;

    this.bind = this.bind.bind(this);
    this.el.addEventListener('model-loaded', this.bind);
    if (this.el.getObject3D('mesh')) this.bind();
  },

  /** Make each named move ready: its own copy of the clip, so one clip can be in two moves at once while they melt together. */
  bind() {
    const model = this.el.getObject3D('mesh');
    if (!model) return;
    // Bones carry a wing far outside the box the model was measured in, and a
    // wing that vanishes at the edge of the view is worse than one drawn for nothing.
    model.traverse((o) => { if (o.isSkinnedMesh) o.frustumCulled = false; });

    const { moves = {}, tint } = this.score;
    for (const name of this.score.hide ?? []) { const part = model.getObjectByName(name); if (part) part.visible = false; }
    if (tint && !this.tinted) {
      this.tinted = true;
      // One colour for the whole animal, or one for each of its materials by name (a material not named is left as it is).
      const colour = (rgb) => rgb && new THREE.Color().setRGB(...rgb, THREE.LinearSRGBColorSpace);
      const whole = Array.isArray(tint) ? colour(tint) : null;
      model.traverse((o) => {
        if (!o.isMesh) return;
        const by = whole ?? colour(tint[o.material.name]);
        if (!by) return;
        o.material = o.material.clone();
        o.material.color?.multiply(by);
      });
    }
    const { wash } = this.score;
    if (wash && !this.washed) {
      // Less of its own colour, and the page's colour added in its place, whatever light falls on it.
      this.washed = true;
      const amount = Math.min(1, Math.max(0, wash.amount ?? 0.4));
      const page = new THREE.Color(wash.color ?? '#ffffff').multiplyScalar(amount);
      const pale = (material) => {
        const one = material.clone();
        one.color?.multiplyScalar(1 - amount);
        if (one.emissive) { one.emissive.copy(page); one.emissiveMap = null; one.emissiveIntensity = 1; }
        return one;
      };
      model.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(pale) : pale(o.material); });
    }
    const deep = (o) => { let n = 0; for (let p = o.parent; p; p = p.parent) n += 1; return n; };
    const { bend = {}, sway = {}, nod = {} } = this.score;
    const rad = (by) => by.slice(0, 3).map((d) => (d * Math.PI) / 180);
    if (this.bentOn !== model) this.bent = [...new Set([...Object.keys(bend), ...Object.keys(sway), ...Object.keys(nod)])].flatMap((name) => {
      // The loader takes the dots and brackets out of a bone's name ("head.x" is kept as "headx"): either way of writing it finds it.
      const bone = model.getObjectByName(name) ?? model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name));
      if (!bone) { console.warn(`[perform] ${this.el.id}: the model has no bone called "${name}"`); return []; }
      const by = bend[name] ?? [0, 0, 0];
      const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rad(by), 'YXZ'));
      return [{
        bone, turn, size: by[3] ?? 1, deep: deep(bone),
        clip: bone.quaternion.clone(), left: new THREE.Quaternion(NaN, 0, 0, 1),
        grown: bone.scale.clone(), big: new THREE.Vector3(NaN, 0, 0),
        // A bone that swings or nods is turned afresh each moment: `still` is where `bend` alone leaves it.
        ...(sway[name] || nod[name] ? { still: turn.clone() } : {}),
        ...(sway[name] ? { sway: { by: rad(sway[name]), every: sway[name][3] ?? 2, lead: sway[name][4] ?? 0 } } : {}),
        ...(nod[name] ? { nod: (Array.isArray(nod[name][0]) ? nod[name] : [nod[name]]).map((one) => ({ by: rad(one), from: one[3] ?? 0, to: one[4] ?? 1 })) } : {}),
      }];
    }).sort((a, b) => a.deep - b.deep);
    this.bentOn = model;
    this.hung = new THREE.Quaternion();
    const names = Object.keys(moves);
    if (!names.length) return;
    this.mixer = new THREE.AnimationMixer(model);
    this.actions = {};
    for (const name of names) {
      const move = moves[name];
      const clip = (model.animations ?? []).find((c) => c.name === move.clip);
      if (!clip) { console.warn(`[perform] ${this.el.id}: the model has no movement called "${move.clip}"`); continue; }
      const action = this.mixer.clipAction(clip.clone());
      action.play();
      action.setEffectiveWeight(0);
      this.actions[name] = { action, from: move.from ?? 0, to: move.to ?? clip.duration, speed: move.speed ?? 1, once: Boolean(move.once), back: Boolean(move.back), stride: move.stride ?? 0, lead: move.lead ?? 0 };
      // A move that keeps pace with the ground needs to know how far the path has gone.
      if (move.stride && !this.walk) this.walk = readWalk(this.read);
    }
  },

  /** Its own noise, at its own second. Somebody who joins the step late has missed it: it is not made then, out of time. */
  call(step) {
    const late = step - this.score.calls;
    if (late < 0) { this.called = false; return; }
    if (this.called) return;
    this.called = true;
    if (late < 0.4) this.el.emit('performer-calls', { id: this.el.id });
  },

  /** Put a move's action at the moment it would be at, having begun `since` seconds ago. */
  pose(name, since, weight) {
    const move = this.actions[name];
    if (!move) return;
    const long = move.to - move.from;
    let at;
    if (move.stride && long > 0) {
      // By the ground: so much of the clip for so many metres, whatever the clock says.
      at = (((this.far / move.stride) % 1) + 1) % 1 * long;
    } else {
      const gone = (Math.max(0, since) + move.lead) * move.speed;
      at = long <= 0 ? 0 : move.once ? Math.min(gone, long) : move.back ? long - Math.abs((gone % (long * 2)) - long) : gone % long;
    }
    move.action.time = move.from + at;
    move.action.enabled = weight > 0;
    move.action.setEffectiveWeight(weight);
  },

  tick() {
    const o = this.el.object3D;
    if (!o.visible) return;
    const { score, read } = this;
    // Put on once the model is here and everything else has dressed it (flex.js copies the material it finds).
    if (score.plumage && !this.plumed && this.el.getObject3D('mesh')) {
      this.plumed = true;
      this.el.getObject3D('mesh').traverse((m) => { if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map((one) => plumage(one, score.plumage)) : plumage(m.material, score.plumage); });
    }
    const step = score.clock === 'lesson' ? lessonSeconds() : stepSeconds();
    const t = partSecond(score.loop, step);

    if (score.calls !== undefined) this.call(step);

    // Where it is, and how it is turned.
    placeAt(read, t, o.position);
    const [i, u, long] = piece(read.times, t);
    const yaw = valueAt(read.yaw, i, u, long);
    let pitch = valueAt(read.pitch, i, u, long);
    let roll = valueAt(read.roll, i, u, long);
    if (score.climb || score.bank) {
      const vx = speedAt(read.x, i, u, long), vy = speedAt(read.y, i, u, long), vz = speedAt(read.z, i, u, long);
      const level = Math.hypot(vx, vz);
      if (score.climb) pitch -= Math.atan2(vy, level + 0.25) * (score.climb === true ? 1 : score.climb);
      // Leaning into the turn: the faster it goes and the tighter it turns, the more.
      if (score.bank) roll -= Math.max(-1, Math.min(1, speedAt(read.yaw, i, u, long) * level * 0.16)) * score.bank;
    }
    if (score.bob) o.position.y += score.bob.high * Math.sin((step * Math.PI * 2) / score.bob.every);
    o.rotation.copy(this.euler.set(pitch, yaw, roll, 'YXZ'));
    const size = Math.max(0.0001, valueAt(read.size, i, u, long));
    o.scale.copy(this.whole).multiplyScalar(size);
    if (read.squash) {
      const tall = Math.max(0.2, valueAt(read.squash, i, u, long) + (read.arcs[i] ? (score.stretch ?? 0) * 4 * u * (1 - u) : 0)), wide = 1 / Math.sqrt(tall);
      o.scale.set(o.scale.x * wide, o.scale.y * tall, o.scale.z * wide);
    }

    // What its own body is doing.
    this.second = t;
    if (!this.actions) { this.bend(); return; }
    if (this.walk) this.far = (score.walked ?? 0) + walkedAt(this.walk, step);
    const { play } = score;
    let now = 0;
    while (now + 1 < play.length && play[now + 1].t <= t) now += 1;
    const turn = play[now], before = play[now - 1];
    const melt = before && before.move !== turn.move ? smooth((t - turn.t) / (turn.fade ?? 0.25)) : 1;
    for (const name of Object.keys(this.actions)) if (name !== turn.move && (melt >= 1 || name !== before.move)) this.pose(name, 0, 0);
    if (melt < 1) this.pose(before.move, t - before.t, 1 - melt);
    this.pose(turn.move, t - turn.t, melt);
    this.mixer.update(0);
    this.bend();
  },

  /**
   * Turn each bent bone on from where its clip has put it, the bones nearest the body first.
   * The clip only writes to a bone when its pose changes, so a bone found as it was left is
   * not turned twice. The turn is in the animal's directions and the bone hangs from bones
   * that are turned themselves, so it is carried into the bone's own.
   */
  bend() {
    for (const b of this.bent ?? []) {
      if (b.still) {
        // Swinging, or nodding: where `bend` leaves it, and then so much further at this second.
        const t = this.second ?? 0;
        const swing = b.sway ? Math.sin(((t + b.sway.lead) / b.sway.every) * Math.PI * 2) : 0;
        const by = [0, 1, 2].map((k) => (b.sway?.by[k] ?? 0) * swing);
        for (const one of b.nod ?? []) {
          const down = smooth((t - one.from) / Math.max(0.001, one.to - one.from));
          for (const k of [0, 1, 2]) by[k] += one.by[k] * down;
        }
        b.turn.setFromEuler(this.euler2.set(by[0], by[1], by[2], 'YXZ')).multiply(b.still);
      }
      if (!b.bone.quaternion.equals(b.left)) b.clip.copy(b.bone.quaternion);
      const hung = this.hung.identity();
      for (let p = b.bone.parent; p && p !== this.el.object3D; p = p.parent) hung.premultiply(p.quaternion);
      b.bone.quaternion.copy(hung).invert().multiply(b.turn).multiply(hung).multiply(b.clip);
      b.left.copy(b.bone.quaternion);
      if (b.size === 1) continue;
      if (!b.bone.scale.equals(b.big)) b.grown.copy(b.bone.scale);
      b.bone.scale.copy(b.grown).multiplyScalar(b.size);
      b.big.copy(b.bone.scale);
    }
  },

  remove() {
    this.el.removeEventListener('model-loaded', this.bind);
    this.mixer?.stopAllAction();
  },
});
