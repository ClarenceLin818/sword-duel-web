// Draws a boss: his body, his face, the trails of his weapon and what burns or shines on him. It only reads the state.
import { deathOf, struckDead, dying } from '../definitions/death-clips.js';
import { tinted, tints } from './effects-view.js';
import { RED, YELLOW, warner, tones, painted, around, Gleam } from './flash-view.js';
import * as T from 'three';
import { Shock } from './shockwave.js';
import { KITS } from '../definitions/registry.js'; import { kitOf, pace, flares } from '../engines/boss.js';
import { warning, gleam, yellows, typeOf, ARMS } from '../rules/sim.js';
import { HAUL } from '../definitions/moves.js';
import { GIANTS } from '../definitions/registry.js'; import { ledOf } from '../definitions/handling.js';
const ease=x => x<=0?0:x>=1?1:x*x*(3-2*x), GLOWS=['flames'];

// How each boss looks stands in his <id>-look.js, by the name of his weapon (GIANTS in registry.js). What is in a look: moves: a file with bossPose, bossWalk, bossBones, bossSticks, mixPose, SCALE, STRIDE and BODY.
// parts, paint, fury: his model, and the colours that change at half health, over the colour in between. eyes, pupils, mouth: how high the middle of each is on his head.
// hands: whose weapons leave a trail. chest: how high the middle of his chest is, in metres. brows: seen all the time, or only when he is furious.
// glow: the colour of a glow on and around his body from his rage until he is beaten, and when it begins and is full, in seconds of his rage.
// blaze: his weapon itself shines during one move, in this colour, from and until these seconds, and flares up at every spear he calls: calls(f, i) is when that is.
// frame: how the locked camera frames him, if he is much smaller than the others: how many times a duel's distance, and how it swings aside up close (see camera in view.js).
// gait: a class for a body whose legs aren't in its poses, see mounted-view.js. lands: the bones that raise the dust of a blow, if it isn't his weapon. reddens: how red his weapon is besides the flash, from 0 to 1. gleams: what glows in a yellow attack instead of the weapon in his hand, as [from, to].
// jaw: his mouth opens as wide as his pose says. juts: how far it comes forward then. calmBrows: brows only while he attacks.
// Before a grab his gloves, the group of that name, flash red together with his weapon. reds, in the clip: from when to when, instead of as long as the weapon.
// clasp: how much further away the camera stands while he has a player in his hands.
// flows: when one move follows another, the first goes on while it fades, instead of standing still. extras: classes for what else he brings,
// made with (scene, view, giant) and with draw(f, at, t, dt) every frame, after his own body, hide(), and if they want it happened(event), which gets every event of the fight.
// Red hands before a grab, from and until these seconds, with a slow beat.
export const reddish=([from,to], t) => t<from||t>to?0:Math.min(1,(t-from)/.05,(to-t)/.14)*(.86+.14*Math.cos((t-from)*14));
// How long the weapon of a critical strike stays in him after the pause.
const HAULED=.35;
// How hard he shudders: a light hit, more for every point of damage, and the most.
const SHUDDER={ least:.55, damage:.022, most:1.5 };
// Out within 0.04 s, then back and forth, less and less.
const swing=t => t<=0||t>.6?0:t<.04?Math.sin(t/.04*Math.PI/2):Math.exp(-(t-.04)/.14)*Math.cos((t-.04)*2*Math.PI/.19);
export class Giant {
  // view lends its toon paint, outline and scene
  constructor(view, arms) {
    this.view=view; this.arms=arms; const L=this.is=GIANTS[arms]; const skin=view.toon({ vertexColors:true },this.hit={ value:0, ill:tinted() },L.glow&&(this.shine={ value:0 })), weapon=view.toon({ vertexColors:true },this.warn=warner(),L.blaze&&(this.blaze={ value:0 })), glove=view.toon({ vertexColors:true },this.glove={ value:0 }), glow=new T.MeshBasicMaterial({ vertexColors:true });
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
    this.blows=[]; this.fresh=[]; this.trails=L.hands.map(() => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(12*18),3)); const m=new T.Mesh(g,new T.MeshBasicMaterial({ color:'#fff1d6', transparent:true, opacity:.6, side:T.DoubleSide, depthWrite:false })); m.frustumCulled=false; m.visible=false; this.root.add(m); return m; }); this.lit0=new T.Vector3(); this.lit1=new T.Vector3(); this.gleams=L.hands.map(() => new Gleam(view.S));
    this.base=new T.Group(); this.far=new T.Group(); view.S.add(this.base,this.far); this.extras=(L.extras?.()||[]).map(X => new X(X.absolute?this.far:this.base,view,this)); const spec=KITS[arms].spec; if (spec.hot) this.extras.push(new Shock(this.base,view,spec.shock)); if (L.gait) this.gait=new L.gait(view,this); // base: lies as high as the floor he stands on. An extra that is absolute knows about heights itself
  }
  pose(sim, f, dt, extra) {
    const { bossPose, bossWalk, mixPose, STRIDE }=this.is.moves, K=kitOf(f), C=f.hot&&(K.clips2||K.wild)||K.clips, s=sim.s, t=f.t+extra, sp=Math.hypot(f.vx,f.vz), n=Math.sin(f.face), c=Math.cos(f.face), won=(s.phase==='end'||s.phase==='over')&&sim.team.every(p => p.state==='dead'); let q, id=f.state;
    // In the levels he only holds his weapon ready while he is after somebody or alarmed, and he bends down to a dead ally. Not all of them have a second way to stand (bossWalk). idle comes from view.js.
    const near=(v, on, time) => Math.max(0,Math.min(1,v+(on?dt:-dt)/time)); this.calm=near(this.calm||0,this.idle,.35); this.stoop=near(this.stoop||0,f.state==='free'&&f.mood==='alert'&&f.task===3&&f.ear<0,.4);
    const foot=Math.floor(this.phase*2); this.phase=(this.phase+dt/STRIDE.cycle*Math.min(1.4,sp/STRIDE.speed+Math.min(.5,sp)))%1; if (Math.floor(this.phase*2)!==foot&&sp>.5&&f.state==='free'&&!this.gait) this.onStep?.();
    if (f.state==='attack') { q=this.gait?.attack(f,t)||bossPose(K.M[f.move],t,f.far); id=f.move; }
    else if (f.state==='dead') { // a critical strike that kills looks different from in front and from behind
      if (!dying(this.id)) { const p=sim.team.find(p => p.move==='critical'&&sim.executes(p)); this.end=deathOf({ behind:f.backed, by:p?ARMS[p.w].type:'', cause:f.cause },n => !!C[n]); } id=this.end; q=bossPose(C[id],Math.min(C[id].total,t)); }
    else if (f.state==='recoil') q=bossPose(C.recoil,t*C.recoil.total/f.lockFor);
    else if (f.state==='stagger'&&f.backed&&C.seized) { id='seized'; q=bossPose(C.seized,Math.min(C.seized.total,t)); }
    else if (f.state==='stagger') q=bossPose(C.stagger,Math.min(t,sim.team.some(p => sim.executes(p))?2.5:9)*C.stagger.total/K.spec.kneel);
    else if (f.state==='hit') q=bossPose(f.backed&&C.pierced||C.struck,t); else if (f.state==='ignite') q=bossPose(C.ignite,t);
    else if (won) { const since=s.phase==='over'?9:s.t+extra-.4; id=since>0?'victory':'free'; q=bossPose(since>0?C.victory:C.guard,Math.max(0,since)); }
    else if (this.gait) q=this.gait.rides(f,dt);
    else q=bossWalk(this.phase,sp>.05?(f.vx*n+f.vz*c)/sp:0,0,Math.min(1,sp/1.2),ease(this.calm),ease(this.stoop),f.w==='witchnails'?+f.hot:f), q.p[1]+=.008*Math.sin(this.view.time*2.2), q.r[1]+=.012*Math.sin(this.view.time*2.2), q.l[1]+=.012*Math.sin(this.view.time*2.2+.5);
    if (this.id!==id||this.move!==f.move+f.begun+(f.state==='attack'&&t<this.last)) { this.from=this.now; this.on=this.is.flows&&this.playing; this.blend=0; this.fade=id==='struck'||id==='hit'||id==='stagger'||id==='seized'||struckDead(id)?.05:id==='free'?.25:this.is.flows?.20:.12; if (this.from) this.from.spin=Math.abs(this.from.spin)<1?this.from.spin:((this.from.spin%360)+540)%360-180, this.from.spin=Math.abs(this.from.spin)>90?q.spin:this.from.spin; } this.playing=f.state==='attack'&&{ clip:K.M[f.move], t, far:f.far }; this.id=id; this.last=t; this.move=f.move+f.begun+false;
    this.blend+=dt; let was=this.from; if (was&&this.on&&this.blend<this.fade) { const o=this.on, spin=was.spin; was=bossPose(o.clip,Math.min(o.clip.total,o.t+this.blend),o.far); was.spin=spin; }
    if (was&&this.blend<this.fade) { const to=q, k=ease(this.blend/this.fade); q=mixPose(was,to,k); q.led=ledOf(was,to,k); q.low=(was.low??1)+((to.low??1)-(was.low??1))*k; } this.now=q;
    return f.state==='hit'||struckDead(id)?this.hauled(sim,f,q,t):this.shaken(sim,f,q); }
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
    const quick=pace(f), { bossBones, SCALE, BODY }=this.is.moves, L=this.is, clips=kitOf(f).clips; extra*=quick; this.sim=sim; tints(this.hit.ill,f,this.view.time,dt);
    this.gait?.start(f,at,dt); const stance=this.shown=this.pose(sim,f,dt,extra), q=this.gait?this.gait.treads(stance,dt):stance, B=bossBones(q), R=this.root, s=sim.s; R.visible=true;
    const shake=(sim.opts.pair||s.freeze>0)&&f.flash<.14?Math.sin(this.view.time*190)*.03:0; R.position.set(at.x+shake,at.y||0,at.z); this.yaw=f.face; R.rotation.y=f.face; const set=(g,b) => { const k=SCALE; g.matrix.fromArray([b.x[0]*k,-b.x[1]*k,-b.x[2]*k,0,-b.y[0]*k,b.y[1]*k,b.y[2]*k,0,-b.z[0]*k,b.z[1]*k,b.z[2]*k,0,-b.at[0]*k,b.at[1]*k,b.at[2]*k,1]); g.matrixWorldNeedsUpdate=true; };
    for (const k in this.bones) { let b=B[k]; if (!b&&k.startsWith('flame')) { const a=B['stick_'+k.slice(-1)]; b={ at:a.at.map((v,i) => v+a.y[i]*BODY.mallow), x:[1,0,0], y:[0,1,0], z:[0,0,1] }; } set(this.bones[k],b); }
    const lit=f.hot&&(f.state!=='ignite'||f.t>clips.ignite.burst)&&f.state!=='dead', G=this.groups, show=(k,on) => { for (const m of G[k]) m.visible=on; }; if (G.burning) { show('mallow',!lit); show('burning',lit); show('flames',lit); }
    if (lit&&G.flames) G.flames.forEach((m,i) => { const t=this.view.time*9+i*2; m.scale.set(1+.12*Math.sin(t*1.3),1+.22*Math.sin(t)+.1*Math.sin(t*2.7),1+.12*Math.cos(t*1.7)); m.rotation.y=t*.35; });
    // he turns red while he hunches up, and stays red
    const burst=clips.ignite.burst, fury=!f.hot?0:f.state==='ignite'?ease((f.t+extra-.10)/(burst-.10)):1; if (fury!==this.fury) { this.fury=fury; const c=new T.Color(); for (const p of this.paints) { fury<.5?c.lerpColors(p.calm,p.mid,fury*2):c.lerpColors(p.mid,p.mad,fury*2-1); for (let j=0;j<3;j++) p.at.setXYZ(p.i+j,c.r,c.g,c.b); p.at.needsUpdate=true; } }
    if (L.glow) { const [a,b]=L.glow.times, t=f.t+extra, on=!f.hot?0:f.state==='ignite'?ease((t-a)/(b-a)):f.state==='dead'?1-ease(t):1, k=on*(.95+.05*Math.sin(this.view.time*4)); this.shine.value=.62*k; for (const h of this.halo) { h.m.opacity=h.a*k; for (const m of h.all) m.visible=k>.001; } }
    if (L.blaze) { const Z=L.blaze, t=f.t+extra, on=f.state==='attack'&&f.move===Z.move?ease((t-Z.from)/.35)*(1-ease((t-Z.until)/.45)):0, beat=on?Math.max(0,...Array.from({ length:f.spears },(_,i) => Z.calls(f,i)).filter(b => t>b-.08).map(b => t<b?(t-b+.08)/.08:Math.exp(-(t-b)/.16))):0;
      this.blaze.value=on*(.62+.3*beat); for (const h of this.flare) { h.m.opacity=h.a*on*(.62+.38*beat); for (const m of h.all) m.visible=on>.001; } }
    // face
    const st=f.state, caught=st==='stagger'&&f.backed, dizzy=st==='stagger'&&!caught, dead=st==='dead', ouch=f.flash<.25||st==='hit'||caught, mad=fury>.5&&!dizzy&&!dead, roar=st==='ignite'&&f.t+extra>burst-.05&&f.t<1.9, angry=(st==='attack'||mad)&&!roar, blink=(this.view.time%3.7)<.12; for (const m of G.eyes) this.squash(m,L.eyes,dead?.10:ouch?.45:blink?.12:angry?.86:1); for (const m of G.pupils) { this.squash(m,L.pupils,dead||blink?.08:ouch?.5:1); m.position.x=dizzy?.02*Math.sin(this.view.time*9):0; if (dizzy) m.position.y+=.02*Math.cos(this.view.time*9); }
    show('brows',(mad||L.brows||L.calmBrows&&angry)&&!blink); const jaw=L.jaw&&!ouch&&!dizzy&&!dead&&q.jaw>.25; show('grit',angry&&!ouch&&!jaw); show('mouth',!angry||ouch||jaw); for (const m of G.mouth) { this.squash(m,L.mouth,jaw?.6+3*q.jaw:roar?3.2:ouch||dizzy?1.7:dead?.4:.8); if (L.jaw) { const out=1+(jaw?(L.juts??.75)*q.jaw:0); m.scale.z=out; m.position.z=.10*(1-out); } }
    this.hit.value=f.flash<.35?flashSize*Math.max(0,Math.min(1,1-(f.flash-.1)/.25)):0; const hit=ARMS[this.arms].M[f.move]?.hit; const early=ARMS[this.arms].M[f.move]?.alarm!=null; const sooner=early||quick===1?f.t+extra:hit-(hit-f.t-extra)/quick; this.flash=warning(f,sooner,quick); this.warn.value=painted(this.flash,gleam(f,sooner,quick)); if (f.state==='ignite') this.warn.value=flares(f,f.t+extra); if (L.reddens) this.warn.value=Math.max(this.warn.value,L.reddens(f,f.t+extra)); this.glove.value=Math.max(this.hit.value,typeOf(f)!=='grab'?0:kitOf(f).M[f.move].reds?reddish(kitOf(f).M[f.move].reds,f.t+extra):this.warn.value); tones(this.warn,f); if (G.arms&&this.hit.value>this.warn.value) this.warn.tone.value=RED; if (G.arms) this.warn.value=Math.max(this.warn.value,this.hit.value); /* bare arms turn red with the rest of him when he is hit */ // before an attack that can't be parried his weapon turns red, never the body; as long before the blow when he is fast
    R.updateMatrixWorld(true); this.head.set(0,.72,0).applyMatrix4(this.bones.head.matrixWorld); this.trail(f,f.t+extra); this.shines(f,q,B,gleam(f,sooner,quick)); this.base.position.y=at.y||0; for (const x of this.extras) x.draw(f,R.position,f.t+extra,dt); }
  // The glow of a yellow attack, along each weapon that strikes in it (what he throws strikes by itself: then it is whatever he holds), or along what the look names in gleams instead.
  shines(f, q, B, k) {
    const m=k>0&&kitOf(f).M[f.move], struck=m&&this.is.hands.filter(h => m.hits.some(x => x.by==='both'||x.by===h)); this.is.hands.forEach((h,i) => { const G=this.gleams[i], own=m&&this.is.gleams?.(q,B), way=m&&(own?i===0&&own:(!struck.length||struck.includes(h))&&this.is.moves.bossSticks(q)[h]); if (!way) return G.hide();
      const [a,b]=way.map(([x,y,z],j) => this['lit'+j].set(-x,y,z).applyMatrix4(this.root.matrixWorld)); G.show(k,this.flash,a,b); }); }
  free() { this.view.scrap(this.root,this.base,this.far,...this.gleams.map(g => g.mesh)); }
  hide() { this.root.visible=false; for (const g of this.gleams) g.hide(); for (const x of this.extras) x.hide(); }
  happened(e) { if (e.kind==='hit'&&e.by!==1) this.fresh.push({ who:e.who??e.by, move:e.move, damage:e.damage }); for (const x of this.extras) x.happened?.(e); }
  squash(m, y, k) { m.scale.y=k; m.position.y=y*(1-k); }
  // Where the head of his weapon is, or his hand.
  mallow(i) { if (this.is.lands) return new T.Vector3().setFromMatrixPosition(this.bones[this.is.lands[i]].matrixWorld); return new T.Vector3(0,this.is.moves.BODY.mallow??.12,0).applyMatrix4((this.bones.hammer||this.bones.axe||this.bones.spear||this.bones.staff||this.bones.log||this.bones['stick_'+'rl'[i]]||this.bones['hand_'+'rl'[i]]).matrixWorld); }
  trail(f, t) {
    const { bossPose, bossSticks }=this.is.moves, m=f.state==='attack'&&(!kitOf(f).steady?.includes(f.move)||kitOf(f).streaks?.includes(f.move))&&kitOf(f).M[f.move], h=m&&m.hits.find(h => t>h.at-.08&&t<h.end+.06); this.is.hands.forEach((k,i) => { const M=this.trails[i], on=h&&(h.by==='both'||h.by===k); M.visible=!!on; if (!on) return; const p=M.geometry.attributes.position.array; let n=0, last=null; M.material.color.set(yellows(f)?YELLOW:this.is.trail[+f.hot]); around(M.material,yellows(f));
      for (let j=0;j<=12;j++) { const u=j/12, [a,b]=bossSticks(bossPose(m,t-.12*(1-u),f.far))[k], w=.35+.65*(1-u)*.0, at=x => [-(a[0]+(b[0]-a[0])*x),a[1]+(b[1]-a[1])*x,a[2]+(b[2]-a[2])*x], e=[at(1.08-.55*u*1),at(1.08)];
        if (last) for (const x of [last[0],last[1],e[1],last[0],e[1],e[0]]) { p[n++]=x[0]; p[n++]=x[1]; p[n++]=x[2]; } last=e; }
      M.geometry.attributes.position.needsUpdate=true; }); }
}
