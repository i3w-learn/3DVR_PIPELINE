/**
 * What carries a sound of "Sounds around me" (goonj.js): an object of the lesson has to have a body to be heard, and this is the smallest: one triangle of a millimetre that
 * nobody sees. Which sound, and at which second of its step, stands in the lesson file (`sound`, `perform.calls`; tools/build/soundsaround.js). (srot: source.)
 */
AFRAME.registerComponent('goonjsrot', { schema: {}, init() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.001, 0, 0, 0, 0.001, 0], 3)); this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.m.userData = { castShadow: false, receiveShadow: false }; this.el.setObject3D('mesh', this.m); }, remove() { this.m.geometry.dispose(); this.m.material.dispose(); this.el.removeObject3D('mesh'); } });
