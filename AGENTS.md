# Notes for any AI agent working in this repository

This is a WebXR (A-Frame) app of pre-primary VR lessons. Lessons are generated: edit the builder in
`tools/build/`, never the JSON in `app/lessons/`.

**To polish, fix or rebuild a lesson, first read `.claude/skills/polish-lesson/SKILL.md` in full and
follow it.** It holds the look the owner accepts, the rules that are never broken (the voice cannot
change; delete no file you did not create; no commit or push unless asked), the picture tools, the
checks to run, example pictures and a brief template.

Checks: `npm test`, `node tools/check/lessons.js`, the browser check in `tools/check/browser/`, and
`node tools/build/step-timing.js --dry`.
