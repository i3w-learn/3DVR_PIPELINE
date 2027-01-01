#!/usr/bin/env node
// Knead the cat of "Number names 1 to 20" and write her down as numbers:
//   node tools/build/chhapai-shapes.js      writes app/assets/textures/chhapai_billi.bin
//
// The shape is our own, made here out of round pieces (chhapai-clay.js, chhapai-paws.js); no model of anybody else is in it. She looks along +z and her left
// side is +x; she stands on y = 0. Measures are metres.
import { PAWS } from './chhapai-paws.js';
await PAWS.billi();
