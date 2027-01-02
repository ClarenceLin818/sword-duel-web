// Has everything ready that a fight needs, in the browser: the files that catalog.js names, and the models of the arenas
// (data/arenas/<id>/), which the view lets go of again once it has left them.
// Before anything new is fetched it looks whether the game has been updated meanwhile. Files of two versions must never run together, so
// then the page has to be loaded again.
import { ARENAS, LEVELS, CHIEFS, hasArrived, fetchScripts } from '../definitions/catalog.js';
import { VERSION } from '../definitions/version.js';
import { arenaFiles, joinArena } from './arena-files.js';

export const ARENA_MODELS = {}; // by the arena's name, as long as they are needed
export const drawnArena = { map: '' }; // the level or arena that the view has built. It needs no models any more
export class OutdatedVersionError extends Error {}
const asked = {},
  get = (file, how) =>
    fetch(file, how).then(response => {
      if (!response.ok) throw Error(file);
      return response;
    });
const model = id =>
  ARENA_MODELS[id]
    ? null
    : (asked[id] ??= Promise.all(arenaFiles(id).map(file => get(`${file}?v=${VERSION}`).then(response => response.json())))
        .then(parts => {
          ARENA_MODELS[id] = joinArena(parts);
        })
        .finally(() => {
          delete asked[id];
        }));
// Is this page still the newest one? Without an answer there is no reason to stop anybody.
const fresh = () =>
  get('index.html', { cache: 'no-store' })
    .then(response => response.text())
    .then(
      text => {
        const version = /data-version="(\d+)"/.exec(text);
        if (version && +version[1] !== VERSION) throw new OutdatedVersionError();
      },
      () => {},
    );

// what: { level, enemy, boss }, each an id, as in catalog.js, and arena: the number of the one it is played in, if it isn't the boss's or
// the level's own.
const placeOf = ({ level, boss, arena }) =>
  level || (boss ? CHIEFS.find(chief => chief.id === boss).arena : arena != null ? ARENAS[arena].id : '');
export const modelsNeededBy = ({ level, boss, arena }) => [
  ...new Set([
    ...(LEVELS.find(nextLevel => nextLevel.id === level)?.data || []),
    ...(boss ? [CHIEFS.find(chief => chief.id === boss).arena] : []),
    ...(arena != null ? [ARENAS[arena].id] : []),
  ]),
];
export const isReady = what =>
  hasArrived(what, true) && (placeOf(what) === drawnArena.map || modelsNeededBy(what).every(id => ARENA_MODELS[id]));
export const loadFor = async what => {
  if (isReady(what)) return;
  if (!hasArrived(what, true)) await fresh();
  await Promise.all([fetchScripts(what, true), ...(placeOf(what) === drawnArena.map ? [] : modelsNeededBy(what).map(model))]);
};
// Fetches ahead of time, while a menu is open. Of the models only the browser keeps a copy, because they are large and may not be needed
// after all. If something fails, it is tried again when it is needed.
export const loadAhead = async what => {
  try {
    await fresh();
    await fetchScripts(what, true);
    for (const id of modelsNeededBy(what))
      if (!ARENA_MODELS[id])
        await Promise.all(arenaFiles(id).map(file => get(`${file}?v=${VERSION}`).then(response => response.arrayBuffer())));
    return true;
  } catch {
    return false;
  }
};
