/**
 * A Hindi rhyme sung by the lesson's own voice: what every such song tool has in common.
 *
 * The spoken clips of the lesson are read from git as they were before the song. Of each line the silences are taken out, creaky
 * syllables are taken from another place where they are said clearly, and every syllable is set on a note (follow in song.js).
 * The instruments and the tune are the business of the song itself: tools/build/hathi-song.js is the pattern.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { SR, band, decode, echo, follow, level, singer, smooth, through, write } from './song.js';

const LANGS = ['hi', 'en', 'mr', 'or'], J = Math.round(0.008 * SR);
/** The Odia clips say the Hindi lines too, in a voice a little brighter: a piece of it is darkened until the two sound alike. */
const DARKER = 'equalizer=f=700:t=o:w=1:g=-2,highshelf=f=1900:g=-4.5';
/** `y` after the first `n` of `x`, 8 ms from one to the other. */
const join = (x, n, y) => { const z = new Float32Array(n + y.length); z.set(x.subarray(0, n)); for (let i = 0; i < y.length; i++) { const k = i < J ? smooth(i / J) : 1; z[n + i] = (i < J ? (x[n + i] || 0) * (1 - k) : 0) + y[i] * k; } return z; };
/** Without the silence before and after. */
const talk = (x) => { let a = 0, b = x.length; const loud = (v) => Math.abs(v) > 0.008; while (a < b && !loud(x[a])) a++; while (b > a && !loud(x[b - 1])) b--; return b - a > SR * 0.3 ? x.slice(Math.max(0, a - Math.round(0.04 * SR)), Math.min(x.length, b + Math.round(0.12 * SR))) : new Float32Array(0); };

/** One syllable: where its consonant and its vowel begin in the clip (seconds), its beat, its note above the key. */
export const s = (c, v, beat, note) => ({ at: [c, v], beat, note });

/** A small hand drum: `deep` is the open left hand, whose tone falls from `high` by `low`, else the ringing right hand. */
export function drum(mix, at, deep, gain, { low = 70, high = 46, ring = 262 } = {}) {
  const o = Math.round(at * SR), n = Math.round((deep ? 0.38 : 0.15) * SR); let a = 0, seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  for (let i = 0; i < n && o + i < mix.length; i++) {
    const t = i / SR, f = deep ? low + high * Math.exp(-t * 24) : ring + 20 * Math.exp(-t * 60); a += 2 * Math.PI * f / SR; const body = Math.sin(a) + (deep ? 0.12 : 0.28) * Math.sin(a * (deep ? 2.02 : 1.52));
    if (o + i >= 0) mix[o + i] += gain * (body * Math.exp(-t * (deep ? 9 : 26)) + rnd() * 0.2 * Math.exp(-t * 240)) * smooth(t / 0.0015) * (1 - smooth((t - n / SR + 0.03) / 0.03));
  }
}

/**
 * @param {object} song
 * @param {string} song.id the lesson
 * @param {string} song.before the commit that still has the spoken clips
 * @param {number} song.beat seconds; `bar` beats a bar; `key` the MIDI note that is 0 in the lines; `long` beats a line
 * @param {number} song.first beat 0 of the whole song in its clip, after the spoken greeting
 * @param {Record<string, object>} song.lines clip → { from, to, end, gap: [a, b], last: [cut, [clip, a, b], …], syl, words, … }.
 *   long: the beats of this line, where it has another length than the rest. gap: a silence taken out. last: from second `cut` on, these pieces of other clips ('hi/s12') instead; their syllables are written as if they followed `cut`
 * @param {(mix, play, clip, at) => void} song.under what is played under one line
 * @param {object} song.whole { clip, last: the beat of the last chord, sung: [[clip, beat], …], more(mix, play, t0), music: [[beat, beat], …] }
 * @param {Record<string, number[]>} song.spoken where the meaning begins in the old clips, line by line; `intro` where the greeting ends
 */
export function rhyme(song, [notes, out, only]) {
  const { id, before, beat, bar, key, long = 8, first = 2.6, lines, under, close, whole, spoken, intro, music = 0.5, tail = 0.7 } = song, T0 = 0.5, GAP = 0.4, play = band(notes); fs.mkdirSync(out, { recursive: true });
  const old = {}, clipOf = (lang, clip) => (old[`${lang}/${clip}`] ??= (() => { const f = path.join(out, `.old-${lang}-${clip}.mp3`); fs.writeFileSync(f, execFileSync('git', ['show', `${before}:app/assets/audio/${lang}/${id}-${clip}.mp3`], { maxBuffer: 1 << 26 })); const x = decode(f); fs.unlinkSync(f); return x; })());
  const dark = {}, from = (name) => { const [lang, clip] = name.split('/'); return lang === 'or' ? (dark[name] ??= through(clipOf(lang, clip), DARKER)) : clipOf(lang, clip); }, voices = {};
  for (const [clip, l] of Object.entries(lines)) {
    l.end ??= (l.long ?? long) - 0.5; let x = clipOf('hi', clip);
    if (l.last) { let [cut, ...parts] = l.last; parts.forEach(([name, a, b], i) => { x = join(x, Math.round(cut * SR), from(name).slice(Math.round(a * SR), Math.round((b + (i === parts.length - 1 ? 0.04 : 0.01)) * SR))); cut += b - a; }); }
    if (l.gap) { const [a, b] = l.gap, put = (t) => (t > a ? t - (b - a) : t); x = join(x, Math.round(a * SR), x.slice(Math.round(b * SR))); l.syl.forEach((q) => { q.at = q.at.map(put); }); l.to = put(l.to); }
    const f = path.join(out, `.line-${clip}.wav`); write(f, x.slice(0, Math.round((l.to + 0.06) * SR))); voices[clip] = singer(f, { to: 3.5, lo: 90, hi: 520 }); fs.unlinkSync(f);
  }
  /** A piece of the song `seconds` long, beat 0 at `t0`: [line, beat] pairs, `more` for music alone, `end`: the beat of the last chord. */
  function piece(seconds, t0, sung, { more, end, fade = 0.7 } = {}) {
    const n = Math.round(seconds * SR), solo = new Float32Array(n), them = new Float32Array(n), words = [];
    for (const [l, b] of sung) { words.push(...follow(voices[l], solo, lines[l], t0 + b * beat, { beat, key })); under(them, play, l, t0 + b * beat); } more?.(them, play, t0); if (end != null) close(them, play, t0 + end * beat);
    const m = through(them, `highpass=f=46,equalizer=f=2600:t=q:w=0.8:g=-3,volume=${music}`), v = through(solo, 'highpass=f=110,equalizer=f=3200:t=q:w=0.9:g=2.5,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=140:makeup=1.25'), wet = new Float32Array(n), x = new Float32Array(n);
    for (let i = 0; i < n; i++) wet[i] = (v[i] || 0) * 0.55 + (m[i] || 0) * 0.65; const e = echo(wet); for (let i = 0; i < n; i++) x[i] = ((v[i] || 0) + (m[i] || 0) + e[i] * 0.24) * (1 - smooth((i / SR - (seconds - fade)) / fade)); return { x, voice: v, band: m, words };
  }
  const all = (t0) => piece(t0 + whole.last * beat + 2.8, t0, whole.sung, { end: whole.last, fade: 1.3, more: whole.more });
  if (only === '--song') { const p = all(0.3); write(path.join(out, 'song.wav'), level(p.x, 0.82)); write(path.join(out, 'voice.wav'), level(p.voice, 0.82)); write(path.join(out, 'band.wav'), level(p.band, 0.6)); console.log('song.wav', (p.x.length / SR).toFixed(1), 's'); return; }

  const times = {}, rows = [...Object.keys(lines).map((l, k) => [l, k, piece(T0 + (lines[l].long ?? long) * beat + tail, T0, [[l, 0]])]), [whole.clip, -1, all(0.42)]];
  for (const [clip, k, p] of rows) {
    const last = k < 0, at = last ? first - 0.42 : 0, sung = level(p.x, 0.66), ends = +(at + sung.length / SR).toFixed(2), words = p.words.map(([w, a, b]) => [w, +(a + at).toFixed(2), +(b + at).toFixed(2)]);
    times[clip] = last ? { songEnds: ends, beat, bar, firstBeat: first, music: [...whole.music, [whole.last - 0.5, whole.last]], lastChord: +(first + whole.last * beat).toFixed(2), words } : { songEnds: ends, words };
    for (const lang of LANGS) {
      const said = last ? talk(clipOf(lang, clip).slice(0, Math.round(intro[lang] * SR))) : lang === 'hi' ? new Float32Array(0) : talk(clipOf(lang, clip).slice(Math.round(spoken[lang][k] * SR))), start = last ? 0 : sung.length + Math.round((GAP - 0.5) * SR);
      const x = new Float32Array(Math.max(Math.round(at * SR) + sung.length, said.length ? start + said.length : 0)); x.set(sung, Math.round(at * SR)); said.forEach((v, i) => { x[start + i] += v; });
      fs.mkdirSync(path.join(out, lang), { recursive: true }); write(path.join(out, lang, `${id}-${clip}.mp3`), x, ['-c:a', 'libmp3lame', '-b:a', '128k']); console.log(clip, lang, (x.length / SR).toFixed(2), 's, spoken', (said.length / SR).toFixed(2));
    }
  }
  fs.writeFileSync(path.join(out, 'times.json'), `{\n${Object.entries(times).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
}
