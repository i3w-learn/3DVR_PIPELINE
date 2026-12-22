/**
 * A rocket launch site by the sea, and the fire and smoke of a launch.
 *
 * The countdown lesson (tools/build/countdown.js) counts back from ten with a
 * rocket standing on its pad, and at "Zero!" the rocket goes up. What a child
 * knows of a launch is: the tall tower beside the rocket, the count, then
 * fire under it, a great cloud of smoke rolling out over the ground, and the
 * rocket climbing slowly, then faster, until it is gone. So those are here:
 *
 * - `launchtower`  the concrete pad the rocket stands on and the red steel
 *   tower beside it, with two arms reaching across to the rocket. Its origin
 *   is the middle of the pad on the ground; the pad's top is `pad` metres up,
 *   and that is where the rocket's foot goes.
 * - `rocketfire`   the flame under the rocket and the smoke of the launch.
 *   Its origin is the same as the pad's top. Nothing shows before second
 *   `ignite` of its step; the flame lights there, the rocket starts to climb
 *   at second `lift`, and from then on the flame goes up with it, `climb`
 *   metres a second faster each second (the same sum the rocket's own path
 *   is written with in the tool, so the two stay together). The smoke rolls
 *   out from the pad and hangs there, thinning.
 *
 * Both run on the lesson's clock (lesson-seconds.js): every headset sees the
 * same launch, and the teacher's Pause stops the rocket in the air.
 *
 * Neither the fire nor the smoke throws a shadow.
 */

import { stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

/** How high the rocket's foot is `t` seconds after it starts to climb. */
export function climbed(t, climb) {
  return t <= 0 ? 0 : 0.5 * climb * t * t;
}

function noShadow(object) {
  object.traverse((node) => {
    node.castShadow = false;
    node.receiveShadow = false;
    node.userData.castShadow = false;
    node.userData.receiveShadow = false;
  });
  return object;
}

/* ----------------------------------------------------------- the tower -- */

AFRAME.registerComponent('launchtower', {
  schema: {
    /** How tall the tower is, in metres. */
    height: { type: 'number', default: 16 },
    /** How high the top of the concrete pad is. */
    pad: { type: 'number', default: 0.7 },
    /** How far the tower stands from the middle of the pad, along -x. */
    off: { type: 'number', default: 3.4 },
    /** The heights (on the tower) of the arms that reach to the rocket. */
    arms: { type: 'string', default: '6,11' },
    /** How far an arm reaches: to the side of the rocket. */
    reach: { type: 'number', default: 2.6 },
  },

  init() {
    const d = this.data;
    const group = new THREE.Group();
    const concrete = new THREE.MeshStandardMaterial({ color: '#a9a69e', roughness: 0.92 });
    const scorched = new THREE.MeshStandardMaterial({ color: '#3b3733', roughness: 1 });
    const steel = new THREE.MeshStandardMaterial({ color: '#c2402c', roughness: 0.55, metalness: 0.35 });
    const white = new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.6, metalness: 0.2 });

    // The pad: a broad low block of concrete with sloping sides, and the dark mouth of the flame pit in front of it.
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.4, d.pad, 40), concrete);
    pad.position.y = d.pad / 2;
    group.add(pad);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.03, 32), scorched);
    ring.position.y = d.pad + 0.015;
    group.add(ring);
    const pit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 3.2), scorched);
    pit.position.set(0, d.pad + 0.01, 3.4);
    group.add(pit);

    // The tower: four legs of red steel, a ring at every storey, and a cross brace on each face of each storey.
    const w = 1.7;
    const storey = 1.6;
    const tower = new THREE.Group();
    tower.position.set(-d.off, d.pad, 0);
    const leg = new THREE.BoxGeometry(0.16, d.height, 0.16);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const m = new THREE.Mesh(leg, steel);
      m.position.set((sx * w) / 2, d.height / 2, (sz * w) / 2);
      tower.add(m);
    }
    const bar = (a, b, thick, material = steel) => {
      const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
      const long = from.distanceTo(to);
      const m = new THREE.Mesh(new THREE.BoxGeometry(thick, long, thick), material);
      m.position.copy(from).add(to).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
      tower.add(m);
    };
    const h = w / 2;
    const storeys = Math.floor(d.height / storey);
    for (let i = 0; i <= storeys; i += 1) {
      const y = Math.min(d.height, i * storey);
      bar([-h, y, -h], [h, y, -h], 0.1); bar([-h, y, h], [h, y, h], 0.1);
      bar([-h, y, -h], [-h, y, h], 0.1); bar([h, y, -h], [h, y, h], 0.1);
      if (i === storeys) break;
      const y2 = Math.min(d.height, y + storey);
      const flip = i % 2 ? 1 : -1;
      bar([-h, y, flip * h], [h, y2, flip * h], 0.07);
      bar([flip * -h, y, -h], [flip * -h, y2, h], 0.07);
      bar([-h, y, -flip * h], [h, y2, -flip * h], 0.07);
      bar([flip * h, y, -h], [flip * h, y2, h], 0.07);
    }
    // A white platform on top and a thin lightning mast.
    const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.18, w + 0.6), white);
    top.position.y = d.height + 0.09;
    tower.add(top);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4, 8), white);
    mast.position.y = d.height + 2.1;
    tower.add(mast);
    // The arms that reach across to the rocket: a white beam with a rail.
    for (const y of d.arms.split(',').map(Number).filter((v) => v > 0)) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(d.reach, 0.32, 0.9), white);
      arm.position.set(h + d.reach / 2, y, 0);
      tower.add(arm);
      bar([h, y + 0.9, 0.42], [h + d.reach, y + 0.9, 0.42], 0.05, steel);
      bar([h, y + 0.9, -0.42], [h + d.reach, y + 0.9, -0.42], 0.05, steel);
    }
    group.add(tower);

    group.traverse((node) => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
    this.el.setObject3D('mesh', group);
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    group?.traverse((node) => { if (node.isMesh) { node.geometry.dispose(); node.material.dispose?.(); } });
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------- the fire and smoke -- */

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

/** The flame: white-yellow at the nozzle, orange outside, fading to nothing at its tail. */
function flameTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32; canvas.height = 128;
  const pen = canvas.getContext('2d');
  const fall = pen.createLinearGradient(0, 0, 0, 128);
  fall.addColorStop(0, 'rgba(255,255,235,1)');
  fall.addColorStop(0.2, 'rgba(255,200,80,0.95)');
  fall.addColorStop(0.55, 'rgba(255,110,25,0.75)');
  fall.addColorStop(1, 'rgba(255,80,20,0)');
  pen.fillStyle = fall;
  pen.fillRect(0, 0, 32, 128);
  return new THREE.CanvasTexture(canvas);
}

AFRAME.registerComponent('rocketfire', {
  schema: {
    /** Second of the step the flame lights. */
    ignite: { type: 'number', default: 0.8 },
    /** Second of the step the rocket begins to climb. */
    lift: { type: 'number', default: 1.8 },
    /** How much faster it climbs each second, metres a second a second (as the tool's rocket path). */
    climb: { type: 'number', default: 4 },
    /** How wide the rocket's nozzle is: the flame's width at the top. */
    nozzle: { type: 'number', default: 0.9 },
    /** How long the flame is when burning fully. */
    flame: { type: 'number', default: 6 },
    /** How many puffs of smoke. */
    puffs: { type: 'int', default: 18 },
    /** How far the smoke rolls out over the ground. */
    spread: { type: 'number', default: 10 },
    seed: { type: 'int', default: 7 },
  },

  init() {
    const d = this.data;
    const group = new THREE.Group();

    // The flame: two cones, point down, one inside the other, drawn with light added, not paint.
    this.fire = new THREE.Group();
    const picture = flameTexture();
    const cone = (radius, long, opacity) => {
      const geometry = new THREE.ConeGeometry(radius, long, 20, 1, true);
      geometry.rotateX(Math.PI); // point down
      geometry.translate(0, -long / 2, 0);
      const material = new THREE.MeshBasicMaterial({ map: picture, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      return new THREE.Mesh(geometry, material);
    };
    this.outer = cone(d.nozzle * 0.75, d.flame, 0.9);
    this.inner = cone(d.nozzle * 0.42, d.flame * 0.55, 1);
    this.fire.add(this.outer, this.inner);
    this.glow = new THREE.PointLight('#ff9a3c', 0, 14, 2);
    this.glow.position.y = -1;
    this.fire.add(this.glow);
    group.add(this.fire);

    // The smoke: soft grey puffs that roll out from under the pad along the ground and swell.
    const random = seeded(d.seed);
    const puff = puffTexture();
    this.smoke = [];
    for (let i = 0; i < d.puffs; i += 1) {
      const angle = (i / d.puffs) * Math.PI * 2 + (random() - 0.5) * 0.5;
      const material = new THREE.SpriteMaterial({ map: puff, color: new THREE.Color().setHSL(0.08, 0.05, 0.86 + random() * 0.1), transparent: true, opacity: 0, depthWrite: false });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      this.smoke.push({ sprite, angle, delay: random() * 1.4, far: d.spread * (0.55 + random() * 0.45), rise: 1.5 + random() * 6, big: 6 + random() * 7 });
      group.add(sprite);
    }
    noShadow(group);
    this.el.setObject3D('mesh', group);
  },

  tick() {
    const d = this.data;
    const t = stepSeconds();
    const lit = t >= d.ignite;
    this.fire.visible = lit;
    if (lit) {
      // The flame grows from a spark to its full length over half a second, flickering.
      const grow = Math.min(1, (t - d.ignite) / 0.5);
      const flicker = 1 + Math.sin(t * 41) * 0.06 + Math.sin(t * 23 + 1) * 0.05;
      this.fire.scale.set(1, grow * flicker, 1);
      this.fire.position.y = climbed(t - d.lift, d.climb);
      this.inner.rotation.y = t * 3;
      this.glow.intensity = 25 * grow * flicker * Math.max(0, 1 - this.fire.position.y / 60);
    }
    for (const one of this.smoke) {
      const age = t - d.ignite - one.delay * 0.6;
      if (age <= 0) { one.sprite.visible = false; continue; }
      one.sprite.visible = true;
      // Out fast at first, then slower and slower; up a little all the time.
      const out = one.far * (1 - Math.exp(-age / 1.6));
      one.sprite.position.set(Math.cos(one.angle) * out, 0.6 + one.rise * (1 - Math.exp(-age / 3)), Math.sin(one.angle) * out);
      const size = one.big * (0.3 + 0.7 * (1 - Math.exp(-age / 1.2)));
      one.sprite.scale.set(size, size, 1);
      // Thick at first, thinning slowly after a few seconds.
      one.sprite.material.opacity = Math.min(1, age / 0.4) * Math.max(0.25, 0.95 - Math.max(0, age - 4) * 0.06);
    }
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    group?.traverse((node) => { node.geometry?.dispose(); node.material?.dispose?.(); });
    this.el.removeObject3D('mesh');
  },
});
