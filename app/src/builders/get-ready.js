/**
 * A heavy lesson gets ready in the dark.
 *
 * A lesson with a whole little world in it has much to do before its first
 * picture: prints worked out, shaders built, textures and shapes handed to the
 * graphics card, the small pictures of its game taken. All of that used to
 * happen inside the first frame AFTER step 1 had begun. The lesson's clock ran,
 * the picture stood still for a second (three or four on a slow machine), and
 * the voice, which had to wait for that frame too, came late.
 *
 * A builder that wants none of that gives its component one more method:
 *
 *   getReady(how) { return getReady(this, how, () => this.game.done); }
 *
 * `lesson-sync` calls it once the land is built, and begins the step when it
 * is done, or when its own time limit is up, whichever is first. A component
 * without that method is started at once, as every lesson always was.
 *
 * While it runs, the lesson's clock stands at the first moment of the step
 * (`lesson-wait`, see lesson-seconds.js), so what is drawn in the dark is what
 * the step begins with.
 *
 * What is needed of the component: `gone` is true once it is removed; its
 * `tick` is a pure sum of the lesson's clock; it stands on an element of the
 * stage; and if its times differ from language to language, it asks its own
 * `spoken()` which one the class hears. That is read off the clip that plays,
 * and in the dark none does yet, so here it is told. Registers nothing.
 */
import { pieces } from './finish-kit.js';

/** How many short waits (of about 10 ms) for things that are still on their way over the network. The lesson can begin without them, as it always could. */
const PATIENCE = 180;
/** How many whole pictures are drawn in the dark at the end, so that the last of them had nothing left to do. */
const PICTURES = 3;

/**
 * @param {object} what the component
 * @param {{ lang: string }} how the language the class is about to hear
 * @param {() => boolean} [done] has all come that comes by itself in the first seconds (the small pictures of the game)?
 */
export async function getReady(what, { lang }, done = () => true) {
  const { el } = what, scene = el.sceneEl, { renderer } = scene, stage = el.closest('#stage') ?? el, land = stage.object3D;
  if (!renderer || !scene.camera) return;

  /** The land unseen and the component's tick at rest; and both back. A template hides a thing until the step that shows it: here it is drawn all the same, behind the black. */
  const rest = () => { land.visible = false; what.tick = () => {}; }, wake = () => { land.visible = el.object3D.visible = true; delete what.tick; };
  if (what.spoken) what.spoken = () => lang;
  /** All as the template has it. The step's own beginning does this at once, whatever is still to do. */
  const leave = () => { wake(); delete what.spoken; el.object3D.visible = el.getAttribute('visible') !== false; };
  let begun = false, patience = PATIENCE; const begin = () => { begun = true; leave(); }; stage.addEventListener('lesson-step', begin, { once: true });

  /** Nothing more to do here: the step has begun, the lesson is gone, or nobody is looking and no picture will be drawn. */
  const over = () => begun || what.gone || (document.hidden && !renderer.xr.isPresenting);
  const soon = (ms = 0) => new Promise((resolve) => { setTimeout(resolve, ms); });
  /** Until one more picture is drawn. Asked of the scene's own clock: in a headset the page's own frames stand still. */
  const picture = async () => { const was = scene.time; while (scene.time === was && !over()) await soon(4); };

  try {
    // Dark first, with next to nothing to draw: a fade only moves with the pictures.
    rest(); const fade = document.querySelector('[view-fade]')?.components?.['view-fade']; for (let n = 0; n < 20 && fade?.target === 1 && fade.opacity < 1 && !over(); n += 1) await picture();
    // The sound engine takes a tenth of a second to make; the first voice would wait for it.
    THREE.AudioContext.getContext(); await soon();
    for (const piece of pieces()) { void piece; if (over()) return; await soon(); }
    // The light of the sky and the models: a shader built before they are here is built twice.
    const here = () => scene.object3D.environment && [...stage.querySelectorAll('[gltf-model]')].every((m) => m.getObject3D('mesh')); while (!here() && patience > 0 && !over()) { patience -= 1; await soon(10); }
    if (over()) return;
    // The land is set out once (that sets its lights and its air), then every shader in it is asked for together, seen or not: the browser builds them side by side.
    wake(); what.tick(scene.time, 16); renderer.compile(scene.object3D, scene.camera); rest(); while (!renderer.info.programs.every((p) => p.isReady()) && !over()) await soon(10);
    if (over()) return;
    // Now for good. The game takes its small pictures in one of these.
    wake(); for (let n = 0; n < PICTURES || (!done() && patience > 0); n += 1) { await picture(); if (over()) return; patience -= 2; }
  } finally { leave(); stage.removeEventListener('lesson-step', begin); }
}
