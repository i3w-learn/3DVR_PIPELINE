// The board of a batch of lesson jobs.
//   node "$KIT/scripts/board.cjs" <jobs.json>                      print the board
//   node "$KIT/scripts/board.cjs" <jobs.json> river=passed dino=running market=touchup
// <jobs.json> is a list you write once: [{ "id": "<lesson id>", "short": "river", "port": 4892,
// "state": "briefed" }, ...]. A job is named by its short name or its lesson id. States are free
// words; briefed, running, touchup and passed are the ones the guide uses.
const fs = require('fs');
const [file, ...marks] = process.argv.slice(2);
if (!file) { console.log('usage: board.cjs <jobs.json> [short=state ...]'); process.exit(1); }
const jobs = JSON.parse(fs.readFileSync(file, 'utf8'));
for (const mark of marks) {
  const [key, state] = mark.split('=');
  const job = jobs.find((j) => j.short === key || j.id === key);
  if (!job) { console.log('no such job:', key); continue; }
  job.state = state;
}
if (marks.length) fs.writeFileSync(file, JSON.stringify(jobs, null, 1) + '\n');
const by = {};
for (const j of jobs) (by[j.state] = by[j.state] || []).push(j.short);
for (const s of Object.keys(by)) console.log(s.padEnd(9), String(by[s].length).padStart(3), by[s].join(' '));
