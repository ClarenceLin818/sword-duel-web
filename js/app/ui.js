// The fight screen and the menu. Layout, wording and rules follow the game's menu design; the title and invite pages are new.
import { WEAPON_STATS, FIGHT_RULES, THROW_RULES, currentRound } from '../rules/sim.js';
import { WEAPONS, TOOLS } from '../definitions/catalog.js';
import { hasItem, countOf } from '../definitions/items.js';
import { TOOL_RULES } from '../rules/player-tools.js';
import { isNearGift } from '../engines/helping-hand.js';
import { effectBar } from '../rules/effects.js';
import { mobByName } from '../engines/mobs.js';
import { TUTORIAL_LESSONS } from './tutorial.js';
import { PLAYABLE_LEVELS } from '../engines/boss-levels.js';
import { JUMP_SPOTS } from '../definitions/jump-spots.js';
import { updateSoulsBar } from './souls-bar.js';
import { FACE, ENEMY_LOOKS } from '../drawing/view.js';
import { ARENA_CHOICES, TUNE, offers, levelSettings, weaponLabel } from './settings.js';
import { GUN_ICON, SPIN_ICON } from './menu/tool-icons.js';
import { MENU_TABS, GOD_TAB, createMenuPages } from './menu/menu-pages.js';
import { FightInspector } from './inspect.js';
import { LevelScreen } from './level-screen.js';
import { GAMEPAD_BUTTONS, MOUSE_BUTTONS, keyName } from './input.js';

const find = selector => document.querySelector(selector),
  makeElement = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  };
const LINES = Object.fromEntries(WEAPONS.map(weapon => [weapon.id, weapon.line]));
const isTouchScreen = () => matchMedia('(pointer:coarse)').matches;

export class UserInterface {
  // game: the game, with its state (mode, me, sim, net...) and the things the menu can ask it to do
  constructor(game) {
    this.G = game;
    this.open = true;
    this.path = ['title'];
    this.dev = 'key';
    this.capture = null;
    this.want = 0;
    this.seen = {};
    const bars = '<div class="hp"><div class="late"></div><div class="now"></div><u></u></div><div class="po"><i></i><i></i><u></u></div>';
    find('#foe').innerHTML = '<b></b>' + bars;
    find('#boss').innerHTML = `<div class="life"><b></b><output></output>${bars}</div>`;
    find('#boss').append(find('#boss .po'));
    for (const bar of document.querySelectorAll('.pal')) bar.insertAdjacentHTML('beforeend', bars);
    find('#you').innerHTML =
      `<div class="face"></div><div class="bars"><div class="who"><b></b><span class="pips">` +
      `<i></i><i></i><i></i></span><span class="pots" hidden>` +
      `<i></i><i></i><i></i><i hidden></i><kbd></kbd></span><span class="ven" hidden>` +
      `<svg viewBox="0 0 20 24" aria-hidden="true">` +
      `<path d="M10 1.5C13 7 17.5 11 17.5 15.5a7.5 7.5 0 0 1-15 0C2.500 11 7 7 10 1.500Z"/></svg><i><u></u></i><em>Poisoned</em></span>` +
      `<small class="bare" hidden>Unarmed</small></div>${bars}</div>` +
      `<div class="gun" data-tool="gun" hidden>${GUN_ICON}<u></u><b></b><kbd></kbd></div>` +
      `<div class="gun spin" data-tool="spin" hidden>${SPIN_ICON}<u></u><b></b><kbd></kbd></div>`;
    this.insp = new FightInspector(this);
    this.levelScreen = new LevelScreen(this);
    this.pages = createMenuPages(this);
    this.events();
    new ResizeObserver(() => this.fit()).observe(find('#stage'));
    this.fit();
    this.draw();
  }
  get S() {
    return this.G.S;
  }
  get over() {
    return this.G.mode !== 'title' && (this.G.left || this.G.sim.state.phase === 'over') && !this.G.passing;
  } // between two maps of a Run nothing is over
  when() {
    return this.G.sim.state.phase === 'over'
      ? 'next duel'
      : 'round ' +
          (this.G.sim.state.phase === 'count'
            ? currentRound(this.G.sim.state) + 1
            : this.G.sim.state.phase === 'end'
              ? currentRound(this.G.sim.state) + (this.G.sim.state.winner >= 0 ? 1 : 0)
              : currentRound(this.G.sim.state) + 1);
  }
  off(key) {
    const settings = this.S,
      behaviour = settings.beh,
      fights = behaviour === 'Full duel' || behaviour === 'Attack only';
    if (key === 'atk' || key === 'pause') return !fights;
    if (key === 'combo' || key === 'thrust') return !fights || settings.atk !== 'Any';
    if (key === 'react') return behaviour !== 'Full duel' && behaviour !== 'Parry only' && behaviour !== 'Dodge only';
    if (key === 'parry') return behaviour !== 'Full duel' && behaviour !== 'Parry only';
    if (key === 'dash') return behaviour !== 'Full duel' || settings.hold === 'On';
    return (key === 'blockc' || key === 'dodge') && behaviour !== 'Full duel';
  }
  choose(id) {
    const game = this.G,
      settings = this.S,
      name = weaponLabel(id),
      hand = game.mode === 'title' ? settings.wep : game.sim.state.fighters[game.me].weapon,
      had = settings.wep !== hand;
    settings.wep = id;
    game.save();
    game.changed();
    this.draw();
    if (game.mode === 'title') return this.toast(`You’ll hold ${name}.`);
    if (id === hand && !this.over && !game.sim.state.fighters[game.me].armed) {
      if (game.mode === 'ai') game.regain = true;
      return this.toast(game.mode === 'ai' ? `You have your ${name} back.` : `Your ${name} is on the floor. Walk over it to pick it up.`);
    }
    if (id === hand) return this.toast(had ? `You’re keeping ${name}.` : `You’re already holding ${name}.`);
    this.toast(
      game.mode === 'net' && game.fight.changesAtOnce
        ? this.over
          ? `You’ll hold ${name} in the next ${game.fight.word}.`
          : `You’ll hold ${name} as soon as you’re standing free.`
        : game.mode === 'ai'
          ? `${name} is yours as soon as you carry on.`
          : this.over
            ? `You’ll hold ${name} in the next duel.`
            : `You’ll hold ${name} from ${this.when()}. ${game.fight.opponentsFind} out then.`,
    );
  }
  info(id) {
    const numbersOf = id => {
        const attack = WEAPON_STATS[id].M.slash1;
        return [attack.travel, attack.hit, attack.damage, attack.posture * FIGHT_RULES.blockCost];
      },
      chosen = numbersOf(id),
      own = numbersOf(this.S.wep),
      lines = [
        ['Reach', value => (value - 1.8) / 1.2, value => value.toFixed(2) + ' m'],
        ['Speed', value => 0.4 / value, value => value.toFixed(2) + ' s'],
        ['Damage', value => value / 20, value => value],
        ['Posture on block', value => value / 40, value => value],
      ];
    find('#info').innerHTML =
      `<p>${LINES[id]}</p>` +
      lines
        .map(
          ([title, shareOf, write], i) =>
            `<div><span>${title}</span>` +
            `<i><b style="width:${shareOf(chosen[i]) * 100}%"></b><u style="left:${shareOf(own[i]) * 100}%"></u></i>` +
            `<output>${write(chosen[i])}</output></div>`,
        )
        .join('');
  }
  // ---------- rows ----------
  row(row) {
    const game = this.G,
      settings = this.S;
    if (row.make) return row.make();
    if (row.head) return makeElement('div', 'head', row.head);
    if (row.note) return makeElement('p', 'note' + (row.warn ? ' warn' : ''), row.note);
    if (row.link) return makeElement('div', 'row link', row.link);
    if (row.who) {
      const element = makeElement('div', 'row fix');
      if (row.dot) {
        const dot = makeElement('i', 'dot');
        dot.style.setProperty('--c', row.dot);
        element.append(dot);
      }
      element.append(makeElement('span', '', row.who), makeElement('span', 'cur', row.has));
      return element;
    }
    if (row.fix) {
      const element = makeElement('div', 'row fix');
      element.append(makeElement('span', '', row.t), makeElement('kbd', '', row.fix));
      return element;
    }
    if (row.text) {
      const element = makeElement('label', 'row'),
        input = makeElement('input');
      input.type = 'text';
      input.maxLength = 16;
      input.placeholder = 'Your friend sees this';
      input.value = settings[row.text];
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.oninput = () => {
        settings[row.text] = input.value.trim();
        game.save();
        game.changed();
      };
      element.append(makeElement('span', '', row.t), input);
      element.firstChild.style.flex = 'none';
      return element;
    }
    if (row.map != null) {
      const element = makeElement('button', 'row map'),
        picture = makeElement('img'),
        label = makeElement('span', '', ARENA_CHOICES[row.map][0]);
      label.append(makeElement('small', 'size', ARENA_CHOICES[row.map][2] + ' m across'));
      element.type = 'button';
      element.r = row;
      picture.src = 'img/' + ARENA_CHOICES[row.map][1];
      picture.alt = '';
      element.append(picture, label);
      if (row.on) label.append(makeElement('small', '', game.mode === 'title' ? 'Chosen' : 'Playing now'));
      if (row.no) element.setAttribute('aria-disabled', true);
      else
        element.onclick = () => {
          if (game.mode === 'title') {
            settings.map = row.map;
            game.save();
            game.apply();
            return this.draw();
          }
          if (row.on) return this.toast(`You’re already on ${ARENA_CHOICES[row.map][0]}.`);
          this.want = row.map;
          this.go('mapask');
        };
      return element;
    }
    if (row.wpn) {
      const element = makeElement('button', 'row wpn'),
        picture = makeElement('img');
      element.type = 'button';
      element.r = row;
      picture.src = `img/${row.wpn}_${ENEMY_LOOKS[game.sim.look(game.me)].team}.png`;
      picture.alt = '';
      element.append(makeElement('span', '', weaponLabel(row.wpn)));
      if (row.hand) element.append(makeElement('small', row.floor ? 'tag floor' : 'tag', row.floor ? 'On the floor' : 'In hand'));
      if (row.next)
        element.append(makeElement('small', 'tag next', game.mode === 'ai' || game.fight.changesAtOnce ? 'Next' : 'From ' + this.when()));
      element.append(picture);
      element.onclick = () => this.choose(row.wpn);
      element.onmouseenter = element.onfocus = () => this.info(row.wpn);
      return element;
    }
    const isOff = row.no || (row.k && this.off(row.k));
    if (row.f) {
      const element = makeElement('label', 'row'),
        input = makeElement('input'),
        output = makeElement('output', '', row.f(settings[row.k])),
        fill = () => input.style.setProperty('--p', ((input.value - row.a) / (row.b - row.a)) * 100 + '%');
      Object.assign(input, { type: 'range', min: row.a, max: row.b, step: row.st, value: settings[row.k], disabled: isOff });
      fill();
      if (isOff) element.setAttribute('aria-disabled', true);
      input.oninput = () => {
        this.set(row, +input.value);
        fill();
        output.textContent = row.f(input.value);
      };
      element.append(makeElement('span', '', row.t), input, output);
      element.r = row;
      return element;
    }
    const element = makeElement('button', 'row');
    element.type = 'button';
    element.r = row;
    element.append(makeElement('span', '', row.t));
    if (isOff) element.setAttribute('aria-disabled', true);
    if (row.o) {
      const value = makeElement('span', 'val'),
        less = makeElement('s', '', '‹'),
        more = makeElement('s', '', '›');
      less.dataset.d = -1;
      more.dataset.d = 1;
      value.append(less, makeElement('em', '', settings[row.k]), more);
      element.append(value);
      element.onclick = click => {
        if (!isOff) this.step(row, +(click.target.dataset.d || 1));
      };
    }
    if (row.key) {
      const bound = settings.keys[row.key][this.dev === 'pad' ? 1 : 0] || 'Not set',
        shown = this.capture === row.key ? 'Press a key…' : bound;
      element.append(makeElement('kbd', '', shown));
      element.onclick = () => {
        this.capture = row.key;
        this.draw();
      };
    }
    if (row.cur) element.append(makeElement('span', 'cur', row.cur));
    if (row.go) element.onclick = () => this.go(row.go);
    if (row.act && !isOff) element.onclick = row.act;
    return element;
  }
  items() {
    return [...find('#list').querySelectorAll('button.row:not([aria-disabled]),input:not(:disabled)')];
  }
  // at: a number focuses that item, otherwise the place is kept
  draw(at) {
    const game = this.G,
      ui = find('#ui'),
      list = find('#list'),
      isOver = this.over,
      isTitle = game.mode === 'title';
    if (isOver || isTitle) this.open = true;
    ui.classList.toggle('title', isTitle);
    ui.classList.toggle('menu-open', this.open);
    ui.classList.toggle('paused', this.open && game.mode === 'ai' && !isOver);
    find('#menu').hidden = !this.open;
    ui.style.setProperty(
      '--hud',
      ui.classList.contains('slim') || ui.classList.contains('touch') ? Math.min(1, this.S.hud / 100) : this.S.hud / 100,
    );
    if (!this.open) return;
    const hadFocus = list.contains(document.activeElement),
      focused = this.items().indexOf(document.activeElement),
      top = list.scrollTop,
      page = this.pages[this.path.at(-1)]();
    find('#ttl').textContent = page.h;
    find('#sub').textContent = page.sub || '';
    find('#sub').hidden = !page.sub;
    this.live();
    this.tabs();
    find('#menu').classList.toggle('wide', !!page.wide);
    find('#menu').classList.toggle('vow', this.path[0] === 'vow');
    find('#menu').classList.toggle('offer', ['offer', 'gitgud'].includes(this.path[0]));
    if (this.path[0] === 'offer' && this.asking !== game.offer) {
      this.asking = game.offer;
      game.askedAt = performance.now();
    }
    list.className = (page.big ? 'big' : '') + (page.rows.length > 7 && page.big ? ' many' : '');
    find('#info').hidden = !page.info;
    if (typeof page.info === 'function') page.info();
    else if (page.info) this.info(this.S.wep);
    list.replaceChildren(...page.rows.map(row => this.row(row)));
    const root = this.path.length < 2,
      canChange = page.rows.some(row => row.o || row.f),
      isFixed = root && (isOver || isTitle),
      isPad = this.dev === 'pad';
    find('#keys').replaceChildren(
      ...[
        ...(page.wide
          ? isPad
            ? []
            : [
                ['Wheel', 'Zoom'],
                ['Left mouse', 'Drag'],
              ]
          : [[isPad ? 'A' : 'Enter', 'Select']]),
        ...(isFixed ? [] : [[isPad ? 'B' : 'Esc', this.path[0] === 'vow' ? 'Menu' : root ? 'Close' : 'Back']]),
        ...(canChange ? [[isPad ? '◄ ►' : '← →', 'Change']] : []),
      ].map(([button, action]) => {
        const hint = makeElement('span');
        hint.append(makeElement('b', '', button), action);
        return hint;
      }),
    );
    if (at != null || hadFocus) {
      list.scrollTop = at != null ? 0 : top;
      this.focusAt(at ?? Math.max(0, focused));
    }
  }
  live() {
    const game = this.G,
      isOn = game.mode === 'net' && !this.over && game.sim.state.phase !== 'end' && this.path[0] !== 'vow',
      box = find('#live');
    if (box.hidden === isOn) box.hidden = !isOn;
    if (isOn)
      this.put('live', game.fight.word, word => {
        box.textContent = `The ${word} is still running. You can be hit.`;
      });
  }
  focusAt(i) {
    const items = this.items(),
      list = find('#list');
    if (!items.length) return;
    const item = items[(i + items.length) % items.length];
    if (item.type === 'text' && this.dev !== 'pad' && !this.moved) return find('#stage').focus({ preventScroll: true });
    item.focus({ preventScroll: true });
    const row = item.closest('.row'),
      top = row.offsetTop - list.offsetTop;
    if (top < list.scrollTop) list.scrollTop = i ? top - 40 : 0;
    else if (top + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + row.offsetHeight - list.clientHeight + 8;
  }
  // In a level the menu has three tabs.
  get all() {
    return this.G.god && this.G.fight.hasTabs ? [...MENU_TABS, GOD_TAB] : MENU_TABS;
  }
  get tabbed() {
    return this.open && this.G.fight.hasTabs && !this.over && this.path.length < 2 && this.all.some(([page]) => page === this.path[0]);
  }
  tabs() {
    const box = find('#tabs'),
      on = this.tabbed,
      pad = this.dev === 'pad';
    box.hidden = !on;
    if (!on) return;
    box.classList.toggle('five', this.all.length > 4);
    const hint = text => {
      const key = makeElement('kbd', '', text);
      key.hidden = this.dev === 'touch' || (isTouchScreen() && !pad);
      return key;
    };
    box.replaceChildren(
      hint(pad ? 'LB' : 'Q'),
      ...this.all.map(([page, title]) => {
        const button = makeElement('button', '', title);
        button.type = 'button';
        button.role = 'tab';
        button.tabIndex = -1;
        button.setAttribute('aria-selected', page === this.path[0]);
        button.onclick = () => {
          this.G.sound('menuselect');
          this.root(page);
        };
        return button;
      }),
      hint(pad ? 'RB' : 'E'),
    );
  }
  tab(direction) {
    if (!this.tabbed || this.capture) return;
    this.G.sound('menumove');
    const tabs = this.all;
    this.root(tabs[(tabs.findIndex(([page]) => page === this.path[0]) + direction + tabs.length) % tabs.length][0]);
  }
  // Opens the map, or closes it. Only the levels have one.
  chart() {
    const game = this.G;
    if (game.mode === 'title' || this.over) return;
    if (!game.fight.hasTabs) {
      if (!this.open) this.toast(`There’s a map in ${PLAYABLE_LEVELS.map(land => land.name).join(' and in ')}.`);
      return;
    }
    if (!this.open || this.path[0] !== 'chart') return this.root('chart');
    this.G.sound('menuback');
    this.close();
  }
  go(page) {
    this.path.push(page);
    this.draw(0);
  }
  root(page) {
    this.path = [page];
    this.look = { zoom: 1 };
    this.open = true;
    this.capture = null;
    this.draw(0);
  }
  show() {
    this.root(this.G.mode === 'title' ? 'title' : 'main');
  }
  close() {
    this.open = false;
    this.path = ['main'];
    this.capture = null;
    this.draw();
    find('#stage').focus({ preventScroll: true });
    this.G.resumed();
  }
  back() {
    this.G.sound('menuback');
    if (this.capture) {
      this.capture = null;
      return this.draw();
    }
    if (this.path[0] === 'offer') return this.over ? undefined : this.show(); // the question can't be closed either
    if (this.path[0] === 'vow') return this.show(); // to the menu, and from there back to the question
    if (this.path.length > 1) {
      const from = this.path.pop(),
        rows = this.pages[this.path.at(-1)]().rows.filter(row => !row.head && !row.note && !row.fix && !row.who && !row.link && !row.no),
        i = rows.findIndex(row => row.go === from || (from === 'mapask' && row.map === this.want));
      return this.draw(Math.max(0, i));
    }
    if (this.G.mode !== 'title' && !this.over) this.close();
  }
  shout(text, seconds = 4) {
    this.loud = [text, performance.now() + seconds * 1000];
  } // big letters, for so many seconds: 'what|and what about it'
  toast(text) {
    const box = find('#toast');
    box.textContent = text;
    box.hidden = false;
    clearTimeout(this.tt);
    this.tt = setTimeout(() => (box.hidden = true), 3500);
  }
  async copy() {
    try {
      await navigator.clipboard.writeText(this.G.link);
      this.toast(`Copied. Now send it to your friend${this.G.hostKind ? 's' : ''}.`);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(find('.row.link'));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      this.toast('Your browser wouldn’t copy it. The link is selected, so copy it yourself.');
    }
  }
  set(row, value) {
    const settings = this.S;
    settings[row.k] = value;
    if (TUNE.includes(row.k)) {
      settings.diff = 'Custom';
      const difficulty = [...find('#list').children].find(line => line.r?.k === 'diff');
      if (difficulty) difficulty.querySelector('em').textContent = 'Custom';
    }
    if (row.k === 'diff') Object.assign(settings, levelSettings(value));
    this.G.apply();
    if (row.k === 'rival') {
      const mob = mobByName(value);
      if (!offers(mob, 'beh', settings.beh)) settings.beh = 'Full duel';
      if (!offers(mob, 'atk', settings.atk)) settings.atk = 'Any';
      this.G.apply();
    }
    if (row.k === 'pvp' || row.k === 'boss' || row.k === 'rival') {
      this.G.changed();
      this.draw();
    }
    if (row.k === 'hud') find('#ui').style.setProperty('--hud', value / 100);
  }
  step(row, direction) {
    const i = row.o.indexOf(this.S[row.k]);
    this.set(row, row.o[i < 0 ? (direction > 0 ? 0 : row.o.length - 1) : (i + direction + row.o.length) % row.o.length]);
    this.draw();
  }
  bind(name) {
    const device = this.dev === 'pad' ? 1 : 0,
      keys = this.S.keys,
      action = this.capture,
      old = keys[action][device],
      isApart = other => ['Crouch', 'Interact'].includes(other),
      clash = Object.keys(keys).find(other => other !== action && keys[other][device] === name && !(isApart(other) && isApart(action)));
    if (clash) keys[clash][device] = old;
    keys[action][device] = name;
    this.capture = null;
    this.G.save();
    this.draw();
    this.toast(
      clash
        ? old
          ? `${name} was used for ${clash}, so the two have swapped.`
          : `${name} was used for ${clash}, which now has no button.`
        : `${action} is now ${name}.`,
    );
  }
  move(direction) {
    this.G.sound('menumove');
    const items = this.items(),
      i = items.indexOf(document.activeElement);
    this.moved = true;
    this.focusAt(i < 0 ? 0 : i + direction);
    this.moved = false;
  }
  side(direction) {
    const item = document.activeElement,
      row = item.closest?.('.row')?.r;
    if (!row || (row.k && this.off(row.k))) return;
    if (row.o) this.step(row, direction);
    else if (row.f) {
      direction > 0 ? item.stepUp() : item.stepDown();
      item.oninput();
    }
  }
  device(name) {
    if (this.dev !== name) {
      this.dev = name;
      if (this.open) this.draw();
    }
  }
  // ---------- keys, mouse and controller while the menu is open ----------
  events() {
    const list = find('#list');
    addEventListener('keydown', event => {
      if (this.G.loading) return;
      const typing = document.activeElement?.type === 'text';
      if ((event.ctrlKey || event.metaKey) && !this.capture) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        if (this.G.justLost()) return;
        this.device('key');
        return this.open ? this.back() : this.show();
      }
      if (this.capture) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return this.bind(keyName(event));
      }
      if (!typing && keyName(event) === this.S.keys.Map[0]) {
        event.preventDefault();
        this.device('key');
        if (!event.repeat) this.chart();
        return;
      }
      if (!this.open) return;
      if (typing && event.key === 'Enter') {
        event.preventDefault();
        return this.move(1);
      }
      const action = {
        ...(typing || !this.tabbed ? {} : { q: () => this.tab(-1), e: () => this.tab(1) }),
        ArrowUp: () => this.move(-1),
        ArrowDown: () => this.move(1),
        ...(typing
          ? {}
          : {
              w: () => this.move(-1),
              s: () => this.move(1),
              ArrowLeft: () => this.side(-1),
              ArrowRight: () => this.side(1),
              a: () => this.side(-1),
              d: () => this.side(1),
            }),
      }[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (action) {
        event.preventDefault();
        this.device('key');
        action();
      }
    });
    list.addEventListener(
      'mousedown',
      event => {
        if (!this.capture) return;
        event.preventDefault();
        event.stopPropagation();
        this.bind(MOUSE_BUTTONS[event.button]);
        if (event.button) return;
        const eat = click => {
          click.stopPropagation();
          click.preventDefault();
        };
        list.addEventListener('click', eat, { capture: true, once: true });
        setTimeout(() => list.removeEventListener('click', eat, true), 300);
      },
      true,
    );
    list.addEventListener(
      'click',
      event => {
        if (event.target.closest('button.row:not([aria-disabled])')) this.G.sound('menuselect');
      },
      true,
    );
    list.addEventListener('mousemove', () => {
      if (this.dev === 'pad') this.device('key');
    });
    find('#esc').onclick = () => this.show();
    addEventListener('mousedown', event => {
      if (event.button && !this.capture && MOUSE_BUTTONS[event.button] === this.S.keys.Map[0]) this.chart();
    });
    document.addEventListener('fullscreenchange', () => this.draw());
  }
  poll(pad) {
    if (!pad || this.G.loading) return;
    const pressed = pad.buttons.map(isPressed => isPressed.pressed),
      was = this.pressed || [],
      axes = pad.axes,
      now = performance.now(),
      isUp = pressed[12] || axes[1] < -0.6,
      isDown = pressed[13] || axes[1] > 0.6,
      isLeft = pressed[14] || axes[0] < -0.6,
      isRight = pressed[15] || axes[0] > 0.6,
      isNew = i => pressed[i] && !was[i],
      any = isUp || isDown || isLeft || isRight;
    this.pressed = pressed;
    if (pressed.some((isPressed, i) => isPressed && !was[i]) || any) this.device('pad');
    if (this.capture) {
      const i = pressed.findIndex((isPressed, i) => isPressed && !was[i] && i < GAMEPAD_BUTTONS.length);
      if (i === 9) this.back();
      else if (i === 10) this.toast('Left stick press is kept for sprinting.');
      else if (i >= 0) this.bind(GAMEPAD_BUTTONS[i]);
      return;
    }
    if (isNew(9)) return this.open ? this.G.mode !== 'title' && !this.over && this.close() : this.show();
    if (isNew(GAMEPAD_BUTTONS.indexOf(this.S.keys.Map[1]))) return this.chart();
    if (!this.open) return;
    if (isNew(0)) {
      const item = document.activeElement;
      if (isInList(item)) item.click();
      else this.move(1);
    }
    if (isNew(1)) this.back();
    if (isNew(4)) this.tab(-1);
    if (isNew(5)) this.tab(1);
    if (any) {
      if (!this.rep || now > this.rep) {
        this.rep = now + (this.rep ? 120 : 380);
        isUp ? this.move(-1) : isDown ? this.move(1) : isLeft ? this.side(-1) : this.side(1);
      }
    } else this.rep = 0;
  }
  // ---------- the fight screen, every frame ----------
  put(key, value, show) {
    if (this.seen[key] !== value) {
      this.seen[key] = value;
      show(value);
    }
  }
  bars(id, fighter, name, wins, face) {
    const box = find(id),
      part = selector => box.querySelector(selector),
      health = fighter.maxHealth ? (fighter.health / fighter.maxHealth) * 100 : fighter.health,
      posture = Math.min(100, fighter.maxPosture ? (fighter.posture / fighter.maxPosture) * 100 : fighter.posture);
    this.put(id + 'hp', health, () => {
      part('.now').style.width = part('.late').style.width = `calc(${health}% - ${health / 10}px)`;
    });
    this.put(id + 'po', Math.round(posture * 4) / 4, percent => {
      for (const i of box.querySelectorAll('.po i')) i.style.width = `calc(${percent / 2}% - ${percent >= 100 ? 5 : percent / 20}px)`;
      part('.po').className = 'po' + (percent >= 100 ? ' gone' : percent >= 75 ? ' hot' : '');
    });
    if (!part('.face')) return;
    this.put('face', FACE[face], number => {
      part('.face').style.backgroundPosition = `${((number % 4) * 100) / 3}% ${((number >> 2) * 100) / 3}%`;
    });
    this.put('name', name, text => {
      part('b').textContent = text;
    });
    this.put('wins', wins, won =>
      [...box.querySelectorAll('.pips i')].forEach((dot, i) => {
        dot.className = i < won ? 'on' : '';
      }),
    );
  }
  // Poison (effects.js): the bar beside your name fills with every dose. Once you are poisoned it shows how much longer that lasts.
  poison(you) {
    const ill = you.poisonLeft > 0,
      percent = Math.round(effectBar(you) * 200) / 2;
    this.put('ven', ill ? 2 : percent > 0 ? (percent >= 70 ? 1 : 0) : -1, value => {
      const box = find('#you .ven');
      box.hidden = value < 0;
      box.classList.toggle('hot', value === 1);
      box.classList.toggle('ill', value === 2);
      find('#ui').classList.toggle('ill', value === 2);
    });
    this.put('venk', percent, value => {
      find('#you .ven u').style.width = value + '%';
    });
  }
  pulse() {
    const box = find('#you .bare');
    box.classList.remove('pulse');
    void box.offsetWidth;
    box.classList.add('pulse');
  }
  // Your weapon while it isn't in your hand: the tag beside your name, and one over the weapon once it lies still.
  astray(view, you) {
    this.put('bare', !you.armed, value => {
      find('#you .bare').hidden = !value;
    });
    const tries = you.blockHeld ? (you.attackHeld ? 2 : 1) : 0;
    if (!you.armed && tries > (this.tries || 0)) this.pulse();
    this.tries = tries;
    const tag = find('#lost'),
      now = this.G.sim.state.fightTime,
      place =
        !you.armed && you.restAt >= 0 && now >= you.restAt && !this.G.left && !view.bonking()
          ? view.lost?.(this.G.sim.state, this.G.me)
          : null;
    this.put('lost', !!place, value => {
      tag.hidden = !value;
    });
    if (!place) return;
    this.put('lostw', you.weapon, weapon => {
      tag.firstChild.src = `img/l-${weapon}.png`;
    });
    const camera = view.cam.position,
      turn = Math.atan2(you.restX - camera.x, you.restZ - camera.z) - view.dir,
      off = !place.front || place.x < 0.05 || place.x > 0.95,
      side = off ? (Math.sin(turn) > 0 ? 'left' : 'right') : ''; // off screen it waits at the side you'd turn to
    this.put('lostc', side, value => {
      tag.className = value;
    });
    tag.style.left = (side === 'left' ? 0 : side === 'right' ? this.w : place.x * this.w) + 'px';
    tag.style.top =
      Math.max(side ? 102 : 140, Math.min(this.h - this.G.fight.lowestTag, place.front ? place.y * this.h : this.h / 2)) + 'px';
  }
  // A boss's bars don't float over him: his name and health are at the bottom centre, above the player's own, and his stagger bar is at the
  // top.
  // The number at the right of his name is the damage of the last hits together. It goes when he hasn't been hit for 1.5 s.
  // foe: the boss himself, whose bar the mode that is on asks for.
  boss(foe, name) {
    const { fighter, isOn } = this.G.fight.bossBar,
      shown = isOn ? fighter : 0;
    this.put('boss', shown, value => {
      find('#boss').hidden = !value;
      this.dealt = 0;
      this.struck = 0;
      this.was = foe.health;
    });
    if (!shown) return;
    this.bars('#boss', foe);
    this.put('bossname', name, text => {
      find('#boss b').textContent = text;
    });
    const now = performance.now();
    if (foe.health < this.was) {
      this.dealt = (now - this.struck < 1500 ? this.dealt : 0) + this.was - foe.health;
      this.struck = now;
    } else if (foe.health > this.was) this.dealt = 0;
    this.was = foe.health;
    this.put('dealt', now - this.struck < 1500 ? Math.round(this.dealt) : 0, damage => {
      find('#boss output').textContent = damage || '';
    });
  }
  // The spin attack and the shotgun beside your bars, or whatever else is in TOOLS. The dark part goes round until it is ready again.
  // sim: whose rules it follows, or null where there is none.
  weapon2(sim) {
    const player = sim?.p || {};
    for (const { id, key, name, mark } of TOOLS) {
      const own = hasItem(player, id);
      this.tool(id, key, name, own, own ? sim.loads(player, id) : 0, TOOL_RULES[id].load, `#you [data-tool=${id}]`, mark);
    }
  }
  tool(id, key, name, hasIt, wait, all, where, mark) {
    const box = find(where),
      pad = find(`#pads [data-a=${key}]`);
    this.put(id, !!hasIt, value => {
      box.hidden = !value;
      find('#ui').classList.toggle(mark, value);
    });
    if (!hasIt) return;
    this.put(id + 'key', this.key(key), text => {
      const keyBox = box.querySelector('kbd');
      keyBox.textContent = text;
      keyBox.hidden = !text;
    });
    this.put(id + 'wait', Math.ceil(wait * 20) / 20, left => {
      box.style.setProperty('--w', (left / all) * 360 + 'deg');
    });
    this.put(id + 'sec', Math.ceil(wait - 1e-6), seconds => {
      box.querySelector('b').textContent = seconds || '';
      pad.textContent = seconds ? `${name} ${seconds}` : name;
    });
    this.put(id + 'busy', wait > 0, value => {
      box.classList.toggle('busy', value);
      pad.classList.toggle('busy', value);
    });
  }
  // What the button for chests would do now, and the question of the Gods, which waits until the player stands where they begin again.
  gifts(sim, you) {
    const game = this.G,
      tutor = !!game.tutor,
      hasTools = game.fight.hasTools,
      what = !hasTools || game.left ? '' : isNearGift(you) && sim.state.phase === 'fight' ? 'Pick up the shotgun' : game.fight.offer;
    this.put('use', !this.open && what ? `${this.key('Interact')}|${what}` : '', text => {
      const box = find('#use'),
        [key, say] = text.split('|');
      box.hidden = !text;
      if (!text) return box.classList.remove('on');
      box.querySelector('kbd').textContent = key;
      box.querySelector('kbd').hidden = !key;
      box.querySelector('span').textContent = say;
    });
    this.put('gifted', hasTools && !tutor, value => {
      find('#ui').classList.toggle('gifted', value);
    });
    if (!hasTools || tutor) return this.weapon2(hasTools ? sim : null);
    game.fight.as(() => this.weapon2(sim));
    if (game.offer && !this.open && game.fight.asksNow) this.root('offer');
    if (!game.offer) this.asking = '';
  }
  grew(id) {
    this.fresh = { id, till: performance.now() + 400 };
    if (this.open) this.draw();
  } // a point was bought
  dip(on) {
    find('#dip').classList.toggle('on', on);
  } // the screen goes pale for a moment while the player is put back where they jumped
  empty(what) {
    const box = find(`#you [data-tool=${what || 'gun'}]`);
    box.classList.remove('no');
    void box.offsetWidth;
    box.classList.add('no');
  }
  // The button for something as the player knows it, or '' on a touch screen, which has buttons of its own.
  key(action) {
    return this.dev === 'touch' || (isTouchScreen() && this.dev !== 'pad') ? '' : this.S.keys[action][this.dev === 'pad' ? 1 : 0];
  }
  // The healing pots beside the player's name: p has so many full ones in the bag, out of most.
  flasks(player, most) {
    const full = countOf(player, 'pot');
    this.put('pots', [full, most, this.dev, this.S.keys.Heal].join(), () => {
      [...document.querySelectorAll('#you .pots i')].forEach((flask, number) => {
        flask.className = number < full ? 'on' : '';
        flask.hidden = number >= most;
      });
      const key = this.key('Heal');
      find('#you .pots kbd').textContent = key;
      find('#you .pots kbd').hidden = !key;
      find('#pads [data-a=Heal]').textContent = 'Heal ' + full;
    });
  }
  frame(view) {
    const game = this.G,
      state = game.sim.state,
      me = game.me,
      ui = find('#ui');
    if (game.mode === 'title') return;
    this.isLocked = view.aim.locked;
    const you = state.fighters[me],
      foe = state.fighters[game.foe],
      pals = game.pals,
      left = state.roundsWon[game.fight.side],
      colour = i => ENEMY_LOOKS[game.sim.look(i)].colour;
    const foeColour = game.fight.foeColour(colour);
    this.put('col', [me, colour(me), foeColour].join(), () => {
      for (const id of ['#you', '#lost']) find(id).style.setProperty('--c', colour(me));
      find('#foe').style.setProperty('--c', foeColour);
    });
    this.put('fname', game.fight.foeTitle, text => {
      find('#foe b').textContent = text;
    });
    this.score(colour);
    this.bars('#you', you, this.S.name || 'You', left, view.F[me].face || 'focus');
    this.poison(you);
    const bar = game.fight.bossBar;
    if (game.fight.canShowFoe) this.bars('#foe', foe);
    this.boss(state.fighters[bar.fighter], bar.name);
    const tools = game.fight.hasTools;
    this.put('isle', game.fight.isWide, isIt => ui.classList.toggle('isle', isIt));
    this.put('potted', tools, isIt => {
      ui.classList.toggle('potted', isIt);
      find('#you .pots').hidden = !isIt;
    });
    game.fight.showTools();
    this.gifts(game.sim, you);
    this.levelScreen.friends(colour);
    for (const [number, i] of pals.entries()) {
      this.bars('#pal' + number, state.fighters[i]);
      this.put('pc' + number, colour(i), colourNow => {
        find('#pal' + number).style.setProperty('--c', colourNow);
      });
      this.put('pn' + number, game.nameOf(i), text => {
        find('#pal' + number + ' b').textContent = text;
      });
    }
    this.put('low', you.health < 25 && you.health > 0 && state.phase === 'fight', isIt => ui.classList.toggle('low', isIt));
    this.insp.frame();
    this.astray(view, you);
    const now = performance.now();
    this.levelScreen.maps(view);
    updateSoulsBar(this, Math.min(0.1, (now - (this.drawnAt || now)) / 1000));
    this.drawnAt = now;
    this.levelScreen.grown();
    // The reticle: a ring in the middle of the screen, which is where attacks go, or a dot on the opponent's chest while locked on. Gold
    // when the next attack would reach. An arrow head means that attack would throw the weapon.
    const lock = view.aim.locked,
      to = Math.atan2(foe.x - you.x, foe.z - you.z),
      yaw = lock ? to : game.yaw(),
      aim = lock ? to : game.sim.sight(you, foe, yaw),
      prey = game.left || this.over ? -1 : game.sim.marked(me, lock && !game.fight.hasTargets ? you.facing : aim),
      distance = game.sim.dist(me),
      mark = lock ? view.spot(game.foe) : { x: 0.5, y: 0.5, front: true },
      on =
        mark.front &&
        !(lock && prey === game.foe) &&
        !game.left &&
        this.S.inspect !== 'On' &&
        (state.phase === 'fight' || state.phase === 'count') &&
        (lock || this.S.ret === 'On'),
      dot = find('#dot');
    const asPlayer = ask => game.fight.as(ask); // the rules measure from the player in place 0
    const side = to - aim,
      toss = asPlayer(() => game.sim.throws(you)),
      moves = WEAPON_STATS[you.weapon].M,
      sure = asPlayer(() => game.sim.kneels(you, foe, aim)),
      far = toss
        ? THROW_RULES[you.weapon].range
        : (!you.armed ? moves.punch : asPlayer(() => game.sim.rushing(you, yaw)) ? moves.sprintAttack : moves.slash1).travel,
      near =
        sure ||
        (foe.health > 0 &&
          distance <= far &&
          (toss ? Math.cos(side) > 0 && Math.abs(Math.sin(side) * distance) <= 0.5 : asPlayer(() => game.sim.aims(you, foe, aim))));
    // red in the middle: the shotgun or the spin attack is ready and would hit
    const shot = on && tools && asPlayer(() => game.sim.covers(yaw, lock));
    this.put('dot', [on, lock, near, toss, shot].join(), () => {
      dot.toggleAttribute('hidden', !on);
      dot.setAttribute(
        'class',
        [lock && 'lock', near && 'gold', near && !toss && 'reach', toss && 'toss', shot && 'shot'].filter(Boolean).join(' '),
      );
    });
    if (on) {
      dot.style.left = (lock ? mark.x * this.w : Math.max(90, Math.min(this.w - 90, mark.x * this.w))) + 'px';
      dot.style.top = (lock ? mark.y * this.h : Math.max(90, Math.min(this.h - 90, mark.y * this.h))) + 'px';
    }
    // The red circle on whoever an attack would now strike critically.
    const hot = prey >= 0 && view.middle(prey),
      crit = find('#crit');
    this.put('crit', !!hot && hot.front, isIt => {
      crit.toggleAttribute('hidden', !isIt);
    });
    if (hot?.front) {
      crit.style.left = hot.x * this.w + 'px';
      crit.style.top = hot.y * this.h + 'px';
      crit.style.setProperty('--far', Math.min(1.5, Math.max(0.6, 4.5 / view.above(prey).d)).toFixed(3));
    }
    // In the fight for the throne friends are enemies, who have bars as such.
    const mates = game.fight.allies,
      placed = [];
    for (const [id, i] of [
      ['#foe', game.foe],
      ['#pal0', pals[0]],
      ['#pal1', pals[1]],
      ['#pal2', pals[2]],
      ['#pal3', mates[0]],
      ['#pal4', mates[1]],
      ['#pal5', mates[2]],
    ].sort((one, other) =>
      one[1] == null || other[1] == null || one[1] === other[1]
        ? (one[1] == null) - (other[1] == null)
        : view.above(one[1]).d - view.above(other[1]).d,
    )) {
      const fighter = state.fighters[i],
        above = fighter && view.above(i),
        show =
          !!above &&
          !(fighter.isBoss && bar.isOn) &&
          game.fight.isBarShown(i, id === '#foe' && lock) &&
          fighter.health > 0 &&
          !game.left &&
          above.seen &&
          !view.bonking(i),
        marker = find(id);
      this.put(id + 'on', show, isIt => {
        marker.hidden = !isIt;
      });
      if (show) {
        marker.style.left = above.x * this.w + 'px';
        const far = Math.min(1, Math.max(0.75, 1 - (above.d - 8) * 0.04)),
          x = above.x * this.w,
          wide = (id === '#foe' ? 172 : 130) * far,
          tall = 58 * far;
        let y = Math.max(96, above.y * this.h); // someone standing behind another has their bars above the other's
        for (const placedBar of placed)
          if (Math.abs(placedBar.x - x) < (placedBar.wide + wide) / 2 && y > placedBar.y - placedBar.tall && y - tall < placedBar.y)
            y = placedBar.y - placedBar.tall;
        placed.push({ x, y, wide, tall });
        marker.style.top = y + 'px';
        marker.style.setProperty('--far', far.toFixed(3));
      }
    }
    // A question mark over everyone near who has just seen a player, who has heard somebody and hasn't seen them yet, or who searches
    // because of an ally. An exclamation mark from when he sees the body until he has looked at it, and while he follows an ally who is
    // after a player.
    const listening = game.fight.listening;
    [...document.querySelectorAll('.huh')].forEach((earMark, number) => {
      const i = listening[number],
        above = i === undefined ? null : view.above(i),
        show = !!above && above.seen && !this.open;
      this.put('huh' + number, show, isIt => {
        earMark.hidden = !isIt;
      });
      if (show) {
        const fighter = state.fighters[i];
        this.put(
          'huhs' + number,
          fighter.heardTime < 0 && fighter.startledTime < 0 && (fighter.alertTask < 4 || fighter.alertTask === 7) ? '!' : '?',
          isIt => {
            earMark.textContent = isIt;
          },
        );
        earMark.style.left = above.x * this.w + 'px';
        earMark.style.top = Math.max(150, above.y * this.h) + 'px';
      }
    });
    this.put('giant', tools, isIt => ui.classList.toggle('bossy', isIt));
    this.teach();
    this.put(
      'rnd',
      game.tutor
        ? `Lesson ${Math.min(TUTORIAL_LESSONS.length, game.tutor.at + 1)} of ${TUTORIAL_LESSONS.length}`
        : game.fight.showsRound
          ? 'Round ' + currentRound(state)
          : '',
      text => {
        find('#rnd').textContent = text;
        find('#rnd').hidden = !text;
      },
    );
    this.put(
      'tag',
      game.tutor
        ? 'Tutorial'
        : game.trial
          ? `${JUMP_SPOTS[game.trial.at].name}: ${JUMP_SPOTS[game.trial.at].hint}${this.dev === 'key' ? '. T again, N next' : ''}`
          : game.fight.tag(),
      text => {
        find('#tag').textContent = text;
        find('#tag').hidden = !text;
      },
    );
    const big = this.open
      ? ''
      : this.loud && performance.now() < this.loud[1] && tools
        ? this.loud[0]
        : game.tutor || game.trial
          ? ''
          : game.fight.announcement();
    this.put('say', big, text => {
      const [x, y, z] = text.split('|');
      find('#say').replaceChildren(
        ...(text ? [makeElement('b', '', x), makeElement('span', '', y), ...(z ? [makeElement('span', 'tip', z)] : [])] : []),
      );
    }); // as text, never as HTML: the names of other players are in it
    const slow = game.mode === 'net' && !game.left ? game.session.slow : -1;
    this.put('wait', slow, player => {
      find('#wait').hidden = player < 0;
      find('#wait span').textContent = `Waiting for ${game.names[player] || 'your friend'}…`;
    });
    this.put(
      'over',
      this.over +
        '/' +
        game.left +
        '/' +
        game.again +
        '/' +
        (this.over && game.fight.hasSeveral ? state.wantsRematch.join() + game.others.length + game.mates.length : ''),
      () => {
        if (this.over) {
          const asks = game.offer && game.fight.offersAfterFight && !game.left;
          if (asks) this.path = ['offer'];
          else if (!this.open || !['main', 'gitgud'].includes(this.path[0]) || game.left) this.path = ['main'];
          this.open = true;
          this.draw(this.path.length < 2 && this.dev !== 'touch' ? 0 : undefined);
        }
      },
    );
    this.put('down', game.fight.isWatching, isIt => {
      if (isIt)
        this.toast(
          'You’re down until the round ends. ' +
            (this.dev === 'pad' ? 'Flick the right stick' : this.dev === 'touch' ? 'Swipe sideways' : 'Move the mouse to the side') +
            ' to watch someone else.',
        );
    });
    if (this.open) this.live();
  }
  // The countdown of a round, who fights whom, and how to lock on for whoever has never done it.
  countdown(who) {
    const state = this.G.sim.state,
      number = Math.min(3, Math.ceil((FIGHT_RULES.count - state.phaseTime) / (FIGHT_RULES.count / 3))),
      key = this.dev === 'touch' || isTouchScreen() ? 'The Lock on button' : this.S.keys.Lock[this.dev === 'pad' ? 1 : 0] || 'Lock on';
    return `${number}|${who}${this.S.lockUsed === 'On' || this.isLocked ? '' : `|${key} locks onto your opponent`}`;
  }
  score(colour) {
    const sides = this.G.fight.score();
    this.put('score', sides.map(side => side.join() + colour(side[2])).join('|'), () => {
      const box = find('#score');
      box.hidden = !sides.length;
      box.replaceChildren(
        ...sides.map(([name, wins, i, hasLeft]) => {
          const side = makeElement('span', hasLeft ? 'out' : '', `${name} ${wins}`);
          side.style.setProperty('--c', colour(i));
          return side;
        }),
      );
    });
  }
  // The tutorial's card: what to do now, with the player's own buttons in it.
  teach() {
    const tutorial = this.G.tutor,
      lesson = !this.open && tutorial?.lesson,
      touch = this.dev === 'touch' || (isTouchScreen() && this.dev !== 'pad'),
      names = lesson
        ? [
            ...new Set(
              lesson.key.map(action =>
                touch
                  ? /Forward|Back|Left|Right/.test(action)
                    ? 'the stick'
                    : `the ${action === 'Lock' ? 'Lock on' : action} button`
                  : this.S.keys[action][this.dev === 'pad' ? 1 : 0],
              ),
            ),
          ]
        : [];
    const writeTask = () => {
      if (tutorial.passed >= 0) return 'Well done!';
      if (tutorial.failed >= 0) return tutorial.why;
      if (touch && lesson.touch) return lesson.touch;
      return lesson.text(names, touch ? 'touch' : this.dev === 'pad' ? 'pad' : 'key');
    };
    this.put('lesson', lesson ? `${lesson.title}|${writeTask()}|${tutorial.passed >= 0}` : '', text => {
      const box = find('#lesson'),
        [title, task, ok] = text.split('|');
      box.hidden = !text;
      box.classList.toggle('ok', ok === 'true');
      box.firstElementChild.textContent = title || '';
      box.lastElementChild.textContent = task || '';
    });
  }
  fit() {
    const st = find('#stage'),
      width = st.clientWidth,
      height = st.clientHeight,
      touch = matchMedia('(pointer:coarse)').matches,
      scale = Math.max(touch ? 0.55 : 0.7, Math.min(width / 1280, height / 720)),
      ui = find('#ui');
    this.w = width / scale;
    this.h = height / scale;
    ui.style.transform = `scale(${scale})`;
    ui.style.width = this.w + 'px';
    ui.style.height = this.h + 'px';
    ui.classList.toggle('slim', this.w < 900);
    ui.classList.toggle('mid', this.w >= 900 && this.w < 1240);
    ui.classList.toggle('touch', touch);
    find('#esc').textContent = touch ? 'Menu' : 'Esc\u2002Menu';
  }
}
const isInList = element => find('#list').contains(element);
