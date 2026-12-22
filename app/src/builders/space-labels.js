/**
 * Names in space: over the Sun, the planets, the Moon and the satellites.
 *
 * Everywhere else in the app a thing is named when the lesson points at it: a
 * yellow ring, and a card standing over it (`showName` in templates/scene.js).
 * That card is a board on the ground beside an animal, and it is the wrong
 * thing here four times over. It is sized once, for something that stands
 * still, and a planet is carried right round the child. It is turned once. It
 * shows English and Hindi together, which is a reading lesson; this is a
 * science lesson in the class's own language. And there is no ground.
 *
 * So the bodies of this land carry small name tags instead:
 *
 * - **Always the same size to the eye.** A tag grows with its distance, so
 *   Neptune's, sixty metres off, reads exactly like Mercury's.
 * - **Always facing the child, and upright.** Turned to where the child IS,
 *   about the upright only — tilting the head does not tilt the words.
 * - **Hung just under the body** (or just over it), at the body's own
 *   distance, so the eyes do not have to refocus between a planet and its
 *   name. Never drawn through anything nearer.
 * - **Never on top of another tag or another planet.** When two would
 *   collide — planets cross each other all the time in the overview — the
 *   lesser one tries the other side, and failing that fades out until there
 *   is room. Fades, never jumps: a tag that hops about is worse than none.
 * - **In the language the narrator is speaking** — see `spokenLanguage`.
 *
 * ## What it costs
 *
 * All the tags of one overview, or of one planet and its moon and satellites,
 * are a single mesh with a single picture: one instruction to the graphics
 * chip, however many names. The words are drawn once into that picture by the
 * browser (which knows how to join up Devanagari and Odia letters; the 3D
 * text does not). Each frame only moves corners: no pictures redrawn, nothing
 * created.
 *
 * Registers nothing; the builders in space.js use it.
 */


/**
 * The names, in the words the narration itself uses in each language.
 *
 * Marathi and Odia were written with the lesson's own script lines beside
 * them, not by a native speaker; they want the same read-through the script
 * lines do.
 */
export const NAMES = {
  sun: { en: 'Sun', hi: 'सूरज', mr: 'सूर्य', or: 'ସୂର୍ଯ୍ୟ' },
  mercury: { en: 'Mercury', hi: 'बुध', mr: 'बुध', or: 'ବୁଧ' },
  venus: { en: 'Venus', hi: 'शुक्र', mr: 'शुक्र', or: 'ଶୁକ୍ର' },
  earth: { en: 'Earth', hi: 'पृथ्वी', mr: 'पृथ्वी', or: 'ପୃଥିବୀ' },
  mars: { en: 'Mars', hi: 'मंगल', mr: 'मंगळ', or: 'ମଙ୍ଗଳ' },
  jupiter: { en: 'Jupiter', hi: 'बृहस्पति', mr: 'गुरू', or: 'ବୃହସ୍ପତି' },
  saturn: { en: 'Saturn', hi: 'शनि', mr: 'शनी', or: 'ଶନି' },
  uranus: { en: 'Uranus', hi: 'अरुण', mr: 'युरेनस', or: 'ୟୁରାନସ୍' },
  neptune: { en: 'Neptune', hi: 'वरुण', mr: 'नेपच्यून', or: 'ନେପଚୁନ' },
  moon: { en: 'Moon', hi: 'चाँद', mr: 'चंद्र', or: 'ଜହ୍ନ' },
  satellite: { en: 'Satellite', hi: 'उपग्रह', mr: 'उपग्रह', or: 'ଉପଗ୍ରହ' },
  station: { en: 'Space station', hi: 'अंतरिक्ष स्टेशन', mr: 'अंतराळ स्थानक', or: 'ମହାକାଶ ଷ୍ଟେସନ' },
};

/**
 * Faces for the scripts a headset has no font of its own for. Latin needs
 * none: every browser can draw English.
 */
const FACES = {
  hi: { family: 'SpaceDevanagari', url: 'lib/fonts/NotoSansDevanagari-Regular.ttf' },
  mr: { family: 'SpaceDevanagari', url: 'lib/fonts/NotoSansDevanagari-Regular.ttf' },
  or: { family: 'SpaceOdia', url: 'lib/fonts/NotoSansOriya-Regular.ttf' },
};

const faces = new Map();
/** Faces that have been tried, whether or not they came: nothing is asked twice. */
const tried = new Set();

/** Fetch a script's face once; every set of tags that needs it shares it. */
function loadFace(lang) {
  const face = FACES[lang];
  if (!face) return Promise.resolve();
  if (!faces.has(face.family)) {
    faces.set(face.family, new FontFace(face.family, `url(${face.url})`).load()
      .then((loaded) => { document.fonts.add(loaded); })
      // Loud: without the face a headset draws empty boxes for every letter.
      .catch((error) => console.error(`[space-labels] could not load ${face.family} from ${face.url}`, error))
      .then(() => { tried.add(face.family); }));
  }
  return faces.get(face.family);
}

/**
 * The language the class is hearing.
 *
 * The teacher's tablet has it in its address. A headset does not: it is told
 * the language with each step, and the only place that shows is the narrator
 * — every clip it plays comes from that language's folder. So the folder of
 * the clip that is playing is read, and the tags follow the voice.
 */
function spokenLanguage() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const spoken = /audio\/([a-z]+)\//.exec(String(clip))?.[1];
  const lang = spoken ?? document.body.dataset.lang ?? 'en';
  return NAMES.sun[lang] ? lang : 'en';
}

/**
 * A tag's height as the eye sees it, in radians — about three degrees, which
 * puts its letters a little over a degree tall: big enough to read in a
 * headset without filling the sky with signs. A touch bigger on a flat
 * screen, which has fewer pixels to a degree.
 */
const TALL = { headset: 0.054, screen: 0.058 };

/** One row of the picture, in pixels: the tag, and a little air round it. */
const ROW = 96;
const AIR = 6;
const INK = 44;

/**
 * How much spare room a tag wants before it takes a place — a fifth more
 * than its own size — so that it does not come and go at the moment two
 * things just touch.
 */
const ROOM = 1.2;

const UP = new THREE.Vector3(0, 1, 0);
const eye = new THREE.Vector3();
const gaze = new THREE.Quaternion();
const lookRight = new THREE.Vector3();
const lookUp = new THREE.Vector3();
const lookAhead = new THREE.Vector3();
const offset = new THREE.Vector3();
const centre = new THREE.Vector3();
const ringNormal = new THREE.Vector3();
const spot = { x: 0, y: 0, halfWide: 0, halfTall: 0 };

export class LabelSet {
  /** @param {Element} sceneEl */
  constructor(sceneEl) {
    this.sceneEl = sceneEl;
    this.entries = [];
    this.mesh = null;
    this.lang = null;
    this.sinceLanguage = 1;
  }

  /**
   * One more body to name. Added in order of importance: when two tags want
   * the same place, the one added first keeps it.
   *
   * @param {object} body
   * @param {string} body.key        which of `NAMES`
   * @param {THREE.Object3D} body.anchor  the body itself, wherever it goes
   * @param {number} body.radius     how far the body reaches from its middle, in metres
   * @param {{object3D: THREE.Object3D, radius: number}} [body.ring]  a flat ring round it (Saturn's), to hang the tag clear of
   * @param {number} [body.side]     -1 to hang the tag under the body (the usual), 1 to stand it over
   * @param {boolean} [body.solid]   false for something too small to hide a tag behind (a satellite)
   */
  add({ key, anchor, radius, ring = null, side = -1, solid = true }) {
    this.entries.push({
      key, anchor, radius, ring, solid,
      prefer: side, side,
      shown: false, alpha: 0, wait: 0, home: 0,
      at: new THREE.Vector3(), up: new THREE.Vector3(), right: new THREE.Vector3(),
      distance: 1, depth: 1, inView: false, x: 0, y: 0, size: 0, reach: 0, tall: 0, wide: 0,
      shape: 3, rect: { x: 0, y: 0, halfWide: 0, halfTall: 0 },
    });
    return this;
  }

  /** Call once, after the last `add`. */
  build() {
    const count = this.entries.length;

    this.canvas = document.createElement('canvas');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;

    const geometry = new THREE.BufferGeometry();
    this.corners = new THREE.BufferAttribute(new Float32Array(count * 12), 3).setUsage(THREE.DynamicDrawUsage);
    this.uvs = new THREE.BufferAttribute(new Float32Array(count * 8), 2);
    this.tints = new THREE.BufferAttribute(new Float32Array(count * 16).fill(1), 4).setUsage(THREE.DynamicDrawUsage);
    const index = new Uint16Array(count * 6);
    for (let i = 0; i < count; i += 1) index.set([0, 1, 2, 0, 2, 3].map((n) => n + i * 4), i * 6);

    geometry.setAttribute('position', this.corners);
    geometry.setAttribute('uv', this.uvs);
    geometry.setAttribute('color', this.tints);
    geometry.setIndex(new THREE.BufferAttribute(index, 1));

    this.mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      map: this.texture,
      // The fourth number of each corner's colour is how see-through its tag
      // is: that is how one mesh fades its tags separately.
      vertexColors: true,
      transparent: true,
      // Hidden by anything nearer, like any other thing out there.
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    }));
    // The corners are given in the world's own space and moved every frame.
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.visible = false;

    // On the scene, not on the body: the corners are worked out in the
    // world's space, and a mesh hung on something that turns would turn them
    // again.
    this.sceneEl.object3D.add(this.mesh);
    this.write(spokenLanguage());
    return this;
  }

  /**
   * Draw the words. Once at the start, and again only if the class changes
   * language (or the script's own face arrives after the first drawing).
   */
  write(lang) {
    this.lang = lang;
    const context = this.canvas.getContext('2d');
    const face = FACES[lang];
    // The shipped faces are one weight; asking for bold would have the
    // browser smear a fake one.
    const font = face
      ? `${INK}px "${face.family}", sans-serif`
      : `600 ${INK}px system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif`;

    context.font = font;
    const words = this.entries.map((entry) => NAMES[entry.key]?.[lang] ?? NAMES[entry.key]?.en ?? entry.key);
    const wide = words.map((text) => Math.ceil(context.measureText(text).width) + 40);

    // Sizing a canvas wipes it and its settings, so the font is set again.
    this.canvas.width = Math.max(...wide) + AIR * 2;
    this.canvas.height = this.entries.length * ROW;
    context.font = font;
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    this.entries.forEach((entry, i) => {
      const top = i * ROW + AIR;
      const tall = ROW - AIR * 2;

      // The tag: dark, see-through, fully rounded, with a pale edge. Dark
      // because it is read against the Sun's glare as often as against black.
      const round = tall / 2;
      context.beginPath();
      context.arc(AIR + round, top + round, round, Math.PI / 2, Math.PI * 1.5);
      context.arc(AIR + wide[i] - round, top + round, round, -Math.PI / 2, Math.PI / 2);
      context.closePath();
      context.fillStyle = 'rgba(8, 13, 30, 0.68)';
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = 'rgba(196, 212, 255, 0.42)';
      context.stroke();

      context.fillStyle = '#f6f8ff';
      context.fillText(words[i], AIR + wide[i] / 2, top + tall / 2 + 2);

      // Which part of the picture is this tag's.
      const u = (wide[i] + AIR * 2) / this.canvas.width;
      const v1 = 1 - (i * ROW) / this.canvas.height;
      const v0 = 1 - ((i + 1) * ROW) / this.canvas.height;
      this.uvs.set([0, v0, u, v0, u, v1, 0, v1], i * 8);
      entry.shape = (wide[i] + AIR * 2) / ROW;
    });

    this.uvs.needsUpdate = true;
    this.texture.needsUpdate = true;

    // A script whose face has not arrived yet was drawn with whatever the
    // device has — on a headset, boxes. Draw it again when the face is here.
    if (face && !tried.has(face.family)) {
      loadFace(lang).then(() => { if (this.lang === lang && this.mesh) this.write(lang); });
    }
  }

  /**
   * Would this tag, on this side of its body, be clear of everything?
   *
   * Worked out as the child sees it: how far across and up the view a thing
   * is, as a fraction of how far ahead it is. `room` above 1 asks for spare
   * room — a tag is only brought back when there is space to spare, so it
   * does not flicker at the moment two things just touch.
   */
  clear(index, side, room) {
    const entry = this.entries[index];
    if (entry.ring && !entry.ringClear && side !== entry.ringSide) return false;

    centre.copy(entry.at).addScaledVector(entry.up, side * (entry.reach + entry.tall * 0.8));
    offset.subVectors(centre, eye);
    const ahead = offset.dot(lookAhead);
    if (ahead < 0.2) return false;

    spot.x = offset.dot(lookRight) / ahead;
    spot.y = offset.dot(lookUp) / ahead;
    spot.halfWide = (entry.wide / 2 / ahead) * room;
    spot.halfTall = (entry.tall / 2 / ahead) * room;

    for (let i = 0; i < this.entries.length; i += 1) {
      if (i === index) continue;
      const other = this.entries[i];
      if (!other.inView) continue;

      // Another tag, already placed this frame.
      if (i < index && other.shown) {
        const r = other.rect;
        if (Math.abs(spot.x - r.x) < spot.halfWide + r.halfWide && Math.abs(spot.y - r.y) < spot.halfTall + r.halfTall) return false;
      }

      // Another body: a tag does not lie across a planet.
      if (!other.solid) continue;
      const dx = Math.max(Math.abs(spot.x - other.x) - spot.halfWide, 0);
      const dy = Math.max(Math.abs(spot.y - other.y) - spot.halfTall, 0);
      if (dx * dx + dy * dy < other.size * other.size) return false;
    }

    return true;
  }

  /** Is this body itself out of sight behind another one? */
  hidden(index) {
    const entry = this.entries[index];
    for (let i = 0; i < this.entries.length; i += 1) {
      const other = this.entries[i];
      if (i === index || !other.solid || !other.inView || other.distance > entry.distance) continue;
      if (Math.hypot(entry.x - other.x, entry.y - other.y) < other.size) return true;
    }
    return false;
  }

  /**
   * Every frame.
   *
   * @param {number} seconds since the last frame
   * @param {boolean} showing  false while the bodies themselves are put away
   */
  tick(seconds, showing = true) {
    const camera = this.sceneEl.camera;
    if (!this.mesh || !camera) return;

    if (!showing) {
      if (this.mesh.visible) {
        this.mesh.visible = false;
        for (const entry of this.entries) { entry.shown = false; entry.alpha = 0; entry.wait = 0; }
      }
      return;
    }

    // Twice a second is plenty to notice the class has changed language.
    this.sinceLanguage += seconds;
    if (this.sinceLanguage > 0.5) {
      this.sinceLanguage = 0;
      const lang = spokenLanguage();
      if (lang !== this.lang) this.write(lang);
    }

    camera.getWorldPosition(eye);
    camera.getWorldQuaternion(gaze);
    lookRight.set(1, 0, 0).applyQuaternion(gaze);
    lookUp.set(0, 1, 0).applyQuaternion(gaze);
    lookAhead.set(0, 0, -1).applyQuaternion(gaze);

    // In a headset a tag is turned to the child's eye and is the same size
    // to the eye wherever it hangs. A flat screen is another matter: it
    // stretches whatever is near its edges, and a tag out there came out
    // half as big again as the same tag in the middle. On a screen the tags
    // lie flat to the screen instead, each the same number of pixels tall.
    const worn = Boolean(this.sceneEl.renderer?.xr?.isPresenting);
    const tallAngle = worn ? TALL.headset : TALL.screen;

    // Where every body is, and how big it looks.
    for (const entry of this.entries) {
      entry.anchor.getWorldPosition(entry.at);
      offset.subVectors(entry.at, eye);
      entry.distance = offset.length();
      entry.depth = offset.dot(lookAhead);
      // Not behind the child, and the child is not inside it.
      entry.inView = entry.depth > 0.2 && entry.distance > entry.radius * 1.1;
      if (!entry.inView) continue;

      entry.x = offset.dot(lookRight) / entry.depth;
      entry.y = offset.dot(lookUp) / entry.depth;

      // How far out the body's edge is, measured where its tag will hang: in
      // the flat sheet through its middle that faces the child. For a small
      // far ball that is its radius. A big near one bulges towards the child,
      // and its edge as they see it is further out than that — Jupiter, close
      // to, by a tenth — so a tag hung at the radius was half behind the ball.
      const bulge = entry.radius / Math.sqrt(1 - (entry.radius / entry.distance) ** 2);
      entry.size = bulge / entry.depth;

      offset.divideScalar(-entry.distance); // now from the body towards the eye
      if (worn) {
        // Upright, and square to the child: "up" is the world's up with the
        // part that points at the child taken out.
        entry.up.copy(UP).addScaledVector(offset, -UP.dot(offset));
        // Straight overhead there is no such "up"; the child's own will do.
        if (entry.up.lengthSq() < 0.02) entry.up.copy(lookUp).addScaledVector(offset, -lookUp.dot(offset));
        entry.up.normalize();
        entry.right.crossVectors(entry.up, offset);
        entry.tall = tallAngle * entry.distance;
      } else {
        entry.up.copy(lookUp);
        entry.right.copy(lookRight);
        entry.tall = tallAngle * entry.depth;
      }
      entry.wide = entry.tall * entry.shape;

      // How far the body reaches towards its tag. A ring reaches further
      // than the ball it is round, by how much of it faces the child.
      entry.reach = bulge;

      if (entry.ring) {
        ringNormal.set(0, 0, 1).transformDirection(entry.ring.object3D.matrixWorld);

        // How far the ring reaches towards the tag, as the child sees it.
        const tip = ringNormal.dot(entry.up);
        const ringReach = entry.ring.radius * Math.sqrt(Math.max(1 - tip * tip, 0));

        // A far-off Saturn, small in the view: the tag hangs clear of the
        // whole ring, like any other planet's.
        entry.ringClear = ringReach < entry.distance * 0.22;
        if (entry.ringClear) entry.reach = Math.max(bulge, ringReach);

        // Close to, the ring is not kept clear of: it is wide enough to push
        // the tag right off the picture. The tag hangs by the ball, on
        // whichever side the ring passes BEHIND the ball — there it is in
        // front of the ring and reads; on the other side it would be behind
        // the ring and cut off.
        else entry.ringSide = ringNormal.dot(entry.up) * ringNormal.dot(offset) >= 0 ? 1 : -1;
      }
    }

    // Who is shown, and on which side. In order: the first added choose first.
    let any = false;
    for (let i = 0; i < this.entries.length; i += 1) {
      const entry = this.entries[i];
      const possible = entry.inView && !this.hidden(i);

      if (!possible) {
        entry.shown = false;
        entry.wait = 0;
      } else if (entry.shown) {
        // Stays until it has been in the way for a moment, not at a touch.
        if (this.clear(i, entry.side, 1)) entry.wait = 0;
        else if ((entry.wait += seconds) > 0.2) { entry.shown = false; entry.wait = 0; }

        // On the other side from the one it likes, it goes home once home
        // has had room to spare for a good second: a tag pushed over its
        // planet as something went by does not stay up there for good.
        if (entry.shown && entry.side !== entry.prefer && this.clear(i, entry.prefer, ROOM)) {
          if ((entry.home += seconds) > 1) { entry.shown = false; entry.home = 0; }
        } else entry.home = 0;
      } else if (entry.alpha <= 0.01) {
        // Fully gone: free to come back, on whichever side has room to spare.
        const side = this.clear(i, entry.prefer, ROOM) ? entry.prefer : this.clear(i, -entry.prefer, ROOM) ? -entry.prefer : 0;
        if (!side) entry.wait = 0;
        else {
          if (side !== entry.side) { entry.side = side; entry.wait = 0; }
          if ((entry.wait += seconds) > 0.25) { entry.shown = true; entry.wait = 0; }
        }
      }

      // Remember where it sits, for the tags that choose after it.
      if (entry.shown) {
        this.clear(i, entry.side, 1);
        entry.rect.x = spot.x; entry.rect.y = spot.y; entry.rect.halfWide = spot.halfWide; entry.rect.halfTall = spot.halfTall;
      }

      const target = entry.shown ? 1 : 0;
      entry.alpha += THREE.MathUtils.clamp(target - entry.alpha, -seconds / 0.25, seconds / 0.3);
      if (entry.alpha > 0.01) any = true;

      this.place(i);
    }

    this.corners.needsUpdate = true;
    this.tints.needsUpdate = true;
    this.mesh.visible = any;
  }

  /** Put one tag's four corners where they belong, or nowhere if it is not shown. */
  place(index) {
    const entry = this.entries[index];
    const corners = this.corners.array;
    const tints = this.tints.array;
    const at = index * 12;

    if (entry.alpha <= 0.01 || !entry.inView) {
      corners.fill(0, at, at + 12);
      for (let corner = 0; corner < 4; corner += 1) tints[index * 16 + corner * 4 + 3] = 0;
      return;
    }

    centre.copy(entry.at).addScaledVector(entry.up, entry.side * (entry.reach + entry.tall * 0.8));
    const halfWide = entry.wide / 2;
    const halfTall = entry.tall / 2;

    for (let corner = 0; corner < 4; corner += 1) {
      const across = corner === 0 || corner === 3 ? -halfWide : halfWide;
      const upward = corner < 2 ? -halfTall : halfTall;
      corners[at + corner * 3] = centre.x + entry.right.x * across + entry.up.x * upward;
      corners[at + corner * 3 + 1] = centre.y + entry.right.y * across + entry.up.y * upward;
      corners[at + corner * 3 + 2] = centre.z + entry.right.z * across + entry.up.z * upward;
      tints[index * 16 + corner * 4 + 3] = entry.alpha;
    }
  }

  dispose() {
    if (!this.mesh) return;
    this.mesh.parent?.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.texture.dispose();
    this.mesh = null;
  }
}
