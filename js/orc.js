// Big Chop, the orc with the great one-sided axe. He fights by Big Toast's rules (boss.js) with his own moves. His stomp cracks the ground:
// it hurts everyone near him who stands on it, so it can be jumped.
import { STEP, RULES, MOBILE, height } from './sim.js';
import { BossSim, BOSS, enlist, pace } from './boss.js';
import { BOSS_MOVES as M, BOSS_CLIPS, BOSS_UNPARRYABLE, STRIDE, HURL, SCALE, bossPose, bossBones, bossAxe, bossSticks } from './orc-moves.js';

export const ORC={ ...BOSS, name:'Big Chop', map:6,
  struck:BOSS_CLIPS.struck.total, ignite:BOSS_CLIPS.ignite.total, walk:STRIDE.speed, leapWait:7,
  health:4.5*RULES.health, pair:{ ...BOSS.pair, size:[[450,200],[900,300],[1500,400],[2100,500]] }, // more health than Big Toast, asked for by Clarence
  shock:{ ...BOSS.shock, color:'#d9803a' },
  pause:[[.55,1.05],[.20,.45]], nag:.15, // shorter rests than Big Toast's: Clarence asked for him to be harder
  shaft:.12, blade:.22 }; // how close to a player the haft and the edge of the axe have to come, besides the player's own radius

// What he can do. See STRINGS in boss.js.
const STRINGS=[
  { id:'chops', moves:['chop','chop2'], near:0, far:5.6, w:3, hot:1.5 }, { id:'combo', moves:['chop','chop2','cleave'], near:0, far:5.4, w:3, hot:3 }, { id:'sweep', moves:['chop','chop2','hook'], near:0, far:5.4, w:2, hot:3 },
  { id:'flurry', moves:['short','chop','chop2','cleave'], near:0, far:3.8, w:1.5, hot:4 }, { id:'storm', moves:['chop','chop2','whirl'], near:0, far:5.2, w:0, hot:3, wait:'spinAt' },
  { id:'cleave', moves:['cleave'], near:0, far:5.4, w:1, hot:.5 }, { id:'hook', moves:['hook'], near:0, far:5.0, w:1.5, hot:1 }, { id:'short', moves:['short','chop'], near:0, far:3.8, w:3, hot:2 },
  { id:'charge', moves:['charge'], near:3.0, far:7.0, w:3, hot:3 }, { id:'rush', moves:['rush'], near:4.5, far:10, w:3, hot:4 },
  { id:'whirl', moves:['whirl'], near:0, far:6.0, w:1.5, hot:2.5, wait:'spinAt' }, { id:'stomp', moves:['stomp'], near:0, far:9, w:3, hot:4, wait:'leapAt' } ];

export const AXE=enlist({ id:'orc', spec:ORC, M, clips:BOSS_CLIPS, pose:bossPose, sticks:bossSticks, drills:{ far:{ hurl:15, skim:15, behind:4.4 } }, thick:ORC.blade, arms:'greataxe', strings:STRINGS, spin:'whirl', leap:'stomp', unparryable:BOSS_UNPARRYABLE, patient:true,
  numbers:['axeT','axeX','axeZ','axeA','axeOut','axeRate','axeAt','axeFlat'], check:b => [0,1].includes(b.axeFlat)&&(b.axeT===-1||b.axeT>=0&&b.axeT<9&&b.axeOut>0&&b.axeOut<40&&b.axeRate>0), sounds:{ stomp:[['roar',.80],['crack',M.stomp.hits[0].at]], ignite:'roar' } });

// Where the haft and the cutting edge are at every half tick of every hit, worked out once.
const paths={}, path=k => paths[k]??=M[k].hits.map(h => { const rows=[]; for (let t=h.at;t<=h.end+STEP;t+=STEP) rows.push(bossAxe(bossPose(M[k],t))); return rows; });
// Does a piece of the axe come within r of an upright line from y0 to y1 at (x, z)?
const near=([a,b], x, z, y0, y1, r) => { for (let i=0;i<=8;i++) { const u=i/8, [px,py,pz]=a.map((v,j) => v+(b[j]-v)*u), dy=py<y0?y0-py:py>y1?py-y1:0; if (Math.hypot(px-x,dy,pz-z)<=r) return true; } return false; };

// The axe throw. He throws it at one player; it flies on to the edge of the arena, bounces off and comes back to his hand, and can hurt everyone once on each way. It flashes red, so neither a block nor a parry helps.
// near, far: how far away the player is when he does it; room: how much way there has to be to the edge; hop: how far he jumps back first; apart: seconds between two throws; odds: how likely each time he could, before and after half health.
// out, back: metres a second; least: seconds it is away at least. wide, long: how far to the side and along its way it reaches, besides the player's own radius. edge: how far from a fighter's last place at the edge its middle turns round.
// hot: how many times faster it flies after half health, on top of his own faster pace, asked for by Clarence.
// flat: the same for the axe thrown from the side, which spins lying flat, close to the floor: often is its share of the throws, and whoever has their feet higher than clear jumps over it.
// bend: how far it follows the direction it bounced off in, as a share of the way back, before it has turned to him.
export const flies=f => f.hot?THROWN.hot:1;
export const THROWN={ near:1.2, far:15, room:6, hop:2.6, apart:20, first:9, odds:[.5,.7], out:16, back:13, least:1.85, wide:.70, long:1.30, edge:.7, bend:.40, turn:.32, hot:1.3,
  flat:{ often:.5, wide:1.60, long:1.20, clear:.4 } };
const throwing=f => f.move==='hurl'||f.move==='skim';
const hand=(k, t) => { const b=bossBones(bossPose(M[k],t)).axe; return b.at.map((v,i) => (v+b.y[i]*HURL.pivot)*SCALE); }, FROM=[hand('hurl',HURL.out),hand('skim',HURL.out)], TO=hand('hurl',HURL.back);
const beside=(f, [right,,ahead]) => { const s=Math.sin(f.face), c=Math.cos(f.face); return [f.x+ahead*s-right*c,f.z+ahead*c+right*s]; };

// f.axeT: seconds since the axe left his hands, or -1 while he holds it; axeX, axeZ, axeA: from where and which way; axeOut: how far it is to the edge; axeRate: how fast he goes through the rounds of waiting; axeAt: no throw sooner than this; axeFlat: 1 when he threw it from the side.
export class OrcSim extends BossSim {
  get kit() { return AXE; }
  place(weapons) { super.place(weapons); Object.assign(this.s.f[1],{ axeT:-1, axeX:0, axeZ:0, axeA:0, axeOut:0, axeRate:1, axeAt:THROWN.first, axeFlat:0 }); }
  // How far it is from here to where the axe turns round.
  reach(x, z, a) { const s=Math.sin(a), c=Math.cos(a); let d=0; while (d<40&&this.open(x+s*d,z+c*d)>THROWN.edge) d+=.25; return d; }
  // The whole flight: where it turns round, the corner its way back bends about, his hand, and how long both ways take.
  course(f) {
    const s=Math.sin(f.axeA), c=Math.cos(f.axeA), x=f.axeX+s*f.axeOut, z=f.axeZ+c*f.axeOut, e=.05; let nx=this.open(x+e,z)-this.open(x-e,z), nz=this.open(x,z+e)-this.open(x,z-e); const n=Math.hypot(nx,nz)||1; nx/=n; nz/=n; // nx, nz: away from the edge
    const k=2*Math.min(0,s*nx+c*nz), [hx,hz]=beside(f,TO), way=Math.hypot(hx-x,hz-z), mid={ x:x+(s-k*nx)*way*THROWN.bend, z:z+(c-k*nz)*way*THROWN.bend }; this.keep(mid,1);
    const out=f.axeOut/THROWN.out, long=(Math.hypot(mid.x-x,mid.z-z)+Math.hypot(hx-mid.x,hz-mid.z)+way)/2, back=Math.max(long/THROWN.back,THROWN.least-out); return { x, z, mx:mid.x, mz:mid.z, hx, hz, out, back, total:out+back }; }
  // Where the axe is t seconds after it left his hands, and which way it goes.
  axeAt(f, t, w=this.course(f)) {
    if (t<w.out) { const s=Math.sin(f.axeA), c=Math.cos(f.axeA); return { x:f.axeX+s*THROWN.out*t, z:f.axeZ+c*THROWN.out*t, dx:s, dz:c, leg:0 }; }
    const u=Math.min(1,(t-w.out)/w.back), v=1-u, dx=v*(w.mx-w.x)+u*(w.hx-w.mx), dz=v*(w.mz-w.z)+u*(w.hz-w.mz), n=Math.hypot(dx,dz)||1; return { x:v*v*w.x+2*u*v*w.mx+u*u*w.hx, z:v*v*w.z+2*u*v*w.mz+u*u*w.hz, dx:dx/n, dz:dz/n, leg:1 }; }
  busy(f) { return f.axeT>=0; }
  special(f, foe) {
    if (this.busy(f)) return true; const d=this.span(), a=this.toward(f,foe), off=a-f.face; if (this.s.now<f.axeAt||d<THROWN.near||d>THROWN.far||Math.cos(off)<.83||this.reach(f.x,f.z,a)<THROWN.room||this.random(f)>=THROWN.odds[+f.hot]) return false;
    f.axeAt=this.s.now+THROWN.apart; f.moves=''; f.last='hurl'; this.begins(f,foe,this.random(f)<THROWN.flat.often?'skim':'hurl'); return true; }
  begins(f, foe, k) { super.begins(f,foe,k); if (throwing(f)) f.far=-THROWN.hop; }
  // The axe leaves his hands.
  during(f, m, quick) {
    if (!throwing(f)) return; const at=t => f.t>=t-1e-6&&f.t-STEP*quick<t-1e-6;
    if (at(HURL.out)) { const flat=+(f.move==='skim'), [x,z]=beside(f,FROM[flat]); Object.assign(f,{ axeT:0, axeFlat:flat, axeX:x, axeZ:z, axeA:f.face, axeOut:this.reach(x,z,f.face) }); this.emit('hurl',1); }
    // The rounds of waiting he needs until it is back, a little faster or slower so that they end in time. The others are left out.
    if (at(HURL.wait)&&f.axeT>=0) { const last=HURL.back-HURL.wait-HURL.loops*HURL.round, left=(this.course(f).total-f.axeT)/flies(f)-last, n=Math.max(1,Math.min(HURL.loops,Math.round(left/HURL.round))); f.axeRate=n*HURL.round/left; f.t+=(HURL.loops-n)*HURL.round; } }
  giant(f, foe, idle) {
    const quick=pace(f), waits=f.axeT>=0&&f.state==='attack'&&f.t>=HURL.wait+STEP&&f.t<HURL.back-(HURL.back-HURL.wait-HURL.loops*HURL.round); if (waits) f.t+=STEP*quick*(f.axeRate-1);
    super.giant(f,foe,idle); if (f.axeT<0||f.state==='attack'&&f.t<HURL.out+STEP/2) return; const was=f.axeT, w=this.course(f); f.axeT+=STEP*quick*flies(f);
    if (was<w.out&&f.axeT>=w.out) this.emit('bounce',1); else if (Math.floor(was/THROWN.turn)!==Math.floor(f.axeT/THROWN.turn)) this.emit('whirr',1); if (f.axeT>=w.total) { f.axeT=-1; this.emit('caught',1); } }
  // The flying axe hurts whoever is in its way, once on the way out and once on the way back. When he has been brought to his knees it hurts nobody any more.
  lands(f) {
    if (!f.giant||!throwing(f)) return super.lands(f); if (f.state!=='attack'||f.axeT<=0) return false; const foe=this.s.f[0], a=this.axeAt(f,f.axeT); if (a.leg<=f.hitN||foe.state==='dead'||this.immune(foe)) return false;
    const safe=MOBILE[foe.state]?.safe; if (safe&&foe.t>=safe[0]-1e-6&&foe.t<=safe[1]+1e-6) return false;
    const x=foe.x-a.x, z=foe.z-a.z, { wide, long }=f.axeFlat?THROWN.flat:THROWN; if (Math.abs(x*a.dz-z*a.dx)>wide+ORC.body[2]||Math.abs(x*a.dx+z*a.dz)>long+ORC.body[2]||f.axeFlat&&height(foe)>THROWN.flat.clear) return false; f.hitN=a.leg; return true; }
  // A guard has to face the axe, not him.
  off(f, foe) { const b=this.s.f[1]; if (f.giant||!foe.giant||!throwing(b)||b.axeT<0||!this.flown) return super.off(f,foe); const a=this.axeAt(b,b.axeT); return super.off(f,{ x:f.x-a.dx, z:f.z-a.dz }); }
  resolve(i, move) { this.flown=i===1&&(move==='hurl'||move==='skim'); try { return super.resolve(i,move); } finally { this.flown=false; } }
  string(f, foe, id) { super.string(f,foe,id); if (id==='storm') f.spinAt=this.s.now+this.spec.spinWait*.7; } // a string with a whirlwind in it counts as one
  strikes(f, foe, m, n) {
    const h=m.hits[n], x=foe.x-f.x, z=foe.z-f.z; if (h.by==='body') return Math.hypot(x,z)<=h.ring&&height(foe)<.5; // the stomp has no axe in it
    if (super.strikes(f,foe,m,n)) return true;
    const s=Math.sin(f.face), c=Math.cos(f.face), right=z*s-x*c, ahead=x*s+z*c, up=height(foe), rows=path(f.move)[n], [shaft,edge]=rows[Math.min(rows.length-1,Math.round((f.t-h.at)/STEP))], y0=up+ORC.body[0], y1=up+Math.max(ORC.body[1],h.tall||0), r=ORC.body[2];
    return near(shaft,right,ahead,y0,y1,r+ORC.shaft)||near(edge,right,ahead,y0,y1,r+ORC.blade); }
}
