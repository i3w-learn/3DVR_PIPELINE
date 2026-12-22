/**
 * Children who show the words of a grammar lesson, and the few things they
 * handle: the naming words lesson on a railway platform
 * (tools/build/namingwords.js) and the describing words lesson at the zoo
 * (tools/build/describingwords.js).
 *
 * It is a small cousin of actionlife.js. A lesson tool writes, for each act
 * (one act a step, in step order), who stands where and what they do:
 *
 *   wave   wave at the child (two hands taking turns if `both`)
 *   stand  stand at ease, looking at `at` (or at the child)
 *   point  point at `at` from second `from` on, and look at it
 *   happy  jump for joy again and again, clapping between jumps, smiling at the child
 *   pat    pat the soft pillow: it squashes under the hand and springs back
 *   knock  knock on a hard thing at `at`: the hand comes down and stops dead
 *   kick   kick the ball at second `from`: it rolls away to `ball.to`, spinning, and slows
 *   clap   clap from second `from` on, smiling at the child
 *   walk   from second `from`, walk from where they stand to `to` [x, z] at
 *          `pace` m/s (0.75), then stand there facing the way they went;
 *          `hold` puts both hands on the straps of a school bag
 *
 * The sight words lesson (tools/build/sightwords.js) uses clap and walk.
 *
 * As in actionlife.js nothing here remembers anything: each frame is a sum
 * of the step's second (lesson-seconds.js), so a paused lesson holds still
 * and thirty headsets agree. Between two pages the view blinks (`turned`).
 *
 * Params:
 *   acts   the acts, in step order, space-separated
 *   plan   JSON: { acts: { <act>: [{ who, x, z, face, do, at, from, both }] },
 *                  pillow: { x, y, z, turn }, ball: { from: [x, z], to: [x, z] } }
 *          `face` is degrees: 0 looks at +z (towards a child at the middle).
 *          `who` is boy, girl, boy2 or girl2.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, gaitOf, hop, kick, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
const DEG = Math.PI / 180;

/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
const HEIGHT = { boy: 1.16, girl: 1.1, boy2: 1.12, girl2: 1.06 };
const WEAR = {
  boy: { top: '#e8473f', bottom: '#2f3a5c' },
  girl: { top: '#f2c84b', bottom: '#2f9a7a' },
  boy2: { top: '#3fa36b', bottom: '#5b4632' },
  girl2: { top: '#e05a8a', bottom: '#3b4a8f' },
};
const TONE = { boy: 1, girl: 0, boy2: 2, girl2: 4 };

const eye = new THREE.Vector3();
const hand = new THREE.Vector3();

/** A soft white pillow with a blue cotton cover's piping: its origin is the middle of its underside. */
function pillowMesh() {
  const body = new THREE.SphereGeometry(0.5, 28, 14);
  body.scale(0.62, 0.17, 0.42);
  body.translate(0, 0.085, 0);
  const mesh = new THREE.Mesh(mergeParts([
    { geometry: body, matrix: place(0, 0, 0), color: '#f7f3ea' },
    { geometry: new THREE.TorusGeometry(0.29, 0.012, 6, 40), matrix: new THREE.Matrix4().makeScale(1.06, 0.72, 1).premultiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).setPosition(0, 0.085, 0), color: '#5b8fd6' },
  ]), flatMaterial());
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = true;
  mesh.visible = false;
  return mesh;
}

/** A child's red rubber ball with a yellow band round it: its origin is its middle. */
function ballMesh() {
  const R = 0.11;
  const mesh = new THREE.Mesh(mergeParts([
    { geometry: new THREE.SphereGeometry(R, 24, 16), matrix: place(0, 0, 0), color: '#d9302b' },
    { geometry: new THREE.TorusGeometry(R * 1.0, R * 0.13, 6, 32), matrix: new THREE.Matrix4(), color: '#f3c623' },
  ]), flatMaterial());
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  mesh.userData.radius = R;
  mesh.visible = false;
  return mesh;
}

AFRAME.registerComponent('wordfolk', {
  schema: {
    acts: { type: 'string', default: 'hello' },
    plan: { type: 'string', default: '{}' },
  },

  init() {
    this.plan = JSON.parse(this.data.plan || '{}');
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;
    this.root = new THREE.Group();
    this.undo = new THREE.Matrix4();
    this.pillow = pillowMesh();
    this.ball = ballMesh();
    this.root.add(this.pillow, this.ball);
    this.el.setObject3D('life', this.root);

    const wanted = new Set();
    for (const list of Object.values(this.plan.acts ?? {})) for (const one of list) wanted.add(one.who);
    fetchModels(this.el.sceneEl, ['girl', 'boy']).then((models) => {
      if (this.left) return;
      this.people = {};
      for (const who of wanted) {
        const made = person(models, { kind: who.replace(/\d$/, ''), height: HEIGHT[who] ?? 1.1, tone: TONE[who] ?? 0, own: WEAR[who], wear: WEAR[who] }, true);
        made.mesh.visible = false;
        this.people[who] = made;
        this.root.add(made.mesh);
      }
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', this.root);
    });
  },

  remove() {
    this.left = true;
    for (const made of Object.values(this.people ?? {})) made.free();
    for (const mesh of [this.pillow, this.ball]) mesh.geometry.dispose();
    this.el.removeObject3D('life');
  },

  /** Where the child's eyes are now, in the land (they may have been walked to a scene). */
  child() {
    const rig = document.querySelector('#rig')?.object3D;
    if (!rig) return eye.set(0, 1.15, 0);
    rig.getWorldPosition(eye);
    eye.y = 1.15;
    return eye.applyMatrix4(this.undo);
  },

  gaze(made, x, y, z, much = 1) {
    const p = made.pose, at = made.mesh.position, f = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(f) - dz * Math.sin(f), dx * Math.sin(f) + dz * Math.cos(f), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  reach(made, s, x, y, z, much = 1) {
    const at = made.mesh.position, f = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, made.pose, s, dx * Math.cos(f) - dz * Math.sin(f), y - at.y, dx * Math.sin(f) + dz * Math.cos(f), much);
  },

  /** One child, doing their part of a page, `t` seconds in; `i` is which of the page's children. */
  perform(one, t, i) {
    const made = this.people[one.who];
    if (!made) return;
    made.mesh.visible = true;
    made.mesh.position.set(one.x, 0.02, one.z);
    made.mesh.rotation.set(0, (one.face ?? 0) * DEG, 0);
    const p = made.pose;
    const seed = one.who.length * 0.7 + i;
    const from = one.from ?? 0.6;
    const at = one.at ?? null;
    const kid = this.child();
    stand(made, p, t + i, seed);

    switch (one.do) {
      case 'wave':
        wave(made, p, t + i * 0.37, during(t, 0.3 + i * 0.3, 99), i % 2 ? -1 : 1);
        if (one.both) wave(made, p, t + 0.3, during(t, 3.2, 99), i % 2 ? 1 : -1);
        this.gaze(made, kid.x, kid.y, kid.z);
        break;
      case 'point':
        if (at) {
          this.reach(made, one.hand ?? 1, at[0], at[1], at[2], during(t, from, (one.to ?? 99), 0.5));
          this.gaze(made, at[0], at[1], at[2]);
        }
        break;
      case 'happy': {
        // A jump for joy, a clap, a jump, a clap.
        const every = 1.6, into = t - from;
        const cycle = into < 0 ? -1 : into % every;
        if (cycle >= 0 && cycle < 0.85) {
          hop(made, p, cycle / 0.85, t, seed);
          const part = cycle / 0.85;
          const up = part > 0.25 && part < 0.75 ? Math.sin(((part - 0.25) / 0.5) * Math.PI) : 0;
          made.mesh.position.y += 0.14 * up;
        } else if (cycle >= 0.85) {
          clap(made, p, t, during(cycle, 0.9, every - 0.05, 0.12), 3);
        }
        this.gaze(made, kid.x, kid.y, kid.z, 0.8);
        break;
      }
      case 'pat': {
        const pil = this.plan.pillow;
        const beat = 1.1, into = t - from;
        const cycle = into < 0 ? 0 : (into % beat) / beat;
        // Hand up, then down into the pillow, then up.
        const down = into < 0 ? 0 : Math.sin(cycle * Math.PI) ** 2;
        const press = Math.max(0, down - 0.55) / 0.45;
        this.reach(made, 1, pil.x, pil.y + 0.2 - 0.12 * down, pil.z, during(t, from - 0.4, 99, 0.4));
        this.gaze(made, pil.x, pil.y, pil.z);
        this.squash = into < 0 ? 0 : press;
        break;
      }
      case 'knock': {
        if (!at) break;
        const beat = 0.75, into = t - from;
        const cycle = into < 0 ? 0 : (into % beat) / beat;
        // Up slowly, down fast, and stopped dead: a hard thing does not give.
        const lift = into < 0 ? 0.12 : cycle < 0.7 ? 0.12 * smooth(cycle / 0.7) : 0.12 * (1 - (cycle - 0.7) / 0.3);
        this.reach(made, 1, at[0], at[1] + lift, at[2], during(t, from - 0.5, 99, 0.4));
        this.gaze(made, at[0], at[1], at[2]);
        break;
      }
      case 'clap':
        clap(made, p, t, during(t, from, 99, 0.3), 2);
        this.gaze(made, kid.x, kid.y, kid.z, 0.8);
        break;
      case 'walk': {
        if (!one.to) break;
        const [tx, tz] = one.to;
        const long = Math.hypot(tx - one.x, tz - one.z);
        const pace = one.pace ?? 0.75;
        const gone = Math.min(long, Math.max(0, (t - from) * pace));
        const k = long ? gone / long : 1;
        made.mesh.position.set(one.x + (tx - one.x) * k, 0.02, one.z + (tz - one.z) * k);
        // Turned the way they are going, from the first step on.
        made.mesh.rotation.set(0, t > from - 0.4 ? Math.atan2(tx - one.x, tz - one.z) : (one.face ?? 0) * DEG, 0);
        if (gone > 0 && gone < long) {
          const hold = Boolean(one.hold);
          made.gaits ??= {};
          made.gaits[hold] ??= gaitOf(made, { hold });
          walk(made, p, gone, made.gaits[hold], t, seed);
        }
        break;
      }
      case 'kick': {
        const { ball } = this.plan;
        const part = (t - from) / 0.9;
        // The kick itself: the foot drawn back and swung through.
        if (part > 0 && part < 1) kick(made, made.pose, part, t, seed, 1);
        const hit = from + 0.45;
        this.rollBall(ball, t - hit);
        const b = this.ball.position;
        this.gaze(made, b.x, b.y, b.z, 0.9);
        break;
      }
      default: {
        if (at) this.gaze(made, at[0], at[1], at[2]);
        else this.gaze(made, kid.x, kid.y, kid.z);
      }
    }
    strike(made);
    made.mesh.updateWorldMatrix(true, true);
  },

  /** The ball: at the kicker's foot until `since` 0, then rolling, slowing, to its place. */
  rollBall(ball, since) {
    const R = this.ball.userData.radius;
    const [fx, fz] = ball.from, [tx, tz] = ball.to;
    const long = Math.hypot(tx - fx, tz - fz);
    const TIME = ball.time ?? 2.6;
    const k = since <= 0 ? 0 : 1 - (1 - clamp01(since / TIME)) ** 2;
    this.ball.visible = true;
    this.ball.position.set(fx + (tx - fx) * k, R, fz + (tz - fz) * k);
    // Rolling, not sliding: it turns as far as it goes.
    const axis = new THREE.Vector3(tz - fz, 0, -(tx - fx)).normalize();
    this.ball.quaternion.setFromAxisAngle(axis, (k * long) / R);
  },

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
    let act = this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))] ?? this.acts[0];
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
    this.ball.visible = false;
    this.squash = 0;

    const list = this.plan.acts?.[act] ?? [];
    list.forEach((one, i) => this.perform(one, into, i));

    // The pillow, on the pages that pat it: squashed flat and wide under the hand, round again after.
    const pil = this.plan.pillow;
    this.pillow.visible = Boolean(pil && list.some((one) => one.do === 'pat'));
    if (this.pillow.visible) {
      const s = this.squash ?? 0;
      this.pillow.position.set(pil.x, pil.y, pil.z);
      this.pillow.rotation.set(0, (pil.turn ?? 0) * DEG, 0);
      this.pillow.scale.set(1 + 0.08 * s, 1 - 0.45 * s, 1 + 0.08 * s);
    }
  },
});
