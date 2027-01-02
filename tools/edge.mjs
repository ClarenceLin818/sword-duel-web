// Which part of the weapon is on the body when a blow lands? For every attack of every weapon and enemy, worst first. Clarence, 31 Dec 2026, about Big Chop: "make it so all hits are aimed with the edge of his axe", and then for everybody.
//   node tools/edge.mjs                 everybody       node tools/edge.mjs orcaxe troll      only these       --json  as data
// For the big enemies it also says how many square metres of floor round them an attack hits although nothing of the weapon is near (tools/floor.mjs), and what a player who stands still at each distance feels when one enemy is named.
// Real fights of every enemy against a player who stands, walks up or keeps attacking, and every attack of the players' weapons from each distance at which it lands. At the moment of the hit the weapon is where the view draws it.
// What strikes has to be in the body, not behind it: more than PAST metres beyond the middle counts as past it.
// Not measured: what is no blow with a weapon (grabs, throws, magic, shocks along the ground, and attacks with the whole body).
// An axe or a hoe has to bite with the middle of its edge. BRUSH: as close as this beside the body still looks like a hit.
// edge: it lands with the part that strikes (an axe's edge, a spear's point, the blade of a sword, the head of a club). shaft: another part of the weapon is on the body and that part is past it. air: nothing of it touches the body, by so many centimetres. close: his fist is inside the body.
import fs from 'node:fs'; import { forNode, urlOf } from './scripts.mjs';
const here=f => new URL('../'+f,import.meta.url);
const { solvePose }=await import(forNode('pose')), { Vector3 }=await import(here('vendor/three.min.js')), { samplePose, EXTRA_CLIPS }=await import(here('js/definitions/moves.js')), S=await import(here('js/rules/sim.js')), { heightOf, WEAPON_STATS, WEAPON_IDS, NO_INPUT, packInput, packBotInput, loadWeapons }=S;
const { fetchAllScripts }=await import(here('js/definitions/catalog.js')); loadWeapons(); await fetchAllScripts();
const { MOBS }=await import(here('js/engines/mobs.js')), { BOSSES }=await import(here('js/engines/bosses.js')), { Bot, BOT_PRESETS }=await import(here('js/rules/bot.js')), { kitOf }=await import(here('js/engines/boss.js'));
const { forEachWeapon }=await import(here('js/definitions/weapons.js')), shapes=forEachWeapon(weapon => ({ hit:weapon.hitLine }));
for (const [f,names] of [['scout',{ STICK_MODEL:'scout' }],['depraved',{ BROKEN_STICK:'depraved' }],['sergeant',{ TWO_STICKS_MODEL:'sergeant' }],['knight',{ SWORD_AND_SHIELD:'knight' }],['hatamoto',{ HATAMOTO_SWORD:'hatamoto' }],['samurai',{ KATANA_MODEL:'samurai' }],['peasant',{ HOE_MODEL:'peasant' }]]) { const M=await import(urlOf(f+'-model')), R=(await import(here('js/engines/mobs.js'))).MOBS.find(m => m.id===f); for (const k in names) { const arm=new R.Sim({ practice:true, mob:f }).spec.arm; shapes[arm]=M[k]; } }
Object.assign(shapes,(await import(here('js/content/canyon/orcs/small-orc-model.js'))).ORC_WEAPONS);
const { axeLine }=await import(here('js/content/canyon/big-chop/big-chop-moves.js'));
const { typesByMove }=await import(here('js/definitions/attack-types.js'));
const args=process.argv.slice(2), json=args.includes('--json'), only=args.filter(a => !a.startsWith('--'));

// The pass mark: a blow is aimed with its edge or point when it lands with it this often. test/census.test.mjs counts those that don't, per character.
const PASS=.9;
const sub=(a,b) => a.map((v,i) => v-b[i]), dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], N=24, PAST=.10, BRUSH=.15, OTHER=['grab','hold','shot','area','step','ward','teleport','skid'];
// the nearest that the line a-b comes to the middle line of a body standing at [left, ahead], from low to high
const gap=([a,b], left, ahead, low, high, past=9) => { const d=Math.hypot(left,ahead)||1; let best=9; for (let i=0;i<=N;i++) { const p=a.map((v,j) => v+(b[j]-v)*i/N), y=Math.max(low,Math.min(high,p[2])), over=(p[0]*left+p[1]*ahead)/d-d; if (over<=past) best=Math.min(best,Math.hypot(p[0]-left,p[1]-ahead,p[2]-y)); } return best; };
// [left, ahead, up] in metres of the fist, and of the lines that strike and those that only hold them, t seconds into an attack
function weapon(f, t, sim) {
  if (f.isBoss) { const K=kitOf(f), m=K.M[f.move], h=m.hits.findLast(h => t>=h.at-.03)||m.hits[0], s=K.sticks(K.pose(m,t)), to=p => [-p[0],p[2],p[1]], L=(h.by==='both'?['r','l']:[h.by]).map(k => s[k]).filter(Boolean).map(q => q.map(to)); if (!L.length) return null;
    if (K.id==='orc'&&h.by==='axe') { const [haft,edge]=axeLine(K.pose(m,t)).map(q => q.map(to)); return { thick:.1, fist:[haft[0]], strikes:[edge], holds:[haft] }; }
    const cut=/katana|sabre|sword|blade/i.test(K.arms+K.id)||K.id==='shogun'?.2:.78; return { thick:K.thick, fist:L.map(q => q[0]), strikes:L.map(([a,b]) => [a.map((v,i) => v+(b[i]-v)*cut),b]), holds:L.map(([a,b]) => [a,a.map((v,i) => v+(b[i]-v)*cut)]) }; }
  const m=WEAPON_STATS[f.weapon].M[f.move], shape=shapes[f.weapon], clip=EXTRA_CLIPS[m.clip]; if (!shape||m.punch) return null; const q=samplePose(m.clip,t*m.speed), r=q.root||0; q.fr[2]-=r; q.fl[2]-=r; q.root=0; if (q.go) q.go=[0,0,0];
  const B=solvePose(q), [from,tip,out]=shape.hit, up=heightOf(f), hs=clip?.both?['w','w2']:clip?.left?['w2']:['w'], p=(h,x,y) => { const v=new Vector3(x,y,0).applyMatrix4(B[h]); return [v.x/100,-v.y/100,v.z/100+up]; };
  return { thick:.05, fist:hs.map(h => p(h,0,0)), strikes:hs.map(h => out?[p(h,out,from+(tip-from)*.35),p(h,out,from+(tip-from)*.65)]:[p(h,0,from),p(h,0,tip)]), holds:hs.map(h => [p(h,0,8),p(h,0,out?tip:from)]) }; }
// How one blow landed: the attacker is where he stood at that moment
function landed(sim, f, foe) {
  const x=foe.x-f.x, z=foe.z-f.z, s=Math.sin(f.facing), c=Math.cos(f.facing), left=x*c-z*s, ahead=x*s+z*c, big=foe.isBoss&&kitOf(foe).spec, r=big?big.radius:.32, low=heightOf(foe)+.30, high=low-.30+(big?2.2*big.radius/.5:1.60); let W, best;
  { W=weapon(f,f.stateTime,sim); if (!W) return null; const e=Math.min(...W.strikes.map(q => gap(q,left,ahead,low,high,PAST)))-r-W.thick, h=Math.min(...W.holds.map(q => gap(q,left,ahead,low,high)))-r, fist=Math.min(...W.fist.map(q => gap([q,q],left,ahead,low,high)))-r; best={ e, h, fist }; }
  const how=best.e<=.02?'edge':best.h<=0?'shaft':Math.min(best.e,best.h)<=BRUSH?'edge':'air'; return { how, off:Math.max(0,Math.min(best.e,how==='air'?best.h:9)), close:best.fist<-.08, d:Math.hypot(x,z) }; }
const kinds={}, skip=f => { if (!f.isBoss) return ['grab','hold'].includes(f.move); const K=kitOf(f), T=kinds[K.id]??=typesByMove(K.attacks); return OTHER.includes(T[f.move])||(K.body||'').split(' ').includes(f.move); };
const rows=new Map(), note=(who, move, r) => { if (!r) return; const k=who+' '+move, o=rows.get(k)||{ who, move, n:0, edge:0, shaft:0, air:0, close:0, off:0, d:[] }; rows.set(k,o); o.n++; o[r.how]++; if (r.close) o.close++; if (r.how!=='edge') o.off+=r.off; o.d.push(r.d); };

const seeded=seed => { let a=seed*7919+1; return () => (a=(a*16807)%2147483647)/2147483647; };
const PLAYERS=[() => ({}),(s,i) => ({ forward:1 }),(s,i) => ({ forward:1, attack:i%12<4 }),(s,i) => { const d=Math.hypot(s.fighters[0].x-s.fighters[1].x,s.fighters[0].z-s.fighters[1].z); return { forward:d>3?1:d<2?-1:0 }; }];
const list=[...MOBS.slice(1).map(m => ({ id:m.id, make:seed => { const g=new m.Sim({ practice:true, mob:m.id, seed }); g.begin([0,0],0); return [g,m.bot?new Bot(m.bot({ ...BOT_PRESETS.normal, mode:'full', attackChoice:'any', hold:false }),seeded(seed)):null]; } })),
  ...BOSSES.filter(b => !MOBS.some(m => m.id===b.kit.id)).map(b => ({ id:b.kit.id, make:seed => [new b.Sim({ players:1, seed }),null], boss:true }))].filter(e => !only.length||only.includes(e.id));
for (const e of list) for (let p=0;p<PLAYERS.length;p++) for (let seed=1;seed<=2;seed++) { const [g,bot]=e.make(seed*31+p); if (e.boss) g.begin([0,0],0);
  for (let i=0;i<60*50;i++) { const a=packInput(PLAYERS[p](g.state,i)), [you,f]=g.state.fighters; bot?g.tick(a,NO_INPUT,() => packBotInput(packInput(bot.step(g,g.state.fighters[1])))):g.tick(a,NO_INPUT); you.health=100; you.posture=0; if (you.state==='dead') break; f.health=i>1500&&f.isBoss?Math.min(f.health,f.maxHealth*.45):Math.max(f.health,f.maxHealth*.7); if (g.state.phase==='end'||g.state.phase==='over') break;
    for (const ev of g.events) if (['hit','block'].includes(ev.kind)&&ev.by===0&&f.state==='attack'&&(!ev.move||ev.move===f.move)&&!skip(f)) note(e.id,f.move,landed(g,f,you)); g.events.length=0; } }
if (!only.length||only.some(o => WEAPON_IDS.includes(o))) for (const [w,id] of WEAPON_IDS.entries()) if (!only.length||only.includes(id)) for (const mv of Object.keys(WEAPON_STATS[id].M)) { const m=WEAPON_STATS[id].M[mv]; if (['throw','critical','backstab'].includes(mv)||m.punch||m.sure||mv==='jumpAttack') continue;
  const out={ dashAttack:'dash', rollAttack:'roll' }[mv];
  for (let d=1;d<=m.travel+.05;d+=.15) { const g=new S.Sim(); g.begin([w,0],0); g.state.phase='fight'; g.state.fightTime=5; const [a,b]=g.state.fighters; a.x=0; a.z=0; a.facing=0; b.x=0; b.z=d; b.facing=Math.PI; if (out) { a.state=out; a.stateTime=.1; } g.start(a,mv); for (let i=0;i<100&&a.state==='attack';i++) { g.tick(NO_INPUT,NO_INPUT); if (g.events.some(ev => ev.kind==='hit')) { note(id,mv,landed(g,a,b)); break; } g.events.length=0; } } }
const out=[...rows.values()].map(o => ({ ...o, bad:1-o.edge/o.n, passes:o.edge/o.n>=PASS, off:o.off/Math.max(1,o.n-o.edge), from:Math.min(...o.d), to:Math.max(...o.d) })).sort((a,b) => b.bad-a.bad||b.close/b.n-a.close/a.n);
if (json) console.log(JSON.stringify(out)); else { console.log(`${out.filter(o => o.passes).length} of ${out.length} attacks land with the edge or point at least ${PASS*100}% of the time.`); console.log('who          move          blows  edge  shaft   air  fist inside  apart'); for (const o of out) console.log(`${o.who.padEnd(12)} ${o.move.padEnd(12)} ${String(o.n).padStart(5)} ${(100*o.edge/o.n).toFixed(0).padStart(4)}% ${(100*o.shaft/o.n).toFixed(0).padStart(5)}% ${(100*o.air/o.n).toFixed(0).padStart(4)}% ${(100*o.close/o.n).toFixed(0).padStart(7)}%   ${o.from.toFixed(2)}-${o.to.toFixed(2)}`); }
if (!json) { const { BIG, unfair, stands }=await import('./floor.mjs'); for (const B of BIG.filter(B => !only.length||only.includes(B.id)||only.includes(B.kit.id))) { const all=Object.entries(unfair(B)); console.log(`${B.id}: ${all.filter(([,v]) => v[0]>0).map(([k,v]) => `${k} hits ${v[0]} of ${v[1]} m2 where nothing is seen`).join(', ')||`all ${all.length} blows hit only where they are seen`}`);
  if (only.length) for (const [k] of all) console.log(`  ${k.padEnd(10)} `+[1.5,2.6,3.8,5].map(d => `from ${d} m: ${stands(B,k,d).map(([n,t,o]) => `${t} s`+(o>.2?` (${o} m off)`:'')).join(', ')||'misses'}`).join('; ')); } }
