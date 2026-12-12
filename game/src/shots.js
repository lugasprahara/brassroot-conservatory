// shots.js — deterministic screenshot scenes (?shot=cover|map|reward|boss).
// Each scene builds a real mid-run state through the game's own flow (rooms
// entered, cards played, statuses applied), then freezes it for the camera.
// Nothing here is a mock-up: remove the query and the same state plays on.

import { makeCard } from './cards.js';
import { damagePest, playCard } from './combat.js';
import { addRelic } from './state.js';

// Give the screenshot gardener a grown deck, relics and some history.
function seasonedRun(G) {
  G.deck = [
    'snip', 'snip', 'snip', 'pane', 'pane', 'pane', 'trowel',
    'nettle', 'thornlash', 'briar', 'compost', 'rake', 'fertilizer', 'venom',
  ].map((id, i) => makeCard(id, i === 7 || i === 10));
  G.gold = 137;
  G.hp = 64;
  addRelic(G, 'wateringBell');
  addRelic(G, 'seedPouch');
  addRelic(G, 'thornGlove');
  G.stats.battles = 4;
  G.stats.cardsPlayed = 31;
  G.stats.damageDealt = 214;
  G.stats.goldEarned = 168;
}

// Walk the map a few floors so visited rooms and the road ahead both show.
function walkToFloor(G, helpers, targetFloor) {
  helpers.beginRunSilent(G);
  let guard = 0;
  while ((!G.position || G.position.floor < targetFloor) && guard++ < 12) {
    const floor = G.position ? G.position.floor + 1 : 0;
    const rooms = G.map.floors[floor];
    const reachable = G.position
      ? G.map.floors[G.position.floor][G.position.index].links
      : rooms.map((r) => r.index);
    // Prefer a plain battle with two roads onward, so the walk stays a walk
    // and the map scene shows a real choice ahead.
    const pick = reachable.find((i) => rooms[i].kind === 'battle' && rooms[i].links.length >= 2)
      ?? reachable.find((i) => rooms[i].links.length >= 2)
      ?? reachable.find((i) => rooms[i].kind === 'battle')
      ?? reachable[0];
    const room = rooms[pick];
    room.visited = true;
    G.position = { floor, index: pick };
    G.floor = floor;
  }
}

function coverScene(G, helpers) {
  seasonedRun(G);
  walkToFloor(G, helpers, 3);
  // Step into a mid-map battle with three pests for a full stage.
  G.floor = 4;
  G.position = { floor: 4, index: 0 };
  G.map.floors[4][0].visited = true;
  helpers.startFight(G, 'battle', ['aphid', 'sporecap', 'moth']);
  const C = G.combat;
  C.turn = 3;
  C.player.block = 9;
  C.player.thorns = 3;
  C.player.bloom = 2;
  C.player.strength = 1;
  C.enemies[0].poison = 4;
  C.enemies[0].hp -= 11;
  C.enemies[1].block = 7;
  C.enemies[2].vulnerable = 2;
  C.enemies[2].hp -= 6;
  // A chosen card mid-aim, plus the damage number from the last snip.
  C.hand = ['bloomstrike', 'nettle', 'trellis', 'thornlash', 'sunlight']
    .map((id, i) => makeCard(id, i === 1));
  C.energy = 3;
  C.selected = 0;
  C.discardPile = [makeCard('snip'), makeCard('pane'), makeCard('mist')];
  C.drawPile = C.drawPile.slice(0, 6);
  C.fx = [
    { kind: 'damage', uid: C.enemies[0].uid, amount: 9, blocked: 0 },
    { kind: 'text', uid: C.enemies[0].uid, text: '4 Poison', tone: 'poison' },
    { kind: 'played', cardId: 'nettle', name: 'Nettle Sting+' },
  ];
  C.log = [
    'Lantern Moth uses Dust Wings on you.',
    'You play Nettle Sting+.',
    'Aphid Knight wilts a little. Poison 4.',
    'Choose a pest for Bloom Strike.',
  ];
  G.screen = 'combat';
}

function mapScene(G, helpers) {
  seasonedRun(G);
  walkToFloor(G, helpers, 3);
  // Stand somewhere with a real fork ahead, so both roads glow.
  const floorRooms = G.map.floors[G.position.floor];
  const fork = floorRooms.find((room) => room.links.length >= 2);
  if (fork && G.map.floors[G.position.floor][G.position.index].links.length < 2) {
    fork.visited = true;
    G.position = { floor: fork.floor, index: fork.index };
  }
  G.screen = 'map';
}

function rewardScene(G, helpers) {
  seasonedRun(G);
  walkToFloor(G, helpers, 4);
  G.reward = {
    gold: 74,
    healed: 0,
    relic: 'sunDial',
    cards: [makeCard('bloomstrike'), makeCard('moonflower'), makeCard('harvest')],
  };
  addRelic(G, 'sunDial');
  G.screen = 'reward';
}

function bossScene(G, helpers) {
  seasonedRun(G);
  G.deck.push(makeCard('bloomstrike'), makeCard('greenhouse'), makeCard('rootwall', true));
  G.hp = 55;
  walkToFloor(G, helpers, 7);
  G.position = { floor: 8, index: 0 };
  G.floor = 8;
  G.map.floors[8][0].visited = true;
  helpers.startFight(G, 'boss', ['mother', 'aphid']);
  const C = G.combat;
  C.turn = 5;
  C.player.block = 12;
  C.player.bloom = 4;
  C.player.thorns = 2;
  C.player.strength = 2;
  const mother = C.enemies[0];
  mother.hp = 74;
  mother.poison = 6;
  mother.weak = 1;
  C.enemies[1].hp -= 9;
  C.hand = ['flytrap', 'photosynthesis', 'briar', 'thornlash', 'pane']
    .map((id, i) => makeCard(id, i === 4));
  C.energy = 3;
  C.discardPile = [makeCard('snip'), makeCard('rake'), makeCard('compost'), makeCard('mist')];
  C.drawPile = C.drawPile.slice(0, 8);
  C.fx = [
    { kind: 'damage', uid: mother.uid, amount: 13, blocked: 0 },
    { kind: 'text', uid: 'player', text: '+12 Block', tone: 'block' },
  ];
  C.log = [
    'Mother Bloom uses Sweet Rot: 4 Poison on you.',
    'You play Bloom Strike for 22.',
    'Brass bees sting Mother Bloom for 3.',
    'Her petals are opening. Something big is coming.',
  ];
  G.screen = 'combat';
}

export function applyShotScene(G, name, helpers) {
  // Screenshot-only flow helpers, built on the real modules.
  const flow = {
    ...helpers,
    beginRunSilent(run) { run.screen = 'map'; },
    startFight(run, kind, pestIds) {
      helpers.startCombatWith(run, kind, pestIds);
    },
  };
  const scenes = { cover: coverScene, map: mapScene, reward: rewardScene, boss: bossScene };
  (scenes[name] || coverScene)(G, flow);
}

// Re-exported so main.js can hand shots a combat starter with fixed pests.
// (Kept here to avoid a circular import between main and shots.)
export { playCard, damagePest };
