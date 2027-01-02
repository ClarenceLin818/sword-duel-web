// Writes js/content/isle/isle-objects.js: everything that stands on Scout Island and can hide the player from a mob, taken from what js/content/isle/isle-world.js draws.
// Run it again after changing what stands on the island: node tools/isle-objects.mjs
import fs from 'node:fs'; import { readArena } from './arenas.mjs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), FILE=path.join(ROOT,'js/content/isle/isle-objects.js');
export async function objects() {
  // A copy of the code that stops as soon as every piece has its place, so that nothing has to be drawn.
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'island-')); fs.cpSync(path.join(ROOT,'js'),path.join(tmp,'js'),{ recursive:true }); fs.writeFileSync(path.join(tmp,'package.json'),'{"type":"module"}');
  const three=path.join(tmp,'node_modules/three'); fs.mkdirSync(three,{ recursive:true }); fs.copyFileSync(path.join(ROOT,'vendor/three.min.js'),path.join(three,'index.js')); fs.writeFileSync(path.join(three,'package.json'),'{"type":"module","main":"index.js"}');
  try {
    const file=path.join(tmp,'js/content/isle/isle-world.js'), code=fs.readFileSync(file,'utf8'), here='  group.add(...pieces({ ...isle, materials, pieces: props }'; if (code.split(here).length!==2) throw Error('isle-world.js has changed: '+here);
    fs.writeFileSync(file,code.replace(here,() => '  return props;\n'+here));
    const P=(await import(pathToFileURL(file).href)).buildIsland(readArena('emberisle'));
    const r=(v,n=100) => Math.round(v*n)/n+0;
    return P.filter(p => !['flame','spark'].includes(p.motion?.kind)&&!['tuft','flowerA','flowerB','cloud'].includes(p.material)&&Math.max(p.size.x,p.size.y,p.size.z)>50&&p.location.x>-1500&&p.location.x<21000&&p.location.y>-2500&&p.location.y<10000)
      .map(p => [p.shape==='box'?0:p.shape==='cone'?-p.sides:p.sides,p.top??1,r(p.location.x/100),r(p.location.z/100),r(p.location.y/100),r(p.rotation.pitch,10),r(p.rotation.yaw,10),r(p.rotation.roll,10),r(p.size.x/100),r(p.size.y/100),r(p.size.z/100)]);
  } finally { fs.rmSync(tmp,{ recursive:true }); } }
if (process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) { const all=await objects();
  fs.writeFileSync(FILE,`// Everything on Scout Island that a mob can't look through. Made by tools/isle-objects.mjs from what isle-world.js draws.
// Sides (0: a box, less than 0: a cone), width of the upper end divided by the lower one, x, y, z, pitch, yaw, roll, and the size. Metres with y up, but the size's third number is its height. The angles are those of the arenas' pieces.
export const OBJECTS=[
${all.map(o => JSON.stringify(o)).join(',\n')}
];
`); console.log(all.length+' objects'); }
