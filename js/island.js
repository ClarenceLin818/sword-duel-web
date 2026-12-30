// Scout Island: one player, or up to four friends, on the way from the beach to Big Toast, past Scouts, Depraved Scouts, the Scout Sergeant and the Scoutmaster. Asked for by Clarence, with a drawn map.
// Everyone keeps the rules they have in a duel or in the boss fight. For that each mob has a judge: the Sim that runs his practice fight, whose state holds only him and the player he is up against at that moment.
// What a duel doesn't know is here: hills and coasts instead of a round floor, several mobs at once, who notices the player, the healing pots, the shotgun and the cannon.
// The player, or the host, is fighter 0, mob k of MOBS (island-map.js) is fighter k+1, and the friends come after the mobs, see seat. A fight plays back exactly from the players' buttons and opts.seed.
// Most rules here are about one player: p, who is fighter me. as(i, fn) asks something as player i, and between two steps me is the one this screen belongs to (eye).
// Whatever a player has or does is a plain field of their fighter. sim.s holds everything that matters, so that it can be copied, sent and wound back (session.js).
import { mark } from './attack-types.js';
import { cure, touched } from './effects.js';
import { Sim, typeOf, RULES, STEP, WEAPON_IDS, ARMS, SPIN, MOBILE, JUMP, AIR, NEUTRAL, ATTACKS, fighter, soar, SPECIAL } from './sim.js';
import { Bot, PRESETS } from './bot.js';
import { BOSS, wakes } from './boss.js';
import { CAST, opens } from './registry.js';
// Whoever stands on Scout Island. The other levels bring their own.
import './scout.js'; import './depraved.js'; import './sergeant.js'; import './scoutmaster.js';
import * as LAND from './island-map.js';
import { over, rimmed } from './edges.js';
import { LANDING, slid } from './landing.js';
import { OBJECTS } from './island-objects.js';
import { THROW, flight as soars } from './moves.js';
import { worldPolys } from './geom.js';
import { ranked, TYPES, NUMBERS } from './numbers.js';
import { PORTAL, TELEPORT, packed } from './run.js';
import { LEVELS, STATS, outfit, buy, harder } from './levels.js';
import { GIFT, PLAIN, lays, picks } from './gift.js';
import { arenaNo } from './catalog.js';

export const ISLAND={
  // Asked for by Clarence: a mob notices the player only by seeing them himself, in a cone in front of him that is 10 metres long, and tells nobody. All who noticed may attack at once.
  sees:10, high:5, cone:55*Math.PI/180, // how far he sees, how much higher or lower the player may be, and how far to each side of where he faces
  // His eyes over the ground, for somebody of the player's size, and what he has to see of the player: one of these places, [to the side, up]. The land, the cave and every object can be in the way, also asked for by Clarence.
  eyes:1.6, seen:[[0,1.6],[-.25,1.1],[.25,1.1],[0,.45]],
  // Crouching and footsteps, both asked for by Clarence: whoever crouches is slower and makes no sound, and a mob hears any other footsteps close by, also behind him. But he takes a moment before he turns round, a short one, and jumps a little when he is startled: both asked for by Clarence too.
  // button: the number for the map that means the button. pace: how fast a crouching player walks, as a share of running. wait: how long a press is remembered. seen: as above, but of somebody who crouches.
  low:{ button:7, pace:.4, wait:.4, seen:[[0,1.15],[-.25,.8],[.25,.8],[0,.4]] },
  // Respawn in the menu, only in God mode, asked for by Clarence: the number for the map that means it. See respawn.
  spawn:{ button:8 },
  // near: from how far a mob hears footsteps, in metres. from: anything slower than this makes none, in metres a second. wait: seconds until he turns. turn: how fast he does, in radians a second. looks: how long he then looks that way before he forgets about it.
  ears:{ near:5, from:.6, wait:.4, turn:5, looks:1.5 },
  startle:.4, // seconds between seeing a player and going after them, asked for by Clarence. Whoever is on his guard already, or is hit, goes at once
  hop:{ high:.22, lasts:.3 }, // the little jump of a mob who sees or hears a player, or sees an ally who fell or is after one, in metres and seconds. Only to be seen: the rules don't know of it
  // A dead ally, asked for by Clarence: a mob who sees one, with the same eyes as he sees a player, goes to the body, looks at it and then searches the ground round it. He tells nobody, and each body alarms him once.
  // every: he looks out for bodies once in so many steps. fallen: for how many seconds somebody has to be down. lies: what he has to see of the body, as in seen. starts: seconds until he sets off. walk, seek: how fast he goes there, and while he searches.
  // near: how far from the body he stops, besides the width of his own. looks: how long he looks at it. places, from, to: how many places he then searches, and how far from the body they are. scans, turn: how long he looks round at each, and how far to either side.
  // stuck: after so many seconds without getting any nearer he looks for a way round, with one bend, and if there is none he makes do with where he is.
  alarm:{ every:6, fallen:.8, lies:[[0,.35],[-.4,.3],[.4,.3]], starts:.4, walk:2.6, seek:1.9, near:1, looks:2.2, places:3, from:3, to:8, scans:2, turn:1.1, stuck:1.5 },
  // An ally who is after a player, asked for by Clarence: a mob who sees him, again with the same eyes, is startled and looks at him, and walks after him slowly only once he is far away, to find out why. The player he still has to see himself, and only whoever is after a player startles others.
  // from: how far away the ally has to be before he sets off, asked for by Clarence. until: how near he comes then. pace: how fast he walks. When the ally is no longer after anybody, he searches where he last was, as at a body.
  // takes: seconds until it dawns on somebody who suspected nothing, from and to, drawn anew each time so that a group doesn't jump all at once. Asked for by Clarence.
  follow:{ from:8, until:7, pace:1.45, takes:[.6,1] },
  leash:25,                   // how far the player gets from a mob's place before he gives up
  // Whom a mob who fights with buttons goes for among several players, asked for by Clarence after play testers found the mobs too easy to steer: he weighs everyone he knows of and goes for whoever counts most. See weigh.
  // near: what being right beside him counts, falling to nothing at the end of his sight. hurt: what it counts to have taken all his health off him lately, and cools: what is left of that after each step, about a third after 8 seconds. parry: what a parry against him adds to it.
  // stays: what the one he is after already has ahead, and bores: over so many seconds after the hold that fades to nothing, so that nobody keeps him for ever by blocking while a friend stands by. open, reach: what it counts when somebody within reach drinks, is staggered or attacks somebody else with their back to him. crowd: what each other mob who is after the same player takes off. luck: the most that chance adds.
  // every: seconds between two looks while he is free; he also looks as soon as a string of attacks is over. first, hold: for how long he stays with whoever he noticed, and with whoever he turned to.
  // twice: a second blow within so many seconds turns him at once, as does a critical strike or breaking his posture. One blow alone doesn't any more, and none that he blocks or parries counts. sworn: for so long after that nobody else can turn him the same way, so that two players can't make him turn back and forth. feels: he knows of anybody this near whom nothing hides, also behind him.
  // A kind's taste changes this: far (he likes the furthest instead of the nearest), hurt, stays and luck (times as much), hold (seconds).
  threat:{ near:1, hurt:1.5, cools:.999, parry:.2, stays:.35, open:1.2, reach:3.5, crowd:.4, luck:.4, every:.5, first:1, hold:4, twice:2, sworn:2.5, bores:10, feels:5 },
  // Giving up, asked for by Clarence: he keeps his eyes on the player and backs away slowly towards his place, until something comes between them or they are far metres apart. pace: how fast, in metres a second.
  parts:{ far:30, pace:1.1 },
  lock:18, near:14,           // how far away someone can be locked on to, and an attack without the lock looks for someone to turn to
  step:1.7,                   // a blow doesn't reach someone who stands this much higher or lower
  // Healing pots, asked for by Clarence: three of them, each for half the player's health. at and total: when it works and when it is empty, in seconds. pace: how fast the player walks meanwhile. wait: how long a press is remembered.
  pot:{ count:3, heals:.5, at:.8, total:1.1, pace:.45, wait:.3 },
  // The shotgun, asked for by Clarence, after the prosthetic tools in Sekiro: it goes off from the left hand, also in the middle of a combo, and never runs out, but takes load seconds to be ready again. In God mode it is always ready.
  // It hits everyone in a cone in front of the player, far metres long and arc to each side, whether they block or not. damage is enough for the Scout Sergeant in one shot.
  // at: seconds from the button to the shot. free: when the player can do something else. total: when the arm is down again. pace: how fast the player walks until free. wait: how long a press is remembered. kick: metres a second backwards. throws: how far a mob is thrown.
  gun:{ damage:50, posture:40, far:7, arc:28/3*Math.PI/180, load:10, at:.16, free:.42, total:.70, pace:.35, wait:.3, turn:24, kick:2.6, throws:.8 },
  // The spin attack, asked for by Clarence in place of the shotgun in the chests: whoever has it can spin round three times with their weapon, see SPIN in sim.js. load: seconds until it is ready again, counted from the first time round. In God mode it is always ready.
  // wait: how long a press is remembered. button: the number for the map that means it.
  spin:{ load:10, wait:.3, button:9 },
  // The lever of a shortcut: how close the player has to stand to pull it, and how many seconds later one can go through the gates.
  lever:{ near:2.2, opens:.8 },
  throws:1.1,      // a thrower whom nobody can reach, because he stands higher or lower, throws again after this many seconds at the latest, see bind
  box:{ near:1.75, shows:.57, gives:.3, button:6 }, // how close the player has to stand to a chest, how many seconds after it opens its treasure has come up, how long that takes to reach whoever picks it up, and the number for the map that means the button for both
  // Jumping off a ledge, asked for by Clarence: whoever walks, dashes, rolls or jumps over an edge falls until there is ground under them. An attack, a blow or a push stops at the edge.
  // late: whoever presses jump this many seconds after walking off an edge still jumps. most: the fastest a dash or roll goes over one, metres a second. aside: how far whoever lands at the foot of a wall is moved to where they can stand, metres.
  // step: ground this much higher than the feet can still be jumped on to. slope: ground that climbs more than this in 0.45 metres holds nobody, as in steep: they slide down it, slides metres a second, over ground dips at drop. stuck: after so many seconds of that without finding a hold, or in the sea, they are put back where they jumped, waits seconds later.
  fall:{ late:.12, most:9, aside:4.5, step:.35, slope:.75, slides:5, drop:6, stuck:1.6, flat:.4, waits:.55 },
  // An enemy who can't get to a player on another level: he looks for a way round, and gives up if there is none. every: he checks once in so many steps. run: how fast he goes round. over: from how many metres of difference in height on.
  cut:{ every:12, run:4, over:.9 },
  board:2.75,                 // how near the cannon you climb in
  walk:1.45, home:3.2,        // metres a second on patrol, and on the way back
  // With friends. again: seconds until someone who fell is back on the beach. rows: where each player starts and lands, in metres to the side of the first. wary: how near someone comes to Big Toast before he stops waiting for the others.
  // revive, only in a Run: near: how close to a fallen friend's place a thrown weapon has to pass or land to bring them back, and high: how far above the ground at most, both besides the weapon's own size. health: the share of their full health they get up with. from: where in the clip of the landing they start to get up.
  revive:{ near:.85, high:.45, health:.3, from:1.30 },
  again:RULES.roundEnd, rows:[0,1.7,-1.7,3.4], wary:6, ease:3,
};
// A pause holds only the two it is about. So whatever is timed on the fight's clock moves along for whoever is held, as in brawl.js.
const MARKS=['queued','blockAt','lastBlockAt','guardUntil','calmAt','wantAt','coolAt','lockUntil','guardLock','riposteTill','quietAt'];
const STILL={ attack:false, block:false, dash:false, roll:false, jump:false, sprint:false, forward:0, side:0, loose:false, yaw:0 };
// The shot as an attack, so that a hit follows the same rules as a blow.
export const SHOTGUN=mark({ clip:'', speed:1, hit:0, end:0, chain:null, guard:0, total:0, next:null, damage:ISLAND.gun.damage, posture:ISLAND.gun.posture, reach:ISLAND.gun.far,
  near:0, travel:ISLAND.gun.far, parry:'parryL', heavy:true, root:[[0,0]] },'shotgun','shot');
const BASICS=ATTACKS.slice(0,3), holds=m => typeOf(m)==='hold'; // has he a player in his hands?
const wrap=a => Math.atan2(Math.sin(a),Math.cos(a)), far=(a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const copy=x => Array.isArray(x)?x.map(copy):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v]) => [k,copy(v)])):x;
// Everything a mob's head keeps from one step to the next, always in the same order. The rest of it is set anew every time.
const APART=['set','rnd','out','thought'], mind=B => Object.fromEntries(Object.keys(B).filter(k => !APART.includes(k)&&B[k]!==undefined).sort().map(k => [k,copy(B[k])]));

// Every object as a round space that holds it, and the planes of its sides: [x, y, z, distance], less than 0 inside.
export const sidesOf=list => list.map(([n,top,x,y,z,pitch,yaw,roll,a,b,c]) => ({ x, y, z, r:Math.hypot(a,b,c)/2*Math.max(1,top),
  planes:worldPolys({ shape:n?n<0?'cone':'cylinder':'box', sides:Math.abs(n), top, location:{ x, y:z, z:y }, rotation:{ pitch, yaw, roll }, size:{ x:a, y:b, z:c } }).map(f => { const [u,w,v]=f.normal, q=f.verts[0]; return [u,v,w,-(u*q[0]+v*q[2]+w*q[1])]; }) }));
// ---------- one way to a boss ----------
// Makes the rules for a level like Scout Island: { Sim, seat, playerAt, clear }. The orc level uses it too, see canyon.js.
// What a chest can hold, see BOXES. has: the player's field for having it. says: what the prompt says once the chest is open.
const TREASURES={ spin:{ has:'spin', says:'Learn the spin attack' }, gun:{ has:'gun', says:'Pick up the shotgun' }, pot:{ has:'more', says:'Pick up the healing pot' }, souls:{ has:'rich', says:'Pick up the Souls' } };
// land: where everything stands and how high the ground is, see island-map.js. objects: what hides a player, see island-objects.js. kinds: mobs who aren't in CAST (registry.js), or are different here. map: whose floor the boss's arena has. far: his arena begins past this x.
// boss: his numbers. keeps: what else stays with a player who falls, and what it is at first.
// What stands in the level comes with the land: its chests (CHEST and, if there is a second one, CHEST2), the lever and gates of a shortcut (LEVER, GATES), and the mobs (MOBS), see island-places.js.
// tier: how strong everybody in it is and what they are worth, see numbers.js.
export const trail=({ land, objects, kinds, map, tier=0, far:FAR, boss, keeps={} }) => {
const { MOBS, SPAWN, CANNON, BOSS:ARENA, SHOT, at, ground, rock, flight, bars, DEEP }=land, TOP=MOBS.length-1; // TOP: the boss
// Which fighter player k is, and which player fighter i is, or -1 for a mob.
const seat=k => k?TOP+1+k:0, playerAt=i => i?i>TOP+1?i-TOP-1:-1:0;
// What stays with a player who falls, and what it is at first.
const HEATS=['heat0','heat1','heat2','heat3'], KINDS={ ...CAST, ...kinds }, PAIR=boss.pair, kindOf=k => KINDS[MOBS[k].kind], RANKS=[1,2,3,4].map(n => MOBS.map(m => ranked(m.kind,tier,n))); // RANKS: by how many players are in the game
// The chests, the small one second. id: what the prompt calls it. holds: what is in it, has: the player's field for having that. take: the player's field for seconds since they picked it up, or -1. lid: the state's field for seconds since it was opened, or -1.
const BOXES=[['chest',land.CHEST,'take','chest'],['small',land.CHEST2,'take2','small']].filter(b => b[1]).map(([id,box,take,lid],n) => {
  const holds=box.holds||'spin', T=TREASURES[holds]; return { id, n, box, take, lid, holds, has:T.has, says:T.says }; });
// In a Run a player can come with what a chest holds. had, paid: a bit for each such chest, and for those that have been emptied. It holds Souls for them instead, as many as a Tank here is worth.
const twice=(p, b) => !!(p.had>>b.n&1), owns=(p, b) => twice(p,b)?!!(p.paid>>b.n&1):p[b.has], PURSE=TYPES.tank.souls[tier];
const FIRST={ had:0, paid:0, gun:false, spin:false, take:-1, falls:0, ...PLAIN, ...Object.fromEntries(BOXES.flatMap(b => [[b.has,false],[b.take,-1]])), ...keeps };
// A level can have floors above each other: then its land says how high the ground is for a fighter (stand) and which storey a place is on for someone who comes from another (storey), and fighters have a number up. See kingdom-map.js.
const stand=land.stand||((f,x=f.x,z=f.z) => ground(x,z)), storey=land.storey||(() => 0);
// The gates of the shortcut as something nobody can look through, while they are shut.
let barred; const gates=() => barred??=sidesOf(land.GATES.map(({ at:[x,z], dir:[u,w] }) => [0,1,x,ground(x,z)+land.GATE[2]/2,z,0,Math.atan2(w,u)*180/Math.PI,0,...land.GATE]));
let sides; const box=C => (([x,z],[X,Z]) => [0,1,x,ground(x,z,C.up||0)+C.size[2]/2,z,0,-Math.atan2(X-x,Z-z)*180/Math.PI,0,...C.size])(at(...C.at),at(...C.face));
// Is there nothing between these two places?
function clear(a, b, more=[]) { // more: what only sometimes stands there, as in sides
  const d=b.map((v,i) => v-a[i]), l=Math.hypot(...d);
  sides??=sidesOf([...objects,...BOXES.map(b => box(b.box))]); for (const o of more.length?[...sides,...more]:sides) {
    const u=Math.min(1,Math.max(0,((o.x-a[0])*d[0]+(o.y-a[1])*d[1]+(o.z-a[2])*d[2])/(l*l||1))); if (Math.hypot(a[0]+d[0]*u-o.x,a[1]+d[1]*u-o.y,a[2]+d[2]*u-o.z)>o.r) continue;
    let from=0, to=1;
    for (const [x,y,z,w] of o.planes) { const s=x*a[0]+y*a[1]+z*a[2]+w, v=x*d[0]+y*d[1]+z*d[2]; if (v<-1e-9) from=Math.max(from,-s/v); else if (v>1e-9) to=Math.min(to,-s/v); else if (s>0) to=-1; if (from>=to) break; }
    if (from<to) return false; }
  for (let t=.4;t<l-.2;t+=.4) { const u=t/l, x=a[0]+d[0]*u, y=a[1]+d[1]*u, z=a[2]+d[2]*u; if (ground(x,z)>y||rock(x,y,z)) return false; }
  return true; }
// Is anything of b's body open to a, from this height over the ground?
const feet=f => f.aloft?f.base+soar(f):stand(f); // how high somebody's feet are, also in a jump
const reaches=(a, up, b, more, parts=b.low?ISLAND.low.seen:ISLAND.seen) => {
  const d=far(a,b), y=feet(b), from=[a.x,stand(a)+up,a.z], ux=d>.01?(b.z-a.z)/d:1, uz=d>.01?-(b.x-a.x)/d:0;
  return parts.some(([side,h]) => clear(from,[b.x+ux*side,y+h,b.z+uz*side],more)); };

class Trail extends Sim {
  get land() { return land; }
  seat(k) { return seat(k); }
  playerAt(i) { return playerAt(i); }
  get through() { return !!land.LEVER&&this.s.lever>=ISLAND.lever.opens; } // is the shortcut open?
  get shut() { return !land.GATES||this.through?[]:gates(); } // what only sometimes stands in the way, for clear
  get shows() { return null; } // what only this level draws, see scene in view.js
  fills(p) { return ISLAND.pot.count+(p?.more?1:0); } // how many healing pots a player has when they are all full
  // opts.seed: any whole number. opts.level: easy, normal or hard, for everyone who fights with buttons. opts.players: how many, up to 4. opts.eye: the fighter whose screen this is.
  // opts.god: God mode, as in a boss fight (boss.js), for a player on their own. Nobody can hurt, stop or push them, and whatever they hit is beaten at once, asked for by Clarence, even if it blocks. They can still be grabbed, but it costs them nothing, and the way over to the boss is never closed. It can change at any time. helped: it was on at some moment since the beach.
  // opts.run: this map is part of a Run (run.js), and next is the name of the map after it, or ''. single: it is the only map, played for itself, by the same rules. packs: what each player brings along, by the player's number.
  constructor(opts={}) { super({ seed:1, level:'normal', players:1, eye:0, ...opts, practice:true, island:true }); }
  // The judges and the mobs' heads (B) are kept beside the state, so they follow it when it is replaced by an earlier one or by the host's.
  get s() { return this.state; }
  set s(v) { this.state=v; if (v&&this.J&&v.f.length>TOP+1) this.link(); }
  get god() { return !!this.opts.god&&!this.many; }
  begin(weapons) {
    this.helped=false;
    const all=this.seats; this.J=null; this.me=0; super.begin([weapons[0]||0],map); const s=this.s; s.phase='fight'; s.again=this.none();
    Object.assign(s,{ falls:0, portal:-1, through:0, ...Object.fromEntries(BOXES.map(b => [b.lid,-1])), minds:{}, heard:{} }); if (land.LEVER) s.lever=-1; // falls: how often anybody fell. chest, small: seconds since that chest was opened, or -1. lever: seconds since somebody pulled it, or -1. minds: what the mobs who are after someone have in mind. heard: what they haven't answered yet
    for (const id of WEAPON_IDS) ARMS[id].M.shotgun=SHOTGUN;
    this.J=[]; this.B=[]; this.bound=-1; this.close=[]; this.arrive(0,weapons[0]||0); MOBS.forEach((_,k) => this.settle(k));
    all.forEach((i,k) => { if (i) this.arrive(i,weapons[k]||0); }); if (this.many) this.resize(); this.be(this.opts.eye); }
  link() {
    const s=this.s;
    this.J.forEach((J,k) => {
      J.s.f=[s.f[this.me]||s.f[0],s.f[k+1]]; J.s.now=s.now; J.s.phase=s.phase; J.s.freeze=0; J.events.length=0; for (const e of s.heard[k]||[]) J.events.push({ ...e });
      const B=this.B[k]; if (B&&s.minds[k]) { for (const n of Object.keys(B)) if (!APART.includes(n)) B[n]=undefined; Object.assign(B,copy(s.minds[k])); } });
    this.be(this.opts.eye); this.close=this.nearby(); }
  // Notes down what the mobs have in mind. Always new objects, because earlier copies of the state still hold the last ones.
  jot() { const s=this.s; s.minds={}; s.heard={}; this.J.forEach((J,k) => { if (J.events.length) s.heard[k]=J.events.map(e => ({ ...e })); if (this.B[k]&&this.after(k+1)) s.minds[k]=mind(this.B[k]); }); }

  // ---------- the players ----------
  get many() { return this.opts.players>1; }
  get seats() { return Array.from({ length:this.opts.players||1 },(_,k) => seat(k)); }
  get crew() { return this.seats.filter(i => !this.s.f[i].gone); } // who is still in the game, standing or not
  get p() { return this.s.f[this.me]; }
  be(i) { this.me=i; const p=this.s.f[i]; for (const J of this.J) J.s.f[0]=p; }
  as(i, fn) { const was=this.me; if (i===was) return fn(); this.be(i); try { return fn(); } finally { this.be(was); } }
  get fixed() { return true; }
  get goal() { return 1; }
  get left() { return this.s.f.slice(1,TOP+1).filter(f => f.state!=='dead').length; } // mobs still standing, without Big Toast
  get atTop() { return this.p.top; } // on Big Toast's island
  name(i) { return playerAt(i)<0?kindOf(i-1).name:i===this.opts.eye?'You':'Friend'; }
  judge(i) { return this.J[i-1]; }
  get giant() { return this.p.shot>=0||this.atTop?TOP+1:TOP; } // the one of the two giants whom the player could be fighting

  // ---------- putting everyone in place ----------
  // Player i on the beach, with all the pots full.
  // top: on Big Toast's island. shot: seconds since climbing into the cannon, or -1, and bx, bz: from where. pots: how many are full. sip: seconds since one was put to the mouth, or -1.
  // fresh: they have landed from the cannon and not done anything since. Until then the boss leaves them alone.
  // gun: the shotgun is theirs. take: seconds since they picked it up, or -1. trig: seconds since the trigger was pulled, or -1. ready: when it is loaded again. falls: how often this player fell. dealt: damage to Big Toast since he last chose whom to go for.
  // spin: the spin attack is theirs. spins: its button is down. spinItch: when it was pressed. spinReady: when it is ready again. spun: this one has been round far enough to count.
  // used: the button for chests is down and has already done something, so it has to be let go first.
  // low: they crouch. stoops, darts: the buttons for crouching and sprinting are down. duck: how long a press to crouch is still remembered.
  arrive(i, w) {
    const s=this.s, k=playerAt(i), old=s.f[i]?.souls===undefined?this.brings(k):s.f[i], [x,z]=at(...SPAWN.at), p=fighter(0,WEAPON_IDS[w%WEAPON_IDS.length],s.map), kept={ ...FIRST };
    for (const n in FIRST) if (old[n]!==undefined) kept[n]=old[n];
    Object.assign(p,{ x, z:z+ISLAND.rows[k], face:Math.PI/2, pause:0, foe:old.foe||1, mark:old.mark||1, prey:-1, hitBy:-1, struck:0, gone:false, dealt:0, top:false, fresh:false, shot:-1, bx:0, bz:0,
      pots:this.fills(kept), sip:-1, thirst:-9, asks:false, healed:false, trig:-1, itch:-9, pulls:false, fired:false, ready:s.now, spinItch:-9, spins:false, spun:true, spinReady:s.now, turned:0, point:0, low:false, stoops:false, darts:false, used:false, duck:0, ...kept });
      outfit(p,old); p.lx=p.x; p.lz=p.z; s.f[i]=p; if (i===this.me) this.be(i); }
  // What player k has when the map begins.
  brings(k) { const q=this.opts.packs?.[k]; return q?{ ...q, had:BOXES.reduce((a,b) => q[b.has]?a|1<<b.n:a,0) }:{}; }
  get packs() { return this.seats.map(i => packed(this.s.f[i])); } // what they take along to the next one
  // Mob k fresh in his place, with a judge of his own.
  // hunts: which player he is after. hitBy and prey: who hit him last, and whom he parried last. struck: whom this swing has hit, a bit for each player. luck: what his chances are drawn from.
  // ear: seconds since he heard footsteps, or -1. hx, hz: where from. gaze: how long he has been looking there.
  // mood: 'home' in his place, 'after' a player, 'alert' because of a dead ally, see inquire, or 'back' on his way home. known: the bodies he has seen, a bit for each mob. Those from before the player's last fall alarm nobody.
  // task: what he is doing while alert. clock: for how long. bx, bz: the body. gx, gz: where he is going. best, idle: how near he has come to that, and seconds since he last came nearer. round: he goes by way of wx, wz, and bends: how often he has done so. left: how many places he still wants to search. ahead: which way he looks round. lead: the ally he follows, or 0. heed: whom he has already seen be after a player, a bit for each mob, until that one calms down.
  // shock: seconds since he saw a player and was startled, or -1. spied: which player.
  // eyed: the ally whom he has seen be after a player, before he has grasped it, or 0. dawns: when he will.
  // eyesOn: the player on whom he keeps his eyes while he backs away, or -1.
  // heat0 to heat3: how much of his health each player has taken off him lately, see ISLAND.threat. rap0 to rap3: when each last struck him. veers: the player he turns to as soon as his swing is over, or -1. bides: until when he stays with the one he is after. sworn: until when blows can't turn him again. onset: since when he has been after this one. peeks: when he weighs them next.
  // How many players are in the game, standing or not, and what mob k is like against so many on a map of this tier.
  get company() { return Math.max(1,this.seats.filter(i => !this.s.f[i]?.gone).length); }
  rank(k) { return RANKS[this.company-1][k]; }
  // His full health, and his full posture if that grows with the players too, as a boss's and a mini-boss's does.
  might(k) { const N=NUMBERS[MOBS[k].kind]; return [Math.round((N.health??N.size[0][0])*this.rank(k).health),N.brims?.[this.company-1]]; }
  settle(k) {
    const M=MOBS[k], K=kindOf(k), s=this.s, seed=(this.opts.seed|0)+k*101+s.falls*7919|0, luck=s.f[k+1]?.luck??seed; let J=this.J[k]; const fresh=!J;
    if (fresh) { J=this.J[k]=new K.Sim({ seed }); this.bind(J,k); }
    J.opts.seed=seed; J.asleep=true; Object.getPrototypeOf(J).begin.call(J,[0,0],s.map); J.asleep=false; const m=J.s.f[1], [x,z]=at(...M.at); m.health=m.most=this.might(k)[0]; const to=at(...(M.face||M.patrol[1]));
    Object.assign(m,{ x, z, lx:x, lz:z, face:Math.atan2(to[0]-x,to[1]-z), pause:0, mood:'home', home:[x,z], leg:1, rest:0, hunts:0, hitBy:0, prey:0, struck:0, luck, eyes:0,
      ear:-1, hx:x, hz:z, gaze:0, known:MOBS.reduce((a,_,n) => n!==k&&s.f[n+1]?.state==='dead'?a|1<<n:a,0), task:0, clock:0, bx:x, bz:z, gx:x, gz:z, best:1e6, idle:0, bends:0, wx:x,
      wz:z, round:false, left:0, ahead:0, lead:0, heed:0, shock:-1, spied:0, cut:false, bar:-1, eyed:0, dawns:0, eyesOn:-1, heat0:0, heat1:0, heat2:0, heat3:0, rap0:-9, rap1:-9,
      rap2:-9, rap3:-9, veers:-1, bides:0, peeks:0, sworn:0, onset:0 });
    m.eyes=m.face; if (m.giant) Object.assign(m,{ took0:-1, took1:-1, took2:-1, took3:-1 }); J.s.phase='fight'; J.s.f=[this.p,m]; J.events.length=0; s.f[k+1]=m;
    if (fresh&&K.bot) this.B[k]=new Bot(K.bot({ mode:'full', attackChoice:'any', hold:false, ...(PRESETS[this.opts.level]||PRESETS.normal) }),() => this.chance(k)); if (this.many) this.resize(); }
  chance(k) { const m=this.s.f[k+1], n=m.luck=m.luck+0x6D2B79F5|0; let t=Math.imul(n^n>>>15,1|n); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }
  // When somebody leaves, every enemy goes down to what he has against those who are left, and keeps the share of it.
  resize() {
    MOBS.forEach((_,k) => {
      const m=this.s.f[k+1]; if (!m) return; const [most,brim=m.brim]=this.might(k); if (m.most===most&&m.brim===brim) return;
      if (m.state!=='dead') m.health=Math.ceil(m.health/m.most*most); if (m.brim) m.posture*=brim/m.brim; m.most=most; m.brim=brim; }); }
  // Makes a mob's own Sim ask here about everything that is different on the island.
  bind(J, k) {
    const isle=this, own=Object.getPrototypeOf(J), me=f => f===isle.p, up=(n,...a) => own[n].apply(J,a), took=() => 'took'+playerAt(isle.me);
    Object.assign(J,{
      path:(a,x,z) => isle.path(a,x,z), guide:(f,x,z) => isle.goes(f,x,z), // for a rider, see mounted.js
      lifts:(f,i,idle) => { up('lifts',f,i,idle); if (me(f)) { [f.sx,f.sz]=isle.footing(f,f.x,f.z); Object.assign(f,{ aloft:true, off:false, base:stand(f) }); } },
      downs:f => me(f)&&f.aloft?isle.downs(f):up('downs',f), hangs:f => me(f)&&f.aloft&&isle.hangs(f),
      keep:(f,inside) => isle.keep(f,inside), liesAt:(f,x,z) => stand(f,x,z), number:() => k+1, open:(x,z,f) => f?isle.passes(x,z,f)?1:-1:isle.open(x,z,isle.s.f[k+1]), // f: whose weapon flies there. It goes by where its owner is, not by the mob they are up against, who may be on another floor
      emit:(kind,by,data) => { if (!J.asleep) isle.tell(k,kind,by,J.named?J.named(data):data); },
      away:(f,foe) => up('away',f,isle.s.f[f.hitBy]||foe),
      aims:(f,foe,yaw) => (!me(f)||far(f,foe)<ISLAND.near)&&up('aims',f,foe,yaw),
      executes:f => up('executes',f)&&(!!f.mob||!!f.giant||f.mark===k+1),
      // The one somebody parried last gets his block back, not the one he is locked on to.
      prey:f => isle.s.f[f.prey],
      full:f => me(f)?isle.full(f):up('full',f), weak:f => me(f)?f.health<isle.most(f)*RULES.hurtBelow/100:up('weak',f), blow:(f,move) => {
        const m=up('blow',f,move), god=isle.god, R=isle.rank(k); if (!me(f)) return god?{ ...m, damage:0, posture:0 }:R.damage>1?{ ...m, damage:Math.round(m.damage*R.damage) }:m;
        const b=harder(f,R.dent&&BASICS.includes(move)?{ ...m, posture:Math.min(m.posture,R.dent) }:m,move); return god?{ ...b, damage:2*J.s.f[1].most }:b; }, // what the player's levels change, and God mode on top: enough also with the shaft of a spear, which does half
      steady:f => me(f)&&isle.god&&!['stagger','dead'].includes(f.state)||up('steady',f),
      guarding:f => !isle.blasting&&!isle.felling&&up('guarding',f), // nobody blocks a shotgun, or any blow in God mode
      kneels:(f,foe,ang) => me(f)?isle.kneeler(ang)>=0:up('kneels',f,foe,ang),
      // A critical strike goes to whoever kneels in front of the player, and the sure hit after a parry to the one who was parried.
      strike:(f,aim,ang) => { const what=up('strike',f,aim,ang), s=isle.s; if (me(f)) isle.bound=what==='critical'?isle.kneeler(aim):what==='slash1'&&s.now<f.riposteTill&&isle.stands(f.prey)?f.prey:-1; return what; },
      start:(f,move) => { f.struck=0; if (!me(f)) return up('start',f,move); const to=isle.bound>0?isle.bound:k+1; isle.bound=-1; f.mark=to; const q=isle.judge(to); Object.getPrototypeOf(q).start.call(q,f,move); },
      // One swing can hit several, each once.
      lands:f => {
        const p=isle.p, m=J.s.f[1], mine=me(f), bit=mine?1<<k:1<<playerAt(isle.me); if (!mine&&(isle.rides(p)||p.state==='rise'||p.state==='held'&&(!holds(m)||p.hitBy!==k+1))) return false;
        if (f.giant) { if (!isle.many) return up('lands',f)&&isle.level(p,m); const n=took(), was=f.hitN; f.hitN=f[n]; try { return up('lands',f)&&isle.level(p,m); } finally { f[n]=f.hitN; f.hitN=was; } }
        if (f.stopped||f.struck&bit||f.move==='critical'&&f.mark!==k+1) return false; const was=f.landed; f.landed=false; try { return up('lands',f)&&isle.level(p,m); } finally { f.landed=was; } },
      resolve:(i,move) => {
        const p=isle.p, m=J.s.f[1], n=i&&m.giant&&isle.many?took():'', was=m.hitN; if (i&&ARMS[m.w].M[move]?.kind==='grab'&&m.move!==move) return ''; // he has only two hands
        const god=!!i&&isle.god, { slide, flash, health, posture }=p;
        const had=m.health, stood=m.state; if (n) m.hitN=m[n]; J.s.freeze=0; isle.felling=!i&&isle.god; let how; try { how=up('resolve',i,move); } finally { isle.felling=false; }
        const z=god&&how==='hit'?0:J.s.freeze; J.s.freeze=0;
        if (god) {
          p.slide=slide;
          if (how==='hit') {
            p.flash=flash; p.health=health; p.posture=posture; Object.assign(isle.events.findLast(e => e.kind==='hit'),{ damage:0, god:true }); } } // seen and heard, and nothing else; a grab still holds them
        if (n&&how!=='grab') m.hitN=was; if (z>0) {
          p.pause=Math.max(p.pause,z); if (!m.giant||isle.crew.length<2) m.pause=Math.max(m.pause,z); } // against several a giant isn't held up, or a blow by one would throw off another's parry
        if (i) { p.hitBy=k+1; m.struck|=1<<playerAt(isle.me); if (how==='parry') { p.prey=k+1; m.hitBy=isle.me; isle.stung(k,ISLAND.threat.parry); } if (how==='grab') m.hunts=isle.me; }
        else {
          p.struck|=1<<k; m.hitBy=isle.me; if (how==='parry') { p.hitBy=k+1; m.prey=isle.me; } if (k===TOP) p.dealt+=(isle.events.findLast(e => e.kind==='hit')?.damage)||0;
          if (isle.after(k+1)) isle.pressed(k,how,(had-m.health)/isle.most(m),stood); else { isle.wake(k); isle.pressed(k,how,(had-m.health)/isle.most(m),stood); }
          if (m.state==='dead') isle.beaten(k); }
        return how; },
      meets:(i,was,now) => i===0&&isle.close.some(n => isle.stands(n+1)&&isle.shares(isle.p,isle.s.f[n+1])&&Object.getPrototypeOf(isle.J[n]).meets.call(isle.J[n],0,was,now)),
      drops:(f,along) => { while (along>.3&&!isle.passes(f.flyX+Math.sin(f.flyA)*along,f.flyZ+Math.cos(f.flyA)*along,f)) along-=.2; up('drops',f,along); } });
    if (!KINDS[MOBS[k].kind].bot) Object.assign(J,{
      anew:f => { for (let n=0;n<4;n++) f['took'+n]=-1; up('anew',f); },
      rests:(f,extra) => { up('rests',f,extra); isle.pick(k); } });
    if (J.floor) J.floor=(x,z) => ground(x,z); if (J.stops) J.stops=(a,b) => !clear([a.x,a.y,a.z],[b.x,b.y,b.z],isle.shut);
    // Somebody whom his blows can't reach, because one of the two stands on a ledge, gets something thrown at them from any distance. kit.lobs: which strings do that, the first one he may do now; the last one is always ready.
    if (kindOf(k).throws) { const L=J.kit.lobs||['throw'], strings=J.kit.strings, waits=id => strings.find(o => o.id===id).wait;
      J.decide=(f, foe) => {
        const now=isle.s.now; if (isle.level(f,foe)) return up('decide',f,foe); f.leapAt=Math.min(f.leapAt,now+ISLAND.throws);
        if (now>=f.leapAt-1e-6&&Math.cos(J.toward(f,foe)-f.face)>.88) J.string(f,foe,L.find((id,n) => n===L.length-1||now>=f[waits(id)])); }; }
    Object.defineProperty(J,'team',{ get:() => J.asleep?[]:isle.crew.map(i => isle.s.f[i]).filter(p => p.top===(k===TOP)) }); }
  // Mob k has fallen. Everyone gets the same Souls for him, wherever they are.
  beaten(k) { const amount=this.rank(k).souls; for (const i of this.crew) this.as(i,() => { this.p.souls+=amount; this.say('souls',{ amount }); }); }
  // ---------- Souls and levels, see levels.js ----------
  // Levels can only be bought while nobody is after the player. That goes through the buttons like everything else: from 2 on, the number for the map is the stat to buy a point in.
  get costs() { return LEVELS.costs; }
  get calm() { return this.s.phase==='fight'&&this.p.shot<0&&this.p.state!=='dead'&&!this.chased; }
  shop(i) {
    const p=this.p, no=i.map>1?i.map:0, fresh=no&&no!==p.buys, stat=STATS[no-2]; p.buys=no;
    if (fresh&&stat&&this.calm&&buy(p,stat,this.costs)) {
      if (p.sip>=0&&!p.healed) { p.sip=-1; p.thirst=-9; this.say('spare'); } this.say('level',{ stat:stat.id }); } } // the level has filled the health, so a pot on its way to the mouth stays full

  // ---------- the land ----------
  // f: for whom, in a level where that makes a difference.
  open(x, z, f) { return land.open(x,z)?1:-1; }
  // Can a weapon that f has thrown fly over this place and lie there?
  passes(x, z, f) { return this.open(x,z,f)>0; }
  liesAt(f, x, z) { return stand(f,x,z); }
  airy(f, x, z) { return this.passes(x,z,f); }
  quarry(i) { const p=this.s.f[i]; return this.close.map(k => k+1).filter(j => this.stands(j)&&this.shares(p,this.s.f[j])&&!this.judge(j).immune(this.s.f[j])); }
  bulk(j) { const J=this.judge(j), m=this.s.f[j]; return { wide:J.wide(m), tall:J.tall(m) }; }
  get dry() { return false; } // there is no water round this level
  get arena() { return true; } // the boss's arena still holds whoever is in it
  shares(a, b) { return true; } // could these two get at each other? Not on different floors
  rides(p) { return p.shot>=0; } // something carries the player, and their buttons do nothing
  level(a, b) { return Math.abs(feet(a)-feet(b))<ISLAND.step; }
  // Can somebody be there? Also on the level strip in front of a ledge, see edges.js.
  bears(x, z, f) { return this.open(x,z,f)>0||x<FAR&&rimmed(land,(X,Z) => this.open(X,Z)>0,this.solid,x,z,+!!this.through); }
  get solid() { return (x,z,y) => this.bars(x,z,y); }
  // Nobody walks up or down something steeper than this.
  steep(x, z, a, f) { const u=Math.sin(a)*.45, v=Math.cos(a)*.45; return Math.abs((f?stand(f,x+u,z+v):ground(x+u,z+v))-(f?stand(f,x,z):ground(x,z)))>.75; }
  // Does a step to x, z take f over an edge, from ground as high as y? See edges.js.
  ledge(f, x, z, a, y) { return over(land,this.solid,x,z,a,y); }
  may(f, x, z) { return true; } // can somebody in the air get over this place?
  // ---------- jumping and falling ----------
  // Only players fall. While one is in the air (aloft), base is how high the ground was where they jumped, and soar in sim.js how far over or under that they are, so nothing adds up from step to step.
  // Can someone who comes down here stay?
  holds(x, z, top, f) { if (top) return true; if (x>FAR&&this.arena) return false; if (!this.bears(x,z,f)) return false; for (let k=0;k<8;k++) if (this.steep(x,z,k*Math.PI/4,f)) return false; return true; }
  // Does the clip of a jump or a jump attack wait, because it would be over before the feet are down?
  hangs(f) {
    if (f.sunk>=0||f.skid>0) return f.state==='jump'; const t=f.state==='jump'?f.t>=SPECIAL.dive.from&&f.t<JUMP.land?JUMP.land:0:f.move==='jumpAttack'&&f.dive>=0?f.due:0;
    return t>f.t&&soar(f,f.air+t-f.t)+f.base-stand(f)>.06; }
  // Where somebody who falls from x, z into the sea is put back: the last place where they stood well, which minds looks for a few times a second as they walk.
  footing(f, x, z) { return Math.hypot(f.sx-x,f.sz-z)<6&&Math.abs(ground(f.sx,f.sz)-ground(x,z))<2.5?[f.sx,f.sz]:[x,z]; }
  minds(p) { if (this.s.tick%10===0&&p.state==='free'&&p.air<0&&this.open(p.x,p.z,p)>0&&this.holds(p.x,p.z,false,p)) { p.sx=p.x; p.sz=p.z; } }
  // Does this player go over an edge now? Only by a way they chose themselves. onward: they hold a direction.
  dares(f, a) {
    if (playerAt(this.s.f.indexOf(f))<0) return false; if (f.state==='dash'||f.state==='roll') return true;
    return (f.state==='free'||f.state==='jump'&&f.air<0)&&f.onward&&f.vx*Math.sin(a)+f.vz*Math.cos(a)>.5; }
  // Over the edge: the second half of a jump, from its highest point on, with the speed they had. y: how high the ground was that they left.
  tumbles(f, a, y, d) {
    const moved=f.state==='dash'||f.state==='roll', v=moved?Math.min(ISLAND.fall.most,d/STEP):0, [vx,vz]=moved?[Math.sin(a)*v,Math.cos(a)*v]:[f.vx,f.vz], spot=this.footing(f,f.lx,f.lz); this.set(f,'jump',{ queued:-9 });
    Object.assign(f,{ t:SPECIAL.dive.from, air:JUMP.launch/JUMP.gravity, dive:-1, aloft:true, off:true, hard:false, sink:0, skid:0, vx, vz, leap:Math.hypot(vx,vz), sx:spot[0], sz:spot[1] }); f.base=y-soar(f); }
  // Are they down? On ground that holds nobody they slide on.
  downs(f) {
    const N=ISLAND.fall, g_=(x,z) => stand(f,x,z), y=g_(f.x,f.z), up=f.base+soar(f), dead=f.state==='dead', fell=f.base-y;
    if (f.off&&f.state==='jump'&&f.want==='jump'&&this.s.now-f.wantAt<RULES.buffer&&f.air-JUMP.launch/JUMP.gravity<=N.late) {
      Object.assign(f,{ off:false, want:'', air:0, t:JUMP.leave, base:up }); this.say('jump'); return false; }
    f.sink=fell; if (f.sunk<0&&f.skid>0) f.skid+=STEP; if (f.sunk>=0||soar(f)>soar(f,f.air-STEP)) return false;
    if (!dead&&up<DEEP&&y<DEEP) { f.sunk=0; this.say('sink',{ sea:!this.dry }); return false; } if (up>y) return false;
    if (dead||this.holds(f.x,f.z,f.top,f)) { f.hard=fell>AIR.hard&&f.state==='jump'; f.aloft=f.off=false; f.sink=0; f.skid=0; return true; }
    const e=.3, gx=(g_(f.x+e,f.z)-g_(f.x-e,f.z))/2/e, gz=(g_(f.x,f.z+e)-g_(f.x,f.z-e))/2/e, g=Math.hypot(gx,gz), level=g<.35, way=level&&this.aside(f.x,f.z,y,f); f.skid+=STEP*(level&&!way?N.stuck/N.flat:!f.skid);
    if (f.skid>N.stuck) { f.sunk=0; f.vx=f.vz=0; this.say('sink'); return false; }
    if (way) { f.vx=way[0]*N.slides; f.vz=way[1]*N.slides; } else if (!level) { f.vx=-gx/g*N.slides; f.vz=-gz/g*N.slides; } if (way||!level) { if (f.state!=='jump') { f.x+=f.vx*STEP; f.z+=f.vz*STEP; } }
    if (f.state==='attack') this.set(f,'jump',{ queued:-9 }); if (f.state==='jump') f.t=SPECIAL.dive.from; f.dive=-1; f.air=JUMP.launch/JUMP.gravity+N.drop/JUMP.fall; f.base+=y-f.base-soar(f); return false; }
  // The way from the foot of a wall, where nobody can stand, to the nearest place where one can.
  aside(x, z, y, f) {
    for (let r=.3;r<=ISLAND.fall.aside;r+=.3) for (let k=0;k<8;k++) {
      const u=Math.sin(k*Math.PI/4), w=Math.cos(k*Math.PI/4), X=x+u*r, Z=z+w*r;
      if (this.open(X,Z,f)>0&&!this.bars(x+u*r/2,z+w*r/2,y,f)&&Math.abs((f?stand(f,X,Z):ground(X,Z))-y)<.4&&this.holds(X,Z,false,f)) return [u,w]; } }
  // Whoever fell into the sea, or slid to where nobody can stand, is put back where they jumped, unhurt.
  fetchBack(p) {
    if (p.aloft&&(p.air<0||p.state==='held'||p.state==='shot')) { p.aloft=false; p.air=p.dive=-1; p.sink=0; } if (!(p.sunk>=0)) return; if (!p.aloft||p.state==='dead') { p.sunk=-1; return; }
    p.vx=p.vz=0; p.sunk+=STEP; if (p.sunk<ISLAND.fall.waits) return;
    Object.assign(p,{ x:p.sx, z:p.sz, lx:p.sx, lz:p.sz, aloft:false, off:false, air:-1, dive:-1, sink:0, skid:0, sunk:-1, hard:false, sprint:false, slide:0, carry:0 });
    this.set(p,'free',{ queued:-9, want:'', clip:'' }); this.say('back'); }
  // In the air only what is higher than the feet stops a player: rock, trees, fences, shut gates. They slide along it.
  glides(f) {
    const dx=f.x-f.lx, dz=f.z-f.lz, d=Math.hypot(dx,dz), y=f.base+soar(f); if (d<1e-9) return; const a=Math.atan2(dx,dz), can=(x,z) => stand(f,x,z)<=y+ISLAND.fall.step&&!this.bars(x,z,y,f)&&this.may(f,x,z);
    if (can(f.x,f.z)) return; for (const e of [.5,-.5,1,-1,1.5,-1.5]) { const x=f.lx+Math.sin(a+e)*d*.9, z=f.lz+Math.cos(a+e)*d*.9; if (can(x,z)) { f.x=x; f.z=z; return; } } f.x=f.lx; f.z=f.lz; }
  bars(x, z, y, f) { return bars(x,z,y); }
  // Whoever has moved to where nobody can stand slides along the edge instead, or stays where he was.
  keep(f, inside=0) {
    if (f.lx===undefined) return; const dx=f.x-f.lx, dz=f.z-f.lz, d=Math.hypot(dx,dz);
    if (f.lx>FAR&&this.arena&&!(f.aloft&&!f.top)) { const [cx,cz]=at(...ARENA.at), x=f.x-cx, z=f.z-cz, r=Math.hypot(x,z), most=12-Math.max(0,inside); if (r>most) { f.x=cx+x*most/r; f.z=cz+z*most/r; } }
    else if (f.aloft) this.glides(f);
    else if (d>1e-9) { const a=Math.atan2(dx,dz), y=stand(f,f.lx,f.lz), can=(x,z,b) => Math.abs(stand(f,x,z)-y)<.4&&!this.steep(x,z,b,f)&&this.bears(x,z,f);
      if (!can(f.x,f.z,a)&&this.dares(f,a)&&this.ledge(f,f.x,f.z,a,y)) { if (f.state==='jump'&&f.t<JUMP.leave) { f.x=f.lx; f.z=f.lz; f.t=JUMP.leave-1e-6; } else this.tumbles(f,a,y,d); } // whoever has just pressed jump takes off right at the edge
      else if (!can(f.x,f.z,a)) { let to; for (const e of [.5,-.5,1,-1,1.5,-1.5]) { const x=f.lx+Math.sin(a+e)*d*.9, z=f.lz+Math.cos(a+e)*d*.9; if (can(x,z,a+e)) { to=[x,z]; break; } } [f.x,f.z]=to||[f.lx,f.lz]; } }
    f.lx=f.x; f.lz=f.z; }

  // ---------- what the view and the screen ask ----------
  facing(i) { return playerAt(i)<0?this.s.f[i].hunts:this.s.f[i].foe; }
  side(i) { return playerAt(i)<0?1:0; }
  owner(i) { return playerAt(i); }
  look(i) { return playerAt(i)<0?this.s.f[i].giant?7:this.judge(i).look(1):playerAt(i); }
  still(i) { return this.s.f[i].pause>0; }
  full(f) { return f.brim||RULES.posture; }
  most(f) { return f.most||RULES.health; } // full health
  dist(i=this.me) { return playerAt(i)<0?this.judge(i).dist():this.as(i,() => this.judge(this.p.foe).dist()); }
  none() { return this.seats.map(() => false); }
  agreed(again) { return again.every((x,k) => x||this.s.f[seat(k)].gone); }
  kneels(f, foe, ang) { const i=this.s.f.indexOf(foe), J=this.J[i-1]; return this.stands(i)&&(foe.state==='stagger'||this.level(f,foe))&&this.finisher(i)<0&&Object.getPrototypeOf(J).kneels.call(J,f,foe,ang); }
  aims(f, foe, yaw) { return this.J[this.s.f.indexOf(foe)-1].aims(f,foe,yaw); }
  finisher(i) { return this.crew.find(j => this.immune(this.s.f[j])&&this.s.f[j].mark===i)??-1; } // who is landing a critical strike on mob i, or -1
  stands(i) { return i>0&&i<=TOP+1&&this.s.f[i]?.state!=='dead'; }
  // Whose name and health stand on the screen like a boss's, or 0: the boss's in his arena, and a mini-boss's while he is after somebody near this player.
  get lord() { if (this.atTop) return this.giant; const p=this.p; return this.mobs.find(i => i!==TOP+1&&this.chief(i)&&this.after(i)&&far(this.s.f[i],p)<ISLAND.leash+10)||0; }
  last(i) { return i===TOP+1; } // is i the level's boss?
  chief(i) { return this.last(i)||!!KINDS[MOBS[i-1]?.kind]?.mini; } // is i he, or a mini-boss?
  after(i) { return this.stands(i)&&this.s.f[i].mood==='after'; }
  alarmed(i) { return this.stands(i)&&this.s.f[i].mood==='alert'; } // by a dead ally, or by one who is after a player
  ready(i) { return this.after(i)||this.alarmed(i)||this.stands(i)&&this.s.f[i].eyesOn>=0; } // Only then does a mob hold his weapon ready, however near the player is. Asked for by Clarence
  get hop() { return ISLAND.hop; }
  startled(i) {
    const m=this.s.f[i]; return !this.stands(i)||m.state!=='free'||this.after(i)?-1:m.shock>=0?m.shock:m.ear>=0?m.ear:m.mood==='alert'&&m.task===1?m.clock:-1; } // seconds since something startled mob i, or -1
  get mobs() { return MOBS.map((_,k) => k+1); }
  get chased() { return this.mobs.some(i => this.after(i)&&this.s.f[i].hunts===this.me); }
  // Whom the player can be locked on to: everyone near enough, whether he has noticed anybody or not. Asked for by Clarence. Being locked on to tells him nothing.
  targets() { const p=this.p; return this.mobs.filter(i => this.stands(i)&&this.shares(p,this.s.f[i])&&(i===TOP+1?p.top:far(p,this.s.f[i])<ISLAND.lock)); }
  // Can the player see mob i? Whoever is after somebody can be locked on to through a hill, the others can't.
  inView(i) { const p=this.p, m=this.s.f[i], y=stand(p)+ISLAND.eyes, b=stand(m); return ISLAND.seen.some(([,up]) => clear([p.x,y,p.z],[m.x,b+up,m.z],this.shut)); }
  // Once everybody is beaten, it stays the boss. It has to be somebody.
  closest(list) { const p=this.p; let best=TOP+1, d=1e9; for (const i of list) { const e=far(p,this.s.f[i]); if (e<d) { d=e; best=i; } } return best; }
  victim(f, ang) { return this.kneeler(ang); }
  kneeler(ang) { const s=this.s, p=this.p; return [p.foe,...this.close.map(k => k+1)].find(i => this.stands(i)&&this.kneels(p,s.f[i],ang))??-1; }

  // ---------- events ----------
  // Something between the player and mob k: by is 0 for the player and 1 for him, as in a duel. Here everyone has their own number, and vs is the other one.
  tell(k, kind, by, data) {
    const me=this.me, e={ kind, by, tick:this.s.tick, ...data }, his=n => this.s.f[n+1].hunts===me; if (by||his(k)||!this.after(k+1)) this.J[k].events.push(e); this.events.push({ ...e, by:by?k+1:me, vs:by?me:k+1 });
    // Everyone in front of the player who is after him sees what he does.
    const p=this.p;
    if (!by&&['swing','charge','jump','roll','dash'].includes(kind)) for (const n of this.close) if (n!==k&&this.after(n+1)&&his(n)) {
      const m=this.s.f[n+1]; if (far(p,m)<4.5&&Math.cos(this.toward(p,m)-p.face)>.3) this.J[n].events.push({ ...e }); } }

  // ---------- who is after whom ----------
  // Does this mob see this player? A hit wakes him too, wherever it comes from.
  spots(m, p=this.p) { return this.views(m,p); }
  // Does he see p, or a body, of which he has to see one of these parts?
  views(m, p, parts) {
    const d=far(p,m); if (d>ISLAND.sees||Math.abs(wrap(this.toward(m,p)-m.face))>ISLAND.cone) return false;
    const a=stand(m), b=feet(p); if (Math.abs(a-b)>=ISLAND.high) return false;
    return reaches(m,ISLAND.eyes*(kindOf(this.s.f.indexOf(m)-1).tall||1),p,this.shut,parts); }
  // Can a mob be after this player at all now? Not while they fly, or get up after the landing.
  fair(i) { const p=this.s.f[i]; return p.state!=='dead'&&p.state!=='rise'&&!this.rides(p)&&!p.gone; }
  wake(k, i=this.me) {
    const s=this.s, m=s.f[k+1], B=this.B[k];
    if (m.mood==='after'||m.state==='dead') return; m.mood='after'; m.bar=-1; m.cut=false; m.ear=m.shock=-1; m.task=0; m.lead=m.eyed=0; m.eyesOn=-1; this.sets(m); m.hunts=i;
    m.veers=-1; m.onset=s.now; m.bides=s.now+ISLAND.threat.first; m.peeks=0; if (m.giant) m.run=0; this.events.push({ kind:'notice', by:k+1, vs:i, tick:s.tick });
    if (B) { B.reset(); B.next=null; B.readyAt=s.now+.2+.6*B.rnd(); } else { m.wait=this.J[k].spec.first; m.leapAt=s.now+3; m.spinAt=s.now; wakes(this.J[k].kit,m,s.now); } }
  // He goes for another player from now on, and forgets what the last one was doing.
  turnTo(k, i) {
    const m=this.s.f[k+1], B=this.B[k], J=this.J[k]; if (m.hunts===i) return; m.hunts=i; m.veers=-1; m.onset=this.s.now;
    m.bides=this.s.now+(kindOf(k).taste?.hold??ISLAND.threat.hold); if (m.giant) m.run=0; if (B) { B.seen=B.plan=B.landing=B.last=null; B.staggerAt=null; }
    J.events=J.events.filter(e => e.by); }
  // Whom a giant goes for next, chosen before every string as in the boss fight.
  pick(k) {
    const m=this.s.f[k+1], P=PAIR, F=this.s.f, up=this.crew.filter(i => this.fair(i)&&F[i].state!=='held'&&F[i].top===(k===TOP)&&(k===TOP||this.within(m,F[i])&&(i===m.hunts||this.spots(m,F[i]))));
    let to=up.includes(m.hunts)?m.hunts:up[0];
    // Against anyone but the boss, hurt is what each has taken off him lately, and a kind with a taste for it likes the furthest player instead of the nearest.
    const hurt=i => k===TOP?F[i].dealt:m['heat'+playerAt(i)], away=kindOf(k).taste?.far?-1:1;
    if (up.length>1) {
      const w=up.map(i => {
        const rest=up.filter(o => o!==i);
        return (rest.every(o => away*far(F[i],m)<away*far(F[o],m))?P.near:1)*(rest.every(o => hurt(i)>hurt(o))?P.hurt:1)*(i!==m.hunts||m.run<2?1:m.run<P.most?P.again:0); });
      let r=this.chance(k)*w.reduce((a,x) => a+x,0); to=up.find((_,n) => (r-=w[n])<0)??up.at(-1); }
    if (to===undefined) return; const run=to===m.hunts?m.run+1:1; this.turnTo(k,to); m.run=run; if (k===TOP) for (const i of this.seats) F[i].dealt=0; }
  within(m, p) { return Math.hypot(p.x-m.home[0],p.z-m.home[1])<=ISLAND.leash; } // is this player still near enough to his place?
  // ---------- whom a mob goes for among several players, see ISLAND.threat ----------
  // A blow of the player's on mob k, or a parry against him: it counts against them for a while.
  stung(k, share) { if (!this.many) return; const m=this.s.f[k+1], n='heat'+playerAt(this.me); m[n]=Math.min(1,m[n]+share); }
  // The player's blow has met mob k: how, with which share of his health lost, and in which state he was. One blow no longer turns him to them, but the second in a short time does, and so does a critical strike or breaking his posture. He finishes his swing first.
  pressed(k, how, share, stood) {
    if (!this.many) return; const s=this.s, m=s.f[k+1], T=ISLAND.threat, n='rap'+playerAt(this.me), again=s.now-m[n]<=T.twice; if (how!=='hit') return; m[n]=s.now; this.stung(k,Math.max(0,share));
    if (!kindOf(k).bot||m.hunts===this.me||m.state==='dead'||m.mood!=='after'||s.now<m.sworn) return; if (again||this.p.move==='critical'||m.state==='stagger'&&stood!=='stagger') m.veers=this.me; }
  // Does he know of player i at all? Whoever he is after, sees, has been hurt by lately, or has right beside him with nothing between them.
  knows(m, i) { const p=this.s.f[i]; return i===m.hunts||m['heat'+playerAt(i)]>.02||this.views(m,p)||far(p,m)<ISLAND.threat.feels&&this.follows(m,i); }
  // What player i counts for mob k: more the nearer they are, the more they hurt him lately and the more open they are to him, less the more others are after them already, and a little by chance.
  weigh(k, i, taste) {
    const T=ISLAND.threat, F=this.s.f, m=F[k+1], p=F[i], d=far(p,m), share=Math.min(1,d/ISLAND.sees);
    const open=d<T.reach&&(p.sip>=0||p.state==='stagger'||p.state==='attack'&&p.mark!==k+1&&Math.cos(this.toward(p,m)-p.face)<0), others=this.mobs.filter(j => j!==k+1&&this.after(j)&&F[j].hunts===i).length;
    return T.near*(taste.far?share:1-share)+T.hurt*(taste.hurt??1)*m['heat'+playerAt(i)]+(i===m.hunts?T.stays*(taste.stays??1)*Math.max(0,Math.min(1,1-(this.s.now-m.onset-(taste.hold??T.hold))/T.bores)):0)+(open?T.open:0)-T.crowd*others+T.luck*(taste.luck??1)*this.chance(k); }
  // One step of making up his mind, for a mob who is after somebody and fights with buttons.
  weighs(k, up) {
    const s=this.s, F=s.f, m=F[k+1], T=ISLAND.threat, can=i => F[i].state!=='held'&&i!==m.bar&&this.within(m,F[i])&&this.shares(m,F[i])&&Math.abs(feet(F[i])-feet(m))<=ISLAND.cut.over;
    if (holds(m)||this.finisher(k+1)>=0) return;
    if (m.veers>=0) { const i=m.veers; if (!up.includes(i)||!can(i)) m.veers=-1; else if (m.state==='attack') return; else { this.turnTo(k,i); m.sworn=s.now+T.sworn; return; } }
    if (m.state!=='free') { m.peeks=0; return; } if (s.now<m.bides||s.now<m.peeks) return; m.peeks=s.now+T.every;
    const list=up.filter(i => i===m.hunts||can(i)&&this.knows(m,i)); if (list.length<2) return; const taste=kindOf(k).taste||{}; let best=m.hunts, most=-1e9;
    for (const i of list) { const v=this.weigh(k,i,taste); if (v>most) { most=v; best=i; } } this.turnTo(k,best); }
  watch() {
    const s=this.s, on=s.phase==='fight', up=on?this.crew.filter(i => this.fair(i)):[];
    MOBS.forEach((_,k) => { const m=s.f[k+1]; if (m.state==='dead') return; if (this.many) for (const n of HEATS) if (m[n]) m[n]=m[n]<.001?0:m[n]*ISLAND.threat.cools; if (k===TOP) return this.guard(m,up);
      if (m.mood==='after') { if (up.includes(m.hunts)&&this.within(m,s.f[m.hunts])) { if (this.many&&kindOf(k).bot) this.weighs(k,up); return; } if (holds(m)) return;
        const to=this.many?this.sights(m,up):-1; if (to<0) { m.mood='back'; this.sets(m); m.eyesOn=this.follows(m,m.hunts)?m.hunts:-1; } else if (m.state==='free') this.turnTo(k,to); return; }
      if (m.eyesOn>=0&&(!up.includes(m.eyesOn)||(s.tick+k)%ISLAND.alarm.every===0&&!this.follows(m,m.eyesOn))) m.eyesOn=-1;
      if (m.shock>=0) { if (!(m.pause>0)) m.shock+=STEP; if (m.shock<ISLAND.startle-1e-6) return; m.shock=-1; if (up.includes(m.spied)&&this.within(m,s.f[m.spied])) return this.wake(k,m.spied); }
      const to=this.sights(m,up);
        if (to>=0) { if (m.mood==='alert'||m.eyesOn>=0||m.ear>=0||m.state!=='free') return this.wake(k,to); m.shock=0; m.spied=to; this.events.push({ kind:'spot', by:k+1, vs:to, tick:s.tick }); return; }
        this.listen(k,m.eyesOn<0?up:up.filter(i => i!==m.eyesOn)); if (on&&(s.tick+k)%ISLAND.alarm.every===0) this.notices(k); }); }
  // Can he still see this player, whom he has been after? Only the clear line counts, because he turns to them.
  follows(m, i) { const p=this.s.f[i]; return this.fair(i)&&far(p,m)<=ISLAND.parts.far&&reaches(m,ISLAND.eyes*(kindOf(this.s.f.indexOf(m)-1).tall||1),p,this.shut); }
  // Does this player make a sound? Every step does, unless they crouch, and so do a dash, a roll and coming down from a jump.
  loud(p) { return !p.low&&p.air<0&&p.shot<0&&!p.gone&&(p.state==='dash'||p.state==='roll'||p.state==='jump'&&p.t>=JUMP.land||p.state==='free'&&Math.hypot(p.vx,p.vz)>ISLAND.ears.from); }
  // Footsteps near a mob who isn't after anybody. Nothing blocks the sound. It only makes him turn round, see stroll: he still has to see the player himself.
  listen(k, up) {
    const F=this.s.f, m=F[k+1]; let best=ISLAND.ears.near, who=-1; for (const i of up) { const d=far(F[i],m); if (d<=best&&this.loud(F[i])&&this.level(F[i],m)) { best=d; who=i; } } if (who<0) return;
    if (m.ear<0) { m.ear=0; this.events.push({ kind:'heard', by:k+1, vs:who, tick:this.s.tick }); } m.hx=F[who].x; m.hz=F[who].z; m.gaze=0; }
  // ---------- dead allies ----------
  // Mob k looks out for allies: first for one who is after a player, then for a body. While he follows somebody nothing else matters to him.
  notices(k) { const m=this.s.f[k+1]; for (const i of this.mobs) if (m.heed&1<<i-1&&!this.after(i)) m.heed&=~(1<<i-1); if (m.state!=='free'||m.lead) return; if (!this.joins(k)) this.discover(k); }
  // Does he see an ally who is after a player? The nearest one makes him follow, once for each time that one gets angry.
  joins(k) {
    const F=this.s.f, m=F[k+1], now=this.s.now, [a,b]=ISLAND.follow.takes; if (m.eyed&&(!this.after(m.eyed)||!this.within(m,F[m.eyed]))) m.eyed=0; if (m.eyed&&now<m.dawns-1e-6) return false;
    let lead=m.eyed;
    if (!lead) for (const i of this.mobs) if (i!==k+1&&i!==TOP+1&&this.after(i)&&!(m.heed&1<<i-1)&&(!lead||far(F[i],m)<far(F[lead],m))&&this.within(m,F[i])&&this.views(m,F[i])) lead=i;
    if (!lead) return false;
    if (!m.eyed&&m.mood!=='alert') { m.eyed=lead; m.dawns=now+a+(b-a)*this.chance(k); return false; } m.eyed=0;
    m.heed|=1<<lead-1; Object.assign(m,{ mood:'alert', lead, bx:F[lead].x, bz:F[lead].z, left:ISLAND.alarm.places }); this.turnsTo(m,1);
    this.events.push({ kind:'alarm', by:k+1, vs:lead, tick:this.s.tick }); return true; }
  // He looks at the ally from where he stands, and walks after him when he gets too far away. b is where he was last. If he fell, that is where to look, see discover.
  trails(m) {
    const f=this.s.f[m.lead], N=ISLAND.follow, look=Math.atan2(f.x-m.x,f.z-m.z);
    if (!this.after(m.lead)||!this.within(m,f)) { m.lead=0; if (f.state==='dead') this.turnsTo(m,2); else this.seeks(m); return [null,0,m.face]; } m.bx=f.x; m.bz=f.z;
    if (far(f,m)<(Math.hypot(m.vx,m.vz)>.3?N.until:N.from)) { this.sets(m); return [null,0,look]; }
    const to=this.goes(m,f.x,f.z); return to?[to,N.pace,look]:[null,0,look]; }
  // Does mob k see a body he doesn't know yet? The nearest one alarms him.
  discover(k) {
    const N=ISLAND.alarm, F=this.s.f, m=F[k+1]; if (m.state!=='free') return; let best=-1;
    MOBS.forEach((_,n) => { const b=F[n+1]; if (n===k||n===TOP||m.known&1<<n||b.state!=='dead'||b.t<N.fallen||best>=0&&far(b,m)>=far(F[best+1],m)) return; if (this.within(m,b)&&this.views(m,b,N.lies)) best=n; });
    if (best<0) return;
    const b=F[best+1]; m.known|=1<<best; Object.assign(m,{ mood:'alert', bx:b.x, bz:b.z, left:N.places }); this.turnsTo(m,1); this.events.push({ kind:'alarm', by:k+1, vs:best+1, tick:this.s.tick }); }
  // His next task: 1 he stops and stares at the body, 2 he goes to it, 3 he looks at it closely, 4 he goes to a place near it, 5 he looks round there, 6 he goes back past the body, because there is no straight way home, 7 he follows an ally.
  turnsTo(m, task, x=m.bx, z=m.bz) { m.task=task; m.clock=0; m.eyesOn=-1; m.gx=x; m.gz=z; m.ahead=m.face; this.sets(m); }
  sets(m) { m.best=1e6; m.idle=0; m.bends=0; m.round=false; } // he sets out for somewhere else
  // Can he walk straight from here to there?
  // y: how high it has to be there, if that matters.
  path(a, x, z, want) {
    const q={ up:a.up||0 }, n=Math.ceil(Math.hypot(x-a.x,z-a.z)/.2), way=Math.atan2(x-a.x,z-a.z); let y=stand(q,a.x,a.z); if (a.tied) q.tied=true;
    for (let i=1;i<=n;i++) { const u=a.x+(x-a.x)*i/n, v=a.z+(z-a.z)*i/n, h=stand(q,u,v); if (Math.abs(h-y)>=.4||this.open(u,v,q)<=0||this.steep(u,v,way,q)) return false; y=h; q.up=storey(u,v,q.up); }
    return want===undefined||Math.abs(y-want)<1; }
  // Where a mob who wants to get to x, z walks now: straight there, or first to a bend if he got stuck. null: he can't get any nearer.
  goes(m, x, z) {
    let d=m.round?Math.hypot(m.wx-m.x,m.wz-m.z):0; if (m.round&&d<.3) { m.round=false; m.best=1e6; m.idle=0; } if (!m.round) d=Math.hypot(x-m.x,z-m.z);
    if (d<m.best-.1) { m.best=d; m.idle=0; } else m.idle+=STEP;
    if (m.idle>ISLAND.alarm.stuck) {
      m.best=1e6; m.idle=0; m.round=false; const by=[];
      if (m.bends++<2) for (let i=0;i<24;i++) { // as far as he can walk each way, up to six metres, with a bend after every half metre
        const s=Math.sin(i*Math.PI/12), c=Math.cos(i*Math.PI/12);
        let q=m;
        for (let r=.5;r<=6;r+=.5) { const u=m.x+s*r, v=m.z+c*r; if (!this.path(q,u,v)) break; q={ x:u, z:v, up:storey(u,v,q.up||0), tied:m.tied }; if (r>=1) by.push([r+Math.hypot(x-u,z-v),q]); } }
      const to=by.sort((a,b) => a[0]-b[0]).find(([,q]) => this.path(q,x,z)); if (to) { m.round=true; m.wx=to[1].x; m.wz=to[1].z; }
      if (!m.round) return null; }
    return m.round?[m.wx,m.wz]:[x,z]; }
  // On to the next place near the body, drawn at random, or home when he has searched enough.
  seeks(m) {
    const N=ISLAND.alarm, k=this.s.f.indexOf(m)-1; if (m.left-->0) {
      for (let i=0;i<16;i++) {
        const a=this.chance(k)*2*Math.PI, d=N.from+(N.to-N.from)*this.chance(k), x=m.bx+Math.sin(a)*d, z=m.bz+Math.cos(a)*d;
        if (Math.hypot(x-m.x,z-m.z)>N.from&&this.within(m,{ x, z })&&this.path(m,x,z)) return this.turnsTo(m,4,x,z); }
      m.left=0; return this.turnsTo(m,5); } // nowhere to go: he looks round where he stands
    if (m.task!==6&&!this.path(m,...m.home)&&this.path(m,m.bx,m.bz)) return this.turnsTo(m,6); m.task=0; m.mood='back'; this.sets(m); }
  // One step of a mob who is alarmed: [where he walks, or null, how fast, which way he faces when he stands]. He still notices players only by seeing them, and turns round for footsteps as always.
  inquire(m) {
    const N=ISLAND.alarm, stare=Math.atan2(m.bx-m.x,m.bz-m.z); m.clock+=STEP;
    if (m.task===1) { if (m.clock>=N.starts) this.turnsTo(m,m.lead?7:2); return [null,0,stare]; }
    if (m.task===7) return this.trails(m);
    if (m.task===3) { if (m.clock>=N.looks) this.seeks(m); return [null,0,stare]; }
    if (m.task===5) { if (m.clock>=N.scans) this.seeks(m); return [null,0,m.ahead+Math.sin(m.clock/N.scans*2*Math.PI)*N.turn]; }
    const d=Math.hypot(m.gx-m.x,m.gz-m.z), room=m.task===2?N.near+(kindOf(this.s.f.indexOf(m)-1).wide||RULES.radius):.4, to=d>room?this.goes(m,m.gx,m.gz):null;
    if (!to) { if (m.task===6) this.seeks(m); else this.turnsTo(m,m.task+1,m.bx,m.bz); return [null,0,m.face]; }
    return [to,m.task===4?N.seek:N.walk,m.face]; }
  // The nearest player whom he sees, or -1.
  sights(m, up) {
    const F=this.s.f; if (m.bar>=0&&(!up.includes(m.bar)||!F[m.bar].aloft&&Math.abs(feet(F[m.bar])-feet(m))<=ISLAND.cut.over)) m.bar=-1;
    return up.filter(i => i!==m.bar&&far(F[i],m)<=ISLAND.sees&&this.within(m,F[i])).sort((a,b) => far(F[a],m)-far(F[b],m)).find(i => this.spots(m,F[i]))??-1; }
  // Big Toast waits until everyone is on his island, up again after the landing and moving, asked for by Clarence, or until somebody who is comes near, but never while someone is still getting up. A hit wakes him at once. When nobody is left there he is as good as new.
  guard(m, up) {
    const F=this.s.f, on=up.filter(i => F[i].top&&!F[i].fresh), next=() => on.reduce((a,i) => far(F[i],m)<far(F[a],m)?i:a);
    if (m.mood==='after') { if (on.includes(m.hunts)) return; if (!on.length) m.mood='back'; else if (m.state==='free') this.turnTo(TOP,next()); return; }
    if (on.length&&!this.crew.some(i => F[i].state==='rise')&&(m.mood==='back'||this.crew.every(i => F[i].top&&!F[i].fresh)||on.some(i => far(F[i],m)<ISLAND.wary))) this.wake(TOP,next()); }

  // ---------- one step ----------
  // A null in place of someone's buttons takes them out of the game for good.
  tick(a) {
    const all=Array.isArray(a)?a:[a];
    if (this.god&&this.s.phase==='fight') this.helped=true; this.be(0); super.tick(all.map((x,k) => { if (x===null) this.quit(seat(k)); return x??NEUTRAL; }));
    this.be(this.opts.eye); if (this.many) this.jot(); }
  quit(i) {
    const p=this.s.f[i];
    if (p.gone) return;
    Object.assign(p,{ gone:true, top:false, fresh:false, shot:-1, sip:-1, trig:-1, health:0, pause:0, armed:true, flyFor:-1, restAt:-1, air:-1, vx:0, vz:0, slide:0 });
    this.set(p,'dead',{ block:false }); if (this.crew.length) this.resize(); }
  nearby() {
    const s=this.s, up=this.crew.map(i => s.f[i]);
    return MOBS.map((_,k) => k).filter(k => { const m=s.f[k+1]; return m.state==='dead'?m.t<5:m.mood!=='home'||!!MOBS[k].patrol||up.some(p => far(p,m)<ISLAND.lock); }); }
  step(input) {
    const s=this.s, over=s.phase!=='fight', crew=this.crew; s.now+=STEP; for (const q of s.f) q.flash+=STEP;
    for (const i of crew) if (input[playerAt(i)].map===ISLAND.spawn.button) this.as(i,() => this.respawn()); this.watch(); this.close=this.nearby();
    this.J.forEach((J,k) => { J.s.now=s.now; J.s.phase=s.phase; J.s.freeze=0; if (!this.close.includes(k)) J.events.length=0; });
    for (const q of [...crew.map(i => s.f[i]),...this.close.map(k => s.f[k+1])]) { q.held_=q.pause>0; if (q.held_) { q.pause-=STEP; for (const k of MARKS) if (q[k]>=0) q[k]+=STEP; } }
    const each=fn => { for (const i of crew) { this.be(i); fn(s.f[i],playerAt(i)); } }, own=[];
    each((p,k) => {
      if (this.rides(p)) return this.carried(); const idle=over||p.state==='dead'; let i=input[k];
      if (!idle) { this.gift(i); this.shop(i); this.reach(i); i=this.trigger(this.drink(this.stoop(i))); this.spin(i); } if (!i.loose&&!this.targets().length) i={ ...i, loose:true, straight:true, yaw:p.face }; own[k]=i;
      this.judge(p.mark).buttons(p,i,idle); this.choose(i); this.rise(input[k]);
      if (!p.held_) { this.bound=-1; const m=s.f[p.mark]; this.minds(p); p.onward=!idle&&!!(i.forward||i.side); this.judge(p.mark).advance(p,m,i,idle); } });
    for (const k of this.close) { this.be(this.whom(k)); this.mob(k,over); }
    this.crowd(); each(p => this.fetchBack(p));
    if (over) return;
    // Every blade is checked before any result is applied, so two hits in the same step trade.
    const due=[];
    each((p,n) => {
      if (p.state==='dead'||this.rides(p)) return;
      for (const k of this.close) { const J=this.J[k], m=s.f[k+1]; if (m.state==='dead') continue; if (J.lands(p)) due.push([k,0,p.move,this.me]); if (J.lands(m)) due.push([k,1,J.deals(m),this.me]); } });
    for (const [k,by,move,i] of due) { this.be(i); if ((by?this.p:s.f[k+1]).state!=='dead') this.J[k].resolve(by,move); }
    each(p => { if (!this.rides(p)) this.judge(p.mark).missed(p,0); }); for (const k of this.close) { this.be(s.f[k+1].hunts); this.J[k].missed(s.f[k+1],1); }
    each((p,k) => { if (this.rides(p)) return; this.shotgun(own[k]); if (!this.bonks()) this.judge(p.mark).fly(0); }); this.missiles(); this.finish(); if (s.phase!=='fight') return;
    each(p => { this.lid(); if (!this.rides(p)) this.board(); if (this.many&&this.returns&&p.state==='dead'&&p.t>=ISLAND.again) this.back(p.w); });
    if (s.chest>=0&&s.chest<9) s.chest+=STEP; if (s.portal>=0&&s.portal<99) s.portal+=STEP; }
  carried() { this.shoot(); } // one step of whoever is carried, see rides
  // Whatever flies that isn't a player's weapon. Each spear, arrow or bolt strikes the first player in its way, whomever it was meant for.
  missiles() {
    this.clocks(); this.sickness(); const F=this.s.f; this.J.forEach((J,k) => { const f=F[k+1]; if (!(f.spT>=0)) return; const q=J.glide(); if (!q) return; const at=i => (F[i].x-f.spX)*Math.sin(f.spA)+(F[i].z-f.spZ)*Math.cos(f.spA);
      if (!this.crew.filter(i => this.fair(i)&&this.shares(F[i],f)).sort((a,b) => at(a)-at(b)).some(i => this.as(i,() => J.pierces(q)))) J.comes(q); }); }
  // Status effects, see effects.js: of the players, and of every mob. Here they come with everything else that goes on by itself, so ails has nothing to do.
  ails() {}
  sickness() {
    for (const i of this.crew) if (touched(this.s.f[i])) this.as(i,() => { if (this.god) return cure(this.p); this.J[Math.max(0,this.p.hitBy-1)].sickens(0); });
    this.J.forEach((J,k) => { const m=this.s.f[k+1]; if (m.state!=='dead'&&touched(m)) { J.sickens(1); if (m.state==='dead') this.beaten(k); } }); }
  clocks() { const s=this.s; for (const k of ['lever','small']) if (s[k]>=0&&s[k]<9) s[k]+=STEP; } // what else goes on by itself in the level
  sound(s, us) {
    return Number.isFinite(s.portal)&&Number.isInteger(s.through)&&s.through>=0&&s.through<=s.f.length&&us.every(p => Number.isInteger(p.had)&&Number.isInteger(p.paid))&&(!land.LEVER||Number.isFinite(s.lever))&&BOXES.every(b => Number.isFinite(s[b.lid])&&us.every(p => Number.isFinite(p[b.take])&&typeof p[b.has]==='boolean')); } // whether a state that comes over the network holds what only this level has, see session.js
  // Whom a mob has to do with now: whoever is landing a critical strike on him, or else the one he is after.
  whom(k) { const by=this.finisher(k+1); return by<0?this.s.f[k+1].hunts:by; }
  // Whom the player is up against now, by the lock or by where the camera looks.
  choose(i) {
    const s=this.s, p=this.p, all=this.mobs.filter(n => this.stands(n)), near=all.filter(n => far(p,s.f[n])<ISLAND.near&&this.shares(p,s.f[n])), can=this.targets();
    if (!i.loose) { if (can.includes(i.foe)) p.foe=i.foe; else if (!can.includes(p.foe)) { const hot=can.filter(n => this.after(n)); p.foe=this.closest(hot.length?hot:can); } }
    else if (near.length) {
      let best=1e9;
      for (const n of near) { const m=s.f[n], to=this.judge(n).heads(p,m,i), v=this.judge(n).aims(p,m,to)?far(p,m):100+Math.abs(wrap(this.toward(p,m)-to)); if (v<best) { best=v; p.foe=n; } } }
    else if (all.length) p.foe=this.closest(all);
    if (!(p.state==='attack'&&p.homing&&p.mark>0)) p.mark=p.foe; }
  // One mob for one step: he fights, walks home, looks into a dead ally, or does what he did before the player came.
  mob(k, idle) {
    const s=this.s, m=s.f[k+1], J=this.J[k], B=this.B[k]; if (m.held_) { if (!B) J.events.length=0; return; }
    if (m.state!=='dead'&&m.mood!=='after'&&m.state==='free') { J.events.length=0; return this.stroll(m,MOBS[k]); }
    if (!idle&&this.parted(k)) { J.events.length=0; return; }
    let o=STILL; if (!idle&&m.mood==='after'&&m.state!=='dead'&&B) { o={ ...STILL, ...B.step(J,m) }; m.asked=false; this.spread(m,o); } J.events.length=0; B&&(B.logAt=0);
    if (!m.giant) J.buttons(m,o,idle); J.advance(m,this.p,o,idle); }
  // Has the player got to another level, where he can't follow? Then he goes round, if there is a way with one bend, and otherwise gives up. True if that is all he does in this step.
  // cut: he is cut off from the player. bar: the player he gave up like this, or -1: until they are within reach again he doesn't go after them for seeing them.
  parted(k) {
    const s=this.s, m=s.f[k+1], p=this.p, N=ISLAND.cut; if (m.mood!=='after'||m.state!=='free'||k===TOP||kindOf(k).throws&&this.shares(m,p)||s.phase!=='fight') { m.cut=false; return false; }
    if (!p.aloft&&(s.tick+k)%N.every===0) { const was=m.cut; m.cut=Math.abs(feet(p)-feet(m))>N.over&&!this.path(m,p.x,p.z,feet(p)); if (m.cut&&!was) this.sets(m); } if (!m.cut) return false;
    const to=this.goes(m,p.x,p.z); if (!to) { m.cut=false; m.bar=this.me; m.mood='back'; this.sets(m); m.eyesOn=this.follows(m,this.me)?this.me:-1; return true; }
    m.t+=STEP; m.clipT+=STEP; m.block=false; const a=Math.atan2(to[0]-m.x,to[1]-m.z), most=5*STEP; m.face+=Math.max(-most,Math.min(most,wrap(a-m.face)));
    const run=this.legs(m,N.run), dx=Math.sin(a)*run-m.vx, dz=Math.cos(a)*run-m.vz, n=Math.hypot(dx,dz), u=n?Math.min(1,12*STEP/n):0; m.vx+=dx*u; m.vz+=dz*u; m.x+=m.vx*STEP;
    m.z+=m.vz*STEP; this.keep(m); return true; }
  // Shoulder to shoulder with another one, he goes round the player to an open side, so that they end up all round him.
  spread(m, o) {
    const p=this.p, d=far(p,m); if (o.attack||o.block||o.dash||o.sprint||m.state!=='free'||d>4) return; const mine=Math.atan2(m.x-p.x,m.z-p.z); let push=0;
    for (const k of this.close) {
      const q=this.s.f[k+1]; if (q===m||q.hunts!==m.hunts||q.mood!=='after'||q.state==='dead'||far(p,q)>4) continue; const g=wrap(mine-Math.atan2(q.x-p.x,q.z-p.z));
      if (Math.abs(g)<1.25) push+=(g<0?-1:1)*(1.25-Math.abs(g)); }
    if (Math.abs(push)>.12) o.side=Math.sign(push)*Math.min(.6,.25+Math.abs(push)*.4); }
  legs(m, v) { return Math.min(v,this.J[this.s.f.indexOf(m)-1]?.strides?.(m)??v); } // a mob who never runs doesn't run here either
  stroll(m, M) {
    m.t+=STEP; m.clipT+=STEP; m.block=false; let to=null, v=0, faces=null; const E=ISLAND.ears, shocked=m.shock>=0, hears=!shocked&&m.ear>=0, away=m.mood==='back'&&m.eyesOn>=0; if (hears) m.ear+=STEP;
    if (shocked) faces=this.toward(m,this.s.f[m.spied]); // he stands and stares at the player
    else if (hears) {} // he stands still and listens
    else if (m.mood==='alert') [to,v,faces]=this.inquire(m);
    else if (m.mood==='back') {
      to=m.home; v=away?ISLAND.parts.pace:ISLAND.home; if (away) faces=this.toward(m,this.s.f[m.eyesOn]);
      if (Math.hypot(to[0]-m.x,to[1]-m.z)<.2) { if (!away) m.mood='home'; m.health=m.most; m.posture=0; m.leg=1; m.rest=.4; to=null; } else if (!(to=this.goes(m,...m.home))) { m.bends=0; to=m.home; } }
    else if (M.patrol) { to=at(...M.patrol[m.leg>0?1:0]); v=ISLAND.walk; if (m.rest>0) { m.rest-=STEP; to=null; } else if (Math.hypot(to[0]-m.x,to[1]-m.z)<.15) { m.leg=-m.leg; m.rest=.7; to=null; } }
    const want=hears?m.ear<E.wait?m.face:Math.atan2(m.hx-m.x,m.hz-m.z):to&&!away?Math.atan2(to[0]-m.x,to[1]-m.z):faces!==null?faces:M.patrol?m.face:m.eyes,
      off=wrap(want-m.face), step=Math.min(kindOf(this.s.f.indexOf(m)-1).turns||9,hears?E.turn:5)*STEP;
    if (hears&&m.ear>=E.wait&&Math.abs(off)<.1&&(m.gaze+=STEP)>=E.looks) { m.ear=-1; m.gaze=0; } m.face+=Math.max(-step,Math.min(step,off)); if (!to||!away&&Math.abs(off)>.6) v=0;
    v=this.legs(m,v);
    const goes=away&&to?Math.atan2(to[0]-m.x,to[1]-m.z):m.face, dx=Math.sin(goes)*v-m.vx, dz=Math.cos(goes)*v-m.vz, n=Math.hypot(dx,dz), k=n?Math.min(1,12*STEP/n):0; m.vx+=dx*k;
    m.vz+=dz*k; m.x+=m.vx*STEP; m.z+=m.vz*STEP; this.keep(m); }
  // The player and a mob are in each other's way as in a duel. Mobs ease each other apart, and so do friends, but a dash, roll or jump goes past a friend.
  crowd() {
    const s=this.s, up=this.close.filter(k => s.f[k+1].state!=='dead'), us=this.crew.filter(i => !this.rides(s.f[i]));
    for (const i of us) {
      this.be(i); const p=s.f[i];
      for (const k of up) if (far(p,s.f[k+1])<4&&this.shares(p,s.f[k+1])&&this.level(p,s.f[k+1])&&(p.state!=='held'||holds(s.f[k+1])&&p.hitBy===k+1)) this.J[k].separate(); }
    const still=us.map(i => s.f[i]).filter(p => !['dead','held','dash','roll'].includes(p.state)&&p.air<0);
    still.forEach((A,n) => { for (const B of still.slice(n+1)) if (this.shares(A,B)) this.ease(A,B,2*RULES.radius,ISLAND.ease,this.yields(A,B,.5)); });
    for (const a of up) for (const b of up) if (b>a&&this.shares(s.f[a+1],s.f[b+1])) this.ease(s.f[a+1],s.f[b+1],(kindOf(a).wide||RULES.radius)+(kindOf(b).wide||RULES.radius),3,.5);
    for (const i of us) this.keep(s.f[i]); for (const k of up) this.keep(s.f[k+1]); }
  // Moves two apart who stand nearer than this, at most so fast. k: how much of it falls to the first one.
  ease(A, B, room, fast, k) {
    const d=far(A,B), over=Math.min(room-d,fast*STEP);
    if (over<=0) return; const ux=d>.001?(B.x-A.x)/d:0, uz=d>.001?(B.z-A.z)/d:1; A.x-=ux*over*k; A.z-=uz*over*k; B.x+=ux*over*(1-k); B.z+=uz*over*(1-k); this.keep(A); this.keep(B); }

  // ---------- healing pots, falling and winning ----------
  // A healing pot: pressed for, drunk while walking slowly, and it works towards the end. Whatever stops the player before that leaves the pot full.
  // The button is the one that asks for another go once it is all over.
  drink(i) {
    const s=this.s, p=this.p, N=ISLAND.pot; if (i.rematch&&!p.asks) p.thirst=s.now; p.asks=i.rematch;
    if (p.sip<0) {
      if (p.trig>=0) return i;
      if (s.now-p.thirst>N.wait||p.state!=='free'||p.air>=0||s.now<p.lockUntil) return i; p.thirst=-9;
      if (!p.pots||p.health>=this.most(p)) { this.say('dry',{ full:p.pots>0 }); return i; }
      p.sip=0; p.healed=false; this.say('sip'); }
    if (p.state!=='free'||(i.dash||i.roll||i.jump)&&p.sip>0) { if (!p.healed) this.say('spare'); p.sip=-1; return i; }
    if (!p.held_) p.sip+=STEP;
    if (!p.healed&&p.sip>=N.at-1e-6) { p.healed=true; p.pots--; const was=p.health; p.health=Math.min(this.most(p),p.health+this.most(p)*N.heals); this.say('healed',{ amount:p.health-was }); }
    if (p.sip>=N.total) { p.sip=-1; return i; }
    return { ...i, attack:false, block:false, sprint:false, forward:i.forward*N.pace, side:i.side*N.pace }; }
  // ---------- crouching ----------
  // One press crouches, the next one stands up. Attacking, blocking, dodging, jumping, sprinting, firing the shotgun and being hit end it too.
  stoop(i) {
    const p=this.p, N=ISLAND.low, press=i.map===N.button, fresh=press&&!p.stoops, sprints=!!i.sprint&&!p.darts; p.stoops=press; p.darts=!!i.sprint;
    if (p.low&&(fresh||p.state!=='free'||i.block||sprints||p.trig>=0)) { p.low=false; p.duck=0; return i; }
    if (fresh) p.duck=N.wait; else if (!p.held_) p.duck=Math.max(0,p.duck-STEP);
    if (!p.low&&p.duck>0&&p.state==='free'&&p.air<0&&p.trig<0&&!i.block) { p.low=true; p.duck=0; } if (!p.low) return i;
    const n=Math.max(1,Math.hypot(i.forward,i.side)); return { ...i, sprint:false, forward:i.forward/n*N.pace, side:i.side/n*N.pace }; }
  // The Gods' offer, see gift.js: the shotgun is laid in front of the player, or they pick it up. Never while the throne is being decided, where the same number means something else.
  gift(i) {
    const s=this.s, p=this.p; if (i.map===GIFT.gives&&!this.god&&!s.act) { const from=p.aloft?[p.sx,p.sz]:[p.x,p.z]; if (lays(p,(x,z) => this.path({ x:from[0], z:from[1], up:p.up },x,z),...from)) this.say('boon'); }
    if (i.map===ISLAND.box.button&&picks(p,true,s.now)) this.say('found',{ what:'gun', boon:true }); }
  // ---------- the shotgun ----------
  // Which way it points: at the enemy when locked on to him or looking nearly at him, otherwise to the reticle.
  points(i) {
    const p=this.p, foe=this.s.f[p.foe], can=this.stands(p.foe)&&far(p,foe)<ISLAND.near; if (!i.loose) return can?this.toward(p,foe):p.face;
    const to=this.judge(p.foe).heads(p,foe,i); return can&&this.aims(p,foe,to)?this.toward(p,foe):to; }
  // Can the trigger be pulled now? Like a tool in Sekiro also between two attacks of a combo, and while blocking, but not in the air.
  handy() {
    const p=this.p, J=this.judge(p.mark), m=p.state==='attack'&&J.move(p); if (p.air>=0||J.locked(p)||p.state==='pickup'||J.executes(p)) return false;
    return m&&m.next&&p.t>=m.chain||J.free(p)&&!(MOBILE[p.state]&&p.t<MOBILE[p.state].act); }
  // Seconds until the shotgun is ready again.
  loads(p) { return this.god?0:Math.max(0,p.ready-this.s.now); }
  // The button, and what the player can do meanwhile. In God mode the next shot can follow while the arm is still up. Whatever stops the player before the shot leaves it loaded. On the island the number for the map is the shotgun's button, because the map never changes there. It is pressed while that number is 1.
  trigger(i) {
    const s=this.s, p=this.p, N=ISLAND.gun, press=i.map===1, left=this.loads(p); if (press&&!p.pulls&&p.gun) { p.itch=s.now; if (left>N.wait) { p.itch=-9; this.say('click'); } } p.pulls=press;
    if (p.trig<0||this.god&&p.trig>=N.free&&s.now-p.itch<=N.wait&&p.state==='free') {
      if (s.now-p.itch>N.wait||left>1e-6||p.sip>=0||!this.handy()) return i;
      const up=p.trig>=0; p.itch=-9; p.trig=up?N.at*.85:0; p.fired=false; p.turned=p.face;
      this.set(p,'free',{ queued:-9, want:'', clip:'', sprint:false, block:false, guardUntil:-9 }); if (!up) this.say('raise'); }
    if (p.state!=='free') { p.trig=-1; return i; }
    if (!p.held_) p.trig+=STEP;
    if (p.trig<N.free-1e-6) return { ...i, attack:false, block:false, dash:false, roll:false, jump:false, sprint:false, forward:i.forward*N.pace, side:i.side*N.pace };
    if (p.trig>=N.total||i.block||i.sprint||i.attack) p.trig=-1; return i; }
  // Turns the player to where it points and lets it off. After everyone has moved, like the blades.
  shotgun(i) {
    const s=this.s, p=this.p, N=ISLAND.gun; if (p.trig<0||p.state!=='free') return;
    if (p.trig<N.free) {
      if (!p.fired) p.point=this.points(i);
      const most=N.turn*STEP; p.turned+=Math.max(-most,Math.min(most,wrap(p.point-p.turned))); p.face=p.turned; } // point: where it points. turned: how far the player has come round to that
    if (p.fired||p.trig<N.at-1e-6) return; p.face=p.turned=p.point; p.fired=true; p.ready=s.now+N.load; p.vx-=Math.sin(p.face)*N.kick; p.vz-=Math.cos(p.face)*N.kick;
    const all=this.coned(); this.say('blast',{ hits:all.length }); this.blasting=true; try { for (const k of all) this.pellets(k); } finally { this.blasting=false; } }
  // ---------- the spin attack ----------
  // It has its own button, like the shotgun, and also comes in the middle of a combo or out of a block, but not in the air and not without a weapon in the hand. Whatever stops the player before the first time round leaves it ready.
  spinLoads(p) { return this.god?0:Math.max(0,p.spinReady-this.s.now); }
  spin(i) {
    const s=this.s, p=this.p, N=ISLAND.spin, press=i.map===N.button, left=this.spinLoads(p), m=p.state==='attack'&&p.move===SPIN.move&&ARMS[p.w].M[p.move];
    if (press&&!p.spins&&p.spin) { p.spinItch=s.now; if (left>N.wait||!p.armed) { p.spinItch=-9; this.say('click',{ what:'spin' }); } } p.spins=press;
    if (m&&!p.spun&&p.t>=m.hit) { p.spun=true; p.spinReady=s.now+N.load; }
    if (p.held_||s.now-p.spinItch>N.wait||left>1e-6||!p.armed||p.sip>=0||p.trig>=0||m&&p.t<m.guard||!this.handy()) return;
    this.bound=-1; const J=this.judge(p.mark); J.start(p,SPIN.move); Object.assign(p,{ struck:0, spinItch:-9, spun:false, low:false, sprint:false });
    if (this.rival(p.mark)) this.say('swing',{ move:SPIN.move, since:0 }); }
  rival(i) { return false; } // is fighter i a friend one is fighting against, see kingdom.js
  // Would it hit anyone now?
  spinCovers() {
    const p=this.p;
    return p.spin&&p.armed&&this.spinLoads(p)<=1e-6&&p.state!=='dead'&&p.shot<0&&this.s.phase==='fight'&&this.targets().some(i => this.dist(i)<=ARMS[p.w].M[SPIN.move].reach&&this.level(p,this.s.f[i])); }
  // Whom a shot in this direction hits, and what it does to them.
  coned(face) { return MOBS.map((_,k) => k).filter(k => this.inCone(k,face)); }
  pellets(k) { const m=this.s.f[k+1]; this.J[k].resolve(0,'shotgun'); if (!m.giant) m.slide=ISLAND.gun.throws; }
  // Is mob k in front of the barrels, near enough, with nothing but air in between?
  inCone(k, face=this.p.face) {
    const p=this.p, m=this.s.f[k+1], N=ISLAND.gun, d=far(p,m), w=kindOf(k).wide||RULES.radius; if (m.state==='dead'||d-w>N.far) return false;
    return Math.abs(wrap(this.toward(p,m)-face))<=N.arc+Math.asin(Math.min(1,w/Math.max(d,.01)))&&Math.abs(stand(m)-stand(p))<=1+.5*d&&reaches(p,1.2,m,this.shut); }
  // Is the shotgun ready, and would a shot hit anyone now, with the camera looking this way, or locked on? Then the reticle's dot is red, asked for by Clarence.
  covers(yaw, locked) {
    const p=this.p; if (this.spinCovers()) return true; if (!p.gun||this.loads(p)>1e-6||p.state==='dead'||p.shot>=0||this.s.phase!=='fight') return false;
    const face=this.points({ loose:!locked, yaw }); return this.coned(face).length>0; }
  poised(f) { return !(f.trig>=0&&f.trig<ISLAND.gun.free-1e-6)&&super.poised(f); } // no attack comes out before the arm is free again
  // The chest opens at the press of a button, and a second press picks up what is in it, both asked for by Clarence. Then it is theirs for good. There is one in it for everybody.
  get prize() { return BOXES[0].holds; } // what is in the large chest
  // It has reached the player.
  gains(b) {
    const { holds, has, box }=b, p=this.p;
    if (twice(p,b)) { p.paid|=1<<b.n; p.souls+=PURSE; this.say('found',{ what:'souls' }); return this.say('souls',{ amount:PURSE }); } p[has]=true;
    if (holds==='gun') p.ready=this.s.now; if (holds==='spin') p.spinReady=this.s.now; if (holds==='pot') p.pots++; if (holds==='souls') p.souls+=box.purse;
    this.say('found',{ what:holds }); if (holds==='souls') this.say('souls',{ amount:box.purse }); }
  // Can the player use anything at all now?
  get usable() { const p=this.p; return p.state!=='dead'&&!this.rides(p)&&this.s.phase==='fight'; }
  // What the button would do where the player stands: '' for nothing. A level with more to use adds other for where, prompts for what the prompt says and uses for what happens.
  get spot() {
    if (!this.usable) return '';
    const p=this.p, up=p.up||0, near=({ at:q }, d) => { const [x,z]=at(...q); return Math.hypot(p.x-x,p.z-z)<=d; };
    if (this.s.portal>=PORTAL.opens&&near(land.PORTAL,PORTAL.near)) return 'portal';
    for (const b of BOXES) if (!owns(p,b)&&p[b.take]<0&&up===(b.box.up||0)&&near(b.box,ISLAND.box.near)) return b.id;
    return land.LEVER&&!up&&this.s.lever<0&&near(land.LEVER,ISLAND.lever.near)?'lever':this.other; }
  get other() { return ''; }
  get prompts() { return {}; }
  uses(what) {}
  get offers() { return !!this.spot; } // then the prompt shows
  get offer() {
    const what=this.spot, b=BOXES.find(o => o.id===what);
    return b?this.s[b.lid]<0?'Open the chest':twice(this.p,b)?TREASURES.souls.says:b.says:what==='portal'?this.opts.run.next?`Step through to ${this.opts.run.next}`:`Step through and finish the ${this.opts.run.single?'map':'Run'}`:what==='lever'?'Pull the lever':this.prompts[what]||''; } // what the prompt says
  // Every chest, for the view: where it stands, what it holds, seconds since it was opened, does this player have what is in it, and seconds since he picked it up while it is on its way to him.
  get boxes() { return BOXES.map(b => ({ ...b.box, holds:b.holds, open:this.s[b.lid], has:p => owns(p,b), take:p => owns(p,b)?-1:p[b.take], twice:p => twice(p,b) })); }
  // What the player has just got, or what has just happened, for the big letters. news: more of that in a level.
  get found() {
    const p=this.p, t=this.s.lever, b=BOXES.find(o => { const u=p[o.take]-ISLAND.box.gives; return owns(p,o)&&u>=0&&u<3.2; }), w=this.s.portal;
    return b?twice(p,b)?'souls':b.holds:w>=.8&&w<3.8?'portal':t>=0&&t<3.2?'gates':this.news; }
  get worth() { const p=this.p, b=BOXES.find(o => p[o.take]>=ISLAND.box.gives&&p[o.take]<9); return !b?0:twice(p,b)?PURSE:b.box.purse||0; } // the Souls in that chest
  get news() { return ''; }
  // Does the button do something now? Once for each press, however long it is held.
  presses(i) { const p=this.p; if (i.map!==ISLAND.box.button) return p.used=false; return !p.used&&this.offers&&p.state==='free'&&(p.used=true); }
  reach(i) {
    const s=this.s, what=this.spot, b=BOXES.find(o => o.id===what); if (!this.presses(i)) return;
    if (b) { if (s[b.lid]<0) { s[b.lid]=0; this.say('open'); } else this.p[b.take]=0; } else if (what==='lever') { s.lever=0; this.say('lever'); } else if (what==='portal') s.through=this.me+1; else this.uses(what); }
  lid() {
    const s=this.s, p=this.p, N=ISLAND.box;
    for (const b of BOXES) { if (p[b.take]>=0&&p[b.take]<9&&s[b.lid]>=N.shows) p[b.take]+=STEP; if (!owns(p,b)&&p[b.take]>=N.gives) this.gains(b); } } // a press while it is still coming up counts once it has
  say(kind, data) { this.events.push({ kind, by:this.me, vs:this.me, ...data, tick:this.s.tick }); }
  // ---------- falling in a Run, asked for by Clarence ----------
  // Whoever falls is back at the start soon, but on the later maps of a Run nobody is: there only a friend can bring them back, or the next map. Who is beaten stays beaten.
  get returns() { return !this.opts.run||!!this.opts.run.returns; }
  // Everybody in the game has fallen: that ends a Run on every map. The battle for the throne, which friends fight against each other, doesn't count.
  get fallen() { const up=this.crew; return !(this.s.act>0)&&up.length>0&&up.every(i => this.s.f[i].state==='dead'); }
  // The friends whom player i can bring back by throwing a weapon at them.
  downed(i=this.me) { const F=this.s.f; return this.opts.run&&this.many&&this.s.phase==='fight'&&!(this.s.act>0)&&F[i].state!=='dead'?this.crew.filter(j => j!==i&&F[j].state==='dead'&&this.shares(F[i],F[j])):[]; }
  get lies() { const R=ISLAND.revive; return { wide:R.near, tall:R.high }; } // how big they are to it, see aim.js
  // Does this player's flying weapon reach one of them in this step? Whoever is met first gets up again, and the weapon drops beside them.
  bonks() {
    const p=this.p, R=ISLAND.revive; if (p.flyFor<0||p.restAt>=0) return false; const all=this.downed(); if (!all.length) return false;
    const J=this.judge(p.mark), sn=Math.sin(p.flyA), cs=Math.cos(p.flyA), was=soars(p.w,p.flyFor,p.flyP,p.flyK), now=soars(p.w,p.flyFor+STEP,p.flyP,p.flyK);
    const hit=all.map(j => {
      const q=this.s.f[j], x=q.x-p.flyX, z=q.z-p.flyZ, along=x*sn+z*cs;
      return { j, along, off:Math.hypot(along-Math.max(was.along,Math.min(now.along,along)),x*cs-z*sn), low:now.y-J.under(p,q.x,q.z)<=R.high+THROW.size }; }).filter(h => h.low&&h.off<=R.near+THROW.size).sort((a,b) => a.along-b.along)[0];
    if (!hit) return false;
    p.flyFor+=STEP; J.drops(p,now.along+THROW.rest.hit); this.revives(hit.j); return true; }
  revives(j) {
    const q=this.s.f[j];
    this.s.falls++; q.falls++;
    Object.assign(q,{ health:Math.max(1,Math.round(this.most(q)*ISLAND.revive.health)), posture:0, pause:0, vx:0, vz:0, slide:0, carry:0, air:-1, dive:-1, aloft:false, sink:0,
      skid:0, sunk:-1, low:false, sip:-1, trig:-1, armed:true, flyFor:-1, restAt:-1, struck:0, prey:-1, hitBy:-1, riposteTill:-9, guardLock:-9, lockUntil:-9 });
    this.set(q,'rise',{ block:false, sprint:false, queued:-9, want:'', clip:'' }); q.t=ISLAND.revive.from; this.events.push({ kind:'bonk', by:this.me, vs:j, tick:this.s.tick }); }

  // Alone it ends when the player falls or Big Toast does. With friends whoever falls is back soon, so only beating him ends it.
  get won() { return !this.stands(TOP+1); }
  // In a Run a portal opens then, and whoever steps through it takes everybody along to the next map. through: that player's number and one more, or 0.
  finish() {
    const s=this.s, run=!!this.opts.run; if (s.through) return this.departs(s.through-1); if (run&&this.won&&s.portal<0) { s.portal=0; this.events.push({ kind:'portal', by:0, vs:TOP+1, tick:s.tick }); }
    const won=!run&&this.won, lost=run?this.fallen:!this.many&&s.f[0].state==='dead'; if (!won&&!lost) return;
    s.winner=s.last=won?0:1; if (won) s.wins[0]++; s.phase='end'; s.t=0; this.events.push({ kind:'ko', by:won?0:1, vs:won?TOP+1:0, tick:s.tick }); }
  departs(by) { const s=this.s; s.winner=s.last=0; s.wins[0]++; s.phase='end'; s.t=0; this.events.push({ kind:'through', by, vs:by, tick:s.tick }); }
  // Seconds since everybody began to be taken away to the next map, or -1.
  get beams() { const s=this.s; return this.opts.run&&s.winner===0?s.phase==='end'?s.t:s.phase==='over'?TELEPORT.total:-1:-1; }
  get pausing() { return this.beams>=0?TELEPORT.total:super.pausing; }
  // The player starts again on the beach, asked for by Clarence. Who is beaten stays beaten.
  back(w) {
    const p=this.p;
    this.s.falls++; p.falls++; this.arrive(this.me,WEAPON_IDS.includes(w)?WEAPON_IDS.indexOf(w):w);
    if (this.s.portal>=0) {
      const [x,z]=at(...land.PORTAL.at), q=this.p; q.x=q.lx=q.sx=x-3; q.z=q.lz=q.sz=z+ISLAND.rows[playerAt(this.me)]*.7; q.top=this.arena; } /* once the portal is open nobody has to walk the whole way again */
    const left=this.mobs.filter(n => this.stands(n)); this.p.foe=this.p.mark=this.closest(left); this.events.push({ kind:'round', by:this.me, vs:this.me, tick:this.s.tick });
    if (this.many&&this.stands(TOP+1)&&!this.crew.some(i => this.s.f[i].top||this.s.f[i].shot>=0)) this.settle(TOP); }
  // Alone the others are back in their places too, as good as new. With friends they walk home when nobody is left whom they are after.
  // A Run that is lost is over instead.
  round([i]) {
    const s=this.s; if (this.opts.run) { s.phase='over'; s.t=0; s.again=this.none(); this.events.push({ kind:'over', by:1, vs:1, tick:s.tick }); return; } s.phase='fight'; s.t=0;
    s.winner=-1; s.falls++; this.calls(); s.falls--; this.back(i.weapon); }
  // Everyone who still stands goes back to his place, as good as new.
  calls() { for (let k=0;k<MOBS.length;k++) if (this.stands(k+1)) this.settle(k); }
  // From the menu in God mode, asked for by Clarence: back to where one begins, from anywhere, also out of the cannon or the boss's arena. It is no fall: the player only changes places, and keeps his health, his posture, his pots and everything else. The others do as after a fall.
  respawn() {
    const s=this.s, was=this.p; if (!this.god||s.phase!=='fight'||was.state==='dead') return; const { health, posture, pots, ready, spinReady }=was; this.calls();
    this.arrive(this.me,WEAPON_IDS.indexOf(was.w)); Object.assign(this.p,{ health, posture, pots, ready, spinReady, foe:1, mark:1 });
    this.p.foe=this.p.mark=this.closest(this.mobs.filter(n => this.stands(n))); this.events.push({ kind:'round', by:this.me, vs:this.me, tick:s.tick }); }
  match(input) {
    const { tick, f }=this.s, gone=this.seats.filter(i => f[i].gone); this.begin(input.map(i => i.weapon)); this.s.tick=tick; this.be(0); for (const i of gone) this.quit(i);
    for (const i of this.crew) this.events.push({ kind:'round', by:i, vs:i, tick }); }

  // ---------- the cannon ----------
  get atCannon() { const [x,z]=at(...CANNON.at); return Math.hypot(this.p.x-x,this.p.z-z); }
  // Does somebody who is after the player keep them from climbing in?
  get barred() { return !this.god&&this.chased; }
  // One at a time climbs in. In God mode it works whatever the player is doing, also out of a jump or an attack.
  board() {
    const s=this.s, p=this.p, busy=this.god?['dead','held'].includes(p.state):p.state!=='free'||p.air>=0||p.sip>=0||p.trig>=0||!p.armed;
    if (this.barred||busy||this.atCannon>ISLAND.board||this.crew.some(i => { const q=s.f[i]; return q.shot>=0&&q.shot<SHOT.load+.25; })) return;
    if (this.god) Object.assign(p,{ air:-1, dive:-1, aloft:false, sunk:-1, sink:0, skid:0, slide:0, pause:0, low:false, sip:-1, trig:-1, armed:true, flyFor:-1, restAt:-1, posture:0 });
    p.shot=0; p.bx=p.x; p.bz=p.z; this.set(p,'shot',{ block:false, sprint:false }); p.vx=p.vz=0; this.events.push({ kind:'load', by:this.me, vs:this.me, tick:s.tick }); }
  shoot() {
    const s=this.s, p=this.p, was=p.shot, side=ISLAND.rows[playerAt(this.me)]; p.shot+=STEP; p.t+=STEP; p.face=Math.PI/2; const u=p.shot-SHOT.load;
    if (u<0) { const k=Math.min(1,p.shot/.55), e=k*k*(3-2*k); p.x=p.bx+(SHOT.mouth[0]-.6-p.bx)*e; p.z=p.bz+(SHOT.mouth[2]-p.bz)*e; }
    else { if (was<SHOT.load) this.events.push({ kind:'fire', by:this.me, vs:this.me, tick:s.tick }); [p.x,,p.z]=flight(u); p.z+=side*Math.min(1,u/SHOT.fly); }
    p.lx=p.x; p.lz=p.z; if (u<SHOT.fly) return;
    p.shot=-1; p.top=this.arena; [p.x,,p.z]=SHOT.to; p.z+=side; p.lx=p.x; p.lz=p.z; this.set(p,'rise'); p.fresh=true; p.foe=p.mark=TOP+1; this.events.push({ kind:'touchdown', by:this.me, vs:this.me, tick:s.tick }); }
  // After the landing the player slides, lies there and gets up slowly. Nothing can hurt them meanwhile, see lands. Then the boss waits until they do something: walk, dodge, jump, attack or shoot.
  rise(i) {
    const p=this.p; if (p.state==='rise') { p.vx=p.vz=0; p.x+=slid(p.t+STEP)-slid(p.t); if (p.t>=LANDING.total-1e-6) this.set(p,'free'); return; }
    if (p.fresh&&(i.forward||i.side||i.attack||i.dash||i.roll||i.jump||p.trig>=0||p.state!=='free')) p.fresh=false; }
}
return { Sim:Trail, seat, playerAt, clear }; };

// ---------- Scout Island itself ----------
const SCOUTS=trail({ land:LAND, objects:OBJECTS, map:arenaNo('emberisle'), tier:0, far:205, boss:BOSS });
export const { seat, playerAt, clear }=SCOUTS;
export class IslandSim extends SCOUTS.Sim {}
opens('isle',{ Sim:IslandSim, seat });
