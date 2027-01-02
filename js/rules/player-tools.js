// What a player can use besides the weapon in the hand, each on a button of its own: the shotgun, the spin attack, and whatever comes
// later. This file has the part they share; a tool itself is one entry in TOOL_RULES, and what it is called, its button and how long a
// player
// keeps it are in items.js, under the same name.
// All of them: a press is remembered for a moment, so that it also counts just before one can. They come in the middle of a combo or out of
// a block, but not in the air. After use they take a while to be ready again, and say so with a click if asked too early. In God mode they
// are always ready. Whatever stops the player before it worked leaves it ready.
// There are two kinds:
//   arm   the free arm does it while the player goes on walking: it comes up, does its work after at seconds, and is down again (trigger,
//   fires)
//   blow  an attack with the whole body: the move of that name in moves.js (blows)
import { STEP_SECONDS } from './sim.js';
import { ITEMS_BY_ID, hasItem, giveItem, inputAsksFor } from '../definitions/items.js';
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

// load: seconds until it is ready again. wait: how long a press is remembered. says: what its events carry. state: its place in the
// player's state: when it was asked for, whether the button is down, and when it is ready again.
export const TOOL_RULES = {
  // The shotgun, asked for by Clarence, after the prosthetic tools in Sekiro: it goes off from the left hand, also in the middle of a
  // combo, and never runs out. It hits everyone in a cone in front of the player, far metres long and arc to each side, whether they block
  // or not. damage is enough for the Scout Sergeant in one shot.
  // at: seconds from the button to the shot. free: when the player can do something else. total: when the arm is down again. pace: how fast
  // the player walks until free. turn: how fast they come round to where it points, radians a second. kick: metres a second backwards.
  // throws: how far a mob is thrown. does: what happens then, a method of the fight.
  gun: {
    kind: 'arm',
    damage: 50,
    posture: 40,
    far: 7,
    arc: ((28 / 3) * Math.PI) / 180,
    load: 10,
    at: 0.16,
    free: 0.42,
    total: 0.7,
    pace: 0.35,
    wait: 0.3,
    turn: 24,
    kick: 2.6,
    throws: 0.8,
    does: 'blast',
    state: { asked: 'itch', down: 'pulls', ready: 'ready' },
  },
  // The spin attack, asked for by Clarence in place of the shotgun in the chests: whoever has it can spin round three times with their
  // weapon, see SPIN_ATTACK in sim.js. The time until it is ready again counts from the first time round. armed: only with the weapon in
  // the hand.
  spin: {
    kind: 'blow',
    move: 'spinAttack',
    armed: true,
    load: 10,
    wait: 0.3,
    says: { what: 'spin' },
    state: { asked: 'spinItch', down: 'spins', ready: 'spinReady' },
  },
};

const LIST = Object.entries(TOOL_RULES),
  ARMS = LIST.filter(([, tool]) => tool.kind === 'arm'),
  BLOWS = LIST.filter(([, tool]) => tool.kind === 'blow');

// All of these ready to use and nobody using them. now: the fight's clock. which: only some of them.
export const toolsReady = (now, which = Object.keys(TOOL_RULES)) =>
  Object.assign(
    { fired: false, spun: true },
    ...which.map(id => {
      const { asked, down, ready } = TOOL_RULES[id].state;
      return { [asked]: -9, [down]: false, [ready]: now };
    }),
  );
// What a player remembers of them. trig: seconds since the arm began to come up, or -1. using: which tool is in it. point: where it points.
// turned: how far the player has come round to that. fired: it has worked. spun: the blow has been far enough to count.
export const freshToolState = (now, which) => ({ trig: -1, using: 'gun', turned: 0, point: 0, ...toolsReady(now, which) });
// The names of those fields, for what comes over the network.
export const TOOL_NUMBER_FIELDS = ['trig', 'turned', 'point', ...LIST.flatMap(([, tool]) => [tool.state.asked, tool.state.ready])],
  TOOL_FLAG_FIELDS = ['fired', 'spun', ...LIST.map(([, tool]) => tool.state.down)];
// He has just been given one: it is ready.
export const giveTool = (player, id, now) => {
  giveItem(player, id);
  player[TOOL_RULES[id].state.ready] = now;
};

// Is the arm still busy? No attack comes out before.
export const isToolArmBusy = fighter => fighter.trig >= 0 && fighter.trig < TOOL_RULES[fighter.using].free - 1e-6;

// For a fight, which has p (the player in question), god, handy (can they use anything now), say, set, points (where they point) and judge.
// Borrowed by the levels, the boss fights and the fight for the throne.
export const toolActions = {
  // Seconds until it is ready again.
  loads(player, id) {
    return this.god ? 0 : Math.max(0, player[TOOL_RULES[id].state.ready] - this.s.now);
  },
  // The buttons, before the fight sees them, and what the player can do meanwhile.
  wields(input) {
    for (const [id] of ARMS) input = this.trigger(input, id);
    for (const [id] of BLOWS) this.blows(input, id);
    return input;
  },
  // The button alone. True while they want to use it and it is ready.
  asks(input, id) {
    const player = this.p,
      now = this.s.now,
      tool = TOOL_RULES[id],
      fields = tool.state,
      left = this.loads(player, id),
      press = inputAsksFor(input, id);
    if (press && !player[fields.down] && hasItem(player, id)) {
      player[fields.asked] = now;
      if (left > tool.wait || (tool.armed && !player.armed)) {
        player[fields.asked] = -9;
        this.say('click', tool.says);
      }
    }
    player[fields.down] = press;
    return now - player[fields.asked] <= tool.wait && left <= 1e-6 && (!tool.armed || player.armed) && !(player.sip >= 0);
  },
  // In God mode the next use can follow while the arm is still up.
  trigger(input, id) {
    const player = this.p,
      tool = TOOL_RULES[id];
    if (player[tool.state.ready] === undefined) return input;
    const wants = this.asks(input, id),
      mine = player.trig >= 0 && player.using === id;
    if (
      player.trig >= 0
        ? mine && this.god && player.trig >= tool.free && player.state === 'free' && this.s.now - player[tool.state.asked] <= tool.wait
        : true
    ) {
      if (!wants || !this.handy()) return input;
      const up = player.trig >= 0;
      player[tool.state.asked] = -9;
      player.trig = up ? tool.at * 0.85 : 0;
      player.using = id;
      player.fired = false;
      player.turned = player.face;
      this.set(player, 'free', { queued: -9, want: '', clip: '', sprint: false, block: false, guardUntil: -9 });
      if (!up) this.say('raise', tool.says);
    } else if (!mine) return input;
    if (player.state !== 'free') {
      player.trig = -1;
      return input;
    }
    if (!player.held_) player.trig += STEP_SECONDS;
    if (player.trig < tool.free - 1e-6)
      return {
        ...input,
        attack: false,
        block: false,
        dash: false,
        roll: false,
        jump: false,
        sprint: false,
        forward: input.forward * tool.pace,
        side: input.side * tool.pace,
      };
    if (player.trig >= tool.total || input.block || input.sprint || input.attack) player.trig = -1;
    return input;
  },
  // Turns the player to where the arm points and lets it work. After everyone has moved, like the blades.
  fires(input) {
    const state = this.s,
      player = this.p;
    if (player.trig < 0 || player.state !== 'free') return;
    const tool = TOOL_RULES[player.using];
    if (player.trig < tool.free) {
      if (!player.fired) player.point = this.points(input);
      const most = tool.turn * STEP_SECONDS;
      player.turned += Math.max(-most, Math.min(most, wrap(player.point - player.turned)));
      player.face = player.turned;
    }
    if (player.fired || player.trig < tool.at - 1e-6) return;
    player.face = player.turned = player.point;
    player.fired = true;
    player[tool.state.ready] = state.now + tool.load;
    player.vx -= Math.sin(player.face) * tool.kick;
    player.vz -= Math.cos(player.face) * tool.kick;
    this[tool.does](tool);
  },
  blows(input, id) {
    const state = this.s,
      player = this.p,
      tool = TOOL_RULES[id];
    if (player[tool.state.ready] === undefined) return;
    const wants = this.asks(input, id),
      moveData = player.state === 'attack' && player.move === tool.move && this.judge(player.mark).move(player);
    if (moveData && !player.spun && player.t >= moveData.hit) {
      player.spun = true;
      player[tool.state.ready] = state.now + tool.load;
      return;
    }
    if (player.held_ || !wants || player.trig >= 0 || (moveData && player.t < moveData.guard) || !this.handy()) return;
    this.bound = -1;
    this.judge(player.mark).start(player, tool.move);
    Object.assign(player, { struck: 0, [tool.state.asked]: -9, spun: false, low: false, sprint: false });
    if (this.rival(player.mark)) this.say('swing', { move: tool.move, since: 0 });
  },
  rival(i) {
    return false;
  },
}; // is fighter i a friend one is fighting against, see kingdom.js
