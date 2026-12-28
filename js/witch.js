// The Mountain Witch, a mini-boss: half as tall again as a fighter, with a boss's name and health bar. She fights by the bosses' rules (boss.js), alone or against up to four friends.
// Young she keeps away: small knives while she glides backwards, potions that leave a cloud of poison, dashes, and a bite for whoever she can pull to her. At half her health she turns into an old hag who runs on hands and feet, leaps on people and rakes them with nails full of poison.
import { RULES, STEP, MOBILE, ARMS, height } from './sim.js';
import { BossSim, BOSS, enlist, pace, seat } from './boss.js';
import { WITCH_MOVES as M, WITCH_CLIPS, WITCH_WILD, WITCH_UNPARRYABLE, THROWS, FLIT, SCUTTLE, RUN, HOLDS, FEED, MAUL, STRIDE, BODY, SCALE, bossPose, bossBones, bossSticks, along, carried } from './witch-moves.js';
import { POISON, healthy, cure, dose, wears } from './poison.js';

export const WITCH={ ...BOSS, name:'Mountain Witch', map:1, start:[-6,5],
  pair:{ ...BOSS.pair, size:[[250,120],[720,220],[1280,320],[1800,420]] }, // her health and posture against one, two, three and four
  parried:42, thrown:10,      // posture she loses when a cut or a slash of hers is parried, and when it is only a knife she threw
  radius:.52, kneel:2.6, critical:2.0, struck:WITCH_CLIPS.struck.total, ignite:WITCH_CLIPS.ignite.total,
  turn:5.4, aim:6.0, walk:STRIDE.speed, accel:16, hot:.55, haste:1.15,
  step:2.4, follow:40, front:.55, quiet:true,
  pause:[[.95,1.55],[.45,.90]], nag:0, first:1.0,
  // Where she wants to be: nearer than far, further away than near; how fast she comes, backs away and circles. [young, old]
  drift:[{ far:6.5, near:4.0, comes:3.2, backs:1.3, round:1.6, turns:[1.2,2.6] },{ far:4.2, near:2.4, comes:4.6, backs:1.5, round:3.4, turns:[.35,.9] }],
  shock:{ ...BOSS.shock, color:'#9b5cf0' },
  waits:{ leapAt:[6.5,5.0], spinAt:[4.6,3.6], flitAt:[4.5,3.0] }, // at least this long from one to the next. leapAt: the bite, spinAt: a potion, or a run on all fours, flitAt: a dash
  firsts:{ leapAt:5, spinAt:1.5, flitAt:1.5 },
  close:2.8, slips:.35,       // whoever comes this near makes her dash away this often
  reels:.45,                  // a hit slows her for this long, and she doesn't dash out of it
  reach:{ bite:[1.75,.85], pounce:[1.75,.90] }, // how far in front of her a grab catches someone, between the two middles, and how far to either side
  guarded:2 };                // how much likelier the bite is against someone who is blocking

// Doses of poison, see poison.js. In her first shape only the potions are poisoned, in her second everything.
export const VENOM={ potion:60, cloud:40, old:{ claw1:35, claw2:35, claw3:35, maul:100, shockwave:35 } };
// Knives. speed: metres a second. fan: how many fly, and how many degrees apart. high: how high she aims at the player. lead, odds: how far ahead of someone running she aims, and how often. size: how far beside its line one still hits, besides the player's own width. stays: seconds one sticks in the ground.
const HELD=.06; // seconds that everything stands still at each blow to somebody she holds, so that the eye catches it with the sound. Half as long at the quick swipes
export const KNIFE={ speed:16, fan:3, apart:9, high:1.05, lead:.8, odds:.45, size:.10, over:2.2, stays:1.2, drop:.02, edge:.05 };
// The potion. time: how long it flies, at least and at most, and seconds for every metre. gravity in its arc. cloud: how wide what comes out of it is and how long it stays; a dose of it counts after soft seconds.
export const FLASK={ time:[.60,1.15,.105], gravity:15, lead:.7, size:.24, stays:.6, cloud:{ reach:2.5, lasts:4, soft:.30, most:3 } };

const STRINGS=[
  { id:'knives', moves:['knives'], near:2.6, far:16, w:2, hot:0 }, { id:'twice', moves:['knives','knives2'], near:2.6, far:14, w:4, hot:0 }, { id:'slip', moves:['flit','knives'], near:0, far:10, w:2.5, hot:0, wait:'flitAt' },
  { id:'potion', moves:['potion'], near:2.8, far:12, w:6.5, hot:0, wait:'spinAt' }, { id:'bite', moves:['bite'], near:0, far:6.2, w:4, hot:0, wait:'leapAt' },
  { id:'cut', moves:['cut'], near:0, far:2.7, w:4, hot:0 }, { id:'parting', moves:['cut','knives'], near:0, far:2.7, w:3, hot:0 },
  { id:'rakes', moves:['claw1','claw2'], near:0, far:4.0, w:0, hot:2.5 }, { id:'frenzy', moves:['claw1','claw2','claw3'], near:0, far:4.0, w:0, hot:4 }, { id:'ribs', moves:['claw3'], near:0, far:3.8, w:0, hot:1 },
  { id:'hunt', moves:['sprint'], near:3.6, far:40, w:0, hot:9, wait:'spinAt' }, { id:'spider', moves:['skitter','sprint'], near:0, far:7, w:0, hot:4.5, wait:'spinAt' }, { id:'dodge', moves:['skitter','claw3'], near:0, far:4, w:0, hot:1.5, wait:'flitAt' } ];
const PART={ knife:9, cloud:4 }, numbers=['kn','way','wayAt','veer','flitAt','prey','apart0','flT','flX','flY','flZ','flA','flV','flUp','flFor','flEnd','flHow','lead'];
export const HOW={ flies:0, ground:1, struck:2, parried:3, edge:4, blocked:5 };
export const NAILS=enlist({ id:'witch', spec:WITCH, M, clips:WITCH_CLIPS, wild:WITCH_WILD, pose:bossPose, sticks:bossSticks, drills:{ skip:['feed','maul','flit','skitter'], far:{ pounce:8.4 }, hot:['pounce'], names:{ knives:'Throw knives', knives2:'Throw knives, other hand', potion:'Throw a potion', cut:'Sleeve cut', bite:'Pull in and bite', flit:'Dash', claw1:'Wide slash', claw2:'Wide slash back', claw3:'Slash with both hands', skitter:'Scuttle', sprint:'Sprint on all fours and jump', pounce:'Jumping grab' } }, thick:BODY.thick*SCALE, arms:'witchnails', strings:STRINGS, spin:'potion', leap:'bite', unparryable:WITCH_UNPARRYABLE, steady:['feed','maul'], streaks:['maul'], holds:HOLDS, venom:true, pitch:1,
  sounds:{ potion:[['uncork',.34]], flit:[['glide',0]], skitter:[['hagsnarl',0]], sprint:[['hagsnarl',0]], pounce:[['hagleap',.34]], maul:MAUL.at.slice(0,-1).map(t => ['swing',t-.06]), ignite:'hagshriek' },
  // How what she throws and her poison sound, see main.js. near: it happens to this player.
  tells(e, f, me, near) {
    const close=(x,z) => Math.max(.2,1-Math.hypot(x-me.x,z-me.z)/16); if (e.kind==='spear') return [['swing',e.move==='potion'?{ pitch:.8, loud:.9 }:{ pitch:1.5, loud:.8 }]];
    if (e.kind==='stuck') { if (e.move!=='potion') return [['knifestick',{ loud:.5 }]]; const p=flaskAt(f); return [['glassburst',{ loud:close(p.x,p.z) }]]; }
    // While she holds somebody, only her blows are heard: a tick of the poison between them would sound like a blow out of time.
    const held=me.state==='held'; if (e.kind==='poisoned') return [['venomsting',{ exact:true, loud:near?held?.4:1:.35 }]]; if (e.kind==='ail') return held?null:[['venomtick',{ loud:near?.6:.12 }]];
    if (e.kind==='hit'&&HOLDS[e.move]&&!(e.move==='maul'&&f.t<MAUL.at.at(-1)-.05)) return [['bite',{ pitch:e.move==='maul'?.85:1, loud:near?1:.5 }]]; return null; },

  numbers, check:b => [['knives',PART.knife,18],['clouds',PART.cloud,FLASK.cloud.most]].every(([k,n,most]) => Array.isArray(b[k])&&b[k].length%n===0&&b[k].length<=n*most&&b[k].every(Number.isFinite)) });

// Where her hand is when something leaves it: this far to her right, up and ahead, in metres.
const FROM=Object.fromEntries(Object.entries(THROWS).map(([k,o]) => [k,bossBones(bossPose(M[k],o.out))['hand_'+o.hand].at.map(v => v*SCALE)]));
// A knife is nine numbers in f.knives: [which throw, x, y, z where it left her hand, which way, how much it sinks for every metre, seconds since, when its flight ended or -1, how]. Always a new list, because copies of the state share it.
export const knifeAt=(K, i, t=K[i+7]>=0?K[i+7]:K[i+6]) => { const far=KNIFE.speed*t; return { along:far, x:K[i+1]+Math.sin(K[i+4])*far, y:K[i+2]-K[i+5]*far, z:K[i+3]+Math.cos(K[i+4])*far }; };
// The flask t seconds after she let go of it. flX, flY, flZ: from where; flA, flV: which way and how fast; flUp: how fast upwards; flFor: when it reaches the ground.
export const flaskAt=(f, t=f.flEnd>=0?f.flEnd:f.flT) => ({ x:f.flX+Math.sin(f.flA)*f.flV*t, y:f.flY+f.flUp*t-FLASK.gravity*t*t/2, z:f.flZ+Math.cos(f.flA)*f.flV*t });
// How wide a cloud is, age seconds after the flask burst.
export const spreads=age => FLASK.cloud.reach*Math.min(1,.45+.55*age/FLASK.cloud.soft);

// f.way: which way round the player she drifts, 1 or -1, until wayAt. f.veer: where a dash takes her. f.prey: the seat of whoever she holds, f.apart0: how far away they were when she caught them. f.kn: how many times she has thrown knives. f.clouds: [x, z, height of the ground, age] one after the other.
export class WitchSim extends BossSim {
  get kit() { return NAILS; }
  place(weapons) { super.place(weapons); const f=this.s.f[1]; Object.assign(f,{ kn:0, knives:[], clouds:[], way:1, wayAt:0, veer:0, flitAt:0, prey:0, apart0:1, lead:0, flT:-1, flX:0, flY:0, flZ:0, flA:0, flV:0, flUp:0, flFor:1, flEnd:-1, flHow:0, ...this.spec.firsts }); for (const p of this.team) Object.assign(p,healthy()); }
  most() { return RULES.health; } // the most health a player can have; a level where they grow stronger knows better

  // ---------- what she does ----------
  decide(f, foe) {
    const d=this.span(); if (this.off(f,foe)>.7) return; // keeps turning
    const can=this.kit.strings.filter(o => d>=o.near&&d<=o.far&&(!o.wait||this.s.now>=f[o.wait])), w=o => (f.hot?o.hot:o.w)*(o.id===f.last?.45:1)*(o.id==='bite'&&this.guarding(foe)?this.spec.guarded:1), sum=can.reduce((n,o) => n+w(o),0); if (!sum) return;
    let r=this.random(f)*sum; this.string(f,foe,(can.find(o => (r-=w(o))<0)||can[0]).id); }
  string(f, foe, id) { const o=this.kit.strings.find(q => q.id===id); f.last=id; if (o.wait) f[o.wait]=this.s.now+this.spec.waits[o.wait][+f.hot]; f.moves=o.moves.slice(1).join(); this.begins(f,foe,o.moves[0]); }
  begins(f, foe, k) {
    super.begins(f,foe,k); if (k==='flit'||k==='skitter') { f.veer=this.exit(f,foe,k==='flit'?FLIT.far:SCUTTLE.far); f.flitAt=this.s.now+this.spec.waits.flitAt[+f.hot]; }
    if (THROWS[k]) f.lead=k==='potion'?this.random(f)*FLASK.lead:this.random(f)<KNIFE.odds?KNIFE.lead:0; }
  // Where to dash: to the side or away, wherever there is most room.
  exit(f, foe, far) { const to=this.toward(f,foe), near=this.span()<4.5; let best=to+Math.PI, most=-9; for (const a of near?[1.25,-1.25,2.1,-2.1,2.8]:[1.1,-1.1,1.6,-1.6]) { const x=f.x+Math.sin(to+a)*far, z=f.z+Math.cos(to+a)*far, room=Math.min(1.5,this.open(x,z)-this.edge)+this.random(f)*1.2; if (room>most) { most=room; best=to+a; } } return Math.atan2(Math.sin(best),Math.cos(best)); }
  // Seconds of this move that have just gone by.
  passes(f, t, quick) { return f.t>=t-1e-6&&f.t-STEP*quick<t-1e-6; }
  during(f, m, quick) {
    const foe=this.s.f[0], k=f.move, H=HOLDS[k]; if (H) return this.clasps(f,foe,H);
    if (THROWS[k]&&this.passes(f,THROWS[k].out,quick)) return k==='potion'?this.lobs(f,foe):this.flings(f,foe,k);
    if (k==='flit'||k==='skitter') { const D=k==='flit'?FLIT:SCUTTLE, go=t => D.far*along([[D.from,0],[D.until,1]],t); this.push(f,f.veer,go(f.t)-go(f.t-STEP*quick)); return; }
    if (k==='sprint') { const d=this.span(), v=RUN.speed*Math.min(1,f.t/.30); this.turn(f,this.toward(f,foe),(d>6?RUN.turn*1.6:RUN.turn)*quick*STEP); this.push(f,f.face,Math.min(v*STEP*quick,Math.max(0,d-1.2)));
      if (f.t>=RUN.least&&(d<RUN.near&&this.off(f,foe)<.6||f.t>=RUN.most-.10)) { f.moves=''; this.begins(f,foe,'pounce'); } } }
  giant(f, foe, idle) {
    const { x, z, vx, vz, state }=f; super.giant(f,foe,idle); if (foe.state==='held'&&!(f.state==='attack'&&HOLDS[f.move])) this.drop(foe,f,.2); // something made her let go
    if (f.state==='ignite') f.spinAt=0; // the first thing the old one does is run at somebody
    if (idle||state!=='free'||f.state!=='free') return; const s=this.s, only=this.only, D=only?{ ...this.spec.drift[+f.hot], far:Math.min(this.spec.drift[+f.hot].far,only.far-.3), near:Math.min(this.spec.drift[+f.hot].near,only.far-1) }:this.spec.drift[+f.hot], d=this.span(), reels=f.flash<this.spec.reels?.15:1;
    if (foe.state!=='dead'&&!f.hot&&!only&&reels===1&&d<this.spec.close&&s.now>=f.flitAt) { f.flitAt=s.now+.5; if (this.random(f)<this.spec.slips) { f.last='slip'; f.moves=this.random(f)<.5?'knives':''; return this.begins(f,foe,'flit'); } }
    if (s.now>=f.wayAt) { f.wayAt=s.now+D.turns[0]+(D.turns[1]-D.turns[0])*this.random(f); f.way=this.random(f)<(f.hot?.5:.65)?-f.way:f.way; }
    // she never stands still: towards the player, away or round them, always looking at them
    const to=this.toward(f,foe), out=this.open(f.x,f.z)-this.edge, on=d>D.far?D.comes:d<D.near&&out>1.2?-D.backs:0, round=D.round*f.way*(on>0?.45:on?.6:1), sn=Math.sin(to), cs=Math.cos(to), wx=(sn*on+cs*round)*reels, wz=(cs*on-sn*round)*reels, dx=wx-vx, dz=wz-vz, n=Math.hypot(dx,dz), k=n?Math.min(1,this.spec.accel*STEP/n):0;
    f.vx=vx+dx*k; f.vz=vz+dz*k; f.x=x+f.vx*STEP; f.z=z+f.vz*STEP; if (out<.3&&on<=0) f.wayAt=Math.min(f.wayAt,s.now+.2); }

  // ---------- her grabs ----------
  // Someone in her hands is in the state 'held'. She is over them until she lets go: with them she goes for nobody else.
  holding(f) { return f.state==='attack'&&!!HOLDS[f.move]; }
  strikes(f, foe, m, n) {
    if (HOLDS[f.move]) return foe.state==='held'; if (foe.state==='held'||m.hits[n].by==='none') return false; const R=this.spec.reach[f.move]; if (!R) return super.strikes(f,foe,m,n);
    const x=foe.x-f.x, z=foe.z-f.z, s=Math.sin(f.face), c=Math.cos(f.face), ahead=x*s+z*c; return ahead>-.2&&ahead<=R[0]&&Math.abs(z*s-x*c)<=R[1]; }
  catches(p, f, move) {
    f.apart0=this.span(); f.prey=this.all?this.who:0; if (this.opts.pair) f.target=f.prey; f.moves='';
    this.set(p,'held',{ block:false, guardUntil:-9, queued:-9, want:'', clip:'', sprint:false, slide:0, air:-1, dive:-1, carry:0, riposteTill:-9, lockUntil:-9, guardLock:-9, vx:0, vz:0 }); this.emit('grab',0,{ move }); this.begins(f,p,move==='bite'?'feed':'maul'); return 'grab'; }
  // Whoever she holds goes where her hands go.
  clasps(f, p, H) {
    if (p.state!=='held') return; if (f.t>=H.release-1e-6) return this.drop(p,f,H===FEED?1.1:0); const [ahead]=carried(f.t,f.apart0,H);
    p.x=f.x+Math.sin(f.face)*ahead; p.z=f.z+Math.cos(f.face)*ahead; p.vx=p.vz=0; p.face=Math.atan2(-Math.sin(f.face),-Math.cos(f.face)); this.keep(p,0); }
  drop(p, f, slide) { p.block=false; const move=f.state==='attack'&&HOLDS[f.move]?f.move:'feed'; if (p.health<=0) this.set(p,'dead'); else { this.set(p,'hit',{ hitFor:RULES.heavy[0]+.20, hitGuard:RULES.heavy[1]+.1, from:'hitH', queued:-9 }); p.slide=slide; } this.emit('drop',0,{ move }); }
  apart() { if (this.s.f[0].state!=='held') return super.apart(); this.keep(this.s.f[0],0); this.keep(this.s.f[1],this.edge); }

  // ---------- blows, and the poison in them ----------
  blow(f, move) { return f.giant&&move==='throw'?super.blow(f,this.flung):super.blow(f,move); }
  // What she throws strikes by the rules for thrown weapons, but it is told as her own move.
  emit(kind, by, data) { super.emit(kind,by,this.flung&&data?.move==='throw'?{ ...data, move:this.flung }:data); }
  resolve(i, move) {
    if (i!==1) return super.resolve(i,move); const s=this.s, [p,f]=s.f; if (move!=='throw'&&f.move!==move&&f.state!=='ignite') return ''; // she has just caught somebody else
    if (WITCH_UNPARRYABLE.includes(move)) return this.catches(p,f,move);
    const H=HOLDS[move]; if (H) { const god=this.god, damage=god||this.opts.endless?0:M[move].damage; p.health=Math.max(0,p.health-damage); if (!god) { p.flash=0; p.calmAt=s.now; } // in God mode she holds and bites, and it does nothing
      this.emit('hit',0,{ move, damage, heavy:false, dist:this.dist(), shaft:false, was:'held', steady:false, posture:0, broke:false, ...(god&&{ god }) }); if (!god) s.freeze=Math.max(s.freeze,f.move==='maul'&&f.t<MAUL.at.at(-1)-.05?HELD/2:HELD); this.doses(p,VENOM.old[move]); return 'hit'; }
    const how=super.resolve(i,move), much=move==='throw'?VENOM[this.flung]:f.hot&&VENOM.old[move]; if (how!=='parry') this.doses(p,(much||0)*(how==='block'?POISON.blocked:1)); return how; }
  doses(p, much) { if (this.god||p.state==='dead'||p.health<=0||!dose(p,much)) return; this.emit('poisoned',0); }

  // ---------- knives, potions and clouds ----------
  // From where her hand is towards where the player is, or will be.
  leaves(f, foe, k, speed) {
    const [right,up,ahead]=FROM[k], sn=Math.sin(f.face), cs=Math.cos(f.face), x=f.x+ahead*sn-right*cs, z=f.z+ahead*cs+right*sn, y=this.floor(f.x,f.z)+up, late=f.lead*(typeof speed==='number'?Math.hypot(foe.x-x,foe.z-z)/speed:speed(Math.hypot(foe.x-x,foe.z-z))), at={ x:foe.x+foe.vx*late, z:foe.z+foe.vz*late }; this.keep(at,0);
    return { x, y, z, at, d:Math.hypot(at.x-x,at.z-z), a:Math.atan2(at.x-x,at.z-z), ground:this.floor(at.x,at.z) }; }
  flings(f, foe, k) {
    const o=this.leaves(f,foe,k,KNIFE.speed), fall=Math.max(KNIFE.drop,(o.y-o.ground-KNIFE.high)/Math.max(1.2,o.d)), all=[...f.knives]; f.kn++;
    for (let i=0;i<KNIFE.fan;i++) all.push(f.kn,o.x,o.y,o.z,o.a+(i-(KNIFE.fan-1)/2)*KNIFE.apart*Math.PI/180,fall,0,-1,HOW.flies); f.knives=all.slice(-18*PART.knife); this.emit('spear',1,{ move:k }); }
  lobs(f, foe) {
    const [least,most,each]=FLASK.time, time=d => Math.max(least,Math.min(most,d*each+.2)), o=this.leaves(f,foe,'potion',time), T=time(o.d);
    Object.assign(f,{ flT:0, flX:o.x, flY:o.y, flZ:o.z, flA:o.a, flV:Math.max(.6,o.d)/T, flUp:(o.ground-o.y+FLASK.gravity*T*T/2)/T, flFor:T, flEnd:-1, flHow:HOW.flies }); this.emit('spear',1,{ move:'potion' }); }
  floor() { return 0; } // a level with hills brings its own floor, and its own things in the way
  stops(from, to) { return this.open(to.x,to.z)<=-KNIFE.edge; }
  // Something of hers comes from (x, z) and touches player p: by the rules for thrown weapons.
  hurls(k, x, z) { const f=this.s.f[1], A=ARMS[this.kit.arms], was=A.parried; f.flyX=x; f.flyZ=z; this.flung=k; A.parried=this.spec.thrown; try { return this.resolve(1,'throw'); } finally { this.flung=''; A.parried=was; } }
  // Can what flies at this height touch them now?
  within(p, y, size) { const feet=this.floor(p.x,p.z), safe=MOBILE[p.state]?.safe; return !(p.state==='dead'||p.state==='held'||p.gone||this.immune(p)||feet+height(p)>=y+size||y>feet+KNIFE.over||safe&&p.t>=safe[0]-1e-6&&p.t<=safe[1]+1e-6); }
  // Runs fn as every player who is still in the fight, until it says true.
  anyone(fn) { return this.seats.some(i => { const p=this.s.f[i]; return !p.gone&&this.as(i,() => fn(p)); }); }
  step(input) { const still=!this.opts.pair&&this.s.freeze>0; super.step(input); if (!still) this.brews(); }
  brews() {
    const s=this.s, f=s.f[1], fight=s.phase==='fight'; if (!f.knives) return;
    if (f.knives.length) { const K=[...f.knives], n=PART.knife, keep=[]; for (let i=0;i<K.length;i+=n) { const was=K[i+6]; K[i+6]+=STEP; if (K[i+7]>=0) continue; const a=knifeAt(K,i,Math.max(0,was)), b=knifeAt(K,i), sn=Math.sin(K[i+4]), cs=Math.cos(K[i+4]), end=how => { K[i+7]=K[i+6]; K[i+8]=how; };
        const struck=fight&&this.anyone(p => { const dx=p.x-K[i+1], dz=p.z-K[i+3], along=dx*sn+dz*cs, side=dx*cs-dz*sn; if (Math.hypot(along-Math.max(a.along-(was?0:.4),Math.min(b.along,along)),side)>KNIFE.size+RULES.radius||!this.within(p,b.y,KNIFE.size)) return false;
          const how=this.hurls('knives',K[i+1],K[i+3]); end(how==='parry'?HOW.parried:how==='block'?HOW.blocked:HOW.struck); for (let j=0;j<K.length;j+=n) if (K[j]===K[i]&&K[j+7]<0) { const q=knifeAt(K,j); if (Math.hypot(q.x-p.x,q.z-p.z)<1.3) { K[j+7]=K[j+6]; K[j+8]=K[i+8]; } } return true; }); // one throw hurts nobody twice
        if (!struck) { if (b.y<=this.floor(b.x,b.z)) { end(HOW.ground); } else if (this.stops(a,b)) end(HOW.edge); if (K[i+7]>=0) this.emit('stuck',1,{ move:'knives' }); } }
      for (let i=0;i<K.length;i+=n) if (K[i+7]<0||K[i+6]-K[i+7]<(K[i+8]===HOW.ground?KNIFE.stays:.45)) keep.push(...K.slice(i,i+n)); f.knives=keep; }
    if (f.flT>=0) { f.flT+=STEP; if (f.flEnd>=0) { if (f.flT-f.flEnd>FLASK.stays) f.flT=-1; } else { const a=flaskAt(f,Math.max(0,f.flT-STEP)), b=flaskAt(f), y=this.floor(b.x,b.z), bursts=(how, x=b.x, z=b.z) => { f.flEnd=f.flT; f.flHow=how; this.emit('stuck',1,{ move:'potion' }); if (how!==HOW.parried) this.fumes(f,x,z); };
        if (!(fight&&this.anyone(p => { if (Math.hypot(p.x-b.x,p.z-b.z)>FLASK.size+RULES.radius||!this.within(p,b.y,FLASK.size)) return false; const how=this.hurls('potion',f.flX,f.flZ); bursts(how==='parry'?HOW.parried:how==='block'?HOW.blocked:HOW.struck,p.x,p.z); return true; }))) { if (b.y<=y+.05) bursts(HOW.ground); else if (this.stops(a,b)) bursts(HOW.edge,a.x,a.z); } } }
    if (f.clouds.length) { const C=[], n=PART.cloud; for (let i=0;i<f.clouds.length;i+=n) { const [x,z,y,age]=f.clouds.slice(i,i+n); if (age+STEP<FLASK.cloud.lasts) C.push(x,z,y,age+STEP); } f.clouds=C;
      if (fight) this.anyone(p => { for (let i=0;i<C.length;i+=n) if (C[i+3]>=FLASK.cloud.soft&&Math.hypot(p.x-C[i],p.z-C[i+1])<=FLASK.cloud.reach&&Math.abs(this.floor(p.x,p.z)+height(p)-C[i+2])<2) { this.doses(p,VENOM.cloud*STEP); break; } return false; }); } // two clouds in one place are no worse than one
    this.ails(f,fight); }
  fumes(f, x, z) { const at={ x, z }; this.keep(at,0); f.clouds=[...f.clouds,at.x,at.z,this.floor(at.x,at.z),0].slice(-FLASK.cloud.most*PART.cloud); }
  // What the poison does to everybody, until she is beaten.
  ails(f, fight) {
    if (f.state==='dead') { if (f.clouds.length) f.clouds=[]; for (const p of this.team) cure(p); return; } if (!fight) return;
    this.anyone(p => { if (p.state==='dead') { cure(p); return false; } const damage=wears(p,STEP,this.most(p)); if (!damage||p.health<=0) return false; if (this.god||this.opts.endless) return false;
      p.health=Math.max(0,p.health-damage); this.emit('ail',0,{ damage }); if (p.health<=0&&p.state!=='held') { p.slide=0; p.vx=p.vz=0; this.set(p,'dead',{ block:false }); cure(p); } return false; }); }
}
