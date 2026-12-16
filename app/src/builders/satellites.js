/**
 * The machines people have put round the Earth.
 *
 * Three satellites and the space station, going slowly round the Earth of the
 * close-up. Each is a foil-wrapped box with a pair of dark blue solar wings,
 * a dish, and one small light that winks — the shape every picture book
 * draws, because it is the shape most of them really are.
 *
 * ## Not to scale, like everything else here
 *
 * Seen from where the child floats, the real station would be a thousandth of
 * a pixel. These are about a tenth of the Earth's width: small enough to read
 * as "tiny thing beside a huge planet", big enough to have wings. See the
 * orrery note at the top of space.js — the truth does not fit in a room.
 *
 * What is kept true is the order of things. The nearer to the Earth, the
 * quicker round it: the lowest satellite takes about 44 seconds, the station
 * 75, the Moon — further out again — about two minutes. (A real low satellite
 * takes ninety minutes and the Moon a month; the proportions between them are
 * squeezed, as the planets' years are.)
 *
 * ## Why the wings always catch the light
 *
 * A satellite keeps its wings turned to the Sun; that is what they are for.
 * Here each craft holds one fixed pose instead of turning as it goes round,
 * with its wings faced halfway between the Sun and the child. Halfway is the
 * pose in which a flat dark panel is both lit and seen face-on — edge-on to
 * either, a wing is a black line and the thing stops reading as a satellite.
 *
 * ## What it costs
 *
 * Each craft is ONE mesh — its boxes are joined when it is built, their
 * colours kept on the corners — and all four share one material. The winking
 * lights are four points in one more. Five instructions to the graphics chip
 * in all, about 800 triangles. Where they are is worked out from the lesson's
 * own clock, so every headset has them in the same place.
 *
 * Registers nothing; `planet` in space.js builds these when asked.
 */

import { pixelsPerRadian } from './view-scale.js';

const FOIL = 0xcaa14a;
const PANEL = 0x1a3270;
const FRAME = 0x9aa3b2;
const WHITE = 0xe9ebee;
const DARK = 0x3a3f4a;

const TURN = Math.PI * 2;
const RAD = Math.PI / 180;

/**
 * The orbits, in multiples of the planet's own radius.
 *
 * `tilt` leans the orbit over, `swing` turns that lean round the planet, and
 * `start` is where on its circle a craft is when the lesson begins. Spread so
 * that at any moment some are in front of the Earth, some beside it and at
 * most one behind.
 */
const ORBITS = [
  { key: 'satellite', high: 1.30, tilt: 28, swing: 20, period: 44, start: 40, wing: 15 },
  { key: 'satellite', high: 1.46, tilt: -52, swing: -60, period: 53, start: 200, wing: 75 },
  { key: 'satellite', high: 1.62, tilt: 76, swing: 100, period: 62, start: 300, wing: -40 },
];
const STATION = { key: 'station', high: 1.85, tilt: 51.6, swing: -20, period: 75, start: 120, wing: 5 };

const colour = new THREE.Color();
const matrix = new THREE.Matrix4();
const normalMatrix = new THREE.Matrix3();
const vertex = new THREE.Vector3();

/**
 * Join simple shapes into one geometry, each keeping its colour on its corners.
 *
 * @param {Array<{geometry: THREE.BufferGeometry, at?: number[], turn?: number[], colour: number}>} parts
 */
function join(parts) {
  let corners = 0;
  let points = 0;
  for (const part of parts) {
    corners += part.geometry.getAttribute('position').count;
    points += part.geometry.index.count;
  }

  const position = new Float32Array(corners * 3);
  const normal = new Float32Array(corners * 3);
  const tint = new Float32Array(corners * 3);
  const index = new Uint16Array(points);
  const euler = new THREE.Euler();
  const quaternion = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);

  let v = 0;
  let i = 0;
  for (const part of parts) {
    const [x, y, z] = part.at ?? [0, 0, 0];
    const [rx, ry, rz] = part.turn ?? [0, 0, 0];
    matrix.compose(vertex.set(x, y, z), quaternion.setFromEuler(euler.set(rx, ry, rz)), one);
    normalMatrix.getNormalMatrix(matrix);
    colour.set(part.colour);

    const from = part.geometry.getAttribute('position');
    const fromNormal = part.geometry.getAttribute('normal');
    const first = v;
    for (let k = 0; k < from.count; k += 1, v += 1) {
      vertex.fromBufferAttribute(from, k).applyMatrix4(matrix).toArray(position, v * 3);
      vertex.fromBufferAttribute(fromNormal, k).applyMatrix3(normalMatrix).normalize().toArray(normal, v * 3);
      colour.toArray(tint, v * 3);
    }
    for (let k = 0; k < part.geometry.index.count; k += 1, i += 1) index[i] = part.geometry.index.getX(k) + first;
    part.geometry.dispose();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return geometry;
}

const box = (w, h, d, at, colour, turn) => ({ geometry: new THREE.BoxGeometry(w, h, d), at, colour, turn });
const rod = (radius, length, at, colour, turn) => ({ geometry: new THREE.CylinderGeometry(radius, radius, length, 8), at, colour, turn });

/**
 * One satellite, about 2.3 across its wings. The wings run along x and face
 * +z; the dish is on top.
 */
function satelliteShape() {
  const parts = [
    // The body, wrapped in gold foil, and a grey collar round its middle.
    box(0.44, 0.5, 0.44, [0, 0, 0], FOIL),
    box(0.47, 0.1, 0.47, [0, 0.02, 0], FRAME),
    // The dish and its mast.
    { geometry: new THREE.CylinderGeometry(0.19, 0.04, 0.1, 12), at: [0, 0.36, 0], colour: WHITE },
    rod(0.014, 0.16, [0, 0.47, 0], FRAME),
    // A stubby aerial underneath.
    rod(0.012, 0.3, [0.12, -0.4, 0.1], FRAME),
  ];

  // Two wings, each a boom and two panels with a gap between — it is the gap
  // that makes a blue rectangle read as a solar panel.
  for (const side of [-1, 1]) {
    parts.push(rod(0.016, 0.92, [side * 0.68, 0, 0], FRAME, [0, 0, Math.PI / 2]));
    parts.push(box(0.4, 0.38, 0.018, [side * 0.52, 0, 0], PANEL));
    parts.push(box(0.4, 0.38, 0.018, [side * 0.95, 0, 0], PANEL));
  }

  return join(parts);
}

/** The station: a long beam, four pairs of big wings, the rooms people live in across the middle. About 3.8 across. */
function stationShape() {
  const parts = [
    box(3.3, 0.09, 0.09, [0, 0, 0], FRAME),
    // The rooms: tubes across the beam, end to end, and one standing up.
    rod(0.17, 1.25, [0, 0, 0.1], WHITE, [Math.PI / 2, 0, 0]),
    rod(0.14, 0.6, [0.02, 0.33, 0.2], WHITE),
    rod(0.13, 0.5, [0, 0, -0.62], DARK, [Math.PI / 2, 0, 0]),
    // Two white radiators.
    box(0.2, 0.62, 0.015, [-0.52, -0.36, 0], WHITE),
    box(0.2, 0.62, 0.015, [0.52, -0.36, 0], WHITE),
  ];

  for (const end of [-1, 1]) {
    for (const along of [1.22, 1.6]) {
      for (const side of [-1, 1]) {
        parts.push(box(0.3, 0.86, 0.016, [end * along, side * 0.55, 0], PANEL));
      }
    }
  }

  return join(parts);
}

const sunward = new THREE.Vector3();
const facing = new THREE.Vector3();
const wingAxis = new THREE.Vector3();
const third = new THREE.Vector3();
const basis = new THREE.Matrix4();
const spin = new THREE.Quaternion();

/**
 * @param {object} options
 * @param {number} options.radius   the planet's radius, in metres
 * @param {number} options.count    how many plain satellites: up to three
 * @param {boolean} options.station the space station as well
 * @returns {{group: THREE.Group, bodies: Array<{key: string, object3D: THREE.Object3D, radius: number}>,
 *            aim: Function, update: Function, dispose: Function}}
 */
export function buildSatellites({ radius, count, station }) {
  const group = new THREE.Group();
  // The shapes above are drawn for an Earth 12 across its radius.
  const scale = radius / 12;

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    metalness: 0.15,
    // The side turned from the Sun is lit a very little by the Earth below;
    // pure black there and half the craft is missing.
    emissive: 0x10141c,
  });

  const orbits = ORBITS.slice(0, Math.max(0, Math.min(count, ORBITS.length)));
  if (station) orbits.push(STATION);

  const shapes = { satellite: orbits.some((o) => o.key === 'satellite') ? satelliteShape() : null, station: station ? stationShape() : null };

  const craft = orbits.map((orbit) => {
    const mesh = new THREE.Mesh(shapes[orbit.key], material);
    mesh.scale.setScalar(scale);
    group.add(mesh);
    return { orbit, mesh, tilt: orbit.tilt * RAD, swing: orbit.swing * RAD };
  });

  // The winking lights: one point each, all drawn together.
  const places = new Float32Array(craft.length * 3);
  const glow = new Float32Array(craft.length * 3);
  const lights = new THREE.BufferGeometry();
  lights.setAttribute('position', new THREE.BufferAttribute(places, 3).setUsage(THREE.DynamicDrawUsage));
  lights.setAttribute('color', new THREE.BufferAttribute(glow, 3).setUsage(THREE.DynamicDrawUsage));

  const points = new THREE.Points(lights, new THREE.ShaderMaterial({
    uniforms: { uSize: { value: 5 } },
    vertexShader: `
      attribute vec3 color;
      uniform float uSize;
      varying vec3 vColor;
      void main() {
        vColor = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        gl_FragColor = vec4(vColor * exp(-dot(p, p) * 4.0), 1.0);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }));
  points.frustumCulled = false;
  group.add(points);

  return {
    group,

    /** For the name tags: each craft, and how far it reaches from its middle. */
    bodies: craft.map(({ orbit, mesh }) => ({ key: orbit.key, object3D: mesh, radius: (orbit.key === 'station' ? 1.15 : 0.75) * scale })),

    /**
     * Turn every craft's wings to catch the light and be seen.
     *
     * @param {THREE.Vector3} toSun     from the planet towards the Sun
     * @param {THREE.Vector3} toViewer  from the planet towards the child — both in the group's own space
     */
    aim(toSun, toViewer) {
      sunward.copy(toSun).normalize();
      // Halfway between the two: lit, and seen nearly face-on.
      facing.copy(toViewer).normalize().add(sunward).normalize();

      for (const { orbit, mesh } of craft) {
        // Any direction square to `facing` will do for the wings; each craft
        // takes a different one, so no two sit at the same angle.
        wingAxis.set(0, 1, 0).cross(facing).normalize();
        spin.setFromAxisAngle(facing, orbit.wing * RAD);
        wingAxis.applyQuaternion(spin);
        third.crossVectors(facing, wingAxis);
        mesh.quaternion.setFromRotationMatrix(basis.makeBasis(wingAxis, third, facing));
      }
    },

    /**
     * @param {number} seconds  into the lesson
     * @param {Element} sceneEl for the size of the lights
     */
    update(seconds, sceneEl) {
      for (let i = 0; i < craft.length; i += 1) {
        const { orbit, mesh, tilt, swing } = craft[i];
        const angle = orbit.start * RAD + (seconds / orbit.period) * TURN;
        const far = orbit.high * radius;

        // A circle in the flat, leaned over by `tilt`, then swung round by `swing`.
        const x = Math.cos(angle) * far;
        const flat = Math.sin(angle) * far;
        const y = -flat * Math.sin(tilt);
        const z = flat * Math.cos(tilt);
        mesh.position.set(x * Math.cos(swing) + z * Math.sin(swing), y, -x * Math.sin(swing) + z * Math.cos(swing));

        // The light sits on the underside of the body and winks: a short
        // flash, then dark, each craft at its own moment. The station's is
        // white and slower; a satellite's is red.
        vertex.set(0, -0.3, 0.05).multiplyScalar(scale).applyQuaternion(mesh.quaternion).add(mesh.position).toArray(places, i * 3);
        const beat = orbit.key === 'station' ? 2.4 : 1.7;
        const since = (seconds + i * 0.61) % beat;
        const flash = Math.max(0, 1 - since / 0.22);
        const red = orbit.key !== 'station';
        glow[i * 3] = flash;
        glow[i * 3 + 1] = red ? flash * 0.16 : flash;
        glow[i * 3 + 2] = red ? flash * 0.1 : flash;
      }

      lights.attributes.position.needsUpdate = true;
      lights.attributes.color.needsUpdate = true;
      // About a seventh of a degree across, and never less than three pixels.
      points.material.uniforms.uSize.value = Math.max(3, pixelsPerRadian(sceneEl) * 0.0026);
    },

    dispose() {
      shapes.satellite?.dispose();
      shapes.station?.dispose();
      material.dispose();
      lights.dispose();
      points.material.dispose();
    },
  };
}
