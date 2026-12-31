/**
 * The trees of the far shores of "Many kinds of houses" (basera.js): slim poplars and great chinars in autumn at the lake; palms, bamboo, mango and neem at the river.
 *
 * Each is a picture cut free (basera_door.webp, tools/build/basera-pictures.js) of a whole tree that was grown leaf by leaf, standing thirty steps off and turned to the child: from there
 * nobody can tell, and it costs two triangles. The farther, the more it is lost in the haze. Registers nothing.
 */
import { picture, quiet } from './basera-stuff.js';
import { DOOR, SHEET } from './basera-door-sheet.js';

/** `list` of [name, x, foot, z, how large, how deep in the haze 0 to 1, mirrored]; `haze`: its colour as it is seen. */
export function door(list, haze) {
  const at = [], uv = [], far = [], index = [], far0 = [...list].sort((a, b) => a[3] - b[3]); for (const [name, x, y, z, k, deep, turned] of far0) { const [sx, sy, w, h, W, H] = DOOR[name], n = at.length / 3, d = Math.hypot(x, z), a = (W * k) / 2, s = [-z / d, x / d]; for (const [p, q] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { at.push(x + s[0] * p * a, y + q * H * k, z + s[1] * p * a); const u = turned ? -p : p; uv.push((sx + (u * 0.5 + 0.5) * (w - 2) + 1) / SHEET[0], 1 - (sy + (1 - q) * (h - 2) + 1) / SHEET[1]); far.push(Math.max(0, Math.min(1, deep + 0.12 * (1 - q)))); } index.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('deep', new THREE.Float32BufferAttribute(far, 1)); g.setIndex(index); const map = picture('basera_door.webp'); map.anisotropy = 8;
  const m = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, haze: { value: new THREE.Vector3(...haze) } }, side: THREE.DoubleSide, fog: false, alphaToCoverage: true, vertexShader: 'attribute float deep; varying vec2 v; varying float k; void main() { v = uv; k = deep; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D map; uniform vec3 haze; varying vec2 v; varying float k; void main() { vec4 c = texture2D(map, v); float a = clamp((c.a - 0.42) / max(fwidth(c.a), 0.02) + 0.5, 0.0, 1.0); if (a < 0.08) discard; gl_FragColor = vec4(mix(c.rgb, haze, k), a);\n#include <colorspace_fragment>\n}' }); return quiet(new THREE.Mesh(g, m));
}
