/**
 * The Hindi words of "Anusvar and Chandrabindu" (munder.js): each one solid, cut from pale stone, its face laid with gold; and the two marks: a pearl of light and a thin crescent.
 *
 * The solids were made by tools/build/munder-shabd.js out of the whole word as the browser itself writes it, without its mark; where the mark belongs stands in the same file and is
 * used here as it is. All in em: y = 0 the foot of the letters, x = 0 the middle of the word. `group.scale` is how many metres one em has. Registers nothing.
 */
import { TAU, U, clamp01, lists, mix, patch, picture, quiet, shady } from './munder-stuff.js';

const FAR = 2.4 / 32767; let shared = null;
export function solids() { shared ??= { face: picture('munder_shabd.webp', { raw: true }), shapes: new Map(), ready: lists('munder_shabd.bin').then((l) => { shared.info = l.head; shared.lists = l.lists; return shared; }) }; return shared; }
function shapeOf(name) { const s = solids(); if (s.shapes.has(name)) return s.shapes.get(name); const L = (n) => s.lists[`${name}:${n}`], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(L('at'), (v) => v * FAR), 3)); g.setAttribute('normal', new THREE.BufferAttribute(L('normal'), 3, true)); g.setIndex(new THREE.BufferAttribute(L('index'), 1)); g.computeBoundingSphere(); s.shapes.set(name, g); return g; }

/** Pale stone outside, gold in the face: dull while the mark is missing (`lit` 0), warm and shining when the word is whole (1); `run`: where a light runs over it, in em, and how bright. */
function stone(s, bare) {
  const c = s.info.words[bare].cell, rise = s.info.round + s.info.rim, m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, metalness: 0, envMapIntensity: 0.4, toneMapped: false }), u = m.userData.u = { aFace: { value: s.face }, aCell: { value: new THREE.Vector4(...c.slice(0, 4)) }, aFrom: { value: new THREE.Vector2(c[4], c[5]) }, lit: { value: 0 }, run: { value: new THREE.Vector3(0, 0, 0) }, own: { value: 1 } };
  m.onBeforeCompile = (p) => {
    Object.assign(p.uniforms, u); p.vertexShader = patch(p.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vAt, vOwn, vAx, vAy;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vOwn = normal; vAx = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vAy = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));']]);
    p.fragmentShader = patch(p.fragmentShader, [['#include <common>', '#include <common>\nuniform sampler2D aFace; uniform vec4 aCell; uniform vec2 aFrom; uniform vec3 run; uniform float lit, own; varying vec3 vAt, vOwn, vAx, vAy; float gold0 = 0.0, edge0 = 0.0; vec2 lean0 = vec2(0.0);\nfloat h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }'],
      ['#include <map_fragment>', `{ vec3 f = texture2D(aFace, aCell.xy + (vAt.xy - aFrom) * aCell.zw).rgb; float front = smoothstep(0.8, 0.97, vOwn.z), d = (f.r * 255.0 - 128.0) / 127.0 * 0.12, e = max(fwidth(d), 0.0004) * 0.8; gold0 = smoothstep(${rise.toFixed(4)} - e, ${rise.toFixed(4)} + e, d) * front; lean0 = (f.gb * 255.0 - 128.0) / 150.0 * front; edge0 = smoothstep(0.02, 0.06, vAt.z);
  float vein = n2(vAt.xy * vec2(7.0, 11.0)) * 0.6 + n2(vAt.xy * 31.0) * 0.4; vec3 rim = mix(vec3(0.20, 0.205, 0.215), vec3(0.62, 0.40, 0.17), lit) * mix(0.9, 1.06, vein), dull = vec3(0.33, 0.335, 0.34) * mix(0.88, 1.08, vein), gold = vec3(0.92, 0.50, 0.075) * mix(0.93, 1.05, vein); diffuseColor.rgb = mix(mix(mix(vec3(0.16, 0.165, 0.18), vec3(0.36, 0.24, 0.14), lit), rim, edge0), mix(dull, gold, lit), gold0); }`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.72, mix(0.62, 0.34, lit), gold0);'], ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vAx * lean0.x + vAy * lean0.y);'],
      ['#include <opaque_fragment>', `{ vec3 W = vec3(0.3, 0.55, 0.15); /* it is read at every hour: never darker than a part of its own colour */ float have = dot(outgoingLight, W) / max(dot(diffuseColor.rgb, W), 0.01), want = mix(0.62, 0.98, lit) * mix(0.45, 1.0, edge0) * own; outgoingLight += diffuseColor.rgb * vec3(1.04, 1.0, 0.92) * max(0.0, want - have); { /* asleep: cool grey stone, whatever the light */ float g = dot(outgoingLight, W); outgoingLight = mix(g * vec3(0.90, 1.0, 1.13), outgoingLight, lit) * mix(vec3(1.0), vec3(1.02, 1.07, 0.66), 4.0 * lit * (1.0 - lit)); /* through pale yellow, never through pink */ } float far0 = length(vAt.xy - vec2(run.z, 0.80)), r = run.y * exp(-pow((far0 - run.x) / 0.15, 2.0)); outgoingLight += vec3(1.0, 0.80, 0.46) * r * (0.50 + 0.4 * gold0) * edge0; outgoingLight *= min(1.0, 0.80 / max(max(outgoingLight.r, outgoingLight.g), max(outgoingLight.b, 0.001))); }\n#include <opaque_fragment>`]]);
  }; m.customProgramCacheKey = () => 'munder-shabd'; return m;
}
export class Shabd {
  constructor(on, bare) { this.bare = bare; this.group = new THREE.Group(); this.group.visible = false; on.add(this.group); const s = solids(); this.ready = s.ready.then(() => { if (this.gone) return; this.info = s.info.words[bare]; this.fat = s.info.fat; this.stuff = stone(s, bare); this.mesh = shady(new THREE.Mesh(shapeOf(bare), this.stuff)); this.group.add(this.mesh); this.u = this.stuff.userData.u; }); }
  /** Where its dot stands, and how large: [x, y, z, r] in em. A solid letter is a little fatter than the font, and so is the dot. */
  /** `asMoon`: अ carries both marks, each in its own step. */
  get mark() { return (this.asMoon && this.info.markMoon) || this.info.mark; }
  dot() { const { x, y, r } = this.mark; return [x, y, 0.07, r + this.fat * 0.5]; }
  moon() { const [x, y] = this.mark.moon; return [x, y, 0.025]; }
  how(lit, run = null) { if (!this.u) return; this.u.lit.value = lit; if (run) this.u.run.value.set(run[0], run[1], this.dot()[0]); else this.u.run.value.y = 0; }
  remove() { this.gone = true; this.stuff?.dispose(); this.group.removeFromParent(); }
}

/** The pearl: a ball of soft light with the sheen of a real one. One unit is its radius. */
export function pearl() {
  const m = new THREE.ShaderMaterial({ fog: false, toneMapped: false, uniforms: { beat: U.beat, glow: { value: 1 } }, vertexShader: 'varying vec3 vN, vV, vP; void main() { vP = position; /* flattened towards the child it is still lit as a ball */ vN = normalize((viewMatrix * vec4(normal, 0.0)).xyz); vec4 q = modelViewMatrix * vec4(position, 1.0); vV = -q.xyz; gl_Position = projectionMatrix * q; }',
    fragmentShader: `precision highp float; varying vec3 vN, vV, vP; uniform float beat, glow; void main() { vec3 n = normalize(vN), v = normalize(vV); float f = clamp(dot(n, v), 0.0, 1.0), up = 0.5 + 0.5 * dot(n, normalize(vec3(-0.35, 0.8, 0.5))); float w = 6.0 * (1.0 - f) + 1.6 * vP.y + 0.25 * sin(beat * 0.9); vec3 sheen = 0.5 + 0.5 * cos(w + vec3(0.0, 1.6, 3.4)); vec3 c = mix(vec3(0.66, 0.50, 0.34), vec3(0.835, 0.775, 0.63), smoothstep(0.10, 0.80, up)); c = mix(c, c * (0.80 + 0.40 * sheen), 0.45 * smoothstep(1.0, 0.30, f)); c += vec3(0.05, 0.03, 0.0) * pow(1.0 - f, 2.0); float s = pow(max(dot(reflect(-v, n), normalize(vec3(-0.45, 0.62, 0.64))), 0.0), 26.0); c = mix(c, vec3(0.835), s * 0.8); c *= mix(0.55, 1.0, glow); gl_FragColor = vec4(min(c, vec3(0.835)), 1.0);\n#include <colorspace_fragment>\n}` });
  return quiet(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), m));
}
/** The crescent: silver gone golden, as the thin moon is. One unit is one em. */
export class Moon {
  constructor(on) { this.group = new THREE.Group(); on.add(this.group); solids().ready.then(() => { if (this.gone) return; const m = this.stuff = new THREE.MeshStandardMaterial({ color: '#f2dcab', roughness: 0.34, metalness: 0, envMapIntensity: 0.5, toneMapped: false }), u = this.u = { glow: { value: 1 } }; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nuniform float glow;'], ['#include <opaque_fragment>', '{ vec3 own = vec3(0.96, 0.86, 0.62); float up0 = clamp(0.5 + normal.y * 0.62 + (normal.z - 0.8) * 0.3, 0.0, 1.0); outgoingLight = mix(outgoingLight * 0.5, outgoingLight * 0.22 + mix(own * vec3(0.72, 0.58, 0.40), own * vec3(1.0, 1.02, 1.12), up0) * 0.92, glow); outgoingLight *= min(1.0, 0.82 / max(max(outgoingLight.r, outgoingLight.g), max(outgoingLight.b, 0.001))); }\n#include <opaque_fragment>']]); }; m.customProgramCacheKey = () => 'munder-moon'; this.group.add(shady(new THREE.Mesh(shapeOf('moon'), m), false)); }); }
  remove() { this.gone = true; this.stuff?.dispose(); this.group.removeFromParent(); }
}
export const letShabdGo = () => { if (!shared) return; for (const g of shared.shapes.values()) g.dispose(); shared.face.dispose(); shared = null; };
void TAU; void clamp01; void mix;
