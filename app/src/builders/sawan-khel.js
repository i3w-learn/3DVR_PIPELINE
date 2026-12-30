/**
 * The game of "Rain Rain Go Away": "Collect the colours of the rainbow".
 *
 * After each line one of the two asks one small thing, and three round cards
 * rise with a picture and a word, so a child who cannot read can play. The right
 * one draws one more colour of a rainbow over the hills: four lines, red, then
 * orange and yellow, green, blue. When the sun comes out it stands whole. After
 * that the child plays freely: a puddle that is touched splashes (steps 6 and
 * 7), and the small far cloud waves back with a last little shower (step 8).
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card
 * is chosen, the bubble, sparkles, bells). Nobody has to play: the right card
 * lights by itself. The pictures are photographs of the lesson's own things and
 * of real models, taken once in the light of the card (`portraits`), as in the
 * game of the star. Every sentence comes from GAME in tools/build/rhymerainrain.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, picture, softBox, softDot, sprites, turned } from './finish-kit.js';
import { moonBall } from './chhatraat-sky.js';
import { ball } from './sawan-place.js';
import { Umbrella } from './sawan-props.js';
import { crown } from './sawan-rain.js';
import { place } from './terrain.js';
import { G, POOLS, clamp01, mix, smooth, some } from './sawan-stuff.js';

const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };

const CARD = { side: 0.6, x: 0.49, y: 0.84, z: -1.42, r: 0.17, lean: -0.2 }, RISE = 0.7, BY_ITSELF = 4.5, INK = '#22304f', CELL = 384;
/** The pictures, in the order of `names` in the tool. */
const PICTURES = ['rain', 'mango', 'shoes', 'umbrella', 'ball', 'spoon', 'play', 'pillow', 'bucket', 'sun', 'moon', 'cake'];
const MODELS = { mango: 'realmango', shoes: 'realshoes', spoon: 'realspoon', bucket: 'realbucket' };
/** The puddles a child can touch, and how wide they are to a ray. */
const TOUCH = [0, 1, 5, 3], A = new THREE.Vector3();

export class RainKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } });
    this.sheet = new THREE.WebGLRenderTarget(CELL * 3, CELL * 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.LinearSRGBColorSpace }); this.sheet.texture.anisotropy = 4;
    this.faceOn = new THREE.MeshBasicMaterial({ map: this.sheet.texture, fog: false, toneMapped: false }); this.touches = []; this.models = {}; this.waits = Object.keys(MODELS).length;
    const loader = new THREE.GLTFLoader(), draco = el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    for (const [key, id] of Object.entries(MODELS)) loader.load(`assets/models/${id}.glb`, ({ scene }) => { this.models[key] = scene; this.waits -= 1; }, undefined, (e) => { this.waits -= 1; console.error('[sawan-khel] could not load', id, e); });
    this.poolHits = TOUCH.map((p) => this.target(() => this.wets && this.last > this.from, new Set(), () => this.touch(p), POOLS[p][2] * 1.7, 0.42, ['puddle', p])); this.cloudHit = this.target(() => this.waves && this.last > this.from && this.last < this.long - 0.4 && this.last - (this.touches.at(-1)?.at ?? -9) > 1.6, new Set(), () => this.touch('cloud'), 2.6, 1.7, ['cloud', '1']);
  }

  /* ---- the photographs ---- */

  /** Twelve pictures on one sheet, taken once when all that is in them has come. */
  portraits(scene, renderer) {
    if (this.done || this.waits > 0 || !scene.environment) return; const S = this.studio ??= this.things(); if (S.photos.some((m) => !m.image?.width)) return; this.done = true;
    const room = new THREE.Scene(), raw = new THREE.WebGLRenderTarget(CELL * 3, CELL * 4, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.LinearSRGBColorSpace }), cam = new THREE.PerspectiveCamera(16, 1, 0.1, 30), key = new THREE.DirectionalLight('#fff0dc', 2.7), fill = new THREE.HemisphereLight('#dbe6ff', '#c7a07c', 1.1), rim = new THREE.DirectionalLight('#ffe2b4', 1.4);
    key.position.set(-2.4, 3, 4); rim.position.set(3, 2, -2); room.add(key, fill, rim); room.environment = scene.environment; room.environmentIntensity = 0.45; cam.position.set(0, 0, 4); cam.updateMatrixWorld(true);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform vec3 a; uniform vec3 b;\nvoid main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.0, 0.16, length(vUv - vec2(-0.02, 0.03)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.position.z = -3; back.renderOrder = -30; room.add(back);
    const was = { target: renderer.getRenderTarget(), xr: renderer.xr.enabled, shadow: renderer.shadowMap.autoUpdate }; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
    PICTURES.forEach((name, i) => {
      const { group, sky, light = 1 } = S[name](); room.add(group); group.updateMatrixWorld(true); back.material.uniforms.a.value.set(sky[0]); back.material.uniforms.b.value.set(sky[1]); key.intensity = 2.7 * light; fill.intensity = 1.1 * light;
      raw.viewport.set((i % 3) * CELL, (3 - Math.floor(i / 3)) * CELL, CELL, CELL); raw.scissor.copy(raw.viewport); raw.scissorTest = true; renderer.setRenderTarget(raw); renderer.render(room, cam); room.remove(group);
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { map: { value: raw.texture } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D map; bool bad(vec3 c) { return any(isnan(c)) || any(isinf(c)); }\nvoid main() { ivec2 at = ivec2(gl_FragCoord.xy); vec3 c = texelFetch(map, at, 0).rgb; for (int i = 1; i < 9 && bad(c); i += 1) c = texelFetch(map, at + ivec2(i, -i), 0).rgb; gl_FragColor = vec4(bad(c) ? vec3(0.02) : clamp(c, 0.0, 1.0), 1.0); }' }));
    plate.frustumCulled = false; renderer.setRenderTarget(this.sheet); renderer.render(plate, cam); renderer.setRenderTarget(was.target); renderer.xr.enabled = was.xr; renderer.shadowMap.autoUpdate = was.shadow;
    plate.geometry.dispose(); plate.material.dispose(); back.geometry.dispose(); back.material.dispose(); raw.dispose(); key.dispose(); rim.dispose(); this.clearStudio();
  }

  /** What stands before the camera for each picture: { group, sky: [middle, edge], light }. The camera sees 1.1 m across at the origin. */
  things() {
    const group = (...list) => { const g = new THREE.Group(); g.add(...list.filter(Boolean)); return g; }, BLUE = ['#d6e9f6', '#86b4d6'], WARM = ['#fbe7c6', '#dfae70'], GREY = ['#a9bccd', '#5d7590'], loose = [];
    const real = (key, tall, turn, { x = 0, y = 0, z = 0, tip = 0, rz = 0 } = {}) => { const o = this.models[key]?.clone(true); if (!o) return null; const g = new THREE.Group(), box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()); o.position.sub(mid); g.add(o); g.scale.setScalar(tall / Math.max(size.x, size.y, size.z)); g.rotation.set(tip, turn, rz); g.position.set(x, y, z); o.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; for (const k of [m.material].flat()) if (k.metalness !== undefined) k.metalness = Math.min(k.metalness, 0.1); } }); return g; };
    const soft = (n, pic, order, draw) => { const s = sprites(n, pic, { order }); s.begin(); draw(s); s.end(); loose.push(s); return s.mesh; };
    // The cloud of round heaps, its belly dark; long drops fall from it.
    const HEAPS = [[-0.27, 0.13, 0.36], [0.28, 0.12, 0.36], [-0.12, 0.25, 0.42], [0.13, 0.26, 0.4], [0, 0.12, 0.46], [-0.36, 0.09, 0.25], [0.37, 0.08, 0.26]], round = picture(96, (x, y) => { const r = Math.hypot(x, y); return [1, 1, 1, 1 - smooth((r - 0.62) / 0.36)]; });
    const cloud = soft(40, round, 3, (s) => { HEAPS.forEach(([x, y, r]) => s.add(x, y - 0.03, 0, r, r * 0.8, '#5f7188', 1)); HEAPS.forEach(([x, y, r]) => s.add(x - 0.012, y + 0.025, 0.01, r * 0.86, r * 0.66, '#a9b9ca', 0.9)); HEAPS.forEach(([x, y, r]) => s.add(x - 0.03, y + 0.06, 0.02, r * 0.6, r * 0.42, '#eef4fa', 0.8)); });
    const drop = picture(64, (x, y) => { const h = (y + 1) / 2, wide = h < 0.34 ? Math.sqrt(Math.max(0, 1 - ((0.34 - h) / 0.34) ** 2)) : 1 - smooth((h - 0.34) / 0.66) ** 0.8, e = Math.abs(x) / Math.max(0.02, wide * 0.92); return [0.75 + 0.35 * (1 - e), 0.85 + 0.25 * (1 - e), 1, clamp01((1 - smooth((e - 0.75) / 0.25)) * (h > 0.99 ? 0 : 1))]; });
    const falls = soft(26, drop, 2, (s) => { for (let i = 0; i < 17; i += 1) s.add(-0.4 + 0.05 * i + 0.02 * some(i, 1), -0.06 - 0.36 * some(i, 2), -0.1 + 0.02 * (i % 3), 0.05, 0.13, i % 3 ? '#bfe0ff' : '#ffffff', 0.95); }), splash = soft(6, crown(), 2, (s) => { for (const [x, w] of [[-0.25, 0.2], [0.08, 0.24], [0.33, 0.18]]) s.add(x, -0.46, 0, w, w * 0.7, '#e8f4ff', 0.9); });
    const hold = new THREE.Group(), brolly = new Umbrella(hold); brolly.show([0.2, -0.36, -0.1], [-0.42, 1, 0.75], 1, 0.4); hold.scale.setScalar(0.92); hold.traverse((m) => { if (m.isMesh && m === brolly.cloth) m.material.color.set('#3f4c8f'); });
    const red = ball(), red2 = new THREE.Mesh(red.geometry, red.material); red.scale.setScalar(3.4); red.rotation.set(0.3, 0.4, 0.4); red2.scale.setScalar(2.5); red2.rotation.set(0.2, 0.4, -0.5); red2.position.set(0.12, 0.13, 0);
    const turf = made(Array.from({ length: 60 }, (_, i) => { const x = -0.62 + 1.24 * some(i, 5), high = 0.14 + 0.14 * some(i, 6); return { geometry: new THREE.ConeGeometry(0.016, high, 4, 2), matrix: place(x, -0.48 + high / 2, -0.2 + 0.5 * some(i, 7), { rz: 0.5 * (some(i, 8) - 0.5) }), color: ['#5f9a35', '#77b043', '#4b8230'][i % 3], shade: [0.7, 1.2], kind: 'plain' }; }), { casts: false }), trail = soft(8, softDot(), 1, (s) => { for (let i = 0; i < 6; i += 1) { const k = i / 5; s.add(-0.46 + 0.42 * k, -0.4 + 1.1 * k * (1 - k) * 0.9 + 0.32 * k, -0.2, 0.07 + 0.05 * k, 0.07 + 0.05 * k, '#ffffff', 0.35 + 0.5 * k); } });
    // A plump pillow with a frill of seams; it has a dent where the head lies.
    const cushion = new THREE.SphereGeometry(0.5, 28, 18), cp = cushion.getAttribute('position'); for (let i = 0; i < cp.count; i += 1) { const x = cp.getX(i) * 2, y = cp.getY(i) * 2, z = cp.getZ(i) * 2, q = Math.max(Math.abs(x), Math.abs(y)), l = Math.hypot(x, y) || 1, s = mix(l, q, 0.85), k = l > 0.001 ? l / Math.max(s, 0.001) : 1; cp.setXYZ(i, x * k * 0.46, y * k * 0.31, z * 0.17 * (1 - 0.35 * Math.exp(-((x * x + y * y) * 5)) * Math.max(0, z))); } cushion.computeVertexNormals();
    const pillow = made([...as('cloth', { geometry: cushion, color: '#5f8fbd', print: { of: 'dots', w: 0.13, h: 0.13 } })], { casts: false }); pillow.rotation.set(-0.5, 0.35, 0.14);
    const ray = picture(160, (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), beam = 0.5 + 0.5 * Math.cos(a * 12), disc = 1 - smooth((r - 0.42) / 0.03), out = (1 - smooth((r - 0.62 - 0.22 * beam ** 2) / 0.1)) * smooth((beam - 0.32) / 0.2) * smooth((r - 0.47) / 0.03); return [1, 1, 1, clamp01(out)]; }), sun = group(soft(2, softDot(), 1, (s) => s.add(0, 0, -0.2, 1.3, 1.3, '#ffe28a', 0.55)), soft(2, ray, 2, (s) => s.add(0, 0, 0, 0.98, 0.98, '#ff9a14', 1)), soft(3, picture(96, (x, y) => [1, 1, 1, 1 - smooth((Math.hypot(x, y) - 0.9) / 0.08)]), 3, (s) => { s.add(0, 0, 0.01, 0.46, 0.46, '#ffb81e', 1); s.add(-0.02, 0.025, 0.02, 0.36, 0.36, '#ffd84a', 0.8); })), moon = moonBall(0.34);
    // A cake: two layers with cream between, cream that runs over the edge, a cherry; one slice stands a little out.
    const layer = (y, h, c) => ({ geometry: new THREE.CylinderGeometry(0.33, 0.335, h, 40), matrix: place(0, y, 0), color: c }), drip = turned([[0.02, 0.16], [0.3, 0.158], [0.345, 0.135], [0.352, 0.09], [0.338, 0.07]], { across: 48, rows: 8 }), dp = drip.getAttribute('position'); for (let i = 0; i < dp.count; i += 1) if (dp.getY(i) < 0.12) { const a = Math.atan2(dp.getZ(i), dp.getX(i)); dp.setY(i, dp.getY(i) - 0.075 * (0.5 + 0.5 * Math.sin(a * 9 + Math.sin(a * 3))) * clamp01((0.12 - dp.getY(i)) / 0.05)); } drip.computeVertexNormals();
    const cake = made([...as('painted', { geometry: new THREE.CylinderGeometry(0.46, 0.44, 0.03, 44), matrix: place(0, -0.27, 0), color: '#f6f8fb' }), ...as('cloth', layer(-0.16, 0.19, '#c9853f'), layer(0.03, 0.15, '#c9853f')), ...as('painted', layer(-0.05, 0.035, '#fff4e2'), { geometry: drip, matrix: place(0, 0, 0), color: '#f7a8bb' }), ...as('painted', ...Array.from({ length: 7 }, (_, i) => ({ geometry: new THREE.SphereGeometry(0.043, 14, 10), matrix: place(0.24 * Math.cos(i * 0.8976), 0.19, 0.24 * Math.sin(i * 0.8976)), color: '#c8202c' })))], { casts: false }); cake.rotation.set(0.42, 0.3, 0); cake.position.y = 0.02;
    const sky = moon.material.uniforms.map.value;
    return {
      photos: [sky], keep: { loose, brolly, geometry: [red, turf, pillow, moon, cake] },
      rain: () => ({ group: group(cloud, falls, splash), sky: GREY }), mango: () => ({ group: group(real('mango', 0.56, 0.4, { x: -0.18, y: -0.1, rz: 0.35 }), real('mango', 0.56, -0.7, { x: 0.2, y: -0.12, z: 0.1, rz: -0.5 }), real('mango', 0.54, 2.2, { x: 0.02, y: 0.2, z: -0.1, rz: 0.15 })), sky: BLUE }), shoes: () => ({ group: group(real('shoes', 0.86, 0.75, { tip: 0.45 })), sky: WARM, light: 1.25 }),
      umbrella: () => ({ group: group(hold), sky: BLUE, light: 1.5 }), ball: () => ({ group: group(red), sky: WARM }), spoon: () => ({ group: group(real('spoon', 0.96, 0.5, { tip: 0.5, rz: 0.7 })), sky: ['#9fb6d8', '#4c6694'], light: 1.1 }),
      play: () => ({ group: group(red2, turf, trail), sky: BLUE }), pillow: () => ({ group: group(pillow), sky: ['#8c9bd0', '#3d4c8c'], light: 1.1 }), bucket: () => ({ group: group(real('bucket', 0.82, 0.5, { tip: 0.3 })), sky: WARM, light: 1.1 }),
      sun: () => ({ group: group(sun), sky: ['#9bd0f4', '#4b98d8'] }), moon: () => ({ group: group(moon, soft(9, softDot(32), 1, (s) => { for (const [x, y, r] of [[-0.4, 0.3, 0.05], [0.36, 0.36, 0.06], [0.43, -0.2, 0.045], [-0.42, -0.28, 0.04], [0.1, 0.45, 0.035]]) s.add(x, y, -0.6, r, r, '#eef2ff', 1); })), sky: ['#3a50a8', '#131c56'] }), cake: () => ({ group: group(cake), sky: ['#e4f0dc', '#9cc09a'] }),
    };
  }
  clearStudio() {
    const k = this.studio?.keep; if (!k) return; const sky = this.studio.photos[0]; this.studio = null; for (const s of k.loose) s.dispose(); k.brolly.remove(); const drop = (o) => o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); for (const s of [m.material].flat()) { for (const n of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) s[n]?.dispose?.(); s.dispose(); } } });
    for (const o of Object.values(this.models)) drop(o); this.models = {}; k.brolly.root.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); for (const o of k.geometry) o.traverse((m) => m.isMesh && m.geometry.dispose()); sky.dispose();
  }

  /* ---- the cards ---- */

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 40), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff2d2' }),
      ...as('wood', { geometry: softBox(0.4, 0.138, 0.024, 0.011), matrix: place(0, -r - 0.05, -0.006), color: '#b9793f' }), ...as('painted', { geometry: softBox(0.38, 0.118, 0.018, 0.008), matrix: place(0, -r - 0.05, 0.004), color: '#fff6e2' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.032, r + 0.032, 0.008, 40).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, back.material) : back; Object.assign(board.userData, back.userData); board.userData.castShadow = false;
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), this.faceOn)), text = sheet(768, 240, 0.365, 0.114, 4), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color: '#8a98ac', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; group.add(board, face, text.mesh, glow, pale); group.visible = false; this.root.add(group);
      const card = { i, group, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(() => this.open(i), card.over, () => this.choose(i), 0.42, 0.54, ['card', i]); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its thing can be chosen. */
  target(open, over, pick, w, h, name) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: w, height: h, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset[name[0]] = name[1];
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) pick(); }); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0));
    this.el.appendChild(box); return box;
  }

  /* ---- what is remembered ---- */

  see(number, step, t, lang) {
    if (number !== this.number || t < this.last - 0.4) this.touches = []; super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang);
    this.wets = step.act === 'sun' || step.act === 'together'; this.waves = step.act === 'bye'; this.from = step.act === 'together' ? 1.2 : this.yours;
  }
  /** A new touch; the last few are kept, so that a splash ends as it began. */
  touch(what) { this.touches.push({ what, at: this.last, own: this.touches.length + 1 }); if (this.touches.length > 5) this.touches.shift(); }
  /** The splashes of touched puddles. */
  splashes(t) { return this.touches.filter((p) => p.what !== 'cloud' && t >= p.at && t < p.at + 1.9).map(({ what, at, own }) => { const [x, z, wide, deep] = POOLS[what]; return { s: t - at, x: x + (some(own, 61) - 0.5) * wide * 0.8, y: G, z: z + (some(own, 62) - 0.3) * wide * deep * 0.8, big: 0.7, own: own * 3 + 40 }; }); }
  /** How far the small cloud is in its wave back. */
  waving(t) { const p = this.waves && this.touches.at(-1); return p ? during(t, p.at, p.at + 2.6, 0.45) : 0; }

  /* ---- each frame ---- */

  /** `from`: who asks, { x, y, z }; `at`: where the bubble is; `off`, `aside`: how far the set stands from its own numbers; `cloud`: which way the cloud is, [round, up]. */
  show(t, dt, { from, at, off, aside = 0, cloud }) {
    this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, from, from, at);
    this.poolHits.forEach((h, i) => { const [x, z] = POOLS[TOUCH[i]]; h.object3D.position.set(x + aside, G + 0.12, z + off); }); const far = 6; this.cloudHit.object3D.position.set(Math.sin(cloud[0]) * Math.cos(cloud[1]) * far, 1.2 + Math.sin(cloud[1]) * far, -Math.cos(cloud[0]) * Math.cos(cloud[1]) * far); this.cloudHit.object3D.rotation.y = -cloud[0];
    if (t > W) { const big = !this.won?.alone; A.set(CARD.side + (this.game && this.step.game.right !== undefined ? (this.step.game.right - 1) * CARD.x : 0), CARD.y + 0.05, CARD.z + 0.08); this.burst(t - W - 0.05, A, big ? 60 : 44, 0.55); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } }
    const last = this.touches.at(-1); if (last?.what === 'cloud' && this.rangTouch !== last) { this.rangTouch = last; this.chime(this.cloudHit.object3D.position, false); } this.fire.end(); this.halo.end();
  }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.15, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.5, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01;
    const x = (i - 1) * CARD.x + CARD.side, y = CARD.y - 0.3 * (1 - clamp01(up)) - 0.055 * sink - 0.1 * leave + 0.03 * big, z = CARD.z - 0.07 * sink + 0.03 * big;
    group.position.set(x, y, z); group.rotation.set(CARD.lean, 0, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, size * (1 - 0.13 * sink) * (1 + 0.08 * card.warm + 0.12 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - 0.045, z); card.hit.object3D.rotation.copy(group.rotation); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink; if (shine > 0.02) this.halo.add(x, y, z - 0.05, 0.85, 0.85, '#ffb02e', 0.6 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % 3) + was.getX(k)) / 3, (3 - Math.floor(f / 3) + was.getY(k)) / 4); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink); const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 20, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 178)?.step ?? 178) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, game = this.game; if (!game) return null; const act = this.step.act;
    if (act === 'sun') { const at = (this.step.at.runs[this.lang] ?? this.step.at.runs.en) + 5.4; return t < at ? null : t < at + 2.7 ? { text: game.yes, from: at, to: at + 2.7 } : { text: game.ask, from: at + 2.7, to: this.long - 0.15 }; }
    if (act === 'together') { const [, [a, b]] = this.step.at.music; return t < 5 ? { text: game.ask, from: 1.3, to: this.step.lines[0].from - 0.35 } : { text: game.ask, from: a + 0.4, to: b - 0.4 }; }
    if (act === 'bye') { const p = this.touches.at(-1); return p ? { text: game.yes, from: p.at + 0.2, to: Math.min(this.long - 0.1, p.at + 3.2) } : { text: game.ask, from: E + 0.15, to: this.long - 0.2 }; }
    if (!this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: this.long - 0.15 }; const X = this.wrong; return t >= X && t < X + 3.2 ? { text: game.wrong, from: X + 0.1, to: X + 3.2 } : { text: game.ask, from: t >= X ? X + 3.2 : E + 0.15, to: Infinity };
  }

  remove() { super.remove(); this.poolHits.forEach((h) => h.remove()); this.cloudHit.remove(); this.clearStudio(); this.sheet.dispose(); this.faceOn.dispose(); }
}
