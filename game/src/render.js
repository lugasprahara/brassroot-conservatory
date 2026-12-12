// render.js — every screen of the conservatory as HTML strings.
// The stage is a fixed 1280x720 glasshouse; main.js scales it to the window
// and routes clicks by data-action. Rendering is a pure function of G, so a
// screenshot scene and a live game go through exactly the same code.

import { CARD_LIBRARY, cardDef } from './cards.js';
import { gardenerArt } from './enemies.js';
import { icon, intentBadge } from './icons.js';
import { ROOM_KINDS, reachableRooms } from './map.js';
import { RELIC_LIBRARY } from './state.js';
import { intentDamage } from './combat.js';

export function renderGame(G) {
  const screens = {
    title: titleScreen,
    map: mapScreen,
    combat: combatScreen,
    reward: rewardScreen,
    rest: restScreen,
    shop: shopScreen,
    event: eventScreen,
    end: endScreen,
  };
  const screen = (screens[G.screen] || titleScreen)(G);
  return `
    ${glasshouseBackdrop()}
    ${G.screen === 'title' ? '' : topBar(G)}
    <main class="screen screen-${G.screen}">${screen}</main>
    ${G.overlay ? overlayHtml(G) : ''}
    ${G.toast ? `<div class="toast">${G.toast}</div>` : ''}
  `;
}

// Arched panes, hanging vines and drifting motes behind everything.
function glasshouseBackdrop() {
  let arches = '';
  for (let i = 0; i < 5; i++) {
    const x = 60 + i * 250;
    arches += `<path d="M${x} 720 L${x} 240 Q${x} 90 ${x + 105} 90 Q${x + 210} 90 ${x + 210} 240 L${x + 210} 720" />`;
    arches += `<path d="M${x + 105} 90 L${x + 105} 720 M${x} 330 L${x + 210} 330 M${x} 520 L${x + 210} 520" />`;
  }
  let vines = '';
  const vineXs = [36, 300, 640, 980, 1240];
  vineXs.forEach((x, i) => {
    const len = 150 + (i % 3) * 70;
    vines += `<path class="vine" d="M${x} -10 Q${x + 26} ${len * 0.4} ${x - 8} ${len * 0.7} Q${x - 26} ${len} ${x + 6} ${len + 46}" />`;
    for (let j = 0; j < 5; j++) {
      const y = 26 + j * (len / 4.4);
      const side = j % 2 === 0 ? 1 : -1;
      vines += `<ellipse class="vine-leaf" cx="${x + side * 17}" cy="${y}" rx="17" ry="8" transform="rotate(${side * 34} ${x + side * 17} ${y})" />`;
    }
  });
  let motes = '';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % 1280;
    const y = 60 + ((i * 97) % 560);
    motes += `<circle class="mote" cx="${x}" cy="${y}" r="${1.6 + (i % 3)}" style="animation-delay:${(i % 7) * 0.9}s" />`;
  }
  return `<div class="backdrop" aria-hidden="true">
    <svg class="arches" viewBox="0 0 1280 720" preserveAspectRatio="none">${arches}</svg>
    <svg class="vines" viewBox="0 0 1280 720">${vines}${motes}</svg>
    <div class="floor-glow"></div>
    <div class="vignette"></div>
  </div>`;
}

// HP, gold, deck, relics and seed — always visible once a run starts.
function topBar(G) {
  const relics = G.relics.map((id) => {
    const relic = RELIC_LIBRARY[id];
    return `<span class="relic-chip" title="${relic.name}: ${relic.text}">${icon(relic.icon, 'glyph relic-glyph')}</span>`;
  }).join('');
  const floorLabel = G.position
    ? `Floor ${G.position.floor + 1} / ${G.map.floorCount}`
    : 'The Conservatory';
  return `<header class="topbar">
    <div class="brand">${icon('sprout', 'glyph brand-glyph')} Brassroot Conservatory</div>
    <div class="top-stat floor-stat">${floorLabel}</div>
    <div class="top-stat hp-stat">${icon('heart', 'glyph stat-glyph')} ${G.hp}<span class="stat-max">/${G.maxHp}</span>
      <span class="hp-track"><span class="hp-fill" style="width:${Math.max(0, (G.hp / G.maxHp) * 100)}%"></span></span>
    </div>
    <div class="top-stat gold-stat">${icon('coin', 'glyph stat-glyph')} ${G.gold}</div>
    <button class="top-stat deck-button" data-action="open-deck" title="View your deck">
      ${icon('deck', 'glyph stat-glyph')} Deck ${G.deck.length}
    </button>
    <div class="relic-row">${relics || '<span class="relic-none">no relics yet</span>'}</div>
    <div class="top-stat seed-stat">Seed ${G.seed}</div>
    <button class="top-stat mute-button" data-action="toggle-mute" title="Mute (M)">${G.muted ? 'Muted' : 'Sound'}</button>
  </header>`;
}

// ---- title -------------------------------------------------------------------

function titleScreen(G) {
  return `<section class="title-wrap">
    <div class="title-left">
      <div class="title-kicker">A clockwork-botanical roguelike deckbuilder</div>
      <h1 class="game-title">Brassroot<br/>Conservatory</h1>
      <p class="title-story">You are the brass gardener, last keeper of the glasshouse.
      Prune the pest courts, grow a deck of seeds and tools, and face
      <strong>Mother Bloom</strong> in the dome.</p>
      <div class="title-actions">
        <button class="big-button start-button" data-action="start-run">Begin the Pruning</button>
        <div class="seed-line">Run seed <strong>${G.seed}</strong>
          <button class="small-button" data-action="reroll-seed">new seed</button></div>
      </div>
      <div class="title-gardener">${gardenerArt()}</div>
    </div>
    <aside class="howto panel">
      <h2>How to play</h2>
      <ul>
        <li><strong>Climb the map.</strong> Pick a room each floor — fights, elites,
        a potting bench, the seed merchant, strange corners — until the dome.</li>
        <li><strong>Play cards.</strong> You draw 5 each turn and have
        <span class="energy-word">3 Energy</span>. Click a card, then click a pest
        to aim it. Keys <kbd>1</kbd>–<kbd>5</kbd> select, <kbd>E</kbd> ends the turn.</li>
        <li><strong>Read intents.</strong> The badge above each pest is exactly what
        it will do: attack, defend, buff, poison. Block before the big hits.</li>
        <li><strong>Grow combos.</strong> Stack Poison, hide behind Thorns, bank
        Bloom for Bloom Strike, draw with Skills under Moonflower.</li>
        <li><strong>Win rewards.</strong> After each fight take gold and one of
        three cards. Elites drop relics. Rest to heal or upgrade a card.</li>
      </ul>
      <div class="howto-keys"><kbd>1</kbd>–<kbd>5</kbd> select card · <kbd>E</kbd> end turn ·
      <kbd>D</kbd> deck · <kbd>M</kbd> mute</div>
    </aside>
  </section>`;
}

// ---- map ---------------------------------------------------------------------

function mapScreen(G) {
  const floors = G.map.floors;
  const reachable = new Set(reachableRooms(G).map((r) => `${r.floor}:${r.index}`));
  const pos = (room) => {
    const width = floors[room.floor].length;
    const x = 150 + ((room.index + 0.5) / width) * 760 + room.xJitter * 90;
    const y = 618 - room.floor * 65 + room.yJitter * 20 - (room.kind === 'boss' ? 18 : 0);
    return { x, y };
  };
  let paths = '';
  for (const floorRooms of floors) {
    for (const room of floorRooms) {
      const from = pos(room);
      for (const link of room.links) {
        const target = floors[room.floor + 1][link];
        const to = pos(target);
        const active = G.position && G.position.floor === room.floor && G.position.index === room.index;
        const walked = room.visited && target.visited;
        paths += `<path class="map-path${active ? ' path-active' : ''}${walked ? ' path-walked' : ''}"
          d="M${from.x} ${from.y} Q${(from.x + to.x) / 2} ${(from.y + to.y) / 2 - 14} ${to.x} ${to.y}" />`;
      }
    }
  }
  let nodes = '';
  for (const floorRooms of floors) {
    for (const room of floorRooms) {
      const { x, y } = pos(room);
      const kind = ROOM_KINDS[room.kind];
      const isReachable = reachable.has(`${room.floor}:${room.index}`);
      const isCurrent = G.position && G.position.floor === room.floor && G.position.index === room.index;
      const classes = ['map-node', `node-${room.kind}`];
      if (isReachable) classes.push('node-reachable');
      if (room.visited) classes.push('node-visited');
      if (isCurrent) classes.push('node-current');
      if (room.kind === 'boss') classes.push('node-boss');
      nodes += `<button class="${classes.join(' ')}" style="left:${x}px;top:${y}px"
        ${isReachable ? `data-action="enter-room" data-arg="${room.floor}:${room.index}"` : 'disabled'}
        title="${kind.name} — ${kind.blurb}">
        <span class="node-icon">${icon(kind.icon, 'glyph node-glyph')}</span>
        <span class="node-label">${room.kind === 'boss' ? 'Mother Bloom' : kind.name}</span>
        ${room.visited ? '<span class="node-check">✓</span>' : ''}
        ${isCurrent ? '<span class="node-you">YOU</span>' : ''}
      </button>`;
    }
  }
  const legend = Object.entries(ROOM_KINDS).map(([key, kind]) =>
    `<div class="legend-row"><span class="legend-icon node-${key}">${icon(kind.icon, 'glyph legend-glyph')}</span>
     <span><strong>${kind.name}</strong><br/><small>${kind.blurb}</small></span></div>`).join('');
  const prompt = G.position
    ? 'Choose the next room — the dome is getting closer.'
    : 'Choose your first room on the ground floor.';
  return `<section class="map-wrap">
    <div class="map-board">
      <h2 class="screen-title map-title">The Conservatory Floors</h2>
      <p class="screen-subtitle">${prompt}</p>
      <svg class="map-paths" viewBox="0 0 980 670">${paths}</svg>
      ${nodes}
    </div>
    <aside class="map-side panel">
      <h3>Rooms</h3>
      ${legend}
      <div class="map-run-summary">
        <div>HP <strong>${G.hp}/${G.maxHp}</strong> · Gold <strong>${G.gold}</strong></div>
        <div>Deck <strong>${G.deck.length} cards</strong> · Relics <strong>${G.relics.length}</strong></div>
        <div>Battles won <strong>${G.stats.battles}</strong></div>
      </div>
    </aside>
  </section>`;
}

// ---- cards -------------------------------------------------------------------

// One card face. opts: action/arg for clicks, extra classes, price badge.
export function cardHtml(card, opts = {}) {
  const def = cardDef(card);
  const classes = ['card', `card-${def.type}`, `rarity-${def.rarity}`];
  if (def.upgraded) classes.push('card-upgraded');
  if (opts.extraClass) classes.push(opts.extraClass);
  const keywords = (def.keywords || []).map((k) =>
    `<span class="keyword">${k === 'exhaust' ? 'Exhaust' : 'Retain'}</span>`).join('');
  const tag = opts.action ? 'button' : 'div';
  const actionAttrs = opts.action
    ? `data-action="${opts.action}" data-arg="${opts.arg ?? ''}"` : '';
  return `<${tag} class="${classes.join(' ')}" ${actionAttrs}
      ${opts.style ? `style="${opts.style}"` : ''} title="${def.name} — ${def.text}">
    <span class="card-cost">${def.cost}</span>
    <span class="card-name">${def.name}</span>
    <span class="card-art" style="--card-hue:${def.hue}">${icon(def.icon, 'glyph card-glyph')}</span>
    <span class="card-type">${def.type}${def.rarity !== 'starter' ? ` · ${def.rarity}` : ''}</span>
    <span class="card-text">${def.text}</span>
    ${keywords ? `<span class="card-keywords">${keywords}</span>` : ''}
    ${opts.price !== undefined ? `<span class="card-price">${icon('coin', 'glyph price-glyph')} ${opts.price}</span>` : ''}
    ${opts.hotkey ? `<span class="card-hotkey">${opts.hotkey}</span>` : ''}
  </${tag}>`;
}

// ---- combat ------------------------------------------------------------------

function statusChips(statuses) {
  const chips = [];
  const add = (label, value, tone) => {
    if (value > 0) chips.push(`<span class="status-chip chip-${tone}">${label} ${value}</span>`);
  };
  add('Block', statuses.block, 'block');
  add('Poison', statuses.poison, 'poison');
  add('Thorns', statuses.thorns, 'thorns');
  add('Strength', statuses.strength, 'buff');
  add('Bloom', statuses.bloom, 'bloom');
  add('Weak', statuses.weak, 'debuff');
  add('Vulnerable', statuses.vulnerable, 'debuff');
  return chips.length ? `<div class="status-row">${chips.join('')}</div>` : '';
}

function fxFor(G, uid) {
  const mine = G.combat.fx.filter(
    (fx) => fx.uid === uid && (fx.kind === 'damage' || fx.kind === 'text'));
  return mine.map((fx, i) => {
    // Stack simultaneous numbers vertically so they never hide each other.
    const style = `animation-delay:${Math.min(i * 0.13, 0.9)}s;top:calc(13% + ${i * 48}px)`;
    if (fx.kind === 'damage') {
      const main = fx.amount > 0 ? `-${fx.amount}` : 'Blocked';
      const sub = fx.blocked > 0 && fx.amount > 0 ? `<small>${fx.blocked} blocked</small>` : '';
      return `<span class="fx-number ${fx.amount > 0 ? 'fx-hurt' : 'fx-blocked'}" style="${style}">${main}${sub}</span>`;
    }
    return `<span class="fx-number fx-${fx.tone || 'buff'}" style="${style}">${fx.text}</span>`;
  }).join('');
}

function pestHtml(G, pest) {
  const C = G.combat;
  const badge = intentBadge(pest.intent, intentDamage(G, pest));
  const targeted = C.selected !== null && !pest.dead;
  const lunging = C.fx.some((fx) => fx.kind === 'lunge' && fx.uid === pest.uid);
  const hpPct = Math.max(0, (pest.hp / pest.maxHp) * 100);
  return `<div class="pest${pest.dead ? ' pest-dead' : ''}${targeted ? ' pest-targetable' : ''}${lunging ? ' pest-lunge' : ''}"
      ${targeted ? `data-action="target-pest" data-arg="${pest.uid}"` : ''}>
    <div class="intent-badge intent-${badge.tone}" title="${pest.intent.label}">
      ${icon(badge.icon, 'glyph intent-glyph')}<span>${badge.text}</span>
      <span class="intent-label">${pest.intent.label}</span>
    </div>
    <div class="pest-art">${pest.art()}</div>
    <div class="pest-name">${pest.name}</div>
    <div class="hp-bar pest-hp"><span class="hp-fill" style="width:${hpPct}%"></span>
      <span class="hp-text">${pest.hp} / ${pest.maxHp}</span>
      ${pest.block > 0 ? `<span class="block-badge">${icon('shield', 'glyph block-glyph')} ${pest.block}</span>` : ''}
    </div>
    ${statusChips(pest)}
    <div class="fx-layer">${fxFor(G, pest.uid)}</div>
  </div>`;
}

function combatScreen(G) {
  const C = G.combat;
  const P = C.player;
  const roomName = C.kind === 'boss' ? 'The Dome — Mother Bloom'
    : C.kind === 'elite' ? 'Elite Pest Room' : 'Pest Room';
  const selectedCard = C.selected !== null ? C.hand[C.selected] : null;
  const banner = C.over
    ? (C.won ? 'Victory!' : 'The gardener falls…')
    : selectedCard
      ? `Choose a pest for ${cardDef(selectedCard).name}`
      : `Turn ${C.turn} — play cards, then end your turn`;
  const hand = C.hand.map((card, i) => {
    const def = cardDef(card);
    const mid = (C.hand.length - 1) / 2;
    const angle = (i - mid) * 4.5;
    const lift = Math.abs(i - mid) * 7;
    const classes = [];
    if (def.cost > C.energy) classes.push('card-unaffordable');
    if (C.selected === i) classes.push('card-selected');
    return cardHtml(card, {
      action: 'click-card', arg: i, hotkey: i + 1,
      extraClass: classes.join(' '),
      style: `--fan-angle:${angle}deg;--fan-lift:${lift}px;z-index:${10 + i}`,
    });
  }).join('');
  const playedFx = C.fx.filter((fx) => fx.kind === 'played')
    .map((fx) => `<div class="played-splash">${fx.name}</div>`).join('');
  const logLines = C.log.slice(-3).map((line) => `<div>${line}</div>`).join('');
  return `<section class="combat-wrap">
    <div class="combat-banner">
      <span class="banner-room">Floor ${G.position.floor + 1} · ${roomName}</span>
      <span class="banner-turn">${banner}</span>
    </div>
    <div class="player-zone">
      <div class="player-art">${gardenerArt()}</div>
      <div class="player-name">Brass Gardener</div>
      <div class="hp-bar player-hp"><span class="hp-fill" style="width:${Math.max(0, (G.hp / G.maxHp) * 100)}%"></span>
        <span class="hp-text">${G.hp} / ${G.maxHp}</span>
        ${P.block > 0 ? `<span class="block-badge">${icon('shield', 'glyph block-glyph')} ${P.block}</span>` : ''}
      </div>
      ${statusChips(P)}
      <div class="fx-layer">${fxFor(G, 'player')}</div>
    </div>
    <div class="pest-row">${C.enemies.map((pest) => pestHtml(G, pest)).join('')}</div>
    ${playedFx}
    <div class="combat-log">${logLines}</div>
    <div class="energy-orb" title="Energy: play cards up to this total each turn">
      <span class="energy-value">${C.energy}<small>/${C.maxEnergy}</small></span>
      <span class="energy-label">ENERGY</span>
    </div>
    <div class="pile pile-draw" title="Draw pile">
      <span class="pile-stack">${icon('deck', 'glyph pile-glyph')}</span>
      <span class="pile-count">${C.drawPile.length}</span><span class="pile-label">Draw</span>
    </div>
    <div class="pile pile-discard" title="Discard pile">
      <span class="pile-stack pile-stack-discard">${icon('leaf', 'glyph pile-glyph')}</span>
      <span class="pile-count">${C.discardPile.length}</span><span class="pile-label">Discard</span>
    </div>
    <div class="hand-row">${hand || '<div class="hand-empty">No cards in hand</div>'}</div>
    <button class="end-turn-button" data-action="end-turn" ${C.over ? 'disabled' : ''}>
      End Turn <kbd>E</kbd>
    </button>
  </section>`;
}

// ---- reward / rest / shop / event / end --------------------------------------

function rewardScreen(G) {
  const R = G.reward;
  const relic = R.relic ? RELIC_LIBRARY[R.relic] : null;
  const cards = R.cards.map((card, i) =>
    cardHtml(card, { action: 'take-reward-card', arg: i, extraClass: 'card-choice' })).join('');
  return `<section class="center-wrap">
    <div class="panel reward-panel">
      <h2 class="screen-title">The Room Is Quiet</h2>
      <p class="screen-subtitle">You gather <strong class="gold-word">${icon('coin', 'glyph inline-glyph')} ${R.gold} gold</strong>
      ${R.healed ? ` and sunlight knits you for <strong>${R.healed} HP</strong>` : ''}.</p>
      ${relic ? `<div class="relic-banner">${icon(relic.icon, 'glyph relic-banner-glyph')}
        <span><strong>Relic found: ${relic.name}</strong><br/>${relic.text}</span></div>` : ''}
      <h3 class="choice-heading">Add one card to your deck</h3>
      <div class="choice-row">${cards}</div>
      <button class="big-button secondary" data-action="skip-reward">Skip the card</button>
    </div>
  </section>`;
}

function restScreen(G) {
  const healAmount = Math.floor(G.maxHp * 0.3);
  return `<section class="center-wrap">
    <div class="panel rest-panel">
      <h2 class="screen-title">The Potting Bench</h2>
      <p class="screen-subtitle">Sunlight through old glass. Tools laid out in a neat brass row.
      Your HP is <strong>${G.hp}/${G.maxHp}</strong>.</p>
      <div class="rest-choices">
        <button class="rest-choice" data-action="rest-heal">
          ${icon('heart', 'glyph rest-glyph')}
          <strong>Rest &amp; Oil</strong>
          <span>Heal ${healAmount} HP</span>
        </button>
        <button class="rest-choice" data-action="rest-upgrade">
          ${icon('up', 'glyph rest-glyph')}
          <strong>Sharpen a Tool</strong>
          <span>Upgrade one card in your deck</span>
        </button>
      </div>
    </div>
  </section>`;
}

function shopScreen(G) {
  const S = G.shop;
  const cards = S.cards.map((offer, i) => offer.sold
    ? '<div class="card card-sold"><span class="sold-text">SOLD</span></div>'
    : cardHtml(offer.card, {
        action: 'buy-card', arg: i, price: offer.price,
        extraClass: `card-choice${offer.price > G.gold ? ' card-unaffordable' : ''}`,
      })).join('');
  const relic = S.relic && !S.relicSold ? RELIC_LIBRARY[S.relic] : null;
  return `<section class="center-wrap">
    <div class="panel shop-panel">
      <h2 class="screen-title">The Seed Merchant</h2>
      <p class="screen-subtitle">“Everything grows, friend. Everything.” You have
        <strong class="gold-word">${icon('coin', 'glyph inline-glyph')} ${G.gold} gold</strong>.</p>
      <div class="choice-row">${cards}</div>
      <div class="shop-services">
        ${relic ? `<button class="service-button" data-action="buy-relic" ${S.relicPrice > G.gold ? 'disabled' : ''}>
          ${icon(relic.icon, 'glyph service-glyph')}
          <span><strong>${relic.name}</strong><br/><small>${relic.text}</small></span>
          <span class="service-price">${icon('coin', 'glyph price-glyph')} ${S.relicPrice}</span>
        </button>` : '<div class="service-done">Relic shelf empty</div>'}
        ${S.removeUsed
          ? '<div class="service-done">Compost bin full</div>'
          : `<button class="service-button" data-action="buy-remove" ${S.removePrice > G.gold ? 'disabled' : ''}>
              ${icon('compost', 'glyph service-glyph')}
              <span><strong>Compost a Card</strong><br/><small>Remove one card from your deck</small></span>
              <span class="service-price">${icon('coin', 'glyph price-glyph')} ${S.removePrice}</span>
            </button>`}
      </div>
      <button class="big-button secondary" data-action="leave-shop">Leave the stall</button>
    </div>
  </section>`;
}

function eventScreen(G) {
  const E = G.event;
  if (E.outcome) {
    return `<section class="center-wrap"><div class="panel event-panel">
      <h2 class="screen-title">${E.def.title}</h2>
      <p class="event-outcome">${E.outcome}</p>
      <button class="big-button" data-action="leave-event">Walk on</button>
    </div></section>`;
  }
  const choices = E.def.choices.map((choice, i) => {
    const blocked = choice.canAfford && !choice.canAfford(G);
    return `<button class="event-choice" data-action="event-choice" data-arg="${i}" ${blocked ? 'disabled' : ''}>
      <strong>${choice.label}</strong><span>${choice.detail}</span>
    </button>`;
  }).join('');
  return `<section class="center-wrap"><div class="panel event-panel">
    <h2 class="screen-title">${E.def.title}</h2>
    <p class="event-body">${E.def.body}</p>
    <div class="event-choices">${choices}</div>
  </div></section>`;
}

function endScreen(G) {
  const S = G.stats;
  const relicNames = G.relics.map((id) => RELIC_LIBRARY[id].name).join(', ') || 'none';
  return `<section class="center-wrap"><div class="panel end-panel">
    <div class="end-art">${G.won ? icon('bloom', 'glyph end-glyph') : icon('leaf', 'glyph end-glyph')}</div>
    <h2 class="screen-title">${G.won ? 'The Conservatory Blooms Again' : 'Composted'}</h2>
    <p class="screen-subtitle">${G.won
      ? 'Mother Bloom folds her petals and sleeps. Sunlight returns to every pane, and the brass gardener winds down for a well-earned rest.'
      : 'Your gears still among the leaves. The pests inherit the glasshouse — this time. Another seed, another gardener.'}</p>
    <div class="end-stats">
      <div><span>Floors climbed</span><strong>${G.position ? G.position.floor + 1 : 0} / ${G.map.floorCount}</strong></div>
      <div><span>Battles won</span><strong>${S.battles}</strong></div>
      <div><span>Elites pruned</span><strong>${S.elites}</strong></div>
      <div><span>Cards played</span><strong>${S.cardsPlayed}</strong></div>
      <div><span>Damage dealt</span><strong>${S.damageDealt}</strong></div>
      <div><span>Gold gathered</span><strong>${S.goldEarned}</strong></div>
      <div><span>Final deck</span><strong>${G.deck.length} cards</strong></div>
      <div><span>HP left</span><strong>${G.hp}/${G.maxHp}</strong></div>
    </div>
    <p class="end-relics">Relics: ${relicNames} · Seed ${G.seed}</p>
    <button class="big-button" data-action="restart-run">Grow a New Run</button>
  </div></section>`;
}

// ---- overlays: deck view and card pickers ------------------------------------

function overlayHtml(G) {
  const mode = G.overlay;
  const titles = {
    deck: 'Your Deck',
    upgrade: 'Choose a card to upgrade',
    remove: 'Choose a card to compost',
  };
  const grouped = new Map();
  G.deck.forEach((card, index) => {
    const key = `${card.id}:${card.upgraded ? '+' : ''}`;
    if (!grouped.has(key)) grouped.set(key, { card, count: 0, firstIndex: index });
    grouped.get(key).count += 1;
  });
  const entries = [...grouped.values()]
    .sort((a, b) => cardDef(a.card).name.localeCompare(cardDef(b.card).name));
  const cards = entries.map(({ card, count, firstIndex }) => {
    const def = cardDef(card);
    const actionable = (mode === 'upgrade' && !card.upgraded) || mode === 'remove';
    return `<div class="deck-entry">
      ${cardHtml(card, actionable
        ? { action: mode === 'upgrade' ? 'pick-upgrade' : 'pick-remove', arg: firstIndex, extraClass: 'card-choice' }
        : { extraClass: mode === 'upgrade' && card.upgraded ? 'card-unaffordable' : '' })}
      ${count > 1 ? `<span class="deck-count">×${count}</span>` : ''}
      ${mode === 'upgrade' && !card.upgraded
        ? `<div class="upgrade-preview">→ ${CARD_LIBRARY[card.id].textPlus}</div>` : ''}
      <span class="deck-entry-name">${def.name}</span>
    </div>`;
  }).join('');
  return `<div class="overlay" data-action="close-overlay">
    <div class="overlay-panel panel">
      <div class="overlay-head">
        <h2>${titles[mode]}</h2>
        <span class="overlay-sub">${G.deck.length} cards${mode === 'deck' ? '' : ' — click one'}</span>
        <button class="small-button" data-action="close-overlay">Close ✕</button>
      </div>
      <div class="deck-grid">${cards}</div>
    </div>
  </div>`;
}
