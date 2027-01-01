/**
 * The eight of "Who am I?": what is each one's own (app/src/builders/chowk*.js). The heads are told in the units of chowk-form.js, `size` says how long one
 * unit is in metres. Didi is five, Munna three and a half; the six who help are grown-ups of different ages, women and men. None is anybody's likeness.
 *
 * `tint` how dark the skin; `body` which build (chowk-body.js, BODY); `wear` which clothes; `paint` how the face is painted (chowk-skin.js). Hair and hats: chowk-hair.js.
 */
const fold = (x, y, r = 0.006, k = 0.12) => ({ a: [0.165, y + 0.2, 0.86], b: [x, y - 0.02, 0.8], r, k });
/** A woman's face and a man's, before what is each one's own. */
const WOMAN = { skull: [0, 0.25, -0.21, 0.81, 0.8, 0.9], fore: [0, 0.29, 0.14, 0.69, 0.5, 0.575], face: [0, -0.25, 0.05, 0.695, 0.765, 0.68], narrow: 0.2, square: 2.2, bone: [0.4, -0.2, 0.36, 0.22, 0.17, 0.24], cheek: [0.375, -0.37, 0.395, 0.25, 0.275, 0.285], jaw: [0, -0.55, 0.19, 0.545, 0.44, 0.54], chin: [0, -0.87, 0.5, 0.195, 0.13, 0.18], muzzle: [0, -0.63, 0.555, 0.25, 0.195, 0.235] };
const HER = { nose: { top: [0, 0.01, 0.655, 0.06], low: [0, -0.255, 0.83, 0.058], soft: 0.12, ball: [0, -0.29, 0.862, 0.084, 0.077, 0.088], wing: [0.093, -0.314, 0.78, 0.047, 0.047, 0.064], hole: [0.045, -0.388, 0.853, 0.02, 0.013, 0.027] }, eye: { at: [0.322, 0, 0.53], ball: 0.24, up: 0.116, down: 0.076, out: 0.19, in: 0.176, tilt: 0.026 }, mouth: { y: -0.63, w: 0.222, cy: 0.05, upper: 1.05, lower: 1.12 }, brow: { from: 0.15, to: 0.54, y: 0.262, arch: 0.084, half: 0.026, fall: 0.018 }, hair: { high: 2, temple: 2 }, ear: { at: [0.75, -0.1, -0.12], tall: 0.25, wide: 0.145 } };
const MAN = { skull: [0, 0.25, -0.2, 0.825, 0.8, 0.92], fore: [0, 0.29, 0.15, 0.7, 0.5, 0.58], face: [0, -0.29, 0.05, 0.705, 0.82, 0.685], narrow: 0.17, square: 2.5, ridge: [0.19, 0.69, 0.06], bone: [0.42, -0.19, 0.36, 0.23, 0.17, 0.25], cheek: [0.37, -0.37, 0.39, 0.235, 0.27, 0.27], jaw: [0, -0.61, 0.19, 0.575, 0.46, 0.55], corner: [0.4, -0.63, 0.1, 0.2, 0.22, 0.25], chin: [0, -0.94, 0.5, 0.235, 0.145, 0.19], muzzle: [0, -0.685, 0.565, 0.265, 0.21, 0.235] };
const HIS = { nose: { top: [0, 0.03, 0.685, 0.065], low: [0, -0.285, 0.885, 0.065], soft: 0.13, ball: [0, -0.322, 0.91, 0.098, 0.088, 0.098], wing: [0.11, -0.346, 0.818, 0.055, 0.054, 0.072], hole: [0.052, -0.43, 0.902, 0.023, 0.015, 0.03] }, eye: { at: [0.324, 0, 0.54], ball: 0.23, up: 0.1, down: 0.068, out: 0.182, in: 0.172, tilt: 0.018, fold: 0.8 }, lash: 0.42, mouth: { y: -0.69, w: 0.23, cy: 0.046, upper: 0.88, lower: 1 }, brow: { from: 0.14, to: 0.545, y: 0.243, arch: 0.066, half: 0.04, fall: 0.012 }, hair: { high: 3, temple: 6 }, ear: { at: [0.76, -0.12, -0.12], tall: 0.28, wide: 0.165 } };

export const PEOPLE = {
  /** Didi, five: the child's friend. Large eyes, round cheeks, a small chin. */
  didi: {
    size: 0.131, tint: 0.0, seed: 7, body: 'girl', wear: 'frock', paint: { age: 0, rose: 1, root: '#2b1a12', browed: '#2f1c13', lip: '#a24d42' },
    head: { cheek: [0.395, -0.37, 0.415, 0.295, 0.295, 0.32], chin: [0, -0.735, 0.5, 0.19, 0.13, 0.19], eye: { ball: 0.27, up: 0.152, down: 0.098, out: 0.205 }, mouth: { w: 0.205, cy: 0.034 } },
  },
  /** Munna, her brother, three and a half: a round face, a button nose. */
  munna: {
    size: 0.13, tint: -0.01, seed: 27, body: 'boy', wear: 'shorts', paint: { age: 0, rose: 1, root: '#2b1a12', browed: '#33201a', lip: '#a05042' },
    head: { face: [0, -0.18, 0.05, 0.77, 0.665, 0.7], cheek: [0.4, -0.35, 0.41, 0.31, 0.3, 0.325], jaw: [0, -0.43, 0.2, 0.625, 0.43, 0.56], chin: [0, -0.685, 0.5, 0.2, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.21, 0.765, 0.062], ball: [0, -0.24, 0.81, 0.096, 0.083, 0.09], wing: [0.097, -0.266, 0.745, 0.05, 0.046, 0.064], hole: [0.047, -0.342, 0.81, 0.021, 0.013, 0.027] },
      eye: { ball: 0.268, up: 0.15, down: 0.1 }, lash: 0.7, mouth: { y: -0.515, w: 0.205, cy: 0.034 }, brow: { y: 0.3, arch: 0.06, half: 0.034 }, ear: { at: [0.815, -0.06, -0.1], tall: 0.275, wide: 0.17 } },
  },
  /** The doctor, about thirty-five: a gentle oval face, a low bun. */
  daktar: { size: 0.1235, tint: 0.0, seed: 47, body: 'woman', wear: 'coat', paint: { age: 0.04, rose: 0.7, root: '#26160f', browed: '#2a1811', lip: '#a6423d', mark: ['#a3121b', 0.028] }, head: { ...WOMAN, ...HER } },
  /** The teacher, past fifty: rounder, silver at her temples, glasses, a saree. */
  guru: { size: 0.1225, tint: -0.1, seed: 61, body: 'elder', wear: 'saree', paint: { age: 0.3, rose: 0.8, root: '#6e6660', browed: '#4a3c34', lip: '#a04a43', mark: ['#a3121b', 0.036] },
    head: { ...WOMAN, face: [0, -0.24, 0.05, 0.72, 0.755, 0.69], narrow: 0.15, cheek: [0.395, -0.39, 0.39, 0.28, 0.285, 0.3], jaw: [0, -0.55, 0.18, 0.585, 0.43, 0.54], ...HER, eye: { ...HER.eye, ball: 0.232, up: 0.106, down: 0.072, fold: 0.8 }, folds: [fold(0.345, -0.63)] } },
  /** The police officer, about thirty: a clear strong face, straight brows. */
  police: { size: 0.1235, tint: 0.1, seed: 83, body: 'woman', wear: 'khaki', paint: { age: 0.02, rose: 0.55, root: '#20130d', browed: '#22140e', lip: '#a83f3f' },
    head: { ...WOMAN, face: [0, -0.255, 0.05, 0.705, 0.775, 0.685], square: 2.15, chin: [0, -0.87, 0.505, 0.18, 0.13, 0.18], jaw: [0, -0.55, 0.19, 0.53, 0.44, 0.54], ...HER, brow: { ...HER.brow, arch: 0.08, half: 0.025, fall: 0.014 }, lash: 1.15, mouth: { ...HER.mouth, w: 0.232 } } },
  /** The farmer, sixty: brown from the sun, a full grey moustache, a turban. */
  kisan: { size: 0.1265, tint: 0.23, seed: 57, body: 'man', wear: 'kurta', paint: { age: 0.55, rose: 0.35, root: '#b7b1a6', browed: '#8d857b', lip: '#8a4a3d', thin: 0.9 }, head: { ...MAN, ...HIS, eye: { ...HIS.eye, up: 0.094, tilt: 0.004 }, brow: { ...HIS.brow, half: 0.036, fall: 0.024 }, folds: [fold(0.36, -0.69)] } },
  /** The firefighter, about forty: broad and calm, a red helmet. */
  agni: { size: 0.1295, tint: -0.05, seed: 91, body: 'tall', wear: 'fire', paint: { age: 0.2, rose: 0.6, beard: 0.7, root: '#231510', browed: '#26160f', lip: '#96503f' }, head: { ...MAN, ...HIS, face: [0, -0.28, 0.05, 0.73, 0.8, 0.69], jaw: [0, -0.6, 0.19, 0.6, 0.45, 0.55], cheek: [0.385, -0.37, 0.39, 0.26, 0.275, 0.285] } },
  /** The postman, twenty-six: slim, a small moustache, lively eyes. */
  dakiya: { size: 0.126, tint: 0.085, seed: 33, body: 'man', wear: 'post', paint: { age: 0.05, rose: 0.55, beard: 0.45, root: '#20130d', browed: '#24150f', lip: '#97503f' }, head: { ...MAN, ...HIS, face: [0, -0.28, 0.05, 0.69, 0.805, 0.68], corner: [0.38, -0.61, 0.1, 0.185, 0.2, 0.24], narrow: 0.19, eye: { ...HIS.eye, ball: 0.236, up: 0.11, down: 0.074 } } },
  /** Who drives the auto-rickshaw past the police post, thirty-five: a round merry face, short hair. He is only seen small, so he has one net. */
  chalak: { size: 0.127, tint: 0.12, seed: 71, body: 'man', wear: 'kurta', paint: { age: 0.12, rose: 0.6, beard: 0.55, root: '#20130d', browed: '#24150f', lip: '#97503f' }, head: { ...MAN, ...HIS, face: [0, -0.27, 0.05, 0.735, 0.79, 0.69], cheek: [0.385, -0.36, 0.39, 0.27, 0.285, 0.29], jaw: [0, -0.59, 0.19, 0.6, 0.44, 0.55], eye: { ...HIS.eye, ball: 0.24, up: 0.108, down: 0.074 } } },
};
export const NAMES = Object.keys(PEOPLE);
export const SAREE = (name) => PEOPLE[name].wear === 'saree';
