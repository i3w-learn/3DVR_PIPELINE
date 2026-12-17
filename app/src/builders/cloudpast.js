/**
 * Clouds going past.
 *
 *   cloudpast   heaps of white cloud that come from far ahead, go by on either
 *               side of whoever is in the balloon, and are left behind
 *
 * "The clouds are going past us" is what it feels like to be carried on the
 * wind. Hung in the sky and still, clouds say the opposite: that nobody is
 * moving. So these are always on their way, slowly, all in one direction, each
 * at its own height, and the near ones go by faster than the far ones as near
 * things do.
 *
 * None goes through the basket: a cloud is kept to one side or the other, or
 * over the child's head or under their feet. That is the same rule the river
 * ride has: what fills the view must not rush at a child.
 *
 * Every puff of every cloud is one small picture turned to the eye on the
 * graphics chip, all in one batch; where each is, is a sum of the lesson's
 * clock, so every headset has the same sky and Pause stops the wind.
 */

import { lessonSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

let picture = null;
function puffPicture() {
  if (picture) return picture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const random = seeded(17);
  for (let i = 0; i < 30; i += 1) {
    const a = random() * Math.PI * 2, r = Math.sqrt(random()) * 30, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, R = 14 + random() * 16;
    const soft = ctx.createRadialGradient(x, y, 0, x, y, R);
    soft.addColorStop(0, 'rgba(255,255,255,0.5)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = soft; ctx.fillRect(x - R, y - R, R * 2, R * 2);
  }
  picture = new THREE.CanvasTexture(canvas);
  return picture;
}

AFRAME.registerComponent('cloudpast', {
  schema: {
    clouds: { type: 'int', default: 14 },
    /** Puffs in one cloud. */
    puffs: { type: 'int', default: 16 },
    /** Metres a second they go by. */
    speed: { type: 'number', default: 2.2 },
    /** How far ahead they come from and how far behind they go, in metres. */
    ahead: { type: 'number', default: 95 },
    behind: { type: 'number', default: 30 },
    /** The nearest a cloud's middle comes to the basket, and the widest the sky of them is, in metres to either side. */
    near: { type: 'number', default: 8 },
    wide: { type: 'number', default: 46 },
    low: { type: 'number', default: -13 },
    high: { type: 'number', default: 13 },
    top: { type: 'color', default: '#ffffff' },
    base: { type: 'color', default: '#c4d0de' },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const { clouds, puffs, ahead, behind, near, wide, low, high, top, base, seed } = this.data;
    const random = seeded(seed);
    const count = clouds * puffs, span = ahead + behind;
    const quad = new THREE.PlaneGeometry(1, 1);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.getAttribute('position'));
    geometry.setAttribute('uv', quad.getAttribute('uv'));
    const home = new Float32Array(count * 3), puff = new Float32Array(count * 4), shade = new Float32Array(count * 2);
    for (let c = 0; c < clouds; c += 1) {
      const side = c % 2 ? 1 : -1;
      // The first few are near, the rest fill the sky behind them.
      const out = c < 4 ? near + random() * 5 : near + 5 + random() * (wide - near - 5);
      const size = (c < 4 ? 2.6 : 4.2) + random() * 2.4 + out * 0.07;
      const x = side * (out + size * 0.5), y = low + ((c * 0.618 + random() * 0.2) % 1) * (high - low), z = ((c + random() * 0.6) / clouds) * span;
      for (let i = 0; i < puffs; i += 1) {
        const n = c * puffs + i;
        // A flat foot and a heaped top, fat in the middle.
        const along = (random() + random() - 1) * 1.15, up = random() ** 1.5 * (1 - Math.abs(along) * 0.62);
        home.set([x, y, z], n * 3);
        puff.set([along * size, up * size * 0.62, (random() - 0.5) * size * 0.8, size * (0.5 + random() * 0.45) * (1 - Math.abs(along) * 0.35)], n * 4);
        shade.set([Math.min(1, 0.25 + up * 1.15 + random() * 0.15), random() * 6.28], n * 2);
      }
    }
    geometry.setAttribute('aHome', new THREE.InstancedBufferAttribute(home, 3));
    geometry.setAttribute('aPuff', new THREE.InstancedBufferAttribute(puff, 4));
    geometry.setAttribute('aShade', new THREE.InstancedBufferAttribute(shade, 2));
    geometry.instanceCount = count;
    this.uniforms = {
      uMap: { value: puffPicture() }, uGone: { value: 0 }, uSpan: { value: span }, uAhead: { value: ahead },
      uTop: { value: new THREE.Color(top) }, uBase: { value: new THREE.Color(base) },
    };
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: /* glsl */ `
        attribute vec3 aHome; attribute vec4 aPuff; attribute vec2 aShade;
        uniform float uGone; uniform float uSpan; uniform float uAhead;
        varying vec2 vUv; varying float vLight; varying float vThere;
        void main() {
          float z = mod(aHome.z + uGone, uSpan);
          // Thin where it comes out of the haze, and thin again before it is taken back to the front.
          vThere = smoothstep(0.0, 22.0, z) * (1.0 - smoothstep(uSpan - 10.0, uSpan, z));
          vec3 at = vec3(aHome.x + aPuff.x, aHome.y + aPuff.y, z - uAhead + aPuff.z);
          vec4 eye = modelViewMatrix * vec4(at, 1.0);
          float turn = aShade.y + uGone * 0.01;
          vec2 p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * position.xy * aPuff.w * 1.5;
          eye.xy += p;
          vUv = uv; vLight = aShade.x;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; uniform vec3 uTop; uniform vec3 uBase;
        varying vec2 vUv; varying float vLight; varying float vThere;
        void main() {
          float a = texture2D(uMap, vUv).a;
          gl_FragColor = vec4(mix(uBase, uTop, vLight), a * 0.82 * vThere);
          #include <colorspace_fragment>
        }`,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    this.el.setObject3D('mesh', mesh);
  },

  tick() { this.uniforms.uGone.value = (lessonSeconds() * this.data.speed) % (this.uniforms.uSpan.value * 1000); },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
