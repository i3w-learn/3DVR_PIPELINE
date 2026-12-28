---
name: add-model
description: Use when someone asks for a 3D model, object, animal or prop for this project — "we need a pressure cooker", "get me a peacock", "find a model of…", "download it from Sketchfab", "the lesson needs a…", "show me how it looks" — or when a search finds nothing free and the thing has to be made.
---

# Add a model

From "we need a pumpkin" to a picture of the finished pumpkin the person can say yes or no to.

**The method is `docs/OBJECTS.md`. Read it in full first.** This page adds only what that document
does not say: the order of doors to knock on, where to stop and ask, what this laptop may be
missing, and how to show one model on its own.

The person asking is usually not technical. They want to see the thing, not read about it.

## The road

| # | Do | With |
|---|---|---|
| 0 | Is it already here? | `grep -n -i '"[a-z0-9]*<word>[a-z0-9]*": {' app/assets/library.json` |
| 1 | Find, and LOOK at the sheet | `node tools/fetch/find.js "real<name>=<search words>"` → `.work/find/real<name>.jpg` |
| 2 | Download | `node --env-file=.env tools/fetch/sketchfab.js <uid> real<name> <height in metres>` |
| 3 | Convert | `npm run content:std real<name>` then `npm run content:library` |
| 4 | Photograph it alone, and LOOK | `node .claude/skills/add-model/scripts/show.mjs real<name>` → `.work/show/real<name>.jpg` |
| 5 | Fix the record, repeat 3–4 | `raw/real<name>.meta.json` (the table of lines in `docs/OBJECTS.md` §3) |
| 6 | Credit and check | `npm run content:credits && npm run content:objects && npm run content:check` (see the note under the table) |
| 7 | Show the person | the picture file, and five plain lines (below) |

**Step 6 changes more than your model.** `docs/CREDITS.md` and `docs/OBJECT-REPORT.md` are
generated, and the copies in git are often behind, so they come back with lines about other models
too. That is expected: leave them, and say so in your report. So is the check's "1 file(s) in app/
are not committed yet", which only means the new model is not published.

**Step 0 first, always.** The library holds over 750 models. If the thing is there, photograph it
(step 4) and show it; ask whether it will do before fetching another. A second model of the same
thing takes a new id (`realcookertwo`), never the old one's. Search every word the thing goes by
(English and Hindi). A hit that is a different thing is not a hit: `realrangoli` is the pattern on
the floor, not the roller that draws it.

**Step 1: look with your own eyes.** Open the sheet with the Read tool. Names lie ("Cobra Staff" for
a cobra). Choose by the list in `docs/OBJECTS.md` §1: is it the thing, is it one thing, under
20,000 faces if possible, no brand, and for India the kind a child here knows (a pressure cooker
with a whistle, not a slow cooker). Two or three different searches cost a minute; do them before
deciding nothing is there. A search that prints "nothing free on Sketchfab" writes no sheet; that
is an answer too.

**Step 4: look again.** The sheet shows front (what the child sees; models face +z), three-quarter,
side and top, on a floor at y = 0 with 10 cm squares (1 m under anything over 2 m). Check: right
way up, the side that shows what the thing is turned to the child (say which side you chose),
sitting on the floor (base at y = 0.000), nothing extra that came with it
(a plate, a stand, a second object), textured, a believable size. Two or three rounds is normal.

Putting the model INTO a lesson is a separate job: `docs/OBJECTS.md` §4–6, and for a lesson that a
builder in `tools/build/` writes, change the builder, not the JSON (`AGENTS.md`). Do it only when
the person named a lesson.

## When Sketchfab has nothing

"Nothing" means: other words tried, `MAX_FACES=120000` tried, sheets looked at. Then, in this order:

1. **Poly Haven** (free scans, no key): `node tools/fetch/polyhaven.js <slug> real<name> <height>`.
   Good for rocks, plants, some furniture; few things. The slug is the last word of the model's
   address, `polyhaven.com/a/<slug>`; every model is listed at
   `https://api.polyhaven.com/assets?t=models`.
2. **Make it by code.** This is how the coins, notes, kirana shop, marigold and rangoli were made.
   Write `tools/build/<name>.js` on `tools/lib/makemesh.js` (`Part` with `box`, `tube`, `quad`;
   `picture` and `bumps` turn SVG into a colour map and a relief; `write` makes the `.glb`). Copy
   the shape of `tools/build/rupees.js`. Its limits: a `tube` runs only along x, y or z (a slanted
   rod you write yourself), and nothing can be cut out, so holes and windows are painted on. Build it at its real size in metres, base on y = 0, front
   facing +z, into `raw/real<name>.glb`, with the record beside it:

   ```json
   {
     "id": "realkolamroller",
     "source": "Made for this project — tools/build/kolamroller.js",
     "licence": "CC0",
     "url": "",
     "targetHeight": 0.2,
     "fit": "longest",
     "yaw": 0,
     "metallic": true,
     "note": "No free model shows it (searched: kolam roller, rangoli roller, 2026-12-28). Built by code from reference photos."
   }
   ```

   Leave `"metallic": true` out unless the thing is metal: without it brass comes out as matt
   yellow plastic, with it wood would shine. The field is `note`, as in the other records. Have the
   builder write the record as well as the model, as `rupees.js` does; then step 5's fixes go in
   the builder, because the next run writes the record again.

   Then steps 3–7 as for any model. Before choosing its numbers, search the web for the real
   thing's size and look at photographs of it, and compare the step-4 sheet against them. If you
   could not see a photograph, say so among the weak points and ask the person for one.
3. **Ask before spending.** An AI-made model (Tripo, Rodin, Meshy) or an artist costs money. Say
   what it costs (`docs/OBJECTS.md` §8) and wait for a yes.

**What code is good for, and what it is not.** Man-made things with plain shapes: a utensil, a
tool, a box, a sign, a simple building, a flower built from repeated petals. NOT animals, people or
anything whose character is in soft curves: a code-built animal looks wrong, and a wrong animal in
front of a child is worse than none. For those, say plainly that nothing free was found and offer
route 3 or a phone scan. Do not deliver one anyway.

## Stop and ask

| When | Ask |
|---|---|
| The thing is already in the library | "This one is here already. Will it do, or do you want another?" |
| `.env` is missing or has no `SKETCHFAB_TOKEN` | Ask them to put the token in `.env` themselves (`SKETCHFAB_TOKEN=…`, one line). Never take it in chat or on a command line. Searching needs no token, so do steps 0–1 first and have the pick ready. A good candidate you cannot download is NOT "Sketchfab has nothing": wait for the token, do not build instead. A search that truly finds nothing needs no token: go on to the next section. |
| The model would replace one already in a lesson | Ask. "Never replace a model Manas likes." |
| Money | Ask, with the price. |
| An AI-made animal or person | Never into a lesson before the owner has seen it. |

Everything else, do without asking.

## What to show at the end

The picture, by its full path (`.work/show/real<name>.jpg`), then:

1. what it is and where it came from (author and licence, or "we made it by code");
2. its size, and its faces against the 150,000 a lesson has;
3. whether it moves;
4. what is still weak about it, honestly;
5. what happens next: which lesson it could go in, and that nothing is committed.

## This laptop may be missing things

- **No `.env`**: `npm run content:find` fails with `node: .env: not found`. Call
  `node tools/fetch/find.js …` directly, as in the table. Download cannot work until there is one.
- **`npm run content:std` with no id** tries every record in `raw/`, and the downloads themselves
  are not in git, so nearly all of them fail on a fresh clone. Always name the id.
- **No `.tts/venv`**: the Python builders (`tools/build/*.py`) need numpy and Pillow from it. Build
  new things in JavaScript on `makemesh.js` instead.
- **Chrome** must be installed for `show.mjs` (it drives the real Chrome, like the other picture tools).

## Never

- Copy a file into `app/assets/models/` by hand. Everything goes through `content:std`.
- Download anything that is not CC0 or CC-BY; the tool refuses, do not work round it.
- Edit `app/assets/library.json`, `docs/CREDITS.md` or `docs/OBJECT-REPORT.md` by hand.
- Commit or push unless asked.
