/**
 * The game of the rhyme (Baa Baa Black Sheep): "The garland for the black sheep".
 *
 * After each line one thing is asked, and three round cards rise over the yard, each a picture and one word, so a
 * child who cannot read can play; nobody stands before them and they stand before nobody. The right one sends a big
 * marigold to the garland round the black sheep's neck: five lines, five flowers. In the whole song whoever is touched
 * hops or bleats without a sound; at the end the sheep nuzzles the child that touches it.
 *
 * It is the game of the magic words, the feelings and the star (jadukhel.js: what is remembered, how a card is chosen, the
 * bubble, sparkles, bells; the cards are those of chhatraat-khel.js). Nobody has to play: the right card lights by itself. The pictures
 * are photographs, taken once, of the lesson's own things and of real models (`portraits`). Every sentence comes from GAME in tools/build/rhymebaabaa.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, picture, softBox, sprites, turned } from './finish-kit.js';
import { place } from './terrain.js';
import { moonBall, realStar } from './chhatraat-sky.js';
import { Sheep } from './bhedbaada-sheep.js';
import { Sack, Wool, leafPlate, woolCap } from './bhedbaada-things.js';
import { F, HOME } from './bhedbaada-place.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };
/** The cards: a straight row in the sky over the shed, over every head, flat to the child, so that no letter leans. */
export const CARD = { side: 0.06, x: 0.5, y: 1.965, z: -1.42, r: 0.17 };
const RISE = 0.7, BY_ITSELF = 4.5, INK = '#4a2211', CELL = 384;
const PICTURES = ['sheep', 'cow', 'hen', 'one', 'three', 'five', 'wool', 'mango', 'book', 'cap', 'cup', 'leaf', 'lane', 'moon', 'pot'];
const A = new THREE.Vector3();

export class WoolKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } });
    this.sheet = new THREE.WebGLRenderTarget(CELL * 4, CELL * 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.LinearSRGBColorSpace }); this.sheet.texture.anisotropy = 4;
    this.faceOn = new THREE.MeshBasicMaterial({ map: this.sheet.texture, fog: false, toneMapped: false }); this.touches = []; this.models = {}; this.waits = 5;
    const loader = new THREE.GLTFLoader(), draco = el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    for (const [key, id] of [['cow', 'cow'], ['hen', 'realhen'], ['mango', 'realmango'], ['book', 'realbook'], ['cup', 'realteacup']]) loader.load(`assets/models/${id}.glb`, ({ scene }) => { this.models[key] = scene; this.waits -= 1; }, undefined, (e) => { this.waits -= 1; console.error('[bhedbaada-khel] could not load', id, e); });
    this.over = { black: new Set() }; this.beasts = ['black', 'w0', 'w1', 'w2', 'lamb'].map((name) => ({ name, hit: this.target(() => this.touchable(name), (this.over[name] = new Set()), () => this.touch(name), 1, 1, ['beast', name]) }));
  }

  /* ---- the photographs ---- */

  portraits(scene, renderer, { herd, yard }) {
    if (this.done || this.waits > 0 || !scene.environment || !herd) return; const S = this.studio ??= this.things(herd); if (S.photos.some((m) => !m.image?.width)) return;
    this.done = true; const room = new THREE.Scene(), raw = new THREE.WebGLRenderTarget(CELL * 4, CELL * 4, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.LinearSRGBColorSpace }), cam = new THREE.PerspectiveCamera(16, 1, 0.1, 30), key = new THREE.DirectionalLight('#fff0d8', 2.8), fill = new THREE.HemisphereLight('#d9e2ff', '#c79a78', 1.2), rim = new THREE.DirectionalLight('#ffe2b4', 1.5);
    key.position.set(-2.4, 3, 4); rim.position.set(3, 2, -2); room.add(key, fill, rim); room.environment = scene.environment; room.environmentIntensity = 0.4; cam.position.set(0, 0, 4); cam.updateMatrixWorld(true);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform vec3 a; uniform vec3 b;\nvoid main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.0, 0.16, length(vUv - vec2(-0.02, 0.03)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.position.z = -3; back.renderOrder = -30; room.add(back);
    const was = { target: renderer.getRenderTarget(), xr: renderer.xr.enabled, shadow: renderer.shadowMap.autoUpdate }; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; const seat = (i) => { raw.viewport.set((i % 4) * CELL, (3 - Math.floor(i / 4)) * CELL, CELL, CELL); raw.scissor.copy(raw.viewport); raw.scissorTest = true; renderer.setRenderTarget(raw); };
    PICTURES.forEach((name, i) => {
      seat(i); if (name === 'lane') { /* the blue door itself, down the lane */ const far = new THREE.PerspectiveCamera(34, 1, 0.1, 200), o = yard.set.position; far.position.set(HOME.x - 1.5 + o.x, F + 3.0, HOME.z + 6.4 + o.z); far.lookAt(HOME.x + 0.1, F + 3.1, HOME.z + o.z); far.updateMatrixWorld(true); renderer.render(scene, far); return; }
      const { group, sky, light = 1 } = S[name](); room.add(group); group.updateMatrixWorld(true); back.material.uniforms.a.value.set(sky[0]); back.material.uniforms.b.value.set(sky[1]); key.intensity = 2.8 * light; fill.intensity = 1.2 * light; renderer.render(room, cam); room.remove(group);
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { map: { value: raw.texture } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D map; bool bad(vec3 c) { return any(isnan(c)) || any(isinf(c)); }\nvoid main() { ivec2 at = ivec2(gl_FragCoord.xy); vec3 c = texelFetch(map, at, 0).rgb; for (int i = 1; i < 9 && bad(c); i += 1) c = texelFetch(map, at + ivec2(i, -i), 0).rgb; gl_FragColor = vec4(bad(c) ? vec3(0.02) : clamp(c, 0.0, 1.0), 1.0); }' }));
    plate.frustumCulled = false; renderer.setRenderTarget(this.sheet); renderer.render(plate, cam); renderer.setRenderTarget(was.target); renderer.xr.enabled = was.xr; renderer.shadowMap.autoUpdate = was.shadow;
    plate.geometry.dispose(); plate.material.dispose(); back.geometry.dispose(); back.material.dispose(); raw.dispose(); key.dispose(); rim.dispose(); this.clearStudio();
  }

  /** What stands before the camera for each picture: { group, sky: [middle, edge], light }. The camera sees 1.1 m across at the origin. */
  things(herd) {
    const DAY = ['#e6f1fb', '#8fbce0'], WARM = ['#fff0cf', '#e3b069'], GREEN = ['#eef4d2', '#a9c47a'], group = (...list) => { const g = new THREE.Group(); g.add(...list.filter(Boolean)); return g; };
    const real = (key, tall, turn, { x = 0, y = 0, z = 0, tip = 0, rz = 0 } = {}) => { const m = this.models[key]; if (!m) return null; const o = key === 'hen' || key === 'cow' ? m : m.clone(), g = new THREE.Group(), box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()); o.position.sub(mid); g.add(o); g.scale.setScalar(tall / Math.max(size.x, size.y, size.z)); g.rotation.set(tip, turn, rz); g.position.set(x, y, z); o.traverse((q) => { if (q.isMesh) { q.frustumCulled = false; for (const k of [q.material].flat()) if (k.metalness !== undefined) k.metalness = Math.min(k.metalness, 0.1); } }); return g; };
    const ewe = new Sheep(herd, { kind: 'black', layers: 10, casts: false }); ewe.group.scale.setScalar(0.72); ewe.group.position.set(0.1, -0.47, -0.2); ewe.group.rotation.y = -0.62; ewe.rest(1.2); ewe.turn(0.4, 0.05); ewe.now.joy = 0.7; ewe.settle();
    const sacks = Array.from({ length: 5 }, () => new Sack(this.oneSack ??= new Sack())), wool = new Wool(herd.map, 40), row = (n, size) => { const g = new THREE.Group(); wool.begin(); g.add(wool.mesh); const at = n === 1 ? [[0, 0]] : n === 3 ? [[-0.36, 0], [0.36, 0], [0, 0.16]] : [[-0.42, -0.1], [0.42, -0.1], [-0.21, 0.12], [0.21, 0.12], [0, -0.2]]; at.forEach(([x, z], i) => { const s = sacks[i]; s.show({ x, y: 0, z, yaw: i * 0.7 }, 1); s.top(wool); g.add(s.group); }); wool.end(); g.scale.setScalar(size); g.position.y = -0.31 * size; g.rotation.x = 0.16; return g; };
    const cloud = () => { wool.begin(); for (let i = 0; i < 17; i += 1) { const a = i * 2.4, r = 0.075 * Math.sqrt(i); wool.add(Math.cos(a) * r, Math.sin(a) * r * 0.75 - 0.02, 0.12 - r * 0.4, 0.3 - i * 0.004, i); } wool.end(); const g = group(wool.mesh); g.scale.setScalar(1.15); return g; };
    const cap = woolCap(0.27), leaf = leafPlate(), moon = moonBall(0.36), stars = sprites(8, realStar(), { order: 1, glow: 1 }), pot = made(as('clay', { geometry: turned([[0.001, 0.0], [0.09, 0.004], [0.19, 0.07], [0.225, 0.17], [0.19, 0.27], [0.1, 0.33], [0.092, 0.36], [0.128, 0.395], [0.12, 0.4], [0.08, 0.365]], { across: 34, rows: 16, folds: 1 }), color: '#b0603c', shade: [0.66, 1.08] })); stars.begin(); [[-0.38, 0.32], [0.36, 0.38], [0.44, -0.22], [-0.42, -0.3], [0.08, 0.46]].forEach(([x, y], i) => stars.add(x, y, -0.6, 0.1 + 0.02 * (i % 3), 0.1 + 0.02 * (i % 3), '#eef2ff', 1)); stars.end();
    return {
      photos: [moon.material.uniforms.map.value], keep: { ewe, wool, stars, meshes: [cap, leaf, moon, pot] },
      sheep: () => ({ group: group(ewe.group), sky: DAY, light: 1.5 }), cow: () => ({ group: group(real('cow', 0.92, -0.75, { y: -0.02 })), sky: DAY }), hen: () => ({ group: group(real('hen', 0.8, -0.8, { y: -0.01 })), sky: DAY, light: 1.1 }), one: () => ({ group: group(row(1, 1.45)), sky: WARM }), three: () => ({ group: group(row(3, 0.98)), sky: WARM }), five: () => ({ group: group(row(5, 0.8)), sky: WARM }), wool: () => ({ group: cloud(), sky: WARM, light: 1.5 }),
      mango: () => ({ group: group(real('mango', 0.5, 0.4, { x: -0.19, y: -0.12 }), real('mango', 0.5, 2.2, { x: 0.2, y: -0.13, z: 0.05, rz: 0.4 }), real('mango', 0.5, 1.0, { x: 0.02, y: 0.19, z: -0.12, rz: -0.3 })), sky: GREEN }), book: () => ({ group: group(real('book', 0.78, 0.5, { tip: 0.55 })), sky: DAY, light: 1.1 }), cap: () => { cap.position.set(0, -0.2, 0); cap.rotation.set(0.12, 0.2, 0.06); return { group: group(cap), sky: WARM, light: 1.3 }; }, cup: () => ({ group: group(real('cup', 0.74, 0.5, { tip: 0.3 })), sky: DAY }), leaf: () => { leaf.rotation.x = -0.45; return { group: group(leaf), sky: WARM, light: 1.1 }; },
      moon: () => ({ group: group(moon, stars.mesh), sky: ['#3a50a8', '#131c56'] }), pot: () => { pot.scale.setScalar(1.9); pot.position.set(0, -0.4, 0); pot.rotation.x = 0.14; return { group: group(pot), sky: GREEN }; },
    };
  }
  clearStudio() {
    const k = this.studio?.keep; if (!k) return; this.studio = null; k.ewe.remove(); k.wool.remove(); k.stars.dispose(); for (const o of [...k.meshes, ...Object.values(this.models)]) o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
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
    if (number !== this.number || t < this.last - 0.4) { this.touches = []; for (const s of Object.values(this.over)) s.clear(); this.rangTouch = null; }
    super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); this.sings = step.act === 'whole'; this.pats = step.act === 'bye';
    // Nobody touched it: it comes to nuzzle all the same.
    if (this.pats && !this.touches.length && t >= step.at.alone) this.touches.push({ what: 'black', at: step.at.alone, alone: true });
  }
  touchable(name) { const t = this.last, since = t - (this.touches.filter((p) => p.what === name).at(-1)?.at ?? -9); return this.sings ? t > 1 && since > 1.5 : this.pats ? name === 'black' && t > this.yours && t < this.step.at.alone + 0.2 && !this.touches.length : false; }
  touch(what) { if (this.touchable(what)) this.touches.push({ what, at: this.last }); }
  /** When this one was last touched: Infinity while it was not. */
  touched(what) { return this.touches.filter((p) => p.what === what).at(-1)?.at ?? Infinity; }

  /* ---- each frame ---- */

  /** `head`: where the black sheep's head is, in the room; `beasts`: { name: [x, y, z, size] }, where each can be touched. */
  show(t, dt, { head, beasts }) {
    this.fire.begin(); this.halo.begin(); const E = this.yours, W = this.right, own = this.playing && t > E; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt));
    for (const { name, hit } of this.beasts) { const b = beasts[name], h = hit.object3D; if (b) { h.position.set(b[0], b[1], b[2]); h.scale.set(b[3], b[3], b[3]); } if (b && this.over[name].size && this.touchable(name)) this.halo.add(b[0], b[1], b[2] - 0.2, b[3] * 2.4, b[3] * 2.4, '#ffc65a', 0.45); }
    this.talk(t, null, null, { x: 0.06, y: 2.75, z: -2.42, size: 1.12 }); if (!this.touches.length && this.pats && t > E) this.halo.add(head.x, head.y, head.z - 0.3, 1.5 + 0.12 * Math.sin(t * 4), 1.5 + 0.12 * Math.sin(t * 4), '#ffc65a', 0.4 * after(t, E, 0.5));
    if (this.playing && t > W) { const i = this.step.game.right - 1, big = !this.won.alone; this.burst(t - W - 0.05, A.set(CARD.side + i * CARD.x, CARD.y, CARD.z + 0.05), big ? 60 : 44, 0.62); this.burst(t - W - 1.75, A.set(head.x, head.y - 0.32, head.z + 0.25), big ? 46 : 32, 0.8); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(head, big); } }
    const last = this.touches.at(-1); if (last && t > last.at) { const b = beasts[last.what]; if (b) this.burst(t - last.at, A.set(b[0], b[1] + 0.2, b[2] + 0.2), 26, 0.8); if (this.rangTouch !== last) { this.rangTouch = last; if (t - last.at < 0.5) this.chime(head, false); } }
    this.fire.end(); this.halo.end();
  }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, G = this.step.game, mine = i === G?.right, f = G?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.15, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.5, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01;
    const s = i - 1, x = s * CARD.x, y = CARD.y - 0.3 * (1 - clamp01(up)) - 0.055 * sink - 0.1 * leave + 0.03 * big, z = CARD.z - 0.07 * sink + 0.03 * big;
    group.position.set(x + CARD.side, y, z); group.rotation.set(0, 0, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, size * (1 - 0.13 * sink) * (1 + 0.08 * card.warm + 0.12 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(x + CARD.side, y - 0.045, z); card.hit.object3D.rotation.copy(group.rotation); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink; if (shine > 0.02) this.halo.add(x + CARD.side, y, z - 0.05, 0.85, 0.85, '#ffb02e', 0.7 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % 4) + was.getX(k)) / 4, (3 - Math.floor(f / 4) + was.getY(k)) / 4); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink); const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, size) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 20, size, 1), size = Math.min(...G.cards.map((q) => (one(this.game.names[q], 178)?.step ?? 178) / (ink ? 1.34 : 1.16))), set = one(word, size * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }


  /** The marigold: { won: how many hang there, k: how far the next one has flown, from: where it starts }. */
  garland(t) { const n = this.number, own = n - 2; if (n < 2) return { won: 0, k: 0, from: [0, 0, 0] }; if (!this.playing) return { won: 5, k: 0, from: [0, 0, 0] }; const i = this.step.game.right - 1; return { won: Math.min(5, own), k: this.right < Infinity ? clamp01((t - this.right - 0.35) / 1.4) : 0, from: [CARD.side + i * CARD.x, CARD.y, CARD.z + 0.08] }; }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, G = this.game; if (!G) return null;
    if (this.sings) return { text: G.ask, from: 0.9, to: this.step.words[0][1] - 0.5 };
    if (this.pats) { const p = this.touches[0]; return p ? { text: G.yes, from: p.at + 0.2, to: p.at + 3.2 } : t > E ? { text: G.ask, from: E + 0.05, to: Infinity } : null; }
    if (!this.playing) return null; if (t >= W) return { text: G.yes, from: W + 0.12, to: this.long - 0.15 }; const X = this.wrong; return t >= X && t < X + 3.0 ? { text: G.wrong, from: X + 0.1, to: X + 3.0 } : { text: G.ask, from: t >= X ? X + 3.0 : E + 0.15, to: Infinity };
  }

  remove() { super.remove(); for (const b of this.beasts) b.hit.remove(); this.clearStudio(); this.oneSack?.body.geometry.dispose(); this.sheet.dispose(); this.faceOn.dispose(); }
}

