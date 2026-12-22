/**
 * A book fair's stall: a table under a striped awning, books laid out on it
 * in piles and fanned open, and a rack of books standing up along its back.
 * Used by the book fair the sight words and "A and An" lessons are taught at
 * (tools/lib/kitabmela.js).
 *
 * The market `stall` (street.js) heaps coloured lumps in baskets, which reads
 * as fruit; a book stall is known by flat oblongs in piles and spines in a
 * row, so it is its own builder. Every book is a box: from the child's place
 * a cover and a spine are all that show.
 */

import { seeded } from './random.js';
import { direct, hazed, place, rod } from './terrain.js';

AFRAME.registerComponent('bookstall', {
  schema: {
    width: { type: 'number', default: 2.6 },
    depth: { type: 'number', default: 1.4 },
    awning: { type: 'color', default: '#1f6fd0' },
    stripe: { type: 'color', default: '#f4ead6' },
    /** The colours the covers are drawn from. */
    covers: { type: 'string', default: '#c8202f, #1f6fd0, #f4b400, #1f9d4d, #7b3fc4, #f26a1b, #d6337f, #f4f1e6' },
    seed: { type: 'number', default: 1 },
  },

  ...direct,

  parts() {
    const { width: w, depth: d, awning, stripe, covers, seed } = this.data;
    const random = seeded(seed);
    const colours = covers.split(',').map((c) => c.trim());
    const cover = () => hazed(colours[Math.floor(random() * colours.length)], '#ffffff', random() * 0.15);
    const parts = [];
    const wood = '#8a6238';
    const TOP = 0.86;
    this.spots.push({ x: 0, z: 0.1, r: Math.max(w, d) * 0.72 });

    // Table: a top with a cloth over it, four legs; the awning's poles.
    parts.push({ geometry: new THREE.BoxGeometry(w, 0.06, d), matrix: place(0, TOP, 0), color: wood });
    parts.push({ geometry: new THREE.BoxGeometry(w + 0.04, 0.34, 0.02), matrix: place(0, TOP - 0.16, d / 2 + 0.01), color: '#e9dcc0' });
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      parts.push(rod([sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08)], [sx * (w / 2 - 0.08), TOP, sz * (d / 2 - 0.08)], 0.035, wood, 4));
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

    // Front half of the table: piles of books, each a little turned.
    const PILES = Math.max(3, Math.round(w / 0.42));
    for (let i = 0; i < PILES; i += 1) {
      const x = -w / 2 + ((i + 0.5) * w) / PILES;
      const z = d * 0.18 + (random() - 0.5) * 0.08;
      let y = TOP + 0.03;
      const many = 2 + Math.floor(random() * 4);
      for (let k = 0; k < many; k += 1) {
        const thick = 0.025 + random() * 0.025;
        parts.push({
          geometry: new THREE.BoxGeometry(0.22, thick, 0.3),
          matrix: place(x + (random() - 0.5) * 0.03, y + thick / 2, z, { ry: (random() - 0.5) * 0.5 }),
          color: cover(),
        });
        y += thick;
      }
    }

    // Back of the table: a rack, and books standing in it, spines out.
    const RACK = -d / 2 + 0.2;
    parts.push({ geometry: new THREE.BoxGeometry(w - 0.1, 0.04, 0.28), matrix: place(0, TOP + 0.32, RACK), color: wood });
    parts.push({ geometry: new THREE.BoxGeometry(w - 0.1, 0.62, 0.02), matrix: place(0, TOP + 0.31, RACK - 0.14), color: '#b48a57' });
    for (const shelfY of [TOP + 0.03, TOP + 0.34]) {
      let x = -w / 2 + 0.1;
      while (x < w / 2 - 0.12) {
        const thick = 0.03 + random() * 0.04;
        const tall = 0.2 + random() * 0.08;
        parts.push({
          geometry: new THREE.BoxGeometry(thick, tall, 0.2),
          matrix: place(x + thick / 2, shelfY + tall / 2, RACK, { rz: random() < 0.12 ? 0.18 : 0 }),
          color: cover(),
        });
        x += thick + 0.004;
      }
    }

    return parts;
  },
});
