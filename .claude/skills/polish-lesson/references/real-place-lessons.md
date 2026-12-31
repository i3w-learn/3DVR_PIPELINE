# The look that is accepted now: a real place, a small story, things to do

From the end of 2026 the owner judges by this, no longer by the plain page of section 1 of `SKILL.md`:
"it should be realistic", "perfect and interactive, and the environment should look good and excellent",
"look so good that the student gets attached and connects with it and is able to learn from it",
"create it like the games, story and moments". Jack and Jill and Humpty Dumpty are the bar; the pictures
`references/examples/place-*.jpg` show three later ones. Toys on an empty page were sent back.
What stays from section 1: the taught thing is big, every line is acted at its word, nothing confusing.

## 1. What a lesson has
1. ONE real place in one light that tells the hour. Three depths: something near that frames, the place of
   the act, a soft far distance. It lives quietly (leaves, dust, water, cloth). Nothing ends in the air, no
   edge of the set and no hole when the viewer leans 40 cm to either side.
2. One to three living players with a wish. They look at the child once in every step and wait for an answer.
3. One small story through all steps; each step leads into the next; no cut to a new page.
4. In EVERY step the thing the line is about answers a touch within 0.2 s, in two different ways (first and
   second touch). No rings or arrows show it, only a soft breath of light under the pointer. Who touches
   nothing misses nothing. A touch never stops the voice and never breaks Back, Next or Pause. After one
   touch only the SAME thing rests, for 0.35 s.
5. Four to six picture questions, always after the thing was taught: three cards in one straight row, one
   short word each. A wrong one goes pale kindly and the others wait; the right one answers by itself before
   the step ends. Every right answer leaves something lasting in the place.
6. The big English word with the small Hindi one under it, one place through the lesson, on calm light ground,
   letters at least 34 px at 1280 wide.
7. It is TRUE: shapes, colours, numbers, order, sizes to each other, seasons, where the sun stands.

## 2. How the work goes (about one and a half hours of machine time a lesson, several at once)
- One builder agent per lesson with its own worktree, two ports and a brief: show piece, place, players, every
  step in one or two sentences with the second-by-second word times, touch, cards, what the first hand-back shows.
- FIRST the hardest thing alone (the hero's head, fire, cloth, one place in six lights), judged at 1:1.
- Grey boxes for every step before anything is built: who stands where, so that nobody hides anybody.
- Plan the triangles for ALL steps first: at most 175,000 for two eyes and the shadow, 150 draw calls an eye.
- HAND-BACK 1: place, players, first half of the steps. Notes. HAND-BACK 2: all steps and the questions. Notes.
  HAND-BACK 3: finishing. Look at every picture at full size yourself; send numbered points, say what stays.
- Then join it into the branch, run every check again there, click every step, look through the lens, look in Safari.

## 3. Tests that found what pictures had not shown
Run from the worktree root; KIT as in section 6 of `SKILL.md`.
- `node "$KIT/scripts/clicks.mjs" <base> <id> <component> <outdir> 1,2,3 [lang]`: a real mouse on everything that
  can be touched, then a wrong and the right card. "NOTHING" right after the same thing was hit is the rest of 0.35 s.
- `node "$KIT/scripts/right.mjs" <base> <id> <component> <ONE step> 0.5 1.5`: does the right card count soon after a wrong one?
- `node "$KIT/scripts/bubbles.mjs" <base> <id> [hi,mr,or,en] [1280x720,1324x908]`: every speech bubble and every card in the flat
  view, in all languages; a negative number is what is CUT off. A line that is two rows in English can be one long row in Hindi.
- `node "$KIT/scripts/lenscards.mjs" <lens base> <out.jpg> <id> [lang] [eye height]`: every card round through the round
  lens of a headset, with the distance of each card's corners from the middle (1 = the rim). 0.92 or less is good.
  Cards that were whole on the screen were cut in the lens in four of the first fifteen lessons.
- COVER CHECK (write one for each lesson): in all four languages, 10 pictures a second, does anything lie over a face
  or a word? Try the check first on a bad case you make on purpose: one that found nothing had measured the wrong thing.
- JUMP CHECK: every step in 60ths of a second, also with a touch in the middle: no limb moves more than about 5 cm in one.
- WEIGHT AS WORN: twelve moments a step, two eyes and the shadow. A few samples were 8,000 triangles too low.
- START: the first movement within 1.6 s after opening, no task over 0.3 s after step 1 begins (`app/src/builders/get-ready.js`).
- Scripted mouse: move, rest 0.15 s, then click.

## 4. What was sent back, by subject
**Words.** A word that names a signal or a colour has that colour (STOP red, GO green). Two words side by side need a clear gap. No
bird or butterfly ever flies across one. Labels on cards: one short word a child of four knows.
**Faces.** Half-shut lids read as sly or drunk, slanting brows as cross. Glad = lids closed to upward arcs in the
colour of the skin or fur, cheeks up. Closed lids are never pale bald eggs. Warm iris, large pupil, one big and one small
light. No teeth at rest. While a question stands no face gives a wrong hint. A half face beside a hero's cheek: whole or none.
**Animals.** They stand like animals: three-quarter side view, weight on bent legs; to speak they turn the HEAD. Upright on
two straight legs is a man in a costume. True build of the kind (Indian cow with hump and dewlap, sheep with short neck and
legs, star tortoise, hooded crow). Never their behind to the child, also not as a clue. Two together: never one head coming
out of the other's back. A sleeper is whole, the right way up, mouth closed, keeps its sign (long ears, mane, comb).
A beak or snout straight at the child is a white blob: turn it 25 to 35 degrees. No jokes about being naked.
**Size.** A chick, a cat, a glass or a coin gets the same half to two thirds of the height as a cow gets: the view comes nearer for
it. Whoever was taught before rests far behind and is never larger than the one who is taught now. Kittens and puppies: big round
open eyes low in a round head, tiny mouth right under the nose; long mouth lines and narrow rimmed eyes read as cross.
**Fur, feathers, hair.** Many, small, soft tips, overlapping, colour running over them. Sent back: scales, tiles, ribs, roofs of
leaves, hard cap edges, dark triangles, dark folds at shoulder and haunch (they read as wounds). The player at the side
gets the same coat as the hero.
**Hands and holding.** Fingers that close round the thing. Whoever carries somebody: the arm, paw or trunk is seen whole
from the body to its end and touches without a gap.
**Lines.** Single thin dark lines on skin, wall, clay or ground read as CRACKS. None anywhere.
**The place.** Pale fog and one flat colour were sent back; so was a hard green wood with sharp leaves. Sharp and full of colour
only where the players stand; behind them soft, less yellow, clearly darker or paler. No repeated stamp of trees, no
gap under them. Fields and ponds lie IN the ground with rounded banks. Corn and grass are single plants with gaps at
the rim. The largest thing in front is what the step is about, no empty boulder. Fruit hangs on stalks.
**Evening and night** glow: lamps light faces from the front, blue only in the depth, never brown or black.
**Water** is clear: the ground and the pebbles show through it, wet and a little deeper in colour; a bright thin rim; sky and
faces mirrored on top. Not milk, not marble, not a blue plate. A mirror image is read as what it mirrors, and only while
somebody bends over it. Puddles mirror too.
A splash is a round crown with round drops on arcs, never pointed shards.
**The ground** is a third of the picture and more than half of the lens: never one flat colour. Light and dark patches, grass at the feet of
trees, leaves that lie flat, a mat, long shadows; bushes and haze hide the seam with the backdrop. The hero never has the colour of the ground.
**Fire.** No flame within 60 cm of a foot, a sleeve or a hem: children copy what they see.
**Edges of words** are thin; a thick one closes the holes of the letters.
**Skin** keeps its warm brown at noon too. **People** fill at least 40 % of the height above the caption bar, also when the hero is a landscape.
**Sun and moon** rise and set in free sky, never behind a head: a bright heart, a soft halo, no hard edge.
**Eyes that look aside:** the head follows early; much white is uncanny. **A light that shows a thing** lies on the line from the child's eye
to it, else it stands beside it.
**Animal eyes:** large is sweet, huge is an insect; the iris is seen all round the pupil, the eye lies in the head between soft lids. Mouths are
a short soft fold, no drawn line. Loose white dots in the air read as a fault.
**Nobody walks through anybody.** Test pairs of bodies as capsules along the bones, every 0.1 s, in all languages and after touches; look at stills of
every meeting and parting (a calf once walked through its mother and three rounds of pictures missed it).
**Small things that were sent back last:** the answer to a question hidden behind the cards; a string across a face (reads as a crack); a plain cloth like
a sack; a splash behind a rock; a lit eye that turns yellow; a burnt-out white sky; a toy that grows out of a hand; lids half shut longer than a blink.
**The word is true all the time.** While HOLD HANDS stands there, hands are held, also during the question and after the right card. Road and
footpath differ at a glance (stripes on dark, 3 to 1). A street goes on at both ends.
The light too: EVENING never stands under a noon sky; the change begins in the last seconds of the step before, and a teacher who jumps to the
step sees it right as well. A board that names a time, number or colour goes away while it changes. Try Back as well as Next.
**Nothing on a word.** One star on the first letter of a Hindi word made it another word. Keep the word's place free of stars, sparks, drops and leaves,
with a soft edge. Nobody (bird, hand, child) stands on what the lesson points to.
**Dressing.** Clothes in the hand are the same whole thing as clothes on the body; a head goes through the neck opening, never a face through cloth.
Look every 0.1 s. The sides of the picture are as clear as the middle.
**Black specks.** Never take `sqrt()` or `pow()` of a colour made of vertex colours without `max(colour, vec3(0.0))` round it: at the rim of
a triangle it can be a little below nothing, and the dot comes out black. A corner whose normal has no length does the same.
**Shine** is one broad soft sheen on the sun's side; no white dashes.
**Acting.** The doer, the wind-up, the contact on the word, the effect, the reaction: all seen. What the story finds
later is not in the picture before. The first half second is already a good picture. The happiest moment shows the face.
Players never sit in a heap. A race or walk is seen from the side.
**Edges.** At 1280x720 a long caption takes two rows (bar from y = 545): feet stand clear there and at 1324x908. No ear or hand
is cut by the top edge. At the side: a whole animal or none.
**In a headset.** The hero is within 20 degrees of straight ahead and at least 40 % of the lens height in EVERY step; when he
walks to a far bank the set glides after him slowly. Things come nearer, the view does not, and it never moves up or down; less than half a metre a step, nothing
nearer than 1 m. Cards low, near and tipped to the eyes. Wide lines of a song a quarter smaller and nearer the middle.
If much is cut, move the seat 0.2 to 0.4 m back for this lesson in `app/src/core/headset-seat.js` (your own line only).

## 5. Good code to read
Children: `phulwari*.js`, `panghat*.js`. Touch and cards: `jalrani-touch.js`, `jalrani-khel.js`, `phulwari-khel.js`. Furry
animals: `pagdandi*.js`, `vanraj*.js`. An elephant that carries: `gajraj*.js`. Water: `jalrani*.js`, `sawan*.js`. Night, lamps:
`angna*.js`. Meadow and far trees: `phulwari*.js` with `tools/build/phulwari-pictures.js`. Songs: `tools/lib/song.js`,
`tools/lib/hindi-rhyme.js`. Copy what helps into files of your own; do not change theirs.

A street with traffic that obeys a light, wet road, crossing: `sadak*.js`. A clock that is always right, a whole day of light:
`samay*.js`, `jheel*.js`. Clothes that are put on: `amrai-kapde.js`.

## 6. What else was sent back
- A single small bright thing before a calm sky or wall (one falling drop, petal, spark) looks like a dirty white speck
  on the picture. Show it only where it belongs and reads: a drop from a tree only in the last metre above the puddle.
- The licence note of a picture is found by the part of its file name BEFORE THE FIRST UNDERSCORE: `sadak_cards.webp`
  needs `raw/textures/sadak.meta.json`. A note under another name counts as "not recorded". Run `library.js`, then
  `credits.js`, and read the last line.
- The named one is the biggest. A child who shows somebody ("this is my mother") stands beside or behind that person,
  never nearer to us and before them.
- The tool of the line is seen whole: at "grind" the mill, at "bake" the mouth of the oven, not the back of the one who
  works at it.
- Eyes shut from laughing only for moments (under 0.6 s); otherwise a face shows no feeling and does not lead the child's
  eye to the thing.
- Long walks with a headset on: the viewer stands still and the place changes once or twice in a dark blink of about
  0.45 s, only at full darkness, never on the key word (`sadak-lane.js`). A glide of several metres makes children sick.
- A check that ends after a few seconds has not passed, it has crashed: read its log. A tool that finds nothing to click
  says nothing about the lesson.

## What later rounds were sent back for

- A single small bright thing before a calm sky or wall (one falling drop, petal, spark) looks like a dirty white speck
  on the picture. Show it only where it belongs and reads: a drop from a tree only in the last metre above the puddle.
- The licence note of a picture is found by the part of its file name BEFORE THE FIRST UNDERSCORE: `sadak_cards.webp`
  needs `raw/textures/sadak.meta.json`. A note under another name counts as "not recorded". Run `library.js`, then
  `credits.js`, and read the last line.
- The named one is the biggest. A child who shows somebody ("this is my mother") stands beside or behind that person,
  never nearer to us and before them.
- The tool of the line is seen whole: at "grind" the mill, at "bake" the mouth of the oven, not the back of the one who
  works at it.
- Eyes shut from laughing only for moments (under 0.6 s); otherwise a face shows no feeling and does not lead the child's
  eye to the thing.
- Long walks with a headset on: the viewer stands still and the place changes once or twice in a dark blink of about
  0.45 s, only at full darkness, never on the key word (`sadak-lane.js`). A glide of several metres makes children sick.
- A check that ends after a few seconds has not passed, it has crashed: read its log. A tool that finds nothing to click
  says nothing about the lesson.
- Four steps with the same picture and only another word: every step has its own nearer view of what it names. The named thing (cap, washing) at least 60 % of the free height.
- White boards with words look like stickers. Use the solid letters with a cream edge, squarely to the child.
- Sun on pale walls, ground and white cloth burns out: nothing above 240 except the sun itself and cloud tops.
- Resting faces that look worried (pressed lips, brows drawn, eyes wide). Rest = corners of the mouth up, brows relaxed.
- A small child stands at a burning stove, a hot pan or a sharp thing. Keep at least 45 cm between, in every step.
- A mirror in water is darker than the thing and trembles; bright copies look painted on. Rings are light and shade, not white lines.
- Animals taken from a toy library (frog with angry brows) beside real ones: every named animal real at 1:1.
- Sleeves, elbows and skirt hems tear or smear when an arm is lifted or a child sits: look at each pose at 1:1.
- Bare walls and bare fields as soon as one looks to the side. A person's shadow on a pale door looks like another person.
- What is taught (row, piece, thing) comes first in size: 130 px high at least when several stand in a row, half of the free height when alone. No empty stone, wall or floor in half of the picture.
- Everything cream: the place needs one deep calm colour behind the taught things; the word and the thing are the brightest.
- A dangerous thing is never held up in the air; at its word it lies still, big, nobody's hand on it.
- Somebody important hidden behind the thing (mother behind the washing, only legs seen).
- Views out of a window: no flat green blobs or drawn houses. When one turns round there is the rest of the room.
- Lights in the eyes sit up beside the pupil, not at the lower lid. Irises brown, not black.
- A hard yellow ring as a place marker looks like a sign: soft round glow on the ground.
- Collars, necklines, hems with torn edges or a crooked thin line ("crack").
- A spinning or falling thing touches the ground with its lowest point (2 mm), the shadow under that point.
- COUNTING: the new piece never covers the earlier ones. At the word "three" three pieces are seen, all of them, each nearly whole. The new one grows above the row or comes from the free side.
- A seated woman in a sari: knees and feet are seen, cloth breaks over the knees. No smooth sack ("tail").
- The one who is named (small brother, baby) is never the lowest and smallest in the picture under an empty wall: own nearer, lower view on the flat screen.
- Pictures a build tool needs live in `raw/textures/<name>/`, never only in a scratch folder.
- RESTING HANDS never hang limp in the air before the belly ("paws"): on the thighs, on the friend, on the table, or holding something.
- The thing an action word is about ("round and round", "up, up") is in FRONT and big at exactly these words in every language, not on the far side of its lap.
- A flat plain square or stick (hanging spatula, tag) beside a head looks like a dirty speck: real form or away.
- LAST STEP that names all things: each one is seen, at least 70 px, and answers at its name. Not a row of 20 px things on the far counter.
- No big thing cut off in a front corner of the picture. No smear of green behind an open door.
- A head bent over its work: turn it 15 degrees toward us so the smile is seen, not only lids.
- The home-page picture `app/assets/lands/<card id>.jpg` (800 x 496) is taken anew from the finished lesson: no caption bar, no bubble.
- Water on a floor is never a framed mirror: no solid rim, irregular outline, tiles seen through it, the mirror soft and stretched downwards, wet darker floor beside it; no flat cut shapes as mirror picture.
- A light picture in `app/assets/hdri/<name>.jpg` needs its own note `raw/hdri/<name>.meta.json`, or it counts as unlicensed.
- Pictures your tools read from `raw/textures/<name>/` are ignored by git: name the folder in your report.
