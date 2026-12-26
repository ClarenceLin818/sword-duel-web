// The duel itself, with no drawing and no network. Everything that matters is in one plain object (sim.s), so it can be
// copied, sent to the other player, and wound back and replayed when a late button press arrives.
// Each tick is 1/60 s and takes one packed number per player: buttons, direction, weapon and map choice.
// Units: metres and seconds. Fighter 0 is Rooster (the host), fighter 1 is Heron.
import { MOVES, EXTRA, MOVE_SETS, REACT, DASH, ROLL, JUMP, SPRINT, SPECIAL, RIPOSTE, lockAfterParry, riposteStep, HEADINGS, curve } from './moves.js';
export { DASH, ROLL, JUMP, SPRINT, SPECIAL, RIPOSTE };

export const TICK = 1/60, SUB = 2, STEP = TICK/SUB;
export const RULES = {
  health:100, posture:100, recoverDelay:1.5, recover:10, recoverHurt:4, hurtBelow:25,
  parryWindow:.20, mashedWindow:.07, mashGap:.5, tapHold:.15, buffer:.20,
  hitPause:.10, parryPause:.06, stagger:1.5, light:[.30,.20], heavy:[.45,.30], parryMove:.34, jolt:.30,
  blockCost:2, coolDown:.50, // a blocked hit costs twice the posture in weapon-stats.json; wait between one dash or roll and the next
  hitArc:Math.PI/3, guardArc:Math.PI/2, turn:12, // how far to either side of straight ahead an attack lands and a guard covers; how fast someone not locked on turns
  run:5, walk:1.3, accel:24, radius:.42, arena:12.0, spawn:5,
  count:2.4, roundEnd:3.6, wins:3,
};
export const WEAPON_IDS = ['quillblade','broadwing','longbill'], MAP_IDS = ['saltworks','meadow'];
export const ATTACKS = ['slash1','slash2','slash3','thrust'];
export const SPECIALS = ['sprintAttack','dashAttack','rollAttack','jumpAttack']; // the attack button out of a sprint, dash, roll or jump
export const ARMS = {}; // filled by loadWeapons: timings, reach and damage for each weapon, already at the weapon's own speed
// Moves that get out of the way, by the name of the state. Forward, right and so on follow the order of HEADINGS, 45 degrees apart.
export const MOBILE = { dash:DASH, roll:ROLL, jump:JUMP }, WAYS = Object.keys(HEADINGS);
const PATH = Object.fromEntries(['dash','roll'].map(k => [k,EXTRA[`axe_${k}Forward`].ch.go[2]])); // how far along it is, by time; the same for every weapon and direction
// When a jump clears each attack, in seconds from the press to the hit (slash 1, 2, 3, charged), worked out by the animation
// thread with the game's own body and blade shapes. Hits here go by distance, so the table stands in for height.
export const JUMP_CLEARS = { quillblade:[null,[.36,.56],null,[.34,.48]], broadwing:[[.34,.58],[.34,.56],[.30,.60],[.30,.62]], longbill:[[.34,.48],null,[.34,.54],[.32,.50]] };
export const SPECIAL_CLEARS = { sprintAttack:{ quillblade:[.32,.58], broadwing:[.32,.58], longbill:[.32,.50] }, dashAttack:{ quillblade:[.34,.52], broadwing:[.34,.52], longbill:[.34,.52] }, rollAttack:{ quillblade:[.38,.52], broadwing:[.38,.52] }, jumpAttack:{} };
const PARRY = { slash1:'parryL', slash2:'parryR', slash3:'parryL', thrust:'parryL' };

export function loadWeapons(stats) {
  for (const id of WEAPON_IDS) {
    const s = stats.weapons[id], type = s.set, a = { id, type, speed:s.speed, parried:s.parried, M:{} };
    ATTACKS.forEach((mv,i) => {
      const c = type==='sword' ? MOVES[mv] : EXTRA[type+'_'+mv], t = x => x==null ? null : x/s.speed;
      a.M[mv] = { clip:type==='sword' ? mv : type+'_'+mv, hit:t(c.hit), ahead:t(c.ahead), end:t(c.end), chain:t(c.chain), guard:t(c.guard), total:t(c.total), glint:t(c.glint),
        next:i<2 ? ATTACKS[i+1] : null, damage:s.damage[i], posture:s.posture[i], reach:s.reach[i], near:s.near[i], travel:s.reach[i]+c.ch.root.at(-1)[1],
        parry:c.side || PARRY[mv], heavy:i>1, speed:s.speed, clears:JUMP_CLEARS[id][i], root:c.ch.root.map(([x,y]) => [t(x),y]) };
    });
    SPECIALS.forEach((mv,i) => {
      const clip = type==='sword' ? mv : type+'_'+mv, c = EXTRA[clip], speed = c.jump ? 1 : s.speed, t = x => x==null ? null : x/speed, [damage,posture] = SPECIAL.hits[id][i], reach = SPECIAL.reach[id][i]; // a jump attack keeps the jump's own clock
      a.M[mv] = { clip, speed, hit:t(c.hit), end:t(c.end), chain:t(c.chain), guard:t(c.guard), total:t(c.total), next:mv==='rollAttack' ? 'slash3' : null, damage, posture, reach, near:s.near[0],
        travel:reach+c.ch.root.at(-1)[1], parry:c.side, heavy:!!c.heavy, root:c.ch.root.map(([x,y]) => [t(x),y]), clears:SPECIAL_CLEARS[mv][id], special:true };
    });
    ARMS[id] = a;
  }
}

// ---------- packed input ----------
// loose means not locked on: yaw is then where the player's camera looks, and directions are counted from that.
export const BTN = { attack:1, block:2, rematch:4, map:8, dash:1<<16, roll:1<<17, jump:1<<18, sprint:1<<19, loose:1<<20 }, BITS = (1<<30)-1, SOFT = 1<<30, YAWS = 512; // soft marks an AI block that can't parry, and is never sent
const axis = v => Math.round(Math.max(-1,Math.min(1,v||0))*15)+15; // 0 to 30
export const pack = i => (i.attack?1:0) | (i.block?2:0) | (i.rematch?4:0) | (i.map?8:0) | ((i.weapon||0)&3)<<4 | axis(i.forward)<<6 | axis(i.side)<<11 | (i.dash?BTN.dash:0) | (i.roll?BTN.roll:0) | (i.jump?BTN.jump:0) | (i.sprint?BTN.sprint:0) | (i.loose?BTN.loose|(Math.round((i.yaw||0)/(2*Math.PI)*YAWS)&YAWS-1)<<21:0) | (i.soft?SOFT:0);
export const NEUTRAL = pack({});
const unpack = n => ({ attack:!!(n&1), block:!!(n&2), rematch:!!(n&4), map:n>>3&1, weapon:(n>>4&3)%WEAPON_IDS.length, forward:(Math.min(30,n>>6&31)-15)/15, side:(Math.min(30,n>>11&31)-15)/15, dash:!!(n&BTN.dash), roll:!!(n&BTN.roll), jump:!!(n&BTN.jump), sprint:!!(n&BTN.sprint), loose:!!(n&BTN.loose), yaw:(n>>21&YAWS-1)/YAWS*2*Math.PI, soft:!!(n&SOFT) });
// The AI's buttons as one number, so that a practice fight can be recorded and played again exactly.
export const thought = n => { const { attack, block, dash, roll, jump, sprint, forward, side, soft } = unpack(n); return { attack, block, dash, roll, jump, sprint, forward, side, soft }; };
// What to assume about a player whose next input has not arrived: they keep doing the same.
export const held = n => n;

const fighter = (i, w) => ({ w, x:i?RULES.spawn:-RULES.spawn, z:0, vx:0, vz:0, face:i?-Math.PI/2:Math.PI/2, health:RULES.health, posture:0, state:'free', t:0, move:'', landed:false,
  stopped:false, opening:false, rootWas:0, slide:0, held:false, heldFor:0, queued:-9, block:false, blockAt:-9, lastBlockAt:-9, window:RULES.parryWindow, guardUntil:-9,
  calmAt:-9, clip:'', clipT:0, hitFor:0, hitGuard:0, from:'', flash:9, combo:0,
  keys:0, want:'', wantAt:-9, way:0, heading:0, coolAt:-9, lockUntil:-9, guardLock:-9, lockFor:0, riposteTill:-9, extra:0, extraWas:0, air:-1, gap:99, slip:'', sprint:false, asked:false, loose:false, aim:0, homing:false }); // keys: dash, roll and jump buttons now down; lockUntil and guardLock: when someone who was parried can act and block again; riposteTill, extra: until when the first attack after a parry steps further, and by how much; air: seconds since leaving the ground, or -1; asked: the sprint button is down, which keeps a sprint going but only a new press starts one (the AI needs no double tap, so for it this is always false); gap and slip: how close this swing came and what it passed through

export const copyState = s => ({ ...s, wins:[...s.wins], again:[...s.again], f:[{...s.f[0]},{...s.f[1]}] });

export class Sim {
  // opts: practice (weapon changes apply at once), endless (nobody loses health)
  constructor(opts={}) { this.opts = opts; this.events = []; this.s = null; this.begin([0,0],0); }
  begin(weapons, map) { this.s = { tick:0, now:0, freeze:0, phase:'count', t:0, winner:-1, last:-1, wins:[0,0], again:[false,false], map, f:weapons.map((w,i) => fighter(i,WEAPON_IDS[w%WEAPON_IDS.length])) }; }
  round(input) { const s=this.s; s.phase='count'; s.t=0; s.now=0; s.freeze=0; s.winner=-1; s.again=[false,false]; s.f=[0,1].map(i => fighter(i, WEAPON_IDS[input[i].weapon])); this.emit('round',0); }
  match(input) { this.s.wins=[0,0]; this.round(input); }
  emit(kind, by, data) { this.events.push({ kind, by, tick:this.s.tick, ...data }); }

  dist() { const [a,b]=this.s.f; return Math.hypot(a.x-b.x,a.z-b.z); }
  move(f) { return ARMS[f.w].M[f.move]; }
  // Someone who was parried can do nothing until the winner's first attack has had time to land. That hit gives back the block,
  // but attacking, dodging and walking still wait for the lock to end. Landing a parry ends it early.
  locked(f) { return this.s.now<f.lockUntil-1e-6; }
  free(f) { return this.ready(f) && !this.locked(f); }
  ready(f) { return f.air<0 && (f.state==='free' || (f.state==='attack' && f.t>=this.move(f).guard) || (f.state==='hit' && f.t>=f.hitGuard) || (f.state==='recoil' && this.s.now>=f.guardLock-1e-6) || (!!MOBILE[f.state] && f.t>=MOBILE[f.state].block)); }
  // Can this dash, roll or jump start now? Not during a parry; dash and roll share a wait.
  canMove(f, k) { return this.free(f) && !(f.clip.startsWith('parry') && f.clipT<RULES.parryMove) && (k==='jump' || this.s.now>=f.coolAt); }
  guarding(f) { return this.ready(f) && this.s.now>=f.guardLock-1e-6 && (f.block || this.s.now<f.guardUntil); }

  // a and b are packed inputs. think, if given, is the AI: it is asked before every half tick and plays fighter 1.
  tick(a, b, think) {
    const s=this.s, input=[unpack(a),unpack(b)];
    s.tick++;
    // The host's map choice. A change starts the duel again from round 1.
    if (input[0].map!==s.map) { s.map=input[0].map; this.match(input); this.emit('map',0); return; }
    if (s.phase==='over') { s.again=s.again.map((x,i) => x||input[i].rematch); if (s.again[0]&&s.again[1]) { this.match(input); return; } }
    if (this.opts.practice) s.f.forEach((f,i) => { const w=WEAPON_IDS[input[i].weapon]; if (f.w!==w && f.state==='free') { f.w=w; f.queued=-9; } });
    for (let k=0;k<SUB;k++) { if (think) { Object.assign(input[1],think()); s.f[1].asked=false; } this.step(input); }
    s.t+=TICK;
    if (s.phase==='count' && s.t>=RULES.count) { s.phase='fight'; s.t=0; this.emit('go',0); }
    else if (s.phase==='end' && s.t>=RULES.roundEnd) { if (s.wins.some(w => w>=RULES.wins)) { s.phase='over'; s.t=0; s.again=[false,false]; this.emit('over',s.last); } else this.round(input); }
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
    if (s.phase==='fight') { const lands=f.map(q => this.lands(q)&&q.move); lands.forEach((mv,i) => { if (mv) this.resolve(i,mv); }); f.forEach((q,i) => this.missed(q,i)); this.finish(); }
  }
  buttons(f, i, idle) {
    if (idle) { f.held=i.attack; f.block=false; f.queued=-9; f.opening=false; f.want=''; f.keys=i.dash|i.roll<<1|i.jump<<2; f.sprint=false; f.asked=!!i.sprint; return; }
    if (i.attack && !f.held) { f.queued=this.s.now; f.heldFor=0; }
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
  way(i) { return i.forward||i.side ? (Math.round(Math.atan2(i.side,i.forward)/(Math.PI/4))+8)%8 : 4; }
  walks(f) { return f.air<0 && !this.locked(f) && !MOBILE[f.state] && (f.state==='free' || (this.free(f) && f.state!=='attack')); }
  // The sure hit after a parry is only for the normal first attack. A winner who does something else gives the other their block back.
  waive(f) { if (this.s.now>=f.riposteTill) return; f.riposteTill=-9; this.s.f[1-this.s.f.indexOf(f)].guardLock=-9; }
  // Sprinting forwards, or at most diagonally, and up to speed. ang is which way is forwards.
  rushing(f, ang) { const v=Math.hypot(f.vx,f.vz); return f.sprint && v>=SPECIAL.sprintSpeed && f.vx*Math.sin(ang)+f.vz*Math.cos(ang)>=v*Math.cos(Math.PI*.28); }
  leaping(f) { return (f.state==='jump'||f.move==='jumpAttack') && f.t<JUMP.land; }
  // Which attack the button gives now, or '' if it has to wait. A press in a dash, roll or early jump is kept until its attack can start.
  strike(f, ang) {
    if (f.block&&f.queued<f.blockAt) return '';
    const from=SPECIAL.from[f.state], now=this.s.now;
    if (from) return f.queued>=0 && f.t>=from-1e-6 ? f.state+'Attack' : '';
    if (f.state==='jump' && f.air>=0) return f.queued>=0 && f.t>=SPECIAL.press[0]-1e-6 && f.t<=SPECIAL.press[1]+1e-6 ? 'jumpAttack' : '';
    if (!this.free(f) || (MOBILE[f.state]&&f.t<MOBILE[f.state].act) || f.queued<=now-RULES.buffer) return '';
    return this.rushing(f,ang) ? 'sprintAttack' : 'slash1';
  }
  toward(f, foe) { return Math.atan2(foe.x-f.x,foe.z-f.z); }
  off(f, foe) { const a=this.toward(f,foe)-f.face; return Math.abs(Math.atan2(Math.sin(a),Math.cos(a))); } // how far to the side of f the other fighter is
  turn(f, to, most) { const d=Math.atan2(Math.sin(to-f.face),Math.cos(to-f.face)); f.face+=Math.max(-most,Math.min(most,d)); }
  start(f, move) {
    const foe=this.s.f[1-this.s.f.indexOf(f)], after=move==='slash1'&&this.s.now<f.riposteTill, away=(foe.x-f.x)*f.vx+(foe.z-f.z)*f.vz<0;
    if (f.loose) f.face=after?this.toward(f,foe):f.aim;
    if (after&&away) f.vx=f.vz=0; // sliding back would use up the step
    const extra=after?riposteStep(f.w,this.dist()+foe.slide):0; if (move==='sprintAttack') f.vx=f.vz=0; // its own travel replaces the slide
    Object.assign(f,{ state:'attack', move, t:move==='jumpAttack'?f.t:0, landed:false, stopped:false, queued:-9, rootWas:0, block:false, guardUntil:-9, clip:'', want:'', gap:99, slip:'', extra, extraWas:0, riposteTill:-9, homing:after }); this.emit('swing',this.s.f.indexOf(f),{ move, since:f.t }); }
  leave(f, k, ang) { this.waive(f); f.heading=ang-f.way*Math.PI/4; f.face=ang; this.set(f,k,{ want:'', queued:-9, rootWas:0, block:false, guardUntil:-9, clip:'', slide:0 }); this.emit(k,this.s.f.indexOf(f),{ way:k==='jump'?-1:f.way }); }
  set(f, state, extra) { f.state=state; f.t=0; f.move=''; if (extra) Object.assign(f,extra); }
  advance(f, foe, i, idle) {
    const s=this.s, me=s.f.indexOf(f), M=ARMS[f.w].M; f.t+=STEP; f.clipT+=STEP;
    if (f.state==='attack') { let m=M[f.move];
      // Tap or hold: the first 0.15 s is shared, then a button still held turns the attack into the charged one.
      if (f.move==='slash1' && f.opening && f.t>=RULES.tapHold) { f.opening=false; if (f.held && f.heldFor>=RULES.tapHold-1e-6) { f.move='thrust'; m=M.thrust; this.emit('charge',me); } }
      if (m.next && f.t>=m.chain && f.t<m.guard && f.queued>s.now-RULES.buffer) { f.combo++; this.start(f,m.next); }
      else if (f.t>=m.total) this.set(f,'free'); }
    else if (f.state==='recoil' && !this.locked(f)) this.set(f,'free');
    else if (f.state==='hit' && f.t>=f.hitFor) this.set(f,'free');
    else if (f.state==='stagger' && f.t>=RULES.stagger) { f.posture=0; this.set(f,'free'); }
    else if (f.state==='dash'||f.state==='roll') { const k=f.state, r=curve(PATH[k],f.t); this.push(f,f.heading,r-f.rootWas); f.rootWas=r; f.vx=f.vz=0; if (f.t>=MOBILE[k].total) this.set(f,'free'); }
    else if (f.state==='jump') { if (f.air<0&&f.t>=JUMP.leave&&f.t<JUMP.land-1e-6) f.air=0; if (f.t>=JUMP.total) this.set(f,'free'); }
    if (f.air>=0) { f.air+=STEP; if (f.air>=JUMP.land-JUMP.leave-1e-6) { f.air=-1; this.emit('land',me); } } // someone hit in the air still has to come down
    const ang=i.loose?i.yaw:this.toward(f,foe); f.loose=i.loose; f.aim=i.yaw; // which way is forwards
    if (!idle && f.want && s.now-f.wantAt<RULES.buffer && this.canMove(f,f.want)) this.leave(f,f.want,ang);
    if (f.state==='dash'||f.state==='roll') f.coolAt=s.now+RULES.coolDown; // so the wait starts when the move ends, however it ends
    const strike=!idle&&f.state!=='dead'&&this.strike(f,ang); if (strike) { f.combo=strike==='rollAttack'?2:1; f.opening=f.held&&strike==='slash1'; this.start(f,strike); }
    // Posture drains after a quiet spell, but never while block is held.
    if (f.state!=='stagger' && !MOBILE[f.state] && !this.guarding(f) && !f.sprint && !SPECIALS.includes(f.move) && f.posture>0 && s.now-f.calmAt>RULES.recoverDelay)
      f.posture=Math.max(0, f.posture-(f.health<RULES.hurtBelow?RULES.recoverHurt:RULES.recover)*STEP);
    // Fighters always face each other unless locked in an attack, a stagger or defeat. A dash or roll can go past the other
    // fighter, so it keeps its facing until it can block again and then turns.
    const past=f.state==='dash'||f.state==='roll', free=this.walks(f);
    if (f.sprint&&(idle||this.guarding(f)||!free&&f.state!=='jump')) f.sprint=false; // a jump carries the sprint through, anything else ends it
    if (past) { if (f.t>=MOBILE[f.state].block) this.turn(f,ang,24*STEP); }
    else if (f.loose) { const w=free&&!idle&&(i.forward||i.side); if (this.guarding(f)||f.state==='attack'&&f.t<=.3) this.turn(f,f.homing&&f.state==='attack'?this.toward(f,foe):ang,24*STEP); else if (w) this.turn(f,ang-Math.atan2(i.side,i.forward),RULES.turn*STEP); }
    else if (f.state!=='stagger'&&f.state!=='dead'&&!(f.state==='attack'&&f.t>.3)) f.face=ang;
    let wx=0, wz=0;
    if (free&&!idle) { let fw=i.forward, sd=i.side; const n=Math.hypot(fw,sd); if (n>1) { fw/=n; sd/=n; }
      const side=Math.max(0,Math.min(1,n?fw/Math.hypot(fw,sd)*Math.SQRT2:1)), top=this.guarding(f)?RULES.walk:f.sprint?SPRINT.other+(SPRINT.forward-SPRINT.other)*side:RULES.run; wx=(Math.sin(ang)*fw-Math.cos(ang)*sd)*top; wz=(Math.cos(ang)*fw+Math.sin(ang)*sd)*top; }
    if (this.leaping(f)) { wx=f.vx; wz=f.vz; } // the speed at take-off, with no steering
    const dx=wx-f.vx, dz=wz-f.vz, d=Math.hypot(dx,dz), k=d?Math.min(1,RULES.accel*STEP/d):0; f.vx+=dx*k; f.vz+=dz*k;
    f.x+=f.vx*STEP; f.z+=f.vz*STEP;
    if (f.state==='attack'&&!f.stopped) { const r=curve(M[f.move].root,f.t); this.push(f,f.face,r-f.rootWas); f.rootWas=r;
      if (f.extra&&f.move==='slash1') { const u=Math.max(0,Math.min(1,(f.t-.03)/(M.slash1.hit-.06))), e=f.extra*u*u*(3-2*u); this.push(f,f.face,e-f.extraWas); f.extraWas=e; } }
    if (f.slide>0) { const q=Math.min(f.slide,1.6*STEP); f.slide-=q; this.push(f,this.toward(f,foe)+Math.PI,q); }
  }
  push(f, a, d) { f.x+=Math.sin(a)*d; f.z+=Math.cos(a)*d; }
  separate() { const [a,b]=this.s.f, d=this.dist()||.001, over=2*RULES.radius-d;
    if (over>0 && a.state!=='dead' && b.state!=='dead') { const ux=(b.x-a.x)/d, uz=(b.z-a.z)/d; // Someone dashing, rolling, jumping or lunging is stopped by the other fighter and doesn't shove them.
      const mover=f => !!MOBILE[f.state]||f.state==='attack', ma=mover(a), mb=mover(b), ka=ma===mb?.5:ma?1:0, kb=1-ka; a.x-=ux*over*ka; a.z-=uz*over*ka; b.x+=ux*over*kb; b.z+=uz*over*kb; }
    for (const f of this.s.f) { const r=Math.hypot(f.x,f.z); if (r>RULES.arena) { f.x*=RULES.arena/r; f.z*=RULES.arena/r; } } }
  lands(f) { if (f.state!=='attack'||f.landed) return false; const m=this.move(f); return f.t>=(m.ahead??m.hit)-1e-6 && f.t<=m.end+1e-6 && this.dist()<=m.reach && this.off(f,this.s.f[1-this.s.f.indexOf(f)])<=RULES.hitArc && !this.dodged(f,m); }
  // A wide sweep gives ahead, when it reaches someone straight in front. Fighters face each other, so that is when it can hit.
  // Notes why a swing hit nobody, for the inspect mode and the fight log. It changes nothing in the fight.
  missed(f, i) { if (f.state!=='attack'||f.landed||f.gap<0) return; const m=this.move(f), d=this.dist(), foe=this.s.f[1-i];
    if (f.t>=(m.ahead??m.hit)-1e-6 && f.t<=m.end+1e-6) { f.gap=Math.min(f.gap,d); if (d<=m.reach) f.slip=this.off(f,foe)>RULES.hitArc?'wide':this.dodged(f,m)?foe.state:f.slip; }
    else if (f.t>m.end) { this.emit('miss',i,{ move:f.move, dist:f.gap, reach:m.reach, through:f.slip }); f.gap=-1; } }
  dodged(f, m) { const foe=this.s.f[1-this.s.f.indexOf(f)], safe=MOBILE[foe.state]?.safe; if (safe) return foe.t>=safe[0]-1e-6 && foe.t<=safe[1]+1e-6;
    const clear=this.leaping(foe)&&m.clears, press=foe.t-(f.t-(m.ahead??m.hit)); return !!clear && press>=clear[0]-1e-6 && press<=clear[1]+1e-6; }
  resolve(i, move) {
    const s=this.s, f=s.f[i], foe=s.f[1-i], m=ARMS[f.w].M[move], dist=this.dist(), shaft=dist<m.near, pressed=s.now-foe.blockAt, window=foe.window, was=foe.state; f.landed=true;
    const damage=shaft?Math.round(m.damage/2):m.damage, posture=(shaft?Math.round(m.posture/2):m.posture)*RULES.blockCost; // inside a spear's point only the shaft hits
    if (this.guarding(foe) && this.off(foe,f)<=RULES.guardArc) {
      foe.calmAt=s.now; f.stopped=true; f.vx=f.vz=0;
      if (s.now-foe.blockAt<=foe.window) { // parry
        foe.lastBlockAt=-9; f.calmAt=s.now; f.posture+=ARMS[f.w].parried; s.freeze=Math.max(s.freeze,RULES.parryPause);
        foe.clip=m.parry; foe.clipT=0; foe.lockUntil=foe.guardLock=-9; const broke=f.posture>=RULES.posture;
        this.emit('parry',1-i,{ move, broke, dist, pressed, window, posture:ARMS[f.w].parried }); f.slide=broke?.2:.25;
        if (broke) this.breaks(i); else { const lock=lockAfterParry(ARMS[foe.w].M.slash1.hit), till=s.now+lock; this.set(f,'recoil',{ from:m.parry, lockFor:lock, lockUntil:till, guardLock:till }); foe.riposteTill=till; } }
      else { foe.posture+=posture; foe.clip='jolt'; foe.clipT=0; foe.slide=.15; const broke=foe.posture>=RULES.posture;
        this.emit('block',1-i,{ move, broke, dist, shaft, pressed, window, posture }); if (broke) this.breaks(1-i); }
      return; }
    if (!this.opts.endless) foe.health=Math.max(0,foe.health-damage);
    s.freeze=RULES.hitPause; foe.flash=0; foe.guardLock=-9; foe.vx=foe.vz=0; const [dur,guard]=m.heavy?RULES.heavy:RULES.light;
    this.emit('hit',1-i,{ move, damage, heavy:m.heavy, dist, shaft, was });
    if (foe.health<=0) { foe.slide=0; this.set(foe,'dead',{ block:false }); return; }
    if (foe.state==='stagger') return;
    foe.slide=m.heavy?.30:.20; this.set(foe,'hit',{ hitFor:dur, hitGuard:guard, from:m.heavy?'hitH':m.parry==='parryL'?'hitL':'hitR', queued:-9 });
  }
  breaks(i) { const f=this.s.f[i]; f.posture=RULES.posture; f.slide=.2; this.set(f,'stagger'); f.block=false; this.emit('break',i); }
  finish() {
    const s=this.s, dead=s.f.map(f => f.state==='dead'); if (!dead[0]&&!dead[1]) return;
    s.winner=dead[0]&&dead[1]?-1:dead[0]?1:0; s.last=s.winner; if (s.winner>=0) s.wins[s.winner]++; // if both fall together the round is played again
    s.phase='end'; s.t=0; this.emit('ko',s.winner);
  }
}
export const roundNumber = s => s.wins[0]+s.wins[1]+((s.phase==='end'&&s.winner>=0)||s.phase==='over'?0:1);
export const TIMES = REACT; // reaction clip lengths, for the view
