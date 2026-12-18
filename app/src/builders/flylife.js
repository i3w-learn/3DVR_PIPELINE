/**
 * What the "things that fly" lesson needs and no model brings with it
 * (tools/build/thingsthatfly.js):
 *
 *   rotorblur     the spinning blades of a helicopter. The helicopter model
 *                 is one solid piece, its blades included and still; a
 *                 helicopter whose blades stand still is not flying. This
 *                 hangs a pair of thin dark blades and the pale blur they
 *                 make over the model's own, and turns them fast. It is put
 *                 INTO the helicopter (found by id), so it goes wherever the
 *                 helicopter's part (perform.js) takes it.
 *   rocketlaunch  a rocket going up from its pad: it stands with smoke
 *                 boiling out under it, lifts off at `lift` seconds and goes
 *                 up faster and faster, a flame under it and a long column of
 *                 white smoke left standing behind. It moves the rocket (found
 *                 by id) itself, because the smoke has to know where the
 *                 rocket was at every moment.
 *
 *   kiteflyer     a child flying a kite: standing, both hands up in front
 *                 holding the string, tugging it now and then, head up to
 *                 the kite. The school's real boy (schoollife.js) in his
 *                 own clothes, his arms posed by people-rig.js: the bare
 *                 model stands in the T-pose it was made in, which is not
 *                 how anybody holds a kite.
 *
 * All three run on the step's own clock (lesson-seconds.js), so every headset sees
 * the rocket leave the pad at the same moment, and the teacher's Pause holds
 * it in the air.
 */

import { seeded } from './random.js';
import { lessonSeconds, stepSeconds } from './lesson-seconds.js';
import { stand, strike } from './people-moves.js';
import { AT, grasp } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

function noShadow(mesh) {
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

/** One soft round puff, painted once: white in the middle, nothing at the edge. */
let puffPicture = null;
function puffTexture() {
  if (puffPicture) return puffPicture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const pen = canvas.getContext('2d');
  const glow = pen.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.5, 'rgba(255,255,255,0.6)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  pen.fillStyle = glow;
  pen.fillRect(0, 0, size, size);
  puffPicture = new THREE.CanvasTexture(canvas);
  return puffPicture;
}

/* ---------------------------------------------------------------- rotorblur */

AFRAME.registerComponent('rotorblur', {
  schema: {
    /** The id of the helicopter it spins on. */
    of: { type: 'string', default: '' },
    /** Where the hub is, in the helicopter model's own metres (before it is scaled). */
    hub: { type: 'vec3', default: { x: 0, y: 3, z: 0 } },
    /** Metres from the hub to a blade's tip, in the model's own metres. */
    radius: { type: 'number', default: 4 },
    /** Turns a second. */
    speed: { type: 'number', default: 5 },
    /** The tail rotor: where its hub is and how long a blade is (0: none). */
    tail: { type: 'vec3', default: { x: 0, y: 0, z: 0 } },
    tailRadius: { type: 'number', default: 0 },
  },

  init() {
    this.rig = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: '#1f2226', roughness: 0.6, metalness: 0.2, transparent: true, opacity: 0.55 });
    const blur = new THREE.MeshBasicMaterial({ color: '#cfd6dc', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    const { radius, hub } = this.data;

    this.main = new THREE.Group();
    this.main.position.set(hub.x, hub.y, hub.z);
    const blade = new THREE.BoxGeometry(radius * 2, radius * 0.01, radius * 0.045);
    for (let i = 0; i < 2; i += 1) {
      const one = noShadow(new THREE.Mesh(blade, dark));
      one.rotation.y = (i * Math.PI) / 2;
      this.main.add(one);
    }
    const disc = noShadow(new THREE.Mesh(new THREE.CircleGeometry(radius, 48), blur));
    disc.rotation.x = -Math.PI / 2;
    disc.renderOrder = 5;
    this.main.add(disc);
    this.rig.add(this.main);

    if (this.data.tailRadius > 0) {
      const { tail, tailRadius } = this.data;
      this.tailRotor = new THREE.Group();
      this.tailRotor.position.set(tail.x, tail.y, tail.z);
      const small = new THREE.BoxGeometry(tailRadius * 0.12, tailRadius * 2, tailRadius * 0.03);
      for (let i = 0; i < 2; i += 1) {
        const one = noShadow(new THREE.Mesh(small, dark));
        one.rotation.x = (i * Math.PI) / 2;
        this.tailRotor.add(one);
      }
      const tailDisc = noShadow(new THREE.Mesh(new THREE.CircleGeometry(tailRadius, 24), blur));
      tailDisc.rotation.y = Math.PI / 2;
      this.tailRotor.add(tailDisc);
      this.rig.add(this.tailRotor);
    }
    this.host = null;
  },

  tick() {
    if (!this.host) {
      const heli = document.getElementById(this.data.of);
      if (!heli) return;
      this.host = heli;
      heli.object3D.add(this.rig);
    }
    // Shown with the helicopter, hidden with it: and with this object, so a
    // step that shows the helicopter without its blades is still possible.
    this.rig.visible = this.el.object3D.visible;
    if (!showing(this.host)) return;
    const turn = stepSeconds() * this.data.speed * Math.PI * 2;
    this.main.rotation.y = turn;
    if (this.tailRotor) this.tailRotor.rotation.x = turn * 1.6;
  },

  remove() {
    this.rig.removeFromParent();
    this.rig.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
  },
});

/* ------------------------------------------------------------- rocketlaunch */

AFRAME.registerComponent('rocketlaunch', {
  schema: {
    /** The id of the rocket model it lifts. */
    of: { type: 'string', default: '' },
    /** Second of the step at which it leaves the pad. */
    lift: { type: 'number', default: 3 },
    /** How fast it speeds up, metres a second each second. */
    pull: { type: 'number', default: 9 },
    /** How tall the rocket is, in metres as it stands: where its tail is, below its middle. */
    tall: { type: 'number', default: 30 },
    /** How many puffs of smoke it leaves behind, and how big a puff is when it is made. */
    puffs: { type: 'int', default: 90 },
    size: { type: 'number', default: 7 },
    /** Seconds a puff of the column stays before it is gone. */
    life: { type: 'number', default: 22 },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const random = seeded(this.data.seed);
    this.group = new THREE.Group();
    this.puffs = [];
    for (let i = 0; i < this.data.puffs; i += 1) {
      const material = new THREE.SpriteMaterial({ map: puffTexture(), color: '#f4f1ec', transparent: true, opacity: 0, depthWrite: false });
      const sprite = noShadow(new THREE.Sprite(material));
      sprite.renderOrder = 6;
      this.group.add(sprite);
      this.puffs.push({ sprite, x: random() - 0.5, z: random() - 0.5, grow: 0.7 + random() * 0.7, shade: 0.85 + random() * 0.15 });
    }
    // The flame: a long bright drop under the tail that flickers, white-hot in its heart.
    const flameMaterial = new THREE.MeshBasicMaterial({ color: '#ff9a2a', transparent: true, opacity: 0.9, depthWrite: false, fog: false });
    this.flame = noShadow(new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12), flameMaterial));
    const coreMaterial = new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.core = noShadow(new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), coreMaterial));
    this.flame.renderOrder = 7;
    this.core.renderOrder = 8;
    this.group.add(this.flame, this.core);
    this.el.setObject3D('launch', this.group);
    this.rocket = null;
  },

  /** How high above the pad the rocket's foot is at second `t` of the step. */
  height(t) {
    const flying = Math.max(0, t - this.data.lift);
    return 0.5 * this.data.pull * flying * flying;
  },

  tick() {
    if (!showing(this.el)) return;
    if (!this.rocket) {
      this.rocket = document.getElementById(this.data.of);
      if (!this.rocket) return;
      // The rocket stands where this object stands, and goes up from there.
      this.base = this.rocket.object3D.position.clone();
    }
    const { lift, puffs, size, life, tall } = this.data;
    const t = stepSeconds();
    const up = this.height(t);
    this.rocket.object3D.position.set(this.base.x, this.base.y + up, this.base.z);
    // The place this object stands is the foot of the pad; the base is drawn from here in local metres.
    const foot = this.base.y - this.el.object3D.position.y;

    // The flame: small and spluttering while it waits, long once it goes.
    const going = clamp01((t - (lift - 1.2)) / 1.2);
    const flick = 0.85 + 0.15 * Math.sin(t * 47) * Math.sin(t * 23);
    const long = tall * (0.12 + 0.45 * going) * flick;
    const wide = tall * 0.11;
    this.flame.scale.set(wide, long, wide);
    this.flame.position.set(0, foot + up - long * 0.42, 0);
    this.core.scale.set(wide * 0.55, long * 0.6, wide * 0.55);
    this.core.position.set(0, foot + up - long * 0.6 * 0.4, 0);
    this.flame.visible = this.core.visible = t > lift - 1.5;

    // The smoke: puff i is made at second `made` where the rocket's tail was then.
    // Before it lifts they boil out sideways along the ground under the pad.
    const span = lift + 10;
    for (let i = 0; i < puffs; i += 1) {
      const p = this.puffs[i];
      const made = (i / puffs) * span + 0.4;
      const age = t - made;
      if (age < 0 || age > life || made < lift - 3.5) { p.sprite.material.opacity = 0; continue; }
      const k = age / life;
      let x, y, z, across;
      if (made < lift) {
        // On the pad: rolling out low and wide, both ways.
        const out = (1 - Math.exp(-age * 0.8)) * tall * 0.9;
        x = p.x * 2 * out; z = p.z * out * 0.6;
        y = foot + size * 0.3 + age * 0.4;
        across = size * (0.8 + age * 0.35) * p.grow;
      } else {
        const h = this.height(made);
        x = p.x * size * 0.4 + p.x * age * 0.6;
        z = p.z * size * 0.4;
        y = foot + h - tall * 0.05 + age * 0.15;
        across = size * (0.6 + Math.min(age, 8) * 0.25) * p.grow;
      }
      p.sprite.position.set(x, y, z);
      p.sprite.scale.set(across, across, 1);
      p.sprite.material.opacity = 0.85 * Math.min(1, age * 4) * (1 - k) ** 1.5;
      p.sprite.material.color.setScalar(p.shade);
    }
  },

  remove() {
    for (const p of this.puffs) p.sprite.material.dispose();
    this.flame.geometry.dispose(); this.flame.material.dispose();
    this.core.geometry.dispose(); this.core.material.dispose();
    this.el.removeObject3D('launch');
  },
});

/* ---------------------------------------------------------------- kiteflyer */

AFRAME.registerComponent('kiteflyer', {
  schema: {
    kind: { type: 'string', default: 'boy' },
    height: { type: 'number', default: 1.15 },
    /** Which way the child faces, in degrees (0: towards +z, the way the land's people face by default). */
    facing: { type: 'number', default: 180 },
    tone: { type: 'number', default: 1 },
  },

  init() {
    this.root = new THREE.Group();
    this.root.rotation.y = (this.data.facing * Math.PI) / 180;
    this.el.setObject3D('folk', this.root);
    const { kind, height, tone } = this.data;
    fetchModels(this.el.sceneEl, [kind]).then((models) => {
      if (this.left) return;
      this.figure = person(models, { kind, height, tone, own: {} }, true);
      this.root.add(this.figure.mesh);
    });
  },

  tick() {
    if (!this.figure || !this.el.object3D.visible) return;
    const figure = this.figure;
    const t = lessonSeconds();
    const p = stand(figure, figure.pose, t, 2);
    const { h, shoulderY } = figure.size;
    // A tug every two and a half seconds: the hands come in and up, and go back.
    const tug = Math.max(0, Math.sin(t * 2.5)) ** 3;
    const y = shoulderY + h * (0.02 + 0.05 * tug) - figure.rest[1] - figure.chestUp;
    for (let s = 1; s >= -1; s -= 2) grasp(figure, p, s, s * h * 0.05, y, h * (0.24 - 0.05 * tug), 1, 0.7);
    p[AT.head] += -0.42; // looking up at the kite
    p[AT.chest] += -0.06;
    strike(figure, p);
  },

  remove() {
    this.left = true;
    this.figure?.free();
    this.el.removeObject3D('folk');
  },
});
