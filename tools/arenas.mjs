// Reads an arena's model from data/arenas/ for tools and tests, as the game gets it in the browser.
import fs from 'node:fs';
import { arenaFiles, joinArena } from '../js/drawing/arena-files.js';

const readJson = file => JSON.parse(fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
export const readArena = arenaId => joinArena(arenaFiles(arenaId).map(readJson));
