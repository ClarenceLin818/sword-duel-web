// Connects two browsers directly (WebRTC). PeerJS's free public service only introduces them to each other;
// after that the duel runs between the two browsers, or through PeerJS's relay when a network blocks direct links.
import { FLOORS, WEAPON_IDS } from '../rules/sim.js';
import { bossOf } from '../engines/bosses.js';
import { runCard } from '../rules/run.js';
import { LEVELS } from '../definitions/catalog.js';
import { VERSION } from '../definitions/version.js';
export { VERSION };
const weaponOf=w => WEAPON_IDS[w]?+w:0;
const mapOf=m => FLOORS[m.map]?+m.map:0;
const LETTERS='abcdefghjkmnpqrstuvwxyz23456789', PREFIX='qbd-';
// An invite to fight the boss together starts with boss-, one to a free-for-all or team fight with pvp-, one to a level with its id (catalog.js), like isle-, and one to a Run through several of them with run-, so that whoever opens it knows what they are joining.
export const newCode = kind => (kind?kind+'-':'')+[...crypto.getRandomValues(new Uint8Array(8))].map(x => LETTERS[x%LETTERS.length]).join('');
const KINDS=['boss','pvp','run',...LEVELS.map(l => l.id)].join('|'), KIND=new RegExp(`^(${KINDS})-`), CODE=new RegExp(`^#((?:(?:${KINDS})-)?[a-z2-9]{8})$`);
export const kindOf = code => (KIND.exec(code)||[])[1]||'';
export const codeIn = hash => (CODE.exec(hash)||[])[1];
// For testing on one computer: ?broker=9000 uses a PeerServer on that port. Ignored anywhere but localhost.
const local = () => { const p=new URLSearchParams(location.search).get('broker'); return p&&['localhost','127.0.0.1'].includes(location.hostname) ? { host:'localhost', port:+p, path:'/', secure:false, config:{ iceServers:[] } } : {}; };
const WHY = { gone:'That invite isn’t open any more. Ask your friend for a new link.', full:'That invite already has as many players as fit.', version:'Your friend has a different version of the game. Both of you should reload the page.',
  service:'Can’t reach the free service that connects players. Check your internet, or try again in a few minutes.', blocked:'Your two networks wouldn’t connect. Try a phone hotspot, or another Wi-Fi.', old:'This browser can’t play online. Try the latest Chrome, Edge, Firefox or Safari.' };

export const ROOM = 4; // the most players in the boss fight, in a fight between friends and in the levels, the host included
// Who is on which side of a team fight: those who chose stay there, the others fill up the smaller side in the order they joined.
export const split = cards => { const n=[0,1].map(s => cards.filter(c => c.side===s).length); return cards.map(c => { if (c.side===0||c.side===1) return c.side; const s=n[1]<n[0]?1:0; n[s]++; return s; }); };
export const uneven = sides => new Set(sides).size<2; // nobody to fight

// The host is connected to everyone else, and the others only to the host. In a duel the fight starts as soon as the friend is
// connected. Any other invite has a waiting room instead, and the host starts the fight for everyone in it.
export class Net {
  // on: { open(), room(list, busy, me, mode, boss, level), start(info), message(m, player), left(player), gone(), fail(text) }
  // info: { n, me, rtt, names, weapons, map, seed, id, mode, sides, boss, level, run }. run is which map of a Run it is and what everybody brings along, see runCard in run.js. level is the difficulty in one of the levels. mode is 'ffa' or 'team', and sides holds everyone's side in a team fight, and boss is which one it is, by his number in bosses.js. The player's number in the fight is 0 for the host and 1 to 3 for the others.
  constructor(on) { this.on=on; this.peer=null; this.links=[]; this.live=false; this.fights=0; this.told=0; this.list=[]; } // fights and told count up, because messages can overtake each other
  hello(h) { this.mine=h; } // () => ({ name, weapon, map, seed, side, mode, boss, level, run }). run: for the host of a Run, a function from the numbers that everybody who starts now had in the fight before, or -1, to that. The host's seed decides what the boss does
  get kind() { return kindOf(this.code); }
  get party() { return !!this.kind; }
  host(code) {
    this.me=0; this.code=code; const p=this.peer=new window.Peer(PREFIX+code,local());
    p.on('open',() => { this.opened=true; this.on.open(); }); p.on('connection',c => this.adopt(c)); this.watch(p);
  }
  join(code) {
    this.me=1; this.code=code; const p=this.peer=new window.Peer(local());
    p.on('open',() => { if (!this.links.length) this.adopt(p.connect(PREFIX+code,{ reliable:false, serialization:'json' })); }); this.watch(p);
    this.timer=setTimeout(() => { if (!this.live&&!this.inside) this.stop('blocked'); },20000);
  }
  watch(p) {
    p.on('error',e => { if (p!==this.peer) return; if (e.type==='peer-unavailable') this.stop('gone'); else if (e.type==='browser-incompatible') this.stop('old');
      else if (e.type==='webrtc') { if (!this.live&&!this.inside&&this.me===1) this.stop('blocked'); } else if (!this.live&&!this.inside&&!this.opened) this.stop('service'); });
    // The introduction service drops idle hosts now and then. Keep the invite open.
    p.on('disconnected',() => { if (p!==this.peer||p.destroyed||this.me!==0) return; clearTimeout(this.again); this.again=setTimeout(() => { if (p===this.peer&&!p.destroyed&&p.disconnected) p.reconnect(); },2000); });
  }
  // One connection. them: what the other side said about itself. ready: measured and in the waiting room. player: the number in the fight that is on, or 0 for none.
  adopt(c) {
    if (this.links.length>=(this.me===1||!this.party?1:ROOM-1)) { c.on('open',() => { c.send({ t:'no', why:'full' }); setTimeout(() => c.close(),500); }); return; }
    const l={ c, them:null, pings:[], rtt:0, ready:false, player:0 }; this.links.push(l); const mine=() => this.links.includes(l);
    l.timer=setTimeout(() => { if (mine()&&!l.ready&&this.me===0) this.drop(l); },20000);
    c.on('open',() => { if (!mine()) return; c.send({ t:'hi', v:VERSION, ...this.card() }); });
    c.on('data',m => { if (!mine()||!m||typeof m!=='object') return;
      if (m.t==='hi') { if (m.v!==VERSION) { c.send({ t:'no', why:'version' }); return setTimeout(() => { if (this.me===1||!this.party) this.stop('version'); else if (mine()) this.drop(l); },300); }
        l.them=card(m); if (this.me===0) c.send({ t:'ping', c:performance.now() }); }
      else if (m.t==='no') { if (this.me===1||!this.party) this.stop(WHY[m.why]?m.why:'gone'); else this.drop(l); }
      else if (m.t==='ping') c.send({ t:'pong', c:m.c });
      else if (m.t==='bye') this.drop(l,true);
      else if (this.me===0) {
        if (m.t==='pong'&&!l.ready) { l.pings.push(performance.now()-m.c); if (l.pings.length<8) return c.send({ t:'ping', c:performance.now() });
          if (!l.them) return; l.rtt=l.pings.sort((a,b) => a-b)[4]; l.ready=true; clearTimeout(l.timer); if (this.party) this.tell(); else this.start(); }
        else if (m.t==='me'&&l.them) { l.them=card(m); if (this.party) this.tell(); }
        else if (l.player) this.on.message(m,l.player); }
      else if (m.t==='room'&&Array.isArray(m.list)&&m.k>this.told) { this.told=m.k; clearTimeout(this.timer); this.inside=true; this.list=m.list.slice(0,ROOM).map(card); this.on.room(this.list,!!m.busy,m.you|0,modeOf(m),bossOf(m.boss),levelOf(m)); }
      else if (m.t==='go'&&l.them&&Array.isArray(m.names)&&Array.isArray(m.weapons)) { const n=m.names.length, me=m.me|0; if (n<2||n>ROOM||me<1||me>=n||m.weapons.length!==n||!(m.id>this.fights)) return; const mode=modeOf(m), sides=mode==='team'&&Array.isArray(m.sides)?m.sides.map(s => s&1):[]; if (mode==='team'&&(sides.length!==n||uneven(sides))) return; this.fights=m.id; clearTimeout(this.timer); this.inside=this.live=true;
        this.on.start({ n, me, rtt:Math.min(2000,Math.max(0,+m.rtt||0)), names:m.names.map(tidy), weapons:m.weapons.map(weaponOf), map:mapOf(m), seed:m.seed|0, id:m.id|0, mode, sides, boss:bossOf(m.boss), level:levelOf(m), ...(this.kind==='run'&&{ run:runCard(m.run,n) }) }); }
      else if (this.live) this.on.message(m,0); });
    c.on('close',() => { if (mine()) this.drop(l); }); c.on('error',() => { if (mine()&&!this.live&&!this.inside&&this.me===1) this.stop('blocked'); });
  }
  card() { const { name, weapon, map, side }=this.mine(); return { name, weapon, map, side }; }
  // Everyone in the waiting room, the host first. Those in a fight that is on count as in the room too.
  tell() { const L=this.links.filter(l => l.ready), k=++this.told, { mode, boss, level }=this.mine(); this.list=[this.card(),...L.map(l => l.them)].map(card); const sides=split(this.list); this.list.forEach((c,i) => { c.side=sides[i]; }); this.waiting=L.filter(l => !l.player).map(l => l.them.name); L.forEach((l,i) => this.to(l,{ t:'room', k, list:this.list, you:i+1, busy:this.live, mode, boss, level })); this.on.room(this.list,this.live,0,modeOf({ mode }),bossOf(boss),levelOf({ level })); }
  // This player has another name or weapon now.
  changed() { if (!this.party) return; if (this.me===0) this.tell(); else if (this.inside) this.to(this.links[0],{ t:'me', ...this.card() }); }
  // The host starts a fight with everyone who is ready, also with those who were in the last one.
  start() {
    const L=this.links.filter(l => l.ready), h=this.mine(); if (this.me!==0||!L.length) return; const all=[this.card(),...L.map(l => l.them)], mode=modeOf(h), sides=mode==='team'?split(all.map(card)):[]; if (this.kind==='pvp'&&mode==='team'&&uneven(sides)) return; this.live=true; const id=++this.fights;
    const info={ n:all.length, names:all.map(x => x.name||''), weapons:all.map(x => x.weapon), map:h.map, seed:h.seed, id, mode, sides, boss:bossOf(h.boss), level:levelOf(h), ...(this.kind==='run'&&{ run:runCard(h.run([0,...L.map(l => l.player||-1)]),all.length) }) }; L.forEach((l,i) => { l.player=i+1; });
    for (const l of L) this.to(l,{ t:'go', ...info, me:l.player, rtt:l.rtt });
    this.on.start({ ...info, me:0, rtt:Math.max(...L.map(l => l.rtt)) }); if (this.party) this.tell(); }
  // The fight goes on without the network, for a host whose friends have all left. The waiting room stays open.
  alone() { this.live=false; for (const l of this.links) l.player=0; if (this.me===0&&this.party&&this.peer) this.tell(); }
  to(l, m) { if (l?.c.open) try { l.c.send(m); } catch {} }
  send(m, player=0) { if (this.live) this.to(this.me?this.links[0]:this.links.find(l => l.player===player),m); }
  // Someone has gone. A host keeps the invite open, so the same link works again.
  drop(l) { if (!this.links.includes(l)) return; this.links=this.links.filter(x => x!==l); clearTimeout(l.timer); try { l.c.close(); } catch {}
    if (this.me===1) { const was=this.live, room=this.inside; this.end(); if (was) this.on.gone(); else if (room) this.on.fail('The host has closed the waiting room.'); else this.on.fail(WHY.gone); return; }
    const p=l.player; if (!this.party) this.live=false; if (p) this.on.left(p); if (this.party) this.tell(); }
  dropPlayer(p) { const l=this.me?this.links[0]:this.links.find(x => x.player===p); if (l) { this.to(l,{ t:'bye' }); this.drop(l); } }
  stop(why) { this.end(); this.on.fail(WHY[why]); }
  bye() { for (const l of this.links) this.to(l,{ t:'bye' }); }
  end() { clearTimeout(this.timer); clearTimeout(this.again); this.bye(); const p=this.peer; for (const l of this.links) clearTimeout(l.timer); this.peer=null; this.links=[]; this.list=[]; this.live=this.opened=this.inside=false; if (p) setTimeout(() => p.destroy(),200); }
}
const tidy=s => String(s||'').slice(0,16), card=m => ({ name:tidy(m?.name), weapon:weaponOf(m?.weapon), map:mapOf(m||{}), side:m?.side===0||m?.side===1?m.side:-1 }), modeOf=m => m.mode==='team'?'team':'ffa', levelOf=m => ['easy','normal','hard'].includes(m.level)?m.level:'normal';
