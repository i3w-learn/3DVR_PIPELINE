/**
 * What stands in a street: lamps, market stalls, a line of trees.
 *
 * One builder file per land.
 *
 * `building` makes the shopfronts and `path` makes the road, and the first
 * version of this land stopped there — which produced two rows of clean boxes
 * either side of an empty strip of paving running to the horizon. A street is
 * not its buildings. It is the clutter between them: the stall with the
 * striped awning, the lamp, the tree somebody planted outside the clinic.
 * That clutter is also what the market and community-helper lessons need to
 * stand their people beside.
 */

import { seeded } from './random.js';
import { streetPlan } from './street-plan.js';
import { direct, hazed, place, rod, roundParts } from './terrain.js';

/**
 * A market stall: a table of goods under a striped awning on four poles.
 *
 * The goods are coloured lumps on purpose. From across a road a pile of
 * oranges is an orange heap, and a heap is all that is visible; the fruit
 * that a lesson actually names is placed by the lesson, as a real model, at
 * the front of the table.
 */
AFRAME.registerComponent('stall', {
  schema: {
    width: { type: 'number', default: 2.4 },
    depth: { type: 'number', default: 1.5 },
    awning: { type: 'color', default: '#c8402f' },
    stripe: { type: 'color', default: '#f4ead6' },
    goods: { type: 'string', default: '#e8872b, #d9433a, #7fae3e, #f0c93a' },
    seed: { type: 'number', default: 1 },
  },

  ...direct,

  parts() {
    const { width: w, depth: d, awning, stripe, goods, seed } = this.data;
    const random = seeded(seed);
    const parts = [];
    const wood = '#8a6238';
    this.spots.push({ x: 0, z: 0.1, r: Math.max(w, d) * 0.72 });

    // Table: a top, a skirt board, four legs.
    parts.push({ geometry: new THREE.BoxGeometry(w, 0.06, d), matrix: place(0, 0.86, 0), color: wood });
    parts.push({ geometry: new THREE.BoxGeometry(w, 0.3, 0.04), matrix: place(0, 0.7, d / 2), color: '#a97b45' });
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      parts.push(rod([sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08)], [sx * (w / 2 - 0.08), 0.86, sz * (d / 2 - 0.08)], 0.035, wood, 4));
      parts.push(rod([sx * (w / 2), 0, sz * (d / 2)], [sx * (w / 2), sz > 0 ? 2.05 : 2.45, sz * (d / 2)], 0.03, wood, 5));
    }

    // Awning: sloping toward the customer, in stripes.
    const STRIPES = 8;
    const slope = Math.atan2(0.4, d);
    for (let i = 0; i < STRIPES; i += 1) {
      parts.push({
        geometry: new THREE.BoxGeometry((w + 0.5) / STRIPES, 0.03, d + 0.55),
        matrix: place(-(w + 0.5) / 2 + ((i + 0.5) * (w + 0.5)) / STRIPES, 2.27, 0.05, { rx: slope }),
        color: i % 2 ? stripe : awning,
      });
    }

    // Heaps of goods, in baskets.
    const colours = goods.split(',').map((c) => c.trim());
    colours.forEach((colour, i) => {
      const x = -w / 2 + ((i + 0.5) * w) / colours.length;
      parts.push({
        geometry: new THREE.CylinderGeometry(0.24, 0.19, 0.14, 9),
        matrix: place(x, 0.96, 0.05), color: '#b89258',
      });
      for (let k = 0; k < 9; k += 1) {
        parts.push({
          geometry: new THREE.IcosahedronGeometry(0.06 + random() * 0.025, 0),
          matrix: place(x + (random() - 0.5) * 0.3, 1.05 + random() * 0.12, 0.05 + (random() - 0.5) * 0.3),
          color: hazed(colour, '#ffffff', random() * 0.18),
        });
      }
    });

    return parts;
  },
});

/**
 * A street lamp: a post, an arm, a lantern. It stands at `x 0 z`, and its
 * arm reaches out along z, towards +z if `out` is 1 and -z if it is -1.
 */
function lampParts(h, post, lamp, x = 0, z = 0, out = 0) {
  // Left to itself (`out` 0) the arm reaches along +x, as it always did.
  const reach = (far) => (out ? [x, z + out * far] : [x + far, z]);
  const [ax, az] = reach(0.9), [lx, lz] = reach(0.95);
  const turned = out ? { ry: Math.PI / 2 } : {};
  return [
    { geometry: new THREE.CylinderGeometry(0.11, 0.15, 0.5, 8), matrix: place(x, 0.25, z), color: post },
    rod([x, 0.5, z], [x, h, z], 0.055, post, 6),
    rod([x, h, z], [ax, h + 0.18, az], 0.04, post, 5),
    { geometry: new THREE.BoxGeometry(0.42, 0.13, 0.26), matrix: place(lx, h + 0.1, lz, turned), color: post },
    { geometry: new THREE.BoxGeometry(0.34, 0.06, 0.2), matrix: place(lx, h + 0.01, lz, turned), color: lamp },
  ];
}

AFRAME.registerComponent('streetlamp', {
  schema: {
    height: { type: 'number', default: 4.6 },
    post: { type: 'color', default: '#3c464d' },
    lamp: { type: 'color', default: '#fff1c4' },
  },

  ...direct,

  parts() {
    const { height: h, post, lamp } = this.data;
    this.spots.push({ x: 0, z: 0, r: 0.4 });
    return lampParts(h, post, lamp);
  },
});

/**
 * What is laid on and beside the road of the road safety lesson: the kerb
 * stones along both footpaths, the white paint (the bars of the zebra
 * crossing, the line each lane stops at, the broken line down the middle)
 * and two lamp posts. One mesh, however much of it there is.
 *
 * Where everything goes is `streetPlan` (street-plan.js), which the traffic
 * light and the people read too. The road and the two footpaths themselves
 * are three `path`s in the place's file; this lies on them.
 *
 * Near the crossing the kerb stones are painted yellow and black by turns,
 * as they are in an Indian town: it is how a driver, and a child, sees
 * where the road ends. At the bars there is no stone but a small slope, so
 * that nobody steps down off a ledge to cross.
 */
AFRAME.registerComponent('streetworks', {
  schema: {
    paint: { type: 'color', default: '#eceae2' },
    stone: { type: 'color', default: '#b9b4a8' },
    /** Lamp posts, as "x z way" each (way: 1 if its arm reaches towards the child's side, -1 away), with commas between. */
    lamps: { type: 'string', default: '' },
  },

  ...direct,

  parts() {
    const { paint, stone, lamps } = this.data;
    const { walk, road, zebra } = streetPlan();
    const parts = [];
    const box = (w, h, d, x, y, z, color, turned) => parts.push({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turned), color });

    // The kerb stones, on the road's side of each footpath's edge.
    const STONE = { wide: 0.2, high: walk.high + 0.02, long: 2, painted: 14 };
    for (const [edge, side] of [[road.from, -1], [road.to, 1]]) {
      const z = edge + side * (STONE.wide / 2);
      for (const way of [-1, 1]) {
        // Painted stones from the bars out to fourteen metres, then one plain run to the footpath's end.
        let from = way < 0 ? zebra.left : zebra.right;
        for (let i = 0; Math.abs(from) < STONE.painted; i += 1, from += way * STONE.long) {
          box(STONE.long, STONE.high, STONE.wide, from + way * STONE.long / 2, STONE.high / 2, z, i % 2 ? '#2a2c30' : '#f2c230');
        }
        const far = walk.near.long - Math.abs(from);
        box(far, STONE.high, STONE.wide, from + way * far / 2, STONE.high / 2, z, stone);
      }
      // At the bars: a slope from the road up to the footpath.
      const run = 0.34;
      box(zebra.right - zebra.left, 0.03, Math.hypot(run, walk.high), 0, walk.high / 2, edge + side * run / 2, stone, { rx: side * Math.atan2(walk.high, run) });
    }

    // Paint lies a little above the road, clear of it: two sheets at one height flicker.
    const high = 0.04, thick = 0.012;
    for (const z of zebra.bars) box(zebra.right - zebra.left, thick, zebra.bar, 0, high, z, paint);
    // The line each lane stops at: on the right for the near lane, whose traffic comes from the right.
    const { near, far } = road.lanes;
    const lane = Math.abs(road.middle - road.from) - 0.25;
    box(0.3, thick, lane, -near.way * zebra.stop, high, near.z, paint);
    box(0.3, thick, lane, -far.way * zebra.stop, high, far.z, paint);
    // The broken line down the middle: two metres of paint, two and a half of gap. None across the bars.
    for (const way of [-1, 1]) {
      for (let x = zebra.stop + 0.9; x < road.long - 2; x += 4.5) box(2, thick, 0.14, way * (x + 1), high, road.middle, paint);
    }

    // The lamp posts stand on the footpaths, so their feet are a kerb's height up.
    for (const each of lamps.split(',').map((one) => one.trim().split(/\s+/).map(Number)).filter((one) => one.length === 3)) {
      const [x, z, out] = each;
      for (const part of lampParts(4.6, '#3c464d', '#fff1c4', x, z, out)) {
        part.matrix.premultiply(new THREE.Matrix4().makeTranslation(0, walk.high, 0));
        parts.push(part);
      }
    }

    return parts;
  },
});

/**
 * Trees planted along both sides of a road, each in its own square of earth.
 * One mesh, however many trees.
 */
AFRAME.registerComponent('avenue', {
  schema: {
    length: { type: 'number', default: 40 },
    /** Distance from the centre line to each row. */
    offset: { type: 'number', default: 4.1 },
    spacing: { type: 'number', default: 7 },
    height: { type: 'number', default: 5.2 },
    leaf: { type: 'color', default: '#4a8a45' },
    seed: { type: 'number', default: 61 },
    /** Only the squares of earth — for a land that stands real trees in them. */
    bare: { type: 'boolean', default: false },
  },

  ...direct,

  parts() {
    const { length, offset, spacing, height, leaf, seed, bare } = this.data;
    const random = seeded(seed);
    const parts = [];

    for (let z = 0; z > -length; z -= spacing) {
      for (const sx of [-1, 1]) {
        const x = sx * offset;
        const zz = z - (sx > 0 ? spacing / 2 : 0); // staggered, not in pairs

        parts.push({
          geometry: new THREE.BoxGeometry(1.1, 0.1, 1.1), matrix: place(x, 0.05, zz), color: '#6e5a40',
        });
        const h = height * (0.85 + random() * 0.3);
        if (bare) continue;
        parts.push(...roundParts(x, zz, h, hazed(leaf, '#9fc25f', random() * 0.35), '#5d4632', random));
        this.spots.push({ x, z: zz, r: h * 0.42 });
      }
    }

    return parts;
  },
});
