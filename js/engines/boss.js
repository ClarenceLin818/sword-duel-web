// The boss fight: one player, or up to four friends, against a boss: Big Toast on Ember Isle, unless a class that extends this one brings
// another kit (brightmane.js; the list of all bosses is in bosses.js). The players keep every rule of a duel; the boss, always fighter 1, has his own. The other players are fighters 2, 3 and 4. He decides for himself from a seed kept in the state, so a fight still plays back exactly from the player's buttons.
import { NUMBERS, harms } from '../definitions/numbers.js';
import { Sim, ARMS, tempo, RULES, STEP, SPECIAL, IMPACT, MOBILE, RIPOSTE, WEAPON_IDS, NEUTRAL, fighter, waits, height } from '../rules/sim.js';
import { drill } from '../rules/drills.js';
import { mark, sorted, seen } from '../definitions/attack-types.js';
import { Grabs } from '../rules/grabs.js';
import { goes } from '../definitions/large-body.js';
import { weightOf } from '../definitions/weapon-classes.js';
import { BOSS_MOVES, BOSS_CLIPS, BLOWS, STRIDE, bossPose, bossSticks, along, BODY, SCALE } from '../content/isle/big-toast/big-toast-moves.js';
import { joins, lord } from '../definitions/registry.js';
import { arenaNo } from '../definitions/catalog.js';

const HIS=NUMBERS.toast; // his health, posture, damage and rests, and everybody else's, are in numbers.js
export const BOSS = {
  name:'Big Toast', map:arenaNo('emberisle'), start:[-9,7], // he and the player start this far along x from the middle
  health:HIS.size[0][0], posture:HIS.size[0][1], // when alone. Asked for by Clarence: double the player's posture, and three times his health at first, later more
  // Against more than one: size is his health and posture against one, two, three and four, apart how far from each other they start. How he picks whom to go for: He picks before every string:
  // near and hurt make the closer one and the one who hurt him most since the last pick likelier, again what is left after two strings at the same one. Never a fourth.
  pair:{ size:HIS.size, apart:3, near:1.5, hurt:1.5, again:.35, most:3, spin:2 },
  parried:HIS.parried,                 // posture he loses when an attack of his is parried: see parries in numbers.js
  radius:1.10,                // his body on the floor
  kneel:3.0, critical:2.4,    // how long a posture break lasts, and until when a critical strike can start
  struck:1.5, ignite:BOSS_CLIPS.ignite.total, // how long a critical strike and his rage at half health take
  turn:2.4, aim:2.9, walk:STRIDE.speed, accel:8, // radians a second while walking and while winding up; metres a second
  hot:.5,                     // from this share of his health on he is furious and red, and the marshmallows burn: shorter breaks, longer combos
  haste:1.25,                 // his attacks run this much faster from then on, asked for by Clarence
  keep:[3.2,1.4], follow:6.2, // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow. He steps back in most of his blows, so between them he comes in again
  step:4,                     // the player's first attack after a parry can cover this much, because his sticks reach so far
  // how long he rests between two strings, before and after the marshmallows burn; how much every hit he takes shortens it
  pause:HIS.pause, nag:.20, first:HIS.first,
  // waits: seconds from one string that waits on this to the next, before and after half health. firsts: none of them sooner than this in a fight.
  waits:HIS.waits, firsts:HIS.firsts,
  front:.95,                  // half the width of the strip his fists cover in front of him
  backs:2.9, stretch:.8,      // the furthest he steps back from someone too close, and how much further than drawn he steps to someone far, so that his marshmallows meet them
  body:[.30,1.45,.32],        // the player as an upright capsule: from, to, radius
  // The shockwave of his rage, asked for by Clarence: it throws everybody back and hurts them. It leaves him at the burst of his ignite clip, runs outwards at speed metres a second as far as reach, and is deep metres thick.
  // push: how fast it throws someone back, in metres a second, which RULES.accel brakes: 13 is about 3.5 m. stun: how long they reel, and until when they can't block. color: of the wave, for the view.
  shock:{ reach:9, speed:16, deep:.9, damage:HIS.shock[0], posture:HIS.shock[1], push:13, stun:[.70,.55], color:'#ff8a2a' },
};
// The start of a spec for anybody built like him: everything of his (or of from), with that one's own numbers. export const TROLL={ ...built('troll'), name:'Troll', ... }
export const built=(id, from=BOSS) => { const { blows, souls, shock, size=[[NUMBERS[id].health,NUMBERS[id].posture]], ...own }=NUMBERS[id]; return { ...from, ...own, health:size[0][0], posture:size[0][1], pair:{ ...from.pair, size } }; };
// Everything the rules need to know about each boss, by the name of his weapon. See the end of the list of strings for what is in a kit.
export const KITS={}, kitOf = f => KITS[f.w];
// How fast his clock runs during an attack. Every time in his moves is at speed 1.
export const pace=f => f.giant&&f.hot&&f.state==='attack'&&!kitOf(f).steady?.includes(f.move)?kitOf(f).spec.haste:f.giant?1:tempo(f);
// Which fighter player k is: the boss stands between the host and the others.
export const seat=k => k?k+1:0;
// The shockwave can't be blocked or parried, like every attack that flashes red, and his weapon does flash before it. It has a name of its own because it is no move: he does it while he is in the state ignite.
export const SHOCKWAVE='shockwave'; const WAVE=mark({ parry:'parryL', heavy:true, near:0 },SHOCKWAVE,'shockwave');
// How far it has come t seconds into his rage, in metres, or -1 when it isn't there.
export const shocks=(f, t=f.t) => { const K=kitOf(f), S=K.spec.shock, since=t-K.clips.ignite.burst, way=K.spec.radius+since*S.speed; return f.state==='ignite'&&since>=-1e-6&&way<=S.reach+S.deep?way:-1; };
// His weapon's red flash before it, 0 to 1, as long before as with a player's red attack.
export const flares=(f, t=f.t) => { const { before, rise, hold, time }=SPECIAL.unparryable.flash, u=f.state==='ignite'?t-kitOf(f).clips.ignite.burst+before:-1; return u<0||u>=time?0:Math.min(1,u/rise,(time-u)/(time-hold)); };
// How far a leap at somebody so far away goes: so far that he stands LANDS in front of them, or that what comes down with him, leap[2] in front of him, comes down on them.
const LANDS=1.7, leaps=(m, span) => Math.max(m.leap[0],Math.min(m.leap[1],span-(m.leap[2]??LANDS)));
const wrap=a => Math.atan2(Math.sin(a),Math.cos(a));

// What he can do, as strings of moves. near and far: the distances between the two middles he starts it from. hot: only, or more often, once the marshmallows burn.
export const STRINGS=[
  { id:'swat', moves:['swat'], near:0, far:5.6, w:2, hot:1 }, { id:'swats', moves:['swat','swat2'], near:0, far:5.6, w:3, hot:2 }, { id:'combo', moves:['swat','swat2','smash'], near:0, far:5.2, w:2, hot:5 },
  { id:'smash', moves:['smash'], near:0, far:5.4, w:2, hot:1 }, { id:'drum', moves:['drum'], near:0, far:4.8, w:2, hot:3 }, { id:'clap', moves:['clap'], near:0, far:4.8, w:2.5, hot:2 },
  { id:'poke', moves:['poke'], near:3.2, far:7.2, w:4, hot:3 }, { id:'spin', moves:['spin'], near:0, far:6.0, w:2.5, hot:4, wait:'spinAt' }, { id:'leap', moves:['flop'], near:0, far:12, w:1.5, hot:2.5, wait:'leapAt' } ];

// spec: his numbers. M, clips, pose, sticks: his moves and where his weapon is. thick: the radius of its head. arms: its name.
// strings: what he can do. wait: the field that says when he may do it again, see waits in his numbers; any name will do, and one number instead of two counts for both phases. holds: see waits below. spin is his answer to someone behind him.
// own: what else his state holds and what it is at first: numbers, or lists of numbers, which are never changed but replaced, because copies of the state share them. The numbers are checked online by themselves, a list needs a check.
// wakes: in a level, how many seconds after he has noticed somebody he may do what waits on these fields, and fresh: what is set back then.
// attacks: of which type each of his moves is, see attack-types.js. red: which of them flash red, where the type doesn't say. body: in which of them he hits with his whole body: those always flash red. enlist makes the list unparryable of all that do.
// grabs, holds: his grabs and what he does to somebody he has caught, see grabs.js. wards: how he blocks or parries, see boss-blocking.js. music: his piece in music.js.
// Optional. parts: more of his weapon that hits, such as the edge of an axe: a function of a pose that gives [from, to, radius] for each. clips2: clips that take the place of the others once he is furious. states: other states a player can be in. blows: how far each move reaches, for a boss who steps so that the head of his weapon meets the player.
// steady: moves that never run faster. Those leave no trail in the air, except streaks. numbers: more fields of his state to check online. sounds: more sounds for a move, as [name, seconds into it], and one for his rage. mute: moves without the common sound of a swing, because their own sounds say it all. solo: from when to when in a move its own sound is the only one: no common swing or hit.
export const enlist=k => { KITS[k.arms]=k; k.paths={}; if (k.grabs) k.own={ caught:1, ...k.own }; if (k.wards) { const { first }=k.spec.wards; k.own={ guardAt:first, ...k.own }; k.wakes={ ...k.wakes, guardAt:first }; }
  k.numbers=[...new Set([...(k.numbers||[]),...Object.keys(k.own||{}).filter(n => !Array.isArray(k.own[n])),...Object.keys(k.spec.firsts||{})])];
  const type=sorted(k.attacks), red=k.red?.split(' ')||[], body=k.body?.split(' ')||[]; for (const n of [...red,...body]) if (!k.M[n]) throw new Error(`${k.id}: ${n} is no move of his`); for (const n of [...Object.keys(k.M),...Object.keys(type)]) if (!type[n]||!k.M[n]) throw new Error(`${k.id}: ${n} is ${k.M[n]?'of no type of attack':'no move of his'}`);
  for (const [n,m] of Object.entries(k.M)) seen(k.id,n,type[n],m,{ red:red.includes(n), body:body.includes(n) });
  ARMS[k.arms]={ id:k.arms, type:'boss', speed:1, parried:k.spec.parried, M:Object.fromEntries(Object.entries(k.M).map(([n,m]) => { const h=m.hits[0]; return [n,mark({ clip:n, speed:1, hit:h.at, end:m.hits.at(-1).end, chain:m.chain??null, guard:m.total, total:m.total, next:null, damage:h.damage, posture:h.posture, reach:5, near:0, travel:5, parry:h.side, heavy:h.heavy, arc:[-1,1], root:[[0,0]], ...(m.alarm!=null&&{ alarm:m.alarm }), ...(m.long&&{ long:true }), ...(m.shares&&weightOf(k.variant)&&{ weight:weightOf(k.variant) }) },n,type[n],{ red:red.includes(n), body:body.includes(n) })]; })) };
  k.unparryable=Object.keys(k.M).filter(n => ARMS[k.arms].M[n].red); return k; };
export const TOAST=enlist({ id:'toast', spec:BOSS, M:BOSS_MOVES, clips:BOSS_CLIPS, pose:bossPose, sticks:bossSticks, drills:{ far:{ behind:4.4 } }, thick:BODY.thick*SCALE, arms:'sticks', variant:'mallows', by:HIS, alone:'drum poke behind behindL', strings:STRINGS, spin:'spin', music:'toast', blows:BLOWS, attacks:{ combo:'swat swat2 drum poke behind behindL', charged:'smash', heavy:'clap', jump:'flop', whirl:'spin' }, red:'spin', body:'flop' });

// What begins in a level when mob m, who has this kit, notices somebody.
export const wakes=(kit, m, now) => { const W=kit.wakes; for (const k in W) m[k]=now+W[k]; return Object.assign(m,kit.fresh); };
// What hits in blow h, in this pose, is what one sees of his weapon and nothing else: the plan "Fair hits for every attack", approved by Clarence, 31 Dec 2026. A list of [from, to, radius at the end, radius before it], as seen from him.
// The check for it is tools/floor.mjs. What is no weapon has a rule of its own: shocks along the ground, whole bodies and grabs.
export const shape=(kit, q, h) => { const s=kit.sticks(q); return [...(h.by==='both'?['r','l']:[h.by]).filter(k => s[k]).map(k => [...s[k],kit.thick,.10]),...(kit.parts?.(q)||[])]; };
// Where his weapons are during every hit, worked out once: for each half tick, [fist, head] per weapon, before he is moved and turned.
const path=(kit, k) => kit.paths[k]??=(m => m.hits.map(h => { const rows=[]; for (let t=h.at;t<=h.end+STEP;t+=STEP) rows.push(shape(kit,kit.pose(m,t),h)); return rows; }))(kit.M[k]);
// The shortest distance between a stick and an upright line from y0 to y1 at (x, z), as [distance, how far along the stick].
export function apart([a,b,thick,shaft=thick], x, z, y0, y1) { let best=9, at=0; for (let i=0;i<=8;i++) { const u=i/8, px=a[0]+(b[0]-a[0])*u, py=a[1]+(b[1]-a[1])*u, pz=a[2]+(b[2]-a[2])*u, dy=py<y0?y0-py:py>y1?py-y1:0, d=Math.sqrt((px-x)**2+dy*dy+(pz-z)**2)-(u>.8?thick:shaft); if (d<best) { best=d; at=u; } } return [best,at]; }

class Boss extends Sim {
  get kit() { return TOAST; }
  get spec() { return this.kit.spec; }
  get edge() { return this.spec.radius-RULES.radius; } // how much further out his body starts than a fighter's
  // opts.seed: any whole number. The same seed and buttons give the same fight. opts.players: how many, up to 4.
  // opts.pair is short for two, and is on whenever there is more than one.
  // opts.god: God mode, for a player who fights him alone. No blow costs them health or posture, moves them or stops what they are doing, and any one of their own beats him. It can change at any time.
  // opts.only: the attack he repeats, by its id in drills.js, or '' for all of them. For a player who fights him alone, and it can change at any time too.
  constructor(opts={}) { const players=opts.players||(opts.pair?2:1); super({ practice:true, seed:1, ...opts, players, pair:players>1, boss:true }); }
  // Player 0 is the host. A null in place of someone's buttons takes them out of the fight for good.
  tick(a, b) { const all=Array.isArray(a)?[...a]:[a,b]; while (all.length<2) all.push(NEUTRAL); if (this.god&&this.s.phase==='fight') this.helped=true; super.tick(all.map((x,k) => { if (x===null) this.quit(seat(k)); return x??NEUTRAL; })); }
  get god() { return !!this.opts.god&&!this.opts.pair; }
  get only() { return this.opts.pair?null:drill(this.kit,this.opts.only); }
  begin(weapons) { this.helped=false; super.begin([weapons[0],0],this.spec.map); this.place(weapons); }
  round(input) { const gone=this.s.f.map(f => !!f.gone); super.round([input[0],{ ...input[1], weapon:0 }]); this.place(input.map(i => i.weapon)); gone.forEach((g,i) => { if (g) this.quit(i); }); }
  place(weapons) {
    const [you,f]=this.s.f, extra=this.s.tick, n=this.opts.players, [health,posture]=this.spec.pair.size[n-1]; you.x=this.spec.start[0]; you.face=Math.PI/2;
    if (n>1) { this.s.again=this.none(); for (let k=0;k<n;k++) { const p=k?this.s.f[seat(k)]=fighter(0,WEAPON_IDS[(weapons[k]||0)%WEAPON_IDS.length],this.spec.map):you; p.x=this.spec.start[0]; p.z=(k-(n-1)/2)*this.spec.pair.apart; Object.assign(p,{ pause:0, took:-1, dealt:0, gone:false }); } }
    Object.assign(f,{ w:this.kit.arms, x:this.spec.start[1], face:-Math.PI/2, health, most:health, brim:posture, target:0, run:0, giant:true, hot:false, seed:((this.opts.seed|0)+Math.imul(extra,7919))|0, hitN:-1, moves:'', wait:this.spec.first, goWas:0, far:1, last:'', stride:0, ang:0, ...this.spec.firsts, ...this.kit.own }); if (n>1) this.pick(f); }
  get goal() { return 1; } // one win ends it
  full(f) { return f.giant?f.brim:RULES.posture; }
  // Three questions that many attacks ask. slips: is this player in the part of a dash or roll where nothing hits them? passes: has his clock just gone past t? aside: how far ahead of a point somebody is, seen along this direction, and how far to its right.
  slips(p) { const safe=MOBILE[p.state]?.safe; return !!safe&&p.t>=safe[0]-1e-6&&p.t<=safe[1]+1e-6; }
  passes(f, t, quick) { return f.t>=t-1e-6&&f.t-STEP*quick<t-1e-6; }
  aside(p, x, z, face) { const s=Math.sin(face), c=Math.cos(face), dx=p.x-x, dz=p.z-z; return [dx*s+dz*c,dz*s-dx*c]; }
  // Is somebody within these lengths ahead of him and to either side? For grabs.
  within(f, p, [long,wide], least=0) { const [ahead,right]=this.aside(p,f.x,f.z,f.face); return ahead>least&&ahead<=long&&Math.abs(right)<=wide; }
  // Has one of his spots on the floor just been struck with this player on it? f.marks holds [number, x, z] one after the other, when says at which second of the attack number i comes down.
  // After one has hit, those already on their way spare that player: there would be no time left to get out of them.
  spotted(f, p, ring, when) {
    for (let k=0;k<f.marks.length;k+=3) { const i=f.marks[k], since=f.t-when(i); if (i>f.hitN&&since>=-1e-6&&since<=.08+1e-6&&Math.hypot(p.x-f.marks[k+1],p.z-f.marks[k+2])<=ring) { f.hitN=f.marks.at(-3); return true; } }
    return false; }
  // Puts whoever he holds this far in front of him.
  brings(p, f, ahead) { p.x=f.x+Math.sin(f.face)*ahead; p.z=f.z+Math.cos(f.face)*ahead; p.vx=p.vz=0; }
  get harm() { return this.opts.pair?harms(Math.max(1,this.team.filter(p => !p.gone).length)):1; } // how much harder he strikes, by how many are in the fight
  blow(f, move) { if (f.giant&&move===SHOCKWAVE) { const { damage, posture }=this.spec.shock; return { ...WAVE, damage:this.god?0:Math.round(damage*this.harm), posture:this.god?0:posture, reach:this.spec.shock.reach }; } if (!f.giant) return super.blow(f,move); const h=this.kit.M[move].hits[Math.max(0,f.hitN)]; return { ...ARMS[this.kit.arms].M[move], ...h, damage:Math.round((h.damage??ARMS[this.kit.arms].M[move].damage)*this.harm), near:0, parry:this.kit.M[move].hits[Math.max(0,f.hitN)].side, ...(this.god?{ damage:0, posture:0 }:{}) }; }
  wide(foe) { return foe.giant?this.spec.radius:super.wide(foe); }
  kneelTill() { return this.spec.critical; }
  // The step brings the player to him from wherever his stick was parried.
  riposte(f, foe) { return Math.min(this.spec.step,Math.max(0,this.dist()+foe.slide-RIPOSTE.reach[f.w]+RIPOSTE.spare)); }
  // Distances count to the outside of his body, so that every reach in the weapon numbers still holds.
  span(i=0) { const a=this.s.f[i], b=this.s.f[1]; return Math.hypot(a.x-b.x,a.z-b.z); }
  dist(i=0) { return this.span(i)-this.edge; }
  random(f) { f.seed=f.seed+0x6D2B79F5|0; let t=Math.imul(f.seed^f.seed>>>15,1|f.seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }

  // ---------- the player's side ----------
  steady(f) { return f.giant?f.state!=='stagger'&&f.state!=='dead':this.god&&f.state!=='stagger'&&f.state!=='dead'||super.steady(f); } // hits don't stop him, nor a player in God mode
  covered() { return false; } // whether what he is doing now protects his back, see Brawls in mob-abilities.js
  guarding(f) { return !f.giant&&super.guarding(f); }
  exposed(foe) { return !foe.giant&&super.exposed(foe); } // a boss has no weak back
  aims(f, foe, yaw) { const a=this.toward(f,foe)-yaw, front=Math.cos(a); return front>=Math.cos(RULES.aimArc)||front>0&&Math.abs(Math.sin(a))*this.span()<=RULES.aimLine+this.edge; }
  touches(f, foe, m) {
    if (this.dist()>m.reach||f.t>m.end+1e-6) return false; const x=foe.x-f.x, z=foe.z-f.z, s=Math.sin(f.face), c=Math.cos(f.face), left=x*c-z*s, ahead=x*s+z*c;
    if (!m.turns&&ahead>0&&Math.abs(left)<=this.spec.radius) return f.t>=(m.ahead??m.hit)-1e-6;
    const row=f.t>=m.hit-1e-6&&m.blade?.[Math.min(m.blade.length-1,Math.round((f.t-m.hit)/STEP))]; if (!row) return false;
    for (let k=0;k<row.length;k+=4) { const ax=row[k]/100, az=row[k+1]/100, dx=row[k+2]/100-ax, dz=row[k+3]/100-az, u=Math.max(0,Math.min(1,((left-ax)*dx+(ahead-az)*dz)/(dx*dx+dz*dz||1))); if (Math.hypot(left-ax-dx*u,ahead-az-dz*u)<=this.spec.radius) return true; }
    return false; }
  dodged(f, m) { return f.giant?super.dodged(f,m):false; } // he never dodges
  missed(f, i) { if (!f.giant) super.missed(f,i); }
  fetch(f) { if (!f.giant) super.fetch(f); }
  apart() {
    if (this.kit.holds&&this.s.f[0].state==='held') { this.keep(this.s.f[0],0); this.keep(this.s.f[1],this.edge); return; } // his hands say where they are
    const [a,b]=this.s.f, need=RULES.radius+this.spec.radius, d=this.span()||.001;
    // A roll goes between his legs. Whoever ends up inside him is eased out instead of thrown out.
    if (d<need&&b.state!=='dead'&&!this.yields(a,b,1)) { const ux=(a.x-b.x)/d, uz=(a.z-b.z)/d; b.x-=ux*(need-d); b.z-=uz*(need-d); } // someone he can't touch stays where they are
    else if (d<need&&a.state!=='dead'&&b.state!=='dead'&&a.state!=='roll') { const ux=(a.x-b.x)/d, uz=(a.z-b.z)/d, k=Math.min(need-d,Math.max(8*STEP,need-d<.25?need-d:0)); a.x+=ux*k; a.z+=uz*k; this.keep(a,0);
      const over=need-this.span(); if (over>.01&&need-d<.25) { b.x-=ux*over; b.z-=uz*over; } }
    this.keep(a,0); this.keep(b,this.edge); }
  resolve(i, move) {
    if (i===1) { const p=this.s.f[0], { slide, flash }=p, { freeze }=this.s, firm=this.steady(p), how=super.resolve(1,move); if (move===SHOCKWAVE&&how==='hit'&&!firm) this.repels(p); if (!this.god) return how;
      p.slide=slide; if (how==='hit') { p.flash=flash; this.s.freeze=freeze; this.events.at(-1).god=true; } return how; } // God mode: it is seen and heard, and nothing else
    const s=this.s, f=s.f[0], foe=s.f[1], m=this.blow(f,move), far=move==='throw', jump=move==='jumpAttack'&&IMPACT.jumpAttack, sure=move==='critical', dist=this.dist(), was=foe.state; if (!far) f.landed=true;
    const damage=this.god?foe.health:m.damage, cost=m.posture, before=foe.posture;
    foe.health=this.opts.endless?foe.health:Math.max(0,foe.health-damage); foe.flash=0; s.freeze=Math.max(s.freeze,sure?IMPACT.critical.pause:jump?jump.pause[f.w]:this.weight(f,m)); if (m.special) f.vx=f.vz=0;
    if (!sure&&foe.state!=='stagger'&&foe.health>0) { foe.calmAt=s.now; foe.posture=Math.min(this.unbroken(foe)?Math.max(before,foe.brim-1):foe.brim,before+cost*RULES.hitCost); }
    if (this.opts.pair) f.dealt+=damage; const broke=foe.posture>=foe.brim&&foe.state!=='stagger'&&foe.health>0;
    this.emit('hit',1,{ move, damage, heavy:m.heavy, dist, was, steady:false, posture:foe.posture-before, broke, ...(sure&&foe.backed&&{ back:true }) });
    if (foe.state==='free') foe.wait-=this.spec.nag;
    const spoilt=this.spoilt(foe,was,damage,broke);
    if (foe.health<=0) { foe.slide=0; foe.vx=foe.vz=0; this.set(foe,'dead',{ block:false }); }
    else if (sure) { if (!foe.backed) foe.posture=0; this.set(foe,'hit',{ hitFor:this.spec.struck, from:'struck' }); }
    else if (spoilt) { this.emit('spoilt',1,{ move:foe.move }); this.breaks(1); }
    else if (broke) this.breaks(1);
    return this.infects(0,move,'hit'); }
  unharmed(i) { return i===0&&this.god; }
  gives(f, move) { return super.gives(f,move)||f.giant&&this.kit.M[move]?.gives; } // for one blow of a string, or for all of it
  // The shockwave throws a player back, away from him. Their speed does the rest, so walls and ledges stop them as always.
  repels(p) { const S=this.spec.shock, a=this.toward(this.s.f[1],p); p.slide=0; p.vx=Math.sin(a)*S.push; p.vz=Math.cos(a)*S.push; if (p.state==='hit') [p.hitFor,p.hitGuard]=S.stun; }
  spoilt() { return false; } // whether this hit breaks what he is doing
  unbroken(f) { return f.state==='ignite'; } // whether his posture can't break now: the bar stops just short of full. Nothing stops his rage, or the shockwave would never come
  paces(f, d) { return d>this.spec.keep[0]?this.spec.walk*(f.hot?1.25:1):d<this.spec.keep[1]&&f.wait>.3?-1:0; } // how fast he walks up to someone d metres away, or back
  during() {} // more to do at every step of an attack
  special() { return false; } // whether he starts something of his own instead of a string
  breaks(i) { super.breaks(i); if (i) { const f=this.s.f[1]; f.slide=0; f.vx=f.vz=0; f.moves=''; } }

  // ---------- more than one player ----------
  // Most rules know one player and one opponent. as(i, fn) runs fn with the state cut down to player i and him, so each player
  // fights him by the same rules as alone. A pause holds only the player concerned: he and the friend go on, or a blow by one would throw off the other's parry.
  get seats() { return Array.from({ length:this.opts.players },(_,k) => seat(k)); }
  get team() { return (this.all||this.s.f).filter(f => !f.giant); }
  as(i, fn) { const s=this.s, F=s.f, p=F[i]; if (!this.opts.pair||i===1||this.all) return fn(); const f=F[1], was=f.hitN; this.all=F; this.who=i; s.f=[p,f]; s.freeze=p.pause; f.hitN=p.took;
    try { return fn(); } finally { p.pause=s.freeze; p.took=f.hitN; f.hitN=was; s.freeze=0; s.f=F; this.all=null; } }
  // by 0 means the player in question. who: the player on the other side of a hit on him, so that two at once count as two.
  ails() { if (this.s.phase!=='fight') return; for (const i of this.seats) if (!this.s.f[i].gone) this.as(i,() => this.sickens(0)); this.sickens(1); }
  emit(kind, by, data) { if (this.all) { if (by===0) by=this.who; if (by!==1||['hit','break','block','parry'].includes(kind)) data={ ...data, who:this.who }; } super.emit(kind,by,data); }
  owner(i) { return i===1?-1:i&&i-1; }
  look(i) { return i===1?7:i&&i-1; } // his own place needs a figure too, which is never seen
  none() { return Array(Math.max(2,this.opts.players)).fill(false); }
  agreed(again) { return this.opts.pair?again.every((x,k) => x||this.s.f[seat(k)].gone):super.agreed(again); }
  still(i) { return this.opts.pair?i!==1&&this.s.f[i].pause>0:super.still(i); }
  kneels(f, foe, ang) { return !this.team.some(p => p!==f&&this.executes(p))&&super.kneels(f,foe,ang); } // one critical strike for each time he kneels
  // Whom he goes for next.
  pick(f) {
    const P=this.spec.pair, F=this.all||this.s.f, up=this.seats.filter(i => F[i].state!=='dead'), far=i => Math.hypot(F[i].x-f.x,F[i].z-f.z); let to=up[0]??f.target;
    if (up.length>1) { const w=up.map(i => { const rest=up.filter(o => o!==i); return (rest.every(o => far(i)<far(o))?P.near:1)*(rest.every(o => F[i].dealt>F[o].dealt)?P.hurt:1)*(i!==f.target||f.run<2?1:f.run<P.most?P.again:0); }); let r=this.random(f)*w.reduce((a,x) => a+x,0); to=up.find((_,n) => (r-=w[n])<0)??up.at(-1); }
    f.run=to===f.target?f.run+1:1; f.target=to; for (const i of this.seats) F[i].dealt=0; }
  // Takes a player out of the fight for good. He goes down to what he has against those who are left, with the same share of it.
  quit(i) {
    const s=this.s, p=s.f[i], f=s.f[1]; if (!this.opts.pair||i===1||p.gone) return; p.gone=true; p.health=0; p.pause=0; this.set(p,'dead',{ block:false }); p.armed=true; p.flyFor=p.restAt=-1; p.air=-1;
    const left=this.seats.filter(k => !s.f[k].gone).length; if (!left) return;
    const [most,brim]=this.spec.pair.size[left-1]; f.health=Math.ceil(f.health/f.most*most); f.posture*=brim/f.brim; f.most=most; f.brim=brim; if (f.target===i) this.pick(f); }
  step(input) {
    if (!this.opts.pair) return super.step(input);
    const s=this.s, F=s.f, idle=s.phase!=='fight', f=F[1], each=fn => { this.seats.forEach((i,k) => { if (!F[i].gone) this.as(i,() => fn(F[i],input[k])); }); };
    for (const q of F) q.flash+=STEP; s.now+=STEP; for (const i of this.seats) if (F[i].pause>0) waits(F[i]);
    each((p,b) => this.buttons(p,b,idle));
    each((p,b) => { if (s.freeze>0) s.freeze=Math.max(0,s.freeze-STEP); else this.advance(p,f,b,idle); });
    if (F[f.target].state==='dead'&&this.team.some(p => p.state!=='dead')) { f.moves=''; if (f.state==='free') this.pick(f); }
    this.as(f.target,() => this.giant(f,F[f.target],idle));
    this.separate();
    if (s.phase==='fight') { const due=[]; each(p => { const mine=this.lands(p)&&p.move, his=this.lands(f)&&this.deals(f); due.push([mine,his]); }); each(() => { const [mine,his]=due.shift(); if (mine) this.resolve(0,mine); if (his) this.resolve(1,his); }); each(p => this.missed(p,0)); }
    each(() => this.fly(0)); if (s.phase==='fight') this.finish(); }
  // Friends ease apart when they stand in the same place. Any dash, roll or jump goes past.
  separate() {
    if (!this.opts.pair) return this.apart(); const F=this.s.f, still=this.team.filter(p => p.state!=='dead'&&p.air<0&&p.state!=='dash'&&p.state!=='roll'); for (const a of still) for (const b of still.slice(still.indexOf(a)+1)) { const d=Math.hypot(b.x-a.x,b.z-a.z), over=Math.min(2*RULES.radius-d,3*STEP); if (over>0) { const ux=d>.001?(b.x-a.x)/d:0, uz=d>.001?(b.z-a.z)/d:1, k=this.yields(a,b,.5); a.x-=ux*over*k; a.z-=uz*over*k; b.x+=ux*over*(1-k); b.z+=uz*over*(1-k); } }
    for (const i of this.seats) if (!F[i].gone) this.as(i,() => this.apart()); }
  finish() {
    if (!this.opts.pair) return super.finish(); const s=this.s, won=s.f[1].state==='dead', lost=this.team.every(p => p.state==='dead'); if (!won&&!lost) return;
    s.winner=won&&lost?-1:won?0:1; s.last=s.winner; if (s.winner>=0) s.wins[s.winner]++; s.phase='end'; s.t=0; this.emit('ko',s.winner); }

  // ---------- his side ----------
  advance(f, foe, i, idle) { if (f.giant) this.giant(f,foe,idle); else super.advance(f,foe,i,idle); }
  lands(f) {
    if (!f.giant) return super.lands(f); if (f.state==='ignite') return this.sweeps(f); if (f.state!=='attack') return false;
    const foe=this.s.f[0], m=this.kit.M[f.move], n=m.hits.findIndex((h,k) => k>f.hitN&&f.t>=h.at-1e-6&&f.t<=h.end+1e-6); if (n<0||foe.state==='dead') return false;
    if (this.slips(foe)||this.immune(foe)) return false;
    if (!this.strikes(f,foe,m,n)) return false; f.hitN=n; return true; }
  deals(f) { return f.giant&&f.state==='ignite'?SHOCKWAVE:super.deals(f); }
  // Does the shockwave reach the player at this moment? It is as high as they can jump. Each player is hit once, and a dash or roll goes through it.
  sweeps(f) {
    const p=this.s.f[0], way=shocks(f), S=this.spec.shock; if (way<0||f.hitN>=0||p.state==='dead'||this.immune(p)) return false; const d=this.span();
    if (this.slips(p)||d>Math.min(way,S.reach)||d<way-S.deep) return false; f.hitN=0; return true; }
  anew(f) { f.hitN=-1; if (this.opts.pair) for (const p of this.team) p.took=-1; } // nobody has been hit yet by what he does now
  // Do the sticks touch the player at this moment? h.tall: a stick this high still counts, because he bends to reach someone small beside him.
  strikes(f, foe, m, n) {
    const h=m.hits[n], x=foe.x-f.x, z=foe.z-f.z, s=Math.sin(f.face), c=Math.cos(f.face), right=z*s-x*c, ahead=x*s+z*c, up=height(foe);
    if (h.low&&up>=h.low) return false; // low: whoever is that high off the floor has jumped over it
    if (h.near&&Math.hypot(x,z)<=h.near) return true;
    if (h.ring&&Math.hypot(x,z)<=h.ring&&up<.5||h.front&&ahead>0&&ahead<=h.front&&Math.abs(right)<=this.spec.front) return true;
    const rows=path(this.kit,f.move)[n], row=rows[Math.min(rows.length-1,(h.full?Math.floor:Math.round)((f.t-h.at)/STEP+(h.full?1e-6:0)))]; // full: only where it has been already, not where it is about to be. For a head so fast that half a step is half a metre: both stand still as it hits, and it has to be on the player then
    return row.some(q => apart(q,right,ahead,up+this.spec.body[0],up+Math.max(this.spec.body[1],h.tall))[0]<=this.spec.body[2]); }
  begins(f, foe, k) { const m=this.kit.M[k]; this.anew(f); Object.assign(f,{ landed:false, stopped:false, goWas:0, begun:0, far:m.leap?leaps(m,this.span()):1 }); this.set(f,'attack',{ move:k }); f.vx=f.vz=0; this.emit('swing',1,{ move:k, since:0 }); }
  // Picks what to do next from where the player is.
  decide(f, foe) {
    const s=this.s, d=this.span(), off=wrap(this.toward(f,foe)-f.face), side=Math.abs(off), hot=f.hot;
    if (side>1.75&&d<5.4) { const r=this.random(f); if (r<.25&&s.now>=f.spinAt) return this.string(f,foe,this.kit.spin); if (r<.85) { f.moves=''; f.last='behind'; return this.begins(f,foe,off<0?'behind':'behindL'); } f.wait=.25; return; }
    if (side>.6) return; // keeps turning
    const can=this.kit.strings.filter(o => d>=o.near&&d<=o.far&&(!o.wait||s.now>=f[o.wait])), both=o => o.id===this.kit.spin&&this.team.filter(p => p.state!=='dead'&&Math.hypot(p.x-f.x,p.z-f.z)<=o.far).length>1?this.spec.pair.spin:1, w=o => (hot?o.hot:o.w)*(o.id===f.last?.25:1)*both(o), o=this.lot(f,can,w); if (o) this.string(f,foe,o.id); }
  // Draws one of these by lot. w: how likely each one is against the others. Nothing if none of them is.
  lot(f, can, w) { const sum=can.reduce((a,o) => a+w(o),0); if (!sum) return null; let r=this.random(f)*sum; return can.find(o => (r-=w(o))<0)||can[0]; }
  // The one attack the player has chosen. He starts it as soon as he has rested, is near enough and looks at them. For the blow at someone behind him he turns his back on them first.
  busy() { return false; } // whether he can't attack yet
  repeats(f, foe, o) {
    if (this.busy(f)||this.span()>o.far) return; const off=wrap(this.toward(f,foe)-f.face); if (o.back?Math.abs(off)<2.7:Math.abs(off)>.6) return;
    f.last=o.id; f.moves=o.moves.slice(1).join(); this.begins(f,foe,o.back&&off>=0?'behindL':o.moves[0]); }
  // From now on he waits until he may do this again. holds: other fields that wait too, at least until this many seconds after the attack.
  waits(f, o) { const now=this.s.now, w=this.spec.waits[o.wait]; if (w!==undefined) f[o.wait]=now+(w[+f.hot]??w); for (const k in o.holds) f[k]=Math.max(f[k],now+this.kit.M[o.moves[0]].total+o.holds[k]); }
  string(f, foe, id) { const o=this.kit.strings.find(q => q.id===id); f.last=id; this.waits(f,o); f.moves=o.moves.slice(1).join(); this.begins(f,foe,o.moves[0]); }
  rests(f, extra=0) { const [a,b]=this.spec.pause[+f.hot]; this.set(f,'free',{ wait:a+(b-a)*this.random(f)+extra, moves:'' }); if (this.opts.pair) this.pick(f); }
  giant(f, foe, idle) {
    const s=this.s, quick=pace(f); f.t+=STEP*quick; f.clipT+=STEP; const to=this.toward(f,foe); let speed=0;
    if (f.state==='dead') return;
    if (idle) { if (f.state!=='attack') { this.turn(f,to,this.spec.turn*STEP); f.vx=f.vz=0; } else if (f.t>=this.kit.M[f.move].total) this.ends(f); return; }
    if (f.state==='attack') { const m=this.kit.M[f.move], next=f.moves.split(',')[0];
      this.during(f,m,quick);
      if (f.t<m.aim) this.turn(f,to,this.spec.aim*(m.leap?1.5:1)*quick*STEP);
      // until he sets off he judges how far to step
      if (m.backs&&f.far<0&&f.t>=m.backs[1]) f.far=f.goWas=0; // he has stepped back; if the player leaves meanwhile he can still step after them
      const b=this.kit.blows?.[f.move]; if (b&&f.t<=Math.max(m.go[0][0],m.backs?.[0]??0)&&(f.far>=0||f.t<=(m.backs?.[0]??9))) f.far=Math.max(m.backs&&f.t>m.backs[0]?0:-this.spec.backs,Math.min(m.run||m.go.at(-1)[1]+this.spec.stretch,this.span()-b.reach))/b.share;
      if (m.leap?.[2]&&f.t<=m.go[0][0]) f.far=leaps(m,this.span()); // the same for a leap, until he takes off
      const go=goes(m,f.t,f.far), step=go-f.goWas; f.goWas=go; if (step<0) this.push(f,m.turns?to:f.face,step); else if (step>0) { const a=m.turns&&!m.leap?to:f.face, room=this.span()-(m.keeps&&b?b.reach:RULES.radius+this.spec.radius+.25); this.push(f,a,Math.cos(to-a)>.5?Math.min(step,Math.max(0,room)):step); } // he never walks over the player, and with keeps he stays as far away as the head of his weapon reaches
      if (m.follows&&b&&(!m.keeps||f.hitN>=0)&&f.t>m.hits[0].at&&f.t<m.hits.at(-1).end) this.push(f,to,Math.max(0,Math.min(m.follows*quick*STEP,this.span()-b.reach))); // so that the second turn of a whirl reaches somebody whom the first has thrown back
      if (next&&f.t>=m.chain&&this.span()<this.spec.follow&&Math.abs(wrap(to-f.face))<1.6) { f.moves=f.moves.split(',').slice(1).join(); this.begins(f,foe,next); }
      else if (f.t>=m.total) { this.ends(f); this.rests(f); }
      if (f.state==='attack'&&m.slam&&f.t>=m.hits.at(-1).at+.04-1e-6&&f.t-STEP*quick<m.hits.at(-1).at+.04-1e-6) this.emit('slam',1,{ move:f.move }); }
    else if (f.state==='recoil') { if (!this.locked(f)) this.rests(f,-.35); }
    else if (f.state==='stagger'&&f.backed) { if (!this.team.some(p => this.executes(p))) this.rests(f,-.4); } // he keeps his back turned
    else if (f.state==='stagger') { if (f.t>=this.spec.kneel&&!this.team.some(p => this.executes(p))) { f.posture=0; this.rests(f,-.4); } }
    else if (f.state==='hit') { const go=f.backed&&this.kit.clips.pierced?.go; if (go) this.push(f,f.face,along(go,f.t)-along(go,f.t-STEP)); // struck from behind he is thrown forwards
      if (f.t>=this.spec.struck) this.rests(f,-.4); }
    else if (f.state==='ignite') { const at=this.kit.clips.ignite.burst; if (f.t>=at-1e-6&&f.t-STEP<at-1e-6) this.emit('shock',1); if (f.t>=this.spec.ignite) this.rests(f,-.6); }
    if (f.state==='free') { const d=this.span(), only=this.only, back=only?.back&&d<=only.far; f.wait-=STEP; this.turn(f,back?to+Math.PI:to,this.spec.turn*STEP);
      if (only?.cold) f.hot=false; // an attack of the first phase takes him back to it, one of the second starts that at once
      if (!f.hot&&(only?.hot||!only?.cold&&f.health<=f.most*this.spec.hot)) { f.hot=true; f.vx=f.vz=0; this.anew(f); this.set(f,'ignite'); this.emit('ignite',1); }
      else if (f.wait<=0&&foe.state!=='dead') { if (only) this.repeats(f,foe,only); else if (!this.special(f,foe)) this.decide(f,foe); }
      if (f.state==='free') speed=this.paces(f,d);
      if (f.state==='free'&&only) speed=back?0:d>only.far-.3?Math.max(speed,this.spec.walk):speed; } // near enough for that attack
    const vx=Math.sin(f.face)*speed, vz=Math.cos(f.face)*speed, dx=vx-f.vx, dz=vz-f.vz, n=Math.hypot(dx,dz), k=n?Math.min(1,this.spec.accel*STEP/n):0; f.vx+=dx*k; f.vz+=dz*k; if (f.state==='free') { f.x+=f.vx*STEP; f.z+=f.vz*STEP; }
    if (f.state!=='stagger'&&f.posture>0&&s.now-f.calmAt>RULES.recoverDelay) f.posture=Math.max(0,f.posture-(f.health<f.most*RULES.hurtBelow/100?RULES.recoverHurt:RULES.recover)*STEP);
    if (f.slide>0) { const q=Math.min(f.slide,1.6*STEP); f.slide-=q; this.push(f,to+Math.PI,q); } }
  ends(f) { f.face=wrap(f.face+this.kit.M[f.move].turns*Math.PI/180); this.set(f,'free'); }
}
// Everybody with his rules can grab, see grabs.js: grabs and holds in his kit are all it takes.
export class BossSim extends Grabs(Boss) {}

// How far the campfires have erupted, 0 or 1, and the seconds since (0 before). Only for show: they hurt nobody. Only Big Toast has them.
export function erupted(f, extra=0) { const t=f.w==='sticks'&&f.hot&&f.state!=='dead'?f.state==='ignite'?f.t+extra-BOSS_CLIPS.ignite.burst:9:-1; return t<0?[0,0]:[1,t]; }
joins('toast',lord(TOAST,BossSim));
