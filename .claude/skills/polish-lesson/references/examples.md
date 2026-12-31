# Example pictures

Each picture in `examples/` is the "now" sheet of a finished lesson: every step, at two or three
moments, in the flat teacher view. Open them and look before you build. The builder files named
here are the best code to copy figures and motions from (copy into your own file; never edit them).

Until the polish branches are merged, a lesson's files may not be in the checkout yet. They are then
in the owner's backup folder as `.work/unmerged-lessons-backup/<archive>.tgz` (unpack one over a
worktree made from `origin/main` to get that lesson).
To read one file without unpacking: `tar -xzOf .work/unmerged-lessons-backup/<archive>.tgz
app/src/builders/<file>.js` (run from the main checkout; the figure code named below is found this way).

| Picture | Lesson | Why it is a good example | Code to learn from | Archive |
|---|---|---|---|---|
| `five-little-frogs.jpg` | `math-lkg-take-away-frogs` | The critic's best (8, 9): a counting rhyme as a play; frogs jump into the pond as each is taken away | the lesson's builder under `tools/build/` | `frogs` |
| `aloo-kachaloo-rhyme.jpg` | `hin-nur-kavita-aloo` | A Hindi rhyme as a little play with kind vegetable faces; whole lines written above, key word in colour | `app/src/builders/aloonatak.js`, `tools/build/kavitaaloo.js` | `aloo` |
| `greedy-dog-story.jpg` | `eng-lkg-story-greedy-dog` | A story on one side-on set; a built dog whose ears, tail and mouth show feeling; the reflection really copies him | `app/src/builders/greedydog.js`, `tools/build/storydog.js` | `dog` |
| `thirsty-crow-story.jpg` | `eng-lkg-story-thirsty-crow` | A story where the water is seen to rise pebble by pebble | `app/src/builders/storycrow.js`, `tools/build/storycrow.js` | `crow` |
| `kitchen-things.jpg` | `gk-lkg-kitchen-things` | "Name the things" turned into a play: mother and child act every line | `app/src/builders/kitchenshow.js`, `tools/build/kitchenthings.js` | `kitchen` |
| `animals-and-young.jpg` | `evs-lkg-animal-babies` | One big thing on a soft lawn before one pale round; the name close above; baby runs to mother | `app/src/builders/younglife.js`, `tools/build/youngones.js` | `young` |
| `healthy-food-game.jpg` | `evs-lkg-healthy-food` | A touch game with no ticks: the right food glows and flies to the thali, the wrong one goes pale | `app/src/builders/foodlife.js`, `tools/build/healthyfood.js` | `healthy` |
| `national-symbols.jpg` | `evs-ukg-national-symbols` | A plain page with an arch and one stand, like a small museum; an exact flag | `app/src/builders/prateek.js`, `tools/build/symbols.js` | `symbols` |
| `hindi-two-letter-words.jpg` | `hin-ukg-do-akshar` | Two big letters slide together and join by their own top lines; then the picture acts | `app/src/builders/aksharmel.js`, `tools/build/doakshar.js` | `doakshar` |
| `transport.jpg` | `eng-lkg-transport-types` | Bright toy vehicles on a plain page, each moving as it should | `app/src/builders/transportworlds.js`, `tools/build/transport.js` | `transport` |
| `flowers.jpg` | `evs-ukg-flowers` | After a "bigger and closer" pass: each flower over half the picture, each doing what its line says | `app/src/builders/flowerbed.js`, `tools/build/flowers.js` | `phool` |
| `festivals.jpg` | `evs-nur-festivals` | Two built smiling children: the figure style to use for people | `app/src/builders/utsavnatak.js`, `tools/build/festivals.js` | `festival` |
| `twinkle-rhyme.jpg` | `eng-nur-rhyme-twinkle` | Made by another model from this kit alone: a plain night page, one big smiling star, a child on a cloud, the sung lines written big in two rows | `app/src/builders/taranatak.js`, `tools/build/rhymetwinkle.js` | `twinkle` |
| `shapes-around-us.jpg` | `eng-nur-shapes` | The shape's own outline flies over and lands exactly on the real thing, so "the clock is a circle" is seen; one word style | `app/src/builders/shapematch.js`, `tools/build/shapes.js` | `shapes` |
| `day-and-night.jpg` | `evs-nur-day-night` | The page itself is the sky and changes from morning to night over one small hill that stays | `app/src/builders/dinraat.js`, `tools/build/daynight.js` | `daynight` |
| `rainbow-colours.jpg` | `evs-nur-rainbow` | Weather as the page colour; for each colour only its band stays bright and one thing of that colour pops up | `app/src/builders/rainbowplay.js`, `tools/build/rainbow.js` | `rainbow` |
| `sight-words.jpg` | `eng-ukg-sight-words` | A written sentence acted under it; the taught word comes to the front huge, then joins a word wall | `app/src/builders/sightplay.js`, `tools/build/sightwords.js` | `sight` |
| `family-second-pass.jpg` | `evs-nur-my-family` | The rejected family lesson after its second pass: eight built smiling people, each with one action, a framed family photo | `app/src/builders/parivarlife.js`, `app/src/builders/parivar-folk.js`, `tools/build/myfamily.js` | `parivar` |
| `hindi-matras.jpg` | `hin-ukg-matra` | Teaching Hindi letters: one big solid letter, the sign in a second colour flies to its true place, then the whole word with its picture acting. Two-colour Hindi made from the font's own outlines, placed as the browser places the whole string | `app/src/builders/matraplay.js`, `tools/build/matra.js` | `matra` |
| `communication-story.jpg` | `gk-ukg-means-of-communication` | A list of things turned into ONE story (a girl sends her drawing to her grandmother far away), each thing big and used by people | `app/src/builders/sandeshnatak.js`, `sandesh-folk.js`, `sandesh-things.js` | `communication` |
| `musical-instruments.jpg` | `hin-nur-vadya-yantra` | One child plays every instrument: hand-built things whose moving parts move, hands that reach their target | `app/src/builders/vadyanatak.js`, `vadya-yantra.js`, `vadya-baal.js` | `instruments` |
| `feelings-faces.jpg` | `eng-nur-feelings` | The taught thing is a FACE: one big girl (over half the picture) whose drawn face moves between six feelings, each with its reason beside her, and the page takes the feeling's colour | `app/src/builders/manbhav.js`, `tools/build/feelings.js` | `feelings` |
| `wild-animals.jpg` | `eng-nur-wild-animals` | "This is a …" done right: ten hand-built soft toy animals in one style, each about half the picture, each acting its one fact (roar, stripes light up, very big beside a small child, eats from the tree top) | `app/src/builders/wildplay.js`, `wildplay-animals.js`, `wildplay-pose.js` | `wild` |
| `opposites-pairs.jpg` | `math-lkg-opposites` | A pair is the SAME thing twice, side by side (big elephant / small elephant, full glass / the same glass empty), the first alone with its word, then its opposite arrives; one child acts each word | `app/src/builders/ultakhel.js`, `ultakhel-kit.js` | `opposites` |
| `sunny-rainy.jpg` | `evs-nur-sunny-rainy` | The page itself is the weather: one child on one small hill through 12 steps, each step starting from the pose the last ended in (cap stays on, umbrella stays down, puddle stays) | `app/src/builders/dhoopbaarish.js` | `sunnyrainy` |
| `magic-words.jpg` | `eng-nur-magic-words` | Good manners as seven tiny stories with one girl: each word has a second person and a reason (bump, blocks fall, sorry, she picks them up) | `app/src/builders/jadushabd.js`, `jadu-folk.js` | `magic` |
| `rhyme-baabaa.jpg` | `eng-nur-rhyme-baabaa` | A rhyme acted line by line: each line stands whole above with its key word coloured and the Hindi under it; each person arrives only when named; the last step says the whole rhyme again with every act at its word | `app/src/builders/baabaaplay.js`, `baabaaset.js`, `baabaafolk.js` | `baabaa` |
| `story-hare-tortoise.jpg` | `eng-lkg-story-hare-tortoise` | A race seen from the SIDE across the whole picture (start x≈300, finish x≈990): who is ahead is always plain; the sleeper lies on a bank ABOVE the track so the walker passes below with clear space; watchers stand past the finish | `app/src/builders/hareplay.js` | `hare` |
| `states-journey.jpg` | `evs-ukg-states-india` | A list of places made into a journey: one child, one toy train, a new page colour and ONE big picture of the spoken fact for each place (no map, no flag); a number shown as that many tiles | `app/src/builders/rajyayatra.js`, `rajyayatra-animals.js` | `states` |
| `picture-talk-park.jpg` | `eng-lkg-picture-talk-park` | A busy scene made plain: the whole place is ONE small toy model; at the question a light searches it, at the answer the found thing comes big to the front with its name and is acted, then goes home | `app/src/builders/parkpicture.js`, `parkpicture-things.js` | `parktalk` |
| `story-red-hen.jpg` | `eng-lkg-story-red-hen` | A story with a repeated line: the three who say "Not I" always sit in one tight group beside the hen, each lifts and glows at its own "Not I"; her work place is on her other side; four animals as one mesh each keep it light (106,000 triangles, 55 calls at most) | `app/src/builders/redhenplay.js`, `redhen-cast.js` | `redhen` |

## Before and after

- `before-after-animals-and-young.jpg`: left, a realistic field with a thin stern cat on a hay bale;
  right, a plain page with a round friendly cat. The left was marked 5 out of 10.
- `before-after-kitchen-things.jpg`: left, a real-looking kitchen where the stove is tiny and nothing
  happens; right, the same line acted big.

## A rejected first pass

`REJECTED-family-first-pass.jpg` was NOT shown to the owner. The story is right (each family member
comes out of the door and is named) but the people are small (a quarter of the picture height), they
are stiff photo-scanned models with serious faces in mixed clothes, and the top third of every
picture is empty. It was sent back with: build the family as smiling figures in one style, bring the
named person forward to half the picture height, give each one an action, and line up the family
photo in two clear rows.

## From the review-and-fix round (section 10 of SKILL.md)

Each picture is "before" on the left and "after" on the right. The left sides had all been built in
the new look and still failed an independent review; the right sides passed a second look.

- `fixround-seasons.jpg`: a scenery field with a small photo-scanned boy became one plain page whose
  colour is the season, with one big smiling built boy; only the weather changes.
- `fixround-whoami.jpg`: six stern photo-scanned adults (one masked) became smiling toy helpers in
  one style. (After this picture the police officer was given khaki and the postman light blue: in
  olive green the officer read as a soldier, and the two could be mixed up.)
- `fixround-habitats.jpg`: a photo field with mixed styles became a plain page with big toy animals,
  each going into its own home.
- `fixround-countdown.jpg`: a busy launch site became a plain page with big numbers; the owner's
  arrow lies along the number line (the one lesson where an arrow is allowed).
- `fixround-birds.jpg`: grey photo-scanned birds became ten toy birds in one style; the sparrow is
  the little one beside the crow, as its line says.
- `fixround-sparrow-not-owl.jpg`: a built "sparrow" that every eye read as an owl (eye discs,
  speckled breast, upright body), and the same bird given a sparrow's telling marks.

## The second look: a real place (see `real-place-lessons.md`)

- `place-hare.jpg` (The Hare and the Tortoise): the race from the side, a quiet hazy wood behind, one word place,
  a sleeper who is sweet and whole.
- `place-hathi.jpg` (Hathi Raja): a festive lane, one big living hero, two children who act with him.
- `place-lion.jpg` (The Lion and the Mouse): fur and mane, a small hero kept readable beside a very big one.
