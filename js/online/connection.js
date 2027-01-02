// Connects two browsers directly (WebRTC). PeerJS's free public service only introduces them to each other;
// after that the duel runs between the two browsers, or through PeerJS's relay when a network blocks direct links.
import { ARENA_FLOORS, WEAPON_IDS } from '../rules/sim.js';
import { validBossId } from '../engines/bosses.js';
import { runCard } from '../rules/run.js';
import { LEVELS } from '../definitions/catalog.js';
import { VERSION } from '../definitions/version.js';
export { VERSION };

const readWeapon = weapon => (WEAPON_IDS[weapon] ? +weapon : 0);
const readMap = message => (ARENA_FLOORS[message.map] ? +message.map : 0);

const CODE_LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
const PEER_PREFIX = 'qbd-';

// An invite to fight the boss together starts with boss-, one to a free-for-all or team fight with pvp-,
// one to a level with its id (catalog.js), like isle-, and one to a Run through several of them with run-,
// so that whoever opens it knows what they are joining.
export const newInviteCode = kind =>
  (kind ? kind + '-' : '') + [...crypto.getRandomValues(new Uint8Array(8))].map(byte => CODE_LETTERS[byte % CODE_LETTERS.length]).join('');
const INVITE_KINDS = ['boss', 'pvp', 'run', ...LEVELS.map(level => level.id)].join('|');
const KIND_PATTERN = new RegExp(`^(${INVITE_KINDS})-`);
const CODE_PATTERN = new RegExp(`^#((?:(?:${INVITE_KINDS})-)?[a-z2-9]{8})$`);
export const inviteKindOf = code => (KIND_PATTERN.exec(code) || [])[1] || '';
export const inviteCodeIn = hash => (CODE_PATTERN.exec(hash) || [])[1];

// For testing on one computer: ?broker=9000 uses a PeerServer on that port. Ignored anywhere but localhost.
const readLocalBroker = () => {
  const port = new URLSearchParams(location.search).get('broker');
  return port && ['localhost', '127.0.0.1'].includes(location.hostname)
    ? { host: 'localhost', port: +port, path: '/', secure: false, config: { iceServers: [] } }
    : {};
};

const FAILURE_TEXTS = {
  gone: 'That invite isn’t open any more. Ask your friend for a new link.',
  full: 'That invite already has as many players as fit.',
  version: 'Your friend has a different version of the game. Both of you should reload the page.',
  service: 'Can’t reach the free service that connects players. Check your internet, or try again in a few minutes.',
  blocked: 'Your two networks wouldn’t connect. Try a phone hotspot, or another Wi-Fi.',
  old: 'This browser can’t play online. Try the latest Chrome, Edge, Firefox or Safari.',
};

// The most players in the boss fight, in a fight between friends and in the levels, the host included.
export const MAX_PLAYERS = 4;

// Who is on which side of a team fight: those who chose stay there,
// the others fill up the smaller side in the order they joined.
export const splitIntoTeams = cards => {
  const sizes = [0, 1].map(side => cards.filter(card => card.side === side).length);
  return cards.map(card => {
    if (card.side === 0 || card.side === 1) return card.side;
    const smallerSide = sizes[1] < sizes[0] ? 1 : 0;
    sizes[smallerSide]++;
    return smallerSide;
  });
};

export const hasEmptyTeam = sides => new Set(sides).size < 2; // nobody to fight

// The host is connected to everyone else, and the others only to the host. In a duel the fight starts as soon as the
// friend is connected. Any other invite has a waiting room instead, and the host starts the fight for everyone in it.
export class Connection {
  // on: { open(), room(list, busy, me, mode, boss, level), start(info), message(message, player), left(player),
  //       gone(), fail(text) }
  // info: { n, me, rtt, names, weapons, map, seed, id, mode, sides, boss, level, run }.
  //   me: the player's number in the fight, 0 for the host and 1 to 3 for the others.
  //   mode: 'ffa' or 'team'. sides: everyone's side in a team fight.
  //   boss: which one it is, by his number in bosses.js. level: the difficulty in one of the levels.
  //   run: which map of a Run it is and what everybody brings along, see runCard in run.js.
  constructor(on) {
    this.on = on;
    this.peer = null;
    this.links = [];
    this.live = false;
    // These two count up, because messages can overtake each other.
    this.fightCount = 0;
    this.roomCount = 0;
    this.players = [];
  }

  // describeSelf: () => ({ name, weapon, map, seed, side, mode, boss, level, run }).
  // run: for the host of a Run, a function from the numbers that everybody who starts now had in the fight before,
  // or -1, to that. The host's seed decides what the boss does.
  hello(describeSelf) {
    this.describeSelf = describeSelf;
  }
  get kind() {
    return inviteKindOf(this.code);
  }
  get hasRoom() {
    return !!this.kind;
  }

  host(code) {
    this.me = 0;
    this.code = code;
    const peer = (this.peer = new window.Peer(PEER_PREFIX + code, readLocalBroker()));
    peer.on('open', () => {
      this.isOpened = true;
      this.on.open();
    });
    peer.on('connection', channel => this.adopt(channel));
    this.watch(peer);
  }

  join(code) {
    this.me = 1;
    this.code = code;
    const peer = (this.peer = new window.Peer(readLocalBroker()));
    peer.on('open', () => {
      if (!this.links.length) this.adopt(peer.connect(PEER_PREFIX + code, { reliable: false, serialization: 'json' }));
    });
    this.watch(peer);
    this.joinTimer = setTimeout(() => {
      if (!this.live && !this.isInRoom) this.stop('blocked');
    }, 20000);
  }

  watch(peer) {
    peer.on('error', error => {
      if (peer !== this.peer) return;
      if (error.type === 'peer-unavailable') this.stop('gone');
      else if (error.type === 'browser-incompatible') this.stop('old');
      else if (error.type === 'webrtc') {
        if (!this.live && !this.isInRoom && this.me === 1) this.stop('blocked');
      } else if (!this.live && !this.isInRoom && !this.isOpened) this.stop('service');
    });
    // The introduction service drops idle hosts now and then. Keep the invite open.
    peer.on('disconnected', () => {
      if (peer !== this.peer || peer.destroyed || this.me !== 0) return;
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => {
        if (peer === this.peer && !peer.destroyed && peer.disconnected) peer.reconnect();
      }, 2000);
    });
  }

  // One connection. them: what the other side said about itself. ready: measured and in the waiting room.
  // player: the number in the fight that is on, or 0 for none.
  adopt(channel) {
    if (this.links.length >= (this.me === 1 || !this.hasRoom ? 1 : MAX_PLAYERS - 1)) {
      channel.on('open', () => {
        channel.send({ t: 'no', why: 'full' });
        setTimeout(() => channel.close(), 500);
      });
      return;
    }
    const link = { channel, them: null, pings: [], rtt: 0, ready: false, player: 0 };
    this.links.push(link);
    const isOurs = () => this.links.includes(link);
    link.timer = setTimeout(() => {
      if (isOurs() && !link.ready && this.me === 0) this.drop(link);
    }, 20000);
    channel.on('open', () => {
      if (!isOurs()) return;
      channel.send({ t: 'hi', v: VERSION, ...this.createCard() });
    });
    channel.on('data', message => {
      if (!isOurs() || !message || typeof message !== 'object') return;
      if (message.t === 'hi') {
        if (message.v !== VERSION) {
          channel.send({ t: 'no', why: 'version' });
          return setTimeout(() => {
            if (this.me === 1 || !this.hasRoom) this.stop('version');
            else if (isOurs()) this.drop(link);
          }, 300);
        }
        link.them = readCard(message);
        if (this.me === 0) channel.send({ t: 'ping', c: performance.now() });
      } else if (message.t === 'no') {
        if (this.me === 1 || !this.hasRoom) this.stop(FAILURE_TEXTS[message.why] ? message.why : 'gone');
        else this.drop(link);
      } else if (message.t === 'ping') channel.send({ t: 'pong', c: message.c });
      else if (message.t === 'bye') this.drop(link, true);
      else if (this.me === 0) {
        if (message.t === 'pong' && !link.ready) {
          link.pings.push(performance.now() - message.c);
          if (link.pings.length < 8) return channel.send({ t: 'ping', c: performance.now() });
          if (!link.them) return;
          link.rtt = link.pings.sort((one, other) => one - other)[4];
          link.ready = true;
          clearTimeout(link.timer);
          if (this.hasRoom) this.announceRoom();
          else this.start();
        } else if (message.t === 'me' && link.them) {
          link.them = readCard(message);
          if (this.hasRoom) this.announceRoom();
        } else if (link.player) this.on.message(message, link.player);
      } else if (message.t === 'room' && Array.isArray(message.list) && message.k > this.roomCount) {
        this.roomCount = message.k;
        clearTimeout(this.joinTimer);
        this.isInRoom = true;
        this.players = message.list.slice(0, MAX_PLAYERS).map(readCard);
        this.on.room(this.players, !!message.busy, message.you | 0, readMode(message), validBossId(message.boss), readLevel(message));
      } else if (message.t === 'go' && link.them && Array.isArray(message.names) && Array.isArray(message.weapons)) {
        const count = message.names.length;
        const me = message.me | 0;
        if (
          count < 2 ||
          count > MAX_PLAYERS ||
          me < 1 ||
          me >= count ||
          message.weapons.length !== count ||
          !(message.id > this.fightCount)
        )
          return;
        const mode = readMode(message);
        const sides = mode === 'team' && Array.isArray(message.sides) ? message.sides.map(side => side & 1) : [];
        if (mode === 'team' && (sides.length !== count || hasEmptyTeam(sides))) return;
        this.fightCount = message.id;
        clearTimeout(this.joinTimer);
        this.isInRoom = this.live = true;
        this.on.start({
          n: count,
          me,
          rtt: Math.min(2000, Math.max(0, +message.rtt || 0)),
          names: message.names.map(shortenName),
          weapons: message.weapons.map(readWeapon),
          map: readMap(message),
          seed: message.seed | 0,
          id: message.id | 0,
          mode,
          sides,
          boss: validBossId(message.boss),
          level: readLevel(message),
          ...(this.kind === 'run' && { run: runCard(message.run, count) }),
        });
      } else if (this.live) this.on.message(message, 0);
    });
    channel.on('close', () => {
      if (isOurs()) this.drop(link);
    });
    channel.on('error', () => {
      if (isOurs() && !this.live && !this.isInRoom && this.me === 1) this.stop('blocked');
    });
  }

  createCard() {
    const { name, weapon, map, side } = this.describeSelf();
    return { name, weapon, map, side };
  }

  // Everyone in the waiting room, the host first. Those in a fight that is on count as in the room too.
  announceRoom() {
    const readyLinks = this.links.filter(link => link.ready);
    const roomCount = ++this.roomCount;
    const { mode, boss, level } = this.describeSelf();
    this.players = [this.createCard(), ...readyLinks.map(link => link.them)].map(readCard);
    const sides = splitIntoTeams(this.players);
    this.players.forEach((card, i) => {
      card.side = sides[i];
    });
    this.waiting = readyLinks.filter(link => !link.player).map(link => link.them.name);
    readyLinks.forEach((link, i) =>
      this.sendTo(link, {
        t: 'room',
        k: roomCount,
        list: this.players,
        you: i + 1,
        busy: this.live,
        mode,
        boss,
        level,
      }),
    );
    this.on.room(this.players, this.live, 0, readMode({ mode }), validBossId(boss), readLevel({ level }));
  }

  // This player has another name or weapon now.
  changed() {
    if (!this.hasRoom) return;
    if (this.me === 0) this.announceRoom();
    else if (this.isInRoom) this.sendTo(this.links[0], { t: 'me', ...this.createCard() });
  }

  // The host starts a fight with everyone who is ready, also with those who were in the last one.
  start() {
    const readyLinks = this.links.filter(link => link.ready);
    const host = this.describeSelf();
    if (this.me !== 0 || !readyLinks.length) return;
    const cards = [this.createCard(), ...readyLinks.map(link => link.them)];
    const mode = readMode(host);
    const sides = mode === 'team' ? splitIntoTeams(cards.map(readCard)) : [];
    if (this.kind === 'pvp' && mode === 'team' && hasEmptyTeam(sides)) return;
    this.live = true;
    const id = ++this.fightCount;
    const info = {
      n: cards.length,
      names: cards.map(card => card.name || ''),
      weapons: cards.map(card => card.weapon),
      map: host.map,
      seed: host.seed,
      id,
      mode,
      sides,
      boss: validBossId(host.boss),
      level: readLevel(host),
      ...(this.kind === 'run' && {
        run: runCard(host.run([0, ...readyLinks.map(link => link.player || -1)]), cards.length),
      }),
    };
    readyLinks.forEach((link, i) => {
      link.player = i + 1;
    });
    for (const link of readyLinks) this.sendTo(link, { t: 'go', ...info, me: link.player, rtt: link.rtt });
    this.on.start({ ...info, me: 0, rtt: Math.max(...readyLinks.map(link => link.rtt)) });
    if (this.hasRoom) this.announceRoom();
  }

  // The fight goes on without the network, for a host whose friends have all left. The waiting room stays open.
  alone() {
    this.live = false;
    for (const link of this.links) link.player = 0;
    if (this.me === 0 && this.hasRoom && this.peer) this.announceRoom();
  }

  sendTo(link, message) {
    if (link?.channel.open)
      try {
        link.channel.send(message);
      } catch {}
  }

  send(message, player = 0) {
    if (this.live) this.sendTo(this.findLink(player), message);
  }

  // A guest only has the line to the host.
  findLink(player) {
    return this.me ? this.links[0] : this.links.find(link => link.player === player);
  }

  // Someone has gone. A host keeps the invite open, so the same link works again.
  drop(link) {
    if (!this.links.includes(link)) return;
    this.links = this.links.filter(other => other !== link);
    clearTimeout(link.timer);
    try {
      link.channel.close();
    } catch {}
    if (this.me === 1) {
      const wasLive = this.live;
      const wasInRoom = this.isInRoom;
      this.end();
      if (wasLive) this.on.gone();
      else if (wasInRoom) this.on.fail('The host has closed the waiting room.');
      else this.on.fail(FAILURE_TEXTS.gone);
      return;
    }
    const player = link.player;
    if (!this.hasRoom) this.live = false;
    if (player) this.on.left(player);
    if (this.hasRoom) this.announceRoom();
  }

  dropPlayer(player) {
    const link = this.findLink(player);
    if (link) {
      this.sendTo(link, { t: 'bye' });
      this.drop(link);
    }
  }

  stop(why) {
    this.end();
    this.on.fail(FAILURE_TEXTS[why]);
  }

  bye() {
    for (const link of this.links) this.sendTo(link, { t: 'bye' });
  }

  end() {
    clearTimeout(this.joinTimer);
    clearTimeout(this.reconnectTimer);
    this.bye();
    const peer = this.peer;
    for (const link of this.links) clearTimeout(link.timer);
    this.peer = null;
    this.links = [];
    this.players = [];
    this.live = this.isOpened = this.isInRoom = false;
    if (peer) setTimeout(() => peer.destroy(), 200);
  }
}

// What another browser sends is never used as it comes: each of these gives something the game can work with.
const shortenName = name => String(name || '').slice(0, 16);
const readCard = message => ({
  name: shortenName(message?.name),
  weapon: readWeapon(message?.weapon),
  map: readMap(message || {}),
  side: message?.side === 0 || message?.side === 1 ? message.side : -1,
});

const readMode = message => (message.mode === 'team' ? 'team' : 'ffa');
const readLevel = message => (['easy', 'normal', 'hard'].includes(message.level) ? message.level : 'normal');
