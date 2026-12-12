# Brassroot Conservatory

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/lugasprahara/brassroot-conservatory/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/lugasprahara/brassroot-conservatory/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A clockwork-botanical **roguelike deckbuilder** in the browser. You are the
brass gardener, last keeper of a glass conservatory. Prune the pest courts,
grow a deck of seeds and tools, and face **Mother Bloom** in the dome.

![Cover](screenshots/1-cover.jpg)

## Play

No build step, no dependencies, no network. Serve the `game/` folder with any
static server, or from the repo root:

```sh
node serve.ts   # then open http://localhost:8080
```

## How it plays

- **Climb the map.** Eight branching floors of pest rooms, elites, a potting
  bench, the seed merchant and strange corners, ending at Mother Bloom.
- **Fight with a deck.** Draw 5 cards a turn, spend 3 Energy, click a card
  then click a pest to aim it. Keys `1`–`5` select, `E` ends the turn,
  `D` views your deck, `M` mutes.
- **Read intents.** The badge above each pest is exactly what it will do next:
  attack, defend, buff, debuff, poison, summon. Block before the big hits.
- **Grow combos.** 27 cards across attacks, skills and powers: stack Poison,
  hide behind Thorns, bank Bloom for Bloom Strike, draw with Skills under
  Moonflower, exhaust Sunlight for Energy.
- **Build the run.** After each fight take gold and one of three cards.
  Elites drop relics (8 to find). Rest to heal or upgrade a card; shop to buy
  cards and relics or compost a card out of your deck.
- **Seeded runs.** Every run has a seed (shown on screen); the same seed
  grows the same conservatory. Screenshot scenes live at
  `?shot=cover|map|reward|boss&seed=N`.

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | The page shell |
| `game/style.css` | The glasshouse look: brass, teal, cream cards |
| `game/src/main.js` | Input, screen flow, room-to-room journey |
| `game/src/state.js` | Run state, seeded RNG, relics |
| `game/src/cards.js` | The 27-card library (pure data) |
| `game/src/enemies.js` | Pest definitions, move patterns, SVG portraits |
| `game/src/map.js` | Branching floor plan and quiet-room events |
| `game/src/combat.js` | The fight engine: turns, energy, intents, statuses |
| `game/src/render.js` | Every screen as HTML |
| `game/src/icons.js` | Inline SVG glyphs and intent badges |
| `game/src/audio.js` | WebAudio synth sounds, no audio files |
| `game/src/shots.js` | Deterministic screenshot scenes |
| `main.ts` | Hands the entry in: copies `game/` + `screenshots/`, writes the dossier |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

writes `out/game/`, `out/screenshots/` and `out/dossier.json`.

## License

MIT — see [LICENSE](LICENSE).
