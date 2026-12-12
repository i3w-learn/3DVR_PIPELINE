/**
 * A flag on a pole, planted in the grass.
 *
 * The months lesson stands twelve of them in a row across the park lawn, one
 * for each month, each in its own colour (tools/build/calendar.js). A month
 * is not a thing a child can be shown, but a row of flags is: there are
 * twelve of them, they stand in order, and each one that goes up is one more
 * month of the year gone by.
 *
 * It is cloth, so it moves. A stiff rectangle on a stick is a road sign; a
 * flag lifts and falls in the wind, and its shadow moves with it on the
 * grass. The cloth is a small grid of points pushed about each frame, the
 * hoist edge held to the pole and the fly end free: no cloth simulation, a
 * sine or two per point.
 *
 * The origin is the foot of the pole, on the ground. The flag flies to the
 * child's right (+x), the way the wind in the park blows.
 *
 * Params:
 *   height  the pole's, in metres (default 3.1)
 *   width   the flag's, along the fly (default 1.15)
 *   drop    the flag's, down the pole (default 0.74)
 *   color   the cloth
 *   pole    the pole's paint
 *   wave    how far the fly end swings, in metres (default 0.1)
 *   speed   waves a second (default 0.9)
 */

const ACROSS = 14;
const DOWN = 6;

AFRAME.registerComponent('pennant', {
  schema: {
    height: { type: 'number', default: 3.1 },
    width: { type: 'number', default: 1.15 },
    drop: { type: 'number', default: 0.74 },
    color: { type: 'color', default: '#cf1414' },
    pole: { type: 'color', default: '#efece4' },
    wave: { type: 'number', default: 0.1 },
    speed: { type: 'number', default: 0.9 },
  },

  init() {
    const d = this.data;
    const group = new THREE.Group();

    // A collar where the pole goes into the ground, the pole, and a ball on top.
    const paint = new THREE.MeshStandardMaterial({ color: d.pole, roughness: 0.45, metalness: 0.1 });
    const stone = new THREE.MeshStandardMaterial({ color: '#a9a294', roughness: 0.95, metalness: 0 });
    const brass = new THREE.MeshStandardMaterial({ color: '#d8a520', roughness: 0.3, metalness: 0.6 });

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.1, 14), stone);
    collar.position.y = 0.05;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, d.height, 12), paint);
    pole.position.y = d.height / 2;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), brass);
    ball.position.y = d.height + 0.05;
    group.add(collar, pole, ball);

    // The cloth: a grid from the pole (u = 0) to the fly end (u = 1), a little
    // narrower at the fly, as a flag is cut.
    const geometry = new THREE.PlaneGeometry(d.width, d.drop, ACROSS, DOWN);
    geometry.translate(d.width / 2 + 0.03, d.height - d.drop / 2 - 0.06, 0);
    this.rest = Float32Array.from(geometry.attributes.position.array);
    const cloth = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: d.color, roughness: 0.82, metalness: 0, side: THREE.DoubleSide,
    }));
    // Cloth that takes its own shadow is striped with it at every fold.
    cloth.userData.receiveShadow = false;
    group.add(cloth);

    this.cloth = cloth;
    this.time = Math.random() * 20;
    this.el.setObject3D('mesh', group);
    this.blow(0);
  },

  /** Push the cloth to where the wind has it now. */
  blow(dt) {
    const d = this.data;
    this.time += dt;
    const t = this.time * d.speed * Math.PI * 2;
    const position = this.cloth.geometry.attributes.position;
    const rest = this.rest;
    const top = d.height - 0.06;
    for (let i = 0; i < position.count; i += 1) {
      const x = rest[i * 3], y = rest[i * 3 + 1];
      const u = Math.max(0, (x - 0.03) / d.width);   // 0 at the pole, 1 at the fly end
      const v = (top - y) / d.drop;                  // 0 at the top edge, 1 at the bottom
      // The fly end is cut a little narrower, and hangs a little: cloth has weight.
      const narrow = 1 - 0.16 * u;
      const sag = 0.1 * d.drop * u * u * (1 + 0.35 * Math.sin(t * 0.5));
      const swing = d.wave * u * (Math.sin(u * 5.2 - t) + 0.35 * Math.sin(u * 9.5 - t * 1.7 + v * 2));
      position.setXYZ(i, x - 0.04 * u * u * (1 - Math.cos(u * 5.2 - t)) * d.width, top - d.drop * (0.5 + (v - 0.5) * narrow) - sag, swing);
    }
    position.needsUpdate = true;
    this.cloth.geometry.computeVertexNormals();
  },

  tick(_, dt) {
    if (!this.el.object3D.visible) return;
    this.blow(Math.min(dt, 100) / 1000);
  },

  /** The ring goes round the foot of the pole. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.42, thickness: 0.035 };
  },

  remove() {
    this.el.object3D.traverse((node) => {
      if (!node.isMesh) return;
      node.geometry.dispose();
      node.material.dispose();
    });
    this.el.removeObject3D('mesh');
  },
});
