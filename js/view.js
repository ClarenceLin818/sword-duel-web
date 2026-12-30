// Draws one moment of the duel: fighters, weapons, effects and camera. It only reads the state and never changes it.
import * as T from 'three';
import { HOLD, carried as hugged } from './scoutmaster-moves.js';
import { carried as clutched } from './witch-moves.js';
import { thrown, THROW as CAST } from './shogun-moves.js';
import { MOVES, EXTRA, DEFENCE, REACT, FINISH, MOVE_SETS, WALK, RUN, SPRINT, walkPose, runPose, sprintPose, samplePose, flight as spun, hurtBy, bounceSpan, bounceBack, carryOn, speedOf, roundTo } from './moves.js';
import { ARMS, tempo, RULES, FLOORS, WEAPON_IDS, MOBILE, WAYS, JUMP, DASH, THROW, PLAIN, IMPACT, STRUCK, SPECIAL, SPECIALS, CHARGES, CRITICAL, height, SIGHT, dives, soar, stands, warns, warning } from './sim.js';
import { kitOf } from './boss.js';
import { solve, stowed, FINGER } from './pose.js';
import { lights, buildArena, crowd } from './arena.js';
import { buildIsland } from './island-world.js';
import { buildCanyon } from './canyon-world.js';
import { buildKingdom } from './kingdom-world.js';
import { buildSamurai } from './samurai-world.js';
import { pushPose } from './push.js';
import { THRONE, ROAR, REAP, DROPS, place, playerPose, playerFace, playerStands, kneelPose, roarPose, roarFace, roarAt, stepsDown, downPose, downAt, lootPose, haulPose, draggedPose, lootShot, haulShot, front, shotAt, finaleAt } from './throne.js';
import { King } from './king-view.js';
import { FLASK, raised, sipping } from './flask.js';
import { Lens, LENS } from './lens.js';
import { aimThrow, aimLeap, lands } from './aim.js';
import { ISLAND } from './island.js';
import { LANDING } from './landing.js';
import { Shotgun, Chest, Boon, levelling } from './shotgun.js';
import { Portal, Beams } from './portal.js';
import { Bonk, BONK, burst } from './bonk.js';
import { Cones } from './sight-view.js';
import { Barriers } from './barrier-view.js';
import { Mood } from './crowd.js';
import { Giant } from './boss-view.js';
import { erupted } from './boss.js';
import { PARTS, PAINT, STICK, WOOD, HEAD } from './scout-model.js';
import { RAGS, GRIME, SPLINTER, ROT, SKULL, MOODS } from './depraved-model.js';
import { PARTS as SERGEANT, PAINT as BRASS, STICKS, MOODS as STERN } from './sergeant-model.js';
import { PARTS as HATAMOTO, PAINT as BANNER, SWORD as TACHI, STEEL as FOLDED, MOODS as PROUD, HEAD as KABUTO, FLAG } from './hatamoto-model.js';
import { TOSS, tossed, thrownPose } from './hatamoto-moves.js';
import { PARTS as KNIGHT, PAINT as LIVERY, SWORD, STEEL, MOODS as DUTIFUL, HEAD as HELM } from './knight-model.js';
import { PARTS as SAMURAI, PAINT as LACQUER, KATANA, STEEL as HONED, MOODS as GRIM, HEAD as VISOR } from './samurai-model.js';
import { PARTS as PEASANT, PAINT as TATTERS, HOE, FARM, MOODS as WEARY, HEAD as BRIM } from './peasant-model.js';
import { BODIES, PAINTS, WEAPONS as GEAR, TIMBER, MOODS as FIERCE, HEAD as BROW } from './orcmob-model.js';
const CINE=.1; // the black bars of a cutscene, each this much of the screen, see #ui.cine in style.css

// What fighters can wear: one of the two figures, in its own colours or others. 0 to 3 are the players in the order they joined; 4 and 5 are more warm ones, 6 and 7 more cool ones, for the two sides of a team fight. sim.look(i) says which one fighter i wears.
export const LOOKS=[{ team:'Rooster', colour:'#d8412f', glow:'#ff6a4d' },{ team:'Heron', colour:'#1c9c98', glow:'#35d6cf' },
  { team:'Rooster', colour:'#e8b923', glow:'#ffd84a', coat:{ main:'E8B923', deep:'8A5A12', mantle:'FFF0A8' } },{ team:'Heron', colour:'#7a4fc0', glow:'#b48cff', coat:{ main:'7A4FC0', deep:'43297A', mantle:'C9B0F2' } },
  { team:'Rooster', colour:'#f08a2c', glow:'#ffb35c', coat:{ main:'F08A2C', deep:'8F4310', mantle:'FFD9A0' } },{ team:'Rooster', colour:'#e0559a', glow:'#ff8cc4', coat:{ main:'E0559A', deep:'7E2355', mantle:'FFC4DF' } },
  { team:'Heron', colour:'#3a78d8', glow:'#74a8ff', coat:{ main:'3A78D8', deep:'1F3F80', mantle:'B5D2FF' } },{ team:'Heron', colour:'#58a846', glow:'#8fe07a', coat:{ main:'58A846', deep:'2C5E27', mantle:'C9EDB5' } },
  { team:'Scout', colour:'#5db4f0', glow:'#a5dcff', body:{ parts:PARTS, paint:PAINT, head:HEAD, held:{ stick:STICK }, wood:WOOD } }, // 8 is the Scout, who has a body and a weapon of his own
  { team:'Depraved', colour:'#7f95a3', glow:'#c4d5df', body:{ parts:RAGS, paint:GRIME, head:SKULL, held:{ splinter:SPLINTER }, wood:ROT, moods:MOODS } }]; // 9 is the Depraved Scout
LOOKS[10]={ team:'Scout', colour:'#5db4f0', glow:'#a5dcff', body:{ parts:SERGEANT, paint:BRASS, head:HEAD, held:{ twigs:STICKS }, wood:WOOD, moods:STERN, pair:true } }; // the Scout Sergeant. pair: his weapon is in both hands, one in each
['orcclub','orcaxe'].forEach((id,i) => {
  LOOKS[11+i]={ team:'Orc', colour:PAINTS[id].skin, glow:'#b9e08a', body:{ parts:BODIES[id], paint:PAINTS[id], head:BROW, held:{ [id]:GEAR[id] }, wood:TIMBER, moods:FIERCE } }; }); // the two orcs: 11 with the club, 12 with the axe
LOOKS[16]={ team:'Knight', colour:'#d5dce8', glow:'#ffe08a', body:{ parts:KNIGHT, paint:LIVERY, head:HELM, held:{ knight:SWORD }, wood:STEEL, moods:DUTIFUL, pair:SWORD.left, top:.74 } }; // the Knight. pair can also be something else for the left hand: his shield
LOOKS[17]={ team:'Peasant', colour:'#b39d74', glow:'#ffe6a8', body:{ parts:PEASANT, paint:TATTERS, head:BRIM, held:{ peasant:HOE }, wood:FARM, moods:WEARY, top:.74 } }; // the Peasant
LOOKS[22]={ team:'Hatamoto', colour:'#f6e3ae', glow:'#7fc0ff', body:{ parts:HATAMOTO, paint:BANNER, head:KABUTO, held:{ hatamoto:TACHI }, wood:FOLDED, moods:PROUD, top:1.58, reds:'hand_l' } }; // the Hatamoto. reds: a part of the body that flashes red along with the weapon, here the hand he grabs with
LOOKS[20]={ team:'Samurai', colour:'#8592c4', glow:'#ffd9a0', body:{ parts:SAMURAI, paint:LACQUER, head:VISOR, held:{ samurai:KATANA }, wood:HONED, moods:GRIM, top:.78, draws:1.2 } }; // the Samurai. draws: so many seconds before a round starts he draws his sword
const MOST=26, FACE={ focus:0, shout:1, grit:2, strain:3, smirk:4, dizzy:5, happy:6, sad:7, ouch:8, out:9, roar:10 };
// The inspect mode's colours, the same on the floor and in its panel.
const WARN=SPECIAL.unparryable;
export const INK={ wind:'#ffc93c', hit:'#ff4a4a', safe:'#4db8ff', guard:'#58d68d', parry:'#ffffff', busy:'#a89bb8' };
const PIVOT={ sword:.40, axe:.35, spear:.35 }; // the glow under a lying weapon; the point a thrown one spins about, metres along the shaft from the right hand
const SUDDEN=['felled','hitS',...STRUCK]; // clips that start in the struck pose, so they fade in at once, also while the blow stops the fight
const blowOf=id => ARMS[id].blow||ARMS[id].type; // whose reactions a weapon causes
const lerp=(a,b,k) => a+(b-a)*k, ease=x => x*x*(3-2*x), clamp=(x,a,b) => Math.min(b,Math.max(a,x));
const mix=(a,b,k) => { const o={}; for (const c in b) { const x=c in a?a[c]:c==='hy'?0:b[c]; o[c]=Array.isArray(b[c])?b[c].map((v,i) => lerp(x[i],v,k)):lerp(x,b[c],k); } return o; };
const linear=(ks,t) => { if (t<=ks[0][0]) return ks[0][1]; for (let i=1;i<ks.length;i++) if (t<=ks[i][0]) return lerp(ks[i-1][1],ks[i][1],(t-ks[i-1][0])/(ks[i][0]-ks[i-1][0])); return ks.at(-1)[1]; };

// The pose q on bent knees, leaning forwards, hands and weapon low. k: how far down, from 0 to 1.
const crouching=(q, k) => {
  const sink=v => v&&[v[0],v[1]-.27*k,v[2]+.13*k], wide=(v,s) => [v[0]+s*.05*k,v[1]*(1-.35*k),v[2]+s*.07*k];
  return { ...q, p:[q.p[0],q.p[1]-.27*k,q.p[2]-.07*k], c:[q.c[0]+24*k,q.c[1],q.c[2]], look:(q.look||0)-13*k, g:sink(q.g), ...(q.l&&{ l:sink(q.l) }), fr:wide(q.fr,1), fl:wide(q.fl,-1) }; };

// Which moment of getting up after a hard landing (landing.js) somebody shows who was dropped on the ground: u from 0 to 1 while they lie there and get up, in much less time.
const floored=u => u<.45?.02+u/.45*1.08:1.10+(u-.45)/.55*2.5;
// How somebody is held: by the Scoutmaster (HOLD), or by a boss who says so in his kit (holds).
const gripOf=g => g?.giant&&g.state==='attack'?kitOf(g).holds?.[g.move]:undefined, liftOf=(g, t) => { const H=gripOf(g); return H?clutched(t,g.apart0,H):kitOf(g).holds?[0,0]:hugged(t,g.from); };
export class View {
  constructor(canvas, data, faces) {
    this.data=data={ ...data, weapons:{ ...data.weapons, weapons:Object.assign({},data.weapons.weapons,...LOOKS.map(l => l.body?.held)) } };
    this.arenas={}; this.map=-1; this.shakeSize=1; this.flashSize=1; this.shake=0; this.sparks=[]; this.time=0; this.snap=true; this.mood=new Mood();
    this.calm=matchMedia('(prefers-reduced-motion: reduce)');
    const R=this.R=new T.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' }); R.shadowMap.enabled=true; R.shadowMap.type=T.BasicShadowMap;
    const S=this.S=new T.Scene(), L=lights(data.maps[0]); this.ramp=L.ramp; this.sun=L.sun; S.add(L.sun,L.ambient);
    this.cam=new T.PerspectiveCamera(50,1,.1,900); this.camPos=new T.Vector3(); this.dir=0; this.look=new T.Vector3();
    faces.colorSpace=T.SRGBColorSpace; faces.magFilter=T.NearestFilter; faces.minFilter=T.LinearFilter; faces.generateMipmaps=false; this.faces=faces;
    this.ink=new T.MeshBasicMaterial({ color:'#2b2636', side:T.BackSide });
    this.worn=[]; this.F=[this.wear(0),this.wear(1)]; // more of them once they are needed
    this.effects(); this.quality('High');
  }
  // ---------- set up ----------
  // red: a uniform from 0 to 1 that turns it red. The body has one for being hit, the weapon one for the warning before an attack that can't be blocked or parried.
  // shine: the same for a golden glow, under the red. red.ill: the same for the green of someone who is poisoned.
  toon(o, red, shine) { const m=new T.MeshToonMaterial({ gradientMap:this.ramp, ...o }), ill=red?.ill; if (shine||ill) m.customProgramCacheKey=() => shine?'shine':'ill';
    if (red) m.onBeforeCompile=s => {
      s.uniforms.red=red; if (shine) s.uniforms.shine=shine; if (ill) s.uniforms.ill=ill;
      s.fragmentShader=(shine?'uniform float shine;\n':ill?'uniform float ill;\n':'')+'uniform float red;\n'+s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\n'+(shine?'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.62,.03)*(.55+.9*max(gl_FragColor.r,gl_FragColor.g)),shine);\n':ill?'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.26,.62,.07)*(.25+1.1*max(gl_FragColor.r,gl_FragColor.g)),ill);\n':'')+'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.0052,.0194),red);'); };
      return m; }
  // flat triangles in, a mesh with a dark outline out
  mesh(P, col, uv, mat, fat=1.3) {
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); if (uv) g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    else g.setAttribute('color',new T.Float32BufferAttribute(col.flatMap(c => [c.r,c.g,c.b,c.r,c.g,c.b,c.r,c.g,c.b]),3)); g.computeVertexNormals();
    const m=new T.Mesh(g,mat), sum=new Map(), N=g.attributes.normal, n=P.length/3, near=fat<.1?3:1,
      key=i => P[i*3].toFixed(near)+','+P[i*3+1].toFixed(near)+','+P[i*3+2].toFixed(near), O=new Float32Array(P), v=new T.Vector3();
    m.castShadow=m.receiveShadow=true;
    for (let i=0;i<n;i++) { const k=key(i); if (!sum.has(k)) sum.set(k,new T.Vector3()); sum.get(k).add(v.fromBufferAttribute(N,i)); }
    for (let i=0;i<n;i++) { v.copy(sum.get(key(i))).normalize(); O[i*3]+=v.x*fat; O[i*3+1]+=v.y*fat; O[i*3+2]+=v.z*fat; }
    const h=new T.BufferGeometry(); h.setAttribute('position',new T.BufferAttribute(O,3)); const q=new T.Group(); q.add(m,new T.Mesh(h,this.ink)); return q;
  }
  // The figure for one look. Each is made once and worn by one fighter at a time. n: how many others wear the same one.
  wear(look, n=0) { return this.worn[look+n*LOOKS.length]??=this.fighter(LOOKS[look]); }
  fighter({ team, coat, body }) { if (body) return this.stranger(team,body);
    const { fighters:D, weapons:W }=this.data, hit={ value:0, ill:{ value:0 } }, warn={ value:0 }, tex=this.faces.clone(), colours={ ...W.shared, ...W.team[team], ...coat },
      pal=W.swatches.map(s => new T.Color('#'+colours[s]));
    const paint=this.toon({ vertexColors:true },hit), steel=this.toon({ vertexColors:true },warn), face=this.toon({ map:tex },hit);
    const root=new T.Group(), up=new T.Group(); up.rotation.x=-Math.PI/2; up.scale.setScalar(.01); root.add(up); this.S.add(root);
    const bones={}; D.bones.forEach((b,i) => { const g=bones[b]=new T.Group(); g.matrixAutoUpdate=false; up.add(g); const f=D.fighters[team][i]; if (!f) return;
      const body=[], cols=[], skin=[]; f.c.forEach((c,j) => { const v=f.v.slice(j*9,j*9+9); if (c<0) skin.push(...v); else { body.push(...v); cols.push(pal[c]); } });
      if (body.length) g.add(this.mesh(body,cols,null,paint)); if (skin.length) g.add(this.mesh(skin,null,f.uv,face)); });
    const finger=new T.Mesh(new T.BoxGeometry(...FINGER.size),this.toon({ color:'#'+colours.light },hit)); finger.matrixAutoUpdate=false; finger.matrix.copy(FINGER.m); bones.hand_l.add(finger);
    const hand=new T.Group(), loose=new T.Group(), out={}; loose.visible=false; this.S.add(loose); hand.matrixAutoUpdate=false; up.add(hand); const held={};
    for (const id of WEAPON_IDS) { const w=W.weapons[id]; held[id]=this.mesh(w.f.flatMap(i => [w.v[i*3],w.v[i*3+1],w.v[i*3+2]]),w.c.map(c => pal[c]),null,steel,1); hand.add(held[id]);
      const o=out[id]=held[id].clone(); o.scale.setScalar(.01); o.position.y=-PIVOT[ARMS[id].type]; loose.add(o); }
    return { team, root, up, bones, hand, held, loose, out, kit:'', fade:.07, finger, hit, warn, struck:false, tex, phase:0, relax:1, vr:0, vf:0, id:'', blend:1, now:null, from:null, err:new T.Vector3(), head:new T.Vector3() };
  }
  // A figure that isn't made of the fighters' data: flat triangles by bone. Its face is made of groups that are closed, squashed and swapped.
  stranger(team, { parts, paint, held:things, wood, moods, pair, top, reds, draws }) {
    const hit={ value:0 }, warn={ value:0 }, skin=this.toon({ vertexColors:true },hit), steel=this.toon({ vertexColors:true },warn), root=new T.Group(), up=new T.Group();
    up.rotation.x=-Math.PI/2; up.scale.setScalar(.01); root.add(up); this.S.add(root);
    const make=(P, colours, mat, fat) => { const pal={}; return this.mesh(P.v,P.c.map(c => pal[c]??=new T.Color(colours[c])),null,mat,fat); }, bones={}, face={};
    for (const b of this.data.fighters.bones) { const g=bones[b]=new T.Group(); g.matrixAutoUpdate=false; up.add(g); }
    for (const P of parts) {
      const m=make(P,paint,P.bone===reds?steel:skin,P.group==='body'?1.3:.6); if (P.group==='body') { bones[P.bone].add(m); continue; }
      P.mid??=[0,1,2].map(j => { let a=1e9, b=-1e9; for (let i=j;i<P.v.length;i+=3) { a=Math.min(a,P.v[i]); b=Math.max(b,P.v[i]); } return (a+b)/2; });
      const g=face[P.group]=new T.Group(); g.position.set(...P.mid); m.position.set(...P.mid.map(x => -x)); g.add(m); bones[P.bone].add(g); }
    const hand=new T.Group(), loose=new T.Group(), held={}; loose.visible=false; hand.matrixAutoUpdate=false; up.add(hand); this.S.add(loose);
    for (const id in things) hand.add(held[id]=make(things[id].part,wood,steel,1));
    const left=pair?.v?new T.Group().add(make(pair,wood,steel,1)):pair?hand.clone():null; if (left) left.matrixAutoUpdate=false; if (left) up.add(left); // the second weapon
    return { team, top, draws, root, up, bones, hand, left, held, loose, out:{}, kit:'', fade:.07, finger:new T.Group(), hit, warn, struck:false, parts:face, moods, phase:0,
      relax:1, vr:0, vf:0, id:'', blend:1, now:null, from:null, err:new T.Vector3(), head:new T.Vector3() };
  }
  // His face: how open the eyes and the mouth are, and teeth instead of the mouth when he strains.
  express(v) {
    const g=v.parts, [open,wide,mouth,teeth]={ focus:[.92,1,.35,0], shout:[1,1,1.7,0], roar:[.75,1,2.3,0], grit:[.6,1,0,1], strain:[.5,1,0,1], smirk:[.8,1,.7,0],
      dizzy:[.45,1,1,0], happy:[1,1,1.5,0], sad:[.6,1,.4,0], ouch:[.16,1.1,0,1], out:[.08,1.1,.5,0], ...v.moods }[v.face]||[1,1,.6,0],
      blink=(this.time%3.4)<.11?.08:1, e=Math.min(open,blink);
    g.eyes.scale.set(wide,1,e); g.pupils.scale.set(1,1,Math.min(1,e*1.15)); g.pupils.visible=e>.2; g.mouth.visible=mouth>0; g.mouth.scale.set(1,1,mouth||1); g.grit.visible=!!teeth;
    if (g.lids) {
      const on=v.face==='tired', u=(this.time+v.nod)%4.6, shut=ease(clamp(u/.22,0,1))*(1-ease(clamp((u-.45)/.4,0,1))); g.lids.visible=g.slack.visible=on;
      if (on) { g.lids.scale.set(1,1,1+.95*shut); g.eyes.scale.z=g.pupils.scale.z=1; g.pupils.visible=true; } } // slow, heavy blinks of its own
  }
  // The Hatamoto's standard blows in the wind, and streams out behind him when he moves or swings round. Each strip hangs on the one before it.
  wave(v, f, i, dt) {
    const calm=this.calm.matches, down=f.state==='dead', S=FLAG.strips, step=FLAG.wide/S, turn=v.wasYaw==null?0:Math.atan2(Math.sin(v.yaw-v.wasYaw),Math.cos(v.yaw-v.wasYaw));
    v.wasYaw=v.yaw; v.phaseF=(v.phaseF||0)+dt*(5+1.4*Math.hypot(v.vf,v.vr)); const k=1-Math.exp(-dt/.16);
    v.swept=(v.swept||0)+((dt>0?clamp(.10*v.vf+.10*turn/dt,-1.1,1.1):v.swept||0)-(v.swept||0))*k;
    let x=v.parts.flag0.position.x, y=v.parts.flag0.position.y, a=-v.swept*.5;
    for (let n=0;n<S;n++) {
      const g=v.parts['flag'+n], big=(calm||down?0:.10+.05*n)*(1+.25*Math.min(4,Math.abs(v.vf))); a+=(n?-v.swept*.10:0); const b=a+big*Math.sin(v.phaseF-n*1.05+i);
      if (n) g.position.set(x,y,g.position.z); g.rotation.z=b; x-=Math.cos(b)*step; y-=Math.sin(b)*step; } }
  effects() {
    const S=this.S, star=new T.OctahedronGeometry(.05,0), UP=new T.Vector3(0,1,0);
    for (let k=0;k<3;k++) { const g=new T.Group(), m=new T.MeshBasicMaterial(); g.visible=false; S.add(g);
      for (let i=0;i<14;i++) {
        const q=new T.Mesh(star,m), a=i*2.4, y=1-2*(i+.5)/14, h=Math.sqrt(1-y*y); q.userData.v=new T.Vector3(h*Math.cos(a),y,h*Math.sin(a));
        q.quaternion.setFromUnitVectors(UP,q.userData.v); g.add(q); }
      this.sparks.push({ g, m, t:1 }); }
    this.giantOf=[]; const each=[...Array(MOST).keys()];
    this.glint=each.map(() => { const m=new T.Mesh(new T.OctahedronGeometry(.13*WARN.glint.size,0),new T.MeshBasicMaterial({ color:WARN.glint.color })); m.visible=false; S.add(m); return m; });
    this.trails=each.map(() => {
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(16*18),3));
      const m=new T.Mesh(g,new T.MeshBasicMaterial({ color:'#fff6c8', transparent:true, opacity:.7, side:T.DoubleSide, depthWrite:false })); m.frustumCulled=false; m.visible=false;
      S.add(m); return m; });
    const N=64, dot=new Uint8Array(N*N*4); for (let i=0;i<N*N;i++) { const r=Math.hypot(i%N-31.5,(i/N|0)-31.5)/31.5; dot.set([255,255,255,255*Math.max(0,1-r)**1.5],i*4); }
    const soft=new T.DataTexture(dot,N,N); soft.magFilter=soft.minFilter=T.LinearFilter; soft.needsUpdate=true;
    const pad=new T.BufferGeometry(); pad.setAttribute('position',new T.Float32BufferAttribute([-1.2,0,1.2,1.2,0,1.2,1.2,0,-1.2,-1.2,0,1.2,1.2,0,-1.2,-1.2,0,-1.2],3));
    pad.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));
    this.glow=each.map(() => { const m=new T.Mesh(pad,new T.MeshBasicMaterial({ map:soft, transparent:true, depthWrite:false })); m.visible=false; S.add(m); return m; });
  }
  // Rings on the floor for the inspect mode: body size, and how far the current attack reaches.
  marks(sim, at) {
    if (!this.inspect) { if (this.rings) for (const r of this.rings.flat()) r.visible=false; return; }
    const ring=(a,b) => { const P=[]; for (let i=0;i<64;i++) { const p=(k,r) => [Math.sin(k*Math.PI/32)*r,0,Math.cos(k*Math.PI/32)*r]; P.push(...p(i,a),...p(i+1,b),...p(i,b),...p(i,a),...p(i+1,a),...p(i+1,b)); }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3));
        const m=new T.Mesh(g,new T.MeshBasicMaterial({ color:'#fff', transparent:true, side:T.DoubleSide, depthWrite:false })); m.visible=false; this.S.add(m); return m; };
    this.rings??=[...Array(MOST)].map(() => [ring(.40,.56),ring(.975,1),ring(.965,1)]);
    sim.s.f.forEach((f,i) => {
      const [body,reach,near]=this.rings[i], m=!f.giant&&f.state==='attack'&&f.move!=='throw'&&f.move!=='critical'?ARMS[f.w].M[f.move]:null, safe=MOBILE[f.state]?.safe,
        on=m&&f.t>=(m.ahead??m.hit)-1e-6&&f.t<=m.end+1e-6&&!f.landed;
      for (const r of [body,reach,near]) { r.position.set(at[i].x,at[i].y+.03+i*.004,at[i].z); r.visible=false; } if (f.gone) return; body.visible=true;
        const arc=(r,lo,hi) => { r.rotation.y=f.face+lo; r.geometry.setDrawRange(0,Math.round((hi-lo)*32/Math.PI)*6); }; // only as wide as the attack or the guard is
      body.material.color.set(safe&&f.t>=safe[0]&&f.t<=safe[1]?INK.safe:sim.guarding(f)?(sim.s.now-f.blockAt<=f.window?INK.parry:INK.guard):on?INK.hit:sim.free(f)?'#fff6e0':INK.busy);
      if (m&&f.t<=m.end) {
        reach.visible=true; arc(reach,...m.arc); reach.scale.setScalar(m.reach); reach.material.color.set(on?INK.hit:INK.wind);
        if (m.near>1) { near.visible=true; arc(near,...m.arc); near.scale.setScalar(m.near); near.material.color.set(INK.busy); } }
      else if (sim.guarding(f)) { near.visible=true; arc(near,-RULES.guardArc,RULES.guardArc); near.scale.setScalar(.8); near.material.color.set(INK.guard); } });
  }
  quality(q) {
    const k={ Low:[1,1024,false,6], Medium:[1.5,2048,true,8], High:[2,4096,true,12] }[q]||[2,4096,true,12]; this.shots=k[3]; this.ratio=k[0];
    this.sun.shadow.mapSize.set(k[1],k[1]); this.sun.shadow.map?.dispose(); this.sun.shadow.map=null; this.sun.castShadow=k[2]; this.size=''; }
  // i: the number of an arena. sim: only on Scout Island or in Orc Canyon, where the arena is just the end of the way.
  setMap(i, sim) {
    const key=sim?'way'+i:i; if (this.map===key) return; this.map=key; this.land=sim?sim.land:null; const isle=!!sim;
    if (isle) { const W=this.worlds??={}; W[key]??=this.inland(i,sim); this.world=W[key]; this.arenas[key]??=this.world.group; } else this.arenas[key]??=buildArena(this.data.maps[i],this.ramp);
    // These levels have a haze and a time of day of their own, and the sun goes along with the player.
    const [hue,near,far]=isle?this.world.haze:[]; this.S.fog=isle?{ isFog:true, isFogExp2:false, name:'', color:new T.Color(hue), near, far }:null; this.cam.far=isle?1300:900;
      this.noon??=this.sun.position.clone(); if (!isle) { this.sun.position.copy(this.noon); this.sun.target.position.set(0,0,0); this.sun.target.updateMatrixWorld(); }
      this.fired=-1;
    this.lens=(this.lenses??={})[key]??=new Lens(this.arenas[key]); this.lens.reset();
    for (const k in this.arenas) { const g=this.arenas[k]; if (k===String(key)) this.S.add(g); else this.S.remove(g); } this.snap=true; }
  // A whole level: { group, haze, floor, frame, chests }.
  inland(i, sim) {
    const maps=this.data.maps, W=i===7?buildSamurai(maps[5],this.ramp,maps[7]):({ 4:buildIsland, 5:buildKingdom, 6:buildCanyon })[i](maps[i],this.ramp);
    W.chests=sim.boxes.map(b => new Chest(this,W.group,sim.land,b)); return W; }
  blast(i, f, cone) { this.F[i]?.gun?.fire(f.face,cone); }
  // big: 1 for a jump attack, 2 for a critical strike
  spark(kind, a, b, big=0) {
    const s=this.sparks.reduce((x,y) => y.t>x.t?y:x), wide=big||kind==='parry'||kind==='break'||kind==='heal'; s.t=0; s.far=big===2?.9:big?.75:wide?.7:.3;
    s.size=big===2?1.1:wide?1:.55; s.life=big===2?.4:.3; s.g.position.set((a.x+b.x)/2,1.15+this.floor((a.x+b.x)/2,(a.z+b.z)/2),(a.z+b.z)/2);
    s.m.color.set({ parry:'#ffd02e', break:'#ff7a1a', hit:'#ff1026', block:'#fff', heal:'#63e07a' }[kind]); }
  // dip: how many degrees the view nods down and back. Players who asked their system for less movement get neither.
  // A shake that goes on: full at first, then dying away over about a second and a half.
  rumble(size, dip=0) { this.bump(size,dip); if (!this.calm.matches) this.rumbling={ t:0, size:size*this.shakeSize }; }
  bump(size, dip=0) { if (this.calm.matches) return; this.shake=Math.max(this.shake,size*this.shakeSize); if (dip) this.dips=[...(this.dips||[]).filter(d => d.t<.6),{ t:0, by:dip*this.shakeSize }]; }
  // How high the floor is. Only the levels have hills, and a tower has floors above each other: then it is the one the player is on.
  floor(x, z) { return this.land?this.land.ground(x,z,this.storey):0; }
  // Dust where fighter i's weapon meets the floor: chunks thrown outwards, and a flat ring.
  puff(i, w) {
    if (!this.F[i]) return; const D=IMPACT.dust, floor=new T.Color(this.land?this.world.floor:Object.values(this.data.maps[this.map].materials)[0].hex).lerp(new T.Color('#fff'),.3);
    this.dust??=[...Array(MOST)].map(() => {
      const g=new T.Group(), rock=this.toon({ color:'#fff' }), P=[];
      for (let k=0;k<20;k++) { const p=(n,r) => [Math.sin(n*Math.PI/10)*r,0,Math.cos(n*Math.PI/10)*r]; P.push(...p(k,.8),...p(k,1),...p(k+1,1),...p(k,.8),...p(k+1,1),...p(k+1,.8)); }
      for (let n=0;n<D.chunks;n++) {
        const f=(n*.618)%1, m=new T.Mesh(new T.OctahedronGeometry(1,0),rock); m.castShadow=true;
        m.userData={ a:n*2*Math.PI/D.chunks+f*.4, out:lerp(...D.out,f), size:lerp(...D.size,(n*.382)%1), up:D.up*(.6+.4*((n*.75)%1)) }; g.add(m); }
      const flat=new T.BufferGeometry(); flat.setAttribute('position',new T.Float32BufferAttribute(P,3));
        const ring=new T.Mesh(flat,new T.MeshBasicMaterial({ color:'#fff', transparent:true, side:T.DoubleSide, depthWrite:false })); ring.position.y=.02; g.visible=false;
        this.S.add(g); return { g, rock, ring:(g.add(ring),ring), t:9 }; });
    const d=this.dust[i], tip=new T.Vector3(0,this.data.weapons.weapons[w].hit[1],0).applyMatrix4(this.F[i].hand.matrixWorld);
    d.g.position.set(tip.x,this.floor(tip.x,tip.z),tip.z); d.g.scale.setScalar(D.scale[w]); d.rock.color.copy(floor);
    d.ring.material.color.copy(floor).lerp(new T.Color('#fff'),.3); d.t=0;
  }
  // Dust where a player hits the ground after the flight.
  thud(i, w) { this.puff(i,w); const d=this.dust?.[i], p=this.F[i]?.root.position; if (!d||!p) return; d.g.position.set(p.x,this.floor(p.x,p.z),p.z); d.g.scale.setScalar(1.7); }
  // Somebody falls into the sea: white water thrown up where they went in. who: which fighter it was.
  splash(who, x, z) { this.puff(who,'quillblade'); const d=this.dust?.[who]; if (!d) return; d.g.position.set(x,-.25,z); d.g.scale.setScalar(3.2); d.rock.color.set('#e6fbff'); d.ring.material.color.set('#fff'); }
  // Dust where a giant's weapon meets the floor, or all round him after his leap. gi: which fighter he is.
  quake(leap, gi=this.gi) {
    const G=this.giantOf[gi]; if (!G) return;
    for (const i of [0,1]) {
      this.puff(i,this.F[0].kit&&this.F[0].kit!=='bare'?this.F[0].kit:'quillblade'); const d=this.dust[i], p=leap?this.F[gi].root.position:G.mallow(i);
      d.g.position.set(p.x,this.floor(p.x,p.z),p.z); d.g.scale.setScalar(leap?3.4-i:1.9); } }
  drift(d, dt) {
    const D=IMPACT.dust; d.t+=dt; const v=d.t/D.life; d.g.visible=v<1; if (v>=1) return;
    for (const m of d.g.children) {
      if (m===d.ring) continue; const u=m.userData, o=.12+u.out*(1-(1-v)**2.2); m.position.set(Math.cos(u.a)*o,.03+u.up*4*v*(1-v),Math.sin(u.a)*o); m.rotation.set(v*4+u.a,u.a,0);
      m.scale.setScalar(u.size*(v<.15?.6+v*2.7:1.001-((v-.15)/.85)**2)); }
    const q=Math.min(1,d.t/D.ringLife); d.ring.scale.setScalar(lerp(...D.ring,1-(1-q)**2)); d.ring.material.opacity=.8*(1-q);
  }
  // the other player's late input moved a fighter: slide there instead of jumping
  nudge(i, dx, dz) { const e=this.F[i]?.err; if (!e) return; if (Math.hypot(dx,dz)<1.5) e.x+=dx, e.z+=dz; if (e.length()>1.5) e.set(0,0,0); }

  // ---------- which pose ----------
  // The clip for fighter i, who was just hit: whoever has just landed a blow on them is the nearest one in an attack that has landed, or whose
  // weapon has just stopped flying. '' for a boss and a jump attack, which have reactions of their own.
  struckBy(sim, i) {
    const s=sim.s, f=s.f[i];
    if (STRUCK.includes(f.from)) { const g=s.f.find((g,k) => k!==i&&!g.gone&&sim.executes(g)&&g.landed&&Math.hypot(g.x-f.x,g.z-f.z)<3); return g?(f.backed?'back_':'struck_')+blowOf(g.w):f.backed?'back_sword':''; }
    if (!/^hit[LRH]$/.test(f.from)) return ''; let best=9, id='';
    const own=sim.opts.island?sim.side(i):-1; s.f.forEach((g,k) => { if (k===i||g.gone||g.giant||own>=0&&sim.side(k)===own) return; const d=Math.hypot(g.x-f.x,g.z-f.z), type=blowOf(g.w);
      if (g.state==='attack'&&g.landed&&g.move!=='throw') { if (d<best) { best=d; id=hurtBy(ARMS[g.w].M[g.move].punch?'bare':type,ARMS[g.w].M[g.move].as||g.move); } }
      else if (!g.armed&&g.restAt>s.now&&best===9) id=hurtBy(type,'throw')||id; });
    if (!id&&s.f.length===2&&!s.f[1].giant) { const g=s.f[1-i], w=this.F[1-i].swing; id=w&&w.type&&hurtBy(g.armed?w.blow:'bare',EXTRA[w.clip]?.as||w.clip.replace(/^[a-z]+_/,'')); } // both hit at once
    return id||''; }
  // The clip for fighter i, who is dead: a critical strike that kills has its own, by the weapon and from which side it came. '' for any other death. Only mobs have one for a strike from in front.
  fatal(sim, i, pre) {
    const s=sim.s, f=s.f[i], v=this.F[i]; if (v.end&&v.end.since<=f.t+.02) { v.end.since=f.t; return v.end.id; }
    const g=s.f.find((g,k) => k!==i&&!g.gone&&sim.executes(g)&&g.landed&&Math.hypot(g.x-f.x,g.z-f.z)<3), by=blowOf(g?g.w:'quillblade'),
      id=f.backed?[`felled_${by}`,'felled'].find(id => EXTRA[pre+id]):g&&EXTRA[pre+'slain_'+by]?'slain_'+by:'';
    v.end={ since:f.t, id }; return id; }
  // real is the time that passed for the player, which goes on while a blow stops the fight.
  pose(sim, i, dt, extra, real=dt) {
    const s=sim.s, f=s.f[i], v=this.F[i], type=f.armed||f.state==='pickup'?ARMS[f.w].type:'bare', pre=type==='sword'?'':type+'_', clip=(id,t) => samplePose(pre+id,t),
      W=type==='sword'?{ walkPose, runPose, sprintPose }:MOVE_SETS[type];
    const mob=!!sim.opts.island&&sim.playerAt(i)<0, bends=mob&&f.mood==='alert'&&f.task===3&&f.ear<0; v.low=clamp((v.low||0)+(f.low?dt/.16:bends?dt/.4:-dt/.16),0,1); // a mob bends down to a dead ally
     const n=Math.sin(f.face), c=Math.cos(f.face), k=1-Math.exp(-dt/.06); v.vf+=((f.vx*n+f.vz*c)-v.vf)*k; v.vr+=((-f.vx*c+f.vz*n)-v.vr)*k;
    const sp=Math.hypot(v.vr,v.vf), run=W.walks?0:ease(clamp((sp-1.3)/2.2,0,1))*(1-v.low), dart=ease(clamp((sp-RUN.speed)/(SPRINT.full-RUN.speed),0,1)), guard=sim.guarding(f),
      team=s.f[1].giant?0:sim.side(i), won=!(sim.beams>=0)&&(s.phase==='end'&&s.winner===team||s.phase==='over'&&s.last===team)&&!(sim.opts.island&&sim.playerAt(i)<0),
      prey=s.f[f.mark>0?f.mark:1]||s.f[1];
    const foot=Math.floor(v.phase*2);
    v.phase=(v.phase+dt/lerp(lerp(WALK.cycle,RUN.cycle,run),SPRINT.cycle,dart)*Math.min(1,sp/.3)*lerp(1,Math.max(1,sp/1.6),v.low))%1;
    v.relax+=(((mob?!sim.ready(i):sim.dist(i)>5)&&f.state==='free'&&!f.block&&s.phase!=='count'||v.draws&&s.phase==='count'&&s.t<RULES.count-v.draws?1:0)-v.relax)*(1-Math.exp(-dt/.12));
    if (Math.floor(v.phase*2)!==foot&&sp>.6&&f.state==='free'&&f.air<0) this.onStep?.(i);
    if (f.state!=='dead') v.end=null; const t=stands(f)?f.t:f.t+extra*tempo(f); let q, id=f.state, turns={};
    if (won&&f.state==='free') { const since=s.phase==='over'?9:s.t+extra-.5; if (since>0) { q=clip('victory',Math.min(.9,since)); id='victory'; v.point=since>.4; } }
    if (!q) { v.point=false;
      if (f.state==='attack') {
        const m=ARMS[f.w].M[f.move]; q=samplePose(f.move==='critical'&&prey.giant?m.clip+'Big':m.clip,t*m.speed); if (q.go&&!m.falls) q.go=[0,0,0]; id=f.move;
        v.swing={ clip:m.clip, at:t*m.speed, type:ARMS[f.w].type, blow:blowOf(f.w), span:-1 }; }
      else if (f.state==='pickup') q=clip('pickup',t);
      else if (f.state==='hit'&&f.from==='floored') { id='floored'; q=clip('landing',floored(t/f.hitFor)); } // dropped, and getting up again
      else if (f.state==='hit') { // a reaction that fits the weapon and the way it was travelling
        if (v.id!==v.hurt?.id||t<v.hurt.t-.05||f.from!==v.hurt.from) v.hurt={ id:this.struckBy(sim,i)||f.from, from:f.from }; v.hurt.t=t; id=v.hurt.id; q=clip(id,id===f.from?t:t*EXTRA[id].total/f.hitFor); }
      else if (f.state==='recoil'&&!guard) {
        q=clip(f.from==='parryL'?'recoilR':'recoilL',t*REACT.recoilR.total/f.lockFor); const w=v.swing;
        if (w&&type===w.type) {
          const pose=u => samplePose(w.clip,u); if (w.span<0) w.span=bounceSpan(w.blow,EXTRA[w.clip]?.left?u => { const p=pose(u); return { ...p, g:p.l, d:p.ld }; }:pose,w.at);
          q=bounceBack(w.blow,pose,w.at,w.span,t,q); } } // as long as the lock, which depends on the winner's weapon
      else if (f.state==='stagger'&&f.backed) { q=clip('seized',Math.min(.85,t)); id='seized'; }
      else if (f.state==='stagger') q=clip('stagger',t);
      else if (f.state==='held'&&this.holder(s,f).w==='hatamoto') {
        const g=this.holder(s,f), u=g.t+extra, down=u>=TOSS.slam; id=down?'tossed':'held'; q=down?clip('tossed',u-TOSS.slam):thrownPose(W.walkPose(0,0,0,0),u,g.caught); }
      else if (f.state==='held') { const g=this.holder(s,f), G=kitOf(g)?.grip; q=g.w==='daisho'?this.flung(clip,g.t+extra,g.from):G?G.looks(clip('stagger',.48),g.t+extra,this.time):this.dangle(clip('stagger',.48),g); }
      else if (f.state==='rise') { q=clip('landing',t); const k=ease(clamp((t-LANDING.total)/LANDING.easy+1,0,1)); if (k>0) q=mix(q,W.walkPose(v.phase,0,0,1,this.time+i*2.3),k); v.relax=1; } // after the landing
      else if (f.state==='push') q=pushPose(f.heave+extra,v.phase,W.walkPose(v.phase,0,Math.min(sp,1.6),1),this.land); // against the castle's doors
      else if (f.state==='crown') q=playerPose(s.crown+extra,ARMS[f.w].type,u => W.walkPose(u,0,1.3,1),mix,sim.how); // takes the throne
      else if (f.state==='reign') { q=playerPose(THRONE.total,ARMS[f.w].type,null,mix,0); q={ ...q, p:[q.p[0],q.p[1]+.004*Math.sin(this.time*1.8),q.p[2]] }; } // and sits there
      else if (f.state==='roar') q=roarPose(t); // before the fight for it
      else if (f.state==='descend') q=downPose(t,ARMS[f.w].type,u => W.walkPose(u,0,1.3,1),mix); // the first player comes to it
      else if (f.state==='loot') q=lootPose(t,u => W.walkPose(u,0,1.3,1),mix); // and after it
      else if (f.state==='haul') q=haulPose(t,u => W.walkPose(u,0,1.3,1),mix,sim.felled.length);
      else if (f.state==='dragged') q=draggedPose(f.t<0||f.t>=REAP.haul?-1:t,sim.upturned(i),sim.felled.indexOf(i),DROPS[sim.felled.length-1]?.[sim.felled.indexOf(i)]);
      else if (f.state==='kneel') q=kneelPose(t);
      else if (f.state==='shot') { q=clip('jump',.3); q.go=[0,0,0]; } // on the way out of the cannon
      else if (f.state==='dead'&&!f.prone&&(id=this.fatal(sim,i,pre))) { q=clip(id,Math.min(EXTRA[pre+id].total,t)); }
      else if (f.state==='dead') { id='dead'; q=clip(f.prone?'slump':'defeat',Math.min(1.1,t)); const b=FINISH.defeat.bones[v.team.toLowerCase()]; for (const x in b) turns[x.slice(0,-3)]=linear(b[x],t); }
      else if (MOBILE[f.state]&&!(guard&&f.t>=MOBILE[f.state].block)) { q=clip(f.state==='jump'?'jump':f.state+WAYS[f.way],t); q.go=[0,0,0]; } // the fighter itself is moved by the rules, not the clip
      else if (f.armed&&f.clip.startsWith('parry')&&f.clipT<RULES.parryMove) { q=clip(f.clip,f.clipT+extra); id=f.clip; }
      else if (f.clip.startsWith('jolt')&&f.clipT<RULES.jolt&&guard) { q=clip(f.clip,f.clipT+extra); id=f.clip; }
      else if (guard&&sp<.05) { q=clip('block',.08); id='guard'; }
      else { const cap=Math.min(1,1.6/(sp||1)); q=W.walkPose(v.phase,v.vr*cap,v.vf*cap,v.relax,this.time+i*2.3);
        if (run>0) { const r=RUN.speed/sp, fast=W.runPose(v.phase,v.vr*Math.min(1,r),v.vf*Math.min(1,r)); q=mix({ ...fast, ...q },{ ...q, ...fast },run); }
        if (dart>0) { const r=Math.min(1,SPRINT.speed/sp); q=mix(q,W.sprintPose(v.phase,v.vr*r,v.vf*r),dart); }
        if (guard) { const h=clip('block',.08); q={ ...h, p:[h.p[0],h.p[1]+q.p[1]*.3,h.p[2]], fr:q.fr, fl:q.fl }; id='guard'; } }
    }
    if (v.low>0&&f.state==='free') q=crouching(q,ease(v.low)); // so is this
    if (f.sip>=0) q=sipping(q,f.sip+extra); // only on Scout Island
    if (f.trig>=0&&f.state==='free') q=levelling(q,f.trig+extra);
    const r=q.root||0; if (r) q={ ...q, fr:[q.fr[0],q.fr[1],q.fr[2]-r], fl:[q.fl[0],q.fl[1],q.fl[2]-r] }; q.root=0;
    v.down=f.state==='rise'?clamp(-q.p[1]/.5,0,1):0; if (id==='rise'&&v.id==='shot') v.from=v.now=null; // nobody stands up on the way from the flight to the floor
    const kit=f.armed?f.w:'bare', swap=v.kit!==kit&&f.state!=='attack'&&f.state!=='pickup';
    if (v.id!==id||swap) {
      const was=v.id; v.from=v.now; v.speed=v.now&&v.before&&!v.now.go?speedOf(v.now,v.before,v.took):{}; v.id=id; v.blend=0;
      v.fade=id==='rise'?.45:swap?.12:SUDDEN.includes(id)||/^(hurt|struck|back|felled|slain)_/.test(id)?.03:SPECIALS.includes(id)?SPECIAL.blend:SPECIALS.includes(was)&&f.state!=='attack'&&f.state!=='hit'&&f.state!=='dead'?SPECIAL.leave:.07; }
    v.kit=kit; v.blend+=SUDDEN.includes(id)||/^(hurt|struck|back|felled|slain)_/.test(id)?real:dt; const tumbled=v.from?.go&&!q.go;
    if (tumbled) q={ ...q, go:[0,0,0], rise:0, turn:Math.round(v.from.turn/360)*360, flip:Math.round(v.from.flip/360)*360 }; // get up out of a dash or roll
    // Held, the throw is drawn back further, and trembles once it is as far as it goes.
    if (q&&f.state==='attack'&&f.move==='throw'&&f.armed&&f.draw>0) {
      const k=ease(f.draw)*clamp((THROW.release-f.t)/(THROW.release-THROW.draw.at),0,1), shake=f.draw>=1?Math.sin(this.time*46)*.006:0;
      q={ ...q, g:[q.g[0]+.04*k+shake,q.g[1]-.06*k,q.g[2]-.20*k], c:[q.c[0]-7*k,q.c[1]*(1+.18*k),q.c[2]], p:[q.p[0],q.p[1]-.05*k,q.p[2]-.05*k] }; }
    const thrown=id==='recoil'&&v.swing&&type===v.swing.type; // the weapon goes back at once from where it was stopped, and only the hips and feet fade
    const end=q;
    if (thrown&&v.from&&v.blend<v.fade) {
      const k=ease(v.blend/v.fade), on=c => q[c].map((x,j) => lerp(v.from[c][j],x,k)), p=on('p'), by=c => q[c]&&q[c].map((x,j) => x+p[j]-q.p[j]);
      q={ ...q, g:by('g'), l:by('l'), p, fr:on('fr'), fl:on('fl') }; }
    else if (v.from&&v.blend<v.fade&&!(tumbled&&Math.abs(v.from.flip-q.flip)>60)) {
      const k=ease(v.blend/v.fade), hips=v.from.hy; q=mix(carryOn(v.from,v.speed,v.blend),q,k); if (hips&&q.hy===undefined) q.hy=lerp(hips,0,k); }
    // A weapon that hangs far behind the back comes round the side, and takes a little longer than the body.
    if (v.from&&f.armed&&type==='axe'&&v.blend<.14&&v.from.g&&!q.go&&v.from.d[2]<-.3&&end.d[2]>v.from.d[2]+.6) {
      const k=ease(v.blend/.14), side=v.from.g[0]<0?-1:1;
      q={ ...q, d:roundTo(v.from.d,end.d,side,k), e:end.e.map((x,j) => lerp(v.from.e[j],x,k)), g:end.g.map((x,j) => lerp(v.from.g[j],x,k)) }; }
    if (dt>0) { v.before=v.now; v.took=dt; } v.now=q;
    const over=s.phase==='end'||s.phase==='over';
    v.face=f.state==='crown'?playerFace(s.crown,sim.how):f.state==='reign'?'smirk':f.state==='descend'?(f.t<1.3?'smirk':'focus'):f.state==='loot'?(f.t<2.4?'focus':'smirk'):f.state==='haul'?(f.t<2?'grit':'smirk'):f.state==='dragged'?'out':f.state==='roar'?roarFace(f.t):f.state==='kneel'?'strain':id==='victory'?'smirk':{ attack:f.move==='jumpAttack'&&f.flash<.3?'ouch':CHARGES.includes(f.move)||f.move==='throw'?'grit':'shout',
      hit:'ouch', recoil:'strain', stagger:f.flash<.3||f.backed?'ouch':'dizzy',
      held:f.state!=='held'?'':this.holder(s,f)?.w==='daisho'?(f.flash<.5?'ouch':this.holder(s,f).t>CAST.slam?'dizzy':'strain'):this.holder(s,f)?.t>(gripOf(this.holder(s,f))?.at?.[0]??(kitOf(this.holder(s,f))?.grip?.hurts-.1||HOLD.scream[0]))?'ouch':'strain',
      dead:'out', dash:'focus', roll:'shout', jump:'focus', shot:'shout', rise:f.t<.5?'ouch':f.t<1.2?'out':f.t<2.9?'dizzy':'focus' }[f.state]||(f.clip.startsWith('parry')&&f.clipT<.5?'smirk':guard?'strain':over?'happy':f.ill>0?'sad':v.moods?.tired&&v.relax>.5&&f.state==='free'?'tired':'focus');
    v.nod=i*1.3;
    return { q, turns };
  }
  // Turns a whole figure about its middle, for someone who is thrown.
  tips(v, o, floor=0) {
    v.flung=!!o; const r=v.root; r.rotation.order='YXZ'; r.rotation.x=0; if (!o) return; const R=Math.PI/180, a=v.yaw+o.aside*R, x=o.tip*R; r.rotation.set(x,a,0,'YXZ');
    r.position.y=floor+o.high-.9*Math.cos(x); r.position.x-=.9*Math.sin(x)*Math.sin(a); r.position.z-=.9*Math.sin(x)*Math.cos(a); }
  holder(s, f) { return s.f[this.land?f.hitBy:this.gi]; } // whose hands fighter f is in
  // In the Scoutmaster's hands: arms pressed to the sides, legs hanging and kicking, and blown back by his scream.
  // In the witch's: drawn up against her with the head bent aside, or on the back under her with arms and legs flailing. Every bite and scratch goes through the whole body.
  dangle(q, g) {
    const H=gripOf(g);
    if (H) {
      const soft=x => ease(clamp(x,0,1)), t=g.t, T=this.time, jerk=H.at.reduce((a,x) => a+(t>x?Math.exp(-(t-x)/.09)*Math.sin((t-x)*44):0),0), w=Math.sin(T*15),
        u=Math.sin(T*15+2.2), k=soft(t/H.near), faint=soft((t-H.at[0])/1.1), loose=1-.65*faint;
      if (H.pose==='bitten') return { ...q, lw:0, g:[.34,.80+.06*w*loose,.10], d:[.20,-.95,-.24], e:[0,-.24,.97], l:[-.26,1.14,.30*loose+.05], p:[0,-.02,0],
        c:[lerp(4,-14,k)-6*jerk,9*jerk,lerp(0,-9,k)], hy:0, fr:[.10,-.10+.08*Math.max(0,w)*loose,-.06+.16*w*loose], fl:[-.10,-.10+.08*Math.max(0,u)*loose,-.02+.16*u*loose] };
      const down=soft(t/.13), at=(a,b) => a.map((v,j) => lerp(v,b[j],down));
        return { ...q, lw:0, g:at([.36,.74,0],[.52+.06*w,.16,-.62]), d:[.90,.05,-.42], e:[0,1,.1], l:at([-.34,.72,0],[-.22+.05*u,.62+.10*w,-.50]), p:at([0,-.1,0],[0,-.74,-.10]),
          c:[lerp(0,-72,down)-7*jerk,10*jerk,6*w*down], fr:at(q.fr,[.17,.10+.16*Math.max(0,w),.52]), fl:at(q.fl,[-.17,.10+.16*Math.max(0,u),.50]) }; }
    const soft=x => ease(clamp(x,0,1)), lerp3=(a,b,k) => a.map((x,j) => lerp(x,b[j],k)), t=g.t, up=soft((t-HOLD.up[0])/.4),
      blown=soft((t-HOLD.scream[0])/.12)*(1-soft((t-HOLD.scream[1])/.15)), T=this.time, kick=(1-.6*blown)*up, w=Math.sin(T*13), u=Math.sin(T*13+2.4), far=-.16*blown;
    return { ...q, lw:0, g:[.36,.74,-.04], d:[.20,-.95,-.24], e:[0,-.24,.97], l:[-.34,.72,-.02], p:[.012*Math.sin(T*47)*blown,-.03,-.02],
      c:[lerp(6,-20,blown),7*Math.sin(T*9)*kick,5*Math.sin(T*6.5)*kick+3*Math.sin(T*51)*blown],
      fr:lerp3(q.fr,[.10,-.05+.09*Math.max(0,w)*kick,.02+.20*w*kick-far],up), fl:lerp3(q.fl,[-.10,-.05+.09*Math.max(0,u)*kick,.02+.20*u*kick-far],up) }; }
  // Thrown by the Shogun: limp over his head, flat on the floor under his foot, tumbling after the kick, and down on their feet again.
  flung(clip, t, from) {
    const soft=(a,b) => ease(clamp((t-a)/(b-a),0,1)), lerp3=(a,b,k) => a.map((x,j) => lerp(x,b[j],k)), q=clip('stagger',.48), up=soft(0,.25),
      flat=soft(CAST.up,CAST.slam)*(1-soft(CAST.kick,CAST.kick+.12)), ball=soft(CAST.kick,CAST.kick+.15), hurt=Math.exp(-(((t-CAST.stomp)/.10)**2)), T=this.time,
      w=Math.sin(T*15)*(1-flat);
    const a={ ...q, lw:0, g:[.42+.06*w,.92-.10*flat,.16-.10*flat], d:[.62,-.10,.6-.55*flat], e:[0,-.24,.97], l:[-.44-.06*w,.92-.10*flat,.12-.10*flat], p:[0,-.02,0],
      c:[lerp(10,-4,flat)+26*hurt+34*ball,0,6*w], fr:[.12,-.02+.16*hurt+.22*ball,.10+.12*w+.16*hurt+.10*ball], fl:[-.13,-.02+.12*hurt+.26*ball,-.02-.12*w+.12*hurt+.16*ball] };
    for (const k of ['g','l','fr','fl']) a[k]=lerp3(q[k],a[k],up); if (t<CAST.lands) return a;
    const b=clip('jump',JUMP.land+Math.min(1,(t-CAST.lands)/(CAST.free-CAST.lands))*(JUMP.total-JUMP.land)); b.go=undefined; return mix(a,b,soft(CAST.lands-.01,CAST.lands+.10)); }
  // ---------- one frame ----------
  // alpha is how far we are between the previous state and this one. me is the fighter the camera follows, or -1 for the title.
  draw(sim, prev, alpha, me, dt, frozen) {
    const s=sim.s, held=i => frozen||sim.still(i), late=i => held(i)?0:(alpha-1)/60;
    this.time+=dt; const isle=!!sim.opts.island; this.setMap(s.map,isle&&sim); this.gi=isle?sim.giant:1; this.storey=isle&&sim.p.up||0;
    const you=isle?sim.kinged>=0?sim.kinged:sim.me:0, seen=isle?i => i===you||Math.hypot(s.f[i].x-s.f[you].x,s.f[i].z-s.f[you].z)<(s.f[i].giant&&s.f[i].most>=300?400:s.f[i].shot>=0?160:s.f[i].giant?100:75):() => true;
    const cheer=this.mood.tick(dt); if (!this.calm.matches) { crowd.uTime.value+=dt; crowd.uCheer.value+=(cheer-crowd.uCheer.value)*(1-Math.exp(-dt*9)); }
    const fit=1-Math.exp(-dt/.08);
    const worn={};
    s.f.forEach((_,i) => { const look=sim.look(i), n=worn[look]=(worn[look]??-1)+1, v=this.wear(look,n); if (this.F[i]===v) return; this.F[i]=v; this.glow[i].material.color.set(LOOKS[look].glow); });
    this.F.length=s.f.length; for (const v of this.worn) if (v&&!this.F.includes(v)) v.root.visible=v.loose.visible=false;
    const at=s.f.map((f,i) => {
      const p=prev?.f[i]||f, far=Math.hypot(p.x-f.x,p.z-f.z)>1, v=this.F[i]; v.err.multiplyScalar(1-fit);
      return { x:(far?f.x:lerp(p.x,f.x,alpha))+v.err.x, z:(far?f.z:lerp(p.z,f.z,alpha))+v.err.z, y:0 }; });
    if (isle) { this.rise(sim,prev,alpha,at,dt); for (const i of sim.mobs) { const t=sim.startled(i), H=sim.hop; if (t>=0&&t<H.lasts) { const u=clamp((t+late(i))/H.lasts,0,1); at[i].y+=H.high*4*u*(1-u); } } }
    // The campfires erupt when the boss does, and die down over a second when the fight ends. A new fight starts with small ones.
    const [up,since]=erupted(s.f[this.gi],late(this.gi)), E=crowd.uErupt;
    if (up) { E.value=1; crowd.uSince.value=this.calm.matches?99:since; } else { E.value=s.phase==='count'||!s.f[this.gi].giant||this.snap?0:Math.max(0,E.value-dt); crowd.uSince.value=99; }
    // Every giant has a body of his own, by his weapon and how many with the same one come before him.
    this.giants??={}; this.giantOf=[]; const count={}, used=new Set();
    s.f.forEach((f,i) => {
      if (!f.giant) return; const n=count[f.w]=(count[f.w]??-1)+1, id=n?f.w+n:f.w, there=seen(i); if (!there&&!this.giants[id]) return;
      const g=this.giants[id]??=(g => { this.S.add(g.root); return g; })(new Giant(this,f.w)); if (!there) return; used.add(id); g.onStep=loud => this.onGiantStep?.(i,loud);
      g.root.visible=true; this.giantOf[i]=g; });
    for (const id in this.giants) if (!used.has(id)) this.giants[id].hide(); this.giant=this.giantOf[this.gi]||null;
    for (let i=0;i<MOST;i++) if (s.f[i]?.giant) this.F[i].root.visible=false; else if (!(this.F[i]&&(this.F[i].root.visible=!s.f[i].gone&&seen(i)))) this.unseen(i);
    if (this.rings) for (const r of this.rings.slice(s.f.length).flat()) r.visible=false;
    s.f.forEach((f,i) => {
      if (f.gone||!seen(i)) return; const extra=late(i); if (f.giant) return this.big(sim,f,i,at[i],held(i)?0:dt,extra);
      const v=this.F[i], { q, turns }=this.pose(sim,i,held(i)?0:dt,extra,dt), B=solve(q,turns);
      const deep=f.state==='hit'&&STRUCK.includes(f.from), jolt=sim.still(i)&&f.flash<(deep?.25:.12)?Math.sin(this.time*190)*(deep?.02*(1-f.flash/.25):.014):0;
        const flung=f.state==='held'&&this.holder(s,f).w==='daisho'?(g => thrown(g.t+extra,g.from))(this.holder(s,f)):null;
        if (flung) v.lift=0; else if (f.state==='held') {
          const g=this.holder(s,f);
          v.lift=g.w==='hatamoto'?tossed(g.t+extra,g.caught).lift:(kitOf(g)?.grip?.carried?kitOf(g).grip.carried(g.t+extra,g.from):liftOf(g,g.t+extra))[1]; } else v.lift=Math.max(0,(v.lift||0)-(this.snap?9:3.2*dt));
        const up=v.lift+(isle&&v.floats!=null?v.floats:f.air>=0?height(f,Math.max(0,f.air+extra)):0); v.root.position.set(at[i].x+jolt,up+at[i].y,at[i].z);
        v.yaw=this.snap||v.yaw==null?f.face:v.yaw+Math.atan2(Math.sin(f.face-v.yaw),Math.cos(f.face-v.yaw))*(1-Math.exp(-dt*32)); v.root.rotation.y=v.yaw;
        if (flung||v.flung) this.tips(v,flung,at[i].y);
        if (isle&&!flung&&sim.playerAt(i)>=0) { const w=this.soar[i]; v.root.rotation.order='YXZ'; v.root.rotation.x=w?w[0]:0; v.root.rotation.z=w?w[1]:0; if (w?.[2]) v.root.visible=false; }
      for (const b in v.bones) v.bones[b].matrix.copy(B[b]); v.hand.matrix.copy(f.state==='haul'&&sim.felled.length>1?stowed(B,f.w):B.w); if (v.left&&B.w2) v.left.matrix.copy(B.w2);
        for (const id in v.held) v.held[id].visible=f.armed&&id===f.w&&f.state!=='push'; v.finger.visible=v.point;
        if (f.sip!==undefined&&!f.giant&&(!isle||sim.playerAt(i)>=0)) this.pot(v,B,f.sip+extra); else if (v.flask) v.flask.visible=false;
        if (f.gun||v.gun) (v.gun??=new Shotgun(this)).hold(v,B,f.trig>=0&&f.state==='free'?f.trig+extra:-1,!!f.gun);
      v.root.updateMatrixWorld(true); v.head.set(0,0,131.4).applyMatrix4(v.bones.head.matrixWorld);
      v.hit.value=f.flash<.35?this.flashSize*clamp(1-(f.flash-.1)/.25,0,1):0; if (f.state==='held'&&gripOf(this.holder(s,f))?.eye) v.hit.value=clamp(1-(f.flash-.04)/.09,0,1); /* blow upon blow: red only for a blink, so that the one below stays visible */
        if (v.hit.ill) v.hit.ill.value+=((f.ill>0&&f.state!=='dead'?.50+.10*Math.sin(this.time*5):0)-v.hit.ill.value)*(1-Math.exp(-dt/.15)); v.struck=warns(f)&&(v.struck||f.flash<.35);
        v.warn.value=v.struck?0:warning(f,f.t+extra*tempo(f)); // a hit ends the warning for the rest of the attack
      const c=FACE[v.face]; if (v.parts) { this.express(v); if (v.parts.flag0) this.wave(v,f,i,dt); } else v.tex.offset.set(.25*(c%4),-.25*(c>>2));
      this.trail(sim,i,extra,dt); this.toss(s,i,extra); });
    const gift=s.f[isle?you:Math.max(0,me)];
    if (gift.boon||this.boon) (this.boon??=new Boon(this)).frame(gift.boon&&!gift.gun,gift.boonX,isle?(this.land.stand?this.land.stand({ up:0 },gift.boonX,gift.boonZ):this.land.ground(gift.boonX,gift.boonZ)):0,gift.boonZ,dt);
    for (const v of this.worn) v?.gun?.frame(sim.still(Math.max(0,this.F.indexOf(v)))?dt*.35:dt);
    if (isle) {
      sim.boxes.forEach((b,k) => {
        const C=this.world.chests[k], c=C.root.position, mine=!b.has(s.f[you]), taker=mine?you:sim.crew.find(i => b.take(s.f[i])>=0), take=taker===undefined?-1:b.take(s.f[taker]);
        C.frame(b.open<0?-1:b.open+late(you),Math.hypot(at[you].x-c.x,at[you].z-c.z)<60,mine,take<=0?take:take+late(taker),at[taker],dt,b.twice(s.f[you])); });
      this.scene(sim,at[you],dt,late(you)); this.court(sim,at[you],late(you)); this.leaves(sim,at,you); } else { if (this.portal) this.portal.root.visible=false; this.beams?.frame(-1); }
    this.marks(sim,at); (this.cones??=new Cones(this.S)).frame(sim,at,you,dt); (this.barriers??=new Barriers(this.S)).frame(sim,at[you],this.trial);
    for (const k of this.sparks) {
      if (k.t>=1) { k.g.visible=false; continue; } k.t+=dt/k.life; const u=Math.min(1,k.t), z=k.size*(1-u); k.g.visible=u<1;
      for (const m of k.g.children) { m.position.copy(m.userData.v).multiplyScalar(k.far*Math.sqrt(u)+.03); m.scale.set(z*.6,z*2.6,z*.6); } }
    if (this.dust) for (const d of this.dust) this.drift(d,dt);
    this.course(sim,me); this.star_(dt); this.camera(sim,at,me,dt);
    (this.bonked||[]).forEach((b,i) => { if (!this.F[i]||s.f[i]?.state==='dead') b.t=BONK.circles; b.frame(this.F[i]?.head||this.cam.position,this.cam,dt); });
    const c=this.R.domElement, w=c.clientWidth, h=c.clientHeight, size=w+'x'+h+'x'+this.ratio;
    if (this.size!==size&&w&&h) { this.size=size; this.R.setPixelRatio(Math.min(devicePixelRatio||1,this.ratio)); this.R.setSize(w,h,false); }
    this.time2=(this.time2||0)+dt; const moved=s.f.map((f,i) => !f.giant&&this.remember(this.F[i],f.state==='dash'));
    if (moved.some(x => x)) { if (this.blurred&&dt>.04) this.shots=Math.max(5,Math.floor(this.shots*.7)); this.blur(moved); } else this.R.render(this.S,this.cam); this.blurred=moved.some(x => x);
  }
  // The boss, in place of the second fighter. Whatever else asks where that fighter stands gets the boss's place.
  big(sim, f, i, at, dt, extra) {
    const v=this.F[i], g=this.giantOf[i]; g.idle=!!sim.opts.island&&f.state==='free'&&!sim.ready(i); g.draw(sim.opts.island?sim.judge(i):sim,f,at,dt,extra,this.flashSize);
    v.root.position.set(at.x,at.y,at.z); v.head.copy(g.head); this.unseen(i); }
  // ---------- the levels ----------
  // The healing pot in the player's left hand. It is drawn beside the body and not in the hand's own frame, so that its neck always points at the mouth.
  pot(v, B, t) {
    if (t<.06||t>ISLAND.pot.total-.04) { if (v.flask) v.flask.visible=false; return; }
    if (!v.flask) { v.flask=this.mesh(FLASK.tris,FLASK.cols,null,this.toon({ vertexColors:true },v.hit)); v.up.add(v.flask); }
    v.flask.visible=true; v.flask.position.setFromMatrixPosition(FINGER.m).applyMatrix4(B.hand_l); v.flask.rotation.x=-raised(t)*(1.8+.12*Math.sin(t*19)); }
  // How high everyone stands, and the players' flight out of the cannon or off the catapult, which can be seen throwing them. A step up or down is taken smoothly.
  rise(sim, prev, alpha, at, dt) {
    const s=sim.s, { ground, stand, flight, ride, SHOT }=this.land;
    this.soar={};
    at.forEach((a,i) => { const v=this.F[i], y=stand?stand(s.f[i],a.x,a.z):ground(a.x,a.z); v.stand=this.snap||v.stand==null||Math.abs(v.stand-y)>2?y:v.stand+(y-v.stand)*(1-Math.exp(-dt*20)); a.y=v.stand;
      // In a jump the feet follow the rules exactly, and the camera only goes along where they fall below the ground they left. floats: how far the feet are over a.y.
      const f=s.f[i]; v.floats=null;
        if (f.aloft&&f.air>=0) { const up=soar(f,Math.max(0,f.air+(sim.still(i)?0:(alpha-1)/60))), y=f.base+up; a.y=f.hop>=0?y:Math.max(this.land.DEEP,Math.min(f.base,y)); v.floats=y-a.y; v.stand=y; } });
    if (s.crown>=0) for (const i of sim.crew) {
      const f=s.f[i];
      if (f.state==='crown') at[i].y+=playerStands(s.crown,[...front(f.hx,f.hz),f.hy],ARMS[f.w].type,sim.how).up; else if (f.state==='reign') at[i].y+=THRONE.plate; else if (f.state==='descend') at[i].y+=stepsDown(f.t).up; }
    for (const i of sim.crew) {
      const f=s.f[i], w=prev?.f[i]?.shot; if (f.shot<0) continue; const t=lerp(w>=0?w:f.shot,f.shot,alpha), u=t-SHOT.load, a=at[i];
      if (u<0&&ride) { [a.x,a.y,a.z]=ride(t,[f.bx,ground(f.bx,f.bz),f.bz]); this.soar[i]=[0,0,false]; }
    else if (u<0) { const k=ease(clamp(t/.55,0,1)); a.y=lerp(ground(f.bx,f.bz),SHOT.mouth[1]-.6,k)+Math.sin(k*Math.PI)*2.2; this.soar[i]=[0,0,t>.6]; }
    else {
      const [x,y,z,vx,vy]=flight(u); a.x=x; a.z=z+ISLAND.rows[sim.playerAt(i)]*Math.min(1,u/SHOT.fly); a.y=y-.9; const k=ease(clamp((u-SHOT.fly)/.4+1,0,1)); a.x-=.7*k; a.y+=1.12*k;
      this.soar[i]=[lerp(Math.PI/2-Math.atan2(vy,vx)-.1,Math.PI/2,k),Math.sin(u*2)*.3*(1-k),false]; }
      this.F[i].stand=a.y; } }
  // The sun and its shadows go along with the player. sprung: the catapult's arm goes back down after the player has left it.
  scene(sim, a, dt, late) {
    if (this.fired>=0) this.fired+=dt; const L=this.sun, way=this.noonThere??=(p => new T.Vector3(-Math.cos(-p)*Math.cos(-52*Math.PI/180),Math.sin(p),-Math.cos(-p)*Math.sin(-52*Math.PI/180)))(50*Math.PI/180);
    L.target.position.set(Math.round(a.x+Math.sin(this.dir)*10),Math.round(a.y),Math.round(a.z+Math.cos(this.dir)*10)); L.position.copy(L.target.position).addScaledVector(way,75);
    L.target.updateMatrixWorld(); const s=sim.s, shot=Math.max(-1,...sim.crew.map(i => s.f[i].shot));
    if (this.land.swing) this.sprung=shot>=0?shot+late:this.sprung>=0&&this.sprung<4?this.sprung+dt:-1;
    this.world.frame(this.calm.matches?0:dt,this.cam.position,this.calm.matches?-1:this.fired,{ x:a.x, y:a.y, z:a.z, top:sim.p.top, lever:s.lever, ride:this.sprung, after:sim.freed, now:sim.shows }); }
  // In a Run: the portal to the next map, and everybody who is taken there. Whoever wears the crown takes it along.
  leaves(sim, at, you) {
    const P=this.land.PORTAL, t=sim.beams, open=sim.s.portal;
    if (P&&(open>=0||this.portal)) {
      const [x,z]=this.land.at(...P.at);
      (this.portal??=new Portal(this)).frame(open,x,this.land.ground(x,z),z,P.looks*Math.PI/180,Math.hypot(at[you].x-x,at[you].z-z)<90,this.time); } else if (this.portal) this.portal.root.visible=false;
    if (!(t>=0)&&!this.beams) return; const who=t>=0?sim.crew.filter(i => this.F[i]&&!sim.s.f[i].gone):[];
    (this.beams??=new Beams(this)).frame(t,who.map(i => this.F[i]),who.map(i => at[i].y),this.time);
    if (this.king&&who.some(i => i===sim.s.reign&&!this.F[i].root.visible)) this.king.crown.visible=false; }
  // The king on his throne in the castle on Kingsbell Road.
  court(sim, a, late) {
    const s=sim.s; if (!(s.crown>=-1)) return this.king?.hide();
    const t=s.crown<0?-1:Math.min(THRONE.total,s.crown+(s.act===0||s.act===3?late:0)), near=Math.hypot(a.x-place(0)[0],a.z-place(0)[1])<60,
      who=x => { const i=sim.crew.find(i => s.f[i].state===x); return i===undefined?null:this.F[i]; }, king=this.king??=new King(this);
    king.frame(s.act?THRONE.total:t,sim.dais,near,this.time); const [what,u]=sim.reaping, has=i => i<0||s.f[i].gone?'seat':this.F[i]; // who has the crown now
    if (what==='loot') king.crowned(u+late,near,2,has(s.reign),sim.dais,this.F[s.heir]); else if (what==='sits'&&s.prize===1) king.crowned(t,near,1,'seat',sim.dais,this.F[s.heir]); else if (s.act) king.crowned(-1,near,0,has(what&&s.prize>1?s.heir:s.reign),sim.dais); else king.crowned(t,near,0,null,sim.dais,who('crown')); }
  // The camera while somebody takes his throne, for everyone.
  scenes(sim, dt) {
    const s=sim.s, across=([f,z,up]) => [...place(f,z),up], film=(S, y) => this.films({ at:across(S.at), look:across(S.look), knees:S.knees, high:S.high },y,dt), [what,u]=sim.reaping, [i,t,n]=s.act===5?sim.roaring:[-1,0,0];
    if (i>=0&&i===s.reign) return film(downAt(t+ROAR.down),sim.dais); if (i>=0) { const f=s.f[i]; return this.films(roarAt(t,f.x,f.z,f.face,n),this.F[i].stand,dt); }
    if (what==='loot') { const q=s.f[s.reign], [f,z]=front(q.x,q.z); return film(lootShot(u,f,z,z>0?-1:1,sim.upturned(s.reign)),this.F[s.reign].stand); }
    if (what==='haul') return film(haulShot(u),this.F[sim.felled[0]].stand);
    film(sim.closing>=0?finaleAt(sim.closing):shotAt(Math.min(THRONE.total,s.crown),sim.how),sim.dais); }
  // at, look: [x, z, up], up over y.
  films({ at:[x,z,up], look:[u,w,to], knees, high }, y, dt) { // knees, high: see haulShot in throne.js
    const cam=this.cam, tall=cam.aspect<1;
    this.shake*=Math.exp(-dt*11); cam.position.set(x,y+up,z); cam.fov=tall?Math.min(82,2*Math.atan(Math.tan(23*Math.PI/180)/cam.aspect)*180/Math.PI):42;
    if (high) { const far=Math.hypot(x-u,z-w), half=high/2/(1-2*CINE)*(tall?1.1/cam.aspect:1); up=to=knees+half*(1-2*CINE); cam.position.y=y+up; cam.fov=2*Math.atan(half/far)*180/Math.PI; }
    cam.lookAt(u,y+to,w); cam.rotation.x+=Math.sin(this.time*71)*this.shake*.012; cam.updateProjectionMatrix(); this.snap=true; }
  unseen(i) { if (this.F[i]) this.F[i].loose.visible=false; this.glow[i].visible=this.trails[i].visible=this.glint[i].visible=false; } // what is drawn apart from the body
  // ---------- blur on a dashing fighter ----------
  // Keeps the last few poses as they were really drawn. True while the fighter is dashing, or did so a moment ago, and moved.
  remember(v, dashing) {
    const now=this.time2, past=v.past??=[], at=v.root.position, last=past.at(-1), all=[...Object.values(v.bones),v.hand];
    if (dashing) v.dashed=now; if (last&&(this.snap||Math.hypot(last.x-at.x,last.z-at.z)>1)) past.length=0;
    if (!past.length||past.at(-1).t<now) past.push({ t:now, x:at.x, y:at.y, z:at.z, face:v.root.rotation.y, m:all.map(g => g.matrix.elements.slice()) });
    while (past.length>2&&past[1].t<now-DASH.blur) past.shift();
    return now-(v.dashed??-9)<DASH.blur&&Math.hypot(past[0].x-at.x,past[0].z-at.z)>.03;
  }
  recall(v, ago) {
    const past=v.past, t=Math.max(past[0].t,this.time2-ago); let i=past.length-1; while (i>0&&past[i-1].t>=t) i--; const b=past[i], a=past[Math.max(0,i-1)], k=b.t>a.t?(t-a.t)/(b.t-a.t):1;
    v.root.position.set(lerp(a.x,b.x,k),lerp(a.y,b.y,k),lerp(a.z,b.z,k)); v.root.rotation.y=b.face;
    [...Object.values(v.bones),v.hand].forEach((g,j) => { const e=g.matrix.elements; for (let n=0;n<16;n++) e[n]=lerp(a.m[j][n],b.m[j][n],k); g.matrixWorldNeedsUpdate=true; });
  }
  // Averages pictures of the fighter over the last DASH.blur seconds, 40% of it the present moment. Nothing else moves between them, so it stays sharp.
  blur(moved) {
    const R=this.R, N=this.shots, NOW=.4, w=R.domElement.width, h=R.domElement.height;
    if (!this.film) {
      const quad=new T.BufferGeometry(); quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
      const m=new T.ShaderMaterial({ uniforms:{ map:{ value:null }, k:{ value:1 } }, transparent:true, depthTest:false, depthWrite:false,
        vertexShader:'varying vec2 v; void main() { v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader:'uniform sampler2D map; uniform float k; varying vec2 v; void main() { gl_FragColor=vec4(texture2D(map,v).rgb,k); }' });
      const S=new T.Scene(), q=new T.Mesh(quad,m); q.frustumCulled=false; S.add(q); this.film={ S, u:m.uniforms }; }
    const F=this.film; if (F.w!==w||F.h!==h) { F.shot?.dispose(); F.sum?.dispose(); F.w=w; F.h=h; F.shot=new T.FramebufferTexture(w,h); F.sum=new T.WebGLRenderTarget(w,h,{ depthBuffer:false }); }
    let total=0; for (let i=0;i<N;i++) { if (i) this.F.forEach((v,j) => { if (moved[j]) this.recall(v,i/(N-1)*DASH.blur); });
      R.render(this.S,this.cam); R.copyFramebufferToTexture(F.shot); R.shadowMap.autoUpdate=false; const part=i?(1-NOW)/(N-1):NOW; total+=part;
      F.u.map.value=F.shot; F.u.k.value=part/total; R.autoClear=false; R.setRenderTarget(F.sum); R.render(F.S,this.cam); R.setRenderTarget(null); R.autoClear=true; }
    F.u.map.value=F.sum.texture; F.u.k.value=1; R.render(F.S,this.cam); R.shadowMap.autoUpdate=true; this.F.forEach((v,j) => { if (moved[j]) this.recall(v,0); });
  }
  edge(id, q, hand='w') {
    const [y0,y1,x]=this.data.weapons.weapons[id].hit, B=solve(q)[hand];
    return [[x,y0],[x,y1]].map(([a,b]) => new T.Vector3(a,b,0).applyMatrix4(B).multiplyScalar(.01)).map(p => new T.Vector3(p.x,p.z,-p.y)); }
  trail(sim, i, extra, dt=0) {
    const f=sim.s.f[i], v=this.F[i], tr=this.trails[i], gl=this.glint[i], a=ARMS[f.w], m=f.state==='attack'&&a.M[f.move], t=f.t+extra*tempo(f);
    const g=m&&m.glint&&t>m.glint&&t<m.glint+WARN.glint.time; gl.visible=!!g;
    if (g) { const k=Math.sin((t-m.glint)/WARN.glint.time*Math.PI); gl.position.set(0,this.data.weapons.weapons[f.w].tip,0).applyMatrix4(v.hand.matrixWorld); gl.scale.set(k*.6,k*2.2,k*.6); }
    const deep=!!m&&f.move==='critical', lead=deep?CRITICAL.streak.from[f.w]:.06;
    tr.visible=!!m&&!PLAIN.includes(f.move)&&!f.stopped&&t>m.hit-lead&&t<m.end+.05; if (!tr.visible) { v.halt=-1; return; }
    const p=tr.geometry.attributes.position.array, N=8, t1=Math.min(t,m.end), from=Math.max(m.hit-lead,t1-(deep?.11:m.turns?.10:.075)); let t0=from, n=0, last=null;
    // The blade stops in a critical strike's long pause: the streak runs out behind it, and afterwards shows only the rest of the way.
    if (deep&&sim.still(i)) { if (!(v.halt>=0)) { v.halt=t; v.halted=0; } v.halted+=dt; t0=lerp(from,t1,Math.min(1,v.halted/CRITICAL.streak.fade)); } else if (deep&&v.halt>=0) t0=Math.max(from,v.halt);
    if (deep&&t1-t0<.002) { tr.visible=false; return; }

    const clip=EXTRA[m.clip], hands=clip?.both?['w','w2']:clip?.left?['w2']:['w']; tr.geometry.setDrawRange(0,hands.length*N*6); // the hands whose weapons strike
    const root=x => samplePose(deep&&(sim.s.f[f.mark>0?f.mark:1]||sim.s.f[1]).giant?m.clip+'Big':m.clip,x*m.speed), now=root(t), z0=now.root||0;
    for (const hand of hands) {
      last=null;
      for (let j=0;j<=N;j++) {
        const q=root(t0+(t1-t0)*j/N), z=(q.root||0)-z0; q.fr[2]-=q.root||0; q.fl[2]-=q.root||0; if (q.go) q.go=[0,q.go[1]-now.go[1],0];
        const e=this.edge(f.w,q,hand).map(x => { x.z+=z; return x.applyMatrix4(v.root.matrixWorld); });
      if (last) { const u=last[0].clone().lerp(last[1],.75*(1-(j-1)/N)), w=e[0].clone().lerp(e[1],.75*(1-j/N)); for (const x of [u,last[1],e[1],u,e[1],w]) { p[n++]=x.x; p[n++]=x.y; p[n++]=x.z; } } last=e; } }
    tr.geometry.attributes.position.needsUpdate=true;
  }
  // ---------- a weapon out of the hand ----------
  // A gold star over whoever a thrown weapon struck on the head. It is drawn over everything and stays as big on the screen however far away they are. y: how high the head is.
  headshot(x, y, z) {
    const m=this.star??=(() => {
      const g=new T.Group();
      for (const [color,w,n] of [['#4a2a00',.16,50],['#ffd02e',.08,51]]) {
        const paint=new T.MeshBasicMaterial({ color, transparent:true, depthTest:false, depthWrite:false, fog:false });
        for (let k=0;k<4;k++) {
          const a=Math.PI/4+k*Math.PI/2, ray=new T.Mesh(new T.BoxGeometry(.38+w-.08,w,.001),paint); ray.position.set(Math.cos(a)*.42,Math.sin(a)*.42,0); ray.rotation.z=a;
          ray.renderOrder=n; ray.frustumCulled=false; g.add(ray); } }
      g.userData.air=true; this.S.add(g); return g; })();
    m.position.set(x,y,z); m.userData.t=0; m.visible=true; }
  bonking(i) { const on=b => !!b&&b.t>=0&&burst(b.t)>0; return i===undefined?!!this.bonked?.some(on):on(this.bonked?.[i]); } // nothing is drawn over the burst
  // BONK! at the head of fighter i, whom a friend has brought back.
  bonk(i) { const b=(this.bonked??=[])[i]??=new Bonk(this); b.t=0; b.at=null; }
  star_(dt) {
    const m=this.star; if (!m?.visible) return; const t=m.userData.t+=dt, size=.05*(1+.9*Math.max(0,1-t/.12)); if (t>.7) { m.visible=false; return; }
    for (const ray of m.children) ray.material.opacity=clamp((.7-t)/.25,0,1); m.quaternion.copy(this.cam.quaternion);
    m.scale.setScalar(size*Math.max(1.5,m.position.distanceTo(this.cam.position))); }
  // Where a weapon is, t seconds after it left the hand of f, and how it is tilted.
  flies(f, t) {
    const g=this.grip(f.w), F=spun(f.w,t,f.flyP,f.flyK), e=ease(Math.min(1,t/THROW.join)), sn=Math.sin(f.flyA), cs=Math.cos(f.flyA), far=lerp(g.p.z,F.along,e), side=g.p.x*(1-e),
      x=f.flyX+sn*far+cs*side, z=f.flyZ+cs*far-sn*side;
    return { x, z, y:Math.max(this.floor(f.flyX,f.flyZ)+lerp(g.p.y,F.y,e),this.floor(x,z)+THROW.rest.lie), tilt:(F.turn+F.fall)*Math.PI/180+g.tilt*(1-e) }; } // its height is counted from where it was thrown, not from the ground under it: off a bridge or a ledge it flies on level
  // The streak behind a flying weapon: a thin one along its way, wider the further it was drawn back, and for one that spins also the arc of its blade. until: how long after the release it ends, since: how long ago that was.
  wake(f, i, until, since=0) {
    const tr=this.trails[i], long=.15*(1+.5*f.flyK), t0=Math.max(.02,until-long+since), N=8;
    if (until-t0<.005) return; tr.visible=true;
    const p=tr.geometry.attributes.position.array, sn=Math.sin(f.flyA), cs=Math.cos(f.flyA), r=this.data.weapons.weapons[f.w].tip/100-PIVOT[ARMS[f.w].type]; let n=0, last=null;
    const strip=q => { if (last) for (const k of [last[0],last[1],q[1],last[0],q[1],q[0]]) { p[n++]=k.x; p[n++]=k.y; p[n++]=k.z; } last=q; };
    for (let j=0;j<=N;j++) {
      const t=t0+(until-t0)*j/N, a=this.flies(f,t), b=this.flies(f,t+.01), c=new T.Vector3(a.x,a.y,a.z), w=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z).cross(this.cam.position.clone().sub(c)).setLength((.03+.03*f.flyK)*j/N+.001);
      strip([c.clone().add(w),c.sub(w)]); }
    last=null;
    if (THROW[f.w].spin) for (let j=0;j<=N;j++) {
      const t=Math.max(t0,until-.06)+(until-Math.max(t0,until-.06))*j/N, a=this.flies(f,t), at=k => new T.Vector3(a.x+sn*Math.cos(a.tilt)*k,a.y-Math.sin(a.tilt)*k,a.z+cs*Math.cos(a.tilt)*k);
      strip([at(r*lerp(.95,.45,j/N)),at(r)]); }
    tr.geometry.setDrawRange(0,n/3); tr.geometry.attributes.position.needsUpdate=true; }
  // Where it is at the moment of the throw, seen from the thrower: so that it leaves the hand without a jump. tilt 0 points it forwards, 90 straight down.
  grip(w) {
    if ((this.grips??={})[w]) return this.grips[w]; const a=ARMS[w], q=samplePose(a.M.throw.clip,THROW.release), r=q.root||0; q.fr[2]-=r; q.fl[2]-=r; q.root=0;
    const B=solve(q).w, at=y => { const p=new T.Vector3(0,y,0).applyMatrix4(B).multiplyScalar(.01); return new T.Vector3(p.x,p.z,-p.y); }, p=at(PIVOT[a.type]*100), d=at(100).sub(at(0));
    return this.grips[w]={ p, tilt:Math.atan2(-d.y,d.z) };
  }
  // A dotted line along the way the player's own throw would fly now, from the moment the weapon is drawn back. Nobody else sees it.
  course(sim, me) {
    const N=48, o=this.dots??=(() => {
      const g=new T.Group(), shape=new T.OctahedronGeometry(.05,1), paint=new T.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:.9, depthWrite:false });
      for (let n=0;n<N;n++) g.add(new T.Mesh(shape,paint)); g.visible=false; g.userData.air=true; this.S.add(g); return g; })();
    const s=sim.s, f=s.f[me], on=!!f&&f.state==='attack'&&f.move==='throw'&&f.armed&&s.phase==='fight', ring=this.ring??=this.hoop(); o.visible=ring.visible=on;
    if (!on) { this.short=false; this.drop(sim,me,ring); return; }
    const foe=s.f[sim.facing(me)], lift=f.loose||!foe?f.lift:sim.chest({ ...f, flyX:f.x, flyZ:f.z },foe), sn=Math.sin(f.face), cs=Math.cos(f.face), gap=.5, end=this.end=lands(sim,me,lift);
    let n=0, t=0; o.children[0].material.opacity=ring.material.opacity=f.loose&&this.short?.4:.9;
    for (let d=THROW.ahead+.4+(this.time*1.6%1)*gap;n<N&&d<end.along;) {
      let F=spun(f.w,t,lift,f.draw); while (F.along<d&&t<8) { t+=.004; F=spun(f.w,t,lift,f.draw); } const m=o.children[n++]; m.visible=true;
      m.position.set(end.x0+sn*F.along,end.y0+F.y,end.z0+cs*F.along); d=F.along+gap*Math.max(.35,Math.cos(lift)); }
    o.dotted=n; for (;n<N;n++) o.children[n].visible=false;
    // The ring where it ends: flat on the ground, upright on somebody or on an edge. Far away it grows a little, or it would be too thin to see.
    const flat=end.on==='ground'; ring.visible=end.on!=='air'; ring.position.set(end.x,end.y+(flat?.05:0),end.z); ring.rotation.set(flat?-Math.PI/2:0,flat?0:f.face,0,'YXZ');
    ring.scale.setScalar(Math.max(1,ring.position.distanceTo(this.cam.position)/9)); }
  // A flat ring, a quarter of a metre in radius. three.min.js here has no ready-made one. It is drawn over everything, or it would be inside a broad enemy.
  hoop() {
    const P=[], N=36, at=(k, r) => [Math.cos(k/N*2*Math.PI)*r,Math.sin(k/N*2*Math.PI)*r,0];
    for (let k=0;k<N;k++) for (const q of [at(k,.20),at(k,.25),at(k+1,.25),at(k,.20),at(k+1,.25),at(k+1,.20)]) P.push(...q); const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));
    const m=new T.Mesh(g,new T.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:.9, side:T.DoubleSide, depthTest:false, depthWrite:false })); m.frustumCulled=false;
    m.visible=false; m.userData.air=true; this.S.add(m); return m; }
  // In a jump the same ring shows where the weapon would come down if the player pressed attack now, limits and all. Without it nobody could see how far a dive goes.
  drop(sim, me, ring) {
    const s=sim.s, f=s.f[me], P=SPECIAL.press; if (!f||f.state!=='jump'||f.air<0||!f.loose||!f.armed||f.t>P[1]||s.phase!=='fight') return; const to=this.diving(sim,me); if (!to) return;
    const go=Math.min(to.far,dives(f,Math.max(f.t,P[0])))+to.tip, x=f.x+Math.sin(to.yaw)*go, z=f.z+Math.cos(to.yaw)*go; ring.visible=true; ring.material.opacity=.9;
    ring.position.set(x,sim.liesAt(f,x,z)+.05,z); ring.rotation.set(-Math.PI/2,0,0,'YXZ'); ring.scale.setScalar(1); }
  // Where a jump attack that begins now has to go for the reticle.
  diving(sim, me, later=0) { return this.seenFrom?aimLeap(sim,me,this.seenFrom,later):null; }
  // Where the player's throw has to go for the reticle, as the camera stood in the last picture. short: it is out of reach, and the line is drawn fainter.
  throwing(sim, me) { if (!this.seenFrom) return null; const to=aimThrow(sim,me,this.seenFrom); this.short=!to.reaches; return to; }
  toss(s, i, extra) {
    const f=s.f[i], v=this.F[i], o=v.loose, glow=this.glow[i], out=!f.armed&&f.flyFor>=0; o.visible=out; glow.visible=false; if (!out) return;
    for (const id in v.out) v.out[id].visible=id===f.w;
    if (f.stuck&&this.lodged(s,f,o,extra)) { glow.visible=true; glow.position.set(f.restX,.025+i*.004+this.floor(f.restX,f.restZ),f.restZ); glow.material.opacity=.6+.2*Math.sin(this.time*4); return; }
    const down=f.restAt>=0, now=s.now+extra, t=Math.max(0,f.flyFor+(down?0:extra)), type=ARMS[f.w].type, sn=Math.sin(f.flyA), cs=Math.cos(f.flyA), at=this.flies(f,t); let { tilt }=at;
    if (!down) { o.position.set(at.x,at.y,at.z); this.wake(f,i,t); }
    else { // it bounces off what it hit and tumbles down, or comes straight out of its flight, and sticks in the floor. Its tip is where the owner has to go, its handle points back to where it came from
      const S=THROW.stick, since=now-f.restAt+THROW.fall, floor=this.floor(f.restX,f.restZ), struck=f.fallY+this.floor(f.flyX,f.flyZ)-this.floor(f.fallX,f.fallZ)>.2,
        time=struck?THROW.fall:S.in, u=clamp(since/time,0,1), steep=S.tilt[type]*Math.PI/180, r=this.data.weapons.weapons[f.w].tip/100-PIVOT[type], back=r*Math.cos(steep),
        full=2*Math.PI, k=(tilt-steep)/full, end=steep+full*(struck?Math.ceil(k+.3):Math.round(k));
      const y=floor+r*Math.sin(steep)-S.deep; o.position.set(lerp(at.x,f.restX-sn*back,u),lerp(at.y,y,struck?u*u:u)+(struck?.35*Math.sin(Math.PI*u)*(1-.4*u):0),lerp(at.z,f.restZ-cs*back,u)); tilt=lerp(tilt,end,u);
      if (u<1) this.wake(f,i,t,since); else tilt+=S.shakes*Math.exp(-7*(since-time))*Math.sin(42*(since-time));
      if (now>=f.restAt) { glow.visible=true; glow.position.set(f.restX,.025+i*.004+floor,f.restZ); glow.material.opacity=.6+.2*Math.sin(this.time*4); } }
    o.rotation.set(Math.PI/2+tilt,f.flyA,0,'YXZ'); v.out[f.w].rotation.y=-Math.PI/2; // the edge leads while it spins
  }
  // The weapon that killed somebody stays in their chest or head and goes wherever the falling body goes. o: the weapon. False if that body isn't drawn, and then it lies on the floor like any other.
  // It is placed on the body as it stands upright, and the bone it is in carries it from there.
  lodged(s, f, o, extra) {
    const j=f.stuck-1, q=s.f[j], g=this.giantOf[j], v=this.F[j]; if (!q||q.state!=='dead'||q.gone||!(g?g.root.visible:v?.root.visible)) return false;
    const S=THROW.stick, since=Math.max(0,s.now+extra-f.restAt), r=this.data.weapons.weapons[f.w].tip/100-PIVOT[ARMS[f.w].type], way=f.flyA-q.face,
      fall=clamp(spun(f.w,f.flyFor,f.flyP,f.flyK).fall,-30,40)*Math.PI/180, tilt=fall+S.shakes*Math.exp(-7*since)*Math.sin(42*since),
      long=[Math.sin(way)*Math.cos(tilt),-Math.sin(tilt),Math.cos(way)*Math.cos(tilt)];
    const M=new T.Matrix4(), size=new T.Vector3(), B=g?.is.moves.BODY, k=g?g.is.moves.SCALE:1, head=g?f.stuckY>=B.neck*k:f.stuckY>=THROW.headFrom*1.9,
      thick=g?(head?.16:.20)*k:head?.13:.15,
      up=g?head?clamp(f.stuckY-B.neck*k,.10*k,.32*k):clamp(f.stuckY-B.spine*k,.05*k,.40*k):head?clamp(f.stuckY,1.40,1.62):clamp(f.stuckY,.95,1.28);
    if (g) M.copy(g.bones[head?'head':'chest'].matrixWorld).scale(size.setScalar(1/k)); else M.copy(v.bones[head?'head':'spine_03'].matrixWorld).multiply(v.up.matrix.clone().invert()); // a big one's parts are drawn round their own joints, a fighter's where they are when he stands
    const far=S.deep-thick-r; o.rotation.set(Math.PI/2+tilt,way,0,'YXZ'); o.position.set(long[0]*far,up+long[1]*far,long[2]*far); o.updateMatrix();
    M.multiply(o.matrix).decompose(o.position,o.quaternion,size); this.F[s.f.indexOf(f)].out[f.w].rotation.y=-Math.PI/2; return true; }
  // How far the free camera stands to the right of the fighter.
  get shoulder() { const c=this.R.domElement; return c.clientWidth<c.clientHeight?.75:SIGHT.side; }
  // The camera for a fighter at a that has the enemy at b behind the reticle, or null if they are too close for that.
  facing(a, b) { const d=Math.hypot(b.x-a.x,b.z-a.z), k=this.shoulder/d; return k<.9?Math.atan2(b.x-a.x,b.z-a.z)+Math.asin(k):null; }
  // The lock was let go of: turns the camera over to the enemy, so that the reticle is on them.
  release(a, b) { const to=this.facing(a,b); this.slew=0; if (to===null) return; const d=to-this.aim.yaw; this.slew=Math.atan2(Math.sin(d),Math.cos(d)); this.aim.yaw+=this.slew; }
  camera(sim, at, me, dt) {
    const s=sim.s, cam=this.cam, c=this.R.domElement, asp=c.clientWidth/(c.clientHeight||1); cam.aspect=asp; const tall=asp<1;
    if (me<0) {
      const a=this.time*.05+2.3; cam.fov=42; cam.position.set(Math.cos(a)*7.5,2.3,Math.sin(a)*7.5); cam.lookAt(tall?0:Math.sin(a)*1.9,1.15,tall?0:-Math.cos(a)*1.9);
      cam.updateProjectionMatrix(); this.snap=true; return; }
    if (sim.kinged>=0) return this.scenes(sim,dt);
    const A=this.aim, a=at[me], isle=!!sim.opts.island, b=at[!isle&&s.f[1].giant?1:sim.facing(me)], want=A.locked?Math.atan2(b.x-a.x,b.z-a.z):A.yaw-(this.slew||0)*(this.snap?0:this.hold??0), d=Math.hypot(b.x-a.x,b.z-a.z);
    let turn=want-this.dir; turn=Math.atan2(Math.sin(turn),Math.cos(turn)); this.dir+=this.snap||!A.locked?turn:turn*(1-Math.exp(-dt*10)); if (A.locked) A.yaw=this.dir;
    this.hold=this.snap?+A.locked:(this.hold??1)+((A.locked?1:0)-(this.hold??1))*(1-Math.exp(-dt*9));
    // Arena design's lock-on camera. Up close it swings further right and turns inward, so your own fighter doesn't cover the opponent.
    const big=isle?s.f[sim.facing(me)].giant&&A.locked:s.f[1].giant, frame=big&&(this.giantOf[isle?sim.facing(me):1]?.is.frame||{ long:2.1, from:1, near:.4, tilt:-2 }),
      near=(1-clamp((d-(big?frame.from:1.8))/3,0,1))*this.hold*(big?frame.near:1), set=(big?frame.tilt:-14-3*near)*Math.PI/180+(isle?.7*Math.atan2(b.y-a.y,Math.max(2,d)):0);
    if (A.locked) A.pitch+=(set-A.pitch)*(this.snap?1:1-Math.exp(-dt*10));
    const drop=isle&&s.f[me].aloft?clamp((s.f[me].base-a.y-1)/3,0,1):0, plunge=this.plunge=this.snap?0:(this.plunge||0)+(drop-(this.plunge||0))*(1-Math.exp(-dt*(drop?9:5))),
      pitch=A.pitch-.30*plunge, high=1.65+.15*near+a.y-(isle?.3*ease(this.F[me].low||0)+.45*(this.F[me].down||0):0), long=(tall?5.4:4)*(big?frame.long:1),
      arm=pitch>0?Math.min(long,(high-a.y-.3)/Math.sin(pitch)):long, side=lerp(this.shoulder,tall?2.7:2.35,near), inward=(tall?.4:.2)*near, fx=Math.sin(this.dir),
      fz=Math.cos(this.dir), h=Math.cos(pitch);
    // plunge: in a fall the camera keeps up and looks down at where the player will land.
    const k=this.snap?1:1-Math.exp(-dt*(s.f[me].shot>=0?40:14));
    {
      const x=a.x-this.look.x, z=a.z-this.look.z, off=(z*fx-x*fz)*(1-k)*(1-this.hold); const y=lerp(this.look.y,high,lerp(k,1-Math.exp(-dt*45),plunge));
      this.look.lerp(new T.Vector3(a.x,high,a.z),k); this.look.y=y; this.look.x-=off*fz; this.look.z+=off*fx; }
    const fresh=this.snap; this.snap=false; // without the lock it never lags to the side, or the middle of the screen would point past where attacks go
    const flies=s.f[me].shot>=0, who=this.bodies(s,at,me),
      eye=this.lens.place({ chest:[a.x,a.y+1.05,a.z], head:[a.x,high,a.z], knees:[a.x,a.y+.45,a.z], look:this.look.toArray(), dir:this.dir, pitch, long:arm, side, bodies:who, dt, snap:fresh });
    cam.position.set(...eye.at); let yaw=this.dir+inward*eye.side, tip=pitch+eye.tilt;
    if (flies) {
      const [x,y,z]=this.look, p=[x-fx*h*arm-fz*side,y-Math.sin(pitch)*arm,z-fz*h*arm+fx*side]; cam.position.set(...this.lens.straight([x,y,z],p,dt,fresh,2.6)); yaw=this.dir+inward;
      tip=pitch; } // out of the cannon or off the catapult, which the player is still inside of
    // While he holds you, the camera comes round to the side, so that both faces are seen.
    const caught=s.f[me].state==='held', G=this.clasp=caught?Math.min(1,(this.clasp||0)+dt/.45):Math.max(0,(this.clasp||0)-dt/.55);
    if (caught) { const h=this.holder(s,s.f[me]), over=h.w==='hatamoto', eye=gripOf(h)?.eye, o=eye&&at[s.f.indexOf(h)], from=this.claspedAt;
      // eye: a hold with a place of its own for the camera, in front of the one who holds and to one side: the side where the camera already is.
      if (eye) {
        const fx=Math.sin(h.face), fz=Math.cos(h.face), left=G>dt/.45+1e-6&&from?.eye===eye?from.left:Math.sign((cam.position.x-o.x)*fz-(cam.position.z-o.z)*fx)||1;
        this.claspedAt={ eye, left, start:from?.eye===eye&&G>dt/.45+1e-6?from.start:this.seenFrom, x:o.x+fx*eye.mid, z:o.z+fz*eye.mid, dir:h.face+left*eye.turn*Math.PI/180+Math.PI };
        const N=eye.then;
        if (N) {
          const k=ease(clamp((h.t-N.from)/N.over,0,1)), E={}; for (const n of ['turn','away','up','look','mid']) E[n]=lerp(eye[n],N[n],k);
          Object.assign(this.claspedAt,{ now:E, x:o.x+fx*E.mid, z:o.z+fz*E.mid, dir:h.face+left*E.turn*Math.PI/180+Math.PI }); } }
      else this.claspedAt={ x:(a.x+b.x)/2, z:(a.z+b.z)/2, dir:over?h.way+ease(clamp((h.t-TOSS.lies+.1)/.85,0,1))*124*Math.PI/180:Math.atan2(b.x-a.x,b.z-a.z), far:over?1:0 }; } // over his shoulder: the camera keeps its side, and comes round behind the player as they get up
    if (G>0) {
      const g=this.claspedAt, E=g.now||g.eye, k=ease(G), away=E?E.away*(tall?1.35:1):(tall?4.6:3.5)+(this.giant?.is.clasp||0)+(g.far||0), y=E?g.dir:g.dir+56*Math.PI/180,
        up=E?E.up*(tall?1.2:1):1.45, p=new T.Vector3(g.x-Math.sin(y)*away,up+a.y,g.z-Math.cos(y)*away);
      if (E&&caught&&g.start) { cam.position.fromArray(g.start); yaw=g.start[3]; tip=g.start[4]; } /* from where the camera was when she caught them */ cam.position.lerp(p,k);
      yaw+=Math.atan2(Math.sin(y-yaw),Math.cos(y-yaw))*k; tip=lerp(tip,E?Math.atan2(E.look-up,away):6*Math.PI/180,k); }
    if (G>0) cam.position.set(...this.lens.straight([this.look.x,this.look.y,this.look.z],cam.position.toArray(),dt,false));
    this.seenFrom=[...cam.position.toArray(),yaw,tip];
    // So close that the camera would be inside the player's own body: it isn't drawn then.
    { const p=cam.position, y=p.y-a.y; if (Math.hypot(p.x-a.x,p.z-a.z)<LENS.body&&y>-.2&&y<2.05) this.F[me].root.visible=false; }
    this.side=A.locked||G>0?this.shoulder:(cam.position.z-a.z)*fx-(cam.position.x-a.x)*fz; // how far to the right of the fighter the middle of the screen is
    this.shake*=Math.exp(-dt*11); if (this.rumbling) { const r=this.rumbling; r.t+=dt; this.shake=Math.max(this.shake,r.size*Math.exp(-r.t/.55)); if (r.t>1.8) this.rumbling=null; }
    let dip=0; for (const d of this.dips||[]) { d.t+=dt; dip+=d.by*(d.t/.05)*Math.exp(1-d.t/.05); }
    {
      const f=s.f[me], pull=f.state==='attack'&&f.move==='throw'&&f.armed?f.draw:0;
      this.zoom=fresh?0:(this.zoom||0)+(pull-(this.zoom||0))*(1-Math.exp(-dt*(pull?7:10))); } // drawing a throw back brings the camera in a little
    cam.fov=(tall?62:2*Math.atan(Math.tan(40*Math.PI/180)*9/16)*180/Math.PI)*(1-.14*ease(this.zoom));
    cam.rotation.set(tip-dip*Math.PI/180+Math.sin(this.time*71)*this.shake*.012,yaw+Math.PI+Math.sin(this.time*83)*this.shake*.012,0,'YXZ'); cam.updateProjectionMatrix();
  }
  // Everybody else who can be seen, as upright cylinders the camera stays out of. The big ones also stop it when they stand behind the player.
  bodies(s, at, me) {
    const out=[];
    s.f.forEach((f,i) => {
      if (i===me||f.gone||f.state==='dead'||f.state==='held') return; const g=this.giantOf[i];
      if (g?g.root.visible:this.F[i]?.root.visible) { const tall=g?Math.max(1.9,(g.head.y-at[i].y)*1.15):1.9; out.push({ x:at[i].x, y:at[i].y, z:at[i].z, r:g?clamp(tall*.25,.42,1.7):.42, tall, big:tall>3 }); } });
    if (this.king?.root.visible) { const p=this.king.root.position; out.push({ x:p.x, y:p.y, z:p.z, r:.45, tall:1.6, big:false }); } return out; }
  // where to put the opponent's bar: 62 cm above the head joint, or more over a tall helmet, in fractions of the screen
  above(i) { const g=this.giantOf[i]; if (g) return this.onScreen(g.head.clone(),.35); return this.onScreen(this.F[i].head.clone(),this.F[i].top||.62); }
  // Half a metre above fighter i's weapon while it lies on the floor, else null. side: which way to turn to see it, -1 left or 1 right.
  lost(s, i) {
    const f=s.f[i]; if (f.armed||f.restAt<0||s.now<f.restAt) return null; const p=new T.Vector3(f.restX,this.floor(f.restX,f.restZ),f.restZ), at=this.onScreen(p.clone(),.5);
    at.side=p.applyMatrix4(this.cam.matrixWorldInverse).x<0?-1:1; return at; }
  // The middle of the body as it is now, also on one knee.
  middle(i) { const v=this.F[i], g=this.giantOf[i]; return this.onScreen(g?v.root.position.clone().lerp(g.head,.44):new T.Vector3(0,0,92).applyMatrix4(v.bones.spine_03.matrixWorld),0); }
  spot(i) { const g=this.giantOf[i]; if (g) return this.onScreen(this.F[i].root.position.clone(),g.is.chest); return this.onScreen(this.F[i].root.position.clone(),1.02); } // the middle of the chest
  onScreen(p, up) { p.y+=up; const d=p.distanceTo(this.cam.position); this.cam.updateMatrixWorld(); p.project(this.cam); return { x:(p.x+1)/2, y:(1-p.y)/2, d, front:p.z<1, seen:p.z<1&&Math.abs(p.x)<1.1 }; }
}
export { FACE };
