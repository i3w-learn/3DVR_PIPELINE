/**
 * The puddle in the lane of "Sight words" (savera.js): an uneven edge of wet earth, the ground seen through shallow water near by, sky and jumping girl mirrored
 * farther off, all of it trembling when she lands beside it. Only people are painted into the mirror, small. (paani: water.) Registers nothing.
 */
import { PUDDLE, high } from './savera-gaon.js';
import { quiet } from './savera-stuff.js';

const DICE = 'float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float two(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0, 1.0)), f.x), f.y); }';
export const MIRROR = 3;
export class Paani {
  constructor(on) {
    this.to = new THREE.WebGLRenderTarget(1024, 256, { samples: 2 }); this.cam = new THREE.OrthographicCamera(); this.cam.layers.set(MIRROR); this.V = new THREE.Vector3(); const [x, z, a, b] = PUDDLE, g = new THREE.PlaneGeometry(a * 2.9, b * 3.4, 1, 1); g.rotateX(-Math.PI / 2);
    this.u = { shot: { value: this.to.texture }, size0: { value: new THREE.Vector2(a, b) }, beat: { value: 0 }, wave: { value: new THREE.Vector4(0, 0, 0, 0) }, low: { value: new THREE.Color(0.66, 0.67, 0.64) }, top: { value: new THREE.Color(0.20, 0.35, 0.56) }, on: { value: 0 }, hang: { value: new THREE.Vector4(0, 2, 0.2, 0.5) }, wider: { value: 1 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, vertexShader: 'varying vec2 vP; varying vec3 vTo; void main() { vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); vTo = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 vP; varying vec3 vTo; uniform sampler2D shot; uniform vec2 size0; uniform float beat, on, wider; uniform vec4 hang; uniform vec4 wave; uniform vec3 low, top; ${DICE}
float high0(vec2 p) { float h = 0.0020 * two(p * 9.0 + beat * 0.5) + 0.0009 * two(p * 21.0 - beat * 0.7); float r = length((p - wave.xy) * vec2(1.0, 1.5)), q = r * 34.0 - wave.z * 13.0; return h + 0.0075 * wave.w * sin(q) * exp(-r * 2.4) * smoothstep(0.0, -3.0, q - 2.0); }
void main() { vec2 e = vP / size0; float a = atan(e.y, e.x), edge = 1.0 + 0.13 * sin(a * 2.0 + 0.8) + 0.10 * sin(a * 3.0 + 2.1) + 0.14 * (two(vP * 7.0) - 0.5) + 0.05 * (two(vP * 24.0) - 0.5), r = length(e) / edge; float wet = smoothstep(1.36, 0.98, r), water = smoothstep(1.0, 0.955, r); if (wet < 0.01) discard;
  float s = 0.006, h = high0(vP); vec2 n = vec2(high0(vP + vec2(s, 0.0)) - h, high0(vP + vec2(0.0, s)) - h) / s; vec3 d = normalize(vTo), N = normalize(vec3(-n.x, 1.0, -n.y)), R = reflect(d, N); float f = 0.10 + 0.90 * pow(1.0 - max(dot(-d, N), 0.0), 3.2), deep = smoothstep(1.0, 0.45, r);
  vec3 bed = mix(vec3(0.115, 0.078, 0.046), vec3(0.19, 0.135, 0.085), two(vP * 22.0)) * mix(0.95, 0.62, deep); vec3 sky = mix(low, top, smoothstep(0.02, 0.55, R.y)) * mix(0.62, 0.80, two(vP * 3.0 + R.xz * 2.0)); float dd = max(-vTo.z, 0.3); vec2 uv = vec2(0.5 + (vTo.x / dd - hang.x) * wider, (-vTo.y / dd - hang.z) / hang.w); uv += n * vec2(0.14, 0.5) + 0.012 * (vec2(two(vP * 13.0 + beat), two(vP * 11.0 - beat)) - 0.5); vec4 who = on > 0.5 ? texture2D(shot, uv) : vec4(0.0); sky = mix(sky, who.rgb * 0.92, who.a); vec3 c = mix(bed, sky, clamp(f * 1.2 + 0.30 * deep + 0.35 * who.a, 0.0, 0.94)); c += vec3(1.0, 0.88, 0.66) * 0.5 * smoothstep(0.985, 1.0, dot(N, normalize(vec3(-0.35, 0.92, -0.2))) + 0.02 * two(vP * 60.0)) * wave.w;
  c = mix(vec3(0.085, 0.056, 0.033), c, water); gl_FragColor = vec4(c, mix(wet * 0.62, 1.0, water));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }); this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.position.set(x, high(x, z) + 0.006, z); this.mesh.renderOrder = 1; this.mesh.visible = false; on.add(this.mesh);
  }
  /** `wave`: [across, ahead, seconds since, how strong]: where she came down. */
  show(on, clock, wave) { this.mesh.visible = on; this.u.beat.value = clock; this.u.wave.value.set(...wave); }
  /**
   * Paints who is in the mirror; `who`: the groups that are seen in it. Once a frame, before the picture itself. A child's eyes are so low that a true mirror would
   * only show what stands behind the puddle; here the water shows whoever is over it, upside down, feet first.
   */
  paint(sceneEl, who, lights, eye) {
    /* She hangs under herself, feet first, in her true proportions: the strip of the screen from the far edge of the water to the near one holds just her height. */
    this.u.on.value = who.length ? 1 : 0; if (!who.length || !this.mesh.visible) return; const { renderer, object3D: scene } = sceneEl, c = this.cam, at = this.mesh.getWorldPosition(this.V), b = PUDDLE[3], far = Math.max(0.6, eye.z - at.z), up = Math.max(0.2, eye.y - at.y), low = up / (far + b * 0.93), strip = up / Math.max(0.3, far - b * 0.93) - low, her = who[0].position, x = at.x + her.x - this.mesh.position.x, tall = 1.17;
    this.u.hang.value.set((x - eye.x) / Math.max(0.6, far - (her.z - this.mesh.position.z)), 0, low, strip); this.u.wider.value = tall / strip / (4 * tall); Object.assign(c, { left: -2 * tall, right: 2 * tall, bottom: 0, top: tall, near: 0.2, far: 6 }); c.position.set(x, at.y - 0.03 + 0.80 * her.y, at.z + 3); c.quaternion.identity(); c.updateProjectionMatrix(); c.updateMatrixWorld();
    for (const g of who) g.traverse((o) => o.layers.enable(MIRROR)); for (const l of lights) l?.layers.enable(MIRROR); const was = renderer.getRenderTarget(), xr = renderer.xr.enabled, auto = renderer.shadowMap.autoUpdate, back = scene.background, fog = scene.fog, clear = renderer.getClearAlpha(), hue = renderer.getClearColor(new THREE.Color()); renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; scene.background = null; scene.fog = null; renderer.setClearColor('#000000', 0); renderer.setRenderTarget(this.to); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(was); renderer.setClearColor(hue, clear); scene.background = back; scene.fog = fog; renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = auto;
  }
  remove() { this.to.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
