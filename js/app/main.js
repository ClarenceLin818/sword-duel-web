// Starts everything up and runs the loop: read buttons, move the duel on, draw it.
import { TextureLoader } from 'three';
import { hasItem, itemUsedByInput } from '../definitions/items.js';
import { Sim, TICK_SECONDS, WEAPON_IDS, loadWeapons, packInput, copyState, packBotInput, packLift } from '../rules/sim.js';
import { kitOf } from '../engines/boss.js';
import { BOSSES, bossIndexOf } from '../engines/bosses.js';
import { drillCalled } from '../rules/drills.js';
import { LEVEL_ENGINE_RULES } from '../engines/level-rules.js';
import { GIFT_RULES, countDeath, isNearGift } from '../engines/helping-hand.js';
import { PLAYABLE_LEVELS, levelById, levelOfStage, runStateOf, singleMapRun } from '../engines/boss-levels.js';
import { RUN_RULES, nextMapPacks, runCard, drawRun as drawMaps } from '../rules/run.js';
import { levelsOfTier } from '../definitions/catalog.js';
import { isReady, loadFor, loadAhead, OutdatedVersionError } from '../drawing/file-loader.js';
import { JUMP_SPOTS, placeAtSpot } from '../definitions/jump-spots.js';
import { Tutorial, TUTORIAL_LESSONS } from './tutorial.js';
import { FightView } from '../drawing/view.js';
import { Input, USUAL_CAMERA_TILT, keyName as nameOf } from './input.js';
import { loadFigures } from '../drawing/figure-files.js';
import { UserInterface } from './ui.js';
import { ARENA_CHOICES, restoreSettings, defaultSettings } from './settings.js';
import { Connection, newInviteCode, inviteCodeIn, inviteKindOf, splitIntoTeams, hasEmptyTeam, VERSION } from '../online/connection.js';
import { logOnlineFight, writeLog } from '../online/fight-log.js';
import { mobById, mobByName } from '../engines/mobs.js';
import { OnlineSession } from '../online/session.js';
import { createModes } from './modes/modes.js';
import { createTargetLock } from './target-lock.js';
import { createPointer } from './pointer.js';
import { createEventSounds } from './event-sounds.js';
import * as sound from '../sound/audio.js';

const find = selector => document.querySelector(selector),
  stage = find('#stage');
const showFailure = text => {
  const box = find('#load');
  box.hidden = false;
  box.innerHTML = 'Sword Duel<small></small>';
  box.lastChild.textContent = text;
};
const fetchJson = address =>
  fetch(address).then(response => {
    if (!response.ok) throw Error(address);
    return response.json();
  });

async function start() {
  const [figures, faces] = await Promise.all([
    loadFigures(file => fetchJson(`${file}?v=${VERSION}`)),
    new TextureLoader().loadAsync('img/faces.png'),
  ]);
  loadWeapons();
  let settings = defaultSettings();
  try {
    settings = restoreSettings(JSON.parse(localStorage.getItem('sword-duel')));
    if (!WEAPON_IDS.includes(settings.wep)) settings.wep = WEAPON_IDS[0];
    settings.map = ARENA_CHOICES[settings.map] ? +settings.map : 0;
  } catch {}
  await loadFor({ arena: settings.map }); // of the arenas only the one behind the title is here before the menu
  let view;
  try {
    view = new FightView(find('#c'), figures, faces);
  } catch (error) {
    console.error(error);
    return showFailure('This game needs WebGL, which this browser has turned off or does not support.');
  }
  const input = new Input(() => settings.keys),
    getWeapon = () => WEAPON_IDS.indexOf(settings.wep);
  let prev = null,
    pending = 0,
    ui,
    room = inviteCodeIn(location.hash);

  // fight: the mode that is on, one of those in modes/. It says what is different in a duel, a free-for-all, a boss fight and a level.
  // me: this player's fighter. In a duel that is 0 or 1. In the boss fight he is 1, the host is 0 and the friends are 2 to 4. In a
  // free-for-all or team fight fighters have their player's number. In a level the host is 0, everyone else on the way has a number of
  // their own, and friends come after them.
  // who: which boss it is, by his number in bosses.js, or the last one there was. hostWho: the one the host of the waiting room has chosen.
  // team: the side this player wants in a team fight, or -1. land: which level it is, from boss-levels.js, or was. relock: lock on as soon
  // as the boss is after the player.
  // mob: the opponent of the last practice fight, from mobs.js. rival: the one chosen in the menu.
  // names: of everyone in an online fight, by player number. room: who is in the waiting room of a boss fight, the host first.
  // ---------- what isn't here yet ----------
  // Does go as soon as everything that what needs has been fetched (see file-loader.js), at once if nothing is missing. Meanwhile the game
  // stands still behind the word that it is loading, and nothing can be pressed.
  // name: what the player waits for. failed: what to do if it doesn't work out, besides telling the player.
  let turn = 0,
    warm = new Set();
  const wait = (isOn, text = '', more = '') => {
    game.loading = isOn;
    const box = find('#load');
    if (!isOn) {
      box.hidden = true;
      return;
    }
    box.replaceChildren(text);
    const small = document.createElement('small');
    small.textContent = more;
    box.append(small);
    box.hidden = false;
  };
  const once = (what, name, go, failed) => {
    const turnNumber = ++turn;
    if (isReady(what)) {
      if (game.loading) wait(false);
      return go();
    }
    game.loading = true;
    const slow = setTimeout(() => {
      if (turnNumber === turn) wait(true, `Loading ${name}`, 'One moment…');
    }, 150);
    return loadFor(what).then(
      () => {
        clearTimeout(slow);
        if (turnNumber === turn) {
          wait(false);
          input.clear();
          last = performance.now();
          go();
        }
      },
      error => {
        clearTimeout(slow);
        if (turnNumber !== turn) return;
        console.error(error);
        if (error instanceof OutdatedVersionError) {
          const button = document.createElement('button');
          button.textContent = 'Reload the page';
          button.onclick = () => location.reload();
          wait(true, 'A new version is out', 'This page is older than the game is now.');
          find('#load').append(button);
          button.focus();
          return;
        }
        wait(false);
        failed?.();
        ui.toast(`${name[0].toUpperCase() + name.slice(1)} didn’t load. Check your internet and try again.`);
      },
    );
  };
  const modes = createModes({
    get game() {
      return game;
    },
    view,
    input,
    getUi: () => ui,
    getWeapon: getWeapon,
  });
  const game = {
    S: settings,
    sound: sound.playSound,
    loading: false,
    once,
    fight: null,
    // Fetches ahead of time what the player will probably want next, each thing once: see loadAhead in file-loader.js. 'failed' if it can't
    // be
    // had.
    soon(what) {
      const id = JSON.stringify(what);
      if (warm.has(id)) return isReady(what) ? '' : game.missed?.has(id) ? 'failed' : '';
      warm.add(id);
      loadAhead(what).then(ok => {
        if (!ok) {
          (game.missed ??= new Set()).add(id);
          setTimeout(() => {
            warm.delete(id);
            game.missed.delete(id);
          }, 8000);
        }
        if (ui?.open && ui.path.at(-1) === 'drill') ui.draw();
      });
      return '';
    },
    mode: 'title',
    me: 0,
    tutor: null,
    trial: null,
    who: 0,
    mob: mobById(''),
    land: PLAYABLE_LEVELS[0],
    team: -1,
    hostKind: '',
    rules: 'ffa',
    why: '',
    sim: null,
    session: null,
    net: null,
    foeName: '',
    names: [],
    room: [],
    busy: false,
    run: null,
    hosting: false,
    joining: false,
    link: '',
    problem: '',
    left: false,
    again: false,
    hostLevel: 'normal',
    log: null,
    speed: 1,
    held: false,
    steps: 0,
    moved: 0,
    regain: false,
    orders: [],
    gap: false,
    gripped: -1, // gripped: whom the lock holds on Scout Island, or -1
    respawn() {
      if (!game.god) return;
      game.endTrial('', () => {
        game.orders.push(LEVEL_ENGINE_RULES.spawn.button);
        ui.close();
        ui.toast(`Back ${game.land.at}.`);
      });
    }, // from the menu of a level, through the buttons like a level bought there
    // Jump Testing, only in God mode: the game you were in waits meanwhile, and goes on just as it was. trial: the place being tried, by
    // its number in jump-spots.js, and that game.
    tryJump(number) {
      if (!game.god) return;
      const spot = JUMP_SPOTS[(number + JUMP_SPOTS.length) % JUMP_SPOTS.length];
      once({ level: spot.land }, levelById(spot.land).name, () => {
        const waiting = game.trial?.game ?? { sim: game.sim, land: game.land };
        game.land = levelById(spot.land);
        game.fresh({ seed: 4, level: settings.diff.toLowerCase(), god: true }, [getWeapon()], game.land.map);
        game.trial = { at: JUMP_SPOTS.indexOf(spot), game: waiting };
        placeAtSpot(game.sim, spot);
        input.locked = game.relock = false;
        game.front();
        input.pitch = -0.12;
        ui.close();
      });
    },
    endTrial(text, then) {
      // then: what to do in the game that goes on, also if there was no trial
      if (!game.trial) return then?.();
      const back = game.trial.game.land;
      once({ level: back.id }, back.name, () => {
        ({ sim: game.sim, land: game.land } = game.trial.game);
        game.trial = null;
        prev = null;
        pending = 0;
        view.snap = true;
        game.orders = [];
        game.gap = false;
        input.clear();
        input.foe = game.gripped = -1;
        game.front();
        game.apply();
        if (text) {
          ui.close();
          ui.toast(text);
        }
        then?.();
      });
    },
    vow(answer) {
      game.answered = performance.now();
      game.orders.push(answer === 1 ? game.sim.vows.take : game.sim.vows.kneel);
      ui.close();
    }, // the answer to the question on the throne, through the buttons as well
    // The Gods' offer, see helping-hand.js. offer: the boss it is about, by name, while the question waits. killer: the boss who has just
    // killed this player in a level. given: what became of it in the boss fights since the page was loaded, 'laid' or 'taken', until that
    // boss is beaten.
    offer: '',
    killer: '',
    given: {},
    askedAt: 0,
    fell(name) {
      const player = game.sim.state.fighters[game.me];
      if (game.tutor || game.trial || hasItem(player, 'gun') || player.giftWaiting) return;
      if (countDeath(settings.fell, name)) game.offer = name;
      game.save();
    },
    beat(name) {
      game.offer = '';
      delete settings.fell[name];
      game.save();
    },
    answer(yes) {
      if (!game.offer || performance.now() - game.askedAt < GIFT_RULES.holds * 1000) return;
      const name = game.offer;
      game.offer = '';
      delete settings.fell[name];
      game.save();
      sound.playSound(yes ? 'heal' : 'go', { exact: true });
      if (yes) game.fight.acceptGift(name);
      else game.fight.declineGift();
    },
    buy(stat) {
      game.orders.push(stat + 2);
    }, // a level from the menu: a button for one tick, then none for one tick, so that the same one can follow. See IslandSim.shop
    get god() {
      return game.fight.allowsGodMode && !game.tutor && game.mode === 'ai' && settings.god === 'On';
    }, // God mode: only in a boss fight or on Scout Island, started alone
    // The one attack each boss repeats, by his name in bosses.js, as its id in drills.js. Not saved: a new visit starts with all attacks.
    drills: {},
    get only() {
      return (game.fight.allowsDrills && !game.tutor && game.mode === 'ai' && game.drills[BOSSES[game.who].name]) || '';
    },
    repeats() {
      const boss = BOSSES[game.who],
        attack = drillCalled(boss.kit, game.only);
      return attack ? `${boss.name} repeats: ${attack.name}.` : '';
    },
    get rival() {
      return mobByName(settings.rival);
    },
    get stale() {
      return game.mode === 'ai' && game.fight.usesRival && !game.tutor && game.mob !== game.rival;
    }, // stale: another opponent has been chosen since the fight began
    get giant() {
      return !!game.sim?.state.fighters[1]?.isBoss;
    }, // the opponent is a giant with a set of moves of his own: a boss, or a big one in practice
    get foe() {
      return game.fight.foe;
    },
    get chosen() {
      return Math.max(
        0,
        BOSSES.findIndex(boss => boss.name === settings.boss),
      );
    },
    hostWho: 0,
    get hostBoss() {
      return game.hostKind === 'boss';
    },
    get invited() {
      return inviteKindOf(room);
    },
    // The others in a fight with several players, without those who left. pals leaves out the one you are up against, whose bars are drawn
    // apart.
    get mates() {
      return game.fight.mates;
    },
    get others() {
      return game.fight.others;
    },
    get pals() {
      return game.fight.pals;
    },
    playerOf(number) {
      return game.fight.playerOf(number);
    },
    nameOf(number) {
      return game.fight.nameOf(number);
    },
    // The sides in the waiting room, and whether a fight can start with them.
    get teams() {
      return splitIntoTeams(game.room);
    },
    get ready() {
      return game.room.length > 1 && !(game.hostKind === 'pvp' && settings.pvp === 'Teams' && hasEmptyTeam(game.teams));
    },
    swap() {
      game.team = 1 - (game.room[game.net?.me ? game.seat : 0]?.side === 1 ? 1 : 0);
      game.changed();
      ui.draw();
    },
    changed() {
      game.net?.changed();
    }, // name or weapon, for the others in the waiting room
    startParty() {
      game.net?.start();
    },
    save() {
      try {
        localStorage.setItem('sword-duel', JSON.stringify(settings));
      } catch {}
    },
    apply() {
      // settings that act at once
      game.save();
      view.inspect = settings.inspect === 'On';
      if (settings.inspect !== 'On') {
        game.speed = 1;
        game.held = false;
      }
      Object.assign(sound.volume, {
        master: settings.master / 100,
        fx: settings.fx / 100,
        music: settings.music / 100,
        place: settings.place / 100,
      });
      sound.applyVolume();
      view.shakeSize = settings.shake / 100;
      view.flashSize = settings.flash === 'Soft' ? 0.4 : 1;
      if (view.level !== settings.qual) view.quality((view.level = settings.qual));
      game.fight.settingsChanged();
      if (game.sim) game.sim.opts.endless = !!game.tutor || (game.mode === 'ai' && game.fight.usesRival && settings.endless === 'On');
      if (game.sim) {
        game.sim.opts.god = game.god;
        game.sim.opts.only = game.only;
      }
      if (game.mode === 'title') game.stand();
    },
    stand() {
      game.trial = null;
      game.me = 0;
      game.fight = modes.duel();
      game.sim = new Sim();
      game.sim.begin([getWeapon(), 2], settings.map);
      game.sim.state.fighters[0].x = -1.5;
      game.sim.state.fighters[1].x = 1.5;
      prev = null;
    }, // two fighters behind the title
    fresh(opts, weapons, map) {
      game.trial = null;
      game.sim = game.fight.createSim(opts);
      input.foe = game.gripped = -1;
      game.orders = [];
      game.gap = false;
      game.offer = game.killer = '';
      game.sim.begin(weapons, map);
      game.fight.begun();
      prev = null;
      pending = 0;
      game.left = game.again = false;
      view.snap = true;
      input.clear();
      game.relock = settings.aim === 'Locked on';
      input.locked = game.fight.locksAtStart && game.relock;
      game.front();
    }, // only bosses are locked on to from the start
    // The camera's direction as the rules need it, see trued.
    yaw() {
      const fighters = game.sim.state.fighters;
      return game.sim.trued(fighters[game.me], fighters[game.foe], input.yaw, view.side ?? view.shoulder);
    },
    front() {
      const fighters = game.sim.state.fighters,
        you = fighters[game.me];
      input.yaw = input.locked || game.fight.isWide ? you.facing : (view.facing(you, fighters[game.foe]) ?? you.facing);
      input.pitch = game.fight.pitch ?? USUAL_CAMERA_TILT;
    }, // looking straight at the other fighter's starting place
    tutorial() {
      game.lesson(new Tutorial(), () => {
        game.run = null;
        game.fight = modes.duel();
        game.mode = 'ai';
        game.me = 0;
        game.session = null;
        game.log = null;
        game.held = game.regain = false;
      });
    },
    // Begins the lesson that T is at, once its place is here. Some are on Scout Island. first: what has to happen before.
    lesson(tutorial, first) {
      const isle = tutorial.lesson.isle;
      once(isle ? { level: 'isle' } : { arena: settings.map }, isle ? levelById('isle').name : 'the lesson', () => {
        first?.();
        game.tutor = tutorial;
        game.teach();
        ui.close();
      });
    },
    teach() {
      const current = game.tutor.lesson,
        wasLocked = current.locked ?? input.locked;
      if (current.isle) game.land = levelById('isle'); // and not the level played last
      game.fight = current.isle ? modes.level() : modes.duel();
      game.fresh({ practice: true, endless: true, ...game.fight.lessonOptions }, [getWeapon(), 0], settings.map);
      game.tutor.begin(game.sim, [getWeapon(), 0], settings.map);
      eventSounds.forget();
      input.locked = wasLocked;
      game.front();
    }, // the lesson from its start. The lock stays as the player left it, unless the lesson needs it on or off
    skip() {
      if (game.tutor.done || ++game.tutor.at >= TUTORIAL_LESSONS.length) return ui.root('taught');
      game.lesson(game.tutor);
    },
    practice() {
      once({ enemy: game.rival.id, arena: settings.map }, game.rival.name, () => {
        game.run = game.tutor = null;
        game.mob = game.rival;
        game.fight = modes.duel();
        game.mode = 'ai';
        game.me = 0;
        game.session = null;
        game.restart('');
      });
    },
    explore(land, run = null, failed) {
      once(
        { level: land.id },
        land.name,
        () => {
          game.run = run;
          game.land = land;
          game.tutor = null;
          game.fight = modes.level();
          game.mode = 'ai';
          game.me = 0;
          game.session = null;
          game.restart('');
        },
        failed,
      );
    }, // one of the levels in boss-levels.js, from its start
    // A Run (run.js). game.run: which of its maps this is, counted from 0, and what everybody brought to it, or null.
    get trip() {
      return game.run ? RUN_RULES : game.land;
    }, // what the menus call where the player is
    get passing() {
      return (
        !!game.run &&
        game.mode !== 'title' &&
        !game.left &&
        game.sim.state.phase === 'over' &&
        !game.sim.state.lastWinner &&
        !!game.sim.opts.run?.next
      );
    }, // this map is done, and the next one is about to begin
    get stops() {
      return (game.run?.maps || []).map(id => levelById(id).name);
    }, // the names of its maps
    startRun() {
      game.stage({ maps: drawMaps(Math.floor(Math.random() * 1e9)), at: 0, packs: [] });
    },
    stage(run, failed) {
      const card = runCard(run, 1);
      game.explore(levelOfStage(card), card, failed);
    },
    // On to the next map. The host does it for everybody, and whoever came into the waiting room meanwhile comes along.
    onward() {
      const net = game.net?.kind === 'run' && game.net;
      if (game.mode === 'net' && net.me) return;
      if (net && net.me === 0 && game.room.length > 1) return net.start();
      const { maps, at } = game.run,
        mine = game.sim.packs[game.playerOf(game.me)];
      game.stage({ maps, at: at + 1, packs: [mine] }, () => {
        waits = performance.now() + 4000;
      });
    }, // if it doesn't load, again a little later
    fightBoss() {
      const who = game.chosen,
        boss = BOSSES[who];
      once({ boss: boss.id }, boss.name, () => {
        game.run = game.tutor = null;
        game.fight = modes.boss();
        game.who = who;
        game.mode = 'ai';
        game.me = 0;
        game.session = null;
        game.restart('');
      });
    }, // runs like practice, with the chosen boss's own rules in place of the AI
    justLost: () => pointer.justLost(),
    grabbed: () => pointer.isGrabbed(),
    get running() {
      return game.run ? { run: runStateOf(game.run), packs: game.run.packs } : singleMapRun(game.land);
    }, // what the game of a map has to know about the Run, or about being the only map
    restart(text) {
      if (game.tutor) return game.lesson(game.tutor.done ? new Tutorial() : game.tutor);
      game.me = 0;
      game.fight = game.fight.alone();
      game.fight.restart(text);
    },
    // The end of every start alone: what was held still goes on, and the menu closes. log: the recorder of this fight, or null.
    enterFight(log, text) {
      game.held = game.regain = false;
      game.log = log;
      ui.close();
      if (text) ui.toast(text);
    },
    rematch() {
      if (game.mode === 'ai') return game.restart('');
      game.again = !game.again;
      ui.draw();
    },
    leave() {
      game.cancel(true);
      once({ arena: settings.map }, 'the menu', game.away, game.away);
    },
    away() {
      game.run = game.tutor = null;
      game.offer = game.killer = '';
      game.mode = 'title';
      game.session = null;
      game.left = false;
      game.stand();
      ui.root('title');
    },
    host(kind = '') {
      game.problem = '';
      game.hosting = true;
      game.hostKind = kind;
      game.team = -1;
      game.link = '';
      ui.draw(0);
      connect().host(newInviteCode(kind));
    },
    join() {
      game.team = -1;
      game.problem = '';
      game.joining = true;
      ui.draw(0);
      connect().join(room);
    },
    cancel(quiet) {
      game.net?.end();
      game.net = null;
      game.hosting = game.joining = false;
      game.link = '';
      game.room = [];
      if (!quiet) {
        if (game.mode === 'title' && ui.path.at(-1) === 'room') ui.root('title');
        else ui.draw(0);
      }
    },
    resumed() {
      if (game.stale) return game.restart(`Now against ${game.rival.the}.`);
      input.clear();
      pointer.grab();
    },
    // While inspecting a fight against the AI, time can be stopped, slowed down or moved on one tick.
    rate() {
      return game.mode === 'ai' && settings.inspect === 'On' ? (game.held ? 0 : game.speed) : 1;
    },
    // What the fight will need that everybody in a waiting room of this kind is waiting for.
    expect(kind) {
      if (kind === 'boss') game.soon({ boss: BOSSES[game.net?.me ? game.hostWho : game.chosen].id });
      else if (levelById(kind)) game.soon({ level: kind });
      else if (kind === 'run') {
        const only = levelsOfTier(RUN_RULES.tiers[0]);
        if (only.length === 1) game.soon({ level: only[0] });
      }
    },
    canLog() {
      return game.mode === 'net' ? !!game.session : game.mode === 'ai' && !game.tutor && game.fight.canKeepLog;
    },
    saveLog() {
      const log = game.mode === 'net' ? logOnlineFight(game.session, game.start) : game.log?.done(game.fight.opponentRecord);
      if (!log || !log.a.length) return '';
      const now = new Date(),
        pad = x => String(x).padStart(2, '0'),
        name =
          `sword-duel-log-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-` +
          `${pad(now.getHours())}${pad(now.getMinutes())}.json`;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([writeLog(log, VERSION)], { type: 'application/json' }));
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      return name;
    },
  };
  const connect = () => {
    game.net?.end();
    if (!window.Peer) {
      setTimeout(() => lost('The part that connects players didn’t load. Reload the page.'));
      return { host() {}, join() {} };
    }
    const net = (game.net = new Connection({
      open() {
        game.link = location.origin + location.pathname + location.search + '#' + net.code;
        if (ui.open) ui.draw(0);
      },
      // Meanwhile the others hear every second that this player is still loading, or they would go on without them.
      start(info) {
        clearInterval(net.calls); // the host began again while the last one was still loading
        const calls = (net.calls = setInterval(() => {
            for (let player = 1; player < info.n; player++) if (net.me || player) net.send({ t: 'w', n: info.id }, player);
          }, 1000)),
          [what, name] = modes.online(net.kind).needs(info, net.kind);
        const go = () => {
          clearInterval(calls);
          if (game.net === net && net.live) this.begins(info);
        };
        once(what, name, go, () => {
          clearInterval(calls);
          game.leave();
        });
      },
      begins(info) {
        game.tutor = null;
        game.fight = modes.online(net.kind);
        game.run = info.run || null;
        game.fight.prepare(info, net.kind);
        game.mode = 'net';
        game.why = '';
        game.held = game.regain = false;
        game.me = game.fight.seatOf(info.me);
        game.names = info.names;
        game.foeName = info.names[info.me ? 0 : 1];
        game.joining = false;
        const weapons = info.weapons,
          map = game.fight.mapFor(info),
          options = game.fight.optionsFor(info);
        game.fresh(options, weapons, map);
        game.start = { weapons: weapons, map, ...game.fight.logStart(options) };
        // Your own buttons act after this many ticks. A little delay means fewer corrections on a slow connection.
        const delay = Math.max(1, Math.min(4, Math.round((info.rtt / 2 / 1000 / TICK_SECONDS) * 0.6) + 1));
        game.session = new OnlineSession(
          game.sim,
          info.me,
          delay,
          packInput({ weapon: weapons[info.me], map: game.fight.hasTools ? 0 : map, ...input.still() }),
          (message, player) => net.send(message, player),
          undefined,
          info.n,
          info.id,
        );
        game.session.rtt = info.rtt;
        game.session.onNudge = (number, x, z) => view.nudge(number, x, z);
        ui.path = ['main'];
        ui.close();
        ui.toast(game.fight.welcome());
        sound.playSound('go');
      },
      // Someone came into the waiting room or left it, or changed their name or weapon.
      room(list, busy, me, mode, boss, level) {
        game.rules = mode;
        game.hostWho = bossIndexOf(boss);
        game.hostLevel = level;
        const more = list.length > game.room.length,
          last = list.at(-1);
        game.room = list;
        game.busy = busy;
        game.seat = me;
        game.joining = false;
        if (!busy) game.expect(net.kind);
        if (net.me && game.mode === 'title' && ui.path.at(-1) === 'join') ui.root('room');
        else if (ui.open) ui.draw();
        if (net.me === 0 && more && list.length > 1 && !net.live) ui.toast(`${last.name || 'A friend'} is in the waiting room.`);
      },
      message(message, player) {
        game.session?.receive(message, player);
      },
      left(player) {
        const text = game.mode === 'net' && game.fight.goesOnWithout(player);
        if (!text) return alone();
        game.session.leave(player);
        ui.toast(text);
        if (ui.open) ui.draw();
      },
      gone() {
        alone();
      },
      fail(text) {
        lost(text);
      },
    }));
    net.hello(() => ({
      name: settings.name,
      weapon: getWeapon(),
      map: settings.map,
      seed: Math.floor(Math.random() * 1e9),
      side: game.team,
      mode: settings.pvp === 'Teams' ? 'team' : 'ffa',
      boss: BOSSES[game.chosen].id,
      level: settings.diff.toLowerCase(),
      run: nextUp,
    }));
    return net;
  };
  // What the host of a Run starts for everybody: the next map if this one is done, this map again in the middle of it, and otherwise a new
  // Run.
  const nextUp = olds => {
    const isOn = game.run && game.mode !== 'title',
      done = isOn && game.sim.state.phase === 'over';
    return !isOn || (done && !game.passing)
      ? { maps: drawMaps(Math.floor(Math.random() * 1e9)), at: 0, packs: [] }
      : done
        ? { maps: game.run.maps, at: game.run.at + 1, packs: nextMapPacks(olds, game.sim.packs) }
        : { maps: game.run.maps, at: game.run.at, packs: nextMapPacks(olds, game.run.packs) };
  };
  // The connection has ended. A duel is over then, but whoever is left against the boss or on Scout Island goes on without the network.
  const alone = () => {
    if (game.mode !== 'net') return;
    if (!game.fight.goesOnAlone) return game.fight.abandon();
    const start = game.start,
      session = game.session; // the fight log ends where the friend left
    game.log = { tick() {}, done: () => logOnlineFight(session, start) };
    session.replay();
    const them = game.fight.friends,
      names = them.map(game.nameOf);
    for (const number of them) game.sim.quit(number);
    game.net?.alone();
    game.mode = 'ai';
    game.session = null;
    game.again = false;
    pending = 0;
    prev = copyState(game.sim.state);
    ui.toast(
      `${names.length > 1 ? 'The host' : names[0] || 'Your friend'} has left.` +
        (game.sim.state.phase === 'over' ? '' : game.fight.aloneWords),
    );
    if (ui.open) ui.draw();
  };
  const INVITES = {
    '': 'friend',
    boss: 'pair',
    pvp: 'pvp',
    ...Object.fromEntries([...PLAYABLE_LEVELS, RUN_RULES].map(level => [level.id, level.friends])),
  };
  const lost = text => {
    const was = game.joining,
      party = game.net?.kind || game.hostKind;
    game.net = null;
    game.hosting = game.joining = false;
    game.link = '';
    game.problem = text;
    if (game.mode === 'title') (ui.root(was ? 'join' : 'title'), was || ui.go(INVITES[party]));
    else if (game.mode === 'net') alone();
    else ui.toast(text);
  };

  const targetLock = createTargetLock({ G: game, input });
  const eventSounds = createEventSounds({ G: game, view, input, getUi: () => ui });
  // At the chest the button for it does nothing else, whatever else it is bound to, until it is let go.
  const withoutChestButton = buttons => {
    game.grab = !!(!ui.open && buttons.interact && (game.grab || game.fight.isAtOffer || isNearGift(game.sim.state.fighters[game.me])));
    return game.grab ? { loose: buttons.loose, yaw: buttons.yaw, forward: buttons.forward, side: buttons.side, interact: true } : buttons;
  };
  // While a throw with the free camera is drawn back, the buttons carry the direction and the height that take the weapon to what is under
  // the reticle. See aim.js, and LIFT_RANGE in sim.js.
  const aloft = buttons => {
    const me = game.sim.state.fighters[game.me];
    if (!me || !game.sim.lofts(me, buttons)) return;
    const to = view.throwing(game.sim, game.me);
    if (to) {
      buttons.yaw = to.yaw;
      Object.assign(buttons, packLift(to.lift));
    }
  };
  // The same for a jump attack that has just begun: the place under the reticle, where its weapon comes down. See DIVE_RULES in sim.js.
  const plunge = buttons => {
    const me = game.sim.state.fighters[game.me];
    if (!me || !game.sim.plunges(me, buttons)) return;
    const to = view.diving(game.sim, game.me, game.session?.delay || 0);
    if (to) {
      buttons.yaw = to.yaw;
      buttons.dive = to.far;
    }
  };
  // tool, item: what the player uses of their items, see items.js. The number for the map, which never changes in the levels, opens the
  // chest, crouches, buys levels and respawns
  const read = () => {
    const held = input.locked,
      buttons = withoutChestButton(ui.open ? input.still() : input.read());
    if (held && !input.locked && game.sim.state.fighters[game.foe] && game.fight.hasTargets)
      view.release(game.sim.state.fighters[game.me], game.sim.state.fighters[game.foe]);
    if (buttons.loose) buttons.yaw = game.yaw();
    aloft(buttons);
    plunge(buttons);
    if (input.used && settings.lockUsed !== 'On') {
      settings.lockUsed = 'On';
      game.save();
    }
    // Taking your own weapon back from the floor in practice: for one tick you hold another one, because a change of weapon always fills
    // the hand. It goes through the buttons, so the fight log still plays back exactly.
    if (game.regain && game.sim.state.fighters[game.me].armed) game.regain = false;
    targetLock.update();
    // Crouching goes with the press alone, as one tick of its button, so that it never gets in the way of the shotgun's.
    if (game.fight.canCrouch && buttons.crouch && !game.crouches && game.sim.state.phase === 'fight')
      game.orders.push(LEVEL_ENGINE_RULES.low.button);
    game.crouches = !!buttons.crouch;
    const tools = game.fight.hasTools,
      order = (tools && !game.gap && game.orders.shift()) || 0,
      use = tools && game.sim.state.phase === 'fight' ? itemUsedByInput(game.sim.state.fighters[game.me], buttons) : {};
    game.gap = order > 0;
    return packInput({
      ...buttons,
      foe: input.foe,
      weapon: game.regain ? (getWeapon() + 1) % WEAPON_IDS.length : getWeapon(),
      map: tools ? order || (game.grab ? LEVEL_ENGINE_RULES.box.button : 0) : game.me === 0 ? settings.map : 0,
      tool: order ? 0 : use.tool,
      item: use.item,
      rematch: game.again,
    });
  };
  // One tick of the tutorial. True when the fighters were put back in their places.
  const lesson = () => {
    const tutorial = game.tutor,
      count = game.sim.events.length;
    game.sim.tick(game.fight.lessonInputs(read()), null, () => packBotInput(packInput(tutorial.think(game.sim))));
    const what = tutorial.tick(game.sim, game.sim.events.slice(count), input);
    if (what === 'passed') sound.playSound('go', { exact: true });
    if (what !== 'next') return false;
    if (tutorial.done) ui.root('taught');
    else game.lesson(tutorial);
    return true;
  };
  const advance = seconds => {
    if (game.mode === 'net' && game.session && !game.left) {
      for (const event of game.session.update(seconds, read)) eventSounds.happened(event);
      prev = game.session.prev;
      pending = game.session.acc;
      for (const player of [...game.session.lines.keys()]) if (game.session?.lost(player)) game.net?.dropPlayer(player);
      if (!game.session) return;
      if (game.again && game.sim.state.phase !== 'over' && game.sim.state.phase !== 'count') game.again = false;
    } else if (game.mode === 'ai' && !ui.open) {
      pending = Math.min(pending + seconds * game.rate(), 0.1);
      if (game.steps) {
        game.steps = 0;
        pending = TICK_SECONDS;
        game.moved = TICK_SECONDS;
      }
      while (pending >= TICK_SECONDS) {
        pending -= TICK_SECONDS;
        prev = copyState(game.sim.state);
        if (game.tutor) {
          if (lesson()) break;
          continue;
        }
        game.fight.tick(read());
      }
      for (const event of game.sim.events.splice(0)) eventSounds.happened(event);
      game.fight.afterTicks();
    } else if (game.mode === 'ai' && game.fight.buysInMenu) {
      prev = copyState(game.sim.state);
      game.fight.tick(read());
      for (const event of game.sim.events.splice(0)) eventSounds.happened(event);
    } // a level bought while the game is paused
    if (game.mode !== 'title') game.fight.noteKiller();
    eventSounds.update();
  };
  let last = performance.now(),
    waits = 0;
  const moveOn = now => {
    const seconds = Math.min(0.25, Math.max(0, (now - last) / 1000));
    last = now;
    if (game.loading) return 0;
    ui.poll(input.pad());
    if (!ui.open) {
      input.turn(seconds, settings.stick, pointer.tilt());
      input.settle(seconds);
    }
    pointer.hold();
    advance(seconds);
    if (!game.passing) waits = 0;
    else if (!waits) waits = now;
    else if (now - waits > 250) {
      waits = 0;
      game.onward();
    }
    return seconds;
  };
  // spent: seconds that the timer below has moved the game on since the last picture. The drawing has to know of them, or every effect
  // would nearly stand still on a slow computer.
  let drawn = 0,
    spent = 0;
  const frame = now => {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    drawn = performance.now();
    game.moved = 0;
    const seconds = moveOn(now) + spent;
    if (game.loading) return;
    const still = (ui.open && game.mode === 'ai') || game.left;
    spent = 0;
    if (game.run && game.mode !== 'title' && (game.sim.atTop || game.sim.state.portalTime >= 0) && game.run.maps[game.run.at + 1])
      game.soon({ level: game.run.maps[game.run.at + 1] }); // at the boss, the next map
    view.trial = !!game.trial;
    view.draw(
      game.sim,
      game.mode === 'title' ? null : prev,
      game.mode === 'title' ? 1 : Math.min(1, pending / TICK_SECONDS),
      game.mode === 'title' ? -1 : game.me,
      Math.min(seconds * game.rate() + game.moved, 0.1),
      still && game.sim.state.phase !== 'over',
    );
    ui.dip(game.fight.isPale);
    ui.frame(view);
  };
  // A hidden tab or covered window gets no frames, sometimes while still reporting itself visible, so an online duel is kept going by a
  // timer that browsers don't slow down.
  try {
    const ticker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'], { type: 'text/javascript' })));
    ticker.onmessage = () => {
      const now = performance.now();
      if (game.mode === 'net' && (document.hidden || now - drawn > 150)) spent += moveOn(now);
    };
  } catch {}

  const pointer = createPointer({ G: game, input, stage, getUi: () => ui });

  // ---------- buttons ----------
  // iPhones only allow sound once a finger is lifted, not when it touches
  for (const eventName of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(eventName, sound.wakeAudio, true);
  addEventListener('keydown', press => {
    if (game.loading || ui.open || (press.ctrlKey && press.code !== 'ControlLeft') || press.metaKey || press.key === 'Escape') return;
    ui.device('key');
    if (!press.repeat) input.press(nameOf(press), press.timeStamp);
    if (press.altKey || /^(Arrow|Space|Tab|Alt)/.test(press.code)) press.preventDefault();
  }); // for anyone who puts a move on Alt: the browser's own Alt shortcuts must stay out of the fight
  // Jump Testing: T tries the same place again, N the next one, unless the key does something else.
  addEventListener('keydown', press => {
    const direction = ['T', 'N'].indexOf(nameOf(press));
    if (
      direction < 0 ||
      !game.trial ||
      ui.open ||
      press.repeat ||
      press.ctrlKey ||
      press.metaKey ||
      Object.values(settings.keys).some(key => key[0] === nameOf(press))
    )
      return;
    game.tryJump(game.trial.at + direction);
  });
  addEventListener('keyup', press => {
    input.release(nameOf(press));
    if (press.key === 'Alt') press.preventDefault();
  }); // letting go of Alt would move the focus to the browser's menu
  addEventListener('beforeunload', event => {
    if (game.mode === 'net' && !game.left && game.sim.state.phase !== 'over') event.preventDefault();
  });
  addEventListener('blur', () => {
    input.clear();
    if (game.mode === 'ai' && !ui.open) ui.show();
  });
  document.addEventListener('visibilitychange', () => {
    input.clear();
    if (document.hidden && game.mode === 'ai' && !ui.open) ui.show();
  });
  addEventListener('pagehide', () => game.net?.bye());
  addEventListener('hashchange', () => {
    const code = inviteCodeIn(location.hash);
    if (code && game.mode === 'title') {
      room = code;
      game.problem = '';
      ui.root('join');
    }
  });

  view.onGiantStep = (fighterNumber, loud = 1) => {
    const state = game.sim.state,
      fighter = state.fighters[fighterNumber],
      distance = Math.hypot(fighter.x - state.fighters[game.me].x, fighter.z - state.fighters[game.me].z);
    if (game.fight.isWide && distance > 25) return;
    if (kitOf(fighter)?.spec.hooves) {
      if (distance < 22) sound.playSound('hoof', { loud: 0.9 * loud * (1 - distance / 22) });
      return;
    }
    if (kitOf(fighter)?.spec.quiet) {
      if (distance < 16) sound.playSound('step', { loud: 0.7 * (1 - distance / 16) });
      return;
    }
    sound.playSound('step', { pitch: 0.5, loud: 2 });
    view.bump(0.25 * Math.max(0, 1 - distance / 10));
  };
  view.onStep = fighterNumber => {
    const state = game.sim.state;
    if (state.fighters[fighterNumber].crouching) return;
    const distance =
      game.fight.isWide && fighterNumber !== game.me
        ? Math.hypot(
            state.fighters[fighterNumber].x - state.fighters[game.me].x,
            state.fighters[fighterNumber].z - state.fighters[game.me].z,
          )
        : 0;
    if (distance < 16) sound.playSound('step', { loud: fighterNumber === game.me ? 1 : 0.7 * (1 - distance / 16) });
  };
  view.aim = input;
  game.stand();
  ui = new UserInterface(game);
  game.apply();
  if (room) ui.root('join');
  find('#load').hidden = true;
  requestAnimationFrame(frame);
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.duel = { G: game, ui, view, input }; // for tests
}
start().catch(error => {
  console.error(error);
  showFailure('The game could not load. Reload the page to try again.');
});
