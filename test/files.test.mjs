import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const text=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('index.html asks for every script by the current version', () => {
  const page=text('index.html'), v=/VERSION = (\d+)/.exec(text('js/net.js'))[1], map=JSON.parse(/importmap">([^<]*)</.exec(page)[1]).imports;
  for (const f of fs.readdirSync(new URL('../js/',import.meta.url))) if (f!=='main.js') assert.equal(map['./js/'+f],`./js/${f}?v=${v}`); assert.ok(page.includes(`js/main.js?v=${v}"`)&&page.includes(`css/style.css?v=${v}"`)&&map.three.endsWith('?v='+v)); });
