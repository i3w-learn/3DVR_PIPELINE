/**
 * Which soft music goes round under which lesson (app/assets/music, made by tools/build/background-music.js).
 *
 * The lesson player has always known `music: { src, volume }`: on a loop, under the voice, `volume` being its share of the
 * teacher's volume. The rhymes have songs of their own and "Sounds around me" must be heard alone: they are not here.
 */
const VOLUME = 0.35;
const TUNES = {
  night: ['evs-nur-day-night', 'evs-ukg-sun-moon-earth'],
  story: ['eng-lkg-story-thirsty-crow', 'eng-lkg-story-hare-tortoise', 'eng-lkg-story-lion-mouse', 'eng-lkg-story-red-hen', 'eng-lkg-story-greedy-dog', 'eng-nur-feelings', 'evs-nur-my-family', 'evs-lkg-animal-babies', 'evs-nur-trees', 'evs-lkg-save-water', 'evs-ukg-butterfly-life-cycle', 'evs-lkg-my-home', 'gk-ukg-birds-nests', 'gk-ukg-monuments', 'gk-ukg-land-water-forms', 'hin-ukg-teen-akshar', 'hin-ukg-vyanjan', 'hin-ukg-anusvar-chandrabindu', 'eng-ukg-this-that', 'eng-ukg-simple-sentences'],
  play: ['hin-lkg-ginti-1-20', 'math-ukg-time-oclock', 'math-nur-patterns', 'math-lkg-indian-coins', 'math-lkg-countdown-zero', 'math-nur-count-match', 'math-lkg-top-middle-bottom', 'math-lkg-ordinal-numbers', 'math-lkg-take-away-frogs', 'math-nur-sort-colour', 'math-ukg-number-names', 'math-ukg-skip-counting', 'math-ukg-tens-ones', 'math-ukg-3d-shapes', 'math-ukg-measurement', 'evs-nur-my-toys', 'gk-lkg-who-am-i', 'eng-ukg-action-words', 'eng-ukg-rhyming-words', 'eng-ukg-blends'],
  morning: ['eng-nur-magic-words', 'evs-lkg-five-senses', 'evs-lkg-road-safety', 'evs-nur-clothes', 'gk-lkg-kitchen-things', 'evs-nur-sunny-rainy', 'evs-lkg-home-safety', 'gk-lkg-desert-snow-animals', 'gk-lkg-things-that-fly', 'gk-lkg-pets-care', 'gk-lkg-places-around-us', 'evs-ukg-types-of-houses', 'gk-ukg-means-of-communication', 'eng-ukg-naming-words', 'eng-ukg-describing-words', 'evs-ukg-air-around-us', 'evs-ukg-our-teeth', 'eng-ukg-sight-words', 'eng-ukg-a-an', 'eng-lkg-picture-talk-park', 'eng-nur-classroom-things'],
};
/** The `music` of a lesson's file. */
export function musicOf(id) {
  const tune = Object.keys(TUNES).find((t) => TUNES[t].includes(id)); if (!tune) throw new Error(`no music is chosen for ${id}`);
  return { src: `${tune}.mp3`, volume: VOLUME };
}
export const WITH_MUSIC = Object.values(TUNES).flat();
