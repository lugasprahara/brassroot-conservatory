// main.js — wiring: input, screen flow and the run's journey room to room.
// render.js draws, combat.js fights; this file decides what happens next when
// a card is clicked, a room is entered, or a merchant is paid.

import { cardDef, cardPrice, makeCard, rollRewardCard } from './cards.js';
import { endPlayerTurn, playCard, startCombat, telegraphIntent } from './combat.js';
import { makePest } from './enemies.js';
import { rollEvent } from './map.js';
import { renderGame } from './render.js';
import {
  addRelic, gainGold, hasRelic, healGardener, newRun, rollRelic,
} from './state.js';
import { setMuted, sounds } from './audio.js';
import { applyShotScene } from './shots.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
let seed = Number(params.get('seed')) || Math.floor(Math.random() * 900000) + 100000;
let G = newRun(seed);
let fxTimer = null;
let toastTimer = null;

if (shotName) document.body.classList.add('shot');

function render() {
  stage.innerHTML = renderGame(G);
  fitStageToWindow();
}

// The 1280x720 stage scales to fit any desktop window, letterboxed.
function fitStageToWindow() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStageToWindow);

function showToast(message) {
  G.toast = message;
  sounds.error();
  render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { G.toast = ''; render(); }, 1600);
}

// Floating numbers live briefly, then the stage re-renders clean.
function scheduleFxClear() {
  clearTimeout(fxTimer);
  fxTimer = setTimeout(() => {
    if (G.combat) G.combat.fx = [];
    render();
  }, 1550);
}

// ---- run flow ----------------------------------------------------------------

function beginRun() {
  const muted = G.muted;
  G = newRun(seed);
  G.muted = muted;
  setMuted(muted);
  G.screen = 'map';
  sounds.reward();
  render();
}

function enterRoom(floor, index) {
  const room = G.map.floors[floor][index];
  room.visited = true;
  G.position = { floor, index };
  G.floor = floor;
  sounds.select();
  if (room.kind === 'battle' || room.kind === 'elite' || room.kind === 'boss') {
    startCombat(G, room.kind);
    G.screen = 'combat';
  } else if (room.kind === 'rest') {
    G.screen = 'rest';
  } else if (room.kind === 'shop') {
    openShop();
    G.screen = 'shop';
  } else if (room.kind === 'event') {
    G.event = { def: rollEvent(G.rng), outcome: '' };
    G.screen = 'event';
  }
  render();
}

function backToMap() {
  G.screen = 'map';
  G.reward = null;
  G.shop = null;
  G.event = null;
  render();
}

// After a won fight: gold, maybe a relic, and the three-card choice.
function awardVictory() {
  const C = G.combat;
  const kind = C.kind;
  G.stats.battles += 1;
  if (kind === 'elite') G.stats.elites += 1;
  if (kind === 'boss') {
    G.won = true;
    G.screen = 'end';
    sounds.victory();
    render();
    return;
  }
  let gold = kind === 'elite'
    ? 55 + Math.floor(G.rng() * 30)
    : 22 + Math.floor(G.rng() * 18) + G.floor * 2;
  if (hasRelic(G, 'goldenTrowel')) gold = Math.round(gold * 1.25);
  gainGold(G, gold);
  // Sunlight through the panes knits a little brass after every fight;
  // the moss cloak knits more.
  const healed = healGardener(G, 3 + (hasRelic(G, 'mossCloak') ? 4 : 0));
  let relic = null;
  if (kind === 'elite') {
    relic = rollRelic(G);
    if (relic) addRelic(G, relic);
  }
  const cards = [];
  const seen = new Set();
  while (cards.length < 3) {
    const id = rollRewardCard(G.rng, kind === 'elite' ? 0.08 : 0);
    if (seen.has(id)) continue;
    seen.add(id);
    cards.push(makeCard(id));
  }
  G.reward = { gold, healed, relic, cards };
  G.screen = 'reward';
  sounds.reward();
  render();
}

function defeat() {
  G.won = false;
  G.screen = 'end';
  sounds.defeat();
  render();
}

// Called after any combat action that might have ended the fight; the short
// pause lets the final damage numbers land before the screen changes.
function settleCombat() {
  render();
  scheduleFxClear();
  if (!G.combat || !G.combat.over) return;
  const won = G.combat.won;
  setTimeout(() => { if (won) awardVictory(); else defeat(); }, shotName ? 0 : 1250);
}

// ---- shop --------------------------------------------------------------------

function openShop() {
  const cards = [];
  const seen = new Set();
  while (cards.length < 4) {
    const id = rollRewardCard(G.rng, 0.04);
    if (seen.has(id)) continue;
    seen.add(id);
    cards.push({ card: makeCard(id), price: cardPrice(id, G.rng), sold: false });
  }
  const relic = rollRelic(G);
  G.shop = {
    cards,
    relic,
    relicPrice: 160 + Math.floor(G.rng() * 50),
    relicSold: false,
    removePrice: 75,
    removeUsed: false,
  };
}

// ---- event helpers -------------------------------------------------------------

const helpers = {
  gainRandomCard() {
    G.deck.push(makeCard(rollRewardCard(G.rng)));
  },
  upgradeRandomCard() {
    const plain = G.deck.filter((c) => !c.upgraded);
    if (plain.length) plain[Math.floor(G.rng() * plain.length)].upgraded = true;
  },
  gainRandomRelic() {
    const relic = rollRelic(G);
    if (relic) addRelic(G, relic);
    else gainGold(G, 60);
  },
  // Exposed for shots.js so screenshot scenes use the real flow.
  enterRoom, awardVictory, openShop, beginRun,
  // Start a real fight, then swap in a chosen cast of pests (screenshot scenes
  // and playtests want a known stage; the fight itself is the genuine engine).
  startCombatWith(run, kind, pestIds) {
    startCombat(run, kind);
    run.combat.enemies = pestIds.map((id) => {
      const pest = makePest(id, run.rng, 0);
      telegraphIntent(run, pest);
      return pest;
    });
    run.combat.fx = [];
    run.combat.log = [];
  },
  setSeed(value) { seed = value; },
};

// ---- actions -------------------------------------------------------------------

const actions = {
  'start-run': () => beginRun(),
  'restart-run': () => {
    seed = Math.floor(Math.random() * 900000) + 100000;
    G = newRun(seed);
    render();
  },
  'reroll-seed': () => {
    seed = Math.floor(Math.random() * 900000) + 100000;
    G = newRun(seed);
    sounds.select();
    render();
  },
  'enter-room': (arg) => {
    const [floor, index] = arg.split(':').map(Number);
    enterRoom(floor, index);
  },
  'click-card': (arg) => clickHandCard(Number(arg)),
  'target-pest': (arg) => {
    const C = G.combat;
    if (C.selected === null) return;
    const result = playCard(G, C.selected, Number(arg));
    if (!result.ok) return showToast(result.reason);
    sounds.attack();
    settleCombat();
  },
  'end-turn': () => {
    if (G.screen !== 'combat' || G.combat.over) return;
    sounds.endTurn();
    endPlayerTurn(G);
    if (G.hp < G.maxHp) { /* hurt sound handled by fx below */ }
    if (G.combat.fx.some((fx) => fx.uid === 'player' && fx.amount > 0)) sounds.hurt();
    settleCombat();
  },
  'take-reward-card': (arg) => {
    const card = G.reward.cards[Number(arg)];
    G.deck.push(makeCard(card.id, card.upgraded));
    sounds.coin();
    backToMap();
  },
  'skip-reward': () => backToMap(),
  'rest-heal': () => {
    healGardener(G, Math.floor(G.maxHp * 0.3));
    sounds.heal();
    backToMap();
  },
  'rest-upgrade': () => { G.overlay = 'upgrade'; render(); },
  'buy-card': (arg) => {
    const offer = G.shop.cards[Number(arg)];
    if (offer.sold) return;
    if (G.gold < offer.price) return showToast('Not enough gold.');
    G.gold -= offer.price;
    offer.sold = true;
    G.deck.push(makeCard(offer.card.id, offer.card.upgraded));
    sounds.coin();
    render();
  },
  'buy-relic': () => {
    if (G.gold < G.shop.relicPrice) return showToast('Not enough gold.');
    G.gold -= G.shop.relicPrice;
    addRelic(G, G.shop.relic);
    G.shop.relicSold = true;
    sounds.reward();
    render();
  },
  'buy-remove': () => {
    if (G.gold < G.shop.removePrice) return showToast('Not enough gold.');
    G.overlay = 'remove';
    render();
  },
  'leave-shop': () => backToMap(),
  'event-choice': (arg) => {
    const choice = G.event.def.choices[Number(arg)];
    G.event.outcome = choice.apply(G, helpers);
    sounds.heal();
    render();
  },
  'leave-event': () => backToMap(),
  'open-deck': () => { G.overlay = 'deck'; sounds.select(); render(); },
  'close-overlay': () => { G.overlay = null; render(); },
  'pick-upgrade': (arg) => {
    G.deck[Number(arg)].upgraded = true;
    G.overlay = null;
    sounds.reward();
    if (G.screen === 'rest') backToMap(); else render();
  },
  'pick-remove': (arg) => {
    G.deck.splice(Number(arg), 1);
    G.gold -= G.shop.removePrice;
    G.shop.removeUsed = true;
    G.overlay = null;
    sounds.coin();
    render();
  },
  'toggle-mute': () => {
    G.muted = !G.muted;
    setMuted(G.muted);
    render();
  },
};

function clickHandCard(index) {
  const C = G.combat;
  if (!C || C.over) return;
  const card = C.hand[index];
  if (!card) return;
  const def = cardDef(card);
  if (def.cost > C.energy) return showToast('Not enough Energy for that card.');
  if (def.target === 'enemy') {
    C.selected = C.selected === index ? null : index;
    sounds.select();
    render();
    return;
  }
  const result = playCard(G, index);
  if (!result.ok) return showToast(result.reason);
  if (def.type === 'attack') sounds.attack();
  else if (def.fx.block) sounds.block();
  else sounds.playCard();
  settleCombat();
}

stage.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  // Clicking the overlay backdrop closes it; clicks inside the panel do not.
  if (action === 'close-overlay' && event.target !== el && !el.classList.contains('small-button')) return;
  if (actions[action]) actions[action](el.dataset.arg);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') return actions['toggle-mute']();
  if (key === 'escape') {
    if (G.overlay) { G.overlay = null; render(); }
    else if (G.combat && G.combat.selected !== null) { G.combat.selected = null; render(); }
    return;
  }
  if (G.overlay) return;
  if (key === 'd' && G.screen !== 'title') return actions['open-deck']();
  if (G.screen !== 'combat') {
    if (key === 'enter' && G.screen === 'title') beginRun();
    return;
  }
  if (key >= '1' && key <= '9') clickHandCard(Number(key) - 1);
  else if (key === 'e' || key === ' ') {
    event.preventDefault();
    actions['end-turn']();
  }
});

// Screenshot scenes run last, once every helper they borrow exists.
if (shotName) applyShotScene(G, shotName, helpers);
render();
