/**
 * A controller you point with but do not see.
 *
 * A-Frame only aims a Quest controller's ray once the controller's 3D model
 * has loaded: the model tells it which way the pointer tip faces, about 40
 * degrees down from the handle. With `model: false` that never happens, and
 * the ray came out along the handle instead, far off to the side of where
 * the child was pointing.
 *
 * So the model is loaded (it is bundled in lib/aframe-cdn, so this works
 * offline) and hidden the moment it arrives. The ray is aimed right, and the
 * child still sees the lesson, not a grey plastic controller.
 */
AFRAME.registerComponent('hidden-controller', {
  init() {
    this.el.addEventListener('model-loaded', () => {
      const mesh = this.el.getObject3D('mesh');
      if (mesh) mesh.visible = false;
    });
  },
});
