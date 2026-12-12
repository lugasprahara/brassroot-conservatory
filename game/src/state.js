// state.js — run state, seeded randomness and the relic shelf.
// A run is one plain object (G) that every other module reads and mutates:
// screens, combat and rewards all hang off it, which keeps save-less
// determinism simple — same seed, same conservatory, same pests.

import { STARTER_DECK, makeCard } from './cards.js';
import { buildConservatoryMap } from './map.js';

// mulberry32: tiny, fast, good enough for shuffling a deck of seeds.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleInPlace(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Relics: passive brass charms. Effects are checked by name in combat.js and
// main.js, so each relic is one small, readable rule.
export const RELIC_LIBRARY = {
  wateringBell: {
    name: 'Watering Bell', icon: 'bell',
    text: 'At the start of each fight, gain 6 Block.',
  },
  seedPouch: {
    name: 'Seed Pouch', icon: 'pouch',
    text: 'Draw 1 extra card on the first turn of each fight.',
  },
  brassHeart: {
    name: 'Brass Heart', icon: 'heart',
    text: 'Max HP +12. Heal 12 now.',
  },
  sunDial: {
    name: 'Sun Dial', icon: 'sun',
    text: 'Every 3rd turn, gain 1 extra Energy.',
  },
  thornGlove: {
    name: 'Thorn Glove', icon: 'glove',
    text: 'Your first Attack each fight applies 3 Poison.',
  },
  goldenTrowel: {
    name: 'Golden Trowel', icon: 'trowel',
    text: 'Gain 25% more gold from battles.',
  },
  mossCloak: {
    name: 'Moss Cloak', icon: 'cloak',
    text: 'Heal 4 HP after each battle.',
  },
  prismPane: {
    name: 'Prism Pane', icon: 'pane',
    text: 'Start each fight with 1 Bloom.',
  },
};

export function unownedRelics(G) {
  return Object.keys(RELIC_LIBRARY).filter((id) => !G.relics.includes(id));
}

export function rollRelic(G) {
  const pool = unownedRelics(G);
  if (pool.length === 0) return null;
  return pool[Math.floor(G.rng() * pool.length)];
}

// A fresh run: full HP, starter deck, a little gold, and a new map.
export function newRun(seed) {
  const rng = makeRng(seed);
  const G = {
    seed, rng,
    screen: 'title',
    hp: 80, maxHp: 80, gold: 60,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    map: buildConservatoryMap(rng),
    position: null,          // { floor, index } of the room being visited
    floor: 0,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    overlay: null,           // 'deck' | 'upgrade' | 'remove' | null
    message: '',
    log: [],
    stats: { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
    muted: false,
    won: false,
  };
  return G;
}

export function gainGold(G, amount) {
  G.gold += amount;
  G.stats.goldEarned += amount;
}

export function healGardener(G, amount) {
  const before = G.hp;
  G.hp = Math.min(G.maxHp, G.hp + amount);
  return G.hp - before;
}

export function addRelic(G, id) {
  if (!id || G.relics.includes(id)) return false;
  G.relics.push(id);
  if (id === 'brassHeart') {
    G.maxHp += 12;
    healGardener(G, 12);
  }
  return true;
}

export function hasRelic(G, id) {
  return G.relics.includes(id);
}
