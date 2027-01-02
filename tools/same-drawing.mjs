// Compares what is drawn with another copy of the game: every arena, every level and the two fighters with their weapons, as shapes, colours and shaders. Nothing is rendered, so it takes seconds and needs no browser.
//   node tools/same-drawing.mjs ../before            everything
//   node tools/same-drawing.mjs ../before orcpit     only what has this word in its name
// Exit code 1: something is drawn differently. Each copy reads its own data/ files, in the old form (up to version 136) or the new one.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { register } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scriptsIn } from './scripts.mjs';

const thisFile = fileURLToPath(import.meta.url);
const ARENAS = ['saltworks', 'meadow', 'birdcage', 'roost', 'emberisle', 'kingdom', 'orcpit', 'shogun'];
const LEVELS = ['isle', 'canyon', 'kingdom', 'castle'];

// ---------- one copy of the game ----------
const readerOf = root => {
  const file = name => path.join(root, 'data', name);
  const read = name => JSON.parse(fs.readFileSync(file(name), 'utf8'));
  const arena = id => {
    if (!fs.existsSync(file('arenas'))) return read(`${id}.json`);
    const scene = read(`arenas/${id}/scene.json`), crowd = `arenas/${id}/crowd.json`;
    return fs.existsSync(file(crowd)) ? { ...scene, pieces:[...scene.pieces, ...read(crowd).pieces] } : scene;
  };
  const figures = () => fs.existsSync(file('fighters.json'))
    ? { fighters:read('fighters.json'), weapons:read('weapons.json') }
    : { skeleton:read('fighters/skeleton.json'), body:read('fighters/body.json'), models:read('weapons/models.json'), palette:read('palette.json') };
  return { arena, figures };
};

// Where a shader's lines are broken makes no difference to what it draws.
const unspaced=code => code?.replace(/\s+/g,'');
// The places in three.js's own shaders where the game puts code of its own in.
const EMPTY_SHADER = { vertexShader:'#include <begin_vertex>\n#include <project_vertex>', fragmentShader:'#include <opaque_fragment>' };
// Everything that decides how an object looks, as one short text for each mesh. Sorted, because the order of the meshes changes nothing.
function looksOf(group) {
  // this[key]: the thing itself, before three.js has turned a picture into text with a random number in it.
  const plain = function (key, text) { const value = this[key]; return value?.isColor ? value.getHexString() : value?.isTexture ? digest(value.image.data) : ArrayBuffer.isView(value) ? digest(value) : text; };
  const meshes = [];
  group.updateMatrixWorld(true);
  group.traverse(object => {
    if (!object.isMesh) return;
    const { geometry, material } = object, shader = { uniforms:{}, ...EMPTY_SHADER };
    material.onBeforeCompile(shader);
    const look = {
      shape:Object.entries(geometry.attributes).map(([name, { array }]) => [name, digest(array)]).sort(),
      place:object.matrixWorld.elements, visible:object.visible, shadow:[object.castShadow, object.receiveShadow], order:object.renderOrder, data:Object.entries(object.userData).map(([name, value]) => value === true ? [name, true] : value), // what a remembered number is called makes no difference
     
      kind:material.type, colour:material.color, picture:material.map, side:material.side, clear:[material.transparent, material.opacity],
      own:material.uniforms, ownCode:[material.vertexShader, material.fragmentShader].map(unspaced), uniforms:shader.uniforms, code:[shader.vertexShader, shader.fragmentShader].map(unspaced),
    };
    meshes.push(digest(JSON.stringify(look, plain)));
  });
  return meshes.sort();
}
const digest = content => createHash('md5').update(typeof content === 'string' ? content : new Uint8Array(content.buffer, content.byteOffset, content.byteLength)).digest('hex');

async function drawn(root, words) {
  const paths = scriptsIn(root), load = name => import(pathToFileURL(path.join(root, paths[name])));
  const threeUrl = pathToFileURL(path.join(root, 'vendor/three.min.js')).href;
  register('data:text/javascript,' + encodeURIComponent(`export const resolve=(name,context,next) => name==='three'?{ url:${JSON.stringify(threeUrl)}, shortCircuit:true }:next(name,context);`));
  const THREE = await import('three'), { arena, figures } = readerOf(root), wanted = name => !words.length || words.some(word => name.includes(word)), result = {};
  // Names that were different in older copies of the game.
  const arenaScript = await load('arena'), { buildArena } = arenaScript, { ramp } = (arenaScript.createLights || arenaScript.lights)();
  for (const id of ARENAS.filter(id => wanted(`arena ${id}`))) {
    const model = arena(id), floor = model.materials[model.floor] || Object.values(model.materials)[0];
    result[`arena ${id}`] = [...looksOf(buildArena(model, ramp)), floor.hex];
  }
  const registry = await load('registry'), WORLDS = registry.LEVEL_WORLDS || registry.WORLDS, models = Object.fromEntries(ARENAS.map(id => [id, arena(id)]));
  for (const id of LEVELS.filter(id => wanted(`level ${id}`))) {
    await load(id + '-world');
    const world = WORLDS[id](models, ramp);
    result[`level ${id}`] = [...looksOf(world.group), JSON.stringify([world.haze, world.floor])];
  }
  if (wanted('fighters')) {
    const viewScript = await load('view'), View = viewScript.FightView || viewScript.View, LOOKS = viewScript.ENEMY_LOOKS || viewScript.LOOKS, { loadWeapons } = await load('sim');
    loadWeapons();
    const view = Object.create(View.prototype);
    Object.assign(view, { ramp, S:new THREE.Scene(), ink:new THREE.MeshBasicMaterial(), faces:new THREE.DataTexture(new Uint8Array(4), 1, 1) });
    view.take ? view.take(figures()) : view.data = figures();
    for (const look of [0, 1]) { const figure = view.fighter(LOOKS[look]); result[`fighters ${figure.team}`] = [...looksOf(figure.root), ...looksOf(figure.loose)]; }
  }
  return result;
}

// ---------- both, side by side ----------
const [first, ...others] = process.argv.slice(2);
if (first === '--part') {
  console.log(JSON.stringify(await drawn(others[0], others.slice(1))));
} else if (!first) {
  console.log('Say which copy to compare with: node tools/same-drawing.mjs ../before');
  process.exit(2);
} else {
  const part = async root => JSON.parse((await promisify(execFile)(process.execPath, [thisFile, '--part', path.resolve(root), ...others], { maxBuffer:1e8 })).stdout);
  const [before, now] = await Promise.all([part(first), part(path.join(path.dirname(thisFile), '..'))]), names = [...new Set([...Object.keys(before), ...Object.keys(now)])];
  let different = 0;
  for (const name of names) {
    const was = before[name] || [], is = now[name] || [], gone = was.filter(look => !is.includes(look)).length, added = is.filter(look => !was.includes(look)).length, same = JSON.stringify(was) === JSON.stringify(is);
    if (!same) { different++; console.log(`${name}: different, ${gone} of ${was.length} meshes are gone and ${added} are new`); }
  }
  console.log(`${names.length - different} of ${names.length} are drawn the same.`);
  process.exit(different ? 1 : 0);
}
