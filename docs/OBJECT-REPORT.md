# Object report — what is realistic, what is still drawn, and why

_Generated 2026-12-18 by `npm run content:objects` from `app/lessons/`, `app/stages/`, `app/assets/library.json` and the sidecars in `raw/`. Do not edit by hand._

## The short version

|  | Count |
|---|---|
| Models that lessons show | **333** |
| — realistic | **328** |
| — still drawn | **5** |
| Scenery models in the lands | 177 |
| — realistic | 143 |
| — still drawn, in lands that may be changed | 32 |
| Things built by code that stand in for a real thing | 9 |
| Things built by code that are meant to be simple | 63 |

## 1. Still to do

### Lesson models still drawn

| Model | Shown as | Source | Lessons |
|---|---|---|---|
| `realcauliflower7` |  | Made for this project — tools/build/cauliflower.py | eng-nur-vegetables |
| `realgenda` |  | Made for this project — tools/build/marigold.py | evs-ukg-flowers |
| `realimli` | Tamarind | Made for this project — tools/build/imli.py | hin-ukg-swar |
| `realrangoli` |  | Made for this project — tools/build/rangoli.py | evs-nur-festivals, evs-ukg-india-culture |
| `realyardwall` |  | Made for this project — tools/build/yardwall.py | math-lkg-open-close |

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
| `realgarland` | festivalyard |
| `realmudwall` | aangan |
| `realrangoli` | aangan |
| `realyardwall` | festivalyard, rooftop, townsquare |

### Built by code, standing in for a real thing

| What | Kinds | Lessons | Why it is still built by code |
|---|---|---|---|
| `anganwadi` |  | evs-nur-school-visit | _no reason recorded — add one to `tools/build/object-report.js`_ |
| `balloonstrings` |  | eng-nur-colors, eng-nur-colors-check | _no reason recorded — add one to `tools/build/object-report.js`_ |
| `boatman` |  | evs-ukg-river-crossing | _no reason recorded — add one to `tools/build/object-report.js`_ |
| `campfire` |  | evs-ukg-seasons, evs-ukg-snow-camp | Already a realistic fire: the builder places the `realbonfire` model and adds the flame. |
| `peacock` |  | evs-ukg-national-symbols | Three candidates (Sketchfab, Tripo, Meshy) stand in the demo; waiting for Manas to pick one. |
| `person` | girl, man, teacher, woman | evs-ukg-safe-touch | No free, realistic, Indian figure with a skeleton exists for these roles. Needs AI-made or paid models — a decision for Manas. |
| `riverboat` |  | evs-ukg-river-crossing | _no reason recorded — add one to `tools/build/object-report.js`_ |
| `schoolboard` |  | evs-nur-school-visit | _no reason recorded — add one to `tools/build/object-report.js`_ |
| `schoolteacher` |  | evs-nur-school-visit | _no reason recorded — add one to `tools/build/object-report.js`_ |

### Left alone on purpose

These drawn models appear only in the original scenes (farmyard, school, solar system), which stay as they are: `bigtree` (school), `shrub` (playground, school).

## 2. Realistic models that lessons show

328 models, all from Sketchfab, all CC-BY or CC0. Credits are in `docs/CREDITS.md`.

| Shown as | Model | Made by | Faces | Lessons |
|---|---|---|---|---|
| — | `realairplane` | manilov.ap | 14,156 | 2 |
| Crocodile | `realalligator` | Jeremy E. Grayson | 10,319 | 1 |
| Ambulance | `realambulance` | Daniel Zhabotinsky | 10,365 | 2 |
| Ant | `realant` | rayray | 6,464 | 2 |
| — | `realapatosaurus` | toro ardido modelos 3d | 9,002 | 1 |
| Apple | `realapple` | Meerschaum Digital | 2,472 | 11 |
| — | `realapplehalf` | ¡Jacques | 1,536 | 1 |
| — | `realapplewhole` | ¡Jacques | 3,136 | 3 |
| — | `realauto` | bhagathartworks | 8,128 | 4 |
| — | `realbadminton` | timmy | 7,121 | 1 |
| — | `realballoon` | Jeffrey | 9,982 | 1 |
| Banana | `realbanana` | Meerschaum Digital | 384 | 13 |
| — | `realbananaplant` | DJMiddi | 3,332 | 1 |
| — | `realbansuri` | VR Bro | 4,731 | 1 |
| — | `realbarn` | patrakeevasveta | 464 | 1 |
| — | `realbasket` | Incg5764 | 9,456 | 1 |
| — | `realbasketball` | HQ3DMOD | 6,066 | 1 |
| — | `realbasketlight` | Incg5764 | 3,308 | 3 |
| — | `realbeanseed` | VT Indigenous Community Garden Scans | 2,834 | 1 |
| Bear | `realbear` | WildMesh 3D | 7,508 | 3 |
| — | `realbicycle` | by__Rx | 13,769 | 2 |
| Banyan tree | `realbigjungletree` | Node_λrt | 8,257 | 2 |
| — | `realbirdtable` | tonyflanagan | 2,400 | 1 |
| — | `realblackballoonlight` | wildheart107 | 1,331 | 1 |
| — | `realblackcat` | Kinga Kroliczek | 12,844 | 1 |
| — | `realblueball` | TakeRefuge3D | 1,136 | 2 |
| — | `realblueballoon` | wildheart107 | 6,656 | 1 |
| — | `realblueballoonlight` | wildheart107 | 1,331 | 2 |
| — | `realboat` | TooManyDemons | 5,484 | 2 |
| Bone | `realbone` | Siesta | 732 | 1 |
| Book | `realbook` | Habib Siddick | 260 | 3 |
| Bottle | `realbottle` | Liam.Bailey | 5,374 | 1 |
| — | `realboulder` | Aparicio Silva 3D | 4,526 | 4 |
| Bow | `realbow` | D.Sergeeva | 5,376 | 1 |
| — | `realbowl` | mornaista | 4,864 | 3 |
| — | `realboy` | natasyaismail | 11,482 | 1 |
| Building | `realbrickshop` | Frid.blend | 1,868 | 2 |
| Bridge | `realbridge` | NoodlePoodle | 5,498 | 1 |
| — | `realbrinjal2` | buttr_toes | 1,884 | 3 |
| — | `realbrownballoonlight` | wildheart107 | 1,331 | 2 |
| — | `realbucket` | Ben Boyle | 952 | 2 |
| Buffalo | `realbuffalo` | kenchoo | 6,037 | 2 |
| — | `realbulldozer` | bertanbaday | 4,562 | 1 |
| Burger | `realburger` | darklord3d | 7,035 | 1 |
| Bus | `realbus` | own.guest | 3,434 | 7 |
| Butterfly | `realbutterfly` | TBnNepal | 1,696 | 1 |
| — | `realbutterfly2` | Rukh3D | 3,935 | 1 |
| — | `realcabbage` | Meerschaum Digital | 3,072 | 4 |
| Calf | `realcalf` | shikimika | 6,581 | 1 |
| — | `realcamel` | eb78 | 25,914 | 1 |
| — | `realcapsicum` | Lassi Kaukonen | 14,570 | 1 |
| — | `realcapsicumlight` | Lassi Kaukonen | 4,370 | 1 |
| — | `realcar` | Daniel Zhabotinsky | 9,009 | 3 |
| — | `realcarddiamond` | AnshiNoWara | 316 | 1 |
| — | `realcarrom` | Cybertron B-127 | 60 | 2 |
| Carrot | `realcarrot` | Meerschaum Digital | 1,920 | 5 |
| Carrot | `realcarrot2` | SuperMopsek | 458 | 5 |
| Cashew | `realcashew` | adityajaiswal9968 | 1,024 | 2 |
| Cat, Kitten | `realcat` | Evil_Katz | 4,053 | 7 |
| — | `realcattail` | AlkaliDragon | 785 | 1 |
| Chick | `realchick` | FourthGreen | 1,778 | 2 |
| — | `realchowki` | Blender3D | 940 | 8 |
| — | `realclaybowl` | Roxand | 4,896 | 1 |
| — | `realclock` | FelipeMSX | 798 | 1 |
| Fish | `realclownfish` | kenchoo | 1,605 | 4 |
| Coat | `realcoat` | 3DGunsmith | 14,344 | 1 |
| — | `realcobra` | Yanez Designs | 5,740 | 1 |
| — | `realcockroach2` | Drillimpact | 576 | 1 |
| Coconut | `realcoconut` | viettextures | 1,680 | 7 |
| — | `realcoconuthalf` | aniljaco | 7,531 | 1 |
| — | `realcookie` | Ole Gunnar Isager | 280 | 1 |
| Corn, Grain | `realcorn` | EdgarEncinas2022 | 13,778 | 2 |
| — | `realcorncob` | JhonnMere | 5,701 | 2 |
| Crab | `realcrab` | Bohdan Lvov | 3,082 | 2 |
| — | `realcrescent` | haero | 3,592 | 1 |
| — | `realcricketball` | TakeRefuge3D | 1,136 | 3 |
| — | `realcricketbat` | Rohit Pawar | 8,196 | 1 |
| Crow | `realcrow` | Alexei Ostapenko | 2,208 | 3 |
| Cup | `realcup` | Ole Gunnar Isager | 1,032 | 4 |
| Small drum | `realdamru` | Perfect 3D Assets | 11,174 | 1 |
| — | `realdeer` | WildMesh 3D | 5,216 | 3 |
| — | `realden` | meumh | 9,914 | 1 |
| Drum | `realdhol` | Dangor maina | 9,041 | 2 |
| — | `realdiamondkite` | PHAC | 4,120 | 2 |
| — | `realdice` | dez_z | 108 | 1 |
| — | `realdiya` | meenuchan | 8,808 | 1 |
| — | `realdiyaone` | meenuchan | 2,178 | 2 |
| Nurse | `realdoctor` | bachelorgkv | 10,637 | 3 |
| Dog | `realdog` | kenchoo | 6,326 | 11 |
| Dolphin | `realdolphin` | Allie2k | 1,416 | 3 |
| Donkey | `realdonkey` | WildMesh 3D | 6,954 | 1 |
| Door | `realdoor` | HASSAN | 3,728 | 4 |
| — | `realdooropen` | HASSAN | 3,728 | 1 |
| — | `realdragonfly` | 7SkyArtist | 7,911 | 1 |
| Duck | `realduck` | Nyilonelycompany | 4,165 | 6 |
| Eagle | `realeagle` | Asim3d | 3,858 | 2 |
| Egg | `realegg` | Bandit | 2,000 | 9 |
| — | `realeggplant` | negar | 7,193 | 1 |
| Elephant | `realelephant` |  | 4,806 | 10 |
| — | `realenvelope` | DrewA | 60 | 1 |
| — | `realfarmer` | saksham12x | 10,994 | 2 |
| — | `realfeather` | Incg5764 | 70 | 2 |
| — | `realfence` | trentspi | 88 | 1 |
| — | `realfir` | Sereib | 4,801 | 1 |
| — | `realfirefighter` | teacherap123 | 10,539 | 2 |
| Fire engine | `realfiretruck` | Phobos | 10,172 | 4 |
| — | `realflamingo` | kenchoo | 13,588 | 1 |
| — | `realflatsfive` | bean(alwayshasbean) | 518 | 1 |
| — | `realflatsfour` | fredbear1211 | 20,727 | 1 |
| — | `realflatsnine` | bean(alwayshasbean) | 469 | 1 |
| Grass | `realfodder` | NoodlePoodle | 2,320 | 1 |
| Fox | `realfox` | AnimalMesh 3D | 6,830 | 3 |
| Fruit | `realfruitbowl` | Meerschaum Digital | 10,410 | 5 |
| Cart | `realfruitcart` | KidBi-Gaming | 12,826 | 1 |
| — | `realgamla` | kj3987 | 2,976 | 1 |
| — | `realgift` | MaX3Dd | 2,762 | 3 |
| — | `realgiftpair` | Hatty | 1,176 | 1 |
| Giraffe | `realgiraffe` | BlueMesh | 3,542 | 5 |
| — | `realgirl` | abckidstv | 23,998 | 1 |
| Glasses | `realglasses` | Rendy K | 26,320 | 1 |
| — | `realgoalpost` | darineroar | 6,372 | 1 |
| Goat | `realgoat` | AnimalMesh 3D | 2,336 | 9 |
| Grasshopper | `realgrasshopper` | Pascal Chaumette | 1,666 | 2 |
| — | `realgreenapple` | fatihcanahisha | 2,592 | 3 |
| — | `realgreenballoon` | wildheart107 | 6,656 | 1 |
| — | `realgreenballoonlight` | wildheart107 | 1,331 | 2 |
| Python | `realgreensnake` | noahthepidge | 10,000 | 2 |
| — | `realguitar` | piscopancer | 6,268 | 1 |
| — | `realgulal` | CGS CREATOR | 4,560 | 1 |
| — | `realhandfan` | Alex Sanches | 4,048 | 1 |
| — | `realhandpump` | James Bayer | 5,194 | 1 |
| — | `realharmonium` | anandmohan662 | 19,303 | 1 |
| — | `realhaybale` | NoodlePoodle | 2,346 | 2 |
| — | `realheartballoon` | meowdiy | 410 | 1 |
| — | `realheartbox` | ByapY | 9,296 | 1 |
| — | `realheartcandy` | Nayuy 3D | 4,216 | 1 |
| Helicopter | `realhelicopter` | irs1182 | 9,613 | 3 |
| Hen | `realhen` | gettan | 4,016 | 16 |
| — | `realhibiscus` | _j.did | 10,776 | 1 |
| — | `realhighrise` | aitortilla01 | 3,627 | 1 |
| — | `realhive` | Tomas Rubianes | 2,280 | 1 |
| — | `realhockeyball` | TakeRefuge3D | 1,136 | 1 |
| — | `realhockeystick` | Selvaraj | 7,315 | 1 |
| Honey | `realhoney` | plaggy | 4,988 | 2 |
| Bee, Insect | `realhoneybee` | EsiHere | 2,482 | 4 |
| — | `realhoopstand` | Nimrod Assaf | 6,044 | 1 |
| Horse | `realhorse` |  | 7,068 | 8 |
| — | `realhouseflylight` | victorberdugo1 | 9,961 | 1 |
| Ice cream | `realicecream` | brendenfairchild | 1,558 | 3 |
| Igloo | `realigloo` | Vera4Art | 902 | 2 |
| — | `realjasmine` | SCADL & Co | 23,760 | 1 |
| Jeep | `realjeep` | DJMaesen | 9,207 | 1 |
| — | `realjellyfish` | n- | 12,256 | 1 |
| — | `realjuiceempty` | tvdn164 | 1,468 | 2 |
| Juice | `realjuicefull` | tvdn164 | 2,106 | 3 |
| Kangaroo | `realkangaroo` | pergamond | 5,409 | 1 |
| — | `realkennel` | donnichols | 1,346 | 1 |
| — | `realkid` | neshallads | 18,424 | 1 |
| Kite | `realkite` | Micheus | 11,780 | 3 |
| Insect | `realladybug` | plaggy | 2,146 | 2 |
| — | `reallantern` | Kemo graphics | 5,996 | 1 |
| Lemon | `reallemon` | Meerschaum Digital | 896 | 3 |
| Lion | `reallion` | Tarun.Teja | 5,784 | 7 |
| — | `reallizard` | Froggreen | 6,786 | 1 |
| Lollipop | `reallollipop` | AT design studio | 6,886 | 1 |
| Lotus | `reallotus` | mycmware | 2,879 | 6 |
| — | `realman` | Nodeaxis Interactive | 10,007 | 1 |
| Mango | `realmango` | Meerschaum Digital | 1,856 | 9 |
| Forest | `realmangotree` | ASMA3D | 4,287 | 3 |
| — | `realmangotreefar` | ASMA3D | 742 | 1 |
| — | `realmelonslice` | sv1nks | 10,394 | 1 |
| — | `realmetrotrain` | n-malmberg | 4,164 | 2 |
| Milk | `realmilkbottle` | iKamik | 2,996 | 2 |
| Milk | `realmilkbowl` | mornaista | 1,246 | 1 |
| Milk | `realmilkglass` | DRSJir | 3,276 | 1 |
| — | `realmirror` | marcomiceli29 | 714 | 1 |
| Monkey | `realmonkey` | iRahulRajput | 3,416 | 4 |
| — | `realmoon` | Atraxium | 1,060 | 1 |
| Mortar | `realmortar` | Teslov | 528 | 1 |
| — | `realmosquito2` | adarshktk | 6,518 | 1 |
| — | `realmudhouse` | Game developer | 256 | 2 |
| — | `realmug` | yazz88 | 2,528 | 1 |
| — | `realnamaste` | dk8026854 | 11,741 | 1 |
| Nest | `realnest` | ToxaGrom | 5,266 | 3 |
| Octopus | `realoctopus` | Rieleto | 6,766 | 2 |
| — | `realofficeblock` | aitortilla01 | 1,893 | 1 |
| — | `realoldhouse` | nayan pachori | 1,119 | 1 |
| Onion | `realonion` | epipolar | 1,500 | 1 |
| Orange | `realorange` | Meerschaum Digital | 768 | 10 |
| — | `realorangeballoon` | wildheart107 | 6,656 | 1 |
| — | `realorangeballoonlight` | wildheart107 | 1,331 | 2 |
| Owl | `realowl` | Innovation Studio | 7,328 | 4 |
| — | `realpachy` | Ferocious Industries | 7,831 | 1 |
| — | `realpalm` | 00amza | 1,812 | 1 |
| — | `realpalmfar` | Next Spring | 7,056 | 1 |
| — | `realpalms` | evolveduk | 6,630 | 1 |
| — | `realpapaya` | ScanWOW.com - Free 3D Scans | 1,096 | 1 |
| — | `realparasaur` | kenchoo | 8,504 | 1 |
| — | `realparkbench` | MaX3Dd | 1,640 | 1 |
| Parrot | `realparrot` | kenchoo | 2,162 | 3 |
| Blue balloon | `realpartyballoon` | wildheart107 | 6,656 | 3 |
| — | `realpartyhat` | ayumi ikeda | 400 | 1 |
| — | `realpatang` | PHAC | 4,120 | 1 |
| — | `realpearhalf` | Akiko_NAKAMURA | 7,500 | 1 |
| — | `realpearwhole` | koyama | 5,846 | 1 |
| — | `realpenguin` | Major | 4,124 | 1 |
| — | `realphone` | kimmy.k | 1,868 | 1 |
| — | `realpiano` | Bora Özakaltun | 2,677 | 1 |
| Pigeon | `realpigeon` | AnimalMesh 3D | 3,452 | 1 |
| — | `realpigeon2` | kenchoo | 6,928 | 2 |
| — | `realpiggybank` | noitamina_ | 10,988 | 1 |
| — | `realpineapple` | JFN | 6,212 | 1 |
| — | `realpinkballoon` | wildheart107 | 6,656 | 1 |
| — | `realpinkballoonlight` | wildheart107 | 1,331 | 2 |
| Donut | `realpinkdonut` | 3Deez | 4,720 | 2 |
| — | `realpizzaslice` | Aaron XR Dev | 818 | 2 |
| Plate | `realplate` | EmilSan08 | 4,416 | 2 |
| — | `realpolice` | Polymount | 11,109 | 1 |
| Police car | `realpolicecar` | Daniel Zhabotinsky | 9,725 | 2 |
| Pomegranate | `realpomegranate` | YuriyF | 3,396 | 2 |
| — | `realpopsicle` | sv1nks | 6,302 | 2 |
| — | `realpostbox` | TaylorB04 | 1,593 | 1 |
| — | `realpostman` | Nodeaxis Interactive | 10,372 | 2 |
| — | `realpot` | plaggy | 1,675 | 1 |
| — | `realpotato` | Meerschaum Digital | 768 | 1 |
| Flowerpot | `realpottedplant` | attben | 767 | 1 |
| — | `realpteranodon` | Chistodrako._. | 5,397 | 1 |
| Pumpkin | `realpumpkin` | Meerschaum Digital | 1,088 | 4 |
| Puppy | `realpuppy` | kenchoo | 5,936 | 1 |
| — | `realpurpleballoon` | wildheart107 | 6,656 | 1 |
| — | `realpurpleballoonlight` | wildheart107 | 1,331 | 2 |
| — | `realpurplegrapes` | rentless | 22,074 | 3 |
| — | `realpurplekite` | PHAC | 4,120 | 1 |
| Queen | `realqueen` | Amine Hosseini | 6,126 | 1 |
| Rabbit | `realrabbit` | AnimalMesh 3D | 4,916 | 5 |
| — | `realracket` | Yanez Designs | 9,627 | 1 |
| — | `realraptor` | Ferocious Industries | 6,788 | 1 |
| — | `realredball` | TakeRefuge3D | 1,136 | 1 |
| Red balloon | `realredballoon` | wildheart107 | 6,656 | 7 |
| — | `realredballoonlight` | wildheart107 | 1,331 | 2 |
| — | `realredonion` | Meerschaum Digital | 660 | 2 |
| — | `realredstar` | AyoubBani | 260 | 1 |
| — | `realreeds` | Nicholas-3D | 1,619 | 1 |
| Rhino | `realrhino` | LasquetiSpice | 6,482 | 4 |
| — | `realrhinobeetle` | aaadragon | 4,136 | 1 |
| Sage | `realrishi` | bikramthapa | 4,060 | 1 |
| — | `realroadlight` | barbodoji | 2,985 | 1 |
| Rocket | `realrocket` | farooq.smurf | 11,280 | 2 |
| — | `realrose` | Julialovehearts | 9,879 | 1 |
| — | `realrug` | zhya | 12 | 1 |
| — | `realsailboat` | Sergei | 2,532 | 1 |
| Salt | `realsaltshaker` | Yanez Designs | 1,866 | 1 |
| — | `realsamosa` | ScanWOW.com - Free 3D Scans | 374 | 1 |
| — | `realsareewoman` | dk8026854 | 15,000 | 1 |
| — | `realschoolbus` | Macaroni | 16,149 | 1 |
| — | `realseahorse` | Jimmy Gunawan | 4,508 | 1 |
| — | `realseesawtipped` | LostBoyz2078 | 1,376 | 2 |
| — | `realseesawwood` | LostBoyz2078 | 1,376 | 1 |
| Sharbat | `realsharbat` | tvdn164 | 2,106 | 1 |
| — | `realshark` | Sealife Fan 3 | 3,690 | 1 |
| Lamb, Sheep | `realsheep` | kenchoo | 2,290 | 5 |
| Ship | `realship` | akbunnyz | 7,378 | 4 |
| — | `realshuttle` | Alex Petuhov | 7,094 | 2 |
| — | `realsitar` | boogie4631 | 3,162 | 1 |
| — | `realsnowman` | alixor22 | 8,892 | 2 |
| — | `realsoccerball` | typhomnt | 7,044 | 9 |
| — | `realsoup` | mornaista | 4,894 | 1 |
| Sparrow | `realsparrow` | AnimalMesh 3D | 2,145 | 1 |
| — | `realsparrow2` | zebrovaya amadina | 9,967 | 2 |
| Spinning top | `realspinningtop` | Lillya | 2,528 | 1 |
| Spoon | `realspoon` | Fridge | 1,056 | 2 |
| — | `realsprout` | Miss Molly | 1,104 | 1 |
| — | `realstar` | QuantumBerry | 5,456 | 2 |
| Starfish | `realstarfish` | Rigsters | 6,039 | 3 |
| — | `realstegosaurus` | Ferocious Industries | 9,919 | 1 |
| — | `realstethoscope` | Vera4Art | 7,736 | 1 |
| — | `realstrawberry` | Nik | 4,510 | 2 |
| — | `realstump2` | Aartee | 1,072 | 1 |
| Sugarcane | `realsugarcane` | rbkavin | 20,694 | 1 |
| Flower | `realsunflower` | zvanstone | 1,008 | 3 |
| — | `realtabla` | 868nabeel | 6,538 | 2 |
| Tap | `realtap` | Shahriar Shahrabi | 7,050 | 1 |
| — | `realteacher` | Nodeaxis Interactive | 10,551 | 2 |
| — | `realteacup` | Plankius | 1,440 | 2 |
| — | `realtealballoon` | wildheart107 | 6,656 | 1 |
| — | `realteddy` | andree | 6,371 | 1 |
| Ball | `realtennisball` | Tentrox | 1,520 | 8 |
| — | `realtent` | Tactical_Beard | 553 | 1 |
| House | `realthatchhouse` | Kabir1573 | 4,100 | 4 |
| Tiger | `realtiger` | Blender Artist | 4,650 | 5 |
| Tomato | `realtomato` | JuanG3D | 5,596 | 5 |
| Tomato | `realtomato2` | Aparicio Silva 3D | 1,190 | 4 |
| — | `realtomatoflower` | zyulfikar | 1,170 | 1 |
| — | `realtomatoplant` | zyulfikar | 17,318 | 1 |
| — | `realtractor` | le0tard | 9,997 | 2 |
| Train | `realtrain` | Simon Pasi | 18,822 | 2 |
| — | `realtrex` | LasquetiSpice | 8,356 | 1 |
| — | `realtriceratops` | kenchoo | 8,477 | 1 |
| — | `realtrumpet` | Charlie Tinley | 7,636 | 1 |
| — | `realtrunklog` | matousekfoto | 7,998 | 1 |
| — | `realturbanman` | Yash. | 12,498 | 1 |
| Turtle | `realturtle` | Eloi | 6,876 | 5 |
| — | `realtyre` | SusanKing | 9,516 | 1 |
| Umbrella | `realumbrella` | stealth86 | 3,832 | 3 |
| Van | `realvan` | Daniel Zhabotinsky | 6,963 | 1 |
| — | `realverandahouse` | nayan pachori | 1,929 | 2 |
| Violin | `realviolin` | RafalTlalka | 14,614 | 2 |
| — | `realwashline` | Daniela Huerfano | 7,202 | 1 |
| Water | `realwashtub` | plaggy | 3,272 | 3 |
| Watermelon | `realwatermelon` | Meerschaum Digital | 768 | 6 |
| Whale | `realwhale` | pepetrincado | 9,280 | 3 |
| — | `realwhiteballoonlight` | wildheart107 | 1,331 | 1 |
| — | `realwicket` | Ahmad Gujjar | 9,440 | 1 |
| — | `realwindow` | GameAssetsFin | 522 | 1 |
| Woman | `realwoman` | dk8026854 | 11,742 | 2 |
| — | `realwoodgate` | adam127 | 520 | 1 |
| — | `realwoodgateopen` | adam127 | 500 | 1 |
| — | `realwoodplatform` | RyanBlack | 292 | 1 |
| — | `realwoodtable` | MaX3Dd | 1,276 | 2 |
| — | `realxmastree` | Julia Lemke | 14,658 | 1 |
| Xylophone | `realxylophone` | Brian Trepanier | 15,382 | 1 |
| Yak | `realyak` | toro ardido modelos 3d | 5,938 | 2 |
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
| `cosybarrels` | cosyfarm |
| `cosycrate` | cosyfarm |
| `cosyhay` | cosyfarm |
| `cosyhaystack` | cosyfarm |
| `cosywagon` | cosyfarm |
| `cosywell` | cosyfarm |
| `didi2` | classroom |
| `realauto` | townsquare |
| `realbamboo` | birdgarden, jungle, river, villageedge, vivarium |
| `realbananaplant` | aangan, chaupal, festivalyard, homeyard, jungle, pondside, river, seasonmeadow, villageedge, washroom |
| `realbandstand` | musicpark, sizepark, sportsground |
| `realbarn` | rainmeadow, vegbed, vegfarm |
| `realbasketlight` | playroom |
| `realbeetroot` | cosyfarm |
| `realbicyclelight` | melaground |
| `realbigjungletree` | jungle, outdoor, river, sizepark, sportsground, villageedge |
| `realbirdbath` | birdgarden, birdlake |
| `realbirdtable` | birdgarden |
| `realblockcastle` | playroom |
| `realblueballoonlight` | melaground |
| `realboulder` | birdgarden, birdlake, dinopark, farmyard, flowergarden, gardenbed, gardenstand, jungle, outdoor, pondside, rainmeadow, seabed, villageedge, vivarium |
| `realboyfar` | india, river |
| `realbrickshop` | townsquare |
| `realbridge` | river |
| `realbrinjal2` | cosyfarm |
| `realbucket` | aangan, homeyard, washroom |
| `realbusshelter` | lakeroad |
| `realcarrot2` | cosyfarm, habithome |
| `realcat` | familyhome |
| `realcattail` | birdlake, countryside, pondside, water |
| `realchaatcart` | townsquare |
| `realchaatcartlight` | melaground |
| `realcharpai` | aangan, familyhome, river, rooftop |
| `realchowki` | melaground, playroom |
| `realclaypot` | aangan, chaupal, outdoor |
| `realcliff` | lakeroad |
| `realclock` | brightclassroom, familyhome |
| `realcoralpiece` | seabed |
| `realcoralpurple` | seabed |
| `realcoralred` | seabed |
| `realcorncob` | cosyfarm |
| `realdaisies` | sizepark |
| `realdiamondkite` | rooftop |
| `realdiamondkitelight` | playroom |
| `realdoor` | festivalyard |
| `realdooropen` | habithome |
| `realduck` | pondside, river, water |
| `realfairtent` | melaground |
| `realfence` | birdgarden, chaupal, countryside, farmyard, flowergarden, gardenbed, gardenstand, homeyard, outdoor, paradeground, rainmeadow, seasonmeadow, sizepark, sportsground, villageedge, washroom |
| `realfern` | birdgarden, dinopark, flowergarden, forest, gardenbed, gardenstand, jungle, rainmeadow, villageedge, vivarium |
| `realfir` | snow, snowcamp |
| `realflatsfive` | rooftop |
| `realflatsfour` | rooftop |
| `realflatsnine` | rooftop |
| `realfruitbowl` | habithome |
| `realfruitcart` | bazaar, fruitmarket |
| `realgiantwheel` | melaground |
| `realgiftpair` | playroom |
| `realgiraffe` | playroom |
| `realgirlfar` | india, river |
| `realgreenballoonlight` | melaground |
| `realhandpump` | aangan, chaupal, homeyard, townsquare, washroom |
| `realhaybale` | aangan, countryside, outdoor, rainmeadow, seasonmeadow, vegbed, vegfarm, villageedge |
| `realhighrise` | rooftop |
| `realjetty` | lakeroad |
| `realjunglefull` | dinopark |
| `realjungletree` | forest |
| `realkidstable` | playroom |
| `reallighthouse` | lakeroad |
| `reallotus` | birdgarden, birdlake, flowergarden, gardenbed, gardenstand, pondside, rainmeadow, vivarium, water |
| `realman` | india |
| `realmangotree` | anganwadi, birdgarden, birdlake, brightclassroom, chaupal, countryside, familyhome, festivalyard, flowergarden, gardenbed, gardenstand, habithome, homeyard, lakeroad, musicpark, outdoor, paradeground, pondside, rainmeadow, seasonmeadow, sizepark, sportsground, townsquare, villagecity, villageedge, washroom, water |
| `realmangotreefar` | washroom |
| `realmarigold` | festivalyard, homeyard, sizepark |
| `realmarketstall` | bazaar, fruitmarket |
| `realmathsroom` | numberland, numberopen |
| `realmicstand` | musicpark, paradeground |
| `realmudhouse` | aangan, anganwadi, chaupal, festivalyard, homeyard, lakeroad, outdoor, river, townsquare, villageedge |
| `realmug` | washroom |
| `realnest` | dinopark |
| `realoak` | farmyard, forest, maidan, playground |
| `realoakfull` | dinopark |
| `realofficeblock` | rooftop |
| `realoldchest` | playroom, seabed |
| `realoldhouse` | townsquare |
| `realorangeballoonlight` | melaground |
| `realpalm` | dinopark, lakeroad, river, road, street, townsquare |
| `realpalms` | river |
| `realpalmtree` | bazaar, beach, fruitmarket |
| `realparkbench` | flowergarden, gardenbed, gardenstand, lakeroad, sizepark, sportsground, townsquare |
| `realpaspeaker` | musicpark, paradeground |
| `realpatanglight` | playroom |
| `realpeak` | snow, snowcamp |
| `realpiano` | playroom |
| `realpinkballoonlight` | melaground |
| `realplasticchair` | musicpark, paradeground, rooftop |
| `realplayroom` | playroom |
| `realpottedpalm` | vivarium, washroom |
| `realpottedplant` | familyhome, homeyard, paradeground, rooftop, washroom |
| `realpurplekitelight` | playroom |
| `realradish` | cosyfarm |
| `realrange` | snow, snowcamp |
| `realredballoonlight` | melaground |
| `realroadlight` | lakeroad |
| `realrocks` | birdlake, dinopark, forest, jungle, lakeroad, pondside, seabed, villageedge, vivarium |
| `realrubberduck` | habithome |
| `realrug` | habithome, musicpark, numberland, numberopen, playroom |
| `realscarecrow` | vegbed, vegfarm |
| `realseaanchor` | seabed |
| `realseaweed` | seabed |
| `realsheep` | rainmeadow, seasonmeadow |
| `realshell` | beach |
| `realshophouse` | townsquare |
| `realsnakeplant` | festivalyard, habithome, townsquare, vivarium |
| `realstarfish` | beach |
| `realstump2` | birdgarden, flowergarden, vivarium |
| `realstumps` | dinopark |
| `realsunflower` | birdgarden, rainmeadow, sizepark, washroom |
| `realswingride` | melaground |
| `realteddy` | playroom |
| `realteddylight` | playroom |
| `realthatchhouse` | aangan, anganwadi, chaupal, countryside, homeyard, lakeroad, outdoor, pondside, river, seasonmeadow, villageedge, washroom |
| `realtomato2` | cosyfarm, habithome |
| `realtoyshelf` | habithome |
| `realtractor` | vegbed, vegfarm |
| `realumbrella` | bazaar |
| `realvegrack` | bazaar, vegbed, vegfarm |
| `realverandahouse` | aangan, chaupal, river, townsquare |
| `realvolcano` | dinopark |
| `realwashbasin` | washroom |
| `realwashline` | homeyard, rooftop, washroom |
| `realwatertank` | rooftop |
| `realwheelbarrow` | rainmeadow, vegbed, vegfarm, villageedge |
| `realwindow` | brightclassroom, familyhome, habithome |
| `realwoman` | india |
| `realwoodbench` | chaupal, festivalyard, india, musicpark, rainmeadow, washroom |
| `realwoodgate` | aangan |
| `realwoodplatform` | gardenstand, musicpark, paradeground, washroom |
| `realwoodtable` | bazaar, fruitmarket, habithome |
| `realyellowballoonlight` | melaground |
| `shed` | farmyard |

## 4. Built by code, and meant to be simple

`bodychild`, `boldline`, `boxcover`, `bubblering`, `bubbletrail`, `building`, `countboard`, `countlit`, `drifts`, `drips`, `feathers`, `fieldsbelow`, `fireflies`, `flagpole`, `footprints`, `fossil`, `glasstub`, `glyph`, `grain`, `gridlit`, `gridsign`, `icebergs`, `lavashow`, `letter3d`, `nightfall`, `numbertile`, `orrery`, `overcast`, `paintpot`, `pairlit`, `partarrow`, `partring`, `path`, `pennant`, `planet`, `rainbowband`, `rainfall`, `reptileboards`, `ribbonbelow`, `ripple`, `rootgrow`, `shape`, `shapepiece`, `shootgrow`, `snowfall`, `snowfloor`, `soiltop`, `splash`, `starline`, `steam`, `stormcloud`, `sumsign`, `sun`, `sunglow`, `tensrack`, `tenstray`, `wake`, `waterbody`, `waterround`, `watertop`, `wheatfield`, `wordcard`, `worship`.

## 5. Model files nothing shows

217 files. Some are used by a builder or a demo rather than named in a lesson; the rest are spare, kept in case a new lesson wants them.

`airplane`, `ambulance`, `ant`, `apple`, `applehalf`, `banana`, `basketball`, `bear`, `bee`, `beetroot`, `bicycle`, `boat`, `bread`, `brinjal`, `broccoli`, `bull`, `bus`, `butterfly`, `cabbage`, `cake`, `capsicum`, `car`, `carrot`, `cat`, `caterpillar`, `cauliflower`, `cheetah`, `cherries`, `chilli`, `church`, `cockroach`, `coconut`, `coconuthalf`, `corn`, `cosybed`, `cosycarrot`, `cosycarrotleaf`, `cosycarrotroot`, `cosycorn`, `cosycornpart`, `cosyfarm`, `cosyfence`, `cosyfenceb`, `cosyflowera`, `cosyflowerb`, `cosyflowerc`, `cosyfoliage`, `cosygrass`, `cosyladder`, `cosyonion`, `cosyonionpart`, `cosypeas`, `cosypotato`, `cosypotatoleaf`, `cosypotatopart`, `cosypumpkin`, `cosypumpkinpart`, `cosystick`, `cosytomato`, `cosytomatohead`, `cosytomatoleaf`, `cosywheat`, `cow`, `crab`, `crocodile`, `crow`, `daisy`, `dog`, `dolphin`, `dragonfly`, `drum`, `duck`, `dumptruck`, `eagle`, `egg`, `elephant`, `fence`, `fish`, `flute`, `fox`, `giraffe`, `goat`, `grapes`, `grass`, `grasshopper`, `guitar`, `helicopter`, `hen`, `hippo`, `horse`, `housefly`, `icecream`, `jeep`, `jellyfish`, `kangaroo`, `kitbridge`, `kitcliff`, `kitcliffslope`, `kitclifftop`, `kite`, `kitriverbend`, `kitwaterfall`, `ladybug`, `lemon`, `lemonhalf`, `lion`, `milk`, `monkey`, `motorcycle`, `mouse`, `mug`, `mushroom`, `nest`, `onion`, `orange`, `owl`, `panda`, `parrot`, `peacockmeshy`, `peacocksketchfab`, `peacocktripo`, `pear`, `pearhalf`, `penguin`, `piano`, `pig`, `pineapple`, `pizza`, `plate`, `policecar`, `pot`, `pumpkin`, `racket`, `radish`, `realautolight`, `realbasketballlight`, `realbee`, `realbonfire`, `realbrinjal`, `realbrushpaste`, `realbulldozerlight`, `realbuslight`, `realcandybar`, `realcarlight`, `realcauliflower`, `realclothstall`, `realcomb`, `realcoralorange`, `realdidi`, `realdonut`, `realduckplush`, `realfairstall`, `realfirfar`, `realfries`, `realgiftlight`, `realglass`, `realgrapes`, `realgrass`, `realhousefly`, `realjuice`, `realjungletreefar`, `realmesa`, `realmilkcarton`, `realoakfar`, `realpear`, `realpurpleflower`, `realrockinghorse`, `realschoolboy`, `realschoolgirl`, `realseaweedclump`, `realsoap`, `realsodacan`, `realstackrings`, `realtoothbrush`, `realtowel`, `realtoybricks`, `realtoycar`, `realtoyrobot`, `realtoytrain`, `realtree`, `realtrumpetlight`, `realwoodtrain`, `rhino`, `rock`, `rocket`, `rose`, `sailboat`, `schoolbag`, `scooter`, `seal`, `shark`, `sheep`, `ship`, `snail`, `sparrow`, `spider`, `spoon`, `squirrel`, `starfish`, `strawberry`, `sunflower`, `taxi`, `tennisball`, `tiger`, `tomato`, `train`, `truck`, `trumpet`, `tulip`, `turtle`, `violin`, `wateringcan`, `watermelon`, `whale`, `wolf`, `yarn`, `zebra`

## How the numbers are made

- **Realistic** — the model's sidecar in `raw/` says it came from Sketchfab.
- **Drawn** — any other model file (Poly Pizza, Kenney, Poly Haven low-poly).
- **Shown** — a lesson's `objects[].model` names it. Demo lessons are left out.
- **Scenery** — a stage kit's `props[].model` names it.
