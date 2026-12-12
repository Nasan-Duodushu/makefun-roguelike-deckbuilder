// config.js — seasons, tuning numbers and node metadata for Bloomline Express.

export const GAME_TITLE = "Bloomline Express";
export const GAME_TAGLINE = "Conduct the flower train. Mind the seasons. Mind the thistles.";

export const SEASONS = [
  { id: "spring", name: "Spring", icon: "✿", color: "#e86aa8", soft: "#fde7f1", sky: "#bfe8ff" },
  { id: "summer", name: "Summer", icon: "☀", color: "#e8a013", soft: "#fff3d6", sky: "#aee3ff" },
  { id: "autumn", name: "Autumn", icon: "🍂", color: "#d96c2c", soft: "#fdeadb", sky: "#cfe4f7" },
  { id: "winter", name: "Winter", icon: "❄", color: "#3d8bc2", soft: "#e2f1fb", sky: "#d8ecfa" },
];

export function seasonById(id) {
  return SEASONS.find((s) => s.id === id) || null;
}

export const TUNING = {
  playerHp: 72,
  energyPerTurn: 3,
  drawPerTurn: 5,
  bloomThreshold: 3,
  mapRows: 9, // rows 0..8 of stations, then the boss terminus
  startGold: 60,
  restHealFraction: 0.3,
  shopRemovePrice: 55,
  shopHealPrice: 35,
  shopHealAmount: 18,
};

// Station types on the route map: label, glyph and colour for render + legend.
export const NODE_TYPES = {
  combat: { label: "Pest stop", icon: "🐛", color: "#7cb342" },
  elite: { label: "Elite pest", icon: "👑", color: "#c2185b" },
  rest: { label: "Tea siding", icon: "🍵", color: "#00897b" },
  shop: { label: "Seed stall", icon: "🛒", color: "#fb8c00" },
  event: { label: "Wayside tale", icon: "✉", color: "#5e35b1" },
  boss: { label: "Thistle Terminus", icon: "🌵", color: "#b71c1c" },
};

export const RARITY_COLORS = {
  starter: "#8d9e8b",
  common: "#4e9a51",
  uncommon: "#2f7fc4",
  rare: "#c98a12",
};

export const HELP_LINES = [
  "Ride the Bloomline from station to station. Reach the Thistle Terminus and prune the Bramble Baron to finish the run.",
  "Each turn the Season Wheel turns: Spring → Summer → Autumn → Winter. A card played in its own season is stronger and gains 1 Bloom.",
  "Fill the Bloom meter (3) to gain +1 Energy and draw a card, mid-turn. Plan your hand around the forecast!",
  "Enemies show their intent above their heads. Block with Leaf cards, weaken attackers, and finish fights before the pests wear you down.",
  "After each fight, draft 1 of 3 cards (or skip). Elites drop relics. Seed stalls sell cards; tea sidings heal or upgrade a card.",
  "Keys: 1–9 play a card · E end turn · M mute · H help · P pause · R new run. Mouse: click a card, then click its target.",
];
