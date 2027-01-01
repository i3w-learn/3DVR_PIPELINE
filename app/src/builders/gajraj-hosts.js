/**
 * The two children with their guest (gajraj.js, steps 5 to 9): the boy lifts the basket and later holds up the empty
 * plate, pushes the chair and pats its cushion; the girl invites; both hold their breath with him and laugh with him;
 * in the song they march and swing with him, the boy feeds him and mends the chair, the girl rides on his trunk; and they
 * wave till he is round the bend. The same kind of acts as in gajraj-kids.js.
 */
import { palmTo, wave } from './jadu-folk.js';
import { look } from './sawan-kids.js';
import { ALL, BYE, CREAK, EAT, ROUND, SIT } from './gajraj-katha.js';
import { FEEDS } from './gajraj-mehman.js';
import { onPile, onTable } from './gajraj-khana.js';
import { after, along, clamp01, during, mix, nudge, smooth } from './gajraj-stuff.js';

const BOY = 0, GIRL = 1, B = 0.44, BACK = [2.70, -2.98, -0.38], NEAR = [1.52, -2.40, -0.40], LEFT = [-1.70, -2.70, 0.62], SINGS = [-1.72, -2.52, 0.45], LOOKS = [2.90, -3.22, -0.78], AWAY = [1.62, -2.44, -0.45], HANGS = [-1.46, -2.72, 0.16];
const round = (n) => [[23.4, ...NEAR], [26.7, 1.68, -2.62, 1.75], [28.3, 1.68, -2.62, 1.75], [30.7, 0.98, -2.44, -0.98], [33.8, 0.98, -2.44, -0.98], [36, ...AWAY]].map(([b, ...p]) => [b + n, ...p]);
/** Where the two go, in beats of the step: [boy, girl]. */
export const HOSTS = {
  eat: [along([[0, ...BACK], [1, ...BACK]]), along([[0, -0.33, -2.08, 0.80], [3.2, -0.16, -2.42, 0.95]])],
  sit: [along([[0, ...BACK], [3.7, 3.68, -4.70, -1.25], [SIT.push, 3.64, -4.68, -1.25], [5.6, 3.33, -4.24, -1.28], [7.2, 2.98, -3.82, -1.34], [SIT.there, 2.84, -3.64, -1.40], [11.4, 2.80, -3.58, -1.45], [13.8, ...LOOKS]]), along([[0, -0.16, -2.42, 0.95], [1.4, -0.18, -2.42, 0.95], [7.4, ...LEFT]])],
  creak: [along([[0, ...LOOKS], [1, ...LOOKS]]), along([[0, ...LEFT], [1, ...LEFT]])],
  together: [along([[-5, ...LOOKS], [-1.6, ...LOOKS], [0.6, 2.14, -3.26, -1.3], [2.5, 1.74, -2.84, -0.6], [4.2, ...NEAR], ...round(0), [55.6, ...AWAY], [58.2, 1.50, -2.84, 2.2], [67.0, 1.50, -2.84, 2.2], [69.8, ...NEAR], ...round(ROUND)]), along([[-5, ...LEFT], [3, ...SINGS], [55.4, ...SINGS], [57.4, ...HANGS], [68.9, ...HANGS], [71.6, ...SINGS]])],
  bye: [along([[2.6, ...AWAY], [5.4, 1.52, -2.42, 1.5], [7.4, 1.52, -2.42, 1.5], [11.8, 0.92, -2.36, -0.62], [18.6, 0.92, -2.36, -0.62], [21.5, 1.02, -2.42, -0.75]]), along([[0, ...SINGS], [20, ...SINGS], [23, -1.72, -2.46, 0.2]])],
};
export const HOSTQUICK = { sit: [2, 1], together: [2, 1], bye: [2, 1] };
/** A place of the chair as the lane counts: to its left, up, to its front. */
const ofChair = (c, x, y, z) => { const s = Math.sin(c.at[2]), k = Math.cos(c.at[2]); return [c.at[0] + x * k + z * s, y, c.at[1] - x * s + z * k]; };

export const Hosts = {
  /** Palms together before the chest in hope; `high` lifts them. */
  hopes(w, t, e, high = 0.72) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.012, who.torso * high, who.front + 0.10, [-s * 0.05, 1, 0.25], [-s, 0, 0.05], { much: e, hold: 'flat' }); } },
  /** Both hands at the sides of the face: oh! They never cover it. */
  oh(w, e) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.13), who.torso + 0.07, who.front + 0.09, [-s * 0.25, 1, 0.1], [-s * 0.5, 0.1, 0.9], { much: e, hold: 'open' }); } },
  /** Both palms press down on the air: slowly, slowly. */
  softly(w, t, e) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.09), who.torso * (0.62 + 0.10 * Math.sin(t * 3.4)), who.front + 0.17, [s * 0.15, 0.15, 1], [0, -1, 0.15], { much: e, hold: 'open' }); } },
  /** Both arms go with a beat, bent, for joy. */
  dances(w, b, e) { if (e <= 0) return; const who = this.both[w], up = Math.sin(b * Math.PI / 2 + w * 1.2); for (const i of [0, 1]) { const s = i ? 1 : -1, k = 0.5 + 0.5 * s * up; palmTo(who, i, s * (who.wide + 0.14 + 0.04 * k), who.torso * (0.62 + 0.55 * k), who.front + 0.08, [s * (0.5 - 0.3 * k), 0.75, 0.3], [0, 0.1, 1], { much: e, hold: 'open' }); } who.body.rotation.z += 0.06 * up * e; who.hips.position.x += 0.02 * up * e; },
  /** Both hands on the two ends of a thing. */
  holds(w, at, turn, half, e, how = {}) { if (e <= 0) return; const c = Math.cos(turn), s = Math.sin(turn); this.late.push(() => { for (const i of [0, 1]) { const q = i ? 1 : -1; this.hand(w, i, [at[0] + q * half * c, at[1] + (how.y ?? 0), at[2] - q * half * s], how.f ?? [-q * 0.25, 0.15, 0.9], how.n ?? [-q, 0.25, 0], { much: e, hold: 'grab', along: 0.5 }); } }); },

  /** He lifts the basket off, and there it is, gold and steaming; she says: eat! When all is gone he shows the empty plate. */
  do_eat(step, t, b) {
    const [boy, girl] = this.both, K = this.king(), S = this.world.eyes().things, W = step.lines[0].words, w = this.world.since(step, b), food = onTable(-0.02, 0.12, -0.04), lift = during(b, EAT.lifts - 1.2, EAT.down - 1.0, 0.7), says = during(t, W[1][0] - 0.2, W[2][1] + 0.4, 0.3), first = during(b, EAT.eats, EAT.eats + 4.4, 0.5), full = during(w, EAT.all, EAT.all + 6, 0.6), shows = after(w, EAT.shows - 0.6, 0.6), idle = clamp01(after(b, 14.4, 1) * (1 - after(w, 1.5, 1)));
    look(girl, 'open', 'smile'); look(boy, 'open', 'smile'); this.holds(BOY, S.cover, S.cover[3], 0.375, lift, { y: 0.03 }); boy.body.rotation.x += 0.20 * during(b, EAT.lifts - 1.0, EAT.lifts + 1.0, 0.5); boy.body.rotation.y -= 0.35 * during(b, EAT.up, EAT.down + 0.4, 0.7);
    this.looks[BOY].push([S.cover, lift * 0.7], [food, during(b, 3.4, 5.4, 0.5)], [K, during(b, 5.2, EAT.eats + 1.5, 0.6)], ['child', during(b, 11.4, 14, 0.6)]); this.looks[GIRL].push([food, during(b, 0.4, 3.2, 0.5)], [K, during(b, 3.2, EAT.eats + 1.2, 0.6)], ['child', during(b, 11, 14, 0.6)]);
    this.ask(GIRL, 1, says, t); this.point(GIRL, 1, food, during(b, 1.0, 3.6, 0.5)); this.hopes(GIRL, t, during(b, 6.6, EAT.eats - 0.1, 0.5)); this.hopes(BOY, t, during(b, 5.6, EAT.eats - 0.1, 0.5));
    if (first > 0) { this.laugh(BOY, first); this.laugh(GIRL, first); this.clap(GIRL, t, first); this.clap(BOY, t, first); this.jump(BOY, t, step.beat0 + 12 * B, 0.10); }
    if (w > -90) {
      this.looks[BOY].push([food, during(w, 1.2, EAT.sweeps + 1, 0.6)], [K, during(w, EAT.sweeps + 0.6, EAT.shows, 0.6)], ['child', after(w, EAT.shows + 1, 0.8)]); this.looks[GIRL].push([K, during(w, 1.2, EAT.all + 2.5, 0.6)], ['child', after(w, EAT.all + 3.4, 0.8)]); if (w > 3.3 && w < EAT.all + 1) { look(boy, 'wide', 'oh'); look(girl, 'wide', 'oh'); } this.oh(GIRL, during(w, 3.2, EAT.all + 0.6, 0.5)); if (full > 0.05) { this.laugh(GIRL, full); this.clap(GIRL, t, full); this.shake(GIRL, t, 0.6 * full); }
      if (shows > 0) { this.laugh(BOY, shows); this.holds(BOY, S.plate, S.plate[3], 0.24, shows, { f: [0, 0.8, 0.5], y: -0.02 }); this.jump(BOY, t, step.beat0 + (b - w + EAT.shows + 3.2) * B, 0.09); }
    }
    if (idle > 0.02) { this.play(t, [idle, idle]); this.looks[GIRL].push(['child', 0.8 * idle]); }
  },

  /** "Come, sit!" She shows him the chair; he pushes it up from behind and pats the cushion. Then both let him down with their hands. */
  do_sit(step, t, b) {
    const [boy, girl] = this.both, K = this.king(), S = this.world.eyes().things, W = step.lines[0].words, seat = ofChair(S.chair, 0, 0.62, 0), come = during(t, W[0][0] - 0.25, W[1][1] + 0.05, 0.3), there = during(t, W[1][1] - 0.1, W[3][1] + 0.7, 0.4), push = during(b, SIT.push - 0.6, SIT.there + 0.5, 0.6), pat = during(b, SIT.there + 0.3, 11.2, 0.5), soft = during(b, SIT.sinks - 0.4, SIT.sits - 0.4, 0.9), glad = after(b, SIT.sits - 0.4, 0.8);
    look(girl, 'open', 'smile'); look(boy, 'open', 'smile'); this.ask(GIRL, 1, come, t); this.ask(GIRL, 0, come * 0.8, t); this.point(GIRL, 1, seat, there); girl.body.rotation.x += 0.10 * come * Math.abs(Math.sin(t * 4)); this.looks[GIRL].push([K, during(b, -1, 3.6, 0.5)], [seat, during(b, 3.6, 7, 0.6)], ['child', during(b, 8, 11, 0.8)], [K, after(b, 11.4, 1)]);
    if (push > 0) { boy.body.rotation.x += 0.15 * push; boy.head.rotation.x -= 0.08 * push; /* beside the post, not behind it: his face is seen */ this.late.push(() => { for (const [i, y, z] of [[0, 0.50, -0.34], [1, 0.60, -0.50]]) this.hand(BOY, i, ofChair(S.chair, 0.70, y + 0.08, z), [0, 0.7, 0.7], [0, 0, 1], { much: push, hold: 'open' }); }); }
    if (pat > 0) { const down = Math.max(...SIT.pats.map((n) => nudge(b, n - 0.35, 0.9))); boy.body.rotation.x += 0.24 * pat; this.late.push(() => { for (const i of [0, 1]) this.hand(BOY, i, ofChair(S.chair, 0.42 + 0.08 * i, 0.73 + 0.16 * (1 - down), 0.05 + 0.12 * i), [0, -0.1, 1], [0, -1, 0.1], { much: pat, hold: 'flat' }); }); }
    this.looks[BOY].push([seat, during(b, 0, 11, 1)], [K, after(b, 11.5, 1)], ['child', during(b, 12, 14.4, 0.7)]); this.ask(BOY, 0, during(b, 11.6, 14.8, 0.6), t); this.softly(BOY, t, soft); this.softly(GIRL, t, soft); if (soft > 0.5 && b > SIT.sinks + 2.2) { look(boy, 'wide', 'oh'); look(girl, 'wide', 'oh'); } if (glad > 0) { this.laugh(BOY, glad); this.laugh(GIRL, glad); this.clap(GIRL, t, glad); this.clap(BOY, t, glad); }
  },

  /** The cries: they stand as still as he does. The bump lifts them off the ground. Then one looks at the other, and all laugh. */
  do_creak(step, t, b) {
    const [boy, girl] = this.both, C = CREAK, tense = during(b, C.cries[0] - 0.05, C.laughs - 0.2, 0.3), laugh = during(b, C.laughs + 0.3, 30, 0.9), calm = after(b, 29, 1.6), S = this.world.eyes().things, chair = ofChair(S.chair, 0.5, 0.4, 0.3), K = this.king();
    look(girl, tense > 0.5 ? 'wide' : 'open', tense > 0.5 ? 'oh' : 'smile'); look(boy, tense > 0.5 ? 'wide' : 'open', tense > 0.5 ? 'oh' : 'smile'); this.clap(GIRL, t, 1 - after(b, 1.8, 0.8)); this.clap(BOY, t, 1 - after(b, 2.3, 0.8)); this.hopes(GIRL, t, during(b, 2.4, 4.1, 0.6)); this.hopes(BOY, t, during(b, 2.8, 4.1, 0.6));
    const up = during(b, C.cries[0], C.folds + 0.4, 0.3), help = during(b, C.folds + 0.2, C.lands + 0.4, 0.6), quiet = during(b, C.lands + 0.5, C.laughs + 0.4, 0.5); this.oh(GIRL, up); this.oh(BOY, up); this.softly(GIRL, t, help); this.softly(BOY, t, help); C.cries.forEach((c, n) => { for (const w of [0, 1]) this.jump(w, t, step.beat0 + (c + 0.55) * B, 0.035 + 0.02 * n, 0.22); });
    for (const w of [0, 1]) { this.jump(w, t, step.beat0 + (C.lands + 1.15) * B, 0.15, 0.46); this.looks[w].push([K, 0.7 * (1 - tense) * (1 - laugh)], [chair, during(b, C.cries[0], C.cries[2] + 2.4, 0.4)], [K, during(b, C.cries[2] + 2, C.lands + 0.6, 0.5)], ['other', 0.95 * quiet], ['child', during(b, C.laughs + 1.5 + w * 1.4, C.laughs + 6 + w, 0.7)], [K, during(b, C.laughs + 6.4 + w, 29, 0.8)]); }
    if (laugh > 0) { for (const w of [0, 1]) { this.laugh(w, laugh); this.shake(w, t, laugh); } this.clap(GIRL, t, during(b, C.laughs + 0.8, C.laughs + 6, 0.5)); for (const i of [0, 1]) { this.hurrah(BOY, i, t, during(b, C.laughs + 1.2, C.laughs + 6.5, 0.5)); this.hip(GIRL, i, during(b, C.laughs + 6.2, 29, 0.6)); } this.clap(BOY, t, during(b, C.laughs + 6.6, 29, 0.6)); for (let n = 0; n < 3; n += 1) this.jump(BOY, t, step.beat0 + (C.laughs + 2.4 + n * 2) * B, 0.11); this.jump(GIRL, t, step.beat0 + (C.laughs + 3.4) * B, 0.10); }
    if (calm > 0.02) { this.play(t, [calm, calm]); this.looks[GIRL].push(['child', 0.7 * calm]); }
  },

  /** Every line with its own act, twice; in the music she swings on his trunk while he mends the chair. */
  do_together(step, t, b) {
    const [boy, girl] = this.both, K = this.king(), E = this.world.eyes(), S = E.things, two = b > 60, c = two ? b - ROUND : b, on = (from, to, fade = 0.7) => during(c, from, to, fade), H = E.house;
    look(girl, 'open', 'smile'); look(boy, 'open', 'smile'); const march = on(4, 12.2, 0.9), up = Math.abs(Math.sin(b * Math.PI)), swing = on(12.1, 20, 0.9), SW = Math.sin(c * Math.PI / 2), L = Math.sin((c - 0.45) * Math.PI / 2), first = b < 4 ? 1 - after(b, 3.2, 0.9) : 0;
    // He laughs, and gets up again: they call him with both arms.
    if (first > 0) { for (const w of [0, 1]) this.looks[w].push([K, first]); this.clap(GIRL, t, first * during(b, -6, -1, 0.8)); this.dances(GIRL, b, first * after(b, -1.4, 0.8)); }
    // हाथी राजा कहाँ चले
    if (march > 0) {
      for (const who of [boy, girl]) who.feet.forEach((f, i) => { const mine = (((Math.floor(b) % 2) + 2) % 2 === i) ? 0 : 1; f.y += 0.085 * march * mine * up; f.z += 0.04 * march * mine * up; }); for (const i of [0, 1]) { const s = i ? 1 : -1, k = Math.cos(b * Math.PI) * s; palmTo(boy, i, s * (boy.wide + 0.06), boy.torso * (0.50 + 0.16 * k), boy.front + 0.10 + 0.05 * k, [-s * 0.25, 0.75, 0.65], [-s * 0.6, 0, -0.5], { much: march, hold: 'fist' }); }
      boy.body.rotation.z += 0.08 * Math.sin(b * Math.PI) * march; girl.body.rotation.z += 0.05 * Math.sin(b * Math.PI) * march; const a = on(7.8, 12.4, 0.6); this.ask(GIRL, 1, a, t); this.ask(GIRL, 0, a * 0.85, t); this.looks[GIRL].push(['child', on(4, 7.6)], [K, on(7.8, 12.2)]); this.looks[BOY].push([K, on(4, 8)], ['child', on(8.2, 12)]);
    }
    // सूँड हिला कर
    if (swing > 0) { this.trunk(GIRL, 1, SW, L, swing); this.trunk(BOY, 0, SW, L, swing); this.looks[GIRL].push([K, on(12, 15.6)], ['child', on(15.8, 20)]); this.looks[BOY].push(['child', on(12.4, 16)], [K, on(16.2, 20)]); }
    // मेरे घर भी आओ ना
    const mine = on(19.7, 21.9, 0.4), house = on(21.6, 24.3, 0.6), come = on(23.0, 27.9, 0.7), leads = on(23.8, 27.3, 0.5), wing = 0.5 + 0.5 * Math.sin((c - 24) * Math.PI); this.showsHouse(girl, after(c, 21.5, 1.4), Math.max(mine, house) * (1 - leads)); if (leads > 0) { this.late.push(() => this.hand(GIRL, 1, [E.tip[0], E.tip[1] + 0.012, E.tip[2]], [0.75, 0.10, 0.30], [-0.05, 1, -0.15], { much: leads, hold: 'grab', along: 0.45 })); girl.body.rotation.z += 0.05 * leads * Math.sin((c - 24) * Math.PI / 2) ** 2; } if (come > 0) for (const i of [0]) { const s = -1; palmTo(girl, i, s * (girl.wide + 0.16 - 0.09 * wing), girl.torso * (0.62 + 0.26 * wing), girl.front + 0.20 - 0.10 * wing, [-s * 0.15, 0.55 + 0.4 * wing, 0.8 - 0.9 * wing], [0, 0.8, -0.6], { much: come, hold: 'open' }); } this.looks[GIRL].push(['child', mine], [H, 0.7 * house], [K, come]); this.dances(BOY, b, on(20, 23.6, 0.7)); this.looks[BOY].push([K, on(20, 23.4)]);
    // हलवा-पूरी खाओ ना
    const takes = on(26.7, 28.9, 0.8), gives = on(28.1, ALL.given + 0.9, 0.8), top = onPile(8), eats = on(ALL.eaten - 0.4, 37.4, 0.6); if (takes > 0 || gives > 0) { boy.body.rotation.x += 0.26 * takes; this.late.push(() => { this.hand(BOY, 1, [top[0] - 0.02, top[1] + 0.03, top[2]], [0, -0.1, 1], [0, -1, 0.1], { much: takes, hold: 'grab' }); this.hand(BOY, 1, [FEEDS[0], FEEDS[1] - 0.05, FEEDS[2]], [0, 0.35, 0.9], [0, 1, -0.1], { much: gives * (1 - takes), hold: 'give' }); }); }
    this.looks[BOY].push([top, on(26, 28.5)], [K, on(29.5, 34.5)], ['child', on(35, 38)]); this.point(GIRL, 1, onTable(0, 0.1, 0), on(27.6, 30.6, 0.6)); this.hopes(GIRL, t, on(30.8, 33.6, 0.6)); this.looks[GIRL].push([onTable(0, 0.1, 0), on(27.6, 30)], [K, on(30.2, 36)], ['child', on(34, 36.5)]); if (eats > 0.1) { this.laugh(BOY, eats); this.laugh(GIRL, eats); this.clap(GIRL, t, eats * (1 - on(35.6, 40, 0.6))); this.clap(BOY, t, eats); }
    // आओ बैठो कुर्सी पर
    const asks = on(35.8, 38.4, 0.5), seat = ofChair(S.chair, 0, 0.62, 0), sit = on(38.6, 44, 0.8); this.ask(GIRL, 1, asks, t); this.ask(GIRL, 0, asks * 0.8, t); this.ask(BOY, 0, on(37.4, 39.4, 0.5), t); this.softly(GIRL, t, sit); this.softly(BOY, t, sit); this.looks[GIRL].push([K, on(36, 45)]); this.looks[BOY].push([seat, on(38, 40.5)], [K, on(40.6, 45)]);
    // कुर्सी बोली चर-चर-चर
    const tense = during(c, 46.4, two ? 50.8 : ALL.lands + 1.2, 0.5), C = ALL; if (tense > 0.5) for (const who of [boy, girl]) look(who, 'wide', 'oh'); this.hopes(GIRL, t, on(44, 47.8, 0.7)); this.hopes(BOY, t, on(44.2, 47.8, 0.7)); const start = during(c, 47.8, two ? 50.8 : 51.6, 0.35); this.oh(GIRL, start); this.oh(BOY, start); for (const w of [0, 1]) { this.looks[w].push([seat, tense * (two ? 1 : 1 - after(b, 50.6, 0.6))], [K, 0.6 * on(50.8, 57)]); if (!two) { C.cries.forEach((n, k) => this.jump(w, t, step.beat0 + (n + 0.55) * B, 0.03 + 0.015 * k, 0.22)); this.jump(w, t, step.beat0 + (C.lands + 1.15) * B, 0.14, 0.46); } }
    if (!two) { const l = during(b, C.lands + 1.0, 58.5, 0.7); if (l > 0) { for (const w of [0, 1]) { this.laugh(w, l); this.shake(w, t, l); this.looks[w].push(['child', 0.6 * during(b, 56, 58, 0.5)]); } this.clap(GIRL, t, during(b, 55.2, 57.4, 0.5)); this.hurrah(BOY, 0, t, l * 0.9); this.hurrah(BOY, 1, t, l * 0.9); } }
    this.ride(t, b); this.mends(t, b, S);
    if (two && b > 114) { const joy = during(b, 114.6, 126, 0.8), calm = after(b, 125, 2); for (const w of [0, 1]) { this.laugh(w, joy); this.looks[w].push([K, during(b, 114.4, 118, 0.6)], ['child', after(b, 118.2, 1)]); for (const i of [0, 1]) this.hurrah(w, i, t, during(b, 114.8 + w * 0.3, 121, 0.6)); for (const n of [115.5, 118, 120]) this.jump(w, t, step.beat0 + (n + w * 0.4) * B, 0.13, 0.42); this.clap(w, t, during(b, 121, 126, 0.7)); } if (calm > 0.02) this.play(t, [calm, calm]); }
  },
  /** His trunk goes once round her waist: both hands on it, she hangs in the ring as on a swing, and her legs dangle. */
  ride(t, b) {
    const girl = this.both[GIRL], { ring } = this.world.eyes(), g = girl.group, waits = during(b, 57.4, ALL.closed, 0.8), e = during(b, ALL.closed - 0.4, ALL.down + 0.3, 0.8), held = during(b, ALL.closed - 1.0, ALL.down + 0.6, 0.8); this.looks[GIRL].push([this.king(), waits], ['child', during(b, ALL.high - 0.6, ALL.down + 2, 0.8)]); this.hopes(GIRL, t, waits * (1 - held)); if (held <= 0) return;
    const at = (girl.leg + 0.145) * g.scale.x, [nx, ny, nz] = ring.up, s = ny < 0 ? -1 : 1, roll = Math.atan2(-nx * s, ny * s) * e, tilt = Math.atan2(nz * s, ny * s) * e * 0.6; if (e > 0) { g.position.set(mix(g.position.x, ring.at[0] + at * Math.sin(roll), e), Math.max(0, mix(g.position.y, ring.at[1] - at * Math.cos(roll), e)), mix(g.position.z, ring.at[2] - at * Math.sin(tilt), e)); g.rotation.z = roll; g.rotation.x = tilt; }
    const air = smooth(clamp01(g.position.y / 0.16)); girl.feet.forEach((f, i) => { const k = b * Math.PI / 2 + i * Math.PI; f.y = mix(f.y, 0.045 + 0.035 * Math.sin(k), air); f.z = mix(f.z, 0.03 + 0.075 * Math.sin(k - 0.6), air); f.tip = mix(f.tip, 0.55, air); }); this.laugh(GIRL, air); girl.head.rotation.z += 0.10 * Math.sin(b * Math.PI / 2) * air;
    this.late.push(() => { for (const i of [0, 1]) { const q = i ? 1 : -1, p = ring.holds[i]; this.hand(GIRL, i, [p[0], p[1] + 0.085, p[2] + 0.03], [-q * 0.35, -0.1, 0.9], [0, -1, 0.15], { much: held, hold: 'grab', along: 0.45 }); } });
  },
  /** Six logs, one after the other, each pressed home with both hands. */
  mends(t, b, S) { const e = during(b, ALL.logs - 0.6, 66.8, 0.8); if (e <= 0) return; const boy = this.both[BOY], k = ((b - ALL.logs) / 1.4) % 1, down = smooth(clamp01(k * 2.4)) * (1 - smooth((k - 0.7) / 0.3)); boy.body.rotation.x += (0.12 + 0.16 * down) * e; this.late.push(() => { for (const i of [0, 1]) this.hand(BOY, i, ofChair(S.chair, 0.78 - 0.06 * i, 0.50 + 0.20 * (1 - down), 0.34 + 0.14 * i), [0, -0.1, 1], [0, -1, 0.1], { much: e, hold: 'flat' }); }); this.looks[BOY].push([ofChair(S.chair, 0.7, 0.3, 0.4), 0.8 * e], ['child', 0.7 * during(b, 62.5, 64.6, 0.6)]); },

  /** Bye-bye! She waves from the first word; he brings the plate of ladoos; and both wave till the bend of the lane. */
  do_bye(step, t) {
    const K = this.king(), S = this.world.eyes().things, [boy, girl] = this.both, D = BYE.dish, fetch = after(t, D[0] - 0.5, 0.45), out = during(t, D[1] - 0.4, BYE.eats + 0.6, 0.6), ate = during(t, BYE.eats + 0.1, BYE.eats + 1.8, 0.35), last = after(t, BYE.goes + 1.6, 0.8); look(girl, 'open', 'smile'); look(boy, 'open', 'smile');
    wave(girl, 0, t, Math.max(during(t, 0.6, 4.8, 0.4), last)); this.hopes(GIRL, t, during(t, 5.4, BYE.eats, 0.5)); this.clap(GIRL, t, ate); if (ate > 0.2 || t < 4) { this.laugh(GIRL, Math.max(ate, during(t, 0.8, 4, 0.4))); this.laugh(BOY, ate); }
    this.looks[GIRL].push(['child', during(t, 0.6, 2.4, 0.4)], [K, during(t, 2.4, BYE.goes + 3.2, 0.5)], ['child', during(t, BYE.goes + 3.6, BYE.goes + 5, 0.5)], [K, after(t, BYE.goes + 5.2, 0.6)]); this.looks[BOY].push([K, 1 - after(t, 1.4, 0.5)], [S.dish, during(t, 1.6, D[1], 0.5)], [K, during(t, D[1], BYE.goes + 2.4, 0.5)], ['child', during(t, BYE.goes + 2.6, BYE.goes + 4, 0.5)], [K, after(t, BYE.goes + 4.2, 0.6)]);
    wave(boy, 0, t, Math.max(during(t, 0.2, D[0] - 0.6, 0.35), last)); if (fetch > 0) { const both = fetch * (1 - last), c = Math.cos(S.dish[3]), n = Math.sin(S.dish[3]); this.late.push(() => { for (const i of [0, 1]) { const q = i ? 1 : -1; this.hand(BOY, i, [S.dish[0] + q * 0.105 * c, S.dish[1] - 0.012, S.dish[2] - q * 0.105 * n], [-q * 0.2, 0.05, 1], [-q * 0.35, 1, 0], { much: i ? fetch : both, hold: 'give', along: 0.6 }); } }); boy.body.rotation.x += 0.12 * during(t, D[0] - 0.4, D[0] + 0.7, 0.4); } boy.head.rotation.x -= 0.08 * out;
  },
};
