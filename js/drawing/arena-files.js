// Which files in data/arenas/ an arena is drawn from. scene.json has its look and its pieces.
// crowd.json has the spectators, in the arenas where the card says that people watch.
import { ARENAS } from '../definitions/catalog.js';

const hasCrowd = arenaId => !!ARENAS.find(arena => arena.id === arenaId)?.crowd?.people;
const partsOf = arenaId => (hasCrowd(arenaId) ? ['scene', 'crowd'] : ['scene']);
export const arenaFiles = arenaId => partsOf(arenaId).map(part => `data/arenas/${arenaId}/${part}.json`);
// The contents of those files, in that order, as the one model that buildArena draws.
export const joinArena = ([scene, crowd]) => (crowd ? { ...scene, pieces: [...scene.pieces, ...crowd.pieces] } : scene);
