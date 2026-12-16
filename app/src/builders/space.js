/**
 * The solar system.
 *
 * Nothing else in this project works like this land, and it is worth saying
 * why rather than treating it as one more scene.
 *
 * Every other land is a **place**: a field, a yard, a room. It has a ground
 * plane, a sky that lights it, and objects standing on the floor at the size
 * they really are — one unit is one metre, and that rule is the backbone of
 * the whole pipeline. Space has none of that. There is no ground to stand on,
 * no sky to light anything, and the real numbers are unusable: at any scale
 * where Neptune fits in front of a seated child, the Earth is smaller than a
 * grain of sand.
 *
 * So this is not a place. It is an **orrery** — the brass model of the planets
 * on a schoolroom table, and every teaching decision follows from that:
 *
 * - **Sizes and distances are not to scale, and cannot be.** They are ordered
 *   correctly — Mercury nearest, Neptune furthest, Jupiter biggest — because
 *   the order is the lesson. The ratios are compressed because the truth does
 *   not fit in a room.
 * - **Orbit speeds are compressed too**, but not evenly. Using the real
 *   periods puts Neptune's year at 165 of Earth's, which on screen is a planet
 *   that does not move. Raising them to a power keeps the ordering that
 *   matters — the inner ones are visibly faster — while letting the outer ones
 *   still go round.
 * - **The Sun is the only light.** No sun lamp, no sky fill, no environment
 *   map: one point light at the centre, so every planet is lit from the Sun
 *   and has a night side. That single fact is most of what makes the scene
 *   read as space rather than as balls on black paper.
 *
 * The maps are photographs, and this is the one place in the project where a
 * photograph beats anything we could build. What makes Jupiter Jupiter is its
 * banding, and that is a picture, not geometry.
 *
 * ## What is round it
 *
 * The sky, the shooting stars, the asteroid belt, the satellites and the name
 * tags are all there to make it somewhere rather than a diagram. Two rules
 * hold for every one of them:
 *
 * - **Nothing is rolled while the lesson runs.** Every scatter is seeded, and
 *   everything that moves is worked out from the lesson's own clock
 *   (lesson-seconds.js), so thirty headsets show one sky.
 * - **Far things are far.** The sky is a shell 900 metres out and the
 *   shooting stars are just inside it. Leaning does not slide them against
 *   each other, which is the thing that makes a painted sky swim in a headset.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { buildSatellites } from './satellites.js';
import { LabelSet } from './space-labels.js';
import { pixelsPerRadian } from './view-scale.js';

const PLANETS = 'assets/planets';

const TURN = Math.PI * 2;
const RAD = Math.PI / 180;

const ringLight = new THREE.Vector3();
const ringRotation = new THREE.Matrix4();

/**
 * The Sun's glare, painted once into a small canvas and shared.
 *
 * A radial gradient that reaches zero at the edge. Everything about how the
 * corona looks is in these four colour stops: bright and tight in the middle,
 * a long thin tail out to nothing. A linear falloff gives a visible disc; this
 * one gives a glare.
 */
let corona = null;

function coronaTexture() {
  if (corona) return corona;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;

  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);

  // Read these against the sprite, not on their own.
  //
  // The sprite is seven times the Sun's radius across, so half of it is 3.5R
  // and a stop at fraction f sits at 3.5R × f from the centre. The Sun's own
  // edge is therefore at **f = 0.29** — and that is the number that matters.
  // Tuned tighter than that, every one of these stops falls inside the disc
  // and the glare is completely hidden behind the very thing it is supposed to
  // be coming off, which is exactly what happened: a flat orange ball with a
  // hard edge and no light around it at all.
  //
  // So it is still bright at the edge and only then falls away, reaching
  // nothing about two radii out.
  gradient.addColorStop(0.0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.18, 'rgba(255,250,236,0.85)');
  gradient.addColorStop(0.29, 'rgba(255,226,170,0.52)');
  gradient.addColorStop(0.42, 'rgba(255,186,105,0.22)');
  gradient.addColorStop(0.62, 'rgba(255,150,70,0.07)');
  gradient.addColorStop(1.0, 'rgba(255,140,60,0)');

  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  corona = new THREE.CanvasTexture(canvas);
  return corona;
}

/**
 * The Sun's rays, painted once and shared.
 *
 * A bright light seen through an eye or a lens has a soft burst of rays round
 * it, and without them the Sun here was a lit ball with a fog about it. They
 * are painted pixel by pixel into a small picture: fourteen thin rays, every
 * other one short, each a slightly different width and a little off its even
 * place, because a burst drawn with a ruler is a logo.
 *
 * A picture on one flat card, not a pass over the whole screen: the usual way
 * to make a light bloom is to blur the finished frame, and that costs a
 * headset more than everything else in this land put together.
 */
let rays = null;

function raysTexture() {
  if (rays) return rays;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;

  const context = canvas.getContext('2d');
  const image = context.createImageData(size, size);
  const rand = seeded(5);

  const beams = [];
  for (let i = 0; i < 14; i += 1) {
    const long = i % 2 === 0;
    beams.push({
      angle: ((i + (rand() - 0.5) * 0.6) / 14) * TURN,
      width: 0.03 + rand() * 0.035,
      length: long ? 0.78 + rand() * 0.2 : 0.46 + rand() * 0.16,
      strength: long ? 1 : 0.55,
    });
  }

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x + 0.5) / size * 2 - 1;
      const dy = (y + 0.5) / size * 2 - 1;
      const far = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      let light = 0;
      for (const beam of beams) {
        let off = Math.abs(angle - beam.angle) % TURN;
        if (off > Math.PI) off = TURN - off;
        const reach = Math.max(0, 1 - far / beam.length);
        light += beam.strength * Math.exp(-((off / beam.width) ** 2)) * reach * reach;
      }

      const i = (y * size + x) * 4;
      image.data[i] = 255;
      image.data[i + 1] = 243;
      image.data[i + 2] = 220;
      image.data[i + 3] = Math.min(255, light * 150);
    }
  }

  context.putImageData(image, 0, 0);
  rays = new THREE.CanvasTexture(canvas);
  return rays;
}

/**
 * A card of light that faces the child: the corona, or the rays.
 *
 * Not a sprite, though a sprite is the usual thing. A sprite lies flat to the
 * SCREEN, which is not the same as facing the eye: off to one side of the
 * view it is seen slantwise, and narrower. The Sun is a ball and looks round
 * wherever it is — so when the child turned their head, the glow round the
 * Sun stayed thick on the side nearer the middle of their view and vanished
 * from the other. A card turned to the eye every frame (`faceEye`) is seen
 * square-on from anywhere.
 */
const CARD = new THREE.PlaneGeometry(1, 1);

function glare(texture, color) {
  return new THREE.Mesh(
    CARD,
    new THREE.MeshBasicMaterial({
      map: texture,
      color,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
  );
}

const eyeAt = new THREE.Vector3();

/** Turn a card of light square to the eye, then round on itself by `spin` radians. */
function faceEye(card, sceneEl, spin = 0) {
  const camera = sceneEl.camera;
  if (!camera) return;

  card.lookAt(camera.getWorldPosition(eyeAt));
  if (spin) card.rotateZ(spin);
}

/**
 * Where a point of the sky plate is, in the plate's own space.
 *
 * The plate is a map of the real sky, laid out the way star maps are: right
 * ascension across (zero in the middle, growing to the LEFT, because a sky map
 * is seen from inside) and declination up. Both in degrees.
 */
function onPlate(ascension, declination, target) {
  const ra = ascension * RAD;
  const dec = declination * RAD;
  return target.set(-Math.cos(ra) * Math.cos(dec), Math.sin(dec), Math.sin(ra) * Math.cos(dec));
}

/** The middle of the Milky Way, and the pole of its disc: where the real sky has them. */
const GALAXY_CORE = onPlate(266.405, -28.936, new THREE.Vector3());
const GALAXY_POLE = onPlate(192.859, 27.128, new THREE.Vector3());

/**
 * How to turn the plate so the Milky Way lies where the land wants it.
 *
 * Left as the map has it, the bright middle of the Milky Way would be wherever
 * it happened to fall — behind the child, as it turned out. A land composes
 * its sky like anything else in it, so it says three things: where the bright
 * middle goes (`azimuth` degrees right of straight ahead, `elevation` degrees
 * up), and how the band leans as it passes through there (`roll`: 0 is level,
 * negative runs down to the right).
 *
 * The same sum is in tools/fetch/space-sky.js, which paints the colour clouds
 * into the plate where the child will see them; keep the two in step.
 */
function skyTurn(azimuth, elevation, roll) {
  const az = azimuth * RAD;
  const el = elevation * RAD;

  const core = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  const right = new THREE.Vector3().crossVectors(core, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, core);
  const along = right.multiplyScalar(Math.cos(roll * RAD)).addScaledVector(up, Math.sin(roll * RAD));
  const pole = new THREE.Vector3().crossVectors(core, along).normalize();

  // Three directions of the plate, and the three places they must end up.
  const from = new THREE.Matrix4().makeBasis(GALAXY_CORE, new THREE.Vector3().crossVectors(GALAXY_POLE, GALAXY_CORE), GALAXY_POLE);
  const to = new THREE.Matrix4().makeBasis(core, new THREE.Vector3().crossVectors(pole, core), pole);

  return new THREE.Quaternion().setFromRotationMatrix(to.multiply(from.transpose()));
}

/**
 * The sky, wrapped round everything.
 *
 * An inverted sphere rather than a scene background, because it has to sit
 * *inside* the far plane and behind everything else regardless of draw order —
 * and because a background image in three.js is not affected by the camera's
 * position, which for a scene you are meant to feel inside is the wrong
 * behaviour by a small but visible amount.
 *
 * Two layers, and each does what the other cannot:
 *
 * - **The plate** is the Milky Way: its glow, the brown lanes of dust across
 *   it, and a few faint clouds of colour in the emptier parts of the sky. It
 *   is a picture, and a picture stretched round a whole sky is soft — which is
 *   exactly right for a glow and exactly wrong for a star. So the plate has no
 *   stars in it at all (see tools/fetch/space-sky.js).
 * - **The stars** are real points of light, drawn over it. See `pinpoints`.
 */
AFRAME.registerComponent('starfield', {
  schema: {
    src: { type: 'string', default: `${PLANETS}/milkyway.webp` },
    radius: { type: 'number', default: 220 },
    /** How bright the plate is drawn. 1 is as it was painted. */
    brightness: { type: 'number', default: 1 },

    /** Pinpoint stars drawn over the plate. See `pinpoints`. */
    stars: { type: 'number', default: 3000 },
    /** The few bright ones that carry a small cross of light. Sparing on purpose. */
    sparkles: { type: 'number', default: 22 },
    /** How much a star's brightness wavers, as a fraction. Small: this is space, not a night with wind in it. */
    twinkle: { type: 'number', default: 0.12 },
    /** A different number is a different scatter of stars. The same number is the same sky on every device. */
    seed: { type: 'number', default: 3 },

    /** Where the bright middle of the Milky Way goes, and how the band leans there. See `skyTurn`. */
    coreAzimuth: { type: 'number', default: 34 },
    coreElevation: { type: 'number', default: -30 },
    bandRoll: { type: 'number', default: -46 },
  },

  init() {
    const texture = new THREE.TextureLoader().load(this.data.src);
    texture.colorSpace = THREE.SRGBColorSpace;
    // The plate is always seen enlarged — there are fewer pixels in it per
    // degree than on any screen it is shown on — so the smaller copies a
    // texture normally carries for being seen from far off would never be
    // used. Not making them saves a third of its memory.
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;

    const group = new THREE.Group();
    group.quaternion.copy(skyTurn(this.data.coreAzimuth, this.data.coreElevation, this.data.bandRoll));

    // Flipped inside out, so the map reads the right way round from within
    // and the faces that point at the child are the ones that are drawn.
    const shell = new THREE.SphereGeometry(this.data.radius, 48, 32);
    shell.scale(-1, 1, 1);

    const plate = new THREE.Mesh(
      shell,
      new THREE.MeshBasicMaterial({
        map: texture,
        color: new THREE.Color(this.data.brightness, this.data.brightness, this.data.brightness),
        // It is infinitely far away and must never occlude or be occluded.
        depthWrite: false,
        // Tone mapping would crush the faint glow into the black.
        toneMapped: false,
        fog: false,
      })
    );
    plate.renderOrder = -3;
    group.add(plate);
    this.plate = plate;

    this.stars = this.pinpoints();
    group.add(this.stars);

    this.el.setObject3D('mesh', group);
  },

  /**
   * Real points of light, scattered over the same sphere.
   *
   * This is what makes the sky look like a sky. A star is a point source and
   * the eye knows it: anything with a visible width reads as a smudge, and a
   * texture stretched across a hemisphere can only ever give smudges. Points
   * are drawn at a fixed pixel size no matter how far away they are, which is
   * exactly the behaviour a star has.
   *
   * What stops them looking like white noise:
   *
   * - **Most are faint and a few are not.** A uniform brightness reads as
   *   static; the handful of bright ones are what the eye latches on to.
   * - **Three colours, all pale.** Most stars are white, some blue-white, some
   *   warm — the hot ones and the old ones.
   * - **More of them along the Milky Way**, which is, after all, what the
   *   Milky Way is.
   * - **A slow waver.** Each star's brightness drifts up and down by a tenth
   *   over several seconds, each at its own pace. Brightness only: a star
   *   whose SIZE changed would crawl.
   * - **A few carry a cross of light**, the way the brightest do in every
   *   photograph taken through a telescope.
   *
   * And what stops them shimmering in a headset: every star is a soft-edged
   * dot at least two pixels wide. A star one pixel wide is lit or not lit as
   * the head moves, and three thousand of those is a sky that fizzes.
   *
   * Scattered properly, too. Picking a random latitude and longitude piles
   * stars up at the poles; taking the latitude from `acos` of a uniform number
   * spreads them evenly over the sphere, which is what an actual sky does.
   * Seeded, so every device scatters the same sky.
   */
  pinpoints() {
    const plain = this.data.stars;
    const count = plain + this.data.sparkles;
    const radius = this.data.radius * 0.92;
    const rand = seeded(this.data.seed);

    const positions = new Float32Array(count * 3);
    const colours = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const spikes = new Float32Array(count);
    const place = new THREE.Vector3();

    for (let i = 0; i < count; i += 1) {
      const sparkle = i >= plain;

      // Thinned out away from the Milky Way: a star far from the band is kept
      // about one time in four. The few bright ones go anywhere.
      for (let tries = 0; tries < 12; tries += 1) {
        const theta = Math.acos(2 * rand() - 1);
        const phi = rand() * TURN;
        place.set(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi));
        const offBand = Math.asin(THREE.MathUtils.clamp(place.dot(GALAXY_POLE), -1, 1)) / 0.33;
        if (sparkle || rand() < 0.26 + 0.74 * Math.exp(-offBand * offBand)) break;
      }
      place.multiplyScalar(radius).toArray(positions, i * 3);

      // 0 is the faintest, 1 the brightest, and nearly all are near 0.
      const rank = sparkle ? 0.8 + rand() * 0.2 : rand() ** 3.2;
      const light = sparkle ? 0.85 + rand() * 0.15 : 0.2 + 0.8 * rank;

      // White, blue-white or warm.
      const kind = rand();
      const tint = kind < 0.58 ? [1, 0.97, 0.93] : kind < 0.82 ? [0.74, 0.84, 1] : [1, 0.8 + rand() * 0.08, 0.58 + rand() * 0.1];
      colours[i * 3] = tint[0] * light;
      colours[i * 3 + 1] = tint[1] * light;
      colours[i * 3 + 2] = tint[2] * light;

      // In pixels, on a screen of middling sharpness; `tick` scales it.
      sizes[i] = sparkle ? 26 + rand() * 18 : 2.2 + 2.2 * rank;
      phases[i] = rand();
      spikes[i] = sparkle ? 1 : 0;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aSpike', new THREE.BufferAttribute(spikes, 1));

    const points = new THREE.Points(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uScale: { value: 1 },
          uTwinkle: { value: this.data.twinkle },
        },
        vertexShader: `
          attribute vec3 color;
          attribute float aSize;
          attribute float aPhase;
          attribute float aSpike;
          uniform float uTime;
          uniform float uScale;
          uniform float uTwinkle;
          varying vec3 vColor;
          varying float vPixels;
          varying float vSpike;
          void main() {
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);

            // Never under two pixels: see the note on shimmer above.
            vPixels = max(2.0, aSize * uScale);
            vSpike = aSpike;

            // Each star at its own slow pace, from once in three seconds to
            // once in twelve.
            float waver = sin(uTime * (0.5 + aPhase * 1.6) + aPhase * 50.0);
            vColor = color * (1.0 + uTwinkle * waver * (1.0 - 0.4 * aSpike));

            gl_PointSize = vPixels;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          varying float vPixels;
          varying float vSpike;
          void main() {
            // Pixels from the middle of the star.
            vec2 q = (gl_PointCoord - 0.5) * vPixels;
            float r2 = dot(q, q);
            float light;

            if (vSpike < 0.5) {
              // A soft dot, gone by the edge of its square.
              float soft = vPixels * 0.21;
              light = exp(-r2 / (2.0 * soft * soft));
            } else {
              // A small bright middle, a faint halo, and four thin rays that
              // die away towards the edge of the square.
              float reach = vPixels * 0.5;
              float middle = vPixels * 0.05;
              float thin = max(0.8, vPixels * 0.022);
              float alongX = pow(max(0.0, 1.0 - abs(q.x) / reach), 3.0);
              float alongY = pow(max(0.0, 1.0 - abs(q.y) / reach), 3.0);
              light = exp(-r2 / (2.0 * middle * middle))
                + 0.14 * exp(-r2 / (reach * reach * 0.1))
                + 0.6 * (exp(-q.y * q.y / (2.0 * thin * thin)) * alongX + exp(-q.x * q.x / (2.0 * thin * thin)) * alongY);
            }

            gl_FragColor = vec4(vColor * light, 1.0);
            #include <colorspace_fragment>
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      })
    );
    points.renderOrder = -2;
    // Scattered over the whole sphere: there is always some of it in view.
    points.frustumCulled = false;

    return points;
  },

  tick(time) {
    if (!this.stars) return;
    const uniforms = this.stars.material.uniforms;
    uniforms.uTime.value = time / 1000;
    // A headset draws more pixels to a degree than a tablet does. Sized in
    // plain pixels a star would be a fat dot on one and a pinprick on the
    // other, so the size follows the screen — within limits.
    uniforms.uScale.value = THREE.MathUtils.clamp(pixelsPerRadian(this.el.sceneEl) / 1000, 0.85, 1.7);
  },

  remove() {
    // Handed back, not left for the browser to find: the plate is the biggest
    // picture in the land, and the next land wants the room.
    for (const part of [this.plate, this.stars]) {
      part?.geometry.dispose();
      part?.material.map?.dispose();
      part?.material.dispose();
    }
    this.el.removeObject3D('mesh');
  },
});

/**
 * The Sun: a lit sphere that is its own light source.
 *
 * `MeshBasicMaterial`, not standard — the Sun is not lit by anything, it emits.
 * A standard material at the centre of the only light in the scene would be
 * lit from inside itself and come out black.
 */
AFRAME.registerComponent('sun', {
  schema: {
    radius: { type: 'number', default: 1.3 },
    src: { type: 'string', default: `${PLANETS}/sun.webp` },

    /** How far the light reaches. 0 is no limit. */
    distance: { type: 'number', default: 0 },
    intensity: { type: 'number', default: 8 },

    /**
     * How fast the light falls off with distance.
     *
     * Physically this is 2, and physically correct is unusable here: the outer
     * planets sit ten times further from the Sun than the inner ones, so a
     * square law leaves Neptune a hundred times darker than Mercury and the
     * back half of the model in the dark. A gentle exponent keeps the inner
     * planets brighter — which is true, and is worth showing — while leaving
     * the outer ones lit enough to be looked at.
     */
    decay: { type: 'number', default: 0.35 },

    /** Seconds for one rotation. The real Sun takes about 27 days. */
    spin: { type: 'number', default: 90 },

    /**
     * Hang a name tag on it: `sun`, to say so in the class's language (see
     * space-labels.js). Empty for none — the orrery names its own Sun along
     * with its planets, so that their tags can keep out of each other's way.
     */
    label: { type: 'string', default: '' },
  },

  init() {
    const texture = new THREE.TextureLoader().load(this.data.src);
    texture.colorSpace = THREE.SRGBColorSpace;

    const group = new THREE.Group();

    this.body = new THREE.Mesh(
      new THREE.SphereGeometry(this.data.radius, 48, 32),
      // Pushed past white on purpose.
      //
      // The map is a real photograph of the Sun and, like every photograph of
      // it, exposed so the surface detail survives — which makes it an orange
      // ball. Nothing in the sky is orange at that brightness; the Sun is the
      // one thing you cannot look at. Multiplying past 1 blows the bright
      // parts out to white and leaves the darker granulation orange, which is
      // what the eye expects and what stops it reading as a painted marble.
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
    );
    this.body.material.color.setRGB(1.75, 1.5, 1.25);
    group.add(this.body);

    // The corona: a card that faces the child, with a painted falloff, not a
    // shell (see `glare`).
    //
    // A sphere was the obvious version and it is wrong twice over. It has a
    // hard edge of its own — the glare stops at a radius, like a sticker — and
    // a faint warm colour added over black comes out as a **dark brown disc**,
    // which is what it looked like: a muddy circle round the Sun that swallowed
    // the orbit rings behind it.
    //
    // A gradient painted into a texture has no edge at all, and because the
    // card always faces the viewer it does what a glare does.
    //
    // Near-white, not orange. A faint warm colour added over black is a dark
    // colour — 15% of orange is brown — and a wide orange sprite laid a muddy
    // wash across half the sky.
    const glow = this.glow = glare(coronaTexture(), 0xfff0d8);
    // Seven radii across, so the falloff has somewhere to happen outside the
    // Sun itself. See the stops in `coronaTexture`.
    glow.scale.setScalar(this.data.radius * 7);
    group.add(glow);

    // And the rays, out past the corona. They turn, very slowly — once in six
    // minutes — and swell and sink by a fiftieth: enough that the Sun is
    // burning rather than printed, not enough to be seen moving.
    this.rays = glare(raysTexture(), 0xffe9c4);
    this.rays.scale.setScalar(this.data.radius * 10.5);
    group.add(this.rays);

    // The only light in the land.
    const light = new THREE.PointLight(
      0xfff2e0, this.data.intensity, this.data.distance, this.data.decay
    );
    group.add(light);

    this.el.setObject3D('mesh', group);

    if (this.data.label) {
      this.labels = new LabelSet(this.el.sceneEl)
        .add({ key: this.data.label, anchor: this.body, radius: this.data.radius })
        .build();
    }
  },

  highlightAnchor() {
    // Outside the corona, or the ring is buried in the glare.
    return { object3D: this.body, radius: this.data.radius * 2.4, thickness: 0.02, opacity: 0.6, billboard: true };
  },

  tick(time, delta) {
    if (!this.body) return;
    this.body.rotation.y += (delta / 1000) * (TURN / this.data.spin);

    const seconds = time / 1000;
    if (this.el.object3D.visible) {
      faceEye(this.glow, this.el.sceneEl);
      faceEye(this.rays, this.el.sceneEl, (seconds / 360) * TURN);
      this.rays.scale.setScalar(this.data.radius * 10.5 * (1 + 0.02 * Math.sin(seconds * 0.9)));
    }

    this.labels?.tick(delta / 1000, this.el.object3D.visible);
  },

  remove() {
    this.labels?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/**
 * How many seconds' worth of its orbit a planet has covered, `seconds` into
 * the step. With no `settle` that is simply the seconds. With one, it starts
 * at the same pace and eases off, and never gets past `settle` (see `settle`
 * on `planet`).
 */
function run(seconds, settle) {
  return settle > 0 ? settle * (1 - Math.exp(-seconds / settle)) : seconds;
}

/**
 * Deepen the colours of a planet's picture (see `vivid`): more colour, and
 * the darker bands darker. Done as the picture is read, before the light
 * falls on it, so the planet still has its day and its night.
 */
function deepen(material, amount) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDeepen = { value: amount };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uDeepen;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float deepenGrey = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = max(mix(vec3(deepenGrey), diffuseColor.rgb, 1.0 + uDeepen), 0.0);
        diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.0 + uDeepen * 0.6));
      `);
  };
}

/**
 * One planet, on its orbit.
 *
 * The entity is placed at the **centre of the system**, not at the planet —
 * the orbit radius is the component's business, so a stage file lists eight
 * planets at one position and they arrange themselves. Moving the system
 * moves all of it.
 *
 * Three nested objects, because three things turn independently: the orbit
 * carries the planet round the Sun, the tilt holds the axis over at a fixed
 * angle, and the body spins inside it. Collapsing any two makes the axis
 * wobble as the planet goes round.
 */
AFRAME.registerComponent('planet', {
  schema: {
    src: { type: 'string' },
    radius: { type: 'number', default: 0.2 },

    /** Distance from the Sun, in this model's metres. */
    orbit: { type: 'number', default: 3 },

    /** The real orbital period in Earth days. Compressed for the screen. */
    days: { type: 'number', default: 365 },

    /**
     * Seconds the Earth would take to go once round, in this model. The
     * other planets follow from it (see `tick`).
     */
    year: { type: 'number', default: 26 },

    /**
     * Seconds over which it slows to a stop. 0 and it goes round for ever.
     *
     * For a planet that is one of a set laid out to be looked at (the
     * overview): left to go round, the layout comes apart in a minute or two
     * and Mercury goes behind the Sun. With this it sets off along its orbit
     * at its own pace and eases to rest, always forwards, having gone no
     * further than it would have in this many seconds at full pace. However
     * long the class stays, it is still where it can be seen.
     */
    settle: { type: 'number', default: 0 },

    /** Where it starts on its orbit, in degrees. Spreads them out. */
    phase: { type: 'number', default: 0 },

    /** Axial tilt in degrees. Uranus is on its side, and that is the lesson. */
    tilt: { type: 'number', default: 0 },

    /** Seconds for one turn on its own axis. */
    spin: { type: 'number', default: 20 },

    /** Saturn's rings, in multiples of the planet's own radius. */
    ring: { type: 'boolean', default: false },
    ringInner: { type: 'number', default: 1.3 },
    ringOuter: { type: 'number', default: 2.2 },
    /**
     * How bright the rings are: 1 is as their picture has them. More for a
     * Saturn seen small, where rings as dim as the real ones are a grey
     * smudge round it.
     */
    ringGain: { type: 'number', default: 1 },

    /**
     * Degrees the top of the planet is tipped towards the child.
     *
     * `tilt` leans a planet over sideways, which is the lean the child can
     * see. For Saturn that is the wrong one on its own: leant only sideways,
     * its rings are exactly edge-on to anyone in front of it — a line through
     * the planet. Tipped a little towards the child as well, the rings open
     * into the hoop everybody knows, with the planet's shadow lying across
     * the far side of them.
     */
    lean: { type: 'number', default: 0 },

    /** A moon, for the Earth. */
    moon: { type: 'boolean', default: false },
    /**
     * Seconds for the moon to go once round, and where on its circle it is
     * when the lesson begins (degrees; 0 is to the right, 90 behind the
     * planet, 180 to the left, 270 between the planet and the child).
     *
     * Nine seconds suits the overview, where the Moon is a speck that would
     * otherwise seem not to move. In a close-up it is a rock the size of a
     * house, and at nine seconds it flew across the child's face; there it
     * is given a couple of minutes — further out than every satellite, and
     * so slower than all of them.
     */
    moonPeriod: { type: 'number', default: 9 },
    moonStart: { type: 'number', default: 0 },
    /** How far out the moon goes round, in the planet's own radii. */
    moonDistance: { type: 'number', default: 2.6 },

    /**
     * A layer of cloud, as a picture: white where there is cloud. For the
     * Earth, whose own map shows the ground on a day with a clear sky
     * everywhere — which no day has ever been.
     */
    clouds: { type: 'string', default: '' },

    /** Satellites going round it, up to three, and the space station. See satellites.js. */
    satellites: { type: 'number', default: 0 },
    station: { type: 'boolean', default: false },

    /**
     * Hang name tags on it — and on its moon, its satellites and the far-off
     * Sun, if it has them. Which of the names in space-labels.js: `earth`,
     * `jupiter`… Empty for none: in the orrery it is the orrery that names
     * its planets, all together.
     */
    label: { type: 'string', default: '' },

    /**
     * A light of its own, for a planet met on its own.
     *
     * In the orrery every planet is lit by the Sun at the centre, which is the
     * whole point of it. A close-up is somewhere else entirely: the Sun is far
     * off to one side and the planet needs a key light from that direction or
     * it is a black circle. Given as `x y z`, the direction the light comes
     * from.
     *
     * The light is a child, so hiding the planet hides it — three.js skips
     * invisible subtrees when it gathers lights, which is what lets eight
     * close-ups sit in one scene with only the visible one lighting anything.
     */
    key: { type: 'vec3', default: { x: 0, y: 0, z: 0 } },
    keyIntensity: { type: 'number', default: 2.6 },

    /**
     * How big the Sun looks from here, as a fraction of the planet's radius.
     *
     * Not decoration. From Mercury the Sun is a furnace filling the sky; from
     * Neptune it is a bright star among the others. That difference is the
     * clearest thing anybody can be shown about how far apart these are, and
     * it costs one sprite.
     */
    sunSize: { type: 'number', default: 0 },

    /**
     * Deepen the colours of its picture: 0 leaves it alone, 1 is a lot.
     *
     * For a planet seen small. Jupiter's picture is a true one, and the true
     * Jupiter is pale — cream, with tan and grey bands. Filling the view that
     * is beautiful. Two finger-widths across, in the overview, the bands
     * average away and it is a white ball. With its colours deepened they
     * are still there at that size.
     */
    vivid: { type: 'number', default: 0 },

    /**
     * A band of air round the edge, in a colour.
     *
     * The rim is the single detail that separates a planet with an atmosphere
     * from a painted ball. Empty for the airless ones, which is most of them.
     */
    atmosphere: { type: 'color', default: '' },
  },

  init() {
    const { radius, orbit, phase, tilt, lean } = this.data;

    const loader = new THREE.TextureLoader();
    const load = (src) => {
      const t = loader.load(src);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };

    // Orbit → tilt → body. Each turns about a different thing.
    this.orbit = new THREE.Group();
    this.orbit.rotation.y = THREE.MathUtils.degToRad(phase);

    const carriage = new THREE.Group();
    carriage.position.x = orbit;
    this.orbit.add(carriage);

    // The axis, and the one thing about it that is easy to get wrong.
    //
    // Hung inside the orbit group, a fixed tilt is a tilt *relative to the
    // orbit* — so as the planet is carried round, the direction it leans in is
    // carried round with it. Saturn's rings swung through a full turn every
    // orbit, which is what makes them look like they are rotating oddly rather
    // than simply being there.
    //
    // A real planet's axis points at a fixed star and stays pointing there all
    // year. `tick` undoes the orbit's own rotation here, so the lean stays put
    // in space while the planet travels. The `YZX` order is what makes that
    // work: the undo has to be applied before the tilt, not after.
    const axis = new THREE.Group();
    axis.rotation.order = 'YZX';
    axis.rotation.z = THREE.MathUtils.degToRad(tilt);
    axis.rotation.x = THREE.MathUtils.degToRad(lean);
    carriage.add(axis);

    this.axis = axis;

    this.body = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 40, 28),
      // Standard, not basic: a planet must have a night side. That is the
      // whole reason the Sun is a light and not a bright ball.
      new THREE.MeshStandardMaterial({ map: load(this.data.src), roughness: 1, metalness: 0 })
    );
    if (this.data.vivid) deepen(this.body.material, this.data.vivid);
    axis.add(this.body);

    if (this.data.ring) axis.add(this.rings(radius, load));
    if (this.data.moon) this.addMoon(carriage, radius, load);

    const { key } = this.data;
    if (key.x || key.y || key.z) {
      // Directional, not a point light.
      //
      // A point light falls off with the square of the distance, so the same
      // numbers that lit Mercury properly left Jupiter — four times the size,
      // and so with its light four times further out — in near darkness. The
      // Sun seen from any planet is effectively at infinity: parallel rays, no
      // falloff, which is exactly what a directional light is.
      const light = new THREE.DirectionalLight(0xfff4e2, this.data.keyIntensity);
      light.position.set(key.x, key.y, key.z).normalize().multiplyScalar(radius * 8);
      // Aim at an empty at the carriage origin, NOT at `this.body`. A light's
      // target is a real object in the graph, and `add()` detaches whatever it
      // is given from its current parent — so targeting the body pulled it out
      // of `axis`, the group that carries the tilt. Uranus stood up straight,
      // and Saturn's rings kept a lean the planet no longer had. The body sits
      // at the carriage origin anyway, so an empty there aims at the same
      // point and nothing about the lighting changes.
      light.target = new THREE.Object3D();
      carriage.add(light);
      carriage.add(light.target);

      if (this.data.sunSize) carriage.add(this.distantSun(radius));
    }

    if (this.data.clouds) axis.add(this.cloudLayer(radius, loader));
    if (this.data.atmosphere) axis.add(this.air(radius));

    if (this.data.satellites || this.data.station) {
      this.craft = buildSatellites({ radius, count: this.data.satellites, station: this.data.station });
      carriage.add(this.craft.group);
    }
    this.carriage = carriage;

    this.el.setObject3D('mesh', this.orbit);

    if (this.data.label) this.nameIt(radius);
  },

  /**
   * The tags for a planet met on its own, in order of who keeps their place
   * when two collide: the planet, its moon, the far-off Sun, then the craft.
   */
  nameIt(radius) {
    this.labels = new LabelSet(this.el.sceneEl).add({
      key: this.data.label,
      anchor: this.body,
      radius,
      ring: this.ring ? { object3D: this.ring, radius: radius * this.data.ringOuter } : null,
    });

    if (this.moonBody) this.labels.add({ key: 'moon', anchor: this.moonBody, radius: radius * 0.27 });
    // The glare is wide and soft; the tag hangs under its bright middle.
    if (this.farSun) this.labels.add({ key: 'sun', anchor: this.farSun, radius: this.farSun.scale.x * 0.13, solid: false });
    // Over a satellite rather than under it: under it is where its light is.
    for (const body of this.craft?.bodies ?? []) {
      this.labels.add({ key: body.key, anchor: body.object3D, radius: body.radius, side: 1, solid: false });
    }

    this.labels.build();
  },

  /** Saturn's rings: a flat annulus, lying in the planet's own tilted plane. */
  rings(radius, load) {
    const texture = load(`${PLANETS}/saturn-ring.webp`);

    // Enough sides that the rim is a curve when the rings fill the view.
    const geometry = new THREE.RingGeometry(
      radius * this.data.ringInner,
      radius * this.data.ringOuter,
      144
    );

    // A ring's default UVs run corner to corner, which smears the plate across
    // it. Rewriting them so U follows the radius puts the bands where the
    // bands belong.
    const position = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    const inner = radius * this.data.ringInner;
    const outer = radius * this.data.ringOuter;

    for (let i = 0; i < position.count; i += 1) {
      const distance = Math.hypot(position.getX(i), position.getY(i));
      uv.setXY(i, (distance - inner) / (outer - inner), 0.5);
    }

    // Neither lit nor unlit — scattering, with a shadow.
    //
    // Both obvious materials are wrong. Unlit, the rings are a glowing hoop at
    // full brightness right across the planet's night side. Lit as a surface,
    // they go black: they are a sheet a few metres thick seen almost edge-on
    // to the Sun, and `dot(normal, light)` on a sheet like that is nearly
    // zero. That is why they vanished.
    //
    // Real rings are not a sheet. They are billions of separate lumps of ice,
    // each one a little sphere catching the light from every direction, which
    // is why they are bright at almost any angle. So they are drawn at full
    // brightness — and the one thing that must be there is the **shadow the
    // planet throws across them**, which is the detail every photograph of
    // Saturn is remembered for.
    //
    // The shadow is a cylinder test, not a shadow map: a point on the ring is
    // in shadow when it lies behind the planet along the light, and closer to
    // that line than the planet is wide.
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: texture },
          uLight: { value: new THREE.Vector3(0, 0, 1) },
          uPlanet: { value: radius },
          uGain: { value: this.data.ringGain },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vPos;
          void main() {
            vUv = uv;
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          uniform vec3 uLight;
          uniform float uPlanet;
          uniform float uGain;
          varying vec2 vUv;
          varying vec3 vPos;
          void main() {
            vec4 c = texture2D(uMap, vUv);
            if (c.a < 0.06) discard;

            float along = dot(vPos, uLight);
            float across = length(vPos - uLight * along);

            // Behind the planet, and within its width: in shadow. Softened at
            // the edge, because the Sun is not a point and the shadow's edge
            // on the real rings is not a line either.
            float shadow = along < 0.0
              ? smoothstep(uPlanet * 0.90, uPlanet * 1.12, across)
              : 1.0;

            gl_FragColor = vec4(c.rgb * uGain * mix(0.13, 1.0, shadow), c.a);

            // A hand-written shader gets none of the conversions three.js
            // gives its own materials. Without these the ring is written to
            // the screen as if its linear values were already sRGB, which is
            // exactly as dark as it looked: the picture was right and only the
            // last step was missing.
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
        side: THREE.DoubleSide,
        transparent: true,
        toneMapped: true,
      })
    );

    this.ring = mesh;

    // Flat in the planet's equator, not standing up beside it.
    mesh.rotation.x = -Math.PI / 2;

    return mesh;
  },

  /**
   * The Sun as it looks from here: a point of glare in the key direction,
   * with the same burst of rays the Sun of the overview has.
   */
  distantSun(radius) {
    const { key } = this.data;
    const group = new THREE.Group();
    group.position.set(key.x, key.y, key.z).normalize().multiplyScalar(radius * 3.6);

    const sprite = glare(coronaTexture(), 0xfff3d8);
    sprite.scale.setScalar(radius * this.data.sunSize);
    group.add(sprite);

    const burst = glare(raysTexture(), 0xffefd0);
    burst.scale.setScalar(radius * this.data.sunSize * 1.9);
    group.add(burst);

    this.farSun = sprite;
    this.farRays = burst;
    return group;
  },

  /**
   * Clouds: a second ball just above the ground, see-through where the sky
   * is clear.
   *
   * Lit like the ground under it, so the clouds have a day side and a night
   * side too — on a ball that glowed by itself they would hang white over the
   * dark half. It turns a little quicker than the planet, so the weather
   * drifts over the land instead of being painted on it.
   */
  cloudLayer(radius, loader) {
    const map = loader.load(this.data.clouds);

    this.clouds = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.012, 48, 32),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        alphaMap: map,
        transparent: true,
        depthWrite: false,
        roughness: 1,
        metalness: 0,
      })
    );
    // Over the ground and under the rim of air.
    this.clouds.renderOrder = 1;

    return this.clouds;
  },

  /**
   * The atmosphere: a thin shell that only glows where it is edge-on and lit.
   *
   * Fresnel — the falling-off of `dot(normal, view)` — is what makes air visible
   * at all: looking straight down at it you see through it, looking across it
   * you see a long way through and it glows. Multiplying by the light gives the
   * other half of it: the day side has a blue rim and the night side does not,
   * which is the part that makes it read as a real planet rather than a ball
   * with a halo drawn round it.
   */
  air(radius) {
    const { key } = this.data;

    return new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.035, 48, 32),
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(this.data.atmosphere) },
          uLight: { value: new THREE.Vector3(key.x, key.y, key.z).normalize() },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 eye = modelViewMatrix * vec4(position, 1.0);
            vView = -eye.xyz;
            gl_Position = projectionMatrix * eye;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform vec3 uLight;
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            vec3 n = normalize(vNormal);
            float rim = pow(1.0 - abs(dot(n, normalize(vView))), 2.6);
            float lit = smoothstep(-0.35, 0.45, dot(n, normalize((viewMatrix * vec4(uLight, 0.0)).xyz)));
            gl_FragColor = vec4(uColor * rim * lit * 1.6, rim * lit);

            // Same reason as the rings: a custom shader has to ask for the
            // conversions by hand.
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
  },

  addMoon(carriage, radius, load) {
    this.moon = new THREE.Group();

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.27, 24, 16),
      new THREE.MeshStandardMaterial({ map: load(`${PLANETS}/moon.webp`), roughness: 1 })
    );
    mesh.position.x = radius * this.data.moonDistance;

    this.moonBody = mesh;
    this.moon.add(mesh);
    carriage.add(this.moon);
  },

  /**
   * Tell the rings which way the light is coming from, in their own space.
   *
   * Recomputed every frame rather than set once: the rings are three groups
   * deep inside a planet that orbits, and a direction that was right at one
   * point on the orbit is wrong at the next.
   *
   * Rotation only. A direction has no position, and using the full world
   * matrix would drag the orbit's translation into it.
   */
  aimRingShadow() {
    if (!this.ring) return;

    const key = this.data.key;
    const light = ringLight.set(key.x, key.y, key.z);

    // No key means this planet is in the orrery, where the Sun sits at the
    // middle — which in the carriage's own space is straight back along -X.
    if (!key.x && !key.y && !key.z) light.set(-1, 0, 0);

    this.ring.updateWorldMatrix(true, false);
    ringRotation.extractRotation(this.ring.matrixWorld).invert();

    this.ring.material.uniforms.uLight.value
      .copy(light)
      .normalize()
      .applyMatrix4(ringRotation);
  },

  /**
   * Where a highlight ring should sit: on the planet, not at the Sun.
   *
   * The entity is the centre of the system; the planet is out on an orbit and
   * moving. `highlight` follows whatever this returns.
   */
  highlightAnchor() {
    return { object3D: this.body, radius: this.data.radius * 1.75, thickness: 0.03, opacity: 0.8, billboard: true };
  },

  tick(time, delta) {
    if (!this.orbit) return;

    const seconds = delta / 1000;

    // A planet with no orbit is one met on its own, and it stays put: the
    // key light, the far-off Sun and everything going round the planet all
    // ride on the orbit, and turning it on the spot wheeled the Sun right
    // round the sky every twenty-six seconds, the day and the night chasing
    // each other across the planet as it went.
    if (this.data.orbit) {
      // Compressed, and not linearly.
      //
      // Real periods put Neptune's year at 165 of Earth's, which on screen is a
      // planet that does not move at all. The 0.45 power keeps what matters —
      // the inner planets are visibly quicker — while letting the outer ones
      // still be seen to move while somebody is watching.
      //
      // Placed by the step's clock, not by counting frames: every headset
      // has every planet in the same place, and each time the overview's
      // step comes round the planets are where the lesson arranged them.
      const period = this.data.year * (this.data.days / 365) ** 0.45;
      this.orbit.rotation.y = this.data.phase * RAD + (run(stepSeconds(), this.data.settle) / period) * TURN;

      // Cancel the orbit, so the axis keeps pointing where it pointed.
      this.axis.rotation.y = -this.orbit.rotation.y;
    }

    this.aimRingShadow();

    this.body.rotation.y += seconds * (TURN / this.data.spin);
    if (this.clouds) this.clouds.rotation.y += seconds * (TURN / (this.data.spin * 0.86));

    // The moon and the satellites are placed by the lesson's clock, not by
    // counting frames: every headset has them in the same place, and a
    // lesson can say where the Moon is when its step comes round.
    const now = lessonSeconds();
    if (this.moon) this.moon.rotation.y = this.data.moonStart * RAD + (now / this.data.moonPeriod) * TURN;

    // Nothing below is worth doing for a planet that is put away.
    const showing = this.el.object3D.visible;
    if (this.farSun && showing) {
      faceEye(this.farSun, this.el.sceneEl);
      faceEye(this.farRays, this.el.sceneEl);
    }
    if (this.craft && showing) {
      if (!this.aimed) this.aimCraft();
      this.craft.update(now, this.el.sceneEl);
    }

    this.labels?.tick(seconds, showing);
  },

  /**
   * Turn the satellites' wings to the light. Once, and not in `init`: it
   * needs to know where the planet has been placed, and the lesson places it
   * after it is built.
   */
  aimCraft() {
    const camera = this.el.sceneEl.camera;
    if (!camera) return;

    const { key } = this.data;
    const toSun = new THREE.Vector3(key.x, key.y, key.z);
    if (!toSun.lengthSq()) toSun.set(-1, 0, 0);

    // From the planet to the child, in the planet's own space.
    this.carriage.updateWorldMatrix(true, false);
    const toViewer = this.carriage.worldToLocal(camera.getWorldPosition(new THREE.Vector3()));

    this.craft.aim(toSun, toViewer);
    this.aimed = true;
  },

  remove() {
    this.labels?.dispose();
    this.craft?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/**
 * The circle a planet travels on.
 *
 * A flat annulus, not a line. `THREE.Line` is one hardware pixel wide on every
 * platform that matters — `linewidth` has been ignored by WebGL for years — so
 * eight of them across a dark scene came out as hairlines you had to hunt for,
 * and the shape of the solar system was the thing they existed to show.
 *
 * A ring with real width can also be seen at a glancing angle, which matters
 * here: the orrery is tipped towards the viewer and the far side of every
 * orbit is nearly edge-on.
 */
AFRAME.registerComponent('orbit-ring', {
  schema: {
    radius: { type: 'number', default: 3 },
    color: { type: 'color', default: '#7f93b5' },
    opacity: { type: 'number', default: 0.16 },
  },

  init() {
    const { radius } = this.data;

    // A fixed width, not a proportional one.
    //
    // Scaling the width with the orbit was right when the whole model was
    // across the room. Standing inside it, Neptune's orbit is fifty metres
    // out and six times wider than Mercury's — pale bands as thick as a plank,
    // sweeping across the whole sky. They stopped being a hint and became the
    // loudest thing in the picture, and a diagram drawn over space is exactly
    // what makes space look like a cartoon.
    //
    // Space has no orbit lines. These earn their place only by being almost
    // not there.
    const width = 0.05;

    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(radius - width, radius + width, 128),
      new THREE.MeshBasicMaterial({
        color: this.data.color,
        transparent: true,
        opacity: this.data.opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;

    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/**
 * All the orbits of the overview, as one drawing.
 *
 * `orbit-ring` above draws one circle, and the overview used eight of them:
 * eight instructions to the graphics chip for eight faint lines. Here the
 * eight are one mesh, and the line is drawn differently.
 *
 * A flat band of fixed width is right close by and wrong far off. Neptune's
 * orbit runs from thirty metres away to seventy, and is seen nearly edge-on
 * at the far side: out there a ten-centimetre band is narrower than one
 * pixel, so it is drawn on some pixels and not their neighbours, and the line
 * breaks into dashes that crawl whenever the head moves.
 *
 * Two things stop that.
 *
 * **The line is worked out per pixel**, inside a band much wider than itself:
 * how far is this pixel from the true circle, and how big is a pixel here?
 * The line is never drawn thinner than about a pixel and a half — where it
 * ought to be thinner it is drawn fainter instead.
 *
 * **Each circle has two bands, crossed**: one lying flat and one standing on
 * its edge, like a hoop. Seen from above, the flat one faces the eye; seen
 * from the side, where the flat one has shrunk to nothing, the hoop does.
 * Each is faded out as it turns edge-on, so that between them there is always
 * exactly one line.
 *
 * Thin and sharp close by, a soft thread far off, and never dashes.
 */
AFRAME.registerComponent('orbit-lines', {
  schema: {
    /** The radius of each circle, in metres. */
    radii: { type: 'array', default: [] },
    color: { type: 'color', default: '#b6c6e8' },
    opacity: { type: 'number', default: 0.34 },
    /** Half the line's width close by, in metres. */
    width: { type: 'number', default: 0.02 },
  },

  init() {
    const radii = this.data.radii.map(Number).filter((radius) => radius > 0);
    const SEGMENTS = 160;
    // Room either side of the true circle for the line to be drawn in.
    const BAND = 0.3;

    const perBand = (SEGMENTS + 1) * 2;
    const positions = new Float32Array(radii.length * 2 * perBand * 3);
    // For each corner: the radius of its circle, and whether it is on the
    // band that stands up (1) or the one that lies flat (0).
    const circles = new Float32Array(radii.length * 2 * perBand * 2);
    const index = new Uint16Array(radii.length * 2 * SEGMENTS * 6);

    let v = 0;
    let i = 0;
    for (const radius of radii) {
      for (const upright of [0, 1]) {
        const first = v;
        for (let step = 0; step <= SEGMENTS; step += 1) {
          const angle = (step / SEGMENTS) * TURN;
          for (const side of [-BAND, BAND]) {
            const reach = upright ? radius : radius + side;
            positions.set([Math.cos(angle) * reach, upright ? side : 0, Math.sin(angle) * reach], v * 3);
            circles.set([radius, upright], v * 2);
            v += 1;
          }
        }
        for (let step = 0; step < SEGMENTS; step += 1) {
          const a = first + step * 2;
          index.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], i);
          i += 6;
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aCircle', new THREE.BufferAttribute(circles, 2));
    geometry.setIndex(new THREE.BufferAttribute(index, 1));

    const mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(this.data.color) },
          uOpacity: { value: this.data.opacity },
          uWidth: { value: this.data.width },
        },
        vertexShader: `
          attribute vec2 aCircle;
          varying vec3 vPlace;
          varying float vCircle;
          varying float vShare;
          void main() {
            vPlace = position;
            vCircle = aCircle.x;

            // How squarely the eye looks down on the flat of the orbits:
            // 1 from straight above, 0 from exactly side-on.
            vec4 world = modelMatrix * vec4(position, 1.0);
            vec3 flat_ = normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0));
            float down = abs(dot(flat_, normalize(cameraPosition - world.xyz)));

            // The flat band takes over as the eye rises, the hoop as it sinks.
            float lying = smoothstep(0.1, 0.32, down);
            vShare = mix(lying, 1.0 - lying, aCircle.y);

            gl_Position = projectionMatrix * viewMatrix * world;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uWidth;
          varying vec3 vPlace;
          varying float vCircle;
          varying float vShare;
          void main() {
            // Metres from the true circle: sideways, and up or down.
            float sideways = length(vPlace.xz) - vCircle;
            float off = length(vec2(sideways, vPlace.y));

            // How many metres one pixel covers here. Measured on the two
            // plain distances and not on the folded one, which turns round at the
            // line itself, and a pixel that straddles the line then measures
            // no change at all — which drew the line as dashes.
            float pixel = max(max(fwidth(sideways), fwidth(vPlace.y)), 1e-5);

            // Never thinner than three quarters of a pixel either side; made
            // up for by being fainter.
            float half_ = max(uWidth, pixel * 0.75);
            float line = 1.0 - smoothstep(half_ - pixel * 0.75, half_ + pixel * 0.75, off);
            float thinned = min(1.0, uWidth / (pixel * 0.75));

            float alpha = line * uOpacity * mix(0.4, 1.0, thinned) * vShare;
            if (alpha < 0.003) discard;
            gl_FragColor = vec4(uColor, alpha);
            #include <colorspace_fragment>
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );

    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/**
 * The asteroid belt: the ring of rubble between Mars and Jupiter.
 *
 * Several hundred rocks, going slowly round the Sun together, and a faint
 * sheet of dust they seem to hang in.
 *
 * **Three rocks, drawn many times.** There is one boulder, one stone and one
 * pebble. Each is a ball pushed out of round, and each is set down many times
 * over at its own size, squash and turn — which the graphics chip is told
 * about in one instruction per kind. Several hundred separate rocks would be
 * several hundred instructions, more than the rest of the land uses
 * altogether.
 *
 * The boulder has three hundred and twenty faces, the stone eighty and the
 * pebble twenty. A rock that comes near enough to be seen as a shape must
 * have one; a rock that is three pixels wide needs nothing. Most of them are
 * pebbles.
 *
 * **Lit by the Sun.** They take the light of the one lamp in the land, like
 * the planets, and they are dark stone: the rocks across the Sun from the
 * child are lit gold-brown, each with a night side, and the ones on the
 * child's side of the Sun show mostly their night sides. Those are given a
 * trace of brown of their own, so that they are dark rocks and not holes
 * cut in the sky.
 *
 * **Where the child is.** Outside the belt and above it (see `orrery`): the
 * belt is a band they look down on, round the Sun and the four near planets,
 * with Jupiter beyond it. Its nearest rocks pass well below them, a dozen
 * metres off. Seen from there a rock of the usual size is a speck, which is
 * what `size` is for.
 *
 * **The dust** is one flat ring with a soft glow worked out across it by sum,
 * not by picture: thickest in the middle of the belt, patchy round it,
 * fading to nothing where the sheet is seen exactly edge-on — a sheet has no
 * thickness, and without that it ended in a line as sharp as a ruler's — and
 * to nothing near the child, so it is a glow out in the belt and never a
 * brown haze overhead.
 */
AFRAME.registerComponent('asteroid-belt', {
  schema: {
    inner: { type: 'number', default: 18.4 },
    outer: { type: 'number', default: 23 },
    /** How many rocks, and how many of those are big enough to need a shape. */
    count: { type: 'number', default: 620 },
    boulders: { type: 'number', default: 70 },
    stones: { type: 'number', default: 150 },
    /**
     * How many times bigger than usual the rocks are. The usual is for a
     * belt the child floats in the middle of; one seen from well outside it
     * needs bigger rocks to be seen as rocks at all.
     */
    size: { type: 'number', default: 1 },
    /** How far above and below the flat of the belt a rock may sit, in metres. */
    thickness: { type: 'number', default: 0.45 },
    /** Seconds for the whole belt to go once round the Sun. */
    period: { type: 'number', default: 150 },
    seed: { type: 'number', default: 11 },
    /** How bright the dust is. 0 for none. */
    dust: { type: 'number', default: 0.035 },
  },

  init() {
    const { inner, outer, thickness } = this.data;
    const rand = seeded(this.data.seed);

    // Dark stone, no shine. Smooth-shaded, so the lumps read as worn rock;
    // with every face flat they were cut gems.
    this.stone = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x17120c });

    const boulders = Math.min(this.data.boulders, this.data.count);
    const stones = Math.min(this.data.stones, this.data.count - boulders);
    const size = this.data.size;
    this.kinds = [
      this.scatter(this.lump(2, rand), boulders, [0.09 * size, 0.2 * size], rand),
      this.scatter(this.lump(1, rand), stones, [0.05 * size, 0.09 * size], rand),
      this.scatter(this.lump(0, rand), this.data.count - boulders - stones, [0.025 * size, 0.05 * size], rand),
    ];

    this.rocks = new THREE.Group();
    this.rocks.add(...this.kinds);

    const group = new THREE.Group();
    group.add(this.rocks);

    if (this.data.dust > 0) {
      // A little wider than the rocks, so that it fades out past them.
      const fringe = Math.min(2.5, (outer - inner) * 0.35);
      this.dust = this.dustSheet(inner - fringe, outer + fringe);
      group.add(this.dust);
    }

    this.el.setObject3D('mesh', group);
  },

  /**
   * One rock: a ball pushed out of round.
   *
   * Pushed by a few slow waves through space and not corner by corner at
   * random: random corners make a burr, waves make the broad dents and
   * shoulders a tumbled rock has. A little roughness is laid over the top.
   *
   * The ball is made of triangles that do not share their corners, so
   * everything is looked up by where a corner IS: every triangle that meets
   * there moves alike, and is shaded alike, and the faces join into one worn
   * surface instead of showing as facets.
   */
  lump(detail, rand) {
    const ball = new THREE.IcosahedronGeometry(1, detail);
    const corner = ball.getAttribute('position');

    const waves = [];
    for (let i = 0; i < 5; i += 1) {
      const grain = i < 3 ? 1.1 + rand() * 0.9 : 2.6 + rand() * 1.6;
      waves.push({
        x: (rand() - 0.5) * 2 * grain, y: (rand() - 0.5) * 2 * grain, z: (rand() - 0.5) * 2 * grain,
        phase: rand() * TURN,
        height: i < 3 ? 0.16 : 0.06,
      });
    }

    const names = [];
    const at = new THREE.Vector3();
    for (let i = 0; i < corner.count; i += 1) {
      at.fromBufferAttribute(corner, i);
      names.push(`${at.x.toFixed(3)} ${at.y.toFixed(3)} ${at.z.toFixed(3)}`);

      let push = 0.9;
      for (const wave of waves) push += wave.height * Math.sin(at.x * wave.x + at.y * wave.y + at.z * wave.z + wave.phase);
      corner.setXYZ(i, at.x * push, at.y * push, at.z * push);
    }

    // Each corner faces the average of the ways its triangles face.
    const facing = new Map();
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < corner.count; i += 3) {
      a.fromBufferAttribute(corner, i);
      b.fromBufferAttribute(corner, i + 1).sub(a);
      c.fromBufferAttribute(corner, i + 2).sub(a);
      b.cross(c);
      for (let k = 0; k < 3; k += 1) {
        if (!facing.has(names[i + k])) facing.set(names[i + k], new THREE.Vector3());
        facing.get(names[i + k]).add(b);
      }
    }

    const normal = new Float32Array(corner.count * 3);
    for (let i = 0; i < corner.count; i += 1) facing.get(names[i]).clone().normalize().toArray(normal, i * 3);
    ball.setAttribute('normal', new THREE.BufferAttribute(normal, 3));

    return ball;
  },

  /** Set one kind of rock down `count` times round the belt. */
  scatter(lump, count, [small, large], rand) {
    const { inner, outer, thickness } = this.data;
    const rocks = new THREE.InstancedMesh(lump, this.stone, count);

    const matrix = new THREE.Matrix4();
    const place = new THREE.Vector3();
    const turn = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const size = new THREE.Vector3();
    const tint = new THREE.Color();
    // Brown-grey, a darker grey, and a tan that the Sun's warm light turns
    // to dull gold.
    const tones = [0x6e5c44, 0x57504a, 0x86704c, 0x4c453e];

    for (let i = 0; i < count; i += 1) {
      // Two random numbers averaged: most rocks near the middle of the belt,
      // few at its edges, so it has no hard rim.
      const across = (rand() + rand()) / 2;
      const far = inner + (outer - inner) * across;
      const angle = rand() * TURN;
      // Thinner towards the edges, like the lens it really is.
      const height = (rand() + rand() - 1) * thickness * (1 - Math.abs(across - 0.5) * 1.2);
      place.set(Math.cos(angle) * far, height, Math.sin(angle) * far);

      turn.setFromEuler(euler.set(rand() * TURN, rand() * TURN, rand() * TURN));

      // Mostly at the small end of what this kind may be.
      const big = small + (large - small) * rand() ** 2.2;
      size.set(big * (0.75 + rand() * 0.5), big * (0.6 + rand() * 0.45), big * (0.75 + rand() * 0.5));

      rocks.setMatrixAt(i, matrix.compose(place, turn, size));
      rocks.setColorAt(i, tint.setHex(tones[Math.floor(rand() * tones.length)]).multiplyScalar(0.8 + rand() * 0.4));
    }
    // They ring the child; some of them are always in view.
    rocks.frustumCulled = false;

    return rocks;
  },

  dustSheet(inner, outer) {
    const sheet = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, 96, 1),
      new THREE.ShaderMaterial({
        uniforms: {
          uInner: { value: inner },
          uOuter: { value: outer },
          uColor: { value: new THREE.Color(0xd9b98a) },
          uOpacity: { value: this.data.dust },
        },
        vertexShader: `
          varying vec2 vFlat;
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            vFlat = position.xy;
            vNormal = normalize(normalMatrix * normal);
            vec4 eye = modelViewMatrix * vec4(position, 1.0);
            vView = -eye.xyz;
            gl_Position = projectionMatrix * eye;
          }
        `,
        fragmentShader: `
          uniform float uInner;
          uniform float uOuter;
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vFlat;
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            // Thickest in the middle of the belt, nothing at either edge.
            float across = (length(vFlat) - uInner) / (uOuter - uInner);
            float body = smoothstep(0.0, 0.5, across) * smoothstep(1.0, 0.5, across);
            body *= sqrt(body);

            // Patchy round the ring, so it is not a ruled stripe.
            float angle = atan(vFlat.y, vFlat.x);
            float patchy = 0.72 + 0.16 * sin(angle * 5.0 + 1.3) + 0.12 * sin(angle * 13.0 + across * 6.0);

            // Looked at along its length there is more dust in the way — up
            // to a point — and exactly edge-on there is no sheet to see.
            float facing = abs(dot(normalize(vNormal), normalize(vView)));
            float along = min(1.0 / max(facing, 0.01), 2.6) * smoothstep(0.012, 0.085, facing);

            // And none close to the eye: a faint warm glow all over the sky
            // round a child who is in among the rocks is not dust, it is a
            // brown sky.
            float away = smoothstep(5.0, 16.0, length(vView));

            gl_FragColor = vec4(uColor * body * patchy * uOpacity * along * away, 1.0);
            #include <colorspace_fragment>
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    sheet.rotation.x = -Math.PI / 2;

    return sheet;
  },

  tick() {
    // By the lesson's clock, so the same rock is in the same place on every headset.
    if (this.rocks) this.rocks.rotation.y = (lessonSeconds() / this.data.period) * TURN;
  },

  remove() {
    for (const kind of this.kinds ?? []) kind.geometry.dispose();
    this.stone?.dispose();
    this.dust?.geometry.dispose();
    this.dust?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/**
 * The whole orrery as one thing.
 *
 * Eight planets, eight orbit rings and a Sun were eighteen entries in a stage
 * file, which is fine until a lesson wants to put the overview away and stand
 * next to Jupiter instead. Then it is eighteen things to hide and show
 * together, and a lesson should not have to know that.
 *
 * So it is one entity with one id. It builds the same `sun` and `planet`
 * components underneath — nothing here reimplements them, and the table below
 * is the only place the model's numbers live.
 */
const ORRERY = [
  // name       radius  orbit  days   phase  tilt  spin
  //
  // **Sizes** are in the right order — Jupiter, Saturn, Uranus, Neptune,
  // Earth, Venus, Mars, Mercury — and not to scale: at true scale, with
  // Jupiter this big, Mercury would be a grain of sand.
  //
  // **Orbits and phases** are a composition, for a child who floats above
  // the plane, off to one side of the Sun (see `orrery`). From there the Sun
  // is on the left and the planets are strung out to the right of it in
  // their order, one clear of the next, each on its own circle, with the
  // belt of rocks between Mars and Jupiter. `phase` is where a planet is
  // on its circle a few seconds into the step (`lead`): 0 is to the right
  // of the Sun, 90 straight beyond it.
  //
  // The numbers are worked out for the Sun standing straight ahead of the
  // child, 31.8 m off and 3.9 m below their eyes, with the plane tipped 22
  // degrees and the model turned 35 degrees to the right — which is how the
  // lesson has it. Each of the four near planets is then about seven degrees
  // of the view from the next, which is the room its name tag needs to hang
  // under it without touching its neighbour's. Move the Sun, or change the
  // tip or the turn, and the planets must be set out again.
  ['mercury',   0.64,   7.8,      88,    42,   0,    30],
  ['venus',     1.04,  12.6,     225,    42, 177,    50],
  ['earth',     1.14,  16.8,     365,    39,  23,    14],
  ['mars',      0.91,  20.7,     687,    35,  25,    15],
  ['jupiter',   2.76,  33.3,    4333,    24,   3,     8],
  ['saturn',    2.20,  40.6,   10759,    16,  27,     9],
  ['uranus',    1.71,  46.4,   30687,   8.5,  98,    12],
  ['neptune',   1.58,  52.3,   60190,   4.5,  28,    12],
];

/** The belt of rocks: between Mars and Jupiter, and clear of both. */
const ORRERY_BELT = { inner: 22.3, outer: 25.2 };

/** What some of them have that the table has no column for. */
const ORRERY_EXTRAS = {
  // Its Moon kept close in and slow, so that it is plainly the Earth's and
  // not a ninth planet on its way to Mars.
  earth: { moon: true, moonDistance: 2.1, moonPeriod: 40 },
  jupiter: { vivid: 1.0 },
  // Tipped towards the child, so the rings are an open hoop from where they
  // float and not a line through the planet (see `lean`).
  saturn: { ring: true, ringInner: 1.35, ringOuter: 2.45, ringGain: 1.7, lean: 18, vivid: 0.35 },
  uranus: { vivid: 0.6 },
};

AFRAME.registerComponent('orrery', {
  schema: {
    sun: { type: 'number', default: 4.5 },

    /**
     * How far the plane is tipped up at the back, in degrees.
     *
     * Tipped up, and the child floats above it: the orbits lie open below
     * and in front of them as rings, one inside the next, and the planets
     * are spread over them where each can be told from its neighbours.
     *
     * It was nearly level once, with the child in among the orbits. That is
     * somewhere to be, and nothing to look at: every orbit was seen from its
     * own edge, a line, and the planets were all in one heap round the Sun,
     * one in front of another.
     */
    tilt: { type: 'number', default: 22 },

    /**
     * Degrees the whole model is turned round the upright, as a spinning top
     * turns. The lesson puts the Sun where the child is looking; this turns
     * the row of planets off to their right from there.
     */
    turn: { type: 'number', default: 0 },

    /**
     * The steps of the lesson (1 is the first) on which the child is down
     * IN the model, and where the Sun is and how the model lies on those.
     *
     * The lesson opens looking at the solar system from above, which is the
     * way to see what is in it. It ends by saying "we are inside it", and
     * from above that is not so. On these steps the same model is set down
     * round the child instead: nearly level, a little below their eyes, with
     * them inside the paths of the four far planets. The Sun is still ahead
     * and the planets still run off to the right in their order, and now
     * the paths go round behind the child as well.
     *
     * The model is not seen to move from the one to the other: it is put
     * away for every step between them.
     */
    inside: { type: 'array', default: [] },
    insidePosition: { type: 'vec3', default: { x: 0, y: -1.86, z: -31 } },
    insideTilt: { type: 'number', default: 4 },
    insideTurn: { type: 'number', default: -47.9 },

    /** How strongly the Sun lights the planets. */
    light: { type: 'number', default: 3.8 },

    /**
     * Seconds the Earth would take to go once round, at the pace it sets
     * off at. Slow: the planets are seen to move, the inner ones quicker.
     */
    year: { type: 'number', default: 1200 },

    /**
     * Seconds over which the planets ease to rest (see `settle` on
     * `planet`). They are laid out to be looked at, in a row, each with its
     * name under it. Going round for ever they would leave that row within a
     * minute or two, and Mercury would go behind the Sun; a class that
     * stays on the step must still find all eight.
     */
    settle: { type: 'number', default: 30 },

    /** Seconds into the step at which the planets are exactly where the table says. */
    lead: { type: 'number', default: 8 },

    /** The rubble between Mars and Jupiter. See `asteroid-belt`. */
    belt: { type: 'boolean', default: true },

    /** A name tag on the Sun and on every planet. See space-labels.js. */
    labels: { type: 'boolean', default: true },
  },

  init() {
    this.el.innerHTML = '';
    this.el.setAttribute('rotation', `${this.data.tilt} ${this.data.turn} 0`);

    this.insideSteps = new Set(this.data.inside.map(Number));
    this.isInside = false;
    this.home = null;

    const add = (component, params) => {
      const el = document.createElement('a-entity');
      el.setAttribute(component, params);
      this.el.appendChild(el);
    };

    // Not as bright as it was. At 8 every planet was lit to more than twice
    // white: the pale ones — Jupiter, Venus, Uranus — were plain white balls,
    // with nothing left of Jupiter's bands. At this they keep their faces,
    // and the far ones are still lit enough to be looked at.
    add('sun', { radius: this.data.sun, intensity: this.data.light, decay: 0.35, distance: 0 });

    add('orbit-lines', { radii: ORRERY.map(([, , orbit]) => orbit) });

    if (this.data.belt) {
      add('asteroid-belt', {
        ...ORRERY_BELT,
        size: 2.6,
        count: 1700,
        dust: 0.028,
        // Round the Sun at the pace of something between Mars and Jupiter,
        // by the same sum as the planets (1,680 days is the year of Ceres,
        // the biggest rock in the real belt).
        period: this.data.year * (1680 / 365) ** 0.45,
      });
    }

    for (const [name, radius, orbit, days, phase, tilt, spin] of ORRERY) {
      // Back along its circle by as far as it goes in `lead` seconds.
      const period = this.data.year * (days / 365) ** 0.45;
      add('planet', {
        src: `${PLANETS}/${name}.webp`,
        radius, orbit, days, tilt, spin,
        year: this.data.year,
        settle: this.data.settle,
        phase: phase - (run(this.data.lead, this.data.settle) / period) * 360,
        ...ORRERY_EXTRAS[name],
      });
    }
  },

  /**
   * Set the model down as this step has it: seen from above, or round the
   * child (see `inside`). Where the lesson put it is kept the first time
   * through, to go back to.
   */
  place() {
    const model = this.el.object3D;
    if (!this.home) this.home = model.position.clone();

    const inside = this.insideSteps.has(stepNumber());
    if (inside === this.isInside && this.placed) return;
    this.isInside = inside;
    this.placed = true;

    const { tilt, turn, insideTilt, insideTurn, insidePosition } = this.data;
    if (inside) model.position.copy(insidePosition);
    else model.position.copy(this.home);
    model.rotation.set((inside ? insideTilt : tilt) * RAD, (inside ? insideTurn : turn) * RAD, 0);
  },

  /**
   * One set of tags for the Sun and all eight planets, so they can keep out
   * of each other's way. Made on the first frame on which every one of them
   * has been built — the children above are built a moment after this is.
   */
  nameThem() {
    const sun = this.el.querySelector('[sun]')?.components?.sun;
    const planets = [...this.el.querySelectorAll('[planet]')].map((el) => el.components?.planet);
    if (!sun?.body || planets.length < ORRERY.length || planets.some((planet) => !planet?.body)) return;

    // The Sun first, then outwards: when two tags collide the nearer-in one
    // keeps its place, which is also the order the lesson meets them in.
    this.labels = new LabelSet(this.el.sceneEl).add({ key: 'sun', anchor: sun.body, radius: this.data.sun });
    planets.forEach((planet, i) => {
      const [name, radius] = ORRERY[i];
      this.labels.add({
        key: name,
        anchor: planet.body,
        radius,
        ring: planet.ring ? { object3D: planet.ring, radius: radius * planet.data.ringOuter } : null,
      });
    });
    this.labels.build();
  },

  tick(time, delta) {
    this.place();

    if (!this.data.labels) return;
    if (!this.labels) this.nameThem();
    this.labels?.tick(delta / 1000, this.el.object3D.visible);
  },

  remove() {
    this.labels?.dispose();
  },
});
