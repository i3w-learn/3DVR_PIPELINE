/**
 * How things in "Our money" (dukaan.js) are turned, as six plain numbers: where a thing's own right and own up look. Two turns told like this can be mixed like
 * any other numbers, and whatever comes out of the mixing is set right again before it is used. (mod: turn.) Registers nothing.
 */
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
/** The six numbers of a quaternion. */
export const six = (q) => { X.set(1, 0, 0).applyQuaternion(q); Y.set(0, 1, 0).applyQuaternion(q); return [X.x, X.y, X.z, Y.x, Y.y, Y.z]; };
/** The six numbers of a turn by `yaw` about the upright, then `pitch`, then `roll`. */
export const sixOf = (yaw = 0, pitch = 0, roll = 0) => six(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')));
export function turnTo(q, m) { X.set(m[0], m[1], m[2]); if (X.lengthSq() < 1e-8) X.set(1, 0, 0); X.normalize(); Y.set(m[3], m[4], m[5]).addScaledVector(X, -(X.x * m[3] + X.y * m[4] + X.z * m[5])); if (Y.lengthSq() < 1e-8) Y.set(-X.y, X.x, 0.01); Y.normalize(); Z.crossVectors(X, Y); return q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
