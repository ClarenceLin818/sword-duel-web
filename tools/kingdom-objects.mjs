// Writes js/kingdom-objects.js: everything that stands along Kingsbell Road and can hide a player or be in their way, taken from what js/kingdom-world.js draws.
// Run it again after changing what stands there: node tools/kingdom-objects.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), FILE=path.join(ROOT,'js/kingdom-objects.js');
// The level as the game builds it, without drawing it.
export async function layout() {
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'kingdom-')); fs.cpSync(path.join(ROOT,'js'),path.join(tmp,'js'),{ recursive:true }); fs.writeFileSync(path.join(tmp,'package.json'),'{"type":"module"}');
  const three=path.join(tmp,'node_modules/three'); fs.mkdirSync(three,{ recursive:true }); fs.copyFileSync(path.join(ROOT,'vendor/three.min.js'),path.join(three,'index.js')); fs.writeFileSync(path.join(three,'package.json'),'{"type":"module","main":"index.js"}');
  try {
    const { buildKingdom }=await import(pathToFileURL(path.join(tmp,'js/kingdom-world.js')).href), { floorAt }=await import(pathToFileURL(path.join(tmp,'js/kingdom-map.js')).href); return { floorAt, ...buildKingdom(JSON.parse(fs.readFileSync(path.join(ROOT,'data/kingdom.json')))) };
  } finally { fs.rmSync(tmp,{ recursive:true }); } }
export async function objects() { const { floorAt, pieces, solid, wild }=await layout();
    const r=(v,n=100) => Math.round(v*n)/n+0, big=p => Math.max(p.size.x,p.size.y,p.size.z);
    return { wild:wild.map(o => o.map(v => r(v))), solid:solid.map(o => o.map(v => v===null?null:r(v))), objects:pieces.filter(p => !p.trim&&!p.over&&p.motion?.kind!=='flame'&&big(p)>50&&p.location.x<27000&&floorAt(p.location.x/100,p.location.y/100).d<Math.max(1.6,big(p)/170))
      .map(p => [p.shape==='box'?0:p.shape==='cone'?-p.sides:p.sides,p.top??1,r(p.location.x/100),r(p.location.z/100),r(p.location.y/100),r(p.rotation.pitch,10),r(p.rotation.yaw,10),r(p.rotation.roll,10),r(p.size.x/100),r(p.size.y/100),r(p.size.z/100)]) }; }
if (process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) { const { objects:all, solid, wild }=await objects(), rows=a => a.map(o => JSON.stringify(o)).join(',\n');
  fs.writeFileSync(FILE,`// What stands in Kingsbell Road. Made by tools/kingdom-objects.mjs from what kingdom-world.js draws.
// SOLID: what nobody can walk through, as [x, z, radius] or [x, z, half along, half across, yaw] in metres and degrees, with the storey at the end for what stands higher up in the Wizards' tower. OBJECTS: what a mob can't look through, as in island-objects.js.
export const SOLID=[
${rows(solid)}
];
// WILD: what stands on the hill beside the ways, for whoever comes down there: [x, z, radius, height of its top].
export const WILD=[
${rows(wild)}
];
export const OBJECTS=[
${rows(all)}
];
`); console.log(`${all.length} objects, ${solid.length} solid`); }
