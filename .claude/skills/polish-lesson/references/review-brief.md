# Brief for a review round (give this to each `lesson-critic` agent)

How to use it: first photograph every lesson to be reviewed (two exact pictures a step with
`scripts/still.mjs`: half way through the step and 0.6 s before its end; one sheet a lesson with
`scripts/sheet.mjs`; and a `lines.txt` with each step, its length and its English and Hindi line),
into one folder such as `.work/critic/`. Give each reviewer 6 to 8 lesson ids and a batch number.
Keep ONE preview server running for them (port 4800 below) so they can retake a doubtful step.
Reviewers change nothing. Everything below the line is the brief itself.

---

# Find the mistakes in these lessons

You are checking pre-primary VR lessons (children of 3 to 6) exactly as they are on the merged
`main`. The owner asked for one thing: **look at each lesson and tell me its mistakes.** You change
no project file and fix nothing. You only look, and write down what is wrong.

Work from the repo root (the main checkout, the folder that holds `.claude/`). Read
`.claude/skills/polish-lesson/references/critic-checklist.md` first: it is your yardstick. Look at
two pictures in `.claude/skills/polish-lesson/references/examples/` to set your eye.

## What you are given, for each lesson id

- `.work/critic/<id>/lines.txt`: every step with its length and what the voice says (English and Hindi).
- `.work/critic/<id>/sNN-a.jpg` and `sNN-b.jpg`: two exact pictures of step NN at 1280x720.
  `a` is half way through the step, `b` is 0.6 s before its end (everything should be settled).
- `.work/critic/<id>.jpg`: one sheet of all those pictures, four across. Good for a first look and
  for comparing steps. On a long lesson the sheet is too small to judge from: use the pictures.

## How to look

1. Read `lines.txt`.
2. Look at the sheet once for the whole: one page colour, one style, the same sizes from step to step.
3. Open the full-size `b` picture of **every** step, and the `a` picture wherever the line is an
   action (something must be happening at its word) or `b` shows a doubt. A lesson of more than
   25 steps that repeats one pattern (letters, numbers): open every third step in full and all the
   rest on the sheet cut into bands (`sips -c <height> <width> --cropOffset <y> <x> in --out out`).
4. Zoom about three times into every Hindi (Devanagari) word before you judge it: crop it with
   `sips` into your own folder `.work/critic/zoom-<batch>/`. Look for a clipped edge, a broken
   join, a missing matra, a wrong spelling.
5. The caption bar covers the picture below y = 580 (about 545 when the caption has two rows).
   Anything of the lesson under that line is hidden from the teacher.
6. If both pictures of a step look frozen at the step's first moment (nothing has arrived), the
   picture tool may be at fault, not the lesson. Take that step again in real time before you call
   it: `node .claude/skills/polish-lesson/scripts/shoot.mjs http://localhost:4800/app/ <id> .work/critic/extra-<batch>/<id> <step> <seconds,seconds>`.
   The preview server on port 4800 is already running: do not start or stop any server. Use the
   same command when one more moment would settle a doubt. Do not take pictures you do not need.

## What counts as a mistake

Anything the checklist names, and above all:

- **Wrong teaching**: the picture disagrees with the voice. A wrong count (the voice says five, four
  are shown), a wrong colour, shape, size, side or direction, the wrong thing named, a word on the
  page that is not the word spoken, a misspelt word, a broken Hindi word.
- **Not shown or not acted**: the voice names a thing or an action and the picture does not have it.
- **Hidden or cut**: a face, a hand, the taught thing or a word cut by the picture edge, by the
  caption bar, or covered by another thing.
- **Confusing**: two things merged into one shape, a thing left over from an earlier step, more
  than one thing asking for the eye, a second lesson taught by accident.
- **Too small or lost**: the taught thing under about a quarter of the picture height, or an almost
  empty picture.
- **Unreadable**: a word too pale, too small, or over something.
- **Jumps**: something that is in a different place or size in `b` than the story allows.
- **Not allowed**: a red cross (it must be a green plus), a flag or a map drawn wrongly, anything
  frightening, rings, arrows, ticks or floor hoops.

Grade each one: **A** = teaches something wrong, or is broken; **B** = clearly confusing or ugly;
**C** = small polish. You cannot hear the voice: do not judge sound or timing finer than what the
two pictures show. Never invent a detail you cannot see. If a picture is too small to be sure, zoom
or say "not sure". A blink or a thing caught half way in is not a mistake if the other picture
shows it settled.

## What to write

Write your review to `.work/critic/report-<batch>.md`. **Add each lesson to that file as soon as
you finish it**, so nothing is lost if you run out of room. For each lesson:

```
## <lesson id>   beauty N/10   clarity N/10
Good: <one line: what is good and must be kept>
- A  step N: <what is wrong, one plain sentence> -> <the fix, with a size or a place>
- B  step N: ...
- C  step N: ...
(or "No mistakes found.")
```

Your reply to me, when all your lessons are done, is short and nothing else:

1. One line per lesson: `<id> | beauty | clarity | A:n B:n C:n`.
2. Every A and B mistake, one line each: `<id> step N (A or B): what is wrong -> fix`.
3. One line: which pictures you could not judge, if any.

Be exact and unsparing; do not soften. Plain words, full sentences, no arrows inside the sentences
other than the one before the fix. Install nothing, delete nothing, commit nothing, and write only
inside `.work/critic/`.
