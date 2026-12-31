/**
 * The square of the hill town in "What time is it? O'clock" (samay.js): its ground of old flagstones that goes over into grass,
 * what grows there, and the houses round it. The tower stands in its middle at [0, 0]; children look at it along -z.
 * Registers nothing.
 */
import { Green } from './samay-ped.js';
import { HOME, Houses, SCHOOL, TREE } from './samay-ghar.js';
import { kindsOf } from './samay-mistri.js';
import { patch, picture, shady, some } from './samay-stuff.js';

/** How high the ground is: level in the square, going down softly behind it as the ridge does. */
export const ground = (x, z) => { const r = Math.hypot(x, z + 0.5), k = Math.max(0, r - 7.4); return -0.026 * k ** 1.5 + 0.03 * Math.min(1, k / 2) * Math.sin(x * 0.7 + 1) * Math.cos(z * 0.9); };
/** Where stones lie and where grass grows: less than 0 on the stones. The same in the shader. */
const PATHS = [[-3.6, 1.0, -6.5, -3.4, 0.55], [2.4, -1.4, 5.7, -3.0, 0.75], [-1.6, -3.0, -3.2, -8.0, 0.5]];
export const edge = (x, z) => { let d = (Math.hypot(x / 4.7, (z - 1.3) / 4.4) - 1) * 4.5; for (const [ax, az, bx, bz, r] of PATHS) { const ux = bx - ax, uz = bz - az, k = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); d = Math.min(d, Math.hypot(x - ax - ux * k, z - az - uz * k) - r); } return Math.max(d, 1.04 - Math.hypot(x - TREE[0], (z - TREE[1]) * 1.1)); };

export class Square {
  constructor(set) {
    const g = this.group = new THREE.Group(); set.add(g); this.floor(g); this.houses = new Houses(g, ground); const green = this.green = new Green(g, ground, TREE, this.houses.sprays);
    /* tufts where stone goes over into grass, at the foot of walls and tree; flowers among them */ let own = 0; const put = (kind, x, z, w) => { own += 1; green.tuft(kind, x, z, w, own); }, clear = (x, z) => { const hx = x - HOME.x, hz = z - HOME.z, c = Math.cos(HOME.turn), s = Math.sin(HOME.turn), lx = hx * c - hz * s, lz = hx * s + hz * c; const qx = x - SCHOOL.x, qz = z - SCHOOL.z, c2 = Math.cos(SCHOOL.turn), s2 = Math.sin(SCHOOL.turn), kx = qx * c2 - qz * s2, kz = qx * s2 + qz * c2; return !(Math.abs(lx) < 1.36 && lz > -1.2 && lz < 1.2) && !(Math.abs(kx) < 2.8 && kz > -2.6 && kz < 1.6) && !(x > -1.9 && x < 2.2 && z > -2.9 && z < 1.7); };
    for (let i = 0; i < 1500 && own < 430; i += 1) { const x = -9 + 18 * some(i, 71), z = -6.6 + 8.4 * some(i, 72), e = edge(x, z), near = Math.hypot(x - TREE[0], z - TREE[1]) < 1.3; if (near || e < 0.02 || e > 2.6 || some(i, 73) > Math.exp(-e * 0.7) + 0.16 || !clear(x, z)) continue; const k = some(i, 74), s = some(i, 75); put(k < 0.72 ? 'grass' : k < 0.80 ? 'tall' : k < 0.87 ? 'fern' : k < 0.92 ? 'yellow' : k < 0.96 ? 'white' : 'pink', x, z, k < 0.72 ? 0.20 + 0.14 * s : k < 0.87 ? 0.28 + 0.14 * s : 0.20 + 0.08 * s); }
    for (let i = 0; i < 54; i += 1) { const x = -7.2 + i * 0.27 + 0.1 * some(i, 76), z = -6.15 + 0.012 * x * x + 0.2 * some(i, 77); if (some(i, 78) < 0.8) put(i % 9 === 0 ? 'pink' : i % 4 ? 'grass' : 'tall', x, z, 0.24 + 0.16 * some(i, 79)); }
    /* short grass all round the bench of the great tree, a few flowers in it */ for (let i = 0; i < 70; i += 1) { const a = i * 2.39996, r = 0.80 + 0.22 * Math.sqrt(some(i, 81)); put(i % 11 === 4 ? 'white' : i % 11 === 9 ? 'yellow' : 'grass', TREE[0] + Math.cos(a) * r, TREE[1] + Math.sin(a) * r * 0.92, i % 11 === 4 || i % 11 === 9 ? 0.13 + 0.04 * some(i, 82) : 0.13 + 0.09 * some(i, 82)); }
    green.finish();
  }
  /** One ground: flagstones, moss and grass creeping in at their joints, grass in two sizes so that it never repeats. */
  floor(set) {
    const nx = 34, nz = 26, X = 17, Z0 = -15, Z1 = 7, p = [], uv = [], c = [], id = []; for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) { const x = -X + (i / nx) * 2 * X, z = Z0 + (j / nz) * (Z1 - Z0); p.push(x, ground(x, z), z); uv.push(x / 2.8, -z / 2.8); c.push(1, 1, 1); if (i < nx && j < nz) { const a = j * (nx + 1) + i; id.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals();
    const k = kindsOf(), m = (this.stuff = new THREE.MeshStandardMaterial({ map: k.floor.map, normalMap: k.floor.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.9, envMapIntensity: 0.4 })), grass = { value: picture('grass_color.jpg') };
    m.onBeforeCompile = (s) => { s.uniforms.grass = grass; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec2 here;'], ['#include <begin_vertex>', '#include <begin_vertex>\nhere = position.xz;']]); s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>
varying vec2 here; uniform sampler2D grass; float turf;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0, 1.0)), f.x), f.y); }
float way(vec2 p, vec2 a, vec2 b, float r) { vec2 u = b - a; return length(p - a - u * clamp(dot(p - a, u) / dot(u, u), 0.0, 1.0)) - r; }`], ['#include <map_fragment>', `#include <map_fragment>
{ float e = (length(vec2(here.x / 4.7, (here.y - 1.3) / 4.4)) - 1.0) * 4.5; ${PATHS.map(([a, b, d, q, r]) => `e = min(e, way(here, vec2(${a.toFixed(2)}, ${b.toFixed(2)}), vec2(${d.toFixed(2)}, ${q.toFixed(2)}), ${r.toFixed(2)}));`).join(' ')}
  e = max(e, 1.04 - length((here - vec2(${TREE[0].toFixed(2)}, ${TREE[1].toFixed(2)})) * vec2(1.0, 1.1)));
  float n = cloud(here * 1.7) * 0.6 + cloud(here * 5.3) * 0.4, lum = dot(diffuseColor.rgb, vec3(0.35, 0.5, 0.15)); e += (n - 0.5) * 1.1; turf = smoothstep(-0.16, 0.2, e + 0.55 * smoothstep(0.28, 0.10, lum) - 0.12);
  vec3 a = texture2D(grass, here * 0.52).rgb, b = texture2D(grass, vec2(here.y, -here.x) * 0.171 + 0.3).rgb; vec3 t = a * (0.55 + 1.35 * dot(b, vec3(0.3, 0.6, 0.1)) * 3.0); float big = cloud(here * 0.45 + 7.0); t *= mix(vec3(1.15, 1.10, 0.72), vec3(0.82, 1.0, 0.72), big) * 1.35; 
  vec3 stone = diffuseColor.rgb * mix(vec3(1.03, 0.99, 0.93), vec3(0.88, 0.90, 0.90), cloud(here * 0.8 + 3.0)) * mix(0.86, 1.06, cloud(here * 2.3 + 11.0)); diffuseColor.rgb = mix(stone, t, turf); }`], ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize(vNormal), turf * 0.85));']]); };
    set.add(shady(new THREE.Mesh(g, m), false, true));
  }
  remove() { this.houses.remove(); }
}
