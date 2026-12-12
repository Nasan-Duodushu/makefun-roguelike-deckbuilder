// cards.js — the card pool, relics, and card-instance helpers.
// A card's ops are [kind, value] pairs interpreted by combat.js:
//   dmg / aoe / hits:[count,per] / block / draw / energy / heal /
//   weak / vuln / str / thorns / regen / bloom / exhaustSelf flag.
// Playing a card in its own season strengthens its first numeric op
// (see seasonBonusOps in combat.js) and gains 1 Bloom.

export const CARDS = [
  // ---- starter deck ----
  { id: "petal-jab", name: "Petal Jab", cost: 1, type: "attack", season: "spring", rarity: "starter", icon: "✿", ops: [["dmg", 6]], text: "Deal 6 damage." },
  { id: "leaf-shield", name: "Leaf Shield", cost: 1, type: "skill", season: "any", rarity: "starter", icon: "🍃", ops: [["block", 5]], text: "Gain 5 Block." },
  { id: "pruning-shears", name: "Pruning Shears", cost: 2, type: "attack", season: "autumn", rarity: "starter", icon: "✂", ops: [["dmg", 11]], text: "Deal 11 damage." },
  { id: "timetable", name: "Sunny Timetable", cost: 1, type: "skill", season: "summer", rarity: "starter", icon: "🕰", ops: [["draw", 2]], exhaust: true, text: "Draw 2 cards. Exhaust." },

  // ---- spring: growth, healing, Bloom ----
  { id: "seed-bomb", name: "Seed Bomb", cost: 1, type: "attack", season: "spring", rarity: "common", icon: "🌰", ops: [["aoe", 5]], text: "Deal 5 damage to ALL enemies." },
  { id: "rain-barrel", name: "Rain Barrel", cost: 1, type: "skill", season: "spring", rarity: "common", icon: "🛢", ops: [["block", 7], ["bloom", 1]], text: "Gain 7 Block and 1 Bloom." },
  { id: "sprout-sermon", name: "Sprout Sermon", cost: 0, type: "skill", season: "spring", rarity: "uncommon", icon: "🌱", ops: [["bloom", 2]], exhaust: true, text: "Gain 2 Bloom. Exhaust." },
  { id: "pollinator", name: "Bee Conductor", cost: 2, type: "attack", season: "spring", rarity: "uncommon", icon: "🐝", ops: [["hits", 3, 3]], text: "Deal 3 damage 3 times." },
  { id: "first-bloom", name: "First Bloom", cost: 2, type: "power", season: "spring", rarity: "rare", icon: "🌸", ops: [["regen", 3]], text: "Gain 3 Regen (heal each turn)." },
  { id: "wildflower-waltz", name: "Wildflower Waltz", cost: 1, type: "skill", season: "spring", rarity: "common", icon: "💐", ops: [["draw", 1], ["block", 4]], text: "Draw 1 card. Gain 4 Block." },

  // ---- summer: sun, strength, energy ----
  { id: "sunbeam", name: "Sunbeam Lance", cost: 1, type: "attack", season: "summer", rarity: "common", icon: "☀", ops: [["dmg", 8]], text: "Deal 8 damage." },
  { id: "solar-tea", name: "Solar Tea", cost: 0, type: "skill", season: "summer", rarity: "common", icon: "🍵", ops: [["energy", 1]], exhaust: true, text: "Gain 1 Energy. Exhaust." },
  { id: "heatwave", name: "Heatwave", cost: 2, type: "attack", season: "summer", rarity: "uncommon", icon: "🌡", ops: [["aoe", 9], ["weak", 1]], text: "Deal 9 to ALL. Apply 1 Weak to target." },
  { id: "golden-hour", name: "Golden Hour", cost: 1, type: "power", season: "summer", rarity: "uncommon", icon: "🌇", ops: [["str", 2]], text: "Gain 2 Sunshine (Strength)." },
  { id: "picnic-blanket", name: "Picnic Blanket", cost: 1, type: "skill", season: "summer", rarity: "common", icon: "🧺", ops: [["block", 6], ["heal", 3]], text: "Gain 6 Block. Heal 3." },
  { id: "midsummer-express", name: "Midsummer Express", cost: 3, type: "attack", season: "summer", rarity: "rare", icon: "🚂", ops: [["dmg", 22]], text: "Deal 22 damage. All aboard!" },

  // ---- autumn: harvest, thorns, big hits ----
  { id: "acorn-volley", name: "Acorn Volley", cost: 1, type: "attack", season: "autumn", rarity: "common", icon: "🌰", ops: [["hits", 2, 4]], text: "Deal 4 damage twice." },
  { id: "bramble-coat", name: "Bramble Coat", cost: 1, type: "skill", season: "autumn", rarity: "common", icon: "🧥", ops: [["block", 5], ["thorns", 3]], text: "Gain 5 Block and 3 Thorns." },
  { id: "harvest-moon", name: "Harvest Moon", cost: 2, type: "skill", season: "autumn", rarity: "uncommon", icon: "🌕", ops: [["draw", 3]], text: "Draw 3 cards." },
  { id: "cider-press", name: "Cider Press", cost: 2, type: "attack", season: "autumn", rarity: "uncommon", icon: "🍎", ops: [["dmg", 13], ["vuln", 2]], text: "Deal 13 damage. Apply 2 Exposed." },
  { id: "scarecrow", name: "Scarecrow Guard", cost: 2, type: "power", season: "autumn", rarity: "rare", icon: "🎃", ops: [["thorns", 5], ["block", 8]], text: "Gain 5 Thorns and 8 Block." },
  { id: "leaf-storm", name: "Leaf Storm", cost: 1, type: "attack", season: "autumn", rarity: "common", icon: "🍂", ops: [["aoe", 4], ["draw", 1]], text: "Deal 4 to ALL. Draw 1 card." },

  // ---- winter: frost, control, block ----
  { id: "frost-nip", name: "Frost Nip", cost: 1, type: "attack", season: "winter", rarity: "common", icon: "❄", ops: [["dmg", 5], ["weak", 2]], text: "Deal 5 damage. Apply 2 Weak." },
  { id: "snowdrift", name: "Snowdrift", cost: 2, type: "skill", season: "winter", rarity: "common", icon: "⛄", ops: [["block", 13]], text: "Gain 13 Block." },
  { id: "icicle-switch", name: "Icicle Switch", cost: 1, type: "attack", season: "winter", rarity: "uncommon", icon: "🧊", ops: [["dmg", 7], ["vuln", 1]], text: "Deal 7 damage. Apply 1 Exposed." },
  { id: "hibernate", name: "Hibernate", cost: 1, type: "skill", season: "winter", rarity: "uncommon", icon: "🐻", ops: [["heal", 8]], exhaust: true, text: "Heal 8. Exhaust." },
  { id: "aurora-signal", name: "Aurora Signal", cost: 0, type: "skill", season: "winter", rarity: "rare", icon: "🌌", ops: [["draw", 2], ["energy", 1]], exhaust: true, text: "Draw 2. Gain 1 Energy. Exhaust." },
  { id: "blizzard-brake", name: "Blizzard Brake", cost: 2, type: "attack", season: "winter", rarity: "rare", icon: "🌨", ops: [["aoe", 8], ["weak", 2]], text: "Deal 8 to ALL. Apply 2 Weak to target." },

  // ---- any-season utility ----
  { id: "ticket-punch", name: "Ticket Punch", cost: 0, type: "attack", season: "any", rarity: "common", icon: "🎫", ops: [["dmg", 4]], text: "Deal 4 damage." },
  { id: "conductor-whistle", name: "Conductor's Whistle", cost: 1, type: "skill", season: "any", rarity: "uncommon", icon: "📯", ops: [["draw", 2], ["block", 3]], text: "Draw 2 cards. Gain 3 Block." },
  { id: "compost-heap", name: "Compost Heap", cost: 1, type: "skill", season: "any", rarity: "common", icon: "♻", ops: [["heal", 5], ["bloom", 1]], exhaust: true, text: "Heal 5. Gain 1 Bloom. Exhaust." },
  { id: "signal-lantern", name: "Signal Lantern", cost: 1, type: "power", season: "any", rarity: "uncommon", icon: "🏮", ops: [["str", 1], ["draw", 1]], text: "Gain 1 Sunshine. Draw 1 card." },
  { id: "grand-tour", name: "Grand Tour Ticket", cost: 2, type: "skill", season: "any", rarity: "rare", icon: "🗺", ops: [["energy", 2], ["draw", 2]], exhaust: true, text: "Gain 2 Energy. Draw 2. Exhaust." },
  { id: "hedge-trimmer", name: "Hedge Trimmer", cost: 1, type: "attack", season: "any", rarity: "common", icon: "🌿", ops: [["dmg", 7]], text: "Deal 7 damage." },
];

export const RELICS = [
  { id: "brass-can", name: "Brass Watering Can", icon: "🚿", price: 0, text: "Start each fight with 6 Block." },
  { id: "evergreen-pass", name: "Evergreen Pass", icon: "🎟", price: 150, text: "Bloom fills at 2 instead of 3." },
  { id: "picnic-hamper", name: "Picnic Hamper", icon: "🧺", price: 120, text: "Heal 6 HP after every fight." },
  { id: "sun-hat", name: "Sun Hat", icon: "👒", price: 130, text: "+12 Max HP. Heal 12 now." },
  { id: "express-lamp", name: "Express Lamp", icon: "💡", price: 160, text: "Draw 1 extra card on turn 1." },
  { id: "thorny-badge", name: "Thorny Badge", icon: "📌", price: 110, text: "Start each fight with 2 Thorns." },
  { id: "golden-trowel", name: "Golden Trowel", icon: "🥄", price: 100, text: "Earn 40% more gold from fights." },
  { id: "season-ticket", name: "Season Ticket", icon: "🎫", price: 170, text: "+1 Energy on turn 1 of each fight." },
  { id: "seed-vault", name: "Seed Vault", icon: "🏦", price: 140, text: "Start each fight with 1 Bloom." },
  { id: "lucky-clover", name: "Lucky Clover", icon: "🍀", price: 90, text: "Card rewards offer a 4th choice." },
];

let nextUid = 1;
export function makeCardInstance(id, up = false) {
  return { uid: nextUid++, id, up };
}

export function cardDef(id) {
  return CARDS.find((c) => c.id === id);
}

export function relicDef(id) {
  return RELICS.find((r) => r.id === id);
}

// Resolve a deck instance to a playable definition (upgrades boost numbers).
export function resolveCard(inst) {
  const base = cardDef(inst.id);
  if (!inst.up) return { ...base, up: false, uid: inst.uid };
  const ops = base.ops.map(([kind, a, b]) => {
    if (kind === "hits") return [kind, a, b + 1];
    if (kind === "dmg" || kind === "aoe") return [kind, a + 3];
    if (kind === "block") return [kind, a + 3];
    if (kind === "heal") return [kind, a + 3];
    if (kind === "draw" || kind === "energy" || kind === "str" || kind === "weak" || kind === "vuln" || kind === "bloom" || kind === "regen") return [kind, a + 1];
    if (kind === "thorns") return [kind, a + 2];
    return [kind, a, b];
  });
  return { ...base, ops, up: true, uid: inst.uid, name: base.name + "+" };
}

export function starterDeck() {
  const ids = [
    "petal-jab", "petal-jab", "petal-jab", "petal-jab",
    "leaf-shield", "leaf-shield", "leaf-shield", "leaf-shield",
    "pruning-shears", "timetable",
  ];
  return ids.map((id) => makeCardInstance(id));
}

export function draftPool() {
  return CARDS.filter((c) => c.rarity !== "starter");
}

export function cardPrice(card) {
  if (card.rarity === "rare") return 145;
  if (card.rarity === "uncommon") return 95;
  return 55;
}
