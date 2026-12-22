/**
 * Which things are drawn on purpose, and which only stand in for a real thing.
 *
 * Shared by docs/OBJECT-REPORT.md (tools/build/object-report.js) and
 * docs/OBJECT-INVENTORY.md (tools/build/inventory.js), so that the two pages
 * cannot disagree about what is still to do.
 */

/** The user's own scenes. They stay as they are, so their scenery is not "left to do". */
export const ORIGINAL_STAGES = ['farmyard', 'solar', 'school', 'classroom', 'hall', 'kitchen', 'office', 'chemlab', 'physicslab', 'playground'];

/** Builders whose whole job is to be simple. Not stand-ins for anything. */
export const SIMPLE_ON_PURPOSE = new Set([
  'glyph', 'counter', 'mat', 'shape', 'letter3d', 'bar', 'stroke', 'path', 'balance', 'tub', 'cloth',
  'sundisc', 'sun', 'planet', 'orrery', 'cloud', 'rainbow', 'waterbody', 'footprints', 'bodypart',
  'housepart', 'plantpart', 'sprout', 'building', 'flagpole', 'worship', 'rangoli', 'diya', 'gulal',
  'crescent', 'tank', 'goal', 'hoop',
  // The counting board's lit box, and the painter's things in colour land:
  // drawn so that their colour is exactly the colour named.
  'countlit', 'paintpot', 'paintsplash', 'paper', 'easelshelf',
  // The solid shape pieces in shape land: a circle is a circle, there is nothing to download.
  'shapepiece',
  // The weather of the rainbow lesson: a bow of light, a cloud bank, falling rain and the sun's glow are light and water, not things to download.
  'rainbowband', 'stormcloud', 'rainfall', 'sunglow', 'overcast',
  // The tens of the counting lessons: a rack over the counting board, a tray of ten, a number tile and a word card are a counting book's own drawings.
  'tensrack', 'tenstray', 'numbertile', 'wordcard',
  // Odd-and-even and more-or-less on the counting board: the boxes with no numbers in them and a column lit as a pair are the board's own drawings.
  'boxcover', 'pairlit',
  // A line (standing, sleeping, wavy …) hung on the board in shape land: a line is a line, there is nothing to download.
  'boldline',
  // Flags on a string for the months, and the arrow and ring that point at a part of a body or a house: signs, not things.
  'pennant', 'partarrow', 'partring',
  // The cut-open bank of the vegetable bed and the plants growing in it: the lesson is the inside of the soil, which no downloaded model shows.
  'soilcut', 'cropplant',
  // Steam over a hot cup, drips off wet washing and the water in a tub: water and air, not things to download.
  'steam', 'drips', 'watertop',
  // The cosy farm: its drawn sky and ground, and one model stood in many places (a field of corn is one corn plant, many times).
  'cosysky', 'cosyground', 'planted',
  // The one-colour page the body lesson stands on: a wall and a floor of plain yellow, nothing to download.
  'studio',
  // Sums on the counting board: the board itself as a lesson's own object, a block of boxes lit as a group, and the sum written beside them.
  'countboard', 'gridlit', 'gridsign', 'sumsign',
  // The clear tub of the sink-and-float lesson and the ring a thing makes on its water: glass and water, not things to download.
  'glasstub', 'ripple',
  // The land under the hot-air balloon: fields, a river and a road seen from high up are flat patches and ribbons of colour.
  'fieldsbelow', 'ribbonbelow',
  // A seed's root and shoot GROWING, and the soil in a flower pot: growth is movement, which no downloaded model shows.
  'rootgrow', 'shootgrow', 'soiltop',
  // A field of wheat behind the tractor in the states lesson: thousands of stalks, drawn as the crop rows of the farm are.
  'wheatfield',
  // Water going round, in the water cycle: light on a pond, vapour, a cloud and the drops of the ring are all the one water.
  'waterround',
  // What water does when a bird or a penguin is in it: the rings behind a duck, and thrown drops.
  'wake', 'splash',
  // Night at the bird lake, and the fireflies in it: light, not things.
  'nightfall', 'fireflies',
  // Day and night on the roof: the sky through a whole day, a kite's string, a quilt over a sleeper and the "Z z z" over them.
  'skytime', 'kiteline', 'quilt', 'sleepz',
  // Seeds thrown down for the pigeons: ninety grains in one batch.
  'grain',
  // The penguin's shore: broken ice is flat faces, snow underfoot and drifts are the ground itself.
  'icebergs', 'snowfloor', 'drifts', 'snowfall',
  // Air and light in the sea: bubbles, a dolphin's ring of them, and the gold line that draws a starfish's star.
  'bubbletrail', 'bubblering', 'starline',
  // Clouds that go past a balloon, and the dust at an animal's feet: air, not things.
  'cloudpast', 'dusttrail',
  // The dinosaur park's surprises: an egg that hatches, a puddle that shivers, sparks, feathers, bones laid bare and the rope rail. They are things that happen.
  'dinonest', 'tremor', 'lavashow', 'feathers', 'fossil', 'roperail',
  // The snake house: its hall, the glass, and the picture boards that say how to behave.
  'reptilehouse', 'reptileglass', 'reptileboards',
  // A Hindi name card that comes up as its word is said.
  'cuecard',
  // The boy of the body lesson: the real school boy, with the arrows and rings that are fixed to him.
  'bodychild',
  // The town crossing: the traffic light whose lamps change when the lesson says, the road paint, and the real vehicles and people it drives and walks.
  'roadlife',
  // The tree lane: the boy who walks it (the school's own real figure), the banyan's hanging roots, the peepal's platform and threads, the banana bunch, the sapling's heap of earth and its water.
  'treelife',
  'placeslife',
  'monumentlife',
  // The birds' nests path: the nest post, the sparrow's hole in the wall, the weavers' branch and hanging nests, the dead tree and the woodpecker's hole, the tailorbird's sewn leaves, the chicks.
  'nestlife',
  // The second three Hindi poems: the feast's shamiana, Uncle Monkey's clothes, the rasgullas and the steam of उई-उई, a child of the place; the potato family on their crate with the basket and brinjals; the mandi shed and its heaps of vegetables.
  'shamiana', 'bandarkapde', 'rasgullabowl', 'ouchpuffs', 'kavitakid', 'aloolife', 'mandished', 'sabziheap',
  // The little red hen's jobs, which change as the story is told: her plot (the grains going in, the water, the wheat growing and being cut), the turning chakki and its flour, the chulha and its roti, the plate and the rotis she shares, and spilt grains.
  'henplot', 'chakki', 'chulha', 'rotiplate', 'roti', 'grainscatter',
  // The means of communication lane: its phone booth, stool, cabinet, mat and computer, the telephone and what the people hold and use, and the screens.
  'commlife',
  // The measurement market row: the table, plank, counter and balance, the jug, cups and ruler, and the melon, feather and apples the people measure.
  'naaplife',
  // The air-around-us salt pans: the pans, bunds and salt heaps, and everything the wind moves (wind sock, kite, pinwheel, clothes, leaves, windmills, balloon, breath).
  'airlife',
  // The sounds-around-me verandah: the counter and stove, the shrine and its bell, the posts and clock, the table and phone, the front wall and its door, the tin-roofed shed and its rain, and the body each sound comes out of.
  'soundlife', 'soundsource',
  // The tooth clinic: its room, basin, chair and lamp, the big model of the teeth, the friendly tooth, and what the girl and the dentist hold.
  'teethlife',
  // The skip-counting chowk: the chappal seller's step display, and the children's handprints in paint on the wall.
  'tierstand', 'handprint',
  // The book fair of the sight words and "A and An" lessons: its stalls of books in piles and racks.
  'bookstall',
  // The clothes lesson: snow that settles white on the lane, and the schoolboy in the school's uniform (the school's own real figure).
  'snowsettle', 'clothesfolk',
  // The save-water courtyard: its walls, tap, kitchen platform and bins, and the water, the girl and her mother that move in it.
  'savewaterlife',
  'twinklestar', 'starnight', 'littleworld', 'cloudride',
  // The countdown lesson: the launch pad and its steel tower, and the fire and smoke of the launch, which follow the lesson's clock.
  'launchtower', 'rocketfire',
  // The count-and-match lesson: a saucer for each cup. The free tea sets are cups alone, and a dinner plate made small reads as a plate.
  'saucer',
]);

/** Why each stand-in is still a stand-in. One line, in plain words. */
export const WHY_STILL_BUILT = {
  person: 'No free, realistic, Indian figure with a skeleton exists for these roles. Needs AI-made or paid models — a decision for Manas.',
  peacock: 'Three candidates (Sketchfab, Tripo, Meshy) stand in the demo; waiting for Manas to pick one.',
  door: 'It opens and shuts in the lesson, which the code does. A downloaded door would not move.',
  gate: 'It opens and shuts in the lesson, which the code does. A downloaded gate would not move.',
  stall: 'The fruit and vegetables stand on its counter; a different stall would leave them in mid-air.',
  dholak: 'The only free model is a plain brown barrel, no better than the drawn one.',
  flower: 'Marigold only: no free realistic marigold under 100,000 faces.',
  campfire: 'Already a realistic fire: the builder places the `realbonfire` model and adds the flame.',
};
