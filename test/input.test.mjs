import test from 'node:test'; import assert from 'node:assert/strict';
import { Input, DEFAULT_KEYS } from '../js/input.js';
const make=() => { const i=new Input(() => DEFAULT_KEYS); i.pad=() => i.fake||null; return i; };
test('a double tap on a direction sprints while the key is held', () => {
  const i=make(); i.press('W',0); assert.ok(!i.read().sprint); i.release('W'); i.press('W',240); assert.ok(i.read().sprint); assert.ok(i.read().sprint); i.press('D',400); assert.ok(i.read().sprint); i.release('W'); assert.ok(!i.read().sprint);
  const j=make(); j.press('W',0); j.release('W'); j.press('W',260); assert.ok(!j.read().sprint,'too slow');
  const k=make(); k.press('W',0); k.release('W'); k.press('D',60); k.release('D'); k.press('W',120); assert.ok(!k.read().sprint,'another key between');
  const l=make(); l.press('E',0); l.release('E'); l.press('E',60); assert.ok(!l.read().sprint,'not a direction');
  const m=make(); m.press('Up arrow',0); m.release('Up arrow'); m.press('Up arrow',60); assert.ok(m.read().sprint,'spare keys too'); });
test('a new double tap within one tick still counts as new', () => {
  const i=make(); for (const t of [0,100]) { i.release('W'); i.press('W',t); } assert.ok(i.read().sprint); for (const t of [200,300]) { i.release('W'); i.press('W',t); } assert.ok(!i.read().sprint); assert.ok(i.read().sprint); });
test('flicking the touch stick twice the same way sprints until it is let go', () => {
  const go=(a,b,t) => { const i=make(); i.tilt(...a,0); i.tilt(0,0,50); i.tilt(...b,t); return i; };
  const i=go([0,1],[.2,.95],150); assert.ok(i.read().sprint); i.tilt(1,0,300); assert.ok(i.read().sprint); i.tilt(0,0,400); assert.ok(!i.read().sprint);
  assert.ok(!go([0,1],[1,0],150).read().sprint); assert.ok(!go([0,1],[0,1],300).read().sprint); assert.ok(!go([0,.7],[0,1],150).read().sprint); });
test('pressing the left stick in while pushing it sprints', () => {
  const i=make(), pad=(y,p) => ({ axes:[0,y], buttons:Array.from({ length:12 },(_,n) => ({ pressed:n===10&&p })) }); i.fake=pad(-.6,true); assert.ok(i.read().sprint); i.fake=pad(-.6,false); assert.ok(i.read().sprint); i.fake=pad(0,false); assert.ok(!i.read().sprint);
  const j=make(); j.fake=pad(0,true); assert.ok(!j.read().sprint); });
test('opening or closing the menu forgets the last tap', () => { const i=make(); i.press('W',0); i.release('W'); i.clear(); i.press('W',100); assert.ok(!i.read().sprint); });
test('the touch Throw button holds block until a throw is ready, then attacks', () => {
  const i=make(); let ready=false; i.throw(() => ready); for (let n=0;n<20;n++) { const o=i.read(); assert.ok(o.block&&!o.attack); } ready=true; const o=i.read(); assert.ok(o.block&&o.attack); for (let n=0;n<5;n++) i.read(); const p=i.read(); assert.ok(!p.block&&!p.attack);
  const j=make(); j.throw(() => false); j.read(); j.press('V'); assert.ok(!j.read().block,'another move calls it off'); const k=make(); k.throw(() => false); for (let n=0;n<95;n++) k.read(); assert.ok(!k.read().block,'gives up'); });
