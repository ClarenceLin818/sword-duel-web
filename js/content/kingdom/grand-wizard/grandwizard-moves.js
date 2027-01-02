// The Grand Wizard's own moves. He has the Wizard's skeleton, robe and way of walking (wizard-moves.js), a little bigger, and in place of the fire he calls lightning and moves from one place to another in a flash.
// Metres, seconds, degrees, laid out like the moves there.
import { PLAIN, finished, reactions, bossSticks as sticks } from '../wizard/wizard-moves.js';
import { blows } from '../../../definitions/numbers.js';
const HURT=blows('grandwizard'); // damage and posture of every attack
export * from '../wizard/wizard-moves.js';
export const SCALE=1.15; // a head taller than a player
export const bossSticks=q => sticks(q,SCALE);
export { THROWN as CAST } from '../wizard/wizard-moves.js';

// The storm: he holds the staff up, and one after the other lightning strikes where the player stands. calls: when each spot is marked. falls: how much later it strikes there. ring: how close to the spot it hurts.
export const STORM={ calls:[.80,1.35,1.90], falls:.90, ring:1.30 };
// The flash. out: he is gone from here on. moves: he changes place, unseen. back: he is there again.
export const BLINK={ out:.36, moves:.48, back:.62 };
const { bolt, crook }=PLAIN, UP={ hand:[.27,.44,.14], staff:[5,86,0], off:[-.40,.36,.18], body:[-9,-10,0], hips:[0,-.03,-.03], head:[-16,0,.5] };
const pump=STORM.calls.map(t => t+.02); // with every call he thrusts the staff up once more
const storm={ name:'Lightning storm', side:'parryL', calls:STORM.calls, falls:STORM.falls, total:3.45, aim:.70, alarm:.75, ...HURT.storm, hits:STORM.calls.map(t => ({ at:+(t+STORM.falls).toFixed(3), end:+(t+STORM.falls+.08).toFixed(3), by:'none', ring:STORM.ring })), go:[[0,0],[1,0]], tracks:{
  hand:[[.22,.26,.10,.20],[.55,...UP.hand],...pump.flatMap(t => [[t-.14,.27,.38,.14],[t,.27,.50,.13],[t+.18,...UP.hand]]),[2.80,...UP.hand],[3.10,.22,.12,.24]],
  staff:[[.22,-4,66,0],[.55,...UP.staff],[2.80,...UP.staff],[3.10,-8,60,0]], hold:[[.16,0,.30,.8],[.30,.04,.30,0],[3.00,.02,.30,0],[3.28,0,.30,1]],
  off:[[.22,-.30,.12,.26],[.55,...UP.off],...pump.flatMap(t => [[t-.14,-.38,.28,.22],[t,-.44,.46,.14],[t+.18,...UP.off]]),[2.80,...UP.off],[3.10,-.30,.10,.22]],
  body:[[.24,6,-18,0],[.55,...UP.body],...pump.flatMap(t => [[t-.14,-3,-10,0],[t,-13,-10,0],[t+.18,...UP.body]]),[2.80,...UP.body],[3.12,8,-18,0]], hips:[[.26,0,-.09,0],[.55,...UP.hips],...pump.flatMap(t => [[t-.14,0,-.08,-.02],[t,0,.0,-.03],[t+.18,...UP.hips]]),[2.80,...UP.hips],[3.12,0,-.07,-.01]], head:[[.55,...UP.head],[1.92,-18,0,.9],[2.80,...UP.head],[3.10,-6,0,0]],
  left:[[.14,.42,-.15,.12,.05],[3.02,3.26,-.12,.17]], right:[[.30,.55,.16,-.12,.05],[3.16,3.38,.13,-.16]] } };
// The stream: he levels the staff with both hands and lightning pours out of it without a break. from, to: how long it flows. every: seconds between two times that it hurts whoever stands in it.
export const STREAM={ from:1.10, to:4.10, every:.30, damage:HURT.stream.damage };
const HELD={ hand:[.18,.05,.33], staff:[0,3,0], hold:[-.10,.32,1], body:[17,-20,0], hips:[0,-.13,-.02], head:[-14,0,.4] }, shudder=Array.from({ length:12 },(_,i) => STREAM.from+.12+i*.24); // it kicks in his hands as long as it flows
const stream={ name:'Lightning stream', side:'parryL', calls:true, total:5.10, aim:.80, alarm:1.05, damage:STREAM.damage, posture:0, hits:Array.from({ length:Math.round((STREAM.to-STREAM.from)/STREAM.every) },(_,i) => ({ at:+(STREAM.from+i*STREAM.every).toFixed(3), end:+(STREAM.from+(i+1)*STREAM.every).toFixed(3), by:'none' })), go:[[0,0],[1,0]], tracks:{
  hand:[[.30,.24,.20,.12],[.65,.22,.16,.14],[.95,...HELD.hand],...shudder.map((t,i) => [t,.18,.05+(i%2?.012:-.008),i%2?.30:.335]),[4.15,...HELD.hand],[4.55,.18,-.06,.26]],
  staff:[[.30,6,64,0],[.65,2,40,0],[.95,...HELD.staff],[4.15,...HELD.staff],[4.55,-4,22,0]], hold:[[.30,0,.30,1],[.95,...HELD.hold],[4.15,...HELD.hold],[4.60,0,.30,1]],
  body:[[.30,-3,-30,2],[.65,-2,-34,2],[.98,...HELD.body],...shudder.map((t,i) => [t,i%2?15:18,-20,i%2?1:-1]),[4.15,...HELD.body],[4.55,20,-20,0]], hips:[[.60,0,-.08,-.10],[.98,...HELD.hips],[4.15,...HELD.hips],[4.60,0,-.12,-.03]], head:[[.60,-6,0,.3],[.98,...HELD.head],[1.20,-14,0,.9],[4.10,-14,0,.9],[4.55,4,0,.6]],
  left:[[.62,.92,-.15,.32,.07],[4.62,4.88,-.12,.17]], right:[[.20,.46,.17,-.30,.05],[4.72,4.98,.13,-.16]] } };
// He draws himself in, raps the floor with the foot of his staff and is gone. At the other end he stands up out of the same crouch.
const LOW={ hand:[.17,.10,.24], staff:[0,87,0], hold:[.02,.26,1], body:[22,-8,0], hips:[0,-.17,.01], head:[10,0,.2] };
const blink={ name:'Teleport', side:'parryL', calls:true, props:true, total:1.10, aim:0, chain:.92, ...HURT.blink, hits:[{ at:1.0, end:1.01, by:'none' }], go:[[0,0],[1,0]], tracks:{
  hand:[[.16,.20,.30,.22],[.30,...LOW.hand],[.64,...LOW.hand],[.86,.18,.06,.26]], staff:[[.16,2,86,0],[.30,...LOW.staff],[.64,...LOW.staff],[.88,-8,66,0]], hold:[[.16,-.04,.28,1],[.30,...LOW.hold],[.64,...LOW.hold],[.90,0,.30,1]],
  body:[[.16,-4,-14,0],[.30,...LOW.body],[.64,...LOW.body],[.88,2,-18,0]], hips:[[.16,0,-.01,0],[.30,...LOW.hips],[.64,...LOW.hips],[.88,0,-.03,0]], head:[[.16,-8,0,.3],[.30,...LOW.head],[.64,...LOW.head],[.86,-10,0,.3]] } };
// One and a half times the Wizard's damage.
export const GRAND_MOVES=finished({ zap:{ ...bolt, name:'Lightning bolt', ...HURT.zap }, scepter:{ ...crook, name:'Staff blow', ...HURT.scepter }, storm, stream, blink },SCALE);
export const GRAND_CLIPS=reactions(SCALE);
