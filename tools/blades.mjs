// Writes js/definitions/blades.js: where each weapon is while it can hit, from the poses the view draws. Run it again after changing an
// attack in js/definitions/moves.js, a time in js/definitions/weapon-classes.js or a hitLine in js/definitions/weapons.js: node tools/blades.mjs
// For enemies with a weapon of a class also which jumps clear each of their blows.
import fs from 'node:fs'; import { forNode } from './scripts.mjs';
const here=f => new URL('../'+f,import.meta.url);
const { solvePose }=await import(forNode('pose')), { Vector3 }=await import(here('vendor/three.min.js')), { samplePose, EXTRA_CLIPS, jumpArc, JUMP }=await import(here('js/definitions/moves.js')), { WEAPON_STATS, COMBO_ATTACKS, SPECIAL_ATTACKS, CHARGES, SPIN_ATTACK, WEAPON_IDS, STEP_SECONDS, loadWeapons }=await import(here('js/rules/sim.js'));
loadWeapons(); const { forEachWeapon }=await import(here('js/definitions/weapons.js')), shapes=forEachWeapon(weapon => ({ hit:weapon.hitLine }));
const row=(id,m,t) => {
  const q=samplePose(m.clip,t*m.speed), r=q.root||0; q.fr[2]-=r; q.fl[2]-=r; q.root=0; if (q.go) q.go=[0,0,0]; // the fighter's own travel is not part of it
  const clip=EXTRA_CLIPS[m.clip], B=solvePose(q), [from,tip,out]=shapes[id].hit, p=(hand,x,y) => { const v=new Vector3(x,y,0).applyMatrix4(B[hand]); return [Math.round(v.x),Math.round(-v.y)]; };
  return (clip?.both?['w','w2']:clip?.left?['w2']:['w']).flatMap(h => [...p(h,0,8),...p(h,0,tip),...(out?[...p(h,out,from),...p(h,out,tip)]:[])]); }; // w2: the weapon in the left hand
const { STICK_MODEL }=await import(here('js/content/isle/scout/scout-model.js')), { SCOUT }=await import(here('js/content/isle/scout/scout.js')); shapes[SCOUT.arm]=STICK_MODEL;
const { BROKEN_STICK }=await import(here('js/content/isle/depraved/depraved-model.js')), { DEPRAVED }=await import(here('js/content/isle/depraved/depraved.js')); shapes[DEPRAVED.arm]=BROKEN_STICK;
const { TWO_STICKS_MODEL }=await import(here('js/content/isle/sergeant/sergeant-model.js')), { SERGEANT }=await import(here('js/content/isle/sergeant/sergeant.js')); shapes[SERGEANT.arm]=TWO_STICKS_MODEL;
const { ORC_WEAPONS:GEAR }=await import(here('js/content/canyon/orcs/small-orc-model.js')), { ORCS }=await import(here('js/content/canyon/orcs/small-orc.js')); Object.assign(shapes,GEAR);
const { SWORD_AND_SHIELD }=await import(here('js/content/kingdom/knight/knight-model.js')), { KNIGHT }=await import(here('js/content/kingdom/knight/knight.js')); shapes[KNIGHT.arm]=SWORD_AND_SHIELD;
const { HATAMOTO_SWORD:TACHI }=await import(here('js/content/castle/hatamoto/hatamoto-model.js')), { HATAMOTO }=await import(here('js/content/castle/hatamoto/hatamoto.js')); shapes[HATAMOTO.arm]=TACHI;
const { KATANA_MODEL }=await import(here('js/content/castle/samurai/samurai-model.js')), { SAMURAI }=await import(here('js/content/castle/samurai/samurai.js')); shapes[SAMURAI.arm]=KATANA_MODEL;
const { HOE_MODEL }=await import(here('js/content/castle/peasant/peasant-model.js')), { PEASANT }=await import(here('js/content/castle/peasant/peasant.js')); shapes[PEASANT.arm]=HOE_MODEL;
const table=[...WEAPON_IDS,SCOUT.arm,DEPRAVED.arm,SERGEANT.arm,...Object.keys(ORCS),KNIGHT.arm,HATAMOTO.arm,SAMURAI.arm,PEASANT.arm].map(id => `${id}:{\n${(WEAPON_IDS.includes(id)?[...COMBO_ATTACKS,...CHARGES.slice(1),...SPECIAL_ATTACKS,SPIN_ATTACK.move]:Object.keys(WEAPON_STATS[id].M)).map(mv => { const m=WEAPON_STATS[id].M[mv], rows=[]; for (let t=m.hit;t<=m.end+1e-6;t+=STEP_SECONDS) rows.push(row(id,m,t)); return `  ${mv}:${JSON.stringify(rows)}`; }).join(',\n')} }`);
// Jump windows: seconds from the press to the hit, [latest, earliest], for which a raised body misses the weapon at every distance at which it would be hit on the ground. Worked out in centimetres, with the body as a capsule.
const WIDE=32, TALL=192, feet=t => t<JUMP.leave||t>JUMP.land?0:100*Math.max(0,jumpArc(t-JUMP.leave).h);
const window=(id, m) => { const [from,tip,out]=shapes[id].hit, rows=[];
  for (let t=m.hit;t<=m.end+1e-6;t+=1/120) { const q=samplePose(m.clip,t*m.speed), r=(q.root||0)*100, P=[]; q.fr[2]-=r/100; q.fl[2]-=r/100; q.root=0; if (q.go) q.go=[0,0,0]; const all=solvePose(q), c=EXTRA_CLIPS[m.clip];
    for (const h of c?.both?['w','w2']:c?.left?['w2']:['w']) { const line=(a, b, c, d) => { for (let i=0;i<=16;i++) { const v=new Vector3(a+(c-a)*i/16,b+(d-b)*i/16,0).applyMatrix4(all[h]); P.push([v.x,r-v.y,v.z]); } }; line(0,from??8,0,tip); if (out) line(out,from,out,tip); }
    rows.push([t-m.hit,P]); }
  const meets=(P, gap, up) => P.some(([x,y,z]) => { const n=x*x+(y-gap)**2; if (n>WIDE*WIDE) return false; const low=up+WIDE-Math.sqrt(WIDE*WIDE-n); return z>low&&z<up+TALL; }), gaps=[]; for (let g=100;g<=560;g+=20) if (rows.some(([,P]) => meets(P,g,0))) gaps.push(g);
  const ok=[]; for (let x=10;x<=62;x++) if (gaps.every(g => !rows.some(([u,P]) => meets(P,g,feet(x/100+u))))) ok.push(x/100); return ok.length?[ok[0],ok.at(-1)]:null; };
// Where the middle of the part that strikes is, straight ahead of him, as the blow comes past: metres from his middle at the moment of the hit. Not for spins, jumps and throws, which go by other rules.
const IDS=[...WEAPON_IDS,SCOUT.arm,DEPRAVED.arm,SERGEANT.arm,...Object.keys(ORCS),KNIGHT.arm,HATAMOTO.arm,SAMURAI.arm,PEASANT.arm], struck=(id, m) => { const [from,tip,out]=shapes[id].hit, c=EXTRA_CLIPS[m.clip], q=samplePose(m.clip,(m.ahead??m.hit)*(m.speed||1)), r=q.root||0; q.fr[2]-=r; q.fl[2]-=r; q.root=0; if (q.go) q.go=[0,0,0]; const B=solvePose(q); return +Math.max(...(c?.both?['w','w2']:c?.left?['w2']:['w']).map(h => -new Vector3(out||0,(from+tip)/2,0).applyMatrix4(B[h]).y/100)).toFixed(2); };
const strikes=IDS.map(id => `${id}:${JSON.stringify(Object.fromEntries((WEAPON_IDS.includes(id)?[...COMBO_ATTACKS,...CHARGES.slice(1),...SPECIAL_ATTACKS.filter(k => k!=='jumpAttack')]:Object.keys(WEAPON_STATS[id].M).filter(k => !['grab','hold'].includes(k))).map(mv => [mv,struck(id,WEAPON_STATS[id].M[mv])])))}`);
const LIKE=[SCOUT,DEPRAVED,SERGEANT,...Object.values(ORCS),KNIGHT,HATAMOTO,SAMURAI,PEASANT], clears=LIKE.filter(s => s.variant).map(s => `${s.arm}:${JSON.stringify(Object.fromEntries(s.damage.map((_,i) => 'slash'+(i+1)).map(mv => [mv,window(s.arm,WEAPON_STATS[s.arm].M[mv])])))}`);
if (process.argv.includes('--check')) { for (const s of LIKE) console.log(s.arm,JSON.stringify(s.clears),JSON.stringify(s.damage.map((_,i) => 'slash'+(i+1)).map(mv => window(s.arm,WEAPON_STATS[s.arm].M[mv])))); process.exit(); }
fs.writeFileSync(here('js/definitions/blades.js'),`// Where each weapon is while it can hit, made by tools/blades.mjs from the same poses the view draws. One row for every half tick
// from the start of the hit to its end: lines on the floor plan as x, z, x, z in centimetres, x to the fighter's left and z ahead.
// The first line runs from the hand to the tip, the second, on the axe, along its edge, and in a blow with both sticks along the left one.
export const BLADE_PATHS = {\n${table.join(',\n')} };\n// For enemies with a weapon of a class: when a jump clears each blow, in seconds from the press to the hit, [latest, earliest], or null where none does.\nexport const JUMP_CLEAR_TIMES = { ${clears.join(',\n  ')} };\n// For every blow: how far in front of whoever strikes the middle of the edge, point or blade is as it lands, in metres.\nexport const STRIKE_DISTANCES = { ${strikes.join(',\n  ')} };\n`);
