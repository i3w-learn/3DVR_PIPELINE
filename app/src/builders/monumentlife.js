/**
 * Life round a monument: visitors strolling to and fro in front of it, and a
 * flock of pigeons wheeling over it. One of these stands at each monument of
 * the monuments lesson (tools/build/monuments.js), shown only on its step.
 *
 * Nothing here remembers anything: each frame every visitor and every bird
 * is placed from the lesson's clock alone, so a paused lesson holds still,
 * a step gone back to starts again, and thirty headsets agree.
 *
 * Params:
 *   walkers  "x1 z1 x2 z2 kind; …": each visitor walks from the first point to
 *            the second and back, for ever, from the entity, in metres.
 *            `kind` is woman, girl or boy.
 *   birds    how many pigeons (default 14)
 *   flock    "x y z" the middle of the circle they fly round, from the entity
 *   wide     how far out from that middle they fly, in metres (default 14)
 *   size     how big a pigeon is drawn, as a share of a real one (default 1.6):
 *            a real pigeon 20 m off is a dot.
 */

import { lessonSeconds } from './lesson-seconds.js';
import { gaitOf, stand, walk } from './people-moves.js';
import { strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
/** How fast visitors stroll, in metres a second. */
const PACE = 0.7;
/** What visitors wear, in turn. */
const CLOTHES = [
  { top: '#c2264b', bottom: '#e9a92b' }, { top: '#2f6db5', bottom: '#3b3b3b' },
  { top: '#f2c230', bottom: '#2f9a7a' }, { top: '#7a3fb0', bottom: '#e8e2d4' },
  { top: '#e46a2c', bottom: '#27335c' }, { top: '#f4f1e6', bottom: '#8a2c2c' },
];
const HEIGHT = { woman: 1.58, girl: 1.05, boy: 1.12 };

/** Showing: the object and everything it hangs from. */
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** A pigeon as two meshes: a grey body, and the two wings that flap. */
function pigeon(size) {
  const body = new THREE.Mesh(mergeParts([
    { geometry: new THREE.SphereGeometry(0.09, 10, 8), matrix: place(0, 0, 0, { sz: 1.9 }), color: '#8c929c' },
    { geometry: new THREE.SphereGeometry(0.055, 8, 6), matrix: place(0, 0.05, 0.17), color: '#6f7784' },
    { geometry: new THREE.ConeGeometry(0.014, 0.04, 6), matrix: place(0, 0.045, 0.235, { rx: Math.PI / 2 }), color: '#3a3330' },
    { geometry: new THREE.BoxGeometry(0.11, 0.015, 0.12), matrix: place(0, 0, -0.2), color: '#4f5560' },
  ]), flatMaterial());
  const wing = (s) => ({ geometry: new THREE.BoxGeometry(0.26, 0.012, 0.13), matrix: place(s * 0.14, 0, 0), color: '#9aa1ab' });
  const left = new THREE.Mesh(mergeParts([wing(-1)]), flatMaterial());
  const right = new THREE.Mesh(mergeParts([wing(1)]), flatMaterial());
  const bird = new THREE.Group();
  bird.add(body, left, right);
  bird.scale.setScalar(size);
  for (const mesh of [body, left, right]) { mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; }
  return { bird, left, right };
}

AFRAME.registerComponent('monumentlife', {
  schema: {
    walkers: { type: 'string', default: '' },
    birds: { type: 'int', default: 14 },
    flock: { type: 'vec3', default: { x: 0, y: 18, z: -30 } },
    wide: { type: 'number', default: 14 },
    size: { type: 'number', default: 1.6 },
  },

  init() {
    this.root = new THREE.Group();
    this.el.setObject3D('life', this.root);

    this.birds = Array.from({ length: this.data.birds }, (_, i) => {
      const one = pigeon(this.data.size);
      // Each bird its own circle, height and speed, so the flock never moves as one.
      one.seed = i;
      one.out = this.data.wide * (0.55 + 0.45 * ((i * 0.618) % 1));
      one.up = (((i * 0.37) % 1) - 0.5) * 5;
      one.speed = (0.35 + 0.2 * ((i * 0.29) % 1)) * (i % 5 === 0 ? -1 : 1);
      one.start = (i / this.data.birds) * TAU;
      this.root.add(one.bird);
      return one;
    });

    this.walkers = this.data.walkers.split(';').map((line) => line.trim()).filter(Boolean).map((line, i) => {
      const [x1, z1, x2, z2, kind = 'woman'] = line.split(/\s+/);
      return { from: { x: +x1, z: +z1 }, to: { x: +x2, z: +z2 }, kind, i };
    });
    const kinds = [...new Set(this.walkers.map((w) => w.kind))];
    if (!kinds.length) return;
    fetchModels(this.el.sceneEl, kinds).then((models) => {
      if (this.left) return;
      for (const w of this.walkers) {
        w.made = person(models, { kind: w.kind, height: HEIGHT[w.kind] ?? 1.5, tone: w.i, own: CLOTHES[w.i % CLOTHES.length], wear: CLOTHES[w.i % CLOTHES.length] }, true);
        w.gait = gaitOf(w.made, { bounce: w.kind === 'woman' ? 0.1 : 0.4 });
        this.root.add(w.made.mesh);
      }
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', this.root);
    });
  },

  remove() {
    this.left = true;
    for (const w of this.walkers ?? []) w.made?.free();
    this.root.traverse((object) => { if (object.isMesh && !object.isSkinnedMesh && object.material === flatMaterial()) object.geometry.dispose(); });
    this.el.removeObject3D('life');
  },

  tick() {
    if (!showing(this.el)) return;
    const T = lessonSeconds();
    const { flock } = this.data;

    for (const one of this.birds) {
      const turn = one.start + T * one.speed;
      const out = one.out * (1 + 0.12 * Math.sin(T * 0.4 + one.seed));
      one.bird.position.set(flock.x + Math.cos(turn) * out, flock.y + one.up + 0.8 * Math.sin(T * 0.7 + one.seed * 1.3), flock.z + Math.sin(turn) * out * 0.7);
      // Facing the way it flies round, banked into the turn.
      const way = one.speed > 0 ? 1 : -1;
      one.bird.rotation.set(0, -turn - (way > 0 ? 0 : Math.PI), way * 0.35);
      // Flapping, with now and then a glide.
      const glide = Math.sin(T * 0.5 + one.seed * 2.1) > 0.55;
      const flap = glide ? 0.12 : 0.75 * Math.sin(T * 14 + one.seed);
      one.left.rotation.z = -flap;
      one.right.rotation.z = flap;
    }

    for (const w of this.walkers) {
      const made = w.made;
      if (!made) continue;
      const long = Math.hypot(w.to.x - w.from.x, w.to.z - w.from.z) || 1;
      // There, a pause to look up at the monument, and back: one round trip.
      const rest = 3;
      const round = 2 * (long / PACE + rest);
      const t = (T + w.i * 7.3) % round;
      const leg = round / 2;
      const back = t >= leg;
      const into = back ? t - leg : t;
      const [a, b] = back ? [w.to, w.from] : [w.from, w.to];
      const k = Math.min(1, (into * PACE) / long);
      made.mesh.visible = true;
      made.mesh.position.set(a.x + (b.x - a.x) * k, 0.02, a.z + (b.z - a.z) * k);
      made.mesh.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      if (k < 1) walk(made, made.pose, k * long + (back ? long : 0), w.gait, T, w.i);
      else {
        // At the end, turned to the monument and looking up at it.
        made.mesh.rotation.y = Math.PI;
        stand(made, made.pose, T, w.i * 0.7);
      }
      strike(made);
    }
  },
});
