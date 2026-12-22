/**
 * The clock tower of a town square (घंटा घर), with a clock that tells the
 * time the lesson is talking about.
 *
 *   clocktower   a sandstone tower with one big clock face towards the child
 *
 * "It is seven o'clock" said over a clock that shows something else, or a
 * clock whose hands jump, teaches nothing. So the hands really turn: as each
 * step begins, the long hand goes round, and the short hand creeps on with it,
 * from the time the step before showed to the time this step says, the way a
 * real clock's hands would go if the hours ran fast. Seven to eight is one turn
 * of the long hand; nine at night back round to twelve is three.
 *
 * What each step shows is the `plan`, one entry per step of the lesson, in
 * order, written by the lesson's tool (tools/build/clocktime.js):
 *
 *   "7:00"            the hands go to seven o'clock
 *   "12:00 numbers"   the numbers 1 to 12 light up one after the other
 *   "12:00 hour"      the short hand glows and swells while it is named
 *   "1:00 minute"     the long hand glows, and goes once all the way round,
 *                     slowly enough to follow (the short hand moves on to one)
 *   "9:00 night"      the face is lit from inside, as a tower clock is at night
 *
 * ## The same on every headset, and still when paused
 *
 * Where the hands are is a plain sum of the step number and how many seconds
 * into the step the class is (lesson-seconds.js), so thirty headsets show the
 * same hands, the teacher's Pause stops them, and a step opened while paused
 * shows them where the step before left them.
 *
 * The origin is the middle of the tower's foot, on the ground. The face looks
 * along +z, at the child. The stone is boxes baked into one mesh (built.js);
 * the face, its rim and the hands are a separate group, because the hands move.
 *
 * Params:
 *   plan     the list above
 *   face     the height of the middle of the clock face, in metres (default 6.6)
 *   radius   the clock face's, in metres (default 1.55)
 *   stone    the sandstone's colour
 */

import { builder } from './built.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const ease = (k) => { const c = clamp01(k); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; };

/** "7:00 hour" → { minutes: 420, flags: Set{'hour'} }; minutes counted round the dial from twelve. */
function parse(entry) {
  const [time = '12:00', ...flags] = String(entry ?? '').trim().split(/\s+/);
  const [h, m] = time.split(':').map(Number);
  return { minutes: (((h % 12) * 60 + (m || 0)) % 720 + 720) % 720, flags: new Set(flags) };
}

/** When the hands start to move after a step begins, in seconds: a breath after the voice starts. */
const DELAY = 0.5;
/** How long the numbers take to light, one after the other. */
const NUMBER_EVERY = 0.55;
const NUMBER_FROM = 1.0;

/** The face: cream enamel, black numbers, a minute track. `lit` numbers (1…12) are drawn in the glow colour. */
function paintFace(canvas, lit) {
  const S = canvas.width, mid = S / 2, R = S / 2;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  const enamel = ctx.createRadialGradient(mid, mid, R * 0.1, mid, mid, R);
  enamel.addColorStop(0, '#fffaf0');
  enamel.addColorStop(1, '#efe4c8');
  ctx.fillStyle = enamel;
  ctx.beginPath(); ctx.arc(mid, mid, R, 0, TAU); ctx.fill();

  // The minute track: sixty small marks, every fifth a bar.
  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * TAU;
    const big = i % 5 === 0;
    const r1 = R * 0.95, r2 = R * (big ? 0.84 : 0.9);
    ctx.strokeStyle = '#1c1c1c';
    ctx.lineWidth = big ? S * 0.016 : S * 0.006;
    ctx.beginPath();
    ctx.moveTo(mid + Math.sin(a) * r1, mid - Math.cos(a) * r1);
    ctx.lineTo(mid + Math.sin(a) * r2, mid - Math.cos(a) * r2);
    ctx.stroke();
  }

  // The twelve numbers, upright, the way a child is learning to write them.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(S * 0.13)}px "Noto Sans", Arial, sans-serif`;
  for (let n = 1; n <= 12; n += 1) {
    const a = (n / 12) * TAU;
    const x = mid + Math.sin(a) * R * 0.67, y = mid - Math.cos(a) * R * 0.67;
    if (lit >= n) {
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(x, y, S * 0.085, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c0280f';
    } else {
      ctx.fillStyle = '#1c1c1c';
    }
    ctx.fillText(String(n), x, y + S * 0.008);
  }
}

/** A clock hand as a flat tapered blade with a short tail, lying along +y from the centre. */
function hand(length, width, tail, color) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, -tail);
  shape.lineTo(width / 2, -tail);
  shape.lineTo(width * 0.42, length * 0.82);
  shape.lineTo(0, length);
  shape.lineTo(-width * 0.42, length * 0.82);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.3, emissive: '#ff5a1f', emissiveIntensity: 0 });
  const mesh = new THREE.Mesh(geometry, material);
  const pivot = new THREE.Group();
  pivot.add(mesh);
  return pivot;
}

AFRAME.registerComponent('clocktower', {
  schema: {
    plan: { type: 'array', default: ['12:00'] },
    face: { type: 'number', default: 6.6 },
    radius: { type: 'number', default: 1.55 },
    stone: { type: 'color', default: '#d8bf98' },
  },

  ...builder,

  build() {
    this.el.innerHTML = '';
    this.el.removeObject3D('mesh');
    this.el.removeObject3D('clock');

    const { face, radius, stone } = this.data;
    const W = radius * 2 + 0.75; // the shaft's width: the face and a stone frame round it
    const dark = '#a88d66', light = '#e6d2b0', shade = '#4a3a2a';

    // The steps it stands on, and the shaft.
    this.block(W + 1.6, 0.35, W + 1.6, 0, 0.175, 0, dark);
    this.block(W + 0.9, 0.35, W + 0.9, 0, 0.525, 0, light);
    const top = face + radius + 0.75;
    this.block(W, top - 0.7, W, 0, 0.7 + (top - 0.7) / 2, 0, stone);
    // Bands of darker stone round it: at the doorway's head, under the face, over it.
    for (const y of [3.25, face - radius - 0.32]) this.block(W + 0.16, 0.22, W + 0.16, 0, y, 0, dark);
    this.block(W + 0.5, 0.34, W + 0.5, 0, top + 0.17, 0, dark);
    // The doorway at the foot, on the child's side, and a small window over it.
    this.block(1.3, 2.3, 0.12, 0, 0.7 + 1.15, W / 2 + 0.01, shade);
    this.block(1.55, 0.18, 0.2, 0, 0.7 + 2.38, W / 2 + 0.05, dark);
    this.block(0.55, 0.9, 0.1, 0, 4.15, W / 2 + 0.01, shade);
    // The same window on the two sides the child can see.
    for (const s of [-1, 1]) this.block(0.1, 0.9, 0.55, (s * W) / 2 + s * 0.01, 4.15, 0, shade);
    // Pillars at the four corners, a hand proud of the wall.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      this.block(0.34, top - 0.7, 0.34, (sx * W) / 2, 0.7 + (top - 0.7) / 2, (sz * W) / 2, light);
    }
    // The open lantern on top: four corner posts under a flat slab, and a dome.
    const lantern = top + 0.34;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      this.block(0.36, 1.5, 0.36, (sx * (W - 0.6)) / 2, lantern + 0.75, (sz * (W - 0.6)) / 2, light);
    }
    this.block(W + 0.3, 0.3, W + 0.3, 0, lantern + 1.65, 0, dark);
    const dome = document.createElement('a-sphere');
    dome.setAttribute('radius', W * 0.42);
    dome.setAttribute('theta-length', 90);
    dome.setAttribute('segments-width', 24);
    dome.setAttribute('segments-height', 8);
    dome.setAttribute('position', `0 ${lantern + 1.8} 0`);
    dome.setAttribute('material', { color: light, roughness: 0.8 });
    this.el.appendChild(dome);
    const finial = document.createElement('a-cone');
    finial.setAttribute('radius-bottom', 0.12);
    finial.setAttribute('radius-top', 0.01);
    finial.setAttribute('height', 0.9);
    finial.setAttribute('position', `0 ${lantern + 1.8 + W * 0.42 + 0.4} 0`);
    finial.setAttribute('material', { color: '#b8892e', roughness: 0.5 });
    this.el.appendChild(finial);
    this.bake();

    // The clock: a brass rim, the enamel face, and the two hands with a cap.
    const group = new THREE.Group();
    group.position.set(0, face, W / 2 + 0.02);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.09, 12, 72),
      new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.4, metalness: 0.5 }),
    );
    rim.position.z = 0.05;
    group.add(rim);

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = 1024;
    this.lit = -1;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.faceMaterial = new THREE.MeshStandardMaterial({
      map: this.texture, emissiveMap: this.texture, emissive: '#ffffff', emissiveIntensity: 0.22, roughness: 0.6,
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 72), this.faceMaterial);
    disc.position.z = 0.03;
    group.add(disc);

    this.hourHand = hand(radius * 0.52, radius * 0.13, radius * 0.12, '#151515');
    this.minuteHand = hand(radius * 0.8, radius * 0.085, radius * 0.16, '#151515');
    this.hourHand.position.z = 0.06;
    this.minuteHand.position.z = 0.11;
    group.add(this.hourHand, this.minuteHand);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.06, radius * 0.06, 0.06, 24),
      new THREE.MeshStandardMaterial({ color: '#b8892e', roughness: 0.4, metalness: 0.6 }),
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.z = 0.17;
    group.add(cap);

    this.el.setObject3D('clock', group);
    this.steps = this.data.plan.map(parse);
    this.tick();
  },

  tick() {
    if (!this.steps?.length || !this.hourHand) return;
    const n = Math.min(Math.max(stepNumber(), 1), this.steps.length);
    const now = this.steps[n - 1];
    const before = n > 1 ? this.steps[n - 2] : now;
    const t = stepSeconds();

    // Forward round the dial, the way a clock goes: never backwards.
    const ahead = (now.minutes - before.minutes + 720) % 720;
    const slow = now.flags.has('minute');
    const length = slow ? 5 : Math.min(4, 1 + (ahead / 60) * 0.5);
    const minutes = before.minutes + ahead * ease((t - DELAY) / length);
    this.hourHand.rotation.z = -(minutes / 720) * TAU;
    this.minuteHand.rotation.z = -((minutes % 60) / 60) * TAU;

    // The hand being named glows and swells a little, in time with a slow pulse.
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    for (const [which, pivot] of [['hour', this.hourHand], ['minute', this.minuteHand]]) {
      const on = now.flags.has(which);
      const material = pivot.children[0].material;
      material.emissiveIntensity = on ? 0.6 + 0.9 * pulse : 0;
      material.color.set(on ? '#d8340f' : '#151515');
      const grow = on ? 1.08 + 0.06 * pulse : 1;
      pivot.scale.set(grow, grow, 1);
    }

    // The numbers, lit one after the other while they are counted.
    const lit = now.flags.has('numbers') ? Math.min(12, Math.floor((t - NUMBER_FROM) / NUMBER_EVERY) + 1) : 0;
    if (lit !== this.lit) {
      this.lit = lit;
      paintFace(this.canvas, lit);
      this.texture.needsUpdate = true;
    }

    // A tower clock is lit from inside at night.
    this.faceMaterial.emissiveIntensity = now.flags.has('night') ? 0.85 : 0.22;
  },
});
