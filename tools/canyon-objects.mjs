// Writes js/canyon-objects.js: everything that stands in Orc Canyon and can hide a player or be in their way, taken from what js/canyon-world.js draws.
// Run it again after changing what stands there: node tools/canyon-objects.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), FILE=path.join(ROOT,'js/canyon-objects.js');
export async function objects() {
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'canyon-')); fs.cpSync(path.join(ROOT,'js'),path.join(tmp,'js'),{ recursive:true }); fs.writeFileSync(path.join(tmp,'package.json'),'{"type":"module"}');
  const three=path.join(tmp,'node_modules/three'); fs.mkdirSync(three,{ recursive:true }); fs.copyFileSync(path.join(ROOT,'vendor/three.min.js'),path.join(three,'index.js')); fs.writeFileSync(path.join(three,'package.json'),'{"type":"module","main":"index.js"}');
  try {
    const { buildCanyon }=await import(pathToFileURL(path.join(tmp,'js/canyon-world.js')).href), { floorAt }=await import(pathToFileURL(path.join(tmp,'js/canyon-map.js')).href), { pieces, solid }=buildCanyon(JSON.parse(fs.readFileSync(path.join(ROOT,'data/orcpit.json'))));
    const r=(v,n=100) => Math.round(v*n)/n+0, big=p => Math.max(p.size.x,p.size.y,p.size.z);
    return { solid:solid.filter(([x,z,w]) => floorAt(x,z).d<w+3).map(([x,z,w]) => [r(x),r(z),r(w)]), objects:pieces.filter(p => p.motion?.kind!=='flame'&&!['sage','sage2','rope'].includes(p.material)&&big(p)>50&&p.location.x<23000&&floorAt(p.location.x/100,p.location.y/100).d<Math.max(3,big(p)/200))
      .map(p => [p.shape==='box'?0:p.shape==='cone'?-p.sides:p.sides,p.top??1,r(p.location.x/100),r(p.location.z/100),r(p.location.y/100),r(p.rotation.pitch,10),r(p.rotation.yaw,10),r(p.rotation.roll,10),r(p.size.x/100),r(p.size.y/100),r(p.size.z/100)]) };
  } finally { fs.rmSync(tmp,{ recursive:true }); } }
if (process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) { const { objects:all, solid }=await objects(), rows=a => a.map(o => JSON.stringify(o)).join(',\n');
  fs.writeFileSync(FILE,`// What stands in Orc Canyon. Made by tools/canyon-objects.mjs from what canyon-world.js draws.
// SOLID: what nobody can walk through, as [x, z, radius] in metres. OBJECTS: what a mob can't look through, as in island-objects.js.
export const SOLID=[
${rows(solid)}
];
export const OBJECTS=[
${rows(all)}
];
`); console.log(`${all.length} objects, ${solid.length} solid`); }
