#!/usr/bin/env node
// Knead the animals of "Animals of the hot desert and the cold snow" and write them down as numbers:
//   node tools/build/yatra-shapes.js [oont|bakri|yaak|lomdi|bhalu|tendua|penguin|girgit]     writes app/assets/textures/yatra_<name>.bin
//
// Every shape is our own, made here out of round pieces (tools/build/yatra-clay.js); no model of anybody else is in it. An animal looks along +z and its
// left side is +x; it stands on y = 0. Measures are metres, true to life. app/src/builders/yatra-body.js reads the files.
import { PAWS } from './yatra-panje.js';
import { RENG_PANKH } from './yatra-reng-pankh.js';

const only = process.argv.slice(2), all = { ...PAWS, ...RENG_PANKH };
for (const [name, make] of Object.entries(all)) if (!only.length || only.includes(name)) { const t = Date.now(); await make(); console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} s`); }
