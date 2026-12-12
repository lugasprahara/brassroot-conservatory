// combat.js — the fight engine: turns, energy, intents and statuses.
// Pure logic over the run object G; it never touches the DOM. Everything the
// player should see happen is pushed into combat.fx (damage numbers, shakes,
// banners) for render.js to animate, and into combat.log as plain lines.

import { cardDef, makeCard } from './cards.js';
import { encounterFor, makePest } from './enemies.js';
import { hasRelic, shuffleInPlace } from './state.js';

export const HAND_SIZE = 5;
export const BASE_ENERGY = 3;

// ---- starting a fight --------------------------------------------------------

export function startCombat(G, kind) {
  const pestIds = encounterFor(kind, G.floor, G.rng);
  const floorScale = Math.floor(G.floor * 1.1);
  const combat = {
    kind,
    turn: 0,
    energy: BASE_ENERGY,
    maxEnergy: BASE_ENERGY,
    drawPile: shuffleInPlace(G.deck.map((c) => makeCard(c.id, c.upgraded)), G.rng),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemies: pestIds.map((id) => makePest(id, G.rng, kind === 'boss' ? 0 : floorScale)),
    player: {
      block: 0, strength: 0, thorns: 0, thornsKeep: false, bloom: 0,
      weak: 0, vulnerable: 0, poison: 0,
      powers: { bloomPerTurn: 0, beeDamage: 0, skillDraw: 0, skillBlock: 0 },
      firstAttackDone: false,
    },
    selected: null,      // hand index waiting for a target
    fx: [],
    log: [],
    over: false,
    won: false,
    bossEnraged: false,
  };
  G.combat = combat;
  if (hasRelic(G, 'wateringBell')) combat.player.block += 6;
  if (hasRelic(G, 'prismPane')) combat.player.bloom += 1;
  for (const pest of combat.enemies) telegraphIntent(G, pest);
  logLine(G, kind === 'boss' ? 'Mother Bloom unfurls above you!'
    : kind === 'elite' ? 'An elite pest blocks the path!'
    : 'Pests rustle out of the leaves!');
  beginPlayerTurn(G, true);
  return combat;
}

// The intent a pest telegraphs is the move it will actually make.
export function telegraphIntent(G, pest) {
  pest.intent = pest.moves[pest.moveIndex % pest.moves.length];
  return pest.intent;
}

// Damage one hit of an intent will deal right now (strength and weak folded in).
export function intentDamage(G, pest) {
  const move = pest.intent;
  if (!move || move.kind !== 'attack') return 0;
  let dmg = move.damage + pest.strength;
  if (pest.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (G.combat.player.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

// ---- turn structure ----------------------------------------------------------

export function beginPlayerTurn(G, firstTurn = false) {
  const C = G.combat;
  const P = C.player;
  C.turn += 1;
  P.block = 0;
  if (!P.thornsKeep) P.thorns = 0;
  C.energy = C.maxEnergy + (hasRelic(G, 'sunDial') && C.turn % 3 === 0 ? 1 : 0);
  if (P.poison > 0) {
    hurtPlayer(G, P.poison, 'Poison');
    P.poison -= 1;
    if (checkFightEnd(G)) return;
  }
  if (P.powers.bloomPerTurn > 0) P.bloom += P.powers.bloomPerTurn;
  if (P.powers.beeDamage > 0) {
    const alive = livingPests(G);
    if (alive.length > 0) {
      const target = alive[Math.floor(G.rng() * alive.length)];
      logLine(G, `Brass bees sting ${target.name} for ${P.powers.beeDamage}.`);
      damagePest(G, target, P.powers.beeDamage, 'bee');
      if (checkFightEnd(G)) return;
    }
  }
  const drawCount = HAND_SIZE + (firstTurn && hasRelic(G, 'seedPouch') ? 1 : 0);
  drawCards(G, drawCount);
}

export function drawCards(G, count) {
  const C = G.combat;
  for (let i = 0; i < count; i++) {
    if (C.hand.length >= 10) return;
    if (C.drawPile.length === 0) {
      if (C.discardPile.length === 0) return;
      C.drawPile = shuffleInPlace(C.discardPile, G.rng);
      C.discardPile = [];
      logLine(G, 'You shuffle your discard pile back into the deck.');
    }
    C.hand.push(C.drawPile.pop());
  }
}

export function endPlayerTurn(G) {
  const C = G.combat;
  if (C.over) return;
  C.selected = null;
  // Retain cards stay; the rest compost into the discard pile.
  const kept = [];
  for (const card of C.hand) {
    const def = cardDef(card);
    if ((def.keywords || []).includes('retain')) kept.push(card);
    else C.discardPile.push(card);
  }
  C.hand = kept;
  if (C.player.weak > 0) C.player.weak -= 1;
  if (C.player.vulnerable > 0) C.player.vulnerable -= 1;
  runEnemyPhase(G);
  if (!C.over) beginPlayerTurn(G);
}

// Every living pest acts on its telegraphed intent, then telegraphs the next.
export function runEnemyPhase(G) {
  const C = G.combat;
  for (const pest of [...C.enemies]) {
    if (C.over) return;
    if (pest.dead) continue;
    pest.block = 0;
    if (pest.poison > 0) {
      logLine(G, `Poison eats into ${pest.name} for ${pest.poison}.`);
      damagePest(G, pest, pest.poison, 'poison');
      pest.poison -= 1;
      if (checkFightEnd(G)) return;
      if (pest.dead) continue;
    }
    performIntent(G, pest);
    if (pest.weak > 0) pest.weak -= 1;
    if (pest.vulnerable > 0) pest.vulnerable -= 1;
    pest.moveIndex += 1;
    telegraphIntent(G, pest);
    if (checkFightEnd(G)) return;
  }
}

function performIntent(G, pest) {
  const C = G.combat;
  const move = pest.intent;
  pushFx(G, { kind: 'lunge', uid: pest.uid });
  switch (move.kind) {
    case 'attack': {
      const hits = move.hits || 1;
      for (let i = 0; i < hits; i++) {
        const dmg = intentDamage(G, pest);
        logLine(G, `${pest.name} uses ${move.label} for ${dmg}.`);
        hurtPlayer(G, dmg, pest.name);
        if (C.player.thorns > 0 && !pest.dead) {
          logLine(G, `Thorns prick ${pest.name} for ${C.player.thorns}.`);
          damagePest(G, pest, C.player.thorns, 'thorns');
        }
        if (G.hp <= 0 || pest.dead) break;
      }
      break;
    }
    case 'defend':
      pest.block += move.block;
      logLine(G, `${pest.name} uses ${move.label}: +${move.block} Block.`);
      pushFx(G, { kind: 'text', uid: pest.uid, text: `+${move.block} Block`, tone: 'block' });
      break;
    case 'buff':
      pest.strength += move.strength;
      logLine(G, `${pest.name} uses ${move.label}: +${move.strength} Strength.`);
      pushFx(G, { kind: 'text', uid: pest.uid, text: `+${move.strength} Strength`, tone: 'buff' });
      break;
    case 'debuff': {
      if (move.weak) C.player.weak += move.weak;
      if (move.vulnerable) C.player.vulnerable += move.vulnerable;
      logLine(G, `${pest.name} uses ${move.label} on you.`);
      pushFx(G, { kind: 'text', uid: 'player', text: move.weak ? `${move.weak} Weak` : `${move.vulnerable} Vulnerable`, tone: 'debuff' });
      break;
    }
    case 'poison':
      C.player.poison += move.poison;
      logLine(G, `${pest.name} uses ${move.label}: ${move.poison} Poison on you.`);
      pushFx(G, { kind: 'text', uid: 'player', text: `${move.poison} Poison`, tone: 'poison' });
      break;
    case 'heal': {
      const healed = Math.min(move.heal, pest.maxHp - pest.hp);
      pest.hp += healed;
      logLine(G, `${pest.name} uses ${move.label}: heals ${healed}.`);
      pushFx(G, { kind: 'text', uid: pest.uid, text: `+${healed} HP`, tone: 'heal' });
      break;
    }
    case 'summon': {
      if (livingPests(G).length < 3) {
        const helper = makePest(move.summon, G.rng, 0);
        telegraphIntent(G, helper);
        C.enemies.push(helper);
        logLine(G, `${pest.name} uses ${move.label}: an Aphid Knight joins!`);
        pushFx(G, { kind: 'text', uid: pest.uid, text: 'Summon!', tone: 'buff' });
      } else {
        pest.strength += 2;
        logLine(G, `${pest.name} strains, but the dome is full. +2 Strength.`);
      }
      break;
    }
  }
}

// ---- playing cards -----------------------------------------------------------

export function canAfford(G, card) {
  return cardDef(card).cost <= G.combat.energy;
}

// Play hand[handIndex]; targetUid picks the pest for single-target cards.
// Returns { ok } or { ok:false, reason } — main.js shows the reason.
export function playCard(G, handIndex, targetUid = null) {
  const C = G.combat;
  const card = C.hand[handIndex];
  if (!card || C.over) return { ok: false, reason: 'No card there.' };
  const def = cardDef(card);
  if (def.cost > C.energy) return { ok: false, reason: 'Not enough Energy.' };
  let target = null;
  if (def.target === 'enemy') {
    target = C.enemies.find((p) => p.uid === targetUid && !p.dead) || null;
    if (!target) return { ok: false, reason: 'Choose a pest to target.' };
  }
  C.energy -= def.cost;
  C.hand.splice(handIndex, 1);
  C.selected = null;
  G.stats.cardsPlayed += 1;
  pushFx(G, { kind: 'played', cardId: card.id, name: def.name });
  logLine(G, `You play ${def.name}.`);
  resolveCardEffects(G, def, target);
  if ((def.keywords || []).includes('exhaust') || def.type === 'power') {
    C.exhaustPile.push(card);
  } else {
    C.discardPile.push(card);
  }
  if (def.type === 'skill' && C.player.powers.skillDraw > 0 && !C.over) {
    drawCards(G, C.player.powers.skillDraw);
    if (C.player.powers.skillBlock > 0) C.player.block += C.player.powers.skillBlock;
  }
  checkFightEnd(G);
  return { ok: true };
}

function resolveCardEffects(G, def, target) {
  const C = G.combat;
  const P = C.player;
  const fx = def.fx;
  const targets = def.target === 'all' ? livingPests(G) : target ? [target] : [];

  if (fx.damage) {
    const hits = fx.hits || 1;
    for (const pest of targets) {
      for (let i = 0; i < hits && !pest.dead; i++) {
        let dmg = fx.damage + P.strength + (fx.perBloom ? fx.perBloom * P.bloom : 0);
        if (P.weak > 0) dmg = Math.floor(dmg * 0.75);
        if (pest.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
        damagePest(G, pest, Math.max(0, dmg), 'attack');
      }
      if (def.type === 'attack' && !P.firstAttackDone && hasRelic(G, 'thornGlove') && !pest.dead) {
        pest.poison += 3;
        pushFx(G, { kind: 'text', uid: pest.uid, text: '3 Poison', tone: 'poison' });
      }
      if (pest.dead && fx.killEnergy) {
        C.energy += fx.killEnergy;
        if (fx.killDraw) drawCards(G, fx.killDraw);
        logLine(G, `Grafting pays off: +${fx.killEnergy} Energy.`);
      }
    }
    if (def.type === 'attack') P.firstAttackDone = true;
  }
  if (fx.poison) for (const pest of targets) {
    if (pest.dead) continue;
    pest.poison += fx.poison;
    pushFx(G, { kind: 'text', uid: pest.uid, text: `${fx.poison} Poison`, tone: 'poison' });
  }
  if (fx.weak) for (const pest of targets) if (!pest.dead) pest.weak += fx.weak;
  if (fx.vulnerable) for (const pest of targets) if (!pest.dead) pest.vulnerable += fx.vulnerable;
  if (fx.block) P.block += fx.block;
  if (fx.strength) P.strength += fx.strength;
  if (fx.thorns) P.thorns += fx.thorns;
  if (fx.thornsKeep) P.thornsKeep = true;
  if (fx.bloom) P.bloom += fx.bloom;
  if (fx.energy) C.energy += fx.energy;
  if (fx.heal) {
    const healed = Math.min(fx.heal, G.maxHp - G.hp);
    G.hp += healed;
    pushFx(G, { kind: 'text', uid: 'player', text: `+${healed} HP`, tone: 'heal' });
  }
  if (fx.bloomPerTurn) P.powers.bloomPerTurn += fx.bloomPerTurn;
  if (fx.beeDamage) P.powers.beeDamage += fx.beeDamage;
  if (fx.skillDraw) P.powers.skillDraw += fx.skillDraw;
  if (fx.skillBlock) P.powers.skillBlock += fx.skillBlock;
  if (fx.draw) drawCards(G, fx.draw);
}

// ---- damage plumbing ---------------------------------------------------------

export function livingPests(G) {
  return G.combat.enemies.filter((p) => !p.dead);
}

// Block soaks first; the rest bites. Returns HP actually lost.
export function damagePest(G, pest, amount, source = 'attack') {
  if (pest.dead || amount <= 0) {
    if (amount === 0) pushFx(G, { kind: 'text', uid: pest.uid, text: '0', tone: 'block' });
    return 0;
  }
  const soaked = Math.min(pest.block, amount);
  pest.block -= soaked;
  const lost = amount - soaked;
  pest.hp -= lost;
  G.stats.damageDealt += lost;
  pest.flash = Date.now();
  pushFx(G, { kind: 'damage', uid: pest.uid, amount: lost, blocked: soaked, source });
  if (pest.hp <= 0) {
    pest.hp = 0;
    pest.dead = true;
    logLine(G, `${pest.name} wilts away.`);
    pushFx(G, { kind: 'death', uid: pest.uid, name: pest.name });
  } else if (pest.id === 'mother' && !G.combat.bossEnraged && pest.hp <= pest.maxHp / 2) {
    G.combat.bossEnraged = true;
    pest.strength += 3;
    logLine(G, 'Mother Bloom shrieks and swells: +3 Strength!');
    pushFx(G, { kind: 'text', uid: pest.uid, text: 'ENRAGED +3 Strength', tone: 'buff' });
  }
  return lost;
}

export function hurtPlayer(G, amount, sourceName) {
  const P = G.combat.player;
  const soaked = Math.min(P.block, amount);
  P.block -= soaked;
  const lost = amount - soaked;
  G.hp -= lost;
  pushFx(G, { kind: 'damage', uid: 'player', amount: lost, blocked: soaked, source: sourceName });
  if (lost > 0) logLine(G, `You take ${lost} damage${soaked ? ` (${soaked} blocked)` : ''}.`);
  else if (amount > 0) logLine(G, `Your Block absorbs it all.`);
  return lost;
}

export function checkFightEnd(G) {
  const C = G.combat;
  if (!C || C.over) return C ? C.over : false;
  if (G.hp <= 0) {
    G.hp = 0;
    C.over = true;
    C.won = false;
    logLine(G, 'Your gears wind down among the leaves…');
    return true;
  }
  if (livingPests(G).length === 0) {
    C.over = true;
    C.won = true;
    logLine(G, 'The room is quiet again. The conservatory breathes.');
    return true;
  }
  return false;
}

// ---- fx + log ----------------------------------------------------------------

export function pushFx(G, fx) {
  if (G.combat) G.combat.fx.push({ ...fx, at: Date.now() });
}

export function logLine(G, line) {
  if (G.combat) {
    G.combat.log.push(line);
    if (G.combat.log.length > 40) G.combat.log.shift();
  }
  G.log.push(line);
}
