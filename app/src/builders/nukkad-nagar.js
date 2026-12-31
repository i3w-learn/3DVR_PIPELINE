/**
 * The whole little town of "Places around us" (nukkad.js): which places are drawn when, and what moves in them of itself: bells, the swing, the train. (nagar: town.)
 * Every place is one mesh of walls and one of green, so what the child does not see costs nothing. Registers nothing.
 */
import { Chunai, Likhavat, PLAIN, imarat, layers, letGo, of } from './nukkad-imarat.js';
import { Hariyali, greens } from './nukkad-ped.js';
import { BRASS, bell } from './nukkad-saaj.js';
import { Gali, SPOT, STATION_X, between, boardOf } from './nukkad-gali.js';
import { WRITTEN } from './nukkad-likha.js';
import { bank, post } from './nukkad-daak.js';
import { hospital, police } from './nukkad-seva.js';
import { LONG, SCHOOL_BELL, SWING, SWUNG, TEMPLE_BELL, TORAN, park, school, temple } from './nukkad-shaala.js';
import { station } from './nukkad-station.js';
import { Ambulance, Train } from './nukkad-gaadi.js';
import { hall } from './nukkad-tijori.js';
import { laundry, sleeper } from './nukkad-jeev.js';

export const NAMES = ['hospital', 'police', 'post', 'bank', 'school', 'temple', 'park', 'station'];
/** The hall of the bank stands by itself, far from the street. */
export const HALL_X = 520;
/** Where the dog sleeps and where the washing hangs, for each place: metres from its middle. */
const DOGS = { hospital: [-2.9, 0.0, 0.5], police: [2.9, -0.1, -0.4], post: [-3.0, 0.02, 0.0], school: [-4.6, 0.6, 0.5], temple: [4.3, 0.9, -0.5] }, WASH = { hospital: [7.6, 3.5, -0.9], police: [-7.3, 3.2, -1.2], school: [-7.4, 3.3, -1.2], temple: [-7.4, 3.66, -1.4] };
/** How far the board of each shop is moved in each view (metres), or null where somebody's head would leave only a piece of its word. */
const BOARDS = { hospital: { 0: 0.36, 1: 0.6 }, police: { 1: null }, post: { 3: 0.22 }, school: { 4: null, 5: 0.12 }, temple: { 5: -0.32, 6: null }, park: { 6: null, 7: null }, evening: { 6: 1.0 } };
const BUILD = { hospital, police, post, bank, school, temple, park };
export class Nagar {
  constructor(set) {
    this.walls = layers(); this.L = new Likhavat(WRITTEN); this.stuff = imarat(this.walls, this.L.map); this.greens = greens(); this.u = this.stuff.userData.u; this.group = new THREE.Group(); set.add(this.group); this.places = {}; this.gaps = [];
    NAMES.slice(0, 7).forEach((n, i) => { const g = new THREE.Group(), b = new Chunai(i + 1), h = new Hariyali(this.greens), [x, z] = SPOT[n]; g.name = `nukkad-${n}`; BUILD[n](b, this.L, h); g.add(b.mesh(this.stuff, n)); h.mesh(g, `${n}-green`); g.position.set(x, 0, z); this.group.add(g); this.places[n] = g; });
    for (let i = -1; i < 7; i += 1) { const g = new THREE.Group(), b = new Chunai(), h = new Hariyali(this.greens), x = 7.5 + i * 15; between(b, h, this.L, 0, i + 1); g.add(b.mesh(this.stuff, `gap${i}`)); h.mesh(g, `gap${i}-green`); g.position.x = x; { const s = new Chunai(); boardOf(s, this.L, i + 1); g.userData.board = s.mesh(this.stuff, `board${i}`); g.add(g.userData.board); } this.group.add(g); this.gaps.push(g); }
    this.gali = new Gali(this.group, this.stuff, this.greens, this.L); const far = this.far = new THREE.Group(); far.position.x = STATION_X; this.group.add(far); this.station = station(far, this.stuff, this.greens, this.L); this.places.station = far; const inside = new THREE.Group(); inside.position.x = HALL_X; this.group.add(inside); this.hall = hall(inside, this.stuff, this.greens, this.L); this.places.hall = inside;
    this.van = new Ambulance(this.group, this.stuff, this.L); this.train = new Train(far, this.stuff);
    /* what swings */ const swing = (on, at, fn) => { const p = new THREE.Group(), b = new Chunai(); fn(b); p.position.set(...at); p.add(b.mesh(this.stuff)); on.add(p); return p; };
    this.schoolBell = swing(this.places.school, SCHOOL_BELL, (b) => { bell(b, 0, 0, 0, 0.2); b.tube([[0, -0.3, 0], [0.02, -1.0, 0.24]], 0.01, of('#d8c39a', PLAIN), { n: 4 }); }); this.templeBell = swing(this.places.temple, TEMPLE_BELL, (b) => { b.tube([[0, 0.05, 0], [0, -0.1, 0]], 0.012, BRASS, { n: 5 }); bell(b, 0, -0.1, 0, 0.15); b.tube([[0, -0.36, 0], [0, -0.98, 0]], 0.011, of('#b03a22', PLAIN), { n: 5 }); });
    this.swing = swing(this.places.park, SWING, (b) => { for (const s of [-1, 1]) b.tube([[s * 0.24, 0, 0], [s * 0.24, -LONG, 0]], 0.010, of('#8a8f92', 21, 0.4), { n: 5 }); b.box(0, -LONG - 0.04, 0, 0.56, 0.04, 0.26, of('#c8372a', PLAIN, 0.5)); });
    this.swing.rotation.order = 'YXZ'; this.swing.rotation.y = SWUNG; this.toran = swing(this.places.temple, TORAN, (b) => { b.tube([[0, 0.03, 0], [0, -0.1, 0]], 0.01, BRASS, { n: 5 }); bell(b, 0, -0.08, 0, 0.125, BRASS, 20); }); { /* its rope hangs by itself and shakes after a pull */ const r = this.rope = new THREE.Group(), b = new Chunai(); b.tube([[0, 0, 0], [0, -0.36, 0]], 0.011, of('#b03a22', PLAIN), { n: 6 }); b.spun(0, -0.42, 0, [[0.012, 0], [0.026, 0.02], [0.02, 0.06], [0, 0.07]], of('#e0a030', PLAIN, 0.8), { n: 7 }); r.add(b.mesh(this.stuff)); r.position.y = -0.3; this.toran.add(r); }
    /* what lives in the street: a dog asleep, washing on a line */ this.dog = sleeper(this.stuff); this.dog.position.set(-3.4, 0.0, 0.05); this.dog.rotation.y = 0.5; this.group.add(this.dog); this.wash = laundry(this.stuff); this.group.add(this.wash.group);
  }
  get done() { return Boolean(this.walls.userData.ready && this.L.map.userData.ready && this.greens.leaves.map.userData.ready && this.greens.tufts.map.userData.ready && this.greens.bark.map.userData.ready); }
  /** `n`: the place that is taught; its neighbours are drawn with it. */
  show(n, hour, lamps, view = n) { if (this.boards !== view) { this.boards = view; const at = BOARDS[view] ?? {}; this.gaps.forEach((g, i) => { const m = g.userData.board, d = at[i]; m.visible = d !== null; m.position.x = d ?? 0; }); }
    const alone = n === 'hall', k = NAMES.indexOf(n), there = n === 'station' || alone, x = there ? 0 : SPOT[n][0]; this.places.hall.visible = alone; NAMES.forEach((m, i) => { this.places[m].visible = there ? m === n : i < 7 && Math.abs(i - k) <= 1; }); this.gaps.forEach((g, i) => { g.visible = !there && Math.abs(i - 0.5 - k) <= 1.5; }); this.gali.group.visible = !there; this.gali.stands(x); { const dog = DOGS[n], wash = WASH[n]; this.dog.visible = Boolean(dog); if (dog) { this.dog.position.set(x + dog[0], 0, dog[1]); this.dog.rotation.y = dog[2]; } this.wash.group.visible = Boolean(wash); if (wash) this.wash.group.position.set(x + wash[0], wash[1], wash[2]); }
    /* only the place that is taught throws shadows: those of its neighbours fall outside what is seen */ if (this.at !== n) { this.at = n; for (const [m, g] of Object.entries(this.places)) g.traverse((o) => { if (!o.isMesh) return; o.userData.casts ??= Boolean(o.userData.castShadow); o.castShadow = o.userData.castShadow = o.userData.casts && m === n; }); }
    this.u.lamps.value.set(lamps); this.u.evening.value = hour.dark ?? 0; this.u.skyLow.value.set(...hour.low); this.u.skyTop.value.set(...hour.top);
  }
  remove() { this.van.remove(); this.train.remove(); letGo(this.group); this.stuff.dispose(); this.walls.dispose(); this.L.remove(); for (const m of Object.values(this.greens)) { m.map.dispose(); m.dispose(); } }
}
