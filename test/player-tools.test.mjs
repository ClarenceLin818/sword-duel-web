// The players' tools (player-tools.js): every one of them keeps the common rules, whatever it does.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, pack, ARMS } from '../js/rules/sim.js'; import { TOOLS, needAll } from '../js/definitions/catalog.js'; import { TOOL, busy } from '../js/rules/player-tools.js'; import { ITEM, gives, takes } from '../js/definitions/items.js';
loadWeapons(); await needAll();
const { LANDS }=await import('../js/engines/boss-levels.js'), IDS=Object.keys(TOOL);
const game=(opts={}) => { const g=new LANDS[0].Sim({ seed:1, ...opts }); g.begin([0]); for (const id of IDS) gives(g.p,id); return g; }, press=id => pack({ tool:ITEM[id].no }), run=(g, n, i=pack({})) => { for (let k=0;k<n;k++) g.tick([i]); return g; };
const works=(g, id) => TOOL[id].kind==='arm'?g.p.trig>=0&&g.p.using===id:g.p.state==='attack'&&g.p.move===TOOL[id].move, waits=(g, id) => g.loads(g.p,id), clicks=g => g.events.filter(e => e.kind==='click').length;

test('tools: the list of the menus and the rules know the same ones, each with a button of its own', () => { assert.deepEqual(TOOLS.map(t => t.id).sort(),[...IDS].sort()); const keys=IDS.map(id => ITEM[id].no); assert.equal(new Set(keys).size,keys.length);
  for (const [id,T] of Object.entries(TOOL)) { assert.ok(T.load>0&&T.wait>0,id); if (T.kind==='arm') { assert.ok(T.at<T.free&&T.free<T.total,id); assert.equal(typeof game()[T.does],'function',id); } else for (const w of ['quillblade','broadwing','longbill']) assert.ok(ARMS[w].M[T.move],id); } });
test('tools: a press uses it, then it takes its time to be ready again, and a press before that only clicks', () => { for (const id of IDS) { const g=game(); run(g,2,press(id)); assert.ok(works(g,id),id); run(g,60); const left=waits(g,id); assert.ok(left>TOOL[id].load-1.1&&left<=TOOL[id].load,`${id}: ${left}`);
  run(g,120); assert.equal(clicks(g),0); run(g,2,press(id)); assert.equal(clicks(g),1,id); assert.ok(!works(g,id)); run(g,60*TOOL[id].load); assert.equal(waits(g,id),0); run(g,2,press(id)); assert.ok(works(g,id),id); } });
test('tools: not without having it, not in the air, not while another one is in use, and always ready in God mode', () => { for (const id of IDS) {
  { const g=game(); takes(g.p,id); run(g,3,press(id)); assert.ok(!works(g,id)&&!clicks(g),id); } { const g=game(); run(g,1,pack({ jump:true })); run(g,8); assert.ok(g.p.air>=0); run(g,3,press(id)); assert.ok(!works(g,id),id); }
  for (const other of IDS) if (other!==id) { const g=game(); run(g,2,press(other)); run(g,3,press(id)); assert.ok(works(g,other)&&!works(g,id),`${id} during ${other}`); }
  { const g=game({ god:true }); run(g,2,press(id)); run(g,120); assert.equal(waits(g,id),0,id); run(g,2,press(id)); assert.ok(works(g,id),id); } } });
test('tools: whatever stops the player before it works leaves it ready, and no attack comes out of a busy arm', () => { for (const id of IDS) { const g=game(); run(g,3,press(id)); g.set(g.p,'hit',{ from:'hitL', hitFor:.3 }); run(g,40); assert.equal(waits(g,id),0,id); assert.ok(!works(g,id)); if (TOOL[id].kind==='arm') { run(g,2,press(id)); assert.ok(busy(g.p)); run(g,3,pack({ attack:true })); assert.notEqual(g.p.state,'attack'); } } });
