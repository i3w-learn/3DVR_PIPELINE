/**
 * The three depths of the garden of "तितली रानी" (phulwari.js), but for its flowers.
 *
 * MIDDLE. A meadow: tufts of grass in clumps, thick and thin, high and low, some with
 * seed heads, some fern, and clover before them; each is a card with a photograph on it
 * (textures/panghat_grass.webp and phulwari_sheet.webp), all in one call. No tuft may
 * stand before a flower, a hand or the snail: `windows` says what has to stay free, and
 * a tuft that would reach into one is cut down or left out.
 *
 * NEAR. In the two lower corners a few large blades, out of focus, and on the right one
 * leaf with a great drop of dew. They frame the picture; they do not come nearer when
 * the garden does.
 *
 * What is FAR is one picture: textures/phulwari_far.webp (phulwari-air.js).
 */
import { SHADE, TAU, U, clamp01, joined, mix, net, quiet, smooth, some } from './phulwari-stuff.js';
import { hold, swing } from './phulwari-touch.js';

const EYE = [0, 1.26, 0.22], loader = new THREE.TextureLoader(), glsl = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
/** One picture file; `ready` in its userData once it is there. `raw`: its numbers as they are. */
export function picture(file, raw = false) { const map = loader.load(`assets/textures/${file}`, () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; }); map.colorSpace = raw ? THREE.NoColorSpace : THREE.SRGBColorSpace; map.anisotropy = 8; return map; }

/** Where the pictures lie: [u, v, wide, high]; the last number of a tile says which sheet. */
const THICK = [0, 0.5, 0.5, 0], LOOSE = [0.5, 0.5, 0.5, 0], FERN = [0, 0, 0.5, 0], CLOVER = [0, 0, 0.5, 1];

export class Meadow {
  /** `windows`: [x, y, z, half as wide]: below y the grass may stand before it; `stands(x, z)`: nothing grows here. */
  constructor(set, sheet, { windows, stands }) {
    const base = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), g = new THREE.InstancedBufferGeometry(), list = []; g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv')); this.map = picture('panghat_grass.webp');
    /** How high a tuft at (x, z), so wide, may be. */
    const room = (x, z, wide) => { const d = EYE[2] - z; let top = 9; if (d < 0.9) return top; for (const [a, y, b, half] of windows) { const D = EYE[2] - b; if (d > D + 0.12) continue; if (Math.abs((x / d) * D - a) < half + (wide * 0.42 * D) / d) top = Math.min(top, EYE[1] + ((y - EYE[1]) * d) / D); } return top; };
    const put = (x, z, tall, wide, tile, tone, own) => { if (stands(x, z)) return; const top = room(x, z, wide), h = Math.min(tall, top); if (h < 0.09 || h < tall * 0.24) return; list.push({ at: [x, z], turn: (some(own, 91) - 0.5) * 1.3, h, wide: wide * mix(1, h / tall, 0.6), tile, tone, own: some(own, 92) }); };
    let k = 0; const clump = (x, z) => 0.5 + 0.5 * Math.sin(x * 2.3 + 1.7 * Math.sin(z * 1.9)) * Math.sin(z * 2.7 + 1.3 * Math.sin(x * 1.3 + 2));
    for (let row = 0; row < 30; row += 1) { const z = -1.22 - 5.4 * (row / 30) ** 1.25, half = 0.75 + (EYE[2] - z) * 1.28, gap = mix(0.15, 0.27, row / 30), many = Math.round((2 * half) / gap); for (let i = 0; i < many; i += 1) {
      k += 1; const x = -half + (i + some(k, 21)) * gap, b = z + (some(k, 22) - 0.5) * 0.24, c = clump(x, b), side = smooth((Math.abs(x) - 0.5 - 0.42 * (EYE[2] - b)) / 1.1), r = some(k, 23); if (r > 0.62 + 0.5 * c) { put(x, b, 0.13 + 0.06 * some(k, 28), 0.27, r > 0.93 ? CLOVER : THICK, 0.25 + 0.4 * some(k, 29), k); continue; } const tall = mix(0.17, 0.4, c * 0.65 + 0.35 * some(k, 24)) * (1 + 0.55 * side), tone = mix(0.2, 1, some(k, 25)) * (0.7 + 0.3 * c);
      if (r > (b < -3 ? 0.84 : 0.93) && b < -1.9) put(x, b, tall * 1.55 + 0.1, tall * 1.5, LOOSE, tone, k); else if (r < 0.045) put(x, b, tall * 0.9, tall * 1.3, FERN, tone, k); else put(x, b, tall, tall * mix(1.05, 1.5, some(k, 26)), some(k, 27) < (b < -2.6 ? 0.1 : 0.03) ? LOOSE : THICK, tone, k); } }
    // The lawn at the child's own feet, for the one who looks down: short, so that the meadow has no hem.
    for (let row = 0; row < 11; row += 1) for (let i = 0; i < 17; i += 1) { k += 1; const x = (i - 8 + some(k, 21)) * 0.17, z = -1.16 + row * 0.12 + (some(k, 22) - 0.5) * 0.1, r = some(k, 23); put(x, z, mix(0.15, 0.09, row / 10) + 0.05 * some(k, 24), 0.25 + 0.08 * some(k, 26), r > 0.9 ? CLOVER : THICK, 0.15 + 0.55 * some(k, 25), k); }
    // Clover in company, low, in the open places before us and beside the stone.
    for (const [x, z, n, far] of [[-0.95, -1.5, 5, 0.3], [0.6, -1.5, 5, 0.32], [-0.2, -1.62, 3, 0.22], [1.45, -1.75, 4, 0.3], [-1.85, -1.9, 4, 0.25], [0.95, -2.5, 3, 0.25], [-0.3, -2.75, 4, 0.4]]) for (let i = 0; i < n; i += 1) { k += 1; const a = some(k, 31) * TAU, r = far * Math.sqrt(some(k, 32)), h = 0.24 + 0.09 * some(k, 33); put(x + Math.cos(a) * r, z + Math.sin(a) * r * 0.6, h, h * 1.05, CLOVER, 0.5 + 0.5 * some(k, 34), k); }
    list.sort((a, b) => b.at[1] - a.at[1]); const n = list.length, root = new Float32Array(n * 4), form = new Float32Array(n * 4), tile = new Float32Array(n * 4); list.forEach((q, i) => { root.set([q.at[0], -0.015 - 0.03 * q.h, q.at[1], q.turn], i * 4); form.set([q.h, q.wide, q.tone, q.own], i * 4); tile.set(q.tile, i * 4); }); for (const [name, a] of [['root', root], ['form', form], ['tile', tile]]) g.setAttribute(name, new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = this.skin = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false, alphaToCoverage: true, uniforms: { ...U, grass: { value: this.map }, sheet: { value: sheet } }, vertexShader: `${SHADE} attribute vec4 root; attribute vec4 form; attribute vec4 tile; uniform float beat; varying vec2 vPic; varying float vUp; varying vec4 vForm; varying float vSheet; varying vec3 vW; varying float vShade;
void main() { float k = uv.y, gust = 0.5 + 0.5 * sin(root.x * 0.6 - beat * 0.7 + root.z * 0.35), sway = (0.035 + 0.05 * gust * gust) * sin(beat * 1.35 + root.x * 1.7 + root.z) + 0.018 * sin(beat * 2.9 + root.x * 5.0 + form.w * 6.0); float c = cos(root.w), s = sin(root.w); vec3 q = vec3(position.x * form.y * c, k * form.x, position.x * form.y * s); q.x += sway * k * k * form.x * 1.6; q.z += (form.w - 0.5) * 0.35 * k * k * form.x;
  vec4 p = modelMatrix * vec4(q + root.xyz, 1.0); vW = p.xyz; vShade = shadeAt((modelMatrix * vec4(root.xyz, 1.0)).xz); vUp = k; vForm = form; vSheet = tile.w; vPic = tile.xy + vec2(mix(uv.x, 1.0 - uv.x, step(0.5, fract(form.w * 7.0))) * 0.98 + 0.01, uv.y * 0.98 + 0.004) * tile.z; gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: `precision highp float; uniform sampler2D grass; uniform sampler2D sheet; uniform vec3 sunTo; uniform vec3 sunHue; uniform vec3 airHue; varying vec2 vPic; varying float vUp; varying vec4 vForm; varying float vSheet; varying vec3 vW; varying float vShade;
void main() { vec4 a = texture2D(grass, vPic), b = texture2D(sheet, vPic); b.rgb = pow(b.rgb, vec3(2.2)); vec4 t = mix(a, b, vSheet); vec2 dx = dFdx(vPic * 1024.0), dy = dFdy(vPic * 1024.0); float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))), al = min(1.0, t.a * (1.0 + 0.35 * lod)); if (al < 0.4) discard;
  vec3 V = normalize(cameraPosition - vW); float look = max(0.0, dot(-V, sunTo)), up = smoothstep(0.0, 0.75, vUp), bright = dot(t.rgb, vec3(0.3, 0.6, 0.1)); vec3 c = mix(t.rgb, bright * vec3(1.15, 1.22, 0.55), 0.3); c *= mix(vec3(0.5, 0.8, 0.52), vec3(0.98, 1.06, 0.7), vForm.z) * 1.12;
  vec3 l = airHue * mix(0.3, 0.92, up) + vec3(0.3, 0.28, 0.2) * up + sunHue * up * (0.16 + 1.5 * look * look * look); c *= l; c = mix(${glsl('#31491f')}, c, mix(0.35, 1.0, smoothstep(0.0, 0.42, vUp))); c *= mix(vec3(1.0), vec3(0.44, 0.56, 0.6), vShade * (1.0 - 0.3 * vUp)); float far = smoothstep(2.4, 6.4, distance(cameraPosition, vW)); c = mix(c, ${glsl('#7f9f48')} * (0.66 + 0.5 * vUp + 0.5 * look * look * look), far * 0.82);
  gl_FragColor = vec4(c, clamp((al - 0.4) / max(fwidth(al), 0.001) + 0.5, 0.0, 1.0) * smoothstep(0.0, 0.16, vUp + 0.05 * sin(vW.x * 90.0)));
  #include <colorspace_fragment>
}` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; set.add(this.mesh); this.count = n; base.dispose();
  }
  remove() { this.map.dispose(); }
}

/** The leaf in the right corner, from the ground up: where it bends, and where its drop lies. */
const LEAF = { foot: [1.6, -0.06, -0.9], drop: [1.24, 0.66, -0.86], r: 0.03 };
/** What frames the picture. `root` does not move with the garden. */
export class Near {
  constructor(root, skin, leafOf) {
    // [x, z, how high, how wide, leans in by, bows by, hue]
    const blades = [[-1.5, -0.86, 1.02, 0.05, 0.3, 0.16, 0.2], [-1.36, -0.94, 0.86, 0.04, 0.2, 0.2, 0.8], [-1.62, -0.98, 1.2, 0.055, 0.22, 0.1, 0.5], [-1.24, -0.9, 0.74, 0.036, 0.16, 0.2, 0.1], [-1.74, -0.9, 1.05, 0.05, 0.42, 0.12, 0.95], [1.66, -0.9, 1.08, 0.05, 0.28, 0.12, 0.3], [1.5, -1.02, 0.92, 0.042, 0.14, 0.2, 0.85], [1.78, -0.98, 1.24, 0.055, 0.3, 0.1, 0.6], [1.36, -0.86, 0.7, 0.034, 0.16, 0.2, 0.15]], lo = new THREE.Color('#4f7430'), hi = new THREE.Color('#b9cb6e'), parts = [];
    blades.forEach(([x, z, tall, w, lean, bow, hue], n) => { const side = -Math.sign(x), a = lo.clone().lerp(hi, hue * 0.4), b = lo.clone().lerp(hi, 0.45 + 0.5 * hue); parts.push({ g: net(9, 2, (i, j) => { const k = i, wide = w * (1 - k ** 3) * (0.8 + 0.4 * Math.sin(k * 2.4)) + 0.004; return [x + side * (lean * k * k + bow * k ** 3) + (j * 2 - 1) * wide * 1.7, tall * k * (1 - 0.16 * k * k), z + 0.05 * Math.sin(k * 3 + n) + (j - 0.5) * 0.02]; }, { tint: (i) => { const c = a.clone().lerp(b, smooth(i * 1.1)); return [c.r, c.g, c.b]; }, lets: (i) => [i, some(n, 95)] }) }); });
    this.blades = quiet(new THREE.Mesh(joined(parts), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: U, vertexShader: 'attribute vec2 thin; attribute vec3 color; uniform float beat; varying vec2 vAt; varying vec3 vHue; varying float vUp; void main() { vAt = uv; vHue = color; vUp = thin.x; vec3 q = position; q.x += 0.02 * thin.x * thin.x * sin(beat * 1.1 + thin.y * 6.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }', fragmentShader: `precision highp float; varying vec2 vAt; varying vec3 vHue; varying float vUp; void main() { float a = abs(vAt.x * 2.0 - 1.0), k = 1.0 - smoothstep(0.25, 1.0, a); vec3 c = vHue * (0.86 + 0.3 * vUp) * mix(1.12, 0.92, smoothstep(0.0, 0.3, a)); gl_FragColor = vec4(c, k * smoothstep(1.0, 0.86, vUp) * 0.94);
  #include <colorspace_fragment>
}` }))); this.blades.renderOrder = 6; this.blades.frustumCulled = false; root.add(this.blades);
    this.leaf = new THREE.Group(); this.leaf.position.set(...LEAF.foot); this.leaf.add(quiet(new THREE.Mesh(joined(leafOf()), skin), true)); root.add(this.leaf);
  }
  /** Where the great drop lies in the room now. */
  spot(out) { return out.set(...LEAF.drop).sub(out.v ?? (out.v = new THREE.Vector3(...LEAF.foot))).applyQuaternion(this.leaf.quaternion).add(out.v); }
  show(clock, touch) { let dip = 0; touch?.of('great', (n, t) => { if (!n) dip += -0.05 * hold(t, 0.25, 0.4, 0.3) + 0.06 * swing(Math.max(0, t - 0.4), 1.6, 1.4); }); this.leaf.rotation.set(0.008 * Math.sin(clock * 0.8), 0, 0.012 * Math.sin(clock * 1.1) + dip); }
  get drop() { return LEAF; }
}
void clamp01;
