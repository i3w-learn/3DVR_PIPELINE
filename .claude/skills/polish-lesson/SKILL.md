---
name: polish-lesson
description: Rebuild or polish one pre-primary VR lesson of this project so it looks artistic, plain, big and clear, acts out every spoken line, and passes all checks. Use when asked to polish, fix, rebuild or "make good" a lesson, a topic number from the Excel topic sheet, or the next topics in order.
---

# Polish a lesson

This is the whole method for turning one lesson of this app into something a teacher is proud to show.
It was written after more than sixty lessons were rebuilt this way. Any agent or model can follow it.
Read all of it before touching a file. Then read `references/critic-checklist.md`, and look at the
pictures in `references/examples/` (listed in `references/examples.md`): they show the bar.

> **TWO LOOKS. Ask which one is meant, or see what the owner asked last.** Sections 1 and 5 describe the first look,
> a plain page with hand-made toys. Since the end of 2026 the owner wants the second: a REAL PLACE with living players, a
> small story, things to touch and picture questions. For every lesson of the page "New lessons from the Excel sheet" read
> `references/real-place-lessons.md` right after this file; where the two differ, that file wins. All rules of section 2 stay.

## 1. The bar

The owner of this project judges every lesson by pictures of the flat teacher view, as a child or a
teacher would. They reject a lesson that is ugly or confusing. In their words they want it
"artistic", "a master piece", "VR friendly", with a "solid" background. What that means in practice:

- **Plain background.** One calm colour for the whole page. No busy room, street, field or scenery.
- **The taught thing is BIG.** About a third to half of the picture height when it is named.
- **Things are SEEN happening.** Every spoken line is acted at the moment the voice says it. A lesson
  is a small play or a story, not a row of labelled objects.
- **Nothing confusing.** Nothing tiny, hidden, edge-on, overlapping, cut by the picture edge, or
  jumping between steps. Nothing on screen that the voice does not name (a helper who acts is fine).
- **Things belong.** A duck in a desert was rejected. A race seen from the front was rejected,
  because nobody could tell who was ahead: choose the view that shows what is taught.
- **Quiet surroundings, and a zoom on every act.** The owner rejected a lesson as "too vibrant":
  a big bright leaf drowned the small egg and caterpillar that were acting. Keep the set soft and
  less saturated; the acting thing is the brightest thing in the picture. When a small thing acts
  (hatches, eats, opens, comes out), go close so it is 40–50% of the picture height, hold while it
  acts, then go back out. Make the zoom by moving and scaling the SET toward the child with a slow
  ease (never move or turn the child's camera); words stay where they are.
- **Living things move.** Wings flap, tails swish, eyes blink; a frozen butterfly was rejected.
  Show a flap with the wings' flat faces to the child, never edge-on.
- **Kind faces.** People and animals smile. No stern, pale, photo-scanned people; build figures from
  simple shapes in one hand-made toy style and keep that one style through the lesson.
- **Correct symbols.** The Indian flag has three equal bands and a navy wheel with 24 spokes. If a
  symbol cannot be drawn exactly, leave it out.

## 2. Rules that are never broken

1. **The voice cannot change.** There is no voice engine on the working Mac. Spoken text and audio
   clips stay exactly as they are. A step may get longer, never shorter. A new lesson may only use
   lines that already have clips (`tools/build/carry-clips.js` copies them); a step with no `audio`
   is allowed and is silent (the teacher reads the caption), so say so in the report.
2. **Delete no file you did not create**, even if it becomes unused. Give the lesson its own new
   stage and its own new builder file. Never change a stage another lesson uses.
3. **Shared code** (`app/src/templates`, `app/src/behaviours`, the letter builders, `tools/lib`) may
   only get small optional additions that leave every other lesson exactly as it was.
4. **No commit, no push, no pull request, no merge** unless the owner asks for it in their own words.
   The repository is public: put no person's name, email or other private detail in any file.
5. **One worktree and one port per lesson.** Never edit another job's worktree or stop a process you
   did not start.
6. **Only the 70 new Excel lessons.** Work on a lesson only if it is on the app page "New lessons
   from the Excel sheet" (70 lessons), or the owner names it. Every other lesson on the "VR Lands"
   page (Dinosaur park, Snake house, Balloon ride, Big and small, Letter beach, the school rooms,
   the quiz games and the rest) is done and liked as it is: never touch it, however old it looks,
   even when the Excel sheet has a topic for it. Check every lesson of a batch against that page
   BEFORE starting, and tell the owner which lessons a batch covers. The page is `app/excel.html`:
   the cards marked `"batch": "excel"` in `app/lands.json` plus the extras named in that file. The
   live site can be an older copy than GitHub (70 lessons on the site when GitHub listed 77): count
   both before giving the owner a number, and ask before working on a lesson the site does not show.
   A remake must never change a file another lesson uses: before a batch goes to GitHub, prove that
   every file under each lesson OUTSIDE the batch (its lesson file, stage, builders and what they
   import, models, clips, card picture) is the same as on the live site. One remake that rewrote a
   shared plan file (`school-plan.js`) and 47 remakes of lessons that were already liked all had to
   be put back. When a remake needs a changed helper, give it a copy of its own.
7. **Report honestly.** Say what failed, what was skipped and what is still weak. Nothing here is
   ever tried in a headset unless you really did that; say "not tried in a headset".

## 3. The project in one page

- A lesson is JSON in `app/lessons/<id>.json`, **generated** by a Node builder in `tools/build/*.js`.
  Edit the builder, then run it (`node tools/build/<name>.js`); never hand-edit the JSON.
- A stage is `app/stages/<name>.json`, also written by the builder.
- What is drawn comes from A-Frame components in `app/src/builders/*.js`. A new one is registered by
  one import line in `app/src/builders/index.js`. Motions live in `app/src/behaviours/`.
- A step is `{ duration, script: {hi,en,mr,or}, audio, show: [ids], highlight?, stand? }`. Audio is
  `app/assets/audio/{en,hi,mr,or}/<lesson>-sNN.mp3` and starts when the step starts. The four
  languages' clips have different lengths: time an action so it fits all four, or per language.
- A lesson's card on the home page is in `app/lands.json`; its picture is
  `app/assets/lands/<card id>.jpg`, 800×496.
- The topic list is an Excel sheet named "Pre-Primary 3D Video Topics (200+)" (ask the owner where it
  is if you cannot find it). Read rows with
  `python3 -I .claude/skills/polish-lesson/scripts/readsheet.py "<xlsx>" 158 159` (from the main checkout). Columns: number,
  class, subject, topic, what the video shows. Find the topic's lesson by searching `app/lands.json`
  and `app/lessons/` for the topic's words. If the voice names other things than the sheet does, the
  voice wins.

## 4. The flat teacher view: the numbers

The picture is 1280×720. The focal length is about 437 px, the horizon is at y = 360, the eye is at
1.25 m, and the caption bar covers everything below y = 580. A very long line (about 110
letters or more) takes two rows and the bar then starts near y = 545: on such steps lift the set a
little, or feet vanish. Look at your own pictures to see which steps those are.

- A thing H metres tall at distance d metres is `437 × H / d` pixels tall.
- A base at height b metres is seen only if `437 × (1.25 − b) / d ≤ 220`. So put the scene on a low
  stand 0.4–0.5 m high, 2.2–2.8 m away, or feet and floor vanish under the caption bar.
- For a headset keep everything looked at within about 35° either side and about 25° above eye level.
- The lens of the headset is NARROWER than the flat picture: an oval about 96° wide and 90° tall,
  against 111° by 79° on the flat screen. A word or a player that ends at the left or right edge of
  the flat picture is cut in half in the headset ("MORNIN", "ERPILLAR"); in the first end-to-end
  test 29 of 77 lessons had this, and every serious fault found was of this kind. Two cures: keep
  every word and player inside 35° of the middle, or give the lesson a seat further back in
  `app/src/core/headset-seat.js` (metres; 0.4 to 1.2 so far, 1.2 at most). The seat is used only
  in a headset: the flat picture stays exactly as it is. Only lessons of the Excel page may be
  listed there (a test checks it). A seat makes everything smaller (1.2 m back: about two thirds
  of the size), so when one word alone is at the edge, move that word in its own builder instead
  (Rain Rain and Sunny/Rainy were done so) and keep the seat small.
- Measure, do not guess: after a build, read the pixel height of the taught thing off the picture
  with `node "$KIT/scripts/measure.mjs" <picture> [box] [--colour #rrggbb]` (it also prints the angles).
  A shaded or many-coloured thing splits into patches by colour: give a box round it and a wider
  `--tol` instead, and trust the bigger reading.
- A solid on a low stand is seen from the side: tip it about 20° toward the child if its top face
  must be seen.
- These numbers are good: a first build placed by them usually lands close.
- One allowed exception to "a third to half of the height": when the line itself puts one thing far
  above or far from another ("up above the world so high"), the taught thing may drop to about a
  quarter for that step. Say so in the report.

## 5. The recipe that works

- One plain page in a new stage of the lesson's own (the `studio` builder gives a one-colour page).
- One low round or oval stand close to the child, with a pale round or arch of light behind it.
- A small hand-made set built from simple shapes in a new builder file of the lesson's own.
- The taught thing arrives, does what its line says, and gets its name at the moment it is named.
- Things already taught stay small and pale at the back or side, so the last step can gather them.
- One word style: the solid 3D word with the Hindi under it (about 30 to 35 px high, in the word's
  colour; a small boxed card of 18 px was marked down by reviewers), one fixed place, one letter height,
  facing the camera, touching nothing, never over a face. Check every Devanagari word at full size:
  whole, correctly joined, correctly spelled.
- Whole written lines (rhymes, sentences): two short rows in one fixed place, capitals about 0.23 m
  tall at 2.8 m (about 36 px), the key word in a second colour, each line shown as it is spoken.
- One fixed layout through the lesson, so the child learns where to look.
- No rings, arrows, crosses, ticks or floor hoops. Show "right" with light, a hop and a cheer; show
  "wrong" by going pale and slipping away.
- The last step gathers everything in a tidy row or arc; each thing lights and hops exactly as it is
  named; everyone cheers.

### Patterns by kind of lesson

- **Name the things** (birds, flowers, kitchen, helpers): one at a time, big, each doing its own act.
- **Story or rhyme**: one side-on set; two or three players whose feelings show (eyes, brows, mouth,
  ears, tail); one key word per step; close views when a small player acts.
- **Letters and words**: big solid coloured letters that stand apart, hop as they are named, slide
  together and join; then the picture of the word arrives and acts.
- **Numbers and sums**: the things counted are seen, in a line or a ten-frame; taken things leave.
- **Opposites and positions** (near/far, in/on/under, big/small): real distance and real size, with
  one built child as the measure.
- **Guess games**: a pale silhouette or a sound first, then the reveal in colour.

## 6. The work, step by step

1. **Read first.** The topic row, the lesson JSON (every line and duration), the builder, and who else
   uses the stage (`grep -l '"stage": "<name>"' app/lessons/*.json`). Look for a timing file beside
   the builder (`tools/build/*-times.json`): sung and long clips already have their word times there.
   To time a spoken line yourself, print where each burst of sound starts in its clip:
   `python3 -I "$KIT/scripts/loudness.py" app/assets/audio/en/<lesson>-sNN.mp3` (counted words and
   spelled letters show as separate bursts; read the bar chart it prints). `ffmpeg … silencedetect`
   finds too few pauses in these clips. Install nothing for this.
   When a long clip says earlier lines again (a poem said whole, a recap), find each line in it:
   `node "$KIT/scripts/findclip.mjs" <long.mp3> <that line's own short clip.mp3> [skip_start_s] [end_s]`.
   The four languages' clips differ in length; time for each, or keep the act safe for all four.
2. **Make a worktree** so the main checkout stays clean:
   `git fetch origin && git worktree add .work/worktrees/<name> -b <topic>-polish origin/main`,
   then inside it `ln -s ../../../node_modules node_modules` (never commit that link) and start a
   preview server on a free port: `PORT=47xx nohup node tools/serve.js > server.log 2>&1 &` (note the
   pid). The lesson opens at `http://localhost:47xx/app/?role=teacher&lesson=<id>`.
   The picture tools of this kit live in the main checkout. From inside any worktree find them with
   `KIT="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")/.claude/skills/polish-lesson"`
   and always RUN them from the worktree root (they load that folder's `node_modules`).
3. **Photograph "before".** From the worktree root:
   `node "$KIT/scripts/shoot.mjs" http://localhost:47xx/app/ <id> <outdir> all 1.6,6`
   (a step can have its own times: `"1.6,6 7:9,17.5,30"`; a time past the end of a step is moved
   back inside it with a warning) then tile with `W=640 COLS=4 node "$KIT/scripts/sheet.mjs" <outdir> <out.jpg> <files…>`.
   Keep pictures outside the worktree (for example under `.work/shots/` of the main checkout).
   LOOK at the sheet at full size.
4. **Plan the play.** For every step write one sentence: what is seen, and at which word. Put the
   numbers of section 4 to it before writing code.
5. **Build**: write the play in a NEW builder file under `app/src/builders/` and a new stage, and
   rewrite the lesson's existing `tools/build/<name>.js` in place, so one tool still writes the
   lesson (never two). Then photograph, LOOK, improve. Do at least three rounds, with two or three moments of
   every step, so motion is judged and not one pose.
6. **Critique your own sheet** with `references/critic-checklist.md` as a strict art critic would,
   and fix what you find. If you can, ask a separate agent (the `lesson-critic` agent) for a read
   that is not anchored on yours: give it the pictures and the script, never your opinion.
7. **Run the four checks** in the worktree, and read their output:
   - `npm test` (all tests must pass)
   - `node tools/check/lessons.js` (every lesson must pass). Its triangle budget is 150,000 a lesson
     (or `lesson.budget` with a `why`) and counts library models only. Things you build from shapes
     are NOT counted, so keep them light yourself: few segments on round shapes, shared materials.
   - `BASE=http://localhost:47xx/app/ WORKERS=1 node tools/check/browser/lessons.js <id>`
   - `node tools/build/step-timing.js --dry` (it prints nothing for several minutes on a busy
     machine: run it, and any photo run of a long lesson, in the background and wait for it)
8. **Retake the card picture** with `node "$KIT/scripts/card.mjs" <base> <id> app/assets/lands/<card id>.jpg <step> <seconds> [left,top,width,height]` (800×496).
   Pick the step and second from your own round pictures. LOOK at the result: if the default crop
   cuts the thing, give a box in the 800:496 shape; `240,80,800,496` is exact size and often fits
   (a box that ends at y = 580 catches a dark line from the caption bar).
9. **Deliver two pictures**: a before/after of one telling step, and a sheet of every step ("now"),
   under 8000 px on the longer side.
10. **Back up** the changed files outside the worktree (for example a `.tgz` under
    `.work/unmerged-lessons-backup/`):
    `git ls-files -m -o --exclude-standard | grep -v -e '^node_modules$' -e 'server.log$' > /tmp/files-<name>.txt && tar -czf <dest>.tgz -T /tmp/files-<name>.txt`.
11. **Report** in this shape, briefly: stage; what was wrong; what changed (files); the four check
    outputs; picture paths; server pid and port; what is still weak.

## 7. Talking to the owner

Keep it short. Lead with done or not done. A few short plain sentences. Send
pictures as files; do not describe them at length. Always add the weak points and "not tried in a
headset". Do not ask for permission on lesson content: decide and carry on. Do ask before anything
goes to GitHub.

## 8. Traps already met

- Throwing a set away at the end of a lesson: a mesh can carry a LIST of materials (the faces of a
  box). `mesh.material.dispose()` and `mesh.material.map?.dispose()` then throw in the builder's
  `remove`, at the very END of the lesson, and the set stays on the stage over whatever comes next.
  Always write `for (const m of [mesh.material].flat()) { m?.map?.dispose?.(); m?.dispose?.(); }`.
- Such an error shows only when a lesson is played to its END. Once per lesson, let it play to the
  last second with the browser console open (or run the browser check) and read the errors.
- Through the lens: if the folder `.work/vrview/` exists on the machine (it is not in the
  repository), `node .work/vrview/server.mjs` opens the lessons at http://localhost:4991/ as a
  Quest 3S sees them: oval lens, one or two eyes, the head turned with the mouse. Look at every
  step there with "One eye" and "Lens on" before calling a lesson VR friendly. It shows the
  picture, not the headset's speed.
- A FIX ROUND (a lesson is built, and a review found faults in it) is smaller work than a polish.
  Give the agent a brief with the faults NUMBERED, each with its step and what "fixed" looks like,
  split into "must fix" and "only if cheap"; the agent first confirms each fault on its own
  pictures, changes only that lesson's own files, and delivers one before/after picture, lens and
  flat, of every numbered fault. The voice and the step lengths stay as they are. Look at that
  picture yourself before taking the files.
- Making one label bigger can push it into its neighbour ("HOW HEAVY" and "HOW MUCH" read as one
  line; the numbers 1 to 10 read as "12345678910"). After any size change look at the whole row,
  and spread the things the labels belong to as well.
- A thing that leaves the water, the page or the light must keep a colour that differs from the
  page behind it: a pale fish on a cream page was not seen at all.
- A player seen from the side shows one eye as a dark lump at the edge of the face: keep a face
  within about 30° of the child whenever it is looked at.
- A seat, a rail or a post that a player uses must be SEEN past the player: taller back, wider
  seat. A player on a hidden chair looks as if they float.
- A row of five runners is wider than the lens: for a race keep the gaps small and the track a
  little further off, so that all the runners stay in view to the end.
- Asking for a picture "at 12 s" of a step 10.5 s long gives the NEXT step on a busy machine:
  ask for a moment well inside the step.
- Many lessons made before this note draw 150,000 to 290,000 triangles (toy people and animals
  made of many pieces). They play in Chrome; a real headset may stutter. When a lesson is opened
  for any reason, read its count and lighten it if you can (see WEIGHT above).
- After a fix round, review ONCE more with a fresh critic (it sees the lens pictures, not the old
  fault list), fix what it grades as a real fault, replay those lessons to the end, and stop.
  A third review finds only matters of taste.
- "Comes big into the middle at its name" holds for EVERY named thing of a lesson, not only the
  heavy ones: a bird, a butterfly and a kite left small in the corner beside a big aeroplane read
  as decoration.
- An arm that reaches for a far thing stretches like rubber. Give the arm a hard longest length
  (about 0.6 m for a child) and bring the thing to the hand: the child leans, the fish comes up.
  Read the arm length through a whole step, not on one still.
- A thing made bigger must still fit its owner: shoes wider than the legs they sit on, or a hand
  print rounder than the hand that made it, look wrong at once. Enlarge the pair (a little more
  leg, a real hand shape), or enlarge by bringing it nearer.
- Friends who watch from a bank or a stand must be clearly ABOVE or beside the player in front of
  them; a watcher whose feet meet a player's back seems to ride on it.
- A photo-scanned figure cannot shut its eyes, and its picture cannot be repainted (the face lies
  in scattered pieces). For sleep, fix two small see-through planes with a soft skin patch and a
  lash line to its head bone and fade them in (see the bedroom in `homelife.js`).
- A count shown by prints (hands, feet) needs prints of the real shape, about a tenth of the
  picture height each; round blobs with a number read as flowers or spiders.
- SAFARI SPECKS. The owner looks at lessons in Safari. There, a 2D canvas that holds a soft
  GRADIENT (`createRadialGradient` or `createLinearGradient` with changing alpha) arrives in WebGL
  with random colours in its half-clear pixels: a ring of coloured specks ("cracks") round every
  soft round of light, glow or painted shadow. Chrome shows nothing, so the picture tools of this
  kit cannot see it. Text drawn on a canvas is clean. Cure: build every soft picture as NUMBERS (a
  `DataTexture` filled in a loop), never from a canvas gradient. `app/src/builders/finish-kit.js`
  has them ready: `softRound`, `softDot`, `softRays`, `softShadow`, `sprites`.
- HANDS AND PEOPLE. A hand made of a ball with pegs was rejected ("students learn from the real
  world"). A hand is a flat palm, four jointed fingers of different lengths, a thumb at the SIDE,
  a narrow wrist and a sleeve cuff, about half the head tall; it has poses that blend (relaxed,
  open wave, joined palms, one finger, open palm, a grip) and a held thing sits IN the grip. Look
  at every pose in a 4x crop, front and side. See `jadu-folk.js`.
- WATER THAT LOOKS LIKE PAINT. A reflection worked out from a few plain colours came out as hard
  blobs, like camouflage. What works: draw the surroundings (sky, house, walls, trees; no people)
  into a small cube picture, one face per frame and only when the hour or weather changes, and read
  it in the ground's shader. Let the wet ground show through at the near edge and the mirror grow
  stronger far away, break it with small waves, keep the shore soft (`manghar-probe.js`,
  `manghar-place.js`).
- WHITE DOTTED LINES on rafters and posts are sun glare at grazing edges. The owner reads thin
  white lines as "cracks": take the shine off wood and tiles, then look at the roof at 2x.
- THE EVENT OF THE LINE FALLS BEHIND THE CAPTION BAR. The ice cream fell where nobody saw it. What
  the line is about must stay above y = 575 in the flat view for the whole step, on the floor too.
- A WORD ON THE OPEN SKY cannot be read in every light. Give it a board that belongs to the place,
  with a clear margin round the longest word.
- "IT LOOKS AS IF YOU JUST ADDED A LAYER". Better materials on the same empty page were rejected
  for a lesson the owner asked to "finish". What was accepted for a look: a real PLACE all round
  (photo sky from `app/assets/hdri/`, textured ground to the far view, a few muted real models in
  an arc, haze, light that belongs to the place), with nothing behind the words and no set piece
  cutting a face. This is asked lesson by lesson: do it only for the lesson the owner names; the
  plain page of section 1 stays the rule everywhere else.
- A fork or helper deleted a stage file it did not create: restore it with `git checkout -- <file>`
  and re-run the lesson check.
- `shoot.mjs` times are seconds and must be shorter than the step. The first picture of step 1 can
  land a little late.
- The `studio` page has an unseen floor that still hides what is behind it: a soft glow or halo that
  reaches below it is cut in a hard line. For a floating scene (sky, sea, space) give the studio
  `params: { floor: 0.1 }`.
- The shared Hindi card can clip the edge of a word (the tail of चूँ was cut). It cannot be seen on a
  sheet: zoom in about three times on every Devanagari word. A space at each end of the word cures it.
- A blink can land on a still and look like a fault: check a second moment before calling a face wrong.
- With the voice fixed, a line that names nothing new (a repeat, "say it together") still needs
  something to see: replay the acts in time with the words.
- On a busy machine `shoot.mjs` drifts: a picture "at 6 s" can be later, even the next step. For
  exact moments (timing against the voice, the pictures you deliver) use
  `node "$KIT/scripts/still.mjs" <base> <id> <outdir> "2:1.5,4;10:2.9,3.6" [lang]`: it holds the lesson
  paused and moves the page's clock to each moment. The last argument takes the pictures in another
  language (hi, mr, or).
- The four languages' clips differ in length, so one set of times does not fit all. A builder can
  read which language is playing from the path of the `#voice` clip (see `space-labels.js`) and keep
  a small table of times for each language.
- A solid word placed off to one side shows its thick letter sides, and turning it to face the child
  slants it on the flat screen: thin letters (depth about 0.03) facing straight ahead read best.
- The class in the sheet row and in the lesson id can differ (UKG in the sheet, `lkg` in the id):
  leave the id alone.
- A set learns the language that is playing from `document.body.dataset.lang` (or from the folder in
  the `#voice` clip's path). To photograph another language give `shoot.mjs` a sixth argument
  `'&lang=hi'`, or `still.mjs` its last argument.
- When rules pull against each other, this is the order: (1) every line acted and nothing hidden by
  the caption bar, (2) the taught thing big, (3) words readable, (4) the 35° and 25° headset guides.
  A wide set (two groups, a number and a helper) or a long sentence may pass 35°: say so in "still
  weak". With the word UNDER a tall thing use a lower stand (about 0.2 m).
- The brief wins over this guide where they differ (for example an English reading lesson whose
  brief asks for no Hindi card).
- The size rule is for flat things. The near side of a deep animal comes out bigger: leave 10–15%
  spare at the top or its head is cut off.
- `card.mjs` photographs closer than the lesson view. For a wide or tall set crop the card from a
  normal step picture instead (a box in the 800:496 shape, for example `186,0,935,580`).
- If the example light strengths wash your colours out, lower them (about sky 0.42, fill 0.6,
  sun 1.15) and look again.
- Never install a speech tool to time words: `loudness.py` is the tool.
- Before you change the shape of a lesson's JSON, check who else reads it:
  `grep -rn "<lesson id>" tools` (one builder may read another lesson's file) as well as who uses
  its stage.
  If another lesson's tool copies objects out of the lesson you remake (the sky demo copied the old
  balloon ride's river and houses), save those old objects unchanged in a small JSON beside that
  tool, make the tool read them from there, run it, and prove its lesson came out byte-identical
  (`git diff --stat` prints nothing).
- On short steps (under 5 s) keep `shoot.mjs` times at least 1.3 s before the step's end, or the
  run slips into the next step and stops.
- In an A-Frame component never name a method `name`: it is silently overwritten.
- A round stand far to one side looks tipped over in the flat view: make it shallow front to back.
  A number set in front of a round thing at the side must sit on the line from the eye to the
  thing's middle, or it looks off centre.
- Many agents share the scratch folder: keep your scratch files in a folder of your own.
- "At its word" wins over "in the first second": when a clip begins "Now say, eight", the act lands
  on "eight".
- A hum can fill the pauses in a clip, so few bursts are found: `loudness.py` with a higher `quiet`
  (0.2–0.3) separates the words.
- Solid words (`letter3d`) run on their own clock and keep moving while the lesson is paused, so in
  a paused picture a word can show earlier than in real play.
- A photo run of a long lesson (20 steps or more) takes longer than a foreground command may: start
  it in the background.
- ONE build tool for one lesson: if `tools/build/<name>.js` already writes the lesson (see
  `package.json`), rewrite THAT file. A second tool beside it leaves the old one able to put the old
  lesson back.
- `measure.mjs` takes the picture and the box as two separate arguments, and splits a thing of many
  colours into patches: add the parts up, or give a tight box.
- A tall tower with a number above it: use a lower stand (about 0.25 m) so the number stays in view.
- A new folder name for each round of pictures is simpler than emptying an old one.
- Two rows of figures: a far row stands HIGHER in the picture only at its feet; its heads stay near
  the same height as the near row's, so the far row is hidden. Put the far row on a clear riser
  (waist up above the near heads), and keep the one figure the line is about (the left-over child,
  the winner) in the near row with a gap round it.
- Before timing, compare each clip's transcript (`raw/audio/review-<lang>.tsv`, where it exists)
  with the script: a clip that was cut short or skips a word shows up there. Say so in the report;
  the clip itself cannot change.
- Strong orange and yellow can come out pale: `toneMapped: false` on the lesson's own materials
  keeps them bright.
- Solid words can carry a white smudge behind them on a pale page: `halo: 0` on `letter3d` (where
  the worktree has that option) removes it.
- `shoot.mjs` on a busy machine: keep the last moment of a step about 2 s before the step ends.
- The scratchpad folder is shared by every agent: work only in a subfolder of your own and never
  run a script there that you did not write.
- See-through parts (glass, wings, painted leaves) need a `renderOrder`, or they draw over each
  other.
- A word with a space in it: build it as two sets of letters. The position of a Hindi card is its
  foot, not its middle.
- When one timing cannot serve four languages, let the builder bring each word in itself at that
  language's time rather than use the word's own `wait`.
- "Stands at its name" and "is built from its parts at the later words" go together like this: the
  thing arrives whole at its name, comes apart quickly, and is built again at the words.
- `measure.mjs` cannot tell a pale thing from the pale round of light behind it: compare with a
  picture of the empty stage, or read the size off the picture.
- The lesson check counts only the triangles of library models. Hand-built shapes are not counted:
  read the renderer's own count (`renderer.info.render.triangles`) on the heaviest step and keep it
  under about 120,000 triangles and 150 draw calls (150,000 is only the checker's budget for library models).
- A lesson that builds on a sister lesson's files: copy the code you need into your own file rather
  than change hers.
- `sheet.mjs` takes file NAMES inside its folder, not full paths. `shoot.mjs` and `still.mjs` name
  up to 26 moments a step (a to z).
- A long step that repeats earlier lines (a poem said whole, a recap): `findclip.mjs <long.mp3>
  <short.mp3>` finds where each line's own short clip is said inside the long one; loudness shows
  bursts, not words.
- Thickening Hindi letters fills in the small marks (the dot of ँ): keep any extra stroke under
  about 3% of the letter size.
- In `still.mjs` give all the times of one step in ONE entry; a step listed twice overwrites its
  first pictures.
- `sheet.mjs` `W` is the width of ONE cell.
- In zsh an unmatched glob aborts the command: quote globs. Do not clear a picture folder with
  `rm -rf` (the safety check may block the whole command): use a NEW folder name for each round.
- "Builder file" means the play code under `app/src/builders/`. The "build tool" is the lesson's
  script in `tools/build/`: that one is rewritten in place, never doubled.
- A server started with `nohup … &` inside a command can die when the command ends: start it as a
  background task and note its pid.
- `still.mjs` gives black or misplaced "before" pictures of old lessons that walk between stands:
  use `shoot.mjs` for the "before" sheet.
- A `letter3d` word's `model-loaded` event does not bubble: a word made inside your builder needs
  its own listener (to switch off its shadow on the set, or to measure it).
- `measure.mjs` under-reads white, pale or many-coloured things on the pale round: work the size
  out (437 x height / distance) or read it off the picture, and say which you did.
- `app/assets/library.json` is not a plain array.
- Solid Hindi in two colours (a letter and its matra) is possible: take each glyph's outline from
  the font and place it where the browser places it in the WHOLE string, then compare your drawing
  with the browser's own writing of that string (see `matraplay.js` in the `matra` archive).
- A copied sign that flies across a written word makes it look misspelled for a moment: let it
  fade or drop straight to its resting place.
- On a busy machine `shoot.mjs` can slip into the next step or stop early: prefer `still.mjs` for
  every round after the "before" sheet (and for "before" too if `shoot.mjs` misbehaves).
- `loudness.py` shows bursts of voice, not hissing sounds: words that begin with s, sh or f start
  a little before their burst.
- Decide the word's place before the play: if clouds, a moon or a tall thing need the right side,
  the word stands on the left, in every step.
- `step-timing.js --dry` takes several minutes and prints nothing until it ends: run it in the
  background.
- Still pictures can miss a one-frame jump (an animal that flips for an instant at the start of a
  run): step through one whole step frame by frame at least once, or compare each frame with the
  one before and look at any sudden big change.
- `toneMapped: false` keeps strong colours true but washes pale ones out (a cream stand turns
  lemon): use it for bright things and words, not for pale stands and pages.
- `measure.mjs` counts everything that differs from the page, so a stand or a pale round behind
  the thing spoils the number: measure against a picture of the empty set, or hide the stand.
- `card.mjs` cannot fit a very wide set: crop the card (800×496) from a normal step picture.
- Round things far to the side look stretched in the flat view: turn them a little to face the eye.
- A traced solid letter whose front edge is rounded INWARD can fill small hollows (the bowl of ख):
  trace it a little thinner and let the rounding grow outward, then zoom in on every word.
- A sign taught by itself (a matra, the dot, the moon dot) is best shown by the word standing first
  WITHOUT it, then the sign arriving: see `anusvar-letters.js` in the `anusvar` archive.
- `loudness.py <clip> [window_ms] [quiet]`: the window is the SECOND argument and `quiet` the
  third; its chart runs in rows of 5 seconds, so a long clip goes on in a second row. The list of
  bursts under the chart is the safer thing to read.
- A step may already play a sound of its own (a chime, a croak) at a fixed moment: find it in the
  old lesson first, keep it at exactly that moment, and act it there.
- `shoot.mjs` stops the whole run if one asked time is too close to the end of its step: keep
  every time at least a second inside the step.
- `findclip.mjs` also finds a word said twice inside one clip, or the same counting word in a
  sister clip ("one, two, three" of step 2 inside step 7).
- Before timing a repeated word ("bounce, bounce, bounce", "up, up, up"), count how often each
  language's clip really says it: the voice may say it two or four times where the script has
  three. The play follows the voice.
- `findclip.mjs` is unreliable on phrases shorter than about a second: match the whole line, then
  check the place against the bursts from `loudness.py`.
- WEIGHT. `tools/check/lessons.js` counts only library models, so measure every step with
  `node "$KIT/scripts/weight.mjs" <base> <lesson id>` (it reads the renderer's own triangles and
  draw calls with the shadow pass counted in; a plain read of `renderer.info` misses the shadows)
  and keep every step under about 120,000 triangles and 150 draw calls. What made a crowd of seven toy
  people go from 171,000 triangles / 241 calls to 98,000 / 82 with the same look: each person one
  mesh moved by its joints (not 15 pieces), all people sharing two materials, fewer segments on
  small or far curves, no shadows from tiny parts, each tool made only when first shown, and fewer
  curve steps on big 3-D words (`letter3d` takes optional `curves` and `bevels` in the `jobs`
  archive). See `jobs-folk.js` in the `jobs` archive.
- Rain drawn in front of a face looks like tears: keep drops out of the space between the viewer
  and a figure's face.
- `measure.mjs` takes its box as left, top, WIDTH, HEIGHT (not right and bottom).
- When `findclip.mjs` is unsure (a short clip that also holds the translation), cut out one word
  and look at a sound picture: `ffmpeg -i clip.mp3 -lavfi showspectrumpic=s=1600x400 out.png`.
- A rhyme step is long because the tool gives slow say-along time: fill the spare time with a
  gentle repeat of the act, never with a still picture.
- Scratch pictures go in a subfolder of your own with your lesson's name: plain names such as
  `a.png` in a shared scratch folder overwrite another agent's files.
- WHICH RULE GIVES WAY when a big player, a second player and a line of words cannot all fit
  inside the headset guides (35° to the side, 25° up): keep, in this order, (1) faces and the
  taught thing never hidden, (2) the taught thing big, (3) words whole and readable, (4) the
  angles. Say in the report which angle was passed and by how much.
- The caption bar starts at about y = 580 with one row, 545 with two and about 508 with three
  (the long "say it all together" steps): keep feet and small things above it in those steps.
- A thing the same colour as the page vanishes (golden wheat on a golden page): pick the page
  colour AFTER the thing, as its quiet opposite.
- A-Frame components already own the names `play`, `pause`, `init`, `update`, `tick`, `tock`,
  `remove` and `after` is used by the lesson player: a builder method with one of those names
  breaks the lesson. Give your own methods plain other names (`act`, `runStep`).
- Taking away the child's walk at the start of a step makes that step's voice begin sooner:
  time the acts again after you remove a walk.
- Up and down, in and out, ahead and behind are clearest from the SIDE (a hill, a race, a slide).
- A swing, a seat or a frame seen exactly from the side hides the rider's face behind its posts:
  turn it about 55° towards the eye.
- A name ABOVE a thing costs the thing its height; when the thing must be 40–50% tall, stand the
  name beside it.
- With `toneMapped: false` whites burn out on a pale page: give white paper, a white stand or a
  white shirt a slightly darker tint (about #e8e4dc) so their edges still show.
- A thing held in front of a big-headed toy child covers the face: hold it level with the body, in
  the hand nearer the middle of the picture.
- A ball far to the side looks egg-shaped in the flat view (wide angle), though it is round in a
  headset: keep balls and faces near the middle, and do not squash them to "fix" the flat view.
- One word place for two groups (ONE left, MANY right): put each word on the FRONT of the stand
  under its group; that is one fixed place and also under the group.
- Run Python on downloaded files with `-I`.
- Photo-scanned people cannot smile; a drawn-on smile looks stuck on. Build figures instead.
- Words placed above a tall thing leave the top of the picture empty and the thing small: put the
  word beside the head instead.
- Many lessons add an import line to `app/src/builders/index.js` and small options to shared files;
  when branches are merged, expect conflicts there and in `app/lands.json`, `package.json`,
  `app/lessons/index.json`, `firebase.json`, `raw/audio/*.json`. Keep every side's lines.
- A built toy animal must carry its two or three telling marks, or it reads as another animal: a
  "sparrow" with white discs round the eyes, an upright egg body and a speckled breast was an OWL
  to every eye (a sparrow has side eyes, a grey crown, a black bib, a plain breast and leans
  forward). A grown cow needs horns and an udder or it reads as a calf. Name the marks in the brief.
- Photo-scanned animals fail the same way as photo-scanned people: stern, grey, two styles beside a
  toy set, and they cannot flap or smile. Build them as toys (see `whosays-toys.js`,
  `younglife-clay.js`, `gharjeev-animals.js` in their lessons' own files; copy, never change).
- Night must be dark everywhere: a deep navy page AND dark ground and water, a big bright moon,
  stars. A sky that fades on the computer's own clock looks half done in a paused picture.
- When size is what is taught ("a little bird", "the Sun is the biggest"), keep ONE size table for
  everything shown together, in the build tool, and use it in every step. A measure thing set
  beside the taught thing stays still, upright and at the side; the light is on the taught thing.
- Small boxed Hindi (about 18 px on a grey card) was marked down in lesson after lesson. Write the
  Hindi straight on the page, about 30 to 35 px high, in the colour of its English word, under it.
- A danger is shown by a THING and a warm glow, never by a child being hurt: a ball rolls off the
  balcony wall and falls; the child reaches, stops, puts both hands behind the back and shakes the
  head; then the grown-up does the safe thing.
- The owner asked for arrows in the count-back lesson. There an arrow is allowed, as part of the
  number line: one long arrow lying along the row, green and growing left to right for counting
  up, orange and growing right to left for counting back, its tip at the number being said.
- A remake of a heavy lesson usually gets LIGHTER as well as better (326,000 triangles and 405
  draw calls became 31,000 and 64): scenery and scanned models are the weight.
- What a second look still found in lessons that looked finished (check these yourself first):
  a near child drawn BIGGER than a far parent (keep a family at one depth, parents at least 1.2
  times the child); a police officer in olive green who read as a soldier beside a postman in
  khaki who read as police (police: khaki and a peaked cap; postman: light blue, a bag, a letter);
  a knife held with its point towards the child, and a wet floor that ended as fun (the child
  must finish on the dry floor); a full bathtub in a lesson about saving water (bucket and mug);
  corn with no grains that read as a banana; a sound word over the wrong animal; a counted number
  that left the row before its word (it leaves when the NEXT is spoken); a rupee sign run into
  its number; a hand cut off at the wrist; a glass held over the eyes; cars on clouds in a recap.
- Before a merge, test the fixes TOGETHER without committing: `git worktree add --detach
  .work/worktrees/fix-all origin/main`, copy every worktree's changed and new files into it (only
  `app/src/builders/index.js` is shared: add each worktree's import lines), then run the four
  checks there. In zsh an unquoted `$IDS` is ONE argument: give the browser check its lesson ids
  through `xargs`.
- A NEW file needs a FREE name: before you write `app/src/builders/<name>.js` or
  `app/stages/<name>.json`, check that no such file exists (`ls`). An agent once named its play
  after a file that was another lesson's play and overwrote it; every check still passed. At the
  end `git status` must show no changed tracked file but your lesson, your build tool, `index.js`
  and your card picture. Whoever runs a batch checks this for every finished worktree.
- In a batch the name must also be free in the OTHER worktrees: two agents working at the same
  time both made `lambachhota.js` (tall/short and long/short) with the same component name, and
  neither could see the other's file on main. Before naming, also look in
  `.work/worktrees/*/app/src/builders/` and `.work/worktrees/*/app/stages/`. Whoever runs the batch
  runs `python3 -I "$KIT/scripts/clash.py" <prefix of this batch's worktrees>` each time a lesson finishes: it lists new files and
  component names that two worktrees share or that main already has. The later lesson is renamed
  (file, component, stage, tool, import line, backup), then its checks are run again.

- In a BATCH the full `step-timing.js --dry` is too heavy to run in every worktree: it reads every
  clip of every lesson, and ten at once took the machine's load from 20 to 52 on 14 cores. Each
  agent runs `node "$KIT/scripts/steptime.mjs" <lesson id>` from its worktree root instead (the same
  sums for its own lesson, a few seconds), and whoever runs the batch runs the full check once on
  the joined copy.
- FINISHING is judged up close, not on small sheets: cut 1:1 pieces out of a picture taken at the
  owner's window size (1324x908, double density) and look at hands, cloth, trees, walls and hills.
- TREES. A small tree model stretched to tree size has leaves as long as an arm, and drawn leaves look
  like a toy. What looks real: a shape of your own (trunk that forks, boughs, 12 to 15 heaps of leaves)
  that wears PHOTOS of leaves, fruit and bark taken out of a model the project already has
  (`tools/build/mango-tree-pictures.js`, `app/src/builders/manghar-trees.js`). One card is a branch end
  with some sixty sprigs, dark ones behind and bright ones in front; a leaf on the tree is as long as a hand.
  Shade every CORNER of a card by where it lies in the crown, so that no card is seen as a card. No shine
  on leaves (Lambert): the light from behind bleaches whole cards. Far trees fill the gaps under the crown.
  Two such trees and eleven far ones are about 6,400 triangles.
- A picture taken while many browsers run at once can lack a word whose font is still on its way:
  take it again alone before you call it a fault.

- A SONG. When the owner asks for a better sung line, look for a recording under CC0 or CC-BY (Freesound
  with the licence filter, Wikimedia Commons, ccMixter, Free Music Archive); NC and ND are not usable in this
  public app, and "free" libraries often are not. Read the sound's own page: one "child singing" was made for
  horror trailers. A plain voice without music is enough: `tools/build/twinkle-song.js` sets every syllable on
  the beat and exactly on its note, plays real harp and strings (CC0) under it, keeps the spoken parts as they
  are and writes the word times. Keep the voice about 9 dB above the music. You cannot hear it: measure (notes,
  clicks, level) and send the owner the file to listen to.
- A singer WITH a piano can be used too: `tools/lib/song.js` follows the sung note and takes the piano out between
  its overtones. Words the recording lacks can be put together from the same singer's own sounds (`baabaa-song.js`:
  a few words; `rainrain-song.js`: a whole rhyme nobody has recorded freely). Taking the piano out also wipes the
  short clicks of g, k, d and p: copy those from the untouched recording (`hit`). Read cutting times with the
  tool's own clock: times read from a wav picture of an mp3 are about 0.06 s late.
- To judge sung words without hearing them, let the Mac's own speech recogniser write down the voice alone. It is
  unsteady with repeated words, so it helps to compare two versions; it does not prove that a word is clear.
  Say which words are doubtful and let the owner listen.
- When the recording has the very words of the line, do not cut it into syllables: `follow` in `tools/lib/song.js`
  keeps the line whole, only stretches the time between the vowels and sets the notes right. The recogniser then heard
  "Hickory, dickory, dock, the mouse ran up the clock" almost word for word; the same line in pieces (`sing`)
  was heard as nonsense. Give a word like "struck" time before the next beat.
- OCTAVE TRAP. A high singer over a piano can be read one octave too low, and then the voice comes out dull. Look at the
  distance between the overtones in a sound picture before you believe the note, and raise `lo`.
- ffmpeg fed from memory sometimes hangs: give it a time limit and one more try.
- Animals: judge the colour the words name. A "black" sheep lit by a warm sun came out brown; make it charcoal
  with a warm edge. A mouth thrown open to the sky looks frightening: head level, mouth half open. A cord or
  garland is half sunk in the wool and bends with the neck, or it reads as a hoop.
- Work out every act of a sung lesson from the word-times file and the beat, never from typed seconds: then a
  new recording costs one run of the build tool.
- To go faster, split the work: the builder only builds and hands back as soon as all steps play; the one who
  judges freezes a copy (`cp -cR` of app and tools to a scratch folder, its own port) and runs the checks and
  the pictures there while the builder goes on mending.
- Answer cards stand flat to the viewer in one straight row, clear of the children: let the children step
  aside first. Things that hang in the sky (star picture, diamond, moon) must not touch in ANY step, and stay
  within 38 degrees to the side, or the headset cuts them off.

- LOOK AT THE OLDER VERSIONS FIRST. Before you replace a lesson, read its history (`git log --follow -- app/lessons/<id>.json`)
  and photograph the version before the present one with `shoot.mjs`. The owner once had a good, real boat ride that was
  replaced by a cartoon on a plain page, and wanted the old one back.
- A plain page is right for counting, letters and naming. For a rhyme or a story the owner asks to have FINISHED, build the
  real place it happens in (a yard, a verandah in the rain, an old hall), with one light, real surfaces and few things.
- Everything the voice NAMES must be seen, also in the sky: a lesson said "the sun is out" with the word SUN and a bright
  day, but no sun. Read the script once more against the finished pictures, noun by noun.
- WET GROUND. A puddle reads as water when it mirrors the sky, trees and a bright shirt, broken by rings; a stone reads
  as wet when it is darker and shines in streaks. Faint mirror pictures of faces look like stains: tone them down.
- A SMALL HERO (a mouse on a clock): let the view glide close when it acts and make the player up to 1.6 times bigger
  there; in its last scene too, or the child loses the one it came to see. Glide, never cut.
- HAND JUMPS. Pictures do not show an arm that jumps in one frame. Walk the whole play in 60ths of a second, note where
  every hand is, and list each place where it moves more than 5 cm further than in the slices before and after. Look
  hardest at step borders and where children take or leave each other's hands; blend over 0.2 to 0.3 s.
- People close to the picture edge: look at their elbow, ear and hand in every moment, not only at the pose you planned.
- When the free recording is already steady (measure where its notes begin), use singer and piano exactly as they are:
  nothing sounds more natural (`jackjill-song.js`). When it drifts and the piano is loud, `stretch` in `tools/lib/song.js`
  lays both on the beat together (`humpty-song.js`); taking a loud piano out ruined that voice.
- A lesson with a new layout does not need its old seat: check it from 0, 0.4 and 0.9 m back through the lens and mend its
  entry in `app/src/core/headset-seat.js`.
- IN A HEADSET THE SCENE IS NOT THE FLAT PICTURE. The child sits further back and the view hardly moves, so things that
  stand free on the flat screen can hide each other. Look at every moment with answer cards through the lens view before
  you hand over: in Humpty Dumpty the right answer stood behind the egg. There is no caption bar in a headset, so cards may
  lie low in front of the scene (`LOW` in `kila-khel.js`), about 1.25 m away.
- Tell a real headset by `sceneEl.renderer.xr.isPresenting`, not by `is('vr-mode')`: that is also true for a full screen.
- COMFORT. In a headset the view moves less than half a metre in a step, slowly, never up or down, and nothing comes nearer
  than 1 m. Give the lesson its own calm places for the headset (`SOFT` in `kila.js`).
- A canvas picture that changes its size after it was first drawn (a word whose Hindi font arrives late) needs
  `map.dispose()` before `map.needsUpdate = true`, or it stays wrong on the graphics card.
- A new texture family needs one licence note, `raw/textures/<name before the underscore>.meta.json`. Afterwards
  `node tools/build/credits.js` must leave no "UNLICENSED" and no "Licence not recorded" in `docs/CREDITS.md`.
- "The narrator never started" in several steps of the browser check, or pictures one step too late, may only mean that the
  Mac was overloaded. Look at `uptime`, wait until it is quiet, and run that lesson again alone before you believe it.
- Safari draws nothing while the lid is closed or the Mac is locked. Say that the Safari look is missing; do not guess.
- A HINDI RHYME nobody has recorded freely: let the lesson's own Hindi voice sing it on a tune of your own. `tools/lib/hindi-rhyme.js`
  does the work; copy `tools/build/bandar-song.js` (the richest example: long and short lines, syllables from other clips) and change
  the table. The tune must be your own: some of these verses are also known from films, whose tunes are not free.
  1. Look at each line: `showspectrumpic` of about a second at a time (0.05 s a grid line). Write for every syllable where its
     consonant starts and where its vowel starts. Cut the silence inside a line out with `gap`.
  2. The voice creaks at line ends (a crosshatched picture, pitch jumping or missing). Do not try to repair such a syllable: take the
     same one from another language's clip, which sings the same Hindi line first (`last: [cut, [clip, from, to], ...]`). The Odia
     voice is the clearest, but it adds a vowel to closed syllables: only use what sounds the same.
  3. Measure the pitch of every syllable in `voice.wav` against the tune. More than half a tone off means a rough source, not a wrong
     note. A window that begins too early measures the glide from the note before.
  4. Measure the balance BEFORE the files are made equally loud: the voice about 10 dB over the band above 220 Hz.
  5. The spoken meaning comes after the sung line, cut from the old clip. Look at every cut: it must lie in silence. Cuts that
     were only reckoned lay in the middle of an "and" and of a Hindi word. `voice-look.mjs` in the kit's `scripts` prints pauses,
     pitch and loudness.
  6. Send the first whole song to the owner early; only a person can judge the sung words.
- THE FIRST PICTURE. A rich lesson used to stand still for seconds when it opened, while prints, shaders and textures were
  made, and the greeting was missed. Give the lesson's own component `getReady(how) { return getReady(this, how); }` from
  `app/src/builders/get-ready.js` (a third argument tells when the game's small pictures are done) and set `this.gone = true`
  first in `remove()`: everything is then made in the dark before step 1. The component's `tick` must be a pure sum of the
  lesson's clock. Measure it: no task over 0.3 s after step 1 begins.

### VR friendly: a must before a lesson is handed over

The owner asked for this in plain words: "not too near my eyes and not too far from my eyes". Measure it in the lens view, never in
the flat page. The lens view is a local server: `PORT=4994 TARGET=http://localhost:<lesson port> node <main checkout>/.work/vrview/server.mjs`.

- DISTANCE. The taught thing, its word and the cards stand 1.0 to 3.0 m from the eyes (best 1.3 to 2.5 m), straight ahead: within
  15° to the side, between 20° below and 10° above the eye. Nothing nearer than 0.75 m. `scripts/distance.mjs` prints every step.
- WHOLE IN THE LENS. Cards and words at most 0.95 of the rim (`scripts/lenscards.mjs`). Look at a lens picture of EVERY step.
- THE ROOM STANDS UPRIGHT. Never tip or roll the set to show a table top: lay the thing on a slanted board. The child's own view never
  moves or zooms by itself: bring the thing nearer, or change the place in a short soft dark blink.
- THE POINTER ENDS AT 40 m. A windmill, cart or tree farther away cannot be touched in a headset though the mouse reaches it.
  `tick(sec, eye)` of `phulwari-touch.js` brings its touch ball to 30 m in the same line of sight; check with `scripts/farray.mjs`.
- WEIGHT counts both eyes and the shadow: at most 168,000 triangles and 150 draw calls an eye through one whole unbroken play.
- All of this is a picture on a Mac, not a headset. Say "not tried in a headset".

### Sound under the voice

- A lesson with only a voice is silent between its lines, and the owner noticed. Every lesson without a song of its own gets soft
  music: `music: musicOf('<id>')` in its build tool, and its id in `tools/lib/lesson-music.js`. Leave it out where sounds are taught.
- The tunes are our own, made by `tools/build/background-music.js` with CC0 notes. Check with `scripts/musicplay.mjs`: it must play,
  go round, stop at Pause and come back at Resume. Safari stays silent until the page is clicked once.

### Small faults found late

- Dark `still.mjs` pictures: the opening fade is caught. Take them with `shoot.mjs`.
- A rope, string or handle must be tied to the true moving end, worked out each frame, or it comes loose when the thing swings.
- A floating board needs a post or a string; a bird must grip its branch; stray hairs are read as cracks.
- A touch that gets no answer in `clicks.mjs`: try it again later in the step before calling it a fault; the thing may be moving.
- One fault under load is not a fault yet: play the old and the new version side by side, then believe it.
- Own work is written "own work" in a licence note, not "CC0"; a mixed note names both.

## 9. Doing many lessons at once

One agent per lesson, each in its own worktree on its own port, each given the full brief in
`references/brief-template.md`. Look at every "now" sheet yourself before showing it; send back the
ones that fail with numbered faults. Start the next topic as each one finishes. If a usage limit
stops the agents, their files are still in the worktrees: back them up, and resume or re-brief when
requests are accepted again. Finish lessons that are nearly done before starting new ones.

If the internet drops, every agent stops at once with "Can't reach the API server". Nothing is lost:
the files are in the worktrees and the preview servers keep running. When requests work again, send
each stopped agent a short message to continue from where it stopped (same brief, same rules). Do not
start a second agent on the same lesson.

Starting many agents in the same minute makes them all photograph "before" at once, and the machine
crawls (load twice the number of cores). Start them a few at a time.

### Running a big batch (what worked for 65 jobs at once)

- **One rules file for the whole batch** beside the briefs (for example `.work/<round>/TASK.md`):
  the never-broken rules, the free-name check, the busy-machine rules, and a "learnt in this round"
  list you add to as faults turn up. Each agent's prompt is then four lines: read the rules file,
  read your brief, your short name / worktree / port, and one lesson-specific caution.
- **A board.** Keep one small JSON of jobs (id, short name, port, state, agent) and mark each job
  `running`, `touchup` or `passed` with `node "$KIT/scripts/board.cjs" <jobs.json> river=passed`
  (with no marks it only prints the board). Keep about 20–25 agents going on a 14-core machine;
  start the next job as each one passes.
- **A gate for every report**, before you count it as passed:
  1. LOOK at its "now" sheet at full size (tile a few full-size stills when the sheet is too small);
  2. `sh "$KIT/scripts/gate.sh" <worktree folder name>`: only its own new files, its lesson, its
     build tool, its card and one import line may be changed; nothing deleted; no commit;
  3. `python3 -I "$KIT/scripts/clash.py" <prefix>`: no file or component name shared with another
     worktree or with main (the LATER lesson is renamed);
  4. its report says all four checks passed (timing by `steptime.mjs`), server stopped, backup made.
  A fault goes back to the SAME agent as a short numbered list; it keeps its worktree and its eye.
- **Sister lessons** (a game and its lesson, two lessons that share toys): start the second after the
  first has passed, tell it where the first one's files and pictures are, and tell it to COPY into
  files and component names of its own. Never import across worktrees.
- **Joining.** When every job has passed, make one clean worktree of `origin/main` and run
  `python3 -I "$KIT/scripts/join.py" <dest> <prefix> [<prefix>…]` (`--dry` first: it only lists
  files that two worktrees both changed). It copies every job's files, joins the import lines of
  `app/src/builders/index.js`, and refuses any other file two jobs changed differently. Then run
  the four checks ONCE on the joined copy: `npm test`, `node tools/check/lessons.js`, the browser
  check of every remade lesson, and the full `node tools/build/step-timing.js --dry`. Nothing is
  committed by any of this.
- Things the reports of a big batch keep saying, which the owner should hear once at the end: clips
  that were recorded short or with a word missing (they cannot be fixed without the voice engine),
  sets wider than the 35° headset guide, and "not tried in a headset".

## 10. A review round, a fix round, a second look

When many lessons are finished, test them before the owner sees them. This is the loop that found
15 teaching mistakes and 14 weak lessons among 121, and mended them.

1. **Photograph** every lesson: two exact pictures a step with `still.mjs` (half way, and 0.6 s
   before the end), one sheet a lesson, and a `lines.txt` (each step, its length, the English and
   Hindi line) into one folder such as `.work/critic/`. A few lessons give black or frozen pictures
   with `still.mjs`: the reviewer retakes those with `shoot.mjs`.
2. **Review**: `lesson-critic` agents, 6 to 8 lessons each, with `references/review-brief.md`. They
   change nothing and grade every fault A (teaches something wrong, or broken), B (confusing or
   ugly) or C (polish), with two scores out of ten.
3. **Choose**: every lesson with an A fault, and every lesson whose lower score is 6 or less, goes
   to the fix round. Measure the weight of each (`weight.mjs`) and put it in the brief.
4. **Fix**: one `lesson-polisher` agent a lesson, each in its own worktree and on its own port, with
   `references/fix-brief-template.md` (MEND or REMAKE, the reviewer's faults numbered, your own
   two sentences on what matters most). Start them a few at a time.
5. **Look yourself** at every before/after picture and every "now" sheet. Send back, with numbered
   faults, a result that only half passes (the same agent keeps its worktree and its knowledge).
6. **Second look**: photograph each mended lesson from its own worktree and give
   `references/second-look-brief.md` to fresh `lesson-critic` agents. They judge fresh first, then
   say which old faults are mended and which new ones the mending brought in.
7. Only then tell the owner, with a few before/after pictures and the weak points. Nothing is
   committed, pushed or deployed until the owner says so in their own words.
