/**
 * The sky of "This and that" (kinara.js) and the light on all that is near. (aasman: sky.) The sky is one sum of the direction one looks in (`SKY` in kinara-dher.js) with a few soft long
 * clouds and the sun; what eyes, wet stones and brass mirror is the same sky over sand, taken once in the dark. The lamps of the stage are turned here and put back when the lesson is left.
 * Registers nothing.
 */
import { S, SKY, V, clouds, mix, numbers, quiet, smooth } from './kinara-dher.js';

export class Aasman {
  constructor(root) {
    this.root = root; const veil = this.veil = numbers(256, 128, (u, v) => { const f = (a) => clouds(a * 6 + 20, v * 11, 3, 5), c = mix(f(u), f(u - 1), u); return [smooth((c - 0.50) / 0.26), c, 0, 1]; }, { repeat: true });
    this.stuff = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { sunTo: S.sunTo, beat: S.beat, veil: { value: veil }, disc: { value: 1 } }, vertexShader: 'varying vec3 vWay; void main() { vWay = position; vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 300.0, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vWay; uniform sampler2D veil; uniform float beat, disc; ${SKY}
        void main() { vec3 d = normalize(vWay); vec3 c = skyAt(d); float az = atan(d.x, -d.z), s = max(dot(d, sunTo), 0.0); vec2 q = vec2(az * 0.3183 + beat * 0.0008, d.y * 2.3); float w = texture2D(veil, q).r * smoothstep(0.045, 0.15, d.y) * (1.0 - smoothstep(0.42, 0.75, d.y)), under = texture2D(veil, q + vec2(0.006, 0.020)).r;
          vec3 lit = mix(vec3(0.52, 0.46, 0.56), vec3(0.95, 0.78, 0.62), clamp(0.35 + 0.9 * (w - under) + 0.5 * pow(s, 3.0), 0.0, 1.0)); c = mix(c, lit, w * 0.62); c += vec3(0.55, 0.34, 0.10) * disc * pow(s, 420.0); c = mix(c, vec3(2.4, 1.55, 0.62), disc * smoothstep(0.99915, 0.99962, s)); gl_FragColor = vec4(min(c, vec3(2.4, 1.55, 0.96)), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.dome = quiet(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), this.stuff)); this.dome.frustumCulled = false; this.dome.renderOrder = -10; root.add(this.dome);
    /* the warm light that comes back from the dunes and the bright sky behind the child: it lies on every face that looks at us */ this.front = new THREE.DirectionalLight('#ffc98c', 2.05); this.front.position.set(3.4, 1.5, 0.9); this.front.castShadow = false; root.add(this.front, this.front.target); this.front.target.position.set(-0.4, 0.5, -3.9);
  }
  mirror(renderer, scene) {
    if (this.env || !renderer) return; this.stuff.uniforms.disc.value = 0; const small = new THREE.Scene(), dome = new THREE.Mesh(this.dome.geometry, this.stuff), sand = new THREE.Mesh(new THREE.CircleGeometry(30, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8a7355' })); dome.frustumCulled = false; sand.position.y = -1; small.add(dome, sand);
    const make = new THREE.PMREMGenerator(renderer); this.env = make.fromScene(small, 0.01, 0.1, 100); make.dispose(); sand.geometry.dispose(); sand.material.dispose(); this.stuff.uniforms.disc.value = 1; this.scene = scene;
  }
  /** `at`: the middle of what throws shadows, in the room; `r`: how wide that room is. */
  show(at, r, scene) {
    if (this.env && scene.environment !== this.env.texture) { this.before = scene.environment; scene.environment = this.env.texture; }
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun?.shadow || !fill) return; const el = sun.el?.object3D ?? sun.parent, c = sun.shadow.camera, C = V(...at);
    this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), e: scene.environmentIntensity, n: sun.shadow.normalBias, b: sun.shadow.bias, t: sun.target.position.clone(), k: ['left', 'right', 'top', 'bottom', 'near', 'far'].map((q) => c[q]) };
    el.position.copy(C).addScaledVector(S.sunTo.value, 14); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.copy(C); sun.target.updateMatrixWorld(); sun.color.setRGB(1, 0.70, 0.38); sun.intensity = 4.2; sun.shadow.normalBias = 0.012; sun.shadow.bias = -0.0006; fill.color.setRGB(0.94, 0.88, 0.88); fill.groundColor.setRGB(0.95, 0.68, 0.44); fill.intensity = 0.95; scene.environmentIntensity = 0.60;
    if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 28; c.updateProjectionMatrix(); }
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.shadow.normalBias = w.n; w.sun.shadow.bias = w.b; w.sun.intensity = w.s; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; w.scene.environmentIntensity = w.e; ['left', 'right', 'top', 'bottom', 'near', 'far'].forEach((q, i) => { w.sun.shadow.camera[q] = w.k[i]; }); w.sun.shadow.camera.updateProjectionMatrix(); } if (this.scene && this.scene.environment === this.env?.texture) this.scene.environment = this.before; this.env?.dispose(); this.veil.dispose(); this.dome.geometry.dispose(); this.stuff.dispose(); this.front.dispose(); this.front.removeFromParent(); }
}
