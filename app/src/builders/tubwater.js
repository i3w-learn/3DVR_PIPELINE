/**
 * A see-through tub of water, and the rings a thing makes when it falls in.
 *
 * Made for sink and float (tools/build/sinkfloat.js). "It sinks" and "it
 * floats" are about WHERE in the water a thing ends up, so the child has to
 * see into the water from the side: the top of it, the bottom of it, and the
 * thing at one or the other. A metal tub hides all of that. This one is clear,
 * as a glass bowl is, and the water in it is a pale blue the things inside
 * show through.
 *
 *   glasstub   a round clear tub, a little narrower at the foot, standing on
 *              the entity's own place, with water up to `level` of its height
 *   ripple     rings that widen across the top of the water from the place a
 *              thing fell in; they start `wait` seconds after a step shows
 *              them, which is when the thing reaches the water
 *
 * What falls in is an ordinary model with `arrive: float` or `arrive: sink`
 * (app/src/behaviours/arrive.js).
 *
 * The glass and the water throw no shadow; the rim and the foot do, so the
 * tub is seen to stand on its stand.
 */

function noShadow(mesh) {
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

function dispose(group) {
  group?.traverse((one) => { one.geometry?.dispose(); one.material?.dispose(); });
}

AFRAME.registerComponent('glasstub', {
  schema: {
    /** Metres from the middle to the rim. The foot is nine tenths of that. */
    radius: { type: 'number', default: 0.9 },
    height: { type: 'number', default: 0.85 },
    /** How far up the tub the water stands, as a part of its height. */
    level: { type: 'number', default: 0.8 },
    glass: { type: 'color', default: '#e4f6fd' },
    rim: { type: 'color', default: '#8fc3da' },
    water: { type: 'color', default: '#2f9be0' },
    /** The floor of the tub, seen through the water: deep enough a colour that a pale egg and a steel spoon both show on it. */
    floor: { type: 'color', default: '#2c78b4' },
    /** How much the water hides what is in it: 0 not at all, 1 wholly. */
    murk: { type: 'number', default: 0.4 },
  },

  init() {
    const { radius, height, level, glass, rim, water, floor, murk } = this.data;
    const foot = radius * 0.9;
    const wall = 0.02;
    const at = height * level;
    // How wide the tub is at the height of the water: its wall leans.
    const wide = foot + (radius - foot) * level;
    this.group = new THREE.Group();

    // The foot: the floor of the tub, which is what a sunk thing is seen lying on.
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(foot, foot, 0.035, 48),
      new THREE.MeshStandardMaterial({ color: floor, roughness: 0.5, metalness: 0 }),
    );
    base.receiveShadow = true;
    base.position.y = 0.0175;

    // The rim: a solid ring, which is what catches the light on a real tub.
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.03, 10, 64).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: rim, roughness: 0.25, metalness: 0.1 }),
    );
    lip.position.y = height;

    // The water, seen from the side: its sides and its bottom, but not its
    // top (the top is drawn separately, brighter, so that it is seen as a
    // line across the tub from where a child sits).
    const body = noShadow(new THREE.Mesh(
      new THREE.CylinderGeometry(wide - wall, foot - wall, at - 0.035, 48, 1, true),
      new THREE.MeshStandardMaterial({
        // Matt, or all one sees in its side is the pale sky mirrored and none of its own blue.
        color: water, transparent: true, opacity: murk, roughness: 0.7, metalness: 0, envMapIntensity: 0.25, side: THREE.DoubleSide, depthWrite: false,
      }),
    ));
    body.position.y = 0.035 + (at - 0.035) / 2;
    body.renderOrder = 2;

    const top = noShadow(new THREE.Mesh(
      new THREE.CircleGeometry(wide - wall, 48).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: water, transparent: true, opacity: Math.min(1, murk + 0.25), roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false,
      }),
    ));
    top.position.y = at;
    top.renderOrder = 3;

    // A thin bright line where the top of the water meets the glass: without
    // it, seen level, the top of the water is lost.
    const line = noShadow(new THREE.Mesh(
      new THREE.TorusGeometry(wide - wall, 0.012, 6, 64).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#eaf8ff', transparent: true, opacity: 0.9, depthWrite: false, fog: false }),
    ));
    line.position.y = at;
    line.renderOrder = 4;

    // The glass itself, over everything in it.
    const shell = noShadow(new THREE.Mesh(
      new THREE.CylinderGeometry(radius, foot, height, 48, 1, true),
      new THREE.MeshStandardMaterial({
        color: glass, transparent: true, opacity: 0.17, roughness: 0.04, metalness: 0.15, side: THREE.DoubleSide, depthWrite: false,
      }),
    ));
    shell.position.y = height / 2;
    shell.renderOrder = 5;

    this.group.add(base, lip, body, top, line, shell);
    this.el.setObject3D('mesh', this.group);
  },

  /** Round the tub. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: this.data.radius * 1.2, thickness: 0.05 };
  },

  remove() {
    dispose(this.group);
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('ripple', {
  schema: {
    /** Metres from the middle to where a ring dies: the wall of the tub. */
    radius: { type: 'number', default: 0.8 },
    /** How many rings are on the water at once. */
    rings: { type: 'int', default: 3 },
    /** Seconds a ring takes to reach the wall. */
    period: { type: 'number', default: 2.2 },
    /** Seconds after it is shown before the first ring: the time the thing takes to fall. */
    wait: { type: 'number', default: 0.6 },
    /** Seconds until the water is nearly still again. */
    calm: { type: 'number', default: 5 },
    /** What is left of the rings once it is calm, 0 to 1: a floating thing keeps the water moving a little. */
    rest: { type: 'number', default: 0.25 },
    color: { type: 'color', default: '#ffffff' },
  },

  init() {
    const { rings, color } = this.data;
    this.group = new THREE.Group();
    this.rings = [];
    for (let i = 0; i < rings; i += 1) {
      const ring = noShadow(new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }),
      ));
      ring.renderOrder = 4;
      this.group.add(ring);
      this.rings.push({ ring, from: i / rings });
    }
    this.el.setObject3D('ripple', this.group);
    this.age = 0;
    this.onShown = () => { this.age = 0; };
    this.el.addEventListener('shown', this.onShown);
  },

  tick(_, dt) {
    const { radius, period, wait, calm, rest } = this.data;
    this.age += dt / 1000;
    const since = this.age - wait;
    // Strong at the splash, then dying away to what the water keeps.
    const strength = since < 0 ? 0 : rest + (1 - rest) * Math.exp(-(since / calm) * 3);
    for (const { ring, from } of this.rings) {
      const turns = since / period - from;
      const t = turns - Math.floor(turns);
      const across = radius * (0.12 + t * 0.88);
      ring.scale.set(across, 1, across);
      ring.material.opacity = turns < 0 ? 0 : 0.75 * strength * Math.sin(Math.PI * t) ** 0.8;
    }
  },

  remove() {
    this.el.removeEventListener('shown', this.onShown);
    dispose(this.group);
    this.el.removeObject3D('ripple');
  },
});
