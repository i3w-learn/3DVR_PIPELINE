/**
 * "Look here": the teacher taps a spot in the lesson on her phone, and every
 * child is shown it.
 *
 * Nobody's view is moved. Turning a child's view without their head moving
 * is the surest way to make them feel sick, so the place is marked instead:
 * a glowing ring on the spot with a tall soft beam above it, seen from
 * anywhere, and — in a headset — a small arrow at the edge of the child's
 * view pointing the way to turn, gone once the spot is in front of them.
 *
 * The mark fades by itself after a while, and goes when the teacher marks
 * somewhere else, clears it, or the class moves to another lesson.
 */

/** How long a mark stays, in milliseconds. */
export const MARK_MS = 15000;

/**
 * Within this angle of straight ahead the spot is in view, and the arrow
 * goes. A Quest sees about 45 degrees each way; 38 keeps the arrow away
 * while the ring is plainly on screen, near the edge included.
 */
const IN_VIEW_DEG = 38;

const COLOUR = '#ffd23f';

/**
 * @param {Element} scene the a-scene
 * @param {{arrow?: boolean}} [options] arrow: show the "turn this way" arrow
 *   (headsets; the teacher's flat view does not need it)
 * @returns {{show(at: number[]): void, clear(): void}}
 */
export function lookHere(scene, { arrow = false } = {}) {
  let mark = null;
  let timer = 0;
  let pointer = null;

  if (arrow) pointer = makeArrow(scene, () => mark);

  function clear() {
    clearTimeout(timer);
    mark?.remove();
    mark = null;
    if (pointer) pointer.setAttribute('visible', false);
  }

  function show(at) {
    if (!Array.isArray(at) || at.length !== 3 || !at.every(Number.isFinite)) return;
    clear();
    const [x, y, z] = at;
    mark = document.createElement('a-entity');
    mark.setAttribute('id', 'look-here');
    mark.setAttribute('position', `${x} ${y} ${z}`);

    const ring = document.createElement('a-ring');
    ring.setAttribute('radius-inner', 0.45);
    ring.setAttribute('radius-outer', 0.65);
    ring.setAttribute('rotation', '-90 0 0');
    ring.setAttribute('position', '0 0.03 0');
    ring.setAttribute('material', { shader: 'flat', color: COLOUR, side: 'double', transparent: true, opacity: 0.95 });
    ring.setAttribute('animation', { property: 'scale', from: '0.8 0.8 0.8', to: '1.25 1.25 1.25', dur: 700, dir: 'alternate', loop: true, easing: 'easeInOutSine' });
    mark.appendChild(ring);

    const beam = document.createElement('a-cylinder');
    beam.setAttribute('radius', 0.09);
    beam.setAttribute('height', 5);
    beam.setAttribute('position', '0 2.5 0');
    beam.setAttribute('open-ended', true);
    beam.setAttribute('material', { shader: 'flat', color: COLOUR, side: 'double', transparent: true, opacity: 0.55 });
    mark.appendChild(beam);

    scene.appendChild(mark);
    timer = setTimeout(clear, MARK_MS);
  }

  return { show, clear };
}

/**
 * A small arrow fixed in front of the child's eyes, a little off centre,
 * pointing the way to turn to see the mark. Hidden while there is no mark,
 * and while the mark is already in view.
 */
function makeArrow(scene, markOf) {
  const camera = scene.querySelector('a-camera, [camera]');
  if (!camera) return null;
  const holder = document.createElement('a-entity');
  holder.setAttribute('visible', false);
  const cone = document.createElement('a-cone');
  cone.setAttribute('radius-bottom', 0.035);
  cone.setAttribute('radius-top', 0);
  cone.setAttribute('height', 0.09);
  // Drawn over everything, so a tree between the child and the arrow
  // cannot hide it.
  cone.setAttribute('material', { shader: 'flat', color: COLOUR, depthTest: false, transparent: true, opacity: 0.95 });
  holder.appendChild(cone);
  camera.appendChild(holder);

  holder.markOf = markOf;
  holder.setAttribute('look-here-arrow', '');
  return holder;
}

// Every frame the scene draws: where is the mark, seen from the eyes?
if (window.AFRAME && !window.AFRAME.components['look-here-arrow']) {
  const THREE = window.AFRAME.THREE;
  const cosInView = Math.cos((IN_VIEW_DEG * Math.PI) / 180);
  window.AFRAME.registerComponent('look-here-arrow', {
    init() {
      this.target = new THREE.Vector3();
      this.local = new THREE.Vector3();
      this.inverse = new THREE.Matrix4();
    },
    tick() {
      const holder = this.el;
      const mark = holder.markOf?.();
      const eyes = this.el.sceneEl.camera;
      let show = false;
      if (mark?.object3D && eyes) {
        mark.object3D.getWorldPosition(this.target);
        this.inverse.copy(eyes.matrixWorld).invert();
        this.local.copy(this.target).applyMatrix4(this.inverse).normalize();
        // Straight ahead is -z.
        if (-this.local.z < cosInView) {
          show = true;
          const angle = Math.atan2(this.local.y, this.local.x);
          const r = 0.16;
          holder.object3D.position.set(Math.cos(angle) * r, Math.sin(angle) * r, -0.6);
          // A cone points up (+y); turn it to point along the angle.
          holder.object3D.rotation.set(0, 0, angle - Math.PI / 2);
        }
      }
      if (holder.object3D.visible !== show) holder.object3D.visible = show;
    },
  });
}
