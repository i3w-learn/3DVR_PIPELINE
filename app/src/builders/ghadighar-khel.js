/**
 * The game of the rhyme (Hickory Dickory Dock): "Wake the brass stars".
 *
 * After each line one thing is asked, and three round cards rise in one straight row on the free side of the clock, each a picture and one
 * word, so a child who cannot read can play; they stand before nobody. The right one sends a golden star to the cornice of the clock, where five
 * dull ones wait: five lines, five stars. In the whole song whoever is touched hops or claps; in the evening the clock itself answers a touch, with gold dust.
 *
 * It is the game of the magic words, the feelings, the star and the sheep (jadukhel.js: what is remembered, how a card is chosen, the bubble,
 * sparkles, bells). Nobody has to play: the right card lights by itself. The pictures are photographs, taken once, of the lesson's own clock,
 * mouse, cat and hall and of real models. Every sentence comes from GAME in tools/build/rhymehickory.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { facing } from './ghadighar-mouse.js';
import { DIAL, TOP } from './ghadighar-clock.js';
import { F, HOLE, ROOM } from './ghadighar-place.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over), during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };
/** The cards: a straight row over the heads of the children, left of the clock, flat to the child. The middle of the row goes with the view (`at`). */
export const CARD = { x: 0.455, y: 1.965, z: -1.42, r: 0.165, mid: -0.37 };
const RISE = 0.7, INK = '#4a2211', CELL = 384, A = new THREE.Vector3();
const PICTURES = ['clock', 'ball', 'flower', 'mouse', 'cat', 'elephant', 'h1', 'h3', 'h6', 'down', 'up', 'cup', 'hole', 'nest', 'pond'];

export class HallKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } });
    this.sheet = new THREE.WebGLRenderTarget(CELL * 4, CELL * 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.LinearSRGBColorSpace }); this.sheet.texture.anisotropy = 4;
    this.faceOn = new THREE.MeshBasicMaterial({ map: this.sheet.texture, fog: false, toneMapped: false }); this.touches = []; this.models = {}; this.waits = 5; this.at = CARD.mid;
    const loader = new THREE.GLTFLoader(), draco = el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    for (const [key, id] of [['ball', 'realredball'], ['flower', 'reallotus'], ['elephant', 'realelephant'], ['cup', 'realteacup'], ['nest', 'realnest']]) loader.load(`assets/models/${id}.glb`, ({ scene }) => { this.models[key] = scene; this.waits -= 1; }, undefined, (e) => { this.waits -= 1; console.error('[ghadighar-khel] could not load', id, e); });
    this.over = {}; this.friends = ['girl', 'boy', 'dadi', 'mouse', 'cat', 'clock'].map((name) => ({ name, hit: this.target(() => this.touchable(name), (this.over[name] = new Set()), () => this.touch(name), 1, 1, ['friend', name]) }));
  }

  /* ---- the photographs ---- */

  /** `clock`, `mouse`, `cat`, `hall`: the lesson's own; they are borrowed for one moment, and the next tick puts them back. */
  portraits(scene, renderer, { clock, mouse, cat, set }) {
    if (this.done || this.waits > 0 || !scene.environment) return; this.done = true; const room = new THREE.Scene(), raw = new THREE.WebGLRenderTarget(CELL * 4, CELL * 4, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.LinearSRGBColorSpace }), cam = new THREE.PerspectiveCamera(16, 1, 0.1, 30), key = new THREE.DirectionalLight('#fff0d8', 2.6), fill = new THREE.HemisphereLight('#e6e6ff', '#c79a78', 1.3), rim = new THREE.DirectionalLight('#ffe2b4', 1.5);
    key.position.set(-2.4, 3, 4); rim.position.set(3, 2, -2); room.add(key, fill, rim); room.environment = scene.environment; room.environmentIntensity = 0.45; cam.position.set(0, 0, 4); cam.updateMatrixWorld(true);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform vec3 a; uniform vec3 b;\nvoid main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.0, 0.13, length(vUv - vec2(-0.015, 0.02)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.position.z = -4; back.renderOrder = -30; room.add(back);
    const was = { target: renderer.getRenderTarget(), xr: renderer.xr.enabled, shadow: renderer.shadowMap.autoUpdate }; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; const shots = this.things({ clock, mouse, cat }), far = new THREE.PerspectiveCamera(16, 1, 0.1, 60);
    PICTURES.forEach((name, i) => {
      raw.viewport.set((i % 4) * CELL, (3 - Math.floor(i / 4)) * CELL, CELL, CELL); raw.scissor.copy(raw.viewport); raw.scissorTest = true; renderer.setRenderTarget(raw);
      if (name === 'hole') { const o = set.position; far.position.set(HOLE.x + 0.34 + o.x, F + 0.3, ROOM.back + 1.75 + o.z); far.lookAt(HOLE.x + o.x, F + 0.15, ROOM.back + o.z); far.updateMatrixWorld(true); const hide = [mouse.group]; hide.forEach((g) => { g.visible = false; }); renderer.render(scene, far); hide.forEach((g) => { g.visible = true; }); return; }
      const { group, sky, light = 1, home } = shots[name](); if (!group) return; room.add(group); group.updateMatrixWorld(true); back.material.uniforms.a.value.set(sky[0]); back.material.uniforms.b.value.set(sky[1]); key.intensity = 2.6 * light; fill.intensity = 1.3 * light; renderer.render(room, cam); room.remove(group); home?.();
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { map: { value: raw.texture } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D map; bool bad(vec3 c) { return any(isnan(c)) || any(isinf(c)); }\nvoid main() { ivec2 at = ivec2(gl_FragCoord.xy); vec3 c = texelFetch(map, at, 0).rgb; for (int i = 1; i < 9 && bad(c); i += 1) c = texelFetch(map, at + ivec2(i, -i), 0).rgb; gl_FragColor = vec4(bad(c) ? vec3(0.02) : clamp(c, 0.0, 1.0), 1.0); }' }));
    plate.frustumCulled = false; renderer.setRenderTarget(this.sheet); renderer.render(plate, cam); renderer.setRenderTarget(was.target); renderer.xr.enabled = was.xr; renderer.shadowMap.autoUpdate = was.shadow;
    plate.geometry.dispose(); plate.material.dispose(); back.geometry.dispose(); back.material.dispose(); raw.dispose(); key.dispose(); rim.dispose(); this.clearStudio();
  }

  /** What stands before the camera for each picture: { group, sky: [middle, edge], light, home }. The camera sees 1.1 m across at the origin. */
  things({ clock, mouse, cat }) {
    const DAY = ['#e9f2fa', '#93bede'], WARM = ['#fff2d4', '#e6b56e'], GREEN = ['#eef4d2', '#a9c47a'], group = (...list) => { const g = new THREE.Group(); g.add(...list.filter(Boolean)); return g; };
    const real = (key, tall, turn, { x = 0, y = 0, z = 0, tip = 0 } = {}) => { const m = this.models[key]; if (!m) return null; const o = m.parent && !m.parent.isScene ? m.clone() : m, g = new THREE.Group(), box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()); o.position.sub(mid); g.add(o); g.scale.setScalar(tall / Math.max(size.x, size.y, size.z)); g.rotation.set(tip, turn, 0); g.position.set(x, y, z); o.traverse((q) => { if (q.isMesh) { q.frustumCulled = false; for (const k of [q.material].flat()) if (k.metalness !== undefined) k.metalness = Math.min(k.metalness, 0.1); } }); return g; };
    /** The lesson's own things in the studio: `size` of all, `x`, `y` where the middle lies. And home again. */
    const own = (list, size, x, y, turn = 0) => { const keep = list.map((o) => [o, o.parent, o.position.clone(), o.quaternion.clone(), o.scale.clone()]), g = group(...list); g.scale.setScalar(size); g.position.set(x * size, y * size, 0); g.rotation.y = turn; return { group: g, home: () => keep.forEach(([o, p, a, q, s]) => { if (p) p.add(o); else o.removeFromParent(); o.position.copy(a); o.quaternion.copy(q); o.scale.copy(s); }) }; };
    const stand = (yaw, p = [0, 0, 0], n = [0, 1, 0], f = null, act = null) => { const s = { p, n, f: f ?? facing(yaw), sit: f ? 0 : 1, yaw }, V = (a) => new THREE.Vector3(...a), at = () => ({ p: V(s.p), n: V(s.n), f: V(s.f), sit: s.sit, run: 0, gone: 0, air: 0 }); mouse.grow(1); mouse.rest(); mouse.spin = null; mouse.stand({ at }, 2.2); mouse.want.joy = 0.7; act?.(mouse); const g = mouse.ground; mouse.ground = null; mouse.settle(); mouse.ground = g; return mouse.group; };
    const face = (hours) => () => { clock.show({ hours, swing: 0 }); const o = own([clock.group], 1.86, 0, -DIAL.y); clock.group.position.set(0, 0, -0.1); return { ...o, sky: WARM, light: 1.15 }; };
    const whole = (act) => { clock.show({ hours: 10 + 10 / 60, swing: 0.6 }); return act; };
    return {
      clock: () => { whole(); const o = own([clock.group], 0.42, 0, -1.2, 0.35); clock.group.position.set(0, 0, 0); return { ...o, sky: DAY, light: 1.3 }; }, h1: face(1), h3: face(3), h6: face(6),
      mouse: () => { const m = stand(0.35), o = own([m], 4.0, 0.0, -0.125); return { ...o, sky: DAY, light: 1.2 }; }, cat: () => { cat.show({ clock: 1, lift: 1, wake: [1, 1], turn: 0.1, joy: 1 }); const o = own([cat.group], 2.0, 0, -0.1); cat.group.position.set(0, 0, 0); o.group.rotation.x = 0.2; return { ...o, sky: DAY, light: 1.25 }; },
      ball: () => ({ group: group(real('ball', 0.72, 0.4)), sky: DAY, light: 1.1 }), flower: () => ({ group: group(real('flower', 0.92, 0.3, { tip: 0.5 })), sky: GREEN, light: 1.15 }), elephant: () => ({ group: group(real('elephant', 0.98, 0.75, { y: -0.02 })), sky: DAY, light: 1.35 }),
      // The mouse up on the crown; at the foot of the clock; and in a cup.
      up: () => { whole(); const m = stand(0.1, [-0.02, TOP, 0.33], [0, 1, 0], null, (q) => { q.want.tall = 0.6; q.hand(0, 0.075, 0.185, 0.04, [0.3, 1, 0.1], [0, 0, 1], { fan: 0.2 }); }); m.scale.setScalar(1.75); const o = own([clock.group, m], 0.86, 0, -TOP - 0.06); clock.group.position.set(0, 0, 0); return { ...o, sky: DAY, light: 1.25 }; },
      down: () => { whole(); const m = stand(-0.25, [-0.02, 0, 0.42]); m.scale.setScalar(1.75); const floor = still(new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a4472f', roughness: 0.9 }))), o = own([clock.group, m, floor], 0.9, 0, -0.42); clock.group.position.set(0, 0, 0); o.group.rotation.x = 0.14; const home = o.home; return { ...o, home: () => { home(); floor.geometry.dispose(); floor.material.dispose(); }, sky: WARM, light: 1.25 }; },
      cup: () => { const m = stand(0.1, [0, 0.02, 0]), c = real('cup', 1, -0.5), o = own([m], 2.7, 0, -0.135); if (c) { c.scale.setScalar(1); const b = new THREE.Box3().setFromObject(c), w = b.getSize(new THREE.Vector3()).x; c.scale.setScalar(0.3 / w); c.position.set(0, 0.03, 0); o.group.add(c); } o.group.rotation.x = 0.12; return { ...o, home: () => { if (c) o.group.remove(c); o.home(); }, sky: WARM, light: 1.2 }; },
      nest: () => ({ group: group(real('nest', 0.92, 0.4, { tip: 0.45 })), sky: GREEN, light: 1.3 }),
      pond: () => { const w = still(new THREE.Mesh(new THREE.CircleGeometry(0.62, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f7f97', roughness: 0.08, metalness: 0 }))), rim_ = made(as('clay', { geometry: new THREE.TorusGeometry(0.62, 0.05, 8, 48).rotateX(Math.PI / 2), color: '#8b9a4e' })), leaf = (x, z, r) => still(new THREE.Mesh(new THREE.CircleGeometry(r, 24, 0.3, 5.7).rotateX(-Math.PI / 2).translate(x, 0.012, z), new THREE.MeshStandardMaterial({ color: '#4d8a3f', roughness: 0.6 }))), g = group(w, rim_, leaf(-0.28, 0.2, 0.13), leaf(0.3, 0.26, 0.11), leaf(0.24, -0.26, 0.12), real('flower', 0.4, 0.4, { x: -0.04, y: 0.07, z: -0.02 })), o = group(g); g.rotation.x = 0.72; g.scale.setScalar(0.72); this.pondOwn = g; return { group: o, sky: GREEN, light: 1.1 }; },
    };
  }
  clearStudio() { for (const o of [...Object.values(this.models), this.pondOwn].filter(Boolean)) o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); for (const s of [m.material].flat()) { for (const n of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) s[n]?.dispose?.(); if (!s.userData?.shared) s.dispose?.(); } } }); this.models = {}; this.pondOwn = null; }

  /* ---- the cards ---- */

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 32), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#ffe9bd' }),
      ...as('wood', { geometry: softBox(0.39, 0.138, 0.024, 0.011), matrix: place(0, -r - 0.05, -0.006), color: '#8a5230' }), ...as('painted', { geometry: softBox(0.37, 0.118, 0.018, 0.008), matrix: place(0, -r - 0.05, 0.004), color: '#fff6e2' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.032, r + 0.032, 0.008, 40).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, back.material) : back; Object.assign(board.userData, back.userData); board.userData.castShadow = false;
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), this.faceOn)), text = sheet(768, 240, 0.355, 0.111, 4), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color: '#a08c86', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; group.add(board, face, text.mesh, glow, pale); group.visible = false; this.root.add(group);
      const card = { i, group, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(() => this.open(i), card.over, () => this.choose(i), 0.4, 0.54, ['card', i]); this.cards.push(card);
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
    // Nobody touched it: the clock sends out its dust all the same.
    if (this.pats && !this.touches.length && t >= step.at.alone) this.touches.push({ what: 'clock', at: step.at.alone, alone: true });
  }
  touchable(name) { const t = this.last, since = t - (this.touches.filter((p) => p.what === name).at(-1)?.at ?? -9); return this.sings ? name !== 'clock' && t > 1 && since > 1.9 : this.pats ? name === 'clock' && t > this.yours && t < this.step.at.alone + 0.2 && !this.touches.length : false; }
  touch(what) { if (this.touchable(what)) this.touches.push({ what, at: this.last }); }
  /** When this one was last touched: Infinity while it was not. */
  touched(what) { return this.touches.filter((p) => p.what === what).at(-1)?.at ?? Infinity; }

  /* ---- each frame ---- */

  /** `friends`: { name: [x, y, z, wide, tall] } in the room, where each can be touched; `to`: where this step's star has its place. */
  show(t, dt, { friends, to }) {
    this.fire.begin(); this.halo.begin(); const E = this.yours, W = this.right, own = this.playing && t > E; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt));
    for (const { name, hit } of this.friends) { const b = friends[name], h = hit.object3D; if (b) { h.position.set(b[0], b[1], b[2]); h.scale.set(b[3], b[4], 1); } if (b && this.over[name].size && this.touchable(name)) this.halo.add(b[0], b[1], b[2] - 0.2, b[3] * 2.2, b[4] * 1.7, '#ffc65a', 0.45); }
    this.talk(t, null, null, this.sings || this.pats ? { x: -0.55, y: 2.55, z: -2.3, size: 1.0 } : { x: this.at * 1.56, y: 2.74, z: -2.42, size: 1.08 }); const c = friends.clock; if (c && !this.touches.length && this.pats && t > E) this.halo.add(c[0], c[1], c[2] - 0.5, 1.7 + 0.12 * Math.sin(t * 4), 2.9 + 0.12 * Math.sin(t * 4), '#ffc65a', 0.4 * after(t, E, 0.5));
    if (this.playing && t > W) { const i = this.step.game.right - 1, big = !this.won.alone; this.burst(t - W - 0.05, A.set(this.at + i * CARD.x, CARD.y, CARD.z + 0.05), big ? 60 : 44, 0.62); this.burst(t - W - 1.8, A.set(...to), big ? 46 : 32, 0.7); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A.set(...to), big); } }
    const last = this.touches.at(-1); if (last && t > last.at) { const b = friends[last.what]; if (b && last.what !== 'clock') this.burst(t - last.at, A.set(b[0], b[1] + 0.2, b[2] + 0.2), 26, 0.7); if (this.rangTouch !== last) { this.rangTouch = last; if (t - last.at < 0.5) this.chime(A.set(b?.[0] ?? 0, b?.[1] ?? 1.5, b?.[2] ?? -2), false); } }
    this.fire.end(); this.halo.end();
  }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, G = this.step.game, mine = i === G?.right, f = G?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.15, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.5, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01;
    const x = this.at + (i - 1) * CARD.x, y = CARD.y - 0.3 * (1 - clamp01(up)) - 0.055 * sink - 0.1 * leave + 0.03 * big, z = CARD.z - 0.07 * sink + 0.03 * big;
    group.position.set(x, y, z); group.rotation.set(0, 0, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, size * (1 - 0.13 * sink) * (1 + 0.08 * card.warm + 0.12 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - 0.045, z); card.hit.object3D.rotation.copy(group.rotation); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink; if (shine > 0.02) this.halo.add(x, y, z - 0.05, 0.85, 0.85, '#ffb02e', 0.7 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % 4) + was.getX(k)) / 4, (3 - Math.floor(f / 4) + was.getY(k)) / 4); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink); const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 20, s, 1), least = Math.min(...G.cards.map((q) => (one(this.game.names[q], 178)?.step ?? 178) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** The stars: { won: how many are awake, k: how far the next one has flown, from: where it starts, in the room }. */
  stars(t) { const n = this.number, own = n - 2; if (n < 2) return { won: 0, k: 0, from: null }; if (!this.playing) return { won: 5, k: 0, from: null }; const i = this.step.game.right - 1; return { won: Math.min(5, own), k: this.right < Infinity ? clamp01((t - this.right - 0.35) / 1.4) : 0, from: [this.at + i * CARD.x, CARD.y, CARD.z + 0.08] }; }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, G = this.game; if (!G) return null;
    if (this.sings) return { text: G.ask, from: 0.9, to: this.step.words[0][1] - 0.5 };
    if (this.pats) { const p = this.touches[0]; return p ? { text: G.yes, from: p.at + 0.2, to: this.long - 0.6 } : t > E ? { text: G.ask, from: E + 0.05, to: Infinity } : null; }
    if (!this.playing) return null; if (t >= W) return { text: G.yes, from: W + 0.12, to: this.long - 0.15 }; const X = this.wrong; return t >= X && t < X + 3.0 ? { text: G.wrong, from: X + 0.1, to: X + 3.0 } : { text: G.ask, from: t >= X ? X + 3.0 : E + 0.15, to: Infinity };
  }

  remove() { super.remove(); for (const b of this.friends) b.hit.remove(); this.clearStudio(); this.sheet.dispose(); this.faceOn.dispose(); }
}
