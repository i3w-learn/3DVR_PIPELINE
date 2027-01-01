/**
 * The letters of "Three-letter words" (nauka.js): solid, carved from wood, painted, lacquered, wet from the river.
 *
 * The solids and the carving of their faces come from tools/build/nauka-akshar.js (assets/textures/nauka_akshar.bin, .webp); one em is the size of the
 * writing, x = 0 where a letter begins, y = 0 its foot. Side by side at their advances they are the word as the browser writes it, with one top line: the
 * bright rim round each letter closes at its two ends while it is alone (`shut`), and opens when the neighbour has come. Registers nothing.
 */
import { lists, patch, picture, shady } from './nauka-stuff.js';

const FAR = 1.2 / 32767;
let shared = null;
/** The solids, and the pictures all letters use. */
export function letters() {
  shared ??= { face: picture('nauka_akshar.webp', { raw: true }), grain: picture('nauka_lakdi.webp', { raw: true, repeat: true }), drops: picture('nauka_boond.webp', { raw: true, repeat: true }), shapes: new Map(), ready: lists('nauka_akshar.bin').then((l) => { shared.info = l.head; shared.lists = l.lists; return shared; }) }; return shared;
}
/** `kind`: '' as it is, 'small' with few corners. */
function shapeOf(s, ch, kind = '') {
  const key = ch + kind; if (s.shapes.has(key)) return s.shapes.get(key); const L = (n) => s.lists[`${ch}:${kind}${n}`], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(L('at'), (v) => v * FAR), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(L('normal'), (v) => v / 127), 3)); g.setIndex(new THREE.BufferAttribute(L('index'), 1)); g.computeBoundingSphere(); s.shapes.set(key, g); return g;
}
const TOP = /* glsl */ `
uniform sampler2D aFace, aGrain, aDrops; uniform vec4 aCell; uniform vec3 aHue, aRim, aWood; uniform vec4 aTop; uniform vec4 aHow; uniform vec3 aRun; uniform vec2 aEnds; uniform vec3 aSea;
varying vec3 vAt, vOwn, vAx, vAy; varying float vHigh;
float aFront, aD, aRimK, aPanel, aWet, aDrop; vec2 aLean;`;

/** The lacquered wood of one letter. */
function wood(s, ch, hue) {
  const i = s.info, l = i.letters[ch], c = i.cell, m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.16, envMapIntensity: 0.55 });
  const u = m.userData.u = {
    aFace: { value: s.face }, aGrain: { value: s.grain }, aDrops: { value: s.drops }, aCell: { value: new THREE.Vector4((l.n % c.cols) / c.cols, 1 - (Math.floor(l.n / c.cols) + 1) / c.rows, 1 / (c.wide * c.cols), 1 / (c.wide * c.rows)) },
    aHue: { value: new THREE.Color(hue) }, aRim: { value: new THREE.Color('#fff4da') }, aWood: { value: new THREE.Color('#f0d9ae') },
    /* the top line: its foot, the advance, and how far the rim is shut on the left and the right */ aTop: { value: new THREE.Vector4(l.line[0] - 0.02, l.advance, 1, 1) }, aEnds: { value: new THREE.Vector2(l.left ? 1 : 0, l.right ? 1 : 0) },
    /* how wet, how it glows, how much is worn, seed */ aHow: { value: new THREE.Vector4(1, 0, 0, l.n * 0.37) }, /* the light that runs along the top line: where, how wide, how bright */ aRun: { value: new THREE.Vector3(0, 0.2, 0) }, /* height of the water in the room, how deep its colour, unused */ aSea: { value: new THREE.Vector3(-99, 0, 0) },
  };
  m.onBeforeCompile = (p) => {
    Object.assign(p.uniforms, u);
    p.vertexShader = patch(p.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vAt, vOwn, vAx, vAy; varying float vHigh;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vOwn = normal; vAx = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vAy = normalize(normalMatrix * vec3(0.0, 1.0, 0.0)); vHigh = (modelMatrix * vec4(position, 1.0)).y;']]);
    p.fragmentShader = patch(p.fragmentShader, [
      ['#include <common>', `#include <common>\n${TOP}`],
      ['#include <map_fragment>', /* glsl */ `
{ vec3 face = texture2D(aFace, aCell.xy + (vAt.xy - vec2(${c.x0.toFixed(4)}, ${c.y0.toFixed(4)})) * aCell.zw).rgb; vec3 N = normalize(vOwn); aFront = smoothstep(0.80, 0.97, abs(N.z));
  aD = (face.r * 255.0 - 128.0) / 127.0 * 0.12; aLean = (face.gb * 255.0 - 128.0) / 150.0; float band = step(aTop.x, vAt.y);
  float l = vAt.x + ${(i.round * 0.55).toFixed(4)}, r = aTop.y - vAt.x + ${(i.round * 0.55).toFixed(4)}; float d = aD; d = min(d, mix(1.0, l, band * aEnds.x * aTop.z)); d = min(d, mix(1.0, r, band * aEnds.y * aTop.w));
  float e = max(fwidth(d), 0.0004) * 0.8, rise = ${(i.round + i.rim).toFixed(4)}; aPanel = smoothstep(rise - e, rise + e, d) * aFront; float edge = smoothstep(${(i.deep / 2 - i.round - 0.004).toFixed(4)}, ${(i.deep / 2 - i.round + 0.004).toFixed(4)}, abs(vAt.z)); aRimK = edge * (1.0 - aPanel);
  /* wood: long grain along x, seen on the sides and a little through the paint */ vec2 g = vec2(vAt.x * 0.62 + aHow.w, vAt.y * 1.05 + vAt.z * 1.6 + aHow.w * 1.7); vec3 w = texture2D(aGrain, g).rgb, w2 = texture2D(aGrain, g * vec2(1.7, 2.3) + 0.4).rgb; float line = 0.55 * w.r + 0.45 * w2.r;
  vec3 timber = aWood * mix(0.78, 1.10, smoothstep(0.2, 0.8, line)) * mix(1.0, 0.86, w.b * 0.6); timber = mix(timber, timber * vec3(1.08, 0.94, 0.80), w.g);
  /* the paint: laid on by hand, thinner where the wood stands high */ float hand = texture2D(aGrain, vAt.yx * vec2(0.33, 0.27) + aHow.w).g; vec3 paint = aHue * mix(0.90, 1.07, hand) * mix(0.86, 1.06, line); paint *= mix(0.80, 1.0, smoothstep(0.0, 0.012, d - rise));
  vec3 rim = aRim * mix(0.86, 1.06, line) * mix(1.0, 0.84, w.b * 0.5); rim *= mix(1.0, 0.86, smoothstep(rise - 0.006, rise, d) * aFront);
  diffuseColor.rgb = mix(mix(timber, rim, edge), paint, aPanel);
  /* water: drops that stand on the lacquer, the wood darker where it has drunk */ vec3 dr = texture2D(aDrops, vAt.xy * 1.35 + aHow.w * 3.1).rgb; float under = smoothstep(0.03, -0.01, vHigh - aSea.x); aWet = aHow.x; aDrop = dr.b * aWet * (1.0 - under); aLean += (dr.rg - 0.5) * 1.7 * aDrop * aFront; diffuseColor.rgb *= mix(1.0, 0.92, aWet * (1.0 - edge) * 0.6); diffuseColor.rgb *= mix(1.0, 1.10, aDrop); }`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.62, 0.34, aRimK), 0.42, aPanel);'],
      ['#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n{ vec2 q = aLean * aFront * sign(vOwn.z) * vec2(1.0); clearcoatNormal = normalize(normal + vAx * aLean.x * aFront + vAy * aLean.y * aFront); normal = normalize(normal + (vAx * aLean.x + vAy * aLean.y) * aFront); }'],
      ['#include <emissivemap_fragment>', /* glsl */ `
{ float run = aRun.z * exp(-pow((vAt.x - aRun.x) / aRun.y, 2.0)) * step(aTop.x, vAt.y + 0.02); vec3 lit = mix(aHue, vec3(1.0, 0.86, 0.52), 0.35); /* never heavy, also at dusk */ totalEmissiveRadiance += aHue * 0.10 * aPanel + vec3(1.0, 0.93, 0.80) * 0.26 * (1.0 - aPanel); totalEmissiveRadiance += (lit * (0.30 * aPanel + 0.05) + vec3(1.0, 0.76, 0.34) * 0.42 * aRimK) * aHow.y + (vec3(1.0, 0.82, 0.45) * (0.75 * aRimK + 0.55 * aPanel)) * run; }`],
    ]);
  }; m.customProgramCacheKey = () => 'nauka-akshar'; return m;
}

/** One letter, its middle at the middle of its advance, its foot at 0; one em is one unit of `group`. */
export class Akshar {
  constructor(on, ch, hue) { this.ch = ch; this.group = new THREE.Group(); on.add(this.group); const s = letters(); this.ready = s.ready.then(() => { if (this.gone) return; this.info = s.info.letters[ch]; this.stuff = wood(s, ch, hue); this.mesh = shady(new THREE.Mesh(shapeOf(s, ch), this.stuff)); this.mesh.position.x = -this.info.advance / 2; this.group.add(this.mesh); this.u = this.stuff.userData.u; }); }
  /** The small words of the last picture have fewer corners. */
  small(on) { if (this.mesh && this.isSmall !== on) { this.isSmall = on; this.mesh.geometry = shapeOf(letters(), this.ch, on ? 'small' : ''); } }
  paint(hue) { this.u.aHue.value.set(hue); }
  /** `shut`: [left, right] rim at the ends; `glow`; `wet`; `sea`: height of the water in the room; `run`: [where in em from the letter's beginning, how wide, how bright]. */
  how({ shut, glow, wet, sea, run }) { const { u } = this; if (!u) return; if (shut) { u.aTop.value.z = shut[0]; u.aTop.value.w = shut[1]; } if (glow !== undefined) u.aHow.value.y = glow; if (wet !== undefined) u.aHow.value.x = wet; if (sea !== undefined) u.aSea.value.x = sea; if (run) u.aRun.value.set(...run); }
  remove() { this.gone = true; this.stuff?.dispose(); this.group.removeFromParent(); }
}
/** Where the letters of a word stand, in em from its middle: their middles, when joined. */
export function places(info, word) { const list = [...word].map((c) => info.letters[c].advance), all = list.reduce((a, b) => a + b, 0); let x = -all / 2; return { wide: all, at: list.map((a) => { const m = x + a / 2; x += a; return m; }) }; }
export const HUES = ['#d81a08', '#ffa000', '#0a6fd8'];
