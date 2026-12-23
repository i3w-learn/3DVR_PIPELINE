/**
 * What a bird's feathers are drawn with, besides its own picture.
 *
 * A model is a photograph of one bird in one light. A lesson that shows it
 * very large, close to a child, sometimes needs a little more than that, and
 * `perform.js` reads it from a part's `plumage`:
 *
 *   rim    { color, amount, power, from }: a line of light round its edge, as
 *          the sky puts on a dark bird or the moon on an owl. `amount` is how
 *          bright (0.6 is plain to see), `power` how thin the line is (2 wide,
 *          4 thin), `from` [x, y] the side of the picture the light comes from
 *          (left out: all round).
 *   gloss  0 to 1: its feathers are no rougher than this, so the sun shows on
 *          the back of a black bird and it is not a flat shape.
 *   green  { beak: [x, y, z, r], head: [x, y, z, r] }: the coat of a green
 *          parakeet on a parrot that was photographed blue and gold. What was
 *          blue is leaf green and what was gold a yellow green, light and dark
 *          as they were; what is grey, white or black stays so, but the white
 *          of the face inside `head` goes a pale green, and the upper beak
 *          inside `beak` goes red. Both are balls in the model's own stored
 *          space (found by looking: tools/build/birds.js).
 *   cut    [x, y, z, d]: nothing of it is drawn on the far side of this flat
 *          cut through the model's own stored space (where x, y, z dotted
 *          with a place is less than d): the block of wood a scanned owl
 *          was standing on, when it is to stand on a bough.
 *
 * It adds to the material's own program and to whatever is on it already (a
 * head that turns: flex.js), and leaves a model that asks for none of it alone.
 */

const RIM = `
  {
    vec3 rimSees = normalize(vViewPosition);
    float rimEdge = pow(1.0 - saturate(dot(normal, rimSees)), uRim.w);
    float rimSide = uRimFrom.z > 0.0 ? saturate(0.35 + 0.65 * dot(normalize(normal.xy + 0.0001), normalize(uRimFrom.xy))) : 1.0;
    totalEmissiveRadiance += uRim.rgb * rimEdge * rimSide;
  }`;

const GREEN = `
  {
    vec3 was = diffuseColor.rgb;
    float most = max(was.r, max(was.g, was.b)), least = min(was.r, min(was.g, was.b));
    float bright = dot(was, vec3(0.2126, 0.7152, 0.0722));
    float rich = most > 0.0 ? (most - least) / most : 0.0;
    float warm = smoothstep(-0.05, 0.3, was.r - was.b);
    vec3 leaf = mix(vec3(0.20, 1.0, 0.16), vec3(0.62, 1.0, 0.12), warm * 0.8);
    vec3 green = mix(leaf, vec3(1.0), (1.0 - max(rich, 0.55)) * 0.5) * most * mix(0.92, 0.8, warm);
    float inHead = 1.0 - smoothstep(uHead.w * 0.75, uHead.w, distance(vPlumed, uHead.xyz));
    float coat = max(smoothstep(0.16, 0.36, rich), inHead * smoothstep(0.26, 0.46, most)) * smoothstep(0.05, 0.16, most);
    vec3 now = mix(was, green, coat);
    float inBeak = 1.0 - smoothstep(uBeak.w * 0.82, uBeak.w, distance(vPlumed, uBeak.xyz));
    now = mix(now, vec3(0.86, 0.07, 0.04) * (0.5 + bright * 4.0), inBeak);
    diffuseColor.rgb = now;
  }`;

/** The material a mesh should wear for this `look`: its own, added to, or a copy of the one it shares. */
export function plumage(material, look) {
  const { rim, green, gloss, cut } = look;
  // A material somebody has already added to (flex.js) is this model's own: it is added to again, not copied, or what it had is lost.
  const own = material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile;
  const one = own ? material : material.clone();
  if (gloss !== undefined && one.roughness !== undefined) one.roughness = Math.min(one.roughness, gloss);
  if (!rim && !green && !cut) return one;

  const before = material.onBeforeCompile, key = material.customProgramCacheKey;
  const tint = new THREE.Color(rim?.color ?? '#ffffff').multiplyScalar(rim?.amount ?? 0.6);
  const uniforms = {
    uRim: { value: new THREE.Vector4(tint.r, tint.g, tint.b, rim?.power ?? 3) },
    uRimFrom: { value: new THREE.Vector3(rim?.from?.[0] ?? 0, rim?.from?.[1] ?? 0, rim?.from ? 1 : 0) },
    uBeak: { value: new THREE.Vector4(...(green?.beak ?? [0, 0, 0, 0])) },
    uHead: { value: new THREE.Vector4(...(green?.head ?? [0, 0, 0, 0])) },
    uCut: { value: new THREE.Vector4(...(cut ?? [0, 0, 0, 0])) },
  };
  const mine = `plumage-${rim ? 'rim' : ''}${green ? 'green' : ''}${cut ? 'cut' : ''}`;
  one.onBeforeCompile = (shader, renderer) => {
    before.call(one, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    let { vertexShader, fragmentShader } = shader;
    fragmentShader = fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uRim;\nuniform vec3 uRimFrom;\nuniform vec4 uBeak;\nuniform vec4 uHead;\nuniform vec4 uCut;\nvarying vec3 vPlumed;');
    vertexShader = vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlumed;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvPlumed = position;');
    if (cut) fragmentShader = fragmentShader.replace('#include <map_fragment>', 'if (dot(vPlumed, uCut.xyz) < uCut.w) discard;\n#include <map_fragment>');
    if (green) fragmentShader = fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>${GREEN}`);
    if (rim) fragmentShader = fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>${RIM}`);
    shader.vertexShader = vertexShader;
    shader.fragmentShader = fragmentShader;
  };
  one.customProgramCacheKey = () => `${own ? key.call(one) : ''}|${mine}`;
  one.needsUpdate = true;
  return one;
}
