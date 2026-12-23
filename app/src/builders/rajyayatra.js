/**
 * "States of India" as a journey (tools/build/states.js): one child with a
 * yellow backpack goes round India on a little toy train.
 *
 *   rajyayatra   one plain page (its tint goes from state to state), a pale
 *                round of light, a line of rails across the picture, and one
 *                low round stand close by. On each step the train brings the
 *                child in from the left; the child hops down; and on the stand
 *                stands ONE small toy scene: the one special thing the voice
 *                names, doing what it is known for
 *
 *   1  the train runs right across; twenty-eight plain tiles; eight turn over
 *   2  RAJASTHAN     dunes spread, two camels walk and leave footprints
 *   3  GUJARAT       a lion and a lioness; the Gir forest rises; a yawn
 *   4  MAHARASHTRA   a mango tree, a basket that fills, a juicy bite
 *   5  KERALA        palm after palm, and a long boat under them
 *   6  ODISHA        turtles come up the beach: one, five, a crowd
 *   7  WEST BENGAL   a tiger among mangroves wades in and swims
 *   8  ASSAM         a rhinoceros in tall grass, a white bird, a horn that gleams
 *   9  PUNJAB        wheat grows, a farmer carries a sheaf, a heap of grain
 *   10 the eight names, lit one after another; the child asks
 *
 * NO MAP AND NO FLAG is drawn here, on purpose: borders drawn by hand would be
 * wrong somewhere. The tiles are plain coloured squares.
 *
 * WHEN each thing happens comes from the builder (`times`), a table for each of
 * the four languages, because a word comes at another second in each. All of it
 * runs on the step's own clock (lesson-seconds.js), so every headset shows the
 * same moment and Pause holds it. The parts are in rajyayatra-parts.js, the
 * animals in rajyayatra-animals.js, the people in rajyayatra-folk.js.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { seeded } from './random.js';
import { mergeParts, place, rod } from './terrain.js';
import { NAMES, animal, eyes, lie, LIE, look as turnHead, openMouth, rest as restPet, swim, walk } from './rajyayatra-animals.js';
import { armTo, cheer, clap, gaze, look, makePerson, rest, stride, wave } from './rajyayatra-folk.js';
import {
  STAND, TAU, ball, basket, bell, clamp, dryTree, during, egret, grainHeap, grassClump, group, hindiCard, longBoat, makeGround, makeTrack, makeTrain, makeWater,
  mango, mangoTree, mangrove, mix, palm, plateGeometry, pop, ramp, sheaf, smilingSun, smooth, solid, solidWord, turtleCrowd, wheatParts,
} from './rajyayatra-parts.js';

/** The line of rails: how far back, how high. */
const RAIL = { y: STAND.y + 0.02, z: -3.42 };
/** Where the child stands to look, on the stand's own measures; and how big the child is. */
const SPOT = { x: -1.55, z: 0.1 };
const KID = 0.74;
/** The name of the state: one place, one letter height. */
const NAME = { x: 0, y: 2.32, z: -2.9, tall: 0.25, card: 0.29 };
const INK = '#2c4fb3', INK_SIDE = '#16296b';
/** The page's tint on each step, and the paler round of light. */
const PAGE = ['', '#cfe6f7', '#ffe0ac', '#e4ecc0', '#ffdcc0', '#c6ebe6', '#d3e5fb', '#cdeadb', '#dcefc4', '#cfeaf6', '#cfe6f7'];
const TILES = ['#ef5b5b', '#f79a3e', '#ffd04a', '#6cc56a', '#38b6b0', '#4d8fe6', '#a678de'];
/** The eight states in the order of the lesson: the small thing on its tile. */
const EIGHT = ['camel', 'lion', 'mango', 'palm', 'turtle', 'tiger', 'rhino', 'wheat'];

const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const inside = (x, z, k = 0.93) => (x / STAND.rx) ** 2 + (z / STAND.rz) ** 2 < k * k;
/** Coming to a stop: fast at first, then slower. */
const slow = (k) => 1 - (1 - clamp(k, 0, 1)) ** 2;
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
/** Unlit and always the same colour: the page and the round of light. */
const flat = (color) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, depthWrite: false });
const hush = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };

let sparkle = null;
function glint() {
  if (!sparkle) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    for (const [w, h] of [[128, 9], [9, 128], [44, 44]]) {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, Math.max(w, h) / 2);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(64 - w / 2, 64 - h / 2, w, h);
    }
    sparkle = new THREE.CanvasTexture(c);
  }
  return hush(new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkle, transparent: true, depthWrite: false, toneMapped: false })));
}

/* -------------------------------------------------------- the eight scenes -- */

/**
 * Each makes its scene once and gives back { root, play(t, w, T, me) }: `t`
 * seconds into the step, `w` the moments of its words, `T` the lesson's clock.
 * What `play` gives back tells the child what to do.
 */
const SCENES = {
  2() {
    const bump = (x, z, a, b, wide, deep, tall) => tall * Math.exp(-(((x - a) / wide) ** 2) - (((z - b) / deep) ** 2));
    const h = (x, z) => 0.03 + bump(x, z, -0.75, -0.55, 0.62, 0.24, 0.3) + bump(x, z, 0.55, -0.6, 0.75, 0.22, 0.4) + bump(x, z, 1.55, -0.3, 0.5, 0.26, 0.2) + bump(x, z, 0.1, 0.62, 0.9, 0.16, 0.07) + 0.012 * Math.sin(x * 9 + z * 16);
    const ground = makeGround(h, (x, z, y) => (Math.sin(x * 9 + z * 16) > 0.55 ? '#f0b748' : y > 0.2 ? '#ffd57c' : '#f8c65e'), { rings: 22, around: 90 });
    const sun = smilingSun();
    sun.root.position.set(1.98, 1.8, -0.75);
    const prints = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 5), new THREE.MeshStandardMaterial({ toneMapped: false, color: '#b97e2a', roughness: 1 }), 64);
    prints.frustumCulled = false; hush(prints);
    const root = group(ground, sun.root, prints);
    const HERD = [{ name: 'camel', from: 0.66, to: -0.2, z: 0.2, s: 0.9 }, { name: 'camel2', from: 1.7, to: 0.98, z: -0.12, s: 0.84 }];
    return {
      root,
      play(t, w, T, me) {
        const k = mix(0.25, 1, ramp(t, w.desert - 0.1, w.desert + 1));
        ground.scale.set(k, k, k); ground.visible = t > w.desert - 0.1;
        sun.root.scale.setScalar(1.05 * pop(t, w.desert + 0.3)); sun.rays.rotation.z = T * 0.35;
        sun.root.position.y = 1.8 + 0.02 * Math.sin(T * 1.4);
        let n = 0;
        HERD.forEach((c, i) => {
          const at = w.camels - 0.1 + i * 0.35, size = pop(t, at, 0.45);
          const pet = me.pet(c.name, root, T, i * 2);
          pet.root.visible = size > 0;
          const start = at + 0.35, long = 7.9 - start;
          const u = clamp((t - start) / long, 0, 1), x = mix(c.from, c.to, u), going = during(t, start, start + long, 0.3);
          pet.root.position.set(x, h(x, c.z), c.z); pet.root.rotation.y = -Math.PI / 2 + 0.3 - i * 0.05; pet.root.scale.setScalar(Math.max(0.001, c.s * size));
          walk(pet, (c.from - x) / 0.42 + i * 0.4, 0.75 * going, 0.36);
          // At the end each turns its long neck to the child in front.
          turnHead(pet, 0.55 * ramp(t, 7.4, 8.2) + 0.12 * Math.sin(T * 0.8 + i), 0.05);
          for (let j = 0; j < 14; j += 1) {
            const back = c.from + 0.38 - j * 0.1;
            if (size < 1 || x > back - 0.1) continue;
            const z = c.z + 0.2 + (j % 2 ? 0.055 : -0.055);
            if (!inside(back, z, 0.96)) continue;
            prints.setMatrixAt(n, M.compose(V.set(back, h(back, z) + 0.004, z), Q.identity(), S.set(0.042, 0.007, 0.028))); n += 1;
          }
        });
        prints.count = n; prints.instanceMatrix.needsUpdate = true;
        return { look: [0.8, 0.25], joy: [5.4, 7.2] };
      },
    };
  },

  3() {
    const h = (x, z) => 0.035 + 0.012 * Math.sin(x * 4) * Math.cos(z * 5);
    const ground = makeGround(h, (x, z) => (Math.sin(x * 7.3 + z * 11) + Math.sin(z * 17 - x * 4) > 0.9 ? '#b9c25c' : '#cdd16f'));
    const root = group(ground);
    const FOREST = [[0.95, -0.42, 1.62, 0], [-0.55, -0.55, 1.28, 1], [0.18, -0.6, 1.42, 2], [1.68, -0.22, 1.2, 3], [-1.12, -0.42, 1.05, 4]];
    const trees = FOREST.map(([x, z, s, i]) => { const tree = dryTree(i + 3); tree.position.set(x, 0.02, z); tree.userData.s = s; root.add(tree); return tree; });
    const tufts = [[-0.95, 0.42], [-0.3, 0.6], [0.6, 0.63], [1.35, 0.44], [1.75, 0.1]].map(([x, z], i) => { const g = grassClump(i + 40, 0.17, ['#c9b84a', '#dcc95c', '#aab04a'], 9, 0.13); g.position.set(x, 0.03, z); root.add(g); return g; });
    return {
      root,
      play(t, w, T, me) {
        const g = ramp(t, w.ground, w.ground + 0.6);
        ground.scale.set(mix(0.3, 1, g), g || 0.001, mix(0.3, 1, g));
        tufts.forEach((o, i) => { o.scale.setScalar(Math.max(0.001, pop(t, w.ground + 0.3 + i * 0.06))); o.rotation.z = 0.06 * Math.sin(T * 1.7 + i); });
        trees.forEach((tree, i) => {
          const s = tree.userData.s * pop(t, i ? w.forest + (i - 1) * 0.28 : Math.min(w.lion - 0.1, w.forest), 0.6);
          tree.visible = s > 0; tree.scale.setScalar(Math.max(0.001, s)); tree.rotation.z = 0.014 * Math.sin(T * 1.1 + i);
        });
        const lion = me.pet('lion', root, T), mate = me.pet('lioness', root, T, 2.2);
        const a = pop(t, w.lion - 0.05), b = pop(t, w.lion + 0.4);
        const S1 = 1.36, S2 = 1.2;
        lion.root.visible = a > 0; mate.root.visible = b > 0;
        lie(lion); lie(mate);
        lion.root.position.set(0.3, 0.03, 0.0); lion.root.rotation.y = -0.62; lion.root.scale.setScalar(Math.max(0.001, S1 * a));
        mate.root.position.set(1.28, 0.03, -0.02); mate.root.rotation.y = -0.5; mate.root.scale.setScalar(Math.max(0.001, S2 * b));
        // The yawn that is nearly a roar: mouth wide, eyes shut, the mane shakes.
        const roar = during(t, w.roar, w.roar + 1.9, 0.45);
        turnHead(lion, 0.28 * (1 - roar), 0.05 + 0.42 * roar);
        openMouth(lion, roar); if (roar > 0.35) eyes(lion, false);
        lion.mane.rotation.z = 0.05 * roar * Math.sin(T * 13);
        lion.mane.scale.setScalar(1 + 0.05 * roar);
        turnHead(mate, 0.1 - 0.35 * roar, 0.02);
        return { look: [0.75, 0.1], joy: [w.roar + 1.7, w.roar + 3], gasp: [w.roar + 0.1, w.roar + 1.6] };
      },
    };
  },

  4() {
    const ground = makeGround(() => 0.03, (x, z) => (Math.sin(x * 6 + z * 13) > 0.8 ? '#8cc957' : '#9ed566'));
    const { tree, spots } = mangoTree();
    const AT = [0.82, 0.02, -0.18];
    tree.position.set(...AT);
    const pot = basket();
    pot.position.set(-0.4, 0.03, 0.22);
    const root = group(ground, tree, pot);
    const hang = spots.map(([x, y, z], i) => { const m = mango(); m.userData.home = new THREE.Vector3(AT[0] + x, AT[1] + y, AT[2] + z); root.add(m); m.rotation.y = i; return m; });
    // Nine drop into the basket, in this order; two layers.
    const PICK = [2, 7, 0, 9, 4, 6, 12, 3, 10];
    const LAY = [[-0.13, 0.14, 0.05], [0.02, 0.14, 0.1], [0.14, 0.14, 0.02], [-0.06, 0.14, -0.1], [0.08, 0.14, -0.1], [-0.08, 0.25, 0.05], [0.08, 0.25, 0.05], [0.0, 0.26, -0.07], [0.0, 0.34, 0.03]];
    const fly = PICK.map((n, i) => { const m = mango(); m.userData = { ...m.userData, n, lay: new THREE.Vector3(pot.position.x + LAY[i][0], 0.1 + LAY[i][1] * 1.3 + 0.12, pot.position.z + LAY[i][2]), tilt: (i % 2 ? 1 : -1) * (0.9 + 0.1 * i) }; root.add(m); return m; });
    const size = 0.24;
    return {
      root,
      play(t, w, T) {
        const g = ramp(t, 0.1, 0.8);
        ground.scale.set(mix(0.3, 1, g), Math.max(0.001, g), mix(0.3, 1, g));
        tree.scale.setScalar(Math.max(0.001, pop(t, 0.35, 0.65))); tree.rotation.z = 0.01 * Math.sin(T * 1.2);
        pot.scale.setScalar(Math.max(0.001, 1.32 * pop(t, w.mangoes + 0.9)));
        const first = w.mangoes + 1.5, gap = 0.3;
        hang.forEach((m, i) => {
          const order = PICK.indexOf(i), gone = order >= 0 && t >= first + order * gap;
          const s = size * pop(t, w.mangoes - 0.1 + i * 0.045, 0.45) * (1 + 0.12 * bell(t, w.mangoes + 0.8, w.mangoes + 1.5));
          m.visible = s > 0 && !gone; m.scale.setScalar(Math.max(0.001, s));
          m.position.copy(m.userData.home); m.rotation.z = 0.07 * Math.sin(T * 1.6 + i);
        });
        fly.forEach((m, i) => {
          const from = first + i * gap, u = clamp((t - from) / 0.6, 0, 1);
          m.visible = t >= from; m.scale.setScalar(size);
          m.position.lerpVectors(hang[m.userData.n].userData.home, m.userData.lay, u); m.position.y += 0.42 * Math.sin(Math.PI * u) * (1 - u * 0.4);
          m.rotation.set(0, i, m.userData.tilt * u);
        });
        return { look: [0.75, 0.3], mango: [w.mangoes + 2.3, w.mangoes + 3.7] };
      },
    };
  },

  5() {
    // The land at the back, the still blue backwater along the front.
    const shore = (x) => 0.12 + 0.05 * Math.sin(x * 2.6);
    const h = (x, z) => 0.075 - 0.11 * smooth((z - shore(x) + 0.07) / 0.1);
    const ground = makeGround(h, (x, z) => (z > shore(x) - 0.05 ? '#f2dc9c' : Math.sin(x * 8 + z * 14) > 0.75 ? '#7cc25a' : '#8fd06a'), { rings: 24 });
    const water = makeWater('#3aa9de', { y: 0.032, ripples: [[-1.0, 0.36, 0.16], [-0.2, 0.62, 0.2], [0.7, 0.33, 0.17], [1.25, 0.42, 0.13], [0.45, 0.64, 0.14]] });
    const root = group(ground, water.root);
    // Tall ones to the sides, shorter under the name.
    const GROVE = [[0.42, -0.1, 1.24], [0.98, -0.14, 1.46], [-0.42, -0.12, 1.24], [-1.2, -0.3, 1.72], [1.42, -0.1, 1.4], [0.0, -0.3, 1.3], [0.84, -0.38, 1.36], [-1.55, -0.4, 1.56], [1.27, -0.42, 1.86], [-0.74, -0.5, 1.4], [0.42, -0.55, 1.34]];
    const palms = GROVE.map(([x, z, s], i) => { const p = palm(i); p.position.set(x, 0.05, z); p.rotation.y = i * 1.9; p.userData.s = s; root.add(p); return p; });
    const boat = longBoat(), man = makePerson({ skin: '#a8703f', top: '#ffffff', trim: '#e2a11c', legs: '#ffffff', shoe: '#8a5a34', hair: 'short', nose: '#93602f' });
    man.group.scale.setScalar(0.5); man.group.position.set(-0.52, 0.01, 0); man.group.rotation.y = 0.35;
    const pole = solid([rod([0, -0.5, 0], [0, 0.62, 0], 0.012, '#c99a5c', 8)]);
    const ferry = group(boat, man.group, pole);
    root.add(ferry);
    return {
      root,
      play(t, w, T) {
        const g = ramp(t, 0.1, 0.8);
        ground.visible = water.root.visible = g > 0; ground.scale.set(mix(0.3, 1, g), Math.max(0.001, g), mix(0.3, 1, g)); water.root.scale.set(mix(0.3, 1, g), 1, mix(0.3, 1, g));
        water.drift(T);
        palms.forEach((p, i) => { const s = p.userData.s * pop(t, w.many - 0.1 + i * 0.27, 0.6); p.visible = s > 0; p.scale.setScalar(Math.max(0.001, s)); p.rotation.z = 0.025 * Math.sin(T * 1.2 + i * 1.3); });
        const at = w.many + 1.2, u = smooth((t - at) / (8.3 - at)), x = mix(1.0, -0.12, u);
        ferry.scale.setScalar(Math.max(0.001, 1.06 * pop(t, at - 0.3)));
        ferry.position.set(x, 0.06 + 0.008 * Math.sin(T * 1.8), 0.4); ferry.rotation.set(0.02 * Math.sin(T * 1.5), Math.PI, 0);
        man.group.rotation.y = Math.PI - 0.2;
        rest(man, T + 1);
        const push = 0.5 + 0.5 * Math.sin(T * 1.7);
        armTo(man, 0, -0.16, 0.3 - 0.08 * push, 0.2, 1); armTo(man, 1, -0.1, 0.14 - 0.08 * push, 0.22, 1);
        pole.position.set(-0.4, 0.12 - 0.05 * push, -0.1); pole.rotation.z = 0.14 + 0.05 * push;
        return { look: [0.7, 0.5], joy: [w.many + 3.4, w.many + 5] };
      },
    };
  },

  6() {
    const SLOPE = 0.72, TILT = Math.atan(SLOPE);
    const shore = (x) => 0.36 + 0.035 * Math.sin(x * 3.1 + 0.6);
    const h = (x, z) => { const d = shore(x) - z; return d > 0 ? 0.03 + d * SLOPE : 0.03 + d * 0.5; };
    const ground = makeGround(h, (x, z) => { const d = shore(x) - z; return d < 0.09 ? '#e0b978' : Math.sin(x * 13 + z * 9) * Math.sin(z * 21 - x * 5) > 0.72 ? '#f3d38e' : '#fbdf9f'; }, { rings: 24 });
    const water = makeWater('#4fb4ea', { y: 0.045, ripples: [[-0.9, 0.52, 0.16], [0.1, 0.66, 0.22], [0.95, 0.52, 0.17], [-0.4, 0.6, 0.12], [0.6, 0.6, 0.12]] });
    // The edge of the wave: a soft white line that comes up the sand and goes back.
    const foam = (() => {
      const at = [], index = [], N = 48;
      for (let i = 0; i <= N; i += 1) { const x = -1.7 + (3.4 * i) / N, z = shore(x), wide = 0.03 + 0.012 * Math.sin(i * 1.9); at.push(x, 0, z - wide, x, 0, z + wide); if (i) { const q = i * 2; index.push(q - 2, q - 1, q, q, q - 1, q + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index);
      const m = hush(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ toneMapped: false, color: '#ffffff', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })));
      m.renderOrder = 2;
      return m;
    })();
    const tide = new THREE.Mesh(foam.geometry, new THREE.MeshBasicMaterial({ toneMapped: false, color: '#9fdcf7', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    hush(tide);
    // Where each turtle stops on the sand: x, how far up it, its size, which way it heads (0 is straight up the sand).
    const random = seeded(21), HOME = [[0.02, 0.27, 0.78, -1.02]];
    for (const [x, d] of [[0.82, 0.3], [1.3, 0.2], [-0.72, 0.3], [0.52, 0.62]]) HOME.push([x, d, 0.5, -0.5 + 0.9 * random()]);
    for (const d of [0.93, 0.76, 0.58, 0.4, 0.22]) for (let i = 0; i < 9; i += 1) {
      const x = -1.35 + i * 0.36 + ((d * 50) % 2 ? 0.1 : 0) + (random() - 0.5) * 0.07, z = shore(x) - d;
      if (!inside(x, z, 0.9) || (x < -0.95 && d < 0.5)) continue;
      if (HOME.some(([a, b, s]) => Math.hypot(a - x, (b - d) * 1.2) < 0.13 + s * 0.26)) continue;
      HOME.push([x, d, 0.36 + 0.04 * random(), -0.8 + 1.5 * random()]);
    }
    const herd = turtleCrowd(HOME.length, 14), root = group(ground, water.root, tide, foam, herd.root);
    const lay = new THREE.Quaternion(), turn = new THREE.Quaternion(), RIGHT = new THREE.Vector3(1, 0, 0);
    lay.setFromAxisAngle(RIGHT, TILT);
    return {
      root,
      play(t, w, T) {
        const g = ramp(t, w.beach, w.beach + 0.7);
        for (const o of [ground, water.root, tide, foam]) { o.visible = g > 0; o.scale.set(mix(0.3, 1, g), Math.max(0.001, g), mix(0.3, 1, g)); }
        water.drift(T);
        const up = 0.045 + 0.035 * Math.sin(T * 1.25);
        foam.position.set(0, 0.052 + up * SLOPE, -up); tide.position.set(0, 0.046 + up * SLOPE * 0.5, -up * 0.5 + 0.02);
        HOME.forEach(([x, d, s, way], i) => {
          // One, then four more, then all the rest.
          const from = i === 0 ? w.first : i < 5 ? w.five + (i - 1) * 0.16 : w.crowd + ((i * 7) % (HOME.length - 5)) * 0.045;
          const travel = d + 0.14, long = i === 0 ? 3.4 : 1.7 + travel * 1.6, u = clamp((t - from) / long, 0, 1), k = 1 - (1 - u) ** 1.6;
          const left = travel * (1 - k), dist = d - left, px = x - Math.sin(way) * -0.0 + Math.sin(way) * -left * 0.55;
          const z = shore(px) - dist, y = dist > 0 ? 0.03 + dist * SLOPE : 0.03 + dist * 0.9;
          const inSea = smooth((dist + 0.02) / 0.2);
          turn.setFromAxisAngle(UP, Math.PI + way);
          Q.copy(lay).slerp(new THREE.Quaternion(), 1 - inSea).multiply(turn);
          const size = t < from ? 0.0001 : s * smooth((t - from) / 0.35);
          M.compose(V.set(px, y, z), Q, S.setScalar(size));
          herd.put(i, M, u < 1 ? T * 7 + i : 0.4 + 0.3 * Math.sin(T * 1.2 + i));
        });
        herd.done();
        return { look: [0.75, -0.05], hush: [w.first + 0.8, 7.9], stands: h(SPOT.x, SPOT.z) };
      },
    };
  },

  7() {
    const bank = (x, z) => 0.17 * smooth((x - 1.02 - 0.12 * Math.sin(z * 5)) / 0.32) + 0.14 * smooth((-x - 0.92 - 0.1 * Math.sin(z * 6)) / 0.25);
    const h = (x, z) => -0.05 + bank(x, z) + 0.12 * smooth((-z - 0.42) / 0.2);
    const ground = makeGround(h, (x, z, y) => (y > 0.06 ? '#a8c86a' : '#c9a673'), { rings: 26, skirt: 0.06 });
    const water = makeWater('#58b9b4', { y: 0.03, ripples: [[-0.55, 0.42, 0.14], [0.2, 0.6, 0.2], [0.75, 0.4, 0.13], [-0.2, 0.3, 0.12], [0.35, 0.02, 0.12]] });
    const root = group(ground, water.root);
    const trees = [[1.62, -0.28, 1.5], [0.86, -0.5, 1.46], [0.12, -0.56, 1.36], [-0.6, -0.5, 1.42], [-1.2, -0.36, 1.3]].map(([x, z, s], i) => { const m = mangrove(i); m.position.set(x, 0.02, z); m.userData.s = s; root.add(m); return m; });
    // (The two on the left wait until the child is down from the train, which stands behind them.)
    // The wake: two white lines that spread behind him.
    const wake = new THREE.MeshBasicMaterial({ toneMapped: false, color: '#ffffff', transparent: true, opacity: 0 });
    const lines = [-1, 1].flatMap((s) => [0, 1].map((i) => { const m = hush(new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), wake)); m.userData.at = [s, i]; root.add(m); return m; }));
    return {
      root,
      play(t, w, T, me) {
        const g = ramp(t, 0.05, 0.6);
        for (const o of [ground, water.root]) o.scale.set(mix(0.3, 1, g), Math.max(0.001, g), mix(0.3, 1, g));
        water.drift(T);
        trees.forEach((m, i) => { const s = m.userData.s * pop(t, Math.max(w.trees + i * 0.16, i > 2 ? 1.5 + i * 0.1 : 0), 0.55); m.visible = s > 0; m.scale.setScalar(Math.max(0.001, s)); m.rotation.z = 0.012 * Math.sin(T + i); });
        const tiger = me.pet('tiger', root, T), SIZE = 1.2, came = pop(t, w.tiger - 0.1, 0.45);
        // He comes out on the bank, wades in, swims across, and stands up in the shallows.
        const x = mix(1.42, 1.05, ramp(t, w.tiger + 0.2, w.wade)) - mix(0, 1.15, smooth((t - w.wade) / (7.6 - w.wade)));
        const deep = ramp(t, w.wade + 0.1, w.wade + 1) * (1 - ramp(t, 6.9, 7.8));
        const land = Math.max(0, bank(x + 0.25, 0.12)) * (1 - deep);
        tiger.root.visible = came > 0;
        tiger.root.position.set(x, 0.0 + land * 0.9 - 0.37 * deep, 0.14); tiger.root.rotation.y = -Math.PI / 2 + 0.5; tiger.root.scale.setScalar(Math.max(0.001, SIZE * came));
        const going = during(t, w.tiger + 0.2, 7.6, 0.3) * (1 - deep);
        walk(tiger, (1.42 - x) / 0.62, going * 0.85, 0.36);
        swim(tiger, T, deep);
        turnHead(tiger, 0.22 + 0.2 * ramp(t, 7.4, 8.1), 0.05 + 0.16 * deep);
        openMouth(tiger, 0.45 * during(t, 7.5, 8.8, 0.3));
        wake.opacity = 0.85 * deep;
        lines.forEach((m) => { const [s, i] = m.userData.at; m.visible = deep > 0.05; m.position.set(x - 0.2 + 0.42 * i + 0.05 * Math.sin(T * 3 + i), 0.036, 0.16 + s * (0.3 + 0.07 * i)); m.scale.set(0.2 + 0.04 * Math.sin(T * 4 + s), 0.004, 0.014); m.rotation.y = -s * 0.22; });
        return { look: [0.8, 0], joy: [7.0, 8.2], stands: h(SPOT.x, SPOT.z) };
      },
    };
  },

  8() {
    const ground = makeGround(() => 0.03, (x, z) => (Math.sin(x * 9 + z * 12) > 0.6 ? '#6fbd4c' : '#82cb5b'));
    const root = group(ground), random = seeded(4), clumps = [];
    const add = (x, z, tall, back) => { const c = grassClump(clumps.length + 1, tall, back ? ['#4fa63e', '#63b648', '#7ac957'] : undefined, back ? 13 : 9, back ? 0.2 : 0.13); c.position.set(x, 0.02, z); root.add(c); clumps.push(c); };
    for (let i = 0; i < 11; i += 1) add(-1.0 + i * 0.27, -0.52 + 0.1 * (i % 2) - 0.12 * Math.max(0, Math.abs(i - 5) - 4) * -1, 0.95 + 0.35 * random(), true);
    for (const [x, z, s] of [[-0.95, 0.36, 0.3], [-0.55, 0.52, 0.24], [0.05, 0.62, 0.2], [0.62, 0.62, 0.22], [1.2, 0.5, 0.3], [1.6, 0.25, 0.46], [1.78, -0.05, 0.6]]) add(x, z, s, false);
    const bird = egret(), gleam = [glint(), glint(), glint()], lunch = grassClump(77, 0.17, undefined, 7, 0.05);
    root.add(bird.root, ...gleam);
    return {
      root,
      play(t, w, T, me) {
        const g = ramp(t, 0.1, 0.7);
        ground.scale.set(mix(0.3, 1, g), Math.max(0.001, g), mix(0.3, 1, g));
        clumps.forEach((c, i) => { const s = pop(t, 0.3 + (i % 11) * 0.05, 0.6); c.scale.set(1, Math.max(0.001, s), 1); c.visible = s > 0; c.rotation.z = 0.05 * Math.sin(T * 1.5 + i * 0.8); });
        const rhino = me.pet('rhino', root, T), SIZE = 1.42, a = pop(t, w.rhino - 0.1);
        rhino.root.visible = a > 0;
        rhino.root.position.set(0.4, 0.03, 0.08); rhino.root.rotation.y = -Math.PI / 2 + 0.42; rhino.root.scale.setScalar(Math.max(0.001, SIZE * a));
        // He chews: a small round of the jaw, a mouthful of grass at his lips; then he lifts his head and the horn shines.
        const shine = during(t, w.gleam, w.gleam + 2.6, 0.3), chew = (1 - shine) * smooth((t - w.rhino - 0.6) / 0.4);
        turnHead(rhino, 0.22, -0.12 * chew + 0.2 * shine);
        openMouth(rhino, chew * (0.3 + 0.25 * Math.sin(T * 6)));
        rhino.bones.head.rotation.z = 0.035 * chew * Math.sin(T * 6);
        if (lunch.parent !== rhino.bones.head) { rhino.bones.head.add(lunch); rhino.lunch = lunch; lunch.position.set(0.02, -0.17, 0.4); lunch.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0.94, 0.34), new THREE.Vector3(0, -0.34, 0.94), new THREE.Vector3(1, 0, 0))); }
        lunch.visible = chew > 0.4;
        rhino.horn.emissiveIntensity = 0.32 * shine * (0.75 + 0.25 * Math.sin(T * 5));
        rhino.root.updateWorldMatrix(true, true);
        gleam.forEach((s, i) => { rhino.hornTip.getWorldPosition(V); root.worldToLocal(V); const k = Math.max(0, Math.sin((t - w.gleam) * 3.2 - i * 1.4)) * shine; s.visible = k > 0.02; s.position.set(V.x + [0, 0.1, -0.09][i], V.y - [0, 0.13, 0.2][i], V.z + 0.12); s.scale.setScalar([0.42, 0.24, 0.2][i] * k + 0.001); });
        // The white bird comes down on his back.
        const u = ramp(t, w.rhino + 0.5, w.rhino + 1.4);
        bird.root.visible = t > w.rhino + 0.5;
        bird.root.position.set(mix(1.5, 0.52, u), mix(1.75, 1.045, u) + 0.004 * Math.sin(T * 2.1), mix(-0.3, 0.05, u)); bird.root.rotation.y = -Math.PI / 2 + 0.6; bird.root.scale.setScalar(1.25);
        bird.wings.forEach((o, i) => { o.visible = u < 0.97; o.rotation.z = (i ? -1 : 1) * (0.5 * Math.sin(T * 16)); });
        bird.head.rotation.y = 0.5 * Math.sin(T * 0.9); bird.head.rotation.x = 0.15 * Math.sin(T * 1.7);
        return { look: [0.8, 0.1], joy: [w.gleam + 0.4, w.gleam + 2.2] };
      },
    };
  },

  9() {
    const h = (x, z) => 0.03 + 0.42 * smooth((-z + 0.05) / 0.75);
    const ground = makeGround(h, (x, z) => (Math.sin(z * 34) > 0.3 ? '#dba64c' : '#e9b95e'), { rings: 22 });
    const random = seeded(12), stalks = [];
    for (let row = 0; row < 8; row += 1) {
      const z = 0.5 - row * 0.155;
      for (let x = -1.05; x < 1.95; x += 0.098) {
        const px = x + (random() - 0.5) * 0.04 + (row % 2) * 0.05, pz = z + (random() - 0.5) * 0.035;
        if (!inside(px, pz, 0.95) || (row === 3) || (px > 0.92 && pz > 0.1)) continue; // a path for the farmer, and a corner for the grain
        stalks.push([px, pz, (row < 3 ? 0.52 : 0.72) * (0.9 + 0.2 * random()), random() * 6, row]);
      }
    }
    const wheat = new THREE.InstancedMesh(mergeParts(wheatParts()), new THREE.MeshStandardMaterial({ toneMapped: false, vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, emissive: '#e08a00', emissiveIntensity: 0.12 }), stalks.length);
    wheat.frustumCulled = false; wheat.castShadow = false; hush(wheat);
    const farmer = makePerson({ skin: '#c98a58', top: '#3f7fd6', trim: '#ffd35a', legs: '#ffffff', shoe: '#8a4b26', hair: 'turban', turban: '#e8413a', turbanFold: '#c92f34', beard: '#3a2a22', nose: '#b0713f', sleeves: true });
    farmer.group.scale.setScalar(0.98);
    const load = sheaf(17);
    load.scale.setScalar(1.5); load.rotation.set(-0.55, 0, 0.62); load.position.set(-0.17, 0.24, 0.12);
    farmer.upper.add(load);
    const heap = grainHeap(); heap.position.set(1.24, 0.03, 0.26);
    const root = group(ground, wheat, farmer.group, heap);
    return {
      root,
      play(t, w, T) {
        const g = ramp(t, Math.min(w.fields, 0.6), w.fields + 0.6);
        ground.visible = g > 0; ground.scale.set(mix(0.3, 1, g), Math.max(0.001, g), mix(0.3, 1, g));
        const E = new THREE.Euler();
        stalks.forEach(([x, z, s, turn, row], i) => {
          const from = w.fields + 0.35 + row * 0.05, sprout = 0.22 * smooth((t - from) / 0.5), grown = pop(t, w.wheat - 0.1 + (x + 1) * 0.22 + row * 0.05, 0.8);
          const tall = s * Math.max(sprout, grown), bow = 0.1 * Math.sin(T * 1.9 - x * 2.4 + z) + 0.03 * Math.sin(T * 3.3 + i);
          M.compose(V.set(x, h(x, z), z), Q.setFromEuler(E.set(0.03, Math.sin(turn) * 0.7, -bow)), S.set(Math.max(0.0001, s * 1.75 * Math.min(1, sprout * 5)), Math.max(0.0001, tall), Math.max(0.0001, s * 1.75)));
          wheat.setMatrixAt(i, M);
        });
        wheat.instanceMatrix.needsUpdate = true;
        const at = w.wheat + 0.9, x = mix(1.42, 0.2, smooth((t - at) / 3)), size = pop(t, at - 0.35, 0.5), z = 0.03;
        farmer.group.visible = size > 0;
        farmer.group.position.set(x, h(x, z), z); farmer.group.scale.setScalar(Math.max(0.001, 0.98 * size));
        rest(farmer, T);
        const going = during(t, at, at + 3, 0.3);
        farmer.group.rotation.y = mix(-0.75, -0.12, ramp(t, at + 2.6, at + 3.3));
        stride(farmer, 1.42 - x, going);
        armTo(farmer, 0, -0.19, 0.37, 0.17, 1);
        const hail = during(t, at + 3.2, at + 5, 0.35);
        wave(farmer, 1, T, hail); if (hail > 0.4) look(farmer, 'happy', 'laugh');
        const grow = ramp(t, w.wheat + 0.7, w.wheat + 4.4);
        heap.visible = grow > 0.01; heap.scale.set(0.35 + 0.6 * grow, 0.1 + 1.1 * grow, 0.3 + 0.35 * grow);
        return { look: [0.75, 0.15], joy: [w.wheat + 3.6, w.wheat + 5.2] };
      },
    };
  },
};

/* ---------------------------------------------------------- the component -- */

AFRAME.registerComponent('rajyayatra', {
  schema: {
    /** When each word of each step is said: { en: { 2: { name, desert, camels }, … }, hi: … }, in seconds from the step's start. */
    times: { type: 'string', default: '{}' },
    /** The names: { 2: ['RAJASTHAN', 'राजस्थान'], … }, and { 1: ['28', 'STATES', 'भारत के 28 राज्य'] }. */
    names: { type: 'string', default: '{}' },
  },

  init() {
    this.times = JSON.parse(this.data.times);
    this.names = JSON.parse(this.data.names);
    const root = this.root = new THREE.Group();
    this.el.setObject3D('mesh', root);

    this.page = hush(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), flat(PAGE[1])));
    this.page.material.side = THREE.BackSide; this.page.renderOrder = -9; this.page.frustumCulled = false;
    this.light = hush(new THREE.Mesh(new THREE.CircleGeometry(2.5, 72), flat('#ffffff')));
    this.light.position.set(0, 1.5, -5.2); this.light.renderOrder = -8;
    root.add(this.page, this.light);

    // The bank the rails run on: as wide as the picture, and the page's own colour a little deeper.
    this.bank = new THREE.Mesh(new THREE.BoxGeometry(18, 2.4, 0.62), new THREE.MeshStandardMaterial({ toneMapped: false, color: '#ffffff', roughness: 1 }));
    this.bank.position.set(0, RAIL.y - 1.2, RAIL.z - 0.02); this.bank.receiveShadow = true; this.bank.castShadow = false; this.bank.userData.castShadow = false;
    const track = makeTrack(); track.position.set(0, RAIL.y, RAIL.z);
    this.train = makeTrain(); this.train.root.position.set(-9, RAIL.y + 0.035, RAIL.z);
    root.add(this.bank, track, this.train.root);

    // The stand.
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.02, 1.4, 80), new THREE.MeshStandardMaterial({ toneMapped: false, color: '#efe3d2', roughness: 0.9 }));
    drum.position.set(0, STAND.y - 0.7, STAND.z); drum.scale.set(STAND.rx * 1.02, 1, STAND.rz * 1.03);
    drum.receiveShadow = true; drum.castShadow = false; drum.userData.castShadow = false;
    root.add(drum);

    this.kid = makePerson({ skin: '#dca377', top: '#ef4444', trim: '#fff3d0', legs: 'bare', shoe: '#2f7fe0', hair: 'bunches', frock: true, pack: '#ffc62e', bindi: false });
    this.kid.group.scale.setScalar(KID);
    root.add(this.kid.group);
    // The mango in the child's hand: whole, and bitten.
    const gold = new THREE.MeshStandardMaterial({ toneMapped: false, color: '#ffd23a', roughness: 0.3, emissive: '#ff9a10', emissiveIntensity: 0.25 });
    this.fruit = mango(); this.fruit.scale.setScalar(0.27); this.fruit.position.set(0, 0.06, 0.05);
    this.bite = hush(new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10), gold)); this.bite.position.set(-0.02, -0.24, 0.285); this.bite.scale.set(1.05, 0.95, 0.5);
    this.fruit.add(this.bite);
    this.kid.arms[1].hand.add(this.fruit);

    this.scenes = {};
    this.minis = {};
    this.words = {};
    this.outlines = null;
    loadOutlines().then((font) => { this.outlines = font; }).catch(() => {});
    // Made ahead one at a time, so that no step waits; and at once when a step needs it.
    this.todo = [
      ...NAMES.map((name) => () => animal(name)),
      ...Object.keys(SCENES).map((n) => () => this.scene(Number(n))),
      () => this.wall(), () => this.board(),
      ...Object.keys(SCENES).map((n) => () => this.word(Number(n))),
    ];
  },

  scene(n) {
    if (!this.scenes[n]) {
      const s = this.scenes[n] = SCENES[n]();
      s.root.position.set(0, STAND.y, STAND.z); s.root.visible = false;
      this.root.add(s.root);
    }
    return this.scenes[n];
  },

  /** One of the animals, standing at rest under `parent`. */
  pet(name, parent, T, seed = 0) {
    const pet = animal(name);
    if (pet.root.parent !== parent) parent.add(pet.root);
    pet.root.visible = true; pet.root.rotation.set(0, 0, 0);
    if (pet.horn) pet.horn.emissiveIntensity = 0;
    if (pet.lunch) pet.lunch.visible = false;
    if (pet.mane) { pet.mane.rotation.set(0, 0, 0); pet.mane.scale.setScalar(1); }
    restPet(pet, T, seed);
    return pet;
  },

  /** The name of step `n`, solid, with its Hindi card under it. */
  word(n) {
    if (!this.words[n] && this.outlines) {
      const [en, hi] = this.names[n], g = this.words[n] = group(), hang = NAME;
      const w = solidWord(this.outlines, en, hang.tall, 0.035, INK, INK_SIDE);
      const card = hindiCard(hi, hang.card);
      card.position.set(0, -0.222, 0.01);
      g.add(w, card);
      g.position.set(hang.x, hang.y, hang.z); g.visible = false;
      this.root.add(g);
    }
    return this.words[n];
  },

  /** The small thing that stands for a state on a tile, about one high, its foot at the origin. */
  mini(key) {
    if (!this.minis[key]) {
      const g = this.minis[key] = group();
      if (key === 'mango') { const m = mango(); m.position.y = 0.93; m.rotation.z = 0.12; m.scale.setScalar(0.88); g.add(m); }
      if (key === 'palm') { const m = palm(4); m.scale.setScalar(1.02); g.add(m); }
      if (key === 'turtle') { const c = turtleCrowd(1); g.userData.crowd = c; c.root.position.y = 0.36; g.add(c.root); }
      if (key === 'wheat') { const m = sheaf(17); m.scale.setScalar(1.75); g.add(m); }
    }
    return this.minis[key];
  },
  /** Pose the small thing of `key` under `parent`; `s` is its height. */
  poseMini(key, parent, s, T, i) {
    const g = this.mini(key);
    if (g.parent !== parent) parent.add(g);
    g.scale.setScalar(Math.max(0.0001, s));
    const beast = { camel: [0.74, 0.62], lion: [0.86, 0.55], tiger: [0.84, 0.62], rhino: [0.86, 0.85] }[key];
    if (beast) {
      const pet = this.pet(key, g, T, i);
      pet.root.scale.setScalar(beast[0]); pet.root.position.set(0.16 * Math.sign(beast[1]) * 0.9, 0, 0); pet.root.rotation.y = -beast[1];
      turnHead(pet, 0.35, 0.02);
    }
    if (g.userData.crowd) { g.userData.crowd.put(0, M.compose(V.set(0, 0, 0), Q.setFromEuler(new THREE.Euler(0.62, -0.75, 0, 'XYZ')), S.setScalar(0.98)), T * 2.5); g.userData.crowd.done(); }
    return g;
  },

  /** Step 1: twenty-eight plain tiles, four rows of seven, and the big 28. */
  wall() {
    if (this.tiles || !this.outlines) return this.tiles;
    const P = 0.46, at = [];
    for (let r = 0; r < 4; r += 1) for (let c = 0; c < 7; c += 1) at.push([0.62 + (c - 3) * P, 2.7 - r * P, (c + r * 3) % 7]);
    const root = group(), mesh = new THREE.InstancedMesh(plateGeometry(0.4, 0.4, 0.07), new THREE.MeshStandardMaterial({ toneMapped: false, color: '#ffffff', roughness: 0.6 }), 28);
    mesh.frustumCulled = false; mesh.castShadow = false; hush(mesh);
    at.forEach(([, , k], i) => mesh.setColorAt(i, new THREE.Color(TILES[k])));
    root.add(mesh);
    const chosen = [7, 9, 11, 13, 21, 23, 25, 27];
    const cards = chosen.map((n, i) => {
      const g = group(), plate = new THREE.Mesh(plateGeometry(0.36, 0.36, 0.06, 0.01), new THREE.MeshStandardMaterial({ toneMapped: false, color: '#fffaf0', roughness: 0.8 }));
      hush(plate); plate.position.z = 0.012;
      g.add(plate); root.add(g);
      return { g, n, i };
    });
    const [big, small, hindi] = this.names[1], sign = group();
    const a = solidWord(this.outlines, big, 0.56, 0.06, INK, INK_SIDE), b = solidWord(this.outlines, small, 0.2, 0.03, INK, INK_SIDE), c = hindiCard(hindi, 0.22);
    a.position.y = 0.3; c.position.y = -0.15;
    sign.add(a, b, c); sign.position.set(-1.7, 2.02, -3.0);
    root.add(sign);
    root.visible = false;
    this.root.add(root);
    this.tiles = { root, mesh, at, cards, a, b, c, sign };
    return this.tiles;
  },

  /** Step 10: the eight names in two rows, each with its small thing. */
  board() {
    if (this.rows || !this.outlines) return this.rows;
    const root = group(), W = 1.04, H = 0.79;
    const cards = EIGHT.map((key, i) => {
      const g = group(), [en, hi] = this.names[i + 2];
      const plate = new THREE.Mesh(plateGeometry(W, H, 0.09), new THREE.MeshStandardMaterial({ toneMapped: false, color: '#fffdf6', roughness: 0.8, emissive: '#ffc21a', emissiveIntensity: 0 }));
      hush(plate);
      const word = solidWord(this.outlines, en, 0.088, 0.006, INK, INK_SIDE), hindi = hindiCard(hi, 0.185, { bare: true });
      word.position.set(0, -0.19, 0.01); hindi.position.set(0, -0.297, 0.014);
      const holder = group(); holder.position.set(0, 0.075, 0.05);
      g.add(plate, word, hindi, holder);
      g.position.set((i % 4 - 1.5) * 1.09, i < 4 ? 2.47 : 1.65, -3.0);
      root.add(g);
      return { g, plate, holder, key };
    });
    root.visible = false;
    this.root.add(root);
    this.rows = { root, cards };
    return this.rows;
  },

  /** The child: on the train, then hopping down to `spot`, then looking, pointing, clapping. */
  child(t, T, x, spot, hop, does = {}) {
    const kid = this.kid, g = kid.group;
    rest(kid, T);
    const u = clamp((t - hop) / 0.62, 0, 1), k = smooth(u);
    const seat = [x - 0.02, RAIL.y + 0.17, RAIL.z];
    const down = [spot[0], STAND.y + (does.stands ?? 0.03), STAND.z + spot[1]];
    g.position.set(mix(seat[0], down[0], k), mix(seat[1], down[1], k) + 0.34 * Math.sin(Math.PI * u), mix(seat[2], down[2], k));
    g.rotation.y = mix(0.25, does.face ?? 0.72, k);
    kid.legs.forEach((leg, i) => { leg.visible = u > 0.04; leg.rotation.x = -Math.sin(Math.PI * u) * (i ? 0.9 : 0.4); });
    this.fruit.visible = false;
    if (u <= 0) { wave(kid, 0, T, 1); look(kid, 'open', 'laugh'); gaze(kid, -0.1, 0); return kid; }
    if (u < 1) { cheer(kid, T, Math.sin(Math.PI * u)); look(kid, 'open', 'laugh'); return kid; }
    const land = ramp(t, hop + 0.62, hop + 1.1);
    kid.hips.position.y -= 0.035 * bell(t, hop + 0.6, hop + 0.9);
    const [side, up] = does.look ?? [0, 0];
    kid.head.rotation.y = 0.25 * land * side; kid.head.rotation.x = -0.12 * land * up; gaze(kid, side * land * 0.8, up * land);
    // First a pointing hand, then the joy.
    const point = during(t, hop + 1.0, hop + 3.0, 0.4) * (does.hush ? 0 : 1);
    armTo(kid, 1, 0.3, 0.34, 0.24, point);
    if (does.joy) {
      const j = during(t, does.joy[0], does.joy[1], 0.3);
      clap(kid, T, j);
      kid.hips.position.y += 0.05 * j * Math.abs(Math.sin(T * 6.2));
      if (j > 0.3) look(kid, 'happy', 'laugh');
    }
    if (does.gasp) {
      const j = during(t, does.gasp[0], does.gasp[1], 0.3);
      for (const i of [0, 1]) armTo(kid, i, (i ? 1 : -1) * 0.13, 0.42, 0.24, j);
      if (j > 0.3) look(kid, 'open', 'oh');
    }
    if (does.hush) {
      const j = during(t, does.hush[0], does.hush[1], 0.4);
      armTo(kid, 1, 0.035, kid.torso + 0.105, 0.255, j);
      kid.body.rotation.x += 0.08 * j;
      if (j > 0.5) look(kid, 'open', 'smile');
    }
    if (does.mango) {
      const [take, eat] = does.mango, has = t > take, hold = ramp(t, take - 0.3, take + 0.2), bite = during(t, eat, eat + 0.75, 0.25), more = during(t, eat + 1.5, eat + 2.25, 0.25), near = Math.max(bite, more);
      this.fruit.visible = has; this.fruit.scale.setScalar(0.22 * pop(t, take, 0.4) + 0.001);
      this.bite.visible = t > eat + 0.4;
      this.fruit.rotation.set(0, 0, 0);
      g.rotation.y = mix(g.rotation.y, 0.35, hold);
      armTo(kid, 1, mix(0.36, 0.1, near), mix(0.5, 0.325, near), mix(0.16, 0.29, near), hold);
      kid.arms[1].hand.rotation.set(0, 0, 0);
      if (has) look(kid, near > 0.3 || t > eat + 0.7 ? 'happy' : 'open', near > 0.3 ? 'oh' : 'laugh');
      if (has) { kid.head.rotation.y = 0.05; gaze(kid, 0.7, 0.4); }
    }
    return kid;
  },

  tick() {
    if (this.todo.length && this.outlines) this.todo.shift()();
    if (!showing(this.el)) return;
    const out = Boolean(this.el.sceneEl.getAttribute('sky-environment')?.blackout);
    this.page.visible = this.light.visible = !out;

    const n = stepNumber(), t = stepSeconds(), T = lessonSeconds();
    const lang = document.body.dataset.lang in this.times ? document.body.dataset.lang : 'en';
    const w = this.times[lang][n] ?? this.times.en[n] ?? {};

    // The page takes the tint of the state, in the first half second.
    const tint = this.page.material.color.set(PAGE[n - 1] || PAGE[n]).lerp(new THREE.Color(PAGE[n]), ramp(t, 0, 0.5));
    this.light.material.color.copy(tint).lerp(new THREE.Color('#ffffff'), 0.52);
    this.bank.material.color.copy(tint).multiplyScalar(0.9);

    for (const [k, s] of Object.entries(this.scenes)) s.root.visible = Number(k) === n;
    for (const [k, g] of Object.entries(this.words)) g.visible = Number(k) === n;
    if (this.tiles) this.tiles.root.visible = n === 1;
    if (this.rows) this.rows.root.visible = n === 10;

    if (n === 1) { this.hello(t, w, T); return; }
    if (n === 10) { this.ask(t, w, T); return; }
    if (!SCENES[n]) return;

    const name = this.word(n);
    if (name) { const k = pop(t, w.name - 0.08, 0.4); name.visible = k > 0; name.scale.setScalar(Math.max(0.001, k)); }
    // In from the left, a stop to let the child down, and back out of the picture.
    const HALT = SPOT.x, x = HALT - 3.2 * (1 - slow(t / 1.1)) - 4.4 * ramp(t, 1.9, 3.5);
    this.train.run(x, T, t < 1.1 || (t > 1.9 && t < 3.5) ? 1 : 0.55);
    this.train.root.visible = t < 3.6;
    const does = this.scene(n).play(t, w, T, this);
    this.child(t, T, x, [SPOT.x, SPOT.z], 1.12, does);
  },

  hello(t, w, T) {
    // Slowly in while the child says hello; a long run right across at "a very big country"; round again, and stop.
    const HALT = -1.3, FAR = 5.6, back = w.big + 2.0;
    let x = t < w.big ? mix(-3.4, HALT, slow(t / 1.0)) : HALT + (FAR - HALT) * clamp((t - w.big) / 1.95, 0, 1) ** 1.5;
    if (t > back) x = mix(-4.6, SPOT.x, slow((t - back) / 1.3)) - 4.4 * ramp(t, back + 2.1, back + 3.7);
    this.train.run(x, T, t < back + 1.3 ? 1 : 0.6);
    this.train.root.visible = t < back + 3.8;
    this.child(t, T, x, [SPOT.x, SPOT.z], back + 1.35, { look: [0.6, 0.7], joy: [w.special + 2.6, w.special + 4.4] });
    const wall = this.wall();
    if (!wall) return;
    const { mesh, at, cards, a, b, c, sign } = wall;
    const E = new THREE.Euler();
    sign.visible = t > w.eight - 0.2;
    a.scale.setScalar(Math.max(0.001, pop(t, w.eight - 0.1, 0.45))); b.scale.setScalar(Math.max(0.001, pop(t, w.states - 0.1, 0.4)));
    c.visible = t > w.states + 0.1;
    const turned = (i) => ramp(t, w.special + i * 0.27, w.special + i * 0.27 + 0.55);
    at.forEach(([x0, y0], i) => {
      const card = cards.find((k) => k.n === i), f = card ? turned(card.i) : 0;
      const s = pop(t, w.eight - 0.1 + i * 0.045, 0.4) * (1 + 0.92 * f);
      M.compose(V.set(x0, y0 - (card ? 0.02 * f : 0), -3.62 + 0.24 * f), Q.setFromEuler(E.set(0, Math.PI * f, 0)), S.setScalar(Math.max(0.0001, s)));
      mesh.setMatrixAt(i, M);
      if (card) {
        card.g.visible = f > 0.5;
        card.g.position.copy(V); card.g.rotation.y = Math.PI * (f - 1); card.g.scale.setScalar(Math.max(0.0001, s));
        card.g.translateZ(0.05 * s);
        if (card.g.visible) { const m = this.poseMini(EIGHT[card.i], card.g, 0.27, T, card.i); m.position.set(0, -0.145, 0.05); }
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
  },

  ask(t, w, T) {
    const x = -4.4 * (1 - slow(t / 1.1)) - 7.5 * ramp(t, 1.9, 4);
    this.train.run(x, T, t < 1.1 ? 1 : 0.5);
    this.train.root.visible = true;
    const kid = this.child(t, T, x, [0, 0.42], 1.12, { face: 0 });
    if (t > 1.75) {
      // "Ask your teacher": the head goes over to one side, a finger to the chin, brows up; then a wave.
      const asks = during(t, 1.8, w.teacher + 2.4, 0.4), bye = during(t, w.teacher + 2.5, 8.0, 0.35);
      kid.head.rotation.z = 0.26 * asks; kid.face.brows.forEach((q) => { q.position.y += 0.02 * asks; });
      armTo(kid, 1, 0.075, kid.torso + 0.06, 0.24, asks); armTo(kid, 0, 0.05, 0.14, 0.17, asks);
      gaze(kid, 0.35 * asks, 0.9 * asks);
      look(kid, bye > 0.4 && T % 3 > 1.6 ? 'happy' : 'open', bye > 0.3 ? 'laugh' : 'smile');
      wave(kid, 0, T, bye);
    }
    const board = this.board();
    if (!board) return;
    board.cards.forEach(({ g, plate, holder, key }, i) => {
      const quick = w.name + i * 0.2, slow = w.teacher + 1.1 + i * 0.42;
      const lit = Math.max(bell(t, quick, quick + 0.6) * 0.8, bell(t, slow, slow + 0.75));
      g.scale.setScalar(Math.max(0.001, pop(t, quick - 0.1, 0.4) * (1 + 0.09 * lit)));
      g.position.z = -3.0 + 0.12 * lit;
      plate.material.color.set('#fffdf6').lerp(new THREE.Color('#ffcf70'), lit); plate.material.emissiveIntensity = 0;
      this.poseMini(key, holder, 0.29 * (1 + 0.12 * lit), T, i);
    });
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});
