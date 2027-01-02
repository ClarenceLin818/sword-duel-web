// Has everything ready that a fight needs, in the browser: the files that catalog.js names, and the models of the arenas
// (data/arenas/<id>/), which the view lets go of again once it has left them.
// Before anything new is fetched it looks whether the game has been updated meanwhile. Files of two versions must never run together, so
// then the page has to be loaded again.
import { ARENAS, LEVELS, CHIEFS, has, need } from '../definitions/catalog.js';
import { VERSION } from '../definitions/version.js';
import { arenaFiles, joinArena } from '../drawing/arena-files.js';

export const MODELS = {}; // by the arena's name, as long as they are needed
export const drawn = { map: '' }; // the level or arena that the view has built. It needs no models any more
export class Outdated extends Error {}
const asked = {},
  load = (file, how) =>
    fetch(file, how).then(response => {
      if (!response.ok) throw Error(file);
      return response;
    });
const bringModel = id =>
  MODELS[id]
    ? null
    : (asked[id] ??= Promise.all(arenaFiles(id).map(file => load(`${file}?v=${VERSION}`).then(response => response.json())))
        .then(parts => {
          MODELS[id] = joinArena(parts);
        })
        .finally(() => {
          delete asked[id];
        }));
// Is this page still the newest one? Without an answer there is no reason to stop anybody.
const checkVersion = () =>
  load('index.html', { cache: 'no-store' })
    .then(response => response.text())
    .then(
      page => {
        const newest = /data-version="(\d+)"/.exec(page);
        if (newest && +newest[1] !== VERSION) throw new Outdated();
      },
      () => {},
    );

// what: { level, enemy, boss }, each an id, as in catalog.js, and arena: the number of the one it is played in, if it isn't the boss's or
// the level's own.
const placeOf = ({ level, boss, arena }) =>
  level || (boss ? CHIEFS.find(chief => chief.id === boss).arena : arena != null ? ARENAS[arena].id : '');
export const modelsOf = ({ level, boss, arena }) => [
  ...new Set([
    ...(LEVELS.find(levelEntry => levelEntry.id === level)?.data || []),
    ...(boss ? [CHIEFS.find(chief => chief.id === boss).arena] : []),
    ...(arena != null ? [ARENAS[arena].id] : []),
  ]),
];
export const ready = what => has(what, true) && (placeOf(what) === drawn.map || modelsOf(what).every(id => MODELS[id]));
export const bring = async what => {
  if (ready(what)) return;
  if (!has(what, true)) await checkVersion();
  await Promise.all([need(what, true), ...(placeOf(what) === drawn.map ? [] : modelsOf(what).map(bringModel))]);
};
// Fetches ahead of time, while a menu is open. Of the models only the browser keeps a copy, because they are large and may not be needed
// after all. If something fails, it is tried again when it is needed.
export const ahead = async what => {
  try {
    await checkVersion();
    await need(what, true);
    for (const id of modelsOf(what))
      if (!MODELS[id]) await Promise.all(arenaFiles(id).map(file => load(`${file}?v=${VERSION}`).then(response => response.arrayBuffer())));
    return true;
  } catch {
    return false;
  }
};
