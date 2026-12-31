/**
 * The shadow of a whole building of "Monuments of India" (dharohar.js), taken once when its step begins. (chhaya: shadow.)
 *
 * The sun of a step stands still. Instead of drawing 40 000 triangles twice in every picture, the building is seen once from the sun and the distances are kept; the stone (dharohar-pathar.js,
 * `farShade`) reads them. Only what is near the child throws its shadow anew in every picture. Registers nothing.
 */
export class Chhaya {
  constructor(size = 2048) { this.size = size; this.cam = new THREE.OrthographicCamera(); this.stuff = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); this.scene = new THREE.Scene(); }
  /** `mesh`: the building in its own metres; `to`: where the sun stands; `box`: what is to be in the picture, { at, r }; `u`: the numbers of the stone. */
  take(gl, mesh, to, { at, r, deep = r * 2 }, u) {
    if (!this.target) { this.target = new THREE.WebGLRenderTarget(this.size, this.size, { depthTexture: new THREE.DepthTexture(this.size, this.size, THREE.UnsignedIntType), stencilBuffer: false }); this.target.depthTexture.image.depth = 1; /* or the library binds it as a stack of pictures and complains */ this.target.depthTexture.minFilter = this.target.depthTexture.magFilter = THREE.NearestFilter; }
    const c = this.cam; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = deep * 2 + 1; c.position.set(at[0] + to[0] * deep, at[1] + to[1] * deep, at[2] + to[2] * deep); c.lookAt(...at); c.updateMatrixWorld(true); c.updateProjectionMatrix(); const list = Array.isArray(mesh) ? mesh : [mesh], own = list.map((m) => { const o = new THREE.Mesh(m.geometry, this.stuff); o.frustumCulled = false; this.scene.add(o); return o; });
    const was = gl.getRenderTarget(), xr = gl.xr.enabled, auto = gl.shadowMap.autoUpdate; gl.xr.enabled = false; gl.shadowMap.autoUpdate = false; gl.setRenderTarget(this.target); gl.clear(); gl.render(this.scene, c); gl.setRenderTarget(was); gl.xr.enabled = xr; gl.shadowMap.autoUpdate = auto; for (const o of own) this.scene.remove(o);
    u.farMap.value = this.target.depthTexture; u.farMat.value.makeTranslation(0.5, 0.5, 0.5).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); u.farOn.value = 1;
  }
  remove() { this.target?.depthTexture.dispose(); this.target?.dispose(); this.stuff.dispose(); }
}
