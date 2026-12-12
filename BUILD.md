# BUILD.md — best-roguelike-deckbuilder-game-20261212-1600 ($100, closes 2026-12-13T16:00Z)

## Goal
Complete original roguelike deckbuilder, static files under game/, no build
step, no network. Judge sees screenshots (cover first) + source outline.
Criteria: complete game shown (deck, hand, energy, enemy intents, room map
ending a run); fun/depth; feel/polish; look/originality; source structure.

## Field study (this run, 2026-12-13)
GitHub search by competition slug: 241 entrant repos already; sampled
titles/descriptions only (~20). Modal take is dark and saturated:
Ember/Ashen/Tide/Drowned/Lantern decks, flooded stairs, cinder mothers
(Ember Atlas, Emberfall, Ashen Tide, Saltbound, Gloamwick, Lantern
Archive…). Outliers: origami (Paper Shogun), kitchen-witch (Kettle Coven),
"every card you discard, the boss draws". Gap: a bright, cheerful,
daytime game with a signature timing mechanic nobody else is using —
it will stand out instantly in the contact sheet against the dark field.

## Concept — "Bloomline Express"
You are the conductor-gardener of a flower train. Ride a branching route
of 9 station rows (pest stops / elite pests / tea sidings / seed stalls /
wayside tales) to the Thistle Terminus and prune the Bramble Baron.
Signature mechanic: the **Season Wheel** turns every turn
(Spring→Summer→Autumn→Winter, forecast shown). Every card has a season;
playing it in its own season strengthens it (+3 dmg / +4 block / +1 draw…)
and gains 1 **Bloom**; filling Bloom (3) grants +1 Energy and draws a card
mid-turn. Drafting becomes planning around the wheel, not just picking
big numbers. 34 cards, 10 relics, 13 pest types (3 elites + summoning
boss), intents telegraphed, block/Weak/Exposed/Sunshine/Thorns/Regen,
draft 1-of-3 or skip, shop (cards/relic/heal/remove), rest (heal/upgrade),
4 story events, score breakdown, seed param, restart, pause/help/deck
viewer, keys 1–9/E/H/M/P/R + mouse click-to-target, WebAudio synth + mute,
card hover lift, floating damage numbers, in-season glow.
?seed= deterministic; ?shot=play|map|reward|end staging + window.__shotReady.

## Architecture (all own code, split by job)
- game/index.html — shell, loads src/style.css + src/main.js (module).
- game/src/config.js — seasons, tuning, node metadata, help text.
- game/src/random.js — seeded mulberry32 RNG.
- game/src/cards.js — 34-card pool, 10 relics, upgrades, prices.
- game/src/enemies.js — pest defs, intent patterns/labels, encounters.
- game/src/mapgen.js — branching route generation + connectivity check.
- game/src/combat.js — pure combat core: piles, energy, Season Wheel,
  Bloom, damage math, intent resolution (no DOM, unit-tested).
- game/src/run.js — run state: travel, rewards, shop, rest, events, score.
- game/src/art.js — original inline-SVG pests, conductor, train scenery.
- game/src/render.js — all screens (title/map/combat/draft/shop/rest/
  event/end) + overlays.
- game/src/input.js — mouse delegation + keyboard shortcuts.
- game/src/audio.js — WebAudio synth sfx, mute.
- game/src/shots.js — deterministic screenshot staging.
- game/src/main.js — boot, ?seed/?shot params, action dispatcher.
- main.ts / serve.ts — handover (kit buildDossier) + local server :8137.
- vendor/makefun-game.ts — kit copy, unchanged (sanctioned).
- test-game.mjs — node tests incl. greedy-bot balance simulation.

## Progress
- [x] Field study done (241 repos; modal = dark ember/ash/tide/lantern;
      gap = bright flower train + Season Wheel/Bloom timing).
- [x] Game source written + revised in-session (balance softening after
      bot sim; combat-log overlap + map node crowding fixed after
      screenshot review). No network refs in game/ (grep clean).
- [x] Tests: node test-game.mjs — 10/10 pass. Damage math, season bonus,
      map connectivity (60 seeds, all reach boss), deck cycling, intent
      resolution, Bloom trigger, energy gate, wheel turning. Balance:
      greedy bot early fights 40/40, full-run wins 5/120, avg floor 7.5/10
      (bot drafts/plays naively; a planning human does far better).
- [x] Screenshots: real Chromium (Playwright chromium-1148 headless)
      1280×800 JPEG q88, visually verified, cover = mid-combat with hand,
      2/3 energy, Season Wheel, Bloom 2/3, two enemies with intents:
      1-combat 151,580 B / 2-map 144,466 B / 3-reward 120,644 B /
      4-end 155,779 B — all ≤262,144 B. Title screen also render-checked.
- [x] Handover verified: MAKEFUN_OUTPUT_DIR=/tmp/rogue-out node main.ts
      → dossier.json 876,189 B, game/ + 4 screenshots copied, no error.
- [x] README generated with make-readme.py (3 badges verified);
      LICENSE (MIT); .makefun/owner.json; shots.json (4 shots).
- [x] Local git mirror committed (see parent report for hash).
- [ ] NEXT (parent/next run): export this subagent session's usage rows
      into muse-usage, create GitHub repo **makefun-roguelike-deckbuilder**,
      push ALL files (game/, screenshots/, vendor/, main.ts, serve.ts,
      shots.json, README, LICENSE, .makefun/owner.json, BUILD.md,
      test-game.mjs), bundle with this session, local check, submit
      before **2026-12-13T16:00Z**. Blind rounds 04:00 / 10:00 / 16:00Z
      Dec 13 — earlier submit = more rounds. Do NOT let submit-entry.sh
      overwrite pushed game files; submit for GitHub HEAD.
