/**
 * A room, seen from inside.
 *
 * "Going into the school" is not a door that opens — it is a different place.
 * The PRD's two base stages are outdoor and indoor for exactly this reason: an
 * interior needs its own floor, its own walls, its own light and no sky, and
 * putting one inside an exterior building would mean modelling every wall
 * twice and lighting a scene that is half daylight and half not.
 *
 * So a classroom is its own land. The teacher moves the class into it the same
 * way she moves them to the next step, and the child is simply inside.
 *
 * The shell is five boxes turned inward: floor, ceiling, three walls, and the
 * fourth wall left open behind the viewer. Leaving it open is what stops the
 * room feeling like a box — a child standing in a sealed cube feels shut in,
 * and there is nothing behind them to see anyway.
 *
 * ## The light in it
 *
 * A room lit evenly from everywhere is a drawing of a room. What makes a real
 * one look like a place is two things the eye never notices and always
 * misses: every corner is a little darker than the middle of its wall,
 * because less of the room can shine into a corner; and the daylight has
 * somewhere it comes from, so the panes are the brightest thing in the room
 * and there is a pool of light on the floor by each window.
 *
 * Working that out properly while the lesson runs is far beyond a headset.
 * So it is painted on once, when the room is built (see `shade`): soft dark
 * bands where the walls meet the floor, the ceiling and each other, and soft
 * bright patches where the windows' light lands. It is one extra thing to
 * draw, a hundred or so triangles, with no picture and no shadow map, and it
 * is worked out from the room's own numbers and the land's sun, so it is the
 * same on every headset.
 */

import { builtMaterial, mergeBoxes } from './merge-boxes.js';

/** One doorway size for every room, so frames and portals line up. */
const DOOR_WIDTH = 1.3;
const DOOR_HEIGHT = 2.15;

/**
 * Read `left@-2.6, left@2.2, back` into door positions per wall.
 *
 * A bare name means the middle of that wall, which is what a room with one
 * way out wants — and that is every room except the corridor.
 */
function parseDoors(spec) {
  const doors = { left: [], right: [], back: [] };

  for (const entry of spec.split(',')) {
    const [name, offset] = entry.trim().split('@');
    if (!doors[name]) continue;
    doors[name].push(Number(offset ?? 0) || 0);
  }

  return doors;
}

/** One flat four-cornered patch of shade (`tint` null) or of light. `strengths` is how much at each corner. */
function patch(out, corners, strengths, tint) {
  const first = out.position.length / 3;

  corners.forEach((corner, i) => {
    out.position.push(corner[0], corner[1], corner[2]);
    const s = strengths[i];
    // Shade takes light away and adds none; light adds and takes none away
    // (see the blending of the material in `shade`).
    if (tint) out.colour.push(tint[0] * s, tint[1] * s, tint[2] * s, 0);
    else out.colour.push(0, 0, 0, s);
  });

  out.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
}

/**
 * A band along an edge from `a` to `b`, reaching `into` the surface.
 * `stops` is how strong it is at each distance from the edge: strong at the
 * edge, weak a hand's width in, nothing at its far side.
 */
function band(out, a, b, into, stops, tint = null) {
  const at = (p, d) => [p[0] + into[0] * d, p[1] + into[1] * d, p[2] + into[2] * d];

  for (let i = 0; i < stops.length - 1; i += 1) {
    const [d0, s0] = stops[i];
    const [d1, s1] = stops[i + 1];
    patch(out, [at(a, d0), at(b, d0), at(b, d1), at(a, d1)], [s0, s0, s1, s1], tint);
  }
}

/**
 * The solid runs of a wall, given where its holes are.
 *
 * Walks from one end to the other, stopping at each opening. A run shorter
 * than a centimetre is dropped: two doors close enough to touch would
 * otherwise leave a sliver of wall standing between them.
 */
function segments(from, to, openings) {
  const runs = [];
  let cursor = from;

  for (const centre of [...openings].sort((a, b) => a - b)) {
    const start = centre - DOOR_WIDTH / 2;
    if (start - cursor > 0.01) runs.push([cursor, start]);
    cursor = centre + DOOR_WIDTH / 2;
  }

  if (to - cursor > 0.01) runs.push([cursor, to]);
  return runs;
}

AFRAME.registerComponent('room', {
  schema: {
    width: { type: 'number', default: 9 },
    depth: { type: 'number', default: 7 },
    height: { type: 'number', default: 3.2 },

    /** Windows along each side wall. */
    windows: { type: 'number', default: 2 },

    /**
     * Where the doorways are.
     *
     * A comma-separated list of `left`, `right` or `back`, each optionally
     * followed by `@` and a position along that wall — so
     * `left@-2.6, left@2.2, back` is two doors down the left side and one at
     * the end. Without an offset a door sits in the middle of its wall.
     *
     * A room you can only be put into is a picture. A doorway is where a
     * `portal` prop stands, and walking into one moves the class to the land
     * on the other side. The corridor needs more than one door per side
     * because the school has more than three rooms.
     */
    doors: { type: 'string', default: '' },

    wall: { type: 'color', default: '#f0e9dc' },
    /** The painted dado every Indian classroom has, waist high. */
    dado: { type: 'color', default: '#7a9aa8' },
    floor: { type: 'color', default: '#b8a68f' },
    trimColor: { type: 'color', default: '#8a6a45' },
    ceiling: { type: 'color', default: '#f5f2ec' },
  },

  init() {
    this.build();
  },

  update() {
    this.build();
  },

  /**
   * Bake the boxes into one mesh.
   *
   * A frame late, because the boxes are entities and their meshes do not exist
   * until A-Frame has attached them. Without this every box is its own draw
   * call, and five buildings put the scene four times over its budget.
   */
  bake() {
    cancelAnimationFrame(this.pending);
    this.pending = requestAnimationFrame(() => mergeBoxes(this.el, builtMaterial()));
  },

  remove() {
    cancelAnimationFrame(this.pending);
    this.el.getObject3D('shading')?.geometry.dispose();
    this.el.removeObject3D('shading');
    this.shading?.dispose();
  },

  build() {
    this.el.innerHTML = '';

    const { width, depth, height, wall, floor, ceiling } = this.data;
    const t = 0.15; // wall thickness

    // A centimetre above the outdoor ground plane, which is still there at
    // y = 0 underneath. Flush, the two fought and the room came out paved.
    this.block(width, t, depth, 0, -t / 2 + 0.01, 0, floor);
    this.block(width, t, depth, 0, height + t / 2, 0, ceiling);

    // Back wall, and the two sides. The front is left open.
    const doors = parseDoors(this.data.doors);

    if (doors.back.length) this.backWall(doors.back);
    else this.block(width, height, t, 0, height / 2, -depth / 2, wall);

    for (const [name, side] of [['left', -1], ['right', 1]]) {
      if (doors[name].length) this.sideWall(side, doors[name]);
      else this.block(t, height, depth, side * width / 2, height / 2, 0, wall);
    }

    this.dado();
    this.windows();
    this.shade(doors);

    this.bake();
  },

  /**
   * Paint the room's light on: the shade in its corners and the daylight
   * from its windows. See "The light in it" at the top of this file.
   */
  shade(doors) {
    const { width, depth, height, windows } = this.data;
    const out = { position: [], colour: [], index: [] };

    // The inner faces of the walls, and a finger's width in front of each
    // surface: clear of the dado, which stands a centimetre proud of the
    // wall, and behind the window panes, which stand further out.
    const W = width / 2 - 0.075, D = depth / 2 - 0.075, front = depth / 2;
    const OFF = 0.02;
    const low = 0.016, high = height - 0.006;

    // How dark at each distance (metres) from the edge.
    const FLOOR = [[0, 0.38], [0.25, 0.2], [1.1, 0]];
    const FOOT = [[0, 0.32], [0.2, 0.15], [0.7, 0]];
    const CEILING = [[0, 0.36], [0.35, 0.18], [1.3, 0]];
    const HEAD = [[0, 0.32], [0.25, 0.14], [0.8, 0]];
    const CORNER = [[0, 0.34], [0.22, 0.15], [0.8, 0]];

    for (const [name, side] of [['left', -1], ['right', 1]]) {
      const x = side * W, inward = [-side, 0, 0];

      // Where the wall meets the floor: on the floor and up the wall, but
      // not across a doorway, where there is no wall for the floor to meet.
      for (const [from, to] of segments(-D, front, doors[name])) {
        band(out, [x, low, from], [x, low, to], inward, FLOOR);
        band(out, [x - side * OFF, 0.01, from], [x - side * OFF, 0.01, to], [0, 1, 0], FOOT);
      }
      // Where it meets the ceiling, and where it meets the back wall.
      band(out, [x, high, -D], [x, high, front], inward, CEILING);
      band(out, [x - side * OFF, height, -D], [x - side * OFF, height, front], [0, -1, 0], HEAD);
      band(out, [x - side * OFF, 0, -D], [x - side * OFF, height, -D], [0, 0, 1], CORNER);
      band(out, [x, 0, -D + OFF], [x, height, -D + OFF], inward, CORNER);
    }

    for (const [from, to] of segments(-W, W, doors.back)) {
      band(out, [from, low, -D], [to, low, -D], [0, 0, 1], FLOOR);
      band(out, [from, 0.01, -D + OFF], [to, 0.01, -D + OFF], [0, 1, 0], FOOT);
    }
    band(out, [-W, high, -D], [W, high, -D], [0, 0, 1], CEILING);
    band(out, [-W, height, -D + OFF], [W, height, -D + OFF], [0, -1, 0], HEAD);

    // Daylight. The way the sun's light travels, from where the land put its sun.
    const sun = document.querySelector('#sun')?.getAttribute('position') ?? { x: 6, y: 9, z: 5 };
    const far = Math.hypot(sun.x, sun.y, sun.z) || 1;
    const ray = [-sun.x / far, -sun.y / far, -sun.z / far];
    const SKY = [0.8, 0.9, 1], SUN = [1, 0.88, 0.62];
    const keep = (x, z) => [Math.min(W - 0.05, Math.max(-W + 0.05, x)), low + 0.002, Math.min(front, Math.max(-D + 0.05, z))];

    const span = depth - 2;
    for (let i = 0; i < windows; i += 1) {
      const t = windows === 1 ? 0.5 : i / (windows - 1);
      const z = -span / 2 + t * span;
      const sill = height * 0.55 - 0.65, top = height * 0.55 + 0.65;

      for (const side of [-1, 1]) {
        // The panes: the brightest thing in the room, brighter at the top, where the sky is.
        const pane = side * (width / 2 - 0.115);
        patch(out, [[pane, sill, z - 0.7], [pane, sill, z + 0.7], [pane, top, z + 0.7], [pane, top, z - 0.7]], [0.014, 0.014, 0.03, 0.03], SKY);

        // The sky's light on the floor under the window: wide, soft and cool.
        const ACROSS = [[0.05, 0], [0.75, 1], [2.4, 0]], ALONG = [[-1.35, 0], [-0.45, 1], [0.45, 1], [1.35, 0]];
        for (let a = 0; a < ACROSS.length - 1; a += 1) {
          for (let b = 0; b < ALONG.length - 1; b += 1) {
            const [d0, s0] = ACROSS[a], [d1, s1] = ACROSS[a + 1];
            const [z0, t0] = ALONG[b], [z1, t1] = ALONG[b + 1];
            const x0 = side * (W - d0), x1 = side * (W - d1);
            patch(out, [keep(x0, z + z0), keep(x0, z + z1), keep(x1, z + z1), keep(x1, z + z0)],
              [s0 * t0, s0 * t1, s1 * t1, s1 * t0].map((s) => s * 0.02), SKY);
          }
        }

        // The sun's own patch, through the windows on the side the sun is:
        // the window's shape, thrown down the way the light is travelling,
        // with a soft edge all round.
        if (Math.sign(sun.x) !== side || ray[1] > -0.25) continue;
        const land = (y, at) => {
          const reach = (y - low) / -ray[1];
          return keep(side * W + ray[0] * reach, at + ray[2] * reach);
        };
        const shape = [land(sill, z - 0.7), land(sill, z + 0.7), land(top, z + 0.7), land(top, z - 0.7)];
        const middle = [0, 1, 2].map((k) => (shape[0][k] + shape[1][k] + shape[2][k] + shape[3][k]) / 4);
        const grown = (by) => shape.map((p) => keep(middle[0] + (p[0] - middle[0]) * by, middle[2] + (p[2] - middle[2]) * by));
        const core = grown(0.72), edge = grown(1.35);
        const BRIGHT = 0.055;
        patch(out, core, [BRIGHT, BRIGHT, BRIGHT, BRIGHT], SUN);
        for (let k = 0; k < 4; k += 1) {
          const n = (k + 1) % 4;
          patch(out, [core[k], core[n], edge[n], edge[k]], [BRIGHT, BRIGHT, 0, 0], SUN);
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(out.position, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(out.colour, 4));
    geometry.setIndex(out.index);

    // One sheet does both jobs. What it adds to the picture is its colour;
    // what it takes away is its alpha. Shade has no colour and some alpha,
    // light has colour and no alpha.
    this.shading ??= new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false,
      // Seen from either face, and still drawn once: left to itself, a
      // see-through sheet with two faces is drawn twice, backs then fronts.
      side: THREE.DoubleSide, forceSinglePass: true,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });

    this.el.getObject3D('shading')?.geometry.dispose();
    const mesh = new THREE.Mesh(geometry, this.shading);
    // Before anything else see-through in the room (name cards, rings, the
    // soft shadows under things), so it lies under them and not over them.
    mesh.renderOrder = -1;
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    this.el.setObject3D('shading', mesh);
  },

  /**
   * A side wall with doorways in it.
   *
   * Boxes cannot be subtracted from each other, so the wall is built as the
   * pieces around the openings: `segments` works out where the solid runs go,
   * and each opening gets a lintel over it, an alcove behind it and a door
   * hung in it.
   */
  sideWall(side, openings) {
    const { width, height, depth, wall } = this.data;
    const t = 0.15;
    const x = side * width / 2;

    for (const [from, to] of segments(-depth / 2, depth / 2, openings)) {
      this.block(t, height, to - from, x, height / 2, (from + to) / 2, wall);
    }

    for (const z of openings) {
      this.block(t, height - DOOR_HEIGHT, DOOR_WIDTH, x, DOOR_HEIGHT + (height - DOOR_HEIGHT) / 2, z, wall);
      this.alcove(x + side * 0.45, z, side * 90);
      this.doorFrame(x + side * 0.02, z, side * 90);
      this.hangDoor(x - side * 0.06, z, side * 90);
    }
  },

  /** The far wall. Same idea, running across x instead of along z. */
  backWall(openings) {
    const { width, height, depth, wall } = this.data;
    const t = 0.15;
    const z = -depth / 2;

    for (const [from, to] of segments(-width / 2, width / 2, openings)) {
      this.block(to - from, height, t, (from + to) / 2, height / 2, z, wall);
    }

    for (const x of openings) {
      this.block(DOOR_WIDTH, height - DOOR_HEIGHT, t, x, DOOR_HEIGHT + (height - DOOR_HEIGHT) / 2, z, wall);
      this.alcove(x, z - 0.45, 0);
      this.doorFrame(x, z - 0.02, 0);
      this.hangDoor(x, z + 0.06, 0);
    }
  },

  /**
   * The shallow space behind a doorway.
   *
   * A single dark box was the obvious version and it was wrong: it read as a
   * black rectangle painted on the wall, not as somewhere. What makes it a
   * passage is that it has a lit floor and lit sides, and only the far end is
   * dark — the eye takes the receding floor as depth, and stops asking.
   */
  alcove(x, z, yaw) {
    const { wall, floor } = this.data;
    const flat = yaw === 0;
    const deep = 0.9;

    // Sized in the opening's own axes: a doorway in the back wall runs across
    // x, one in a side wall runs across z.
    const w = flat ? DOOR_WIDTH : deep;
    const d = flat ? deep : DOOR_WIDTH;

    // Every surface in here is darker than the same surface in the room. No
    // light reaches a recess, and matching the room's own colours made the
    // alcove read as a white panel stuck on the wall rather than as a way
    // through.
    this.block(w, 0.04, d, x, 0.03, z, '#6b5c4c');
    this.block(w, 0.04, d, x, DOOR_HEIGHT - 0.02, z, '#8b8579');

    const offset = DOOR_WIDTH / 2;
    for (const s of [-1, 1]) {
      this.block(
        flat ? 0.04 : deep, DOOR_HEIGHT, flat ? deep : 0.04,
        x + (flat ? s * offset : 0), DOOR_HEIGHT / 2, z + (flat ? 0 : s * offset),
        '#9a9184'
      );
    }

    this.block(
      flat ? DOOR_WIDTH : 0.04, DOOR_HEIGHT, flat ? 0.04 : DOOR_WIDTH,
      x + (flat ? 0 : Math.sign(x) * deep / 2), DOOR_HEIGHT / 2, z + (flat ? -deep / 2 : 0),
      '#2a231d'
    );
  },

  /**
   * A real door in the opening, which opens as somebody comes to it.
   *
   * `data-keep`, because its leaf swings and a baked box cannot move. One leaf
   * rather than two: this is a room off a corridor, not an entrance.
   */
  hangDoor(x, z, yaw) {
    const el = document.createElement('a-entity');
    el.dataset.keep = '';
    el.classList.add('clickable');
    el.setAttribute('position', `${x} 0 ${z}`);
    el.setAttribute('rotation', `0 ${yaw} 0`);
    el.setAttribute('door', {
      width: DOOR_WIDTH,
      height: DOOR_HEIGHT,
      leaves: 1,
      // No frame of its own — the doorway already has one.
      frameDepth: 0,
    });
    el.setAttribute('auto-open', { range: 3.2, release: 4.6 });
    this.el.appendChild(el);
  },

  /** The frame around a doorway, so the hole has an edge. */
  doorFrame(x, z, yaw) {
    const { trimColor } = this.data;
    const t = 0.1;
    const flat = yaw === 0;

    const w = flat ? DOOR_WIDTH + t * 2 : t;
    const d = flat ? t : DOOR_WIDTH + t * 2;

    this.block(w, t, d, x, DOOR_HEIGHT + t / 2, z, trimColor);

    // The jambs are the same square post either way; only which axis they
    // step along changes.
    const offset = DOOR_WIDTH / 2 + t / 2;
    for (const s of [-1, 1]) {
      this.block(
        t, DOOR_HEIGHT + t, t,
        x + (flat ? s * offset : 0),
        (DOOR_HEIGHT + t) / 2,
        z + (flat ? 0 : s * offset),
        trimColor
      );
    }
  },

  /** The painted band around the lower wall, on all three sides. */
  dado() {
    const { width, depth, dado } = this.data;
    const t = 0.16;
    const h = 1.0;

    this.block(width, h, t, 0, h / 2, -depth / 2 + 0.005, dado);
    this.block(t, h, depth, -width / 2 + 0.005, h / 2, 0, dado);
    this.block(t, h, depth, width / 2 - 0.005, h / 2, 0, dado);
  },

  /** Openings along both side walls, so the room has daylight in it. */
  windows() {
    const { width, depth, height, windows } = this.data;
    const span = depth - 2;

    for (let i = 0; i < windows; i += 1) {
      const t = windows === 1 ? 0.5 : i / (windows - 1);
      const z = -span / 2 + t * span;

      for (const side of [-1, 1]) {
        // Just inside the wall's inner face, not level with its centre — the
        // wall has thickness, and a panel placed at the centre line is buried
        // in it and never seen.
        const x = side * (width / 2 - 0.09);

        // A bright panel rather than a hole: a hole would show the void
        // outside the room, and there is nothing out there.
        this.block(0.04, 1.3, 1.4, x, height * 0.55, z, '#dceaf2');
        this.block(0.06, 0.09, 1.55, x, height * 0.55 + 0.7, z, '#8a7a63');
        this.block(0.06, 0.09, 1.55, x, height * 0.55 - 0.7, z, '#8a7a63');
        this.block(0.06, 1.48, 0.09, x, height * 0.55, z, '#8a7a63');
      }
    }
  },

  block(w, h, d, x, y, z, color) {
    const box = document.createElement('a-box');

    box.setAttribute('width', w);
    box.setAttribute('height', h);
    box.setAttribute('depth', d);
    box.setAttribute('position', `${x} ${y} ${z}`);
    // Inward-facing: the viewer is inside, so the back faces are the ones seen.
    box.setAttribute('material', { color, roughness: 0.95, metalness: 0, side: 'double' });

    this.el.appendChild(box);
    return box;
  },
});
