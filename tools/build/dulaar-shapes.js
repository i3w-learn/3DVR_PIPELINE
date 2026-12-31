#!/usr/bin/env node
// Knead the four pets with fur or feathers of "Pets and how we care for them" and write them down as numbers:
//   node tools/build/dulaar-shapes.js [moti|billi|khargosh|tota]     writes app/assets/textures/dulaar_<name>.bin
//
// Every shape is our own, made here out of round pieces (dulaar-clay.js); no model of anybody else is in it. An animal looks along +z and its left
// side is +x; it stands on y = 0. Measures are metres. The goldfish is made when the lesson starts (app/src/builders/dulaar-machhli.js).
import { PAWS } from './dulaar-paws.js';
import { BIRDS } from './dulaar-birds.js';
const all = { ...PAWS, ...BIRDS }, only = process.argv.slice(2);
for (const [name, make] of Object.entries(all)) if (!only.length || only.includes(name)) await make();
