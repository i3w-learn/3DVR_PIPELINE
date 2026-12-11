# Object report — what is realistic, what is still drawn, and why

_Generated 2026-12-11 by `npm run content:objects` from `app/lessons/`, `app/stages/`, `app/assets/library.json` and the sidecars in `raw/`. Do not edit by hand._

## The short version

|  | Count |
|---|---|
| Models that lessons show | **262** |
| — realistic | **260** |
| — still drawn | **2** |
| Scenery models in the lands | 101 |
| — realistic | 68 |
| — still drawn, in lands that may be changed | 29 |
| Things built by code that stand in for a real thing | 7 |
| Things built by code that are meant to be simple | 44 |

## 1. Still to do

### Lesson models still drawn

| Model | Shown as | Source | Lessons |
|---|---|---|---|
| `realcauliflower7` |  | Made for this project — tools/build/cauliflower.py | eng-nur-vegetables |
| `realrangoli` |  | Made for this project — tools/build/rangoli.py | evs-nur-festivals |

### Scenery still drawn

| Model | Lands |
|---|---|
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
| `realyardwall` | festivalyard |

### Built by code, standing in for a real thing

| What | Kinds | Lessons | Why it is still built by code |
|---|---|---|---|
| `campfire` |  | evs-ukg-seasons, evs-ukg-snow-camp | Already a realistic fire: the builder places the `realbonfire` model and adds the flame. |
| `door` |  | math-lkg-open-close | It opens and shuts in the lesson, which the code does. A downloaded door would not move. |
| `flower` | marigold | evs-ukg-flowers | Marigold only: no free realistic marigold under 100,000 faces. |
| `gate` |  | math-lkg-open-close | It opens and shuts in the lesson, which the code does. A downloaded gate would not move. |
| `peacock` |  | evs-ukg-national-symbols | Three candidates (Sketchfab, Tripo, Meshy) stand in the demo; waiting for Manas to pick one. |
| `person` | child, farmer, girl, man, postman, teacher, villager, woman | eng-lkg-myself, evs-lkg-community-helpers, evs-lkg-professions, evs-ukg-india-culture, evs-ukg-river-crossing, evs-ukg-safe-touch | No free, realistic, Indian figure with a skeleton exists for these roles. Needs AI-made or paid models — a decision for Manas. |
| `stall` |  | evs-lkg-market | The fruit and vegetables stand on its counter; a different stall would leave them in mid-air. |

### Left alone on purpose

These drawn models appear only in the original scenes (farmyard, school, solar system), which stay as they are: `bigtree` (farmyard, playground, school), `fence` (farmyard), `rock` (farmyard), `shrub` (playground, school).

## 2. Realistic models that lessons show

260 models, all from Sketchfab, all CC-BY or CC0. Credits are in `docs/CREDITS.md`.

| Shown as | Model | Made by | Faces | Lessons |
|---|---|---|---|---|
| Aeroplane | `realairplane` | manilov.ap | 14,156 | 2 |
| Ambulance | `realambulance` | Daniel Zhabotinsky | 10,365 | 2 |
| Ant | `realant` | rayray | 6,464 | 2 |
| Apatosaurus | `realapatosaurus` | toro ardido modelos 3d | 9,002 | 1 |
| Apple, Floats | `realapple` | Meerschaum Digital | 2,472 | 9 |
| Half | `realapplehalf` | ¡Jacques | 1,536 | 1 |
| Whole | `realapplewhole` | ¡Jacques | 3,136 | 3 |
| Auto | `realauto` | bhagathartworks | 8,128 | 2 |
| Racket | `realbadminton` | timmy | 7,121 | 1 |
| Balloon | `realballoon` | Jeffrey | 9,982 | 1 |
| Banana | `realbanana` | Meerschaum Digital | 384 | 11 |
| — | `realbansuri` | VR Bro | 4,731 | 1 |
| Shed | `realbarn` | patrakeevasveta | 464 | 1 |
| — | `realbasket` | Incg5764 | 9,456 | 1 |
| Basketball | `realbasketball` | HQ3DMOD | 6,066 | 1 |
| — | `realbasketlight` | Incg5764 | 3,308 | 2 |
| Bear | `realbear` | WildMesh 3D | 7,508 | 2 |
| Bee, Insect | `realbee` | 7SkyArtist | 5,726 | 3 |
| Beetroot | `realbeetroot` | Bsmercantile5 | 9,994 | 1 |
| Bicycle | `realbicycle` | by__Rx | 13,769 | 2 |
| — | `realbirdtable` | tonyflanagan | 2,400 | 1 |
| — | `realblackcat` | Kinga Kroliczek | 12,844 | 1 |
| Boat | `realboat` | TooManyDemons | 5,484 | 3 |
| Bone | `realbone` | Siesta | 732 | 1 |
| Book | `realbook` | Habib Siddick | 260 | 2 |
| Bottle | `realbottle` | Liam.Bailey | 5,374 | 1 |
| — | `realboulder` | Aparicio Silva 3D | 4,526 | 3 |
| Bowl, Empty | `realbowl` | mornaista | 4,864 | 2 |
| Bridge | `realbridge` | NoodlePoodle | 5,498 | 1 |
| Brinjal | `realbrinjal` | Meerschaum Digital | 2,432 | 3 |
| — | `realbrinjal2` | buttr_toes | 1,884 | 1 |
| — | `realbrushpaste` | Res1n | 2,688 | 1 |
| — | `realbucket` | Ben Boyle | 952 | 2 |
| Buffalo | `realbuffalo` | kenchoo | 6,037 | 1 |
| Bulldozer | `realbulldozer` | bertanbaday | 4,562 | 1 |
| Burger | `realburger` | darklord3d | 7,035 | 1 |
| Bus | `realbus` | own.guest | 3,434 | 3 |
| Butterfly | `realbutterfly` | TBnNepal | 1,696 | 1 |
| — | `realbutterfly2` | Rukh3D | 3,935 | 1 |
| Cabbage | `realcabbage` | Meerschaum Digital | 3,072 | 4 |
| Calf | `realcalf` | shikimika | 6,581 | 1 |
| Rajasthan | `realcamel` | eb78 | 25,914 | 1 |
| Candy | `realcandybar` | Blender3D | 1,304 | 1 |
| — | `realcapsicum` | Lassi Kaukonen | 14,570 | 1 |
| — | `realcapsicumlight` | Lassi Kaukonen | 4,370 | 1 |
| Car | `realcar` | Daniel Zhabotinsky | 9,009 | 3 |
| Red diamond | `realcarddiamond` | AnshiNoWara | 316 | 1 |
| Carrom board | `realcarrom` | Cybertron B-127 | 60 | 2 |
| Carrot | `realcarrot` | Meerschaum Digital | 1,920 | 7 |
| — | `realcarrot2` | SuperMopsek | 458 | 2 |
| Cashew nut | `realcashew` | adityajaiswal9968 | 1,024 | 1 |
| Cat, Kitten | `realcat` | Evil_Katz | 4,053 | 6 |
| Chick | `realchick` | FourthGreen | 1,778 | 1 |
| — | `realchowki` | Blender3D | 940 | 1 |
| Clock | `realclock` | FelipeMSX | 798 | 1 |
| Fish | `realclownfish` | kenchoo | 1,605 | 3 |
| Cobra | `realcobra` | Yanez Designs | 5,740 | 1 |
| — | `realcockroach2` | Drillimpact | 576 | 1 |
| Floats, Kerala, Whole | `realcoconut` | viettextures | 1,680 | 6 |
| Half | `realcoconuthalf` | aniljaco | 7,531 | 1 |
| — | `realcomb` | plaggy | 1,308 | 1 |
| Biscuit | `realcookie` | Ole Gunnar Isager | 280 | 1 |
| Corn, Grain | `realcorn` | EdgarEncinas2022 | 13,778 | 4 |
| — | `realcorncob` | JhonnMere | 5,701 | 1 |
| Crab | `realcrab` | Bohdan Lvov | 3,082 | 2 |
| — | `realcrescent` | haero | 3,592 | 1 |
| Ball | `realcricketball` | TakeRefuge3D | 1,136 | 3 |
| Bat | `realcricketbat` | Rohit Pawar | 8,196 | 1 |
| Crow | `realcrow` | Alexei Ostapenko | 2,208 | 3 |
| Cup | `realcup` | Ole Gunnar Isager | 1,032 | 3 |
| — | `realdeer` | WildMesh 3D | 5,216 | 3 |
| Den | `realden` | meumh | 9,914 | 1 |
| — | `realdhol` | Dangor maina | 9,041 | 1 |
| Kite | `realdiamondkite` | PHAC | 4,120 | 2 |
| Dice | `realdice` | dez_z | 108 | 1 |
| — | `realdiya` | meenuchan | 8,808 | 1 |
| — | `realdiyaone` | meenuchan | 2,178 | 1 |
| Doctor, Nurse | `realdoctor` | bachelorgkv | 10,637 | 3 |
| Dog | `realdog` | kenchoo | 6,326 | 9 |
| Dolphin | `realdolphin` | Allie2k | 1,416 | 3 |
| Donkey | `realdonkey` | WildMesh 3D | 6,954 | 1 |
| Donut | `realdonut` | JoelHdez | 20,348 | 1 |
| Door | `realdoor` | HASSAN | 3,728 | 2 |
| — | `realdragonfly` | 7SkyArtist | 7,911 | 1 |
| Duck | `realduck` | Nyilonelycompany | 4,165 | 4 |
| Eagle | `realeagle` | Asim3d | 3,858 | 2 |
| Egg, Sinks | `realegg` | Bandit | 2,000 | 8 |
| — | `realeggplant` | negar | 7,193 | 1 |
| Elephant | `realelephant` |  | 4,806 | 8 |
| Letter | `realenvelope` | DrewA | 60 | 1 |
| — | `realfeather` | Incg5764 | 70 | 2 |
| Pine tree | `realfir` | Sereib | 4,801 | 1 |
| Firefighter | `realfirefighter` | teacherap123 | 10,539 | 2 |
| Fire engine | `realfiretruck` | Phobos | 10,172 | 3 |
| — | `realflamingo` | kenchoo | 13,588 | 1 |
| Grass | `realfodder` | NoodlePoodle | 2,320 | 1 |
| Fox | `realfox` | AnimalMesh 3D | 6,830 | 3 |
| Fries | `realfries` | Emm | 8,833 | 1 |
| — | `realfruitbowl` | Meerschaum Digital | 10,410 | 2 |
| — | `realgift` | MaX3Dd | 2,762 | 3 |
| — | `realgiftpair` | Hatty | 1,176 | 1 |
| Giraffe | `realgiraffe` | BlueMesh | 3,542 | 5 |
| Empty | `realglass` | AleixoAlonso | 1,468 | 2 |
| Goat | `realgoat` | AnimalMesh 3D | 2,336 | 8 |
| Grasshopper | `realgrasshopper` | Pascal Chaumette | 1,666 | 2 |
| — | `realgreenapple` | fatihcanahisha | 2,592 | 2 |
| Snake | `realgreensnake` | noahthepidge | 10,000 | 1 |
| — | `realguitar` | piscopancer | 6,268 | 1 |
| — | `realgulal` | CGS CREATOR | 4,560 | 1 |
| Hand fan | `realhandfan` | Alex Sanches | 4,048 | 1 |
| — | `realharmonium` | anandmohan662 | 19,303 | 1 |
| Balloon | `realheartballoon` | meowdiy | 410 | 1 |
| Chocolate box | `realheartbox` | ByapY | 9,296 | 1 |
| Lollipops | `realheartcandy` | Nayuy 3D | 4,216 | 1 |
| Helicopter | `realhelicopter` | irs1182 | 9,613 | 3 |
| Hen | `realhen` | gettan | 4,016 | 14 |
| Hibiscus | `realhibiscus` | _j.did | 10,776 | 1 |
| Hive | `realhive` | Tomas Rubianes | 2,280 | 1 |
| Hockey stick | `realhockeystick` | Selvaraj | 7,315 | 1 |
| Honey | `realhoney` | plaggy | 4,988 | 1 |
| — | `realhoneybee` | EsiHere | 2,482 | 1 |
| Horse | `realhorse` |  | 7,068 | 8 |
| — | `realhouseflylight` | victorberdugo1 | 9,961 | 1 |
| Cold, Ice cream | `realicecream` | brendenfairchild | 1,558 | 3 |
| Igloo | `realigloo` | Vera4Art | 902 | 2 |
| Jasmine | `realjasmine` | SCADL & Co | 23,760 | 1 |
| Jeep | `realjeep` | DJMaesen | 9,207 | 1 |
| — | `realjellyfish` | n- | 12,256 | 1 |
| Full | `realjuice` | tvdn164 | 2,106 | 2 |
| Banyan tree | `realjungletree` | Node_λrt | 4,407 | 1 |
| Kangaroo | `realkangaroo` | pergamond | 5,409 | 1 |
| Kennel | `realkennel` | donnichols | 1,346 | 1 |
| Kite | `realkite` | Micheus | 11,780 | 2 |
| — | `realladybug` | plaggy | 2,146 | 1 |
| — | `reallantern` | Kemo graphics | 5,996 | 1 |
| Lemon | `reallemon` | Meerschaum Digital | 896 | 3 |
| Gujarat, Lion | `reallion` | Tarun.Teja | 5,784 | 6 |
| Lizard | `reallizard` | Froggreen | 6,786 | 1 |
| Lollipop | `reallollipop` | AT design studio | 6,886 | 1 |
| Lotus | `reallotus` | mycmware | 2,879 | 4 |
| Father | `realman` | Nodeaxis Interactive | 10,007 | 1 |
| Maharashtra, Mango | `realmango` | Meerschaum Digital | 1,856 | 7 |
| — | `realmangotree` | ASMA3D | 4,287 | 2 |
| Watermelon slice | `realmelonslice` | sv1nks | 10,394 | 1 |
| — | `realmetrotrain` | n-malmberg | 4,164 | 1 |
| Milk | `realmilkbottle` | iKamik | 2,996 | 2 |
| Milk | `realmilkbowl` | mornaista | 1,246 | 1 |
| Milk | `realmilkcarton` | Chris | 278 | 1 |
| — | `realmilkglass` | DRSJir | 3,276 | 1 |
| Mirror | `realmirror` | marcomiceli29 | 714 | 1 |
| Monkey | `realmonkey` | iRahulRajput | 3,416 | 4 |
| Moon | `realmoon` | Atraxium | 1,060 | 1 |
| — | `realmosquito2` | adarshktk | 6,518 | 1 |
| — | `realmug` | yazz88 | 2,528 | 1 |
| Nest | `realnest` | ToxaGrom | 5,266 | 2 |
| Octopus | `realoctopus` | Rieleto | 6,766 | 2 |
| Onion | `realonion` | epipolar | 1,500 | 1 |
| Orange | `realorange` | Meerschaum Digital | 768 | 7 |
| Owl | `realowl` | Innovation Studio | 7,328 | 3 |
| Pachycephalosaurus | `realpachy` | Ferocious Industries | 7,831 | 1 |
| — | `realpalmfar` | Next Spring | 7,056 | 1 |
| — | `realpapaya` | ScanWOW.com - Free 3D Scans | 1,096 | 1 |
| Parasaurolophus | `realparasaur` | kenchoo | 8,504 | 1 |
| — | `realparkbench` | MaX3Dd | 1,640 | 1 |
| Parrot | `realparrot` | kenchoo | 2,162 | 3 |
| — | `realpartyballoon` | wildheart107 | 6,656 | 1 |
| Party hat | `realpartyhat` | ayumi ikeda | 400 | 1 |
| Purple kite | `realpatang` | PHAC | 4,120 | 1 |
| Half | `realpearhalf` | Akiko_NAKAMURA | 7,500 | 1 |
| Whole | `realpearwhole` | koyama | 5,846 | 1 |
| — | `realpenguin` | Major | 4,124 | 1 |
| Phone | `realphone` | kimmy.k | 1,868 | 1 |
| — | `realpiano` | Bora Özakaltun | 2,677 | 1 |
| Pigeon | `realpigeon` | AnimalMesh 3D | 3,452 | 1 |
| — | `realpigeon2` | kenchoo | 6,928 | 2 |
| — | `realpiggybank` | noitamina_ | 10,988 | 1 |
| — | `realpineapple` | JFN | 6,212 | 1 |
| — | `realpinkdonut` | 3Deez | 4,720 | 1 |
| Pizza slice | `realpizzaslice` | Aaron XR Dev | 818 | 2 |
| Plate | `realplate` | EmilSan08 | 4,416 | 1 |
| Police | `realpolice` | Polymount | 11,109 | 1 |
| Police car | `realpolicecar` | Daniel Zhabotinsky | 9,725 | 2 |
| — | `realpomegranate` | YuriyF | 3,396 | 1 |
| Cold | `realpopsicle` | sv1nks | 6,302 | 2 |
| Hot | `realpot` | plaggy | 1,675 | 1 |
| — | `realpotato` | Meerschaum Digital | 768 | 1 |
| Pteranodon | `realpteranodon` | Chistodrako._. | 5,397 | 1 |
| Pumpkin | `realpumpkin` | Meerschaum Digital | 1,088 | 3 |
| Puppy | `realpuppy` | kenchoo | 5,936 | 1 |
| — | `realpurpleflower` | anyaachan | 528 | 1 |
| — | `realpurplegrapes` | rentless | 22,074 | 3 |
| Queen | `realqueen` | Amine Hosseini | 6,126 | 1 |
| Rabbit | `realrabbit` | AnimalMesh 3D | 4,916 | 3 |
| Racket | `realracket` | Yanez Designs | 9,627 | 1 |
| Radish | `realradish` | KOREA HERITAGE SERVICE [KHS] | 680 | 1 |
| Velociraptor | `realraptor` | Ferocious Industries | 6,788 | 1 |
| — | `realredballoon` | wildheart107 | 6,656 | 2 |
| — | `realredonion` | Meerschaum Digital | 660 | 1 |
| Red star | `realredstar` | AyoubBani | 260 | 1 |
| — | `realreeds` | Nicholas-3D | 1,619 | 1 |
| Assam, Rhino | `realrhino` | LasquetiSpice | 6,482 | 4 |
| — | `realrhinobeetle` | aaadragon | 4,136 | 1 |
| Rocket | `realrocket` | farooq.smurf | 11,280 | 2 |
| Rose | `realrose` | Julialovehearts | 9,879 | 1 |
| Sailboat | `realsailboat` | Sergei | 2,532 | 1 |
| Samosa | `realsamosa` | ScanWOW.com - Free 3D Scans | 374 | 1 |
| School bus | `realschoolbus` | Macaroni | 16,149 | 1 |
| — | `realseahorse` | Jimmy Gunawan | 4,508 | 1 |
| — | `realseesawtipped` | LostBoyz2078 | 1,376 | 2 |
| — | `realseesawwood` | LostBoyz2078 | 1,376 | 1 |
| — | `realshark` | Sealife Fan 3 | 3,690 | 1 |
| Lamb, Sheep | `realsheep` | kenchoo | 2,290 | 5 |
| Ship | `realship` | akbunnyz | 7,378 | 3 |
| Shuttlecock | `realshuttle` | Alex Petuhov | 7,094 | 2 |
| — | `realsitar` | boogie4631 | 3,162 | 1 |
| Snowman | `realsnowman` | alixor22 | 8,892 | 2 |
| — | `realsoap` | kai9987kai | 5,370 | 1 |
| Football | `realsoccerball` | typhomnt | 7,044 | 7 |
| Soda | `realsodacan` | Blender3D | 5,158 | 1 |
| Full | `realsoup` | mornaista | 4,894 | 1 |
| Sparrow | `realsparrow` | AnimalMesh 3D | 2,145 | 2 |
| — | `realsparrow2` | zebrovaya amadina | 9,967 | 1 |
| Sinks | `realspoon` | Fridge | 1,056 | 1 |
| Golden star | `realstar` | QuantumBerry | 5,456 | 2 |
| Starfish | `realstarfish` | Rigsters | 6,039 | 3 |
| Stegosaurus | `realstegosaurus` | Ferocious Industries | 9,919 | 1 |
| Stethoscope | `realstethoscope` | Vera4Art | 7,736 | 1 |
| — | `realstrawberry` | Nik | 4,510 | 2 |
| Flower, Sunflower | `realsunflower` | zvanstone | 1,008 | 3 |
| Music | `realtabla` | 868nabeel | 6,538 | 2 |
| Teacher | `realteacher` | Nodeaxis Interactive | 10,551 | 2 |
| Hot | `realteacup` | Plankius | 1,440 | 2 |
| — | `realteddy` | andree | 6,371 | 1 |
| Tennis ball | `realtennisball` | Tentrox | 1,520 | 5 |
| Tent | `realtent` | Tactical_Beard | 553 | 1 |
| Tiger, West Bengal | `realtiger` | Blender Artist | 4,650 | 5 |
| Tomato | `realtomato` | JuanG3D | 5,596 | 8 |
| — | `realtomato2` | Aparicio Silva 3D | 1,190 | 1 |
| — | `realtowel` | Formando Arquitectura | 5,080 | 1 |
| Punjab, Tractor | `realtractor` | le0tard | 9,997 | 2 |
| Train | `realtrain` | Simon Pasi | 18,822 | 1 |
| T-Rex | `realtrex` | LasquetiSpice | 8,356 | 1 |
| Triceratops | `realtriceratops` | kenchoo | 8,477 | 1 |
| — | `realtrumpet` | Charlie Tinley | 7,636 | 1 |
| — | `realtrunklog` | matousekfoto | 7,998 | 1 |
| Odisha, Turtle | `realturtle` | Eloi | 6,876 | 5 |
| — | `realtyre` | SusanKing | 9,516 | 1 |
| Umbrella | `realumbrella` | stealth86 | 3,832 | 2 |
| Van | `realvan` | Daniel Zhabotinsky | 6,963 | 1 |
| Violin | `realviolin` | RafalTlalka | 14,614 | 2 |
| Watermelon | `realwatermelon` | Meerschaum Digital | 768 | 5 |
| Whale | `realwhale` | pepetrincado | 9,280 | 3 |
| Window | `realwindow` | GameAssetsFin | 522 | 1 |
| Mother, Saree | `realwoman` | dk8026854 | 11,742 | 2 |
| — | `realxmastree` | Julia Lemke | 14,658 | 1 |
| Xylophone | `realxylophone` | Brian Trepanier | 15,382 | 1 |
| Yak | `realyak` | toro ardido modelos 3d | 5,938 | 1 |
| Wool, Yarn | `realyarn` | mikedludlam | 13,294 | 2 |
| Zebra | `realzebra` | Noa Seller | 6,768 | 3 |
| Cow | `zebu` | Mily | 5,139 | 12 |

## 3. Realistic scenery in the lands

| Model | Lands |
|---|---|
| `childsit` | classroom |
| `didi2` | classroom |
| `realbamboo` | birdgarden, jungle, river |
| `realbananaplant` | festivalyard, jungle, washroom |
| `realbandstand` | musicpark, sizepark |
| `realbarn` | rainmeadow, vegfarm |
| `realbigjungletree` | jungle, sizepark |
| `realbirdbath` | birdgarden |
| `realbirdtable` | birdgarden |
| `realboulder` | birdgarden, flowergarden, jungle, outdoor, rainmeadow, seabed |
| `realbucket` | washroom |
| `realcoralpiece` | seabed |
| `realcoralpurple` | seabed |
| `realcoralred` | seabed |
| `realdaisies` | sizepark |
| `realdoor` | festivalyard |
| `realduck` | water |
| `realfence` | birdgarden, flowergarden, outdoor, rainmeadow, sizepark, washroom |
| `realfern` | birdgarden, flowergarden, forest, jungle, rainmeadow |
| `realfir` | snow |
| `realfruitcart` | fruitmarket |
| `realgrass` | river, water |
| `realhandpump` | washroom |
| `realhaybale` | rainmeadow, vegfarm |
| `realjunglefull` | dinopark |
| `realjungletree` | forest |
| `reallotus` | birdgarden, flowergarden, rainmeadow, water |
| `realmangotree` | birdgarden, festivalyard, flowergarden, musicpark, rainmeadow, river, sizepark, washroom, water |
| `realmangotreefar` | washroom |
| `realmarigold` | festivalyard, sizepark |
| `realmarketstall` | fruitmarket |
| `realmicstand` | musicpark |
| `realmudhouse` | festivalyard |
| `realmug` | washroom |
| `realoak` | forest, maidan, outdoor |
| `realoakfull` | dinopark |
| `realoldchest` | seabed |
| `realpalm` | dinopark, road, street |
| `realpalmtree` | beach, fruitmarket |
| `realparkbench` | flowergarden, sizepark |
| `realpaspeaker` | musicpark |
| `realpeak` | snow |
| `realplasticchair` | musicpark |
| `realpottedpalm` | washroom |
| `realpottedplant` | washroom |
| `realrange` | snow |
| `realrocks` | forest, jungle, river, seabed |
| `realrug` | musicpark |
| `realscarecrow` | vegfarm |
| `realseaanchor` | seabed |
| `realseaweed` | seabed |
| `realsheep` | rainmeadow |
| `realshell` | beach |
| `realsnakeplant` | festivalyard |
| `realstarfish` | beach |
| `realstump2` | birdgarden, flowergarden |
| `realsunflower` | birdgarden, rainmeadow, sizepark, washroom |
| `realthatchhouse` | washroom |
| `realtractor` | vegfarm |
| `realvegrack` | vegfarm |
| `realvolcano` | dinopark |
| `realwashbasin` | washroom |
| `realwashline` | washroom |
| `realwheelbarrow` | rainmeadow, vegfarm |
| `realwoodbench` | festivalyard, musicpark, rainmeadow, washroom |
| `realwoodplatform` | musicpark, washroom |
| `realwoodtable` | fruitmarket |
| `shed` | farmyard |

## 4. Built by code, and meant to be simple

`bar`, `bodypart`, `building`, `cloth`, `cloud`, `counter`, `countlit`, `diya`, `easelshelf`, `flagpole`, `footprints`, `glyph`, `goal`, `hoop`, `housepart`, `letter3d`, `mat`, `numbertile`, `orrery`, `overcast`, `paintpot`, `paintsplash`, `paper`, `path`, `planet`, `plantpart`, `rainbowband`, `rainfall`, `rangoli`, `shape`, `shapepiece`, `sprout`, `stormcloud`, `stroke`, `sun`, `sundisc`, `sunglow`, `tank`, `tensrack`, `tenstray`, `tub`, `waterbody`, `wordcard`, `worship`.

## 5. Model files nothing shows

157 files. Some are used by a builder or a demo rather than named in a lesson; the rest are spare, kept in case a new lesson wants them.

`airplane`, `ambulance`, `ant`, `apple`, `applehalf`, `banana`, `basketball`, `bear`, `bee`, `beetroot`, `bicycle`, `boat`, `bread`, `brinjal`, `broccoli`, `bull`, `bus`, `butterfly`, `cabbage`, `cake`, `capsicum`, `car`, `carrot`, `cat`, `caterpillar`, `cauliflower`, `cheetah`, `cherries`, `chilli`, `church`, `cockroach`, `coconut`, `coconuthalf`, `corn`, `cow`, `crab`, `crocodile`, `crow`, `daisy`, `dog`, `dolphin`, `dragonfly`, `drum`, `duck`, `dumptruck`, `eagle`, `egg`, `elephant`, `fish`, `flute`, `fox`, `frog`, `giraffe`, `goat`, `grapes`, `grass`, `grasshopper`, `guitar`, `helicopter`, `hen`, `hippo`, `horse`, `housefly`, `icecream`, `jeep`, `jellyfish`, `kangaroo`, `kitbridge`, `kitcliff`, `kitcliffslope`, `kitclifftop`, `kite`, `kitriverbend`, `kitwaterfall`, `ladybug`, `lemon`, `lemonhalf`, `lion`, `milk`, `monkey`, `motorcycle`, `mouse`, `mug`, `mushroom`, `nest`, `onion`, `orange`, `owl`, `panda`, `parrot`, `peacockmeshy`, `peacocksketchfab`, `peacocktripo`, `pear`, `pearhalf`, `penguin`, `piano`, `pig`, `pineapple`, `pizza`, `plate`, `policecar`, `pot`, `pumpkin`, `racket`, `radish`, `realbonfire`, `realcattail`, `realcauliflower`, `realcliff`, `realcoralorange`, `realfirfar`, `realgrapes`, `realhousefly`, `realjungletreefar`, `realmesa`, `realoakfar`, `realpalms`, `realpear`, `realseaweedclump`, `realstumps`, `realtoothbrush`, `realtree`, `rhino`, `rocket`, `rose`, `sailboat`, `schoolbag`, `scooter`, `seal`, `shark`, `sheep`, `ship`, `snail`, `sparrow`, `spider`, `spoon`, `squirrel`, `starfish`, `strawberry`, `sunflower`, `taxi`, `tennisball`, `tiger`, `tomato`, `train`, `truck`, `trumpet`, `tulip`, `turtle`, `violin`, `wateringcan`, `watermelon`, `whale`, `wolf`, `yarn`, `zebra`

## How the numbers are made

- **Realistic** — the model's sidecar in `raw/` says it came from Sketchfab.
- **Drawn** — any other model file (Poly Pizza, Kenney, Poly Haven low-poly).
- **Shown** — a lesson's `objects[].model` names it. Demo lessons are left out.
- **Scenery** — a stage kit's `props[].model` names it.
