/**
 * Water, and the glass it is drunk from, for "Things in our kitchen" (rasoighar.js). (paani: water.)
 *
 * A glass full of water is a lens: it shows the room behind it upside down, the window as a bright little picture. So each point of the glass follows its ray:
 * bent into the water, across to the far side, bent out again, and on to the place of the room it meets (the same photograph of the room the steel mirrors). Where the
 * glass is empty one looks through it: only its rim, its thick foot and its edges show. `Gilas`: the glass with its water. `Bund`: beads of water on the cool clay,
 * some of them running down. `Dhaar`: a falling stream. `Jhilmil`: the dancing light a glass of water throws. Registers nothing.
 */
import { TAU, U, clamp01, mix, picture, quiet, some } from './rasoighar-stuff.js';
import { BOX } from './rasoighar-dhatu.js';
import { SUN } from './rasoighar-dhoop.js';

const v3 = (v) => `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`;
/** Light of the room from a place of the set in a direction; the sun's own spark is added by `glint`. */
const ROOM = /* glsl */ `uniform samplerCube room; uniform float curtain; vec3 roomLight(vec3 a, vec3 d) { const vec3 lo = ${v3(BOX.low)}, hi = ${v3(BOX.high)}; a = clamp(a, lo + 0.01, hi - 0.01); vec3 f = max((hi - a) / d, (lo - a) / d); float t = min(min(f.x, f.y), f.z); return textureCube(room, a + d * t - ${v3(BOX.from)}).rgb; }
float glint(vec3 r, float sharp) { return curtain * pow(max(dot(r, ${v3(SUN)}), 0.0), sharp); }`;

export const GLASS = { low: 0.0325, high: 0.042, tall: 0.146, wall: 0.0018, foot: 0.012 };
export class Gilas {
  constructor(on) {
    const G = GLASS, g = this.group = new THREE.Group(); g.name = 'rasoighar-glass'; on.add(g); const line = [[0.0008, 0], [G.low * 0.8, 0], [G.low * 0.95, 0.0008], [G.low, 0.003], ...Array.from({ length: 5 }, (_, i) => [mix(G.low, G.high, (i + 1) / 5), mix(0.003, G.tall - 0.001, (i + 1) / 5)]), [G.high - 0.0003, G.tall], [G.high - G.wall + 0.0002, G.tall], [G.high - G.wall, G.tall - 0.0008]], pts = line.map(([r, y]) => new THREE.Vector2(r, y)), outer = new THREE.LatheGeometry(pts, 40);
    this.u = { room: U.room, curtain: U.curtain, setAt: U.setAt, setSize: U.setSize, level: { value: new THREE.Vector4(0, 1, 0, -0.02) }, back: { value: new THREE.Matrix4() }, spin: { value: new THREE.Matrix3() }, tone: { value: 1 }, beat: U.beat, stir: { value: 0 }, probe: U.probe };
    const VERT = /* glsl */ `varying vec3 vP, vN, vEye; uniform mat4 back; void main() { vP = position; vN = normal; vEye = (back * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
    const TRACE = /* glsl */ `varying vec3 vP, vN, vEye; uniform vec4 level; uniform mat3 spin; uniform vec3 setAt; uniform float setSize, tone, beat, stir, probe; uniform mat4 modelMatrix; ${ROOM}
      const float LOW = ${G.low.toFixed(4)}, HIGH = ${G.high.toFixed(4)}, TALL = ${G.tall.toFixed(4)}, FOOT = ${G.foot.toFixed(4)};
      float under(vec3 p) { return dot(level.xyz, p) + level.w; } float wideAt(float y) { return mix(LOW, HIGH, clamp(y / TALL, 0.0, 1.0)); }
      vec3 setOf(vec3 p) { return ((modelMatrix * vec4(p, 1.0)).xyz - setAt) / setSize; } vec3 look(vec3 p, vec3 d) { return roomLight(setOf(p), normalize(spin * d)); }
      /* From p into the water with direction d: where it leaves, and what is seen there. */
      vec3 through(vec3 p, vec3 d) { vec3 tint = vec3(1.0); for (int i = 0; i < 3; i += 1) { float r = wideAt(p.y) - 0.0004, a = dot(d.xz, d.xz), b = dot(p.xz, d.xz), c = dot(p.xz, p.xz) - r * r, t = a > 1e-6 ? (-b + sqrt(max(b * b - a * c, 0.0))) / a : 1.0, s = dot(level.xyz, d), top = s < -1e-4 ? under(p) / -s : 9.0, foot = d.y < -1e-4 ? (p.y - 0.002) / -d.y : 9.0; vec3 n; if (top < t && top < foot) { t = top; n = level.xyz; } else if (foot < t) { t = foot; n = vec3(0.0, 1.0, 0.0); } else { vec2 q = p.xz + d.xz * t; n = -vec3(q.x, 0.0, q.y) / max(length(q), 1e-5); } p += d * t; tint *= exp(-t * vec3(2.6, 1.0, 0.9)); vec3 o = refract(d, n, 1.333); if (dot(o, o) > 0.1) { float f = 1.0 - abs(dot(d, n)); return look(p, o) * tint * (1.0 - 0.7 * f * f * f * f); } d = reflect(d, n); p += d * 0.0006; } return look(p, d) * tint * 0.8; }`;
    const WALL = /* glsl */ `void main() { if (probe > 0.5) discard; vec3 V = normalize(vP - vEye), N = normalize(vN); if (dot(V, N) > 0.0) N = -N; float c = max(dot(-V, N), 0.0), fres = 0.035 + 0.965 * pow(1.0 - c, 5.0); vec3 R = reflect(V, N), mirror = look(vP, R); vec3 col; float a; float d = under(vP), wet = smoothstep(-0.0002, 0.0002, d);
        vec3 flat0 = normalize(vec3(N.x, 0.0, N.z)), W = spin * flat0; float beam = pow(max(dot(W, normalize(vec3(-0.50, 0.0, 0.86))), 0.0), 420.0) + 0.45 * pow(max(dot(W, normalize(vec3(-0.70, 0.0, 0.71))), 0.0), 1400.0), long0 = smoothstep(0.012, 0.03, vP.y) * smoothstep(TALL - 0.003, TALL - 0.02, vP.y); vec3 day = roomLight(setOf(vP), normalize(vec3(-0.9, 0.25, 0.2)));
        if (vP.y < FOOT) { vec3 o = refract(V, N, 0.66); vec3 q = vec3(vP.x * -0.5, 0.0, vP.z * -0.5); col = mix(look(q, o), vec3(0.72, 0.84, 0.84), 0.45); float lip = smoothstep(FOOT - 0.0028, FOOT - 0.0006, vP.y); a = mix(0.42 + 0.4 * pow(1.0 - c, 1.5), 0.7, lip); col *= 1.0 + 0.35 * lip; }
        else { vec3 o = refract(V, N, 0.75), seen = through(vP, o); vec3 clear = mix(vec3(0.70, 0.86, 0.90), day, 0.25); float side = pow(1.0 - c, 1.6); col = mix(vec3(0.90, 0.97, 0.95), mix(clear, seen, 0.35 + 0.6 * side), wet); a = mix(0.05 + 0.5 * pow(1.0 - c, 2.2), mix(0.20, 0.92, side), wet); float line = exp(-pow(d / 0.0010, 2.0)); col = mix(col, vec3(0.93, 1.0, 1.0) * (0.55 + 0.5 * curtain), 0.7 * line); a = max(a, 0.75 * line); }
        float s = glint(normalize(spin * R), 900.0) * 14.0 + glint(normalize(spin * R), 60.0) * 0.35 + beam * long0 * (0.22 + 0.55 * curtain); float edge = pow(1.0 - c, 3.0); col = mix(col, mirror * 0.9 + 0.05, clamp(fres + 0.25 * edge * (1.0 - wet), 0.0, 1.0)) + s * vec3(1.0, 0.94, 0.84); a = clamp(a + fres + s, 0.0, 1.0); if (vP.y > TALL - 0.0016) { col = mix(col, mirror * 1.3 + 0.12, 0.7); a = max(a, 0.6); }
        gl_FragColor = vec4(col * tone, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, TOPS = /* glsl */ `void main() { if (probe > 0.5) discard; vec3 V = normalize(vP - vEye); vec3 N = -level.xyz; vec2 q = vP.xz * 260.0; N = normalize(N + vec3(sin(q.x + beat * 7.0) + sin(q.y * 1.3 - beat * 6.0), 0.0, cos(q.y - beat * 8.0) + sin(q.x * 0.8 + beat * 5.0)) * 0.05 * stir); float below = dot(V, N) > 0.0 ? 1.0 : 0.0; if (below > 0.5) discard; float c = max(dot(-V, N), 0.0), fres = 0.03 + 0.97 * pow(1.0 - c, 5.0); vec3 R = reflect(V, N); float rim = smoothstep(0.86, 1.0, length(vP.xz) / wideAt(vP.y)); vec3 seen = through(vP - N * 0.0004, refract(V, N, 0.75)); vec3 col = mix(mix(seen, vec3(0.70, 0.86, 0.90), 0.45), look(vP, R), fres) + rim * 0.22 * look(vP, vec3(0.0, 1.0, 0.0)) + glint(normalize(spin * R), 500.0) * 9.0 * vec3(1.0, 0.9, 0.72); gl_FragColor = vec4(col * tone, 0.62 + 0.3 * fres);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`;
    const stuff = (frag, side) => new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: TRACE + frag, transparent: true, depthWrite: false, side });
    // First the far side of the glass, then the water's face, then the near side.
    this.far = quiet(new THREE.Mesh(outer, stuff(WALL.replace('a = clamp(a + fres + s, 0.0, 1.0);', 'a = clamp(a + fres + s, 0.0, 1.0) * (1.0 - wet);'), THREE.BackSide))); this.near = quiet(new THREE.Mesh(outer, stuff(WALL, THREE.FrontSide))); const top = new THREE.CircleGeometry(1, 40); top.rotateX(-Math.PI / 2); this.top = quiet(new THREE.Mesh(top, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: /* glsl */ `varying vec3 vP, vN, vEye; uniform mat4 back; uniform vec4 level; void main() { vec2 q = position.xz; vec3 up = -level.xyz; float y0 = level.w / max(up.y, 0.2), r = mix(${G.low.toFixed(4)}, ${G.high.toFixed(4)}, clamp(y0 / ${G.tall.toFixed(4)}, 0.0, 1.0)) - 0.0012; vec3 p = vec3(q.x * r, 0.0, q.y * r); p.y = (level.w - up.x * p.x - up.z * p.z) / max(up.y, 0.2); vP = p; vN = up; vEye = (back * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`, fragmentShader: TRACE + TOPS })));
    this.far.renderOrder = 9; this.top.renderOrder = 10; this.near.renderOrder = 11; for (const m of [this.far, this.top, this.near]) { m.frustumCulled = false; g.add(m); } this.full = 0; this.tilt = new THREE.Vector3(0, 1, 0);
    this.turned = new THREE.Matrix3(); this.whole = new THREE.Matrix4();
  }
  /** `full`: 0 empty, 1 full; `stir`: small waves on it. Call after the glass has been moved. */
  show(full, stir = 0) { this.full = clamp01(full); this.u.stir.value = stir; const g = this.group, u = this.u; g.updateWorldMatrix(true, false); u.back.value.copy(g.matrixWorld).invert(); u.spin.value.setFromMatrix4(this.whole.extractRotation(g.matrixWorld));
    // Water stays level however the glass is held. `level`: above 0 is under water.
    const n = this.tilt.set(0, 1, 0).applyMatrix3(this.turned.copy(u.spin.value).transpose()), y = mix(GLASS.foot - 0.001, GLASS.tall - 0.008, this.full); u.level.value.set(-n.x, -n.y, -n.z, this.full > 0.001 ? n.y * y : -1); this.top.visible = full > 0.004; }
  remove() { this.far.geometry.dispose(); this.top.geometry.dispose(); for (const m of [this.far, this.near, this.top]) m.material.dispose(); }
}
void TAU; void picture; void some;

const BEADVERT = /* glsl */ `varying vec3 vN, vAt, vUp; varying float vSeed; uniform vec3 setAt; uniform float setSize; attribute float seed; void main() { mat4 whole = modelMatrix * instanceMatrix; vec4 w = whole * vec4(position, 1.0); vN = normalize(mat3(whole) * normal); vUp = normalize(mat3(whole) * vec3(0.0, 1.0, 0.0)); vAt = (w.xyz - setAt) / setSize; vSeed = seed; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** Drops as small lenses: dark above, bright below, with a spark of the window. */
const beadStuff = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { room: U.room, curtain: U.curtain, setAt: U.setAt, setSize: U.setSize, much: { value: 1 }, probe: U.probe, under: { value: new THREE.Color('#94553c') } }, vertexShader: BEADVERT, fragmentShader: /* glsl */ `varying vec3 vN, vAt, vUp; varying float vSeed; uniform float much, probe, setSize; uniform vec3 setAt, under; ${ROOM}
  void main() { if (probe > 0.5) discard; vec3 N = normalize(vN), V = normalize(vAt - (cameraPosition - setAt) / setSize); float c = max(dot(-V, N), 0.0); vec3 S0 = normalize(vec3(-0.55, 0.62, 0.55)); float low = smoothstep(0.35, -0.65, N.y - 0.25 * dot(-V, vec3(0.0, 1.0, 0.0))), rimd = smoothstep(0.75, 0.25, c);
    // Dark where it turns away above, bright where the light gathers below, one spark of the window.
    float dark = 0.50 * rimd * (1.0 - low), light0 = 0.75 * low * smoothstep(0.02, 0.5, c); vec3 H = normalize(S0 - V); float spark = smoothstep(0.955, 0.985, dot(N, H)) + 0.5 * glint(reflect(V, N), 120.0); vec3 col = (under * 0.30 * dark + (under * 2.1 + 0.16) * light0 + vec3(1.0, 0.97, 0.9) * (0.55 + 0.6 * curtain) * spark); float a = clamp(dark + light0 + spark, 0.0, 1.0); gl_FragColor = vec4(col / max(a, 0.001), a * much);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
/** Beads of water on a belly of clay: `belly(y)` its radius at a height. Some run. */
export class Bund {
  constructor(on, belly, { many = 84, runs = 5, from = 0.03, to = 0.24, front = 0 } = {}) {
    const g = new THREE.SphereGeometry(1, 8, 3, 0, TAU, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: many + runs }, (_, i) => some(i, 4)), 1)); this.belly = belly; this.many = many; this.runs = runs; this.stuff = beadStuff(); this.mesh = quiet(new THREE.InstancedMesh(g, this.stuff, many + runs)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; on.add(this.mesh); this.on = [];
    for (let i = 0; i < many; i += 1) { const r = some(i, 1), size = 0.0016 + 0.0042 * some(i, 2) ** 2.6; this.on.push({ a: front + (r - 0.5) * 3.4, y: mix(from, to, some(i, 3) ** 0.9), size, when: some(i, 5) }); } this.on.sort((a, b) => a.when - b.when); this.track = Array.from({ length: runs }, (_, i) => ({ a: front + [-0.5, 0.28, 0.72, -0.12, 0.05][i % 5], y: [0.205, 0.19, 0.17, 0.215, 0.2][i % 5], size: 0.0036 })); this.o = new THREE.Object3D();
  }
  /** `much`: how many beads have come out (0 to 1); `run(i)`: how far drop i has run (0 to 1, below 0: not there). */
  /** `few`: only the big ones (with a headset on, when nobody speaks of the matka). */
  show(much, run = () => -1, few = false) {
    const o = this.o, put = (i, a, y, w, h, deep) => { const r = this.belly(y), e = 0.004, lean = Math.atan2(this.belly(y + e) - this.belly(y - e), 2 * e); o.position.set(Math.sin(a) * (r + 0.0002), y, Math.cos(a) * (r + 0.0002)); o.rotation.set(0, a, 0, 'YXZ'); o.rotateX(lean * -1); o.scale.set(w, h, deep); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); };
    const out = this.on.filter((b) => b.when < (few ? Math.min(much, 0.25) : much) * 1.25).length; this.mesh.count = this.runs + out; this.on.slice(0, out).forEach((b, i) => { const k = clamp01((much * 1.25 - b.when) / 0.25), s = b.size * k; put(this.runs + i, b.a, b.y, Math.max(1e-6, s), Math.max(1e-6, s * (1.12 + 0.25 * b.when)), Math.max(1e-6, s * 0.62)); });
    this.track.forEach((b, i) => { const k = run(i), there = k >= 0 && k < 1 ? Math.min(1, k * 12, (1 - k) * 8) : 0, s = Math.max(1e-6, b.size * there), y = b.y - 0.165 * Math.max(0, k) ** 1.15; put(i, b.a + 0.012 * Math.sin(k * 9 + i), y, s * 0.86, s * (1.2 + 1.3 * Math.sin(Math.PI * clamp01(k))), s * 0.62); }); this.mesh.instanceMatrix.needsUpdate = true; this.mesh.visible = much > 0.001;
  }
  remove() { this.mesh.geometry.dispose(); this.stuff.dispose(); this.mesh.dispose(); }
}

/** A stream of water from one place to another: it starts broad, draws thin, wobbles. */
export class Dhaar {
  constructor(on) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 14, 24, true); g.translate(0, 0.5, 0); this.u = { room: U.room, curtain: U.curtain, setAt: U.setAt, setSize: U.setSize, from: { value: new THREE.Vector3() }, to: { value: new THREE.Vector3() }, wide: { value: 0.004 }, span: { value: new THREE.Vector2(0, 1) }, beat: U.beat, throwOut: { value: new THREE.Vector3() }, probe: U.probe }; this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: /* glsl */ `uniform vec3 from, to, throwOut, setAt; uniform vec2 span; uniform float wide, beat, setSize; varying vec3 vN, vAt; varying float vK;
      vec3 way(float k) { return vec3(mix(from.x, to.x, k), mix(from.y, to.y, k * k * 0.75 + 0.25 * k), mix(from.z, to.z, k)); }
      void main() { float k = mix(span.x, span.y, position.y); vK = k; float r = wide * mix(1.0, 0.55, sqrt(max(k, 0.0001))) * (1.0 + 0.14 * sin(k * 26.0 - beat * 24.0) + 0.08 * sin(k * 57.0 - beat * 37.0)); r *= smoothstep(0.0, 0.03, k - span.x + 0.004) ; vec3 p = way(k) + vec3(position.x * r, 0.0, position.z * r); vN = normalize(vec3(position.x, 0.12 * cos(k * 26.0 - beat * 24.0), position.z)); vec4 w = modelMatrix * vec4(p, 1.0); vAt = (w.xyz - setAt) / setSize; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `varying vec3 vN, vAt; varying float vK; uniform vec3 setAt; uniform float setSize, probe; ${ROOM} void main() { if (probe > 0.5) discard; vec3 N = normalize(vN), V = normalize(vAt - (cameraPosition - setAt) / setSize); float c = abs(dot(V, N)), fres = 0.05 + 0.95 * pow(1.0 - c, 4.0); vec3 o = refract(V, N, 0.72), b = vec3(-o.x * 1.4, o.y, o.z); vec3 col = mix(roomLight(vAt, normalize(b)) * vec3(0.94, 1.0, 1.0), roomLight(vAt, reflect(V, N)) * 1.2, fres) + glint(reflect(V, N), 160.0) * 4.0 + 0.05; gl_FragColor = vec4(col, 0.9);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }))); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; on.add(this.mesh);
  }
  /** From where to where (places of its parent), how broad; `head`, `tail`: which part of the way is there (0 to 1). */
  show(from, to, wide, head = 1, tail = 0) { this.mesh.visible = wide > 0.0002 && head > tail; this.u.from.value.copy(from); this.u.to.value.copy(to); this.u.wide.value = wide; this.u.span.value.set(tail, head); }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** The light a glass of water throws on stone or wall: bright soft threads that swim. */
export class Jhilmil {
  constructor(on, wide = 0.3, tall = 0.2) { this.u = { beat: U.beat, much: { value: 0 }, stir: { value: 1 }, probe: U.probe }; this.mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u, vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: /* glsl */ `varying vec2 at; uniform float beat, much, stir, probe;
    float web(vec2 p, float t) { vec2 i = p; float c = 0.0; for (int n = 0; n < 4; n += 1) { float q = t * (1.0 - 0.28 * float(n + 1)); i = p + vec2(cos(q - i.x) + sin(q + i.y), sin(q - i.y) + cos(q + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + q) / 0.011), p.y / (cos(i.y + q) / 0.011))); } c /= 4.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.0); }
    void main() { if (probe > 0.5 || much < 0.004) discard; float r = length(at * vec2(1.0, 1.05)); float w = web(at * 2.6 + 11.0, beat * (0.55 + 0.6 * stir)); float a = much * smoothstep(1.0, 0.25, r) * (0.20 + 1.1 * clamp(w, 0.0, 1.4)); gl_FragColor = vec4(vec3(1.0, 0.88, 0.62) * a * 0.55, 1.0);
      #include <colorspace_fragment>
    }` }))); this.mesh.renderOrder = 4; on.add(this.mesh); }
  show(much, stir = 1) { this.u.much.value = much; this.u.stir.value = stir; this.mesh.visible = much > 0.004; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
