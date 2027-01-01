/**
 * Fire and steam of "Things in our kitchen" (rasoighar.js). (aag: fire.)
 *
 * `Lau`: the ring of blue flames of a gas burner, one small flame at every hole: a clear blue body, a bright inner cone, now and then a yellow tip. They catch
 * one after another round the ring, stand high or low, and bend outwards under a pot. `Bhaap`: steam. A plume on a sheet that always faces the child, its
 * clouds pushed and rolled by a slow stream of numbers, thin at the edges; as a sharp jet it is the breath of the whistle; falling it is the cold of the fridge.
 *
 * Registers nothing.
 */
import { TAU, U, quiet, some } from './rasoighar-stuff.js';
import { STOVE } from './rasoighar-bartan.js';

const HOLES = 26, OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export class Lau {
  /** `at`: the place of the burner on its stove. */
  constructor(on, at) {
    const N = 7, g = new THREE.InstancedBufferGeometry(), p = [], list = []; for (let i = 0; i <= N; i += 1) p.push(-1, i / N, 0, 1, i / N, 0); for (let i = 0; i < N; i += 1) list.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(list); const way = new Float32Array(HOLES * 2 * 4);
    for (let i = 0; i < HOLES * 2; i += 1) { const k = i % HOLES, small = i >= HOLES; way.set([((k + (small ? 0.5 : 0)) / HOLES) * TAU, some(i, 3), small ? 0.5 : 0.85 + 0.3 * some(i, 5), Math.min(k, HOLES - k) / (HOLES / 2)], i * 4); } g.setAttribute('way', new THREE.InstancedBufferAttribute(way, 4)); g.instanceCount = HOLES * 2;
    this.u = { beat: U.beat, lit: { value: 0 }, high: { value: 1 }, pot: { value: 0 }, turn: { value: 0 }, probe: U.probe };
    this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...OVER, side: THREE.DoubleSide, uniforms: this.u, vertexShader: /* glsl */ `attribute vec4 way; uniform float beat, lit, high, pot; varying vec2 at; varying float on, own, tip;
      float wob(float a) { return sin(a) * 0.6 + sin(a * 2.3 + 1.0) * 0.4; }
      void main() {
        float k = position.y, a = way.x, here = smoothstep(way.w * 0.9, way.w * 0.9 + 0.1, lit); on = here; own = way.y; at = vec2(position.x, k); vec3 out0 = vec3(sin(a), 0.0, cos(a)), side0 = vec3(cos(a), 0.0, -sin(a));
        float fl = 0.5 + 0.5 * wob(beat * (9.0 + 5.0 * way.y) + way.y * 40.0), slow = 0.5 + 0.5 * wob(beat * 2.1 + a * 3.0), tall = mix(0.012, 0.046, high) * way.z * (0.80 + 0.20 * fl + 0.12 * slow) * here; tip = smoothstep(0.80, 1.0, fl) * smoothstep(0.35, 0.85, slow) * step(0.8, way.z);
        // Out of the hole, then up; under a pot it bends out again.
        float bend = mix(0.010, 0.016, high), lay = pot * smoothstep(0.35, 1.0, k * high) * 0.030; vec3 p = out0 * (0.0332 + bend * (1.0 - exp(-k * 3.0)) + lay) + vec3(0.0, ${(STOVE.top + 0.0152).toFixed(4)} + tall * (k - 0.10 * (1.0 - exp(-k * 5.0))) * (1.0 - 0.25 * pot * k), 0.0);
        p.y = mix(p.y, min(p.y, ${(STOVE.rest - 0.007).toFixed(4)}), pot); p += side0 * 0.0016 * k * wob(beat * 7.0 + way.y * 30.0 + k * 3.0) + out0 * 0.0012 * k * wob(beat * 6.0 + way.y * 17.0);
        vec4 q = modelViewMatrix * vec4(p, 1.0); vec3 axis = normalize((modelViewMatrix * vec4(out0 * 0.25 * (1.0 - k) + vec3(0.0, 1.0, 0.0), 0.0)).xyz), across = normalize(cross(axis, normalize(q.xyz))); float size = length(modelMatrix[1].xyz); q.xyz += across * position.x * 0.0066 * size * mix(0.75, 1.1, way.z) * mix(0.7, 1.0, high);
        gl_Position = projectionMatrix * q; }`,
    fragmentShader: /* glsl */ `varying vec2 at; varying float on, own, tip; uniform float probe, high;
      void main() { if (on < 0.01 || probe > 0.5) discard; float k = at.y, x = abs(at.x); float body = 0.92 * pow(max(k * 1.35 + 0.08, 0.001), 0.45) * pow(max(1.0 - k, 0.0), 0.72); float d = body - x, skin = smoothstep(0.0, 0.16, d); float edge = skin * (1.0 - 0.55 * smoothstep(0.08, 0.42, d));
        float ck = k / 0.52, cone = 0.62 * pow(max(ck * 1.2 + 0.1, 0.001), 0.4) * pow(max(1.0 - ck, 0.0), 0.7), cd = cone - x, inner = smoothstep(0.0, 0.14, cd), rim = inner * (1.0 - 0.6 * smoothstep(0.06, 0.3, cd));
        vec3 blue = mix(vec3(0.05, 0.20, 1.0), vec3(0.16, 0.20, 0.95), k), c = blue * edge * 1.15 * (1.0 - 0.45 * k) + vec3(0.22, 0.72, 1.35) * rim * 1.25; float a = 0.50 * skin * (1.0 - 0.5 * k) + 0.25 * inner;
        float t = smoothstep(0.55, 0.9, k) * skin * tip; c += vec3(1.5, 0.72, 0.16) * t * 0.8; a += 0.12 * t; float foot = smoothstep(0.0, 0.06, k); gl_FragColor = vec4(c, a * 0.8) * on * foot;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }))); this.mesh.frustumCulled = false; this.mesh.position.set(at, 0, STOVE.at); this.mesh.scale.set(STOVE.big, 1, STOVE.big); this.mesh.renderOrder = 6; on.add(this.mesh);
  }
  /** `lit`: how far round the ring it has caught (0 to 1); `high`: 0 low, 1 full; `pot`: something stands over it. */
  show(lit, high = 1, pot = 0) { this.u.lit.value = lit; this.u.high.value = high; this.u.pot.value = pot; this.mesh.visible = lit > 0.001; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** Numbers that repeat: two kinds of cloud, for steam and mist. */
let clouds = null, users = 0;
function cloudMap() {
  if (clouds) return clouds; const S = 128, cell = (n, own) => { const v = Array.from({ length: n * n }, (_, i) => some(i + own * 97, own + 1)); return (x, y) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), f = (k) => k * k * k * (k * (k * 6 - 15) + 10), a = f(X - i), b = f(Y - j), g = (p, q) => v[(((q % n) + n) % n) * n + (((p % n) + n) % n)]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }; }, L = [4, 8, 16, 32].map((n, i) => [cell(n, i), cell(n, i + 7)]), data = new Uint8Array(S * S * 4);
  for (let j = 0, o = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, o += 4) { const x = (i + 0.5) / S, y = (j + 0.5) / S, s = (w) => L.reduce((a, l, q) => a + l[w](x, y) * [0.5, 0.27, 0.15, 0.08][q], 0); data[o] = s(0) * 255; data[o + 1] = s(1) * 255; data[o + 2] = (0.6 * L[2][0](y, x) + 0.4 * L[3][1](y, x)) * 255; data[o + 3] = 255; }
  clouds = new THREE.DataTexture(data, S, S, THREE.RGBAFormat); clouds.wrapS = clouds.wrapT = THREE.RepeatWrapping; clouds.magFilter = THREE.LinearFilter; clouds.minFilter = THREE.LinearMipmapLinearFilter; clouds.generateMipmaps = true; clouds.needsUpdate = true; return clouds;
}
export class Bhaap {
  /** `wide`, `tall`: metres of the sheet; its lower middle is the mouth. `down`: it falls. */
  constructor(on, { wide = 0.24, tall = 0.36, mouth = 0.18, speed = 1, down = false } = {}) {
    users += 1; this.u = { map: { value: cloudMap() }, beat: { value: 0 }, much: { value: 0 }, jet: { value: 0 }, grown: { value: 1 }, mouth: { value: mouth }, shape: { value: new THREE.Vector2(wide, tall) }, lean: { value: 0 }, own: { value: some(users, 2) * 9 }, probe: U.probe, tint: { value: new THREE.Color(down ? '#dcebf2' : '#fff4e2') } }; this.speed = speed; this.down = down; const g = new THREE.PlaneGeometry(1, 1, 6, 12); g.translate(0, 0.5, 0);
    this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...OVER, side: THREE.DoubleSide, uniforms: this.u, vertexShader: /* glsl */ `uniform vec2 shape; uniform float lean; varying vec2 at; varying float side;
      void main() { at = vec2(position.x * 2.0, position.y); vec4 foot = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 up = modelMatrix[1].xyz, to = cameraPosition - foot.xyz; to -= normalize(up) * dot(to, normalize(up)); vec3 right = normalize(cross(up, to)) * length(up); side = dot(right, vec3(-0.8, 0.0, 0.4)); vec3 p = foot.xyz + right * (position.x * shape.x + lean * position.y * position.y) + up * position.y * shape.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */ `uniform sampler2D map; uniform float beat, much, jet, mouth, own, probe, grown; uniform vec2 shape; uniform vec3 tint; varying vec2 at; varying float side;
      void main() { if (much < 0.004 || probe > 0.5) discard; float k = at.y, x = at.x; float r = shape.x / shape.y; float t = beat;
        vec2 p = vec2(x * 0.5 * r, k); vec2 w1 = texture2D(map, p * vec2(1.5, 0.9) + vec2(own, own * 0.3 - t * 0.34)).rg - 0.5; x += (0.55 * w1.x + 0.25 * sin(k * 7.0 - t * 2.1 + own * 9.0) * 0.5) * k * mix(1.2, 0.35, jet); vec2 q = p * vec2(1.9, 0.85) + w1 * 0.30 + vec2(own * 1.7, -t * mix(0.52, 2.2, jet)); vec2 w2 = texture2D(map, q * 1.9 + 0.3).rg - 0.5; float n = texture2D(map, q + w2 * 0.2).r, fine = texture2D(map, q * 2.7 - vec2(0.0, t * 0.5)).b;
        float open = mix(mouth + (1.0 - mouth) * pow(k, 0.72) * 0.8, 0.07 + 0.62 * pow(k, 1.1), jet), edge = 1.0 - smoothstep(0.25, 1.0, abs(x) / open); float dens = mix(smoothstep(0.24, 0.86, n * 0.92 + fine * 0.10), 0.45 + 0.75 * smoothstep(0.3, 0.7, n * 0.75 + fine * 0.3), jet * (1.0 - 0.6 * k));
        float life = smoothstep(0.0, mix(0.10, 0.02, jet), k) * (1.0 - smoothstep(mix(0.35, 0.5, jet), 1.0, k)) * smoothstep(grown + 0.02, grown - 0.18, k); float a = clamp(dens * edge * edge * life * much, 0.0, 0.92); a *= smoothstep(1.0, 0.8, abs(at.x));
        float lit = clamp(0.76 + 0.24 * (-x * sign(side)) + 0.35 * (n - 0.5), 0.0, 1.15); vec3 c = tint * lit; /* where the cloud ends towards the sun it glows */ float rimE = smoothstep(0.10, 0.45, abs(x) / open) * smoothstep(1.0, 0.55, abs(x) / open) * smoothstep(-0.2, 0.7, -x * sign(side)); c += vec3(0.42, 0.24, 0.08) * rimE * ${down ? '0.0' : '1.0'}; gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb *= a; }` }))); if (down) this.mesh.rotation.z = Math.PI; this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; on.add(this.mesh);
  }
  /** `much`: how thick (0 to 1), `jet`: 1 a sharp thin breath, `grown`: how far up it has come, `t`: its own clock. */
  show(t, much, { jet = 0, grown = 1.2, lean = 0 } = {}) { this.u.beat.value = t * this.speed; this.u.much.value = much; this.u.jet.value = jet; this.u.grown.value = grown; this.u.lean.value = lean; this.mesh.visible = much > 0.004; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); users -= 1; if (!users) { clouds?.dispose(); clouds = null; } }
}
