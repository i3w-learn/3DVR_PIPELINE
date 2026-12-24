// Find where a short spoken clip is said again inside a long clip (a poem said whole, a recap step).
//   node <kit>/scripts/findclip.mjs <long.mp3> <short.mp3> [skip_start_s=0.25] [end_s=whole clip]
// skip_start_s / end_s cut silence or extra words off the SHORT clip before matching
// (loudness.py shows where its speech starts and ends).
// Prints up to three places in the long clip, best first: start-end in seconds and a cost
// (lower is closer; a good match is usually well below the others).
// Needs only ffmpeg. It compares the sound of the words, so use clips of the same voice and language.
import { execFileSync } from 'node:child_process';

const [longPath, shortPath, skipArg = '0.25', endArg = ''] = process.argv.slice(2);
if (!longPath || !shortPath) { console.log('usage: findclip.mjs <long.mp3> <short.mp3> [skip_start_s] [end_s]'); process.exit(1); }

const RATE = 8000, N = 256, HOP = 160, BANDS = 24, COEFFS = 13;
const load = (p) => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', p, '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-'], { maxBuffer: 1e8 });
  return Float32Array.from(new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), (v) => v / 32768);
};
const mel = (f) => 2595 * Math.log10(1 + f / 700);
const edges = [];
for (let i = 0; i < BANDS + 2; i++) edges.push(700 * (10 ** ((mel(100) + (mel(3800) - mel(100)) * i / (BANDS + 1)) / 2595) - 1) * N / RATE);
const cos = [], sin = [];
for (let k = 0; k <= N / 2; k++) {
  cos.push(Float64Array.from({ length: N }, (_, n) => Math.cos(2 * Math.PI * k * n / N)));
  sin.push(Float64Array.from({ length: N }, (_, n) => Math.sin(2 * Math.PI * k * n / N)));
}
function features(x) {
  const out = [];
  for (let s = 0; s + N <= x.length; s += HOP) {
    const power = [];
    for (let k = 0; k <= N / 2; k++) {
      let a = 0, b = 0;
      for (let n = 0; n < N; n++) { const w = x[s + n] * (0.5 - 0.5 * Math.cos(2 * Math.PI * n / N)); a += w * cos[k][n]; b += w * sin[k][n]; }
      power.push(a * a + b * b);
    }
    const logs = [];
    for (let j = 0; j < BANDS; j++) {
      let e = 0;
      for (let k = 0; k <= N / 2; k++) {
        const w = Math.min((k - edges[j]) / (edges[j + 1] - edges[j]), (edges[j + 2] - k) / (edges[j + 2] - edges[j + 1]));
        if (w > 0) e += w * power[k];
      }
      logs.push(Math.log(e + 1e-4));
    }
    const c = [];
    for (let q = 0; q < COEFFS; q++) { let v = 0; for (let j = 0; j < BANDS; j++) v += logs[j] * Math.cos(Math.PI * q * (j + 0.5) / BANDS); c.push(v / BANDS * (q ? 2 : 1)); }
    out.push(c);
  }
  return out;
}

const whole = load(shortPath);
const from = Math.round(Number(skipArg) * RATE), to = endArg ? Math.round(Number(endArg) * RATE) : whole.length;
const q = features(whole.slice(from, to)), full = features(load(longPath));
const n = q.length, m = full.length;
if (n < 5 || m < n) { console.log('the short clip is too short, or longer than the long one'); process.exit(1); }
const dist = (i, j) => Math.sqrt(q[i].reduce((s, v, z) => s + (v - full[j][z]) ** 2, 0));
const cost = [], start = [];
for (let i = 0; i < n; i++) { cost.push(new Float64Array(m).fill(1e9)); start.push(new Int32Array(m)); }
for (let j = 0; j < m; j++) { cost[0][j] = dist(0, j); start[0][j] = j; }
for (let i = 1; i < n; i++) for (let j = 1; j < m; j++) {
  const d = dist(i, j);
  let best = cost[i - 1][j - 1] + d, s = start[i - 1][j - 1];
  if (j > 1 && cost[i - 1][j - 2] + d * 1.1 < best) { best = cost[i - 1][j - 2] + d * 1.1; s = start[i - 1][j - 2]; }
  if (i > 1 && cost[i - 2][j - 1] + d * 2 < best) { best = cost[i - 2][j - 1] + d * 2; s = start[i - 2][j - 1]; }
  cost[i][j] = best; start[i][j] = s;
}
const order = [...Array(m).keys()].sort((a, b) => cost[n - 1][a] - cost[n - 1][b]);
const found = [];
for (const j of order) {
  if (found.every((f) => Math.abs(start[n - 1][j] - f[0]) > 15)) found.push([start[n - 1][j], j, cost[n - 1][j] / n]);
  if (found.length > 2) break;
}
const sec = (frames) => (frames * HOP / RATE).toFixed(2);
console.log(`long clip ${sec(m)} s, short clip ${sec(n)} s of speech`);
for (const [a, b, c] of found) console.log(`${sec(a)}-${sec(b)} s  cost ${c.toFixed(2)}`);
