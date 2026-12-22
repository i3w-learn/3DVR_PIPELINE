/**
 * The people of the old town lane in the means of communication lesson, and
 * what they do on each step, each one really using the thing the voice names:
 * a girl posts a letter in the red post box; a woman at the phone booth picks
 * up the telephone and talks; a boy walks down the lane talking on a mobile;
 * grandmother on her charpai turns the radio on and the music comes out; two
 * children sit on a mat watching a cartoon on the television; grandmother
 * reads the newspaper; a girl types an email on a computer and sends it; two
 * friends talk face to face; and all of them wave goodbye.
 *
 * The lane itself (app/stages/mohallagali.json) is a place. This is what goes
 * on in it, and the things that are used (the telephone with its handset, the
 * mobile, the letter, the newspaper, the computer and what is on its screen,
 * what is on the television's screen, the notes out of the radio), which have
 * to move or change with the people. The post box, the charpai, the radio and
 * the television are models in the place.
 *
 * As in mannerslife.js, nothing here remembers anything: each frame every
 * figure is asked "it is second 3 of the step called `radio`, where are you
 * and what are you doing?", and the answer is a sum. So a paused lesson holds
 * still, a step gone back to starts again, and thirty headsets agree. Each
 * step is one page, and between two pages the view blinks (see `turned`).
 *
 * Where everything stands is `commPlan` in comm-plan.js; `acts` is what they
 * do on each step, written into the place by tools/build/communication.js.
 */

import { ACTS, commPlan } from './comm-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, sit, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
const lerp = (a, b, k) => a + (b - a) * k;
/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
/** How fast people walk, in metres a second; a boy on the phone strolls. */
const PACE = { walk: 0.85, stroll: 0.55 };
const NOTES = 6;

const a = new THREE.Vector3(), b = new THREE.Vector3();

/** A small thing made of plain colours, as one mesh, casting a shadow. */
function thing(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const disc = (r, h, n = 20) => new THREE.CylinderGeometry(r, r, h, n);

/* ------------------------------------------------------------- things -- */

/** The base of a landline: a red body, sloped in front, with a white dial and its ring of finger holes. */
function phoneBase() {
  const parts = [
    { geometry: box(0.2, 0.06, 0.2), matrix: place(0, 0.03, 0), color: '#c8282a' },
    { geometry: box(0.2, 0.04, 0.12), matrix: place(0, 0.07, -0.04), color: '#c8282a' },
    // The cradle the handset lies in: two forks.
    { geometry: box(0.03, 0.04, 0.05), matrix: place(-0.075, 0.1, -0.04), color: '#b02224' },
    { geometry: box(0.03, 0.04, 0.05), matrix: place(0.075, 0.1, -0.04), color: '#b02224' },
    // The dial, tipped towards the caller.
    { geometry: disc(0.055, 0.008, 24), matrix: place(0, 0.066, 0.055, { rx: 0.35 }), color: '#f4efe4' },
    { geometry: disc(0.018, 0.01, 12), matrix: place(0, 0.069, 0.055, { rx: 0.35 }), color: '#c8282a' },
  ];
  for (let i = 0; i < 10; i += 1) {
    const turn = (i / 12) * Math.PI * 2 + 0.6;
    parts.push({ geometry: disc(0.008, 0.01, 8), matrix: place(Math.cos(turn) * 0.038, 0.068 + Math.sin(turn) * 0.038 * Math.sin(0.35), 0.055 + Math.sin(turn) * 0.038 * Math.cos(0.35), { rx: 0.35 }), color: '#3a3a3a' });
  }
  return thing(parts);
}

/** The handset: a bar with a cup at each end, along its own y (the ear end up). */
function handset() {
  return thing([
    { geometry: new THREE.CylinderGeometry(0.014, 0.014, 0.17, 10), matrix: place(0, 0, 0), color: '#c8282a' },
    { geometry: new THREE.CylinderGeometry(0.03, 0.022, 0.035, 14), matrix: place(0, 0.08, 0.018, { rx: Math.PI / 2 }), color: '#c8282a' },
    { geometry: new THREE.CylinderGeometry(0.03, 0.022, 0.035, 14), matrix: place(0, -0.08, 0.018, { rx: Math.PI / 2 }), color: '#c8282a' },
  ]);
}

/** A mobile phone, upright: a dark slab, its screen lit blue on the side away from the ear. */
function mobile() {
  return thing([
    { geometry: box(0.068, 0.14, 0.01), matrix: place(0, 0, 0), color: '#26292e' },
    { geometry: box(0.058, 0.118, 0.002), matrix: place(0, 0.002, 0.0055), color: '#5aa7ef' },
  ]);
}

/** A letter: a white envelope with a red stamp in its corner and a line of address. */
function envelope() {
  return thing([
    { geometry: box(0.16, 0.1, 0.006), matrix: place(0, 0, 0), color: '#f7f4ec' },
    { geometry: box(0.028, 0.032, 0.002), matrix: place(0.058, 0.028, 0.004), color: '#d63a2f' },
    { geometry: box(0.07, 0.006, 0.002), matrix: place(-0.01, -0.012, 0.004), color: '#4a5a7a' },
    { geometry: box(0.06, 0.006, 0.002), matrix: place(-0.015, -0.028, 0.004), color: '#4a5a7a' },
  ]);
}

/** A note of music, black: a round head, a stem and a flag. */
function note() {
  const head = new THREE.SphereGeometry(0.028, 12, 8);
  return thing([
    { geometry: head, matrix: place(0, 0, 0, { sy: 0.75, rz: 0.4 }), color: '#1d1d24' },
    { geometry: box(0.008, 0.11, 0.008), matrix: place(0.024, 0.055, 0), color: '#1d1d24' },
    { geometry: box(0.04, 0.012, 0.008), matrix: place(0.04, 0.104, 0, { rz: -0.5 }), color: '#1d1d24' },
  ], false);
}

/** A picture drawn in code onto a canvas, kept up to date by `draw(t)`. */
function screen(width, height, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return { canvas, g: canvas.getContext('2d'), texture, mesh };
}

/** The newspaper, held open: two pages side by side in a shallow V, printed on both sides. */
function newspaper() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 180;
  const g = canvas.getContext('2d');
  g.fillStyle = '#efece2'; g.fillRect(0, 0, 256, 180);
  for (const left of [0, 128]) {
    g.fillStyle = '#2a2a2a';
    g.fillRect(left + 10, 10, 108, 14);            // the headline
    g.fillStyle = '#7d8fa6';
    g.fillRect(left + 10, 32, 50, 40);             // a picture
    g.fillStyle = '#555';
    for (let row = 0; row < 14; row += 1) {
      const y = 34 + row * 9.5;
      if (y < 76) g.fillRect(left + 66, y, 52, 3); // beside the picture
      else g.fillRect(left + 10, y, row % 5 === 4 ? 60 : 108, 3);
    }
  }
  g.fillStyle = '#cfcabb'; g.fillRect(127, 0, 2, 180);
  const texture = new THREE.CanvasTexture(canvas);
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95, side: THREE.DoubleSide });
  const group = new THREE.Group();
  for (const s of [-1, 1]) {
    const page = new THREE.PlaneGeometry(0.27, 0.38);
    const uv = page.getAttribute('uv');
    for (let i = 0; i < uv.count; i += 1) uv.setX(i, s < 0 ? uv.getX(i) * 0.5 : 0.5 + uv.getX(i) * 0.5);
    const mesh = new THREE.Mesh(page, material);
    mesh.position.set(s * 0.13, 0, -0.03);
    mesh.rotation.y = -s * 0.22;
    mesh.userData.castShadow = true;
    mesh.userData.receiveShadow = false;
    group.add(mesh);
  }
  group.visible = false;
  return group;
}

/**
 * What stands still in the lane and is not a model: the phone booth (a yellow
 * back board and roof over a small table), the stool for the radio, the
 * cabinet under the television, the striped mat in front of it, and the
 * computer's table with the computer on it. One mesh.
 */
function furniture(plan) {
  const { booth, stool, tv, mat, desk, computer } = plan;
  const wood = '#7a4a2a', dark = '#5b3720';
  const parts = [];
  const legs = (x, z, w, d, h, turn = 0, colour = dark, r = 0.022) => {
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lx = sx * (w / 2 - r * 1.5), lz = sz * (d / 2 - r * 1.5);
      parts.push({ geometry: box(r * 2, h, r * 2), matrix: place(x + lx * Math.cos(turn) + lz * Math.sin(turn), h / 2, z - lx * Math.sin(turn) + lz * Math.cos(turn)), color: colour });
    }
  };

  // The phone booth: a table, a yellow board behind it, a roof over, and a red band with a white phone drawn on it.
  parts.push({ geometry: box(booth.deep, 0.04, booth.wide), matrix: place(booth.x, booth.top - 0.02, booth.z), color: wood });
  legs(booth.x, booth.z, booth.deep, booth.wide, booth.top - 0.04);
  const back = booth.x + booth.deep / 2 + 0.04;
  parts.push({ geometry: box(0.05, 2.1, 1.1), matrix: place(back, 1.05, booth.z), color: '#f2c230' });
  parts.push({ geometry: box(0.7, 0.05, 1.25), matrix: place(back - 0.3, 2.13, booth.z, { rz: -0.08 }), color: '#c8282a' });
  parts.push({ geometry: box(0.02, 0.32, 1.1), matrix: place(back - 0.035, 1.8, booth.z), color: '#c8282a' });
  // A white telephone on the red band: its handset over its body.
  parts.push({ geometry: box(0.01, 0.07, 0.16), matrix: place(back - 0.05, 1.76, booth.z), color: '#ffffff' });
  parts.push({ geometry: box(0.01, 0.04, 0.22), matrix: place(back - 0.05, 1.84, booth.z), color: '#ffffff' });
  parts.push({ geometry: box(0.01, 0.06, 0.04), matrix: place(back - 0.05, 1.82, booth.z - 0.1), color: '#ffffff' });
  parts.push({ geometry: box(0.01, 0.06, 0.04), matrix: place(back - 0.05, 1.82, booth.z + 0.1), color: '#ffffff' });

  // The stool the radio stands on.
  parts.push({ geometry: disc(0.2, 0.04, 20), matrix: place(stool.x, stool.top - 0.02, stool.z), color: wood });
  legs(stool.x, stool.z, 0.28, 0.28, stool.top - 0.04, 0.4, dark, 0.018);

  // The cabinet under the television, its doors and handles towards the room.
  const ct = tv.turn;
  parts.push({ geometry: box(0.92, tv.cabinet, 0.44), matrix: place(tv.x, tv.cabinet / 2, tv.z, { ry: ct }), color: '#8a5a34' });
  for (const s of [-1, 1]) {
    const lx = s * 0.22, lz = 0.225;
    parts.push({ geometry: box(0.4, tv.cabinet - 0.1, 0.01), matrix: place(tv.x + lx * Math.cos(ct) + lz * Math.sin(ct), tv.cabinet / 2, tv.z - lx * Math.sin(ct) + lz * Math.cos(ct), { ry: ct }), color: '#6f4426' });
    const hx = s * 0.04, hz = 0.235;
    parts.push({ geometry: box(0.015, 0.08, 0.015), matrix: place(tv.x + hx * Math.cos(ct) + hz * Math.sin(ct), tv.cabinet * 0.55, tv.z - hx * Math.sin(ct) + hz * Math.cos(ct), { ry: ct }), color: '#d6b25a' });
  }

  // The mat: stripes of red, yellow, green and blue, a cotton dari.
  const stripes = ['#c33a2c', '#e8b53a', '#2f8a5a', '#2c5fa8', '#c33a2c', '#e8b53a', '#2f8a5a', '#2c5fa8', '#c33a2c'];
  const each = mat.long / stripes.length;
  stripes.forEach((colour, i) => {
    const lx = -mat.long / 2 + each * (i + 0.5);
    parts.push({ geometry: box(each, 0.012, mat.wide), matrix: place(mat.x + lx * Math.cos(mat.turn), 0.008, mat.z - lx * Math.sin(mat.turn), { ry: mat.turn }), color: colour });
  });

  // The computer's table, end-on to the child.
  parts.push({ geometry: box(desk.deep, 0.04, desk.long), matrix: place(desk.x, desk.top - 0.02, desk.z), color: '#9a6a40' });
  legs(desk.x, desk.z, desk.deep, desk.long, desk.top - 0.04);
  // The computer: a grey screen on a foot, a keyboard in front of it, a mouse to its right.
  const t = computer.turn;
  const on = (lx, y, lz) => [computer.x + lx * Math.cos(t) + lz * Math.sin(t), computer.y + y, computer.z - lx * Math.sin(t) + lz * Math.cos(t)];
  parts.push({ geometry: box(0.52, 0.36, 0.04), matrix: place(...on(0, 0.32, -0.06), { ry: t }), color: '#2c2f35' });
  parts.push({ geometry: box(0.06, 0.13, 0.04), matrix: place(...on(0, 0.075, -0.09), { ry: t }), color: '#3a3d44' });
  parts.push({ geometry: box(0.24, 0.015, 0.16), matrix: place(...on(0, 0.008, -0.09), { ry: t }), color: '#3a3d44' });
  parts.push({ geometry: box(0.42, 0.022, 0.14), matrix: place(...on(0, 0.011, 0.17), { ry: t }), color: '#d9d9d4' });
  for (let row = 0; row < 4; row += 1) {
    parts.push({ geometry: box(0.38, 0.006, 0.022), matrix: place(...on(0, 0.024, 0.125 + row * 0.03), { ry: t }), color: '#a9aaa5' });
  }
  parts.push({ geometry: box(0.06, 0.03, 0.1), matrix: place(...on(0.3, 0.015, 0.17), { ry: t }), color: '#d9d9d4' });

  const mesh = thing(parts);
  mesh.userData.receiveShadow = true;
  mesh.visible = true;
  return mesh;
}

/* ------------------------------------------------------------ screens -- */

/** A cartoon on the television: a sun, hills, a house, and a red ball that bounces along. */
function cartoon(g, w, h, t) {
  g.fillStyle = '#7cc8f2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffd23a';
  g.beginPath(); g.arc(w * 0.8, h * (0.3 - 0.04 * Math.sin(t)), h * 0.12, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  const cloud = ((t * 12) % (w + 60)) - 30;
  for (const [dx, r] of [[0, 9], [10, 12], [22, 9]]) { g.beginPath(); g.arc(cloud + dx, h * 0.18, r, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#4fb04a';
  g.beginPath(); g.ellipse(w * 0.25, h, w * 0.45, h * 0.42, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3f9a3c';
  g.beginPath(); g.ellipse(w * 0.85, h, w * 0.4, h * 0.34, 0, 0, Math.PI * 2); g.fill();
  // A little house on the hill.
  g.fillStyle = '#f0e0b8'; g.fillRect(w * 0.16, h * 0.5, w * 0.16, h * 0.16);
  g.fillStyle = '#c8482f';
  g.beginPath(); g.moveTo(w * 0.14, h * 0.5); g.lineTo(w * 0.24, h * 0.38); g.lineTo(w * 0.34, h * 0.5); g.fill();
  g.fillStyle = '#6a4a2a'; g.fillRect(w * 0.22, h * 0.58, w * 0.04, h * 0.08);
  // The ball, bouncing across.
  const x = ((t * 34) % (w + 40)) - 20;
  const y = h * 0.82 - Math.abs(Math.sin(t * 3.2)) * h * 0.4;
  g.fillStyle = '#e8342d';
  g.beginPath(); g.arc(x, y, h * 0.07, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(x - h * 0.02, y - h * 0.025, h * 0.02, 0, Math.PI * 2); g.fill();
}

/** A dark screen: the set is off. */
function off(g, w, h) {
  g.fillStyle = '#1c2126'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a3138'; g.fillRect(w * 0.1, h * 0.1, w * 0.3, h * 0.08);
}

/**
 * The email on the computer: a white page with a blue bar, a letter being
 * written in lines, then at `sent` an envelope that flies off to the right and
 * a green tick.
 */
function email(g, w, h, t, sent) {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2f6fd0'; g.fillRect(0, 0, w, h * 0.14);
  g.fillStyle = '#ffffff'; g.fillRect(w * 0.04, h * 0.04, w * 0.06, h * 0.06);
  // The lines of the letter, written one after the other while she types.
  g.fillStyle = '#9aa3ae';
  const written = Math.max(0, Math.min(5, (t - 0.6) * 1.6));
  for (let i = 0; i < 5; i += 1) {
    const long = (i === 4 ? 0.45 : 0.8) * Math.max(0, Math.min(1, written - i));
    if (long > 0) g.fillRect(w * 0.08, h * (0.24 + i * 0.1), w * long, h * 0.04);
  }
  // The send button.
  g.fillStyle = t > sent - 0.25 && t < sent + 0.2 ? '#1a4fa0' : '#2f6fd0';
  g.fillRect(w * 0.7, h * 0.8, w * 0.22, h * 0.12);
  if (t > sent) {
    // The envelope, flying off and getting smaller.
    const k = clamp01((t - sent) / 1.4);
    const ex = w * (0.42 + 0.6 * k), ey = h * (0.5 - 0.25 * k), s = (1 - 0.6 * k) * w * 0.22;
    if (k < 1) {
      g.fillStyle = '#ffe9a8'; g.fillRect(ex - s / 2, ey - s * 0.32, s, s * 0.64);
      g.strokeStyle = '#c99a2a'; g.lineWidth = 2;
      g.strokeRect(ex - s / 2, ey - s * 0.32, s, s * 0.64);
      g.beginPath(); g.moveTo(ex - s / 2, ey - s * 0.32); g.lineTo(ex, ey + s * 0.05); g.lineTo(ex + s / 2, ey - s * 0.32); g.stroke();
    }
    if (t > sent + 1.2) {
      // The tick: it has gone.
      g.strokeStyle = '#1f9a3f'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(w * 0.42, h * 0.55); g.lineTo(w * 0.5, h * 0.66); g.lineTo(w * 0.64, h * 0.4); g.stroke();
    }
  }
}

/* ---------------------------------------------------------- component -- */

AFRAME.registerComponent('commlife', {
  schema: {
    /** What the people do on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = commPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;

    const root = new THREE.Group();
    this.root = root;
    this.undo = new THREE.Matrix4();
    const { phone, tv, computer } = this.plan;

    this.base = phoneBase();
    this.base.position.set(phone.x, phone.y, phone.z);
    this.base.rotation.y = -Math.PI / 2;
    this.base.visible = true;
    this.held = { handset: handset(), mobile: mobile(), letter: envelope(), paper: newspaper() };
    this.notes = Array.from({ length: NOTES }, note);
    this.stuff = furniture(this.plan);

    // The television's screen, on the front of the set (the model faces +z).
    this.tv = screen(160, 120, tv.screen.wide, tv.screen.high);
    const tvAt = new THREE.Group();
    tvAt.position.set(tv.x, tv.cabinet, tv.z);
    tvAt.rotation.y = tv.turn;
    this.tv.mesh.position.set(-0.085, tv.screen.up, tv.screen.out);
    tvAt.add(this.tv.mesh);
    off(this.tv.g, 160, 120);

    // The computer's screen, on the front of the grey screen drawn in `furniture`.
    this.pc = screen(192, 128, 0.46, 0.3);
    const pcAt = new THREE.Group();
    pcAt.position.set(computer.x, computer.y, computer.z);
    pcAt.rotation.y = computer.turn;
    this.pc.mesh.position.set(0, 0.32, -0.038);
    pcAt.add(this.pc.mesh);
    off(this.pc.g, 192, 128);

    root.add(this.base, this.stuff, tvAt, pcAt, ...Object.values(this.held), ...this.notes);
    this.el.setObject3D('life', root);

    const { people } = this.plan;
    fetchModels(this.el.sceneEl, ['girl', 'boy', 'woman']).then((models) => {
      if (this.left) return;
      const make = (kind, height, tone, own) => person(models, { kind, height, tone, own, wear: own }, true);
      this.people = {
        girl: make('girl', people.girl, 0, { top: '#f2c84b', bottom: '#2f9a7a' }),
        boy: make('boy', people.boy, 1, { top: '#3f7fd6', bottom: '#4a3a2c' }),
        aunty: make('woman', people.aunty, 3, {}),
        girl2: make('girl', people.girl2, 4, { top: '#e05a8a', bottom: '#3b4a8f' }),
        boy2: make('boy', people.boy2, 2, { top: '#3fa36b', bottom: '#5b4632' }),
      };
      this.gaits = {};
      for (const [who, made] of Object.entries(this.people)) {
        this.gaits[who] = gaitOf(made, { bounce: who === 'aunty' ? 0 : 0.4 });
        root.add(made.mesh);
      }
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const made of Object.values(this.people ?? {})) made.free();
    this.root.traverse((object) => {
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry.dispose();
      if (object.material !== flatMaterial()) {
        object.material.map?.dispose();
        object.material.dispose();
      }
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Show this person, standing at a place and facing a way. */
  at(who, x, z, facing, y = 0.02) {
    const made = this.people[who];
    made.mesh.visible = true;
    made.mesh.position.set(x, y, z);
    made.mesh.rotation.y = facing;
    return made;
  },

  /** Standing at ease, with a seed of their own so no two breathe as one. */
  idle(who, t) {
    const made = this.people[who];
    return stand(made, made.pose, t, who.length * 0.7);
  },

  /** Sitting cross-legged where they have been put. */
  seated(who, t) {
    const made = this.people[who];
    return sit(made, made.pose, t, who.length * 0.7);
  },

  /** Walking from one place to another, starting at second `from`; answers how far along (0 to 1). Once there they stand. */
  going(who, t, from, start, end, pace = PACE.walk) {
    const long = Math.hypot(end.x - start.x, end.z - start.z);
    const gone = Math.max(0, Math.min(long, (t - from) * pace));
    const k = long ? gone / long : 1;
    const made = this.at(who, lerp(start.x, end.x, k), lerp(start.z, end.z, k), Math.atan2(end.x - start.x, end.z - start.z));
    if (k > 0 && k < 1) walk(made, made.pose, gone, this.gaits[who], t, who.length);
    else stand(made, made.pose, t, who.length * 0.7);
    return k;
  },

  /** Turn a head to a place in the lane: `y` is how high. */
  gaze(who, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  /** Look at the child watching. */
  atChild(who, much = 1) { this.gaze(who, 0, 1.15, 0, much); },

  /** Look at another person's face. */
  atFace(who, other, much = 1) {
    const o = this.people[other];
    this.gaze(who, o.mesh.position.x, o.mesh.position.y + o.size.h * 0.9 + o.pose[AT.y], o.mesh.position.z, much);
  },

  /** Put a hand at a place in the lane. */
  reach(who, s, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  /** Put a figure in its pose, and work out where that leaves its bones. */
  pose(who) {
    const made = this.people[who];
    strike(made);
    made.mesh.updateWorldMatrix(true, true);
  },

  /** Where the middle of a hand is, in the lane. */
  hand(who, s, out) {
    const made = this.people[who], k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** A place in front of a person: `ahead` metres before them, `across` to their +x side, `y` up from the ground. */
  infront(who, ahead, across, y) {
    const { position, rotation } = this.people[who].mesh, f = rotation.y;
    return { x: position.x + Math.sin(f) * ahead + Math.cos(f) * across, y, z: position.z + Math.cos(f) * ahead - Math.sin(f) * across };
  },

  /** A hand up at the ear on side `s`, `much` of the way: a phone held to it. */
  toEar(who, s, much) {
    const made = this.people[who];
    const ear = this.infront(who, 0.06, s * 0.1, made.mesh.position.y + made.size.h * 0.86 + made.pose[AT.y]);
    this.reach(who, s, ear.x, ear.y, ear.z, much);
  },

  /** Talking: the head nodding a little and the free hand going round. */
  talking(who, t, much, s = 1) {
    if (much <= 0) return;
    const made = this.people[who], h = made.size.h;
    made.pose[AT.head] += 0.06 * Math.sin(t * 5.1) * much;
    if (s) {
      const to = this.infront(who, h * 0.22 + 0.03 * Math.sin(t * 3.3), s * h * 0.12, made.mesh.position.y + h * 0.55 + 0.05 * Math.sin(t * 4.1) + made.pose[AT.y]);
      this.reach(who, s, to.x, to.y, to.z, 0.85 * much);
    }
  },

  /** Hold a thing at a hand, upright. */
  holdAt(mesh, who, s) {
    mesh.visible = true;
    this.hand(who, s, mesh.position);
    mesh.quaternion.identity();
    return mesh;
  },

  /* ------------------------------------------------------- the pages -- */

  /** "Hello kids!": a girl and a boy, side by side, waving at the child. */
  hello(t) {
    const { girl, boy } = this.plan.spots.hello;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    wave(this.people.girl, this.people.girl.pose, t, 1, 1); this.atChild('girl');
    this.at('boy', boy.x, boy.z, boy.facing); this.idle('boy', t + 1.3);
    wave(this.people.boy, this.people.boy.pose, t + 0.4, during(t, 0.6, 99), -1); this.atChild('boy');
    this.pose('girl'); this.pose('boy');
  },

  /** "We write a letter and post it in the post box…": she walks to the box, holds the letter up to the slot and drops it in. */
  letter(t) {
    const { girl } = this.plan.spots.letter;
    const { postbox } = this.plan;
    const into = 4.0, gone = 4.7;
    const slot = { x: postbox.x + Math.sin(postbox.facing) * 0.27, y: postbox.slot, z: postbox.z + Math.cos(postbox.facing) * 0.27 };
    const k = this.going('girl', t, 0.3, girl.from, girl);
    const made = this.people.girl;
    const s = 1;
    if (k >= 1) {
      this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
      if (t < gone + 0.3) this.reach('girl', s, slot.x, slot.y - 0.02, slot.z, during(t, 2.6, gone + 0.3, 0.6));
      else wave(made, made.pose, t, during(t, gone + 0.8, 99), -1);
      if (t < gone + 0.6) this.gaze('girl', slot.x, slot.y, slot.z);
      else this.atChild('girl');
    } else {
      // Carrying it in front of her as she walks.
      const to = this.infront('girl', 0.22, s * 0.08, 0.68);
      this.reach('girl', s, to.x, to.y, to.z, 0.9);
    }
    this.pose('girl');

    if (t < into) {
      const held = this.holdAt(this.held.letter, 'girl', s);
      held.rotation.set(0, girl.facing, k >= 1 ? Math.PI / 2 * smooth((t - 2.6) / 0.8) : 0);
      held.scale.setScalar(1);
    } else if (t < gone) {
      // Into the slot, out of her hand.
      const m = smooth((t - into) / (gone - into));
      const held = this.held.letter;
      held.visible = true;
      held.position.set(slot.x - Math.sin(postbox.facing) * 0.18 * m, slot.y - 0.01, slot.z - Math.cos(postbox.facing) * 0.18 * m);
      held.rotation.set(0, postbox.facing, Math.PI / 2);
      held.scale.setScalar(1 - 0.6 * m);
    }
  },

  /** "We talk to people far away on the telephone…": she picks up the handset, puts it to her ear and talks. */
  telephone(t) {
    const { aunty } = this.plan.spots.telephone;
    const { phone } = this.plan;
    const pick = 1.2, up = 2.1;
    // Her left hand: the one on the child's side of her.
    const s = -1;
    const made = this.at('aunty', aunty.x, aunty.z, aunty.facing); this.idle('aunty', t);
    const cradle = { x: phone.x, y: phone.y + 0.12, z: phone.z };
    if (t < pick) this.reach('aunty', s, cradle.x, cradle.y, cradle.z, during(t, 0.3, 99, 0.7));
    else if (t < up) {
      const k = smooth((t - pick) / (up - pick));
      const ear = this.infront('aunty', 0.06, s * 0.1, made.size.h * 0.86);
      this.reach('aunty', s, lerp(cradle.x, ear.x, k), lerp(cradle.y, ear.y, k), lerp(cradle.z, ear.z, k));
    } else {
      this.toEar('aunty', s, 1);
      this.talking('aunty', t, during(t, up + 0.3, 99, 0.6), 1);
    }
    if (t < up + 0.5) this.gaze('aunty', phone.x, phone.y, phone.z, 0.8);
    else this.gaze('aunty', 0, 1.2, 0, 0.35 * during(t, up + 2.5, 99, 1));
    this.pose('aunty');

    const held = this.held.handset;
    if (t < pick) {
      held.visible = true;
      held.position.set(phone.x, phone.y + 0.125, phone.z);
      held.rotation.set(Math.PI / 2, 0, 0);
    } else {
      this.holdAt(held, 'aunty', s);
      // Tipped from lying in the cradle to standing at the ear.
      const k = smooth((t - pick) / (up - pick));
      held.rotation.set((1 - k) * Math.PI / 2, aunty.facing, 0);
    }
  },

  /** "A mobile phone goes with us everywhere…": he strolls across the lane, the phone at his ear, talking. */
  mobile(t) {
    const { boy } = this.plan.spots.mobile;
    // His right hand: walking to the left, that is the side the child sees.
    const s = 1;
    const k = this.going('boy', t, 0.4, boy.from, boy, PACE.stroll);
    const made = this.people.boy;
    if (k >= 1) {
      this.at('boy', boy.x, boy.z, Math.atan2(-boy.x, -boy.z)); this.idle('boy', t);
      this.atChild('boy', 0.6);
    }
    this.toEar('boy', s, 1);
    made.pose[AT.head] += 0.07 * Math.sin(t * 4.6);
    if (k >= 1) this.talking('boy', t, 1, -1);
    this.pose('boy');
    const held = this.holdAt(this.held.mobile, 'boy', s);
    held.rotation.set(0, made.mesh.rotation.y + Math.PI / 2, 0);
  },

  /** "We listen to songs and news on the radio.": she turns the knob, the music comes out, and she sways to it. */
  radio(t) {
    const { aunty } = this.plan.spots.radio;
    const { radio } = this.plan;
    const turned = 2.0;
    const made = this.at('aunty', aunty.x, aunty.z, aunty.facing, aunty.y); this.seated('aunty', t);
    const knob = {
      x: radio.x + Math.cos(radio.turn) * radio.knob.x + Math.sin(radio.turn) * 0.13,
      y: radio.y + radio.knob.y,
      z: radio.z - Math.sin(radio.turn) * radio.knob.x + Math.cos(radio.turn) * 0.13,
    };
    this.reach('aunty', 1, knob.x, knob.y, knob.z, during(t, 0.6, turned + 0.5, 0.6));
    if (t < turned + 0.6) this.gaze('aunty', knob.x, knob.y, knob.z);
    else {
      // Listening: the head going from side to side with the song, a smile at the child.
      made.pose[AT.head + 1] += 0.12 * Math.sin((t - turned) * 2.4) * during(t, turned + 0.6, 99, 0.8);
      this.atChild('aunty', 0.5);
    }
    this.pose('aunty');

    // The notes, out of the radio's front and up into the air, one after another.
    this.notes.forEach((mesh, i) => {
      const age = t - turned - i * 0.55;
      if (age < 0) return;
      const k = (age % 3.3) / 3.3;
      mesh.visible = true;
      mesh.position.set(radio.x + 0.18 * Math.sin(k * 5 + i) + 0.15 * k, radio.y + 0.38 + k * 1.1, radio.z + 0.12 + 0.08 * Math.cos(k * 4 + i));
      mesh.rotation.set(0, 0.3, 0.25 * Math.sin(age * 3));
      mesh.scale.setScalar(Math.min(1, k * 6, (1 - k) * 5) * 2.2);
    });
  },

  /** "On television we see and hear…": two children on the mat, watching a cartoon; now and then one points and laughs. */
  television(t) {
    const { boy2, girl2 } = this.plan.spots.television;
    const { tv } = this.plan;
    const screenAt = { x: tv.x + Math.sin(tv.turn) * 0.2, y: tv.cabinet + 0.25, z: tv.z + Math.cos(tv.turn) * 0.2 };
    for (const [who, spot, late] of [['boy2', boy2, 0], ['girl2', girl2, 1.3]]) {
      this.at(who, spot.x, spot.z, Math.atan2(screenAt.x - spot.x, screenAt.z - spot.z)); this.seated(who, t + late);
      this.gaze(who, screenAt.x, screenAt.y, screenAt.z);
      const made = this.people[who];
      // Pointing at the screen, and a laugh: the body rocks back.
      const point = during(t, 3.2 + late * 1.5, 5.0 + late * 1.5, 0.4);
      if (point > 0) this.reach(who, 1, lerp(spot.x, screenAt.x, 0.45), 0.6, lerp(spot.z, screenAt.z, 0.45), point);
      made.pose[AT.lean] -= 0.08 * point * (0.5 + 0.5 * Math.sin(t * 9));
      this.pose(who);
    }
    cartoon(this.tv.g, 160, 120, t);
    this.tv.texture.needsUpdate = true;
  },

  /** "We read the news in the newspaper…": grandmother on the charpai, the paper open in her hands, reading. */
  newspaper(t) {
    const { aunty } = this.plan.spots.newspaper;
    const made = this.at('aunty', aunty.x, aunty.z, aunty.facing, aunty.y); this.seated('aunty', t);
    const h = made.size.h;
    const open = smooth((t - 0.5) / 1.0);
    const y = aunty.y + h * 0.5;
    const middle = this.infront('aunty', 0.32, 0, y);
    for (const s of [1, -1]) {
      const edge = this.infront('aunty', 0.3, s * 0.24 * (0.45 + 0.55 * open), y - 0.02);
      this.reach('aunty', s, edge.x, edge.y, edge.z);
    }
    // Reading: the eyes along the lines, then down the page; a turn of the head to the child near the end.
    const look = this.infront('aunty', 0.32, 0.12 * Math.sin(t * 1.3), y + 0.05 - 0.04 * ((t * 0.4) % 1));
    if (t < 7) this.gaze('aunty', look.x, look.y, look.z);
    else this.atChild('aunty', during(t, 7, 99, 0.6));
    this.pose('aunty');
    const paper = this.held.paper;
    paper.visible = true;
    paper.position.set(middle.x, middle.y, middle.z);
    paper.rotation.set(-0.15, made.mesh.rotation.y + Math.PI, 0);
    paper.scale.set(0.45 + 0.55 * open, 1, 1);
  },

  /** "On a computer we can send an email…": she types, clicks send, and the letter flies off the screen. */
  computer(t) {
    const { girl } = this.plan.spots.computer;
    const { computer } = this.plan;
    const sent = 5.2;
    const ct = computer.turn;
    const on = (lx, y, lz) => ({ x: computer.x + lx * Math.cos(ct) + lz * Math.sin(ct), y: computer.y + y, z: computer.z - lx * Math.sin(ct) + lz * Math.cos(ct) });
    const keys = on(0, 0.04, 0.17), mouse = on(0.3, 0.04, 0.17), screenAt = on(0, 0.32, 0);
    this.at('girl', girl.x, girl.z, Math.atan2(keys.x - girl.x, keys.z - girl.z)); this.idle('girl', t);
    for (const s of [1, -1]) {
      // Typing: the hands on the keys, going up and down quickly, each on its own beat.
      const tap = 0.012 * Math.max(0, Math.sin(t * 13 + s)) * during(t, 0.6, sent - 1.0, 0.3);
      const key = on(s * 0.09 + 0.02 * Math.sin(t * 3 + s), 0.045 + tap, 0.18);
      if (s > 0 && t > sent - 1.0) {
        const k = smooth((t - sent + 1.0) / 0.6);
        this.reach('girl', s, lerp(key.x, mouse.x, k), lerp(key.y, mouse.y, k) - 0.008 * during(t, sent - 0.15, sent + 0.15, 0.1), lerp(key.z, mouse.z, k), during(t, 0.2, 99, 0.6));
      } else this.reach('girl', s, key.x, key.y, key.z, during(t, 0.2, 99, 0.6));
    }
    if (t < sent + 1.6) this.gaze('girl', screenAt.x, screenAt.y, screenAt.z);
    else this.atChild('girl', during(t, sent + 1.6, 99, 0.6));
    this.pose('girl');
    email(this.pc.g, 192, 128, t, sent);
    this.pc.texture.needsUpdate = true;
  },

  /** "…we talk face to face!": two friends in the lane, one talking while the other listens and nods, by turns. */
  talk(t) {
    const { girl, girl2 } = this.plan.spots.talk;
    const turn = (t % 5) < 2.5;
    for (const [who, spot, other, mine] of [['girl', girl, 'girl2', turn], ['girl2', girl2, 'girl', !turn]]) {
      this.at(who, spot.x, spot.z, spot.facing); this.idle(who, t);
      this.atFace(who, other);
      const made = this.people[who];
      if (mine) this.talking(who, t, 1, who === 'girl' ? 1 : -1);
      else made.pose[AT.head] += 0.1 * Math.max(0, Math.sin(t * 4.2));
      // At the end, both laugh and look at the child.
      if (t > 7.5) this.atChild(who, during(t, 7.5, 99, 0.5));
      this.pose(who);
    }
  },

  /** "…These are the means of communication!": all five in a row, waving. */
  bye(t) {
    this.plan.spots.bye.row.forEach(({ who, x, z }, i) => {
      this.at(who, x, z, -x * 0.12); this.idle(who, t + i);
      wave(this.people[who], this.people[who].pose, t + i * 0.37, during(t, 0.3 + i * 0.25, 99), i % 2 ? -1 : 1);
      this.atChild(who);
      this.pose(who);
    });
  },

  /* ------------------------------------------------------------ frames -- */

  /** A new page: blink the view dark for a moment, and keep showing the old one until it is dark. */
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
    if (!this.people) return;
    let into = stepSeconds();
    let act = this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))] ?? 'hello';
    if (!this.turned(act)) {
      act = this.shown;
      into = this.reached + (performance.now() - this.since) / 1000;
    } else if (act !== this.shown || into < this.reached) {
      // A new page: the screens go back to off until their page draws them.
      if (act !== this.shown) {
        off(this.tv.g, 160, 120); this.tv.texture.needsUpdate = true;
        off(this.pc.g, 192, 128); this.pc.texture.needsUpdate = true;
      }
      this.shown = act;
    }
    this.reached = into;
    this.since = performance.now();

    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    for (const made of Object.values(this.people)) made.mesh.visible = false;
    for (const mesh of [...Object.values(this.held), ...this.notes]) mesh.visible = false;
    this.held.letter.scale.setScalar(1);
    // The handset is in its cradle unless somebody has it.
    this.held.handset.visible = true;
    this.held.handset.position.set(this.plan.phone.x, this.plan.phone.y + 0.125, this.plan.phone.z);
    this.held.handset.rotation.set(Math.PI / 2, 0, 0);

    this[act](into);
  },
});
