// enemies.js — pest definitions, intent patterns and encounter tables.
// Intent kinds: attack, multi (hits x per), block, buff (+Sunshine),
// weak / vuln (debuff the conductor), summon (boss only).

export const ENEMIES = {
  aphid: { name: "Grumpy Aphid", art: "aphid", color: "#8bc34a", hp: [18, 24], moves: [
    { kind: "attack", v: 6, w: 3 }, { kind: "attack", v: 8, w: 2 }, { kind: "block", v: 6, w: 1 } ] },
  snail: { name: "Timetable Snail", art: "snail", color: "#ffb74d", hp: [26, 32], moves: [
    { kind: "block", v: 9, w: 2 }, { kind: "attack", v: 7, w: 3 }, { kind: "buff", v: 2, w: 1 } ] },
  crow: { name: "Ticket Crow", art: "crow", color: "#5c6bc0", hp: [22, 28], moves: [
    { kind: "attack", v: 9, w: 3 }, { kind: "multi", hits: 2, v: 4, w: 2 }, { kind: "vuln", v: 1, w: 1 } ] },
  mole: { name: "Signal Mole", art: "mole", color: "#a1887f", hp: [30, 38], moves: [
    { kind: "attack", v: 10, w: 3 }, { kind: "block", v: 10, w: 1 }, { kind: "weak", v: 2, w: 1 } ] },
  bee: { name: "Off-Duty Bee", art: "bee", color: "#fdd835", hp: [20, 26], moves: [
    { kind: "multi", hits: 3, v: 3, w: 3 }, { kind: "attack", v: 8, w: 2 } ] },
  frog: { name: "Pond Inspector", art: "frog", color: "#4db6ac", hp: [34, 42], moves: [
    { kind: "attack", v: 11, w: 3 }, { kind: "block", v: 12, w: 2 }, { kind: "buff", v: 2, w: 1 } ] },
  moth: { name: "Lantern Moth", art: "moth", color: "#ba68c8", hp: [24, 30], moves: [
    { kind: "weak", v: 2, w: 2 }, { kind: "attack", v: 9, w: 3 }, { kind: "vuln", v: 2, w: 1 } ] },
  weed: { name: "Weed Brute", art: "weed", color: "#558b2f", hp: [44, 54], moves: [
    { kind: "attack", v: 13, w: 3 }, { kind: "block", v: 8, w: 1 }, { kind: "buff", v: 3, w: 1 } ] },
  hail: { name: "Hail Sprite", art: "hail", color: "#81d4fa", hp: [28, 36], moves: [
    { kind: "multi", hits: 2, v: 6, w: 2 }, { kind: "attack", v: 12, w: 2 }, { kind: "weak", v: 1, w: 1 } ] },
  // Elites: bigger, meaner, drop relics.
  queenBee: { name: "Queen of the Sidings", art: "bee", color: "#f9a825", hp: [78, 88], elite: true, moves: [
    { kind: "multi", hits: 3, v: 5, w: 3 }, { kind: "buff", v: 2, w: 1 }, { kind: "attack", v: 16, w: 2 } ] },
  oldCrow: { name: "Old Man Corvid", art: "crow", color: "#3949ab", hp: [72, 82], elite: true, moves: [
    { kind: "attack", v: 17, w: 3 }, { kind: "vuln", v: 2, w: 1 }, { kind: "multi", hits: 2, v: 8, w: 2 } ] },
  brambleOx: { name: "Bramble Ox", art: "weed", color: "#33691e", hp: [95, 108], elite: true, moves: [
    { kind: "attack", v: 15, w: 3 }, { kind: "block", v: 16, w: 2 }, { kind: "buff", v: 3, w: 1 } ] },
  // Boss.
  baron: { name: "The Bramble Baron", art: "baron", color: "#6a1b9a", hp: [138, 138], boss: true, moves: [
    { kind: "attack", v: 16, w: 3 }, { kind: "multi", hits: 2, v: 8, w: 2 },
    { kind: "summon", w: 1 }, { kind: "buff", v: 3, w: 1 }, { kind: "block", v: 18, w: 1 } ] },
};

export const ENCOUNTERS = {
  early: [["aphid"], ["aphid", "aphid"], ["snail"], ["crow"], ["bee", "aphid"]],
  mid: [["crow", "aphid"], ["mole"], ["bee", "bee"], ["moth", "snail"], ["frog"], ["hail", "aphid"]],
  late: [["weed"], ["frog", "moth"], ["hail", "crow"], ["mole", "bee"], ["weed", "aphid"], ["frog", "hail"]],
  elite: [["queenBee"], ["oldCrow"], ["brambleOx"]],
  boss: [["baron"]],
};

export function encounterFor(rng, nodeType, row) {
  if (nodeType === "boss") return ENCOUNTERS.boss[0].slice();
  if (nodeType === "elite") return rng.pick(ENCOUNTERS.elite).slice();
  const tier = row <= 2 ? "early" : row <= 5 ? "mid" : "late";
  return rng.pick(ENCOUNTERS[tier]).slice();
}

// Human-readable intent, shown above the enemy before it acts.
export function intentLabel(intent, enemy) {
  if (!intent) return "";
  const str = enemy && enemy.str ? enemy.str : 0;
  switch (intent.kind) {
    case "attack": return "⚔ " + (intent.v + str);
    case "multi": return "⚔ " + (intent.v + str) + "×" + intent.hits;
    case "block": return "🛡 " + intent.v;
    case "buff": return "☀ +" + intent.v;
    case "weak": return "🍂 Weak " + intent.v;
    case "vuln": return "🎯 Exposed " + intent.v;
    case "summon": return "🌱 Summon";
    default: return "?";
  }
}

export function intentTitle(intent) {
  if (!intent) return "";
  switch (intent.kind) {
    case "attack": return "Intends to attack";
    case "multi": return "Intends to attack " + intent.hits + " times";
    case "block": return "Intends to gain Block";
    case "buff": return "Intends to gain Sunshine (Strength)";
    case "weak": return "Intends to apply Weak to you";
    case "vuln": return "Intends to apply Exposed to you";
    case "summon": return "Intends to summon a pest";
    default: return "";
  }
}
