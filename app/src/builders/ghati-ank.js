/**
 * The big figure and its Hindi name in "गिनती 1 से 20" (ghati.js): solid, in the colour of the row, with a cream edge, always at one place before calm air.
 * The figures have the outlines of the project's own letters (samay-ank.js cuts them); the names are written once into one picture.
 * Registers nothing.
 */
import { loadDigits, numberShapes } from './samay-ank.js';
import { clamp01, mix, quiet, waitFor } from './ghati-stuff.js';

const INK = ['#c40f45', '#d65200', '#1d52c9', '#a86400'], CREAM = '#fff3d6', CELL = [512, 150];
let face = null; const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[ghati] could not load the Hindi letters', e)));

export class Ank {
  /** `names`: the Hindi names of 1 to 20. */
  constructor(on, names) {
    this.names = names; this.group = new THREE.Group(); on.add(this.group); const c = this.canvas = document.createElement('canvas'); c.width = CELL[0] * 2; c.height = CELL[1] * 10; const m = this.map = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8;
    this.inks = INK.map((h) => new THREE.MeshStandardMaterial({ color: h, roughness: 0.42, envMapIntensity: 0.7, emissive: h, emissiveIntensity: 0.22 })); this.rim = new THREE.MeshStandardMaterial({ color: CREAM, roughness: 0.6, envMapIntensity: 0.6, emissive: CREAM, emissiveIntensity: 0.30 }); this.paper = new THREE.MeshBasicMaterial({ map: m, transparent: true, depthWrite: false, toneMapped: false, fog: false });
    this.ready = Promise.all([loadDigits(), letters()]).then(([all]) => { if (!this.gone) this.make(all); }).catch((e) => console.error('[ghati] no figures', e)); waitFor(this.ready);
  }
  make(all) {
    const c = this.canvas.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.font = '104px "JaduHindi", sans-serif'; this.names.forEach((s, i) => { const x = CELL[0] * ((i % 2) + 0.5), y = CELL[1] * Math.floor(i / 2) + 106; c.strokeStyle = CREAM; c.lineWidth = 26; c.strokeText(s, x, y); c.fillStyle = c.strokeStyle = '#4a2410'; c.lineWidth = 5; c.strokeText(s, x, y); c.fillText(s, x, y); }); this.map.needsUpdate = true;
    this.all = this.names.map((_, i) => { const g = new THREE.Group(), n = i + 1, solid = (bold, depth, bevel, z, stuff) => { const { shapes } = numberShapes(all, n, 1, { bold, fine: 5, gap: 0.24 - 2 * bold }), e = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, z), m = quiet(new THREE.Mesh(e, stuff)); g.add(m); return m; }; solid(0.030, 0.045, 0.024, 0.024, this.inks[Math.floor(i / 5)]); solid(0.094, 0.020, 0.012, -0.022, this.rim);
      const p = new THREE.PlaneGeometry(1.66, 0.486), uv = p.getAttribute('uv'); for (let q = 0; q < 4; q += 1) uv.setXY(q, ((i % 2) + uv.getX(q)) / 2, 1 - (Math.floor(i / 2) + 1 - uv.getY(q)) / 10); const w = quiet(new THREE.Mesh(p, this.paper)); w.position.set(0, -0.84, 0.02); w.renderOrder = 12; g.add(w); g.visible = false; const { wide } = numberShapes(all, n, 1, { bold: 0.094, fine: 2, gap: 0.052 }); g.userData.wide = Math.max(wide + 0.03, 0.9); g.userData.size = n > 9 ? 0.80 : 1; this.group.add(g); return g; }); this.done = true;
  }
  /** Figure `n` (0: none), come out by `k`; `at`: [x, y, z] in the room; `tall`: metres; `left`: `at` is its left edge; `from`: where it rises from; `eye`: it stands squarely to it (none: to the screen); `name`: how large its name is, 1 as painted. */
  show(n, k, at, tall, eye, from = null, left = false, name = 1) { if (!this.done) return; this.all.forEach((g, i) => { const on = g.visible = i === n - 1 && k > 0.01; if (!on) return; const q = clamp01(k), full = tall * g.userData.size, s = full * mix(0.25, 1, q) * (k > 1 ? k : 1); g.position.set(at[0] + (left ? (g.userData.wide * full) / 2 : 0), at[1], at[2]); if (from && q < 1) for (let a = 0; a < 3; a += 1) g.position.setComponent(a, mix(from[a], g.position.getComponent(a), q) + (a === 1 ? 0.12 * Math.sin(Math.PI * q) : 0)); g.scale.setScalar(s); const w = g.children[2]; w.scale.setScalar(name); w.position.y = -0.52 - 0.32 * name; if (eye) g.lookAt(...eye); else g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); }); }
  remove() { this.gone = true; for (const g of this.all ?? []) for (const m of g.children) m.geometry.dispose(); for (const m of [...this.inks, this.rim, this.paper, this.map]) m.dispose(); this.group.removeFromParent(); }
}
