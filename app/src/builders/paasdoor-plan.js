/**
 * Where everything is in the "This and That" lesson, and when it happens:
 * numbers only, read by the play (app/src/builders/paasdoor.js) and by the
 * builder that hangs the words (tools/build/thisthat.js), so a word is always
 * over the thing the play puts there.
 *
 * The child's eye is 1.25 m up at 0,0 and looks along -z. A sandbank half a
 * metre high lies two metres in front; NEAR things stand on it. FAR things
 * are 36 to 60 metres out on the sea. They are made many metres tall, so that
 * in the picture they are still clear (60 to 100 pixels of a 720-pixel
 * picture), and they stand on the horizon: in a headset it is the two eyes
 * that say how far off they are.
 *
 * Far places are given as a teacher's flat screen shows them (1280 x 720, the
 * horizon at y = 360, 437 pixels to the metre at one metre): `px` across,
 * `depth` metres out.
 */

/** Metres to the side for a place `px` across the picture, `depth` metres out. */
export const xAt = (px, depth) => ((px - 640) / 437) * depth;
/** Metres up for a place `py` down the picture, `depth` metres out. */
export const yAt = (py, depth) => 1.25 + ((360 - py) / 437) * depth;
/** Metres that fill `pixels` of the picture, `depth` metres out. */
export const long = (pixels, depth) => (pixels / 437) * depth;

/** The steps, in order. */
export const ACTS = ['hello', 'thisboat', 'thatboat', 'thiscrab', 'thatlight', 'theseshells', 'thoseships', 'bye'];

/** The sandbank: its top, its middle, its half-width and half-depth. */
export const BANK = { top: 0.5, x: 0, z: -2.3, wide: 1.95, deep: 0.85 };

/** Where the girl stands on each step, and which way she is turned (degrees; 0 faces the child, more turns her to the picture's right). */
export const STAND = {
  hello: { x: -0.42, z: -2.25, yaw: 0 },
  thisboat: { x: -0.46, z: -2.22, yaw: 38 },
  thatboat: { x: -1.1, z: -2.25, yaw: 46 },
  thiscrab: { x: -0.52, z: -1.85, yaw: 20 },
  thatlight: { x: -1.1, z: -2.25, yaw: 46 },
  theseshells: { x: -1.5, z: -2.1, yaw: 35 },
  thoseships: { x: -1.45, z: -2.25, yaw: 46 },
  bye: { x: -0.68, z: -2.25, yaw: 8 },
};

/** The near things, on the sand. */
export const NEAR = {
  ball: { x: -1.02, z: -2.15, r: 0.3 },
  boat: { x: 0.62, z: -2.4, size: 0.94 },
  crab: { from: 1.14, x: 0.42, z: -1.9, size: 1.25 },
  shells: { xs: [-0.85, -0.35, 0.15, 0.65, 1.15], z: -1.9, tall: 0.48 },
  bye: {
    crab: { x: -1.35, z: -2.0, size: 0.8 },
    shells: { xs: [0, 0.47, 0.94], z: -1.95 },
  },
};

/** The far things, out on the sea (the kite is up in the sky). `tall` and `long` are pixels of the picture. */
export const FAR = {
  kite: { depth: 42, px: 860, py: 196, tall: 64 },
  boat: { depth: 36, px: [748, 800], tall: 86 },
  light: { depth: 60, px: 850, tall: 118 },
  ships: { depth: 58, px: [548, 660, 772, 884], long: 100, drift: 16 },
  bye: {
    light: { depth: 60, px: 690, tall: 88 },
    boat: { depth: 40, px: 765, tall: 62 },
    ships: { depth: 58, px: [838, 912], long: 66 },
  },
};

/**
 * When things happen, in seconds from the start of a step. The four voices
 * say a line at four speeds, so a moment that waits for a spoken word has a
 * time for each voice (measured off the clips: app/assets/audio/<voice>/
 * eng-ukg-this-that-sNN.mp3). The play reads which voice is speaking.
 */
export const VOICES = ['en', 'hi', 'mr', 'or'];
export const WHEN = {
  /** The word comes as the line begins ("This is a boat"): the same in every voice. */
  word: 0.3,
  /** "This!" at the end of a line: the word, the thing and the girl hop. */
  cheer: {
    thisboat: { en: 2.7, hi: 4.0, mr: 4.0, or: 5.35 },
    thatboat: { en: 2.75, hi: 5.3, mr: 5.45, or: 5.85 },
    thiscrab: { en: 3.2, hi: 4.45, mr: 5.75, or: 6.0 },
    thatlight: { en: 3.6, hi: 5.4, mr: 6.65, or: 6.85 },
    theseshells: { en: 3.6, hi: 4.5, mr: 5.45, or: 6.2 },
    thoseships: { en: 3.45, hi: 4.8, mr: 5.45, or: 5.75 },
  },
  /** Hello: `near` she turns to the ball, `this` the word; `far` she points at the kite, `that` the word; `wave` "Let's look!". */
  hello: {
    en: { near: 1.4, this: 1.9, far: 3.6, that: 4.1, wave: 5.8 },
    hi: { near: 1.5, this: 2.5, far: 5.2, that: 6.2, wave: 9.6 },
    mr: { near: 1.5, this: 3.5, far: 6.5, that: 8.4, wave: 10.8 },
    or: { near: 2.1, this: 3.8, far: 6.2, that: 7.3, wave: 9.0 },
  },
  /** The last step: the two near words, then (`far`) the far things and the two far words; `wave` "Well done, kids!". */
  bye: {
    en: { this: 0.45, these: 1.2, far: 3.55, that: 3.7, those: 4.45, wave: 5.2 },
    hi: { this: 0.3, these: 0.75, far: 3.1, that: 3.25, those: 3.65, wave: 6.5 },
    mr: { this: 0.3, these: 0.9, far: 3.1, that: 3.2, those: 3.9, wave: 6.4 },
    or: { this: 0.35, these: 0.6, far: 3.1, that: 3.25, those: 3.5, wave: 6.3 },
  },
};

/**
 * The signs of each step. A sign is the lesson's own objects: its word or two
 * words (`word<key>`, or `word<key>A` and `word<key>B`), the little "near" or
 * "far" (`help<key>`) and the Hindi card (`hindi<key>`). The play brings them
 * out: a word at the moment `comes` names (or as the line begins), the helper
 * and the card just after, and all of them hop at the step's cheer.
 */
export const SIGNS = {
  hello: [{ key: 'HelloThis', comes: ['this'] }, { key: 'HelloThat', comes: ['that'] }],
  thisboat: [{ key: 'ThisBoat' }],
  thatboat: [{ key: 'ThatBoat' }],
  thiscrab: [{ key: 'ThisCrab' }],
  thatlight: [{ key: 'ThatLight' }],
  theseshells: [{ key: 'TheseShells' }],
  thoseships: [{ key: 'ThoseShips' }],
  bye: [{ key: 'ByeNear', comes: ['this', 'these'] }, { key: 'ByeFar', comes: ['that', 'those'] }],
};
