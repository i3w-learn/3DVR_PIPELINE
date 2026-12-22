/**
 * Snow that settles.
 *
 * Snow falling on a street that stays bare is snow that never lands, the
 * same fault as rain that goes out through the floor (see rainfall.js). So
 * while this is shown, a white cover grows over the ground round the middle
 * of the land: faint at first, then whiter, its edge soft so there is no
 * line where it stops. When it is no longer shown it is gone at once, as the
 * lesson has moved on to another weather.
 *
 *   snowsettle   radius   how far the cover reaches from where it stands
 *                fills    seconds it takes to come to its whitest
 *                most     how white that is (its opacity, 0–1)
 *
 * It counts from the lesson's own clock (lesson-seconds.js), from the moment
 * it is first shown, so every headset sees the same depth of snow, Pause
 * holds it, and two steps in a row that both show it go on settling rather
 * than starting again. First used by the clothes lesson's winter
 * (tools/build/clothes.js).
 */

import { lessonSeconds } from './lesson-seconds.js';
import { showing } from './rainbow.js';

const loader = new THREE.TextureLoader();

/** A round mask: solid in the middle, fading to nothing at the rim. */
function softEdge() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(0.62, '#fff');
  grad.addColorStop(1, '#000');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

AFRAME.registerComponent('snowsettle', {
  schema: {
    radius: { type: 'number', default: 10 },
    fills: { type: 'number', default: 7 },
    most: { type: 'number', default: 0.88 },
    color: { type: 'color', default: '#f4f8fc' },
  },

  init() {
    const { radius, color } = this.data;
    const ripples = loader.load('assets/textures/sand_normal.jpg');
    ripples.wrapS = THREE.RepeatWrapping;
    ripples.wrapT = THREE.RepeatWrapping;
    ripples.repeat.set(radius / 1.6, radius / 1.6);

    this.material = new THREE.MeshStandardMaterial({
      color, roughness: 0.9, metalness: 0,
      normalMap: ripples, normalScale: new THREE.Vector2(0.35, 0.35),
      alphaMap: softEdge(), transparent: true, opacity: 0, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      envMapIntensity: 0.5,
    });
    const cover = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), this.material);
    cover.rotation.x = -Math.PI / 2;
    cover.position.y = 0.012;
    cover.receiveShadow = true;
    cover.userData.castShadow = false;
    this.el.setObject3D('mesh', cover);
    this.began = null;
  },

  tick() {
    if (!showing(this.el)) {
      this.began = null;
      this.material.opacity = 0;
      return;
    }
    const now = lessonSeconds();
    if (this.began === null || now < this.began) this.began = now;
    const k = Math.min(1, (now - this.began) / Math.max(0.1, this.data.fills));
    this.material.opacity = this.data.most * k * k * (3 - 2 * k);
  },

  remove() {
    this.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
