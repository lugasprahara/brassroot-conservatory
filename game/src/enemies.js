// enemies.js — the pests of the conservatory and their hand-drawn SVG portraits.
// Each pest is data: hit points, a move pattern (the intent it telegraphs each
// turn) and a portrait function returning inline SVG. combat.js walks the
// pattern so intents are honest: what the badge says is what the pest does.
//
// Move kinds: attack (damage, optional hits), defend (block), buff (strength),
// debuff (weak/vulnerable on the gardener), poison (poison on the gardener),
// summon (calls a helper), heal.

export const PEST_LIBRARY = {
  aphid: {
    name: 'Aphid Knight', hp: [21, 26], art: aphidKnightArt,
    moves: [
      { kind: 'attack', damage: 6, label: 'Lance Jab' },
      { kind: 'defend', block: 8, label: 'Leaf Shield' },
      { kind: 'attack', damage: 4, hits: 2, label: 'Double Prick' },
    ],
  },
  snail: {
    name: 'Glass Snail', hp: [29, 36], art: glassSnailArt,
    moves: [
      { kind: 'defend', block: 12, label: 'Shell Up' },
      { kind: 'attack', damage: 9, label: 'Slow Slam' },
      { kind: 'buff', strength: 2, label: 'Polish Shell' },
    ],
  },
  moth: {
    name: 'Lantern Moth', hp: [19, 24], art: lanternMothArt,
    moves: [
      { kind: 'debuff', weak: 2, label: 'Dust Wings' },
      { kind: 'attack', damage: 5, hits: 2, label: 'Flutter Bites' },
      { kind: 'attack', damage: 10, label: 'Lantern Dive' },
    ],
  },
  sporecap: {
    name: 'Sporecap', hp: [24, 30], art: sporecapArt,
    moves: [
      { kind: 'poison', poison: 3, label: 'Spore Puff' },
      { kind: 'attack', damage: 8, label: 'Cap Bonk' },
      { kind: 'defend', block: 7, label: 'Mycelium Mat' },
    ],
  },
  beetle: {
    name: 'Clockwork Beetle', hp: [32, 39], art: clockworkBeetleArt,
    moves: [
      { kind: 'attack', damage: 9, label: 'Gear Bite' },
      { kind: 'buff', strength: 3, label: 'Wind Up' },
      { kind: 'attack', damage: 5, hits: 3, label: 'Ratchet Rattle' },
    ],
  },
  shears: {
    name: 'Shears Golem', hp: [46, 53], elite: true, art: shearsGolemArt,
    moves: [
      { kind: 'attack', damage: 12, label: 'Great Snip' },
      { kind: 'attack', damage: 6, hits: 2, label: 'Snip Snip' },
      { kind: 'defend', block: 14, label: 'Blade Guard' },
      { kind: 'buff', strength: 2, label: 'Sharpen' },
    ],
  },
  mantis: {
    name: 'Verdigris Mantis', hp: [40, 47], elite: true, art: mantisArt,
    moves: [
      { kind: 'debuff', vulnerable: 2, label: 'Mark Prey' },
      { kind: 'attack', damage: 13, label: 'Scythe Arms' },
      { kind: 'attack', damage: 8, label: 'Feint' },
    ],
  },
  mother: {
    name: 'Mother Bloom', hp: [94, 94], boss: true, art: motherBloomArt,
    moves: [
      { kind: 'summon', summon: 'aphid', label: 'Birth a Knight' },
      { kind: 'attack', damage: 12, label: 'Petal Slam' },
      { kind: 'poison', poison: 4, label: 'Sweet Rot' },
      { kind: 'attack', damage: 7, hits: 2, label: 'Vine Lashes' },
      { kind: 'heal', heal: 10, label: 'Drink Sunlight' },
      { kind: 'attack', damage: 16, label: 'Bloom Crush' },
    ],
  },
};

// Encounter tables by room kind and depth: early floors are gentle, deep
// floors mix the nastier pests. Each entry is a list of pest ids.
export const ENCOUNTERS = {
  early: [['aphid'], ['snail'], ['moth'], ['aphid', 'moth'], ['sporecap']],
  mid: [['aphid', 'aphid'], ['beetle'], ['moth', 'sporecap'], ['snail', 'moth'], ['beetle', 'aphid']],
  deep: [['beetle', 'sporecap'], ['moth', 'moth', 'aphid'], ['beetle', 'moth'], ['snail', 'beetle']],
  elite: [['shears'], ['mantis'], ['shears', 'moth']],
  boss: [['mother']],
};

export function encounterFor(kind, floor, rng) {
  if (kind === 'boss') return ENCOUNTERS.boss[0];
  if (kind === 'elite') return pick(ENCOUNTERS.elite, rng);
  const table = floor <= 2 ? ENCOUNTERS.early : floor <= 5 ? ENCOUNTERS.mid : ENCOUNTERS.deep;
  return pick(table, rng);
}

function pick(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

// One living pest in a fight, with its own status counters and move index.
export function makePest(id, rng, floorScale = 0) {
  const def = PEST_LIBRARY[id];
  const hp = def.hp[0] + Math.floor(rng() * (def.hp[1] - def.hp[0] + 1)) + floorScale;
  return {
    id, name: def.name, art: def.art, moves: def.moves,
    hp, maxHp: hp, block: 0, strength: 0,
    poison: 0, weak: 0, vulnerable: 0,
    moveIndex: Math.floor(rng() * def.moves.length),
    intent: null, flash: 0, dead: false,
    uid: makePest.nextUid++,
  };
}
makePest.nextUid = 1;

// ---- portraits (inline SVG, drawn for this game) ---------------------------

function aphidKnightArt() {
  return `<svg viewBox="0 0 200 200" class="pest-svg" aria-label="Aphid Knight">
    <ellipse cx="100" cy="178" rx="52" ry="10" fill="#000" opacity=".25"/>
    <path d="M70 150 L58 176 M88 156 L84 180 M116 156 L122 180 M132 148 L146 172" stroke="#3d5a2e" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="100" cy="118" rx="46" ry="42" fill="#7fb069"/>
    <ellipse cx="100" cy="118" rx="46" ry="42" fill="none" stroke="#386641" stroke-width="4"/>
    <path d="M62 100 Q100 84 138 100 M58 124 Q100 108 142 124" stroke="#386641" stroke-width="4" fill="none" opacity=".6"/>
    <circle cx="100" cy="66" r="30" fill="#a7c957"/>
    <path d="M72 58 Q100 34 128 58 L128 70 Q100 54 72 70 Z" fill="#c0c8d0"/>
    <path d="M100 30 L100 52" stroke="#e4572e" stroke-width="7" stroke-linecap="round"/>
    <circle cx="88" cy="68" r="5" fill="#1d3557"/><circle cx="112" cy="68" r="5" fill="#1d3557"/>
    <path d="M90 82 Q100 88 110 82" stroke="#386641" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M138 108 L182 66" stroke="#8a5a44" stroke-width="6" stroke-linecap="round"/>
    <path d="M182 66 L192 48 L176 54 Z" fill="#d9dee6"/>
    <path d="M40 96 Q22 118 40 146 Q62 146 62 120 Q62 96 40 96Z" fill="#57a773" stroke="#386641" stroke-width="4"/>
    <path d="M51 104 L51 138 M40 120 L62 120" stroke="#386641" stroke-width="3" opacity=".6"/>
  </svg>`;
}

function glassSnailArt() {
  return `<svg viewBox="0 0 200 200" class="pest-svg" aria-label="Glass Snail">
    <ellipse cx="100" cy="180" rx="64" ry="10" fill="#000" opacity=".25"/>
    <path d="M30 168 Q34 138 78 134 L150 134 Q176 134 176 156 Q176 172 150 172 L52 172 Q30 172 30 168Z" fill="#a8dadc"/>
    <path d="M150 134 Q158 104 146 84" stroke="#a8dadc" stroke-width="16" fill="none" stroke-linecap="round"/>
    <path d="M146 84 L134 58 M152 86 L156 56" stroke="#7fb8bc" stroke-width="6" stroke-linecap="round"/>
    <circle cx="132" cy="54" r="9" fill="#f1faee"/><circle cx="132" cy="54" r="4" fill="#1d3557"/>
    <circle cx="157" cy="52" r="9" fill="#f1faee"/><circle cx="157" cy="52" r="4" fill="#1d3557"/>
    <circle cx="92" cy="104" r="56" fill="#bfe3ea" opacity=".85"/>
    <circle cx="92" cy="104" r="56" fill="none" stroke="#5b8e99" stroke-width="5"/>
    <path d="M92 104 m-38 0 a38 38 0 1 1 38 38 a26 26 0 1 0 -26 -26 a15 15 0 1 1 15 15" fill="none" stroke="#5b8e99" stroke-width="5" opacity=".8"/>
    <path d="M58 66 Q74 52 96 52" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>
    <circle cx="120" cy="78" r="7" fill="#ef476f" opacity=".85"/><circle cx="66" cy="128" r="6" fill="#f2c14e" opacity=".9"/>
    <circle cx="128" cy="126" r="5" fill="#57a773" opacity=".9"/>
  </svg>`;
}

function lanternMothArt() {
  return `<svg viewBox="0 0 200 200" class="pest-svg" aria-label="Lantern Moth">
    <ellipse cx="100" cy="182" rx="46" ry="9" fill="#000" opacity=".25"/>
    <path d="M96 92 Q30 40 18 92 Q14 132 62 128 Q88 126 96 108Z" fill="#e9c46a"/>
    <path d="M104 92 Q170 40 182 92 Q186 132 138 128 Q112 126 104 108Z" fill="#e9c46a"/>
    <path d="M92 118 Q48 128 44 156 Q70 168 92 140Z" fill="#d9a441"/>
    <path d="M108 118 Q152 128 156 156 Q130 168 108 140Z" fill="#d9a441"/>
    <circle cx="56" cy="92" r="13" fill="#bc4749"/><circle cx="56" cy="92" r="6" fill="#3a2a1a"/>
    <circle cx="144" cy="92" r="13" fill="#bc4749"/><circle cx="144" cy="92" r="6" fill="#3a2a1a"/>
    <ellipse cx="100" cy="118" rx="17" ry="42" fill="#6b4f2e"/>
    <path d="M86 100 Q100 108 114 100 M85 124 Q100 132 115 124 M88 148 Q100 155 112 148" stroke="#4a3520" stroke-width="4" fill="none"/>
    <circle cx="100" cy="72" r="17" fill="#8a6544"/>
    <path d="M90 60 Q74 38 58 36 M110 60 Q126 38 142 36" stroke="#6b4f2e" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="93" cy="72" r="4" fill="#1d1d1d"/><circle cx="107" cy="72" r="4" fill="#1d1d1d"/>
    <path d="M100 158 L100 172" stroke="#6b4f2e" stroke-width="4"/>
    <circle cx="100" cy="180" r="10" fill="#ffd166"/>
    <circle cx="100" cy="180" r="16" fill="#ffd166" opacity=".3"/>
  </svg>`;
}

function sporecapArt() {
  return `<svg viewBox="0 0 200 200" class="pest-svg" aria-label="Sporecap">
    <ellipse cx="100" cy="180" rx="52" ry="10" fill="#000" opacity=".25"/>
    <path d="M78 176 Q76 128 86 104 L114 104 Q124 128 122 176Z" fill="#f1e3c8"/>
    <path d="M30 104 Q34 44 100 40 Q166 44 170 104 Q136 120 100 118 Q64 120 30 104Z" fill="#bc4749"/>
    <path d="M30 104 Q64 120 100 118 Q136 120 170 104 Q166 122 100 126 Q34 122 30 104Z" fill="#8f3537"/>
    <circle cx="66" cy="72" r="11" fill="#f6ead2"/><circle cx="118" cy="60" r="8" fill="#f6ead2"/>
    <circle cx="140" cy="88" r="7" fill="#f6ead2"/><circle cx="92" cy="88" r="6" fill="#f6ead2"/>
    <circle cx="90" cy="140" r="5" fill="#3a2a1a"/><circle cx="112" cy="140" r="5" fill="#3a2a1a"/>
    <ellipse cx="101" cy="156" rx="8" ry="6" fill="#8a5a44"/>
    <path d="M80 158 Q58 150 50 132 M122 158 Q144 150 152 132" stroke="#e3d0ac" stroke-width="9" fill="none" stroke-linecap="round"/>
    <circle cx="42" cy="112" r="4" fill="#a7c957" opacity=".8"/><circle cx="162" cy="104" r="5" fill="#a7c957" opacity=".8"/>
    <circle cx="154" cy="128" r="3" fill="#a7c957" opacity=".8"/><circle cx="48" cy="134" r="3" fill="#a7c957" opacity=".8"/>
  </svg>`;
}

function clockworkBeetleArt() {
  return `<svg viewBox="0 0 200 200" class="pest-svg" aria-label="Clockwork Beetle">
    <ellipse cx="100" cy="180" rx="58" ry="10" fill="#000" opacity=".25"/>
    <path d="M58 146 L34 172 M78 156 L66 182 M124 156 L136 182 M144 146 L168 172" stroke="#5a4632" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="100" cy="116" rx="56" ry="48" fill="#8a6544"/>
    <path d="M100 70 L100 164" stroke="#5a4632" stroke-width="5"/>
    <path d="M52 96 Q100 78 148 96 M48 130 Q100 114 152 130" stroke="#5a4632" stroke-width="4" fill="none" opacity=".7"/>
    <circle cx="100" cy="116" r="21" fill="#c98a2d"/>
    <path d="M100 98 L100 116 L113 124" stroke="#5a3d16" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="116" r="4" fill="#5a3d16"/>
    <path d="M100 78 L100 64 M84 84 L74 72 M116 84 L126 72" stroke="#c98a2d" stroke-width="6" stroke-linecap="round"/>
    <circle cx="100" cy="58" r="24" fill="#6b4f2e"/>
    <circle cx="90" cy="56" r="5" fill="#ffd166"/><circle cx="110" cy="56" r="5" fill="#ffd166"/>
    <path d="M84 72 Q72 84 60 82 M116 72 Q128 84 140 82" stroke="#3a2a1a" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M100 34 L100 18 M88 22 L112 22" stroke="#c98a2d" stroke-width="6" stroke-linecap="round"/>
  </svg>`;
}

function shearsGolemArt() {
  return `<svg viewBox="0 0 200 200" class="pest-svg" aria-label="Shears Golem">
    <ellipse cx="100" cy="184" rx="50" ry="9" fill="#000" opacity=".3"/>
    <path d="M84 140 L76 178 M116 140 L126 178" stroke="#6b705c" stroke-width="13" stroke-linecap="round"/>
    <rect x="66" y="88" width="68" height="58" rx="12" fill="#8b93a1"/>
    <rect x="66" y="88" width="68" height="58" rx="12" fill="none" stroke="#4c5563" stroke-width="4"/>
    <circle cx="100" cy="117" r="13" fill="#c98a2d"/><circle cx="100" cy="117" r="5" fill="#5a3d16"/>
    <circle cx="100" cy="62" r="27" fill="#aab3c0"/>
    <path d="M76 52 Q100 38 124 52 L124 62 Q100 50 76 62Z" fill="#6b705c"/>
    <circle cx="90" cy="64" r="5" fill="#e4572e"/><circle cx="110" cy="64" r="5" fill="#e4572e"/>
    <path d="M88 78 L112 78" stroke="#4c5563" stroke-width="5" stroke-linecap="round"/>
    <path d="M66 100 Q36 92 28 64" stroke="#8b93a1" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M28 64 L10 30 L34 44 L44 18 L40 52Z" fill="#d9dee6" stroke="#8b93a1" stroke-width="3"/>
    <path d="M134 100 Q164 92 172 64" stroke="#8b93a1" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M172 64 L190 30 L166 44 L156 18 L160 52Z" fill="#d9dee6" stroke="#8b93a1" stroke-width="3"/>
    <path d="M84 92 Q78 76 88 66 M118 94 Q126 80 118 68" stroke="#57a773" stroke-width="5" fill="none" stroke-linecap="round"/>
  </svg>`;
}

function mantisArt() {
  return `<svg viewBox="0 0 200 200" class="pest-svg" aria-label="Verdigris Mantis">
    <ellipse cx="100" cy="182" rx="48" ry="9" fill="#000" opacity=".25"/>
    <path d="M88 140 L64 178 M104 144 L100 182 M118 138 L142 174" stroke="#2a9d8f" stroke-width="7" stroke-linecap="round"/>
    <path d="M96 148 Q84 100 96 66 Q112 100 110 148 Q102 158 96 148Z" fill="#43aa8b"/>
    <path d="M100 76 Q140 60 156 96 Q126 116 104 104Z" fill="#90e0c0" opacity=".75"/>
    <path d="M96 66 L78 34 Q100 22 122 34 L106 66Z" fill="#43aa8b"/>
    <circle cx="88" cy="42" r="9" fill="#f2c14e"/><circle cx="112" cy="42" r="9" fill="#f2c14e"/>
    <circle cx="88" cy="42" r="4" fill="#17301f"/><circle cx="112" cy="42" r="4" fill="#17301f"/>
    <path d="M84 30 Q66 12 50 12 M116 30 Q134 12 150 12" stroke="#2a9d8f" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M92 96 Q56 88 44 56 L66 66 Q58 84 78 84" stroke="#2a9d8f" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M110 96 Q146 88 158 56 L136 66 Q144 84 124 84" stroke="#2a9d8f" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M44 56 L34 36 M158 56 L168 36" stroke="#f6ead2" stroke-width="6" stroke-linecap="round"/>
  </svg>`;
}

function motherBloomArt() {
  return `<svg viewBox="0 0 220 220" class="pest-svg boss-svg" aria-label="Mother Bloom">
    <ellipse cx="110" cy="204" rx="66" ry="11" fill="#000" opacity=".3"/>
    <path d="M110 150 Q104 186 92 202 M110 150 Q118 186 132 202 M110 152 L110 204" stroke="#386641" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M96 176 Q60 170 44 146 Q78 140 96 160Z" fill="#57a773"/>
    <path d="M124 176 Q160 170 176 146 Q142 140 124 160Z" fill="#57a773"/>
    <path d="M110 18 Q128 52 110 84 Q92 52 110 18Z" fill="#ef476f"/>
    <path d="M52 44 Q88 48 102 80 Q66 84 52 44Z" fill="#f15c7e"/>
    <path d="M168 44 Q132 48 118 80 Q154 84 168 44Z" fill="#f15c7e"/>
    <path d="M38 96 Q72 84 98 102 Q70 126 38 96Z" fill="#e0345f"/>
    <path d="M182 96 Q148 84 122 102 Q150 126 182 96Z" fill="#e0345f"/>
    <path d="M66 140 Q84 112 104 114 Q96 146 66 140Z" fill="#c2254e"/>
    <path d="M154 140 Q136 112 116 114 Q124 146 154 140Z" fill="#c2254e"/>
    <circle cx="110" cy="104" r="40" fill="#ffd166"/>
    <circle cx="110" cy="104" r="40" fill="none" stroke="#d9a441" stroke-width="4"/>
    <circle cx="94" cy="98" r="6" fill="#3a2a1a"/><circle cx="126" cy="98" r="6" fill="#3a2a1a"/>
    <path d="M92 122 Q110 136 128 120" stroke="#8a5a1a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="82" cy="114" r="7" fill="#ef476f" opacity=".55"/><circle cx="138" cy="114" r="7" fill="#ef476f" opacity=".55"/>
    <path d="M86 74 Q110 62 134 74" stroke="#d9a441" stroke-width="4" fill="none" opacity=".7"/>
  </svg>`;
}

// The gardener-automaton portrait used on the left of every fight.
export function gardenerArt() {
  return `<svg viewBox="0 0 200 220" class="gardener-svg" aria-label="The Brass Gardener">
    <ellipse cx="100" cy="208" rx="52" ry="9" fill="#000" opacity=".3"/>
    <path d="M86 158 L80 202 M114 158 L122 202" stroke="#6b4f2e" stroke-width="13" stroke-linecap="round"/>
    <path d="M66 204 L94 204 M108 204 L136 204" stroke="#3a2a1a" stroke-width="9" stroke-linecap="round"/>
    <rect x="64" y="92" width="72" height="72" rx="16" fill="#c98a2d"/>
    <rect x="64" y="92" width="72" height="72" rx="16" fill="none" stroke="#7a5216" stroke-width="4"/>
    <rect x="78" y="106" width="44" height="34" rx="8" fill="#173f35"/>
    <path d="M100 134 Q100 118 100 112 M100 122 Q88 122 84 112 M100 118 Q112 118 116 108" stroke="#7fb069" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="108" r="5" fill="#ef476f"/>
    <circle cx="82" cy="152" r="4" fill="#7a5216"/><circle cx="118" cy="152" r="4" fill="#7a5216"/>
    <path d="M64 108 Q38 116 34 144" stroke="#a8742a" stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="34" cy="150" r="10" fill="#8a6544"/>
    <path d="M136 108 Q162 98 168 72" stroke="#a8742a" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M168 72 L186 44 M168 72 L150 48" stroke="#d9dee6" stroke-width="7" stroke-linecap="round"/>
    <circle cx="168" cy="74" r="7" fill="#7a5216"/>
    <circle cx="100" cy="62" r="30" fill="#e0a458"/>
    <circle cx="100" cy="62" r="30" fill="none" stroke="#7a5216" stroke-width="4"/>
    <path d="M62 52 Q100 30 138 52 L146 42 Q100 12 54 42Z" fill="#386641"/>
    <circle cx="89" cy="62" r="6" fill="#173f35"/><circle cx="89" cy="62" r="2.5" fill="#a7f3d0"/>
    <circle cx="111" cy="62" r="6" fill="#173f35"/><circle cx="111" cy="62" r="2.5" fill="#a7f3d0"/>
    <path d="M88 78 Q100 84 112 78" stroke="#7a5216" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M100 32 L100 18 M100 18 Q88 10 82 18 M100 18 Q112 10 118 18" stroke="#57a773" stroke-width="5" fill="none" stroke-linecap="round"/>
  </svg>`;
}
