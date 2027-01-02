// The Troll: a tall, stooping spearman, a quarter taller than a player. His size and moves; how he stands and fights is in
// troll-shared-moves.js, which the Troll Chieftain shares. No drawing and no rules here, only numbers.
import { trollMoves, THROW_TIMES } from './troll-shared-moves.js';
import { chargedThrowClip, chargedThrowTimes } from './troll-charged-throw.js';
export { valueAlong } from '../../../definitions/large-body.js';
export { THROW_TIMES };
export const CHARGED_THROW_TIMES = chargedThrowTimes(THROW_TIMES); // the same as THROW_TIMES, for the charged throw
export const BODY_SIZES = {
  hip: 0.9,
  spine: 1.01,
  shoulder: [0.255, 1.46, 0],
  neck: 1.49,
  headZ: 0.07,
  upper: 0.39,
  fore: 0.41,
  thigh: 0.46,
  shin: 0.42,
  hipX: 0.12,
  ankle: 0.07,
  tip: 1.3,
  butt: 0.62,
  mallow: 1.12,
  thick: 0.09,
  quiver: [0.05, 0.22, -0.17],
};
// upper, fore: arm lengths, the second up to the fist. tip, butt: how far the spear stands out before and behind the place where his right
// fist holds it. thick: how close the point has to come to hit. quiver: where the spears on his back are, on his chest.
const TROLL = trollMoves({
  id: 'troll',
  variant: 'trollspear',
  SCALE: 1.25,
  BODY:BODY_SIZES,
  backs: { stab: [0.05, 0.39], sweep: [0.02, 0.35], plunge: [0.1, 0.7] },
  more: ({ javelin }, HURT) => ({ heave: chargedThrowClip(javelin, THROW_TIMES, HURT.heave) }),
});
export const {
  SCALE:BODY_SCALE,
  STRIDE:STRIDE_LENGTH,
  MOVES: TROLL_MOVES,
  CLIPS: TROLL_CLIPS,
  bossPose,
  bossBones,
  bossSticks:weaponLines,
  bossStretch:attackStretch,
  bossWalk,
  mixPose:mixBossPoses,
  BLOWS:HIT_PLACES,
} = TROLL;
