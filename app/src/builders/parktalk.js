/**
 * The city park of the picture talk lesson, and everybody in it doing what
 * the voice says on each step ("What do you see? I see a swing. The girl
 * swings high!"):
 *
 *   hello     the two children with the kite turn and wave; the park goes on round them
 *   swing     the girl on the swing swings high, up and back
 *   slide     the boy climbs the ladder, sits at the top, slides down, gets off and jumps for joy
 *   seesaw    the two on the see-saw go up and down
 *   fountain  the middle jet of the fountain climbs high and falls back
 *   icecream  the boy walks to the cart; the lady takes out a cone and hands it to him; he licks it
 *   dog       a lady walks her dog across in front, on its lead (the dog is the lesson's own)
 *   gardener  the gardener lifts her can and waters the flowers
 *   kite      the kite climbs high; the girl tugs its string and the boy points and jumps
 *   bye       everybody waves; the swing and the see-saw go on
 *
 * The flower bed is a `flowerbed`, a stage prop. Everything else is drawn
 * here: the swing, the slide (the `slide` builder's chute runs uphill when it
 * is turned side-on), the see-saw, the fountain and its water, the cart, the cone, the can and its
 * water, the kite and its string, the lead, and the people (schoollife.js),
 * moved by people-moves.js.
 *
 * As in wordfolk.js nothing here remembers anything: each frame is a sum of
 * the step's second, so a paused lesson holds still, a step gone back to
 * starts again, and thirty headsets agree. Between two steps the view blinks
 * (`turned`). Where everything stands is `parkPlan` in park-plan.js.
 */

import { ACTS, parkPlan } from './park-plan.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, gaitOf, hop, ride, stand, walk, wave } from './people-moves.js';
import { between, strike } from './people-rig.js';
import { gazeAt, handOf, reachTo } from './roomfolk.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => smooth(Math.min((t - from) / soft, (to - t) / soft));
const lerp = (a, b, k) => a + (b - a) * k;
/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;

const UP = new THREE.Vector3(0, 1, 0);
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
const dummy = new THREE.Object3D();

const box = (w, h, dd, x, y, z, color, more = {}) => ({ geometry: new THREE.BoxGeometry(w, h, dd), matrix: place(x, y, z, more), color });
const cyl = (r1, r2, h, x, y, z, color, seg = 16, more = {}) => ({ geometry: new THREE.CylinderGeometry(r1, r2, h, seg), matrix: place(x, y, z, more), color });

/** One mesh of merged parts, in the shared flat material. */
function thing(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A picture drawn on a canvas, as a texture. */
function painted(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/* ------------------------------------------------------------ the things -- */

/** The ice-cream cart, its front to +z, its middle on the ground at 0 0 0: a box on two wheels under a striped umbrella. */
function cartParts(cart) {
  const { long, deep } = cart;
  const parts = [];
  // The box, white with a blue band at the foot; two lids on top.
  parts.push(box(long, 0.72, deep, 0, 0.84, 0, '#f4f4ef'));
  parts.push(box(long + 0.02, 0.12, deep + 0.02, 0, 0.54, 0, '#2f6fc0'));
  parts.push(box(long + 0.04, 0.04, deep + 0.04, 0, 1.22, 0, '#2f6fc0'));
  for (const s of [-1, 1]) parts.push(cyl(0.2, 0.2, 0.04, s * 0.33, 1.26, 0, '#dfe6ea', 18));
  // Two wheels, one at each end, and the legs it rests on behind.
  for (const s of [-1, 1]) {
    parts.push({ geometry: new THREE.CylinderGeometry(0.32, 0.32, 0.06, 20), matrix: place(s * (long / 2 + 0.05), 0.32, 0.05, { rz: Math.PI / 2 }), color: '#2b2b2b' });
    parts.push({ geometry: new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), matrix: place(s * (long / 2 + 0.05), 0.32, 0.05, { rz: Math.PI / 2 }), color: '#c7c7c7' });
    parts.push(box(0.05, 0.5, 0.05, s * (long / 2 - 0.1), 0.25, -deep / 2 + 0.06, '#6b6b6b'));
  }
  // The handle to push it by, at the back.
  for (const s of [-1, 1]) parts.push(rod([s * 0.45, 0.95, -deep / 2], [s * 0.45, 1.0, -deep / 2 - 0.45], 0.018, '#8a8a8a', 6));
  parts.push(rod([-0.47, 1.0, -deep / 2 - 0.45], [0.47, 1.0, -deep / 2 - 0.45], 0.022, '#d0402f', 6));
  // The umbrella: a pole, and a canopy of eight wedges, red and white by turns.
  parts.push(rod([0.5, 1.22, -0.2], [0.5, 2.38, -0.2], 0.02, '#9a9a9a', 6));
  for (let i = 0; i < 8; i += 1) {
    parts.push({
      geometry: new THREE.ConeGeometry(1.0, 0.34, 2, 1, true, (i * TAU) / 8, TAU / 8),
      matrix: place(0.5, 2.38, -0.2),
      color: i % 2 ? '#f6f1e6' : '#d63a35',
    });
  }
  return parts;
}

/** The slide, side-on to the child, in the park's own metres. */
function slideParts(slide) {
  const { z, height: H, ladder, top, foot } = slide;
  const frame = '#3f9e5c', chute = '#f0a92b', rail = '#d4402f';
  const parts = [];
  // The platform at the top, on four legs.
  const deck = { from: top - 0.62, to: top };
  for (const x of [deck.from + 0.05, deck.to - 0.05]) for (const s of [-1, 1]) parts.push(box(0.08, H, 0.08, x, H / 2, z + s * 0.36, frame));
  parts.push(box(deck.to - deck.from, 0.07, 0.9, (deck.from + deck.to) / 2, H, z, chute));
  // A rail round the platform's back and sides, to hold.
  for (const s of [-1, 1]) parts.push(rod([deck.from, H + 0.04, z + s * 0.43], [deck.to, H + 0.55, z + s * 0.43], 0.025, rail, 6));
  // The ladder up to it, leaning a little.
  for (const s of [-1, 1]) parts.push(rod([ladder - 0.12, 0, z + s * 0.32], [deck.from, H + 0.5, z + s * 0.32], 0.03, rail, 6));
  for (let i = 1; i <= 6; i += 1) {
    const k = i / 7;
    const x = lerp(ladder - 0.12, deck.from, (k * H) / (H + 0.5));
    parts.push(rod([x, k * H, z - 0.32], [x, k * H, z + 0.32], 0.022, rail, 5));
  }
  // The chute, from the platform's edge down to the ground, placed by its two ends.
  const rise = H - 0.1, run = foot - top;
  const bed = Math.hypot(run, rise), tilt = -Math.atan2(rise, run);
  const mx = (top + foot) / 2, my = (H + 0.1) / 2 - 0.02;
  parts.push(box(bed, 0.05, 0.62, mx, my, z, chute, { rz: tilt }));
  for (const s of [-1, 1]) parts.push(box(bed, 0.2, 0.05, mx, my + 0.1, z + s * 0.33, rail, { rz: tilt }));
  // The run-out at the foot, and its two short legs.
  parts.push(box(0.4, 0.05, 0.62, foot + 0.18, 0.1, z, chute));
  for (const s of [-1, 1]) parts.push(box(0.06, 0.1, 0.06, foot + 0.3, 0.05, z + s * 0.26, frame));
  return parts;
}

/** The picture on the cart's front: an ice-cream cone and the words. */
function cartSign() {
  return painted(512, 256, (g, w, h) => {
    g.fillStyle = '#2f6fc0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.fillRect(10, 10, w - 20, h - 20);
    // A cone with a pink scoop and a white one.
    g.fillStyle = '#e0a458';
    g.beginPath(); g.moveTo(60, 100); g.lineTo(130, 100); g.lineTo(95, 225); g.closePath(); g.fill();
    g.strokeStyle = '#b77b34'; g.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) { g.beginPath(); g.moveTo(64 + i * 18, 100); g.lineTo(100 + i * 6, 210); g.stroke(); }
    g.fillStyle = '#f4f0e6'; g.beginPath(); g.arc(95, 92, 38, Math.PI, 0); g.fill();
    g.fillStyle = '#f28cb4'; g.beginPath(); g.arc(95, 58, 30, 0, TAU); g.fill();
    g.fillStyle = '#d6333b'; g.beginPath(); g.arc(98, 30, 9, 0, TAU); g.fill();
    // The words.
    g.fillStyle = '#d63a35'; g.font = 'bold 64px "Arial Rounded MT Bold", Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ICE', 340, 92);
    g.fillText('CREAM', 340, 168);
  });
}

/** An ice-cream cone, its middle at 0 0 0, its point down: a wafer cone and a pink scoop. */
function coneParts() {
  return [
    { geometry: new THREE.ConeGeometry(0.035, 0.12, 12), matrix: place(0, -0.04, 0, { rx: Math.PI }), color: '#d79a52' },
    { geometry: new THREE.SphereGeometry(0.04, 12, 9), matrix: place(0, 0.035, 0), color: '#f28cb4' },
    { geometry: new THREE.SphereGeometry(0.008, 6, 5), matrix: place(0.005, 0.077, 0), color: '#d6333b' },
  ];
}

/** A green watering can, its handle at 0 0 0 and its spout along +x. */
function canParts() {
  return [
    cyl(0.1, 0.11, 0.22, 0, -0.14, 0, '#3f9a4a', 18),
    cyl(0.1, 0.1, 0.02, 0, -0.025, 0, '#2f7a38', 18),
    rod([0.08, -0.2, 0], [0.34, -0.02, 0], 0.016, '#3f9a4a', 8),
    cyl(0.035, 0.02, 0.05, 0.35, -0.01, 0, '#2f7a38', 10, { rz: -0.9 }),
    { geometry: new THREE.TorusGeometry(0.08, 0.012, 6, 14, Math.PI), matrix: place(-0.02, -0.03, 0), color: '#2f7a38' },
  ];
}

/** The kite, its middle at 0 0 0, flat in its own xy: a diamond in two colours, with a cross of sticks. */
function kiteParts(size) {
  const w = size * 0.42, up = size * 0.38, down = size * 0.62;
  const half = (x0, color) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, up, 0, x0, 0, 0, 0, -down, 0], 3));
    g.computeVertexNormals();
    return { geometry: g, matrix: new THREE.Matrix4(), color };
  };
  return [
    half(-w, '#e0312b'),
    half(w, '#f6c623'),
    rod([0, up, 0.005], [0, -down, 0.005], 0.008, '#6b4a2a', 4),
    rod([-w, 0, 0.005], [w, 0, 0.005], 0.008, '#6b4a2a', 4),
  ];
}

/* ----------------------------------------------------------- the builder -- */

AFRAME.registerComponent('parktalk', {
  schema: {
    /** What happens on each step, in step order. */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = parkPlan();
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;
    this.undo = new THREE.Matrix4();
    const plan = this.plan;
    const root = new THREE.Group();
    this.root = root;

    // The swing: a frame that stays, and a seat that goes. Its beam runs away from the child.
    const { swing } = plan;
    const yard = new THREE.Group();
    yard.position.set(swing.x, 0, swing.z);
    yard.rotation.y = -Math.PI / 2;
    const pipe = (from, to, color = '#2f7d8f') => rod(from, to, 0.04, color, 8);
    const frame = [pipe([-1.0, swing.high, 0], [1.0, swing.high, 0], '#f2c230')];
    for (const s of [-1, 1]) for (const w of [-1, 1]) frame.push(pipe([s * 0.95, swing.high, 0], [s * 1.08, 0, w * 0.85]));
    yard.add(thing(frame));
    this.seat = new THREE.Group();
    this.seat.position.y = swing.high;
    const hung = [box(swing.wide * 2 + 0.12, 0.035, 0.22, 0, -swing.rope, 0, '#c8323f')];
    for (const s of [-1, 1]) hung.push(rod([s * swing.wide, 0, 0], [s * swing.wide, -swing.rope, 0], 0.012, '#4a4a4a', 5));
    this.seat.add(thing(hung));
    yard.add(this.seat);
    root.add(yard);

    // The slide, side-on: ladder on the left, platform, chute down to the right with a rail each side.
    root.add(thing(slideParts(plan.slide)));

    // The see-saw: the trestle that stays, and the plank that rocks, with a seat and a handle at each end.
    const { seesaw: S } = plan;
    const trestle = [];
    for (const s of [-1, 1]) trestle.push(box(0.1, S.pivot, 0.1, S.x, S.pivot / 2, S.z + s * 0.2, '#8e4fa8'));
    trestle.push(box(0.14, 0.12, 0.5, S.x, S.pivot, S.z, '#8e4fa8'));
    root.add(thing(trestle));
    this.plank = new THREE.Group();
    this.plank.position.set(S.x, S.pivot + 0.09, S.z);
    const plankParts = [box(S.length, 0.07, 0.28, 0, 0, 0, '#f0a92b')];
    for (const s of [-1, 1]) {
      plankParts.push(box(0.32, 0.05, 0.3, s * (S.length / 2 - 0.25), 0.06, 0, '#2f6fb0'));
      plankParts.push(box(0.05, 0.24, 0.05, s * (S.length / 2 - 0.62), 0.15, 0, '#8e4fa8'));
      plankParts.push(box(0.05, 0.05, 0.3, s * (S.length / 2 - 0.62), 0.27, 0, '#8e4fa8'));
    }
    this.plank.add(thing(plankParts));
    root.add(this.plank);

    // The fountain: a round stone basin with water in it, a pillar and a bowl in the middle.
    const { fountain: F } = plan;
    const stone = '#d3c9b6';
    root.add(thing([
      { geometry: new THREE.CylinderGeometry(F.r, F.r + 0.05, 0.42, 44, 1, true), matrix: place(F.x, 0.21, F.z), color: stone },
      { geometry: new THREE.TorusGeometry(F.r - 0.07, 0.11, 6, 44), matrix: place(F.x, 0.43, F.z, { rx: Math.PI / 2 }), color: '#e2dacb' },
      cyl(0.16, 0.22, 0.95, F.x, 0.47, F.z, stone, 14),
      cyl(0.58, 0.3, 0.14, F.x, 0.98, F.z, '#e2dacb', 28),
      cyl(0.12, 0.12, 0.16, F.x, 1.1, F.z, stone, 10),
    ]));
    const water = new THREE.Mesh(new THREE.CircleGeometry(F.r - 0.12, 44), new THREE.MeshStandardMaterial({ color: '#5fa9cf', roughness: 0.08, metalness: 0.25 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(F.x, 0.33, F.z);
    water.userData.castShadow = false;
    const bowlWater = new THREE.Mesh(new THREE.CircleGeometry(0.52, 28), water.material);
    bowlWater.rotation.x = -Math.PI / 2;
    bowlWater.position.set(F.x, 1.055, F.z);
    bowlWater.userData.castShadow = false;
    root.add(water, bowlWater);
    this.jets = { middle: 44, ring: 8, each: 12 };
    const dropMaterial = new THREE.MeshStandardMaterial({ color: '#d8eef9', roughness: 0.1, transparent: true, opacity: 0.85, depthWrite: false });
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 6, 4), dropMaterial, this.jets.middle + this.jets.ring * this.jets.each);
    this.drops.frustumCulled = false;
    this.drops.userData.castShadow = false;
    root.add(this.drops);

    // The ice-cream cart, and its picture on the front.
    const { cart } = plan;
    const cartMesh = thing(cartParts(cart));
    cartMesh.position.set(cart.x, 0, cart.z);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(cart.long - 0.16, 0.56), new THREE.MeshStandardMaterial({ map: cartSign(), roughness: 0.6 }));
    sign.position.set(cart.x, 0.88, cart.z + cart.deep / 2 + 0.006);
    sign.userData.castShadow = false;
    root.add(cartMesh, sign);

    // What people hold: the cone, the can, and the water from the can.
    this.cone = thing(coneParts(), false);
    this.can = thing(canParts());
    root.add(this.cone, this.can);
    this.rain = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 5, 4), dropMaterial, 30);
    this.rain.frustumCulled = false;
    this.rain.userData.castShadow = false;
    root.add(this.rain);

    // The kite and its tail, and the string from the girl's hand.
    const { kite } = plan;
    this.kite = new THREE.Group();
    this.kite.add(thing(kiteParts(kite.size), false));
    this.bows = [];
    for (let i = 0; i < 6; i += 1) {
      const bow = thing([box(0.22, 0.08, 0.01, 0, 0, 0, i % 2 ? '#f6c623' : '#2f6fd0')], false);
      this.bows.push(bow);
      root.add(bow);
    }
    root.add(this.kite);
    this.string = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 20 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: '#fafafa' }));
    this.string.frustumCulled = false;
    root.add(this.string);

    // The lead, from the lady's hand to the dog's collar: a few short pieces of cord.
    this.lead = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.6 }), 10);
    this.lead.frustumCulled = false;
    this.lead.userData.castShadow = false;
    root.add(this.lead);

    this.el.setObject3D('life', root);

    fetchModels(this.el.sceneEl, ['boy', 'girl', 'woman']).then((models) => {
      if (this.left) return;
      const kid = (kind, height, tone, top, bottom) => person(models, { kind, height, tone, own: { top, bottom }, wear: { top, bottom } }, true);
      const lady = (tone, top, bottom) => person(models, { kind: 'woman', height: 1.58, tone, own: { top, bottom }, wear: { blouse: top, saree: bottom, border: '#f2c230' } }, true);
      this.people = {
        swinger: kid('girl', 1.0, 1, '#e05a8a', '#3b4a8f'),
        slider: kid('boy', 1.1, 2, '#3fa36b', '#5b4632'),
        seeA: kid('boy', 1.05, 0, '#e8473f', '#2f3a5c'),
        seeB: kid('girl', 1.0, 4, '#f2c84b', '#2f9a7a'),
        buyer: kid('boy', 1.08, 3, '#2f7fd0', '#3a3a3a'),
        kiteGirl: kid('girl', 1.08, 0, '#9b59d0', '#2f4f6f'),
        kiteBoy: kid('boy', 1.0, 1, '#f08c2b', '#2f3a5c'),
        vendor: lady(2, '#f4f4f0', '#3b6fb0'),
        walker: lady(1, '#e2567c', '#6a3fa0'),
        gardener: lady(3, '#5c9a3a', '#7a5a2a'),
      };
      const P = this.people;
      // On the swing's seat, and on the see-saw's plank: they go as these go.
      P.swinger.mesh.position.y = -swing.rope + 0.02;
      this.seat.add(P.swinger.mesh);
      for (const [made, s] of [[P.seeA, -1], [P.seeB, 1]]) {
        made.mesh.position.set(s * (S.length / 2 - 0.25), 0.087, 0);
        made.mesh.rotation.y = -s * Math.PI / 2;
        this.plank.add(made.mesh);
      }
      for (const name of ['slider', 'buyer', 'kiteGirl', 'kiteBoy', 'vendor', 'walker', 'gardener']) root.add(P[name].mesh);
      this.gaits = { slider: gaitOf(P.slider), buyer: gaitOf(P.buyer), walker: gaitOf(P.walker, { bounce: 0.15 }) };
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const made of Object.values(this.people ?? {})) made.free();
    this.root.traverse((object) => {
      if (!object.geometry || object.isSkinnedMesh) return;
      object.geometry.dispose();
      if (object.material && object.material !== flatMaterial()) object.material.dispose?.();
    });
    this.el.removeObject3D('life');
  },

  /* -------------------------------------------------------------- helpers -- */

  /** Stand somebody at a place on the ground, facing a way (radians: 0 looks at +z). */
  put(made, x, z, facing, y = 0.02) {
    made.mesh.visible = true;
    made.mesh.position.set(x, y, z);
    made.mesh.rotation.set(0, facing, 0);
  },

  /** The way to face from (x, z) to look at (tx, tz). */
  facing(x, z, tx, tz) { return Math.atan2(tx - x, tz - z); },

  /** Where the child's eyes are now, in the park. */
  child() {
    const rig = document.querySelector('#rig')?.object3D;
    if (!rig) return d.set(0, 1.15, 0);
    rig.getWorldPosition(d);
    d.y = 1.15;
    return d.applyMatrix4(this.undo);
  },

  lookAtChild(made, much = 1) { const k = this.child(); gazeAt(made, k.x, k.y, k.z, much); },

  /** Where a hand is, in the park. */
  hand(made, s, out) {
    made.mesh.updateWorldMatrix(true, true);
    return handOf(made, s, out);
  },

  /** The act a step is, and how far through the lesson it comes. */
  past(name) { return ACTS.indexOf(this.act) > ACTS.indexOf(name); },
  on(...names) { return names.includes(this.act); },

  /* ----------------------------------------------------------- each frame -- */

  turned(act) {
    const fade = document.querySelector('[view-fade]')?.components?.['view-fade'];
    if (!this.shown || act === this.shown) {
      // Gone back to the page that was showing before the turn was done (a
      // lesson paused mid-turn, then sent back): open the view again.
      if (this.turning !== null) { this.turning = null; fade?.to(0); }
      return true;
    }
    if (!fade) return true;
    this.turning ??= performance.now();
    if (performance.now() - this.turning < PAGE) { fade.to(1); return false; }
    this.turning = null;
    fade.to(0);
    return true;
  },

  tick() {
    let into = stepSeconds();
    let act = this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))] ?? this.acts[0];
    if (!this.turned(act)) {
      act = this.shown;
      into = this.reached + (performance.now() - this.since) / 1000;
    } else if (act !== this.shown || into < this.reached) {
      this.shown = act;
    }
    this.reached = into;
    this.since = performance.now();
    this.act = act;
    const t = into;
    const clock = lessonSeconds();

    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();

    this.fountain(t, clock);
    this.flyKite(t, clock);
    this.cone.visible = false;
    this.can.visible = false;
    this.rain.count = 0;
    this.lead.count = 0;
    if (!this.people) { this.kiteString(null); return; }

    this.swingIt(t, clock);
    this.slideIt(t);
    this.seesawIt(t, clock);
    this.iceCream(t, clock);
    this.walkDog(t);
    this.water(t);
    this.kiteKids(t, clock);
  },

  /* ------------------------------------------------------------ the swing -- */

  swingIt(t, clock) {
    const { swing } = this.plan;
    const made = this.people.swinger;
    const going = this.on('swing') ? smooth(t / 1.6) : this.on('bye') ? 1 : 0.08;
    const turn = ((this.on('swing') ? t : clock) / swing.every) * TAU;
    this.seat.rotation.x = -swing.swing * going * Math.sin(turn);
    ride(made, made.pose, Math.cos(turn) * going, swing.wide, clock, 3.3);
    strike(made);
  },

  /* ------------------------------------------------------------ the slide -- */

  slideIt(t) {
    const { slide } = this.plan;
    const made = this.people.slider, p = made.pose, seed = 5.1;
    const z = slide.z, child = this.child();
    const right = Math.PI / 2;
    // The chute's surface, from where it starts at the top to its foot.
    const top = { x: slide.top, y: slide.height + 0.01 };
    const foot = { x: slide.foot, y: 0.14 };

    if (!this.on('slide')) {
      if (this.past('slide')) {
        // At the foot of the slide, after the ride.
        this.put(made, slide.foot + 0.55, z + 0.15, this.facing(slide.foot + 0.55, z + 0.15, child.x, child.z) * 0.6 + right * 0.4);
        stand(made, p, t, seed);
        if (this.on('bye')) wave(made, p, t, during(t, 0.4, 99), 1);
        this.lookAtChild(made, 0.8);
      } else {
        // Waiting at the foot of the ladder.
        this.put(made, slide.ladder - 0.45, z, right * 0.5);
        stand(made, p, t, seed);
        if (this.on('hello')) this.lookAtChild(made, 0.7);
      }
      strike(made);
      return;
    }

    const rails = (y) => {
      // A hand on each side of the ladder, one going up as the other holds.
      for (const s of [-1, 1]) {
        const reachUp = 0.9 + 0.12 * Math.sin(t * 5 + (s > 0 ? 0 : Math.PI));
        reachTo(made, s, slide.ladder, y + reachUp, z - s * 0.3, 1);
      }
    };

    if (t < 0.6) {
      this.put(made, slide.ladder - 0.45, z, right);
      stand(made, p, t, seed);
    } else if (t < 2.6) {
      // Up the ladder: rung by rung, the body rising.
      const k = (t - 0.6) / 2.0;
      const y = slide.height * (k - 0.06 * Math.sin(k * Math.PI * 6) ** 2);
      this.put(made, lerp(slide.ladder - 0.45, slide.ladder - 0.2, k), z, right, Math.max(0.02, y));
      stand(made, p, t, seed);
      // One knee up, then the other, as each foot finds the next rung.
      p[20 + 3] += 0.5 * Math.max(0, Math.sin(t * 9.4));
      p[25 + 3] += 0.5 * Math.max(0, -Math.sin(t * 9.4));
      p[20] += 0.35 * Math.max(0, Math.sin(t * 9.4));
      p[25] += 0.35 * Math.max(0, -Math.sin(t * 9.4));
      rails(y);
    } else if (t < 3.2) {
      // Onto the top, at the head of the chute.
      const k = smooth((t - 2.6) / 0.6);
      this.put(made, lerp(slide.ladder - 0.2, top.x - 0.05, k), z, right, slide.height + 0.04);
      stand(made, p, t, seed);
      rails(slide.height + 0.04 - 0.5 * k);
    } else if (t < 3.7) {
      // Sits down at the top.
      const k = smooth((t - 3.2) / 0.5);
      this.put(made, top.x, z, right, lerp(slide.height + 0.04, top.y, k));
      stand(made, made.spare[0], t, seed);
      ride(made, p, 0.6, 0.32, t, seed);
      between(p, made.spare[0], p, k);
    } else if (t < 5.2) {
      // Down the chute, faster and faster.
      const k = ((t - 3.7) / 1.5) ** 2;
      this.put(made, lerp(top.x, foot.x, k), z, right, lerp(top.y, foot.y, k));
      ride(made, p, 1, 0.32, t, seed);
      p[3] -= 0.12;
    } else if (t < 5.9) {
      // Off at the bottom, and up onto both feet.
      const k = smooth((t - 5.2) / 0.7);
      this.put(made, lerp(foot.x, foot.x + 0.55, k), lerp(z, z + 0.15, k), right, lerp(foot.y, 0.02, k));
      ride(made, made.spare[0], 1, 0.32, t, seed);
      stand(made, p, t, seed);
      between(p, made.spare[0], p, k);
    } else {
      // A jump for joy, and a look at the child.
      this.put(made, foot.x + 0.55, z + 0.15, this.facing(foot.x + 0.55, z + 0.15, child.x, child.z) * 0.6 + right * 0.4);
      const every = 1.3, cycle = ((t - 5.9) % every) / every;
      if (t - 5.9 < every * 2) {
        hop(made, p, cycle, t, seed);
        made.mesh.position.y += 0.15 * (cycle > 0.25 && cycle < 0.75 ? Math.sin(((cycle - 0.25) / 0.5) * Math.PI) : 0);
      } else {
        stand(made, p, t, seed);
        wave(made, p, t, during(t, 8.5, 99), 1);
      }
      this.lookAtChild(made, 0.9);
    }
    strike(made);
  },

  /* ---------------------------------------------------------- the see-saw -- */

  seesawIt(t, clock) {
    const { seesaw: S } = this.plan;
    const going = this.on('seesaw') ? smooth(t / 0.8) : this.on('bye') ? 1 : 0;
    const phase = ((this.on('seesaw') ? t : clock) / S.every) * TAU;
    const rest = -S.tilt * (1 - going);
    const angle = rest + S.tilt * going * Math.sin(phase);
    this.plank.rotation.z = (angle * Math.PI) / 180;
    const { seeA, seeB } = this.people;
    for (const [made, s, seed] of [[seeA, -1, 1.7], [seeB, 1, 6.3]]) {
      const p = made.pose;
      // Which way this end is going: legs push off as it comes down.
      const rate = s * Math.cos(phase) * going;
      ride(made, p, rate, 0.14, clock, seed);
      // Both hands on the handle in front, each on its own side of it.
      const hx = s * (S.length / 2 - 0.62), across = -Math.sin(made.mesh.rotation.y) * 0.07;
      reachTo(made, 1, hx, 0.27, across, 1);
      reachTo(made, -1, hx, 0.27, -across, 1);
      // A big smile up at the top is a look at the other end.
      if (this.on('seesaw', 'bye')) gazeAt(made, -s * 1.2, 0.7 + 0.4 * s * Math.sin(phase), 0, 0.7);
      strike(made);
    }
  },

  /* ---------------------------------------------------------- the fountain -- */

  fountain(t, clock) {
    const { fountain: F } = this.plan;
    const { middle, ring, each } = this.jets;
    // The middle jet: up and back down in a column. On its own step it climbs higher.
    const high = this.on('fountain') ? lerp(1.2, 2.6, smooth((t - 0.8) / 2.2)) : 1.2;
    const fly = 1.25;
    dummy.quaternion.identity();
    let n = 0;
    for (let i = 0; i < middle; i += 1) {
      const s = (clock / fly + i / middle) % 1;
      const y = 1.12 + 4 * high * s * (1 - s);
      const spread = 0.05 + 0.32 * s * s;
      const turn = i * 2.39996;
      dummy.position.set(F.x + Math.cos(turn) * spread, y, F.z + Math.sin(turn) * spread);
      dummy.scale.setScalar(0.8 + 0.4 * ((i * 7) % 5) / 5);
      dummy.updateMatrix();
      this.drops.setMatrixAt(n, dummy.matrix);
      n += 1;
    }
    // Eight arcs from the bowl's rim out into the basin.
    for (let j = 0; j < ring; j += 1) {
      const turn = (j / ring) * TAU;
      for (let i = 0; i < each; i += 1) {
        const s = (clock / 1.1 + i / each + j * 0.13) % 1;
        const r = 0.55 + 0.9 * s;
        const y = 1.02 + (0.36 - 1.02) * s + 1.6 * 0.4 * s * (1 - s);
        dummy.position.set(F.x + Math.cos(turn) * r, y, F.z + Math.sin(turn) * r);
        dummy.scale.setScalar(0.75);
        dummy.updateMatrix();
        this.drops.setMatrixAt(n, dummy.matrix);
        n += 1;
      }
    }
    this.drops.count = n;
    this.drops.instanceMatrix.needsUpdate = true;
  },

  /* --------------------------------------------------------- the ice cream -- */

  iceCream(t, clock) {
    const { vendor: V, buyer: B, handover: H, cart } = this.plan;
    const { vendor, buyer } = this.people;
    const child = this.child();
    const right = Math.PI / 2;
    const [fx, fz] = B.from, [tx, tz] = B.to;
    const vp = vendor.pose, bp = buyer.pose;

    // The lady behind the cart.
    this.put(vendor, V.x, V.z, 0);
    stand(vendor, vp, clock, 8.1);
    // The boy.
    const has = this.past('icecream');
    if (!this.on('icecream')) {
      if (has) {
        // With his ice cream, licking it now and then.
        this.put(buyer, tx, tz, this.facing(tx, tz, child.x, child.z));
        stand(buyer, bp, clock, 2.6);
        this.lick(buyer, clock, 1);
        if (this.on('bye')) wave(buyer, bp, t, during(t, 0.3, 99), -1);
        this.lookAtChild(buyer, 0.8);
      } else {
        this.put(buyer, fx, fz, this.facing(fx, fz, cart.x, cart.z));
        stand(buyer, bp, clock, 2.6);
        gazeAt(buyer, cart.x, 1.1, cart.z, 0.8);
      }
      if (this.on('bye')) { wave(vendor, vp, t, during(t, 0.6, 99), 1); this.lookAtChild(vendor, 0.8); }
      else gazeAt(vendor, buyer.mesh.position.x, 1.0, buyer.mesh.position.z, 0.6);
      strike(vendor);
      strike(buyer);
      if (has) this.holdCone(buyer, 1);
      return;
    }

    // Over to the cart.
    const long = Math.hypot(tx - fx, tz - fz), from = 0.9, pace = 0.8;
    const gone = Math.min(long, Math.max(0, (t - from) * pace));
    const there = from + long / pace;
    if (gone < long) {
      this.put(buyer, fx + ((tx - fx) * gone) / long, fz + ((tz - fz) * gone) / long, this.facing(fx, fz, tx, tz));
      if (gone > 0) walk(buyer, bp, gone, this.gaits.buyer, t, 2.6);
      else stand(buyer, bp, t, 2.6);
    } else {
      // Turned to the cart; later, turned round to the child.
      const round = smooth((t - 5.0) / 0.7);
      const toChild = this.facing(tx, tz, child.x, child.z);
      this.put(buyer, tx, tz, lerp(right, toChild, round));
      stand(buyer, bp, t, 2.6);
    }
    // She lifts a lid and takes out a cone, and holds it out to him; he reaches for it.
    const offers = during(t, 2.4, 4.5, 0.5);
    const takes = during(t, 3.3, 4.9, 0.5);
    if (t < 4.3) {
      reachTo(vendor, -1, lerp(cart.x - 0.25, H[0] + 0.06, smooth((t - 2.9) / 0.8)), lerp(1.3, H[1], smooth((t - 2.9) / 0.8)), lerp(cart.z, H[2], smooth((t - 2.9) / 0.8)), offers);
    } else {
      reachTo(vendor, -1, H[0] + 0.06, H[1], H[2], offers);
    }
    gazeAt(vendor, H[0], H[1], H[2], during(t, 2.0, 5.0, 0.4));
    reachTo(buyer, 1, H[0] - 0.05, H[1], H[2], takes);
    if (t > there) gazeAt(buyer, H[0], H[1], H[2], during(t, there, 5.0, 0.4));
    // Then the cone to his mouth: lick, lick.
    if (t > 5.2) {
      this.lick(buyer, t, smooth((t - 5.2) / 0.6));
      this.lookAtChild(buyer, smooth((t - 5.4) / 0.5));
      if (t > 7.6) { hop(buyer, bp, ((t - 7.6) % 1.2) / 1.2 * (t < 8.8 ? 1 : 0), t, 2.6); this.lick(buyer, t, 1); }
    }
    strike(vendor);
    strike(buyer);
    if (t > 2.2 && t < 4.3) this.holdCone(vendor, -1);
    else if (t >= 4.3) this.holdCone(buyer, 1);
  },

  /** The cone up to the mouth and down a little, again and again. */
  lick(made, t, much) {
    const p = made.pose, at = made.mesh.position, f = made.mesh.rotation.y, h = made.size.h;
    const beat = (t % 1.4) / 1.4;
    const near = beat < 0.35 ? Math.sin((beat / 0.35) * Math.PI) : 0;
    const ahead = 0.2 - 0.07 * near, up = h * (0.82 + 0.02 * near);
    reachTo(made, 1, at.x + Math.sin(f) * ahead + Math.cos(f) * -0.05, up, at.z + Math.cos(f) * ahead - Math.sin(f) * -0.05, much);
    p[9] += 0.08 * near * much;
  },

  holdCone(made, s) {
    this.hand(made, s, a);
    this.cone.visible = true;
    this.cone.position.set(a.x, a.y + 0.06, a.z);
  },

  /* ------------------------------------------------------------- the dog -- */

  walkDog(t) {
    const { dog } = this.plan;
    const made = this.people.walker, p = made.pose;
    if (!this.on('dog', 'bye')) { made.mesh.visible = false; return; }
    const start = dog.path[0].at, end = dog.path[2].at;
    const sx = start[0] - dog.behind, ex = end[0] - dog.behind;
    const z = start[2] + dog.nearer;
    const right = Math.PI / 2;
    const k = this.on('bye') ? 1 : clamp01(t / dog.stops);
    const x = lerp(sx, ex, k);
    this.put(made, x, z, right);
    if (k < 1) walk(made, p, (ex - sx) * k, this.gaits.walker, t, 4.4);
    else stand(made, p, t, 4.4);
    const done = this.on('bye') ? 1 : smooth((t - dog.stops - 0.2) / 0.8);
    if (done > 0) made.mesh.rotation.y = lerp(right, this.facing(x, z, 0, 0) * 0.5 + right * 0.5, done);
    // The lead hand out a little, towards the dog.
    reachTo(made, 1, x + 0.35, 0.92, z - 0.25, 0.85);
    if (this.on('bye')) wave(made, p, t, during(t, 0.5, 99), -1);
    if (done > 0) this.lookAtChild(made, done * 0.8);
    strike(made);
    // The lead: from her hand to the dog's collar, hanging a little between.
    // On the last step the dog is a second one, standing where the walk ended.
    const el = ['parkDog', 'parkDogRest'].map((id) => document.getElementById(id)).find((one) => one?.object3D?.visible);
    if (!el) return;
    this.hand(made, 1, a);
    el.object3D.getWorldPosition(b).applyMatrix4(this.undo);
    el.object3D.getWorldDirection(c);
    b.addScaledVector(c, 0.36);
    b.y += 0.42;
    const pieces = 10;
    const long = a.distanceTo(b);
    const sag = Math.max(0, 1.6 - long) * 0.18 + 0.05;
    let last = a.clone();
    for (let i = 1; i <= pieces; i += 1) {
      const s = i / pieces;
      const next = new THREE.Vector3().lerpVectors(a, b, s);
      next.y -= sag * Math.sin(s * Math.PI);
      const span = next.clone().sub(last);
      dummy.position.copy(last);
      dummy.quaternion.setFromUnitVectors(UP, span.clone().normalize());
      dummy.scale.set(1, span.length(), 1);
      dummy.updateMatrix();
      this.lead.setMatrixAt(i - 1, dummy.matrix);
      last = next;
    }
    this.lead.count = pieces;
    this.lead.instanceMatrix.needsUpdate = true;
  },

  /* --------------------------------------------------------- the gardener -- */

  water(t) {
    const { gardener: G, bed } = this.plan;
    const made = this.people.gardener, p = made.pose;
    const right = Math.PI / 2;
    this.put(made, G.x, G.z, right);
    stand(made, p, t, 7.3);
    const pours = this.on('gardener') ? during(t, 1.2, 99, 0.8) : 0;
    // The can held out over the flowers, on the side towards the child.
    if (pours > 0) reachTo(made, -1, G.x + 0.62, 0.95, G.z + 0.34, pours);
    gazeAt(made, bed.x - 0.3, 0.3, bed.z + 0.5, this.on('gardener') ? 0.9 : 0.4);
    if (this.on('bye')) { wave(made, p, t, during(t, 0.5, 99), 1); this.lookAtChild(made, 0.8); }
    strike(made);
    this.hand(made, -1, a);
    this.can.visible = true;
    this.can.position.copy(a);
    const tip = -0.75 * smooth((t - 1.9) / 0.7) * (this.on('gardener') ? 1 : 0);
    this.can.rotation.set(0, 0, tip);
    if (!this.on('gardener') || t < 2.4) return;
    // Water from the spout's rose, falling onto the bed.
    this.can.updateMatrix();
    b.set(0.37, -0.02, 0).applyMatrix4(this.can.matrix);
    let n = 0;
    for (let i = 0; i < 30; i += 1) {
      const s = ((t * 1.6) + i / 30) % 1;
      const fall = b.y - bed.top;
      const spread = ((i * 13) % 7 - 3) * 0.018;
      dummy.position.set(b.x + 0.25 * s, b.y - fall * s * s, b.z + spread * (1 + 2 * s));
      dummy.scale.setScalar(1);
      dummy.quaternion.identity();
      dummy.updateMatrix();
      this.rain.setMatrixAt(n, dummy.matrix);
      n += 1;
    }
    this.rain.count = n;
    this.rain.instanceMatrix.needsUpdate = true;
  },

  /* ------------------------------------------------------------- the kite -- */

  /** Where the kite is in the sky: low before its step, climbing on it, high after. */
  kiteAt(t, clock, out) {
    const { sky } = this.plan.kite;
    const climb = this.on('kite') ? smooth((t - 1.0) / 4.0) : this.past('kite') ? 1 : 0;
    const y = lerp(sky.y, sky.high, climb) + 0.5 * Math.sin(clock * 1.3) + (this.on('kite') ? 0.6 * Math.sin(t * 2.1) * climb : 0);
    const x = sky.x + 1.0 * Math.sin(clock * 0.6) + (this.on('kite') ? 1.6 * Math.sin(t * 0.9) * climb : 0);
    return out.set(x, y, sky.z + 2.5 * climb);
  },

  flyKite(t, clock) {
    const at = this.kiteAt(t, clock, c);
    this.kite.position.copy(at);
    // Turned towards the girl, and rocking in the wind.
    const { girl } = this.plan.kite;
    this.kite.rotation.set(-0.35, Math.atan2(girl.x - at.x, girl.z - at.z), 0.25 * Math.sin(clock * 1.7));
    this.kite.updateMatrix();
    // The tail: bows hanging down from the kite's foot, waving.
    const size = this.plan.kite.size;
    for (let i = 0; i < this.bows.length; i += 1) {
      const k = i + 1;
      const bow = this.bows[i];
      bow.position.set(at.x + 0.25 * Math.sin(clock * 2.4 - k * 0.7) * k * 0.3, at.y - size * 0.62 - k * 0.32, at.z + 0.05 * k);
      bow.rotation.set(0, this.kite.rotation.y, 0.4 * Math.sin(clock * 3 - k));
    }
  },

  /** The string: from the girl's hand up to the kite, sagging a little. */
  kiteString(from) {
    const line = this.string.geometry.getAttribute('position');
    const at = this.kite.position;
    const start = from ?? b.set(this.plan.kite.girl.x, 1.0, this.plan.kite.girl.z);
    for (let i = 0; i < line.count; i += 1) {
      const s = i / (line.count - 1);
      line.setXYZ(i, lerp(start.x, at.x, s), lerp(start.y, at.y, s) - 1.4 * Math.sin(s * Math.PI) * (1 - s * 0.3), lerp(start.z, at.z, s));
    }
    line.needsUpdate = true;
    this.string.geometry.computeBoundingSphere();
  },

  kiteKids(t, clock) {
    const { girl: G, boy: Bo } = this.plan.kite;
    const { kiteGirl: girl, kiteBoy: boy } = this.people;
    const sky = this.kite.position;
    const gp = girl.pose, bp = boy.pose;
    const child = this.child();
    const hello = this.on('hello');
    // She faces her kite, except to say hello.
    const toKite = this.facing(G.x, G.z, sky.x, sky.z);
    const toChild = this.facing(G.x, G.z, child.x, child.z);
    const greet = hello ? during(t, 0.2, 99) : this.on('bye') ? during(t, 0.4, 99) * 0.6 : 0;
    this.put(girl, G.x, G.z, lerp(toKite, toChild, greet));
    stand(girl, gp, clock, 9.2);
    // The string hand up towards the kite; on the kite's own step, tugging.
    const tug = this.on('kite') ? 0.12 * Math.sin(t * 4.2) * during(t, 1.0, 99) : 0.03 * Math.sin(clock * 2);
    const dx = sky.x - G.x, dz = sky.z - G.z, flat = Math.hypot(dx, dz);
    reachTo(girl, 1, G.x + (dx / flat) * 0.38, 1.12 + tug, G.z + (dz / flat) * 0.38, 1);
    if (greet > 0) { wave(girl, gp, t, greet, -1); this.lookAtChild(girl, greet); }
    else gazeAt(girl, sky.x, sky.y, sky.z, 0.9);
    strike(girl);
    this.kiteString(this.hand(girl, 1, a));

    // The boy beside her: says hello, and on the kite's step points up at it and jumps.
    const bToKite = this.facing(Bo.x, Bo.z, sky.x, sky.z);
    const bToChild = this.facing(Bo.x, Bo.z, child.x, child.z);
    const looks = this.on('kite') ? 1 : this.past('kite') && !this.on('bye') ? 0.6 : 0.2;
    this.put(boy, Bo.x, Bo.z, lerp(bToChild, bToKite, hello || this.on('bye') ? 0 : looks));
    if (this.on('kite') && t > 5.2 && t < 7.6) {
      const cycle = ((t - 5.2) % 1.2) / 1.2;
      hop(boy, bp, cycle, t, 3.9);
      boy.mesh.position.y += 0.12 * (cycle > 0.25 && cycle < 0.75 ? Math.sin(((cycle - 0.25) / 0.5) * Math.PI) : 0);
    } else stand(boy, bp, clock, 3.9);
    if (this.on('kite')) {
      reachTo(boy, 1, Bo.x + (sky.x - Bo.x) * 0.06, 1.75, Bo.z + (sky.z - Bo.z) * 0.06, during(t, 1.6, 5.0, 0.4));
      if (t > 7.6) clap(boy, bp, t, during(t, 7.6, 99), 2);
      gazeAt(boy, sky.x, sky.y, sky.z, 0.9);
    } else if (hello || this.on('bye')) {
      wave(boy, bp, t, during(t, 0.5, 99), 1);
      this.lookAtChild(boy, 0.9);
    } else gazeAt(boy, sky.x, sky.y, sky.z, 0.5);
    strike(boy);
  },
});
