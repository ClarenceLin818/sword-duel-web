// Writes js/blades.js: where each weapon is while it can hit, from the poses the view draws. Run it again after changing an
// attack in js/moves.js or a weapon in data/weapons.json: node tools/blades.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const here=f => new URL('../'+f,import.meta.url), read=f => fs.readFileSync(here(f),'utf8');
// js/pose.js names three.js the way browsers find it, so Node gets a copy with full paths
const copy=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'blades-')),'pose.mjs'); fs.writeFileSync(copy,read('js/pose.js').replace("'three'",`'${here('vendor/three.min.js')}'`).replace("'./moves.js'",`'${here('js/moves.js')}'`));
const { solve }=await import(pathToFileURL(copy)), { Vector3 }=await import(here('vendor/three.min.js')), { samplePose, EXTRA }=await import(here('js/moves.js')), { ARMS, ATTACKS, SPECIALS, CHARGES, SPIN, WEAPON_IDS, STEP, loadWeapons }=await import(here('js/sim.js'));
loadWeapons(JSON.parse(read('data/weapon-stats.json'))); const shapes=JSON.parse(read('data/weapons.json')).weapons;
const row=(id,m,t) => {
  const q=samplePose(m.clip,t*m.speed), r=q.root||0; q.fr[2]-=r; q.fl[2]-=r; q.root=0; if (q.go) q.go=[0,0,0]; // the fighter's own travel is not part of it
  const clip=EXTRA[m.clip], B=solve(q), [from,tip,out]=shapes[id].hit, p=(hand,x,y) => { const v=new Vector3(x,y,0).applyMatrix4(B[hand]); return [Math.round(v.x),Math.round(-v.y)]; };
  return (clip?.both?['w','w2']:clip?.left?['w2']:['w']).flatMap(h => [...p(h,0,8),...p(h,0,tip),...(out?[...p(h,out,from),...p(h,out,tip)]:[])]); }; // w2: the weapon in the left hand
const { STICK }=await import(here('js/scout-model.js')), { SCOUT }=await import(here('js/scout.js')); shapes[SCOUT.arm]=STICK;
const { SPLINTER }=await import(here('js/depraved-model.js')), { DEPRAVED }=await import(here('js/depraved.js')); shapes[DEPRAVED.arm]=SPLINTER;
const { STICKS }=await import(here('js/sergeant-model.js')), { SERGEANT }=await import(here('js/sergeant.js')); shapes[SERGEANT.arm]=STICKS;
const { WEAPONS:GEAR }=await import(here('js/orcmob-model.js')), { ORCS }=await import(here('js/orcmob.js')); Object.assign(shapes,GEAR);
const { SWORD }=await import(here('js/knight-model.js')), { KNIGHT }=await import(here('js/knight.js')); shapes[KNIGHT.arm]=SWORD;
const { SWORD:TACHI }=await import(here('js/hatamoto-model.js')), { HATAMOTO }=await import(here('js/hatamoto.js')); shapes[HATAMOTO.arm]=TACHI;
const { KATANA }=await import(here('js/samurai-model.js')), { SAMURAI }=await import(here('js/samurai.js')); shapes[SAMURAI.arm]=KATANA;
const { HOE }=await import(here('js/peasant-model.js')), { PEASANT }=await import(here('js/peasant.js')); shapes[PEASANT.arm]=HOE;
const table=[...WEAPON_IDS,SCOUT.arm,DEPRAVED.arm,SERGEANT.arm,...Object.keys(ORCS),KNIGHT.arm,HATAMOTO.arm,SAMURAI.arm,PEASANT.arm].map(id => `${id}:{\n${(WEAPON_IDS.includes(id)?[...ATTACKS,...CHARGES.slice(1),...SPECIALS,SPIN.move]:Object.keys(ARMS[id].M)).map(mv => { const m=ARMS[id].M[mv], rows=[]; for (let t=m.hit;t<=m.end+1e-6;t+=STEP) rows.push(row(id,m,t)); return `  ${mv}:${JSON.stringify(rows)}`; }).join(',\n')} }`);
fs.writeFileSync(here('js/blades.js'),`// Where each weapon is while it can hit, made by tools/blades.mjs from the same poses the view draws. One row for every half tick
// from the start of the hit to its end: lines on the floor plan as x, z, x, z in centimetres, x to the fighter's left and z ahead.
// The first line runs from the hand to the tip, the second, on the axe, along its edge, and in a blow with both sticks along the left one.
export const BLADES = {\n${table.join(',\n')} };\n`);
