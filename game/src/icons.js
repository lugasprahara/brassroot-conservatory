// icons.js — small inline SVG glyphs for cards, rooms, relics and intents.
// One 48x48 stroke style throughout, drawn for this game; icon(name) returns
// the SVG string, tinted by the caller's currentColor.

const PATHS = {
  shears: '<circle cx="14" cy="36" r="6"/><circle cx="14" cy="12" r="6"/><path d="M19 32 L40 10 M19 16 L40 38"/>',
  trowel: '<path d="M30 6 L42 18 L26 34 L14 22 Z"/><path d="M20 28 L8 40"/>',
  pane: '<rect x="10" y="6" width="28" height="36" rx="3"/><path d="M24 6 L24 42 M10 24 L38 24"/>',
  mist: '<path d="M14 38 Q24 20 34 38"/><path d="M18 26 l-3 -6 M24 22 l0 -8 M30 26 l3 -6"/><circle cx="24" cy="40" r="2"/>',
  sprout: '<path d="M24 42 L24 24"/><path d="M24 24 Q10 24 8 10 Q22 10 24 24Z"/><path d="M24 20 Q38 20 40 6 Q26 6 24 20Z"/>',
  thorn: '<path d="M10 42 Q24 24 38 6"/><path d="M18 32 l-8 0 M26 22 l-8 -2 M32 14 l-7 -3"/>',
  nettle: '<path d="M24 44 L24 16"/><path d="M24 28 Q10 28 8 14 Q22 14 24 28Z"/><path d="M24 22 Q38 22 40 8 Q26 8 24 22Z"/><path d="M14 40 l4 -4 M34 40 l-4 -4"/>',
  rake: '<path d="M24 44 L24 20"/><path d="M8 20 L40 20"/><path d="M12 20 L12 8 M20 20 L20 8 M28 20 L28 8 M36 20 L36 8"/>',
  bell: '<path d="M12 38 Q12 16 24 12 Q36 16 36 38"/><path d="M8 38 L40 38"/><circle cx="24" cy="43" r="3"/>',
  knife: '<path d="M8 40 Q26 38 40 10 Q28 8 14 26 Z"/><path d="M12 34 L6 42"/>',
  scythe: '<path d="M14 44 L34 12"/><path d="M34 12 Q18 4 6 14 Q22 16 34 12Z"/>',
  vial: '<path d="M20 6 L28 6 L28 14 Q38 22 38 32 a14 10 0 1 1 -28 0 Q10 22 20 14Z"/><path d="M14 32 Q24 27 34 32"/>',
  bloom: '<circle cx="24" cy="24" r="6"/><path d="M24 6 Q30 14 24 18 Q18 14 24 6Z"/><path d="M42 24 Q34 30 30 24 Q34 18 42 24Z"/><path d="M24 42 Q18 34 24 30 Q30 34 24 42Z"/><path d="M6 24 Q14 18 18 24 Q14 30 6 24Z"/>',
  flytrap: '<path d="M8 14 Q24 26 40 14 L36 30 Q24 38 12 30Z"/><path d="M14 20 l3 6 M24 24 l0 7 M34 20 l-3 6"/><path d="M24 36 L24 44"/>',
  trellis: '<path d="M12 44 L12 8 M24 44 L24 4 M36 44 L36 8"/><path d="M8 16 L40 16 M8 30 L40 30"/>',
  compost: '<path d="M8 40 Q12 22 24 20 Q36 22 40 40Z"/><path d="M16 28 q3 -4 6 0 M26 24 q3 -4 6 0"/>',
  sun: '<circle cx="24" cy="24" r="9"/><path d="M24 4 L24 10 M24 38 L24 44 M4 24 L10 24 M38 24 L44 24 M10 10 L14 14 M34 34 L38 38 M38 10 L34 14 M14 34 L10 38"/>',
  sack: '<path d="M16 14 Q24 8 32 14 L36 40 Q24 46 12 40Z"/><path d="M16 14 Q24 20 32 14"/>',
  briar: '<circle cx="24" cy="24" r="13"/><path d="M24 6 l0 6 M38 12 l-4 4 M42 26 l-6 -1 M36 40 l-4 -5 M22 42 l1 -6 M10 36 l5 -3 M6 22 l6 1 M12 10 l3 5"/>',
  pollen: '<circle cx="16" cy="18" r="4"/><circle cx="32" cy="14" r="3"/><circle cx="26" cy="30" r="5"/><circle cx="12" cy="34" r="3"/><circle cx="38" cy="32" r="3"/>',
  roots: '<path d="M24 6 L24 20"/><path d="M24 20 Q12 26 10 42 M24 20 Q24 34 20 44 M24 20 Q36 26 38 42 M24 20 Q30 32 30 44"/>',
  leaf: '<path d="M40 8 Q14 10 10 36 Q36 38 40 8Z"/><path d="M12 38 Q22 24 36 12"/>',
  can: '<path d="M16 18 L34 18 L32 42 L18 42Z"/><path d="M16 24 L6 16 M6 16 l-2 6 M34 22 Q44 24 42 34"/>',
  heart: '<path d="M24 42 Q6 28 8 15 Q10 6 19 8 Q24 10 24 15 Q24 10 29 8 Q38 6 40 15 Q42 28 24 42Z"/>',
  crown: '<path d="M8 38 L6 16 L18 26 L24 10 L30 26 L42 16 L40 38Z"/><path d="M10 44 L38 44"/>',
  hive: '<path d="M14 12 Q24 6 34 12 L38 26 Q24 32 10 26Z"/><path d="M12 30 Q24 36 36 30 L34 40 Q24 45 14 40Z"/>',
  moonflower: '<path d="M32 6 Q14 14 16 30 Q18 42 32 42 Q20 36 20 24 Q20 12 32 6Z"/><circle cx="36" cy="14" r="3"/>',
  pouch: '<path d="M16 16 Q24 10 32 16 L36 40 Q24 46 12 40Z"/><path d="M16 16 Q24 22 32 16 M20 30 q4 -6 8 0"/>',
  glove: '<path d="M16 44 L16 20 Q16 12 22 12 L22 8 Q28 8 28 16 L32 12 Q38 14 34 24 L34 44Z"/>',
  cloak: '<path d="M24 6 Q36 12 38 24 Q40 38 32 44 Q24 38 16 44 Q8 38 10 24 Q12 12 24 6Z"/>',
  swords: '<path d="M10 8 L34 34 M38 8 L14 34"/><path d="M8 38 l6 -6 M40 38 l-6 -6 M6 42 l4 -4 M42 42 l-4 -4"/>',
  bench: '<path d="M6 20 L42 20 M10 20 L10 42 M38 20 L38 42 M6 32 L42 32"/><circle cx="18" cy="12" r="5"/><path d="M30 16 q0 -8 8 -8 q0 8 -8 8"/>',
  shop: '<path d="M8 18 L12 8 L36 8 L40 18"/><path d="M8 18 Q12 24 16 18 Q20 24 24 18 Q28 24 32 18 Q36 24 40 18"/><path d="M12 26 L12 42 L36 42 L36 26"/>',
  question: '<path d="M16 16 Q16 7 24 7 Q33 7 33 15 Q33 21 24 24 L24 30"/><circle cx="24" cy="39" r="2.5"/>',
  shield: '<path d="M24 5 L40 11 L40 24 Q40 37 24 44 Q8 37 8 24 L8 11Z"/>',
  sword: '<path d="M12 36 L34 10 Q38 6 40 8 Q40 14 36 18 L16 40Z"/><path d="M10 30 L18 38 M8 42 l4 -4"/>',
  up: '<path d="M24 42 L24 12"/><path d="M12 22 L24 8 L36 22"/>',
  down: '<path d="M24 6 L24 36"/><path d="M12 26 L24 40 L36 26"/>',
  drop: '<path d="M24 5 Q38 24 38 32 a14 12 0 1 1 -28 0 Q10 24 24 5Z"/>',
  coin: '<circle cx="24" cy="24" r="16"/><path d="M24 14 L24 34 M17 19 Q24 15 31 19 Q31 24 24 25 Q17 26 17 30 Q24 34 31 30"/>',
  deck: '<rect x="12" y="8" width="24" height="34" rx="3"/><path d="M18 4 L36 4 M40 12 L40 38"/>',
  energy: '<path d="M27 4 L12 28 L22 28 L19 44 L36 19 L26 19Z"/>',
  skull: '<path d="M12 30 Q10 12 24 10 Q38 12 36 30 L32 30 L32 38 L16 38 L16 30Z"/><circle cx="18" cy="24" r="3.5"/><circle cx="30" cy="24" r="3.5"/>',
  star: '<path d="M24 5 L30 18 L44 19 L33 28 L37 42 L24 34 L11 42 L15 28 L4 19 L18 18Z"/>',
};

export function icon(name, cls = 'glyph') {
  const body = PATHS[name] || PATHS.star;
  return `<svg class="${cls}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

// Intent badge glyph + wording for a pest's telegraphed move.
export function intentBadge(move, damage) {
  switch (move.kind) {
    case 'attack': {
      const hits = move.hits || 1;
      return { icon: 'sword', text: hits > 1 ? `${damage}×${hits}` : `${damage}`, tone: 'attack' };
    }
    case 'defend': return { icon: 'shield', text: `${move.block}`, tone: 'defend' };
    case 'buff': return { icon: 'up', text: `+${move.strength} STR`, tone: 'buff' };
    case 'debuff': return { icon: 'down', text: move.weak ? `${move.weak} Weak` : `${move.vulnerable} Vuln`, tone: 'debuff' };
    case 'poison': return { icon: 'drop', text: `${move.poison} Poison`, tone: 'poison' };
    case 'heal': return { icon: 'heart', text: `+${move.heal} HP`, tone: 'heal' };
    case 'summon': return { icon: 'star', text: 'Summon', tone: 'buff' };
    default: return { icon: 'question', text: '?', tone: 'buff' };
  }
}
