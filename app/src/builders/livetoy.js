/**
 * A toy that moves by itself, the way the toys in a playroom do.
 *
 * A room full of toys that all stand still is a photograph of a room. One
 * rocking horse that rocks, one toy train going round the rug and a few
 * balloons swaying under the ceiling, and the room is a place where somebody
 * has just been playing. A child's eye goes to what moves, so there are only
 * a few of these, and they move slowly: the lesson is the thing on the table.
 *
 * A land's file can stand any model with `model`. This is for the few that
 * move, because a land's own props cannot (only a lesson's objects have
 * `turn` and `orbit`), and a toy that belongs to the room should move in
 * every lesson held in that room.
 *
 * Params:
 *   model   which model (its id in the library)
 *   scale   how much bigger than stored (default 1)
 *   yaw     degrees the model is turned where it stands, about the upright
 *   motion  rock   tips forward and back about a level line, like a rocking horse
 *           sway   swings a little from where it hangs, like a balloon on a ceiling
 *           spin   turns slowly on the spot
 *           ride   goes round a circle on the floor, nose first, like a toy train
 *   axis    rock: the level line it tips about, in the model's own space, x or z (default z)
 *   amount  rock and sway: degrees each way (default 9); ride: the circle's radius in metres (default 1.5)
 *   period  seconds for once there and back, or once round (default 3)
 *   phase   where in its cycle it starts, 0 to 1, so two of a kind do not move as one
 *   nose    ride: degrees from the model's own front to the way it should travel (default 0)
 */
AFRAME.registerComponent('livetoy', {
  schema: {
    model: { type: 'string' },
    scale: { type: 'number', default: 1 },
    yaw: { type: 'number', default: 0 },
    motion: { type: 'string', default: 'rock' },
    axis: { type: 'string', default: 'z' },
    amount: { type: 'number', default: 9 },
    period: { type: 'number', default: 3 },
    phase: { type: 'number', default: 0 },
    nose: { type: 'number', default: 0 },
  },

  init() {
    const { model, scale, yaw } = this.data;
    // The holder is what moves; the model inside it keeps the turn the land gave it.
    this.holder = document.createElement('a-entity');
    this.toy = document.createElement('a-entity');
    this.toy.setAttribute('gltf-model', `assets/models/${model}.glb`);
    this.toy.setAttribute('scale', `${scale} ${scale} ${scale}`);
    this.toy.setAttribute('rotation', `0 ${yaw} 0`);
    this.holder.appendChild(this.toy);
    this.el.appendChild(this.holder);
    this.time = this.data.phase * this.data.period;
  },

  tick(_, delta) {
    const { motion, axis, amount, period } = this.data;
    if (!this.el.object3D.visible || period <= 0) return;
    // A long frame (a tab that was asleep) must not throw the toy across the room.
    this.time += Math.min(delta, 100) / 1000;
    const turn = (this.time / period) * Math.PI * 2;
    const o = this.holder.object3D;
    const degrees = (amount * Math.PI) / 180;

    if (motion === 'rock') {
      // The model is turned by `yaw` inside the holder, so the line it tips about turns with it.
      const yaw = (this.data.yaw * Math.PI) / 180;
      const tip = Math.sin(turn) * degrees;
      const line = axis === 'x' ? yaw : yaw + Math.PI / 2;
      // A level line at angle `line` from x: tipping about it is a little of x and a little of z.
      o.rotation.set(Math.cos(line) * tip, 0, -Math.sin(line) * tip, 'YXZ');
    } else if (motion === 'sway') {
      o.rotation.set(Math.sin(turn) * degrees, 0, Math.cos(turn * 0.7) * degrees * 0.7);
    } else if (motion === 'spin') {
      o.rotation.y = turn;
    } else if (motion === 'ride') {
      o.position.set(Math.cos(turn) * amount, 0, -Math.sin(turn) * amount);
      // Nose along the way it is going: a quarter turn on from the spoke it is on.
      o.rotation.y = turn + Math.PI + (this.data.nose * Math.PI) / 180;
    }
  },

  /** A toy of the room is never the thing a lesson picks out. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.01, opacity: 0 };
  },
});
