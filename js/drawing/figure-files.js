// What the fighters and the players' weapons are drawn from: one file for each concern.
//   skeleton: the bones, by name. body: the shape on each bone, shared by both teams or a team's own.
//   models: the weapons' shapes. palette: the colours that the shapes of both point to, and what each team has for them.
// Where a weapon strikes is not here but in weapons.js (hitLine), because it is a rule of the fight.
const FIGURE_FILES = {
  skeleton: 'data/fighters/skeleton.json',
  body: 'data/fighters/body.json',
  models: 'data/weapons/models.json',
  palette: 'data/palette.json',
};

// getJson: fetches a file by its path. Comes back with the contents under the names above.
export const loadFigures = async getJson =>
  Object.fromEntries(await Promise.all(Object.entries(FIGURE_FILES).map(async ([name, file]) => [name, await getJson(file)])));
