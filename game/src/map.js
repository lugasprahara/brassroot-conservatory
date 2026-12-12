// map.js — the conservatory floor plan and its quiet-room events.
// Eight floors of branching rooms climb to Mother Bloom's dome. Each floor
// holds 2–4 rooms; every room links forward to one or two rooms above it, so
// the player always chooses a road and can plan around elites and rests.

export const ROOM_KINDS = {
  battle: { name: 'Pest Room', icon: 'swords', blurb: 'A fight for gold and a card.' },
  elite: { name: 'Elite Pest', icon: 'crown', blurb: 'A hard fight. Win a relic.' },
  rest: { name: 'Potting Bench', icon: 'bench', blurb: 'Heal, or upgrade a card.' },
  shop: { name: 'Seed Merchant', icon: 'shop', blurb: 'Spend gold on cards and charms.' },
  event: { name: 'Strange Corner', icon: 'question', blurb: 'Something rustles here…' },
  boss: { name: 'Mother Bloom', icon: 'bloom', blurb: 'The heart of the infestation.' },
};

const FLOOR_COUNT = 8;

// Weighted room roll for the middle floors; the shape is then fixed up so
// every run offers at least one rest and one shop before the dome.
function rollRoomKind(rng, floor) {
  if (floor === 0) return 'battle';
  const roll = rng();
  if (floor >= 3 && roll < 0.16) return 'elite';
  if (roll < 0.52) return 'battle';
  if (roll < 0.66) return 'event';
  if (roll < 0.80) return 'rest';
  if (roll < 0.92) return 'shop';
  return 'battle';
}

export function buildConservatoryMap(rng) {
  const floors = [];
  for (let floor = 0; floor < FLOOR_COUNT; floor++) {
    const width = floor === 0 ? 3 : 2 + Math.floor(rng() * 3); // 2–4 rooms
    const rooms = [];
    for (let index = 0; index < width; index++) {
      rooms.push({
        floor, index,
        kind: rollRoomKind(rng, floor),
        links: [],       // indexes of rooms on the next floor
        visited: false,
        // jittered slot so the map looks grown, not gridded
        xJitter: (rng() - 0.5) * 0.36,
        yJitter: (rng() - 0.5) * 0.3,
      });
    }
    floors.push(rooms);
  }
  // Guarantee a rest and a shop somewhere in the middle floors.
  ensureKind(floors, rng, 'rest', 2, 6);
  ensureKind(floors, rng, 'shop', 2, 6);
  ensureKind(floors, rng, 'elite', 4, 7);
  // Link each room to the nearest one or two rooms on the floor above.
  for (let floor = 0; floor < FLOOR_COUNT - 1; floor++) {
    const here = floors[floor];
    const above = floors[floor + 1];
    for (const room of here) {
      const myX = (room.index + 0.5) / here.length;
      const sorted = above
        .map((target) => ({ target, dist: Math.abs((target.index + 0.5) / above.length - myX) }))
        .sort((a, b) => a.dist - b.dist);
      room.links.push(sorted[0].target.index);
      if (sorted[1] && rng() < 0.55) room.links.push(sorted[1].target.index);
      room.links.sort((a, b) => a - b);
    }
    // No orphan rooms above: every room needs a road leading to it.
    for (const target of above) {
      if (!here.some((room) => room.links.includes(target.index))) {
        const nearest = here.reduce((best, room) =>
          Math.abs(room.index / here.length - target.index / above.length) <
          Math.abs(best.index / here.length - target.index / above.length) ? room : best);
        nearest.links.push(target.index);
        nearest.links.sort((a, b) => a - b);
      }
    }
  }
  // The dome: one boss room crowning the map.
  floors.push([{
    floor: FLOOR_COUNT, index: 0, kind: 'boss', links: [],
    visited: false, xJitter: 0, yJitter: 0,
  }]);
  for (const room of floors[FLOOR_COUNT - 1]) room.links = [0];
  return { floors, floorCount: FLOOR_COUNT + 1 };
}

function ensureKind(floors, rng, kind, fromFloor, toFloor) {
  for (let f = fromFloor; f <= toFloor; f++) {
    if (floors[f].some((room) => room.kind === kind)) return;
  }
  const floor = fromFloor + Math.floor(rng() * (toFloor - fromFloor + 1));
  const room = floors[floor][Math.floor(rng() * floors[floor].length)];
  room.kind = kind;
}

// Rooms the player may step into next: the whole ground floor at the start,
// then whatever the current room links to.
export function reachableRooms(G) {
  if (!G.position) return G.map.floors[0];
  const current = G.map.floors[G.position.floor][G.position.index];
  const nextFloor = G.map.floors[G.position.floor + 1];
  if (!nextFloor) return [];
  return current.links.map((index) => nextFloor[index]);
}

// ---- events -----------------------------------------------------------------
// Each event is a small story with two or three priced choices. apply(G)
// returns the outcome line shown to the player; main.js handles the screen.

export const EVENTS = [
  {
    id: 'fountain',
    title: 'The Verdigris Fountain',
    body: 'A cracked fountain burbles green water. Something glints at the bottom, and the water smells faintly of rain and pennies.',
    choices: [
      {
        label: 'Drink deep', detail: 'Heal 14 HP',
        apply: (G) => { G.hp = Math.min(G.maxHp, G.hp + 14); return 'Cool, metallic, wonderful. You feel oiled and new.'; },
      },
      {
        label: 'Fish for the glint', detail: 'Gain 55 gold, lose 6 HP',
        apply: (G) => { G.gold += 55; G.hp = Math.max(1, G.hp - 6); return 'A brass sovereign! The fountain bites your fingers for it.'; },
      },
      {
        label: 'Walk on', detail: 'Nothing happens',
        apply: () => 'You leave the fountain to its burbling.',
      },
    ],
  },
  {
    id: 'seedling',
    title: 'A Trembling Seedling',
    body: 'A seedling in a chipped pot shivers as you pass. Its two leaves reach toward your warm brass hands.',
    choices: [
      {
        label: 'Plant it in your chest', detail: 'Gain a random card, lose 5 HP',
        apply: (G, helpers) => { helpers.gainRandomCard(); G.hp = Math.max(1, G.hp - 5); return 'Roots thread through your gears. It hums when pests are near.'; },
      },
      {
        label: 'Sell it to the shadows', detail: 'Gain 40 gold',
        apply: (G) => { G.gold += 40; return 'Something in the dark pays well and asks no questions.'; },
      },
    ],
  },
  {
    id: 'statue',
    title: 'Statue of the First Gardener',
    body: 'Stone shears raised, the First Gardener watches over a bed of white flowers. An offering bowl sits at her feet.',
    choices: [
      {
        label: 'Offer 50 gold', detail: 'Upgrade a random card',
        canAfford: (G) => G.gold >= 50,
        apply: (G, helpers) => { G.gold -= 50; helpers.upgradeRandomCard(); return 'The flowers open all at once. One of your tools feels keener.'; },
      },
      {
        label: 'Rest in her shadow', detail: 'Heal 10 HP',
        apply: (G) => { G.hp = Math.min(G.maxHp, G.hp + 10); return 'A quiet minute among white flowers.'; },
      },
    ],
  },
  {
    id: 'hive',
    title: 'The Fallen Hive',
    body: 'A brass hive has toppled from its hook. Bees orbit it in worried spirals, waiting for someone with steady hands.',
    choices: [
      {
        label: 'Right the hive', detail: 'Gain a relic, lose 8 HP',
        apply: (G, helpers) => { helpers.gainRandomRelic(); G.hp = Math.max(1, G.hp - 8); return 'The bees escort you a while, then leave a charm behind. And several stings.'; },
      },
      {
        label: 'Take the honey', detail: 'Heal 12 HP',
        apply: (G) => { G.hp = Math.min(G.maxHp, G.hp + 12); return 'Gear-honey. Sweet, warm, faintly ticking.'; },
      },
    ],
  },
];

export function rollEvent(rng) {
  return EVENTS[Math.floor(rng() * EVENTS.length)];
}
