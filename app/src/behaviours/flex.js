/**
 * Movement for a living thing whose model came with no bones.
 *
 * The owl, the octopus, the sparrow and the starfish are scans: one solid
 * skin, nothing inside to move. But the one thing everybody knows about an owl
 * is that it sits still and turns only its head, and an octopus with stiff arms
 * is a toy. So the skin itself is bent, on the graphics chip, where it costs
 * nothing: every corner of the model is moved by a small sum.
 *
 * Schema:
 *   kind   head   everything above a height is turned about the neck, and the
 *                 neck twists between: an owl looking round
 *          arms   everything far from the middle waves, more towards the tips,
 *                 each arm a little after the next: an octopus, a starfish
 *          curl   the same for a star that stands up facing the child: its arms
 *                 bend slowly towards and away
 *          shake  the body shivers from side to side, as a bird shakes off water
 *          hood   a cobra: everything above a height comes up and its neck
 *                 spreads, or it sinks down again and folds it; it sways
 *   from, to   head: the height where the neck begins to turn and where it has
 *              turned fully; arms: how far from the middle the waving begins
 *              and where it is full. Metres, at the model's own stored size.
 *   at         head: the neck, as "x z" at the model's own size; curl: the
 *              middle of the star, as "x y"
 *   amount     head and shake: degrees; arms: metres at the tips
 *   period     seconds for one wave or one shiver
 *   looks      head: where it looks, as "second degrees, second degrees, …" of
 *              the step: it holds each look and turns quickly to the next,
 *              which is how an owl does it. hood: how far it is up, as "second
 *              share, …": 0 is down with its neck folded, 1 is up and spread
 *   during     shake: "from to" seconds of the step it shakes in; after the
 *              last second of `every` it does it again
 *   every      seconds after which looks and shakes begin again (0: they do not)
 *
 *   tint       how much of its own red, green and blue the skin is drawn with, for
 *              a scan made in poor light (1 1 1: as it is)
 *
 * It runs on the lesson's clock, so it stops when the teacher pauses.
 */

import { stepSeconds } from '../builders/lesson-seconds.js';

const KINDS = { head: 1, arms: 2, shake: 3, curl: 4, hood: 5 };
const smooth = (k) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); };

const HEADER = /* glsl */ `
  uniform mat4 uTo;
  uniform mat4 uBack;
  uniform vec4 uBend;    // from, to, amount, time
  uniform vec3 uNeck;    // x, z, the angle now
  #define TURN(a, v) mat2(cos(a), -sin(a), sin(a), cos(a)) * v

  vec3 flexed(vec3 raw) {
    vec3 p = (uTo * vec4(raw, 1.0)).xyz;
    #if FLEX == 1
      float share = smoothstep(uBend.x, uBend.y, p.y);
      p.xz = uNeck.xy + TURN(uNeck.z * share, (p.xz - uNeck.xy));
    #elif FLEX == 2
      float out2 = length(p.xz);
      float share = smoothstep(uBend.x, uBend.y, out2);
      float angle = atan(p.z, p.x);
      float wave = uBend.w - out2 / max(uBend.y, 0.0001) * 3.4 + sin(angle * 3.0) * 2.1;
      p.y += sin(wave) * uBend.z * share;
      vec2 side = out2 > 0.0001 ? vec2(-p.z, p.x) / out2 : vec2(0.0);
      p.xz += side * cos(wave * 0.8 + angle * 2.0) * uBend.z * 0.8 * share;
    #elif FLEX == 4
      vec2 arm = p.xy - uNeck.xy;
      float share = smoothstep(uBend.x, uBend.y, length(arm));
      p.z += sin(uBend.w + atan(arm.y, arm.x) * 2.0) * uBend.z * share;
    #elif FLEX == 5
      float above = max(p.y - uBend.x, 0.0);
      float part = smoothstep(uBend.x, uBend.y, p.y);
      float neck = smoothstep(uBend.x + 0.04, uBend.x + 0.14, p.y);
      p.x = uNeck.x + (p.x - uNeck.x) * mix(1.0, mix(0.42, 1.14, uNeck.z), neck);
      p.y -= above * 0.46 * (1.0 - uNeck.z);
      p.z += 0.09 * part * (1.0 - uNeck.z);
      p.x += sin(uBend.w) * uBend.z * part * part * (0.35 + 0.65 * uNeck.z);
    #else
      float high = p.y;
      p.xy = vec2(0.0, uBend.x) + TURN(-uNeck.z * smoothstep(0.0, max(uBend.y, 0.0001), high), (p.xy - vec2(0.0, uBend.x)));
    #endif
    return (uBack * vec4(p, 1.0)).xyz;
  }

  // A head that has turned is lit from where it now faces. (The slow waves of
  // an arm are too slight to need it.)
  vec3 flexedNormal(vec3 n, vec3 raw) {
    #if FLEX == 1
      float share = smoothstep(uBend.x, uBend.y, (uTo * vec4(raw, 1.0)).y);
      vec3 way = mat3(uTo) * n;
      way.xz = TURN(uNeck.z * share, way.xz);
      return normalize(mat3(uBack) * way);
    #else
      return n;
    #endif
  }`;

AFRAME.registerComponent('flex', {
  schema: {
    kind: { type: 'string', default: 'head', oneOf: Object.keys(KINDS) },
    from: { type: 'number', default: 0 },
    to: { type: 'number', default: 1 },
    at: { type: 'vec2', default: { x: 0, y: 0 } },
    amount: { type: 'number', default: 20 },
    period: { type: 'number', default: 3 },
    looks: { type: 'string', default: '' },
    during: { type: 'string', default: '' },
    every: { type: 'number', default: 0 },
    tint: { type: 'vec3', default: { x: 1, y: 1, z: 1 } },
  },

  init() {
    this.skins = [];
    this.looks = this.data.looks.split(',').map((pair) => pair.trim().split(/\s+/).map(Number)).filter((pair) => pair.length === 2);
    this.shakes = this.data.during.trim().split(/\s+/).map(Number);
    this.bind = this.bind.bind(this);
    this.el.addEventListener('model-loaded', this.bind);
    if (this.el.getObject3D('mesh')) this.bind();
  },

  bind() {
    const model = this.el.getObject3D('mesh');
    if (!model || this.skins.length) return;
    this.el.object3D.updateMatrixWorld(true);
    const world = new THREE.Matrix4().copy(this.el.object3D.matrixWorld).invert();
    model.traverse((mesh) => {
      if (!mesh.isMesh) return;
      // From the mesh's own corners to the model as it stands at its stored size, and back.
      const to = new THREE.Matrix4().multiplyMatrices(world, mesh.matrixWorld);
      const uniforms = {
        uTo: { value: to }, uBack: { value: to.clone().invert() },
        uBend: { value: new THREE.Vector4(this.data.from, this.data.to, this.data.amount, 0) },
        uNeck: { value: new THREE.Vector3(this.data.at.x, this.data.at.y, 0) },
      };
      const bend = (material) => {
        material.defines = { ...(material.defines ?? {}), FLEX: KINDS[this.data.kind] };
        material.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, uniforms);
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\n${HEADER}`)
            .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = flexedNormal(objectNormal, position);')
            .replace('#include <begin_vertex>', 'vec3 transformed = flexed(position);');
        };
        material.customProgramCacheKey = () => `flex-${this.data.kind}`;
        material.needsUpdate = true;
        return material;
      };
      mesh.material = bend(mesh.material.clone());
      const { x, y, z } = this.data.tint;
      mesh.material.color?.multiply(new THREE.Color().setRGB(x, y, z, THREE.LinearSRGBColorSpace));
      // Its shadow bends with it.
      mesh.customDepthMaterial = bend(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
      mesh.frustumCulled = false;
      this.skins.push(uniforms);
    });
  },

  /** Degrees the head is turned at second `t`: held at each look, and quickly on to the next. */
  looking(t) {
    const { looks } = this;
    if (!looks.length) return this.data.amount * Math.sin((t * Math.PI * 2) / this.data.period);
    // An owl's head is quick. A cobra comes up slowly.
    const TURNING = this.data.kind === 'hood' ? 1.5 : 0.45;
    let i = 0;
    while (i + 1 < looks.length && looks[i + 1][0] <= t) i += 1;
    const before = looks[i - 1] ?? looks[i];
    return before[1] + (looks[i][1] - before[1]) * smooth((t - looks[i][0]) / TURNING);
  },

  tick() {
    if (!this.skins.length || !this.el.object3D.visible) return;
    const { kind, amount, period, every } = this.data;
    const step = stepSeconds();
    const t = every > 0 ? step % every : step;
    let turned = 0;
    if (kind === 'head') turned = THREE.MathUtils.degToRad(this.looking(t));
    if (kind === 'hood') turned = this.looking(t);
    if (kind === 'shake') {
      const [from, to] = this.shakes;
      const there = smooth(Math.min((t - from) / 0.15, (to - t) / 0.25));
      turned = THREE.MathUtils.degToRad(amount) * there * Math.sin((t * Math.PI * 2) / period);
    }
    for (const skin of this.skins) {
      skin.uBend.value.w = (step * Math.PI * 2) / period;
      skin.uNeck.value.z = turned;
    }
  },

  remove() {
    this.el.removeEventListener('model-loaded', this.bind);
  },
});
