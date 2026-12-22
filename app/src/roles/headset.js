/**
 * The headset role.
 *
 * Subscribes and obeys. It owns no clock, decides nothing, and publishes
 * nothing but its own heartbeat. Every decision about where the class is
 * belongs to the one tablet in the room.
 */

import { LessonSync } from '../lesson-sync.js';
import { FpsMeter } from '../core/fps-meter.js';
import { TOPIC } from '../core/transport.js';
import { headsetScreens } from '../ui/headset-screens.js';
import { lookHere } from '../core/look-here.js';

/** How often a headset says it is alive, in milliseconds. */
const HEARTBEAT_MS = 1000;

/** How often the page tells the app on this headset that it is still open. */
const ALIVE_MS = 2000;

/** How often a watched headset says where it is looking: ten times a second. */
const LOOK_MS = 100;

/**
 * @param {object} deps
 * @param {string} [deps.id] the headset's number, from the app that opened
 *   this page (`?id=7`). The app keeps it, so clearing the browser's data
 *   does not rename the headset. Without one — on a laptop — see headsetId.
 * @param {boolean} [deps.onHead] say the headset is on a head even though it
 *   is not in VR (`&worn` in the address). Only for a headset page in a laptop
 *   window, which can never go into VR and would otherwise always be shown to
 *   the teacher as taken off.
 */
export function startHeadset({ transport, session, elements, id = headsetId(), onHead = false }) {
  const sync = new LessonSync({ transport, session, elements });
  sync.start();

  // Whatever the headset is doing when no lesson is on, it says so in the
  // scene, where a child in VR can see it: looking for the classroom, ready,
  // well done. A lesson takes all of that away, and the tablet saying "the
  // class is nowhere" (a state with no lesson in it) brings it back.
  const screens = headsetScreens(elements, transport, session);
  console.log(`headset ${id} · waiting for the teacher`);
  // "Look here": the teacher marks a spot, the child is shown it.
  const mark = lookHere(elements.scene, { arrow: true });
  let current = null;
  transport.subscribe(TOPIC.state, ({ lesson }) => {
    if (lesson === undefined) return;
    if (lesson !== null) console.log('headset ✓ the teacher has started');
    // A mark belongs to the place it was made in.
    if (lesson !== current) mark.clear();
    current = lesson;
    screens.lesson(lesson !== null);
  });
  transport.subscribe(TOPIC.command, ({ cmd, at }) => {
    // Only inside a lesson; a late mark must not land on the waiting screen.
    if (cmd === 'point' && current) mark.show(at);
    if (cmd === 'unpoint') mark.clear();
  });

  // The teacher looking through this headset: say where it is looking, ten
  // times a second, until she stops. Only the way the head is turned is sent,
  // a few dozen bytes; her phone draws the same lesson from that angle, so no
  // picture ever crosses the Wi-Fi.
  let looking = 0;
  const turned = new window.AFRAME.THREE.Quaternion();
  const round = (n) => Math.round(n * 1000) / 1000;
  transport.subscribe(TOPIC.watch, ({ id: watched }) => {
    const me = watched !== null && watched !== undefined && String(watched) === String(id);
    if (me && !looking) {
      console.log(`headset ${id} · the teacher is looking through this headset`);
      looking = setInterval(() => {
        const eyes = elements.scene.camera;
        if (!eyes) return;
        eyes.getWorldQuaternion(turned);
        transport.publish(TOPIC.look(id), { q: [turned.x, turned.y, turned.z, turned.w].map(round) }, { qos: 0 });
      }, LOOK_MS);
    } else if (!me && looking) {
      clearInterval(looking);
      looking = 0;
    }
  });

  elements.scene.addEventListener('enter-vr', () => console.log(`headset ${id} ✓ in VR`));
  elements.scene.addEventListener('exit-vr', () => console.log(`headset ${id} · out of VR`));

  // The battery, for the teacher's strip. Chrome on a headset reports it;
  // where a browser does not, the heartbeat simply says nothing about it.
  let battery = null;
  navigator.getBattery?.().then((manager) => {
    const read = () => { battery = Math.round(manager.level * 100); };
    manager.addEventListener('levelchange', read);
    read();
  });

  // Count the frames the scene really draws.
  //
  // Not by swapping `scene.render`: A-Frame hands its own copy of `render` to
  // the renderer's loop as the page loads, so a swap made afterwards is never
  // called (and the `render-target-loaded` this once waited for has usually
  // fired before this code runs). A scene component's `tock` is called after
  // every drawn frame, in VR and out of it, and works whenever it is added.
  const fps = new FpsMeter();
  countFrames(elements.scene, fps);

  // Tell the app on this headset that the lesson is still on screen. If
  // the Quest closes the browser mid-lesson (the boundary, the home button),
  // these stop, and the app opens the lesson again (LessonWatch in the app).
  // Only when the app opened this page; a laptop has no app to tell.
  const toApp = new URLSearchParams(location.search).get('log') === 'app';
  if (toApp) {
    setInterval(() => {
      fetch(`/alive?lesson=${current ? 1 : 0}`, { method: 'POST' }).catch(() => {});
    }, ALIVE_MS);
  }

  setInterval(() => {
    transport.publish(
      TOPIC.status(id),
      {
        id,
        seq: session.seq,
        // `worn` is really "is this headset in VR" — a child who has taken it
        // off drops out of immersive mode, which is exactly what the teacher
        // needs to see on the status strip.
        worn: onHead || elements.scene.is('vr-mode'),
        battery,
        fps: fps.value,
      },
      { qos: 0 }
    );
  }, HEARTBEAT_MS);

  return sync;
}

/** Tick the meter after every frame the scene draws. One headset per page. */
function countFrames(scene, meter) {
  if (!window.AFRAME.components['frame-count']) {
    window.AFRAME.registerComponent('frame-count', { tock: () => meter.tick() });
  }
  scene.setAttribute('frame-count', '');
}

/**
 * A number for a page no app opened — a headset page on a laptop, in a check.
 *
 * A real headset is given its number by the app (see above). This one lives
 * in localStorage, which is cleared along with the browser's data, so it is
 * only for development.
 */
function headsetId() {
  let id = localStorage.getItem('headsetId');

  if (!id) {
    id = String(Math.floor(Math.random() * 1000));
    localStorage.setItem('headsetId', id);
  }

  return id;
}
