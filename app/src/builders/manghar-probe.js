/**
 * What the puddles of the yard look into (Feelings): the sky, the house, the
 * walls and the trees, drawn once from the middle of the yard into a small
 * cube of pictures.
 *
 * Not a pass of every frame. When the hour or the weather has changed enough
 * to be seen, the five sides (nothing looks down) are drawn again, ONE in a
 * frame, into the cube that is not in use; then the one fades into the other.
 *
 * The first is drawn while the lesson opens, so that no puddle ever looks into
 * an empty cube; and after a jump to another step all sides are drawn at once.
 *
 * Only what is on layer DRAWN is in it: no people, no rain, no board, no
 * balloons. The sky and the hills are given in colours of the screen, all else
 * in light: `undo` (manghar-sky.js) takes the screen's curve off them first.
 */

export const DRAWN = 7;
const SIDES = [0, 1, 2, 4, 5], SIZE = 256;

export class Probe {
  /** `at`: where it stands, as the set counts; `flat`: uniforms that are 1 while it draws. */
  constructor(at, flat) {
    this.at = at; this.flat = flat;
    this.cubes = [0, 1].map(() => new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.LinearSRGBColorSpace }));
    this.rig = new THREE.CubeCamera(0.2, 120, this.cubes[0]); this.rig.traverse((o) => o.layers.set(DRAWN));
    this.now = 0; this.side = -1; this.shown = null; this.fade = 0; this.jump = true; this.drawn = 0;
  }

  /** The two pictures and how far the second is there. */
  uniforms = { mirror0: { value: null }, mirror1: { value: null }, turnedTo: { value: 0 } };

  /** Each frame. `state`: numbers that say how the hour looks; `water`: how much stands (none: only the first picture is drawn). */
  tick(state, water, seconds, set, scene, renderer, lit) {
    if (this.shown && !water && this.side < 0) return;
    const u = this.uniforms, far = this.shown ? state.reduce((sum, v, i) => sum + Math.abs(v - this.shown[i]), 0) : 9;
    if (this.side < 0 && (this.fade >= 1 || !this.shown) && far > 0.09) { this.side = 0; this.shown = state.slice(); this.jump = far > 0.7; lit(); }
    const all = this.jump && (water > 0.1 || !this.drawn);
    if (this.side >= 0) do {
      const next = 1 - this.now, last = this.side === SIDES.length - 1, cube = this.cubes[next];
      cube.texture.generateMipmaps = last; this.draw(cube, SIDES[this.side], set, scene, renderer); this.side += 1; this.drawn += 1;
      if (last) { this.side = -1; this.now = next; this.fade = this.jump ? 1 : 0; }
    } while (all && this.side >= 0); else this.fade = Math.min(1, this.fade + seconds / 0.8);
    u.mirror0.value = this.cubes[0].texture; u.mirror1.value = this.cubes[1].texture;
    const e = this.fade * this.fade * (3 - 2 * this.fade); u.turnedTo.value = this.now ? e : 1 - e;
  }

  draw(cube, side, set, scene, renderer) {
    const { rig } = this, was = { target: renderer.getRenderTarget(), xr: renderer.xr.enabled, shadow: renderer.shadowMap.autoUpdate };
    if (rig.coordinateSystem !== renderer.coordinateSystem) { rig.coordinateSystem = renderer.coordinateSystem; rig.updateCoordinateSystem(); }
    rig.position.copy(this.at); rig.position.z += set.position.z; rig.updateMatrixWorld(true);
    for (const f of this.flat) f.value = 1;
    renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(cube, side); renderer.clear(); renderer.render(scene, rig.children[side]);
    renderer.setRenderTarget(was.target); renderer.xr.enabled = was.xr; renderer.shadowMap.autoUpdate = was.shadow;
    for (const f of this.flat) f.value = 0;
  }

  remove() { for (const c of this.cubes) c.dispose(); this.uniforms.mirror0.value = this.uniforms.mirror1.value = null; }
}
