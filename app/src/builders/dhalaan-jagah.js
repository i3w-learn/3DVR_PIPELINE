/** Where the places of "Naming words" stand (dhalaan-basti.js builds them, dhalaan-nazar.js looks at them). (jagah: place.) Registers nothing. */
const deg = Math.PI / 180;
/** Each place: [x, z, how it is turned to the child]. */
export const SPOT = { school: [-4.75, -6.1, 38 * deg], clinic: [1.85, -9.2, -11 * deg], park: [4.62, -3.5, -52 * deg] };
/** A place in the metres of `n` as a place of the square. */
export const inside = (n, [x, y, z]) => { const [X, Z, a] = SPOT[n], c = Math.cos(a), s = Math.sin(a); return [X + x * c + z * s, y, Z - x * s + z * c]; };
export const BELL = [0, 3.62, 1.52], GATE = [1.42, 0.6];
/** The swing in the park: [x, how high the beam is, z], how it is turned (0: it swings towards the gate), how long the ropes are. */
export const SWING = [-0.36, 1.86, -3.15], SWUNG = 1.14, LONG = 1.44;
/** The slide: the foot of its ladder's top [x, z] and how it is turned: it comes down along its own -x. */
export const SLIDE = [2.72, -4.70], SLID = 0.72;
const ride = (u) => [0.35 - 2.1 * u, 0.22 + 1.42 * (1 - u) * (1 - 0.16 * Math.sin(u * Math.PI))];
/** A place on it, `u` 0 above and 1 below, `side` across: in its own metres (`way`) and in those of the park (`slope`). */
export const way = ride;
export const slope = (u, side = 0) => { const [x, y] = ride(u), c = Math.cos(SLID), s = Math.sin(SLID); return [SLIDE[0] + x * c + side * s, y, SLIDE[1] - x * s + side * c]; };
/** A place of the swing's own metres (z: the way it swings) in those of the park. */
export const swung = ([x, y, z]) => { const c = Math.cos(SWUNG), s = Math.sin(SWUNG); return [SWING[0] + x * c + z * s, SWING[1] + y, SWING[2] - x * s + z * c]; };
