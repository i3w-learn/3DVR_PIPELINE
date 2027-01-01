/** Where on the bough Bandar Mama hangs (0 to 1 along it), and where his pajama hangs over it (amrai-chaal.js, amrai-bachche.js). */
import { boughOver } from './amrai-ped.js';
import { TREE } from './amrai-jagah.js';

export const HOOK = boughOver(TREE.x), PEGS = [HOOK - 0.116, HOOK - 0.066], PEG = (PEGS[0] + PEGS[1]) / 2;
