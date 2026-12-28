---
name: new-lesson
description: Use when someone asks for a lesson that does not exist yet in this project — "make a lesson on vegetables for nursery", "we need a VR lesson about traffic lights", "create content for the topic…", "add a new topic" — as one sentence or a few, usually from a person who is not technical.
---

# Make a new lesson

From one sentence ("a lesson on kitchen things for LKG") to a locked lesson the person can open,
with a picture of every step to say yes or no to.

**The craft is `.claude/skills/polish-lesson/SKILL.md`. Read all of it first**, then its
`references/critic-checklist.md`. It holds the bar the owner judges by, the numbers of the flat
view, the recipe, the picture tools and the checks. This page adds only what a NEW lesson needs
that a rebuild does not: the questions, the script, the yes before building, the names, the lock,
and the voice.

Where polish-lesson says "only the 70 Excel lessons": that rule protects lessons that exist. A new
lesson asked for by name is allowed. Every other rule there holds, above all: touch no file another
lesson uses, and commit nothing unless asked.

## The road

| # | Do | Stop? |
|---|---|---|
| 0 | Is there a lesson on this already? | **Stop** if yes |
| 1 | Settle class, subject, id | ask only what is missing |
| 2 | Write the script and show it | **Stop for a yes** |
| 3 | Get the models (`add-model` skill) | |
| 4 | Make a worktree, build, look, improve (polish-lesson §6, from its step 2) | |
| 5 | Lock it, give it a card | |
| 6 | Other languages, then the voice if this laptop has one | |
| 7 | The four checks | |
| 8 | Show every step, and report | |

### 0. Is it already here?

```
grep -n -i "<topic word>" app/lands.json
ls app/lessons | grep -i "<topic word>"
```

Try the Hindi word and near words too (vegetables, sabji, veg). If a lesson covers it, give the
person its address (`?role=teacher&lesson=<id>`, with `&review=1` if `lands.json` marks it
`"review": true`) and ask whether it will do. Never rebuild a lesson that exists because someone
asked for "a lesson on" its topic: most are liked as they are.

### 1. Class, subject, id

The id is `subject-class-topic`: subject `eng`, `hin`, `math`, `evs` or `gk`; class `nur`, `lkg` or
`ukg`; topic in lowercase words with hyphens. `evs-lkg-kitchen-things`. If the sentence does not
say the class, ask that one question. Work out the subject yourself.

### 2. The script, and the yes

Write the whole lesson as a table and show it BEFORE building anything:

| Step | The voice says (English) | Hindi | What the child sees, and at which word |
|---|---|---|---|
| 1 | Hello kids! Today we will meet the things in our kitchen. | नमस्ते बच्चो! … | The word KITCHEN; a stove, a pot and a spoon come in. |

- 6 to 10 steps. The first says hello and names the topic; the last gathers everything.
- One or two short sentences a step, in words a child of three to six knows. Say what can be SEEN
  ("The apple is red"), not what must be believed.
- Every line is acted: the last column says what happens, at which word. A row of labelled things
  is not a lesson (polish-lesson §1, §5 and its "patterns by kind of lesson").
- Things a child in India knows: roti not toast, a matka, an auto-rickshaw.
- Under the table, list the models needed, and mark each "in the library" or "to find".

Then stop and ask: "Is this the lesson you want? Change any line now." A clip is named after its
step, so a line changed after the voice is recorded means recording again. Build nothing until
the person says yes.

### 3. Models

For each one marked "to find", follow the `add-model` skill. Models already in the library are
used as they are.

### 4. Build

polish-lesson §6 from step 2 (worktree, own port) to step 6, with these differences for a new lesson:

- There is no "before". Skip those pictures.
- New files, all the lesson's own: `tools/build/<name>.js` (writes the stage and the lesson),
  `app/src/builders/<name>.js` if the play needs its own drawing (one import line in
  `app/src/builders/index.js`), and `"content:<name>": "node tools/build/<name>.js"` in
  `package.json`. Then `npm run content:lessons` so the app can find the lesson.
- Copy the shape of a lesson of the same kind: `tools/build/trees.js` (a small play on a plain
  page, the recipe of polish-lesson §5) or `tools/build/fruits.js` (library models named one at a
  time on a table).
- A step's length to start with: 6 seconds for hello, 8 to 12 for a step with an act.

### 5. Lock it, and give it a card

A new lesson is locked until a person signs it off. In the lesson the builder writes:

```json
"gate": { "signedOff": false, "needs": "first look by the owner; made on <date> from a one-line request" }
```

Add its card at the end of `app/lands.json` with `"review": true`, the name in four languages, and
its picture (polish-lesson §6 step 8). Never set `signedOff` to true yourself.

### 6. Other languages, and the voice

- Marathi and Odia come from the tables `raw/translations/mr.json` and `or.json` (English sentence
  → translation). Add this lesson's new sentences to both, then `npm run content:translations`. A
  translation you wrote has not been read by a speaker of that language: say so in the report.
- **Is there a voice on this laptop?** `ls .tts/venv/bin/python`.
  - **No** (the usual case): the lesson is silent, and the teacher reads the caption. Leave `audio`
    off every step (`step(say, length, { show, audio: undefined })`), or the check fails on missing
    clips. Say "no voice yet" in the report. Do not use `--provider system` or `gemini`.
  - **Yes**: `npm run content:audio-names`, then for each of `en hi mr or`
    `node tools/build/narration.js <lang> --provider parler --only <lesson id>`, then
    `npm run content:timing`. Then time each act to its word (polish-lesson §6 step 1).

### 7. Checks

The four of polish-lesson §6 step 7, all read, all passing. Also `npm run content:status`.

### 8. Show and report

One sheet of every step (polish-lesson §6 steps 3 and 9), by its full path, and the address to open
the lesson: `http://localhost:<port>/app/?role=teacher&lesson=<id>&review=1`. Then, in plain words:

1. done or not done;
2. what each step shows, in one line each;
3. models that were found or made for it;
4. voice: recorded, or silent;
5. what is still weak, and "not tried in a headset";
6. that it is locked, in its own worktree, and nothing is committed.

## Stop and ask

| When | Ask |
|---|---|
| A lesson on the topic exists | "This one is here already. Will it do?" |
| The class is not said | "Nursery, LKG or UKG?" |
| The script is written | "Is this the lesson you want?" Wait for yes. |
| The topic may frighten or divide (injury, death, religion, a real person) | Ask before writing a script. |
| Money (an AI-made model) | Ask, with the price. |

Everything else, do without asking.

## Never

- Change a lesson, stage, builder or shared file that another lesson uses.
- Hand-edit `app/lessons/*.json`: the builder writes it.
- Unlock a lesson, publish, commit, push or merge unless the owner asks in their own words.
- Call a first build finished. Three rounds of look-and-improve at least (polish-lesson §6 step 5).
