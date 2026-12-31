/**
 * Look at a voice in numbers, for songs made with tools/lib/hindi-rhyme.js. Run it from the root of a worktree that has tools/lib/song.js.
 *
 *   node voice-look.mjs pauses <clip…>                 every pause over 0.12 s: where a line ends and the spoken meaning begins
 *   node voice-look.mjs pitch <clip> <from> <to>       the note (60 = middle C) every 0.03 s; a dot = no clear note there
 *   node voice-look.mjs level <clip> <from> <to>       how loud, in dB, every 0.02 s: a cut must lie in the deepest valley
 */
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { decode, singer, SR } = await import(pathToFileURL(path.resolve('tools/lib/song.js')));
const [what, ...rest] = process.argv.slice(2), loud = (x, t, n) => { let s = 0; for (let k = 0; k < n; k++) s += (x[Math.round(t * SR) + k] || 0) ** 2; return Math.sqrt(s / n); };

if (what === 'pauses') for (const f of rest) {
  const x = decode(f), end = x.length / SR, found = []; let top = 0, from = null; for (let t = 0; t < end; t += 0.02) top = Math.max(top, loud(x, t, 441));
  for (let t = 0; t < end; t += 0.01) { if (loud(x, t, 441) < top * 0.06) from ??= t; else { if (from != null && t - from > 0.12) found.push(`${from.toFixed(2)}-${t.toFixed(2)}`); from = null; } }
  console.log(f.split('/').slice(-2).join('/'), `${end.toFixed(2)} s:`, found.join('  '));
} else if (what === 'pitch' || what === 'level') {
  const [f, a, b] = rest, out = [];
  if (what === 'pitch') { const v = singer(f, { to: 120, lo: 90, hi: 700 }); for (let t = +a; t < +b; t += 0.03) out.push(v.pitch(t) ? v.pitch(t).toFixed(1) : '.'); }
  else { const x = decode(f); for (let t = +a; t < +b; t += 0.02) out.push(`${t.toFixed(2)}:${(20 * Math.log10(loud(x, t, 882) + 1e-6)).toFixed(0)}`); }
  console.log(out.join(' '));
} else console.log('pauses, pitch or level: see the head of this file');
