// run.js — one run of the Bloomline: route progress, rewards, seed stall,
// tea siding, wayside tales and scoring. Screens are driven by main.js.

import { TUNING } from "./config.js";
import { makeRng } from "./random.js";
import { generateMap, nodeById, availableNodeIds } from "./mapgen.js";
import { starterDeck, draftPool, makeCardInstance, cardPrice, RELICS, relicDef, resolveCard } from "./cards.js";
import { encounterFor } from "./enemies.js";
import { createCombat } from "./combat.js";

export function createRun(seedText) {
  const rng = makeRng(seedText);
  return {
    seedText: String(seedText),
    rng,
    hp: TUNING.playerHp,
    maxHp: TUNING.playerHp,
    gold: TUNING.startGold,
    deck: starterDeck(),
    relics: ["brass-can"],
    map: generateMap(rng),
    currentNodeId: null,
    floor: 0,
    screen: "title", // title | map | combat | reward | shop | rest | event | end
    combat: null,
    reward: null,
    shop: null,
    event: null,
    restChoice: null,
    won: false,
    stats: { kills: 0, cardsPlayed: 0, turns: 0, goldEarned: 0, fightsWon: 0 },
    message: "",
  };
}

export function availableNodes(run) {
  return availableNodeIds(run.map, run.currentNodeId).map((id) => nodeById(run.map, id));
}

// Travel to a station and set up whatever waits there.
export function enterNode(run, nodeId) {
  const node = nodeById(run.map, nodeId);
  if (!node) return false;
  if (!availableNodeIds(run.map, run.currentNodeId).includes(nodeId)) return false;
  node.visited = true;
  run.currentNodeId = nodeId;
  run.floor = node.row + 1;
  run.message = "";
  if (node.type === "combat" || node.type === "elite" || node.type === "boss") {
    const ids = encounterFor(run.rng, node.type, node.row);
    run.combat = createCombat(run, ids, node.type);
    run.screen = "combat";
  } else if (node.type === "shop") {
    run.shop = makeShop(run);
    run.screen = "shop";
  } else if (node.type === "rest") {
    run.restChoice = null;
    run.screen = "rest";
  } else if (node.type === "event") {
    run.event = makeEvent(run);
    run.screen = "event";
  }
  return true;
}

function rarityWeight(card) {
  if (card.rarity === "rare") return 1;
  if (card.rarity === "uncommon") return 3;
  return 6;
}

export function draftChoices(run, count) {
  return run.rng.sample(draftPool(), count, rarityWeight).map((c) => c.id);
}

// Called when a combat is won: gold, maybe a relic, and the card draft.
export function collectVictory(run) {
  const node = nodeById(run.map, run.currentNodeId);
  run.stats.fightsWon += 1;
  let gold = node.type === "elite" ? run.rng.int(45, 65) : node.type === "boss" ? 120 : run.rng.int(18, 32);
  if (run.relics.includes("golden-trowel")) gold = Math.round(gold * 1.4);
  run.gold += gold;
  run.stats.goldEarned += gold;
  if (run.relics.includes("picnic-hamper")) {
    run.hp = Math.min(run.maxHp, run.hp + 6);
  }
  let relic = null;
  if (node.type === "elite" || node.type === "boss") {
    const unowned = RELICS.filter((r) => !run.relics.includes(r.id));
    if (unowned.length) {
      relic = run.rng.pick(unowned).id;
      gainRelic(run, relic);
    }
  }
  const count = run.relics.includes("lucky-clover") ? 4 : 3;
  run.reward = { gold, relic, choices: draftChoices(run, count), boss: node.type === "boss" };
  run.screen = "reward";
  return run.reward;
}

export function gainRelic(run, relicId) {
  if (run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  if (relicId === "sun-hat") {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
}

export function pickRewardCard(run, cardId) {
  if (cardId) run.deck.push(makeCardInstance(cardId));
  run.reward = null;
  if (run.currentNodeId === run.map.bossId) {
    run.won = true;
    run.screen = "end";
  } else {
    run.screen = "map";
  }
}

export function makeShop(run) {
  const cards = draftChoices(run, 3).map((id) => {
    const def = resolveCard(makeCardInstance(id));
    return { id, price: cardPrice(def) + run.rng.int(-5, 10), sold: false };
  });
  const unowned = RELICS.filter((r) => !run.relics.includes(r.id) && r.price > 0);
  const relic = unowned.length ? run.rng.pick(unowned) : null;
  return {
    cards,
    relic: relic ? { id: relic.id, price: relic.price, sold: false } : null,
    removed: false,
    healed: false,
  };
}

export function buyShopCard(run, idx) {
  const item = run.shop.cards[idx];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(makeCardInstance(item.id));
  return true;
}

export function buyShopRelic(run) {
  const item = run.shop.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  gainRelic(run, item.id);
  return true;
}

export function shopHeal(run) {
  if (run.shop.healed || run.gold < TUNING.shopHealPrice) return false;
  run.gold -= TUNING.shopHealPrice;
  run.shop.healed = true;
  run.hp = Math.min(run.maxHp, run.hp + TUNING.shopHealAmount);
  return true;
}

export function shopRemoveCard(run, deckIdx) {
  if (run.shop.removed || run.gold < TUNING.shopRemovePrice) return false;
  if (!run.deck[deckIdx] || run.deck.length <= 5) return false;
  run.gold -= TUNING.shopRemovePrice;
  run.shop.removed = true;
  run.deck.splice(deckIdx, 1);
  return true;
}

export function restHeal(run) {
  const amount = Math.round(run.maxHp * TUNING.restHealFraction);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  run.screen = "map";
  return amount;
}

export function restUpgrade(run, deckIdx) {
  const inst = run.deck[deckIdx];
  if (!inst || inst.up) return false;
  inst.up = true;
  run.screen = "map";
  return true;
}

const EVENTS = [
  {
    id: "lost-luggage", icon: "🧳", title: "Lost Luggage",
    text: "A suitcase hums on the platform. Inside: seed packets, a warm scarf, and something that ticks like a tiny clock.",
    choices: [
      { label: "Take the seed packets", detail: "Draft a card", apply(run) { run.deck.push(makeCardInstance(draftChoices(run, 1)[0])); return "A new card joins your deck."; } },
      { label: "Wear the warm scarf", detail: "Heal 14 HP", apply(run) { run.hp = Math.min(run.maxHp, run.hp + 14); return "Cosy. +14 HP."; } },
      { label: "Sell the ticking thing", detail: "Gain 55 gold", apply(run) { run.gold += 55; run.stats.goldEarned += 55; return "The stallholder pays 55 gold, no questions."; } },
    ],
  },
  {
    id: "frog-choir", icon: "🐸", title: "The Frog Choir",
    text: "Pond frogs rehearse a four-part harmony about rain. They will teach you the chorus — for a snack.",
    choices: [
      { label: "Share your picnic (lose 8 HP)", detail: "Upgrade a random card", apply(run) {
          run.hp = Math.max(1, run.hp - 8);
          const plain = run.deck.filter((c) => !c.up);
          if (plain.length) { const c = run.rng.pick(plain); c.up = true; return "The chorus upgrades " + resolveCard(c).name + "."; }
          return "Every card already sings.";
        } },
      { label: "Hum along, keep the picnic", detail: "Gain 1 Bloom relic luck: +30 gold", apply(run) { run.gold += 30; run.stats.goldEarned += 30; return "Passers-by tip the choir. +30 gold."; } },
    ],
  },
  {
    id: "shortcut", icon: "🛤", title: "A Mossy Shortcut",
    text: "An old siding cuts through a bramble hollow. Thorns everywhere — but someone dropped a purse in there.",
    choices: [
      { label: "Push through the thorns (lose 10 HP)", detail: "Gain 80 gold", apply(run) { run.hp = Math.max(1, run.hp - 10); run.gold += 80; run.stats.goldEarned += 80; return "Scratched, but 80 gold richer."; } },
      { label: "Take the long way", detail: "Heal 6 HP", apply(run) { run.hp = Math.min(run.maxHp, run.hp + 6); return "A pleasant stroll. +6 HP."; } },
    ],
  },
  {
    id: "seed-swap", icon: "🌻", title: "Seed Swap Meet",
    text: "Gardeners from three valleys trade packets over lemonade. One packet is labelled only with a question mark.",
    choices: [
      { label: "Trade for the mystery packet", detail: "Lose a random card, gain a rare card", apply(run) {
          const rares = draftPool().filter((c) => c.rarity === "rare");
          const idx = run.rng.int(0, run.deck.length - 1);
          const lost = resolveCard(run.deck[idx]).name;
          run.deck.splice(idx, 1);
          const gained = run.rng.pick(rares);
          run.deck.push(makeCardInstance(gained.id));
          return "Traded " + lost + " for " + gained.name + ".";
        } },
      { label: "Just enjoy the lemonade", detail: "Heal 10 HP", apply(run) { run.hp = Math.min(run.maxHp, run.hp + 10); return "Sweet and cold. +10 HP."; } },
    ],
  },
];

export function makeEvent(run) {
  const def = run.rng.pick(EVENTS);
  return { def, resolved: null };
}

export function chooseEvent(run, idx) {
  const choice = run.event.def.choices[idx];
  if (!choice || run.event.resolved) return null;
  const result = choice.apply(run);
  run.event.resolved = result;
  return result;
}

export function computeScore(run) {
  const parts = {
    stations: run.floor * 100,
    fights: run.stats.fightsWon * 60,
    kills: run.stats.kills * 25,
    deck: run.deck.length * 10,
    relics: run.relics.length * 75,
    gold: run.gold,
    health: Math.max(0, run.hp) * 2,
    victory: run.won ? 1000 : 0,
  };
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return { parts, total };
}

export function relicNames(run) {
  return run.relics.map((id) => relicDef(id)).filter(Boolean);
}
