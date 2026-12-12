// shots.js — deterministic screenshot staging (?shot=play|map|reward|end).
// Each stage uses the real systems, then arranges a readable mid-run moment.

import { makeCardInstance } from "./cards.js";
import { createCombat, logLine } from "./combat.js";
import { nodeById } from "./mapgen.js";

function growDeck(run) {
  const extra = ["sunbeam", "seed-bomb", "bramble-coat", "harvest-moon", "frost-nip",
    "golden-hour", "acorn-volley", "rain-barrel", "conductor-whistle", "snowdrift"];
  for (const id of extra) run.deck.push(makeCardInstance(id));
  run.deck[0].up = true;
  run.deck[2].up = true;
}

function markPath(run, steps) {
  let current = null;
  for (let i = 0; i < steps; i++) {
    const options = current === null
      ? run.map.byRow[0]
      : nodeById(run.map, current).next.map((id) => nodeById(run.map, id));
    const node = options[Math.min(1, options.length - 1)];
    node.visited = true;
    current = node.id;
    run.floor = node.row + 1;
  }
  run.currentNodeId = current;
}

export function stageShot(run, kind) {
  growDeck(run);
  run.gold = 137;
  run.relics = ["brass-can", "picnic-hamper", "express-lamp"];
  if (kind === "map") {
    markPath(run, 4);
    run.hp = 54;
    run.screen = "map";
    return;
  }
  if (kind === "reward") {
    markPath(run, 3);
    run.hp = 49;
    run.reward = { gold: 58, relic: "evergreen-pass", choices: ["midsummer-express", "pollinator", "aurora-signal"], boss: false };
    run.screen = "reward";
    return;
  }
  if (kind === "end") {
    markPath(run, 5);
    run.floor = run.map.rows + 1;
    run.hp = 31;
    run.won = true;
    run.stats = { kills: 17, cardsPlayed: 86, turns: 34, goldEarned: 412, fightsWon: 9 };
    run.relics = ["brass-can", "picnic-hamper", "express-lamp", "evergreen-pass", "thorny-badge"];
    run.screen = "end";
    return;
  }
  // Default: mid-combat cover shot — hand, energy, intents, Season Wheel.
  markPath(run, 4);
  run.floor = 5;
  run.hp = 57;
  run.combat = createCombat(run, ["crow", "hail"], "combat");
  const combat = run.combat;
  combat.seasonIdx = 1; // Summer: Sunbeam + Golden Hour glow in-season
  combat.turn = 3;
  combat.energy = 2;
  combat.bloom = 2;
  combat.playerBlock = 9;
  combat.playerStr = 2;
  combat.thorns = 3;
  combat.enemies[0].hp = Math.round(combat.enemies[0].maxHp * 0.62);
  combat.enemies[0].intent = { kind: "attack", v: 9 };
  combat.enemies[0].vuln = 2;
  combat.enemies[1].hp = Math.round(combat.enemies[1].maxHp * 0.8);
  combat.enemies[1].intent = { kind: "multi", hits: 2, v: 6 };
  combat.enemies[1].block = 6;
  combat.hand = ["sunbeam", "leaf-shield", "golden-hour", "seed-bomb", "frost-nip"]
    .map((id) => makeCardInstance(id));
  combat.drawPile = run.deck.slice(0, 8);
  combat.discard = run.deck.slice(8, 13);
  combat.exhaust = [makeCardInstance("timetable")];
  combat.log = [];
  logLine(combat, "Turn 3 — Summer arrives.");
  logLine(combat, "Played Petal Jab in season 🌸.");
  logLine(combat, "Ticket Crow intends to attack for 9.");
  combat.fx = [{ kind: "dmg", text: "-11", target: "enemy:" + combat.enemies[0].uid, at: Date.now() }];
  run.screen = "combat";
}
