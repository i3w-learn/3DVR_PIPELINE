# Brief for one lesson

Fill in the parts in CAPITALS and give the whole text to the agent that will do the lesson. An agent
knows only what its brief says, so leave nothing out. The middle part (the play) is where the lesson
is won: write one clear picture for every spoken line.

---

Work on topic NUMBER of the topic sheet: CLASS, SUBJECT, "TOPIC" — "WHAT THE SHEET SAYS THE VIDEO SHOWS".
Its lesson is `LESSON-ID` (card `CARD-ID`, stage `STAGE`, builder `tools/build/BUILDER.js`,
N steps: 1 "LINE" (SECONDS s) / 2 "LINE" (SECONDS s) / …). Read the script and durations first.
If the voice names other things than the sheet does, the voice wins.

Other agents are working at the same time in other worktrees: touch no worktree but your own, no
server but your own, and stop no process you did not start. Keep your pictures in folders that start
with `PREFIX-`.

First read `.claude/skills/polish-lesson/SKILL.md` and `references/critic-checklist.md`, and look at
the pictures in `references/examples/`. The bar is high: plain solid background, the taught thing
big, every line acted at its word, a story, kind faces, nothing confusing.

Build this lesson to that bar:
- THE PAGE AND THE SET: one plain page of COLOUR in the lesson's own new stage; one low stand close
  to the child with a pale round of light behind; THE FEW SET PIECES.
- THE PLAYERS: WHO ACTS (built, smiling, one style).
- STEP BY STEP, each thing exactly when its line says it:
  · STEP 2 "KEY WORDS": WHAT IS SEEN, AND AT WHICH WORD;
  · STEP 3 …
- FIRST STEP: HOW EVERYTHING PEEPS IN. LAST STEP: HOW EVERYTHING GATHERS, each thing lighting as it
  is named (time against the clip; the four language clips differ).
- WORDS: one style, one place, one letter height; the Hindi the lesson already has, whole and correct.
- BIG and close. Flat teacher view: 1280×720, focal about 437 px, horizon y = 360, caption bar below
  y = 580, eye 1.25 m; a thing H tall at distance d is 437·H/d px; a base at height b shows only if
  437·(1.25 − b)/d ≤ 220; the stand 0.4–0.5 m high and 2.2–2.8 m away; within about 35° either side
  and 25° above eye level.
- No rings, arrows, crosses, ticks or floor hoops; nothing that is not named.

Steps:
1. Make your worktree `.work/worktrees/NAME` on branch `TOPIC-polish` from `origin/main`, link
   `node_modules`, start a preview server on port PORT (note the pid).
2. Photograph every step, look at full size, save a "before" sheet.
3. Rebuild: the play goes in a NEW builder file under `app/src/builders/` and a new stage; the
   lesson's existing `tools/build/BUILDER.js` is rewritten in place so one tool still writes the
   lesson. No voice engine: spoken text and clips cannot change and no step may get shorter. DELETE
   NO FILE you did not create. Shared code only by small optional additions. Mind the checker's
   budgets. Install nothing on this machine. Time each act to its word with
   `scripts/loudness.py`, for each of the four languages.
4. At least three rounds of build → photograph → LOOK → improve; critique your own sheet with the
   checklist and fix what you find. Run the four checks. Retake the card picture (800×496).
5. Deliver `.work/shots/PREFIX-before-after.jpg` (STEP TO COMPARE) and `.work/shots/PREFIX-now.jpg`
   (every step, two or three moments each, under 8000 px on the longer side), in the MAIN checkout's
   `.work/shots/` folder. Take them with `scripts/still.mjs` if the machine is busy.
6. Back up your changed and new files to `.work/unmerged-lessons-backup/NAME.tgz` in the main
   checkout (the command is in SKILL.md).

Do NOT commit, push or open a pull request. Put no person's name or private detail in any file and
send none to outside services.

Report briefly: stage; what was wrong; what you changed (files); check outputs; picture paths;
server pid and port; what is still weak; and where this method was unclear or wrong.

---

## A follow-up brief, when the first result fails

Say what passes in one line, then number the faults, each with its fix and a size or place:
"1. THE PEOPLE: stiff photo models with serious faces → replace by built smiling figures in one
style. 2. SIZE: the named person is only 25% of the picture height → bring forward to about half."
Ask for new pictures under a new prefix (`PREFIX2-`), the checks again, and a point-by-point report.
