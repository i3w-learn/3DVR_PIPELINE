/**
 * The thirsty crow's picture book (tools/build/storycrow.js): a crow, a clay
 * pot cut open, pebbles, a hot sun and a patch of dry ground, all made to
 * order in a few clear colours and stood on one plain page.
 *
 *   kauwa        the crow: charcoal with the grey neck of an Indian house
 *                crow, a big bright eye, a yellow beak that opens, wings that
 *                beat and a body that tips forward to peer into a pot
 *   cutpot       the pot, cut in half from top to bottom so the child sees
 *                INSIDE it from the side: the bright blue water, how high it
 *                stands, the pebbles on the bottom, and a pebble falling in
 *   pebblepile   the little heap of pebbles beside the pot
 *   hotsun       the sun of a hot day: a yellow disc with rays that turn
 *   dryground    a patch of pale cracked earth to stand everything on
 *   perchrock    a smooth rock for the crow to stand on
 *
 * The story turns on one thing a child must SEE: the water is low, a pebble
 * goes in, and the water comes up. In a real pot that happens out of sight.
 * So the pot is drawn the way a picture book draws it, in section: the crow's
 * beak and the top of the water are in one picture, with the gap between
 * them, and the gap closes one pebble at a time.
 *
 * Everything that moves here is a plain sum of the step's clock
 * (lesson-seconds.js): every headset shows the same pebble land at the same
 * moment, and the teacher's Pause holds the splash in the air. Where the crow
 * IS comes from its `perform` path (behaviours/perform.js); what it does with
 * its body there (tips forward, opens its beak, beats its wings) is written in
 * its own params as times, on the same clock.
 *
 * Each stands on the entity's own place and faces +z.
 */

import { lessonSeconds, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { mergeParts, place } from './terrain.js';

const HALF = Math.PI / 2;
const TURN = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const easeOut = (k) => { const c = clamp01(k); return 1 - (1 - c) * (1 - c); };

/** "1.5 3 4.2": moments, in seconds of the step. */
const moments = (text) => String(text ?? '').trim().split(/\s+/).filter(Boolean).map(Number).filter(Number.isFinite);
/** "1-2.5 4-6": stretches of the step, from a second to a second. */
const stretches = (text) => String(text ?? '').trim().split(/\s+/).filter(Boolean)
  .map((one) => one.split('-').map(Number)).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
/** How far inside a stretch second `t` is: 0 outside, 1 well inside, easing over `edge` seconds at each end. */
function within(list, t, edge = 0.18) {
  let best = 0;
  for (const [a, b] of list) best = Math.max(best, Math.min((t - a) / edge, (b - t) / edge));
  return smooth(best);
}
/** "0:0 2:1 3:0": a number that goes smoothly from value to value at the seconds given. */
function track(text) {
  const keys = String(text ?? '').trim().split(/\s+/).filter(Boolean).map((one) => one.split(':').map(Number))
    .filter(([t, v]) => Number.isFinite(t) && Number.isFinite(v));
  return (t) => {
    if (!keys.length) return 0;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i += 1) {
      if (t > keys[i][0]) continue;
      const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
      return v0 + (v1 - v0) * smooth((t - t0) / Math.max(1e-6, t1 - t0));
    }
    return keys[keys.length - 1][1];
  };
}

const ball = (r, across = 16, down = 12) => new THREE.SphereGeometry(r, across, down);

function clear(el) {
  const made = el.getObject3D('mesh');
  if (!made) return;
  made.traverse((part) => {
    if (!part.isMesh || part.userData.kept) return;
    part.geometry?.dispose();
    // A part can carry a LIST of materials (one for each face of a box). A list has a `map` of its
    // own, the array method, so the plain `material.map.dispose()` threw here and the thing stayed
    // on the stage after the lesson had ended.
    for (const material of [part.material].flat()) {
      material?.map?.dispose?.();
      material?.dispose?.();
    }
  });
  el.removeObject3D('mesh');
}

/** Whether a part throws a shadow and takes one: `shadowed` (behaviours/scene-look.js) reads these. */
function lit(mesh, { cast = true, take = true } = {}) {
  if (!cast) mesh.userData.castShadow = false;
  if (!take) mesh.userData.receiveShadow = false;
  return mesh;
}

/* ================================================================ pebbles */

/** The greys of river pebbles: light enough to show on clay, on earth and under water. */
const STONES = ['#6e747d', '#858a91', '#5f656e', '#7b756b', '#92959a', '#69707a'];

/** A pebble `wide` across: a smooth ball pressed flat, a little longer one way. */
function pebbleMesh(wide, n) {
  const random = seeded(31 + n * 7);
  const geometry = ball(wide / 2, 14, 10);
  geometry.scale(1 + random() * 0.12, 0.62 + random() * 0.1, 0.82 + random() * 0.1);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: STONES[n % STONES.length], roughness: 0.62, metalness: 0 }),
  );
  mesh.rotation.set(0, random() * TURN, (random() - 0.5) * 0.3);
  return lit(mesh);
}

/* =================================================================== crow */

/**
 * The crow is drawn one unit tall, feet at the origin, beak towards +z.
 * These three places are where it bends and where its beak ends; the lesson's
 * tool (tools/build/storycrow.js, `beakAt`) has the same three numbers, to
 * know where a pebble in the beak is when it is let go. Keep them in step.
 */
const HIP = [0.3, -0.02];   // [up, forward]: where the body tips on the legs
const NECK = [0.66, 0.1];   // where the head nods
const TIP = [0.775, 0.5];   // the end of the beak
/** How far a full bow tips the body, in degrees. */
const BOW = 85;

const CROW = { coat: '#2f3142', wing: '#262838', neck: '#9a9da8', beak: '#f0b429', leg: '#57505a' };

let crowShapes = null;
function crowParts() {
  if (crowShapes) return crowShapes;
  const up = (y) => y - HIP[0];      // heights measured from the hip, for what tips with the body
  const fwd = (z) => z - HIP[1];

  // The body: a plump egg, chest up and tail down, with the grey neck of a house crow and a fan of a tail.
  const body = mergeParts([
    { geometry: ball(1, 24, 18), matrix: place(0, up(0.5), fwd(-0.06), { rx: -0.45, sx: 0.215, sy: 0.235, sz: 0.33 }), color: CROW.coat, shade: [0.62, 1.3] },
    { geometry: ball(1, 20, 14), matrix: place(0, up(0.63), fwd(0.055), { rx: -0.3, sx: 0.185, sy: 0.165, sz: 0.2 }), color: CROW.neck, shade: [0.8, 1.15] },
    { geometry: ball(1, 16, 10), matrix: place(0, up(0.29), fwd(-0.5), { rx: -0.45, sx: 0.11, sy: 0.04, sz: 0.22 }), color: CROW.wing, shade: [0.8, 1.2] },
    { geometry: ball(1, 12, 8), matrix: place(0.06, up(0.3), fwd(-0.48), { rx: -0.45, ry: 0.28, sx: 0.07, sy: 0.034, sz: 0.2 }), color: CROW.coat, shade: [0.8, 1.2] },
    { geometry: ball(1, 12, 8), matrix: place(-0.06, up(0.3), fwd(-0.48), { rx: -0.45, ry: -0.28, sx: 0.07, sy: 0.034, sz: 0.2 }), color: CROW.coat, shade: [0.8, 1.2] },
  ]);

  // One wing, lying back along the body from the shoulder (the shoulder is the origin); its long feathers at the end.
  const wing = mergeParts([
    { geometry: ball(1, 16, 12), matrix: place(0, -0.085, -0.2, { rx: -0.42, sx: 0.04, sy: 0.125, sz: 0.25 }), color: CROW.wing, shade: [0.7, 1.35] },
    { geometry: ball(1, 12, 8), matrix: place(0, -0.2, -0.39, { rx: -0.5, sx: 0.03, sy: 0.05, sz: 0.15 }), color: CROW.coat, shade: [0.8, 1.3] },
    { geometry: ball(1, 12, 8), matrix: place(0, -0.13, -0.42, { rx: -0.4, sx: 0.03, sy: 0.045, sz: 0.14 }), color: CROW.wing, shade: [0.8, 1.3] },
  ]);

  // The head (the neck joint is the origin), the top of the beak with it.
  const hy = (y) => y - NECK[0], hz = (z) => z - NECK[1];
  const head = mergeParts([
    { geometry: ball(0.165, 24, 18), matrix: place(0, hy(0.82), hz(0.13)), color: CROW.coat, shade: [0.7, 1.35] },
    { geometry: new THREE.ConeGeometry(0.078, 0.27, 14), matrix: place(0, hy(0.795), hz(0.37), { rx: HALF + 0.1, sx: 0.82, sz: 0.74 }), color: CROW.beak, shade: [0.92, 1.08] },
  ]);
  // The bottom of the beak, hinged where it meets the head (the hinge is the origin).
  const jaw = mergeParts([
    { geometry: new THREE.ConeGeometry(0.062, 0.215, 12), matrix: place(0, -0.012, 0.1, { rx: HALF + 0.03, sx: 0.8, sz: 0.5 }), color: '#cf9a2a', shade: [0.9, 1.05] },
  ]);
  // The eyes: white, with a big dark middle and a spark of light, one on each side of the head. Each is a
  // shallow button lying on the head, not a ball standing out of it: a ball on the far side stuck out past
  // the face as a loose white bit. `eyeAt` is a place `far` from the middle of the head, out through the eye.
  const eyes = [];
  for (const side of [-1, 1]) {
    const eyeAt = (far, across, thick) => place(side * 0.795 * far, 0.242 * far - 0.04, hz(0.13) + 0.557 * far, { rx: -0.41, ry: side * 0.919, sx: across, sy: across, sz: thick });
    eyes.push({ geometry: ball(1, 18, 12), matrix: eyeAt(0.158, 0.058, 0.018), color: '#ffffff', shade: [0.94, 1.0] });
    eyes.push({ geometry: ball(1, 14, 10), matrix: eyeAt(0.17, 0.036, 0.011), color: '#15131a' });
    eyes.push({ geometry: ball(0.011, 8, 6), matrix: place(side * 0.14, 0.02, hz(0.243)), color: '#ffffff' });
  }

  // Two thin legs and their toes; they stay on the ground while the body tips.
  const legs = [];
  for (const side of [-1, 1]) {
    const x = side * 0.085;
    legs.push({ geometry: new THREE.CylinderGeometry(0.024, 0.019, 0.3, 8), matrix: place(x, 0.15, -0.02), color: CROW.leg });
    legs.push({ geometry: ball(1, 10, 8), matrix: place(x, 0.3, -0.03, { sx: 0.05, sy: 0.085, sz: 0.06 }), color: CROW.coat, shade: [0.7, 1.1] });
    for (const [ry, long] of [[0, 0.12], [0.55, 0.1], [-0.55, 0.1], [Math.PI, 0.07]]) {
      legs.push({
        geometry: new THREE.CylinderGeometry(0.016, 0.011, long, 6),
        matrix: place(x + Math.sin(ry) * long * 0.5, 0.015, -0.02 + Math.cos(ry) * long * 0.5, { ry, rx: HALF }),
        color: CROW.leg,
      });
    }
  }

  // A drop of sweat, and the star of an idea.
  const drop = mergeParts([
    { geometry: ball(0.03, 10, 8), matrix: place(0, 0, 0, { sy: 1.25 }), color: '#4fb0ff' },
    { geometry: new THREE.ConeGeometry(0.022, 0.05, 8), matrix: place(0, 0.045, 0), color: '#4fb0ff' },
  ]);
  const star = mergeParts([[1, 0.2, 0.2], [0.2, 1, 0.2], [0.2, 0.2, 1]].map(([sx, sy, sz]) => (
    { geometry: new THREE.OctahedronGeometry(0.1, 0), matrix: place(0, 0, 0, { sx, sy, sz }), color: '#ffd21f', flat: true }
  )));

  crowShapes = { body, wing, head, jaw, eyes: mergeParts(eyes), legs: mergeParts(legs), drop, star };
  for (const shape of Object.values(crowShapes)) shape.userData = { kept: true };
  return crowShapes;
}

/** Feathers take a little shine: the light slides along a crow. One for every crow. */
let feather = null;
const featherStuff = () => (feather ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05 }));
let eyeWet = null;
const eyeStuff = () => (eyeWet ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0 }));
let glowing = null;
const glowStuff = () => (glowing ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

AFRAME.registerComponent('kauwa', {
  schema: {
    /** How tall the crow stands, in metres. */
    size: { type: 'number', default: 0.7 },
    /** How far it tips forward on its legs, 0 to 1, at the seconds given: "0:0 2.4:0 2.9:1". */
    bow: { type: 'string', default: '' },
    /** Its head turned to its left (degrees), at the seconds given. */
    turn: { type: 'string', default: '' },
    /** Its head nodded down (degrees; up is negative), at the seconds given. */
    nod: { type: 'string', default: '' },
    /** Stretches in which it flies: wings out and beating, body level, legs tucked. */
    flap: { type: 'string', default: '' },
    /** Stretches in which it is hot and thirsty: beak open and panting, head low, drops of sweat. */
    pant: { type: 'string', default: '' },
    /** Stretches in which it is glad: a flutter of half-open wings and a bounce. */
    joy: { type: 'string', default: '' },
    /** Moments it caws: beak wide, head back. */
    caw: { type: 'string', default: '' },
    /** Moments it has an idea: a star pops over its head. */
    idea: { type: 'string', default: '' },
    /** Moments it swallows a sip. */
    sip: { type: 'string', default: '' },
    /** Stretches in which it holds a pebble in its beak. */
    carry: { type: 'string', default: '' },
    /** How big that pebble is, in metres. */
    stone: { type: 'number', default: 0.15 },
    /** Each crow blinks in its own time. */
    seed: { type: 'int', default: 1 },
  },

  init() {
    const d = this.data;
    const shapes = crowParts();
    const kept = (mesh) => { mesh.userData.kept = true; return lit(mesh, { take: false }); };
    const root = new THREE.Group();

    // The legs are drawn from the ground and hung from the hip, so they can swing back in flight.
    const legs = kept(new THREE.Mesh(shapes.legs, featherStuff()));
    legs.position.set(0, -HIP[0], -HIP[1]);
    this.legsHang = new THREE.Group();
    this.legsHang.position.set(0, HIP[0], HIP[1]);
    this.legsHang.add(legs);
    root.add(this.legsHang);

    // Everything above the legs tips about the hip.
    this.torso = new THREE.Group();
    this.torso.position.set(0, HIP[0], HIP[1]);
    this.torso.add(kept(new THREE.Mesh(shapes.body, featherStuff())));

    this.wings = [-1, 1].map((side) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.2, 0.62 - HIP[0], 0.03 - HIP[1]);
      shoulder.rotation.order = 'ZYX';
      const blade = kept(new THREE.Mesh(shapes.wing, featherStuff()));
      shoulder.add(blade);
      this.torso.add(shoulder);
      return { side, shoulder, blade };
    });

    this.head = new THREE.Group();
    this.head.position.set(0, NECK[0] - HIP[0], NECK[1] - HIP[1]);
    this.head.rotation.order = 'YXZ';
    this.head.add(kept(new THREE.Mesh(shapes.head, featherStuff())));
    this.eyes = kept(new THREE.Mesh(shapes.eyes, eyeStuff()));
    this.eyes.position.y = 0.86 - NECK[0];
    this.head.add(this.eyes);
    this.jaw = new THREE.Group();
    this.jaw.position.set(0, 0.778 - NECK[0], 0.265 - NECK[1]);
    this.jaw.add(kept(new THREE.Mesh(shapes.jaw, featherStuff())));
    this.head.add(this.jaw);
    // The pebble it carries, at the end of its beak.
    this.pebble = pebbleMesh(d.stone / d.size, 1);
    this.pebble.position.set(0, TIP[0] - 0.012 - NECK[0], TIP[1] + 0.02 - NECK[1]);
    this.pebble.rotation.set(0, HALF, 0);
    this.pebble.visible = false;
    this.head.add(this.pebble);
    this.torso.add(this.head);
    root.add(this.torso);

    // Sweat: four drops that fly off its head, one after another, while it pants.
    this.drops = [0, 1, 2, 3].map((i) => {
      const mesh = lit(new THREE.Mesh(shapes.drop, glowStuff()), { cast: false, take: false });
      mesh.userData.kept = true;
      mesh.visible = false;
      root.add(mesh);
      return { mesh, angle: (i / 4) * TURN + 0.6 };
    });
    // An idea: one big star and two small, over its head.
    this.stars = [[0, 1.22, 0.1, 1], [-0.2, 1.1, 0.1, 0.5], [0.21, 1.13, 0.1, 0.42]].map(([x, y, z, k], i) => {
      const mesh = lit(new THREE.Mesh(shapes.star, glowStuff()), { cast: false, take: false });
      mesh.userData.kept = true;
      mesh.position.set(x, y, z);
      mesh.visible = false;
      root.add(mesh);
      return { mesh, k, late: i * 0.12 };
    });

    root.scale.setScalar(d.size);
    this.root = root;
    this.el.setObject3D('mesh', root);

    this.bow = track(d.bow);
    this.turn = track(d.turn);
    this.nod = track(d.nod);
    this.flap = stretches(d.flap);
    this.pant = stretches(d.pant);
    this.joy = stretches(d.joy);
    this.carry = stretches(d.carry);
    this.caws = moments(d.caw);
    this.ideas = moments(d.idea);
    this.sips = moments(d.sip);
    this.every = 3.1 + ((d.seed * 7) % 5) * 0.37;
    this.late = (d.seed * 1.37) % this.every;
    this.tick();
  },

  tick() {
    if (!this.torso || !this.el.object3D.visible) return;
    const t = stepSeconds();
    const now = lessonSeconds();

    const flying = within(this.flap, t, 0.16);
    const hot = within(this.pant, t, 0.4);
    const glad = within(this.joy, t, 0.2);
    let cawing = 0;
    for (const at of this.caws) { const u = (t - at) / 0.55; if (u > 0 && u < 1) cawing = Math.max(cawing, Math.sin(u * Math.PI)); }
    let sipping = 0;
    for (const at of this.sips) { const u = (t - at) / 0.4; if (u > 0 && u < 1) sipping = Math.max(sipping, Math.sin(u * Math.PI)); }

    // The body: tipped forward as far as it bows, level in flight, a breath in and out, a bounce when glad.
    const bow = clamp01(this.bow(t));
    const breath = Math.sin(now * (2.2 + hot * 5.5) + this.late);
    this.torso.rotation.x = bow * BOW * DEG + flying * 0.5 - cawing * 0.12 + breath * 0.012;
    this.torso.position.y = HIP[0] - hot * 0.035 + glad * Math.abs(Math.sin(t * 9)) * 0.05 + breath * 0.004;
    this.legsHang.rotation.x = flying * 1.3;
    this.legsHang.scale.setScalar(1 - flying * 0.45);

    // The wings: folded back along the body, on edge; out to the sides, laid flat and beating in flight; half out
    // and fluttering when glad.
    const out = Math.max(flying, glad * 0.55, cawing * 0.3);
    const beat = Math.sin(t * TURN * 3.6);
    const flutter = Math.sin(t * TURN * 7);
    const lift = flying * (0.12 + beat * 0.62) + (1 - flying) * (glad * (0.5 + flutter * 0.32) + cawing * 0.5);
    for (const { side, shoulder, blade } of this.wings) {
      shoulder.rotation.y = -side * out * 82 * DEG;
      shoulder.rotation.z = side * lift;
      blade.rotation.z = -side * Math.max(flying, glad * 0.5) * HALF;
      blade.scale.set(1, 1 + flying * 0.55, 1 + out * 0.6);
    }
    // In flight it leans its back towards the child (who is at +z), so both wings are seen, spread, and not one edge.
    const lean = -flying * 0.6 * -Math.sin(this.el.object3D.rotation.y);
    this.root.rotation.z = lean;
    this.root.position.set(0.5 * Math.sin(lean) * this.data.size, 0.5 * (1 - Math.cos(lean)) * this.data.size, 0);

    // The head: turned and nodded as told, hung low when hot, thrown back to caw or to swallow; always a little alive.
    const idle = (1 - flying) * Math.sin(now * 0.9 + this.late * 2) * 5;
    this.head.rotation.y = (this.turn(t) + idle) * DEG;
    this.head.rotation.x = (this.nod(t) + hot * 14 - cawing * 22 - flying * 30 + Math.sin(now * 1.7 + this.late) * 1.5) * DEG;
    // The beak: shut; open and panting when hot; wide to caw; a small gulp at a sip.
    const open = Math.max(hot * (0.42 + 0.2 * Math.sin(now * 11)), cawing, sipping * 0.4);
    this.jaw.rotation.x = open * 36 * DEG;

    // A blink in its own time; eyes half shut in the heat.
    const part = (now + this.late) % this.every;
    this.eyes.scale.y = part < 0.13 ? 0.1 : 1 - hot * 0.38 + cawing * 0.05;

    this.pebble.visible = this.carry.some(([a, b]) => t >= a && t < b);

    // Sweat: each drop leaves the head, flies out and down, and is gone; then the next.
    this.drops.forEach((drop, i) => {
      const u = ((now * 0.95 + i * 0.27) % 1.08) / 0.62;
      const on = hot > 0.5 && u < 1 && bow < 0.2;
      drop.mesh.visible = on;
      if (!on) return;
      const far = 0.2 + u * 0.2;
      drop.mesh.position.set(Math.cos(drop.angle) * far, 0.97 + u * 0.14 - u * u * 0.42, 0.12 + Math.sin(drop.angle) * far);
      drop.mesh.scale.setScalar(1.5 * (1 - u * 0.45));
    });

    // An idea: the stars pop, turn and go.
    for (const star of this.stars) {
      let k = 0;
      for (const at of this.ideas) {
        const u = (t - at - star.late) / 1.5;
        if (u > 0 && u < 1) k = Math.max(k, Math.min(1, u / 0.12) * (1 - smooth((u - 0.7) / 0.3)));
      }
      star.mesh.visible = k > 0.01;
      if (!star.mesh.visible) continue;
      const pulse = 1 + 0.18 * Math.sin(t * 14 + star.late * 20);
      star.mesh.scale.setScalar(k * star.k * pulse * 1.25);
      star.mesh.rotation.set(t * 1.3, t * 2.1, 0);
    }
  },

  highlightAnchor() { return { radius: this.data.size * 0.6, thickness: 0.02, opacity: 0 }; },

  // Its shapes are every crow's, and are kept.
  remove() { clear(this.el); },
});

/* ==================================================================== pot */

/** The pot's outside, from the foot up: [height, radius], one unit tall. Round-bellied, a narrow neck, a turned-out lip. */
const OUTSIDE = [
  [0, 0.2], [0.03, 0.27], [0.1, 0.36], [0.2, 0.44], [0.32, 0.49], [0.44, 0.5], [0.56, 0.47],
  [0.68, 0.41], [0.78, 0.35], [0.85, 0.315], [0.89, 0.31], [0.93, 0.335], [0.97, 0.37], [1, 0.385],
];
const WALL = 0.058;
const FLOOR = 0.065;

/** How wide the pot is at height `y`, outside. */
function outsideAt(y) {
  if (y <= OUTSIDE[0][0]) return OUTSIDE[0][1];
  for (let i = 1; i < OUTSIDE.length; i += 1) {
    const [y0, r0] = OUTSIDE[i - 1], [y1, r1] = OUTSIDE[i];
    if (y <= y1) return r0 + ((y - y0) / (y1 - y0)) * (r1 - r0);
  }
  return OUTSIDE[OUTSIDE.length - 1][1];
}
const insideAt = (y) => Math.max(0.02, outsideAt(y) - WALL);

/** The heights at which the inside wall is drawn, from the floor to `top`. */
function rungs(top) {
  const ys = [FLOOR];
  for (const [y] of OUTSIDE) if (y > FLOOR + 0.004 && y < top - 0.004) ys.push(y);
  ys.push(top);
  return ys;
}

/** Where pebbles come to rest on the bottom, in the order they land: [x, y] in the cut face. Three, two on them, and one on top. */
const BEDS = [[0.005, 0.113], [-0.158, 0.116], [0.168, 0.116], [-0.078, 0.197], [0.09, 0.2], [0.006, 0.282]];

AFRAME.registerComponent('cutpot', {
  schema: {
    /** How tall the pot is, in metres. */
    size: { type: 'number', default: 0.95 },
    /** How high the water stands when the step begins: 0 the foot, 1 the lip. */
    level: { type: 'number', default: 0.36 },
    /** How much each pebble lifts it. */
    rise: { type: 'number', default: 0.09 },
    /** How many pebbles lie in it already. */
    had: { type: 'int', default: 0 },
    /** Seconds of the step at which a pebble is let go over the mouth. */
    drops: { type: 'string', default: '' },
    /** Where it is let go, in metres: across from the middle, above the lip, and behind the cut. */
    fromX: { type: 'number', default: 0 },
    fromY: { type: 'number', default: 0.05 },
    fromZ: { type: 'number', default: -0.07 },
    /** A row of pale dashes where the water stood at first (0 to 1), for the child to see how far it has come. 0: none. */
    mark: { type: 'number', default: 0 },
    /** Stretches of the step in which the top of the water catches the light: "look, the water". */
    shine: { type: 'string', default: '' },
    /** Seconds at which a beak touches the water: a few drops jump. And where, across from the middle, in metres. */
    sips: { type: 'string', default: '' },
    sipX: { type: 'number', default: 0 },
    /** How big a pebble is, in metres. */
    stone: { type: 'number', default: 0.15 },
  },

  /** How long a pebble takes from the beak to the water, and from there to the bottom. */
  FALL: 0.34,
  SINK: 0.8,

  init() {
    const d = this.data;
    const group = new THREE.Group();
    this.dropsAt = moments(d.drops);
    this.sipsAt = moments(d.sips);
    this.shines = stretches(d.shine);
    const basic = (color, more = {}) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false, ...more });
    const flatPart = (mesh) => lit(mesh, { cast: false, take: false });

    // The back half of the pot: its outside, and its inside in the darker red of wet clay.
    const outer = OUTSIDE.map(([y, r]) => new THREE.Vector2(r, y));
    outer.unshift(new THREE.Vector2(0.001, 0));
    const shell = lit(new THREE.Mesh(
      new THREE.LatheGeometry(outer, 48, HALF, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#c8643a', roughness: 0.88, side: THREE.DoubleSide }),
    ));
    const inner = rungs(1).map((y) => new THREE.Vector2(insideAt(y), y));
    inner.unshift(new THREE.Vector2(0.001, FLOOR));
    const hollow = lit(new THREE.Mesh(
      new THREE.LatheGeometry(inner, 48, HALF, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#a8552f', roughness: 0.95, side: THREE.DoubleSide }),
    ), { cast: false, take: false });
    group.add(shell, hollow);

    // The cut itself: the thickness of the clay, in the paler colour clay is inside, all the way round the hollow.
    const cut = new THREE.Shape();
    const ys = rungs(1);
    cut.moveTo(0, 0);
    for (const [y, r] of OUTSIDE) cut.lineTo(r, y);
    for (const y of [...ys].reverse()) cut.lineTo(insideAt(y), y);
    for (const y of ys) cut.lineTo(-insideAt(y), y);
    for (const [y, r] of [...OUTSIDE].reverse()) cut.lineTo(-r, y);
    cut.lineTo(0, 0);
    const face = lit(new THREE.Mesh(
      new THREE.ShapeGeometry(cut),
      new THREE.MeshStandardMaterial({ color: '#cf7440', roughness: 0.85, side: THREE.DoubleSide }),
    ), { cast: false, take: false });
    face.position.z = 0.002;
    group.add(face);

    // The water. Its body is the inside of the pot painted blue as high as the water stands: one flat bright blue
    // from wall to wall, with the pebbles standing in front of it. Over them, in the cut, a thin blue veil, so
    // they look to be IN the water; along its top a pale line; and its top itself, seen from a little above.
    this.body = flatPart(new THREE.Mesh(new THREE.BufferGeometry(), basic('#2f9bf0')));
    this.veil = flatPart(new THREE.Mesh(
      new THREE.BufferGeometry(),
      basic('#58b7f7', { transparent: true, opacity: 0.3, depthWrite: false }),
    ));
    this.veil.position.z = -0.003;
    this.veil.renderOrder = 2;
    this.top = flatPart(new THREE.Mesh(new THREE.CircleGeometry(1, 40, 0, Math.PI), basic('#86cffa')));
    this.top.rotation.x = -HALF;
    this.line = flatPart(new THREE.Mesh(new THREE.PlaneGeometry(2, 0.022), basic('#eaf8ff')));
    this.line.renderOrder = 3;
    group.add(this.body, this.top, this.veil, this.line);

    // Where the water stood at first: a row of short pale dashes across the cut.
    this.mark = null;
    if (d.mark > 0) {
      this.mark = new THREE.Group();
      const wide = insideAt(d.mark) * 2 - 0.03;
      const n = Math.max(4, Math.round(wide / 0.1));
      for (let i = 0; i < n; i += 1) {
        const dash = flatPart(new THREE.Mesh(new THREE.PlaneGeometry((wide / n) * 0.52, 0.013), basic('#ffffff', { transparent: true, opacity: 0.9, depthWrite: false })));
        dash.position.set(-wide / 2 + (i + 0.5) * (wide / n), d.mark, 0.004);
        dash.renderOrder = 4;
        this.mark.add(dash);
      }
      group.add(this.mark);
    }

    // The pebbles: those in it already, lying where they came to rest; and those that will fall this step.
    const stone = d.stone / d.size;
    this.stones = [];
    for (let i = 0; i < d.had + this.dropsAt.length; i += 1) {
      const mesh = lit(pebbleMesh(stone, i), { cast: false, take: false });
      const [bx, by] = BEDS[i % BEDS.length];
      const bed = new THREE.Vector3(bx, by + Math.floor(i / BEDS.length) * 0.085, -0.088 - (i % 3) * 0.03);
      mesh.position.copy(bed);
      mesh.visible = i < d.had;
      group.add(mesh);
      this.stones.push({ mesh, bed, at: i < d.had ? null : this.dropsAt[i - d.had] });
    }

    // What a pebble throws up as it goes in, and a beak as it sips: a few bright drops.
    const dropGeometry = ball(0.026, 8, 6);
    const dropStuff = basic('#c9ecff');
    this.spray = [];
    const random = seeded(5);
    const burst = (when, x, count, strong) => {
      for (let i = 0; i < count; i += 1) {
        const mesh = flatPart(new THREE.Mesh(dropGeometry, dropStuff));
        mesh.visible = false;
        group.add(mesh);
        const lean = ((i + 0.5) / count - 0.5) * 1.8 + (random() - 0.5) * 0.2;
        this.spray.push({ mesh, when, x, vx: Math.sin(lean) * strong * (0.7 + random() * 0.5), vy: Math.cos(lean) * strong * (1.1 + random() * 0.6), big: 0.8 + random() * 0.9 });
      }
    };
    for (const at of this.dropsAt) burst(at + this.FALL, d.fromX / d.size, 9, 1);
    for (const at of this.sipsAt) burst(at, d.sipX / d.size, 4, 0.5);

    group.scale.setScalar(d.size);
    this.el.setObject3D('mesh', group);
    this.shown = -1;
    this.tick();
  },

  /** The water, up to `level`. */
  fill(level) {
    if (Math.abs(level - this.shown) < 0.001) return;
    this.shown = level;
    const ys = rungs(level);
    // Its body: the inside wall, a hair in from the clay.
    const wall = ys.map((y) => new THREE.Vector2(insideAt(y) * 0.99, y));
    wall.unshift(new THREE.Vector2(0.001, FLOOR + 0.002));
    this.body.geometry.dispose();
    this.body.geometry = new THREE.LatheGeometry(wall, 32, HALF, Math.PI);
    // The veil in the cut.
    const shape = new THREE.Shape();
    shape.moveTo(-insideAt(FLOOR), FLOOR);
    for (const y of ys) shape.lineTo(-insideAt(y), y);
    for (const y of [...ys].reverse()) shape.lineTo(insideAt(y), y);
    shape.lineTo(-insideAt(FLOOR), FLOOR);
    this.veil.geometry.dispose();
    this.veil.geometry = new THREE.ShapeGeometry(shape);
    const wide = insideAt(level);
    this.line.position.set(0, level - 0.009, 0.004);
    this.line.scale.x = wide;
    this.top.position.y = level;
    this.top.scale.set(wide * 0.99, wide * 0.99, 1);
  },

  tick() {
    if (!this.body) return;
    const d = this.data;
    const t = stepSeconds();
    const fromX = d.fromX / d.size;
    const fromY = 1 + d.fromY / d.size;
    const fromZ = d.fromZ / d.size;

    // The level: up by one pebble's worth as each pebble goes under, and a little over for a moment as it lands.
    let level = d.level;
    let surge = 0;
    for (const at of this.dropsAt) {
      const since = t - at - this.FALL;
      level += d.rise * smooth(since / 0.75);
      if (since > 0 && since < 0.5) surge += Math.sin((since / 0.5) * Math.PI) * 0.012;
    }
    level = Math.min(0.97, level);
    this.fill(Math.min(0.98, level + surge));
    if (this.mark) this.mark.visible = level > d.mark + 0.03;

    // The top of the water catching the light.
    const shine = within(this.shines, t, 0.4);
    this.line.scale.y = 1 + shine * (0.9 + 0.7 * Math.sin(lessonSeconds() * 5));

    // Each pebble: in the beak until it is let go (not drawn here), falling to the water, sinking to its bed, lying there.
    for (const stone of this.stones) {
      if (stone.at === null) continue;
      const since = t - stone.at;
      stone.mesh.visible = since >= 0;
      if (since < 0) continue;
      const enters = Math.min(level, fromY);
      if (since < this.FALL) {
        const u = since / this.FALL;
        stone.mesh.position.set(fromX, fromY - (fromY - enters) * u * u, fromZ);
      } else {
        const u = easeOut((since - this.FALL) / this.SINK);
        stone.mesh.position.set(fromX + (stone.bed.x - fromX) * u, enters + (stone.bed.y - enters) * u, fromZ + (stone.bed.z - fromZ) * u);
      }
    }

    // Drops thrown up where a pebble lands or a beak dips.
    for (const drop of this.spray) {
      const since = t - drop.when;
      const on = since > 0 && since < 0.62;
      drop.mesh.visible = on;
      if (!on) continue;
      drop.mesh.position.set(drop.x + drop.vx * since * 0.42, level + drop.vy * since * 0.62 - 1.55 * since * since, 0.03);
      drop.mesh.scale.setScalar(drop.big * (1 - since * 0.8));
    }
  },

  highlightAnchor() { return { radius: this.data.size * 0.6, thickness: 0.02, opacity: 0 }; },

  remove() { clear(this.el); },
});

/* ============================================================ pebble pile */

/** Where the pebbles of the pile lie, in pebble-widths from its middle: [across, up]. Four, three on them, and one on top. */
const PILE = [[-1.5, 0.31], [-0.5, 0.31], [0.5, 0.31], [1.5, 0.31], [-1, 0.81], [0, 0.81], [1, 0.81], [0, 1.31]];
/** The order the crow takes them in: the top one, then the row under it, then the ground row from its own side. */
const TAKEN = [7, 4, 5, 6, 0, 1, 2, 3];

AFRAME.registerComponent('pebblepile', {
  schema: {
    /** How many pebbles are left in the pile when the step begins (of eight). */
    count: { type: 'int', default: 8 },
    /** Seconds of the step at which the crow takes one. */
    gone: { type: 'string', default: '' },
    /** Seconds at which they catch the eye: each gives a little hop, one after another. */
    wink: { type: 'string', default: '' },
    /** How big a pebble is, across, in metres. */
    stone: { type: 'number', default: 0.15 },
  },

  init() {
    const d = this.data;
    this.gone = moments(d.gone);
    this.winks = moments(d.wink);
    const group = new THREE.Group();
    // Those already taken on earlier steps are not there.
    const here = TAKEN.slice(TAKEN.length - Math.min(d.count, TAKEN.length));
    this.stones = here.map((slot, order) => {
      const mesh = pebbleMesh(d.stone, slot + 2);
      const [px, py] = PILE[slot];
      mesh.position.set(px * d.stone * 1.02, py * d.stone, (slot % 2) * 0.012);
      group.add(mesh);
      return { mesh, rest: mesh.position.y, order, slot };
    });
    this.el.setObject3D('mesh', group);
    this.tick();
  },

  tick() {
    if (!this.stones) return;
    const t = stepSeconds();
    const taken = this.gone.filter((at) => t >= at).length;
    for (const stone of this.stones) {
      stone.mesh.visible = stone.order >= taken;
      let hop = 0;
      for (const at of this.winks) {
        const u = (t - at - stone.slot * 0.07) / 0.42;
        if (u > 0 && u < 1) hop = Math.max(hop, Math.sin(u * Math.PI));
      }
      stone.mesh.position.y = stone.rest + hop * this.data.stone * 0.55;
    }
  },

  highlightAnchor() { return { radius: this.data.stone * 2.4, thickness: 0.02, opacity: 0 }; },

  remove() { clear(this.el); },
});

/* ==================================================================== sun */

/** The light round the sun: bright by the disc, gone by the edge. Drawn once. */
let glowPicture = null;
function sunGlow() {
  if (glowPicture) return glowPicture;
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  const g = canvas.getContext('2d');
  const fade = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  fade.addColorStop(0, 'rgba(255, 244, 190, 0.95)');
  fade.addColorStop(0.45, 'rgba(255, 240, 180, 0.5)');
  fade.addColorStop(1, 'rgba(255, 236, 170, 0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 256, 256);
  glowPicture = new THREE.CanvasTexture(canvas);
  glowPicture.colorSpace = THREE.SRGBColorSpace;
  return glowPicture;
}

AFRAME.registerComponent('hotsun', {
  schema: {
    /** How wide the disc is, in metres. */
    size: { type: 'number', default: 0.5 },
    /** Stretches of the step in which it beats down: it swells and its rays reach out. */
    beat: { type: 'string', default: '' },
  },

  init() {
    const r = this.data.size / 2;
    this.beats = stretches(this.data.beat);
    const group = new THREE.Group();
    const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, toneMapped: false });

    // A soft warm glow behind, the rays, and the disc with a paler middle.
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 6, r * 6),
      new THREE.MeshBasicMaterial({ map: sunGlow(), transparent: true, depthWrite: false, toneMapped: false }),
    );
    glow.position.z = -0.03;
    this.rays = new THREE.Group();
    const RAYS = 12;
    for (let i = 0; i < RAYS; i += 1) {
      const long = i % 2 ? 0.5 : 0.78;
      const shape = new THREE.Shape();
      shape.moveTo(-r * 0.17, r * 1.18);
      shape.lineTo(r * 0.17, r * 1.18);
      shape.lineTo(0, r * (1.18 + long));
      shape.lineTo(-r * 0.17, r * 1.18);
      const ray = new THREE.Mesh(new THREE.ShapeGeometry(shape), flat(i % 2 ? '#ffb629' : '#ff9c1a'));
      ray.rotation.z = (i / RAYS) * TURN;
      this.rays.add(ray);
    }
    this.rays.position.z = -0.01;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 48), flat('#ffb81f'));
    const middle = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 48), flat('#ffd23f'));
    middle.position.z = 0.004;
    group.add(glow, this.rays, disc, middle);
    group.traverse((part) => { if (part.isMesh) lit(part, { cast: false, take: false }); });
    this.glow = glow;
    this.el.setObject3D('mesh', group);
    this.tick();
  },

  tick() {
    if (!this.rays) return;
    const t = stepSeconds();
    const now = lessonSeconds();
    const hot = within(this.beats, t, 0.5);
    const throb = Math.sin(now * 3.4);
    this.rays.rotation.z = now * 0.22;
    this.rays.scale.setScalar(1 + hot * (0.2 + throb * 0.12) + throb * 0.025);
    this.glow.scale.setScalar(1 + hot * (0.3 + throb * 0.12) + throb * 0.03);
    this.el.getObject3D('mesh').scale.setScalar(1 + hot * 0.22);
  },

  remove() { clear(this.el); },
});

/* ============================================================ dry ground */

/**
 * Pale baked earth with cracks running through it, as the ground is after
 * weeks without rain. The cracks are the edges of a honeycomb whose corners
 * have been pushed about: plates of five and six sides, no two alike, which is
 * how mud does break. `stretch` is how much wider than deep the patch is: the
 * picture is drawn narrow by that much, so that laid on the patch its plates
 * are as wide as they are deep.
 */
function crackedEarth(seed, stretch) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const g = canvas.getContext('2d');
  g.fillStyle = '#ab7a40';
  g.fillRect(0, 0, size, size);
  const random = seeded(seed);
  g.save();
  g.scale(1 / stretch, 1);
  const across = size * stretch;
  for (let i = 0; i < 220; i += 1) {
    g.fillStyle = random() < 0.5 ? 'rgba(206, 160, 100, 0.16)' : 'rgba(140, 92, 44, 0.13)';
    g.beginPath();
    g.ellipse(random() * across, random() * size, 30 + random() * 90, 20 + random() * 60, random() * 3, 0, TURN);
    g.fill();
  }
  const R = size / 11;
  /** A corner of the honeycomb, pushed about: the same push whichever plate asks. */
  const pushed = (x, y) => {
    const n = Math.sin(Math.round(x) * 12.9898 + Math.round(y) * 78.233 + seed * 3.7) * 43758.5453;
    const m = Math.sin(Math.round(x) * 39.3468 + Math.round(y) * 11.135 + seed * 1.3) * 24634.6345;
    return [x + ((n - Math.floor(n)) - 0.5) * R * 0.95, y + ((m - Math.floor(m)) - 0.5) * R * 0.95];
  };
  const drawn = new Set();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (let j = -1; j * 1.5 * R < size + R; j += 1) {
    for (let i = -1; i * Math.sqrt(3) * R < across + R; i += 1) {
      const cx = Math.sqrt(3) * R * (i + (j % 2 ? 0.5 : 0));
      const cy = 1.5 * R * j;
      const corners = [0, 1, 2, 3, 4, 5].map((k) => [cx + R * Math.cos((k * 60 + 30) * DEG), cy + R * Math.sin((k * 60 + 30) * DEG)]);
      corners.forEach((a, k) => {
        const b = corners[(k + 1) % 6];
        const key = [a, b].map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).sort().join('|');
        if (drawn.has(key)) return;
        drawn.add(key);
        const [ax, ay] = pushed(...a), [bx, by] = pushed(...b);
        const mx = (ax + bx) / 2 + (random() - 0.5) * R * 0.2, my = (ay + by) / 2 + (random() - 0.5) * R * 0.2;
        g.beginPath();
        g.moveTo(ax, ay);
        g.quadraticCurveTo(mx, my, bx, by);
        g.strokeStyle = '#5e3a1b';
        g.lineWidth = 6 + random() * 7;
        g.stroke();
        // The sunlit lip of the crack, just beside it.
        g.beginPath();
        g.moveTo(ax + 4, ay + 5);
        g.quadraticCurveTo(mx + 4, my + 5, bx + 4, by + 5);
        g.strokeStyle = 'rgba(232, 190, 130, 0.5)';
        g.lineWidth = 3;
        g.stroke();
      });
    }
  }
  g.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

AFRAME.registerComponent('dryground', {
  schema: {
    /** Half of how wide the patch is (x), half of how deep (z), and how high its top stands. */
    wide: { type: 'number', default: 2 },
    deep: { type: 'number', default: 0.95 },
    high: { type: 'number', default: 0.45 },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const { wide, deep, high, seed } = this.data;
    const group = new THREE.Group();
    const side = new THREE.MeshStandardMaterial({ color: '#8f6230', roughness: 0.95 });
    const top = new THREE.MeshStandardMaterial({ map: crackedEarth(seed, wide / deep), roughness: 0.95 });
    const slab = lit(new THREE.Mesh(new THREE.CylinderGeometry(1, 1.03, high, 72, 1), [side, top, side]), { cast: false });
    slab.position.y = high / 2;
    slab.scale.set(wide, 1, deep);
    group.add(slab);
    this.el.setObject3D('mesh', group);
  },

  remove() { clear(this.el); },
});

/* =================================================================== rock */

let rockShape = null;
AFRAME.registerComponent('perchrock', {
  schema: {
    /** How high its flat top is, and how wide it is, in metres. */
    high: { type: 'number', default: 0.35 },
    wide: { type: 'number', default: 0.7 },
  },

  init() {
    const { high, wide } = this.data;
    rockShape ??= (() => {
      const made = mergeParts([
        { geometry: ball(0.5, 28, 18), matrix: place(0, 0.4, 0, { sy: 1.2 }), color: '#7a6650', shade: [0.7, 1.1], lumpy: 0.025 },
        { geometry: ball(0.3, 20, 14), matrix: place(0.38, 0.2, 0.1, { sy: 0.9 }), color: '#6f5c48', shade: [0.72, 1.08], lumpy: 0.03 },
        { geometry: ball(0.2, 16, 12), matrix: place(-0.42, 0.13, 0.12), color: '#85715b', shade: [0.75, 1.08], lumpy: 0.03 },
      ]);
      // Slice the top flat for feet to stand on.
      const p = made.getAttribute('position');
      for (let i = 0; i < p.count; i += 1) if (p.getY(i) > 0.9) p.setY(i, 0.9 + (p.getY(i) - 0.9) * 0.12);
      made.userData = { kept: true };
      return made;
    })();
    const mesh = lit(new THREE.Mesh(rockShape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })));
    mesh.userData.kept = true;
    // Its top, where the feet go, is 0.9 of a unit up (and a touch more where it bulges).
    mesh.scale.set(wide, high / 0.908, wide * 0.8);
    const group = new THREE.Group();
    group.add(mesh);
    this.el.setObject3D('mesh', group);
  },

  remove() { clear(this.el); },
});
