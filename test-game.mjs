// test-game.mjs — node tests: combat math, Season Wheel/Bloom, map
// connectivity, deck cycling, intent resolution, and a greedy-bot balance
// simulation over many seeds. Run: node test-game.mjs

import assert from "node:assert";
import { makeRng } from "./game/src/random.js";
import { generateMap, allNodesReachBoss, availableNodeIds } from "./game/src/mapgen.js";
import { createRun, enterNode, collectVictory, pickRewardCard, availableNodes,
  buyShopCard, shopHeal, restHeal, restUpgrade, chooseEvent } from "./game/src/run.js";
import { createCombat, playCard, endTurn, computeDamage, seasonBonusOps,
  currentSeason, drawCards } from "./game/src/combat.js";
import { resolveCard, makeCardInstance, CARDS } from "./game/src/cards.js";
import { intentLabel } from "./game/src/enemies.js";

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log("ok - " + name);
}

check("damage math: sunshine, weak, exposed", () => {
  assert.equal(computeDamage(10, 0, 0, 0), 10);
  assert.equal(computeDamage(10, 3, 0, 0), 13);
  assert.equal(computeDamage(10, 0, 1, 0), 7);
  assert.equal(computeDamage(10, 0, 0, 1), 15);
  assert.equal(computeDamage(10, 2, 1, 1), 13); // (10+2)*.75=9, *1.5=13
});

check("season bonus only in matching season", () => {
  const sunbeam = resolveCard(makeCardInstance("sunbeam"));
  assert.equal(seasonBonusOps(sunbeam, "summer").ops[0][1], 11);
  assert.equal(seasonBonusOps(sunbeam, "winter").ops[0][1], 8);
  assert.equal(seasonBonusOps(sunbeam, "summer").matched, true);
});

check("map: every station reaches the boss, 60 seeds", () => {
  for (let s = 0; s < 60; s++) {
    const map = generateMap(makeRng("map-" + s));
    assert.ok(allNodesReachBoss(map), "seed " + s);
    assert.equal(map.nodes.filter((n) => n.type === "boss").length, 1);
    assert.ok(availableNodeIds(map, null).length >= 3);
    for (const n of map.nodes) {
      if (n.type !== "boss") assert.ok(n.next.length >= 1, "dead end at " + n.id);
    }
  }
});

check("card pool size and starter deck", () => {
  assert.ok(CARDS.length >= 32, CARDS.length + " cards");
  const run = createRun("pool");
  assert.equal(run.deck.length, 10);
  assert.equal(run.hp, 72);
});

check("deck cycling: discard reshuffles into draw pile", () => {
  const run = createRun("cycle");
  const combat = createCombat(run, ["aphid"], "combat");
  combat.hand = [];
  combat.drawPile = [];
  combat.discard = run.deck.slice(0, 6);
  drawCards(run, combat, 4);
  assert.equal(combat.hand.length, 4);
  assert.equal(combat.drawPile.length, 2);
  assert.equal(combat.discard.length, 0);
});

check("intent resolution: enemy attack hits through block", () => {
  const run = createRun("intent");
  const combat = createCombat(run, ["aphid"], "combat");
  combat.enemies[0].intent = { kind: "attack", v: 10 };
  combat.playerBlock = 4;
  const hpBefore = run.hp;
  endTurn(run, combat);
  assert.equal(run.hp, hpBefore - 6);
  assert.ok(combat.enemies[0].intent, "new intent chosen");
  assert.ok(intentLabel(combat.enemies[0].intent, combat.enemies[0]).length > 0);
});

check("bloom: three in-season cards grant energy + draw", () => {
  const run = createRun("bloom");
  const combat = createCombat(run, ["snail"], "combat");
  combat.seasonIdx = 0; // spring
  combat.hand = [makeCardInstance("petal-jab"), makeCardInstance("seed-bomb"), makeCardInstance("wildflower-waltz")];
  combat.energy = 3;
  const drawBefore = combat.drawPile.length;
  playCard(run, combat, 0, 0);
  playCard(run, combat, 0, 0);
  const energyBefore = combat.energy;
  playCard(run, combat, 0, 0);
  assert.equal(combat.bloom, 0);
  assert.equal(combat.energy, energyBefore - 1 + 1);
  assert.equal(combat.hand.length, 3); // in-season Waltz draws 2, Bloom draws 1
  assert.ok(combat.drawPile.length < drawBefore);
});

check("energy gate: cannot play what you cannot afford", () => {
  const run = createRun("energy");
  const combat = createCombat(run, ["aphid"], "combat");
  combat.hand = [makeCardInstance("midsummer-express")];
  combat.energy = 2;
  assert.equal(playCard(run, combat, 0, 0).ok, false);
  assert.equal(combat.hand.length, 1);
});

check("season wheel turns each round", () => {
  const run = createRun("wheel");
  const combat = createCombat(run, ["snail"], "combat");
  const first = currentSeason(combat).id;
  combat.enemies[0].intent = { kind: "block", v: 5 };
  endTurn(run, combat);
  assert.notEqual(currentSeason(combat).id, first);
});

// Greedy bot: block when incoming is big, otherwise play the priciest
// affordable card at the weakest enemy. Used only for balance sanity.
function botCombat(run) {
  const combat = run.combat;
  let guard = 0;
  while (!combat.over && guard++ < 300) {
    let acted = true;
    while (acted && !combat.over) {
      acted = false;
      const incoming = combat.enemies.filter((e) => e.hp > 0).reduce((sum, e) => {
        const i = e.intent;
        if (!i) return sum;
        if (i.kind === "attack") return sum + i.v + e.str;
        if (i.kind === "multi") return sum + (i.v + e.str) * i.hits;
        return sum;
      }, 0);
      const playable = combat.hand
        .map((inst, idx) => ({ inst, idx, card: resolveCard(inst) }))
        .filter((x) => x.card.cost <= combat.energy);
      if (!playable.length) break;
      const blocks = playable.filter((x) => x.card.ops.some(([k]) => k === "block"));
      let choice;
      if (incoming - combat.playerBlock >= 9 && blocks.length) choice = blocks[0];
      else choice = playable.slice().sort((a, b) => b.card.cost - a.card.cost)[0];
      const target = combat.enemies
        .map((e, i) => ({ e, i })).filter((x) => x.e.hp > 0)
        .sort((a, b) => a.e.hp - b.e.hp)[0];
      const res = playCard(run, combat, choice.idx, target ? target.i : 0);
      acted = res.ok;
    }
    if (!combat.over) endTurn(run, combat);
  }
  return combat.won;
}

function botRun(seed) {
  const run = createRun(seed);
  run.screen = "map";
  let guard = 0;
  while (run.screen !== "end" && guard++ < 60) {
    if (run.screen === "map") {
      const options = availableNodes(run);
      if (!options.length) break;
      const pick = options.find((n) => run.hp < 30 && n.type === "rest")
        || options.find((n) => n.type === "combat")
        || options[0];
      enterNode(run, pick.id);
    } else if (run.screen === "combat") {
      if (!botCombat(run)) { run.screen = "end"; run.won = false; break; }
      collectVictory(run);
    } else if (run.screen === "reward") {
      const rank = { rare: 3, uncommon: 2, common: 1, starter: 0 };
      const best = run.reward.choices.slice().sort((a, b) =>
        rank[resolveCard(makeCardInstance(b)).rarity] - rank[resolveCard(makeCardInstance(a)).rarity])[0];
      pickRewardCard(run, best);
    } else if (run.screen === "shop") {
      if (run.hp < 35) shopHeal(run);
      const idx = run.shop.cards.findIndex((c) => !c.sold && run.gold >= c.price);
      if (idx >= 0) buyShopCard(run, idx);
      run.screen = "map";
    } else if (run.screen === "rest") {
      if (run.hp < run.maxHp * 0.65) restHeal(run);
      else {
        const idx = run.deck.findIndex((c) => !c.up);
        if (idx >= 0) restUpgrade(run, idx); else restHeal(run);
      }
    } else if (run.screen === "event") {
      chooseEvent(run, run.event.def.choices.length - 1);
      run.screen = "map";
    } else break;
  }
  return run;
}

check("balance: greedy bot clears early fights and sometimes wins runs", () => {
  let earlyWins = 0;
  for (let s = 0; s < 40; s++) {
    const run = createRun("early-" + s);
    run.screen = "map";
    enterNode(run, availableNodes(run)[0].id);
    if (botCombat(run)) earlyWins += 1;
  }
  console.log("  early fight win rate: " + earlyWins + "/40");
  assert.ok(earlyWins >= 36, "early fights too hard: " + earlyWins + "/40");

  let wins = 0, floors = 0;
  const N = 120;
  for (let s = 0; s < N; s++) {
    const run = botRun("balance-" + s);
    if (run.won) wins += 1;
    floors += run.floor;
  }
  console.log("  greedy bot full-run wins: " + wins + "/" + N + ", avg floor " + (floors / N).toFixed(1));
  assert.ok(wins >= 3, "bot almost never wins: " + wins);
  assert.ok(floors / N >= 5, "bot dies too early, avg floor " + floors / N);
});

console.log("\n" + passed + " tests passed");
