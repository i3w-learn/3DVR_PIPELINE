# Brief for mending ONE lesson that failed a review (give this to a `lesson-polisher` agent)

Fill in every `<…>`. Copy the reviewer's faults word for word and NUMBER them: the mender answers
each one by its number. Add your own two or three sentences under "What must be put right first",
because a list of twenty faults hides the one that matters.

Two kinds of work:

- **MEND**: the lesson is good and has a few faults (a wrong count, a wrong colour, a thing hidden).
  Change only what the faults name; keep the rest exactly.
- **REMAKE**: the look itself failed (a scenery background, stern photo-scanned people or animals,
  two styles, nobody acts, far too heavy). Rebuild it to the bar on a plain page with built toy
  figures; keep what the reviewer praised.

---

# Fix brief: <Topic> (`<lesson id>`)

KIND OF WORK: <MEND | REMAKE>. This lesson failed an independent review (beauty <n>/10, clarity
<n>/10). <One sentence: mend only the faults below | rebuild the parts named below to the bar>.

## The lesson

- Lesson `<lesson id>`, <n> steps, stage `<stage>`, card `<card id>` (picture `app/assets/lands/<card id>.jpg`).
- Build tool that writes it: `tools/build/<name>.js` (edit that one in place; never a second tool).
- Its builder files under `app/src/builders/` and its stage: change them in place if they are this
  lesson's own, or add a new file of the lesson's own. Before changing a file, check that no OTHER
  lesson uses it (`grep` the component names and the stage name in `app/lessons` and `app/stages`);
  if one does, copy what you need into a new file instead. Delete no file.
- Lines and step lengths: `<path>/lines.txt`.
- Pictures of the lesson as it is now (two moments a step): `<folder>`, and one sheet `<sheet.jpg>`.
- The reviewer's own extra pictures: `<folder or "none">`.
- Weight now, shadows counted: heaviest step <n> triangles (step <n>), <n> draw calls (step <n>).
  Guide: every step under about 120,000 triangles and 150 draw calls. Measure with
  `node "$KIT/scripts/weight.mjs" <base> <lesson id>`.

## What must be put right first

<Your own direction in two or three sentences: the one or two things that decide whether the lesson
passes. For built toy people or animals name the accepted file to copy FROM (never to change), for
example `app/src/builders/jobs-folk.js` (light toy people) or `app/src/builders/wildplay-clay.js`
(toy animals).>

## The reviewer's faults

A = teaches something wrong or is broken. B = clearly confusing or ugly. C = small polish. Mend EVERY
A and B. Mend each C that is cheap. If you judge a fault to be mistaken (the reviewer saw only still
pictures), say so in the report with a picture that shows why.

1. <A|B|C> step <n>: <what is wrong> -> <the fix>
2. …

What the reviewer found good (keep it): <one line>.

## How to work

1. First read `.claude/skills/polish-lesson/SKILL.md` in full and `references/critic-checklist.md`,
   and look at the pictures in `references/examples/`. The rules there are never broken: the voice
   and the spoken text cannot change, no step may get shorter, delete no file you did not create,
   shared code only by small optional additions, install nothing.
2. Worktree: `git worktree add .work/worktrees/fix-<short> -b fix-<short> origin/main` from the main
   checkout, link `node_modules`, and start YOUR preview server on port <port> as a background task
   (note its pid). Other agents are working at the same time: touch no worktree but your own, no
   server but your own, stop no process you did not start, and keep scratch files in a folder of
   your own named `fix-<short>`.
3. Look at the "now" pictures above at full size, then mend. After each round take new exact pictures
   with `still.mjs` (two or three moments of every step you changed), LOOK at them at full size, and
   improve. At least two rounds; three for a remake.
4. Run the four checks in your worktree and read their output: `npm test`;
   `node tools/check/lessons.js`; `BASE=http://localhost:<port>/app/ WORKERS=1 node tools/check/browser/lessons.js <lesson id>`;
   `node tools/build/step-timing.js --dry` (in the background; it is slow). Measure the weight of
   every step.
5. Retake the card picture if the look of the lesson changed.
6. Deliver, in the MAIN checkout: `.work/shots/fix-<short>-before-after.jpg` (the worst fault, before
   beside after) and `.work/shots/fix-<short>-now.jpg` (every step, two moments each, under 8000 px
   on the longer side).
7. Back up your changed and new files to `.work/unmerged-lessons-backup/fix-<short>.tgz` (the
   command is in SKILL.md).
8. When you have finished, stop your own preview server (by its pid).

Do NOT commit, push or open a pull request. Put no person's name or private detail in any file and
send nothing to outside services.

## Report (short)

Answer every A and B fault by its number: mended (which picture shows it) or not mended (why). Then:
files changed; the four check outputs in one line each; the weight of the heaviest step now; the two
picture paths; what is still weak; "not tried in a headset".
