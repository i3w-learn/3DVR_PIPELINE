/**
 * What a seed does under the ground: its root, and the pale stalk that climbs
 * from it to the light. (And, at the end, the earth in a flower pot.)
 *
 * "A tiny root comes out and grows down" is a sentence about something nobody
 * sees, because it happens in the earth. The garden's bank is cut open
 * (`soilcut`, in rootbed.js) so that it can be seen, and these two are what is
 * seen in the cut: nothing to download shows them. The seed itself, the
 * seedling and the grown plant are real models; these join them up under the
 * ground line.
 *
 *   rootgrow    roots hanging from their own origin (the seed, or the foot of a stem)
 *     deep      metres the main root goes down (default 0.3)
 *     thick     how thick the main root is at the top, metres across (default 0.04)
 *     side      how many side roots branch off it (default 0)
 *     spread    metres the longest side root reaches out (default 0.3)
 *     seed      picks the small differences (default 1)
 *     color     the root, where it is thick (default cream)
 *
 *   shootgrow   a stalk standing on its own origin (the seed)
 *     tall      metres from its foot to its highest point (default 0.3)
 *     thick     metres across at the foot (default 0.035)
 *     taper     how thick its top is, as a share of its foot (default 0.7)
 *     hook      true: it ends bent over in a hook, as a shoot does when it
 *               first breaks the soil; false: it ends straight (default false)
 *     color     its foot, in the dark of the earth (default pale cream)
 *     top       its top, in the light (default pale green)
 *
 * Both lie in an upright plane that faces the child (+z), a little rounded,
 * so they can be laid against the earth of the cut.
 *
 * And one thing for a plant that stands in a pot:
 *
 *   soiltop     the earth in a flower pot: a low crumbly mound of dark soil,
 *               to set inside the rim of a clay pot (a pot comes empty)
 *     radius    metres from its middle to its edge (default 0.2)
 *     color     the soil (default dark brown)
 *     seed      picks the crumbs (default 1)
 */
import { seeded } from './random.js';

const UP = new THREE.Vector3(0, 0, 1);

/** Collects round limbs, each thinning from one end to the other, into one geometry. */
function limbs() {
  const position = [];
  const normal = [];
  const color = [];
  const index = [];
  const a = new THREE.Color();
  const b = new THREE.Color();
  const tint = new THREE.Color();

  return {
    /**
     * One limb through `points` (x y z, in metres), `from` metres across at
     * its start and `to` at its end, coloured `first` at the start and `last`
     * at the end.
     */
    add(points, from, to, first, last = first, sides = 8) {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
      const steps = Math.max(8, points.length * 6);
      const start = position.length / 3;
      a.set(first);
      b.set(last);
      const side = new THREE.Vector3();
      const out = new THREE.Vector3();

      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const at = curve.getPoint(t);
        const along = curve.getTangent(t);
        // The limb lies in a plane that faces the child, so "towards the
        // child" is always square to it: no frame to twist.
        side.crossVectors(UP, along).normalize();
        const radius = (from + (to - from) * t) / 2;
        tint.copy(a).lerp(b, t);
        for (let k = 0; k < sides; k += 1) {
          const turn = (k / sides) * Math.PI * 2;
          out.copy(side).multiplyScalar(Math.cos(turn)).addScaledVector(UP, Math.sin(turn));
          position.push(at.x + out.x * radius, at.y + out.y * radius, at.z + out.z * radius);
          normal.push(out.x, out.y, out.z);
          color.push(tint.r, tint.g, tint.b);
        }
      }
      for (let i = 0; i < steps; i += 1) {
        for (let k = 0; k < sides; k += 1) {
          const p = start + i * sides + k;
          const q = start + i * sides + ((k + 1) % sides);
          index.push(p, q, p + sides, q, q + sides, p + sides);
        }
      }
      // A rounded end, so the tip of a root is a point and not an open pipe.
      const end = curve.getPoint(1);
      const tip = curve.getTangent(1).multiplyScalar(to * 0.6).add(end);
      const last0 = start + steps * sides;
      position.push(tip.x, tip.y, tip.z);
      normal.push(0, -1, 0);
      color.push(b.r, b.g, b.b);
      const point = position.length / 3 - 1;
      for (let k = 0; k < sides; k += 1) index.push(last0 + k, last0 + ((k + 1) % sides), point);
    },

    mesh() {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
      geometry.setIndex(index);
      return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 }));
    },
  };
}

AFRAME.registerComponent('rootgrow', {
  schema: {
    deep: { type: 'number', default: 0.3 },
    thick: { type: 'number', default: 0.04 },
    side: { type: 'int', default: 0 },
    spread: { type: 'number', default: 0.3 },
    seed: { type: 'int', default: 1 },
    color: { type: 'color', default: '#f1e7cf' },
  },

  init() {
    const { deep, thick, side, spread, seed, color } = this.data;
    const random = seeded(seed);
    const made = limbs();
    const tip = new THREE.Color(color).lerp(new THREE.Color('#c9b48a'), 0.35).getStyle();

    // The main root: straight down, wandering a little, as a root feels its way round stones.
    const wander = deep * 0.07;
    const main = [0, 0.25, 0.5, 0.75, 1].map((t, i) => [i === 0 ? 0 : (random() - 0.5) * 2 * wander, -deep * t, 0]);
    made.add(main, thick, thick * 0.16, color, tip);
    const mainAt = (t) => {
      const i = Math.min(3, Math.floor(t * 4));
      const f = t * 4 - i;
      return main[i].map((v, k) => v + (main[i + 1][k] - v) * f);
    };

    // Side roots, left and right by turns, each shorter the lower it starts.
    for (let n = 0; n < side; n += 1) {
      const t = 0.12 + (0.7 * (n + random() * 0.6)) / Math.max(1, side);
      const hand = n % 2 === 0 ? -1 : 1;
      const reach = spread * (1 - t * 0.55) * (0.7 + random() * 0.3);
      const drop = reach * (0.35 + random() * 0.35);
      const [x, y] = mainAt(t);
      const width = thick * (0.5 - t * 0.2);
      made.add(
        [
          [x, y, 0],
          [x + hand * reach * 0.35, y - drop * 0.12, 0.004],
          [x + hand * reach * 0.7, y - drop * 0.5 + (random() - 0.5) * 0.02, 0.004],
          [x + hand * reach, y - drop, 0],
        ],
        width, width * 0.2, color, tip, 6,
      );
    }

    this.el.setObject3D('mesh', made.mesh());
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('shootgrow', {
  schema: {
    tall: { type: 'number', default: 0.3 },
    thick: { type: 'number', default: 0.035 },
    taper: { type: 'number', default: 0.7 },
    hook: { type: 'boolean', default: false },
    color: { type: 'color', default: '#ece6c4' },
    top: { type: 'color', default: '#a9cf6b' },
  },

  init() {
    const { tall, thick, taper, hook, color, top } = this.data;
    const made = limbs();
    const lean = tall * 0.04;
    const points = [
      [0, 0, 0],
      [lean, tall * 0.35, 0],
      [-lean * 0.5, tall * 0.7, 0],
    ];
    if (hook) {
      // Up, over and a little way back down: the bent neck that pushes through the earth first.
      const bend = Math.max(thick * 1.6, tall * 0.11);
      points.push([0, tall - bend * 0.55, 0], [bend * 0.45, tall, 0], [bend * 1.1, tall - bend * 0.35, 0], [bend * 1.25, tall - bend * 1.05, 0]);
    } else {
      points.push([0, tall, 0]);
    }
    made.add(points, thick, thick * taper, color, top);
    this.el.setObject3D('mesh', made.mesh());
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('soiltop', {
  schema: {
    radius: { type: 'number', default: 0.2 },
    color: { type: 'color', default: '#3d2b1d' },
    seed: { type: 'int', default: 1 },
  },

  init() {
    const { radius, color, seed } = this.data;
    const random = seeded(seed);
    const high = radius * 0.16;
    // A low mound: flat-topped, falling away to nothing at the rim of the pot.
    const profile = [[0.001, 1], [0.3, 0.97], [0.6, 0.82], [0.85, 0.5], [1, 0]].map(([across, up]) => new THREE.Vector2(across * radius, up * high));
    const geometry = new THREE.LatheGeometry(profile, 26);
    const position = geometry.attributes.position;
    const colours = new Float32Array(position.count * 3);
    const soil = new THREE.Color(color);
    const tint = new THREE.Color();
    for (let i = 0; i < position.count; i += 1) {
      // Crumbs: every point a little up or down, and a little lighter or darker.
      const rim = Math.hypot(position.getX(i), position.getZ(i)) / radius > 0.98;
      if (!rim) position.setY(i, position.getY(i) + (random() - 0.5) * high * 0.45);
      tint.copy(soil).multiplyScalar(0.75 + random() * 0.5);
      colours.set([tint.r, tint.g, tint.b], i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: true }));
    mesh.receiveShadow = true;
    mesh.userData.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});
