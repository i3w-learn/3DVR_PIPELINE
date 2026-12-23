/**
 * The Hindi names of the teeth lesson (tools/build/ourteeth.js).
 *
 *   teethcard   one Hindi word on a plain card, its foot at the entity's place
 *
 * The shared `glyph` card squeezes a long word to fit the card, and draws a
 * word without marks (फल) by another road and larger. Here every word is
 * drawn by the browser (so matras and joined letters are right) at ONE size,
 * and the card is made as wide as its word.
 */

const FACE = { family: 'TeethDevanagari', url: 'lib/fonts/NotoSansDevanagari-Regular.ttf' };
let ready = null;
const loadFace = () => (ready ??= new FontFace(FACE.family, `url(${FACE.url})`).load().then((face) => { document.fonts.add(face); }).catch((error) => { console.error('[teethcard] the Hindi face did not load', error); }));

/** Pixels to one letter-size in the picture of the word. */
const EM = 160;

AFRAME.registerComponent('teethcard', {
  schema: {
    char: { type: 'string', default: '' },
    /** The size of the letters and the height of the card, in metres. */
    letters: { type: 'number', default: 0.23 },
    height: { type: 'number', default: 0.33 },
    ink: { type: 'color', default: '#5a2a22' },
    card: { type: 'color', default: '#fffaf0' },
  },

  init() {
    const { char, letters, height, ink, card } = this.data;
    const group = new THREE.Group();
    this.el.setObject3D('mesh', group);
    loadFace().then(() => {
      if (this.gone) return;
      const canvas = document.createElement('canvas'), font = `${EM}px "${FACE.family}", sans-serif`;
      let ctx = canvas.getContext('2d');
      ctx.font = font;
      const box = ctx.measureText(char), left = box.actualBoundingBoxLeft, wide = left + box.actualBoundingBoxRight;
      const side = EM * 0.34;
      canvas.width = Math.ceil(wide + side * 2); canvas.height = Math.ceil((EM * height) / letters);
      ctx = canvas.getContext('2d');
      ctx.fillStyle = card; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = font; ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic';
      // One line for every word: marks above and below have the same room.
      ctx.fillText(char, side + left, canvas.height * 0.66);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
      const w = (canvas.width / canvas.height) * height;
      const front = new THREE.Mesh(new THREE.PlaneGeometry(w, height), new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false }));
      front.position.set(0, height / 2, 0.009);
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, height, 0.016), new THREE.MeshStandardMaterial({ color: card, roughness: 0.9 }));
      back.position.set(0, height / 2, 0);
      for (const m of [front, back]) { m.userData.castShadow = false; m.userData.receiveShadow = false; }
      group.add(back, front);
    });
  },

  remove() {
    this.gone = true;
    this.el.object3D.traverse((o) => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
    this.el.removeObject3D('mesh');
  },
});
