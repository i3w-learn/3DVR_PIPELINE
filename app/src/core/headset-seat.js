/**
 * How far back a child sits in a headset, lesson by lesson.
 *
 * Every lesson is laid out on the flat screen, and the flat screen is wider
 * than the lens of a headset: 111 degrees from side to side against 96. A
 * lesson that uses the whole width of the screen therefore loses its edges in
 * the headset: a word reads "MORNIN", a helper is cut down the middle, and the
 * child has to turn away from the lesson to see the rest.
 *
 * Such a lesson is listed here with the distance, in metres, that brings all
 * of it inside the lens. The seat is taken while the picture is dark (a lesson
 * is built behind a fade), so nobody is moved while they are looking. The flat
 * screen never uses it, and a lesson that is not listed sits where it always
 * sat. See `back` in behaviours/viewer-rig.js.
 *
 * The numbers were found by playing each lesson in a pretend headset (one eye,
 * the lens 96 by 90 degrees) and looking at the step where the most was cut,
 * from the usual seat and from 0.6 and 0.9 m back: the smallest step back that
 * shows every word and every player whole. A second look at every step of the
 * replayed lessons moved seven of them a little further. They have not been tried on a child
 * in a real headset.
 */
export const HEADSET_BACK = {
  'eng-lkg-rhyme-humpty': 0.4, // the girl at the left, the second horse at the right
  'eng-lkg-story-lion-mouse': 0.2, // all 13 steps, words and cards are whole through the lens
  'eng-lkg-story-thirsty-crow': 0.2, // the tip of his beak at the tap, his wings in the air
  'eng-nur-classroom-things': 0.6, // BLACKBOARD, SCHOOL BAG, CLASSROOM
  'eng-nur-rhyme-hickory': 0.4, // the boy at the left while the mouse runs up the clock
  'eng-nur-rhyme-jackjill': 0.4, // the two children in the hay at the left, the little tree at the right
  'eng-ukg-action-words': 0.6, // the two rows of ten words
  'eng-ukg-naming-words': 0.6, // the word card at the right, the four shelves at the left
  'evs-nur-my-family': 0.7, // whoever is named stands 0.9 m before the flat screen's eye
  'evs-nur-sunny-rainy': 1.2, // the word far to the left, the sun and the big cloud far to the right
  'evs-nur-trees': 1.0, // PLANT A TREE, SAVE TREES, the sun at the top right
  'evs-ukg-butterfly-life-cycle': 0.8, // CATERPILLAR, BUTTERFLY, LIFE CYCLE
  'evs-ukg-our-teeth': 0.4, // VEGETABLES
  'evs-ukg-sun-moon-earth': 1.2, // the Sun's face at the left
  'gk-lkg-desert-snow-animals': 0.6, // the mountain goat on its rock
  'gk-lkg-kitchen-things': 0.4, // the fridge at the right
  'gk-ukg-birds-nests': 0.5, // the wing and tail of the bird at the nest
  'gk-ukg-land-water-forms': 0.8, // MOUNTAIN, DESERT, ISLAND
  'hin-nur-kavita-hathi': 0.2, // the third card, the wide lines of the whole song
  'hin-nur-kavita-machhli': 0.6, // the first letter of each line
  'hin-ukg-anusvar-chandrabindu': 0.6, // the girl at the left
  'hin-ukg-vyanjan': 0.7, // the last wagon of each group
  'math-lkg-countdown-zero': 0.6, // the 0 at the end of the row
  'math-lkg-indian-coins': 0.6, // 5 RUPEES, THANK YOU
  'math-lkg-ordinal-numbers': 0.9, // FIRST and LAST over a row of five
  'math-lkg-top-middle-bottom': 0.9, // the third boat and AFTER
  'math-nur-count-match': 0.4,
  'math-nur-sort-colour': 0.6, // the basket at the left, ALL SORTED at the right
  'math-ukg-number-names': 0.6, // the girl at the left, the last balloon of the row
  'math-ukg-skip-counting': 0.9, // the big number at the right, up to 100
};

/** Metres further back for this lesson in a headset; zero when it is not listed. */
export function headsetBack(lessonId) {
  return HEADSET_BACK[lessonId] ?? 0;
}

/** Give the viewer the seat this lesson asks for (or the usual one, with no lesson). */
export function takeSeat(lessonId) {
  document.querySelector('[viewer-rig]')?.setAttribute('viewer-rig', 'back', lessonId ? headsetBack(lessonId) : 0);
}
