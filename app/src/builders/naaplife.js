/**
 * The people of the market row in the measurement lesson, and what they
 * measure on each step, each one really doing it as the voice counts:
 * a girl measures a low table with hand spans (five); a boy walks a durrie
 * step by step (six); Didi lays a metre ruler along the carpenter's plank
 * and runs her finger along it (one metre); Didi puts a melon on a hanging
 * balance against a feather (the melon's side goes down), then puts apples
 * on the other pan one by one until the beam is level (four); and the girl
 * fills a jug cup by cup (four). Each count comes up as a number in the air
 * where it was counted.
 *
 * The market row itself (app/stages/naapbazaar.json) is a place. This is
 * what goes on in it, and the things that move or change: the table, the
 * plank and the counter (drawn here so the people's hands meet them), the
 * balance and its pans, the ruler, the jug and its water, the cups, the
 * melon, the feather and the apples, the marks and the numbers.
 *
 * As in commlife.js, nothing here remembers anything: each frame every
 * figure is asked "it is second 3 of the step called `cups`, where are you
 * and what are you doing?", and the answer is a sum. So a paused lesson
 * holds still, a step gone back to starts again, and thirty headsets agree.
 * Each step is one page, and between two pages the view blinks (`turned`).
 *
 * Where everything stands and when it happens is naap-plan.js.
 */

import { ACTS, BEAT, naapPlan } from './naap-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, stand, walk, wave } from './people-moves.js';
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

/** Library models the builder moves itself, and how big each is made (metres, its longest side). */
const MODELS = { melon: 'realwatermelon', apple: 'realapple', feather: 'realfeather' };

const v = new THREE.Vector3();
/** A turn that lays a standing thing down along +x, flat side up. */
const LIE = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));

/** A small thing made of plain colours, as one mesh, casting a shadow. */
function thing(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.castShadow = shadow;
  mesh.userData.receiveShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const disc = (r, h, n = 20) => new THREE.CylinderGeometry(r, r, h, n);

/* ------------------------------------------------------------- things -- */

/** The still things the people use: the low table, the plank on its trestles, the counter, the balance's stand. */
function furniture(plan) {
  const { table, plank, counter, balance } = plan;
  const wood = '#9a6a3c', dark = '#6e4726', pale = '#c79a62';
  const parts = [];
  // The low table: a top and four legs.
  parts.push({ geometry: box(table.long, 0.04, table.deep), matrix: place(table.x, table.top - 0.02, table.z), color: pale });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push({ geometry: box(0.04, table.top - 0.04, 0.04), matrix: place(table.x + sx * (table.long / 2 - 0.05), (table.top - 0.04) / 2, table.z + sz * (table.deep / 2 - 0.05)), color: dark });
  }
  // The carpenter's plank on two trestles (an A of legs and a bar each).
  parts.push({ geometry: box(plank.long, plank.thick, plank.wide), matrix: place(plank.x, plank.top - plank.thick / 2, plank.z), color: '#d8b27a' });
  for (const sx of [-1, 1]) {
    const x = plank.x + sx * (plank.long / 2 - 0.2);
    const h = plank.top - plank.thick;
    parts.push({ geometry: box(0.06, 0.06, 0.5), matrix: place(x, h - 0.03, plank.z), color: dark });
    for (const sz of [-1, 1]) {
      parts.push({ geometry: box(0.05, h, 0.05), matrix: place(x, h / 2, plank.z + sz * 0.17, { rx: sz * 0.22 }), color: dark });
    }
  }
  // Shavings and a block on the plank's far end: a carpenter has been at it.
  parts.push({ geometry: box(0.16, 0.08, 0.09), matrix: place(plank.x + plank.long / 2 - 0.12, plank.top + 0.04, plank.z - 0.05), color: wood });
  // The grocer's counter: a wooden box with a darker top.
  parts.push({ geometry: box(counter.long, counter.top - 0.04, counter.deep), matrix: place(counter.x, (counter.top - 0.04) / 2, counter.z), color: '#b5763a' });
  parts.push({ geometry: box(counter.long + 0.06, 0.04, counter.deep + 0.06), matrix: place(counter.x, counter.top - 0.02, counter.z), color: dark });
  // Planks along its front, so it reads as made of wood.
  for (let i = 1; i < 6; i += 1) {
    parts.push({ geometry: box(0.012, counter.top - 0.1, 0.004), matrix: place(counter.x - counter.long / 2 + (i * counter.long) / 6, (counter.top - 0.04) / 2, counter.z + counter.deep / 2 + 0.002), color: dark });
  }
  // The balance's stand: a base block, the post, and the pivot at its top.
  parts.push({ geometry: box(0.3, 0.04, 0.16), matrix: place(balance.x, counter.top + 0.02, balance.z), color: '#3d3d40' });
  parts.push({ geometry: disc(0.018, balance.post, 10), matrix: place(balance.x, counter.top + balance.post / 2, balance.z), color: '#b8862b' });
  parts.push({ geometry: box(0.06, 0.06, 0.04), matrix: place(balance.x, counter.top + balance.post, balance.z), color: '#8a6420' });
  return thing(parts);
}

/** The beam of the balance, turning about its middle, with the needle that stands straight up when it is level. */
function beam(plan) {
  const { arm } = plan.balance;
  const mesh = thing([
    { geometry: box(arm * 2 + 0.04, 0.026, 0.026), matrix: place(0, 0, 0.03), color: '#c9952f' },
    { geometry: box(0.014, 0.2, 0.012), matrix: place(0, 0.1, 0.04), color: '#d33a2c' },
    { geometry: disc(0.022, 0.03, 12), matrix: place(0, 0, 0.03, { rx: Math.PI / 2 }), color: '#8a6420' },
  ]);
  return mesh;
}

/** A pan hanging by three strings from a hook: its top at 0, the pan `hang` below. */
function pan(plan) {
  const { hang, pan: r } = plan.balance;
  const parts = [
    { geometry: new THREE.CylinderGeometry(r, r * 0.82, 0.025, 24), matrix: place(0, -hang, 0), color: '#c9952f' },
    { geometry: new THREE.TorusGeometry(0.014, 0.004, 6, 12), matrix: place(0, -0.012, 0), color: '#8a6420' },
  ];
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const x = Math.cos(a) * r * 0.95, z = Math.sin(a) * r * 0.95;
    const long = Math.hypot(x, hang, z);
    const tilt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-x, hang, -z).normalize());
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x / 2, -hang / 2, z / 2), tilt, new THREE.Vector3(1, 1, 1));
    parts.push({ geometry: new THREE.CylinderGeometry(0.0025, 0.0025, long, 4), matrix: m, color: '#5a4a3a' });
  }
  return thing(parts);
}

/** A metre ruler: yellow wood with black marks every centimetre and a number every ten. */
function ruler(plan) {
  const { long, wide } = plan.ruler;
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 144;
  const g = canvas.getContext('2d');
  g.fillStyle = '#f4c430'; g.fillRect(0, 0, 2048, 144);
  g.fillStyle = '#1d1d1d';
  const margin = 24, run = 2048 - margin * 2;
  for (let cm = 0; cm <= 100; cm += 1) {
    const x = margin + (cm / 100) * run;
    const tall = cm % 10 === 0 ? 60 : cm % 5 === 0 ? 40 : 24;
    g.fillRect(x - 2, 0, 4, tall);
    if (cm % 10 === 0) {
      g.font = 'bold 56px sans-serif';
      g.textAlign = 'center';
      g.fillText(String(cm), Math.min(Math.max(x, 40), 2008), 126);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const top = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.7 });
  const side = new THREE.MeshStandardMaterial({ color: '#d9a620', roughness: 0.7 });
  // The marks are on the top face (+y).
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(long + 0.03, 0.008, wide), [side, side, top, side, side, side]);
  mesh.castShadow = true;
  mesh.userData.castShadow = true;
  // Box top-face UVs run along x, so the canvas lies the right way round from the child's side.
  return mesh;
}

/** A clear jug with a handle, and the water in it (scaled to how full it is). */
function jug(plan) {
  const { high, r } = plan.jug;
  const group = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.32, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, high, 28, 1, true), glass);
  wall.position.y = high / 2;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 28), glass);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.004;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(high * 0.28, 0.009, 8, 16, Math.PI), glass);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(r + 0.005, high * 0.55, 0);
  // Marks up the side, one for each cup: the child can count them as the water passes.
  const marks = [1, 2, 3, 4].map((i) => {
    const mark = new THREE.Mesh(box(0.03, 0.005, 0.004), new THREE.MeshBasicMaterial({ color: '#1c64c4' }));
    mark.position.set(-r * 0.35, (high * 0.88 * i) / 4, r * 0.93);
    return mark;
  });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.86, 1, 24), new THREE.MeshStandardMaterial({ color: '#3a8fd8', transparent: true, opacity: 0.78, roughness: 0.2 }));
  water.userData.castShadow = false;
  group.add(water, wall, floor, handle, ...marks);
  for (const mesh of [wall, floor, handle]) { mesh.userData.castShadow = false; mesh.castShadow = false; }
  return { group, water };
}

/** A steel tumbler with water in it: open at the top, its base at 0. */
function tumbler() {
  const group = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: '#cfd5da', metalness: 0.75, roughness: 0.28, side: THREE.DoubleSide });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.033, 0.105, 18, 1, true), steel);
  wall.position.y = 0.0525;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(0.033, 18), steel);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.003;
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.038, 18), new THREE.MeshStandardMaterial({ color: '#3a8fd8', roughness: 0.2 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.088;
  for (const mesh of [wall, floor]) { mesh.castShadow = true; mesh.userData.castShadow = true; }
  group.add(wall, floor, water);
  return { group, water };
}

/** The stream of water from a tipped cup into the jug: a thin blue rod, set each frame. */
function stream() {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 1, 8), new THREE.MeshStandardMaterial({ color: '#4aa3f0', transparent: true, opacity: 0.85 }));
  mesh.userData.castShadow = false;
  return mesh;
}

/** A flat coloured mark: a hand span's strip on the table, or a footprint on the durrie. */
function mark(w, d, color) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.userData.castShadow = false;
  return mesh;
}

/** A number in the air: a round yellow badge with the count on it, facing the child. Its text is set by `write`. */
function badge(size = 0.2, wide = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 128 * wide;
  canvas.height = 128;
  const texture = new THREE.CanvasTexture(canvas);
  if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size * wide, size), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, depthWrite: false }));
  mesh.userData.castShadow = false;
  mesh.renderOrder = 5;
  mesh.visible = false;
  let written = null;
  mesh.write = (text) => {
    if (text === written) return;
    written = text;
    const g = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#ffd43b';
    g.strokeStyle = '#7a4b00';
    g.lineWidth = 8;
    g.beginPath();
    if (wide === 1) g.arc(w / 2, h / 2, h / 2 - 6, 0, Math.PI * 2);
    else g.roundRect(6, 6, w - 12, h - 12, h / 2 - 6);
    g.fill();
    g.stroke();
    g.fillStyle = '#2b1a00';
    g.font = `bold ${wide === 1 ? 84 : 72}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4);
    texture.needsUpdate = true;
  };
  return mesh;
}

/** How big a badge is `since` seconds after it came up: a pop, then still. */
const popped = (since) => (since < 0 ? 0 : since > 0.4 ? 1 : since < 0.22 ? (since / 0.22) * 1.25 : 1.25 - ((since - 0.22) / 0.18) * 0.25);

/* ---------------------------------------------------------- component -- */

AFRAME.registerComponent('naaplife', {
  schema: {
    /** What the people do on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = naapPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;
    const plan = this.plan;
    const { balance, counter, jug: jugAt, table } = plan;

    const root = new THREE.Group();
    this.root = root;
    this.undo = new THREE.Matrix4();

    this.stuff = furniture(plan);
    // The balance: the beam turns at the top of the post; the pans hang from its ends.
    this.pivot = new THREE.Vector3(balance.x, counter.top + balance.post, balance.z);
    this.beam = beam(plan);
    this.beam.position.copy(this.pivot);
    this.pans = [pan(plan), pan(plan)];
    this.rule = ruler(plan);
    const made = jug(plan);
    this.jug = made.group;
    this.water = made.water;
    this.jug.position.set(jugAt.x, table.top, jugAt.z);
    this.tumblers = plan.cups.map(() => tumbler());
    this.stream = stream();
    this.spans = Array.from({ length: BEAT.span.count }, () => mark(plan.span * 0.9, 0.045, '#d6336c'));
    this.feet = Array.from({ length: BEAT.steps.count }, () => mark(0.09, 0.2, '#e8590c'));
    this.badges = {
      span: Array.from({ length: BEAT.span.count }, () => badge(0.17)),
      steps: Array.from({ length: BEAT.steps.count }, () => badge(0.2)),
      count: badge(0.22),
      metre: badge(0.24, 2.6),
    };
    this.badges.metre.write('1 metre');
    this.badges.span.forEach((b, i) => b.write(String(i + 1)));
    this.badges.steps.forEach((b, i) => b.write(String(i + 1)));

    root.add(this.stuff, this.beam, ...this.pans, this.rule, this.jug, this.stream, ...this.tumblers.map((c) => c.group),
      ...this.spans, ...this.feet, ...this.badges.span, ...this.badges.steps, this.badges.count, this.badges.metre);
    this.el.setObject3D('life', root);

    // The melon, the apples and the feather: library models, fetched once.
    this.fruit = {};
    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    const fetchOne = (name, model, size, copies = 1) => loader.load(`assets/models/${model}.glb`, (gltf) => {
      if (this.left) return;
      const bounds = new THREE.Box3().setFromObject(gltf.scene);
      const dims = bounds.getSize(new THREE.Vector3());
      const s = size / Math.max(dims.x, dims.y, dims.z);
      const made = [];
      for (let i = 0; i < copies; i += 1) {
        const scene = i ? gltf.scene.clone(true) : gltf.scene;
        scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.userData.castShadow = true; } });
        const holder = new THREE.Group();
        // Sat on its base, its middle over the holder's spot.
        scene.scale.setScalar(s);
        scene.position.set(-(bounds.min.x + dims.x / 2) * s, -bounds.min.y * s, -(bounds.min.z + dims.z / 2) * s);
        holder.add(scene);
        holder.visible = false;
        holder.userData.dims = dims.clone().multiplyScalar(s);
        root.add(holder);
        made.push(holder);
      }
      this.fruit[name] = copies === 1 ? made[0] : made;
    }, undefined, (error) => console.warn(`[naaplife] no ${model}: ${error?.message ?? error}`));
    fetchOne('melon', MODELS.melon, plan.melon.size);
    fetchOne('apples', MODELS.apple, plan.apple, BEAT.weigh.count);
    fetchOne('feather', MODELS.feather, 0.3);

    const { people } = plan;
    fetchModels(this.el.sceneEl, ['girl', 'boy', 'woman']).then((models) => {
      if (this.left) return;
      const make = (kind, height, tone, own) => person(models, { kind, height, tone, own, wear: own }, true);
      this.people = {
        girl: make('girl', people.girl, 2, { top: '#f06595', bottom: '#2f6f9a' }),
        boy: make('boy', people.boy, 1, { top: '#f2c84b', bottom: '#4a3a2c' }),
        didi: make('woman', people.didi, 3, {}),
      };
      this.gaits = {};
      for (const [who, figure] of Object.entries(this.people)) {
        this.gaits[who] = gaitOf(figure, who === 'boy' ? { stride: plan.step * 2, bounce: 0.3 } : { bounce: 0.3 });
        root.add(figure.mesh);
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
      object.geometry?.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material || material === flatMaterial()) continue;
        material.map?.dispose();
        material.dispose();
      }
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Show this person, standing at a place and facing a way. */
  at(who, x, z, facing = 0, y = 0.02) {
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

  /** Turn a head to a place: `y` is how high. */
  gaze(who, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  /** Look at the child watching. */
  atChild(who, much = 1) { this.gaze(who, 0, 1.15, 0, much); },

  /** Put a hand at a place in the market row. */
  reach(who, s, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  /** Bend forward at the hips, `much` radians, to reach something low. */
  bend(who, much) {
    const p = this.people[who].pose;
    p[AT.lean] += much;
    p[AT.head] += much * 0.4;
  },

  /** Put a figure in its pose, and work out where that leaves its bones. */
  pose(who) {
    strike(this.people[who]);
    this.people[who].mesh.updateWorldMatrix(true, true);
  },

  /** Where the middle of a hand is, in the market row. */
  hand(who, s, out) {
    const made = this.people[who], k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** Show a badge over a place, popped up `since` seconds ago (nothing before it comes). */
  pop(mesh, x, y, z, since) {
    if (since < 0) return;
    mesh.visible = true;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(Math.max(0.001, popped(since)));
    mesh.lookAt(0, 1.15, 0.6);
  },

  /** Where the balance's beam ends are for a tilt (+ is the left end down), and the pans hung from them. */
  hangPans(tilt) {
    const { arm } = this.plan.balance;
    this.beam.rotation.z = tilt;
    const ends = [-1, 1].map((s) => ({
      x: this.pivot.x + s * arm * Math.cos(tilt),
      y: this.pivot.y + s * arm * Math.sin(tilt),
      z: this.pivot.z + 0.03,
    }));
    this.pans.forEach((one, i) => one.position.set(ends[i].x, ends[i].y, ends[i].z));
    // Where a thing sits on each pan.
    const { hang } = this.plan.balance;
    return ends.map((end) => ({ x: end.x, y: end.y - hang + 0.013, z: end.z }));
  },

  /** A fruit model at a place (if it has come). */
  put(model, x, y, z, turn = 0) {
    if (!model) return;
    model.visible = true;
    model.position.set(x, y, z);
    model.rotation.set(0, turn, 0);
  },

  /** The feather, lying flat on something at a place. */
  lay(x, y, z) {
    const feather = this.fruit.feather;
    if (!feather) return;
    feather.visible = true;
    // Its length (the model's up) along x, its width along z, flat side up; centred on the spot.
    feather.quaternion.setFromRotationMatrix(LIE);
    const long = feather.userData.dims?.y ?? 0.3;
    feather.position.set(x - long / 2, y + 0.012, z);
  },

  /** Where an apple sits on a pan: four in a little square. */
  appleOn(spot, i) {
    const d = this.plan.apple * 0.48;
    return { x: spot.x + (i % 2 ? d : -d), y: spot.y, z: spot.z + (i < 2 ? d * 0.6 : -d * 0.6) };
  },

  /** Where an apple waits in the basket. */
  appleIn(i) {
    const { basket, apple } = this.plan;
    return { x: basket.x + (i % 2 ? 0.05 : -0.05), y: this.plan.counter.top + 0.1 + (i < 2 ? 0 : apple * 0.4), z: basket.z + (i < 2 ? 0.04 : -0.03) };
  },

  /* ------------------------------------------------------- the pages -- */

  /** "Hello kids!": the three of them in a row, waving. */
  hello(t) {
    const { spots } = this.plan;
    ['girl', 'boy', 'didi'].forEach((who, i) => {
      const at = spots.hello[who];
      const made = this.at(who, at.x, at.z, -at.x * 0.15); this.idle(who, t + i);
      wave(made, made.pose, t + i * 0.4, during(t, 0.4 + i * 0.3, 99), i % 2 ? -1 : 1);
      this.atChild(who);
      this.pose(who);
    });
    this.tableSet(0, -1);
    this.balanceSet('empty');
  },

  /** "…This is a hand span. One, two, three, four, five. The table is five spans long." */
  span(t) {
    const { table, span, spots } = this.plan;
    const { first, every, count } = BEAT.span;
    const girl = spots.span.girl;
    this.at('girl', girl.x, girl.z, 0); this.idle('girl', t);
    this.bend('girl', 0.42 * during(t, 1.6, first + every * count + 0.6, 0.6));
    const left = table.x - table.long / 2;
    const edge = table.z - table.deep / 2 + 0.07;
    // Which span the hand is on: it lifts and lands one span along every
    // beat, landing on span i just as "i" is said (k = i).
    const k = Math.max(0, Math.min(count - 1, (t - first) / every));
    const base = Math.floor(k), frac = k - base;
    const move = base >= count - 1 ? 0 : clamp01((frac - 0.45) / 0.55);
    const along = base + smooth(move);
    const x = left + span * (along + 0.5);
    const y = table.top + 0.025 + 0.06 * Math.sin(Math.PI * move);
    const s = x < girl.x ? -1 : 1;
    this.reach('girl', s, x, y, edge, during(t, 2.2, first + every * count + 0.5, 0.6));
    this.gaze('girl', x, table.top, edge);
    if (t > first + every * count + 0.8) this.atChild('girl', smooth(t - first - every * count - 0.8));
    this.pose('girl');
    for (let i = 0; i < count; i += 1) {
      const since = t - (first + i * every);
      const mx = left + span * (i + 0.5);
      if (since >= 0) {
        this.spans[i].visible = true;
        this.spans[i].position.set(mx, table.top + 0.002, table.z + 0.08);
      }
      this.pop(this.badges.span[i], mx, table.top + 0.3, table.z + 0.1, since);
    }
    this.tableSet(0, -1, true);
  },

  /** "We can measure with our feet. One, two … six. The durrie is six steps long." */
  steps(t) {
    const { durrie, step, walkFrom, spots } = this.plan;
    const { off, every, count } = BEAT.steps;
    const z = spots.steps.boy.z;
    const pace = step / every;
    const long = step * count;
    const gone = Math.max(0, Math.min(long, (t - off) * pace));
    const done = gone >= long;
    const x = walkFrom + gone;
    if (!done) {
      const made = this.at('boy', x, z, Math.PI / 2);
      if (gone > 0) walk(made, made.pose, gone, this.gaits.boy, t, 3); else this.idle('boy', t);
      this.gaze('boy', x + 0.6, 0.02, z, 0.6);
    } else {
      const turn = smooth((t - off - long / pace) / 0.6);
      this.at('boy', x, z, (Math.PI / 2) * (1 - turn)); this.idle('boy', t);
      this.atChild('boy', turn);
    }
    this.pose('boy');
    for (let i = 0; i < count; i += 1) {
      const lands = off + (i + 1) * every;
      const fx = walkFrom + step * (i + 1) - 0.06;
      if (t >= lands) {
        this.feet[i].visible = true;
        this.feet[i].position.set(fx, 0.03, durrie.z + (i % 2 ? -0.08 : 0.08));
        this.feet[i].rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      }
      this.pop(this.badges.steps[i], fx, 1.6, durrie.z + 0.1, t - lands);
    }
    this.tableSet(0, -1);
    this.balanceSet('empty');
  },

  /** "…So we use a ruler. The ruler says this plank is one metre long." */
  ruler(t) {
    const { plank, ruler, spots } = this.plan;
    const { lay, run, metre } = BEAT.ruler;
    const didi = spots.ruler.didi;
    this.at('didi', plank.x, didi.z, 0); this.idle('didi', t);
    const front = plank.z + plank.wide / 2 + 0.006;
    const down = smooth((t - lay[0]) / (lay[1] - lay[0]));
    // Held across her front, tipped to the child, then stood on its edge against the front of the plank.
    const cx = plank.x;
    const cy = lerp(1.02, plank.top - ruler.wide / 2 + 0.012, down);
    const cz = lerp(didi.z + 0.34, front, down);
    this.rule.visible = true;
    this.rule.position.set(cx, cy, cz);
    this.rule.rotation.set(lerp(0.9, Math.PI / 2, down), 0, 0);
    this.bend('didi', 0.35 * during(t, lay[0] - 0.2, run[1] + 0.4, 0.5));
    const holding = t < lay[1] + 0.2;
    if (holding) {
      for (const s of [-1, 1]) this.reach('didi', s, cx + s * 0.38, cy + 0.02, cz, 1);
    } else {
      // Her finger runs along the ruler from 0 to 100.
      const k = smooth((t - run[0]) / (run[1] - run[0]));
      const fx = plank.x - ruler.long / 2 + ruler.long * k;
      const s = fx < plank.x ? -1 : 1;
      this.reach('didi', s, fx, plank.top - 0.01, front + 0.03, during(t, run[0] - 0.5, run[1] + 0.3, 0.4));
      this.gaze('didi', fx, plank.top, front);
      if (t > run[1] + 0.3) this.atChild('didi', smooth(t - run[1] - 0.3));
    }
    this.pose('didi');
    this.pop(this.badges.metre, plank.x, plank.top + 0.42, plank.z + 0.25, t - metre);
    this.tableSet(0, -1);
    this.balanceSet('empty');
  },

  /** "This is a balance. The melon is heavy, so its side goes down. The feather is light, so its side goes up." */
  balance(t) {
    const { melon, spots, counter } = this.plan;
    const { pick, onPan, tip } = BEAT.balance;
    const didi = spots.balance.didi;
    this.at('didi', didi.x, didi.z, 0); this.idle('didi', t);
    const tilt = this.plan.balance.most * smooth((t - tip[0]) / (tip[1] - tip[0]));
    const on = this.hangPans(tilt);
    this.lay(on[1].x, on[1].y, on[1].z);
    const s = -1;
    const rest = { x: melon.x, y: counter.top, z: melon.z };
    let m;
    if (t < pick) {
      m = rest;
      this.reach('didi', s, rest.x, rest.y + 0.12, rest.z, during(t, pick - 0.8, 99, 0.5));
    } else if (t < onPan) {
      const k = smooth((t - pick) / (onPan - pick));
      m = { x: lerp(rest.x, on[0].x, k), y: lerp(rest.y, on[0].y, k) + 0.18 * Math.sin(Math.PI * k), z: lerp(rest.z, on[0].z, k) };
      this.reach('didi', s, m.x, m.y + 0.12, m.z);
    } else {
      m = on[0];
      this.reach('didi', s, m.x, m.y + 0.12, m.z, 1 - smooth((t - onPan) / 0.5));
      if (t > onPan + 0.8) this.atChild('didi', smooth(t - onPan - 0.8));
    }
    if (t < onPan + 0.8) this.gaze('didi', m.x, m.y, m.z);
    this.pose('didi');
    this.put(this.fruit.melon, m.x, m.y, m.z, 0.4);
    this.tableSet(0, -1);
    this.applesWait(0);
  },

  /** "How many apples weigh the same as the melon? One, two, three, four. Now both sides are level…" */
  weigh(t) {
    const { spots, balance } = this.plan;
    const { first, every, count } = BEAT.weigh;
    const didi = spots.weigh.didi;
    this.at('didi', didi.x, didi.z, 0); this.idle('didi', t);
    // How many are on, and how far along the one that is going.
    const k = (t - first) / every;
    const landed = Math.max(0, Math.min(count, Math.floor(k) + 1));
    const settle = k < 0 ? 0 : smooth((k - Math.floor(k)) / 0.45);
    const onBefore = Math.max(0, landed - 1);
    const weight = k < 0 ? 0 : Math.min(count, onBefore + settle);
    const tilt = balance.most * (1 - weight / count);
    const on = this.hangPans(tilt);
    this.put(this.fruit.melon, on[0].x, on[0].y, on[0].z, 0.4);
    const apples = this.fruit.apples ?? [];
    let carried = null;
    for (let i = 0; i < count; i += 1) {
      const lands = first + i * every;
      const from = this.appleIn(i), to = this.appleOn(on[1], i);
      const lift = lands - 0.75;
      let p;
      if (t < lift) p = from;
      else if (t < lands) {
        const m = smooth((t - lift) / 0.75);
        p = { x: lerp(from.x, to.x, m), y: lerp(from.y, to.y, m) + 0.15 * Math.sin(Math.PI * m), z: lerp(from.z, to.z, m) };
        carried = p;
      } else p = to;
      this.put(apples[i], p.x, p.y, p.z, i * 1.3);
    }
    const s = 1;
    if (carried) this.reach('didi', s, carried.x, carried.y + 0.07, carried.z);
    else if (t < first + every * (count - 1) + 0.2) {
      const next = this.appleIn(Math.min(count - 1, Math.max(0, landed)));
      this.reach('didi', s, next.x, next.y + 0.08, next.z, during(t, first - 1.4, 99, 0.5) * 0.7);
    }
    const gazeAt = carried ?? on[1];
    if (t < first + every * count) this.gaze('didi', gazeAt.x, gazeAt.y, gazeAt.z);
    else this.atChild('didi', smooth(t - first - every * count));
    this.pose('didi');
    const shown = Math.max(0, Math.min(count, Math.floor((t - first) / every) + 1));
    if (shown > 0) {
      this.badges.count.write(String(shown));
      this.pop(this.badges.count, on[1].x, on[1].y + 0.36, on[1].z + 0.05, t - (first + (shown - 1) * every));
    }
    this.tableSet(0, -1);
  },

  /** "How much water does the jug hold? … One, two, three, four. The jug holds four cups of water!" */
  cups(t) {
    const { spots, cups, jug: jugAt, table } = this.plan;
    const { first, every, count } = BEAT.cups;
    const girl = spots.cups.girl;
    this.at('girl', girl.x, girl.z, 0); this.idle('girl', t);
    this.bend('girl', 0.25 * during(t, first - 1, first + every * count, 0.6));
    const k = (t - first) / every;
    const i = Math.floor(k);
    const busy = k >= 0 && i < count;
    const phase = busy ? (k - i) * every : 0;
    let full = Math.max(0, Math.min(count, i));
    let pouring = -1;
    let level = full;
    const over = { x: jugAt.x - 0.09, y: table.top + jugAt.high + 0.1, z: jugAt.z };
    const s = 1;
    for (let c = 0; c < count; c += 1) {
      const cup = this.tumblers[c];
      const home = { x: cups[c].x, y: table.top, z: cups[c].z };
      cup.group.position.set(home.x, home.y, home.z);
      cup.group.rotation.set(0, 0, 0);
      cup.water.visible = c >= full && !(busy && c === i && phase > 0.75);
    }
    if (busy) {
      const cup = this.tumblers[i];
      const home = { x: cups[i].x, y: table.top, z: cups[i].z };
      let p = home, tip = 0;
      if (phase < 0.3) {
        this.reach('girl', s, home.x, home.y + 0.06, home.z, smooth(phase / 0.3));
      } else if (phase < 0.6) {
        const m = smooth((phase - 0.3) / 0.3);
        p = { x: lerp(home.x, over.x, m), y: lerp(home.y, over.y, m), z: lerp(home.z, over.z, m) };
      } else if (phase < 1.1) {
        p = over;
        tip = 1.9 * smooth((phase - 0.6) / 0.3);
        if (phase > 0.72) {
          pouring = i;
          level = i + smooth((phase - 0.72) / 0.36);
        }
      } else {
        const m = smooth((phase - 1.1) / 0.3);
        p = { x: lerp(over.x, home.x, m), y: lerp(over.y, home.y, m), z: lerp(over.z, home.z, m) };
        tip = 1.9 * (1 - smooth((phase - 1.1) / 0.15));
      }
      if (phase >= 0.3) {
        cup.group.position.set(p.x, p.y, p.z);
        cup.group.rotation.set(0, 0, -tip);
        this.reach('girl', s, p.x, p.y + 0.06, p.z);
      }
      if (phase >= 1.1) level = i + 1;
      this.gaze('girl', jugAt.x, table.top + 0.1, jugAt.z);
    } else if (k >= count) {
      level = count;
      this.atChild('girl', smooth(t - first - every * count));
    } else {
      this.gaze('girl', cups[0].x, table.top, cups[0].z, 0.6);
    }
    this.pose('girl');
    // The water in the jug, up to the mark of the cups poured so far.
    const high = jugAt.high * 0.88 * clamp01(level / count);
    this.water.visible = high > 0.002;
    this.water.scale.y = Math.max(0.001, high);
    this.water.position.y = high / 2 + 0.004;
    this.jug.visible = true;
    // The stream, from the lip of the tipped cup down to the water.
    this.stream.visible = pouring >= 0;
    if (pouring >= 0) {
      this.root.updateWorldMatrix(true, true);
      const lip = v.set(0.04, 0.1, 0).applyMatrix4(this.tumblers[pouring].group.matrixWorld).applyMatrix4(this.undo);
      const bottom = table.top + high + 0.004;
      const tall = Math.max(0.01, lip.y - bottom);
      this.stream.position.set(lip.x, bottom + tall / 2, lip.z);
      this.stream.scale.set(1, tall, 1);
    }
    const shown = Math.max(0, Math.min(count, Math.floor((t - first - 0.9) / every) + 1));
    if (shown > 0) {
      this.badges.count.write(String(shown));
      this.pop(this.badges.count, jugAt.x, table.top + jugAt.high + 0.32, jugAt.z + 0.05, t - (first + 0.9 + (shown - 1) * every));
    }
    for (const cup of this.tumblers) cup.group.visible = true;
    this.balanceSet('empty');
  },

  /** "Spans, steps and a ruler tell us how long…": all three in a row, waving. */
  bye(t) {
    this.plan.spots.bye.row.forEach(({ who, x, z }, i) => {
      const made = this.at(who, x, z, -x * 0.12); this.idle(who, t + i);
      wave(made, made.pose, t + i * 0.37, during(t, 0.3 + i * 0.25, 99), i % 2 ? -1 : 1);
      this.atChild(who);
      this.pose(who);
    });
    this.tableSet(BEAT.cups.count, BEAT.cups.count);
    // The balance as it was left: the melon against four apples, level.
    const on = this.hangPans(0);
    this.put(this.fruit.melon, on[0].x, on[0].y, on[0].z, 0.4);
    (this.fruit.apples ?? []).forEach((apple, i) => { const p = this.appleOn(on[1], i); this.put(apple, p.x, p.y, p.z, i * 1.3); });
    this.rule.visible = true;
    const { plank, ruler } = this.plan;
    this.rule.position.set(plank.x, plank.top - ruler.wide / 2 + 0.012, plank.z + plank.wide / 2 + 0.006);
    this.rule.rotation.set(Math.PI / 2, 0, 0);
  },

  /* ------------------------------------------------- set pieces at rest -- */

  /** The table's jug and cups: `poured` cups already in the jug. `-1` cups means the cups are put away (only the jug). */
  tableSet(poured, cupsOut, hideJug = false) {
    const { cups, table, jug: jugAt } = this.plan;
    this.jug.visible = !hideJug;
    const high = jugAt.high * 0.88 * clamp01(poured / BEAT.cups.count);
    this.water.visible = high > 0.002;
    this.water.scale.y = Math.max(0.001, high);
    this.water.position.y = high / 2 + 0.004;
    this.tumblers.forEach((cup, c) => {
      cup.group.visible = !hideJug;
      cup.group.position.set(cups[c].x, table.top, cups[c].z);
      cup.group.rotation.set(0, 0, 0);
      cup.water.visible = c >= poured;
    });
    if (cupsOut === -1 && hideJug) this.tumblers.forEach((cup) => { cup.group.visible = false; });
  },

  /** The balance at rest: empty and level, or as `balance` leaves it. */
  balanceSet(how) {
    this.hangPans(0);
    if (how === 'empty') {
      const { melon, counter } = this.plan;
      this.put(this.fruit.melon, melon.x, counter.top, melon.z, 0.4);
      this.applesWait(0);
    }
  },

  /** The apples in the basket, from the `from`th on. */
  applesWait(from) {
    (this.fruit.apples ?? []).forEach((apple, i) => {
      if (i < from) return;
      const p = this.appleIn(i);
      this.put(apple, p.x, p.y, p.z, i * 1.3);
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
      this.shown = act;
    }
    this.reached = into;
    this.since = performance.now();

    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    for (const made of Object.values(this.people)) made.mesh.visible = false;
    const hide = [this.stream, this.rule, ...this.spans, ...this.feet, ...this.badges.span, ...this.badges.steps, this.badges.count, this.badges.metre];
    for (const mesh of hide) mesh.visible = false;
    if (this.fruit.feather) this.fruit.feather.visible = false;

    this[act](into);
  },
});
