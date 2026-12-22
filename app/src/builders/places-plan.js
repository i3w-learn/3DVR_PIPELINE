/**
 * Where everything stands on Station Road (app/stages/stationroad.json), the
 * town main road the "places around us" lesson is a walk down.
 *
 * One file for the place and the names (written by tools/build/places.js)
 * and the people and moving things in it (placeslife.js), so they cannot
 * drift apart. Numbers only, so the browser and the tool can both read it.
 *
 * All in the road's own space: the child starts at 0 0 0 looking along -z,
 * and the land slides under them from stop to stop (travel.js), never
 * turning. So every place is AHEAD of the spot the child stands to see it:
 * the places stand on the left and the right of the road by turns, a little
 * way down from the stop, each turned part of the way towards the child
 * coming up the road, and the child stands on the other half of the road
 * from it, so it is seen from the front and not side-on. No two stops are
 * more than 14 m apart: further than that is not walked.
 */

/** Strong and all different; none sky blue (they hang against the sky) and none the grey of the road. */
export const PLACE_COLOURS = {
  title: '#8a3b12',
  hospital: '#c62828',
  police: '#283593',
  post: '#d84315',
  bank: '#00695c',
  school: '#6a1b9a',
  temple: '#e65100',
  park: '#2e7d32',
  station: '#4e342e',
  bye: '#ad1457',
};

/** What happens on each step, in step order: the name of a method in placeslife.js. The tool writes the same list into the lesson. */
export const ACTS = ['hello', 'hospital', 'police', 'post', 'bank', 'school', 'temple', 'park', 'station', 'bye'];

/** Where the fronts of the shops and houses along the road stand, metres either side of its middle. */
export const FRONT = 8.2;
/** Half the width of the road itself (asphalt); the footpaths run from here to the fronts. */
export const ROAD = 4.6;

/** How far, in degrees, each place on the road is turned from square to the road towards the child coming up it. */
export const TURN = 32;

/**
 * The places, each a `building` (building.js) unless it says not. `side` -1
 * is the left of the road, 1 the right; `z` is the middle of its front;
 * `back` how far its front stands behind the line of the shop fronts (a
 * forecourt or a yard before it). The rest is handed to the builder.
 */
export const PLACES = {
  hospital: { side: -1, z: -23.5, back: 2.6, width: 14, depth: 9, floors: 3, windows: 5, sign: 'HOSPITAL', wall: '#f4f4f0', trim: '#c62828', roof: '#d9d6cf' },
  police: { side: 1, z: -35.5, back: 2.2, width: 12, depth: 8, floors: 2, windows: 4, sign: 'POLICE STATION', wall: '#efe3c6', trim: '#2b3a7a', roof: '#d2c9b4' },
  post: { side: -1, z: -47.5, back: 1.8, width: 11, depth: 8, floors: 2, windows: 4, sign: 'POST OFFICE', wall: '#f3e2cf', trim: '#b3261e', roof: '#d2c9b4' },
  bank: { side: 1, z: -59.5, back: 1.8, width: 11, depth: 8, floors: 2, windows: 4, sign: 'BANK', wall: '#e4ebf1', trim: '#1f4e8c', roof: '#cfd3d6' },
  school: { side: -1, z: -71.5, back: 5.0, width: 17, depth: 9, floors: 2, windows: 6, sign: 'SCHOOL', wall: '#f5e3a6', trim: '#8a2f1c', roof: '#d8cfb4' },
  temple: { side: 1, z: -83.0, back: 2.4, kind: 'temple', width: 7.5, depth: 6.0 },
  park: { side: -1, z: -92.0, back: 0, kind: 'park', width: 15, depth: 12 },
  station: { side: 0, x: 0, z: -113.5, back: 0, width: 22, depth: 9, floors: 3, windows: 7, sign: 'RAILWAY STATION', wall: '#ecd2ae', trim: '#8e2a1c', roof: '#d6c6aa' },
};

/** Which way a place's front faces: radians from +z (towards where the child started). */
export function facingOf(name) {
  const p = PLACES[name];
  if (!p.side) return 0;
  return p.side < 0 ? ((90 - TURN) * Math.PI) / 180 : (-(90 - TURN) * Math.PI) / 180;
}

/** The middle of a place's front on the ground: x, z. */
export function frontOf(name) {
  const p = PLACES[name];
  if (!p.side) return [p.x, p.z];
  return [p.side * (FRONT + p.back), p.z];
}

/** The middle of a place's building (where its entity stands): its front, moved back by half its depth. */
export function middleOf(name) {
  const [fx, fz] = frontOf(name);
  const f = facingOf(name), d = PLACES[name].depth / 2;
  return [fx - Math.sin(f) * d, fz - Math.cos(f) * d];
}

/** A place in front of a place's front: `out` metres out from it, `across` metres along it to its own right as one faces it. */
export function outFrom(name, out, across = 0) {
  const [fx, fz] = frontOf(name);
  const f = facingOf(name);
  return [fx + Math.sin(f) * out - Math.cos(f) * across, fz + Math.cos(f) * out + Math.sin(f) * across];
}

/**
 * The stops, in step order. `stand` is where the child stands (x, z);
 * `girl` where the girl who walks the road with the child is for it, and
 * which way she faces (radians, 0 is +z, towards where the child started);
 * `nameAside` moves the stop's name that far to the right of the child, off
 * the place it would hide.
 */
export const STOPS = {
  hello: { stand: [0, 0], girl: { x: 0.9, z: -3.6, facing: -0.1 } },
  hospital: { stand: [2.2, -11.0], girl: { x: -0.6, z: -16.6, facing: 0.6 }, nameAside: 0.6 },
  police: { stand: [-2.2, -23.0], girl: { x: 4.0, z: -29.6, facing: -2.2 }, nameAside: -0.6 },
  post: { stand: [2.2, -35.0], girl: { x: -5.0, z: -41.3, facing: -1.35 }, nameAside: 0.6 },
  bank: { stand: [-2.2, -47.0], girl: { x: 1.6, z: -52.0, facing: 0.0 }, nameAside: -0.6 },
  school: { stand: [2.2, -59.0], girl: { x: -1.2, z: -63.8, facing: 0.4 }, nameAside: 0.8 },
  temple: { stand: [-2.2, -71.0], girl: { x: 0, z: 0, facing: 0 }, nameAside: -0.8 },
  park: { stand: [2.6, -81.0], girl: { x: -7.4, z: -88.3, facing: -1.4 }, nameAside: -1.2 },
  station: { stand: [1.0, -93.6], girl: { x: 2.8, z: -99.2, facing: Math.PI - 0.5 }, nameAside: 0.4 },
  bye: { stand: [1.0, -93.6], girl: { x: 1.5, z: -97.8, facing: 0.05 } },
};

// The girl's spot at the temple and the park comes from the places themselves.
{
  const [tx, tz] = outFrom('temple', 2.2, 0);
  STOPS.temple.girl = { x: tx, z: tz, facing: facingOf('temple') + Math.PI };
}

/** The ambulance: where it stops, by the left kerb before the hospital, nose to the child. It comes down the road from `from` metres further on. */
export const AMBULANCE = { x: -3.3, z: -21.2, from: -62, arrive: 4.2, speed: 8, brake: 3.2 };
/** The red cross sign on its two posts at the corner of the hospital's forecourt. */
export const CROSS = { x: -6.9, z: -15.4, turn: 0.55 };

/** The policeman at the police station's gate, and where he looks. */
export const POLICEMAN = { x: 6.4, z: -29.4, turn: -2.0 };

/** The red post box on the footpath before the post office; its slot is `slot` metres up. */
export const POSTBOX = { x: -6.2, z: -41.2, turn: 1.1, slot: 1.28 };
/** The postman by the post office door. */
export const POSTMAN = { across: 3.6, out: 1.0 };

/** The woman who goes into the bank: from where she starts, up to its door and in. */
export const BANKER = { from: [2.4, -52.6] };

/** The school's front wall, along the line of the shop fronts, with the gate in it; and the two children who go in. */
export const SCHOOLWALL = { x: -FRONT - 0.3, from: -63.2, to: -80.6, gate: [-69.4, -72.6] };
export const PUPILS = { from: [[-1.0, -64.0], [-0.2, -64.8]], gate: [-8.6, -71.0], inside: [-12.2, -72.0] };

/** The park: its railing along the road, the gate, the swing (its top bar's middle and which way it swings) and the slide. */
export const PARK = { rail: -FRONT - 0.2, from: -84.0, to: -100.6, gate: [-87.0, -89.6], swing: { x: -10.6, z: -93.0, turn: 0.9, high: 2.3 }, slide: { x: -15.0, z: -97.0 } };

/**
 * The railway: the platform across the end of the road (from its front edge
 * to its back edge, and how high), the line behind it, and the train, which
 * comes in from the right and stops along the platform.
 */
export const PLATFORM = { front: -101.4, back: -106.2, left: -48, right: 48, high: 0.84 };
export const LINE = { z: -108.2 };
/** The train: where the front of its engine stops, how far off to the right it starts, when it stops (seconds after the child arrives), its speed and how hard it brakes. */
export const TRAIN = { stopX: -27.0, from: 150, arrive: 7.0, speed: 14, brake: 1.4, y: 0.24 };

/** An easy walk, in metres a second, and the seconds it takes to get up to it (travel.js `PACE`, `EASE`). */
export const WALK = { pace: 1.7, ease: 0.7 };

/** Seconds the walk to a stop takes from the one before (0 for the first). */
export function walkSeconds(act) {
  const i = ACTS.indexOf(act);
  if (i <= 0) return 0;
  const [x0, z0] = STOPS[ACTS[i - 1]].stand, [x1, z1] = STOPS[act].stand;
  const long = Math.hypot(x1 - x0, z1 - z0);
  return long < 0.01 ? 0 : long / WALK.pace + Math.min(WALK.ease, long / WALK.pace);
}
