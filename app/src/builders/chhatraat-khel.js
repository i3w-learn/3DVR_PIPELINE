/**
 * The game of Twinkle Twinkle: "Light the star picture".
 *
 * After each line of the rhyme the star asks one thing, and three round cards
 * rise with a picture and one word, so a child who cannot read can play. The
 * right one lets a small gold star fly up and take its place in the sky: four
 * lines, four stars. When the child then touches the star itself (step 6) the
 * fifth comes, and fine lines of light join them to a star picture, which
 * shines whole over the song and over their sleep. In the song every small star
 * twinkles back when it is touched; when they sleep the star winks once more.
 *
 * It is the game of the magic words and the feelings (jadukhel.js: what is
 * remembered, how a card is chosen, the bubble, sparkles, bells). Nobody has to
 * play: the right card lights by itself. The pictures are photographs of the
 * lesson's own things and of real models, taken once, in the light of the card
 * (`portraits`). Every sentence comes from GAME in tools/build/rhymetwinkle.js.
 */

import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, picture, softBox, sprites } from './finish-kit.js';
import { place } from './terrain.js';
import { BED, flamePicture, lantern, waterPot } from './chhatraat-place.js';
import { earthBall, INDIA, moonBall, NORTH, realStar } from './chhatraat-sky.js';
import { Littles, Star } from './chhatraat-star.js';
import { Heera } from './chhatraat-heera.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };

const CARD = { side: 0.56, x: 0.52, y: 0.84, z: -1.42, r: 0.175, lean: -0.2, turn: 0.2 };
const RISE = 0.7, BY_ITSELF = 4.5, INK = '#2a2348', CELL = 384;
/** The pictures, in the order of `names` in the tool. */
const PICTURES = ['star', 'moon', 'lantern', 'light', 'flower', 'fish', 'above', 'pot', 'bed', 'diamond', 'potato', 'shoe'];
/** The five places of the star picture in the sky, top first, then round: [x, y, z] in the room. */
const MID = [6.4, 8.9, -12], WIDE = 1.2;
const PIC = Array.from({ length: 5 }, (_, i) => { const a = Math.PI / 2 - (i * TAU) / 5; return [MID[0] + Math.cos(a) * WIDE, MID[1] + Math.sin(a) * WIDE, MID[2]]; });
/** From which to which the lines of light run: the star a child draws without lifting the hand. */
const corner = (i) => { const a = Math.PI / 2 - (i * TAU) / 10, r = i % 2 ? WIDE * 0.5 : WIDE; return [MID[0] + Math.cos(a) * r, MID[1] + Math.sin(a) * r, MID[2]]; };
/** The small friends that answer: [x, y, z] in the room, clear of the words, the moon and the picture. */
export const FRIENDS = [[-2.95, 5.45, -5.5], [-1.95, 5.5, -5.5], [-0.6, 5.2, -5.6], [0.75, 5.5, -5.6], [1.45, 5.05, -5.5], [-4.3, 3.6, -5.5], [4.65, 3.4, -5.5], [-3.55, 3.0, -5.4]];
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();

export class StarKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } });
    this.small = new Littles(this.root, 16); this.lines = sprites(24, picture(64, (x, y) => [1, 1, 1, (1 - smooth(Math.abs(y))) ** 2.2 * (1 - smooth((Math.abs(x) - 0.8) / 0.2))]), { order: 2, glow: 0.9 }); this.root.add(this.lines.mesh);
    this.sheet = new THREE.WebGLRenderTarget(CELL * 3, CELL * 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.LinearSRGBColorSpace }); this.sheet.texture.anisotropy = 4;
    this.faceOn = new THREE.MeshBasicMaterial({ map: this.sheet.texture, fog: false, toneMapped: false });
    this.touches = []; this.models = {}; this.waits = 4; this.starAt = new THREE.Vector3(); this.warmStar = 0; this.overStar = new Set();
    const loader = new THREE.GLTFLoader(), draco = el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    for (const [key, id] of [['flower', 'realmarigold'], ['fish', 'realclownfish'], ['potato', 'realpotato'], ['shoe', 'realshoes']]) loader.load(`assets/models/${id}.glb`, ({ scene }) => { this.models[key] = scene; this.waits -= 1; }, undefined, (e) => { this.waits -= 1; console.error('[chhatraat-khel] could not load', id, e); });
    this.starHit = this.target(() => this.touchable(), this.overStar, () => this.touch('star'), 1, 1, ['star', '1']);
    this.friendHits = FRIENDS.map(([x, y, z], i) => { const h = this.target(() => this.sings && this.last > 1.2, new Set(), () => this.touch(i), 0.75, 0.75, ['friend', i]); h.object3D.position.set(x, y, z); return h; });
  }

  /* ---- the photographs ---- */

  /** Twelve pictures on one sheet, taken once when all that is in them has come. */
  portraits(scene, renderer) {
    if (this.done || this.waits > 0 || !scene.environment) return;
    const S = this.studio ??= this.things(); if (S.photos.some((m) => !m.image?.width)) return;
    this.done = true;
    const room = new THREE.Scene(), raw = new THREE.WebGLRenderTarget(CELL * 3, CELL * 4, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.LinearSRGBColorSpace }), cam = new THREE.PerspectiveCamera(16, 1, 0.1, 30), key = new THREE.DirectionalLight('#fff0d8', 2.6), fill = new THREE.HemisphereLight('#c9d4ff', '#c79a78', 1.0), rim = new THREE.DirectionalLight('#ffd9a0', 1.4);
    key.position.set(-2.4, 3, 4); rim.position.set(3, 2, -2); room.add(key, fill, rim); room.environment = scene.environment; room.environmentIntensity = 0.4; cam.position.set(0, 0, 4); cam.updateMatrixWorld(true);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform vec3 a; uniform vec3 b;\nvoid main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.0, 0.16, length(vUv - vec2(-0.02, 0.03)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.position.z = -3; back.renderOrder = -30; room.add(back);
    const was = { target: renderer.getRenderTarget(), xr: renderer.xr.enabled, shadow: renderer.shadowMap.autoUpdate }; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
    PICTURES.forEach((name, i) => {
      const { group, sky, light = 1 } = S[name](); room.add(group); group.updateMatrixWorld(true); back.material.uniforms.a.value.set(sky[0]); back.material.uniforms.b.value.set(sky[1]); key.intensity = 2.6 * light; fill.intensity = light;
      raw.viewport.set((i % 3) * CELL, (3 - Math.floor(i / 3)) * CELL, CELL, CELL); raw.scissor.copy(raw.viewport); raw.scissorTest = true; renderer.setRenderTarget(raw); renderer.render(room, cam); room.remove(group);
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { map: { value: raw.texture } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D map; bool bad(vec3 c) { return any(isnan(c)) || any(isinf(c)); }\nvoid main() { ivec2 at = ivec2(gl_FragCoord.xy); vec3 c = texelFetch(map, at, 0).rgb; for (int i = 1; i < 9 && bad(c); i += 1) c = texelFetch(map, at + ivec2(i, -i), 0).rgb; gl_FragColor = vec4(bad(c) ? vec3(0.02) : clamp(c, 0.0, 1.0), 1.0); }' }));
    plate.frustumCulled = false; renderer.setRenderTarget(this.sheet); renderer.render(plate, cam); renderer.setRenderTarget(was.target); renderer.xr.enabled = was.xr; renderer.shadowMap.autoUpdate = was.shadow;
    plate.geometry.dispose(); plate.material.dispose(); back.geometry.dispose(); back.material.dispose(); raw.dispose(); key.dispose(); rim.dispose(); this.clearStudio();
  }

  /** What stands before the camera for each picture: { group, sky: [middle, edge], light }. The camera sees 1.1 m across at the origin. */
  things() {
    const NIGHT = ['#3a50a8', '#131c56'], stars = [], group = (...list) => { const g = new THREE.Group(); g.add(...list.filter(Boolean)); return g; };
    const starIn = (x, y, z, size, more = {}) => { const g = new THREE.Group(), s = new Star(g); s.show({ x, y, z, size, flare: 0.25, roll: 0, yaw: 0, look: [0, 0], lids: [0, 0], joy: 0.3, mouth: { open: 0.5, wide: 0.7, up: 1 }, ...more }, 3); s.dust(() => ({ x, y, z, size }), 0, 0); stars.push(s); return g; };
    const points = (list) => { const s = sprites(list.length, realStar(), { order: 1, glow: 1 }); s.begin(); for (const [x, y, size, c] of list) s.add(x, y, -0.6, size, size, c ?? '#eef2ff', 1); s.end(); stars.push({ remove: () => s.dispose() }); return s.mesh; };
    const few = [[-0.38, 0.3, 0.1], [0.34, 0.36, 0.13], [0.42, -0.2, 0.09], [-0.42, -0.28, 0.08], [0.1, 0.45, 0.07], [-0.16, -0.44, 0.07]];
    const real = (key, tall, turn, { x = 0, y = 0, tip = 0, rz = 0 } = {}) => { const o = this.models[key]; if (!o) return null; const g = new THREE.Group(), box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()); o.position.sub(mid); g.add(o); g.scale.setScalar(tall / Math.max(size.x, size.y, size.z)); g.rotation.set(tip, turn, rz); g.position.set(x, y, 0); o.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; for (const k of [m.material].flat()) if (k.metalness !== undefined) k.metalness = Math.min(k.metalness, 0.1); } }); return g; };
    const moon = moonBall(0.33), earth = earthBall(), pot = waterPot(this.worn), lamp = lantern(), diamond = new Heera(new THREE.Group());
    const bed = made([...as('wood', ...[-1, 1].flatMap((a) => [-1, 1].map((b) => ({ geometry: new THREE.CylinderGeometry(0.035, 0.028, BED.top + 0.08, 10), matrix: place((a * BED.long) / 2, (BED.top + 0.08) / 2, (b * BED.wide) / 2), color: '#8a4a2a' }))), ...[-1, 1].map((b) => ({ geometry: softBox(BED.long, 0.055, 0.05, 0.02), matrix: place(0, BED.top - 0.03, (b * BED.wide) / 2), color: '#9a5832' }))), ...as('cloth', { geometry: softBox(BED.long - 0.08, 0.08, BED.wide - 0.06, 0.03), matrix: place(0, BED.top + 0.02, 0), color: '#f3ead8' }, { geometry: softBox(0.34, 0.1, BED.wide - 0.16, 0.05, 3), matrix: place(-BED.long / 2 + 0.23, BED.top + 0.09, 0), color: '#8fc4d8' }, { geometry: softBox(0.6, 0.09, BED.wide, 0.035), matrix: place(0.38, BED.top + 0.055, 0.01), color: '#a5313f', print: { of: 'flowers', w: 0.17, h: 0.17 } })]);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8b7f9c', toneMapped: false }));
    earth.root.visible = true; earth.root.scale.setScalar(0.5); earth.root.position.set(0, -0.5, 0); earth.tip.rotation.x = NORTH; earth.ball.rotation.y = INDIA; earth.air.position.z = -0.12;
    pot.scale.setScalar(1.6); pot.position.set(0, -0.5, 0.1); lamp.scale.setScalar(2.35); lamp.position.set(0, -0.46, 0);
    const flame = sprites(4, flamePicture(), { order: 5, glow: 0.7 }); flame.begin(); flame.add(0, -0.1, 0.16, 0.15, 0.27, '#ff9a22', 1); flame.add(0, -0.12, 0.17, 0.085, 0.18, '#fff0b8', 1); flame.end(); const soft = sprites(2, picture(96, (x, y) => [1, 1, 1, (1 - smooth(Math.hypot(x, y))) ** 1.5]), { order: 1, glow: 0.9 }); soft.begin(); soft.add(0, -0.06, -0.3, 1.25, 1.25, '#ff9436', 0.8); soft.end();
    const bright = sprites(3, realStar(), { order: 3, glow: 1 }), dots = [...few, ...Array.from({ length: 26 }, (_, i) => { const n = (k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; return [n(1) * 1.1 - 0.55, n(2) * 1.1 - 0.55, 0.03 + 0.05 * n(3)]; })]; bright.begin(); bright.add(0.02, 0.05, 0, 0.95, 0.95, '#ffe2a0', 1); bright.add(0.02, 0.05, 0.01, 0.5, 0.5, '#ffffff', 1); bright.end();
    const cut = () => { diamond.show({ x: 0, y: 0.02, z: 0, size: 0.43, turn: 0.35, star: [-1, 0.6, 0.8], flare: 0.5 }); return diamond.tip; };
    const inBed = new THREE.Group(); inBed.add(bed, floor); inBed.scale.setScalar(0.62); inBed.position.set(0, -0.14, 0); inBed.rotation.set(0.16, 0.12, 0);
    return {
      photos: [moon.material.uniforms.map.value, earth.uniforms.map.value, earth.uniforms.clouds.value], keep: { moon, earth, pot, lamp, bed, floor, flame, soft, bright, diamond, stars },
      star: () => ({ group: group(starIn(0, -0.02, 0, 0.37), points(few)), sky: NIGHT }), moon: () => ({ group: group(moon, points(few)), sky: NIGHT }), lantern: () => ({ group: group(lamp, flame.mesh, soft.mesh), sky: ['#8a5a6a', '#2c2350'] }),
      light: () => ({ group: group(points(dots), bright.mesh), sky: ['#26387f', '#0b113c'] }), flower: () => ({ group: group(real('flower', 0.98, 0.3, { tip: 0.5, y: -0.02 })), sky: ['#cfe3f2', '#7fb0cf'] }), fish: () => ({ group: group(real('fish', 0.88, -Math.PI / 2 + 0.35)), sky: ['#8fdcec', '#1f7fae'], light: 1.1 }),
      above: () => ({ group: group(earth.root, starIn(0, 0.29, 0.1, 0.19), points(few.slice(0, 2))), sky: NIGHT }), pot: () => ({ group: group(pot, starIn(0, 0.2, 0.02, 0.2, { mouth: { open: 0, wide: 0.6, up: 1 } })), sky: ['#7d74b0', '#2d2a66'], light: 1.2 }), bed: () => ({ group: group(inBed, starIn(0.02, -0.105, 0.3, 0.095, { mouth: { open: 0, wide: 0.6, up: 1 } })), sky: ['#7d74b0', '#2d2a66'], light: 1.1 }),
      diamond: () => ({ group: group(cut()), sky: ['#2f4497', '#10184c'] }), potato: () => ({ group: group(real('potato', 0.72, 0.6, { tip: 0.2, rz: 0.3 })), sky: ['#dfe7c8', '#93a97a'] }), shoe: () => ({ group: group(real('shoe', 0.86, 0.75, { tip: 0.45 })), sky: ['#f3dcc0', '#c99a72'], light: 1.3 }),
    };
  }
  clearStudio() {
    const k = this.studio?.keep; if (!k) return; this.studio = null; for (const s of k.stars) s.remove(); for (const s of [k.flame, k.soft, k.bright]) s.dispose();
    const drop = (o) => o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); for (const o of [k.moon, k.earth.root, k.pot, k.lamp, k.bed, k.floor, k.diamond.tip, ...Object.values(this.models)]) drop(o);
    k.moon.material.uniforms.map.value.dispose(); k.earth.uniforms.map.value.dispose(); k.earth.uniforms.clouds.value.dispose();
    for (const o of Object.values(this.models)) o.traverse((m) => { if (m.isMesh) for (const s of [m.material].flat()) { for (const n of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) s[n]?.dispose(); s.dispose(); } }); this.models = {};
  }

  /* ---- the cards ---- */

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 40), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#ffe9bd' }),
      ...as('wood', { geometry: softBox(0.4, 0.138, 0.024, 0.011), matrix: place(0, -r - 0.05, -0.006), color: '#b9793f' }), ...as('painted', { geometry: softBox(0.38, 0.118, 0.018, 0.008), matrix: place(0, -r - 0.05, 0.004), color: '#fff6e2' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.032, r + 0.032, 0.008, 40).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, back.material) : back; Object.assign(board.userData, back.userData); board.userData.castShadow = false;
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), this.faceOn)), text = sheet(768, 240, 0.365, 0.114, 4), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color: '#8a90b0', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; group.add(board, face, text.mesh, glow, pale); group.visible = false; this.root.add(group);
      const card = { i, group, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(() => this.open(i), card.over, () => this.choose(i), 0.42, 0.54, ['card', i]); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its thing can be chosen. */
  target(open, over, pick, w, h, name) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: w, height: h, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset[name[0]] = name[1];
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', pick); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0));
    this.el.appendChild(box); return box;
  }

  /* ---- what is remembered ---- */

  see(number, step, t, lang) {
    if (number !== this.number || t < this.last - 0.4) { this.touches = []; this.overStar.clear(); this.rangTouch = 0; }
    super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang);
    this.sings = step.act === 'together'; this.asksTouch = step.act === 'again'; this.sleeps = step.act === 'night';
    if (this.asksTouch && !this.touches.length && t >= this.long - BY_ITSELF - 0.6) this.touches.push({ what: 'star', at: this.long - BY_ITSELF - 0.6, alone: true });
  }
  touchable() { const t = this.last; return this.asksTouch ? t > this.yours + 0.3 && !this.touches.length : this.sleeps ? t > this.yours && t < this.long - 0.6 && t - (this.touches.at(-1)?.at ?? -9) > 1.2 : false; }
  touch(what) { if (what !== 'star' || this.touchable()) this.touches.push({ what, at: this.last }); }
  /** The second the star itself was touched in step 6: Infinity while it was not. */
  get fifth() { return this.asksTouch ? this.touches[0]?.at ?? Infinity : Infinity; }
  winks(t) { const p = this.sleeps && this.touches.at(-1); return p ? during(t, p.at, p.at + 1.1, 0.16) : 0; }
  /** Its joy: the star shines up when the child is right or touches it. */
  glad(t) { const at = Math.min(this.right, this.fifth), p = this.sleeps ? this.touches.at(-1)?.at ?? Infinity : Infinity; return Math.max(at < Infinity ? during(t, at, at + 2.4, 0.35) : 0, p < Infinity ? during(t, p, p + 1.8, 0.3) : 0); }

  /* ---- each frame ---- */

  /** `star`: where the star is, in the room, and its size; `friends`: null, or for each small friend how far it is there and how brightly it answers: (i) => [size, flare]. */
  show(t, dt, { star, friends, at, clock }) {
    this.fire.begin(); this.halo.begin(); this.small.begin(); this.lines.begin();
    const E = this.yours, W = this.right, own = this.playing && t > E; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt));
    this.starAt.set(star.x, star.y, star.z); const h = this.starHit.object3D; h.position.copy(this.starAt); h.scale.setScalar(Math.max(0.05, star.size * 1.9));
    this.warmStar += ((this.overStar.size && this.touchable() ? 1 : 0) - this.warmStar) * Math.min(1, dt * 9);
    this.friends(t, friends, clock); this.sky(t, star, clock); this.talk(t, star, star, at);
    const hit = Math.min(W, this.fifth); if (t > hit) { const big = !(this.won?.alone || this.touches[0]?.alone); this.burst(t - hit - 0.05, A.set(star.x, star.y - 0.1, star.z + 0.2), big ? 78 : 56, big ? 0.95 : 0.8); if (!this.rang) { this.rang = true; if (t - hit < 0.5) this.chime(star, big); } }
    const last = this.touches.at(-1); if (last && !this.asksTouch && t > last.at) { const p = last.what === 'star' ? A.copy(this.starAt) : A.set(...FRIENDS[last.what]); this.burst(t - last.at, p, 26, last.what === 'star' ? 1.3 : 1.0); if (this.rangTouch !== last) { this.rangTouch = last; if (t - last.at < 0.5) this.chime({ x: p.x, y: p.y, z: p.z }, false); } }
    this.fire.end(); this.halo.end(); this.small.end(); this.lines.end();
  }

  friends(t, tell, clock) {
    if (tell) FRIENDS.forEach(([x, y, z], i) => { const [size, flare] = tell(i), p = this.touches.filter((q) => q.what === i).at(-1), mine = p ? during(t, p.at, p.at + 1.5, 0.2) : 0; this.small.add(x, y + 0.03 * Math.sin(clock * 1.1 + i * 2), z, 0.2 * size * (1 + 0.45 * mine), Math.max(flare, mine), 0.14 * Math.sin(clock * 0.8 + i) + mine * 0.35 * Math.sin((t - (p?.at ?? 0)) * 12), 0); });
  }

  /** The star picture: what was won before, what flies up now, and the lines that join them. */
  sky(t, star, clock) {
    const n = this.number, hit = Math.min(this.right, this.fifth), own = n - 2, SIZE = 0.3, bright = this.sleeps ? after(t, this.yours - 0.4, 1.4) : 0;
    for (let i = 0; i < 5; i += 1) {
      const [x, y, z] = PIC[i], beat = 0.18 + 0.16 * Math.sin(clock * 1.4 + i * 1.7) + 0.45 * bright;
      if (i < own) { this.small.add(x, y, z, SIZE, beat, 0.1 * Math.sin(clock * 0.5 + i)); continue; }
      if (i !== own || n > 6 || t < hit + 0.35) continue;
      // Out of the star, over in a bow, and up to its place; there it shines up once.
      const k = clamp01((t - hit - 0.35) / 1.9), e = k * k * (3 - 2 * k), land = t - hit - 2.25;
      for (let q = k < 1 ? 12 : 0; q >= 0; q -= 1) {
        const k1 = clamp01(k - q * 0.02), g = k1 * k1 * (3 - 2 * k1), m = 1 - g; B.set(mix(star.x, x, 0.25) + 0.9, star.y + 1.5, mix(star.z, z, 0.2)); C.set(mix(star.x, x, 0.8), y + 1.6, mix(star.z, z, 0.75)); if (n === 5) { B.set(star.x + 0.1, star.y + 1.7, -4.3); C.set(2.0, 7.7, -9); } // left of the diamond, never across it
        A.set(star.x, star.y, star.z + 0.3).multiplyScalar(m ** 3).addScaledVector(B, 3 * m * m * g).addScaledVector(C, 3 * m * g * g); A.x += x * g ** 3; A.y += y * g ** 3; A.z += z * g ** 3;
        if (q) this.halo.add(A.x, A.y, A.z, mix(0.12, 0.5, g) * (1 - q / 13), mix(0.12, 0.5, g) * (1 - q / 13), '#ffc45a', 0.75 * (1 - q / 13)); else this.small.add(A.x, A.y, A.z, mix(0.1, SIZE, e) * after(t, hit + 0.35, 0.2) * (1 + 0.35 * during(land, 0, 1.0, 0.25)), k < 1 ? 0.8 : Math.max(beat, 1 - after(land, 0.2, 1.4)), (1 - e) * 5);
      }
      if (land > 0) this.burst(land, A.set(x, y, z), 22, 1.5);
    }
    // The lines: one after another when the fifth has come, whole ever after.
    const from = n > 6 ? -99 : n === 6 && this.fifth < Infinity ? this.fifth + 2.4 : Infinity; if (t > from) for (let i = 0; i < 10; i += 1) {
      const a = corner(i), b = corner(i + 1), k = after(t, from + i * 0.2, 0.3), tip = during(t, from + i * 0.2, from + i * 0.2 + 0.36, 0.12); if (k <= 0) continue; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), one = i % 2 ? -0.09 / l : 0.2 / l, two = i % 2 ? 0.2 / l : -0.09 / l, w = l * (1 - one - two) * k, m = one + ((1 - one - two) * k) / 2;
      const s = 0.42 + 0.1 * Math.sin(clock * 1.1 + i) + 0.4 * bright; this.lines.add(a[0] + dx * m, a[1] + dy * m, a[2] - 0.05, w, 0.24, '#ffb640', Math.min(1, s * 1.15), Math.atan2(dy, dx)); this.lines.add(a[0] + dx * m, a[1] + dy * m, a[2] - 0.06, w, 0.75, '#ff9f3c', s * 0.5, Math.atan2(dy, dx)); if (tip > 0.02) this.halo.add(a[0] + dx * (one + (1 - one - two) * k), a[1] + dy * (one + (1 - one - two) * k), a[2] + 0.02, 0.7, 0.7, '#fff0c0', tip);
    }
  }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, G = this.step.game, mine = i === G?.right, f = G?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.15, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.5, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01;
    const s = i - 1, x = s * CARD.x, y = CARD.y - 0.3 * (1 - clamp01(up)) - 0.055 * sink - 0.1 * leave + 0.03 * big, z = CARD.z - 0.07 * sink + 0.03 * big;
    group.position.set(x + CARD.side, y, z); group.rotation.set(CARD.lean, 0, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, size * (1 - 0.13 * sink) * (1 + 0.08 * card.warm + 0.12 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(x + CARD.side, y - 0.045, z); card.hit.object3D.rotation.copy(group.rotation); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink; if (shine > 0.02) this.halo.add(x + CARD.side, y, z - 0.05, 0.85, 0.85, '#ffb02e', 0.7 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % 3) + was.getX(k)) / 3, (3 - Math.floor(f / 3) + was.getY(k)) / 4); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink); const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, size) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 20, size, 1), size = Math.min(...G.cards.map((q) => (one(this.game.names[q], 178)?.step ?? 178) / (ink ? 1.34 : 1.16))), set = one(word, size * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** How far the children have made room for the cards: 0 to 1, in the step's own seconds. */
  room(t) { return this.playing ? after(t, this.yours - 0.5, 1.1) * (1 - after(t, Math.min(this.right, this.long - BY_ITSELF) + 0.9, 1.2)) : 0; }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, G = this.game; if (!G) return null;
    if (this.asksTouch) { const F = this.fifth; return t < F ? (t > E ? { text: G.ask, from: E + 0.1, to: Infinity } : null) : t > F + 2.4 ? { text: G.yes, from: F + 2.4, to: this.long - 0.15 } : null; }
    if (this.sings) return { text: G.ask, from: 1.1, to: this.step.lines[0].from - 0.9 };
    if (this.sleeps) { const p = this.touches.at(-1); return p ? { text: G.yes, from: p.at + 0.2, to: Math.min(this.long - 0.1, p.at + 2.6) } : null; }
    if (!this.playing) return null; if (t >= W) return { text: G.yes, from: W + 0.12, to: this.long - 0.15 };
    const X = this.wrong; return t >= X && t < X + 3.2 ? { text: G.wrong, from: X + 0.1, to: X + 3.2 } : { text: G.ask, from: t >= X ? X + 3.2 : E + 0.15, to: Infinity };
  }

  remove() { super.remove(); this.starHit.remove(); this.friendHits.forEach((h) => h.remove()); this.clearStudio(); this.sheet.dispose(); this.faceOn.dispose(); this.small.remove(); this.lines.mesh.removeFromParent(); this.lines.dispose(); }
}
