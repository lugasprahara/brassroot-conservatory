// cards.js — the Brassroot Conservatory card library.
// Every card the gardener can hold: starter tools, seed attacks, brass skills
// and conservatory powers. A card definition is pure data; combat.js reads the
// effect fields (damage, block, poison, draw, ...) and applies them, so new
// cards are added by writing one more entry here, never new engine code.
//
// Fields:
//   id, name, type ('attack' | 'skill' | 'power'), rarity, cost, icon, hue
//   text / textPlus  rules text shown on the card face (plain and upgraded)
//   target: 'enemy' needs a chosen pest, 'self' resolves immediately,
//           'all' hits every pest at once
//   fx: effect numbers; fxPlus overrides individual numbers when upgraded
//   keywords: exhaust (leaves the fight), retain (stays in hand at end turn)

export const CARD_LIBRARY = {
  // ---- starter deck -------------------------------------------------------
  snip: {
    name: 'Pruning Snip', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy',
    icon: 'shears', hue: '#e4572e',
    text: 'Deal 7 damage.', textPlus: 'Deal 10 damage.',
    fx: { damage: 7 }, fxPlus: { damage: 10 },
  },
  trowel: {
    name: 'Brass Trowel', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy',
    icon: 'trowel', hue: '#c98a2d',
    text: 'Deal 5 damage. Gain 3 Block.', textPlus: 'Deal 7 damage. Gain 5 Block.',
    fx: { damage: 5, block: 3 }, fxPlus: { damage: 7, block: 5 },
  },
  pane: {
    name: 'Glass Pane', type: 'skill', rarity: 'starter', cost: 1, target: 'self',
    icon: 'pane', hue: '#2e86ab',
    text: 'Gain 6 Block.', textPlus: 'Gain 9 Block.',
    fx: { block: 6 }, fxPlus: { block: 9 },
  },
  mist: {
    name: 'Misting Spray', type: 'skill', rarity: 'starter', cost: 0, target: 'self',
    icon: 'mist', hue: '#57a773',
    text: 'Draw 1 card.', textPlus: 'Draw 2 cards.',
    fx: { draw: 1 }, fxPlus: { draw: 2 },
  },

  // ---- attacks ------------------------------------------------------------
  seedling: {
    name: 'Seedling Spear', type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    icon: 'sprout', hue: '#57a773',
    text: 'Deal 8 damage.', textPlus: 'Deal 12 damage.',
    fx: { damage: 8 }, fxPlus: { damage: 12 },
  },
  thornlash: {
    name: 'Thorn Lash', type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    icon: 'thorn', hue: '#7fb069',
    text: 'Deal 4 damage twice.', textPlus: 'Deal 6 damage twice.',
    fx: { damage: 4, hits: 2 }, fxPlus: { damage: 6, hits: 2 },
  },
  nettle: {
    name: 'Nettle Sting', type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    icon: 'nettle', hue: '#588157',
    text: 'Deal 4 damage. Apply 3 Poison.', textPlus: 'Deal 6 damage. Apply 5 Poison.',
    fx: { damage: 4, poison: 3 }, fxPlus: { damage: 6, poison: 5 },
  },
  rake: {
    name: 'Wide Rake', type: 'attack', rarity: 'common', cost: 1, target: 'all',
    icon: 'rake', hue: '#c98a2d',
    text: 'Deal 5 damage to ALL pests.', textPlus: 'Deal 8 damage to ALL pests.',
    fx: { damage: 5 }, fxPlus: { damage: 8 },
  },
  bell: {
    name: 'Cloche Bell', type: 'attack', rarity: 'common', cost: 2, target: 'enemy',
    icon: 'bell', hue: '#e0a458',
    text: 'Deal 14 damage. Apply 1 Weak.', textPlus: 'Deal 19 damage. Apply 2 Weak.',
    fx: { damage: 14, weak: 1 }, fxPlus: { damage: 19, weak: 2 },
  },
  graft: {
    name: 'Grafting Knife', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    icon: 'knife', hue: '#d1495b',
    text: 'Deal 7 damage. If it kills, gain 1 Energy.',
    textPlus: 'Deal 10 damage. If it kills, gain 1 Energy and draw 1.',
    fx: { damage: 7, killEnergy: 1 }, fxPlus: { damage: 10, killEnergy: 1, killDraw: 1 },
  },
  harvest: {
    name: 'Harvest Scythe', type: 'attack', rarity: 'uncommon', cost: 2, target: 'all',
    icon: 'scythe', hue: '#e4572e',
    text: 'Deal 9 damage to ALL pests. Exhaust.',
    textPlus: 'Deal 13 damage to ALL pests. Exhaust.',
    fx: { damage: 9 }, fxPlus: { damage: 13 }, keywords: ['exhaust'],
  },
  venom: {
    name: 'Venom Vial', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    icon: 'vial', hue: '#6a994e',
    text: 'Apply 6 Poison.', textPlus: 'Apply 9 Poison.',
    fx: { poison: 6 }, fxPlus: { poison: 9 },
  },
  bloomstrike: {
    name: 'Bloom Strike', type: 'attack', rarity: 'rare', cost: 2, target: 'enemy',
    icon: 'bloom', hue: '#ef476f',
    text: 'Deal 10 damage. Deal 3 more for each Bloom you have.',
    textPlus: 'Deal 14 damage. Deal 4 more for each Bloom you have.',
    fx: { damage: 10, perBloom: 3 }, fxPlus: { damage: 14, perBloom: 4 },
  },
  flytrap: {
    name: 'Snap Flytrap', type: 'attack', rarity: 'rare', cost: 3, target: 'enemy',
    icon: 'flytrap', hue: '#bc4749',
    text: 'Deal 24 damage.', textPlus: 'Deal 32 damage.',
    fx: { damage: 24 }, fxPlus: { damage: 32 },
  },

  // ---- skills -------------------------------------------------------------
  trellis: {
    name: 'Trellis Guard', type: 'skill', rarity: 'common', cost: 1, target: 'self',
    icon: 'trellis', hue: '#2e86ab',
    text: 'Gain 8 Block.', textPlus: 'Gain 11 Block.',
    fx: { block: 8 }, fxPlus: { block: 11 },
  },
  compost: {
    name: 'Compost Heap', type: 'skill', rarity: 'common', cost: 1, target: 'self',
    icon: 'compost', hue: '#8a5a44',
    text: 'Gain 5 Block. Draw 1 card.', textPlus: 'Gain 7 Block. Draw 2 cards.',
    fx: { block: 5, draw: 1 }, fxPlus: { block: 7, draw: 2 },
  },
  sunlight: {
    name: 'Sunlight', type: 'skill', rarity: 'common', cost: 0, target: 'self',
    icon: 'sun', hue: '#f2c14e',
    text: 'Gain 1 Energy. Exhaust.', textPlus: 'Gain 2 Energy. Exhaust.',
    fx: { energy: 1 }, fxPlus: { energy: 2 }, keywords: ['exhaust'],
  },
  fertilizer: {
    name: 'Fertilizer', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self',
    icon: 'sack', hue: '#a26769',
    text: 'Gain 2 Strength.', textPlus: 'Gain 3 Strength.',
    fx: { strength: 2 }, fxPlus: { strength: 3 },
  },
  briar: {
    name: 'Briar Coat', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self',
    icon: 'briar', hue: '#386641',
    text: 'Gain 4 Block and 3 Thorns.', textPlus: 'Gain 6 Block and 5 Thorns.',
    fx: { block: 4, thorns: 3 }, fxPlus: { block: 6, thorns: 5 },
  },
  pollen: {
    name: 'Pollen Cloud', type: 'skill', rarity: 'uncommon', cost: 1, target: 'all',
    icon: 'pollen', hue: '#e9c46a',
    text: 'Apply 2 Weak and 2 Vulnerable to ALL pests.',
    textPlus: 'Apply 3 Weak and 3 Vulnerable to ALL pests.',
    fx: { weak: 2, vulnerable: 2 }, fxPlus: { weak: 3, vulnerable: 3 },
  },
  rootwall: {
    name: 'Root Wall', type: 'skill', rarity: 'uncommon', cost: 2, target: 'self',
    icon: 'roots', hue: '#6b705c',
    text: 'Gain 14 Block. Retain.', textPlus: 'Gain 19 Block. Retain.',
    fx: { block: 14 }, fxPlus: { block: 19 }, keywords: ['retain'],
  },
  photosynthesis: {
    name: 'Photosynthesis', type: 'skill', rarity: 'rare', cost: 1, target: 'self',
    icon: 'leaf', hue: '#57a773',
    text: 'Draw 3 cards. Gain 1 Bloom.', textPlus: 'Draw 4 cards. Gain 2 Bloom.',
    fx: { draw: 3, bloom: 1 }, fxPlus: { draw: 4, bloom: 2 },
  },
  watering: {
    name: 'Watering Can', type: 'skill', rarity: 'common', cost: 1, target: 'self',
    icon: 'can', hue: '#2e86ab',
    text: 'Heal 4 HP. Exhaust.', textPlus: 'Heal 7 HP. Exhaust.',
    fx: { heal: 4 }, fxPlus: { heal: 7 }, keywords: ['exhaust'],
  },

  // ---- powers -------------------------------------------------------------
  greenhouse: {
    name: 'Greenhouse Heart', type: 'power', rarity: 'rare', cost: 2, target: 'self',
    icon: 'heart', hue: '#ef476f',
    text: 'At the start of your turn, gain 1 Bloom.',
    textPlus: 'At the start of your turn, gain 2 Bloom.',
    fx: { bloomPerTurn: 1 }, fxPlus: { bloomPerTurn: 2 },
  },
  thorncrown: {
    name: 'Thorn Crown', type: 'power', rarity: 'uncommon', cost: 1, target: 'self',
    icon: 'crown', hue: '#386641',
    text: 'Gain 2 Thorns. Thorns no longer fade.',
    textPlus: 'Gain 4 Thorns. Thorns no longer fade.',
    fx: { thorns: 2, thornsKeep: 1 }, fxPlus: { thorns: 4, thornsKeep: 1 },
  },
  beehive: {
    name: 'Brass Beehive', type: 'power', rarity: 'uncommon', cost: 2, target: 'self',
    icon: 'hive', hue: '#f2c14e',
    text: 'At the start of your turn, deal 3 damage to a random pest.',
    textPlus: 'At the start of your turn, deal 5 damage to a random pest.',
    fx: { beeDamage: 3 }, fxPlus: { beeDamage: 5 },
  },
  moonflower: {
    name: 'Moonflower', type: 'power', rarity: 'rare', cost: 1, target: 'self',
    icon: 'moonflower', hue: '#7b6d8d',
    text: 'Whenever you play a Skill, draw 1 card.',
    textPlus: 'Whenever you play a Skill, draw 1 card and gain 2 Block.',
    fx: { skillDraw: 1 }, fxPlus: { skillDraw: 1, skillBlock: 2 },
  },
};

// The ten cards every run starts with: five snips, four panes, one trowel.
export const STARTER_DECK = [
  'snip', 'snip', 'snip', 'snip', 'snip',
  'pane', 'pane', 'pane', 'pane', 'trowel',
];

// Cards that can appear as rewards and in the shop (everything but starters).
export const REWARD_POOL = Object.keys(CARD_LIBRARY)
  .filter((id) => CARD_LIBRARY[id].rarity !== 'starter');

// One physical card in a deck or hand: a library id plus its upgrade flag.
export function makeCard(id, upgraded = false) {
  return { id, upgraded, uid: makeCard.nextUid++ };
}
makeCard.nextUid = 1;

// The definition with upgrade numbers merged in, ready for combat or display.
export function cardDef(card) {
  const base = CARD_LIBRARY[card.id];
  if (!card.upgraded) return { ...base, fx: { ...base.fx }, upgraded: false };
  return {
    ...base,
    name: base.name + '+',
    text: base.textPlus,
    fx: { ...base.fx, ...(base.fxPlus || {}) },
    upgraded: true,
  };
}

// Reward rarity roll: mostly commons, uncommons often, rares are a treat.
export function rollRewardCard(rng, bonusRare = 0) {
  const roll = rng();
  const wanted = roll < 0.12 + bonusRare ? 'rare' : roll < 0.45 ? 'uncommon' : 'common';
  const pool = REWARD_POOL.filter((id) => CARD_LIBRARY[id].rarity === wanted);
  return pool[Math.floor(rng() * pool.length)];
}

// Shop price by rarity, with a little seeded wobble.
export function cardPrice(id, rng) {
  const base = { common: 45, uncommon: 75, rare: 150, starter: 30 }[CARD_LIBRARY[id].rarity];
  return Math.round(base * (0.9 + rng() * 0.2));
}
