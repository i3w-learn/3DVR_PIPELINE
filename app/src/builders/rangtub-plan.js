/**
 * "Sorting by colour": what is sorted, and when the voice says it. Read by the
 * play (rangtub.js) and by the tool that writes the lesson
 * (tools/build/sortcolour.js).
 *
 * Times are seconds from the start of a step, one list for each language,
 * because the four voices say a line at different speeds. They were read by
 * hand from the bursts of sound in the recorded clips. If a clip is ever
 * recorded again, find its times again and change them HERE.
 */

/** The four colours, in the order their tubs stand from the left. `edge` is the dark line round a word, so that yellow can be read. */
export const COLOURS = {
  red: { en: 'RED', hi: 'लाल', color: '#e8211a', edge: '#6a0b08' },
  blue: { en: 'BLUE', hi: 'नीला', color: '#1769e6', edge: '#0a2c66' },
  yellow: { en: 'YELLOW', hi: 'पीला', color: '#ffc900', edge: '#6b4300' },
  green: { en: 'GREEN', hi: 'हरा', color: '#1ea83a', edge: '#0a4a18' },
};
export const TITLES = {
  hello: { en: 'SORTING', hi: 'रंग से छाँटो', color: '#8d4fb8', edge: '#3d1a57' },
  done: { en: 'ALL SORTED', hi: 'सब छँट गया', color: '#8d4fb8', edge: '#3d1a57' },
};

/** The things, in the order they are sorted: steps 2 to 9. */
export const THINGS = [
  ['shirt', 'red'], ['bucket', 'blue'], ['towel', 'yellow'], ['ball', 'red'],
  ['towel', 'blue'], ['duck', 'yellow'], ['shirt', 'green'], ['mug', 'green'],
];

/**
 * hello    `sort` "sort things by colour", then the three tubs.
 *          (The Marathi clip stops before it names the tubs, so there the tubs
 *          are shown just after the voice.)
 * things   [name, again, go] for steps 2 to 9: the colour's own word in "This
 *          is a red shirt"; the start of "The red shirt…"; the start of
 *          "…goes in the red tub".
 * tub      step 8: "Here comes" the green tub.
 * done     `all` "All sorted", the four colours, `well` "Well done".
 */
export const TIMES = {
  en: {
    hello: { sort: 1.9, red: 4.35, blue: 4.95, yellow: 5.55 },
    things: [[0.95, 2.4, 3.2], [0.8, 2.25, 3.2], [0.8, 1.95, 3.0], [0.85, 2.05, 2.85], [0.75, 2.05, 3.1], [0.8, 2.0, 3.25], [2.95, 4.1, 5.1], [0.9, 2.55, 3.4]],
    tub: 0.45,
    done: { all: 0.45, red: 1.55, blue: 2.5, yellow: 3.9, green: 5.1, well: 6.2 },
  },
  hi: {
    hello: { sort: 2.3, red: 5.4, blue: 5.9, yellow: 6.7 },
    things: [[0.55, 2.15, 3.2], [0.55, 1.95, 2.95], [0.55, 2.25, 3.35], [0.55, 1.75, 2.65], [0.55, 1.75, 2.85], [0.55, 2.5, 3.45], [1.9, 3.45, 4.5], [0.6, 2.05, 2.65]],
    tub: 0.3,
    done: { all: 0.3, red: 2.05, blue: 3.85, yellow: 5.45, green: 7.2, well: 8.8 },
  },
  mr: {
    hello: { sort: 3.0, red: 5.9, blue: 6.7, yellow: 7.5 },
    things: [[0.55, 1.95, 2.95], [0.5, 1.85, 2.95], [0.5, 2.55, 3.95], [0.5, 2.25, 3.35], [0.5, 1.85, 3.05], [0.5, 2.15, 3.3], [2.15, 3.65, 4.85], [0.55, 2.25, 3.3]],
    tub: 0.2,
    done: { all: 0.35, red: 2.45, blue: 4.05, yellow: 5.7, green: 7.15, well: 8.75 },
  },
  or: {
    hello: { sort: 3.7, red: 8.4, blue: 9.2, yellow: 9.55 },
    things: [[0.85, 1.95, 2.75], [1.2, 2.8, 4.0], [1.35, 3.35, 5.4], [0.85, 2.15, 2.85], [1.4, 3.1, 4.45], [1.1, 2.55, 3.65], [3.2, 4.7, 5.6], [1.1, 2.35, 3.2]],
    tub: 0.3,
    done: { all: 0.35, red: 2.1, blue: 3.65, yellow: 5.4, green: 7.35, well: 9.3 },
  },
};
