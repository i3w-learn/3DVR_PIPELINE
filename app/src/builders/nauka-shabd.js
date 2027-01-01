/**
 * What else is written in "Three-letter words" (nauka.js): the English word under the Hindi one, solid wood like the letters: a broad cream edge and a red lacquered
 * face; and the empty wooden frame where a letter is missing. The outlines are those of lib/fonts/letters-3d.json. Registers nothing.
 */
import { Heap, woody } from './nauka-naav.js';
import { shady, smooth } from './nauka-stuff.js';

let book = null; const outlines = () => (book ??= fetch('lib/fonts/letters-3d.json').then((r) => { if (!r.ok) throw new Error(`letters-3d.json: ${r.status}`); return r.json(); }));
/** The shapes of a word, its middle at x 0, its line at y 0; one em is one unit. */
function shapes(font, word) { const E = font.unitsPerEm, all = [...word].reduce((a, c) => a + font.glyphs[c].advance, 0) / E + 0.06 * (word.length - 1), out = []; let x = -all / 2; for (const c of word) { const path = new THREE.ShapePath(), P = (a, b) => [x + a / E, -b / E]; for (const m of font.glyphs[c].commands) { const [k, ...n] = Array.isArray(m) ? m : [m.type, ...[m.x1, m.y1, m.x, m.y].filter((v) => v !== undefined)]; if (k === 'M') path.moveTo(...P(n[0], n[1])); else if (k === 'L') path.lineTo(...P(n[0], n[1])); else if (k === 'Q') path.quadraticCurveTo(...P(n[0], n[1]), ...P(n[2], n[3])); } out.push(...path.toShapes(false)); x += font.glyphs[c].advance / E + 0.06; } return { out, all }; }

export class Shabd {
  constructor(on, words) {
    this.on = on; this.body = new THREE.MeshPhysicalMaterial({ color: '#fff4da', roughness: 0.6, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.6, emissive: '#fff0d0', emissiveIntensity: 0.26 }); this.face = new THREE.MeshPhysicalMaterial({ color: '#c01c0c', roughness: 0.9, clearcoat: 0, envMapIntensity: 0.12, specularIntensity: 0.15, emissive: '#c01c0c', emissiveIntensity: 0.22 });
    this.list = words.map(() => null); this.words = words; this.ready = outlines().then((font) => { if (!this.gone) words.forEach((w, i) => { this.list[i] = this.#made(font, w); }); }).catch((e) => console.error('[nauka] no letters for the English words', e));
    const h = new Heap(), a = 0.40, c = new THREE.Color('#c08a4c'), e = new THREE.Color('#ffe2a4'); for (const [x, y, w, t] of [[0, a, 0.92, 0.085], [0, -a, 0.92, 0.085]]) h.board([x, y, 0], [w, t, 0.10], c, { r: 0.018 }); for (const s of [-1, 1]) h.board([s * a, 0, 0], [0.085, 0.80, 0.10], c, { r: 0.018, along: 1 }); for (const s of [-1, 1]) { h.board([0, s * a, 0.052], [0.80, 0.018, 0.012], e, { k: 0.1, r: 0.003 }); h.board([s * a, 0, 0.052], [0.018, 0.78, 0.012], e, { k: 0.1, r: 0.003 }); } this.stuff = woody('frame'); this.frame = shady(new THREE.Mesh(h.made(false), this.stuff), false); this.frame.geometry.computeVertexNormals(); this.frame.visible = false; on.add(this.frame);
  }
  #made(font, word) { const { out } = shapes(font, word), g = new THREE.Group(), body = new THREE.ExtrudeGeometry(out, { depth: 0.07, curveSegments: 3, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.052, bevelOffset: 0.012, bevelSegments: 1 }), face = new THREE.ExtrudeGeometry(out, { depth: 0.012, curveSegments: 3, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.010, bevelOffset: 0.004, bevelSegments: 1 }); face.translate(0, 0, 0.082); g.add(shady(new THREE.Mesh(body, this.body), false), shady(new THREE.Mesh(face, this.face), false)); g.visible = false; this.on.add(g); return g; }
  say(n, k, [x, y, z], size = 1) { this.list.forEach((m, i) => { if (!m) return; m.visible = i === n && k > 0.01; if (m.visible) { const e = smooth(k); m.position.set(x, y - 0.10 * (1 - e), z); m.rotation.y = -0.9 * (1 - e); m.scale.setScalar(Math.max(0.001, 0.46 * size * e)); } }); }
  hollow(k, [x, y, z], size, clock = 0) { const f = this.frame; f.visible = k > 0.01; if (!f.visible) return; f.position.set(x, y, z); f.scale.setScalar(Math.max(0.001, size * k)); f.rotation.z = 0.03 * Math.sin(clock * 2); }
  remove() { this.gone = true; for (const m of this.list) if (m) { m.children.forEach((o) => o.geometry.dispose()); m.removeFromParent(); } this.body.dispose(); this.face.dispose(); this.frame.geometry.dispose(); this.stuff.dispose(); this.frame.removeFromParent(); }
}
