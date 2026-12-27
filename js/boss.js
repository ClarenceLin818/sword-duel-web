// The boss fight: one player against Big Toast on Ember Isle. The player keeps every rule of a duel; the boss, always fighter 1,
// has his own. He decides for himself from a seed kept in the state, so a fight still plays back exactly from the player's buttons.
import { Sim, ARMS, RULES, STEP, SPECIAL, IMPACT, MOBILE, THROW, CRITICAL, RIPOSTE, height, pack } from './sim.js';
import { BOSS_MOVES as M, BOSS_CLIPS, STRIDE, bossPose, bossSticks, along, BODY, SCALE } from './boss-moves.js';

export const BOSS = {
  name:'Big Toast', map:4, start:[-9,7], // he and the player start this far along x from the middle
  health:3*RULES.health, posture:2*RULES.posture, // asked for by Clarence: three times and double the player's
  parried:28,                 // posture he loses when an attack of his is parried
  radius:1.10,                // his body on the floor
  kneel:3.0, critical:2.4,    // how long a posture break lasts, and until when a critical strike can start
  struck:1.5, ignite:BOSS_CLIPS.ignite.total, // how long a critical strike and his rage at half health take
  turn:2.4, aim:2.9, walk:STRIDE.speed, accel:8, // radians a second while walking and while winding up; metres a second
  hot:.5,                     // from this share of his health on he is furious and red, and the marshmallows burn: shorter breaks, longer combos
  haste:1.25,                 // his attacks run this much faster from then on, asked for by Clarence
  step:4,                     // the player's first attack after a parry can cover this much, because his sticks reach so far
  // how long he rests between two strings, before and after the marshmallows burn; how much every hit he takes shortens it
  pause:[[.70,1.30],[.25,.55]], nag:.20, spinWait:9, leapWait:9, first:1.2,
  front:.95,                  // half the width of the strip his fists cover in front of him
  body:[.30,1.45,.32],        // the player as an upright capsule: from, to, radius
};
const EDGE=BOSS.radius-RULES.radius; // how much further out his body starts than a fighter's
// How fast his clock runs during an attack. Every time in his moves is at speed 1.
export const pace=f => f.giant&&f.hot&&f.state==='attack'?BOSS.haste:1;
const wrap=a => Math.atan2(Math.sin(a),Math.cos(a));

// What he can do, as strings of moves. near and far: the distances between the two middles he starts it from. hot: only, or more often, once the marshmallows burn.
export const STRINGS=[
  { id:'swat', moves:['swat'], near:0, far:5.6, w:2, hot:1 }, { id:'swats', moves:['swat','swat2'], near:0, far:5.6, w:3, hot:2 }, { id:'combo', moves:['swat','swat2','smash'], near:0, far:5.2, w:2, hot:5 },
  { id:'smash', moves:['smash'], near:0, far:5.4, w:2, hot:1 }, { id:'drum', moves:['drum'], near:0, far:4.8, w:2, hot:3 }, { id:'clap', moves:['clap'], near:0, far:4.8, w:2.5, hot:2 },
  { id:'poke', moves:['poke'], near:3.2, far:7.2, w:4, hot:3 }, { id:'spin', moves:['spin'], near:0, far:6.0, w:2.5, hot:4, wait:'spinAt' }, { id:'leap', moves:['flop'], near:0, far:12, w:1.5, hot:2.5, wait:'leapAt' } ];

ARMS.sticks={ id:'sticks', type:'boss', speed:1, parried:BOSS.parried, M:Object.fromEntries(Object.entries(M).map(([k,m]) => { const h=m.hits[0]; return [k,{ clip:k, speed:1, hit:h.at, end:m.hits.at(-1).end, chain:m.chain??null, guard:m.total, total:m.total, next:null, damage:h.damage, posture:h.posture, reach:5, near:0, travel:5, parry:h.side, heavy:h.heavy, arc:[-1,1], root:[[0,0]] }]; })) };

// Where both sticks are during every hit, worked out once: for each half tick, [fist, marshmallow] per stick, before he is moved and turned.
const paths={}; const path=k => paths[k]??=(m => m.hits.map(h => { const rows=[]; for (let t=h.at;t<=h.end+STEP;t+=STEP) { const s=bossSticks(bossPose(m,t)); rows.push((h.by==='both'?['r','l']:[h.by]).map(x => s[x])); } return rows; }))(M[k]);
// The shortest distance between a stick and an upright line from y0 to y1 at (x, z), as [distance, how far along the stick].
function apart([a,b], x, z, y0, y1) { let best=9, at=0; for (let i=0;i<=8;i++) { const u=i/8, px=a[0]+(b[0]-a[0])*u, py=a[1]+(b[1]-a[1])*u, pz=a[2]+(b[2]-a[2])*u, dy=py<y0?y0-py:py>y1?py-y1:0, d=Math.sqrt((px-x)**2+dy*dy+(pz-z)**2)-(u>.8?BODY.thick*SCALE:.10); if (d<best) { best=d; at=u; } } return [best,at]; }

export class BossSim extends Sim {
  // opts.seed: any whole number. The same seed and buttons give the same fight.
  constructor(opts={}) { super({ practice:true, seed:1, ...opts, boss:true }); }
  begin(weapons) { super.begin([weapons[0],0],BOSS.map); this.place(); }
  round(input) { super.round([input[0],{ ...input[1], weapon:0 }]); this.place(); }
  place() {
    const [you,f]=this.s.f, extra=this.s.tick; you.x=BOSS.start[0]; you.face=Math.PI/2;
    Object.assign(f,{ w:'sticks', x:BOSS.start[1], face:-Math.PI/2, health:BOSS.health, giant:true, hot:false, seed:((this.opts.seed|0)+Math.imul(extra,7919))|0, hitN:-1, moves:'', wait:BOSS.first, goWas:0, far:1, spinAt:0, leapAt:3, last:'', stride:0, ang:0 }); }
  get goal() { return 1; } // one win ends it
  full(f) { return f.giant?BOSS.posture:RULES.posture; }
  blow(f, move) { return f.giant?{ ...ARMS.sticks.M[move], ...M[move].hits[Math.max(0,f.hitN)], near:0, parry:M[move].hits[Math.max(0,f.hitN)].side }:super.blow(f,move); }
  wide(foe) { return foe.giant?BOSS.radius:super.wide(foe); }
  kneelTill() { return BOSS.critical; }
  // The step brings the player to him from wherever his stick was parried.
  riposte(f, foe) { return Math.min(BOSS.step,Math.max(0,this.dist()+foe.slide-RIPOSTE.reach[f.w]+RIPOSTE.spare)); }
  // Distances count to the outside of his body, so that every reach in the weapon numbers still holds.
  span() { const [a,b]=this.s.f; return Math.hypot(a.x-b.x,a.z-b.z); }
  dist() { return this.span()-EDGE; }
  random(f) { f.seed=f.seed+0x6D2B79F5|0; let t=Math.imul(f.seed^f.seed>>>15,1|f.seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }

  // ---------- the player's side ----------
  steady(f) { return f.giant?f.state!=='stagger'&&f.state!=='dead':super.steady(f); } // hits don't stop him
  guarding(f) { return !f.giant&&super.guarding(f); }
  aims(f, foe, yaw) { const a=this.toward(f,foe)-yaw, front=Math.cos(a); return front>=Math.cos(RULES.aimArc)||front>0&&Math.abs(Math.sin(a))*this.span()<=RULES.aimLine+EDGE; }
  touches(f, foe, m) {
    if (this.dist()>m.reach||f.t>m.end+1e-6) return false; const x=foe.x-f.x, z=foe.z-f.z, s=Math.sin(f.face), c=Math.cos(f.face), left=x*c-z*s, ahead=x*s+z*c;
    if (ahead>0&&Math.abs(left)<=BOSS.radius) return f.t>=(m.ahead??m.hit)-1e-6;
    const row=f.t>=m.hit-1e-6&&m.blade?.[Math.min(m.blade.length-1,Math.round((f.t-m.hit)/STEP))]; if (!row) return false;
    for (let k=0;k<row.length;k+=4) { const ax=row[k]/100, az=row[k+1]/100, dx=row[k+2]/100-ax, dz=row[k+3]/100-az, u=Math.max(0,Math.min(1,((left-ax)*dx+(ahead-az)*dz)/(dx*dx+dz*dz||1))); if (Math.hypot(left-ax-dx*u,ahead-az-dz*u)<=BOSS.radius) return true; }
    return false; }
  dodged(f, m) { return f.giant?super.dodged(f,m):false; } // he never dodges
  missed(f, i) { if (!f.giant) super.missed(f,i); }
  fetch(f) { if (!f.giant) super.fetch(f); }
  separate() {
    const [a,b]=this.s.f, need=RULES.radius+BOSS.radius, d=this.span()||.001;
    // A roll goes between his legs. Whoever ends up inside him is eased out instead of thrown out.
    if (d<need&&a.state!=='dead'&&b.state!=='dead'&&a.state!=='roll') { const ux=(a.x-b.x)/d, uz=(a.z-b.z)/d, k=Math.min(need-d,Math.max(8*STEP,need-d<.25?need-d:0)); a.x+=ux*k; a.z+=uz*k; this.keep(a,0);
      const over=need-this.span(); if (over>.01&&need-d<.25) { b.x-=ux*over; b.z-=uz*over; } }
    this.keep(a,0); this.keep(b,EDGE); }
  resolve(i, move) {
    if (i===1) return super.resolve(1,move);
    const s=this.s, f=s.f[0], foe=s.f[1], m=ARMS[f.w].M[move], far=move==='throw', jump=move==='jumpAttack'&&IMPACT.jumpAttack, sure=move==='critical', dist=this.dist(), was=foe.state; if (!far) f.landed=true;
    const damage=m.damage, cost=m.posture, before=foe.posture; // a spear does its full damage from close by too: he is too big to be inside its point, and hits don't push him back out
    foe.health=this.opts.endless?foe.health:Math.max(0,foe.health-damage); foe.flash=0; s.freeze=Math.max(s.freeze,sure?IMPACT.critical.pause:jump?jump.pause[f.w]:SPECIAL.steady.jumpAttack.pause); if (m.special) f.vx=f.vz=0;
    if (!sure&&foe.state!=='stagger'&&foe.health>0) { foe.calmAt=s.now; foe.posture=Math.min(BOSS.posture,before+cost*RULES.hitCost); }
    const broke=foe.posture>=BOSS.posture&&foe.state!=='stagger'&&foe.health>0;
    this.emit('hit',1,{ move, damage, heavy:m.heavy, dist, shaft:false, was, steady:false, posture:foe.posture-before, broke });
    if (foe.state==='free') foe.wait-=BOSS.nag;
    if (foe.health<=0) { foe.slide=0; foe.vx=foe.vz=0; this.set(foe,'dead',{ block:false }); }
    else if (sure) { foe.posture=0; this.set(foe,'hit',{ hitFor:BOSS.struck, from:'struck' }); }
    else if (broke) this.breaks(1);
    return 'hit'; }
  breaks(i) { super.breaks(i); if (i) { const f=this.s.f[1]; f.slide=0; f.vx=f.vz=0; f.moves=''; } }

  // ---------- his side ----------
  advance(f, foe, i, idle) { if (f.giant) this.giant(f,foe,idle); else super.advance(f,foe,i,idle); }
  lands(f) {
    if (!f.giant) return super.lands(f); if (f.state!=='attack') return false;
    const foe=this.s.f[0], m=M[f.move], n=m.hits.findIndex((h,k) => k>f.hitN&&f.t>=h.at-1e-6&&f.t<=h.end+1e-6); if (n<0||foe.state==='dead') return false;
    const safe=MOBILE[foe.state]?.safe; if (safe&&foe.t>=safe[0]-1e-6&&foe.t<=safe[1]+1e-6) return false;
    if (foe.state==='attack'&&foe.move==='critical') return false;
    if (!this.strikes(f,foe,m,n)) return false; f.hitN=n; return true; }
  // Do the sticks touch the player at this moment? h.tall: a stick this high still counts, because he bends to reach someone small beside him.
  strikes(f, foe, m, n) {
    const h=m.hits[n], x=foe.x-f.x, z=foe.z-f.z, s=Math.sin(f.face), c=Math.cos(f.face), right=z*s-x*c, ahead=x*s+z*c, up=height(foe);
    if (h.near&&Math.hypot(x,z)<=h.near) return true;
    if (h.ring&&Math.hypot(x,z)<=h.ring&&up<.5||h.front&&ahead>0&&ahead<=h.front&&Math.abs(right)<=BOSS.front) return true;
    const rows=path(f.move)[n], row=rows[Math.min(rows.length-1,Math.round((f.t-h.at)/STEP))];
    return row.some(q => apart(q,right,ahead,up+BOSS.body[0],up+Math.max(BOSS.body[1],h.tall))[0]<=BOSS.body[2]); }
  begins(f, foe, k) { const m=M[k]; Object.assign(f,{ hitN:-1, landed:false, stopped:false, goWas:0, begun:0, still:0, far:m.leap?Math.max(m.leap[0],Math.min(m.leap[1],this.span()-1.7)):1 }); this.set(f,'attack',{ move:k }); f.vx=f.vz=0; this.emit('swing',1,{ move:k, since:0 }); }
  // Picks what to do next from where the player is.
  decide(f, foe) {
    const s=this.s, d=this.span(), off=wrap(this.toward(f,foe)-f.face), side=Math.abs(off), hot=f.hot;
    if (side>1.75&&d<5.4) { const r=this.random(f); if (r<.25&&s.now>=f.spinAt) return this.string(f,foe,'spin'); if (r<.85) { f.moves=''; f.last='behind'; return this.begins(f,foe,off<0?'behind':'behindL'); } f.wait=.25; return; }
    if (side>.6) return; // keeps turning
    const can=STRINGS.filter(o => d>=o.near&&d<=o.far&&(!o.wait||s.now>=f[o.wait])), w=o => (hot?o.hot:o.w)*(o.id===f.last?.25:1), sum=can.reduce((a,o) => a+w(o),0); if (!sum) return;
    let r=this.random(f)*sum; const o=can.find(q => (r-=w(q))<0)||can[0]; this.string(f,foe,o.id); }
  string(f, foe, id) { const o=STRINGS.find(q => q.id===id); f.last=id; if (id==='spin') f.spinAt=this.s.now+BOSS.spinWait*(f.hot?.7:1); if (id==='leap') f.leapAt=this.s.now+BOSS.leapWait; f.moves=o.moves.slice(1).join(); this.begins(f,foe,o.moves[0]); }
  rests(f, extra=0) { const [a,b]=BOSS.pause[+f.hot]; this.set(f,'free',{ wait:a+(b-a)*this.random(f)+extra, moves:'' }); }
  giant(f, foe, idle) {
    const s=this.s, quick=pace(f); f.t+=STEP*quick; f.clipT+=STEP; const to=this.toward(f,foe); let speed=0;
    if (f.state==='dead') return;
    if (idle) { if (f.state!=='attack') { this.turn(f,to,BOSS.turn*STEP); f.vx=f.vz=0; } else if (f.t>=M[f.move].total) this.ends(f); return; }
    if (f.state==='attack') { const m=M[f.move], next=f.moves.split(',')[0];
      if (f.t<m.aim) this.turn(f,to,BOSS.aim*(m.leap?1.5:1)*quick*STEP);
      const go=along(m.go,f.t)*f.far, step=go-f.goWas; f.goWas=go; if (step>0) { const a=m.turns&&!m.leap?to:f.face, room=this.span()-(RULES.radius+BOSS.radius)-.25; this.push(f,a,Math.cos(to-a)>.5?Math.min(step,Math.max(0,room)):step); } // he never walks over the player
      if (next&&f.t>=m.chain&&this.span()<6.2&&Math.abs(wrap(to-f.face))<1.6) { f.moves=f.moves.split(',').slice(1).join(); this.begins(f,foe,next); }
      else if (f.t>=m.total) { this.ends(f); this.rests(f); }
      if (f.state==='attack'&&m.slam&&f.t>=m.hits.at(-1).at+.04-1e-6&&f.t-STEP*quick<m.hits.at(-1).at+.04-1e-6) this.emit('slam',1,{ move:f.move }); }
    else if (f.state==='recoil') { if (!this.locked(f)) this.rests(f,-.35); }
    else if (f.state==='stagger') { if (f.t>=BOSS.kneel&&!this.executes(foe)) { f.posture=0; this.rests(f,-.4); } }
    else if (f.state==='hit') { if (f.t>=BOSS.struck) this.rests(f,-.4); }
    else if (f.state==='ignite') { if (f.t>=BOSS.ignite) this.rests(f,-.6); }
    if (f.state==='free') { f.wait-=STEP; this.turn(f,to,BOSS.turn*STEP); const d=this.span();
      if (!f.hot&&f.health<=BOSS.health*BOSS.hot) { f.hot=true; f.vx=f.vz=0; this.set(f,'ignite'); this.emit('ignite',1); }
      else if (f.wait<=0&&foe.state!=='dead') this.decide(f,foe);
      if (f.state==='free') speed=d>4.4?BOSS.walk*(f.hot?1.25:1):d<2.2&&f.wait>.3?-1:0; }
    const vx=Math.sin(f.face)*speed, vz=Math.cos(f.face)*speed, dx=vx-f.vx, dz=vz-f.vz, n=Math.hypot(dx,dz), k=n?Math.min(1,BOSS.accel*STEP/n):0; f.vx+=dx*k; f.vz+=dz*k; if (f.state==='free') { f.x+=f.vx*STEP; f.z+=f.vz*STEP; }
    if (f.state!=='stagger'&&f.posture>0&&s.now-f.calmAt>RULES.recoverDelay) f.posture=Math.max(0,f.posture-(f.health<BOSS.health*RULES.hurtBelow/100?RULES.recoverHurt:RULES.recover)*STEP);
    if (f.slide>0) { const q=Math.min(f.slide,1.6*STEP); f.slide-=q; this.push(f,to+Math.PI,q); } }
  ends(f) { f.face=wrap(f.face+M[f.move].turns*Math.PI/180); this.set(f,'free'); }
}

// How far the campfires have erupted, 0 or 1, and the seconds since (0 before). Only for show: they hurt nobody.
export function erupted(f, extra=0) { const t=f.giant&&f.hot&&f.state!=='dead'?f.state==='ignite'?f.t+extra-BOSS_CLIPS.ignite.burst:9:-1; return t<0?[0,0]:[1,t]; }
