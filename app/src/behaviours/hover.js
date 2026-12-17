/**
 * A small flier held in the air: it rises and falls, slides a little to one
 * side and back, and beats its wings.
 *
 * A bee that hangs dead still beside a flower is a model on a string. A real
 * one is never still, and its wings are a blur. Those are the things that say
 * "alive, and flying" to a child, and none of them needs a clip — which
 * matters, because the bee that looks like a bee was modelled without one.
 *
 * It moves the model INSIDE the entity and never the entity itself, so the
 * place the lesson wrote stays the place: the ring on the grass under it, its
 * name card and the line `match` draws to it all stay where they were put.
 *
 * ## The wings
 *
 * Whatever on the model is see-through is taken to be its wings. They are one
 * mesh for both sides and have no bones, so they are beaten here, a corner at
 * a time: each wing swings down and out about the point where it joins the
 * body, the left wing one way and the right wing the other, and back up. Nose
 * to tail is taken to be the longer of the model's two sides on the ground;
 * the wings swing about that line.
 *
 * Schema:
 *   bob     metres it rises and falls either side of where it was put (default 0.05)
 *   drift   metres it slides to either side (default 0.06)
 *   period  seconds for one rise and fall (default 3)
 *   beats   wing beats a second; 0 leaves the wings as modelled (default 13)
 *   sweep   degrees a wing swings down from where it was modelled (default 70)
 */

import { posedBounds } from '../scene/posed-bounds.js';

const point = new THREE.Vector3();

AFRAME.registerComponent('hover', {
  schema: {
    bob: { type: 'number', default: 0.05 },
    drift: { type: 'number', default: 0.06 },
    period: { type: 'number', default: 3 },
    beats: { type: 'number', default: 13 },
    sweep: { type: 'number', default: 70 },
  },

  init() {
    // Anywhere in the rise and fall, so two bees do not bob together.
    this.time = Math.random() * 10;
    // What was last added to the model's place, so it can be taken off again.
    this.moved = new THREE.Vector3();
    this.model = null;
    this.wings = [];

    this.bind = this.bind.bind(this);
    this.el.addEventListener('model-loaded', this.bind);
    if (this.el.getObject3D('mesh')) this.bind();
  },

  bind() {
    // A model can say it has loaded more than once. Put the last one back as
    // it was first, or its wings would be measured half way through a beat.
    this.settle();
    this.model = this.el.getObject3D('mesh') ?? null;
    this.wings = this.model && this.data.beats > 0 ? findWings(this.model, this.el.object3D) : [];
  },

  /** The model back where it was, wings as modelled. */
  settle() {
    this.model?.position.sub(this.moved);
    this.moved.set(0, 0, 0);
    for (const wing of this.wings) beat(wing, 0);
  },

  tick(_, delta) {
    const model = this.model;
    if (!model || !this.el.object3D.visible) return;

    // A long frame (a tab that was asleep) must not jerk it across the yard.
    this.time += Math.min(delta, 100) / 1000;
    const { bob, drift, period, beats, sweep } = this.data;
    const turn = (Math.PI * 2 * this.time) / Math.max(period, 0.1);

    // The model's place is in the entity's own units: a bee drawn nine times
    // life size is moved a ninth as far. Only what changed since the last
    // frame is added, so whatever else has moved the model keeps its say.
    const unit = 1 / (this.el.object3D.scale.x || 1);
    const x = Math.sin(turn * 0.37 + 1.3) * drift * unit;
    const y = Math.sin(turn) * bob * unit;
    const z = Math.sin(turn * 0.53) * drift * 0.5 * unit;
    model.position.x += x - this.moved.x;
    model.position.y += y - this.moved.y;
    model.position.z += z - this.moved.z;
    this.moved.set(x, y, z);

    if (!this.wings.length) return;

    // From as modelled (wings up) to swung right down, and back, every beat.
    const down = (1 - Math.cos(Math.PI * 2 * beats * this.time)) / 2;
    const angle = THREE.MathUtils.degToRad(sweep) * down;
    for (const wing of this.wings) beat(wing, angle);
  },

  remove() {
    this.el.removeEventListener('model-loaded', this.bind);
    this.settle();
  },
});

/**
 * The see-through meshes of a model, made ready to be beaten.
 *
 * Everything is worked out in the entity's own space, where the model stands
 * upright whichever way its file was drawn: `rest` is each corner of the mesh
 * there, as modelled; `side` says which wing a corner belongs to; `hinge` is
 * where each wing joins the body, taken as its lowest corner.
 */
function findWings(model, space) {
  const all = posedBounds([model], space);
  if (!all) return [];

  // 0 is x and 2 is z. The wings stick out across the body.
  const across = all.max[0] - all.min[0] >= all.max[2] - all.min[2] ? 2 : 0;
  const toSpace = new THREE.Matrix4().copy(space.matrixWorld).invert();
  const wings = [];

  model.traverse((mesh) => {
    const seeThrough = mesh.isMesh && !mesh.isSkinnedMesh && [].concat(mesh.material).some((m) => m?.transparent);
    const modelled = seeThrough && mesh.geometry?.getAttribute('position');
    if (!modelled) return;

    const count = modelled.count;
    const local = new THREE.Matrix4().multiplyMatrices(toSpace, mesh.matrixWorld);
    const rest = new Float32Array(count * 3);
    let least = Infinity;
    let most = -Infinity;
    for (let i = 0; i < count; i += 1) {
      point.fromBufferAttribute(modelled, i).applyMatrix4(local).toArray(rest, i * 3);
      least = Math.min(least, rest[i * 3 + across]);
      most = Math.max(most, rest[i * 3 + across]);
    }

    const middle = (least + most) / 2;
    const side = new Int8Array(count);
    // [the wing on the low side, the wing on the high side]
    const hinge = [{ across: middle, up: Infinity }, { across: middle, up: Infinity }];
    for (let i = 0; i < count; i += 1) {
      side[i] = rest[i * 3 + across] < middle ? -1 : 1;
      const joint = hinge[side[i] < 0 ? 0 : 1];
      if (rest[i * 3 + 1] < joint.up) {
        joint.up = rest[i * 3 + 1];
        joint.across = rest[i * 3 + across];
      }
    }

    // Corners of its own to move, in plain numbers whatever the file packed
    // them as. How big the mesh is, is measured now, wings up, and with room
    // for them to swing: it is what decides whether a thing at the edge of
    // the view is drawn at all, and how high its name card goes.
    const corners = new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3);
    corners.setUsage(THREE.DynamicDrawUsage);
    mesh.geometry.setAttribute('position', corners);
    const wing = { corners, rest, side, hinge, across, back: local.clone().invert() };
    beat(wing, 0);
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
    mesh.geometry.boundingSphere.radius *= 1.6;

    wings.push(wing);
  });

  return wings;
}

/** Swing every corner of both wings `angle` radians down and out about its wing's hinge. */
function beat(wing, angle) {
  const { corners, rest, side, hinge, across, back } = wing;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  for (let i = 0; i < side.length; i += 1) {
    const joint = hinge[side[i] < 0 ? 0 : 1];
    point.fromArray(rest, i * 3);
    const out = point.getComponent(across) - joint.across;
    const up = point.y - joint.up;
    point.setComponent(across, joint.across + out * cos + up * sin * side[i]);
    point.y = joint.up - out * sin * side[i] + up * cos;
    point.applyMatrix4(back);
    corners.setXYZ(i, point.x, point.y, point.z);
  }
  corners.needsUpdate = true;
}
