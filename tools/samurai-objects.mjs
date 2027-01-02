// Writes js/content/castle/samurai-objects.js: everything on the way to the Shogun that can hide a player or be in their way, taken from what js/content/castle/samurai-world.js draws.
// Run it again after changing what stands there: node tools/samurai-objects.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), FILE=path.join(ROOT,'js/content/castle/samurai-objects.js');
// The level as the game builds it, without drawing it.
export async function layout() {
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'samurai-')); fs.cpSync(path.join(ROOT,'js'),path.join(tmp,'js'),{ recursive:true }); fs.writeFileSync(path.join(tmp,'package.json'),'{"type":"module"}');
  const three=path.join(tmp,'node_modules/three'); fs.mkdirSync(three,{ recursive:true }); fs.copyFileSync(path.join(ROOT,'vendor/three.min.js'),path.join(three,'index.js')); fs.writeFileSync(path.join(three,'package.json'),'{"type":"module","main":"index.js"}');
  try { const { buildSamurai }=await import(pathToFileURL(path.join(tmp,'js/content/castle/samurai-world.js')).href), map=await import(pathToFileURL(path.join(tmp,'js/content/castle/samurai-map.js')).href); return { map, ...buildSamurai(JSON.parse(fs.readFileSync(path.join(ROOT,'data/kingdom.json')))) }; } finally { fs.rmSync(tmp,{ recursive:true }); } }
export async function objects() { const { pieces, solid }=await layout(), r=(v,n=100) => Math.round(v*n)/n+0, big=p => Math.max(p.size.x,p.size.y,p.size.z);
  return { solid:solid.map(o => o.map(v => v==null?null:r(v))), objects:pieces.filter(p => !p.trim&&!p.own&&!p.floor&&p.motion?.kind!=='flame'&&big(p)>50).map(p => [p.shape==='box'?0:p.shape==='cone'?-p.sides:p.sides,p.top??1,r(p.location.x/100),r(p.location.z/100),r(p.location.y/100),r(p.rotation.pitch,10),r(p.rotation.yaw,10),r(p.rotation.roll,10),r(p.size.x/100),r(p.size.y/100),r(p.size.z/100)]) }; }
if (process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) { const { objects:all, solid }=await objects(), rows=a => a.map(o => JSON.stringify(o)).join(',\n');
  fs.writeFileSync(FILE,`// What stands on the way to the Shogun. Made by tools/samurai-objects.mjs from what samurai-world.js draws.
// SOLID: what nobody can walk through, as [x, z, radius, null, 0, top] or [x, z, half along, half across, yaw, top] in metres and degrees; top may be left out. OBJECTS: what a mob can't look through, as in island-objects.js.
export const SOLID=[
${rows(solid)}
];
export const OBJECTS=[
${rows(all)}
];
`); console.log(`${all.length} objects, ${solid.length} solid, ${fs.statSync(FILE).size/1e3|0} kB`); }
