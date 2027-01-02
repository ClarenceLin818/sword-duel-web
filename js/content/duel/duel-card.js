// The arenas that belong to no level, and the duelist: what the menus say about it, and which files belong to it. Everything on a card is
// there before the menu opens; the files are only fetched once somebody goes there (see catalog.js, which also explains the fields).
export default {
  arenas: [
    { id: 'saltworks', place: 1, name: 'The Saltworks', picture: 'map-saltworks.jpg', across: 24, floor: { arena: 12, spawn: 5 } },
    { id: 'meadow', place: 2, name: 'The Meadow', picture: 'map-meadow.jpg', across: 24, floor: { arena: 12, spawn: 5 } },
    {
      id: 'birdcage',
      place: 3,
      name: 'The Birdcage',
      picture: 'map-birdcage.jpg',
      across: 12,
      floor: { arena: 5.83, spawn: 3, walls: 8 },
      crowd: { seconds: 20, people: true },
    },
    {
      id: 'roost',
      place: 4,
      name: 'The Roost',
      picture: 'map-roost.jpg',
      across: 12,
      floor: { arena: 5.83, spawn: 3, walls: 4 },
      crowd: { seconds: 18, people: true },
    },
  ],
  enemies: [
    { id: 'duelist', name: 'Duelist', the: 'the AI', who: 'A fighter like you, with any of the three weapons and every move.', bot: true },
  ],
};
