/**
 * The word of a step over the lane (gajraj.js): Hindi, large, in solid red with a
 * dark side and a broad cream edge, and small under it the same in English. The
 * browser's own shaper sets the letters, so every sign sits where it should.
 */
import { CREAM, RED, flatWord } from './bhedbaada-words.js';
import { after, clamp01, during, smooth } from './gajraj-stuff.js';

const DARK = '#7a1409', TALL = 190, PAD = 64, ROOM = 1.95, FOOT = 1.36;
let face = null; const letters = () => (face ??= new FontFace('GajHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[gajraj] could not load the Hindi letters', e)));

/** `tall` is how high a letter is, from the line it hangs on to its foot, in metres. */
export function bigWord(text, tall) {
  const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); canvas.width = canvas.height = 2; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 8; mesh.visible = false;
  letters().then(() => {
    const c = canvas.getContext('2d'), font = `${TALL}px "GajHindi", sans-serif`; c.font = font; canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(TALL * ROOM + PAD * 0.6);
    c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = c.lineCap = 'round'; const y = TALL * FOOT, put = (hue, wide, dx, dy) => { c.fillStyle = c.strokeStyle = hue; c.lineWidth = wide; c.strokeText(text, PAD + dx, y + dy); c.fillText(text, PAD + dx, y + dy); };
    // The cream edge goes round the letters and their side; then the side, and the face of them.
    for (let k = 0; k <= 12; k += 3) put(CREAM, 58, k * 0.5, k); for (let k = 12; k > 0; k -= 1) put(DARK, 10, k * 0.5, k); put(RED, 10, 0, 0);
    map.dispose(); map.needsUpdate = true; const metre = tall / (TALL * 0.62); mesh.userData.size = [canvas.width * metre, canvas.height * metre]; mesh.scale.set(...mesh.userData.size, 1); mesh.visible = true;
  });
  return mesh;
}

const pop = (t, from, over = 0.42) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
/** Where the words stand, always at the same place before the child. */
const AT = { x: -2.36, y: 3.0, z: -3.3 };
/** The wide lines of the whole song: the lens of a headset is round and narrower than the screen, so there they stand a little smaller and nearer the middle. */
const FLAT = { x: 0, y: -0.08, size: 1 }, WORN = { x: 0.28, y: -0.22, size: 0.76 };

/** A line of the song in two rows: dark letters with a cream edge; its great word lies over its own place, in gold, and comes when it is sung. */
function songLine(said, key, tall) {
  const canvas = document.createElement('canvas'), gold = document.createElement('canvas'), stuff = (c) => { const map = new THREE.CanvasTexture(c); c.width = c.height = 2; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.userData = { castShadow: false, receiveShadow: false }; m.visible = false; return m; }, line = stuff(canvas), word = stuff(gold), group = new THREE.Group(); line.renderOrder = 8; word.renderOrder = 9; group.add(line, word); group.visible = false;
  letters().then(() => {
    const SIZE = 150, EDGE = 54, STEP = SIZE * 1.42, c = canvas.getContext('2d'), g = gold.getContext('2d'), font = `${SIZE}px "GajHindi", sans-serif`, words = said.split(' '), metre = tall / (SIZE * 0.62); c.font = font; let n = 1, best = Infinity; for (let k = 1; k < words.length; k += 1) { const w = Math.max(...[words.slice(0, k), words.slice(k)].map((r) => c.measureText(r.join(' ')).width)); if (w < best) { best = w; n = k; } } const rows = [words.slice(0, n), words.slice(n)], wide = rows.map((r) => c.measureText(r.join(' ')).width), W = Math.max(...wide) + EDGE * 2; canvas.width = Math.ceil(W); canvas.height = Math.ceil(STEP + SIZE * 1.75);
    c.font = font; c.lineJoin = c.lineCap = 'round'; c.textBaseline = 'alphabetic'; const base = (r) => SIZE * 1.28 + r * STEP, left = (r) => (canvas.width - wide[r]) / 2; for (const [hue, w] of [[CREAM, 46], [DARK, 9]]) rows.forEach((r, i) => { c.fillStyle = c.strokeStyle = hue; c.lineWidth = w; c.strokeText(r.join(' '), left(i), base(i)); c.fillText(r.join(' '), left(i), base(i)); });
    const k = words.indexOf(key), r = k < n ? 0 : 1, before = rows[r].slice(0, k - (r ? n : 0)).join(' '), x = left(r) + (before ? c.measureText(`${before} `).width : 0), plain = key.replace(/[,।]$/, ''), own = c.measureText(plain).width; gold.width = Math.ceil(own + EDGE * 2); gold.height = Math.ceil(SIZE * 1.9); g.font = font; g.lineJoin = g.lineCap = 'round'; for (const [hue, w, d] of [[CREAM, 58, 0], ['#8a3c00', 16, 5], ['#8a3c00', 16, 0], ['#ffae0a', 5, 0]]) { g.fillStyle = g.strokeStyle = hue; g.lineWidth = w; g.strokeText(plain, EDGE + d * 0.5, SIZE * 1.28 + d); g.fillText(plain, EDGE + d * 0.5, SIZE * 1.28 + d); }
    for (const [m, q] of [[line, canvas], [word, gold]]) { m.material.map.dispose(); m.material.map.needsUpdate = true; m.scale.set(q.width * metre, q.height * metre, 1); m.visible = true; } word.position.set((x + own / 2 - canvas.width / 2) * metre, (canvas.height / 2 - (base(r) - SIZE * 1.28 + gold.height / 2)) * metre, 0.02); word.userData.full = word.scale.clone(); group.userData.ready = true;
  });
  return Object.assign(group, { line, word });
}
export class Words {
  constructor(root) { this.root = root; this.all = new Map(); }
  of(step) { let g = this.all.get(step.number); if (!g) { g = new THREE.Group(); const long = [...step.word].length > 6, big = bigWord(step.word, long ? 0.30 : step.word.includes('-') ? 0.42 : 0.48), small = flatWord(step.small, long ? 0.15 : 0.20, false); small.position.set(0, long ? -0.37 : -0.52, 0.02); small.renderOrder = 8; g.add(big, small); g.userData = { big, small }; g.visible = false; this.root.add(g); this.all.set(step.number, g); } return g; }
  begin() { for (const g of this.all.values()) g.visible = false; }
  /** The lines of the whole song: `lines` of { said, act, from, to, key }; each is up while it is sung, always at the same place. */
  song(lines) { for (const l of lines) if (!this.all.has(l.said)) { const k = l.words.findIndex(([a]) => a === l.key), g = songLine(l.said, l.said.split(' ')[k], 0.34); this.root.add(g); this.all.set(l.said, g); } }
  sung(lines, t, gone, clock) { lines.forEach((l, j) => { const next = lines[j + 1]?.from ?? Infinity, to = Math.min(next - 0.12, l.to + 0.62), k = pop(t, l.from - 0.12, 0.34) * (1 - after(t, to - 0.2, 0.2)) * (1 - gone), g = this.all.get(l.said); if (k <= 0.01 || !g?.userData.ready) return; g.visible = true; const lens = this.worn ? WORN : FLAT; g.position.set(AT.x + lens.x, AT.y + lens.y + 0.01 * Math.sin(clock * 0.9), AT.z); g.scale.setScalar(k * lens.size); const s = pop(t, l.key - 0.05, 0.4); g.word.visible = s > 0.02; g.word.scale.copy(g.word.userData.full).multiplyScalar(Math.max(0.001, s) * (1.14 + 0.05 * during(t, l.key, l.key + 0.9, 0.3))); }); }
  /** The word of a step at its second `t`, said at `from`; `gone` 0 to 1 takes it up and away. */
  show(step, from, t, gone, clock) {
    if (!step.word) return; const g = this.of(step), k = pop(t, from) * (1 - gone); if (k <= 0.01) return; const { big, small } = g.userData; g.visible = true; g.position.set(AT.x + (step.word.includes('-') ? 0.06 : [...step.word].length > 6 ? -0.10 : 0), AT.y + 0.012 * Math.sin(clock * 0.9) + 0.18 * gone, AT.z); g.scale.setScalar(k); const s = after(t, from + 0.3, 0.35) * (1 - smooth(gone)); small.visible = s > 0.01; small.material.opacity = s; big.material.opacity = 1 - gone * gone;
  }
}
