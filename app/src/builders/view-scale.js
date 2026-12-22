/**
 * How many pixels one radian of the view covers.
 *
 * Things that are drawn "so many pixels wide" — a star, the line of an orbit,
 * a shooting star's tail — cannot use one number everywhere. A laptop window
 * puts about eight pixels in a degree; a headset draws roughly twice that,
 * and a sharper headset more again. A star three pixels wide is a fat dot on
 * one and a pinprick on another. Asking this first lets each be sized by how
 * big it should LOOK.
 *
 * In the headset the picture is drawn once per eye into a buffer of its own,
 * which is not the size of the page's canvas, so the eye's own view is asked.
 *
 * Registers nothing; builders import it.
 */

const bufferSize = new THREE.Vector2();

export function pixelsPerRadian(sceneEl) {
  const { renderer, camera } = sceneEl;
  if (!renderer || !camera) return 430;

  if (renderer.xr.isPresenting) {
    const eye = renderer.xr.getCamera().cameras[0];
    if (eye?.viewport.w) return (eye.projectionMatrix.elements[5] * eye.viewport.w) / 2;
  }

  renderer.getDrawingBufferSize(bufferSize);
  return (camera.projectionMatrix.elements[5] * bufferSize.y) / 2;
}
