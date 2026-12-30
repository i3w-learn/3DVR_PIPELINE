/**
 * The diamond (Twinkle Twinkle, "like a diamond in the sky"): a round brilliant
 * with the 57 facets a jeweller cuts, and light that does in it what it does in
 * a real one.
 *
 * The stone is a list of planes. Its shape is what they leave standing (each
 * plane is clipped by all the others), and the same list goes to the shader: a
 * look goes in through a facet, is thrown to and fro between the planes, and
 * comes out somewhere else, a little differently for red, green and blue. So
 * facets are bright or dark by what they show, change all the time as it turns,
 * and split small colours at their edges. What it shows is worked out too
 * (`round`): the night, the moon, a few lamps, and the star beside it.
 */

const TAU = Math.PI * 2;

/** The planes, for a stone whose girdle has radius 1 and whose table looks up: [nx, ny, nz, how far from the middle]. */
const PLANES = (() => {
  const list = [[0, 1, 0, 0.33]], ring = (count, first, tilt, far, up = 1) => { for (let i = 0; i < count; i += 1) { const a = first + (i * TAU) / count, s = Math.sin(tilt), c = Math.cos(tilt); list.push([s * Math.cos(a), up * c, s * Math.sin(a), far]); } };
  ring(8, 0, 0.6, 0.578); ring(8, TAU / 16, 0.385, 0.507); ring(16, TAU / 32, 0.735, 0.674); // crown: kites, stars, halves
  ring(8, 0, 0.716, 0.664, -1); ring(16, TAU / 32, 0.742, 0.68, -1); // pavilion: mains, halves
  return list;
})();

/** What the planes leave standing: every facet a flat polygon with its own corners. */
function stone() {
  const at = [], normal = [], n = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  PLANES.forEach((plane, i) => {
    n.set(plane[0], plane[1], plane[2]); u.set(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize(); v.crossVectors(n, u);
    let face = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => n.clone().multiplyScalar(plane[3]).addScaledVector(u, a).addScaledVector(v, b));
    PLANES.forEach((other, k) => {
      if (k === i || !face.length) return; const far = (p) => other[0] * p.x + other[1] * p.y + other[2] * p.z - other[3], cut = [];
      face.forEach((p, j) => { const q = face[(j + 1) % face.length], a = far(p), b = far(q); if (a <= 0) cut.push(p); if (a * b < 0) cut.push(p.clone().lerp(q, a / (a - b))); });
      face = cut;
    });
    for (let j = 1; j < face.length - 1; j += 1) for (const p of [face[0], face[j], face[j + 1]]) { at.push(p.x, p.y, p.z); normal.push(n.x, n.y, n.z); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); return g;
}

export class Heera {
  constructor(root) {
    this.u = { planes: { value: PLANES.map((p) => new THREE.Vector4(...p)) }, star: { value: new THREE.Vector3(-1, 0.1, 0.3) }, flare: { value: 0 }, turnIt: { value: new THREE.Matrix3() }, eye: { value: new THREE.Vector3() } };
    this.tip = new THREE.Group(); this.mesh = new THREE.Mesh(stone(), new THREE.ShaderMaterial({
      uniforms: this.u, fog: false, toneMapped: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vEye;\nvoid main() { vP = position; vN = normal; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `precision highp float; varying vec3 vP; varying vec3 vN; varying vec3 vEye; uniform vec4 planes[${PLANES.length}]; uniform vec3 star; uniform float flare; uniform mat3 turnIt;
// What is round it, in the room: the deep night, the moon, small lamps here and there, and the star.
vec3 round1(vec3 own) {
  vec3 d = normalize(turnIt * own), c = mix(vec3(0.012, 0.02, 0.09), vec3(0.1, 0.16, 0.5), smoothstep(-0.5, 1.0, d.y));
  float lamps = sin(d.x * 7.3 + 0.6) * sin(d.y * 6.1 + 1.1) * sin(d.z * 7.9 + 2.3); c += vec3(0.75, 0.9, 1.25) * 1.5 * smoothstep(0.42, 0.72, lamps) + vec3(1.2, 0.85, 0.5) * 1.1 * smoothstep(0.42, 0.72, -lamps);
  c += vec3(1.0, 1.05, 1.2) * 5.0 * pow(max(dot(d, normalize(vec3(-0.5, 0.6, 0.62))), 0.0), 60.0);
  c += vec3(1.0, 0.6, 0.18) * (1.3 + 1.9 * flare) * pow(max(dot(d, star), 0.0), 9.0); return c;
}
float mirror(float c) { return 0.172 + 0.828 * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }
void main() {
  vec3 n = normalize(vN), d = normalize(vP - vEye); float c = -dot(n, d), f = mirror(c); vec3 light = f * round1(reflect(d, n)) * 0.9, left = vec3(1.0 - f), o = vP; d = refract(d, n, 1.0 / 2.42);
  for (int k = 0; k < 5; k += 1) {
    float near = 9.0; vec3 m = vec3(0.0, 1.0, 0.0);
    for (int i = 0; i < ${PLANES.length}; i += 1) { float go = dot(planes[i].xyz, d); if (go > 1e-4) { float t = (planes[i].w - dot(planes[i].xyz, o)) / go; if (t < near) { near = t; m = planes[i].xyz; } } }
    o += d * max(near, 0.0); vec3 r = refract(d, -m, 2.33), g = refract(d, -m, 2.42), b = refract(d, -m, 2.53);
    // Out it goes, each colour its own way; what cannot get out is thrown back.
    vec3 out1 = vec3(dot(r, r) > 0.0 ? 1.0 - mirror(dot(r, m)) : 0.0, dot(g, g) > 0.0 ? 1.0 - mirror(dot(g, m)) : 0.0, dot(b, b) > 0.0 ? 1.0 - mirror(dot(b, m)) : 0.0);
    light += left * out1 * vec3(out1.r > 0.0 ? round1(r).r : 0.0, out1.g > 0.0 ? round1(g).g : 0.0, out1.b > 0.0 ? round1(b).b : 0.0); left *= 1.0 - out1; d = reflect(d, m); o += d * 1e-3;
  }
  light += left * vec3(0.12, 0.17, 0.42); light = light * 1.25 / (1.0 + 0.42 * light);
  gl_FragColor = vec4(clamp(light, 0.0, 1.0), 1.0);
  #include <colorspace_fragment>
}`,
    }));
    this.mesh.frustumCulled = false; this.mesh.userData.castShadow = false; this.mesh.userData.receiveShadow = false; this.tip.add(this.mesh); root.add(this.tip); this.tip.visible = false;
  }

  /** `p`: null, or { x, y, z, size, turn, star: [x, y, z] of the star, flare }. It leans to the child, so that its table and its point are both seen. */
  show(p) {
    this.tip.visible = Boolean(p) && p.size > 0.005; if (!this.tip.visible) return;
    this.tip.position.set(p.x, p.y, p.z); this.tip.scale.setScalar(p.size); this.tip.rotation.set(0.5, 0, p.lean ?? 0.1); this.mesh.rotation.y = p.turn; this.tip.updateMatrixWorld(true);
    this.u.turnIt.value.setFromMatrix4(this.mesh.matrixWorld); this.u.flare.value = p.flare ?? 0; this.u.star.value.set(p.star[0] - p.x, p.star[1] - p.y, p.star[2] - p.z + 0.25).normalize();
  }
}
