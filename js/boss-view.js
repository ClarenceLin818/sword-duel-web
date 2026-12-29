// Draws a boss: his body, his face, the trails of his weapon and what burns or shines on him. It only reads the state.
import * as T from 'three';
import * as toast from './boss-moves.js';
import * as paladin from './paladin-moves.js';
import * as orc from './orc-moves.js';
import { PARTS, PAINT, FURY } from './boss-model.js';
import * as PALADIN from './paladin-model.js';
import * as ORC from './orc-model.js';
import * as lanky from './scoutmaster-moves.js';
import * as LANKY from './scoutmaster-model.js';
import * as hunter from './troll-moves.js';
import * as HUNTER from './troll-model.js';
import { TrollSpears } from './troll-spear.js';
import * as bull from './bullhorn-moves.js';
import * as BULL from './bullhorn-model.js';
import * as mage from './wizard-moves.js';
import * as MAGE from './wizard-model.js';
import { Robe, WizardFire } from './wizard-fire.js';
import * as horse from './mounted-moves.js';
import * as HORSE from './mounted-model.js';
import { reddens } from './mounted.js';
import { Gait, Dust } from './mounted-view.js';
import * as grand from './grandwizard-moves.js';
import * as GRAND from './grandwizard-model.js';
import { GrandStorm } from './grandwizard-storm.js';
import * as lord from './shogun-moves.js';
import * as LORD from './shogun-model.js';
import { Blood, Trampled, glowing } from './shogun-blood.js';
import * as bow from './archer-moves.js';
import * as BOWMAN from './archer-model.js';
import { ArcherBow } from './archer-bow.js';
import * as rikishi from './sumo-moves.js';
import * as RIKISHI from './sumo-model.js';
import { reddens as flushed } from './sumo.js';
import { Stamps } from './sumo-view.js';
import * as hag from './witch-moves.js';
import * as HAG from './witch-model.js';
import { WitchThings } from './witch-view.js';
import { Cracks } from './crack.js';
import { FlyingAxe, Trample } from './orc-axe.js';
import { Shock } from './shock.js';
import { KITS, kitOf, pace, flares } from './boss.js';
import { LIGHT, SPEARS, called } from './paladin.js';
import { warning, ARMS } from './sim.js';
import { HAUL } from './moves.js';
const ease=x => x<=0?0:x>=1?1:x*x*(3-2*x), GLOWS=['flames'];

// How each boss looks, by the name of his weapon. moves: a file with bossPose, bossWalk, bossBones, bossSticks, mixPose, SCALE, STRIDE and BODY.
// parts, paint, fury: his model, and the colours that change at half health, over the colour in between. eyes, pupils, mouth: how high the middle of each is on his head.
// hands: whose weapons leave a trail. chest: how high the middle of his chest is, in metres. brows: seen all the time, or only when he is furious.
// glow: the colour of a glow on and around his body from his rage until he is beaten, and when it begins and is full, in seconds of his rage.
// blaze: his weapon itself shines during one move, in this colour, from and until these seconds, and flares up at every spear he calls.
// frame: how the locked camera frames him, if he is much smaller than the others: how many times a duel's distance, and how it swings aside up close (see camera in view.js).
// gait: a class for a body whose legs aren't in its poses, see mounted-view.js. lands: the bones that raise the dust of a blow, if it isn't his weapon. reddens: how red his weapon is besides the flash, from 0 to 1.
// jaw: his mouth opens as wide as his pose says. juts: how far it comes forward then. calmBrows: brows only while he attacks.
// grabs: the move he does with empty hands. Before it his gloves, the group of that name, flash red together with his weapon.
// clasp: how much further away the camera stands while he has a player in his hands.
// flows: when one move follows another, the first goes on while it fades, instead of standing still. extras: classes for what else he brings,
// made with (scene, view, giant) and with draw(f, at, t, dt) every frame, after his own body, hide(), and if they want it happened(event), which gets every event of the fight.
const LOOK={
  sticks:{ moves:toast, parts:PARTS, paint:PAINT, fury:FURY, between:'#F2A23A', trail:['#fff1d6','#ffb347'], eyes:.285, pupils:.275, mouth:.125, hands:['r','l'], flows:true, chest:2.7 },
  hammer:{ moves:paladin, parts:PALADIN.PARTS, paint:PALADIN.PAINT, fury:PALADIN.FURY, trail:['#fff1d6','#ffe27a'], eyes:.250, pupils:.243, mouth:.066, hands:['r'], chest:2.2, brows:true, flows:true, glow:{ color:'#ffd21f', times:[.40,.80] }, blaze:{ color:'#fff3b0', move:'spears', from:.55, until:3.95 }, extras:() => [Light,Spears] },
  greataxe:{ moves:orc, parts:ORC.PARTS, paint:ORC.PAINT, fury:ORC.FURY, trail:['#fff1d6','#ffb347'], eyes:.205, pupils:.203, mouth:.085, hands:['axe'], chest:2.5, flows:true, extras:() => [Cracks,FlyingAxe,Trample] },
  longarms:{ moves:lanky, parts:LANKY.PARTS, paint:LANKY.PAINT, fury:LANKY.FURY, trail:['#fff1d6','#fff1d6'], eyes:.300, pupils:.296, mouth:.085, hands:['r','l'], chest:1.55, flows:true, jaw:true, calmBrows:true, frame:{ long:1.28, from:1.7, near:.85, tilt:-7 } },
  trollspear:{ moves:hunter, parts:HUNTER.PARTS, paint:HUNTER.PAINT, fury:HUNTER.FURY, trail:['#fff1d6','#fff1d6'], eyes:.212, pupils:.210, mouth:.042, hands:['spear'], chest:1.35, flows:true, jaw:true, calmBrows:true, frame:{ long:1.18, from:1.8, near:.9, tilt:-9 }, extras:() => [TrollSpears] },
  treelog:{ moves:bull, parts:BULL.PARTS, paint:BULL.PAINT, fury:BULL.FURY, trail:['#fff1d6','#fff1d6'], eyes:.215, pupils:.210, mouth:-.010, hands:['log'], chest:2.0, flows:true, calmBrows:true, frame:{ long:1.5, from:1.6, near:.75, tilt:-5 }, extras:() => [Split] },
  wizardstaff:{ moves:mage, parts:MAGE.PARTS, paint:MAGE.PAINT, fury:MAGE.FURY, trail:['#fff1d6','#fff1d6'], eyes:.212, pupils:.208, mouth:.088, hands:['staff'], chest:1.15, flows:true, calmBrows:true, frame:{ long:1, from:1.8, near:1, tilt:-14 }, extras:() => [Robe,WizardFire] },
  cavalry:{ moves:horse, parts:HORSE.PARTS, paint:HORSE.PAINT, fury:HORSE.FURY, trail:['#fff1d6','#fff1d6'], eyes:HORSE.EYES, pupils:HORSE.EYES, mouth:.143, hands:['sword'], chest:1.45, flows:true, brows:true, frame:{ long:1.42, from:1.7, near:.8, tilt:-7 }, gait:Gait, lands:['hoof_fr','hoof_fl'], reddens, extras:() => [Dust] },
  palms:{ moves:rikishi, parts:RIKISHI.PARTS, paint:RIKISHI.PAINT, fury:RIKISHI.FURY, trail:['#fff1d6','#fff1d6'], eyes:.205, pupils:.202, mouth:.070, hands:['r','l'], chest:1.5, flows:true, jaw:true, juts:.12, calmBrows:true, frame:{ long:1.3, from:1.7, near:.85, tilt:-7 }, reddens:flushed, extras:() => [Stamps] },
  grandstaff:{ moves:grand, parts:GRAND.PARTS, paint:GRAND.PAINT, fury:GRAND.FURY, trail:['#e6f6ff','#e6f6ff'], eyes:.212, pupils:.208, mouth:.088, hands:['staff'], chest:1.32, flows:true, calmBrows:true, frame:{ long:1.12, from:1.8, near:.95, tilt:-11 }, extras:() => [Robe,GrandStorm] },
  yumi:{ moves:bow, parts:BOWMAN.PARTS, paint:BOWMAN.PAINT, fury:BOWMAN.FURY, trail:['#fff1d6','#fff1d6'], ...BOWMAN.FACE, hands:['bow'], chest:1.05, flows:true, calmBrows:true, frame:{ long:1, from:1.8, near:1, tilt:-14 }, extras:() => [ArcherBow] },
  daisho:{ moves:lord, parts:LORD.PARTS, paint:LORD.PAINT, fury:LORD.FURY, trail:['#fff1d6','#ff5a4a'], eyes:.200, pupils:.200, mouth:.060, hands:['r','l'], chest:1.6, flows:true, brows:true, frame:{ long:1.45, from:1.7, near:.8, tilt:-7 }, grabs:'seize', clasp:2.2, reddens:glowing, extras:() => [Blood,Trampled] },
  witchnails:{ moves:hag, parts:HAG.PARTS, paint:HAG.PAINT, fury:HAG.FURY, trail:['#fff1d6','#a6e36a'], eyes:.204, pupils:.202, mouth:.090, hands:['r','l'], chest:1.65, flows:true, jaw:true, calmBrows:true, frame:{ long:1.28, from:1.8, near:.85, tilt:-9 }, extras:() => [WitchThings] } };

// The ground breaks where the end of Bullhorn's log lands, like under the orc but smaller.
class Split extends Cracks {
  constructor(...a) { super(...a); this.root.scale.setScalar(.5); }
  happened(e) { if (e.kind==='slam'&&e.move==='timber') this.due=true; }
  draw(f, at, t, dt) { const d=bull.BULLHORN_MOVES.timber.hits[0].splash.ahead; super.draw(f,{ x:at.x+Math.sin(f.face)*d, z:at.z+Math.cos(f.face)*d },t,dt); } }

// Red hands before a grab, from and until these seconds, with a slow beat.
export const reddish=([from,to], t) => t<from||t>to?0:Math.min(1,(t-from)/.05,(to-t)/.14)*(.86+.14*Math.cos((t-from)*14));
const FATAL=['felled','slain']; // the clips of a critical strike that kills
// How long the weapon of a critical strike stays in him after the pause.
const HAULED=.35;
// How hard he shudders: a light hit, more for every point of damage, and the most.
const SHUDDER={ least:.55, damage:.022, most:1.5 };
// Out within 0.04 s, then back and forth, less and less.
const swing=t => t<=0||t>.6?0:t<.04?Math.sin(t/.04*Math.PI/2):Math.exp(-(t-.04)/.14)*Math.cos((t-.04)*2*Math.PI/.19);
export class Giant {
  // view lends its toon paint, outline and scene
  constructor(view, arms) {
    this.view=view; this.arms=arms; const L=this.is=LOOK[arms]; const skin=view.toon({ vertexColors:true },this.hit={ value:0 },L.glow&&(this.shine={ value:0 })), weapon=view.toon({ vertexColors:true },this.warn={ value:0 },L.blaze&&(this.blaze={ value:0 })), glove=view.toon({ vertexColors:true },this.glove={ value:0 }), glow=new T.MeshBasicMaterial({ vertexColors:true });
    this.root=new T.Group(); this.bones={}; this.groups={}; this.phase=0; this.now=null; this.from=null; this.blend=1; this.id=''; this.head=new T.Vector3(); this.pull=0; this.paints=[]; this.fury=0;
    this.halo=L.glow?[[.045,.50],[.10,.28]].map(([fat,a]) => ({ fat, a, m:new T.MeshBasicMaterial({ color:L.glow.color, side:T.BackSide, transparent:true, opacity:0, depthWrite:false }), all:[] })):[];
    this.flare=L.blaze?[[.05,.75],[.12,.42],[.21,.22]].map(([fat,a]) => ({ fat, a, m:new T.MeshBasicMaterial({ color:L.blaze.color, side:T.BackSide, transparent:true, opacity:0, depthWrite:false }), all:[] })):[];
    for (const p of L.parts) { const b=this.bones[p.bone]??=(() => { const g=new T.Group(); g.matrixAutoUpdate=false; this.root.add(g); return g; })(), P=[], cols=[];
      // right becomes minus x, so the corners go round the other way
      for (let i=0;i<p.c.length;i++) { for (const j of [0,2,1]) { const k=i*9+j*3; P.push(-p.v[k],p.v[k+1],p.v[k+2]); } cols.push(new T.Color(L.paint[p.c[i]])); }
      const m=view.mesh(P,cols,null,GLOWS.includes(p.group)?glow:['wood','mallow','burning','axe','arms','spear','staff','nails','knife'].includes(p.group)?weapon:p.group==='gloves'?glove:skin,p.line||.011); if (GLOWS.includes(p.group)) m.remove(m.children[1]), m.children[0].castShadow=false;
      p.c.forEach((c,i) => { if (L.fury[c]) { const mad=new T.Color(L.fury[c]); this.paints.push({ at:m.children[0].geometry.attributes.color, i:i*3, calm:cols[i], mad, mid:L.between?new T.Color(L.between):cols[i].clone().lerp(mad,.5) }); } });
      if (p.group==='body') for (const h of this.halo) { const s=view.mesh(P,cols,null,skin,h.fat).children[1]; s.material=h.m; s.visible=false; b.add(s); h.all.push(s); }
      if (p.group==='mallow'&&p.bone==='hammer') for (const h of this.flare) { const s=view.mesh(P,cols,null,skin,h.fat).children[1]; s.material=h.m; s.visible=false; b.add(s); h.all.push(s); }
      b.add(m); (this.groups[p.group]??=[]).push(m); }
    this.blows=[]; this.fresh=[]; this.trails=L.hands.map(() => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(12*18),3)); const m=new T.Mesh(g,new T.MeshBasicMaterial({ color:'#fff1d6', transparent:true, opacity:.6, side:T.DoubleSide, depthWrite:false })); m.frustumCulled=false; m.visible=false; this.root.add(m); return m; });
    this.base=new T.Group(); view.S.add(this.base); this.extras=(L.extras?.()||[]).map(X => new X(X.absolute?view.S:this.base,view,this)); const spec=KITS[arms].spec; if (spec.hot) this.extras.push(new Shock(this.base,view,spec.shock)); if (L.gait) this.gait=new L.gait(view,this); // base: lies as high as the floor he stands on. An extra that is absolute knows about heights itself
  }
  pose(sim, f, dt, extra) {
    const { bossPose, bossWalk, mixPose, STRIDE }=this.is.moves, K=kitOf(f), C=f.hot&&(K.clips2||K.wild)||K.clips, s=sim.s, t=f.t+extra, sp=Math.hypot(f.vx,f.vz), n=Math.sin(f.face), c=Math.cos(f.face), won=(s.phase==='end'||s.phase==='over')&&sim.team.every(p => p.state==='dead'); let q, id=f.state;
    // In the levels he only holds his weapon ready while he is after somebody or alarmed, and he bends down to a dead ally. Not all of them have a second way to stand (bossWalk). idle comes from view.js.
    const near=(v, on, time) => Math.max(0,Math.min(1,v+(on?dt:-dt)/time)); this.calm=near(this.calm||0,this.idle,.35); this.stoop=near(this.stoop||0,f.state==='free'&&f.mood==='alert'&&f.task===3&&f.ear<0,.4);
    const foot=Math.floor(this.phase*2); this.phase=(this.phase+dt/STRIDE.cycle*Math.min(1.4,sp/STRIDE.speed+Math.min(.5,sp)))%1; if (Math.floor(this.phase*2)!==foot&&sp>.5&&f.state==='free'&&!this.gait) this.onStep?.();
    if (f.state==='attack') { q=this.gait?.attack(f,t)||bossPose(K.M[f.move],t,f.far); id=f.move; }
    else if (f.state==='dead') { // a critical strike that kills looks different from in front and from behind
      if (this.id!=='defeat'&&!FATAL.includes(this.id)) { const by=sim.team.some(p => p.move==='critical'&&sim.executes(p)); this.end=f.backed&&C.felled?'felled':by&&C.slain?'slain':'defeat'; } id=this.end; q=bossPose(C[id],Math.min(C[id].total,t)); }
    else if (f.state==='recoil') q=bossPose(C.recoil,t*C.recoil.total/f.lockFor);
    else if (f.state==='stagger'&&f.backed&&C.seized) { id='seized'; q=bossPose(C.seized,Math.min(C.seized.total,t)); }
    else if (f.state==='stagger') q=bossPose(C.stagger,Math.min(t,sim.team.some(p => sim.executes(p))?2.5:9)*C.stagger.total/K.spec.kneel);
    else if (f.state==='hit') q=bossPose(f.backed&&C.pierced||C.struck,t); else if (f.state==='ignite') q=bossPose(C.ignite,t);
    else if (won) { const since=s.phase==='over'?9:s.t+extra-.4; id=since>0?'victory':'free'; q=bossPose(since>0?C.victory:C.guard,Math.max(0,since)); }
    else if (this.gait) q=this.gait.rides(f,dt);
    else q=bossWalk(this.phase,sp>.05?(f.vx*n+f.vz*c)/sp:0,0,Math.min(1,sp/1.2),ease(this.calm),ease(this.stoop),f.w==='witchnails'?+f.hot:f), q.p[1]+=.008*Math.sin(this.view.time*2.2), q.r[1]+=.012*Math.sin(this.view.time*2.2), q.l[1]+=.012*Math.sin(this.view.time*2.2+.5);
    if (this.id!==id||this.move!==f.move+f.begun+(f.state==='attack'&&t<this.last)) { this.from=this.now; this.on=this.is.flows&&this.playing; this.blend=0; this.fade=id==='struck'||id==='hit'||id==='stagger'||id==='seized'||FATAL.includes(id)?.05:id==='free'?.25:this.is.flows?.20:.12; if (this.from) this.from.spin=Math.abs(this.from.spin)<1?this.from.spin:((this.from.spin%360)+540)%360-180, this.from.spin=Math.abs(this.from.spin)>90?q.spin:this.from.spin; } this.playing=f.state==='attack'&&{ clip:K.M[f.move], t, far:f.far }; this.id=id; this.last=t; this.move=f.move+f.begun+false;
    this.blend+=dt; let was=this.from; if (was&&this.on&&this.blend<this.fade) { const o=this.on, spin=was.spin; was=bossPose(o.clip,Math.min(o.clip.total,o.t+this.blend),o.far); was.spin=spin; }
    if (was&&this.blend<this.fade) q=mixPose(was,q,ease(this.blend/this.fade)); this.now=q;
    return f.state==='hit'||FATAL.includes(id)?this.hauled(sim,f,q,t):this.shaken(sim,f,q); }
  // A critical strike: as long as the weapon is in him it drags his hips along, by the way that weapon goes (HAUL in moves.js), and lets go of them when it is torn out.
  hauled(sim, f, q, t) {
    const p=sim.team.find(p => p.move==='critical'&&p.state==='attack'); if (!p||t<=0||t>HAULED+.20) return q;
    const type=ARMS[p.w].type, [side,up,away]=HAUL[type](Math.min(t,HAULED)), k=(t<HAULED?1:1-ease((t-HAULED)/.20))/this.is.moves.SCALE, sn=Math.sin(f.face), cs=Math.cos(f.face), x=f.x-p.x, z=f.z-p.z, d=Math.hypot(x,z)||1, right=(z*sn-x*cs)/d, ahead=(x*sn+z*cs)/d;
    const from=type==='axe'?0:1, far=Math.min(0,away)*k; return { ...q, p:[q.p[0]+(right*far+ahead*side*k*from),q.p[1]+Math.max(0,up)*k*from,q.p[2]+(ahead*far-right*side*k*from)] }; } // the axe's own way down is the chop, not a pull
  // A hit that doesn't stop him makes him shudder: the part that was struck gives way from the blow, the rest of him follows a little later, and it dies out within half a second. Only what is drawn:
  // his feet stay planted, and his weapon and the times of his attack stay as they are.
  shaken(sim, f, q) {
    const now=this.view.time, B=this.blows;
    for (const e of this.fresh.splice(0)) { const p=sim.s.f[e.who??0]||sim.s.f[0], x=f.x-p.x, z=f.z-p.z, d=Math.hypot(x,z)||1; if (f.state!=='hit') B.push({ t:now, x:x/d, z:z/d, high:/^jump|^throw/.test(e.move), size:Math.min(SHUDDER.most,SHUDDER.least+(e.damage||0)*SHUDDER.damage), way:this.way=-(this.way||1) }); }
    while (B.length&&(now-B[0].t>.6||now<B[0].t||B.length>4)) B.shift(); if (!B.length||f.state==='hit') return q;
    const o={ ...q, p:[...q.p], c:[...q.c] }, sn=Math.sin(f.face), cs=Math.cos(f.face), ss=Math.sin(q.spin*Math.PI/180), sc=Math.cos(q.spin*Math.PI/180), chest=q.hips?.6:1; let turn=0; // a boss whose arms are drawn from his chest takes his weapon along: less of it
    for (const b of B) { const right=b.z*sn-b.x*cs, ahead=b.x*sn+b.z*cs, r=right*sc+ahead*ss, a=ahead*sc-right*ss; // where the blow pushes him, as he stands
      const at=late => b.size*swing(now-b.t-late), low=b.high?.5:1, k=at(0), k2=at(.035), k3=at(.06), side=Math.abs(r)>.35?-Math.sign(r)*Math.sign(-a||1):b.way;
      o.p[0]+=.065*low*r*k; o.p[2]+=.065*low*a*k; o.p[1]-=.018*b.size*Math.abs(swing(now-b.t)); turn-=10*low*side*k;
      o.c[0]+=chest*(b.high?8*a:-6*a)*k2; o.c[1]-=chest*6*side*k2; o.c[2]+=chest*(b.high?7:-4)*r*k2; o.look+=(a<0?-8:5)*k3; }
    if (q.hips) o.hips=[q.hips[0],q.hips[1]+turn]; else o.turn=q.turn+turn;
    return o; }
  draw(sim, f, at, dt, extra, flashSize) {
    const quick=pace(f), { bossBones, SCALE, BODY }=this.is.moves, L=this.is, clips=kitOf(f).clips; extra*=quick; this.sim=sim;
    this.gait?.start(f,at,dt); const stance=this.shown=this.pose(sim,f,dt,extra), q=this.gait?this.gait.treads(stance,dt):stance, B=bossBones(q), R=this.root, s=sim.s; R.visible=true;
    const shake=(sim.opts.pair||s.freeze>0)&&f.flash<.14?Math.sin(this.view.time*190)*.03:0; R.position.set(at.x+shake,at.y||0,at.z); this.yaw=f.face; R.rotation.y=f.face; const set=(g,b) => { const k=SCALE; g.matrix.fromArray([b.x[0]*k,-b.x[1]*k,-b.x[2]*k,0,-b.y[0]*k,b.y[1]*k,b.y[2]*k,0,-b.z[0]*k,b.z[1]*k,b.z[2]*k,0,-b.at[0]*k,b.at[1]*k,b.at[2]*k,1]); g.matrixWorldNeedsUpdate=true; };
    for (const k in this.bones) { let b=B[k]; if (!b&&k.startsWith('flame')) { const a=B['stick_'+k.slice(-1)]; b={ at:a.at.map((v,i) => v+a.y[i]*BODY.mallow), x:[1,0,0], y:[0,1,0], z:[0,0,1] }; } set(this.bones[k],b); }
    const lit=f.hot&&(f.state!=='ignite'||f.t>clips.ignite.burst)&&f.state!=='dead', G=this.groups, show=(k,on) => { for (const m of G[k]) m.visible=on; }; if (G.burning) { show('mallow',!lit); show('burning',lit); show('flames',lit); }
    if (lit&&G.flames) G.flames.forEach((m,i) => { const t=this.view.time*9+i*2; m.scale.set(1+.12*Math.sin(t*1.3),1+.22*Math.sin(t)+.1*Math.sin(t*2.7),1+.12*Math.cos(t*1.7)); m.rotation.y=t*.35; });
    // he turns red while he hunches up, and stays red
    const burst=clips.ignite.burst, fury=!f.hot?0:f.state==='ignite'?ease((f.t+extra-.10)/(burst-.10)):1; if (fury!==this.fury) { this.fury=fury; const c=new T.Color(); for (const p of this.paints) { fury<.5?c.lerpColors(p.calm,p.mid,fury*2):c.lerpColors(p.mid,p.mad,fury*2-1); for (let j=0;j<3;j++) p.at.setXYZ(p.i+j,c.r,c.g,c.b); p.at.needsUpdate=true; } }
    if (L.glow) { const [a,b]=L.glow.times, t=f.t+extra, on=!f.hot?0:f.state==='ignite'?ease((t-a)/(b-a)):f.state==='dead'?1-ease(t):1, k=on*(.95+.05*Math.sin(this.view.time*4)); this.shine.value=.62*k; for (const h of this.halo) { h.m.opacity=h.a*k; for (const m of h.all) m.visible=k>.001; } }
    if (L.blaze) { const Z=L.blaze, t=f.t+extra, on=f.state==='attack'&&f.move===Z.move?ease((t-Z.from)/.35)*(1-ease((t-Z.until)/.45)):0, beat=on?Math.max(0,...Array.from({ length:f.spears },(_,i) => called(f,i)).filter(b => t>b-.08).map(b => t<b?(t-b+.08)/.08:Math.exp(-(t-b)/.16))):0;
      this.blaze.value=on*(.62+.3*beat); for (const h of this.flare) { h.m.opacity=h.a*on*(.62+.38*beat); for (const m of h.all) m.visible=on>.001; } }
    // face
    const st=f.state, caught=st==='stagger'&&f.backed, dizzy=st==='stagger'&&!caught, dead=st==='dead', ouch=f.flash<.25||st==='hit'||caught, mad=fury>.5&&!dizzy&&!dead, roar=st==='ignite'&&f.t+extra>burst-.05&&f.t<1.9, angry=(st==='attack'||mad)&&!roar, blink=(this.view.time%3.7)<.12; for (const m of G.eyes) this.squash(m,L.eyes,dead?.10:ouch?.45:blink?.12:angry?.86:1); for (const m of G.pupils) { this.squash(m,L.pupils,dead||blink?.08:ouch?.5:1); m.position.x=dizzy?.02*Math.sin(this.view.time*9):0; if (dizzy) m.position.y+=.02*Math.cos(this.view.time*9); }
    show('brows',(mad||L.brows||L.calmBrows&&angry)&&!blink); const jaw=L.jaw&&!ouch&&!dizzy&&!dead&&q.jaw>.25; show('grit',angry&&!ouch&&!jaw); show('mouth',!angry||ouch||jaw); for (const m of G.mouth) { this.squash(m,L.mouth,jaw?.6+3*q.jaw:roar?3.2:ouch||dizzy?1.7:dead?.4:.8); if (L.jaw) { const out=1+(jaw?(L.juts??.75)*q.jaw:0); m.scale.z=out; m.position.z=.10*(1-out); } }
    this.hit.value=f.flash<.35?flashSize*Math.max(0,Math.min(1,1-(f.flash-.1)/.25)):0; const hit=ARMS[this.arms].M[f.move]?.hit; const early=kitOf(f).M[f.move]?.alarm; this.warn.value=warning(f,early!=null?f.t+extra+hit-early:quick===1?f.t+extra:hit-(hit-f.t-extra)/quick,quick); if (f.state==='ignite') this.warn.value=flares(f,f.t+extra); if (L.reddens) this.warn.value=Math.max(this.warn.value,L.reddens(f,f.t+extra)); this.glove.value=Math.max(this.hit.value,f.state==='attack'&&f.move===L.grabs?reddish(kitOf(f).M[f.move].reds,f.t+extra):0); if (G.arms) this.warn.value=Math.max(this.warn.value,this.hit.value); /* bare arms turn red with the rest of him when he is hit */ // before an attack that can't be parried his weapon turns red, never the body; as long before the blow when he is fast
    R.updateMatrixWorld(true); this.head.set(0,.72,0).applyMatrix4(this.bones.head.matrixWorld); this.trail(f,f.t+extra); this.base.position.y=at.y||0; for (const x of this.extras) x.draw(f,R.position,f.t+extra,dt); }
  hide() { this.root.visible=false; for (const x of this.extras) x.hide(); }
  happened(e) { if (e.kind==='hit'&&e.by!==1) this.fresh.push({ who:e.who??e.by, move:e.move, damage:e.damage }); for (const x of this.extras) x.happened?.(e); }
  squash(m, y, k) { m.scale.y=k; m.position.y=y*(1-k); }
  // Where the head of his weapon is, or his hand.
  mallow(i) { if (this.is.lands) return new T.Vector3().setFromMatrixPosition(this.bones[this.is.lands[i]].matrixWorld); return new T.Vector3(0,this.is.moves.BODY.mallow??.12,0).applyMatrix4((this.bones.hammer||this.bones.axe||this.bones.spear||this.bones.staff||this.bones.log||this.bones['stick_'+'rl'[i]]||this.bones['hand_'+'rl'[i]]).matrixWorld); }
  trail(f, t) {
    const { bossPose, bossSticks }=this.is.moves, m=f.state==='attack'&&(!kitOf(f).steady?.includes(f.move)||kitOf(f).streaks?.includes(f.move))&&kitOf(f).M[f.move], h=m&&m.hits.find(h => t>h.at-.08&&t<h.end+.06); this.is.hands.forEach((k,i) => { const M=this.trails[i], on=h&&(h.by==='both'||h.by===k); M.visible=!!on; if (!on) return; const p=M.geometry.attributes.position.array; let n=0, last=null; M.material.color.set(this.is.trail[+f.hot]);
      for (let j=0;j<=12;j++) { const u=j/12, [a,b]=bossSticks(bossPose(m,t-.12*(1-u),f.far))[k], w=.35+.65*(1-u)*.0, at=x => [-(a[0]+(b[0]-a[0])*x),a[1]+(b[1]-a[1])*x,a[2]+(b[2]-a[2])*x], e=[at(1.08-.55*u*1),at(1.08)];
        if (last) for (const x of [last[0],last[1],e[1],last[0],e[1],e[0]]) { p[n++]=x[0]; p[n++]=x[1]; p[n++]=x[2]; } last=e; }
      M.geometry.attributes.position.needsUpdate=true; }); }
}

// A strip once round, from radius a at height y0 to radius b at height y1: a ring on the floor, a disc or an open tube.
const see=(color, opacity=1) => new T.MeshBasicMaterial({ color, transparent:true, opacity, side:T.DoubleSide, depthWrite:false });
const strip=(a, b, m, y0, y1=y0, N=48) => { const P=[], at=(i,r,y) => [Math.sin(i*2*Math.PI/N)*r,y,Math.cos(i*2*Math.PI/N)*r]; for (let i=0;i<N;i++) P.push(...at(i,a,y0),...at(i,b,y1),...at(i+1,b,y1),...at(i,a,y0),...at(i+1,b,y1),...at(i+1,a,y0)); const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); return new T.Mesh(g,m); };

// The spears he calls out of the sky. Each spot is marked by a dark-edged ring that closes in on its middle until the spear lands there.
class Spears {
  constructor(scene) { this.scene=scene; this.pool=[]; this.last=[]; this.t=0; this.fade=0; }
  one() {
    const r=SPEARS.reach, g=new T.Group(), add=(m,o=g) => { o.add(m); return m; }, o={ g };
    o.rim=add(strip(r-.05,r+.05,see('#2b2636'),.030)); o.edge=add(strip(r-.17,r-.05,see('#fff3b0'),.034)); o.fill=add(strip(0,r-.17,see('#ff9d1e'),.026)); o.close=add(strip(.86,1,see('#fff3b0'),.038));
    o.spear=add(new T.Group()); for (const [k,m] of [[1,see('#fffbe6')],[1.45,see('#ffd23c',.45)]]) { m.depthWrite=k===1; const w=.17*k; for (const [a,b,y0,y1] of [[.001,w,0,.9],[w,w*.42,.9,1.25],[w*.42,w*.30,1.25,4.2],[w*.30,.001,4.2,4.7]]) add(strip(a,b,m,y0,y1,6),o.spear); }
    o.shaft=[[.16,.75],[.42,.38],[.85,.18]].map(([w,a]) => { const m=add(strip(w*1.05,w,see('#ffe88a',a),0,24,20)); m.userData.a=a; return m; }); o.wave=add(strip(.80,1,see('#fff6c8'),.045)); g.visible=false; this.scene.add(g); return o; }
  hide() { for (const o of this.pool) o.g.visible=false; this.fade=0; this.last=[]; }
  draw(f, at, t, dt) {
    const on=f.state==='attack'&&f.move==='spears'; if (on) { this.t=t; this.last=f.marks; this.of=f; this.fade=1; } else this.fade=Math.max(0,this.fade-dt/.2); const L=this.fade>0?this.last:[], n=L.length/3;
    while (this.pool.length<n) this.pool.push(this.one());
    this.pool.forEach((o,i) => { const u=i<n?this.t-called(this.of,L[i*3]):-1, left=SPEARS.falls-u, k=this.fade; o.g.visible=u>=0&&left>-.6; if (!o.g.visible) return; o.g.position.set(L[i*3+1],0,L[i*3+2]);
      const seen=k*Math.min(1,u/.10), after=Math.max(0,-left), gone=Math.max(0,1-after/.35), before=left>0; o.rim.material.opacity=.85*seen*gone; o.edge.material.opacity=.95*seen*gone*(before&&left<.30?.6+.4*Math.sin(u*50):1); o.fill.material.opacity=seen*(before?.22+.30*u/SPEARS.falls:.75*gone);
      o.close.visible=before; { const w=SPEARS.reach*(.08+.92*left/SPEARS.falls); o.close.scale.set(Math.max(.01,w),1,Math.max(.01,w)); } o.close.material.opacity=.9*seen;
      const fall=.20; o.spear.visible=left<fall&&after<.30; o.spear.position.y=Math.max(0,left/fall)*20-.35*Math.min(1,after/.03); const thin=1-ease(Math.max(0,after-.12)/.18); o.spear.scale.set(Math.max(.01,thin),1,Math.max(.01,thin));
      const beam=before?.16*seen*ease(u/.5):Math.max(0,1-after/.45)*k; for (const m of o.shaft) { m.material.opacity=m.userData.a*beam; m.scale.set(before?.35:1,1,before?.35:1); }
      const w=after/.4; o.wave.visible=!before&&w<1; { const r=.4+2.0*ease(w); o.wave.scale.set(r,1,r); } o.wave.material.opacity=.8*(1-w)*k; }); }
}

// The light he calls down. While he holds the hammer up, a ring on the floor shows how far it will reach, and fills up until it comes.
class Light {
  constructor(scene) {
    this.root=new T.Group(); this.root.visible=false; scene.add(this.root); this.edge=strip(LIGHT.reach-.10,LIGHT.reach,see('#ffd23c',.9),.035); this.fill=strip(0,LIGHT.reach,see('#ffe88a',.25),.03); this.wave=strip(.86,1,see('#fff6c8',.8),.045);
    this.beam=new T.Group(); this.layers=[[1.2,.28],[2.4,.19],[LIGHT.reach,.11]].map(([r,a]) => { const m=strip(r*1.04,r,see('#ffe88a',a),0,26); m.userData.a=a; this.beam.add(m); return m; });
    this.root.add(this.edge,this.fill,this.wave,this.beam); this.shown=0; }
  hide() { this.root.visible=false; this.shown=0; }
  draw(f, at, t, dt) {
    const on=f.state==='attack'&&f.move==='light'; if (on) this.t=t; this.shown=on?Math.min(1,(t-LIGHT.raise)/.25):Math.max(0,this.shown-dt/.25); this.root.visible=this.shown>0; if (!this.root.visible) return;
    this.root.position.set(at.x,0,at.z); const since=this.t-LIGHT.at, k=this.shown, before=since<0, fade=Math.max(0,1-since/.9), full=Math.max(0,Math.min(1,(this.t-LIGHT.raise)/(LIGHT.at-LIGHT.raise)));
    this.edge.material.opacity=k*(before?.9:.9*fade); { const w=before?Math.max(.01,full):1; this.fill.scale.set(w,1,w); } this.fill.material.opacity=k*(before?.28:.5*fade);
    const b=before?Math.max(0,1+since/.12):fade; this.beam.visible=b>0; this.beam.scale.set(before?.3+.7*b:1,1,before?.3+.7*b:1); for (const m of this.layers) m.material.opacity=m.userData.a*b*k;
    const u=since/.45; this.wave.visible=u>0&&u<1; { const w=Math.max(.01,LIGHT.reach*Math.max(0,Math.min(1,u))); this.wave.scale.set(w,1,w); } this.wave.material.opacity=.8*(1-Math.min(1,u))*k; }
}
