/**
 * The thing the viewer stands on.
 *
 * Until now the camera *was* the viewer: `<a-camera position="0 1.2 0">`, and
 * everything that moved somebody moved the camera. That works perfectly on a
 * flat screen and breaks in two ways the moment a headset is involved.
 *
 * **Height doubles.** In VR the headset reports where the head actually is,
 * measured from the floor. A-Frame does not remove a position you put on the
 * camera yourself — it adds the headset's pose to it. So a 1.2 m offset plus a
 * seated child's real 1.1 m puts the eyes at 2.3 m, and the whole world reads
 * as a model seen from a stepladder.
 *
 * **Hands end up in the wrong place.** Controllers are tracked in the same
 * floor-relative space as the head. Put them at the scene root while the
 * camera carries its own offset and the hands appear at the viewer's feet,
 * lagging behind whenever they walk.
 *
 * Both are the same mistake: the offset belongs to the *person*, not to their
 * eyes. So there is now a rig. The rig is where the viewer is standing; the
 * camera sits at zero inside it and the headset moves it; the controllers are
 * siblings of the camera and are carried along.
 *
 * On a flat screen there is no headset to supply a height, so the rig carries
 * the eye height itself. In VR it drops to zero and lets the headset do it.
 * That is the whole component.
 */

AFRAME.registerComponent('viewer-rig', {
  schema: {
    /**
     * How high the eyes sit on a flat screen, in metres.
     *
     * 1.2 is a seated child, not A-Frame's 1.6 m adult default.
     */
    eyeHeight: { type: 'number', default: 1.2 },
    /**
     * How much further back the child sits in a headset, in metres.
     *
     * A lesson is laid out on the flat screen, which shows 111 degrees from
     * side to side. The lens of a headset shows 96. So a word that stands at
     * the edge of the screen is cut in half by the lens, and a child would
     * have to turn the head away from the lesson to read it. A lesson that is
     * that wide asks for a seat a little further back (core/headset-seat.js),
     * and then all of it is inside the lens. Zero, the default, changes
     * nothing, and a flat screen never uses it.
     */
    back: { type: 'number', default: 0 },
  },

  init() {
    this.onModeChange = () => this.applyHeight();

    const scene = this.el.sceneEl;
    scene.addEventListener('enter-vr', this.onModeChange);
    scene.addEventListener('exit-vr', this.onModeChange);

    // The renderer's own events too, because `enter-vr` fires for things that
    // are not VR at all — see `immersive`.
    const xr = scene.renderer?.xr;
    xr?.addEventListener('sessionstart', this.onModeChange);
    xr?.addEventListener('sessionend', this.onModeChange);

    // Where the viewer stands, kept apart from the rig's position because in
    // a headset the rig is also shifted to keep the head on this spot after
    // a turn (see faceLesson).
    this.spot = { x: this.el.object3D.position.x, z: this.el.object3D.position.z };
    // How much of `back` the rig's position holds at this moment.
    this.seated = 0;

    this.applyHeight();
  },

  update() {
    // The lesson changed and asks for another seat.
    if (this.seated !== undefined) this.reseat();
  },

  /**
   * Move the rig to the seat this moment asks for: `back` in a headset, none
   * on a screen. Along the world's z, because a lesson is laid out ahead of
   * its spot along that line whichever way the rig has been turned.
   */
  reseat() {
    const want = this.immersive() ? this.data.back : 0;
    if (want !== this.seated) this.el.object3D.position.z += want - this.seated;
    this.seated = want;
  },

  remove() {
    const scene = this.el.sceneEl;
    scene.removeEventListener('enter-vr', this.onModeChange);
    scene.removeEventListener('exit-vr', this.onModeChange);

    const xr = scene.renderer?.xr;
    xr?.removeEventListener('sessionstart', this.onModeChange);
    xr?.removeEventListener('sessionend', this.onModeChange);
  },

  /**
   * True once the headset is supplying its own floor-relative head pose.
   *
   * A method, not a getter, and that is not a style choice. A-Frame builds a
   * component's prototype by reading every key off the definition object — and
   * reading a getter *calls* it, with `this` still the plain object literal.
   * `this.el` is undefined at that moment, so it throws during
   * `registerComponent`, which fails the module, which fails everything that
   * imports it. The whole app went dark and the only symptom was a rig with no
   * components on it.
   */
  immersive() {
    // `sceneEl.is('vr-mode')` is the obvious test and it is wrong. A-Frame
    // raises vr-mode for **fullscreen** as well, and for the phone-in-a-holder
    // magic window — neither of which has a headset reporting a head position.
    // Trusting it meant that clicking fullscreen on a laptop dropped the rig
    // to zero, and the whole scene was viewed from ground level with the
    // horizon at the viewer's ankles.
    //
    // `xr.isPresenting` is true only inside a real immersive session, which is
    // the only case where something else is supplying the height.
    return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting);
  },

  applyHeight() {
    const rig = this.el.object3D;
    rig.position.y = this.immersive() ? 0 : this.data.eyeHeight;
    this.reseat();
    // Out of the headset the world is never turned: the screen's own camera
    // controls do the looking.
    if (!this.immersive() && rig.rotation.y !== 0) {
      rig.rotation.y = 0;
      rig.position.x = this.spot.x;
      rig.position.z = this.spot.z;
    }
  },

  /**
   * Turn the world so the lesson is in front of the child.
   *
   * A headset's "forward" is wherever it was pointing when the Quest last set
   * its floor, not where the child is facing now. Lessons put everything ahead
   * of the viewer, so a child sitting the other way saw grass and sky while
   * the tablet showed the bird. On a tablet the camera always starts facing
   * the lesson, which is why it looked fine there.
   *
   * So at the start of a lesson, and when the headset goes back on, the rig is
   * turned by the opposite of the head's turn and slid so the head stays on
   * the same spot. Only the turn about the vertical: tilting the world would
   * make the ground slope.
   */
  faceLesson() {
    if (!this.immersive()) {
      console.log('headset · not turning the world: not in VR');
      return;
    }
    const camera = this.el.sceneEl.camera;
    if (!camera) return;
    const THREE = AFRAME.THREE;
    const rig = this.el.object3D;
    // Measured in world space and brought back into the rig, because in a
    // headset the pose lives in the renderer's XR camera, and the camera's
    // own position and rotation may not have been written yet.
    camera.updateMatrixWorld(true);
    const eye = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    const ahead = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld);
    const worldYaw = Math.atan2(-ahead.x, -ahead.z);
    if (Math.hypot(ahead.x, ahead.z) < 0.2) return; // looking straight up or down
    rig.updateMatrixWorld(true);
    const head = rig.worldToLocal(eye.clone());
    const turn = rig.rotation.y - worldYaw;
    rig.rotation.y = turn;
    const c = Math.cos(turn), s = Math.sin(turn);
    rig.position.x = this.spot.x - (c * head.x + s * head.z);
    rig.position.z = this.spot.z + this.seated - (-s * head.x + c * head.z);
    console.log(`headset ✓ turned the world ${THREE.MathUtils.radToDeg(-worldYaw).toFixed(0)}° so the lesson is in front`);
  },

  /**
   * Put the viewer somewhere.
   *
   * The one way anything should move a person: portals arriving, a land
   * declaring where it starts, walking. The `y` a caller passes is an eye
   * height, which is meaningful on a screen and meaningless in a headset — so
   * it is used on one and ignored on the other, and no caller has to know
   * which it is talking to.
   */
  moveTo(x, y, z) {
    this.spot = { x, z };
    this.seated = this.immersive() ? this.data.back : 0;
    this.el.object3D.position.set(
      x,
      this.immersive() ? 0 : (y ?? this.data.eyeHeight),
      z + this.seated
    );
  },
});
