/**
 * THE WIND of "Rhyming words" (tukbandi.js). It is never drawn. One number, how strong it blows, runs over the meadow from the child's left to the right like
 * a wave over water; grass, hair, shirts, washing, sail, leaves, ripples all ask the same question, "how strong is it here, now?", and so a gust reaches them
 * one after the other. 0 is still air, 0.5 a breeze, 1 a strong wind.
 *
 * The number is known for the whole lesson beforehand (`Hawa.plan`), so everything is a sum of the second of the step: a pause holds the wind still, Back
 * brings it again. What a child sends with a finger (`push`) is added on top and dies away. The same sum stands in the shaders (`WIND`). Registers nothing.
 */
import { V, clamp, mix, smooth } from './tukbandi-stuff.js';

/** Which way it blows, and how fast a gust goes over the meadow (metres a second). */
export const WAY = [0.985, 0.17], FAST = 2.6, FROM = 5, MOST = 6.6, STEP = 0.6, MANY = 12;
/** How many seconds after the left edge of the meadow a place feels it. */
export const late = (x, z) => clamp((x * WAY[0] + z * WAY[1] + FROM) / FAST, 0, MOST - 0.01);
const past = { value: new Float32Array(MANY + 1) }, push = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 99, 0)) };
export const HAWA = { past, push };
const bell = (e) => (e <= 0 ? 0 : smooth(e / 0.3) * Math.exp(-Math.max(0, e - 0.35) * 1.25));
export const WIND = `uniform float past[${MANY + 1}]; uniform vec4 push[4];
float windAt(vec2 p) { float l = clamp((dot(p, vec2(${WAY[0]}, ${WAY[1]})) + ${FROM.toFixed(1)}) / ${FAST.toFixed(1)}, 0.0, ${(MOST - 0.01).toFixed(2)}) / ${STEP.toFixed(1)}; int i = int(l); float w = mix(past[i], past[i + 1], fract(l));
  for (int k = 0; k < 4; k += 1) { if (push[k].w <= 0.0) continue; vec2 d = p - push[k].xy; float r = length(d), e = push[k].z - r / 3.4, along = dot(d, vec2(${WAY[0]}, ${WAY[1]})); if (e > 0.0) w += push[k].w * smoothstep(-1.3, 0.5, along) * exp(-r * 0.05) * smoothstep(0.0, 1.0, e / 0.3) * exp(-max(0.0, e - 0.35) * 1.25); } return w; }`;

/** How far the grass lies over in the waves of a gust, 0 to 1: the same for the blades and for the turf between them. `w`: the wind there. Needs the uniform `beat`. */
export const LIES = `uniform float beat; float lies(vec2 p, float w) { vec2 to = vec2(${WAY[0]}, ${WAY[1]}); float run = dot(p, to), side = dot(p, vec2(-to.y, to.x)), wave = 0.5 + 0.5 * sin(run * 1.55 - beat * 4.03 + 1.1 * sin(side * 0.75 + 0.4 * run) + 0.6 * sin(side * 1.9)); return smoothstep(0.10, 0.75, w) * (0.04 + 0.96 * smoothstep(0.42, 0.95, wave)) * smoothstep(0.0, 0.5, w); }`;

/** Here it is only a soft air that breathes: once a frame, by the lesson's clock. */
export const breeze = (clock) => { for (let n = 0; n <= MANY; n += 1) past.value[n] = 0.16 + 0.10 * Math.sin((clock - n * STEP) * 0.7) + 0.05 * Math.sin((clock - n * STEP) * 1.9 + 1); };
export const still = () => { past.value.fill(0); };
/** The wind as a direction in the room. */
export const blows = (much = 1) => V(WAY[0] * much, 0, WAY[1] * much);
void bell; void mix;
