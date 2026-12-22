# Object report — what is realistic, what is still drawn, and why

_Generated 2026-12-22 by `npm run content:objects` from `app/lessons/`, `app/stages/`, `app/assets/library.json` and the sidecars in `raw/`. Do not edit by hand._

## The short version

|  | Count |
|---|---|
| Models that lessons show | **439** |
| — realistic | **419** |
| — still drawn | **20** |
| Scenery models in the lands | 242 |
| — realistic | 203 |
| — still drawn, in lands that may be changed | 37 |
| Things built by code that stand in for a real thing | 53 |
| Things built by code that are meant to be simple | 89 |

## 1. Still to do

### Lesson models still drawn

| Model | Shown as | Source | Lessons |
|---|---|---|---|
| `cow` |  | Poly Pizza — "Cow" by Quaternius | eng-ukg-naming-words |
| `fish` |  | Kenney — Food Kit 2.0 | eng-nur-rhyme-rowboat |
| `mouse` |  | Poly Pizza — "Mouse" by Poly by Google | eng-nur-rhyme-hickory |
| `realcauliflower7` |  | Made for this project — tools/build/cauliflower.py | eng-nur-vegetables |
| `realcoin1` |  | Made for this project — tools/build/rupees.js | math-lkg-indian-coins |
| `realcoin10` |  | Made for this project — tools/build/rupees.js | math-lkg-indian-coins |
| `realcoin2` |  | Made for this project — tools/build/rupees.js | math-lkg-indian-coins |
| `realcoin5` |  | Made for this project — tools/build/rupees.js | math-lkg-indian-coins |
| `realgarland` |  | Made for this project — tools/build/garland.py | math-nur-patterns |
| `realgenda` |  | Made for this project — tools/build/marigold.py | evs-ukg-flowers, math-nur-patterns |
| `realimli` | Tamarind | Made for this project — tools/build/imli.py | hin-ukg-swar |
| `realnote10` |  | Made for this project — tools/build/rupees.js | math-lkg-indian-coins, math-ukg-skip-counting |
| `realnote100` |  | Made for this project — tools/build/rupees.js | math-lkg-indian-coins |
| `realnote20` |  | Made for this project — tools/build/rupees.js | math-lkg-indian-coins |
| `realnote50` |  | Made for this project — tools/build/rupees.js | math-lkg-indian-coins |
| `realnotestand` |  | Made for this project — tools/build/kiranashop.js | math-lkg-indian-coins |
| `realrangoli` |  | Made for this project — tools/build/rangoli.py | evs-nur-festivals, evs-ukg-india-culture |
| `realtree` |  | Poly Haven — Island Tree 01 (photoscan) | evs-ukg-types-of-houses |
| `realyardwall` |  | Made for this project — tools/build/yardwall.py | math-lkg-open-close, math-nur-count-match |
| `schoolbag` |  | Poly Pizza — "Backpack" by Quaternius | eng-ukg-naming-words, eng-ukg-sight-words |

### Scenery still drawn

| Model | Lands |
|---|---|
| `frog` | water |
| `kitbridgeround` | kitforest |
| `kitbush` | kitforest |
| `kitbushlarge` | kitforest |
| `kitcampfire` | kitforest |
| `kitfat` | kitforest |
| `kitflowerpurple` | kitforest |
| `kitflowerred` | kitforest |
| `kitfloweryellow` | kitforest |
| `kitgrass` | kitforest |
| `kitlily` | kitforest |
| `kitlog` | kitforest |
| `kitmushroom` | kitforest |
| `kitoak` | kitforest |
| `kitpath` | kitforest |
| `kitpine` | kitforest |
| `kitriver` | kitforest |
| `kitriverend` | kitforest |
| `kitrock` | kitforest |
| `kitrockc` | kitforest |
| `kitrocklarge` | kitforest |
| `kitrocktall` | kitforest |
| `kitrocktalla` | kitforest |
| `kitrocktalle` | kitforest |
| `kitsign` | kitforest |
| `kitstump` | kitforest |
| `kittent` | kitforest |
| `kittree` | kitforest |
| `realgarland` | dawatshamiana, festivalyard |
| `realgenda` | phoolghati |
| `realkiranashop` | haat, hathigali, kiranalane, naapbazaar, societyyard |
| `realmudwall` | aangan, chandniangan, chattanpath, dhoopyard, gaonchhat, gaonmaidan, gharyatra, khalihan, naalapul, relpokhar, retiligaon, treelane |
| `realrangoli` | aangan, hathigali, naalapul |
| `realyardwall` | busadda, chidiyaghar, festivalyard, hathigali, mohallagali, naapbazaar, paudhnursery, petyard, railplatform, rooftop, senseyard, skyroof, societyyard, stationroad, townsquare |
| `schoolbag` | gaonshala |
| `truck` | chaidhaba, kayalkinara |
| `wateringcan` | paudhnursery |

### Built by code, standing in for a real thing

| What | Kinds | Lessons | Why it is still built by code |
|---|---|---|---|
| `acting` |  | eng-lkg-story-hare-tortoise | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `anganwadi` |  | evs-nur-school-visit | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `balloonstrings` |  | eng-nur-colors, eng-nur-colors-check | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `blockstack` |  | math-nur-patterns | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `boatman` |  | evs-ukg-river-crossing | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `bonesplash` |  | eng-lkg-story-greedy-dog | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `campfire` |  | evs-ukg-seasons, evs-ukg-snow-camp, evs-ukg-types-of-houses | Already a realistic fire: the builder places the `realbonfire` model and adds the flame. |
| `cardlamp` |  | eng-nur-rhyme-hickory, eng-nur-rhyme-rowboat, hin-nur-kavita-aloo, hin-nur-kavita-chanda, hin-nur-kavita-machhli | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `chandalife` |  | hin-nur-kavita-chanda | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `clocktower` |  | math-ukg-time-oclock | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `confetti` |  | eng-lkg-story-hare-tortoise | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `crowpot` |  | eng-lkg-story-thirsty-crow | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `dogact` |  | eng-lkg-story-greedy-dog | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `dunes` |  | evs-ukg-types-of-houses, gk-ukg-monuments | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `dustpuffs` |  | eng-lkg-story-hare-tortoise | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `earthmoon` |  | evs-ukg-sun-moon-earth | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `feelingface` |  | eng-nur-feelings | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `finishtape` |  | eng-lkg-story-hare-tortoise | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `grandclock` |  | eng-nur-rhyme-hickory | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `hathilife` |  | hin-nur-kavita-hathi | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `humpty` |  | eng-lkg-rhyme-humpty | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `icestick` |  | math-ukg-tens-ones | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `inmouth` |  | eng-lkg-story-greedy-dog | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `inwater` |  | eng-lkg-story-greedy-dog | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `jhool` |  | hin-nur-kavita-hathi | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `kavitahand` |  | hin-nur-kavita-machhli | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `kingsmen` |  | eng-lkg-rhyme-humpty | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `kiteflyer` | boy | gk-lkg-things-that-fly | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `lifering` |  | evs-ukg-butterfly-life-cycle | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `lionnet` |  | eng-lkg-story-lion-mouse | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `mamamoon` |  | hin-nur-kavita-chanda | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `milkweedlife` |  | evs-ukg-butterfly-life-cycle | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `moonphase` |  | evs-ukg-sun-moon-earth | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `napping` |  | eng-lkg-story-hare-tortoise | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `peacock` |  | evs-ukg-national-symbols | Three candidates (Sketchfab, Tripo, Meshy) stand in the demo; waiting for Manas to pick one. |
| `pebble` |  | eng-lkg-story-thirsty-crow | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `pebbleheap` |  | eng-lkg-story-thirsty-crow | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `person` | girl, man, teacher, woman | evs-ukg-safe-touch | No free, realistic, Indian figure with a skeleton exists for these roles. Needs AI-made or paid models — a decision for Manas. |
| `plodding` |  | eng-lkg-story-hare-tortoise | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `pondsurface` |  | hin-nur-kavita-machhli | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `pyali` |  | hin-nur-kavita-chanda | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `riverboat` |  | evs-ukg-river-crossing | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `rocketlaunch` |  | gk-lkg-things-that-fly | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `rotorblur` |  | gk-lkg-things-that-fly | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `rowoars` |  | eng-nur-rhyme-rowboat | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `schoolboard` |  | evs-nur-school-visit | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `schoolteacher` |  | evs-nur-school-visit | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `snackplate` | halwapuri, pua | hin-nur-kavita-bandar, hin-nur-kavita-chanda, hin-nur-kavita-hathi | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `solidshape` | cone, cube, cuboid, cylinder, sphere | eng-ukg-simple-sentences, evs-lkg-road-safety, math-ukg-3d-shapes | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `stickbundle` |  | math-ukg-tens-ones | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `toyballoon` |  | evs-nur-my-toys | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `toyblock` |  | eng-ukg-blends, evs-nur-my-toys | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |
| `toytrack` |  | evs-nur-my-toys | _no reason recorded — add one to `tools/lib/object-kinds.js`_ |

### Left alone on purpose

These drawn models appear only in the original scenes (farmyard, school, solar system), which stay as they are: `bigtree` (school), `shrub` (playground, school).

## 2. Realistic models that lessons show

419 models, all from Sketchfab, all CC-BY or CC0. Credits are in `docs/CREDITS.md`.

| Shown as | Model | Made by | Faces | Lessons |
|---|---|---|---|---|
| — | `cosystick` | LOLIPOP | 22 | 1 |
| — | `realairplane` | manilov.ap | 14,156 | 3 |
| Crocodile | `realalligator` | Jeremy E. Grayson | 10,319 | 1 |
| Ambulance | `realambulance` | Daniel Zhabotinsky | 10,365 | 2 |
| Ant | `realant` | rayray | 6,464 | 2 |
| — | `realapatosaurus` | toro ardido modelos 3d | 9,002 | 1 |
| Apple | `realapple` | Meerschaum Digital | 2,472 | 18 |
| — | `realapplehalf` | ¡Jacques | 1,536 | 1 |
| — | `realapplewhole` | ¡Jacques | 3,136 | 3 |
| — | `realauto` | bhagathartworks | 8,128 | 6 |
| — | `realbadminton` | timmy | 7,121 | 1 |
| — | `realballoon` | Jeffrey | 9,982 | 2 |
| — | `realbamboo` | evolveduk | 2,180 | 1 |
| Banana | `realbanana` | Meerschaum Digital | 384 | 16 |
| — | `realbananaplant` | DJMiddi | 3,332 | 2 |
| — | `realbandar` | tomkranis | 5,679 | 1 |
| — | `realbansuri` | VR Bro | 4,731 | 2 |
| — | `realbarn` | patrakeevasveta | 464 | 1 |
| — | `realbasket` | Incg5764 | 9,456 | 1 |
| — | `realbasketball` | HQ3DMOD | 6,066 | 1 |
| — | `realbasketlight` | Incg5764 | 3,308 | 4 |
| — | `realbeanseed` | VT Indigenous Community Garden Scans | 2,834 | 1 |
| Bear | `realbear` | WildMesh 3D | 7,508 | 4 |
| — | `realbee` | 7SkyArtist | 5,726 | 1 |
| — | `realbelan` | SusanKing | 1,388 | 1 |
| — | `realbicycle` | by__Rx | 13,769 | 3 |
| Banyan tree | `realbigjungletree` | Node_λrt | 8,257 | 3 |
| — | `realbigsister` | Drachengeifer | 11,035 | 1 |
| — | `realbirdtable` | tonyflanagan | 2,400 | 1 |
| — | `realblackballoonlight` | wildheart107 | 1,331 | 1 |
| — | `realblackcat` | Kinga Kroliczek | 12,844 | 1 |
| — | `realblacksheep` | kenchoo | 2,290 | 1 |
| — | `realblueball` | TakeRefuge3D | 1,136 | 3 |
| — | `realblueballoon` | wildheart107 | 6,656 | 1 |
| — | `realblueballoonlight` | wildheart107 | 1,331 | 2 |
| — | `realboat` | TooManyDemons | 5,484 | 7 |
| Bone | `realbone` | Siesta | 732 | 3 |
| — | `realbonfire` | ToxaGrom | 1,810 | 1 |
| Book | `realbook` | Habib Siddick | 260 | 3 |
| Bottle | `realbottle` | Liam.Bailey | 5,374 | 1 |
| — | `realboulder` | Aparicio Silva 3D | 4,526 | 6 |
| Bow | `realbow` | D.Sergeeva | 5,376 | 1 |
| — | `realbowl` | mornaista | 4,864 | 4 |
| — | `realboy` | natasyaismail | 11,482 | 5 |
| — | `realboyfar` | natasyaismail | 5,166 | 1 |
| Building | `realbrickshop` | Frid.blend | 1,868 | 4 |
| Bridge | `realbridge` | NoodlePoodle | 5,498 | 1 |
| — | `realbrinjal2` | buttr_toes | 1,884 | 3 |
| — | `realbrownballoonlight` | wildheart107 | 1,331 | 2 |
| — | `realbrushpaste` | Res1n | 2,688 | 2 |
| — | `realbucket` | Ben Boyle | 952 | 5 |
| Buffalo | `realbuffalo` | kenchoo | 6,037 | 2 |
| — | `realbulldozer` | bertanbaday | 4,562 | 1 |
| Burger | `realburger` | darklord3d | 7,035 | 1 |
| Bus | `realbus` | own.guest | 3,434 | 7 |
| Butterfly | `realbutterfly` | TBnNepal | 1,696 | 1 |
| — | `realbutterfly2` | Rukh3D | 3,935 | 6 |
| — | `realcabbage` | Meerschaum Digital | 3,072 | 4 |
| Calf | `realcalf` | shikimika | 6,581 | 1 |
| — | `realcamel` | eb78 | 25,914 | 7 |
| — | `realcandybar` | Blender3D | 1,304 | 1 |
| — | `realcap` | dennismfrancisart | 4,406 | 1 |
| — | `realcapsicum` | Lassi Kaukonen | 14,570 | 1 |
| — | `realcapsicumlight` | Lassi Kaukonen | 4,370 | 1 |
| — | `realcar` | Daniel Zhabotinsky | 9,009 | 5 |
| — | `realcarddiamond` | AnshiNoWara | 316 | 1 |
| — | `realcarrom` | Cybertron B-127 | 60 | 2 |
| Carrot | `realcarrot` | Meerschaum Digital | 1,920 | 6 |
| Carrot | `realcarrot2` | SuperMopsek | 458 | 7 |
| Cashew | `realcashew` | adityajaiswal9968 | 1,024 | 2 |
| Cat, Kitten | `realcat` | Evil_Katz | 4,053 | 14 |
| — | `realcattail` | AlkaliDragon | 785 | 1 |
| — | `realchappal` | KABURA KURIA | 256 | 2 |
| — | `realcharminar` | Dolores | 34,036 | 1 |
| — | `realcharpai` | 00amza | 1,043 | 2 |
| Chick | `realchick` | FourthGreen | 1,778 | 2 |
| — | `realchowki` | Blender3D | 940 | 10 |
| — | `realclaybowl` | Roxand | 4,896 | 1 |
| — | `realclaypot` | Decoratopia | 228 | 2 |
| — | `realcliff` | DJMaesen | 5,746 | 1 |
| — | `realclock` | FelipeMSX | 798 | 1 |
| — | `realclothrack` | Lady Lion Studios | 5,724 | 1 |
| Fish | `realclownfish` | kenchoo | 1,605 | 5 |
| Coat | `realcoat` | 3DGunsmith | 14,344 | 1 |
| — | `realcobra` | Yanez Designs | 5,740 | 2 |
| — | `realcockroach2` | Drillimpact | 576 | 1 |
| Coconut | `realcoconut` | viettextures | 1,680 | 8 |
| — | `realcoconuthalf` | aniljaco | 7,531 | 1 |
| — | `realcooker` | GiyoP | 5,750 | 1 |
| — | `realcookie` | Ole Gunnar Isager | 280 | 1 |
| Corn, Grain | `realcorn` | EdgarEncinas2022 | 13,778 | 2 |
| — | `realcorncob` | JhonnMere | 5,701 | 2 |
| Crab | `realcrab` | Bohdan Lvov | 3,082 | 4 |
| — | `realcrescent` | haero | 3,592 | 1 |
| — | `realcricketball` | TakeRefuge3D | 1,136 | 3 |
| — | `realcricketbat` | Rohit Pawar | 8,196 | 1 |
| Crow | `realcrow` | Alexei Ostapenko | 2,208 | 8 |
| Cup | `realcup` | Ole Gunnar Isager | 1,032 | 5 |
| Small drum | `realdamru` | Perfect 3D Assets | 11,174 | 1 |
| — | `realdeer` | WildMesh 3D | 5,216 | 4 |
| — | `realden` | meumh | 9,914 | 1 |
| Drum | `realdhol` | Dangor maina | 9,041 | 2 |
| — | `realdiamondkite` | PHAC | 4,120 | 4 |
| — | `realdice` | dez_z | 108 | 2 |
| — | `realdiya` | meenuchan | 8,808 | 1 |
| — | `realdiyaone` | meenuchan | 2,178 | 2 |
| Nurse | `realdoctor` | bachelorgkv | 10,637 | 5 |
| Dog | `realdog` | kenchoo | 6,326 | 19 |
| — | `realdoll` | alicean | 9,208 | 1 |
| Dolphin | `realdolphin` | Allie2k | 1,416 | 3 |
| Donkey | `realdonkey` | WildMesh 3D | 6,954 | 2 |
| Door | `realdoor` | HASSAN | 3,728 | 4 |
| — | `realdooropen` | HASSAN | 3,728 | 1 |
| — | `realdragonfly` | 7SkyArtist | 7,911 | 1 |
| Duck | `realduck` | Nyilonelycompany | 4,165 | 12 |
| Eagle | `realeagle` | Asim3d | 3,858 | 5 |
| Egg | `realegg` | Bandit | 2,000 | 12 |
| — | `realeggplant` | negar | 7,193 | 1 |
| — | `realeleloco` | Nikcore | 17,556 | 1 |
| Elephant | `realelephant` |  | 4,806 | 13 |
| — | `realenvelope` | DrewA | 60 | 1 |
| — | `realfarmer` | saksham12x | 10,994 | 2 |
| — | `realfeather` | Incg5764 | 70 | 2 |
| — | `realfence` | trentspi | 88 | 1 |
| — | `realfern` | POLYSCAN | 2,128 | 1 |
| — | `realfieldmouse` | MUD | 2,027 | 3 |
| — | `realfir` | Sereib | 4,801 | 2 |
| — | `realfirefighter` | teacherap123 | 10,539 | 2 |
| Fire engine | `realfiretruck` | Phobos | 10,172 | 4 |
| — | `realflamingo` | kenchoo | 13,588 | 1 |
| — | `realflatsfive` | bean(alwayshasbean) | 518 | 3 |
| — | `realflatsfour` | fredbear1211 | 20,727 | 1 |
| — | `realflatsnine` | bean(alwayshasbean) | 469 | 2 |
| Grass | `realfodder` | NoodlePoodle | 2,320 | 1 |
| Fox | `realfox` | AnimalMesh 3D | 6,830 | 5 |
| — | `realfrog` | AlexGiardiniere | 6,488 | 3 |
| Fruit | `realfruitbowl` | Meerschaum Digital | 10,410 | 5 |
| Cart | `realfruitcart` | KidBi-Gaming | 12,826 | 2 |
| — | `realgamla` | kj3987 | 2,976 | 1 |
| — | `realgatewayindia` | Vinayak_Tara | 7,342 | 1 |
| — | `realgift` | MaX3Dd | 2,762 | 6 |
| — | `realgiftpair` | Hatty | 1,176 | 1 |
| Giraffe | `realgiraffe` | BlueMesh | 3,542 | 6 |
| — | `realgirl` | abckidstv | 23,998 | 2 |
| — | `realgirlfar` | abckidstv | 6,184 | 1 |
| — | `realgirlmid` | abckidstv | 11,998 | 1 |
| — | `realglass` | AleixoAlonso | 1,468 | 1 |
| Glasses | `realglasses` | Rendy K | 26,320 | 1 |
| — | `realgoalpost` | darineroar | 6,372 | 1 |
| Goat | `realgoat` | AnimalMesh 3D | 2,336 | 13 |
| — | `realgoldfish` | somitsu | 6,906 | 1 |
| — | `realgrandma` | bettarello | 14,361 | 1 |
| — | `realgrapes` | alban | 8,175 | 2 |
| Grasshopper | `realgrasshopper` | Pascal Chaumette | 1,666 | 2 |
| — | `realgreenapple` | fatihcanahisha | 2,592 | 3 |
| — | `realgreenballoon` | wildheart107 | 6,656 | 1 |
| — | `realgreenballoonlight` | wildheart107 | 1,331 | 2 |
| Python | `realgreensnake` | noahthepidge | 10,000 | 4 |
| — | `realgslv` | Jainesh Pathak | 15,852 | 1 |
| — | `realguitar` | piscopancer | 6,268 | 1 |
| — | `realgulal` | CGS CREATOR | 4,560 | 1 |
| — | `realhandfan` | Alex Sanches | 4,048 | 2 |
| — | `realhandpump` | James Bayer | 5,194 | 1 |
| — | `realhare` | bluekiwi.dog | 7,136 | 1 |
| — | `realharmonium` | anandmohan662 | 19,303 | 1 |
| — | `realhaybale` | NoodlePoodle | 2,346 | 2 |
| — | `realheartballoon` | meowdiy | 410 | 1 |
| — | `realheartbox` | ByapY | 9,296 | 1 |
| — | `realheartcandy` | Nayuy 3D | 4,216 | 2 |
| Helicopter | `realhelicopter` | irs1182 | 9,613 | 4 |
| Hen | `realhen` | gettan | 4,016 | 18 |
| — | `realhibiscus` | _j.did | 10,776 | 1 |
| — | `realhighrise` | aitortilla01 | 3,627 | 2 |
| — | `realhive` | Tomas Rubianes | 2,280 | 1 |
| — | `realhockeyball` | TakeRefuge3D | 1,136 | 1 |
| — | `realhockeystick` | Selvaraj | 7,315 | 1 |
| Honey | `realhoney` | plaggy | 4,988 | 2 |
| Bee, Insect | `realhoneybee` | EsiHere | 2,482 | 4 |
| — | `realhoopstand` | Nimrod Assaf | 6,044 | 1 |
| Horse | `realhorse` |  | 7,068 | 10 |
| — | `realhouseboat` | neutralize | 2,052 | 2 |
| — | `realhouseflylight` | victorberdugo1 | 9,961 | 1 |
| Ice cream | `realicecream` | brendenfairchild | 1,558 | 5 |
| Igloo | `realigloo` | Vera4Art | 902 | 3 |
| — | `realindiagate` | yongtun | 27,954 | 1 |
| — | `realironboard` | GeniusPilot2016 | 3,360 | 1 |
| — | `realjasmine` | SCADL & Co | 23,760 | 1 |
| Jeep | `realjeep` | DJMaesen | 9,207 | 1 |
| — | `realjellyfish` | n- | 12,256 | 1 |
| — | `realjetty` | Jungle Jim | 6,270 | 1 |
| — | `realjuiceempty` | tvdn164 | 1,468 | 2 |
| Juice | `realjuicefull` | tvdn164 | 2,106 | 3 |
| — | `realjungletree` | Node_λrt | 4,407 | 1 |
| — | `realjungletreefar` | Node_λrt | 1,178 | 2 |
| — | `realjutemat` | zhya | 12 | 1 |
| Kangaroo | `realkangaroo` | pergamond | 5,409 | 1 |
| — | `realkennel` | donnichols | 1,346 | 1 |
| — | `realkid` | neshallads | 18,424 | 2 |
| — | `realkidfrock` | Mariia Moskvina | 5,161 | 1 |
| — | `realkitchenknife` | Falxxx | 1,264 | 1 |
| Kite | `realkite` | Micheus | 11,780 | 3 |
| — | `realkurta` | eeelabvisual | 5,018 | 1 |
| Insect | `realladybug` | plaggy | 2,146 | 2 |
| — | `reallantern` | Kemo graphics | 5,996 | 1 |
| Lemon | `reallemon` | Meerschaum Digital | 896 | 3 |
| — | `reallhbcoach` | niladri867 | 13,575 | 2 |
| — | `reallighthouse` | Vlasov Daniil | 826 | 1 |
| Lion | `reallion` | Tarun.Teja | 5,784 | 8 |
| — | `reallizard` | Froggreen | 6,786 | 2 |
| Lollipop | `reallollipop` | AT design studio | 6,886 | 3 |
| Lotus | `reallotus` | mycmware | 2,879 | 6 |
| — | `realman` | Nodeaxis Interactive | 10,007 | 3 |
| Mango | `realmango` | Meerschaum Digital | 1,856 | 12 |
| Forest | `realmangotree` | ASMA3D | 4,287 | 3 |
| — | `realmangotreefar` | ASMA3D | 742 | 2 |
| — | `realmelonslice` | sv1nks | 10,394 | 1 |
| — | `realmetrotrain` | n-malmberg | 4,164 | 2 |
| Milk | `realmilkbottle` | iKamik | 2,996 | 3 |
| Milk | `realmilkbowl` | mornaista | 1,246 | 1 |
| Milk | `realmilkglass` | DRSJir | 3,276 | 1 |
| — | `realmirror` | marcomiceli29 | 714 | 1 |
| Monkey | `realmonkey` | iRahulRajput | 3,416 | 5 |
| — | `realmoon` | Atraxium | 1,060 | 1 |
| — | `realmop` | ZachWilkins1997 | 1,212 | 2 |
| Mortar | `realmortar` | Teslov | 528 | 1 |
| — | `realmosquito2` | adarshktk | 6,518 | 1 |
| — | `realmudhouse` | Game developer | 256 | 2 |
| — | `realmug` | yazz88 | 2,528 | 2 |
| — | `realmuggreen` | yazz88 | 2,528 | 1 |
| — | `realnamaste` | dk8026854 | 11,741 | 1 |
| — | `realneem` | SCADL & Co | 9,172 | 1 |
| Nest | `realnest` | ToxaGrom | 5,266 | 7 |
| Octopus | `realoctopus` | Rieleto | 6,766 | 2 |
| — | `realofficeblock` | aitortilla01 | 1,893 | 2 |
| — | `realoldhouse` | nayan pachori | 1,119 | 2 |
| Onion | `realonion` | epipolar | 1,500 | 1 |
| Orange | `realorange` | Meerschaum Digital | 768 | 12 |
| — | `realorangeballoon` | wildheart107 | 6,656 | 1 |
| — | `realorangeballoonlight` | wildheart107 | 1,331 | 2 |
| Owl | `realowl` | Innovation Studio | 7,328 | 6 |
| — | `realpachy` | Ferocious Industries | 7,831 | 1 |
| — | `realpalm` | 00amza | 1,812 | 3 |
| — | `realpalmfar` | Next Spring | 7,056 | 1 |
| — | `realpalms` | evolveduk | 6,630 | 1 |
| — | `realpapaya` | ScanWOW.com - Free 3D Scans | 1,096 | 1 |
| — | `realpaperboat` | fuglee | 12 | 1 |
| — | `realparasaur` | kenchoo | 8,504 | 1 |
| — | `realparkbench` | MaX3Dd | 1,640 | 2 |
| Parrot | `realparrot` | kenchoo | 2,162 | 6 |
| Blue balloon | `realpartyballoon` | wildheart107 | 6,656 | 3 |
| — | `realpartyhat` | ayumi ikeda | 400 | 2 |
| — | `realpatang` | PHAC | 4,120 | 5 |
| — | `realpeak` | hkp941111 | 5,645 | 1 |
| — | `realpearhalf` | Akiko_NAKAMURA | 7,500 | 1 |
| — | `realpearwhole` | koyama | 5,846 | 1 |
| — | `realpenguin` | Major | 4,124 | 2 |
| — | `realphone` | kimmy.k | 1,868 | 1 |
| — | `realpiano` | Bora Özakaltun | 2,677 | 1 |
| Pigeon | `realpigeon` | AnimalMesh 3D | 3,452 | 2 |
| — | `realpigeon2` | kenchoo | 6,928 | 4 |
| — | `realpiggybank` | noitamina_ | 10,988 | 1 |
| — | `realpineapple` | JFN | 6,212 | 1 |
| — | `realpinkballoon` | wildheart107 | 6,656 | 1 |
| — | `realpinkballoonlight` | wildheart107 | 1,331 | 2 |
| Donut | `realpinkdonut` | 3Deez | 4,720 | 2 |
| — | `realpizzaslice` | Aaron XR Dev | 818 | 2 |
| — | `realplasticchair` | Jazavac | 1,048 | 2 |
| Plate | `realplate` | EmilSan08 | 4,416 | 3 |
| — | `realpolarbear` | eyork4633 | 4,804 | 1 |
| — | `realpolice` | Polymount | 11,109 | 1 |
| Police car | `realpolicecar` | Daniel Zhabotinsky | 9,725 | 2 |
| Pomegranate | `realpomegranate` | YuriyF | 3,396 | 2 |
| — | `realpopsicle` | sv1nks | 6,302 | 2 |
| — | `realpostbox` | TaylorB04 | 1,593 | 1 |
| — | `realpostman` | Nodeaxis Interactive | 10,372 | 2 |
| — | `realpot` | plaggy | 1,675 | 1 |
| — | `realpotato` | Meerschaum Digital | 768 | 1 |
| Flowerpot | `realpottedplant` | attben | 767 | 2 |
| — | `realpricklypear` | rhcreations | 10,001 | 1 |
| — | `realpteranodon` | Chistodrako._. | 5,397 | 1 |
| Pumpkin | `realpumpkin` | Meerschaum Digital | 1,088 | 4 |
| Puppy | `realpuppy` | kenchoo | 5,936 | 1 |
| — | `realpurpleballoon` | wildheart107 | 6,656 | 1 |
| — | `realpurpleballoonlight` | wildheart107 | 1,331 | 2 |
| — | `realpurplegrapes` | rentless | 22,074 | 3 |
| — | `realpurplekite` | PHAC | 4,120 | 1 |
| Queen | `realqueen` | Amine Hosseini | 6,126 | 1 |
| — | `realqutubminar` | popingo | 19,536 | 1 |
| Rabbit | `realrabbit` | AnimalMesh 3D | 4,916 | 6 |
| — | `realracket` | Yanez Designs | 9,627 | 1 |
| — | `realraincoatgirl` | June's Cloud | 10,000 | 2 |
| — | `realrange` | perryfactor6177258 | 8,515 | 2 |
| — | `realraptor` | Ferocious Industries | 6,788 | 1 |
| — | `realredball` | TakeRefuge3D | 1,136 | 5 |
| Red balloon | `realredballoon` | wildheart107 | 6,656 | 7 |
| — | `realredballoonlight` | wildheart107 | 1,331 | 2 |
| — | `realredonion` | Meerschaum Digital | 660 | 2 |
| — | `realredstar` | AyoubBani | 260 | 1 |
| — | `realreeds` | Nicholas-3D | 1,619 | 1 |
| Rhino | `realrhino` | LasquetiSpice | 6,482 | 4 |
| — | `realrhinobeetle` | aaadragon | 4,136 | 1 |
| Sage | `realrishi` | bikramthapa | 4,060 | 1 |
| — | `realroadlight` | barbodoji | 2,985 | 3 |
| Rocket | `realrocket` | farooq.smurf | 11,280 | 3 |
| — | `realrose` | Julialovehearts | 9,879 | 3 |
| — | `realrubberduck` | Ikki_3d | 882 | 2 |
| — | `realrug` | zhya | 12 | 1 |
| — | `realsailboat` | Sergei | 2,532 | 4 |
| Salt | `realsaltshaker` | Yanez Designs | 1,866 | 1 |
| — | `realsamosa` | ScanWOW.com - Free 3D Scans | 374 | 2 |
| — | `realsareewoman` | dk8026854 | 15,000 | 3 |
| — | `realschoolbus` | Macaroni | 16,149 | 3 |
| — | `realscissorpair` | Francesco Coldesina | 3,600 | 1 |
| — | `realscooter` | alban | 29,152 | 1 |
| — | `realseahorse` | Jimmy Gunawan | 4,508 | 1 |
| — | `realseesawtipped` | LostBoyz2078 | 1,376 | 2 |
| — | `realseesawwood` | LostBoyz2078 | 1,376 | 1 |
| Sharbat | `realsharbat` | tvdn164 | 2,106 | 1 |
| — | `realshark` | Sealife Fan 3 | 3,690 | 1 |
| Lamb, Sheep | `realsheep` | kenchoo | 2,290 | 5 |
| — | `realshell` | Meshfinder | 1,464 | 2 |
| Ship | `realship` | akbunnyz | 7,378 | 7 |
| — | `realshoerack` | tianx212 | 228 | 1 |
| — | `realshoes` | Antoine Dresen | 6,792 | 1 |
| — | `realshophouse` | Dynamike17 | 1,283 | 2 |
| — | `realshuttle` | Alex Petuhov | 7,094 | 2 |
| — | `realsitar` | boogie4631 | 3,162 | 1 |
| — | `realsittingbaby` | darksoundlab | 15,623 | 1 |
| — | `realsnowleopard` | Chenzoss | 19,455 | 1 |
| — | `realsnowman` | alixor22 | 8,892 | 2 |
| — | `realsoccerball` | typhomnt | 7,044 | 12 |
| — | `realsoup` | mornaista | 4,894 | 1 |
| Sparrow | `realsparrow` | AnimalMesh 3D | 2,145 | 2 |
| — | `realsparrow2` | zebrovaya amadina | 9,967 | 6 |
| Spinning top | `realspinningtop` | Lillya | 2,528 | 2 |
| Spoon | `realspoon` | Fridge | 1,056 | 2 |
| — | `realsprout` | Miss Molly | 1,104 | 1 |
| — | `realstar` | QuantumBerry | 5,456 | 2 |
| Starfish | `realstarfish` | Rigsters | 6,039 | 3 |
| — | `realstegosaurus` | Ferocious Industries | 9,919 | 1 |
| — | `realstethoscope` | Vera4Art | 7,736 | 1 |
| — | `realstilthouse` | Wang Sh D | 6,600 | 1 |
| — | `realstrawberry` | Nik | 4,510 | 2 |
| — | `realstump2` | Aartee | 1,072 | 2 |
| Sugarcane | `realsugarcane` | rbkavin | 20,694 | 1 |
| Flower | `realsunflower` | zvanstone | 1,008 | 3 |
| — | `realsweater` | Toxic | 4,879 | 1 |
| — | `realsyrup` | ImPsyh | 2,616 | 1 |
| — | `realtabla` | 868nabeel | 6,538 | 2 |
| — | `realtailorbird` | osuecampus | 3,030 | 1 |
| — | `realtajmahalb` | 032zolotarev | 12,601 | 1 |
| Tap | `realtap` | Shahriar Shahrabi | 7,050 | 1 |
| — | `realteacher` | Nodeaxis Interactive | 10,551 | 3 |
| — | `realteacup` | Plankius | 1,440 | 3 |
| — | `realtealballoon` | wildheart107 | 6,656 | 1 |
| — | `realteddy` | andree | 6,371 | 4 |
| — | `realteddylight` | andree | 1,061 | 1 |
| Ball | `realtennisball` | Tentrox | 1,520 | 9 |
| — | `realtent` | Tactical_Beard | 553 | 2 |
| — | `realthali` | rajatnidaria | 14,480 | 2 |
| House | `realthatchhouse` | Kabir1573 | 4,100 | 5 |
| Tiger | `realtiger` | Blender Artist | 4,650 | 5 |
| Tomato | `realtomato` | JuanG3D | 5,596 | 5 |
| Tomato | `realtomato2` | Aparicio Silva 3D | 1,190 | 5 |
| — | `realtomatoflower` | zyulfikar | 1,170 | 1 |
| — | `realtomatoplant` | zyulfikar | 17,318 | 1 |
| — | `realtoothbrush` | Chizheo | 1,164 | 1 |
| — | `realtortoise` | Nyilonelycompany | 14,124 | 1 |
| — | `realtowelblue` | Formando Arquitectura | 5,080 | 1 |
| — | `realtowelyellow` | Formando Arquitectura | 5,080 | 1 |
| — | `realtoycar` | hansithal | 1,260 | 2 |
| — | `realtoydrum` | alaaeldeen | 5,383 | 2 |
| — | `realtoytrain` | abbyrdz7 | 2,922 | 1 |
| — | `realtractor` | le0tard | 9,997 | 3 |
| Train | `realtrain` | Simon Pasi | 18,822 | 3 |
| — | `realtreehouse` | d-luX | 7,327 | 1 |
| — | `realtrex` | LasquetiSpice | 8,356 | 1 |
| — | `realtriceratops` | kenchoo | 8,477 | 1 |
| — | `realtrumpet` | Charlie Tinley | 7,636 | 1 |
| — | `realtrunklog` | matousekfoto | 7,998 | 1 |
| — | `realtshirtgreen` | feisalkassim | 4,248 | 1 |
| — | `realtshirthanger` | feisalkassim | 4,248 | 1 |
| — | `realtshirtred` | feisalkassim | 4,248 | 1 |
| — | `realtubblue` | plaggy | 3,272 | 1 |
| — | `realtubgreen` | plaggy | 3,272 | 1 |
| — | `realtubred` | plaggy | 3,272 | 1 |
| — | `realtubyellow` | plaggy | 3,272 | 1 |
| — | `realturbanman` | Yash. | 12,498 | 3 |
| Turtle | `realturtle` | Eloi | 6,876 | 5 |
| — | `realtyre` | SusanKing | 9,516 | 1 |
| Umbrella | `realumbrella` | stealth86 | 3,832 | 6 |
| Van | `realvan` | Daniel Zhabotinsky | 6,963 | 1 |
| — | `realverandahouse` | nayan pachori | 1,929 | 3 |
| Violin | `realviolin` | RafalTlalka | 14,614 | 2 |
| — | `realwashline` | Daniela Huerfano | 7,202 | 1 |
| Water | `realwashtub` | plaggy | 3,272 | 3 |
| Watermelon | `realwatermelon` | Meerschaum Digital | 768 | 6 |
| — | `realwetsign` | charliej1 | 156 | 1 |
| Whale | `realwhale` | pepetrincado | 9,280 | 3 |
| — | `realwhiteballoonlight` | wildheart107 | 1,331 | 1 |
| — | `realwicket` | Ahmad Gujjar | 9,440 | 1 |
| — | `realwindow` | GameAssetsFin | 522 | 1 |
| Woman | `realwoman` | dk8026854 | 11,742 | 4 |
| — | `realwoodgate` | adam127 | 520 | 1 |
| — | `realwoodgateopen` | adam127 | 500 | 1 |
| — | `realwoodpecker` | oneillbeck | 5,546 | 1 |
| — | `realwoodplatform` | RyanBlack | 292 | 2 |
| — | `realwoodtable` | MaX3Dd | 1,276 | 6 |
| — | `realwoolcap` | lord cabal | 1,630 | 1 |
| — | `realxmastree` | Julia Lemke | 14,658 | 1 |
| Xylophone | `realxylophone` | Brian Trepanier | 15,382 | 1 |
| Yak | `realyak` | toro ardido modelos 3d | 5,938 | 2 |
| — | `realyak2` | Ethan Cox | 13,004 | 1 |
| Wool, Yarn | `realyarn` | mikedludlam | 13,294 | 3 |
| — | `realyellowball` | TakeRefuge3D | 1,136 | 1 |
| — | `realyellowballoonlight` | wildheart107 | 1,331 | 2 |
| — | `realyoungplant` | Marcos Silva | 9,300 | 1 |
| Zebra | `realzebra` | Noa Seller | 6,768 | 3 |
| Cow | `zebu` | Mily | 5,139 | 12 |

## 3. Realistic scenery in the lands

| Model | Lands |
|---|---|
| `childsit` | classroom |
| `cosybarn` | cosyfarm |
| `cosybarrels` | bandarghat, cosyfarm |
| `cosycrate` | bandarghat, cosyfarm, kiranalane, railplatform |
| `cosyhay` | cosyfarm |
| `cosyhaystack` | cosyfarm |
| `cosywagon` | cosyfarm |
| `cosywell` | cosyfarm |
| `didi2` | classroom |
| `realarmchair` | familyroom, havelihall |
| `realauto` | busadda, chaidhaba, ghantaghar, kiranalane, sabzimandi, townsquare |
| `realbamboo` | birdgarden, jungle, river, villageedge, vivarium |
| `realbananaplant` | aangan, chaupal, festivalyard, gharyatra, homeyard, jungle, konkanghar, naalapul, nalchowk, petyard, pondside, river, seasonmeadow, treelane, villageedge, washroom |
| `realbandstand` | musicpark, sizepark, sportsground |
| `realbarn` | rainmeadow, vegbed, vegfarm |
| `realbasket` | naapbazaar |
| `realbasketlight` | playroom |
| `realbeetroot` | cosyfarm |
| `realbicycle` | busadda, hathigali, senseyard |
| `realbicyclelight` | awaazghar, kiranalane, melaground, mochichowk, mohallagali, naapbazaar, societyyard |
| `realbigjungletree` | girjungle, jungle, outdoor, relpokhar, river, sizepark, sportsground, treelane, villageedge |
| `realbirdbath` | birdgarden, birdlake |
| `realbirdtable` | birdgarden, petyard, senseyard |
| `realblockcastle` | playroom |
| `realblueballoonlight` | melaground, partyhall |
| `realboat` | bandarghat, dhobighat, ghat, namakkhet, petyard |
| `realbook` | kitabmela, kitabmelaan |
| `realboulder` | birdgarden, birdlake, chattanpath, chidiyaghar, desertsnow, dinopark, farmyard, flowergarden, gardenbed, gardenstand, girjungle, jungle, naalapul, outdoor, pondside, rainmeadow, retiligaon, seabed, talab, villageedge, vivarium |
| `realboyfar` | india, river |
| `realbrickshop` | chaidhaba, dhobighat, ghantaghar, hathigali, kiranalane, kitabmela, kitabmelaan, mochichowk, mohallagali, naapbazaar, pahadibazaar, railplatform, roadcrossing, sabzimandi, stationroad, townsquare |
| `realbridge` | river |
| `realbrinjal2` | cosyfarm |
| `realbucket` | aangan, chaidhaba, dhoopyard, homekitchen, homeyard, konkanghar, naalapul, paudhnursery, societyyard, washroom |
| `realbuffalo` | haat, treelane |
| `realbus` | busadda |
| `realbuslight` | launchsite |
| `realbusshelter` | busadda, lakeroad, roadcrossing |
| `realcar` | societyyard |
| `realcarrot2` | cosyfarm, habithome |
| `realcat` | familyhome |
| `realcattail` | birdlake, countryside, pondside, relpokhar, water |
| `realchaatcart` | ghantaghar, roadcrossing, townsquare |
| `realchaatcartlight` | dodmaidan, haat, launchsite, melaground, seafront |
| `realcharpai` | aangan, chaidhaba, chandniangan, dawatshamiana, dhobighat, dhoopyard, familyhome, gaonchhat, gaonmaidan, gharyatra, ghat, haat, jaisalchowk, kayalkinara, khalihan, mochichowk, mohallagali, naalapul, namakkhet, relpokhar, retiligaon, river, rooftop, skyroof, treelane |
| `realchowki` | chandniangan, gaonshala, hathigali, melaground, playroom |
| `realclaybowl` | naalapul |
| `realclaypot` | aangan, busadda, chaidhaba, chaupal, dhoopyard, gaonmaidan, ghat, haat, jaisalchowk, kayalkinara, naalapul, outdoor, paudhnursery, relpokhar |
| `realcliff` | bandarghat, chattanpath, girjungle, lakeroad, seafront |
| `realclock` | brightclassroom, familyhome, familyroom, homekitchen, partyhall, safehome |
| `realclothstall` | chaidhaba, dodmaidan, haat, pahadibazaar, toyshop |
| `realcooker` | awaazghar |
| `realcoralpiece` | seabed |
| `realcoralpurple` | seabed |
| `realcoralred` | seabed |
| `realcorncob` | cosyfarm |
| `realdaisies` | sizepark |
| `realdiamondkite` | rooftop, senseyard |
| `realdiamondkitelight` | playroom, toyshop |
| `realdoctormid` | stationroad |
| `realdonkey` | dhobighat |
| `realdoor` | festivalyard, havelihall, homekitchen, nalchowk, partyhall, safehome |
| `realdooropen` | habithome, nalchowk |
| `realduck` | pondside, river, water |
| `realfairstall` | dodmaidan, haat, toyshop |
| `realfairtent` | dodmaidan, melaground, toyshop |
| `realfence` | birdgarden, chaupal, chidiyaghar, countryside, dodmaidan, farmyard, flowergarden, gardenbed, gardenstand, homeyard, launchsite, outdoor, paradeground, phoolghati, railplatform, rainmeadow, seasonmeadow, shaharpark, sizepark, sportsground, stationroad, villageedge, washroom |
| `realfern` | birdgarden, dinopark, flowergarden, forest, gardenbed, gardenstand, jungle, rainmeadow, talab, villageedge, vivarium |
| `realfir` | bhedbada, pahadibazaar, snow, snowcamp |
| `realflatroom` | safehome |
| `realflatsfive` | bandarghat, busadda, familyroom, ghantaghar, ghat, hathigali, homekitchen, kiranalane, kitabmela, kitabmelaan, nalchowk, paudhnursery, railplatform, roadcrossing, rooftop, sabzimandi, safehome, seafront, senseyard, shaharpark, skyroof, societyyard, stationroad |
| `realflatsfour` | kiranalane, nalchowk, roadcrossing, rooftop, safehome, senseyard, skyroof |
| `realflatsnine` | familyroom, ghantaghar, kiranalane, nalchowk, roadcrossing, rooftop, safehome, seafront, senseyard, shaharpark, skyroof, societyyard, stationroad |
| `realfodder` | bhedbada |
| `realfruitbowl` | habithome, homekitchen |
| `realfruitcart` | bazaar, fruitmarket, sabzimandi |
| `realgamla` | hathigali, nalchowk |
| `realgiantwheel` | melaground, toyshop |
| `realgiftpair` | partyhall, playroom |
| `realgiraffe` | playroom |
| `realgirlfar` | india, river |
| `realgoat` | haat |
| `realgreenballoonlight` | melaground, partyhall |
| `realhandpump` | aangan, chaidhaba, chaupal, dhoopyard, gaonmaidan, gharyatra, homeyard, naalapul, relpokhar, townsquare, washroom |
| `realhaybale` | aangan, bhedbada, countryside, dawatshamiana, gaonmaidan, gharyatra, haat, khalihan, naalapul, outdoor, rainmeadow, seasonmeadow, treelane, vegbed, vegfarm, villageedge |
| `realheartcandy` | busadda |
| `realhen` | naalapul |
| `realhibiscus` | phoolghati |
| `realhighrise` | roadcrossing, rooftop, safehome, seafront, skyroof |
| `realhouseboat` | kayalkinara |
| `realjetty` | lakeroad |
| `realjunglefull` | dinopark |
| `realjungletree` | forest |
| `realjungletreefar` | girjungle, smarakyatra |
| `realjutemat` | kayalkinara, naapbazaar, relpokhar |
| `realkennel` | petyard |
| `realkidbedroom` | feelingroom |
| `realkiddresser` | feelingroom |
| `realkidstable` | dantclinic, gaonshala, kitabmelaan, playroom |
| `reallantern` | chandniangan, gaonchhat, havelihall |
| `reallighthouse` | bandarghat, lakeroad, launchsite |
| `reallollipop` | busadda |
| `reallotus` | birdgarden, birdlake, flowergarden, gardenbed, gardenstand, pondside, rainmeadow, talab, vivarium, water |
| `realman` | india |
| `realmangotree` | anganwadi, birdgarden, birdlake, brightclassroom, chattanpath, chaupal, countryside, dantclinic, familyhome, festivalyard, flowergarden, gaonshala, gardenbed, gardenstand, habithome, homeyard, kayalkinara, lakeroad, musicpark, outdoor, paradeground, pondside, rainmeadow, seasonmeadow, sizepark, sportsground, townsquare, villagecity, villageedge, washroom, water |
| `realmangotreedeep` | chidiyaghar, kitabmela, kitabmelaan, naalapul, paudhnursery, railplatform, shaharpark, treelane |
| `realmangotreefar` | chattanpath, khalihan, smarakyatra, stationroad, washroom |
| `realmarigold` | festivalyard, homeyard, nalchowk, paudhnursery, sizepark |
| `realmarketstall` | bazaar, fruitmarket, haat |
| `realmathsroom` | numberland, numberopen |
| `realmatka` | awaazghar, chandniangan, dawatshamiana, gaonchhat, homekitchen, khalihan, mohallagali, naalapul, naapbazaar, nalchowk, retiligaon |
| `realmicstand` | musicpark, paradeground |
| `realmudhouse` | aangan, anganwadi, bhedbada, chaidhaba, chandniangan, chattanpath, chaupal, dawatshamiana, dhobighat, dhoopyard, dodmaidan, festivalyard, gaonchhat, gaonmaidan, gharyatra, haat, homeyard, kayalkinara, khalihan, kiranalane, lakeroad, mochichowk, naalapul, namakkhet, outdoor, relpokhar, retiligaon, river, townsquare, treelane, villageedge |
| `realmug` | washroom |
| `realneem` | awaazghar, chandniangan, chattanpath, chidiyaghar, dawatshamiana, desertsnow, gaonmaidan, gharyatra, hathigali, jaisalchowk, khalihan, kitabmela, kitabmelaan, mochichowk, mohallagali, naapbazaar, namakkhet, railplatform, relpokhar, retiligaon, shaharpark, stationroad, treelane |
| `realnest` | dinopark |
| `realoak` | farmyard, forest, maidan, phoolghati, playground |
| `realoakfull` | dinopark, societyyard |
| `realofficeblock` | ghantaghar, roadcrossing, rooftop, safehome, seafront, shaharpark, skyroof |
| `realoldchest` | playroom, seabed |
| `realoldhouse` | awaazghar, bandarghat, busadda, chaidhaba, chattanpath, dhobighat, dhoopyard, gaonmaidan, ghantaghar, gharyatra, ghat, haat, hathigali, khalihan, kiranalane, mochichowk, mohallagali, naapbazaar, pahadibazaar, petyard, sabzimandi, societyyard, townsquare, treelane |
| `realoldtv` | mohallagali |
| `realorangeballoonlight` | melaground, partyhall |
| `realpalm` | bandarghat, chandniangan, dhobighat, dinopark, gaonchhat, lakeroad, namakkhet, petyard, qila, relpokhar, river, road, seafront, street, townsquare |
| `realpalmfar` | kayalkinara, namakkhet |
| `realpalms` | kayalkinara, river, treelane |
| `realpalmtree` | bazaar, beach, fruitmarket, konkanghar, launchsite |
| `realparkbench` | chidiyaghar, flowergarden, gardenbed, gardenstand, ghantaghar, lakeroad, railplatform, seafront, shaharpark, sizepark, smarakyatra, sportsground, stationroad, townsquare |
| `realpaspeaker` | musicpark, paradeground |
| `realpatanglight` | playroom |
| `realpeak` | bhedbada, pahadibazaar, phoolghati, snow, snowcamp |
| `realpenguinclock` | feelingroom |
| `realpiano` | playroom |
| `realpinkballoonlight` | melaground, partyhall |
| `realplasticchair` | dawatshamiana, gaonshala, homekitchen, musicpark, paradeground, partyhall, rooftop, sabzimandi, safehome, skyroof |
| `realplatformshed` | railplatform, stationroad |
| `realplayroom` | gaonshala, playroom |
| `realpolicemid` | stationroad |
| `realpostbox` | busadda, mohallagali, roadcrossing, stationroad |
| `realpostmanmid` | stationroad |
| `realpottedpalm` | havelihall, partyhall, vivarium, washroom |
| `realpottedplant` | awaazghar, chidiyaghar, dantclinic, familyhome, gaonshala, ghantaghar, homeyard, mohallagali, naapbazaar, pahadibazaar, paradeground, paudhnursery, petyard, roadcrossing, rooftop, safehome, seafront, senseyard, skyroof, stationroad, washroom |
| `realpricklypear` | desertsnow, retiligaon |
| `realpurpleballoonlight` | partyhall |
| `realpurplekitelight` | playroom, toyshop |
| `realradio` | mohallagali |
| `realradish` | cosyfarm |
| `realrange` | bhedbada, pahadibazaar, snow, snowcamp |
| `realredball` | societyyard |
| `realredballoonlight` | melaground, partyhall |
| `realreeds` | naalapul, talab |
| `realroadlight` | busadda, chaidhaba, chidiyaghar, ghantaghar, hathigali, lakeroad, mohallagali, naapbazaar, railplatform, roadcrossing, seafront, stationroad |
| `realrockinghorse` | dantclinic |
| `realrocks` | birdlake, chattanpath, chidiyaghar, dinopark, forest, jungle, lakeroad, naalapul, phoolghati, pondside, qila, relpokhar, seabed, talab, villageedge, vivarium |
| `realrubberduck` | habithome |
| `realrug` | chandniangan, dantclinic, familyroom, feelingroom, gaonshala, habithome, havelihall, musicpark, numberland, numberopen, playroom, toyshop |
| `realsailboat` | seafront |
| `realsapling` | treelane |
| `realsareewoman` | bandarghat, railplatform |
| `realscarecrow` | vegbed, vegfarm |
| `realseaanchor` | bandarghat, seabed |
| `realseaweed` | seabed |
| `realseesawwood` | societyyard |
| `realsheep` | bhedbada, rainmeadow, seasonmeadow |
| `realshell` | beach |
| `realshoerack` | mochichowk |
| `realshoes` | mochichowk |
| `realshophouse` | awaazghar, bandarghat, chaidhaba, dhobighat, ghantaghar, ghat, haat, hathigali, kiranalane, kitabmela, kitabmelaan, mochichowk, mohallagali, naapbazaar, pahadibazaar, railplatform, roadcrossing, sabzimandi, stationroad, townsquare |
| `realsittingroom` | familyroom |
| `realsnakeplant` | festivalyard, habithome, nalchowk, paudhnursery, townsquare, vivarium |
| `realsofa` | familyroom |
| `realstarfish` | beach |
| `realstump2` | birdgarden, flowergarden, vivarium |
| `realstumps` | dinopark |
| `realsunflower` | birdgarden, paudhnursery, phoolghati, rainmeadow, seafront, senseyard, sizepark, washroom |
| `realswingride` | melaground, toyshop |
| `realswitchboard` | safehome |
| `realtap` | homekitchen |
| `realteddy` | feelingroom, playroom |
| `realteddylight` | playroom |
| `realthatchhouse` | aangan, anganwadi, bhedbada, chandniangan, chattanpath, chaupal, countryside, dawatshamiana, dhobighat, dhoopyard, gaonchhat, gaonmaidan, gharyatra, ghat, haat, homeyard, kayalkinara, khalihan, lakeroad, mochichowk, naalapul, namakkhet, outdoor, petyard, pondside, relpokhar, retiligaon, river, seasonmeadow, treelane, villageedge, washroom |
| `realtomato2` | cosyfarm, habithome |
| `realtoyshelf` | feelingroom, habithome |
| `realtractor` | vegbed, vegfarm |
| `realtrain` | railplatform |
| `realtrunklog` | girjungle, kayalkinara |
| `realumbrella` | bazaar, busadda, haat, mochichowk |
| `realvegrack` | bazaar, sabzimandi, vegbed, vegfarm |
| `realverandahouse` | aangan, awaazghar, busadda, chaidhaba, chandniangan, chaupal, dhobighat, gaonmaidan, ghantaghar, ghat, haat, hathigali, kiranalane, konkanghar, mochichowk, mohallagali, naapbazaar, petyard, river, senseyard, societyyard, townsquare, treelane |
| `realvolcano` | dinopark |
| `realwashbasin` | washroom |
| `realwashline` | dhobighat, homeyard, nalchowk, rooftop, skyroof, societyyard, washroom |
| `realwashtub` | nalchowk |
| `realwatertank` | nalchowk, paudhnursery, rooftop, skyroof, societyyard |
| `realwheelbarrow` | paudhnursery, rainmeadow, vegbed, vegfarm, villageedge |
| `realwindow` | brightclassroom, familyhome, habithome, homekitchen, nalchowk |
| `realwoman` | india |
| `realwoodbench` | bandarghat, chaidhaba, chaupal, festivalyard, india, kitabmela, kitabmelaan, musicpark, pahadibazaar, phoolghati, railplatform, rainmeadow, senseyard, societyyard, stationroad, washroom |
| `realwoodgate` | aangan, bhedbada, konkanghar, treelane |
| `realwoodgateopen` | kitabmela, kitabmelaan |
| `realwoodplatform` | gardenstand, musicpark, paradeground, washroom |
| `realwoodtable` | bazaar, busadda, chaidhaba, chidiyaghar, dawatshamiana, fruitmarket, gaonshala, haat, habithome, havelihall, homekitchen, kitabmela, kitabmelaan, partyhall, paudhnursery, sabzimandi, senseyard, toyshop |
| `realyellowballoonlight` | melaground, partyhall |
| `shed` | farmyard, paudhnursery |

## 4. Built by code, and meant to be simple

`aloolife`, `bandarkapde`, `bodychild`, `boldline`, `boxcover`, `bubblering`, `bubbletrail`, `building`, `chakki`, `chulha`, `clothesfolk`, `countboard`, `countlit`, `drifts`, `drips`, `feathers`, `fieldsbelow`, `fireflies`, `flagpole`, `footprints`, `fossil`, `glasstub`, `glyph`, `grain`, `grainscatter`, `gridlit`, `gridsign`, `handprint`, `henplot`, `icebergs`, `kavitakid`, `kiteline`, `lavashow`, `letter3d`, `littleworld`, `monumentlife`, `nightfall`, `numbertile`, `orrery`, `ouchpuffs`, `overcast`, `paintpot`, `pairlit`, `partarrow`, `partring`, `path`, `pennant`, `planet`, `quilt`, `rainbowband`, `rainfall`, `rasgullabowl`, `reptileboards`, `ribbonbelow`, `ripple`, `rocketfire`, `rootgrow`, `roti`, `rotiplate`, `saucer`, `shape`, `shapepiece`, `shootgrow`, `skytime`, `sleepz`, `snowfall`, `snowfloor`, `snowsettle`, `soiltop`, `soundsource`, `splash`, `starline`, `starnight`, `steam`, `stormcloud`, `sumsign`, `sun`, `sunglow`, `tensrack`, `tenstray`, `tierstand`, `twinklestar`, `wake`, `waterbody`, `waterround`, `watertop`, `wheatfield`, `wordcard`, `worship`.

## 5. Model files nothing shows

196 files. Some are used by a builder or a demo rather than named in a lesson; the rest are spare, kept in case a new lesson wants them.

`airplane`, `ambulance`, `ant`, `apple`, `applehalf`, `banana`, `basketball`, `bear`, `bee`, `beetroot`, `bicycle`, `boat`, `bread`, `brinjal`, `broccoli`, `bull`, `bus`, `butterfly`, `cabbage`, `cake`, `capsicum`, `car`, `carrot`, `cat`, `caterpillar`, `cauliflower`, `cheetah`, `cherries`, `chilli`, `church`, `cockroach`, `coconut`, `coconuthalf`, `corn`, `cosybed`, `cosycarrot`, `cosycarrotleaf`, `cosycarrotroot`, `cosycorn`, `cosycornpart`, `cosyfarm`, `cosyfence`, `cosyfenceb`, `cosyflowera`, `cosyflowerb`, `cosyflowerc`, `cosyfoliage`, `cosygrass`, `cosyladder`, `cosyonion`, `cosyonionpart`, `cosypeas`, `cosypotato`, `cosypotatoleaf`, `cosypotatopart`, `cosypumpkin`, `cosypumpkinpart`, `cosytomato`, `cosytomatohead`, `cosytomatoleaf`, `cosywheat`, `crab`, `crocodile`, `crow`, `daisy`, `dog`, `dolphin`, `dragonfly`, `drum`, `duck`, `dumptruck`, `eagle`, `egg`, `elephant`, `fence`, `flute`, `fox`, `giraffe`, `goat`, `grapes`, `grass`, `grasshopper`, `guitar`, `helicopter`, `hen`, `hippo`, `horse`, `housefly`, `icecream`, `jeep`, `jellyfish`, `kangaroo`, `kitbridge`, `kitcliff`, `kitcliffslope`, `kitclifftop`, `kite`, `kitriverbend`, `kitwaterfall`, `ladybug`, `lemon`, `lemonhalf`, `lion`, `milk`, `monkey`, `motorcycle`, `mug`, `mushroom`, `nest`, `onion`, `orange`, `owl`, `panda`, `parrot`, `peacockmeshy`, `peacocksketchfab`, `peacocktripo`, `pear`, `pearhalf`, `penguin`, `piano`, `pig`, `pineapple`, `pizza`, `plate`, `policecar`, `pot`, `pumpkin`, `racket`, `radish`, `realbasketballlight`, `realbedroom`, `realbrinjal`, `realbulldozerlight`, `realcauliflower`, `realchopknife`, `realcomb`, `realcoralorange`, `realcrib`, `realdidi`, `realdonut`, `realduckplush`, `realfirfar`, `realfries`, `realgiftlight`, `realgrass`, `realhousefly`, `realjuice`, `realmesa`, `realmilkcarton`, `realoakfar`, `realpear`, `realpurpleflower`, `realschoolboy`, `realschoolgirl`, `realseaweedclump`, `realsoap`, `realsodacan`, `realstackrings`, `realtowel`, `realtoybricks`, `realtoyrobot`, `realtrumpetlight`, `realwoodtrain`, `rhino`, `rock`, `rocket`, `rose`, `sailboat`, `scooter`, `seal`, `shark`, `sheep`, `ship`, `snail`, `sparrow`, `spider`, `spoon`, `squirrel`, `starfish`, `strawberry`, `sunflower`, `taxi`, `tennisball`, `tiger`, `tomato`, `train`, `trumpet`, `tulip`, `turtle`, `violin`, `watermelon`, `whale`, `wolf`, `yarn`, `zebra`

## How the numbers are made

- **Realistic** — the model's sidecar in `raw/` says it came from Sketchfab.
- **Drawn** — any other model file (Poly Pizza, Kenney, Poly Haven low-poly).
- **Shown** — a lesson's `objects[].model` names it. Demo lessons are left out.
- **Scenery** — a stage kit's `props[].model` names it.
