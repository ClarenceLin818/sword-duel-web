// Every page of the menu by its name, which a row's go leads to. Each has a file of its own.
import { PLAYABLE_LEVELS } from '../../engines/boss-levels.js';
import { RUN_RULES } from '../../rules/run.js';
import { levelMapPage } from './level-map-page.js';
import { levelUpPage } from './level-up-page.js';
import { inventoryPage } from './inventory-page.js';
import { GUN_ICON, SPIN_ICON } from './tool-icons.js';
import { createMenuParts } from './menu-parts.js';
import { titlePage } from './title-page.js';
import { tutorialDonePage } from './tutorial-done-page.js';
import { practicePage } from './practice-page.js';
import { bossPage } from './boss-page.js';
import { bossAttackPage } from './boss-attack-page.js';
import { inspectPage } from './inspect-page.js';
import { howToPlayPage } from './how-to-play-page.js';
import { brawlPage } from './brawl-page.js';
import { vowPage } from './vow-page.js';
import { guestRoomPage } from './guest-room-page.js';
import { joinPage } from './join-page.js';
import { mainPage } from './main-page.js';
import { offerPage } from './offer-page.js';
import { offerDeclinedPage } from './offer-declined-page.js';
import { godModePage } from './god-mode-page.js';
import { jumpTestingPage } from './jump-testing-page.js';
import { weaponPage } from './weapon-page.js';
import { arenaPage } from './arena-page.js';
import { arenaChangePage } from './arena-change-page.js';
import { opponentPage } from './opponent-page.js';
import { controlsPage } from './controls-page.js';
import { settingsPage } from './settings-page.js';
import { invitePage } from './invite-page.js';
import { levelStartPage } from './level-start-page.js';
import { runStartPage } from './run-start-page.js';
import { levelFriendsPage } from './level-friends-page.js';

// The tabs of the menu in a level, and one more while God mode is on.
export const MENU_TABS = [
  ['main', 'Menu'],
  ['chart', 'Map'],
  ['level', 'Level'],
  ['bag', 'Inventory'],
];
export const GOD_TAB = ['gods', 'God mode'];

export function createMenuPages(ui) {
  const parts = createMenuParts(ui);
  const invite = invitePage(parts),
    startLevel = levelStartPage(parts),
    levelWithFriends = levelFriendsPage(parts);
  const levels = Object.fromEntries(
    PLAYABLE_LEVELS.flatMap(land => [
      [land.page, () => startLevel(land)],
      [land.friends, () => levelWithFriends(land)],
    ]),
  );
  return {
    title: titlePage(parts),
    taught: tutorialDonePage(parts),
    practice: practicePage(parts),
    boss: bossPage(parts),
    drill: bossAttackPage(parts),
    insp: inspectPage(parts),
    how: howToPlayPage(parts),
    pvp: brawlPage(parts),
    vow: vowPage(parts),
    room: guestRoomPage(parts),
    join: joinPage(parts),
    main: mainPage(parts),
    offer: offerPage(parts),
    gitgud: offerDeclinedPage(parts),
    gods: godModePage(parts),
    jumps: jumpTestingPage(parts),
    wpn: weaponPage(parts),
    map: arenaPage(parts),
    mapask: arenaChangePage(parts),
    foe: opponentPage(parts),
    keys: controlsPage(parts),
    sound: settingsPage(parts),
    leave: () => parts.getModePages().leave(),
    friend: () => invite(false),
    pair: () => invite(true),
    ...levels,
    [RUN_RULES.page]: runStartPage(parts),
    [RUN_RULES.friends]: () => levelWithFriends(RUN_RULES),
    chart: () => levelMapPage(ui),
    level: () => levelUpPage(ui),
    bag: () => inventoryPage(ui, { gun: GUN_ICON, spin: SPIN_ICON }),
  };
}
