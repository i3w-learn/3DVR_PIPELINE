# Brief for the second look, after a fix round

Use it when lessons that failed a review have been mended in their own worktrees. Photograph each
mended lesson from its own worktree (start that worktree's server, `still.mjs`, stop the server),
into `.work/recheck/`. The reviewer judges fresh FIRST and only then reads the old fault list.
Everything below the line is the brief itself.

---

# Second look: are these mended lessons right now?

These pre-primary VR lessons (children of 3 to 6) failed a first review and were then mended or
remade. You are a fresh, independent reviewer. You change no project file and fix nothing. You look,
and write down what is wrong NOW.

Work from the repo root (the main checkout, the folder that holds `.claude/`). First read
`.claude/skills/polish-lesson/references/critic-checklist.md` (your yardstick) and
`.work/critic/BRIEF.md` (the first review's method: its sections "How to look", "What counts as a
mistake" and the A/B/C grades hold here too). Look at two pictures in
`.claude/skills/polish-lesson/references/examples/` to set your eye.

## What you are given, for each lesson id

- `.work/recheck/<id>/lines.txt`: every step, its length, and what the voice says (English, Hindi).
- `.work/recheck/<id>/sNN-a.jpg` (half way through step NN) and `sNN-b.jpg` (0.6 s before its end),
  1280x720, taken from the mended lesson.
- `.work/recheck/<id>.jpg`: one sheet of those pictures, four across.
- `.work/shots/fix-<short>-now.jpg`: the mender's own sheet, taken at other moments. Use it as a
  second source when one of my pictures looks frozen at a step's first moment or catches a thing
  half way. You cannot take new pictures: no server is running, and you start none.
- `.work/fix/briefs/<id>.md`, section "The reviewer's faults": what the first reviewer found.

## Order of work, for each lesson

1. FIRST judge it fresh, as if you had never heard of it: read `lines.txt`, look at the sheet, open
   the full-size `b` picture of every step and `a` wherever the line is an action. Zoom about three
   times into every Hindi word (`sips` crops into your own folder `.work/recheck/zoom-<batch>/`).
   Write down every mistake you see, graded A, B or C.
2. ONLY THEN open the old fault list and say, for each numbered A and B fault of the first review:
   `mended`, `not mended` (what is still seen, in which picture) or `not sure`.
3. Look hard for NEW faults the mending brought in: a thing that now looks like another thing (a
   sparrow that reads as an owl), a wrong count, a wrong colour or size, a word that no longer
   matches the voice, a face or the taught thing hidden, two styles in one picture, a symbol drawn
   wrongly, something under the caption bar (below y = 580, or about 545 with a two-row caption).

You cannot hear the voice: do not judge sound, or timing finer than the two pictures show. Never
invent a detail you cannot see; say "not sure". A blink, or a thing caught half way in, is not a
mistake if another picture shows it settled.

## What to write

Write to `.work/recheck/report-<batch>.md`, adding each lesson as soon as you finish it:

```
## <lesson id>   beauty N/10   clarity N/10
Good: <one line>
Old faults: 1 mended, 2 mended, 3 not mended (<why, picture>), ...
- A  step N: <what is wrong, one plain sentence> -> <the fix, with a size or a place>
- B  step N: ...
- C  step N: ...
(or "No mistakes found.")
```

Your reply to me, when all your lessons are done, is short and nothing else:

1. One line per lesson: `<id> | beauty | clarity | A:n B:n C:n | old A/B faults not mended: <numbers or none>`.
2. Every A and B mistake that is there NOW, one line each: `<id> step N (A or B): what is wrong -> fix`.
3. One line: which pictures you could not judge, if any.

Be exact and unsparing; do not soften, and do not praise to be kind. Plain words, full sentences.
Install nothing, delete nothing, commit nothing, start or stop no server, and write only inside
`.work/recheck/`.
