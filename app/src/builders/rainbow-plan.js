/**
 * The rainbow lesson's plan: where the rainbow stands over the rain meadow
 * (app/stages/rainmeadow.json), what its seven colours are, and where a name
 * hangs. Two files read it and must agree: the builder that draws the bands
 * (rainbow.js) and the tool that lays the lesson out (tools/build/rainbow.js).
 *
 * Plain numbers and words only: the tool runs in Node, with no scene.
 */

/**
 * The seven colours, from the top of the bow down, which is the order a real
 * rainbow has them: red outside, violet inside.
 *
 * `sky` is the band's colour in the sky. It is drawn as it is written, with no
 * light on it, so it can be as strong as a colour gets; and the three at the
 * blue end are pulled well apart (a sky blue, a deep ink blue, a purple) or a
 * child sees one wide blue band where the lesson counts three.
 *
 * `ink` is the colour of the solid letters of its name. Those stand in the
 * sun, which washes a colour out, so they are a shade deeper than the band.
 * `edge` is the colour of the letters' sides where the face alone would be
 * lost against a bright sky (yellow).
 */
export const RAINBOW = [
  { id: 'red', word: 'RED', hindi: 'लाल', sky: '#ff2a1c', ink: '#e3241b' },
  { id: 'orange', word: 'ORANGE', hindi: 'नारंगी', sky: '#ff8a12', ink: '#f07a0c' },
  { id: 'yellow', word: 'YELLOW', hindi: 'पीला', sky: '#ffe11a', ink: '#f5c400', edge: '#7a5200' },
  { id: 'green', word: 'GREEN', hindi: 'हरा', sky: '#27c24a', ink: '#1f9a3a' },
  { id: 'blue', word: 'BLUE', hindi: 'नीला', sky: '#1e9bf5', ink: '#1479e0' },
  { id: 'indigo', word: 'INDIGO', hindi: 'जामुनी', sky: '#3a36c9', ink: '#3730b8' },
  { id: 'violet', word: 'VIOLET', hindi: 'बैंगनी', sky: '#a23be0', ink: '#8e2fc8' },
];

/** The colours of the other names in the lesson. */
export const WEATHER_COLOURS = {
  rain: '#1c6fd0',
  sun: '#f5a300',
  sunEdge: '#8a4b00',
};

/**
 * The child sits at 0 0 0 and looks along -z, their eyes 1.25 m up.
 *
 * The bow is a half ring standing on the ground far off, in front of the far
 * hills: it fills the sky ahead, and its top is as high as a child sees
 * without tipping their head back. A name hangs in the clear sky inside the
 * arch, and its Hindi on a card under that. Both are kept narrow and low
 * enough to stay inside the arch, so no name ever lies across the rainbow it
 * is naming; and nothing but sky is behind the letters.
 */
export function meadowPlan() {
  return {
    /** The rainbow: where the middle of its foot line is, how far out its red edge is, and how wide one band is. */
    bow: { x: 0, y: 0, z: -58, radius: 44, band: 1.7 },
    /** A name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { x: 0, y: 2.15, z: -5.1, most: 0.64, widest: 4.2 },
    /** Its Hindi on a card under it: the height of the card's foot, and how tall the card is. */
    hindi: { x: 0, y: 1.45, z: -5.1, height: 0.5 },
    /**
     * The sun the child is shown when it comes out: up and to the left, clear
     * of the bow. (The light that throws the meadow's shadows comes from the
     * left too, so the shadows fall away from it, to the right, as they should.)
     */
    sun: { x: -43.1, y: 32.5, z: -51.4, radius: 3.3 },
    /** The rain cloud: a long bank across the top of the view, above the name. */
    cloud: { x: 0, y: 16, z: -30, width: 100, depth: 16, height: 8 },
    /** The rain: a box of air round the child and the meadow ahead of them. */
    rain: { x: 0, y: 0, z: -6, width: 34, depth: 30, height: 13 },
  };
}
