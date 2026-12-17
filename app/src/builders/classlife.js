/**
 * The class, its teacher, what she writes on the board, and the morning light.
 *
 * Five sentences, and each is done as it is said:
 *
 *   inside    everybody looks round at the child who has just come in, and
 *             the teacher says namaste
 *   friends   they wave, and the two nearest pat the empty mat between them:
 *             "sit down with us"
 *   didi      she stands by the board, hands together, then shows the board;
 *             the class says namaste to her
 *   board     she walks along it and writes A, B, C, each line of chalk
 *             appearing under her hand as it goes
 *   windows   the light that falls in through them grows until it lies in
 *             bright panes on the floor, with the dust turning in it, and
 *             everybody looks, and the teacher holds out her arm to it
 *
 * Everything is worked out from which step it is and how many seconds into it
 * (lesson-seconds.js): the same on every headset, and still when paused. At
 * second 0 of each step everybody is already in their place. The people are
 * the school's (schoollife.js), moved by people-moves.js.
 */

import { painted } from './habithome.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, namaste, reach, sit, stand, usher, walk, wave } from './people-moves.js';
import { between, strike } from './people-rig.js';
import { during, gazeAt, handOf, putOn, reachTo, smooth } from './roomfolk.js';
import { classPlan } from './rooms-plan.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const a = new THREE.Vector3();
/** Which of the five sentences a step is. */
const ACTS = ['inside', 'friends', 'didi', 'board', 'windows'];
/** Dots of the canvas to a metre of the board. */
const DOTS = 400;

/** The letters as a hand writes them: each a list of strokes, each stroke points across and up from 0 to 1. */
const bow = (x, y, rx, ry, from, to, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const q = from + ((to - from) * i) / n; return [x + Math.cos(q) * rx, y + Math.sin(q) * ry]; });
const LETTERS = [
  [[[0.5, 1], [0, 0]], [[0.5, 1], [1, 0]], [[0.2, 0.36], [0.8, 0.36]]],
  [[[0.08, 1], [0.08, 0]], [[0.08, 1], [0.4, 1], ...bow(0.42, 0.76, 0.4, 0.24, Math.PI / 2, -Math.PI / 2), [0.08, 0.52]], [[0.08, 0.52], [0.45, 0.52], ...bow(0.47, 0.26, 0.47, 0.26, Math.PI / 2, -Math.PI / 2), [0.08, 0]]],
  [bow(0.56, 0.5, 0.52, 0.5, 0.85, Math.PI * 2 - 0.85, 22)],
];

/** Every stroke of the three letters, in metres on the board, with how long the chalk is on it. */
function writingOf({ letters, writing }) {
  const strokes = [];
  letters.at.forEach((x, n) => LETTERS[n].forEach((points) => {
    const line = points.map(([u, v]) => [x + (u - 0.5) * letters.wide, letters.y + v * letters.tall]);
    let long = 0;
    const far = line.map((p, i) => (i ? (long += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])) : 0));
    strokes.push({ letter: n, line, far, long });
  }));
  // The chalk goes at one pace, and takes a moment to get from the end of a stroke to the start of the next.
  const LIFT = 0.16, moving = writing.to - writing.from - LIFT * (strokes.length - 1);
  const all = strokes.reduce((sum, one) => sum + one.long, 0);
  let at = writing.from;
  for (const one of strokes) { one.from = at; one.to = at + (moving * one.long) / all; at = one.to + LIFT; }
  return strokes;
}

/** The place `metres` along a stroke. */
function onStroke({ line, far, long }, metres, out) {
  const s = Math.max(0, Math.min(long, metres));
  let i = 1;
  while (i < far.length - 1 && far[i] < s) i += 1;
  const k = (s - far[i - 1]) / Math.max(1e-6, far[i] - far[i - 1]);
  out[0] = line[i - 1][0] + (line[i][0] - line[i - 1][0]) * k;
  out[1] = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * k;
  return out;
}

const glowPicture = () => painted(32, 32, (c) => {
  const soft = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.4, 'rgba(255,255,255,0.55)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft; c.fillRect(0, 0, 32, 32);
});

AFRAME.registerComponent('classlife', {
  init() {
    this.plan = classPlan();
    const { board } = this.plan;
    const root = new THREE.Group();
    this.root = root;

    /* The face of the board, which is drawn on. */
    const wide = board.right - board.left, high = board.high - board.low;
    this.strokes = writingOf(this.plan);
    this.face = document.createElement('canvas');
    this.face.width = Math.round(wide * DOTS); this.face.height = Math.round(high * DOTS);
    this.slate = new THREE.CanvasTexture(this.face);
    this.slate.colorSpace = THREE.SRGBColorSpace;
    this.slate.anisotropy = 8;
    this.clean = document.createElement('canvas');
    this.clean.width = this.face.width; this.clean.height = this.face.height;
    this.paintClean();
    this.chalked = -1;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshStandardMaterial({ map: this.slate, roughness: 0.85, metalness: 0 }));
    front.position.set((board.left + board.right) / 2, (board.low + board.high) / 2, board.z);
    front.userData.castShadow = false;
    root.add(front);
    this.chalk = new THREE.Mesh(mergeParts([{ geometry: new THREE.CylinderGeometry(0.009, 0.009, 0.06, 8), matrix: place(0, 0, 0, { rx: Math.PI / 2 }), color: '#ffffff' }]), flatMaterial());
    this.chalk.userData.castShadow = false;
    root.add(this.chalk);

    this.light(root);
    this.el.setObject3D('life', root);

    fetchModels(this.el.sceneEl, ['boy', 'girl', 'woman']).then((models) => {
      if (this.left) return;
      const { seats, didi } = this.plan;
      const hair = ['plaits', 'bunches', 'plaits'], ribbon = ['#d9362b', '#e8b830', '#2f8a4f'];
      this.friends = seats.map((seat, i) => ({
        ...seat,
        side: Math.sign(seat.x),
        seed: 1.3 + i * 2.39,
        // Across the gap to one another, and a little towards whoever is watching.
        facing: Math.atan2(-seat.x, 0.35),
        made: person(models, { kind: seat.kind, height: seat.height, tone: i, wear: { hair: hair[i % 3], ribbon: ribbon[i % 3] } }, true),
      }));
      this.didi = person(models, { kind: 'woman', height: didi.height, own: {}, wear: { top: '#e2567c', bottom: '#6a3fa0' }, skin: '#a87048' }, true);
      this.gait = gaitOf(this.didi, { bounce: 0.1 });
      root.add(this.didi.mesh, ...this.friends.map((friend) => friend.made.mesh));
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const figure of [this.didi, ...(this.friends ?? []).map((friend) => friend.made)]) figure?.free();
    this.root.traverse((object) => {
      if (object.isSkinnedMesh || !object.geometry) return;
      object.geometry.dispose();
      if (object.material !== flatMaterial()) object.material.dispose();
    });
    this.slate.dispose();
    this.motes.map.dispose();
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ the board -- */

  /** The board before she writes: green slate with the dust of other days on it, the sun in a corner, the numbers along the foot. */
  paintClean() {
    const c = this.clean.getContext('2d'), w = this.clean.width, h = this.clean.height;
    c.fillStyle = '#274a3f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i += 1) {
      const x = ((i * 0.618) % 1) * w, y = ((i * 0.381) % 1) * h, wipe = c.createLinearGradient(x - 140, y, x + 140, y + 50);
      wipe.addColorStop(0, 'rgba(255,255,255,0)'); wipe.addColorStop(0.5, 'rgba(255,255,255,0.045)'); wipe.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = wipe; c.fillRect(x - 150, y - 24, 300, 60);
    }
    const line = (color, width) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; };
    const sx = w - 150, sy = 112;
    line('#ffd43b', 7); c.beginPath(); c.arc(sx, sy, 44, 0, 7); c.stroke();
    for (let i = 0; i < 10; i += 1) { const q = (i * Math.PI) / 5; c.beginPath(); c.moveTo(sx + Math.cos(q) * 58, sy + Math.sin(q) * 58); c.lineTo(sx + Math.cos(q) * 82, sy + Math.sin(q) * 82); c.stroke(); }
    // A flower under it.
    line('#8ce99a', 6); c.beginPath(); c.moveTo(sx, h - 26); c.lineTo(sx, h - 120); c.stroke(); c.beginPath(); c.ellipse(sx + 30, h - 62, 26, 11, -0.5, 0, 7); c.stroke();
    line('#ffa8c8', 6); for (let i = 0; i < 6; i += 1) { c.beginPath(); c.arc(sx + Math.cos(i * 1.047) * 26, h - 146 + Math.sin(i * 1.047) * 26, 15, 0, 7); c.stroke(); }
    c.fillStyle = '#f4f7f2'; c.font = 'bold 66px "Comic Sans MS", "Chalkboard SE", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    '12345'.split('').forEach((digit, i) => c.fillText(digit, 90 + i * 118, h - 62));
  },

  /** Draw the board as it is when the chalk has got to second `t` of the writing. */
  write(t) {
    // Twenty pictures a second are plenty for a hand writing.
    const at = Math.round(Math.max(0, Math.min(this.plan.writing.to, t)) * 20) / 20;
    if (at === this.chalked) return;
    this.chalked = at;
    const c = this.face.getContext('2d'), { board } = this.plan;
    c.drawImage(this.clean, 0, 0);
    c.lineCap = c.lineJoin = 'round';
    const colours = ['#fff3bf', '#ffc9de', '#c5f0ff'];
    for (const one of this.strokes) {
      if (at <= one.from) break;
      const gone = one.long * Math.min(1, (at - one.from) / (one.to - one.from)), tip = onStroke(one, gone, [0, 0]);
      const path = [...one.line.filter((_, i) => one.far[i] < gone), tip];
      for (const [width, alpha] of [[21, 0.28], [14, 1]]) {
        c.globalAlpha = alpha; c.strokeStyle = colours[one.letter]; c.lineWidth = width;
        c.beginPath();
        path.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo']((x - board.left) * DOTS, (board.high - y) * DOTS));
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    this.slate.needsUpdate = true;
  },

  /* ------------------------------------------------------------ the light -- */

  /**
   * The light that comes in at the windows: thin leaves of it standing one
   * behind the other from each window down to the floor, the bright panes it
   * makes there, and dust turning in it. Three drawing instructions.
   */
  light(root) {
    const { room, windows } = this.plan;
    const L = room.left, floor = room.floor + 0.022;
    /** Where light that comes in at height `y` and depth `z` falls. */
    const lands = (y, z) => [L + (y - floor) * 1.02, z + (y - floor) * 0.16];
    const beam = { p: [], c: [], i: [] }, pane = { p: [], c: [], i: [] };
    const quad = (into, corners, shades) => {
      const n = into.p.length / 3;
      corners.forEach((q, k) => { into.p.push(...q); into.c.push(shades[k], shades[k] * 0.93, shades[k] * 0.74); });
      into.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    const LEAVES = 9;
    for (const [z0, z1] of windows.spans) {
      for (let i = 0; i < LEAVES; i += 1) {
        const z = z0 + 0.06 + ((z1 - z0 - 0.12) * i) / (LEAVES - 1);
        const [xl, zl] = lands(windows.low, z), [xh, zh] = lands(windows.high, z);
        quad(beam, [[L, windows.low, z], [L, windows.high, z], [xh, floor, zh], [xl, floor, zl]], [0.015, 0.015, 0.0045, 0.0045]);
      }
      // The window has four panes, and so has the light on the floor.
      const zm = (z0 + z1) / 2, ym = (windows.low + windows.high) / 2, bar = 0.035;
      for (const [za, zb] of [[z0 + bar, zm - bar], [zm + bar, z1 - bar]]) for (const [ya, yb] of [[windows.low + bar, ym - bar], [ym + bar, windows.high - bar]]) {
        quad(pane, [[ya, za], [ya, zb], [yb, zb], [yb, za]].map(([y, z]) => { const [x, q] = lands(y, z); return [x, floor, q]; }), [0.2, 0.2, 0.15, 0.15]);
      }
    }
    const lit = ({ p, c, i }, order) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      geometry.setIndex(i);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
      mesh.userData.castShadow = false;
      mesh.userData.receiveShadow = false;
      mesh.renderOrder = order;
      root.add(mesh);
      return mesh;
    };
    this.beams = lit(beam, 4);
    this.panes = lit(pane, 2);

    const COUNT = 70;
    this.dust = Array.from({ length: COUNT }, (_, i) => {
      const q = (k) => { const n = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return n - Math.floor(n); };
      const [z0, z1] = windows.spans[i % 2], y = windows.low + q(1) * (windows.high - windows.low), z = z0 + q(2) * (z1 - z0), along = 0.08 + 0.85 * q(3), [x1, z2] = lands(y, z);
      return { x: L + (x1 - L) * along, y: y + (floor - y) * along, z: z + (z2 - z) * along, q: q(4) * 6.28, slow: 0.5 + q(5) };
    });
    const motes = new THREE.BufferGeometry();
    motes.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    this.motes = new THREE.PointsMaterial({ map: glowPicture(), color: '#fff3cf', size: 0.028, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.specks = new THREE.Points(motes, this.motes);
    this.specks.frustumCulled = false;
    this.specks.renderOrder = 5;
    root.add(this.specks);
  },

  /** The light for this moment: there all morning, and much more of it while the windows are spoken of. */
  shine(act, t) {
    const { light } = this.plan;
    const full = act === 'windows' ? smooth((t - light.from) / (light.full - light.from)) : 0;
    const now = 0.28 + 0.72 * full, shimmer = 1 + 0.04 * Math.sin(t * 1.7) * full;
    this.beams.material.color.setScalar(now * shimmer);
    this.panes.material.color.setScalar((0.35 + 0.65 * full) * shimmer);
    this.motes.opacity = 0.25 + 0.75 * full;
    const place = this.specks.geometry.attributes.position;
    this.dust.forEach((speck, i) => place.setXYZ(i, speck.x + 0.06 * Math.sin(t * 0.5 * speck.slow + speck.q), speck.y + 0.05 * Math.sin(t * 0.37 * speck.slow + speck.q * 2), speck.z + 0.06 * Math.cos(t * 0.43 * speck.slow + speck.q)));
    place.needsUpdate = true;
  },

  /* ----------------------------------------------------------- the people -- */

  tick() {
    const act = ACTS[Math.min(ACTS.length, Math.max(1, stepNumber())) - 1], t = stepSeconds();
    this.shine(act, t);
    this.write(act === 'board' ? t : act === 'windows' ? this.plan.writing.to : 0);
    if (!this.didi) return;
    this.teach(act, t);
    this.friends.forEach((friend, i) => this.friend(friend, i, act, t));
  },

  /** The teacher. */
  teach(act, t) {
    const { didi, room, letters } = this.plan;
    const d = this.didi, p = d.pose, { stands, writes } = didi;
    const step = room.floor + 0.112;
    this.chalk.visible = false;

    if (act === 'board') { this.atBoard(t); return; }

    if (act === 'windows') {
      // She turns round from what she has written, and holds out her arm to the light.
      const last = letters.at[2] + 0.5, round = smooth(t / 0.7);
      putOn(d, { x: last + 0.1 * round, z: writes.z + (stands.z - writes.z) * round, facing: writes.facing + (stands.facing + Math.PI * 2 - writes.facing) * round }, step);
      stand(d, p, t, 2.2);
      usher(d, p, during(t, 0.5, 6.6, 0.5), -1);
      gazeAt(d, room.left, 1.7, -4.2, during(t, 0.2, 3.4, 0.4));
      gazeAt(d, 0, 1.1, 0, smooth((t - 3.4) / 0.5));
      strike(d);
      return;
    }

    putOn(d, stands, step);
    stand(d, p, t, 2.2);
    if (act === 'inside') { namaste(d, p, during(t, -1, 4.6, 0.5)); gazeAt(d, 0, 1.1, 0); }
    if (act === 'friends') { usher(d, p, during(t, 2.6, 6.5, 0.5), -1); gazeAt(d, 0, 0.9, -1.2); }
    if (act === 'didi') {
      namaste(d, p, during(t, -1, 2.5, 0.4));
      usher(d, p, during(t, 2.7, 7.6, 0.45), -1);
      gazeAt(d, 0, 1, -1.6);
      gazeAt(d, -0.6, 1.5, room.back, during(t, 3.2, 4.8, 0.4) * 0.8);
    }
    strike(d);
  },

  /** Along the board to where the writing begins, and then the three letters, the chalk at the end of every line as it grows. */
  atBoard(t) {
    const { didi, room, letters, board, writing } = this.plan;
    const d = this.didi, p = d.pose, { stands, writes } = didi;
    const step = room.floor + 0.112, beside = 0.5;
    const start = letters.at[0] + beside, ready = writing.from - 0.25, walked = stands.x - start;

    if (t < ready) {
      const gone = walked * smooth(t / ready * 0.9 + 0.05), turn = smooth(t / 0.35), face = smooth((t - ready + 0.4) / 0.4);
      const left = -Math.PI / 2;
      const facing = stands.facing + (left - stands.facing) * turn + (writes.facing - Math.PI * 2 - left) * face;
      putOn(d, { x: stands.x - gone, z: stands.z + (writes.z - stands.z) * smooth(t / ready), facing }, step);
      walk(d, p, gone, this.gait, t, 2.2);
      const settled = Math.max(1 - turn, face);
      if (settled > 0) between(p, p, stand(d, d.spare[0], t, 2.2), settled);
      // "This is the blackboard": her near hand goes along it.
      reachTo(d, 1, stands.x - gone - 0.3, 1.45, board.z + 0.04, smooth((t - 0.25) / 0.4));
      strike(d);
      return;
    }

    // Which line the chalk is on, or on its way to.
    let n = 0;
    while (n < this.strokes.length - 1 && t >= this.strokes[n + 1].from) n += 1;
    const now = this.strokes[n], next = this.strokes[n + 1];
    const tip = onStroke(now, (now.long * (t - now.from)) / (now.to - now.from), [0, 0]);
    let off = 0;
    if (t > now.to && next) {
      const k = smooth((t - now.to) / (next.from - now.to)), to = onStroke(next, 0, [0, 0]);
      tip[0] += (to[0] - tip[0]) * k; tip[1] += (to[1] - tip[1]) * k; off = Math.sin(k * Math.PI);
    }
    // She moves along with the letters, a little step at a time.
    const at = letters.at, change = (from, to) => smooth((t - from) / Math.max(0.2, to - from));
    const firstOf = (letter) => this.strokes.find((one) => one.letter === letter), lastOf = (letter) => this.strokes.filter((one) => one.letter === letter).at(-1);
    let x = at[0];
    for (const letter of [1, 2]) x += (at[letter] - at[letter - 1]) * change(lastOf(letter - 1).to - 0.2, firstOf(letter).from + 0.25);
    const done = smooth((t - writing.to - 0.1) / 0.6);
    putOn(d, { x: x + beside + 0.1 * done, z: writes.z + (stands.z - writes.z) * done, facing: writes.facing + (stands.facing + Math.PI * 2 - writes.facing) * done }, step);
    stand(d, p, t, 2.2);
    if (done < 1) {
      reachTo(d, 1, tip[0] + 0.02, tip[1] - 0.02, board.z + 0.055 + 0.04 * off, 1 - done);
      gazeAt(d, tip[0], tip[1], board.z, 1 - done);
    }
    if (done > 0) { usher(d, p, done, -1); gazeAt(d, 0, 1, -1, done); }
    strike(d);
    if (done < 0.5) {
      handOf(d, 1, a);
      this.chalk.visible = true;
      this.chalk.position.set((a.x + tip[0]) / 2, (a.y + tip[1]) / 2, board.z + 0.035 + 0.04 * off);
    }
  },

  /** One of the class, sitting on the mat. */
  friend(friend, i, act, t) {
    const { room, yours, letters } = this.plan;
    const { made, side, seed } = friend;
    const p = made.pose, late = (i % 3) * 0.35 + (side > 0 ? 0.2 : 0), near = i % 3 === 2, inner = -side;
    putOn(made, friend, room.floor + 0.014);
    sit(made, p, t, seed);
    const didi = this.didi.mesh.position;

    if (act === 'inside') {
      gazeAt(made, 0, 1.1, 0, during(t, -1, 6.5 + late, 0.6));
      if (i % 3 !== 1) wave(made, p, t + seed, during(t, -1 + late, 4.2 + late), inner);
    }
    if (act === 'friends') {
      gazeAt(made, 0, 1.1, 0, during(t, -1, 8.6, 0.6));
      // "Your friends are sitting on the mats": the far ones wave. "Sit down with them": the near two pat the empty place.
      if (!near) wave(made, p, t + seed, during(t, -1 + late, 5 + late), inner);
      else {
        wave(made, p, t + seed, during(t, -1, 2.3), inner);
        const pats = during(t, 2.6, 8.2, 0.35);
        if (pats > 0) {
          p[3] += 0.12 * pats;
          // With the hand on the child's side: both sit facing the gap, so it is the left one's right and the right one's left.
          reachTo(made, side < 0 ? -1 : 1, yours.x + side * 0.62, room.floor + 0.07 + 0.09 * Math.abs(Math.sin(t * 5 + i)), yours.z + 0.12, pats);
        }
      }
    }
    if (act === 'didi') {
      gazeAt(made, didi.x, 1.4, didi.z);
      namaste(made, p, during(t, 0.6 + late * 0.5, 3.1 + late * 0.5, 0.4));
    }
    if (act === 'board') {
      const done = smooth((t - this.plan.writing.to) / 0.5);
      gazeAt(made, letters.at[1], letters.y + 0.2, room.back);
      // Two of them know what it says.
      if (i === 1 || i === 4) reach(made, p, t + seed, during(t, 5.9 + (i === 4 ? 0.4 : 0), 30, 0.4), inner);
      else if (done < 1 && i % 2 === 0) p[6] += 0.05 * Math.sin(t * 1.1 + seed);
    }
    if (act === 'windows') {
      const looks = during(t, 0.15 + late * 0.4, 5.2 + late, 0.5);
      gazeAt(made, 0, 1.1, 0, 1 - looks);
      if (looks > 0) gazeAt(made, room.left, 1.75, -3.7, looks);
      // From the far side two point at it.
      if (side > 0 && i !== 4) reachTo(made, -1, friend.x - 0.42, 0.92, friend.z - 0.12, during(t, 0.8 + late, 3.8 + late, 0.4));
    }
    strike(made);
  },
});
