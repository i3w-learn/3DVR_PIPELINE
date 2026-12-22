/**
 * Where things go at the bandstand in the park (app/stages/musicpark.json),
 * and the colour each instrument's name is written in.
 *
 * Worked out in one place, for the reason the fruit market's plan is: the
 * land's file that lays a rug on a wooden platform and the tool that stands a
 * tabla on that rug (tools/build/instruments.js) must agree, and two sums
 * drift. Numbers only, so the browser and the tool can both read it.
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z.
 */

/**
 * Deeper than they look on a screen, as the fruit names are: the picture is
 * toned on its way out, and a mid colour comes out pale. Most instruments are
 * brown wood, and ten brown names would be one name; each takes a strong
 * colour of its own, near its own where it has one (brass for the trumpet,
 * the drum's orange).
 */
export const MUSIC_COLOURS = {
  hello: '#c2185b',
  tabla: '#a5521c',
  sitar: '#b3261e',
  harmonium: '#6a2c91',
  flute: '#1f8a70',
  guitar: '#d9820b',
  drum: '#e8590c',
  trumpet: '#b98a00',
  violin: '#8b3a1a',
  piano: '#1f5fa8',
};

/** The park has no board: the instrument being named stands on a rug on a low wooden platform, and its name hangs in the air over it. */
export function parkPlan() {
  return {
    /** The platform with its rug: where it stands and how high the rug's top is. Must match the platform and rug in the land's file. */
    stand: { x: 0, z: -4.3, top: 0.685 },
    /** The most room an instrument may take front to back. More than the rug is deep: it turns on the rug, so its long side swings over the edge anyway. */
    deep: 1.5,
    /** The instrument's name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 3.62, z: -4.7, most: 0.75, widest: 5.2 },
    /** Its Hindi name on a card, between the instrument and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.82, z: -4.7, height: 0.55 },
  };
}
