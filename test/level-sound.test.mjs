import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readdirSync } from 'node:fs';
import { soundPartAt, createLevelSound } from '../js/sound/level-sound.js'; import { PLAYABLE_LEVELS } from '../js/engines/boss-levels.js'; import { SOUND_PLANS } from '../js/definitions/registry.js';
import { urlOf } from '../tools/scripts.mjs'; import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts(); for (const id of ['isle','canyon','kingdom','castle']) await import(urlOf(id+'-sound'));
const at=f => new URL('../sounds/level/'+f,import.meta.url), files=P => [...Object.keys(P.loops).map(k => 'bed-'+k),...P.singles.flatMap(o => o.files),...Object.values(P.phrases).map(k => 'phrase-'+k)];

test('every plan belongs to a level, has all its files, and no file is left over',() => { const used=new Set();
  for (const id in SOUND_PLANS) { assert.ok(PLAYABLE_LEVELS.some(l => l.id===id),id); for (const f of files(SOUND_PLANS[id])) { assert.ok(existsSync(at(f+'.mp3')),f); used.add(f+'.mp3'); } const names=SOUND_PLANS[id].parts.map(p => p[0]); for (const o of SOUND_PLANS[id].singles) for (const k of o.parts||[]) assert.ok(names.includes(k),k); }
  assert.deepEqual(readdirSync(at('.')).filter(f => !used.has(f)),[]); });

// An audio device that only keeps time and counts.
const device=() => { const live=new Set(), param=() => ({ value:0, setTargetAtTime(v) { this.value=v; } }), node=() => ({ gain:param(), pan:param(), connect(x) { return x; } });
  const ctx={ currentTime:0, live, createGain:node, createStereoPanner:node, decodeAudioData:async d => d, createBufferSource() { const s={ ...node(), playbackRate:param(), start() { live.add(s); }, stop() { live.delete(s); } }; return s; } }; return ctx; };
test('a phrase plays soon after coming into a part, stops when an enemy notices the player, and boss fights silence everything',async t => {
  t.mock.method(globalThis,'fetch',async () => ({ ok:true, arrayBuffer:async () => ({}) })); const ctx=device(), heard=[], L=createLevelSound(ctx,{},{},new URL('file:///x/'),{ onPhrase:n => n&&heard.push(n) }), me={ x:30, z:0, yaw:0 };
  const run=async (s, how) => { for (let i=0;i<s*10;i++) { ctx.currentTime+=.1; L.frame('castle',me,how); if (i%5===0) await new Promise(r => setImmediate(r)); } };
  assert.equal(soundPartAt(SOUND_PLANS.castle,30,0),'village'); await run(8); assert.deepEqual(heard,['village']); assert.equal(L.playing,'village'); await run(.1,{ noticed:true }); assert.equal(L.playing,'');
  await run(60,{ noticed:true }); assert.equal(heard.length,1); me.x=70; await run(12); assert.deepEqual(heard,['village','bridge']); await run(.1,{ boss:true }); assert.equal(L.playing,''); await run(30,{ boss:true }); assert.equal(heard.length,2); L.frame('',null); assert.equal(L.part,''); });
