// The rules of fighting in words.
import { LEVEL_ENGINE_RULES } from '../../engines/level-rules.js';

export function howToPlayPage({ note, ui, settings, act, back }) {
  return () => ({
    h: 'How to play',
    big: 1,
    rows: [
      note(
        'Attack: tap up to three times in a row. Hold any of the three for a slower charged attack that hits much harder and can’t ' +
          'be blocked, only parried. It ends the combo.',
      ),
      note(
        'Lock on to an enemy and you always face them. Only with bosses the camera does that by itself. Without the lock you look ' +
          'around freely: attacks and blocks go where you look, shown by the small ring.',
      ),
      note(
        'Block: hold it to stop attacks, except those that flash yellow or red. Each one quickly fills your posture bar, the yellow ' +
          'one, and a full bar leaves you helpless for a moment.',
      ),
      note(
        'Parry: press block just before the hit lands. It costs you nothing, throws the attacker back, fills their posture bar and ' +
          'leaves them open: attack at once and your first hit is sure to land. A weapon that flashes yellow is about to land a ' +
          'charged attack: it goes through a block, but you can parry it. One that flashes red is about to land an attack you can’t ' +
          'block or parry: dodge it or get away.',
      ),
      note(
        'Critical strike: a full posture bar puts a fighter on one knee. Walk up and attack at once. It does the most damage of ' +
          'all, can’t miss, and nothing can hurt or stop you until it’s over.',
      ),
      note(
        'Backstab: attack from close behind an enemy who isn’t dodging, and it becomes a critical strike too. It doesn’t work on ' +
          'bosses, except the Scoutmaster. A red circle on an enemy means that attack would be a critical strike right now.',
      ),
      note(
        'Crouch, on Scout Island and in Orc Canyon: you’re slower, but your footsteps make no sound. Enemies hear any other step within ' +
          LEVEL_ENGINE_RULES.ears.near +
          ' metres, even behind them, and turn round a moment later. Attacking, blocking, dodging, jumping or sprinting makes ' +
          'you stand up.',
      ),
      note(
        'Dead allies, on Scout Island and in Orc Canyon: an enemy who sees a dead ally shows a !, goes to look at the body and then ' +
          'searches the ground around it. An enemy who sees an ally chasing you watches him, walks after him once he is ' +
          LEVEL_ENGINE_RULES.follow.from +
          ' metres away, and attacks once he sees you himself. Whoever spots you is startled for a moment before he comes for you. ' +
          'Enemies only take up their fighting stance once they have noticed one of these.',
      ),
      note(
        'Throw: hold block for a moment, then attack. ' +
          (ui.dev === 'touch' ? 'The Throw button does both. ' : '') +
          'It can be blocked and parried. Walk or roll over your weapon to pick it up. Until then you can only punch, and you can’t block.',
      ),
      note(
        'Attack during a sprint, dash, roll or jump for a different attack. The sprint attack reaches furthest, the dash attack is ' +
          'the quickest, and the jump attack hits hardest and goes on even if you’re hit. It can’t be blocked or parried.',
      ),
      note(
        'Dash and roll: for a moment nothing can hit you. A roll is safe for longer, but leaves you open afterwards. Jump clears ' +
          'low swings and thrusts.',
      ),
      note(
        'Sprint: tap a direction twice and hold it. You’re faster going forwards than backwards, and your posture doesn’t drain ' +
          'while you sprint.',
      ),
      note(
        'Being hit fills your posture bar too, and blocking the same attack fills it twice as much. Posture only drains while you ' +
          'aren’t blocking.',
      ),
      note(
        'Against several: a swing hits every enemy it touches until someone blocks or parries it. A guard only covers the half in ' +
          'front of you. ' +
          (ui.dev === 'touch'
            ? 'Swipe sideways'
            : ui.dev === 'pad'
              ? 'Flick the right stick'
              : 'Aim the mouse at another enemy, turn the wheel or press ' + (settings().keys.Switch[0] || 'the key you set for it')) +
          ' to lock on to ' +
          (ui.dev === 'touch' || ui.dev === 'pad' ? 'another enemy.' : 'them.'),
      ),
      act('Back', back),
    ],
  });
}
