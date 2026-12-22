/**
 * The teacher's app.
 *
 * Eight screens, one at a time, in the order a lesson happens:
 *
 *   splash → home ⇄ library
 *              └→ pairing → player → rest → home
 *
 * There is no sign-in. Everything runs offline, on the kit's own Wi-Fi, so
 * there is nothing a password could protect: which devices belong together
 * is settled by the kit secret built into the apps. The centre's name and
 * language come from centre.json, set once when the kit is prepared.
 *
 * with the teacher guide reachable from Help. Each screen is a small object
 * with `html()` (what it looks like) and, where something on it changes by
 * itself, `update()` (called four times a second). Nothing is redrawn
 * wholesale while a lesson is on screen, because the lesson lives in a frame
 * inside the player and redrawing would restart it.
 *
 * The design is the Figma file "VR learning system", tablet screens T01–T20.
 */

import { icon } from './icons.js';
import { LOW_BATTERY, Room, sendEveryoneToWaiting } from './room.js';
import { LANGUAGE_NAMES, LANGUAGE_NAMES_IN, STRINGS } from './strings.js';

/** Children have watched this long: warn the teacher. */
const LONG_MS = 8 * 60 * 1000;
/** Children have watched this long: stop, whatever is on. */
const REST_AT_MS = 10 * 60 * 1000;
/** How long the rest between lessons is. */
const REST_MS = 5 * 60 * 1000;
/** The volume slider stops here; this point is the lessons' normal loudness. */
const SAFE_MAX = 80;

const params = new URLSearchParams(location.search);
/** What the tablet app put in the address, passed on to the lesson page. */
const carried = Object.fromEntries(['classroom', 'log'].filter((k) => params.has(k)).map((k) => [k, params.get(k)]));

const root = document.getElementById('app');

const state = {
  screen: 'splash',
  lang: remembered('class.lang') ?? 'en',
  centre: null,
  lessons: [],
  picked: null, // an entry of `lessons`
  room: null,
  back: 'home', // where Close on the library or the guide returns to
  afterPick: 'home',
  play: null, // { watched, last, warned, leaving }
  rest: null, // { until, lesson, minutes, headsets }
  dismissed: new Set(), // lost-connection warnings the teacher has closed, as "id@seen"
  watching: null, // the headset whose view the lesson picture shows, or null for the teacher's own
  pointing: false, // the next tap on the lesson picture marks where the children should look
  pointedAt: -Infinity, // when she last did, to say so for a moment
  alone: false, // Play was tapped with no headset connected, and she has been told
  volume: SAFE_MAX,
  grade: remembered('class.grade'), // which class's lessons the library shows: nur, lkg, ukg or demo
};

/** The classes, in the order the library's tabs show them. */
const GRADES = ['nur', 'lkg', 'ukg', 'demo'];

/** Which class a lesson is for, from its name: eng-lkg-…, evs-ukg-…; the short demos have none. */
function gradeOf(lesson) {
  return lesson.lesson.match(/^[a-z]+-(nur|lkg|ukg)-/)?.[1] ?? 'demo';
}

/** One tab per class, with how many lessons it has. */
function gradeTabs() {
  return `<div class="grades" role="tablist">${GRADES
    .map((grade) => {
      const n = state.lessons.filter((l) => gradeOf(l) === grade).length;
      return n ? `<button type="button" role="tab" data-action="grade" data-grade="${grade}" aria-selected="${grade === state.grade}">${t(`grade_${grade}`)}<small>${n}</small></button>` : '';
    })
    .join('')}</div>`;
}

function remembered(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function remember(key, value) {
  try { localStorage.setItem(key, value); } catch { /* a tablet that forgets asks again */ }
}

/** A line of text in the current language, with `{marks}` filled in. */
function t(key, values = {}) {
  const text = STRINGS[state.lang]?.[key] ?? STRINGS.en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** Minutes and seconds, the way a clock shows them: 3:12. */
function clock(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// A headset's number arrives over the Wi-Fi from whatever device sent it, so
// it is never trusted as markup.
/** One particular loss of one headset: the same headset lost again later is a new one. */
const lossOf = (headset) => `${headset.id}@${headset.seen}`;
const headsetName = (headset) => t('headset', { n: esc(String(headset.id).padStart(2, '0')) });
const lessonName = (lesson) => lesson?.name[state.lang] ?? lesson?.name.en ?? '';

// Every button but Sign in says `type="button"`. A button inside a form is
// otherwise a "submit" button, and the Enter key presses the first one it
// finds: Enter on the password would have switched the language instead.
function languageToggle() {
  return `<div class="lang" role="group">${Object.entries(LANGUAGE_NAMES)
    .map(([code, name]) => `<button type="button" data-action="lang" data-lang="${code}" aria-pressed="${code === state.lang}">${name}</button>`)
    .join('')}</div>`;
}

const logo = `<span class="logo">${icon('headset')}</span>`;

/* ───────────────────────────── the headset tiles ───────────────────────── */

const STATE_ICON = { ready: 'check', playing: 'play', connecting: 'link', reconnecting: 'refresh', disconnected: 'wifiOff', removed: 'eyeOff' };

function badge(kind) {
  const key = `state${kind[0].toUpperCase()}${kind.slice(1)}`;
  return `<span class="badge" data-state="${kind}">${icon(STATE_ICON[kind])}${t(key)}</span>`;
}

function battery(headset) {
  if (headset.battery === null) return '';
  return `<span class="battery"${headset.battery <= LOW_BATTERY ? ' data-low' : ''}>${icon('battery')}${headset.battery}%</span>`;
}

/** The big tiles on the pairing screen. */
function pairingTiles() {
  return state.room.headsets
    .map((headset) => {
      const kind = state.room.stateOf(headset, false);
      if (kind === 'looking') {
        return `<div class="tile" data-state="looking">${icon('search')}<span>${t('lookingFor', { headset: headsetName(headset) })}</span></div>`;
      }
      // Heard once and silent now: on this screen that is "still connecting".
      const shown = kind === 'ready' ? 'ready' : 'connecting';
      return `<div class="tile" data-state="${shown}"><span class="round">${icon('headset')}</span><b>${headsetName(headset)}</b>${badge(shown)}${battery(headset)}</div>`;
    })
    .join('');
}

/**
 * The short rows beside the picture on the player screen. Each headset in
 * the lesson has a See button: the picture then shows what that child is
 * looking at.
 */
function playerRows(playing, started) {
  return state.room.headsets
    .filter((headset) => headset.seen)
    .map((headset) => {
      const kind = state.room.stateOf(headset, playing);
      const id = String(headset.id);
      const on = state.watching === id;
      const see = started && kind !== 'disconnected'
        ? `<button type="button" class="see" data-action="see" data-id="${esc(id)}" aria-pressed="${on}">${icon('eye')}${t('see')}</button>`
        : '';
      return `<div class="row" data-state="${kind}"${on ? ' data-seeing' : ''}>${icon('headset')}<b>${headsetName(headset)}</b>${badge(kind)}${see}</div>`;
    })
    .join('');
}

/**
 * Replace what is inside an element only when it changes. The player redraws
 * four times a second, and swapping a button out from under the teacher's
 * finger loses her tap.
 */
function setHtml(element, html) {
  if (element.dataset.html === html) return;
  element.innerHTML = html;
  element.dataset.html = html;
}

/* ──────────────────────────────── the screens ──────────────────────────── */

const SCREENS = {
  splash: {
    html: () => `
      <div class="night">
        ${languageToggle()}
        <div class="moon"></div><div class="hill hill-a"></div><div class="hill hill-b"></div><div class="door"></div>
        <div class="splash-middle">
          <span class="logo logo-big">${icon('headset')}</span>
          <h1>${t('product')}</h1>
          <p class="programme">${esc(state.centre?.name ?? '')}</p>
          <div class="dots"><i></i><i></i><i></i></div>
        </div>
      </div>`,
  },

  home: {
    html: () => `
      <header class="bar">
        ${logo}
        <div class="title"><b>${esc(state.centre.name)}</b><small>${esc(state.centre.village)} · ${esc(state.centre.district)} · ${LANGUAGE_NAMES_IN[state.lang][state.lang]}</small></div>
        <button type="button" class="link" data-action="guide">${icon('help')}${t('help')}</button>
        <button type="button" class="button" data-action="library">${icon('grid')}${t(state.picked ? 'changeLesson' : 'chooseLesson')}</button>
        ${languageToggle()}
      </header>
      <main class="home">
        ${state.picked
          ? `<div class="lesson picked"><img src="${state.picked.picture}" alt=""><span class="tick">${icon('check')}</span>
               <div class="caption"><b>${esc(lessonName(state.picked))}</b><span>${icon('clock')}${t('minutes', { n: state.picked.minutes })}</span></div></div>
             <p class="ready-line">${t('readyToShow', { lesson: esc(lessonName(state.picked)) })}</p>`
          : `<div class="empty-slot"><div class="easel"></div><b>${t('noLesson')}</b><span>${t('noLessonHint')}</span></div>`}
        <button type="button" class="button primary big" data-action="pair">${icon('headset')}${t('startPairing')}</button>
        ${state.picked ? `<button type="button" class="button" data-action="preview">${icon('eye')}${t('preview')}</button>` : ''}
        <p class="pill">${icon('info')}${t(state.picked ? 'switchOn' : 'pairFirst')}</p>
      </main>`,
  },

  library: {
    html: () => `
      <header class="bar">
        <div class="title"><b>${t('libraryTitle')}</b><small>${t('libraryHint')}</small></div>
        <button type="button" class="button" data-action="close">${icon('close')}${t('close')}</button>
        ${languageToggle()}
      </header>
      <main class="library">
        ${gradeTabs()}
        ${state.lessons
          .map((lesson) => `
            <button type="button" class="lesson${lesson === state.picked ? ' picked' : ''}" data-action="pick" data-lesson="${lesson.lesson}" data-grade="${gradeOf(lesson)}"${gradeOf(lesson) === state.grade ? '' : ' hidden'}${lesson.locked ? ' disabled' : ''}>
              <img src="${lesson.picture}" alt="" loading="lazy">
              ${lesson === state.picked ? `<span class="tick">${icon('check')}</span>` : ''}
              ${lesson.locked ? `<span class="tag">${t('needsSignOff')}</span>` : ''}
              <div class="caption"><b>${esc(lessonName(lesson))}</b><span>${icon('clock')}${t('minutes', { n: lesson.minutes })}</span></div>
            </button>`)
          .join('')}
      </main>`,
  },

  pairing: {
    html: () => `
      <header class="bar">
        <div class="title"><b>${t('pairingTitle')}</b><small>${esc(state.centre.name)} · ${state.picked ? t('lessonLine', { lesson: esc(lessonName(state.picked)) }) : t('noLessonLine')}</small></div>
        <span class="count" id="count"></span>
        <button type="button" class="button primary" data-action="paired" id="paired"></button>
        ${languageToggle()}
      </header>
      <main class="pairing">
        <div class="banner" id="pair-banner"></div>
        <div class="tiles" id="tiles"></div>
      </main>`,
    update() {
      const { room } = state;
      room.forgetLost();
      const ready = room.readyCount;
      const all = room.expectedCount;
      document.getElementById('count').innerHTML = `${icon('headset')}${t('readyCount', { ready, all })}`;

      const button = document.getElementById('paired');
      button.disabled = ready === 0;
      button.innerHTML = ready === 0
        ? `${icon('check')}${t('done')}`
        : ready < all ? `${icon('check')}${t('startWith', { n: ready })}` : `${icon('play')}${t('startWithAll', { n: ready })}`;

      const banner = document.getElementById('pair-banner');
      banner.dataset.kind = ready === 0 ? 'info' : 'good';
      banner.innerHTML = ready === 0
        ? `${icon('search')}<div><b>${t('searching')}</b></div>`
        : `${icon('check')}<div><b>${ready < all ? t('someReady', { ready, missing: all - ready }) : t('allReady', { ready })}</b></div>`;

      document.getElementById('tiles').innerHTML = pairingTiles();
    },
  },

  player: {
    html: () => `
      <header class="bar">
        <div class="title"><b>${esc(lessonName(state.picked))}</b><small>${esc(state.centre.name)}</small></div>
        <span class="chip" id="lesson-time"></span>
        <span class="grow"></span>
        <button type="button" class="button danger" data-action="stop">${icon('stop')}${t('stopAll')}</button>
        ${languageToggle()}
      </header>
      <main class="player">
        <section class="watch">
          <div class="banner" id="play-banner" hidden></div>
          <div class="stage">
            <iframe id="lesson" title="${esc(lessonName(state.picked))}" src="${lessonAddress()}"></iframe>
            <img id="poster" src="${state.picked.picture}" alt="">
            <span class="label" id="label"></span>
            <button type="button" class="seeing" id="seeing" data-action="see" data-id="" hidden></button>
            <button type="button" class="point" id="point" data-action="point-mode" disabled></button>
            <div class="tap" id="tap" data-action="point-here" hidden></div>
          </div>
          <div class="progress"><i id="bar"></i><b id="knob"></b></div>
          <div class="times"><span id="at">0:00</span><span id="total"></span></div>
          <div class="controls">
            <button type="button" class="button" data-action="seek" data-by="-10000">${icon('back')}${t('seconds', { n: 10 })}</button>
            <button type="button" class="button primary big" data-action="toggle" id="toggle"></button>
            <button type="button" class="button" data-action="seek" data-by="10000">${icon('forward')}${t('seconds', { n: 10 })}</button>
          </div>
          <label class="volume">${icon('volume')}<b>${t('volume')}</b>
            <input type="range" id="volume" min="0" max="100" value="${state.volume}">
            <span>${t('safeMax')}</span>
          </label>
        </section>
        <aside class="room">
          <span class="count" id="count"></span>
          <div id="rows"></div>
        </aside>
      </main>
      <div class="dim" id="long" hidden>
        <div class="card dialog">
          <div class="hourglass"></div>
          <h1>${t('longTitle')}</h1>
          <p class="lead">${t('longHelp', { n: LONG_MS / 60000, max: REST_AT_MS / 60000 })}</p>
          <div class="pair">
            <button type="button" class="button" data-action="let-finish">${icon('play')}${t('letFinish')}</button>
            <button type="button" class="button danger" data-action="stop">${icon('stop')}${t('stopNow')}</button>
          </div>
        </div>
      </div>`,
    update() {
      const play = state.play;
      const info = teacher()?.info();
      const now = performance.now();
      const playing = Boolean(info?.started && !info.paused && !info.over);
      if (playing) play.watched += now - play.last;
      play.last = now;

      // Finished, or stopped: the headsets are back on their waiting screens.
      // A moment's grace before the frame is thrown away, so the message that
      // says so has left the tablet.
      if (info?.over && !play.leaving) {
        play.leaving = true;
        setTimeout(() => startRest(info.total), 400);
      }
      if (playing && play.watched >= REST_AT_MS) teacher().stop();
      if (playing && play.watched >= LONG_MS && !play.warned) {
        play.warned = true;
        document.getElementById('long').hidden = false;
      }

      const chip = document.getElementById('lesson-time');
      chip.innerHTML = `${icon('clock')}${t('lessonTime', { time: clock(play.watched), rest: clock(REST_AT_MS) })}`;
      chip.toggleAttribute('data-long', play.watched >= LONG_MS);

      const total = info?.total ?? state.picked.ms;
      // Never past the end: the last step's clock can run on a moment after
      // its time is up, and "0:10 of 0:08" reads as a fault.
      const at = Math.min(info?.position ?? 0, total);
      const fraction = total ? Math.min(at / total, 1) : 0;
      document.getElementById('bar').style.width = `${fraction * 100}%`;
      document.getElementById('knob').style.left = `${fraction * 100}%`;
      document.getElementById('at').textContent = clock(at);
      document.getElementById('total').textContent = clock(total);

      const toggle = document.getElementById('toggle');
      toggle.disabled = !info || info.over;
      toggle.innerHTML = playing
        ? `${icon('pause')}${t('pauseAll')}`
        : `${icon('play')}${t(info?.started ? 'resumeAll' : 'playAll')}`;
      for (const button of document.querySelectorAll('[data-action="seek"]')) button.disabled = !info?.started || info.over;

      // The still picture until the lesson is really on; then the lesson
      // itself, drawn live, exactly as the children see it.
      document.getElementById('poster').hidden = Boolean(info?.started);

      const headsets = state.room.headsets.filter((h) => h.seen);
      const kinds = headsets.map((h) => state.room.stateOf(h, playing));
      const on = kinds.filter((k) => k === (playing ? 'playing' : 'ready')).length;
      const paused = Boolean(info?.started && info.paused);
      document.getElementById('count').innerHTML =
        `${icon('headset')}${t(playing ? 'countPlaying' : paused ? 'countPaused' : 'countReady', { ready: on, all: headsets.length })}`;
      setHtml(document.getElementById('rows'), playerRows(playing, Boolean(info?.started && !info.over)));

      // Seeing through a child's headset, and showing everyone where to look.
      const looking = teacher()?.looking?.() ?? { id: null, live: false };
      // A lesson that has ended takes the watching with it: left set, it
      // would ask the headset to look again over the rest screen.
      if (state.watching && (!info?.started || info.over)) state.watching = null;
      if (looking.id !== state.watching) teacher()?.watch?.(state.watching);
      const watched = state.room.headsets.find((h) => String(h.id) === state.watching);
      const seeing = document.getElementById('seeing');
      seeing.hidden = !watched;
      // One line at a time on the picture: while seeing through a headset,
      // that says what the picture is; paused or playing is in the banner.
      document.getElementById('label').hidden = Boolean(watched);
      if (watched) {
        setHtml(seeing, `${icon('eye')}<span>${t(looking.live ? 'seeing' : 'seeingWait', { headset: headsetName(watched) })}</span><b>${icon('close')}${t('myView')}</b>`);
      }
      const point = document.getElementById('point');
      point.disabled = !info?.started || info.over;
      if (point.disabled) state.pointing = false;
      const shown = performance.now() - state.pointedAt < 2500;
      point.toggleAttribute('data-done', shown);
      setHtml(point, shown ? `${icon('check')}<span>${t('pointed')}</span>` : `${icon('target')}<span>${t('pointMode')}</span>`);
      const tap = document.getElementById('tap');
      tap.hidden = !state.pointing;
      setHtml(tap, `<span>${icon('target')}${t('pointHelp')}</span>`);
      point.setAttribute('aria-pressed', String(state.pointing));

      document.getElementById('label').innerHTML = !info?.started
        ? `${icon('pause')}${t('posterReady')}`
        : paused ? `${icon('pause')}${t('posterPaused', { time: clock(at) })}`
        : `${icon('play')}${on === headsets.length ? t('posterPlaying') : t('posterPlayingSome', { n: on })}`;

      // One banner at a time, the most urgent first. A lost headset the
      // teacher has closed the warning for stays marked in its row, but no
      // longer fills the screen; if it comes back and is lost again, she is
      // told again (its `seen` has moved on, so it is a new loss).
      const lost = headsets.find((h, i) => kinds[i] === 'disconnected' && !state.dismissed.has(lossOf(h)));
      const quiet = headsets[kinds.indexOf('reconnecting')];
      const removed = headsets[kinds.indexOf('removed')];
      // Nobody is with the class: before Play (after a first tap), or once
      // every headset has gone quiet during the lesson.
      const none = info?.started && !info.over && headsets.length > 0 && kinds.every((k) => k === 'disconnected' || k === 'reconnecting');
      const alone = !info?.started && state.alone && !headsets.some((h, i) => kinds[i] === 'ready');
      if (info?.started || headsets.some((h, i) => kinds[i] === 'ready')) state.alone = false;
      const banner = document.getElementById('play-banner');
      banner.hidden = !(none || alone || lost || quiet || removed || paused);
      let kind = '';
      let html = '';
      if (alone) {
        kind = 'warn';
        html = `${icon('alert')}<div><b>${t('aloneTitle')}</b><span>${t('aloneHelp')}</span></div>`;
      } else if (none) {
        kind = 'error';
        html = `${icon('wifiOff')}<div><b>${t('noneTitle')}</b><span>${t('noneHelp')}</span></div>`;
      } else if (lost) {
        kind = 'error';
        html = `${icon('wifiOff')}<div><b>${t('lostTitle', { headset: headsetName(lost) })}</b><span>${t('lostHelp')}</span></div>`
          + `<button type="button" class="dismiss" data-action="dismiss" data-loss="${esc(lossOf(lost))}" aria-label="${t('dismiss')}">${icon('close')}</button>`;
      } else if (quiet) {
        kind = 'warn';
        html = `${icon('refresh')}<div><b>${t('quietTitle', { headset: headsetName(quiet) })}</b><span>${t('quietHelp')}</span></div>`;
      } else if (removed) {
        kind = 'warn';
        html = `${icon('alert')}<div><b>${t('removedTitle', { headset: headsetName(removed) })}</b><span>${t('removedHelp')}</span></div>`;
      } else if (paused) {
        kind = 'info';
        html = `${icon('info')}<div><b>${t('pausedTitle', { n: on, time: clock(at) })}</b><span>${t('pausedHelp')}</span></div>`;
      }
      // Only when it changes: redrawing on every tick would swap the close
      // button out from under the teacher's finger, and the tap would be lost.
      if (banner.dataset.html !== html) {
        banner.dataset.kind = kind;
        banner.innerHTML = html;
        banner.dataset.html = html;
      }

      const slider = document.getElementById('volume');
      slider.style.setProperty('--fill', `${slider.value}%`);
    },
  },

  rest: {
    html: () => `
      <div class="split">
        <div class="night art">
          <div class="moon"></div><div class="hill hill-a"></div><div class="hill hill-b"></div>
          <h2>${t('finishedTitle')}</h2>
          <p>${t('finishedLine', { lesson: esc(state.rest.lesson), minutes: t('minutes', { n: state.rest.minutes }), n: state.rest.headsets })}</p>
          <p class="pill dark">${icon('headset')}${t('backWaiting')}</p>
        </div>
        <div class="form rest">
          ${languageToggle()}
          <div class="ring" id="ring"><b id="left"></b></div>
          <h3>${t('restTime')}</h3>
          <p class="lead">${t('restHelp')}</p>
          <button type="button" class="button primary wide" data-action="library" id="next"></button>
          <button type="button" class="button wide" data-action="home">${icon('chevron')}${t('goHome')}</button>
          <button type="button" class="link" data-action="skip">${icon('chevron')}${t('skipRest')}</button>
        </div>
      </div>`,
    update() {
      const left = Math.max(0, state.rest.until - performance.now());
      document.getElementById('left').textContent = clock(left);
      document.getElementById('ring').style.setProperty('--left', left / REST_MS);
      // The clock is advice, not a lock: the teacher knows her class, and
      // decides when the next lesson starts.
      document.getElementById('next').innerHTML = `${icon('chevron')}${t('nextLesson')}`;
    },
  },

  guide: {
    html: () => `
      <header class="bar">
        <div class="title"><b>${t('guideTitle')}</b><small>${t('guideHint')}</small></div>
        <button type="button" class="button" data-action="close">${icon('close')}${t('close')}</button>
        ${languageToggle()}
      </header>
      <main class="guide">
        ${[['headset', 'sky'], ['clock', 'peach'], ['check', 'mint'], ['alert', 'pink']]
          .map(([name, colour], i) => `
            <div class="card tip"><span class="picture" data-colour="${colour}">${icon(name)}</span>
              <div><b>${t(`guide${i + 1}Title`)}</b><p>${t(`guide${i + 1}Text`)}</p></div></div>`)
          .join('')}
      </main>`,
  },
};

/* ─────────────────────────── moving between screens ────────────────────── */

function show(screen) {
  state.screen = screen;
  root.dataset.screen = screen;
  root.innerHTML = SCREENS[screen].html();
  SCREENS[screen].update?.();
}

setInterval(() => SCREENS[state.screen].update?.(), 250);

/** The lesson page inside the player's frame, or nothing while it loads. */
function teacher() {
  return document.getElementById('lesson')?.contentWindow?.teacher ?? null;
}

/**
 * The address of the lesson page for the frame: this lesson, as the teacher,
 * with our own buttons instead of its bar, and waiting for Play.
 */
function lessonAddress() {
  const query = new URLSearchParams({ lesson: state.picked.lesson, role: 'teacher', lang: state.lang, ...carried });
  return `./?${query}&framed&hold${params.has('review') ? '&review=1' : ''}`;
}

function startPlayer() {
  state.play = { watched: 0, last: performance.now(), warned: false, leaving: false };
  state.watching = null;
  state.pointing = false;
  state.pointedAt = -Infinity;
  state.alone = false;
  show('player');
}

function startRest(lessonMs) {
  state.rest = {
    until: performance.now() + REST_MS,
    lesson: lessonName(state.picked),
    minutes: Math.max(1, Math.round((state.play?.watched ?? lessonMs) / 60000)),
    headsets: state.room.readyCount,
  };
  state.play = null;
  show('rest');
}

const ACTIONS = {
  lang({ lang }) {
    state.lang = lang;
    remember('class.lang', lang);
    // The player is never redrawn whole: that would restart the lesson.
    if (state.screen === 'player') {
      for (const b of document.querySelectorAll('.lang button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
      SCREENS.player.update();
    } else {
      show(state.screen);
    }
  },
  guide() {
    state.back = state.screen;
    show('guide');
  },
  library() {
    state.back = state.screen === 'rest' ? 'home' : state.screen;
    state.afterPick = 'home';
    show('library');
  },
  grade({ grade }) {
    state.grade = grade;
    remember('class.grade', grade);
    show('library');
  },
  close: () => show(state.back),
  home: () => show('home'),
  skip: () => show('home'),
  dismiss({ loss }) {
    state.dismissed.add(loss);
  },
  // See through headset `id`; the same one again, or the "My view" button
  // (no id), goes back to the teacher's own view.
  see({ id }) {
    state.watching = id && id !== state.watching ? id : null;
    teacher()?.watch?.(state.watching);
  },
  'point-mode'() {
    state.pointing = !state.pointing;
  },
  'point-here'(_, target, event) {
    const box = target.getBoundingClientRect();
    const at = teacher()?.pointAt?.((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
    state.pointing = false;
    if (at) state.pointedAt = performance.now();
  },
  pick({ lesson }) {
    state.picked = state.lessons.find((l) => l.lesson === lesson) ?? state.picked;
    remember('class.lesson', state.picked.lesson);
    if (state.afterPick === 'player') startPlayer();
    else show('home');
  },
  pair: () => show('pairing'),
  // Watch the picked lesson here on the tablet, with no headset at all.
  preview() {
    if (!state.picked) return;
    startPlayer();
    state.alone = true; // she chose to watch with no headset: no warning first
  },
  paired() {
    if (state.picked) return startPlayer();
    // Paired first, lesson after: choosing one starts it.
    state.back = 'pairing';
    state.afterPick = 'player';
    show('library');
  },
  toggle() {
    const lesson = teacher();
    const info = lesson?.info();
    if (!info) return;
    if (info.started && !info.paused) return lesson.pause();
    // Starting with no headset in the room: say so first. A second tap
    // means she knows, and wants to go on anyway.
    const connected = state.room.headsets.some((h) => state.room.stateOf(h, false) === 'ready');
    if (!info.started && !connected && !state.alone) {
      state.alone = true;
      return;
    }
    lesson.setVolume(state.volume / SAFE_MAX);
    lesson.play();
  },
  seek: ({ by }) => teacher()?.seek(Number(by)),
  stop() {
    const lesson = teacher();
    // Never started: no headset left its waiting screen, so there is nothing
    // to stop and no rest to take.
    if (!lesson?.info().started) return show('home');
    lesson.stop();
  },
  'let-finish'() {
    document.getElementById('long').hidden = true;
  },
};

root.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target || target.disabled) return;
  ACTIONS[target.dataset.action]?.(target.dataset, target, event);
  SCREENS[state.screen].update?.();
});

root.addEventListener('input', (event) => {
  if (event.target.id !== 'volume') return;
  // The slider is drawn to 100 so the teacher can see where the limit is,
  // and it will not go past it.
  if (Number(event.target.value) > SAFE_MAX) event.target.value = SAFE_MAX;
  state.volume = Number(event.target.value);
  teacher()?.setVolume(state.volume / SAFE_MAX);
});

/* ─────────────────────────────── starting up ───────────────────────────── */

async function json(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.json();
}

/**
 * Every lesson a teacher can choose: one per land, with its picture and how
 * long it runs. The length is added up from the lesson's own steps, so it is
 * never a number somebody has to remember to update.
 */
async function loadLessons() {
  const [{ lands }, { lessons: index }] = await Promise.all([json('lands.json'), json('lessons/index.json')]);
  const usable = lands.filter((land) => land.group !== 'unused' && index[land.lesson]);
  return Promise.all(
    usable.map(async (land) => {
      const lesson = await json(`lessons/${index[land.lesson]}`);
      const ms = lesson.steps.reduce((sum, step) => sum + (step.duration ?? 0), 0);
      return {
        lesson: land.lesson,
        name: land.name,
        picture: `assets/lands/${land.id}.jpg`,
        ms,
        minutes: Math.max(1, Math.round(ms / 60000)),
        // A test build of the app opens this page with `review`: nothing is
        // locked there. A school's (release) build never does.
        locked: land.review === true && !params.has('review'),
      };
    })
  );
}

async function start() {
  state.centre = await json('centre.json');
  // Until the teacher picks a language, the centre's own.
  if (!remembered('class.lang')) state.lang = state.centre.lang;
  show('splash');
  if (carried.classroom) sendEveryoneToWaiting(carried.classroom, state.lang);

  const [lessons] = await Promise.all([loadLessons(), new Promise((resolve) => setTimeout(resolve, 1600))]);
  state.lessons = lessons;
  state.picked = lessons.find((l) => l.lesson === remembered('class.lesson') && !l.locked) ?? null;
  // The library opens on the class she chose last, else the class of her
  // lesson, else the youngest.
  if (!GRADES.includes(state.grade)) state.grade = state.picked ? gradeOf(state.picked) : 'nur';
  state.room = new Room({ expected: state.centre.headsets, classroom: carried.classroom ?? null, demo: params.has('demo') });

  show('home');
}

start().catch((error) => {
  root.innerHTML = `<p class="fatal">${esc(error.message)}</p>`;
  console.error(error);
});
