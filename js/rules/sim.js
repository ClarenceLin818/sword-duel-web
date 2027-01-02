// The duel itself, with no drawing and no network. Everything that matters is in one plain object (sim.s), so it can be
// copied, sent to the other player, and wound back and replayed when a late button press arrives.
// Each tick is 1/60 s and takes one packed number per player: buttons, direction, weapon and map choice.
// Units: metres and seconds. Fighter 0 is Rooster (the host), fighter 1 is Heron.
import { MOVES, EXTRA, MOVE_SETS, REACT, DASH, ROLL, JUMP, SPRINT, SPECIAL, THROW as TOSS, PUNCH, RIPOSTE, IMPACT, CRITICAL, criticalStep, diveGravity, jumpArc, hitPause, lockAfterParry, riposteStep, HEADINGS, curve, flight } from '../definitions/moves.js';
import { BLADES, STRIKES } from '../definitions/blades.js';
import { classOf } from '../definitions/weapon-classes.js';
import { BACKSTAB } from './backstab.js';
import { mark, sorted, UNPARRYABLE } from '../definitions/attack-types.js';
import { EFFECTS, dose, wears, cure, touched } from './effects.js';
import { WEAPON, each } from '../definitions/weapons.js';
import { ARENAS, WEAPONS } from '../definitions/catalog.js';
export { UNPARRYABLE };
export { DASH, ROLL, JUMP, SPRINT, SPECIAL, RIPOSTE, IMPACT, CRITICAL, BACKSTAB };

export const TICK = 1/60, SUB = 2, STEP = TICK/SUB;
export const RULES = {
  health:100, posture:100, recoverDelay:1.5, recover:10, recoverHurt:4, hurtBelow:25,
  parryWindow:.20, mashedWindow:.07, mashGap:.5, tapHold:.15, buffer:.20,
  hitPause:.10, parryPause:.06, stagger:1.5, light:[.30,.20], heavy:[.45,.30], parryMove:.34, jolt:.30,
  blockCost:2, hitCost:1, missHold:.20, coolDown:.50, // a blocked hit costs twice the posture in weapons.js, a clean one once; how much longer a jump attack that hit nobody stays down; wait between one dash or roll and the next
  aimArc:Math.PI/12, aimLine:.5, guardArc:Math.PI/2, turn:12, face:4*Math.PI, // without the lock, an attack turns to an enemy this close to the direction of the reticle, or this close to its line in metres; how far to either side a guard covers; how fast someone not locked on turns while running, and while attacking or blocking
  run:5, walk:1.3, accel:24, radius:.42,
  count:2.4, roundEnd:3.6, wins:3,
};
export const WEAPON_IDS = WEAPONS.map(w => w.id), MAP_IDS = ARENAS.map(a => a.id);
// The room a fighter has on each map, and how far from the middle they start. crowd: people watch, though the arena is big. walls: that many straight walls round the
// middle, at distance arena. Without it the edge is a circle. Everything is already less the fighter's own radius.
export const FLOORS = ARENAS.map(a => a.floor); // on their cards, see catalog.js
const Q=.7071, NORMALS = { 8:[[1,0],[Q,Q],[0,1],[-Q,Q],[-1,0],[-Q,-Q],[0,-1],[Q,-Q]], 4:[[1,0],[0,1],[-1,0],[0,-1]] }; // written out, because browsers' sines can differ in the last digit
export const PLAIN = ['throw','punchR','punchL']; // the other things an attack can be
export const ATTACKS = ['slash1','slash2','slash3','thrust'];
export const CHARGED = { slash1:'thrust', slash2:'charge2', slash3:'charge3' }, CHARGES = Object.values(CHARGED); // what each attack of the combo turns into when the button is held. All three are the same blow, reached from different poses
export const SPECIALS = ['sprintAttack','dashAttack','rollAttack','jumpAttack']; // the attack button out of a sprint, dash, roll or jump
// The spin attack from the chests in the levels, asked for by Clarence: three times round with a hit in each, for everyone who is near, whichever side they stand on. Its three hits do as much as the three attacks of the combo.
// Whoever is hit stays where they are for the next turn. It flashes red: neither a block nor a parry helps. From its start until the last time round no blow interrupts whoever spins, though it still costs them health; only a grab does. All asked for by Clarence, 29 Dec. pace: how fast the player can walk meanwhile, in metres a second. pause and push: how long each hit holds both, and how far it pushes.
export const SPIN = { move:'spinAttack', pace:2, pause:.035, push:.05, after:.16 };
export const whirling=f => f.state==='attack'&&f.move===SPIN.move&&f.t<ARMS[f.w].M[SPIN.move].end; // still going round?
export const STRUCK = ['struck','struckDown']; // what a critical strike does to the other, by weapon
export const THROW = { ...TOSS, release:EXTRA.throw.release, act:EXTRA.throw.act, body:.32 }; // body: how wide a fighter is to a flying weapon, less than what keeps two fighters apart
export const PICKUP = { grab:EXTRA.pickup.grab, block:EXTRA.pickup.block, total:EXTRA.pickup.act };
export const ARMS = {}; // filled by loadWeapons: timings, reach and damage for each weapon, already at the weapon's own speed
// Moves that get out of the way, by the name of the state. Forward, right and so on follow the order of HEADINGS, 45 degrees apart.
export const MOBILE = { dash:DASH, roll:ROLL, jump:JUMP }, WAYS = Object.keys(HEADINGS);
const PATH = Object.fromEntries(['dash','roll'].map(k => [k,EXTRA[`axe_${k}Forward`].ch.go[2]])); // how far along it is, by time; the same for every weapon and direction
// When a jump clears each attack, in seconds from the press to the hit (slash 1, 2, 3, charged), worked out by the animation
// thread with the game's own body and blade shapes. Hits here go by distance, so the table stands in for height.
export const JUMP_CLEARS = each(w => w.slashes.clears);
export const SPECIAL_CLEARS = { sprintAttack:each(w => w.sprint.clears), dashAttack:each(w => w.dash.clears), rollAttack:each(w => w.roll.clears), jumpAttack:{} };
const PARRY = { slash1:'parryL', slash2:'parryR', slash3:'parryL', thrust:'parryL' };

// A jump attack that hit nobody stays down longer: its clip stands still in the landing pose, f.still counts for how long.
export const stands = f => f.state==='attack' && f.move==='jumpAttack' && !f.landed && f.t>=IMPACT.jumpAttack.missed.at-1e-6 && f.still<RULES.missHold-1e-6;
// The flash of the weapon before an attack that can't be blocked, 0 to 1 at t on the attack's clip: once in red, at least twice in yellow. A faster attack warns for as many seconds as before. It ends when the blow lands or is stopped.
// A grab (catches, see attack-types.js) stays red for as long as it can still catch somebody, asked for by Clarence, and only fades after that. quick: how much faster than its clip a boss's attack runs, whose t is already stretched for that.
export const typeOf = f => f.state==='attack' ? ARMS[f.w].M[f.move]?.kind||'' : ''; // which type of attack somebody is in, see attack-types.js
export const yellows = f => f.state==='attack' && !!ARMS[f.w].M[f.move]?.yellow; // his weapon flashes yellow in this attack: only a parry or a dodge helps
export const warns = f => yellows(f) || f.state==='attack' && !!ARMS[f.w].M[f.move]?.red; // it flashes, red or yellow
// How fast the clock of an attack runs. Every time in the tables is at speed 1. fast is set by souls-levels.js; only a fighter's own blows with the weapon run faster, not the jump attack, which goes by the fall, nor throws, punches and critical strikes.
const QUICK=[...ATTACKS,...CHARGES,'sprintAttack','dashAttack','rollAttack',SPIN.move];
export const rate=(f, move) => f.fast>1&&QUICK.includes(move)?f.fast:1, tempo=f => f.state==='attack'?rate(f,f.move):1;
// The rhythm of a yellow attack: how long before the hit its warning begins, in seconds, and how much shorter than usual all of it is, 1 or less. quick: how fast the attack runs. Nobody can tell a charged attack from an ordinary one before tapHold.
export const lead = (m, quick=1) => { const [first]=SPECIAL.unparryable.yellow.from, k=Math.min(1,((m.alarm??m.hit)/quick-RULES.tapHold)/first); return { k, begins:first*k }; };
// How far the blow of a yellow attack still is, in seconds, and that rhythm; null if there is nothing to show.
const due=(f, t, quick) => { if (!yellows(f)||f.landed||f.stopped) return null; const m=ARMS[f.w].M[f.move], fast=tempo(f)*quick; return { left:((m.alarm??m.hit)-t)/tempo(f), ...lead(m,fast) }; };
// The steady glow of the weapon in a yellow attack, 0 to 1: it comes with the first flash, is strongest in each flash, and stays until the blow lands.
export function gleam(f, t, quick=1) { const d=due(f,t,quick), Y=SPECIAL.unparryable.yellow; if (!d||d.left>d.begins||d.left<-Y.rise) return 0; return Math.min(1,(d.begins-d.left)/Y.rise,(d.left+Y.rise)/Y.rise)*(Y.glow+(1-Y.glow)*warning(f,t,quick)); }
export function warning(f, t, quick=1) {
  if (!warns(f)||f.landed||f.stopped) return 0;
  if (yellows(f)) { const { left, k }=due(f,t,quick), { from:begins, rise, hold, time }=SPECIAL.unparryable.yellow; return Math.max(0,...begins.map(b => { const u=b-left/k; return u<0||u>=time?0:Math.min(1,u/rise,(time-u)/(time-hold)); })); }
  const { before, rise, hold, time }=SPECIAL.unparryable.flash, m=ARMS[f.w].M[f.move], from=m.alarm??m.hit, u=f.move==='jumpAttack'?t-f.begun:(t-from)/tempo(f)+before; // alarm: a move with a long run-up warns before this moment instead of the blow
  const fade=time-hold, over=m.catches?before+(m.end-from)/(m.alarm!=null?1:quick)+fade:time; return u<0||u>=over?0:Math.min(1,u/rise,(over-u)/fade); }
// Momentum in a jump, asked for by Clarence. The arc itself is JUMP's. hop: a jump from standing still, or from a slow walk, goes this fast towards the direction held, in metres a second. steer: how much a jump can be corrected in the air, in metres a second every second, never beyond the speed it began with.
// keeps: how gently a landing brakes while the direction is still held, in place of RULES.accel. most: the fastest anybody falls. hard: a fall from more metres than this ends in a deep landing, which takes heavy times as long.
export const AIR={ hop:3.5, steer:4, keeps:8, most:22, hard:3, heavy:2 };
// How high the feet are over where they left the ground, air seconds later. Less than 0 once they are below that, which only happens where the land has ledges, see level-rules.js.
const falls=(h, v, g, u) => { const top=(AIR.most+v)/g, w=Math.min(u,top); return h+v*w-g*w*w/2-AIR.most*(u-w); };
const TOP=JUMP.launch/JUMP.gravity, PEAK=JUMP.launch*TOP/2;
const speed=air => air<TOP?JUMP.launch-JUMP.gravity*air:Math.max(-AIR.most,-JUMP.fall*(air-TOP));
export const soar=(f, air=f.air) => { const free=t => t<=TOP?jumpArc(t).h:falls(PEAK,0,JUMP.fall,t-TOP); return f.dive<0||air<=f.dive?free(air):falls(free(f.dive),speed(f.dive),f.pull,air-f.dive); };
// How high the feet are, air seconds after leaving the ground. A jump attack turns into a dive on the way: f.dive is when, f.pull the gravity from then on. f.sink: how much lower the ground is here than where they left it.
export const height = (f, air=f.air) => air<0?0:Math.max(0,soar(f,air)+(f.sink||0));

// Of which type each attack of a player is, see attack-types.js.
const OURS=sorted({ combo:'slash1 slash2 slash3 punchR punchL', charged:'thrust charge2 charge3', charge:'sprintAttack dashAttack rollAttack', jump:'jumpAttack', shot:'throw', whirl:SPIN.move, critical:'critical' });
export function loadWeapons() {
  for (const id of WEAPON_IDS) {
    const w = WEAPON[id], s = { ...w, ...w.slashes }, type = s.set, a = { id, type, speed:s.speed, parried:s.parried, M:{} };
    ATTACKS.forEach((mv,i) => {
      const c = type==='sword' ? MOVES[mv] : EXTRA[type+'_'+mv], t = x => x==null ? null : x/s.speed;
      a.M[mv] = { clip:type==='sword' ? mv : type+'_'+mv, hit:t(c.hit), ahead:t(c.ahead), end:t(c.end), chain:t(c.chain), guard:t(c.guard), total:t(c.total), glint:t(c.glint),
        next:i<2 ? ATTACKS[i+1] : null, damage:s.damage[i], posture:s.posture[i], reach:s.reach[i], near:s.near[i], travel:s.reach[i]+c.ch.root.at(-1)[1],
        parry:c.side || PARRY[mv], heavy:i>1, speed:s.speed, clears:JUMP_CLEARS[id][i], root:c.ch.root.map(([x,y]) => [t(x),y]) };
    });
    for (const mv of CHARGES.slice(1)) { const clip = type==='sword' ? mv : type+'_'+mv, c = type==='sword' ? MOVES[mv] : EXTRA[clip]; a.M[mv] = { ...a.M.thrust, clip, root:c.ch.root.map(([x,y]) => [x/s.speed,y]) }; }
    SPECIALS.forEach((mv,i) => {
      const clip = type==='sword' ? mv : type+'_'+mv, c = EXTRA[clip], speed = c.jump ? 1 : s.speed, t = x => x==null ? null : x/speed, { damage, posture, reach } = [w.sprint,w.dash,w.roll,w.jump][i]; // a jump attack keeps the jump's own clock
      a.M[mv] = { clip, speed, hit:t(c.hit), end:t(c.end), chain:t(c.chain), guard:t(c.guard), total:t(c.total), next:mv==='rollAttack' ? 'slash3' : null, damage, posture, reach, near:s.near[0],
        travel:reach+c.ch.root.at(-1)[1], parry:c.side, heavy:!!c.heavy, root:c.ch.root.map(([x,y]) => [t(x),y]), clears:SPECIAL_CLEARS[mv][id], special:true };
    });
    a.M.throw = { clip:EXTRA[type+'_throw'] ? type+'_throw' : 'throw', speed:1, hit:THROW.release, end:THROW.release, chain:null, guard:THROW.act, total:EXTRA.throw.total,
      next:null, damage:s.throw.damage, posture:s.throw.posture, reach:0, near:0, travel:THROW[id].range, parry:'parryL', heavy:false, root:EXTRA.throw.ch.root };
    for (const [mv,next] of [['punchR','punchL'],['punchL','punchR']]) { const c = EXTRA['bare_'+mv], far = c.ch.root.at(-1)[1];
      a.M[mv] = { clip:'bare_'+mv, speed:1, hit:c.hit, end:c.end, chain:c.chain, guard:c.guard, total:c.total, next, damage:PUNCH.damage, posture:PUNCH.posture, reach:1.38-far,
        near:0, travel:1.38, parry:c.side, heavy:false, root:c.ch.root, punch:true }; }
    const c = EXTRA[type==='sword' ? 'critical' : type+'_critical'];
    a.M.critical = { clip:type==='sword' ? 'critical' : type+'_critical', speed:1, hit:c.hit, end:c.end, free:c.free, chain:null, guard:c.guard, total:c.total, next:null,
      damage:s.critical.damage, posture:0, reach:CRITICAL.from[id], near:0, travel:CRITICAL.from[id], parry:'parryL', heavy:true, root:c.ch.root, sure:true };
    const o = EXTRA[(type==='sword' ? '' : type+'_')+SPIN.move], q = x => x/s.speed;
    a.M[SPIN.move] = { clip:(type==='sword' ? '' : type+'_')+SPIN.move, speed:s.speed, hit:q(o.hit), end:q(o.end), turns:o.turns, turn:q(o.turn), chain:null, guard:q(o.guard),
      total:q(o.total), next:null, damage:s.damage[0], posture:s.posture[0], pause:SPIN.pause, reach:s.reach[0], near:0, travel:s.reach[0], parry:o.side, heavy:false, root:[[0,0]] };
    a.M[SPIN.move].hits = [0,1,2].map(i => ({ damage:s.damage[i], posture:s.posture[i], heavy:i===2 }));
    for (const mv in a.M) mark(a.M[mv],mv,OURS[mv],{ red:SPECIAL.unparryable.moves.includes(mv)||mv===SPIN.move });
    a.M.punch = a.M.punchR; // for the AI
    for (const mv in STRIKES[id]) if (a.M[mv]&&classOf(id).meets!=null) a.M[mv].meets = +(STRIKES[id][mv]+classOf(id).meets).toFixed(2);
    for (const mv in a.M) {
      const m = a.M[mv], rows = m.blade = BLADES[id][mv]||null, tips = m.turns&&rows ? Math.max(...rows.flatMap(r => [0,2].map(i => Math.hypot(r[i],r[i+1]))))/100+RULES.radius : 0;
      if (tips) m.reach=m.travel=tips; const edge = Math.asin(RULES.radius/Math.max(1,m.reach)), at = rows ? rows.map(r => Math.atan2(r[2],r[3])) : [0];
      m.arc = [Math.min(...at)-edge,Math.max(...at)+edge]; } // arc: roughly how wide it is, for the inspect mode
    ARMS[id] = a;
  }
}

// ---------- packed input ----------
// loose means not locked on: yaw is then where the player's camera looks, and directions are counted from that.
// The number has two halves. The lower 32 bits hold what every fight needs, and are full; with bit 31 set that half counts as negative. Everything that works on bits (n & 1) sees only this half.
// The upper half, 21 bits, is for what came later: which tool, item or emote is used, and more weapons and maps. It is 0 for as long as nobody uses any of that, and then the number is what it was before there was an upper half. All 53 bits together are as many as a number can hold exactly.
// Weapon and map share five of the lower bits (3 to 5, 30 and 31) as one number, map * 3 + weapon, for the first three weapons and ten maps. How many times three and ten go into the rest is in the upper half.
// tool, item, emote: 0 for none, 1 to 31. tool and item: which of a player's items they use, by its number in items.js. Nothing uses emote yet. Chests, levers and the like go by the number for the map, see read in main.js.
// soft marks an AI block that can't parry. It is the lowest bit of yaw, which means nothing while loose is off, and the AI is always locked on.
// foe is the fighter someone is locked on to when there are several (brawl.js). It uses the next five bits of yaw, as foe + 1; 0 leaves the choice to the rules.
const FEW={ weapons:3, maps:10 }, HALF=2**32;
export const MOST={ weapons:24, maps:80, tools:31, items:31, emotes:31 }; // so many fit; of the first three one more than the highest number. On Scout Island, where the map never changes, the numbers past the last map are buttons too
// The free camera and the reticle in the middle of the screen. side: how far the camera stands to the right of the fighter, in metres. far: attacks cross the middle of the screen this far ahead when no enemy is there.
// least: never nearer than this. wide: an enemy this close to the line through the middle of the screen counts as aimed at, and fades out over fade more metres.
export const SIGHT = { side:1.2, far:10, least:1.7, wide:1, fade:1 };
export const BTN = { attack:1, block:2, rematch:4, dash:1<<16, roll:1<<17, jump:1<<18, sprint:1<<19, loose:1<<20 }, SOFT = 1<<21, YAWS = 512;
const choice = i => { const c=(i.map||0)%FEW.maps*FEW.weapons+(i.weapon||0)%FEW.weapons; return (c&7)<<3|(c>>3&3)<<30; }, chosen = n => Math.min(FEW.maps*FEW.weapons-1,(n>>3&7)|(n>>30&3)<<3);
// The upper half: weapons and maps three bits each, then tool, item and emote five bits each.
const later = i => ((i.weapon||0)/FEW.weapons&7) | ((i.map||0)/FEW.maps&7)<<3 | (i.tool&31)<<6 | (i.item&31)<<11 | (i.emote&31)<<16, upper = n => (n-(n|0))/HALF;
// A number from outside, brought into the shape that pack gives: nothing beyond the two halves.
export const tidied = n => Number.isSafeInteger(n)?(n|0)+(upper(n)&0x1fffff)*HALF:NEUTRAL;
// Where a jump attack comes down, asked for by Clarence: its weapon lands on one place, chosen as it begins, and nothing steers it afterwards. Locked on, that is where the enemy stands; with the free camera it is what is under the reticle, see aimLeap in aim.js.
// far: the longest dive, in metres, from a standing jump and from a sprint, and in between by the speed the jump began with. A run-up adds distance, chosen by Clarence. speed: the fastest, in metres a second, so the later the button is pressed, the shorter the dive. tip: how far ahead of the fighter each weapon meets the floor. waits: for how many seconds after the start the place can still come in. Online a player's buttons count a few ticks after they are read. most: the furthest the buttons can carry.
export const PLUNGE = { far:[2.5,4.5], speed:11, tip:each(w => w.jump.tip), waits:.13, most:8 };
export const tipOf = f => Math.min(PLUNGE.tip[f.w]??1.6,ARMS[f.w].M.jumpAttack.reach-.25);
// How many steps a jump attack has left before its blow, t on its clip, and how far it can dive in them.
export const fallsFor = (f, t=f.t) => Math.max(1,Math.round((ARMS[f.w].M.jumpAttack.hit-Math.min(t,SPECIAL.dive.from))/STEP)),
  divesTo = f => PLUNGE.far[0]+(PLUNGE.far[1]-PLUNGE.far[0])*Math.min(1,f.leap/SPRINT.forward), dives = (f, t) => Math.min(divesTo(f),PLUNGE.speed*fallsFor(f,t)*STEP);
// The place goes through the buttons as dive, the metres to travel, with yaw as the direction from the fighter. All the bits are taken, so the numbers for walking carry it, and dash, roll and jump all down at once say so. Such a tick presses and walks nothing.
const diving = i => { const n=Math.round(Math.max(0,Math.min(PLUNGE.most,i.dive))/PLUNGE.most*960); return { ...i, forward:(Math.floor(n/31)-15)/15, side:(n%31-15)/15, dash:true, roll:true, jump:true }; },
  DIVES=BTN.dash|BTN.roll|BTN.jump|BTN.loose;
const axis = v => Math.round(Math.max(-1,Math.min(1,v||0))*15)+15; // 0 to 30
const packed = i => (i.attack?1:0) | (i.block?2:0) | (i.rematch?4:0) | choice(i) | axis(i.forward)<<6 | axis(i.side)<<11 | (i.dash?BTN.dash:0) | (i.roll?BTN.roll:0) | (i.jump?BTN.jump:0) | (i.sprint?BTN.sprint:0) | (i.loose?BTN.loose|(Math.round((i.yaw||0)/(2*Math.PI)*YAWS)&YAWS-1)<<21:(i.soft?SOFT:0)|((i.foe??-1)+1&31)<<22);
const whole = i => packed(i)+later(i)*HALF;
export const pack = i => whole(i.dive>=0&&i.loose?diving(i):i.dash&&i.roll&&i.jump?{ ...i, roll:false, jump:false }:i); // whoever really holds all three keys dashes, as always
export const NEUTRAL = pack({});
// How far upwards a throw is aimed. There is no room left among the buttons, so while the weapon is drawn back the two numbers for walking, which do nothing then, carry it. most: the steepest throw, radians.
export const LOFT = { most:1.1, least:1.4, steps:480 }; // least: the steepest throw downwards. steps: how finely each way is divided; the middle is level
export const loft = angle => {
  const a=Math.max(-LOFT.least,Math.min(LOFT.most,angle||0)), n=Math.round(a/(a<0?LOFT.least:LOFT.most)*LOFT.steps)+LOFT.steps;
  return { forward:(Math.floor(n/31)-15)/15, side:(n%31-15)/15 }; };
export const lofted = i => { const n=((Math.round(i.forward*15)+15)*31+Math.round(i.side*15)+15)/LOFT.steps-1; return n*(n<0?LOFT.least:LOFT.most); };
// What a player is taken to do before any of their buttons are known: stand still. The map must stay as it is, or the fight would jump to another one and back.
export const unknown = idle => pack({ map:unpack(idle).map });
const unpack = n => { const i=opened(n); return (n&DIVES)===DIVES?{ ...i, dive:((n>>6&31)*31+(n>>11&31))/960*PLUNGE.most, forward:0, side:0, dash:false, roll:false, jump:false }:i; };
const opened = n => ({ attack:!!(n&1), block:!!(n&2), rematch:!!(n&4), map:Math.floor(chosen(n)/FEW.weapons)+(upper(n)>>3&7)*FEW.maps, weapon:(chosen(n)%FEW.weapons+(upper(n)&7)*FEW.weapons)%WEAPON_IDS.length,
  tool:upper(n)>>6&31, item:upper(n)>>11&31, emote:upper(n)>>16&31,
  forward:(Math.min(30,n>>6&31)-15)/15, side:(Math.min(30,n>>11&31)-15)/15, dash:!!(n&BTN.dash), roll:!!(n&BTN.roll), jump:!!(n&BTN.jump), sprint:!!(n&BTN.sprint),
  loose:!!(n&BTN.loose), yaw:(n>>21&YAWS-1)/YAWS*2*Math.PI, soft:!(n&BTN.loose)&&!!(n&SOFT), foe:n&BTN.loose?-1:(n>>22&31)-1 });
// The AI's buttons as one number, so that a practice fight can be recorded and played again exactly.
export const thought = n => { const { attack, block, dash, roll, jump, sprint, forward, side, soft } = unpack(n); return { attack, block, dash, roll, jump, sprint, forward, side, soft }; };
// What to assume about a player whose next input has not arrived: they keep doing the same.
export const held = n => n;

// side: whose side they are on, see hostile. cause: what hurt them last, see death-clips.js.
export const fighter = (i, w, map) => ({ w, side:i?1:0, cause:'', x:i?FLOORS[map].spawn:-FLOORS[map].spawn, z:0, vx:0, vz:0, face:i?-Math.PI/2:Math.PI/2, health:RULES.health, posture:0, state:'free', t:0, move:'', landed:false,
  stopped:false, opening:false, rootWas:0, slide:0, held:false, heldFor:0, queued:-9, block:false, blockAt:-9, lastBlockAt:-9, window:RULES.parryWindow, guardUntil:-9,
  calmAt:-9, clip:'', clipT:0, hitFor:0, hitGuard:0, from:'', flash:9, begun:0, still:0, combo:0,
  leap:0, hard:false, aloft:false, off:false, onward:false, base:0, sink:0, due:0, skid:0, sunk:-1, sx:0, sz:0, // leap: how fast the jump began. hard: it ends in a deep landing. The rest is for land with ledges, see level-rules.js
  seeks:-1, span:0, spanV:0, aimed:false, // a jump attack, see PLUNGE. seeks: until when the place under the reticle can come in, or -1. span: steps left of the dive, spanV: its speed. aimed: it has its place
  keys:0, want:'', wantAt:-9, way:0, heading:0, coolAt:-9, lockUntil:-9, guardLock:-9, lockFor:0, riposteTill:-9, extra:0, extraWas:0, air:-1, dive:-1, pull:0, carry:0, carryFor:1, carryV:0, carryA:0, gap:99, slip:'', sprint:false, asked:false, backed:false, loose:false, aim:0, homing:false,
  // The weapon out of the hand. flyFor: seconds since it left, or -1; flyA, flyX, flyZ: which way it goes and from where; fall and
  // rest: where it stopped and where it lies, from restAt on; quietAt: the last hit blocked or parried; toss: the press was a throw; passed: how the other got out of its way.
  // stuck: the number of the fighter it killed and stays in, plus one, or 0; stuckY: how high above their feet it struck.
  armed:true, thrown:false, quietAt:-9, toss:false, flyFor:-1, flyA:0, flyP:0, flyK:0, lift:0, draw:0, drawFor:0, head:false, flyX:0, flyZ:0, fallX:0, fallZ:0, fallY:0, restX:0, restZ:0, restAt:-1, stuck:0, stuckY:0, passed:'' }); // keys: dash, roll and jump buttons now down; lockUntil and guardLock: when someone who was parried can act and block again; riposteTill, extra: until when the first attack after a parry steps further, and by how much; air: seconds since leaving the ground, or -1; carry: seconds left to brake what an attack took over from a dash, roll or dive, over carryFor seconds from speed carryV, going carryA; backed: struck from behind, from the start of that critical strike until they are over it; asked: the sprint button is down, which keeps a sprint going but only a new press starts one (the AI needs no double tap, so for it this is always false); gap and slip: how close this swing came and what it passed through

export const copyState = s => ({ ...s, wins:[...s.wins], again:[...s.again], f:s.f.map(f => ({...f})) });
// With more than two in a fight a pause holds only those it is about, while the fight's clock goes on for the others. So for each step that somebody is held, everything of theirs that is timed on that clock moves along. Without it the pause would eat into the time they have to riposte.
const MARKS=['queued','blockAt','lastBlockAt','guardUntil','calmAt','wantAt','coolAt','lockUntil','guardLock','riposteTill','quietAt'];
export const waits=f => { for (const k of MARKS) if (f[k]>=0) f[k]+=STEP; };

export class Sim {
  // opts: practice (weapon changes apply at once), endless (nobody loses health)
  constructor(opts={}) { this.opts = opts; this.events = []; this.s = null; this.begin([0,0],0); }
  begin(weapons, map) { this.s = { tick:0, now:0, freeze:0, phase:'count', t:0, winner:-1, last:-1, wins:[0,0], again:[false,false], map, f:weapons.map((w,i) => fighter(i,WEAPON_IDS[w%WEAPON_IDS.length],map)) }; }
  round(input) { const s=this.s; s.phase='count'; s.t=0; s.now=0; s.freeze=0; s.winner=-1; s.again=this.none(); s.f=this.lineup(input.map(i => i.weapon)); this.emit('round',0); }
  lineup(weapons) { return [0,1].map(i => fighter(i,WEAPON_IDS[weapons[i]],this.s.map)); }
  match(input) { this.s.wins=this.s.wins.map(() => 0); this.round(input); }
  emit(kind, by, data) { this.events.push({ kind, by, tick:this.s.tick, ...data }); }

  // What the boss fight (boss.js) and fights between several players (brawl.js) do differently.
  get goal() { return RULES.wins; }
  get fixed() { return !!this.opts.boss; } // the map belongs to the opponent
  full(f) { return RULES.posture; } // a full posture bar
  weak(f) { return f.health<RULES.hurtBelow; } // so little health left that posture comes back slowly
  blow(f, move) { const m=ARMS[f.w].M[move]; return m.turns?{ ...m, ...m.hits[this.rounds(f,m)] }:m; } // the attack that lands
  // How often a spin attack has been round already, from 0.
  rounds(f, m) { return Math.max(0,Math.min(m.turns-1,Math.floor((f.t-m.hit)/m.turn+1e-6))); }
  wide(foe) { return THROW.body; }
  owner(i) { return i; } // whose buttons move fighter i, or -1
  // The side fighter i is on, a number: whose round wins they fight for, whom they can hurt and whom they go for. In a duel each has their own. Against a boss and in the levels the players are 0 and the enemies 1; whoever else is 0 there helps the players.
  side(i) { return this.s.f[i].side; }
  hostile(i, j) { return this.side(i)!==this.side(j); }
  look(i) { return i; } // which of the view's colours fighter i wears
  facing(i) { return 1-i; } // the fighter i is up against
  away(f, foe) { return this.toward(f,foe)+Math.PI; } // which way someone hit slides
  none() { return [false,false]; } // nobody wants to fight again yet
  agreed(again) { return again[0]&&again[1]; } // to fight again
  still(i) { return this.s.freeze>0; } // is fighter i held by the pause of a blow?
  as(i, fn) { return fn(); } // asks something as fighter i, see boss.js
  kneelTill() { return CRITICAL.until; }
  // Seconds both stand still when an attack lands on a body or a guard. Whoever has no weight of their own, like a boss, keeps the plain pause.
  weight(f, m, blocked) { if (m.turns) return m.pause; if (m.weight) return blocked?m.weight.block:m.weight.hit+(m.heavy?IMPACT.weight.strong:0); const W=IMPACT.weight, id=m.punch?'bare':f.w; return blocked?W.block[id]||0:id in W.hit?hitPause(id,m.heavy):RULES.hitPause; }
  riposte(f, foe) { return riposteStep(f.w,this.dist()+foe.slide); }

  span() { return this.dist(); } // from middle to middle. dist can count from the outside of somebody big, see boss.js
  dist() { const [a,b]=this.s.f; return Math.hypot(a.x-b.x,a.z-b.z); }
  // How much room is left between a fighter standing here and the edge of the floor, measured square to the nearest wall.
  open(x, z) { const F=FLOORS[this.s.map]; return F.arena-(F.walls?Math.max(...NORMALS[F.walls].map(([a,b]) => x*a+z*b)):Math.hypot(x,z)); }
  move(f) { return ARMS[f.w].M[f.move]; }
  // Someone who was parried can do nothing until the winner's first attack has had time to land. That hit gives back the block,
  // but attacking, dodging and walking still wait for the lock to end, or for the red flash of the winner's attack, see spares. Landing a parry ends it early.
  locked(f) { return this.s.now<f.lockUntil-1e-6; }
  free(f) { return this.ready(f) && !this.locked(f); }
  ready(f) {
    return f.air<0 && (f.state==='free' || (f.state==='attack' && f.t>=this.move(f).guard) || (f.state==='hit' && f.t>=f.hitGuard) || (f.state==='recoil' && this.s.now>=f.guardLock-1e-6) || (!!MOBILE[f.state] && f.t>=MOBILE[f.state].block) || (f.state==='pickup' && f.t>=PICKUP.block)); }
  // Can this dash, roll or jump start now? Not during a parry; dash and roll share a wait.
  canMove(f, k) { return this.free(f) && f.state!=='pickup' && !(f.clip.startsWith('parry') && f.clipT<RULES.parryMove) && (k==='jump' || this.s.now>=f.coolAt); }
  guarding(f) { return f.armed && this.ready(f) && this.s.now>=f.guardLock-1e-6 && (f.block || this.s.now<f.guardUntil); }

  // a and b are packed inputs, or a is a list with one for each player. think, if given, is the AI: it is asked before every half tick and plays fighter 1.
  tick(a, b, think) {
    const s=this.s, input=(Array.isArray(a)?a:[a,b]).map(unpack);
    s.tick++;
    // The host's map choice. A change starts the duel again from round 1.
    const map=Math.min(MAP_IDS.length-1,input[0].map); if (!this.fixed && map!==s.map) { s.map=map; this.match(input); this.emit('map',0); return; }
    if (s.phase==='over') { s.again=s.again.map((x,i) => x||input[i].rematch); if (this.agreed(s.again)) { this.match(input); return; } }
    if (this.opts.practice) s.f.forEach((f,i) => { const n=this.owner(i); if (n<0) return; const w=WEAPON_IDS[input[n].weapon]; if (f.w!==w && f.state==='free') { f.w=w; f.queued=-9; this.rearm(f); } });
    for (let k=0;k<SUB;k++) { if (think) { Object.assign(input[1],think()); s.f[1].asked=false; } const still=!this.opts.pair&&s.freeze>0; this.step(input); if (!still) this.ails(); }
    s.t+=TICK;
    if (s.phase==='count' && s.t>=RULES.count) { s.phase='fight'; s.t=0; this.emit('go',0); }
    else if (s.phase==='end' && s.t>=this.pausing) { if (s.wins.some(w => w>=this.goal)) { s.phase='over'; s.t=0; s.again=this.none(); this.emit('over',s.last); } else this.round(input); }
  }
  step(input) {
    const s=this.s, idle=s.phase!=='fight', f=s.f;
    f.forEach(q => { q.flash+=STEP; });
    if (s.freeze>0) { s.freeze-=STEP; f.forEach((q,i) => this.buttons(q,input[i],idle)); return; }
    s.now+=STEP;
    f.forEach((q,i) => this.buttons(q,input[i],idle));
    f.forEach((q,i) => this.advance(q,f[1-i],input[i],idle));
    this.separate();
    // Both blades are checked before either result is applied, so two hits in the same step trade.
    if (s.phase==='fight') { const lands=f.map(q => this.lands(q)&&this.deals(q)); lands.forEach((mv,i) => { if (mv) this.resolve(i,mv); }); f.forEach((q,i) => this.missed(q,i)); }
    f.forEach((q,i) => this.fly(i)); if (s.phase==='fight') this.finish();
  }
  buttons(f, i, idle) {
    if (idle) { f.held=i.attack; f.block=false; f.queued=-9; f.opening=false; f.want=''; f.keys=i.dash|i.roll<<1|i.jump<<2; f.sprint=false; f.asked=!!i.sprint; return; }
    if (i.attack && !f.held) { f.queued=this.s.now; f.heldFor=0; f.toss=i.block&&this.throws(f); if (f.state!=='attack') f.lift=f.draw=f.drawFor=0; }
    if (this.lofts(f,i)) f.lift=lofted(i);
    if (this.plunges(f,i)&&i.dive>=0) this.dives(f,i.yaw,i.dive);
    if (i.attack) f.heldFor+=STEP;
    f.held=i.attack; if (!f.held) f.opening=false; // letting go makes it a tap, even if the button is pressed again
    if (i.block && !f.block) {
      // soft is only used by the AI: that block can never count as a parry
      f.window = i.soft ? -1 : this.s.now-f.lastBlockAt<RULES.mashGap ? RULES.mashedWindow : RULES.parryWindow;
      f.blockAt=f.lastBlockAt=this.s.now; f.guardUntil=this.s.now+f.window; // a quick tap still covers the parry window
    }
    f.block=i.block;
    const dart=!!i.sprint; if (!dart) f.sprint=false; else if (!f.sprint && !f.asked && this.walks(f)) { f.sprint=true; this.waive(f); this.emit('sprint',this.s.f.indexOf(f),{ way:this.way(i) }); } f.asked=dart;
    const keys=i.dash|i.roll<<1|i.jump<<2, fresh=keys&~f.keys; f.keys=keys; // only a new press counts, and the direction is the one held at that moment
    if (fresh) { f.want=fresh&1?'dash':fresh&2?'roll':'jump'; f.wantAt=this.s.now; f.way=this.way(i); }
  }
  // Do the numbers for walking say how far up the throw goes? Only with the free camera, until the weapon leaves the hand. Dash, roll and jump still need their direction.
  lofts(f, i) { return f.state==='attack'&&f.move==='throw'&&f.armed&&!!i.loose&&!i.straight&&!(i.dash||i.roll||i.jump); }
  // Is a jump attack still waiting for its place? Only with the free camera.
  plunges(f, i) { return f.state==='attack'&&f.move==='jumpAttack'&&f.air>=0&&!f.aimed&&f.t<ARMS[f.w].M.jumpAttack.hit&&this.s.now<=f.seeks&&!!i.loose&&!i.straight; }
  // The jump attack gets its direction and the metres to travel, and goes exactly there before the blow falls.
  dives(f, dir, want) { const n=fallsFor(f), go=Math.max(0,Math.min(want,dives(f))); Object.assign(f,{ aimed:true, seeks:-1, face:dir, span:n, spanV:go/(n*STEP) }); }
  tall(foe) { return foe.giant?5.4:1.9; } // how high somebody is to a weapon that flies over them
  // Would attack throw the weapon now? Block has to be up for a while, and not have stopped anything just before, because then attack hits back.
  throws(f) { return f.armed && f.block && f.state==='free' && this.guarding(f) && this.s.now-f.blockAt>=THROW.held-1e-6 && this.s.now-f.quietAt>=THROW.quiet; }
  // How much higher the ground is at a place than where f threw the weapon from. Level in the arenas; the levels say, see level-rules.js.
  under(f, x, z) { return this.liesAt(f,x,z)-this.liesAt(f,f.flyX,f.flyZ); }
  // For aiming, see aim.js. liesAt: how high the ground is there for f. airy: can a weapon that f throws fly over this place? quarry: whom fighter i's weapon could strike. bulk: how wide and how high fighter j is to it. number: which one of all this fighter is.
  liesAt(f, x, z) { return 0; }
  airy(f, x, z) { return this.open(x,z,f)>0; }
  quarry(i) { const j=i===1?0:1, foe=this.s.f[j]; return foe.state==='dead'||this.immune(foe)?[]:[j]; }
  bulk(j) { const foe=this.s.f[j]; return { wide:this.wide(foe), tall:this.tall(foe) }; }
  number(foe) { return (this.all||this.s.f).indexOf(foe); }
  // The angle at which a throw that is not aimed by hand goes for the enemy's chest.
  chest(f, foe) {
    const d=Math.max(1.5,Math.hypot(foe.x-f.x,foe.z-f.z)-THROW.ahead);
    return Math.max(-LOFT.least,Math.min(LOFT.most,Math.atan2(this.under({ ...f, flyX:f.x, flyZ:f.z },foe.x,foe.z)+height(foe)+THROW.chest*this.tall(foe)-THROW.height,d))); }
  // A weapon that has lain on the floor for THROW.back seconds is in its owner's hand again, and gone from the floor.
  returns(f) { if (f.armed||f.restAt<0||this.s.now<f.restAt+THROW.back||f.state!=='free'||f.health<=0) return; this.rearm(f); this.emit('return',this.s.f.indexOf(f)); }
  rearm(f) { f.armed=true; f.flyFor=f.restAt=-1; f.stuck=0; f.toss=false; }
  way(i) { return i.forward||i.side ? (Math.round(Math.atan2(i.side,i.forward)/(Math.PI/4))+8)%8 : 4; }
  walks(f) { return f.air<0 && !this.locked(f) && !MOBILE[f.state] && (f.state==='free' || (this.free(f) && f.state!=='attack' && f.state!=='pickup')); }
  // The sure hit after a parry is only for the normal first attack. A winner who does something else gives the other their block back.
  waive(f) { if (this.s.now>=f.riposteTill) return; f.riposteTill=-9; const q=this.prey(f); if (q) q.guardLock=-9; }
  // Whom this fighter parried last.
  prey(f) { return this.s.f[1-this.s.f.indexOf(f)]; }
  // A block is no help against an attack that flashes, so from its flash on whoever was parried can move again, in time to dodge it, or to parry a yellow one.
  spares(f) { const m=this.move(f); if (!warns(f)||f.landed||f.move!=='jumpAttack'&&f.t<m.hit-SPECIAL.unparryable.flash.before*tempo(f)-1e-6) return;
    const q=this.prey(f); if (q&&!q.giant&&q.state==='recoil'&&this.locked(q)) q.lockUntil=q.guardLock=this.s.now; }
  strides(f) { return RULES.run; } // how fast f goes without sprinting, in metres a second
  // Sprinting forwards, or at most diagonally, and up to speed. ang is which way is forwards.
  rushing(f, ang) { const v=Math.hypot(f.vx,f.vz); return f.sprint && v>=SPECIAL.sprintSpeed && f.vx*Math.sin(ang)+f.vz*Math.cos(ang)>=v*Math.cos(Math.PI*.28); }
  // Which way the player holds, as a direction on the ground, or [0, 0]. ang is which way is forwards.
  held(i, ang) { const n=Math.hypot(i.forward,i.side); return n<.2?[0,0]:[(Math.sin(ang)*i.forward-Math.cos(ang)*i.side)/n,(Math.cos(ang)*i.forward+Math.sin(ang)*i.side)/n]; }
  // The feet leave the ground.
  lifts(f, i, idle) {
    f.air=0; f.hard=false; f.sink=f.skid=0; const v=Math.hypot(f.vx,f.vz), [x,z]=idle?[0,0]:this.held(i,i.loose?i.yaw:this.toward(f,this.s.f[1-this.s.f.indexOf(f)]));
    if ((x||z)&&v<AIR.hop) { f.vx=x*AIR.hop; f.vz=z*AIR.hop; } f.leap=Math.max(v,x||z?AIR.hop:0); }
  downs(f) { return f.dive<0?f.air>=JUMP.land-JUMP.leave-1e-6:height(f)<=0; } // are they back on it?
  hangs(f) { return false; } // does a jump's clip wait, because the ground is further down?
  leaping(f) { return f.state==='jump' ? f.t<JUMP.land : f.move==='jumpAttack'&&f.air>=0; }
  // Which attack the button gives now, or '' if it has to wait. A press in a dash, roll or early jump is kept until its attack can start.
  strike(f, aim, ang=aim) {
    if (f.block&&f.queued<f.blockAt) return '';
    if (f.state==='pickup') return ''; const from=f.armed&&SPECIAL.from[f.state], now=this.s.now;
    if (f.queued>=0 && this.kneels(f,this.s.f[1-this.s.f.indexOf(f)],aim)) { const m=f.state==='attack'&&this.move(f); // a press during an earlier attack is kept for this
      if (from?f.t>=from-1e-6:m?f.t>=(m.next?m.chain:m.guard)-1e-6:this.free(f)&&!(MOBILE[f.state]&&f.t<MOBILE[f.state].act)&&f.queued>now-RULES.buffer) return 'critical'; }
    if (from) return f.queued>=0 && f.t>=from-1e-6 ? f.state+'Attack' : '';
    if (f.armed && f.state==='jump' && f.air>=0) return f.queued>=0 && f.t>=SPECIAL.press[0]-1e-6 && f.t<=SPECIAL.press[1]+1e-6 ? 'jumpAttack' : '';
    if (!this.free(f) || (MOBILE[f.state]&&f.t<MOBILE[f.state].act) || f.queued<=now-RULES.buffer) return '';
    return !f.armed ? 'punchR' : f.toss ? 'throw' : this.rushing(f,ang) ? 'sprintAttack' : 'slash1';
  }
  // Is the enemy on one knee, or with their back turned, near enough and in front? Then attack is a critical strike, which can no longer miss once it has started.
  kneels(f, foe, ang) {
    return f.armed && f.air<0 && (foe.state==='stagger' ? !foe.backed && foe.t<=this.kneelTill()+1e-6 && this.dist()<=CRITICAL.from[f.w] : this.backs(f,foe)) && Math.cos(this.toward(f,foe)-ang)>=Math.cos(CRITICAL.angle*Math.PI/180); }
  // Is fighter f close behind this enemy? Not out of the first part of a dash or roll: those have attacks of their own.
  backs(f, foe) { return !(MOBILE[f.state]&&f.t<MOBILE[f.state].act) && this.exposed(foe) && this.dist()<=BACKSTAB.from[f.w] && this.off(foe,f)>=Math.PI-BACKSTAB.behind; }
  // Can someone be struck from behind now? Not while they dodge, are in the air or on the floor, or are still reeling from another blow.
  exposed(foe) { return ['free','attack','pickup'].includes(foe.state) && foe.air<0 && foe.move!=='jumpAttack' && !whirling(foe) && !this.immune(foe); }
  // Whom fighter i would land a critical strike on by pressing attack now, or -1. ang: which way is forwards for them. The red circle shows it.
  marked(i, ang) { return this.as(i,() => { const f=this.s.f[this.opts.brawl||this.opts.pair?0:i]; return this.poised(f)?this.victim(f,ang):-1; }); }
  victim(f, ang) { const i=this.s.f.indexOf(f); return this.kneels(f,this.s.f[1-i],ang)?1-i:-1; }
  poised(f) { return this.s.phase==='fight' && !this.locked(f) && (f.state==='free' || f.state==='attack'&&!this.immune(f) || f.state==='dash' || f.state==='roll'); }
  // They can do nothing from here on until it has landed.
  seize(foe) { this.set(foe,'stagger',{ backed:true, block:false, guardUntil:-9, queued:-9, want:'', clip:'', slide:0, sprint:false, carry:0, vx:0, vz:0 }); }
  // Only losing the last of their health stops someone in a jump attack or a spin attack, until the weapon can no longer hit.
  steady(f) { return f.state==='attack'&&f.move==='jumpAttack'&&f.t<SPECIAL.steady.jumpAttack.until-1e-6||whirling(f); }
  executes(f) { return f.state==='attack'&&f.move==='critical'; }
  // From the first moment of a critical strike to the end of its animation nothing can touch whoever does it: no attack, no thrown weapon, no grab. Asked for by Clarence. Not to be overridden: executes can be narrower.
  immune(f) { return f.state==='attack'&&f.move==='critical'; }
  // How much of the way out of each other a has to go. Nobody shoves someone who can't be touched, only the one they strike holds them off.
  yields(a, b, usual) { const holds=(f,g) => this.immune(f)&&!this.immune(g)&&g.state!=='stagger'&&g.state!=='hit'; return holds(a,b)?0:holds(b,a)?1:usual; }
  toward(f, foe) { return Math.atan2(foe.x-f.x,foe.z-f.z); }
  off(f, foe) { const a=this.toward(f,foe)-f.face; return Math.abs(Math.atan2(Math.sin(a),Math.cos(a))); } // how far to the side of f the other fighter is
  // The camera looks past the fighter's right shoulder, so an attack has to go a little to the right of the camera's direction to end up at the reticle, in the middle of the screen: more for an enemy close by than for one far off.
  // This is the direction from the fighter, for a camera that looks along yaw. foe: whoever is nearest to the reticle.
  sight(f, foe, yaw, side=SIGHT.side) { return yaw-Math.atan2(side,this.depth(f,foe,yaw,side)); }
  // How far ahead of the fighter the thing under the reticle is.
  depth(f, foe, yaw, side=SIGHT.side) {
    const x=foe.x-f.x, z=foe.z-f.z, s=Math.sin(yaw), c=Math.cos(yaw), ahead=x*s+z*c, beside=Math.abs(z*s-x*c-side)-(this.wide(foe)-THROW.body); if (ahead<=0||foe.state==='dead') return SIGHT.far;
    const u=Math.max(0,Math.min(1,(beside-SIGHT.wide)/SIGHT.fade)), on=(1-u*u*(3-2*u))*Math.min(1,ahead/.5); return 1/(on/Math.max(SIGHT.least,ahead)+(1-on)/SIGHT.far); }
  // The direction to send for a camera that stands somewhere else than SIGHT.side, on an upright phone or with a hill behind the player, so that attacks still end up at the reticle.
  trued(f, foe, yaw, side) { const way=this.sight(f,foe,yaw,side); let to=yaw; if (Math.abs(side-SIGHT.side)>1e-3) for (let n=0;n<6;n++) to=way+Math.atan2(SIGHT.side,this.depth(f,foe,to)); return to; }
  // Where a fighter's attacks and guard point, for these buttons. straight: along yaw itself, there is no camera behind it. A throw has been aimed from the fighter already, by aim.js.
  heads(f, foe, i) { return !i.loose?this.toward(f,foe):i.straight||i.dive>=0||this.lofts(f,i)?i.yaw:this.sight(f,foe,i.yaw); }
  // Is the enemy close enough to this direction, the one to the reticle, for an attack to turn to them? The ring turns gold by the same rule.
  aims(f, foe, yaw) { const a=this.toward(f,foe)-yaw, front=Math.cos(a); return front>=Math.cos(RULES.aimArc) || front>0&&Math.abs(Math.sin(a))*this.dist()<=RULES.aimLine; }
  // Where an attack goes: to the enemy if they are near the aim or were just parried, otherwise exactly to the reticle. Throws get no help.
  goes(f, foe, ang) { return f.homing||f.move!=='throw'&&this.aims(f,foe,ang) ? this.toward(f,foe) : ang; }
  // Does the weapon touch the enemy? Straight ahead that is a matter of reach. To the side it has to pass through them.
  touches(f, foe, m) {
    if (this.dist()>m.reach || f.t>m.end+1e-6) return false; const x=foe.x-f.x, z=foe.z-f.z, s=Math.sin(f.face), c=Math.cos(f.face), left=x*c-z*s, ahead=x*s+z*c;
    if (!m.turns && ahead>0 && Math.abs(left)<=RULES.radius) return f.t>=(m.ahead??m.hit)-1e-6;
    const row=f.t>=m.hit-1e-6&&m.blade?.[Math.min(m.blade.length-1,Math.round((f.t-m.hit)/STEP))]; if (!row) return false;
    for (let k=0;k<row.length;k+=4) {
      const ax=row[k]/100, az=row[k+1]/100, dx=row[k+2]/100-ax, dz=row[k+3]/100-az, u=Math.max(0,Math.min(1,((left-ax)*dx+(ahead-az)*dz)/(dx*dx+dz*dz||1)));
      if (Math.hypot(left-ax-dx*u,ahead-az-dz*u)<=RULES.radius) return true; }
    return false; }
  turn(f, to, most) { const d=Math.atan2(Math.sin(to-f.face),Math.cos(to-f.face)); f.face+=Math.max(-most,Math.min(most,d)); }
  start(f, move) {
    const foe=this.s.f[1-this.s.f.indexOf(f)], after=move==='slash1'&&this.s.now<f.riposteTill, away=(foe.x-f.x)*f.vx+(foe.z-f.z)*f.vz<0;
    if (f.loose&&move==='jumpAttack') f.face=this.aims(f,foe,f.aim)?this.toward(f,foe):f.aim; // its time to turn has passed
    if (after&&away) f.vx=f.vz=0; // sliding back would use up the step
    const back=move==='critical'&&foe.state!=='stagger'; if (move==='critical') { f.face=this.toward(f,foe); f.vx=f.vz=0; if (back) this.seize(foe); }
    const extra=after?this.riposte(f,foe):move==='critical'?criticalStep(f.w,this.dist()+foe.slide,curve(ARMS[f.w].M.critical.root,ARMS[f.w].M.critical.hit)):0;
    if (move==='sprintAttack') f.vx=f.vz=0; // its own travel replaces the slide
    f.carry=0;
    if (move==='dashAttack'||move==='rollAttack') {
      const k=f.state, v=(curve(PATH[k],f.t)-curve(PATH[k],f.t-STEP))/STEP; this.brake(f,v,f.heading,SPECIAL.carry[k]*(Math.cos(f.heading-f.face)<-1e-6?SPECIAL.carry.away:1)); }
    Object.assign(f,{ state:'attack', move, t:move==='jumpAttack'?Math.min(f.t,SPECIAL.dive.from):0, landed:false, stopped:false, queued:-9, rootWas:0, block:false,
      guardUntil:-9, clip:'', want:'', gap:99, slip:'', extra, extraWas:0, riposteTill:-9, homing:after||move==='critical' });
    f.begun=f.t; f.still=0; f.span=0; f.seeks=-1; f.aimed=false;
    if (move==='jumpAttack') { if (f.loose) f.seeks=this.s.now+PLUNGE.waits; else if (foe.state!=='dead') this.dives(f,this.toward(f,foe),this.dist()-tipOf(f)); }
    this.emit('swing',this.s.f.indexOf(f),{ move, since:f.t, ...(back&&{ back }) }); }
  brake(f, v, a, time) { f.carry=f.carryFor=time; f.carryV=v; f.carryA=a; }
  spans(f) { return 1; } // how far a dash or roll goes, as a share of the fighters'. A mob's step aside is shorter
  leave(f, k, ang) {
    this.waive(f); f.heading=ang-f.way*Math.PI/4; f.face=ang; this.set(f,k,{ want:'', queued:-9, rootWas:0, block:false, guardUntil:-9, clip:'', slide:0 });
    this.emit(k,this.s.f.indexOf(f),{ way:k==='jump'?-1:f.way }); }
  set(f, state, extra) { if (!['stagger','hit','dead'].includes(state)) f.backed=false; f.state=state; f.t=0; f.move=''; if (extra) Object.assign(f,extra); }
  advance(f, foe, i, idle) {
    const s=this.s, me=s.f.indexOf(f), M=ARMS[f.w].M; if (stands(f)) f.still+=STEP; else if (!this.hangs(f)) f.t+=STEP*tempo(f)/(f.hard&&f.state==='jump'?AIR.heavy:1); f.clipT+=STEP;
    if (f.state==='attack') { let m=M[f.move];
      // The throw waits, drawn back, for as long as the button is held, and gathers strength.
      if (f.move==='throw'&&f.armed&&f.held&&f.t>=THROW.draw.at&&f.t<THROW.release&&f.drawFor<THROW.draw.most) { f.t=THROW.draw.at; f.drawFor+=STEP; f.draw=Math.min(1,f.drawFor/THROW.draw.full); }
      // Tap or hold, for all three attacks of the combo: the first 0.15 s is shared, then a button still held turns the attack into the charged one.
      if (f.opening && CHARGED[f.move] && f.t>=RULES.tapHold*tempo(f)) {
        f.opening=false; if (f.held && f.heldFor>=RULES.tapHold-1e-6) { f.move=CHARGED[f.move]; f.extra=0; m=M[f.move]; this.emit('charge',me,{ move:f.move }); } }
      if (m.next && f.t>=m.chain && f.t<m.guard && !this.kneels(f,foe,this.heads(f,foe,i)) && (f.queued>s.now-RULES.buffer||f.held&&(m.punch||f.queued>=0))) { f.combo++; this.start(f,m.next); f.opening=f.held; } // a new press that is still held waits for its turn
      else if (f.t>=m.total || (m.special||m.turns)&&f.t>=m.guard-1e-6&&!idle&&!this.locked(f)&&(i.block||i.forward||i.side)) this.set(f,'free'); // nobody has to wait for the end of these four
      if (f.move==='jumpAttack'&&f.air>=0&&f.dive<0&&f.t>=SPECIAL.dive.from-1e-6) {
        const late=f.air>SPECIAL.press[1]-JUMP.leave+.02, { h, v }=jumpArc(late?SPECIAL.dive.from-JUMP.leave:f.air), pull=diveGravity(h,v); f.pull=late?JUMP.fall:pull; f.dive=f.air;
        f.due=SPECIAL.dive.from+(v+Math.sqrt(v*v+2*pull*h))/pull; } // due: when on its clip the feet are down
      this.spares(f);
      // Each time round it can hit everyone once more.
      if (m.turns&&f.move===SPIN.move) for (let n=0;n<m.turns;n++) { const at=m.hit+n*m.turn; if (f.t>=at-1e-6&&f.t-STEP*tempo(f)<at-1e-6) { f.struck=0; this.emit('whirl',me,{ move:f.move, turn:n }); } }
      // For the view: when a falling weapon meets the floor, and when a critical strike's is pulled free again.
      const at=x => f.t>=x-1e-6&&f.t-STEP<x-1e-6;
        if (f.move==='jumpAttack'?at(IMPACT.jumpAttack.slam):f.move==='critical'&&WEAPON[f.w]?.critical.slams&&at(m.hit+.06)) this.emit('slam',me,{ move:f.move });
        if (f.move==='critical'&&at(m.free)) this.emit('pull',me); }
    else if (f.state==='recoil' && !this.locked(f)) this.set(f,'free');
    else if (f.state==='hit') { const r=STRUCK.includes(f.from)&&REACT[f.from];
      if (r) { const go=curve(r.ch.root,f.t); this.push(f,f.heading,go-f.rootWas); f.rootWas=go; } // thrown back once the weapon comes out
      if (f.t>=f.hitFor || r&&(f.t>=r.block&&f.block || f.t>=r.act&&(i.forward||i.side))) this.set(f,'free'); }
    else if (f.state==='stagger' && f.backed) { if (!this.executes(foe)) this.set(f,'free'); } // whoever struck them has left the fight
    else if (f.state==='stagger' && f.t>=RULES.stagger && !this.executes(foe)) { f.posture=0; this.set(f,'free'); }
    else if (f.state==='dash'||f.state==='roll') { const k=f.state, r=curve(PATH[k],f.t); this.push(f,f.heading,(r-f.rootWas)*this.spans(f)); f.rootWas=r; f.vx=f.vz=0; if (f.t>=MOBILE[k].total) this.set(f,'free'); }
    else if (f.state==='jump') {
      if (f.air<0&&f.t>=JUMP.leave&&f.t<JUMP.land-1e-6) this.lifts(f,i,idle);
      if (f.t>=JUMP.total||f.t>=JUMP.act&&!f.hard&&!idle&&(i.forward||i.side)) this.set(f,'free'); } // whoever keeps the direction held runs on a little sooner
    else if (f.state==='pickup') { if (!f.armed&&f.t>=PICKUP.grab) this.rearm(f); if (f.t>=PICKUP.total) this.set(f,'free'); }
    if (f.air>=0) {
      f.air+=STEP;
      if (this.downs(f)) {
        f.air=f.dive=-1; if (f.state==='jump') f.t=Math.max(f.t,JUMP.land); this.emit('land',me,f.hard?{ hard:true }:{});
        if (f.move==='jumpAttack'&&!f.landed) { this.brake(f,Math.hypot(f.vx,f.vz),Math.atan2(f.vx,f.vz),SPECIAL.carry.dash); f.vx=f.vz=0; } } } // someone hit in the air still has to come down
    const ang=i.loose?i.yaw:this.toward(f,foe), aim=this.heads(f,foe,i); f.loose=i.loose; f.aim=aim; // which way is forwards for the feet, and for the weapon
    if (!idle && f.want && s.now-f.wantAt<RULES.buffer && this.canMove(f,f.want)) this.leave(f,f.want,ang);
    if (f.state==='dash'||f.state==='roll') f.coolAt=s.now+RULES.coolDown; // so the wait starts when the move ends, however it ends
    if (!idle) { this.fetch(f); this.returns(f); }
    const strike=!idle&&f.state!=='dead'&&this.strike(f,aim,ang); if (strike) { f.combo=strike==='rollAttack'?2:1; f.opening=f.held&&strike==='slash1'; this.start(f,strike); }
    if (f.state==='attack'&&f.move==='throw'&&f.armed&&f.t>=THROW.release-1e-6) { if (!f.loose) f.lift=this.chest(f,foe); this.release(f); }
    // Posture drains after a quiet spell, but never while block is held.
    if (f.state!=='stagger' && !MOBILE[f.state] && !this.guarding(f) && !f.sprint && !SPECIALS.includes(f.move) && f.posture>0 && s.now-f.calmAt>RULES.recoverDelay)
      f.posture=Math.max(0, f.posture-(this.weak(f)?RULES.recoverHurt:RULES.recover)*STEP);
    // Fighters always face each other unless locked in an attack, a stagger or defeat. A dash or roll can go past the other
    // fighter, so it keeps its facing until it can block again and then turns.
    const past=f.state==='dash'||f.state==='roll', free=this.walks(f);
    if (f.sprint&&(idle||this.guarding(f)||!free&&f.state!=='jump')) f.sprint=false; // a jump carries the sprint through, anything else ends it
    if (f.backed) { if (f.state==='hit'&&f.t>=BACKSTAB[WEAPON_IDS.includes(f.w)?'back':'mob']) this.turn(f,aim,BACKSTAB.turn*STEP); }
    else if (f.state==='stagger'&&this.executes(foe)) this.turn(f,this.toward(f,foe),RULES.turn*STEP);
    else if (past) { if (f.t>=MOBILE[f.state].block) this.turn(f,aim,24*STEP); }
    else if (f.loose) {
      const w=free&&!idle&&(i.forward||i.side);
      if (this.guarding(f)||f.state==='attack'&&f.t<=this.steers(f)) this.turn(f,f.state==='attack'?this.goes(f,foe,aim):aim,RULES.face*STEP); else if (w) this.turn(f,ang-Math.atan2(i.side,i.forward),RULES.turn*STEP); }
    else if (f.state!=='stagger'&&f.state!=='dead'&&!(f.state==='attack'&&f.t>this.steers(f))) f.face=ang;
    let wx=0, wz=0;
    const whirls=whirling(f);
    if ((free||whirls)&&!idle) { let fw=i.forward, sd=i.side; const n=Math.hypot(fw,sd); if (n>1) { fw/=n; sd/=n; }
      const side=Math.max(0,Math.min(1,n?fw/Math.hypot(fw,sd)*Math.SQRT2:1)), top=whirls?SPIN.pace:this.guarding(f)?RULES.walk:f.sprint?SPRINT.other+(SPRINT.forward-SPRINT.other)*side:this.strides(f);
        wx=(Math.sin(ang)*fw-Math.cos(ang)*sd)*top; wz=(Math.cos(ang)*fw+Math.sin(ang)*sd)*top; }
    let pull=RULES.accel; const [ux,uz]=idle||f.state!=='jump'?[0,0]:this.held(i,ang);
    if (this.leaping(f)) {
      wx=f.vx; wz=f.vz;
      if ((ux||uz)&&f.air>=0&&f.skid<=0) {
        const top=Math.max(f.leap,AIR.hop); wx+=ux*AIR.steer*STEP; wz+=uz*AIR.steer*STEP; const v=Math.hypot(wx,wz); if (v>top) { wx*=top/v; wz*=top/v; } } } // the speed at take-off, with a little steering
    else if (!f.hard&&f.vx*ux+f.vz*uz>.5*Math.hypot(f.vx,f.vz)) pull=AIR.keeps; // a run goes on through the landing
    if (f.span>0) { if (f.state!=='attack'||f.move!=='jumpAttack'||f.air<0) f.span=0; else { f.vx=wx=Math.sin(f.face)*f.spanV; f.vz=wz=Math.cos(f.face)*f.spanV; } } // the dive to its place
    const dx=wx-f.vx, dz=wz-f.vz, d=Math.hypot(dx,dz), k=d?Math.min(1,pull*STEP/d):0; f.vx+=dx*k; f.vz+=dz*k;
    f.x+=f.vx*STEP; f.z+=f.vz*STEP; if (f.span>0&&!--f.span) f.vx=f.vz=0;
    if (f.carry>0) { if (f.state!=='attack'||f.landed) f.carry=0; else if (f.t>0) { const u=Math.min(STEP,f.carry); const on=f.carryV*(f.carry-u/2)/f.carryFor*u; this.push(f,f.carryA,Math.cos(f.carryA-f.face)*on>0?this.spaced(f,foe,on):on); f.carry=f.carry-u>1e-6?f.carry-u:0; } }
    if (f.state==='attack'&&!f.stopped&&!(f.landed&&M[f.move].special)) { const r=curve(M[f.move].root,f.t); let step=this.spaced(f,foe,r-f.rootWas); f.rootWas=r;
      this.push(f,f.face,step);
      if (f.extra) { const u=Math.max(0,Math.min(1,(f.t-.03)/(M[f.move].hit-(f.move==='critical'?.08:.06)))), e=f.extra*u*u*(3-2*u); this.push(f,f.face,e-f.extraWas); f.extraWas=e; } }
    if (f.slide>0) { const q=Math.min(f.slide,1.6*STEP); f.slide-=q; this.push(f,this.away(f,foe),q); }
  }
  // How far the step of an attack goes at this moment. It ends where the edge, the point or the blade meets the enemy (meets of the move, see weapon-classes.js) instead of carrying the fighter on until only the shaft or the fist does. Nobody is moved back for it: where a player stands is up to them.
  spaced(f, foe, step) { const at=this.move(f).meets; return step>0&&at&&!f.landed&&Math.cos(this.toward(f,foe)-f.face)>Math.SQRT1_2?Math.min(step,Math.max(0,this.dist()-at)):step; }
  steers(f) { return f.move==='jumpAttack'&&f.aimed?-1:f.move==='throw'?THROW.release:.3; } // how far into an attack it can still be aimed
  // ---------- the weapon out of the hand ----------
  release(f) { f.armed=false; f.thrown=true; f.toss=false; f.passed=''; f.flyFor=0; f.flyA=f.face; f.flyP=f.lift; f.flyK=f.draw; f.flyX=f.x; f.flyZ=f.z; f.restAt=-1; f.stuck=0; this.emit('release',this.s.f.indexOf(f)); }
  // It falls to a spot this far along its path, always where its owner can get to it.
  drops(f, along) {
    const sn=Math.sin(f.flyA), cs=Math.cos(f.flyA), c={ x:f.flyX+sn*along, z:f.flyZ+cs*along }, at=flight(f.w,f.flyFor,f.flyP,f.flyK); this.keep(c,THROW.inside);
    f.fallX=f.flyX+sn*at.along; f.fallZ=f.flyZ+cs*at.along; f.fallY=at.y; f.restX=c.x; f.restZ=c.z; f.restAt=this.s.now+THROW.fall; }
  fly(i) {
    const f=this.s.f[i]; if (f.flyFor<0||f.restAt>=0) return;
    const sn=Math.sin(f.flyA), cs=Math.cos(f.flyA), was=flight(f.w,f.flyFor,f.flyP,f.flyK); f.flyFor+=STEP; let now=flight(f.w,f.flyFor,f.flyP,f.flyK); if (this.meets(i,was.along,now)) return;
    const x=f.flyX+sn*now.along, z=f.flyZ+cs*now.along, down=now.y<=this.under(f,x,z)+THROW.rest.lie+1e-9||f.flyFor>8; // on the ground, which may be higher or lower than where it was thrown
    // It stops where it touches the ground, not where the step ends: a fast one covers a quarter of a metre in that time.
    if (down) {
      const over=(p,X,Z) => p.y-this.under(f,X,Z)-THROW.rest.lie, a=over(was,f.flyX+sn*was.along,f.flyZ+cs*was.along), b=over(now,x,z);
      if (a>0&&b<0) { f.flyFor-=STEP*b/(b-a); now=flight(f.w,f.flyFor,f.flyP,f.flyK); } }
    if (down||this.open(x,z,f)<=0) { this.emit('miss',i,{ move:'throw', through:f.passed }); this.drops(f,now.along+(down?THROW.skid:0)); }
  }
  // Does fighter i's flying weapon strike the enemy on this stretch of its way? was: how far it had come; now: where it is.
  meets(i, was, now) {
    const s=this.s, f=s.f[i], foe=s.f[1-i], sn=Math.sin(f.flyA), cs=Math.cos(f.flyA), dx=foe.x-f.flyX, dz=foe.z-f.flyZ, along=dx*sn+dz*cs, side=dx*cs-dz*sn;
    if (s.phase==='fight'&&foe.state!=='dead'&&!this.immune(foe)&&Math.hypot(along-Math.max(was,Math.min(now.along,along)),side)<=THROW.size+this.wide(foe)&&now.y-THROW.size<=this.under(f,foe.x,foe.z)+height(foe)+this.tall(foe)) {
      const feet=this.under(f,foe.x,foe.z)+height(foe), safe=MOBILE[foe.state]?.safe, over=foe.air>=0&&feet>=now.y+THROW.size;
      if (over||safe&&foe.t>=safe[0]-1e-6&&foe.t<=safe[1]+1e-6) f.passed=over?'jump':foe.state; else {
        const was=flight(f.w,f.flyFor-STEP,f.flyP,f.flyK), k=Math.max(0,Math.min(1,(along-was.along)/(now.along-was.along||1))), up=was.y+(now.y-was.y)*k-feet;
        f.head=up>=THROW.headFrom*this.tall(foe); const how=this.resolve(i,'throw'); f.head=false;
        if (foe.state==='dead') this.sticks(f,foe,up); else this.drops(f,along+THROW.rest[how]); return true; } }
    return false;
  }
  // It killed them and stays in their body, asked for by Clarence, until it is picked up there or comes back by itself. up: how high above their feet it struck.
  sticks(f, foe, up) { const c={ x:foe.x, z:foe.z }; this.keep(c,THROW.inside); f.stuck=this.number(foe)+1; f.stuckY=up; f.fallX=f.restX=c.x; f.fallZ=f.restZ=c.z; f.fallY=up; f.restAt=this.s.now; }
  // Only the owner can pick it up: by walking over it, or in passing with a roll.
  fetch(f) { if (f.armed||f.restAt<0||this.s.now<f.restAt||f.air>=0||this.locked(f)||Math.hypot(f.x-f.restX,f.z-f.restZ)>THROW.pick) return; const rolls=f.state==='roll'; if (!rolls&&f.state!=='free') return;
    if (rolls) this.rearm(f); else { this.set(f,'pickup',{ queued:-9, want:'', clip:'' }); f.vx=f.vz=0; } this.emit('pickup',this.s.f.indexOf(f)); }
  push(f, a, d) { f.x+=Math.sin(a)*d; f.z+=Math.cos(a)*d; }
  separate() { const [a,b]=this.s.f, d=this.dist()||.001, over=2*RULES.radius-d;
    if (over>0 && a.state!=='dead' && b.state!=='dead') { const ux=(b.x-a.x)/d, uz=(b.z-a.z)/d; // Someone dashing, rolling, jumping or lunging is stopped by the other fighter and doesn't shove them.
      const mover=f => !!MOBILE[f.state]||f.state==='attack', ma=mover(a), mb=mover(b), ka=this.yields(a,b,ma===mb?.5:ma?1:0), kb=1-ka; a.x-=ux*over*ka; a.z-=uz*over*ka; b.x+=ux*over*kb; b.z+=uz*over*kb; }
    for (const f of this.s.f) this.keep(f,0); }
  // Moves a point back to at least this far inside the edge of the floor.
  keep(p, inside) { const { arena, walls }=FLOORS[this.s.map], far=arena-inside;
    if (walls) { for (let n=0;n<2;n++) for (const [x,z] of NORMALS[walls]) { const over=p.x*x+p.z*z-far; if (over>0) { p.x-=over*x; p.z-=over*z; } } return; } // twice, so that a corner settles
    const r=Math.hypot(p.x,p.z); if (r>far) { p.x*=far/r; p.z*=far/r; } }
  lands(f) { if (f.state!=='attack'||f.landed||f.move==='throw') return false; const m=this.move(f); if (m.sure) return f.t>=m.hit-1e-6; return this.touches(f,this.s.f[1-this.s.f.indexOf(f)],m) && !this.dodged(f,m); }
  deals(f) { return f.move; } // the name of the blow that lands
  // A wide sweep gives ahead, when it reaches someone straight in front. Fighters face each other, so that is when it can hit.
  // Notes why a swing hit nobody, for the inspect mode and the fight log. It changes nothing in the fight.
  missed(f, i) { if (f.state!=='attack'||f.landed||f.gap<0||f.move==='throw'||f.move==='critical') return; const m=this.move(f), d=this.dist(), foe=this.s.f[1-i];
    if (f.t>=(m.ahead??m.hit)-1e-6 && f.t<=m.end+1e-6) { f.gap=Math.min(f.gap,d); if (d<=m.reach) f.slip=this.immune(foe)?'critical':this.dodged(f,m)?foe.state:f.slip||'wide'; }
    else if (f.t>m.end) { this.emit('miss',i,{ move:f.move, dist:f.gap, reach:m.reach, through:f.slip }); f.gap=-1; } }
  dodged(f, m) { const foe=this.s.f[1-this.s.f.indexOf(f)], safe=MOBILE[foe.state]?.safe; if (this.immune(foe)) return true; if (safe) return foe.t>=safe[0]-1e-6 && foe.t<=safe[1]+1e-6;
    if (foe.move==='jumpAttack') return foe.air>=0 && !!m.clears && height(foe)>=jumpArc(m.clears[1]-JUMP.leave+m.end-m.hit).h; // in a dive only while the feet are as high as the latest jump that clears it
    const clear=this.leaping(foe)&&m.clears, press=foe.t-(f.t-(m.ahead??m.hit))/tempo(f); return !!clear && press>=clear[0]-1e-6 && press<=clear[1]+1e-6; }
  resolve(i, move) { return this.infects(i,move,this.outcome(i,move)); }
  outcome(i, move) {
    const s=this.s, f=s.f[i], foe=s.f[1-i], m=this.blow(f,move), far=move==='throw', dist=far?Math.hypot(foe.x-f.flyX,foe.z-f.flyZ):this.dist(),
      pressed=s.now-foe.blockAt, window=foe.window, was=foe.state, jump=move==='jumpAttack'&&IMPACT.jumpAttack, sure=move==='critical', parry=pressed<=window,
      guards=this.guarding(foe)&&this.off(foe,far?{ x:f.flyX, z:f.flyZ }:f)<=RULES.guardArc, red=!!m.red, apart=far||!!m.ranged, toll=m.parried??ARMS[f.w].parried;
    if (!far) f.landed=true; // apart: whoever did it is out of reach of the one who parries
    const head=far&&f.head, damage=head?Math.round(m.damage*THROW.head):m.damage, cost=m.posture, posture=cost*RULES.blockCost;
    if (guards && !red && (parry||!m.yellow)) { // yellow: only a parry helps
      foe.calmAt=foe.quietAt=s.now; if (!apart&&(parry||!m.turns)) { f.stopped=true; f.vx=f.vz=0; }
      if (parry) {
        foe.lastBlockAt=-9; f.calmAt=s.now; f.posture+=toll; s.freeze=Math.max(s.freeze,RULES.parryPause);
        foe.clip=m.parry; foe.clipT=0; foe.lockUntil=foe.guardLock=-9; const broke=f.posture>=this.full(f);
        this.emit('parry',1-i,{ move, broke, dist, pressed, window, posture:toll }); if (!apart) f.slide=broke?.2:.25; // a thrower is too far away to be thrown back or caught
        if (broke) this.breaks(i); else if (!apart) {
          const lock=lockAfterParry(ARMS[foe.w].M.slash1.hit), till=s.now+lock; this.set(f,'recoil',{ from:m.parry, lockFor:lock, lockUntil:till, guardLock:till }); foe.riposteTill=till; } }
      else { foe.posture+=posture; foe.clip='jolt'; s.freeze=Math.max(s.freeze,this.weight(f,m,true)); foe.clipT=0; foe.slide=m.turns?SPIN.push:.15; const broke=foe.posture>=this.full(foe);
        this.emit('block',1-i,{ move, broke, dist, pressed, window, posture }); if (broke) this.breaks(1-i); }
      return parry?'parry':'block'; }
    if (!this.opts.endless) foe.health=Math.max(0,foe.health-damage);
    s.freeze=Math.max(s.freeze,sure?IMPACT.critical.pause:jump?jump.pause[f.w]:whirling(foe)?SPIN.pause:this.steady(foe)?SPECIAL.steady.jumpAttack.pause:this.weight(f,m));
    foe.flash=0;
    const steady=this.steady(foe), [dur,guard]=m.turns&&!m.heavy?[m.turn+SPIN.after,m.turn+SPIN.after]:m.punch?[RULES.light[1],RULES.light[1]]:m.heavy?RULES.heavy:RULES.light;
    if (m.special) f.vx=f.vz=0;
    // A clean hit costs posture too, but not in a stagger. In a jump attack that goes on, the bar stops just short of full.
    const before=foe.posture; if (!sure&&foe.state!=='stagger'&&foe.health>0) { foe.calmAt=s.now; foe.posture=Math.min(before+cost*RULES.hitCost,steady?Math.max(before,this.full(foe)-1):Infinity); }
    const broke=foe.posture>=this.full(foe)&&foe.state!=='stagger'&&foe.health>0;
    this.emit('hit',1-i,{ move, damage, heavy:m.heavy, dist, was, steady:steady&&foe.health>0, posture:foe.posture-before, broke, ...(guards&&{ guard:true }), ...(sure&&foe.backed&&{ back:true }), ...(head&&{ head:true }) });
    if (steady&&foe.health>0) return 'hit'; // it costs health, and the jump attack goes on
    foe.guardLock=-9; foe.vx=foe.vz=0;
    if (foe.health<=0) { foe.slide=0; this.set(foe,'dead',{ block:false }); return 'hit'; }
    if (sure) {
      const from=IMPACT.critical.hurt[f.w], r=REACT[from];
      if (!foe.backed) foe.posture=0; foe.slide=0; foe.heading=f.face+Math.PI; // it ends the stagger. heading is where the other faces, so that the clip's way back is away from the blow
      this.set(foe,'hit',{ hitFor:r.total, hitGuard:r.block, from, rootWas:0, lockUntil:s.now+r.act, queued:-9 }); return 'hit'; }
    if (foe.state==='stagger') return 'hit'; foe.backed=false;
    if (broke) { this.breaks(1-i); return 'hit'; }
    foe.slide=m.turns&&!m.heavy?SPIN.push:(m.weight?.push||IMPACT.weight.push[m.punch?'bare':f.w]||[.20,.30])[+!!m.heavy];
    this.set(foe,'hit',{ hitFor:dur, hitGuard:guard, from:jump?jump.hurt:m.heavy?'hitH':m.parry==='parryL'?'hitL':'hitR', queued:-9 }); return 'hit';
  }
  // ---------- status effects, see effects.js ----------
  most(f) { return f.most||RULES.health; } // full health
  unharmed(i) { return false; } // whether nothing can harm this fighter, as in God mode
  // What this attack leaves behind besides its damage, such as { poison:35 }. A block lets a part of it through, a parry nothing.
  gives(f, move) { return this.blow(f,move).gives; }
  infects(i, move, how) { const hurts=how==='hit'||how==='burn', G=(hurts||how==='block')&&this.gives(this.s.f[i],move); if (hurts) this.s.f[1-i].cause=this.blow(this.s.f[i],move).kind||''; for (const id in G||{}) this.affects(1-i,id,G[id]*(how==='block'?EFFECTS[id].blocked:1)); return how; }
  affects(i, id, much) { const f=this.s.f[i]; if (!much||this.unharmed(i)||f.state==='dead'||f.health<=0||!dose(f,much,id)) return false; this.emit(EFFECTS[id].tells.on,i); return true; }
  // What it does to fighter i in one step.
  sickens(i) {
    const f=this.s.f[i]; if (!touched(f)) return; if (f.state==='dead') return cure(f);
    for (const id in EFFECTS) {
      const damage=wears(f,STEP,this.most(f),id); if (!damage||f.health<=0||this.unharmed(i)||this.opts.endless) continue;
      f.health=Math.max(0,f.health-damage); f.cause=id; this.emit(EFFECTS[id].tells.tick,i,{ damage }); if (f.health<=0&&f.state!=='held') { f.slide=0; f.vx=f.vz=0; this.set(f,'dead',{ block:false }); return cure(f); } } }
  ails() { if (this.s.phase==='fight') this.s.f.forEach((f,i) => { if (!f.gone) this.sickens(i); }); }
  breaks(i) { const f=this.s.f[i]; f.posture=this.full(f); f.slide=.2; this.set(f,'stagger'); f.block=f.backed=false; this.emit('break',i); }
  get pausing() { return RULES.roundEnd; } // seconds between the end of a round and what follows
  finish() {
    const s=this.s, dead=s.f.map(f => f.state==='dead'); if (!dead[0]&&!dead[1]) return;
    s.winner=dead[0]&&dead[1]?-1:dead[0]?1:0; s.last=s.winner; if (s.winner>=0) s.wins[s.winner]++; // if both fall together the round is played again
    s.phase='end'; s.t=0; this.emit('ko',s.winner);
  }
}
export const roundNumber = s => s.wins.reduce((a,w) => a+w,0)+((s.phase==='end'&&s.winner>=0)||s.phase==='over'?0:1);
export const TIMES = REACT; // reaction clip lengths, for the view
