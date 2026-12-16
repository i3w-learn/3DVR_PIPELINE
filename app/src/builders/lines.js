/**
 * A line, big and solid, for the board in shape land (see shapeland.js).
 *
 * Before a child writes a letter they draw lines: a standing line, a sleeping
 * line, a slanting one, then the ones that bend (zigzag, curved, wavy). The
 * lesson (tools/build/lines.js) hangs ONE of them on the board at a time, the
 * way the shapes lesson hangs one shape.
 *
 *   boldline   one line as a thick round bar with its back on the panel, so
 *              the sun gives it a shadow on the board
 *
 * `size` is the metres to the line's unit: every line fits in a square that
 * far across, and is centred on where it is put. With `stand` it is not hung
 * but stood: its lowest point is where it is put, like a wooden piece on a
 * table (the playroom), so a sleeping line lies down and an arch stands on
 * its two feet.
 *
 * With `trace`, a bead runs along it from the end a pencil starts at to the
 * end it stops at, over and over: a line is a thing that is drawn, and the
 * bead draws it (top to bottom for a standing line, left to right for the
 * rest).
 */

import { paint, solid } from './drawn.js';

/** Each line as points in a unit square, from the end the pencil starts at. A `smooth` one bends without corners. */
const LINES = {
  standing: { points: [[0, 0.5], [0, -0.5]] },
  sleeping: { points: [[-0.5, 0], [0.5, 0]] },
  slanting: { points: [[0.4, 0.46], [-0.4, -0.46]] },
  zigzag: { points: [[-0.5, -0.24], [-0.25, 0.24], [0, -0.24], [0.25, 0.24], [0.5, -0.24]] },
  // An arch: half a circle, the way a rainbow or a hill bends.
  curve: {
    smooth: true,
    points: Array.from({ length: 25 }, (_, i) => {
      const a = Math.PI * (1 - i / 24);
      return [Math.cos(a) * 0.47, Math.sin(a) * 0.47 - 0.235];
    }),
  },
  // Two waves and a half, like water.
  wavy: {
    smooth: true,
    points: Array.from({ length: 41 }, (_, i) => [-0.5 + i / 40, Math.sin((i / 40) * Math.PI * 5) * 0.17]),
  },
};

/** Not something to ring: the line answers for itself, by swelling. */
function noRing() {
  return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
}

AFRAME.registerComponent('boldline', {
  schema: {
    kind: { type: 'string', default: 'standing', oneOf: Object.keys(LINES) },
    size: { type: 'number', default: 1 },
    color: { type: 'color', default: '#d42a20' },
    /** How thick the line is, as a part of `size`. */
    thick: { type: 'number', default: 0.1 },
    trace: { type: 'boolean', default: false },
    stand: { type: 'boolean', default: false },
  },

  init() {
    const { kind, size, color, thick, trace: traced, stand } = this.data;
    const line = LINES[kind] ?? LINES.standing;
    const radius = (size * thick) / 2;
    const points = line.points.map(([x, y]) => new THREE.Vector3(x * size, y * size, 0));
    const curve = line.smooth ? new THREE.CatmullRomCurve3(points) : null;

    // The bar: a tube along a line that bends, a rod for each straight run, and a ball at every end and corner.
    const parts = [];
    const ball = (p) => {
      const geometry = new THREE.SphereGeometry(radius, 20, 14);
      geometry.translate(p.x, p.y, p.z);
      parts.push({ geometry, color });
    };
    if (curve) {
      parts.push({ geometry: new THREE.TubeGeometry(curve, 120, radius, 18, false), color });
      ball(points[0]);
      ball(points[points.length - 1]);
    } else {
      const up = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < points.length - 1; i += 1) {
        const along = points[i + 1].clone().sub(points[i]);
        const geometry = new THREE.CylinderGeometry(radius, radius, along.length(), 18, 1, true);
        geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, along.clone().normalize()));
        const mid = points[i].clone().add(points[i + 1]).multiplyScalar(0.5);
        geometry.translate(mid.x, mid.y, mid.z);
        parts.push({ geometry, color });
      }
      points.forEach(ball);
    }

    const geometry = solid(parts);
    for (const part of parts) part.geometry.dispose();
    // A little flatter than round, like paint laid on thick, and its back on the panel.
    const flat = 0.7;
    geometry.scale(1, 1, flat);
    // Stood: its foot where it is put and its middle over that place. Hung: its back on the panel.
    let lift = 0;
    if (stand) {
      geometry.computeBoundingBox();
      lift = -geometry.boundingBox.min.y;
      geometry.translate(0, lift, 0);
    } else {
      geometry.translate(0, 0, radius * flat);
    }
    geometry.computeBoundingSphere();

    const mesh = new THREE.Mesh(geometry, paint());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.mesh = mesh;
    this.time = 0;
    this.el.setObject3D('mesh', mesh);

    if (traced) {
      // Where the bead goes: along the front of the bar, at an even pace.
      const front = radius * flat * (stand ? 1 : 2) + 0.008 * size;
      const path = curve ? curve.getSpacedPoints(240) : evenly(points, 240);
      this.path = path.map((p) => new THREE.Vector3(p.x, p.y + lift, front));
      this.beads = [];
      const bead = new THREE.SphereGeometry(radius * 0.62, 16, 12);
      for (let i = 0; i < 7; i += 1) {
        const one = new THREE.Mesh(bead, new THREE.MeshBasicMaterial({
          color: '#ffffff', transparent: i > 0, opacity: 1 - i * 0.13, toneMapped: false,
        }));
        one.scale.setScalar(1 - i * 0.1);
        mesh.add(one);
        this.beads.push(one);
      }
      this.along = 0;
    }
  },

  highlightAnchor: noRing,

  tick(time, delta) {
    if (!this.mesh) return;
    const dt = Math.min(delta, 100) / 1000;

    if (this.beads) {
      // End to end in three seconds, a short wait, and again from the start.
      this.along = (this.along + dt / 3) % 1.25;
      const last = this.path.length - 1;
      this.beads.forEach((bead, i) => {
        const where = Math.min(1, Math.max(0, this.along - i * 0.012));
        bead.position.copy(this.path[Math.round(where * last)]);
        bead.visible = this.along <= 1.04;
      });
    }

    // Named: it swells and settles, as a shape on the board does.
    if (!this.el.getAttribute('highlight')) {
      if (this.time) {
        this.time = 0;
        this.mesh.scale.set(1, 1, 1);
      }
      return;
    }
    this.time += dt;
    this.mesh.scale.setScalar(1.04 + Math.sin(this.time * 5) * 0.04);
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    this.beads?.forEach((bead) => bead.material.dispose());
    this.beads?.[0]?.geometry.dispose();
    mesh?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/** `count` + 1 points along straight runs, the same distance apart. */
function evenly(points, count) {
  const runs = [];
  let whole = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    const length = points[i].distanceTo(points[i + 1]);
    runs.push({ from: points[i], to: points[i + 1], start: whole, length });
    whole += length;
  }
  return Array.from({ length: count + 1 }, (_, i) => {
    const far = (i / count) * whole;
    const run = runs.find((r) => far <= r.start + r.length + 1e-9) ?? runs[runs.length - 1];
    return run.from.clone().lerp(run.to, run.length ? (far - run.start) / run.length : 0);
  });
}
