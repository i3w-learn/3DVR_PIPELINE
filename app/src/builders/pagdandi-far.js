/**
 * What is far and soft behind the path of "The Hare and the Tortoise" (pagdandi.js): the wood, out of
 * focus and quiet, so that the two who race and the written word are seen at once; and
 * the butterflies that go from flower to flower.
 *
 * THE DOME (textures/pagdandi_wood.webp) stands still while the land goes by: morning mist, rows of trees,
 * each paler than the one before it, and at the upper left an opening full of light. The written word stands there in
 * every step. Before it two painted strips go by with the land (textures/pagdandi_hedge.webp): trees, then a
 * hedge. All three pictures come from tools/build/pagdandi-wood.js. BEAMS of light fall in from the opening.
 *
 * The butterflies are the friends of "Titli Rani" (phulwari-swarm.js). Registers nothing.
 */
import { groundMap } from '../scene/ground-material.js';
import { sprites } from './finish-kit.js';
import { U } from './panghat-stuff.js';
import { TAU, clamp01, mix, numbers, quiet, smooth } from './pagdandi-stuff.js';

/** The hour in the colours, and the light of the opening in a direction `d` from the eye: the same for dome and strips. */
const HOURS = `uniform float evening; uniform float probe;
float opening(vec3 d) { vec2 q = vec2((atan(d.x, -d.z) * 57.29578 + 27.0) / 21.0, (asin(clamp(d.y, -0.999, 0.999)) * 57.29578 - 25.0) / 12.5); return exp(-dot(q, q)); }
vec3 hour(vec3 c, vec3 d) { float l = dot(c, vec3(0.3, 0.55, 0.15)), low = smoothstep(0.75, -0.05, d.y); vec3 gold = c * vec3(1.3, 1.04, 0.62) + vec3(0.17, 0.075, 0.0) * (0.35 + 0.9 * low) * smoothstep(0.05, 0.5, l); c = mix(c, mix(gold, vec3(1.0, 0.82, 0.5) * (0.3 + l), 0.28 * low), evening); return probe > 0.5 ? c * mix(vec3(0.42, 0.55, 0.62), vec3(0.8, 0.62, 0.5), evening) : c; }`;
const GLOW = 'mix(vec3(1.0, 0.93, 0.76), vec3(1.0, 0.8, 0.5), evening)';
/** A strip of the painted wood: `row` 0 the trees, 1 the hedge; `turn`: how long the picture is before it begins again. */
function strip(map, uniforms, row, { z, y, high, turn, long = 72, haze, off, order }) {
  const g = new THREE.PlaneGeometry(long, high); g.translate(0, high / 2, 0); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { ...uniforms, map: { value: map }, haze: { value: haze } },
    vertexShader: 'varying vec2 vU; varying vec3 vD; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D map; uniform float haze; varying vec2 vU; varying vec3 vD; ${HOURS}
void main() { vec4 c = texture2D(map, vec2(vU.x * ${(long / turn).toFixed(3)} + ${off.toFixed(3)}, ${row ? '0.002 + 0.496 * vU.y' : '0.502 + 0.496 * vU.y'})); vec3 d = normalize(vD); float o = opening(d), foot = ${row ? '0.0' : 'exp(-vU.y * 5.0)'}; vec3 mist = mix(vec3(0.66, 0.75, 0.6), vec3(0.86, 0.8, 0.58), foot); vec3 q = hour(mix(c.rgb, mist, clamp(haze + 0.35 * foot, 0.0, 1.0)), d); q = mix(q, ${GLOW}, 0.82 * o); gl_FragColor = vec4(q, c.a * (1.0 - 0.45 * o));
  #include <colorspace_fragment>
}` });
  const mesh = quiet(new THREE.Mesh(g, m)); mesh.position.set(0, y, z); mesh.frustumCulled = false; mesh.renderOrder = order; return mesh;
}

/** Butterflies: a fore wing with a round tip and a hind wing under it, a slim body, two feelers. `put` takes [x, y, z, yaw, size, open] for each. */
export class Flutter {
  constructor(set, many) {
    const at = [], uv = [], kind = [], idx = [], net = (rows, across, of, k) => { const b = at.length / 3; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= across; j += 1) { at.push(...of(i / rows, j / across)); uv.push(j / across, i / rows); kind.push(...k); } for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = b + i * (across + 1) + j, c = a + across + 1; idx.push(a, a + 1, c, c, a + 1, c + 1); } };
    const round = (j, n) => (1 - Math.abs(2 * j - 1) ** n) ** (1 / n), far = (hind, j) => (hind ? 0.108 * (0.62 + 0.38 * round(j, 2.6)) * (1 + 0.05 * Math.sin(j * Math.PI * 5)) : (0.112 + 0.046 * smooth(j * 1.15)) * (0.66 + 0.34 * round(j, 3.2)));
    for (const s of [-1, 1]) for (const hind of [1, 0]) net(3, 7, (i, j) => { const a = hind ? mix(-1.5, 0.1, j) : mix(-0.16, 1.08, j), L = far(hind, j); return [s * (Math.cos(a) * L * i + 0.003), Math.sin(a) * L * i + (hind ? -0.004 : 0.012), hind ? -0.003 : 0]; }, [s, hind, 0]);
    net(3, 5, (i, j) => { const a = j * TAU, r = 0.0095 * Math.sin(Math.PI * (0.1 + 0.85 * i)) ** 0.6; return [Math.cos(a) * r, 0.05 - 0.118 * i, Math.sin(a) * r]; }, [0, 0, 1]); for (const s of [-1, 1]) net(2, 1, (i, j) => [s * (0.004 + 0.034 * i ** 1.5) + (j - 0.5) * 0.004, 0.046 + 0.052 * i, 0.002], [0, 0, 1]);
    const g = new THREE.BufferGeometry(), c = new THREE.Color(); for (const [name, list, n] of [['position', at, 3], ['uv', uv, 2], ['kind', kind, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(idx); this.open = new THREE.InstancedBufferAttribute(new Float32Array(many), 1); this.hue = new THREE.InstancedBufferAttribute(new Float32Array(many * 3), 3); g.setAttribute('open', this.open); g.setAttribute('hue', this.hue); for (let i = 0; i < many; i += 1) { c.set(['#ffb45c', '#fff0d2', '#8fb0ff', '#ffcf62', '#ffb0a0'][i % 5]); this.hue.setXYZ(i, c.r, c.g, c.b); }
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: U, vertexShader: `attribute float open; attribute vec3 hue; attribute vec3 kind; varying vec2 vAt; varying vec3 vHue; varying vec3 vN; varying float vBody; varying float vHind;
void main() { vAt = uv; vHue = hue; vBody = kind.b; vHind = kind.g; vec3 p = position; float a = open - 0.18 * kind.g - 0.5 * abs(p.x), s = kind.r; vec3 n = vec3(0.0, 0.0, 1.0); if (vBody < 0.5) { p = vec3(s * abs(p.x) * cos(a), p.y, abs(p.x) * sin(a)); n = normalize(vec3(-s * sin(a), 0.0, cos(a))); } vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * n); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }`,
      fragmentShader: `varying vec2 vAt; varying vec3 vHue; varying vec3 vN; varying float vBody; varying float vHind; uniform vec3 sunTo; uniform vec3 sunHue;
void main() { vec3 n = normalize(vN); float lit = 0.62 + 0.45 * abs(dot(n, sunTo)), rim = smoothstep(0.74, 0.9, vAt.y - 0.07 * vAt.x * (1.0 - vHind)), side = smoothstep(0.9, 1.0, abs(vAt.x * 2.0 - 1.0)), rib = smoothstep(0.14, 0.04, abs(fract(vAt.x * 5.0) - 0.5)) * smoothstep(0.1, 0.4, vAt.y), beads = smoothstep(0.2, 0.1, abs(fract(vAt.x * 6.0) - 0.5)) * smoothstep(0.05, 0.02, abs(vAt.y - 0.925)), spot = smoothstep(0.17, 0.1, length((vAt - vec2(0.6, 0.64)) * vec2(1.0, 1.3))) * (1.0 - vHind), root = smoothstep(0.5, 0.0, vAt.y);
  vec3 c = mix(vHue, vHue * vec3(0.98, 0.74, 0.42), 0.55 * root); c = mix(c, vHue * vec3(0.36, 0.22, 0.17), min(1.0, 0.8 * rim + 0.25 * side + 0.2 * rib)); c = mix(c, vec3(1.0, 0.95, 0.84), 0.8 * beads); c = mix(c, vec3(0.3, 0.17, 0.12), 0.7 * spot); c *= lit; c += vHue * sunHue * 0.1; if (vBody > 0.5) c = vec3(0.33, 0.22, 0.14) * (0.6 + 0.6 * abs(n.z)); gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
  #include <colorspace_fragment>
}` });
    this.mesh = quiet(new THREE.InstancedMesh(g, m, many)); this.mesh.frustumCulled = false; set.add(this.mesh); this.o = new THREE.Object3D(); this.at = Array.from({ length: many }, () => new THREE.Vector3());
  }
  put(i, [x, y, z, yaw, size, open, lean = -0.3]) { const { o } = this; o.position.set(x, y, z); o.rotation.set(lean, yaw, 0, 'YXZ'); o.scale.setScalar(size); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); this.open.setX(i, open); this.at[i].set(x, y, z); }
  done() { this.mesh.instanceMatrix.needsUpdate = true; this.open.needsUpdate = true; }
}

export class Far {
  constructor(far, set) {
    const load = (name) => { const map = groundMap(name, 1, THREE.SRGBColorSpace); map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.ClampToEdgeWrapping; return map; }, probe = this.probe = { value: 0 }, evening = this.evening = { value: 0 }, u = { probe, evening }, wood = load('pagdandi_wood.webp'), hedge = load('pagdandi_hedge.webp'); wood.wrapS = THREE.ClampToEdgeWrapping; this.maps = [wood, hedge];
    // Behind the child the same half round is seen again, turned round.
    const dome = this.sky = quiet(new THREE.Mesh(new THREE.SphereGeometry(60, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { ...u, map: { value: wood } }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D map; varying vec3 vD; ${HOURS}
void main() { vec3 d = normalize(vD); float a = atan(d.x, -d.z) / 3.14159265, u = abs(a) > 0.5 ? (a > 0.0 ? 1.5 - a : -0.5 - a) : a + 0.5; vec3 c = texture2D(map, vec2(clamp(u, 0.001, 0.999), clamp((asin(clamp(d.y, -0.999, 0.999)) * 57.29578 + 40.0) / 110.0, 0.002, 0.998))).rgb; c = hour(c, d); c = mix(c, ${GLOW}, 0.4 * opening(d) * evening); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb += n / 200.0; }` }))); dome.position.y = 1.26; dome.renderOrder = -9; dome.frustumCulled = false; far.add(dome);
    this.trees = strip(hedge, u, 0, { z: -13.2, y: 0.62, high: 8, turn: 32, haze: 0.3, off: 0.03, order: -5 }); this.hedge = strip(hedge, u, 1, { z: -8.9, y: 0.45, high: 1.9, turn: 7.6, haze: 0.08, off: 0.4, order: -4 }); set.add(this.trees, this.hedge);
    this.beams = sprites(4, numbers(64, 128, (x, y) => { const k = Math.abs(x * 2 - 1); return [1, 1, 1, (1 - smooth(k)) ** 1.5 * smooth(y / 0.4) * smooth((1 - y) / 0.3)]; }), { order: 2, glow: 0.8 }); far.add(this.beams.mesh); this.drawn = [dome, this.trees, this.hedge]; this.flat = [probe];
  }
  show(h, clock) {
    this.evening.value = h.low; const b = this.beams; b.begin(); for (const [x, y, z, w, l, much, i] of [[-1.5, 1.95, -6.2, 0.9, 5.2, 0.17, 0], [0.5, 1.85, -6.8, 1.3, 5.6, 0.2, 1], [2.9, 1.8, -7.4, 1.0, 5.4, 0.13, 2]]) b.add(x + 0.12 * Math.sin(clock * 0.1 + i), y, z, w, l, h.sun, clamp01(much * (1 - 0.4 * h.low) * (0.8 + 0.2 * Math.sin(clock * 0.23 + i * 1.9))), 0.52); b.end();
  }
  remove() { for (const m of this.maps) m.dispose(); this.beams.mesh.removeFromParent(); this.beams.dispose(); }
}
