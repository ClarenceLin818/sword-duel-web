// Every field of every file in data/: its name, its kind, and that what it points at is there. A misspelled field draws nothing and says nothing, so it has to fail here.
// A field whose name ends in ? may be missing. A new field is added here first.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=f => JSON.parse(fs.readFileSync(new URL('../data/'+f,import.meta.url),'utf8')), ARENAS=fs.readdirSync(new URL('../data/arenas/',import.meta.url));
const num=x => Number.isFinite(x), text=x => typeof x==='string'&&x!=='', flag=x => typeof x==='boolean', colour=x => /^#[0-9A-F]{6}$/i.test(x), plain=x => /^[0-9A-F]{6}$/i.test(x), share=x => num(x)&&x>=0&&x<=1, oneOf=(...all) => x => all.includes(x), many=kind => x => Array.isArray(x)&&x.length>0&&x.every(kind);
const at={ x:num, y:num, z:num }, turn={ pitch:num, yaw:num, roll:num };
// The first thing that is wrong, as words, or nothing. Said without assert, because there are about 23,500 pieces.
function amiss(x, kind, path) { if (typeof kind==='function') return kind(x)?'':`${path} is ${JSON.stringify(x)}`; if (!x||typeof x!=='object'||Array.isArray(x)) return `${path} is ${JSON.stringify(x)}`;
  for (const k in x) if (!(k in kind)&&!(k+'?' in kind)) return `${path}.${k}: nobody knows this field`;
  for (const k in kind) { const name=k.replace('?',''); if (!(name in x)) { if (name===k) return `${path}.${k} is missing`; continue; } const no=amiss(x[name],kind[k],`${path}.${name}`); if (no) return no; } return ''; }
// schema: the number of the form these files have. floor: the material of the ground, whose colour the dust takes.
const SCENE={ schema:x => x===1, name:text, floor:text, materials:x => !!x&&typeof x==='object', pieces:x => Array.isArray(x)&&x.length>0,
  fog:{ location:at, fogDensity:num, fogHeightFalloff:num, startDistance:num, fogMaxOpacity:share, color:colour },
  sky:{ radius:num, horizonColor:colour, midColor:colour, zenithColor:colour, horizonElevation:num, midElevation:num, zenithElevation:num, steps:num } };
const CROWD={ schema:x => x===1, pieces:x => Array.isArray(x)&&x.length>0 };
// What the levels do with a piece that has one of these tags. arena-only: it is left out there. The rest are in kingdom-world.js and castle-world.js.
const TAGS={ emberisle:['arena-only'], kingdom:['arena-only','beside-doors','over-doors','above-hall','on-hall-front'], shogun:['arena-only','bush'] };
const MATERIAL={ hex:colour, use:text, 'unlit?':flag, texture:x => x===null||!amiss(x,{ pattern:oneOf('speckle','pixel','planks','courses'), px:oneOf(64,128), cmPerTile:num, strength:share, 'world?':flag },'') };
const SHAPE={ shape:oneOf('box','cylinder','cone'), location:at, rotation:turn, size:at, material:text, castShadow:flag, 'sides?':x => Number.isInteger(x)&&x>=3, 'top?':num, 'faces?':oneOf('-x') };
// name and group say what a piece is to whoever edits the file. No code may go by them: that is what tags are for.
const PIECE={ ...SHAPE, name:text, group:text, 'tags?':many(text), 'motion?':{ kind:oneOf('tide','flame','spark','pillar','ember','sway','cloth'), phase:num, 'base?':num, 'x?':num, 'y?':num, 'top?':num, 'len?':num } };
const SPECTATOR={ ...SHAPE, crowd:{ seat:num, phase:num, part:oneOf('body','wing','flag'), 'duck?':flag } };
test('data: every arena has the fields the drawing reads, spelled as it reads them, and every piece a material that is there', () => { assert.ok(ARENAS.length>=8);
  for (const id of ARENAS) {
    const scene=read(`arenas/${id}/scene.json`), has=fs.existsSync(new URL(`../data/arenas/${id}/crowd.json`,import.meta.url)), crowd=has?read(`arenas/${id}/crowd.json`):null, known=TAGS[id]||[], found=new Set();
    assert.equal(amiss(scene,SCENE,id),''); if (crowd) assert.equal(amiss(crowd,CROWD,id+' crowd'),''); assert.ok(scene.floor in scene.materials,`${id}: no material ${scene.floor} for the floor`);
    for (const [name,m] of Object.entries(scene.materials)) assert.equal(amiss(m,MATERIAL,`${id} material ${name}`),'');
    const check=(p, kind, who) => amiss(p,kind,who)||(p.material in scene.materials?'':`${who} has no material ${p.material}`)||(p.shape==='box'||p.sides?'':`${who} is round and has no sides`);
    for (const [i,p] of scene.pieces.entries()) { for (const tag of p.tags||[]) found.add(tag); const bad=check(p,PIECE,`${id} piece ${i} (${p.name})`); if (bad) assert.fail(bad); }
    for (const [i,p] of (crowd?.pieces||[]).entries()) { const bad=check(p,SPECTATOR,`${id} spectator piece ${i}`); if (bad) assert.fail(bad); }
    assert.deepEqual([...found].sort(),[...known].sort(),`${id}: tags that nobody knows, or that are gone`); } });
// A weapon's mesh: v three numbers a corner, f three corners a triangle, c a colour of swatches for each triangle. tip: how far its point is from the right hand, in centimetres.
// A body's part has three corners of its own for each triangle; where its colour is -1 the picture of the face goes, and uv says which bit of it. Parts go by the name of their bone.
test('data: the weapons and the two fighters have whole meshes, and colours and bones that are there', () => {
  const models=read('weapons/models.json'), palette=read('palette.json'), skeleton=read('fighters/skeleton.json'), body=read('fighters/body.json'), one=x => x===1, some=x => !!x&&typeof x==='object';
  const isColour=n => Number.isInteger(n)&&n>=0&&n<palette.swatches.length, whole=(list, most) => list.every(n => Number.isInteger(n)&&n>=0&&n<most);
  for (const [file,kind,name] of [[models,{ schema:one, weapons:some },'models'],[palette,{ schema:one, swatches:many(text), shared:some, team:some },'palette'],[skeleton,{ schema:one, bones:many(text) },'skeleton'],[body,{ schema:one, shared:some, teams:some },'body']]) assert.equal(amiss(file,kind,name),'');
  for (const [team,own] of Object.entries(palette.team)) { const all={ ...palette.shared, ...own }; for (const swatch of palette.swatches) assert.ok(plain(all[swatch]),`${team} has no colour ${swatch}`); }
  for (const [id,w] of Object.entries(models.weapons)) { assert.equal(amiss(w,{ tip:num, v:many(num), f:many(num), c:many(num) },id),''); assert.ok(w.v.length%3===0&&w.f.length===w.c.length*3&&whole(w.f,w.v.length/3)&&w.c.every(isColour),id); }
  assert.equal(new Set(skeleton.bones).size,skeleton.bones.length); assert.deepEqual(Object.keys(body.teams).sort(),Object.keys(palette.team).sort());
  for (const [team,own] of Object.entries(body.teams)) { assert.deepEqual(Object.keys(own).filter(bone => bone in body.shared),[],`${team} has parts of its own that are shared too`);
    for (const [bone,part] of Object.entries({ ...body.shared, ...own })) { const name=`${team} ${bone}`; assert.ok(skeleton.bones.includes(bone),`${name}: no such bone`); assert.equal(amiss(part,{ v:many(num), c:many(num), uv:Array.isArray },name),'');
      assert.ok(part.v.length===part.c.length*9&&part.c.every(n => n===-1||isColour(n))&&part.uv.every(num)&&part.uv.length===part.c.filter(n => n<0).length*6,name); } } });
