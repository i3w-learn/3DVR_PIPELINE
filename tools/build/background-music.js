/**
 * The soft music under the lessons that have a voice but no song of their own.
 *
 *   node tools/build/background-music.js <folder of instrument notes> <folder for the music> [tune]
 *
 * Four small tunes, made for this app: morning (things and places), play (numbers and games), story (tales and words),
 * night (sky and sleep). They use the five notes of raga Bhupali (sa re ga pa dha), so that no note is ever sour under a
 * voice. Real single notes of harp, flute, glockenspiel, violins and plucked cellos (VS Chamber Orchestra: Community
 * Edition, CC0: raw/music/baabaa-notes.meta.json) are played by tools/lib/song.js. Each tune goes round without a seam:
 * what still rings at its end is laid over its beginning.
 */
import fs from 'node:fs';
import path from 'node:path';
import { SR, band, echo, level, write } from '../lib/song.js';

const [NOTES, OUT, ONLY] = process.argv.slice(2);
/** Steps of the scale to half tones: 0 sa, 1 re, 2 ga, 3 pa, 4 dha, 5 the sa above. */
const BHUPALI = [0, 2, 4, 7, 9], tone = (d) => 12 * Math.floor(d / 5) + BHUPALI[((d % 5) + 5) % 5];

/**
 * `melody`: bars of [step of the scale, beats]; null is a rest. `ground`: one chord a bar, in half tones over the key
 * (only notes of the scale and its fifths). `lead` plays the melody; in the second half `second` takes it.
 */
const TUNES = {
  morning: {
    key: 62, beat: 0.62, lead: 'flute', second: 'harp', bells: 4,
    ground: [[0, 7, 16], [0, 7, 16], [9, 16, 21], [7, 14, 19], [0, 7, 16], [9, 16, 21], [7, 14, 19], [0, 7, 12]],
    melody: [[[2, 1], [3, 1], [4, 2]], [[3, 1], [2, 1], [1, 1], [2, 1]], [[4, 1], [5, 1], [4, 1], [3, 1]], [[1, 3], [null, 1]], [[2, 1], [3, 1], [5, 2]], [[4, 1], [3, 1], [2, 1], [1, 1]], [[1, 1], [2, 1], [1, 1], [-1, 1]], [[0, 3], [null, 1]]],
  },
  play: {
    key: 65, beat: 0.5, lead: 'harp', second: 'glock', bells: 2,
    ground: [[0, 7, 12], [0, 7, 16], [9, 16, 21], [7, 14, 19], [0, 7, 12], [9, 16, 21], [7, 14, 19], [0, 7, 12]],
    melody: [[[0, 0.5], [2, 0.5], [3, 1], [2, 1], [3, 1]], [[4, 0.5], [3, 0.5], [2, 1], [null, 1], [2, 1]], [[4, 1], [5, 1], [4, 0.5], [3, 0.5], [2, 1]], [[1, 1], [3, 1], [1, 1], [null, 1]], [[0, 0.5], [2, 0.5], [3, 1], [4, 1], [5, 1]], [[4, 0.5], [3, 0.5], [4, 1], [2, 1], [null, 1]], [[1, 1], [2, 1], [1, 0.5], [0, 0.5], [-1, 1]], [[0, 2], [null, 2]]],
  },
  story: {
    key: 60, beat: 0.7, lead: 'violin', second: 'flute', bells: 0,
    ground: [[0, 7, 16], [9, 16, 21], [7, 14, 19], [0, 7, 16], [9, 16, 21], [0, 7, 16], [7, 14, 19], [0, 7, 12]],
    melody: [[[2, 2], [3, 1], [2, 1]], [[1, 1], [2, 1], [0, 2]], [[1, 2], [3, 1], [4, 1]], [[3, 3], [null, 1]], [[4, 2], [5, 1], [4, 1]], [[3, 1], [4, 1], [2, 2]], [[1, 1], [2, 1], [1, 1], [-1, 1]], [[0, 3], [null, 1]]],
  },
  night: {
    key: 57, beat: 0.84, lead: 'glock', second: 'flute', bells: 0,
    ground: [[0, 7, 16], [9, 16, 21], [0, 7, 16], [7, 14, 19], [9, 16, 21], [0, 7, 16], [7, 14, 19], [0, 7, 12]],
    melody: [[[3, 2], [2, 2]], [[4, 2], [3, 1], [2, 1]], [[1, 1], [2, 1], [3, 2]], [[1, 3], [null, 1]], [[4, 2], [5, 2]], [[3, 1], [2, 1], [3, 2]], [[1, 1], [2, 1], [1, 2]], [[0, 3], [null, 1]]],
  },
};
/** How high and how loud each player plays the melody. */
const PLAYER = { flute: [12, 0.05, 0.05], harp: [12, 0.075, 0.003], violin: [12, 0.03, 0.12], glock: [24, 0.03, 0.002] };

function make(name, play, have) {
  const T = TUNES[name], bar = 4 * T.beat, bars = T.melody.length, long = bars * 2 * bar, n = Math.round(long * SR), tail = Math.round(4 * SR), dry = new Float32Array(n + tail);
  for (let half = 0; half < 2; half += 1) for (let b = 0; b < bars; b += 1) {
    const t = (half * bars + b) * bar, chord = T.ground[b];
    // The harp goes up and down through the chord, never quite like a machine.
    [0, 1, 2, 1].forEach((k, i) => { const late = 0.012 * Math.sin(b * 7 + i * 5 + half); play(dry, 'harp', T.key - 12 + chord[k], t + i * T.beat + Math.abs(late), T.beat * 1.7, 0.05 * (i ? 0.78 : 1)); });
    if (have.cello && b % 2 === 0) play(dry, have.cello, T.key - 24 + (chord[0] % 12), t, bar * 0.9, 0.05);
    if (have.violin && name !== 'play') for (const c of chord.slice(1)) play(dry, have.violin, T.key + (c % 12), t, bar, 0.011, 0.5, 0.7);
    const who = have[half ? T.second : T.lead], [up, loud, soft] = PLAYER[half ? T.second : T.lead]; let at = t;
    for (const [d, beats] of T.melody[b]) { if (d !== null) play(dry, who, T.key + up - (up > 12 ? 12 : 0) + tone(d), at, beats * T.beat * 0.95, loud, soft, 0.4); at += beats * T.beat; }
    if (T.bells && have.glock && b % T.bells === T.bells - 1) play(dry, have.glock, T.key + 24 + (chord[2] % 12), t + 3 * T.beat, T.beat, 0.012);
  }
  const wet = echo(dry), all = new Float32Array(n);
  for (let i = 0; i < dry.length; i += 1) all[i % n] += dry[i] * 0.8 + (wet[i] ?? 0) * 0.28;
  return level(all, 0.5, 0.06);
}

const names = new Set(fs.readdirSync(NOTES).filter((f) => f.endsWith('.wav')).map((f) => f.split('_')[0])), find = (...a) => a.find((q) => names.has(q)) ?? [...names].find((q) => a.some((w) => q.startsWith(w)));
const have = { harp: find('harp'), flute: find('flute'), violin: find('vln', 'violin'), glock: find('glock'), cello: find('pizz') };
console.log('players', JSON.stringify(have)); const play = band(NOTES); fs.mkdirSync(OUT, { recursive: true });
for (const name of Object.keys(TUNES)) if (!ONLY || ONLY === name) { const x = make(name, play, have), f = path.join(OUT, `${name}.mp3`); write(f, x, ['-c:a', 'libmp3lame', '-b:a', '64k']); console.log(name, (x.length / SR).toFixed(1), 's', Math.round(fs.statSync(f).size / 1024), 'KB'); }
