/**
 * The front of the small house in the rains: a stone plinth with a step, a deep
 * veranda with two worn posts, a lime wall with its painted red foot, a door
 * with warm light behind it, a small lamp in a niche, and a roof of round clay
 * tiles laid by hand.
 *
 * The roof is some three hundred tiles, each a little askew and of its own
 * tone. Its low edge is what one sees from near by: round tiles with their dark
 * hollows under them, and the open channels between, from which the water runs
 * (sawan-rain.js; `VALLEYS`).
 */
import { as, finished, softBox, softDot, sprites, turned } from './finish-kit.js';
import { groundMap } from '../scene/ground-material.js';
import { place, rod } from './terrain.js';
import { Toran, brassPot, firewood } from './sawan-door.js';
import { ACROSS, EAVE, F, G, HOUSE, SEE, SEEN, STEP, TREAD, U, VALLEYS, box, mix, photo, pile, quiet, smooth, some, wetted } from './sawan-stuff.js';

/** The posts, and the lamp in the wall. */
export const POSTS = [-1.12, 1.33], WALL = -1.75, NICHE = [0.42, 1.66];
/** The lantern that hangs from the beam between the boy and the post: the middle of its flame. */
export const LANTERN = [1.0, 1.8, -0.12];
const WOOD = '#6d472c', OLD = '#5a3a25';

/**
 * Half a round tile: the front lip with its thickness, and the back. `up` 1 lies like a roof, -1 like a gutter: shallow,
 * and so thick in its middle that its lip reads as one solid piece of clay between the round ones.
 */
function tile(round, up, long, r0, r1) {
  const at = [], normal = [], index = [], uv = [], thick = 0.017, flat = up > 0 ? 0.92 : 0.66;
  const rings = [[r0 - thick, 0, -1], [r0, 0, -0.4], [r0, 0.002, 1], [r1, -long, 1]];
  rings.forEach(([r, z, n], ring) => { for (let i = 0; i <= round; i += 1) { const a = (i / round) * Math.PI, x = Math.cos(a), y = Math.sin(a) * up; at.push(x * r, up < 0 && ring === 0 ? y * r0 * 0.2 : y * r * flat, z); if (n === 1) normal.push(x, y, 0.1); else normal.push(x * 0.35, y * 0.35, 0.93); uv.push(i / round, z * 2); } });
  for (let k = 0; k < rings.length - 1; k += 1) for (let i = 0; i < round; i += 1) { const a = k * (round + 1) + i, b = a + round + 1; if (up > 0) index.push(a, b, a + 1, b, b + 1, a + 1); else index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', at, 3], ['normal', normal, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(index); return g;
}

function roof() {
  const g = new THREE.Group(), lean = Math.atan(EAVE.slope), long = (EAVE.z - EAVE.ridge) / Math.cos(lean), row = 0.33, rows = Math.ceil(long / row), spot = new THREE.Object3D(), tone = new THREE.Color(), tones = ['#a8573a', '#93472f', '#b36848', '#7d3d2b', '#9c5a40', '#8a4a38'];
  const m = wetted(new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, normalMap: groundMap('plaster_normal.jpg', 1), normalScale: new THREE.Vector2(0.5, 0.5) }), 'tiles', {
    sheen: 0.62,
    head: 'varying vec3 vRow;',
    // Moss and old rain on the backs of the tiles, dark clay where it is wet, the hollow under a tile black.
    color: `vec3 q = texture2D(spots, vRow.xz * vec2(0.7, 0.5)).rgb, fine = texture2D(spots, vRow.xz * 3.7 + vOn.xz).rgb;
  diffuseColor.rgb *= 0.72 + 0.5 * fine.g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.075, 0.03), 0.75 * smoothstep(0.52, 0.78, q.r * 0.6 + fine.b * 0.4) * smoothstep(0.2, 0.8, vUp.y));
  diffuseColor.rgb *= mix(1.0, 0.62, wet) * (gl_FrontFacing ? 1.0 : 0.22); gloss = (0.4 + fine.g) * (gl_FrontFacing ? 1.0 : 0.0);`,
  });
  const before = m.onBeforeCompile; m.onBeforeCompile = (s) => { before(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRow;').replace('#include <project_vertex>', '#include <project_vertex>\nvRow = (instanceMatrix * vec4(position, 1.0)).xyz;'); };
  /** Lay some tiles: [x, how far up the slope, how high over it, which]. */
  const lay = (geometry, list) => {
    const mesh = new THREE.InstancedMesh(geometry, m, list.length);
    list.forEach(([x, k, over, n], i) => {
      const z = EAVE.z - k * Math.cos(lean) - over * Math.sin(lean), y = EAVE.y + k * Math.sin(lean) + over * Math.cos(lean);
      spot.position.set(x + 0.012 * (some(n, 1) - 0.5), y + 0.006 * (some(n, 2) - 0.5), z + 0.03 * (some(n, 3) - 0.5)); spot.rotation.set(lean + 0.03 * (some(n, 4) - 0.5), 0.07 * (some(n, 5) - 0.5), 0.06 * (some(n, 6) - 0.5)); spot.updateMatrix(); mesh.setMatrixAt(i, spot.matrix);
      mesh.setColorAt(i, tone.set(tones[Math.floor(some(n, 7) * tones.length)]).multiplyScalar(0.8 + 0.4 * some(n, 8)));
    });
    mesh.frustumCulled = false; quiet(mesh); g.add(mesh);
  };
  const near = [], far = [], open = [];
  for (let c = 0; c < VALLEYS.length + 1; c += 1) for (let r = 0; r < rows; r += 1) (r < 2 ? near : far).push([EAVE.x1 - c * ACROSS, r * row - 0.02, 0.03 + 0.004 * r, c * 31 + r]);
  VALLEYS.forEach((x, c) => { for (let r = 0; r < 2; r += 1) open.push([x, r * row - 0.018, 0.05, c * 17 + r + 900]); });
  lay(tile(8, 1, 0.42, 0.098, 0.083), near); lay(tile(4, 1, 0.42, 0.098, 0.083), far); lay(tile(7, -1, 0.42, 0.102, 0.09), open);
  // Under them a dark boarded slope, and what closes the end.
  const under = new THREE.Mesh(new THREE.PlaneGeometry(EAVE.x1 - EAVE.x0 - 0.06, long - 0.08), new THREE.MeshBasicMaterial({ color: '#1d1410' })); under.rotation.x = -Math.PI / 2 + lean; under.position.set((EAVE.x0 + EAVE.x1) / 2, (EAVE.y + EAVE.y + long * Math.sin(lean)) / 2 - 0.02, (EAVE.z + EAVE.ridge) / 2 - 0.02); under.material.side = THREE.DoubleSide; g.add(quiet(under, false));
  return g;
}

/** Old wood in the shade of a roof: no shine. The kit's own stuff would draw a thin white line along every edge. */
let dull = null;
function shaded(mesh) {
  if (!dull) { const kit = mesh.material; dull = kit.clone(); dull.onBeforeCompile = (s, r) => { kit.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '{ float g = dot(diffuseColor.rgb, vec3(0.32, 0.55, 0.13)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.122, 0.078) * (0.62 + 3.2 * g), 0.72); }\n#include <lights_physical_fragment>').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.0;'); }; dull.customProgramCacheKey = () => 'sawan-dull'; }
  mesh.material = dull; return mesh;
}
export function letHouseGo() { dull?.dispose(); dull = null; }

/** The lime wall: old, stained, its foot painted with red earth, a line of white dots over it; warm where the lamp is. */
function wall() {
  const m = wetted(photo('plaster', { bump: 1.3 }), 'wall', {
    sheen: 0,
    head: 'float bell(vec2 d, float r) { return exp(-dot(d, d) / (r * r)); }',
    color: `vec2 w = vOn.xy; vec3 n1 = texture2D(spots, w * vec2(0.13, 0.19)).rgb, n2 = texture2D(spots, w * vec2(0.5, 0.55) + 0.4).rgb, n3 = texture2D(spots, w * 2.1).rgb;
  diffuseColor.rgb *= mix(vec3(0.76, 0.69, 0.6), vec3(1.05, 1.0, 0.94), smoothstep(0.28, 0.72, n1.r * 0.6 + n2.r * 0.4));
  // The red foot, laid on by hand: its edge goes up and down a little, and it is rubbed.
  float edge = ${(F + 0.62).toFixed(2)} + 0.012 * sin(w.x * 5.0) + 0.02 * (n2.g - 0.5), red = smoothstep(0.012, -0.006, w.y - edge);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.085, 0.04) * (0.72 + 0.6 * n2.r) * (0.9 + 0.25 * n3.g), red * mix(0.55, 1.0, smoothstep(0.2, 0.4, n2.g * 0.6 + n3.b * 0.4)));
  float at = fract(w.x / 0.13) - 0.5, dots = smoothstep(0.022, 0.014, length(vec2(at * 0.13, w.y - edge - 0.045))), wave = smoothstep(0.009, 0.004, abs(w.y - edge - 0.012));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.085, 0.04), dots * 0.85 * smoothstep(0.25, 0.4, n3.g)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.68, 0.58), wave * 0.7 * smoothstep(0.3, 0.45, n3.r));
  // Damp comes up from the floor, smoke has gone up from the lamp.
  diffuseColor.rgb *= mix(1.0, 0.62, smoothstep(${(F + 0.3).toFixed(2)}, ${F.toFixed(2)}, w.y - 0.2 * (n2.b - 0.5))); vec2 l = w - vec2(${NICHE[0].toFixed(2)}, ${NICHE[1].toFixed(2)});
  diffuseColor.rgb *= 1.0 - 0.4 * smoothstep(0.1, 0.16, l.y) * exp(-l.x * l.x * 90.0) * smoothstep(0.75, 0.15, l.y);
  // Deep under the roof it is darker.
  diffuseColor.rgb *= mix(1.0, 0.5, smoothstep(1.75, 2.7, w.y));`,
    end: `vec2 l = vOn.xy - vec2(${NICHE[0].toFixed(2)}, ${NICHE[1].toFixed(2)}); float flick = 1.0 + 0.05 * sin(beat * 7.3) + 0.03 * sin(beat * 12.1); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.5, 0.18) * lamp * flick * (1.5 * bell(l, 0.34) + 0.55 * bell(l, 0.95)); vec2 r = vOn.xy - vec2(-1.02, 1.35); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.52, 0.2) * lamp * 0.6 * bell(r * vec2(1.0, 0.6), 0.72);`,
  });
  const c = '#e9d9bd', wide = 1.5, top = F + 2.75, d = 0.24, z = WALL - d / 2, list = [];
  // Round the door and round the niche.
  const door = [-1.42, -0.62, F + 1.72], [nx, ny] = NICHE, half = [0.105, 0.13];
  list.push(box(3.75 + door[0], top - F, d, (-3.75 + door[0]) / 2, (F + top) / 2, z, c), box(door[1] - door[0], top - door[2], d, (door[0] + door[1]) / 2, (door[2] + top) / 2, z, c));
  list.push(box(nx - half[0] - door[1], top - F, d, (door[1] + nx - half[0]) / 2, (F + top) / 2, z, c), box(wide - nx - half[0], top - F, d, (nx + half[0] + wide) / 2, (F + top) / 2, z, c));
  list.push(box(half[0] * 2, ny - half[1] - F, d, nx, (F + ny - half[1]) / 2, z, c), box(half[0] * 2, top - ny - half[1], d, nx, (top + ny + half[1]) / 2, z, c));
  return pile(list, m, { tile: 1.7 });
}

/** The warm room behind the door, and the hollow behind the lamp: painted light, no lamp of its own. */
function glows() {
  const m = new THREE.ShaderMaterial({
    uniforms: { lamp: U.lamp, beat: U.beat, spots: U.spots }, fog: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vOn; void main() { vUv = uv; vOn = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vOn; uniform float lamp; uniform float beat; uniform sampler2D spots;
void main() { float flick = 1.0 + 0.05 * sin(beat * 7.3) + 0.03 * sin(beat * 12.1), n = texture2D(spots, vOn.xy * 0.6).g; vec3 c;
  if (vOn.x < 0.0) { float k = exp(-dot((vUv - vec2(0.8, 0.52)) * vec2(1.1, 1.3), (vUv - vec2(0.8, 0.52)) * vec2(1.1, 1.3)) * 3.0); c = mix(vec3(0.028, 0.013, 0.008), vec3(0.6, 0.2, 0.045), k * (0.3 + 0.7 * lamp) * flick) * (0.75 + 0.5 * n); c *= smoothstep(0.0, 0.16, vUv.y) * 0.6 + 0.4; }
  else { float k = exp(-dot(vUv - vec2(0.5, 0.42), vUv - vec2(0.5, 0.42)) * 7.0); c = mix(vec3(0.12, 0.04, 0.015), vec3(1.0, 0.5, 0.13), k * flick * (0.35 + 0.65 * lamp)); }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const put = (w, h, x, y, z) => { const p = new THREE.PlaneGeometry(w, h); p.translate(x, y, z); return p; }, a = put(0.84, 1.76, -1.02, F + 0.87, WALL - 0.22), b = put(0.26, 0.3, NICHE[0], NICHE[1], WALL - 0.12);
  return [a, b].map((g) => quiet(new THREE.Mesh(g, m), false));
}

/** The stone foot of the house, the step before it, and the red floor. */
function stones() {
  const g = new THREE.Group(), stone = wetted(photo('paving', { bump: 1.2 }), 'stones', {
    sheen: 0.2, uniforms: SEE,
    head: `${SEEN}
float pick(vec2 c, float k) { return fract(sin(dot(c, vec2(127.1, 311.7)) + k * 74.7) * 43758.5453); }
/** The rings of the drops from the roof, small, along the front of the step. */
vec2 rings(vec2 at, float size, float speed, float k) { vec2 c = floor(at / size), f = at / size - c; float n = floor(beat * speed + pick(c, k)), t = fract(beat * speed + pick(c, k)); vec2 d = f - 0.25 - 0.5 * vec2(pick(c + n, k + 1.0), pick(c + n, k + 2.0)); float r = length(d), w = (r - t * 0.42) * 30.0; return step(pick(c, k + 3.0 + n), 0.75 * rain) * d / max(r, 0.01) * sin(w) * exp(-w * w * 0.12) * (1.0 - t); }`,
    // The step stands under a skin of water: the two who sit over it are seen in it, and the lamp, broken by the drops.
    end: `if (vUp.y > 0.6 && vOn.y < ${(F - 0.1).toFixed(2)} && wet > 0.02) {
    vec3 p = vec3(${HOUSE.x.toFixed(3)} + vOn.x * ${Math.cos(HOUSE.turn).toFixed(4)} + vOn.z * ${Math.sin(HOUSE.turn).toFixed(4)}, vOn.y, ${HOUSE.z.toFixed(3)} - vOn.x * ${Math.sin(HOUSE.turn).toFixed(4)} + vOn.z * ${Math.cos(HOUSE.turn).toFixed(4)});
    vec3 q0 = texture2D(spots, vOn.xz * 1.3 + 0.2).rgb, q1 = texture2D(spots, vOn.xz * 3.1 + vec2(0.0, beat * 0.03)).rgb; vec2 ring = rain > 0.02 ? rings(vOn.xz, 0.21, 1.3, 0.0) + rings(vOn.xz + 3.7, 0.15, 1.6, 5.0) : vec2(0.0); ring *= smoothstep(0.12, 0.34, vOn.z);
    float film = wet * mix(0.35, 1.0, smoothstep(0.28, 0.62, q0.r * 0.6 + q0.g * 0.4 + 0.1 * smoothstep(0.0, 0.3, vOn.z))) * smoothstep(0.9, 1.0, vUp.y); vec2 lean = (vec2(q1.r, q1.g) - 0.5) * 0.09 + 0.1 * ring;
    vec3 look = normalize(p - eye), tip = normalize(vec3(lean.x, 1.0, lean.y)), go = reflect(look, tip); float away = 1.0 + dot(look, tip), much = film * smoothstep(0.25, 0.8, away);
    vec4 who = seenFolk(p, go); who.rgb = mix(vec3(dot(who.rgb, vec3(0.4, 0.45, 0.15))), who.rgb, 0.3) * 0.6; who.a *= 0.55; vec3 seen = mix(mix(high, low, 0.35) * 0.42, who.rgb, who.a); seen += mix(high, low, 0.6) * 0.5 * clamp(ring.y, 0.0, 1.0); outgoingLight = mix(outgoingLight * (1.0 - 0.25 * film), seen, much * (0.5 + 0.42 * who.a)); outgoingLight += lampsOn(p, go, 0.075) * lamp * 0.5 * film;
  }`,
    color: `vec3 n = texture2D(spots, vOn.xz * 0.45 + vOn.y * 0.3).rgb, k = texture2D(spots, (abs(vUp.y) > 0.6 ? vOn.xz : vOn.xy) * 1.6 + 0.2).rgb; float open = smoothstep(-0.12, 0.2, vOn.z + 0.1 * (n.g - 0.5)), damp = wet * max(open, smoothstep(${(F - 0.02).toFixed(2)}, ${(G + 0.1).toFixed(2)}, vOn.y));
  diffuseColor.rgb *= 0.7 + 0.6 * k.r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.1, 0.035), 0.55 * smoothstep(0.5, 0.75, n.r * 0.5 + k.g * 0.5) * smoothstep(0.42, 0.18, vOn.y)); diffuseColor.rgb *= mix(1.0, 0.5, damp); gloss = damp * (0.5 + k.b);`,
  });
  const list = [], tones = ['#a2917f', '#8d8074', '#b09c86', '#96836f', '#a58f7a'];
  // Rough blocks in two courses, no two alike.
  let n = 0; for (const [y0, y1] of [[G - 0.05, G + 0.2], [G + 0.2, F - 0.03]]) for (let x = -3.6; x < 1.5;) { const w = Math.min(1.52 - x, 0.42 + 0.34 * some(n, 11)); list.push({ geometry: softBox(w - 0.014, y1 - y0 - 0.012, 0.3, 0.022, 1), matrix: place(x + w / 2, (y0 + y1) / 2, -0.16 + 0.025 * some(n, 12), { ry: 0.02 * (some(n, 13) - 0.5) }), color: tones[n % 5], ao: (_, y) => mix(0.55, 1, smooth((y - G + 0.02) / 0.16)) }); x += w; n += 1; }
  // The step: long slabs, worn in the middle.
  for (const [x0, x1] of [[-1.95, -1.06], [-1.06, -0.28], [-0.28, 0.42], [0.42, TREAD.x]]) { list.push({ geometry: softBox(x1 - x0 - 0.012, STEP - G + 0.05, TREAD.z, 0.028, 2), matrix: place((x0 + x1) / 2, (STEP + G - 0.05) / 2 + 0.008 * (some(n, 14) - 0.5), TREAD.z / 2 + 0.018 * (some(n, 15) - 0.5), { ry: 0.016 * (some(n, 16) - 0.5), rz: 0.008 * (some(n, 17) - 0.5) }), color: tones[(n * 2) % 5], ao: (_, y, z) => mix(0.5, 1, smooth((y - G) / 0.14)) * mix(0.62, 1, smooth((z - 0.0) / 0.09)) }); n += 1; }
  g.add(pile(list, stone, { tile: 0.9 }));
  // Red oxide, rubbed smooth by many feet: it shines a little along the edge.
  const floor = wetted(photo('paving', { bump: 0.25 }), 'floor', {
    sheen: 0.5, head: 'float warmth = 0.0;', end: 'outgoingLight += vec3(0.42, 0.15, 0.035) * warmth;', color: `vec3 n = texture2D(spots, vOn.xz * 0.5).rgb, k = texture2D(spots, vOn.xz * 1.9 + 0.3).rgb; float dirt = dot(diffuseColor.rgb, vec3(0.33)); diffuseColor.rgb = mix(vec3(0.21, 0.052, 0.032), vec3(0.33, 0.095, 0.055), 0.6 * n.r + 0.4 * k.g) * (0.7 + dirt * 0.9);
  float inside = smoothstep(-0.25, -1.7, vOn.z), damp = wet * smoothstep(-0.36 + 0.3 * (n.g - 0.5), -0.05, vOn.z); diffuseColor.rgb *= mix(1.0, 0.5, inside) * mix(1.0, 0.6, damp); gloss = mix(0.55, 1.6, damp) * (1.0 - 0.5 * inside) * (0.6 + 0.7 * k.b);
  // The two sit here: it is dark under them.
  vec2 door = vOn.xz - vec2(-1.0, -1.45); warmth = lamp * exp(-door.x * door.x * 5.5) * smoothstep(1.5, 0.0, door.y) * (0.55 + 0.6 * n.g); vec2 low2 = vOn.xz - vec2(0.42, -1.7); warmth += 0.55 * lamp * exp(-low2.x * low2.x * 9.0) * smoothstep(1.3, 0.0, low2.y) * (0.5 + 0.7 * k.g); float sit = max(exp(-dot(vOn.xz - vec2(-0.34, -0.06), vOn.xz - vec2(-0.34, -0.06)) * 26.0), exp(-dot(vOn.xz - vec2(0.34, -0.06), vOn.xz - vec2(0.34, -0.06)) * 26.0)); diffuseColor.rgb *= 1.0 - 0.5 * sit;`,
  });
  g.add(pile([{ geometry: softBox(5.16, 0.06, 1.8, 0.02, 1), matrix: place(-1.05, F - 0.03, -0.87), color: '#ffffff' }], floor, { tile: 1.2 })); return g;
}

/** Posts, beam, rafters, door: old wood, darkest where water and hands have been. */
function timber() {
  const parts = [], stand = [], soft = (w, h, d, x, y, z, c, r = 0.015, turn = {}, shade = [0.86, 1.03]) => ({ geometry: softBox(w, h, d, r, 1), matrix: place(x, y, z, turn), color: c, shade });
  const beam = EAVE.y + (EAVE.z + 0.05) * EAVE.slope - 0.2;
  for (const x of POSTS) {
    const top = beam - 0.06, h = top - F;
    stand.push(...as('wood', soft(0.125, h, 0.125, x, F + h / 2, -0.12, WOOD, 0.024, { rz: 0.006 * Math.sign(x) }, [0.62, 1.08]), soft(0.4, 0.075, 0.13, x, top + 0.0, -0.12, OLD, 0.02), soft(0.145, 0.05, 0.145, x, F + h * 0.8, -0.12, OLD, 0.014)), ...as('clay', soft(0.24, 0.12, 0.24, x, F + 0.05, -0.12, '#8d7f72', 0.03)));
  }
  parts.push(...as('wood', soft(5.2, 0.14, 0.13, -1.05, beam + 0.05, -0.12, WOOD, 0.02)));
  for (let i = 0; i < 11; i += 1) { const x = EAVE.x1 - 0.14 - i * 0.5, y = (z) => EAVE.y + (EAVE.z - z) * EAVE.slope - 0.075; parts.push(...as('wood', rod([x, y(EAVE.z - 0.1), EAVE.z - 0.1], [x, y(-1.7), -1.7], 0.034, OLD, 6))); }
  parts.push(...as('wood', soft(5.3, 0.05, 0.03, (EAVE.x0 + EAVE.x1) / 2, EAVE.y - 0.03, EAVE.z - 0.05, OLD, 0.008)));
  // The door: a frame, one leaf shut, the other half open.
  const dx = -1.02, h = 1.72; parts.push(...as('wood', soft(0.09, h + 0.08, 0.1, dx - 0.42, F + h / 2, WALL + 0.02, OLD), soft(0.09, h + 0.08, 0.1, dx + 0.42, F + h / 2, WALL + 0.02, OLD), soft(1.06, 0.1, 0.12, dx, F + h + 0.04, WALL + 0.02, OLD), soft(0.8, 0.06, 0.16, dx, F + 0.03, WALL + 0.02, OLD)));
  for (let i = 0; i < 3; i += 1) parts.push(...as('wood', soft(0.122, h - 0.08, 0.035, dx - 0.315 + i * 0.125, F + h / 2, WALL - 0.02, i % 2 ? '#7a5233' : '#6f4a2e', 0.008)));
  for (const y of [0.35, 1.3]) parts.push(...as('wood', soft(0.37, 0.07, 0.03, dx - 0.19, F + y, WALL + 0.012, OLD, 0.008)));
  // The small lamp in the wall.
  parts.push(...as('clay', { geometry: new THREE.SphereGeometry(0.042, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), matrix: place(NICHE[0], NICHE[1] - 0.085, WALL - 0.05, { sy: 0.7 }), color: '#a4583a' }));
  parts.push(...firewood());
  const a = shaded(finished(parts, { casts: false })), b = shaded(finished(stand)); return [a, b, lantern(beam)];
}

/** A brass lantern on a wire from the beam: a foot with the oil, a glass, a hood. */
function lantern(beam) {
  const [x, y, z] = LANTERN, b = '#b98a42', at = place(x, y - 0.12, z), r = (line, color, rows = 6, across = 14) => ({ geometry: turned(line, { across, rows }), matrix: at, color, shade: [0.68, 1.05] });
  return finished([
    ...as('steel', r([[0.001, 0.07], [0.036, 0.068], [0.062, 0.052], [0.066, 0.02], [0.074, 0.006], [0.07, 0], [0.001, 0]], b), r([[0.012, 0.29], [0.028, 0.272], [0.034, 0.256], [0.062, 0.238], [0.064, 0.224], [0.001, 0.222]], b)),
    ...as('steel', ...[-1, 1].map((s) => rod([x + s * 0.062, y - 0.1, z], [x + s * 0.064, y + 0.11, z], 0.005, b, 5)), rod([x, y + 0.165, z], [x, beam, z], 0.004, '#4a4038', 4)),
    ...brassPot(),
    ...as('plain', r([[0.034, 0.224], [0.05, 0.17], [0.05, 0.12], [0.036, 0.074]], '#ffb35a', 5, 12)),
  ], { casts: false });
}

/** The flame, and the soft round of light about it. */
function flame() {
  const s = sprites(10, softDot(), { order: 3, glow: 0.75 });
  return { mesh: s.mesh, dispose: s.dispose, show(beat, lamp) { const k = 1 + 0.08 * Math.sin(beat * 7.3) + 0.05 * Math.sin(beat * 12.1), [x, y] = NICHE; s.begin(); s.add(x, y - 0.03, WALL - 0.02, 0.03, 0.085 * k, '#fff1c4', 0.95); s.add(x, y - 0.03, WALL - 0.01, 0.1, 0.16 * k, '#ff9a34', 0.8); s.add(x, y - 0.01, WALL + 0.03, 0.62, 0.62, '#ff9640', 0.3 * lamp * k);
    const [lx, ly, lz] = LANTERN, q = 1 + 0.07 * Math.sin(beat * 6.1 + 1) + 0.05 * Math.sin(beat * 11.3); s.add(lx, ly + 0.03, lz + 0.056, 0.1, 0.16, '#ff8d28', lamp * 0.9); s.add(lx, ly + 0.018, lz + 0.06, 0.05, 0.1 * q, '#ffe6a8', lamp); s.add(lx, ly + 0.02, lz + 0.07, 0.6, 0.6, '#ff9640', 0.34 * lamp * q); s.end(); } };
}

export class House {
  constructor(set) {
    this.root = new THREE.Group(); this.root.position.set(HOUSE.x, 0, HOUSE.z); this.root.rotation.y = HOUSE.turn; set.add(this.root);
    this.light = flame(); this.root.add(roof(), wall(), ...glows(), stones(), ...timber(), this.light.mesh); this.toran = new Toran(this.root);
  }
  show(beat, wind) { this.light.show(beat, U.lamp.value); this.toran.show(beat, wind); }
  remove() { this.toran.remove(); this.light.mesh.removeFromParent(); this.light.dispose(); letHouseGo(); }
}
