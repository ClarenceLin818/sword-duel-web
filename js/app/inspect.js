// The inspect mode's panel: what each fighter is doing, which windows are open, why hits landed or missed, and the online delay.
import { WEAPON_STATS, DODGE_MOVES, PICKUP_TIMES, FIGHT_RULES, TICK_SECONDS } from '../rules/sim.js';
import { kitOf } from '../engines/boss.js';
import { RANGE_COLORS } from '../drawing/view.js';
import { describeEvent, attackName } from '../online/fight-log.js';
const sec = x => x.toFixed(2),
  SPEEDS = [1, 0.5, 0.25, 0.1];

// What a fighter is doing, as a bar: how long it lasts, where it is now, and the stretches that matter.
export function currentAction(sim, fighter) {
  const state = sim.state,
    held = state.fightTime - fighter.blockPressedAt;
  if (fighter.state === 'attack') {
    const attack = WEAPON_STATS[fighter.weapon].M[fighter.move],
      hit = attack.ahead ?? attack.hit,
      name = attackName(fighter.move).replace(/^(the|a) /, ''),
      empty = fighter.move === 'throw' || attack.punch;
    return {
      name: name[0].toUpperCase() + name.slice(1),
      t: fighter.stateTime,
      total: attack.total,
      parts: [
        [0, hit, RANGE_COLORS.wind],
        [hit, attack.end, RANGE_COLORS.hit],
        ...(empty ? [] : [[attack.guard, attack.total, RANGE_COLORS.guard]]),
      ],
    };
  } // nobody can block without a weapon
  if (DODGE_MOVES[fighter.state]) {
    const dash = DODGE_MOVES[fighter.state];
    return {
      name: { dash: 'Dash', roll: 'Roll', jump: 'Jump' }[fighter.state],
      t: fighter.stateTime,
      total: dash.total,
      parts: [...(dash.safe ? [[...dash.safe, RANGE_COLORS.safe]] : []), [dash.block, dash.total, RANGE_COLORS.guard]],
    };
  }
  if (fighter.state === 'pickup')
    return {
      name: 'Picking up the weapon',
      t: fighter.stateTime,
      total: PICKUP_TIMES.total,
      parts: [[PICKUP_TIMES.block, PICKUP_TIMES.total, RANGE_COLORS.guard]],
    };
  if (fighter.state === 'hit')
    return {
      name: 'Hit',
      t: fighter.stateTime,
      total: fighter.hitDuration,
      parts: [[fighter.hitGuardAfter, fighter.hitDuration, RANGE_COLORS.guard]],
    };
  if (fighter.state === 'recoil') return { name: 'Thrown back by a parry', t: fighter.stateTime, total: fighter.lockDuration, parts: [] };
  if (fighter.state === 'stagger')
    return { name: 'Staggered', t: fighter.stateTime, total: fighter.isBoss ? kitOf(fighter).spec.kneel : FIGHT_RULES.stagger, parts: [] };
  if (fighter.state === 'dead') return { name: 'Down', t: 0, total: 1, parts: [] };
  if (sim.guarding(fighter)) {
    const window = Math.max(0, fighter.parryWindow),
      total = 0.6;
    return {
      name: held <= window ? 'Block, can parry' : 'Block',
      t: Math.min(held, total),
      total,
      parts: [
        [0, window, RANGE_COLORS.parry],
        [window, total, RANGE_COLORS.guard],
      ],
    };
  }
  return { name: fighter.sprinting ? 'Sprint' : fighter.armed ? 'Free' : 'Unarmed', t: 0, total: 1, parts: [] };
}
export class FightInspector {
  constructor(ui) {
    this.ui = ui;
    this.lines = [];
    const box = (this.el = document.querySelector('#insp')),
      key = [
        ['wind', 'Winding up'],
        ['hit', 'Can hit'],
        ['guard', 'Can block'],
        ['parry', 'Can parry'],
        ['safe', 'Can’t be hit'],
      ];
    const legend = ([kind, title]) => `<span><i style="background:${RANGE_COLORS[kind]}"></i>${title}</span>`;
    box.innerHTML =
      '<div class="ctl"><button type="button"></button><button type="button">Step</button><button type="button"></button></div>' +
      '<div><div class="who2"><b></b><span></span></div><div class="line"><div></div><u></u></div><div class="nums"></div></div>'.repeat(
        2,
      ) +
      `<div class="key">${key.map(legend).join('')}</div>` +
      `<div class="nums net"></div><ol></ol>`;
    this.ctl = [...box.querySelectorAll('.ctl button')];
    this.rows = [...box.children].slice(1, 3);
    this.net = box.querySelector('.net');
    this.list = box.querySelector('ol');
    const acts = [() => this.pause(), () => this.step(), () => this.slower()];
    this.ctl.forEach((button, i) => {
      button.onclick = () => {
        acts[i]();
        document.querySelector('#stage').focus({ preventScroll: true });
      };
    });
    addEventListener('keydown', event => {
      const game = ui.G;
      if (ui.open || game.mode === 'title' || event.ctrlKey || event.metaKey || event.altKey) return;
      const pressed = event.key.toLowerCase(),
        bound = Object.values(game.S.keys).some(([name]) => name.toLowerCase() === pressed);
      if (bound) return;
      if (pressed === 'i' && !event.repeat) {
        game.S.inspect = game.S.inspect === 'On' ? 'Off' : 'On';
        game.apply();
      } else if (this.on && game.mode === 'ai') {
        if (pressed === 'p' && !event.repeat) this.pause();
        if (pressed === '.') this.step();
        if (pressed === ',' && !event.repeat) this.slower();
      }
    });
  }
  get on() {
    return this.ui.S.inspect === 'On';
  }
  pause() {
    this.ui.G.held = !this.ui.G.held;
  }
  step() {
    const game = this.ui.G;
    game.held = true;
    game.steps = 1;
  } // buttons pressed while paused count on this step
  slower() {
    const game = this.ui.G;
    game.speed = SPEEDS[(SPEEDS.indexOf(game.speed) + 1) % SPEEDS.length];
  }
  who(i) {
    return this.ui.G.fight.labelOf(i);
  }
  add(event) {
    const state = this.ui.G.sim.state;
    if (event.kind === 'round' || event.kind === 'map') this.lines = [];
    const text = describeEvent(event, i => this.who(i));
    if (!text) return;
    this.lines.unshift([sec(state.fightTime), text]);
    this.lines.length = Math.min(this.lines.length, 5);
    this.fresh = true;
  }
  frame() {
    const ui = this.ui,
      game = ui.G;
    ui.put('insp', this.on, isOn => {
      this.el.hidden = !isOn;
      this.fresh = true;
    });
    if (!this.on || ui.open) return;
    const sim = game.sim,
      state = sim.state,
      ai = game.mode === 'ai',
      distance = sim.dist(game.me);
    ui.put('ictl', ai + '/' + game.held + '/' + game.speed, () => {
      this.ctl[0].parentElement.hidden = !ai;
      this.ctl[0].textContent = game.held ? 'Resume' : 'Pause';
      this.ctl[0].classList.toggle('on', game.held);
      this.ctl[2].textContent = `Speed ${game.speed * 100}%`;
    });
    [game.me, game.foe].forEach((i, number) => {
      const fighter = state.fighters[i],
        row = this.rows[number],
        now = currentAction(sim, fighter),
        pc = value => ((100 * value) / now.total).toFixed(1) + '%',
        part = selector => row.querySelector(selector),
        attack = fighter.state === 'attack' && WEAPON_STATS[fighter.weapon].M[fighter.move];
      ui.put('iw' + number, this.who(i), text => {
        part('b').textContent = text;
      });
      ui.put(
        'in' + number,
        now.name + (['Free', 'Unarmed', 'Sprint', 'Down'].includes(now.name) ? '' : ` ${sec(now.t)} of ${sec(now.total)} s`),
        text => {
          part('span').textContent = text;
        },
      );
      ui.put('ib' + number, now.name + fighter.weapon + now.parts.map(part => part[1]).join(), () => {
        part('.line div').innerHTML = now.parts
          .map(([from, to, kind]) => `<i style="left:${pc(from)};width:${pc(to - from)};background:${kind}"></i>`)
          .join('');
      });
      part('.line u').style.left = pc(Math.min(now.t, now.total));
      const lock = Math.max(0, fighter.lockedUntil - state.fightTime),
        wait = Math.max(0, fighter.dodgeReadyAt - state.fightTime);
      ui.put(
        'ix' + number,
        `Health ${fighter.health}, posture ${Math.round(fighter.posture)} of ${sim.full(fighter)}` +
          (attack
            ? fighter.move === 'throw'
              ? `, flies ${attack.travel} m`
              : attack.sure
                ? ', can’t miss'
                : `, reach ${attack.reach.toFixed(2)} m`
            : lock > 0 && fighter.state !== 'stagger'
              ? `, can act in ${sec(lock)} s`
              : wait > 0 && !DODGE_MOVES[fighter.state]
                ? `, next dash in ${sec(wait)} s`
                : ''),
        text => {
          part('.nums').textContent = text;
        },
      );
    });
    const session = game.session,
      stats = session?.stats;
    ui.put(
      'inet',
      `${distance.toFixed(2)} m apart` +
        (ai || !session
          ? ''
          : `. Ping ${Math.round(session.rtt)} ms, ` +
            `your buttons act after ${Math.round(session.delay * TICK_SECONDS * 1000)} ms. ` +
            `Corrected for late buttons ${stats.rollbacks} times, by up to ${Math.round(stats.deepest * TICK_SECONDS * 1000)} ms.`),
      text => {
        this.net.textContent = text;
      },
    );
    if (this.fresh) {
      this.fresh = false;
      this.list.replaceChildren(
        ...this.lines.map(([time, now]) => {
          const li = document.createElement('li'),
            stamp = document.createElement('b');
          stamp.textContent = time;
          li.append(stamp, now);
          return li;
        }),
      );
    }
  }
}
