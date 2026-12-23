/**
 * The money lesson in numbers: the page and its stand (app/stages/paisadukaan.json),
 * the two people, how big each coin and note is drawn, the words that hang, and
 * the second in each step at which each thing happens, in each language.
 *
 * One file for the words (hung by tools/build/coins.js) and for the play
 * (paisaplay.js), so the two cannot drift apart. Numbers only, so the browser
 * and the tool can both read it.
 *
 * All in metres: the child's eyes are at 0 1.25 0 and look along -z.
 */

export const COLOURS = {
  page: '#fbdcb0',
  light: '#fff2d8',
  stand: '#ffdfa6',
  standSide: '#dcb988',
  card: '#fffaf0',
};

export const PLACE = {
  /** How high the stand is, and its oval. */
  floor: 0.35,
  stand: { x: 0, z: -2.2, rx: 2.95, rz: 0.78 },
  /** The round of light behind. */
  light: { y: 1.4, z: -3.7, r: 1.95 },
  /** The one place, near the front of the stand, where a coin or a note stands to be looked at. */
  front: -2.0,
  /** Where the words hang: the foot of the English, the foot of the card, and how tall each is. `shop` is how far to the right they hang beside the shop. */
  words: { z: -2.2, english: 2.3, card: 1.965, cap: 0.26, cardTall: 0.27, shop: 1.36 },
};

/**
 * What is taught. `mm` is a coin's real width; `w` and `h` a note's. All coins
 * are drawn at one size for size, and all notes, so that they can be compared.
 */
export const COINS = [
  { key: 'coin1', model: 'realcoin1', mm: 20 },
  { key: 'coin2', model: 'realcoin2', mm: 23 },
  { key: 'coin5', model: 'realcoin5', mm: 25, glow: '#ffb400' },
  { key: 'coin10', model: 'realcoin10', mm: 27 },
];
/**
 * `tint` is a clean light laid on the picture of the note, no more. The scan of
 * the fifty has gone a little to green; the note itself is sky blue, so its
 * light is a little blue. The picture is not changed.
 */
export const NOTES = [
  { key: 'note10', model: 'realnote10', w: 123, h: 63, glow: ['#a5642a'], tint: [1, 1, 1] },
  { key: 'note20', model: 'realnote20', w: 129, h: 63, glow: ['#5fae2e', '#f5d21c'], tint: [1, 1, 1] },
  { key: 'note50', model: 'realnote50', w: 135, h: 66, glow: ['#2f9bff'], tint: [0.64, 0.82, 1.2] },
  { key: 'note100', model: 'realnote100', w: 142, h: 66, glow: ['#9a5be0'], tint: [1, 1, 1] },
];
/** Times life. */
export const SCALE = { coin: 54, coinRow: 36, note: 20.6, noteRow: 10.4 };

/** What happens on each step, in step order. */
export const ACTS = ['hello', 'coins', 'coin1', 'coin2', 'coin5', 'coin10', 'notes', 'note10', 'note20', 'note50', 'note100', 'price', 'pay', 'thanks'];

/**
 * The words that hang, in the order of the steps. `from` and `to` name moments
 * of WHEN; a word with no `from` is there when the step begins, because it hung
 * there when the last one ended.
 */
export const SIGNS = [
  { act: 'hello', key: 'Hello', word: 'MONEY', hindi: 'पैसे', color: '#b8420f', from: 'name', shop: true },
  { act: 'coins', key: 'Coins', word: 'COINS', hindi: 'सिक्के', color: '#b8420f', from: 'name' },
  { act: 'coin1', key: 'coin1', word: '1 RUPEE', hindi: 'एक रुपया', color: '#4a5d74', from: 'name' },
  { act: 'coin2', key: 'coin2', word: '2 RUPEES', hindi: 'दो रुपये', color: '#4a5d74', from: 'name' },
  { act: 'coin5', key: 'coin5', word: '5 RUPEES', hindi: 'पाँच रुपये', color: '#a86400', from: 'name' },
  { act: 'coin10', key: 'coin10', word: '10 RUPEES', hindi: 'दस रुपये', color: '#a86400', from: 'name' },
  { act: 'notes', key: 'Notes', word: 'NOTES', hindi: 'नोट', color: '#b8420f', from: 'name' },
  { act: 'note10', key: 'note10', word: '10 RUPEES', hindi: 'दस रुपये', color: '#8a4f1f', from: 'name' },
  { act: 'note20', key: 'note20', word: '20 RUPEES', hindi: 'बीस रुपये', color: '#5d7f10', from: 'name' },
  { act: 'note50', key: 'note50', word: '50 RUPEES', hindi: 'पचास रुपये', color: '#1273c9', from: 'name' },
  { act: 'note100', key: 'note100', word: '100 RUPEES', hindi: 'सौ रुपये', color: '#7440b8', from: 'name' },
  { act: 'price', key: 'Lollipop', word: 'LOLLIPOP', hindi: 'लॉलीपॉप', color: '#d11f4e', from: 'name', to: 'price', shop: true },
  { act: 'price', key: 'Price', word: '5 RUPEES', hindi: 'पाँच रुपये', color: '#a86400', from: 'price', shop: true },
  { act: 'pay', key: 'Pay', word: '5 RUPEES', hindi: 'पाँच रुपये', color: '#a86400', shop: true },
  { act: 'thanks', key: 'Thanks', word: 'THANK YOU', hindi: 'धन्यवाद', color: '#b8420f', from: 'thank', shop: true },
];

/**
 * The second each word is spoken at, read off the clips with loudness.py.
 * A name cannot stand before its thing is in the picture, so it waits for
 * about a second at the soonest.
 */
const four = (en, hi, mr, or) => ({ en, hi, mr, or });
const one = (name) => four({ name }, { name }, { name }, { name });
const coloured = (en, hi, mr, or) => four({ name: 1.1, colour: en }, { name: 1.0, colour: hi }, { name: 1.0, colour: mr }, { name: 1.1, colour: or });
export const WHEN = {
  hello: four({ shop: 1.3, name: 4.1 }, { shop: 1.55, name: 4.4 }, { shop: 1.2, name: 5.1 }, { shop: 1.5, name: 5.1 }),
  coins: four({ name: 0.9, round: 2.15, metal: 3.3 }, { name: 0.8, round: 2.3, metal: 3.4 }, { name: 0.8, round: 2.3, metal: 3.7 }, { name: 0.8, round: 2.2, metal: 3.5 }),
  coin1: one(1.05), coin2: one(1.05),
  coin5: coloured(2.4, 2.75, 2.7, 2.8),
  coin10: coloured(2.6, 2.75, 2.85, 2.7),
  notes: four({ name: 0.95, paper: 2.9 }, { name: 0.8, paper: 2.4 }, { name: 0.9, paper: 2.6 }, { name: 0.8, paper: 2.6 }),
  note10: coloured(2.65, 2.75, 2.8, 2.35),
  note20: coloured(2.5, 2.85, 2.6, 2.8),
  note50: coloured(2.5, 2.8, 2.65, 2.8),
  note100: coloured(2.65, 3.05, 2.85, 2.8),
  price: four({ name: 1.25, price: 2.7 }, { name: 1.2, price: 3.1 }, { name: 1.2, price: 3.5 }, { name: 1.2, price: 3.2 }),
  pay: four({ give: 0.6 }, { give: 0.7 }, { give: 0.7 }, { give: 0.7 }),
  thanks: four({ thank: 2.9 }, { thank: 2.8 }, { thank: 3.05 }, { thank: 2.95 }),
};

/** The two people. The girl stands for the class: "we" give the coin, and "we" get the lollipop. */
export const FOLK = {
  keeper: {
    leg: 0.5, torso: 0.5, head: 0.29, wide: 0.18, arm: 0.62, dress: 'keeper', hair: 'short',
    skin: '#cf9466', locks: '#2a1810', top: '#e4572e', bottom: '#fff3df', trim: '#fff6e6', shoe: '#7a4a28',
    moustache: { color: '#2a1810' }, brows: '#2a1810', seed: 1.7, size: 1.07,
  },
  girl: {
    leg: 0.27, torso: 0.31, head: 0.2, wide: 0.105, arm: 0.36, dress: 'frock', hair: 'plaits',
    skin: '#dfa97c', locks: '#2a1710', top: '#2f86d6', trim: '#ffffff', ribbon: '#e8453a', shoe: '#e8453a', seed: 0.4, size: 1.24,
  },
};
