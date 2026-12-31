/**
 * The sky of "Counting back to zero" (sagartat.js), and the light on everything near. The sky is one sum of the direction one looks in (`skyAt` in
 * sagartat-stuff.js) with a few soft long clouds; `day` turns it from the deep blue before the sun to a clear morning. What metal and eyes mirror is the
 * same sky, taken once while the picture is still dark. The lamps of the stage itself are turned here, and put back when the lesson is left.
 *
 * Registers nothing.
 */
import { SKY, U, V, clouds, mix, numbers, quiet, ramp, rgb, smooth, sunAt } from './sagartat-stuff.js';

const MIDDLE = V(0.2, 0.5, -2.7);
export class Nabh {
  constructor(root) {
    this.root = root; const veil = this.veil = numbers(256, 128, (u, v) => { const c = mix(clouds(u * 7 + 20, v * 9, 3, 5), clouds((u - 1) * 7 + 20, v * 9, 3, 5), u); return [ramp(0.50, 0.80, c), c, 0, 1]; }, { repeat: true });
    this.stuff = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { day: U.day, sunTo: U.sunTo, skyBright: U.skyBright, veil: { value: veil }, beat: U.beat, disc: { value: 1 } }, vertexShader: 'varying vec3 vWay; void main() { vWay = position; vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 400.0, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vWay; uniform sampler2D veil; uniform float beat, disc; ${SKY}
        void main() { vec3 d = normalize(vWay); vec3 c = skyAt(d); float m = smoothstep(0.25, 1.0, day), az = atan(d.x, -d.z), s = max(dot(d, sunTo), 0.0), on = smoothstep(0.30, 0.50, day);
          vec2 q = vec2(az * 0.318 + beat * 0.0006, d.y * 2.1); float w = texture2D(veil, q).r * smoothstep(0.05, 0.16, d.y) * (1.0 - smoothstep(0.30, 0.55, d.y)); vec3 lit = mix(vec3(0.46, 0.25, 0.27), vec3(0.95, 0.88, 0.80), m) + vec3(0.30, 0.14, 0.02) * pow(s, 4.0) * on; c = mix(c, lit * mix(0.75, 0.95, m), w * 0.38);
          c = mix(c, vec3(1.0, 0.60, 0.20), on * disc * 0.95 * smoothstep(0.99895, 0.99925, s)); c += vec3(0.8, 0.36, 0.08) * on * disc * 0.35 * pow(s, 500.0);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.dome = quiet(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), this.stuff)); this.dome.frustumCulled = false; this.dome.renderOrder = -10; root.add(this.dome);
    this.front = new THREE.DirectionalLight('#ffffff', 0.5); this.front.position.set(-1.4, 2.4, 4.2); this.front.target.position.set(0, 0.7, -3); this.rim = new THREE.DirectionalLight('#ffffff', 0); this.rim.target.position.copy(MIDDLE); this.fire = new THREE.PointLight('#ff9a3c', 0, 9, 1.6); root.add(this.front, this.front.target, this.rim, this.rim.target, this.fire);
  }
  /** What shining things mirror: this sky over sand, taken once. */
  mirror(renderer, scene) {
    if (this.env || !renderer) return; const day = U.day.value, to = U.sunTo.value.clone(); U.day.value = 0.42; U.sunTo.value.copy(sunAt(0.55)); this.stuff.uniforms.disc.value = 0; const small = new THREE.Scene(), dome = new THREE.Mesh(this.dome.geometry, this.stuff), sand = new THREE.Mesh(new THREE.CircleGeometry(30, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#5d4c40' })), card = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5), new THREE.MeshBasicMaterial({ color: '#fff0dc' })); dome.frustumCulled = false; sand.position.y = -1; card.position.set(-5, 2.4, 3.4); card.lookAt(0, 0, 0); small.add(dome, sand, card);
    const make = new THREE.PMREMGenerator(renderer); this.env = make.fromScene(small, 0.01, 0.1, 100); make.dispose(); sand.geometry.dispose(); sand.material.dispose(); card.geometry.dispose(); card.material.dispose(); this.stuff.uniforms.disc.value = 1; U.day.value = day; U.sunTo.value.copy(to); this.scene = scene; this.before = scene.environment; scene.environment = this.env.texture;
  }
  /** `flame`: { at: [x, y, z] in the room, k }. */
  show(day, clock, flame, scene) {
    U.day.value = day; U.beat.value = clock; U.sunTo.value.copy(sunAt(day)); const m = smooth((day - 0.4) / 0.6), up = smooth((day - 0.30) / 0.25); if (this.env && scene.environment !== this.env.texture) { /* the light of the app may come later than ours: it is given back at the end */ this.before = scene.environment; scene.environment = this.env.texture; }
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (sun && fill) {
      const el = sun.el?.object3D ?? sun.parent; this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), e: scene.environmentIntensity, n: sun.shadow.normalBias, t: sun.target.position.clone(), k: ['left', 'right', 'top', 'bottom'].map((q) => sun.shadow.camera[q]) };
      if (!this.wide) { this.wide = true; const c = sun.shadow.camera; ['left', 'right', 'top', 'bottom'].forEach((q) => { c[q] = Math.sign(c[q]) * 4.6; }); c.updateProjectionMatrix(); }
      /* before the sun it is the bright half of the sky, high and soft, that throws the faint shadows; later the sun itself, never lower than a hand over the sea */ const d = V(mix(-0.55, 0.62, up), mix(1.0, 0.62, up), mix(0.45, 0.10, up)).normalize(); el.position.copy(MIDDLE).addScaledVector(d, 9); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.copy(MIDDLE); sun.target.updateMatrixWorld();
      sun.color.setRGB(1, mix(0.86, 0.88, m), mix(0.80, 0.70, m)); sun.intensity = mix(0.62, 2.1, up * mix(0.55, 1, m)); sun.shadow.normalBias = 0.02; fill.color.setRGB(mix(0.50, 0.74, m), mix(0.58, 0.85, m), mix(0.86, 1.0, m)); fill.groundColor.setRGB(mix(0.34, 0.56, m), mix(0.27, 0.46, m), mix(0.27, 0.34, m)); fill.intensity = mix(0.72, 0.85, m); scene.environmentIntensity = mix(0.75, 0.72, m);
    }
    this.front.intensity = mix(1.05, 0.75, m); this.front.color.setRGB(1, mix(0.88, 0.95, m), mix(0.76, 0.86, m)); const s = U.sunTo.value; this.rim.position.set(MIDDLE.x + s.x * 8, 2.6, MIDDLE.z + s.z * 8); this.rim.color.setRGB(1, mix(0.62, 0.86, m), mix(0.42, 0.66, m)); this.rim.intensity = mix(0.55, 1.1, up);
    const { at = [0, 0, 0], k = 0 } = flame ?? {}; this.fire.position.set(...at); this.fire.intensity = 9.5 * k * (1 + 0.05 * Math.sin(clock * 17) + 0.04 * Math.sin(clock * 29)); U.fire.value.set(...at, k);
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.shadow.normalBias = w.n; w.sun.intensity = w.s; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; w.scene.environmentIntensity = w.e; ['left', 'right', 'top', 'bottom'].forEach((q, i) => { w.sun.shadow.camera[q] = w.k[i]; }); w.sun.shadow.camera.updateProjectionMatrix(); } if (this.scene && this.scene.environment === this.env?.texture) this.scene.environment = this.before; this.env?.dispose(); this.veil.dispose(); this.dome.geometry.dispose(); this.stuff.dispose(); for (const l of [this.front, this.rim, this.fire]) { l.dispose(); l.removeFromParent(); } }
}
void rgb;
