// The Troll: a tall, stooping spearman, a quarter taller than a player. His size and moves; how he stands and fights is in troll-shared-moves.js, which the Troll Chieftain shares. No drawing and no rules here, only numbers.
import { hunter, THROWN } from './troll-shared-moves.js';
import { heaved, heaving } from './troll-charged-throw.js';
export { along } from '../../../definitions/large-body.js';
export { THROWN };
export const HEAVED=heaving(THROWN); // the same as THROWN, for the charged throw
export const BODY = { hip:.90, spine:1.01, shoulder:[.255,1.46,0], neck:1.49, headZ:.07, upper:.39, fore:.41, thigh:.46, shin:.42, hipX:.12, ankle:.07, tip:1.30, butt:.62, mallow:1.12, thick:.09, quiver:[.05,.22,-.17] };
// upper, fore: arm lengths, the second up to the fist. tip, butt: how far the spear stands out before and behind the place where his right fist holds it. thick: how close the point has to come to hit. quiver: where the spears on his back are, on his chest.
const HE=hunter({ id:'troll', variant:'trollspear', SCALE:1.25, BODY, backs:{ stab:[.05,.39], sweep:[.02,.35], plunge:[.10,.70] }, more:({ javelin },HURT) => ({ heave:heaved(javelin,THROWN,HURT.heave) }) });
export const { SCALE, STRIDE, MOVES:TROLL_MOVES, CLIPS:TROLL_CLIPS, bossPose, bossBones, bossSticks, bossStretch, bossWalk, mixPose, BLOWS }=HE;
