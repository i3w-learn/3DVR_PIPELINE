/**
 * Pictures of "My home" (gharaunda.js): the painted squares of floors, walls, quilt and rug (`tiles`, eight on one picture) and what the family has painted in
 * white on the front of its house (`motifs`, four on one picture). Both are drawn from numbers by tools/build/gharaunda-pictures.js. (rang: colour.)
 * Registers nothing.
 */
import { picture } from './gharaunda-stuff.js';

/** 0 kitchen wall, 1 bath wall, 2 cement floor, 3 bath floor; 4 lotus border, 5 quilt, 6 rug, 7 border of the bath. */
export const tiles = () => picture('gharaunda_tiles.webp', { repeat: true });
export const motifs = () => picture('gharaunda_motifs.webp');
/** Which part of `motifs` a picture is: [left, low, size]. */
export const MOTIF = { rangoli: [0, 0, 0.5], plant: [0.5, 0, 0.5], sun: [0, 0.5, 0.5] };
