// combat.js — turn-based card combat: hand/deck piles, energy, the Season
// Wheel, Bloom, enemy intents and status math. No DOM here; render.js draws
// the state and main.js feeds it player actions. Fully unit-testable.

import { SEASONS, TUNING } from "./config.js";
import { ENEMIES } from "./enemies.js";
import { resolveCard } from "./cards.js";

let nextEnemyUid = 1;

export function currentSeason(combat) {
  return SEASONS[combat.seasonIdx % SEASONS.length];
}

export function nextSeason(combat) {
  return SEASONS[(combat.seasonIdx + 1) % SEASONS.length];
}

export function bloomThreshold(run) {
  return run.relics.includes("evergreen-pass") ? 2 : TUNING.bloomThreshold;
}

function spawnEnemy(rng, defId, row) {
  const def = ENEMIES[defId];
  const scale = def.boss || def.elite ? 0 : Math.round(Math.max(0, row - 2) * 1.5);
  const hp = rng.int(def.hp[0], def.hp[1]) + scale;
  return {
    uid: nextEnemyUid++, defId, name: def.name, art: def.art, color: def.color,
    hp, maxHp: hp, block: 0, str: 0, weak: 0, vuln: 0,
    elite: !!def.elite, boss: !!def.boss, intent: null, lastKind: null,
  };
}

export function chooseIntent(rng, enemy) {
  const def = ENEMIES[enemy.defId];
  let moves = def.moves;
  // Avoid the same non-attack move twice in a row; bosses summon at most
  // while fewer than 3 enemies stand (checked by caller via flag).
  const filtered = moves.filter((m) => !(m.kind === enemy.lastKind && m.kind !== "attack" && m.kind !== "multi"));
  if (filtered.length) moves = filtered;
  let total = 0;
  for (const m of moves) total += m.w || 1;
  let roll = rng.next() * total;
  let chosen = moves[0];
  for (const m of moves) {
    roll -= m.w || 1;
    if (roll <= 0) { chosen = m; break; }
  }
  enemy.intent = { ...chosen };
  enemy.lastKind = chosen.kind;
  return enemy.intent;
}

export function createCombat(run, enemyIds, nodeType) {
  const rng = run.rng;
  const combat = {
    nodeType,
    enemies: enemyIds.map((id) => spawnEnemy(rng, id, run.floor)),
    hand: [], drawPile: rng.shuffle(run.deck.slice()), discard: [], exhaust: [],
    energy: TUNING.energyPerTurn, maxEnergy: TUNING.energyPerTurn,
    turn: 0, seasonIdx: rng.int(0, 3), bloom: 0,
    playerBlock: 0, playerStr: 0, playerWeak: 0, playerVuln: 0,
    thorns: 0, regen: 0,
    log: [], fx: [], over: false, won: false, cardsPlayed: 0,
  };
  if (run.relics.includes("brass-can")) combat.playerBlock += 6;
  if (run.relics.includes("thorny-badge")) combat.thorns += 2;
  if (run.relics.includes("seed-vault")) combat.bloom += 1;
  for (const e of combat.enemies) chooseIntent(rng, e);
  startPlayerTurn(run, combat, true);
  return combat;
}

export function logLine(combat, text) {
  combat.log.push(text);
  if (combat.log.length > 7) combat.log.shift();
}

function pushFx(combat, kind, text, target) {
  combat.fx.push({ kind, text, target, at: Date.now() });
}

export function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) return;
      combat.drawPile = run.rng.shuffle(combat.discard);
      combat.discard = [];
      logLine(combat, "Discard shuffled back into the deck.");
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function startPlayerTurn(run, combat, first = false) {
  combat.turn += 1;
  if (!first) combat.seasonIdx = (combat.seasonIdx + 1) % SEASONS.length;
  combat.playerBlock = first ? combat.playerBlock : 0;
  combat.energy = combat.maxEnergy;
  if (first && run.relics.includes("season-ticket")) combat.energy += 1;
  if (combat.regen > 0) {
    run.hp = Math.min(run.maxHp, run.hp + combat.regen);
    pushFx(combat, "heal", "+" + combat.regen, "player");
  }
  let draw = TUNING.drawPerTurn;
  if (first && run.relics.includes("express-lamp")) draw += 1;
  drawCards(run, combat, draw);
  logLine(combat, "Turn " + combat.turn + " — " + currentSeason(combat).name + " arrives.");
}

// Season-matched cards hit harder: boost the first numeric op.
export function seasonBonusOps(card, seasonId) {
  const matched = card.season === seasonId;
  if (!matched) return { ops: card.ops, matched: false };
  let boosted = false;
  const ops = card.ops.map((op) => {
    if (boosted) return op;
    const [kind, a, b] = op;
    if (kind === "dmg" || kind === "aoe") { boosted = true; return [kind, a + 3]; }
    if (kind === "hits") { boosted = true; return [kind, a, b + 1]; }
    if (kind === "block") { boosted = true; return [kind, a + 4]; }
    if (kind === "draw" || kind === "heal") { boosted = true; return [kind, a + (kind === "heal" ? 3 : 1)]; }
    return op;
  });
  if (!boosted) ops.push(["bloom", 1]);
  return { ops, matched: true };
}

export function cardNeedsTarget(card) {
  return card.ops.some(([k]) => k === "dmg" || k === "hits" || k === "weak" || k === "vuln");
}

export function canPlay(combat, handIdx) {
  const inst = combat.hand[handIdx];
  if (!inst || combat.over) return false;
  return resolveCard(inst).cost <= combat.energy;
}

// Damage math: Sunshine adds, Weak cuts by 25%, Exposed adds 50%, Block soaks.
export function computeDamage(base, attackerStr, attackerWeak, defenderVuln) {
  let dmg = base + (attackerStr || 0);
  if (attackerWeak > 0) dmg = Math.floor(dmg * 0.75);
  if (defenderVuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function damageEnemy(run, combat, enemy, base) {
  const dmg = computeDamage(base, combat.playerStr, combat.playerWeak, enemy.vuln);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  pushFx(combat, dealt > 0 ? "dmg" : "block", dealt > 0 ? "-" + dealt : "Blocked", "enemy:" + enemy.uid);
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    run.stats.kills += 1;
    logLine(combat, enemy.name + " is pruned!");
  }
  return dealt;
}

function damagePlayer(run, combat, base, source) {
  const dmg = computeDamage(base, source ? source.str : 0, source ? source.weak : 0, combat.playerVuln);
  const blocked = Math.min(combat.playerBlock, dmg);
  combat.playerBlock -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  pushFx(combat, dealt > 0 ? "hurt" : "block", dealt > 0 ? "-" + dealt : "Blocked", "player");
  if (combat.thorns > 0 && source && dealt + blocked > 0) {
    source.hp -= combat.thorns;
    pushFx(combat, "dmg", "-" + combat.thorns + " 🌵", "enemy:" + source.uid);
    if (source.hp <= 0) { source.hp = 0; run.stats.kills += 1; logLine(combat, source.name + " pricked itself out!"); }
  }
  return dealt;
}

function gainBloom(run, combat, n) {
  combat.bloom += n;
  const threshold = bloomThreshold(run);
  while (combat.bloom >= threshold) {
    combat.bloom -= threshold;
    combat.energy += 1;
    drawCards(run, combat, 1);
    pushFx(combat, "bloom", "🌸 Bloom! +1⚡ draw", "player");
    logLine(combat, "Bloom bursts: +1 Energy, draw 1.");
  }
}

function applyOps(run, combat, card, ops, target) {
  for (const [kind, a, b] of ops) {
    switch (kind) {
      case "dmg": if (target) damageEnemy(run, combat, target, a); break;
      case "hits": if (target) for (let i = 0; i < a; i++) { if (target.hp > 0) damageEnemy(run, combat, target, b); } break;
      case "aoe": for (const e of combat.enemies.filter((x) => x.hp > 0)) damageEnemy(run, combat, e, a); break;
      case "block": combat.playerBlock += a; pushFx(combat, "block", "+" + a + " 🛡", "player"); break;
      case "draw": drawCards(run, combat, a); break;
      case "energy": combat.energy += a; pushFx(combat, "bloom", "+" + a + " ⚡", "player"); break;
      case "heal": run.hp = Math.min(run.maxHp, run.hp + a); pushFx(combat, "heal", "+" + a + " ♥", "player"); break;
      case "weak": if (target) { target.weak += a; pushFx(combat, "status", "Weak " + a, "enemy:" + target.uid); } break;
      case "vuln": if (target) { target.vuln += a; pushFx(combat, "status", "Exposed " + a, "enemy:" + target.uid); } break;
      case "str": combat.playerStr += a; pushFx(combat, "status", "+" + a + " ☀", "player"); break;
      case "thorns": combat.thorns += a; pushFx(combat, "status", "+" + a + " 🌵", "player"); break;
      case "regen": combat.regen += a; pushFx(combat, "status", "+" + a + " Regen", "player"); break;
      case "bloom": gainBloom(run, combat, a); break;
    }
  }
  void card;
}

// Play hand[handIdx] at enemies[targetIdx] (target may be null for skills).
// Returns {ok, reason?, matched} — main.js uses matched for sound/flash.
export function playCard(run, combat, handIdx, targetIdx) {
  const inst = combat.hand[handIdx];
  if (!inst || combat.over) return { ok: false, reason: "no-card" };
  const card = resolveCard(inst);
  if (card.cost > combat.energy) return { ok: false, reason: "energy" };
  const alive = combat.enemies.filter((e) => e.hp > 0);
  let target = null;
  if (cardNeedsTarget(card)) {
    target = combat.enemies[targetIdx] && combat.enemies[targetIdx].hp > 0
      ? combat.enemies[targetIdx] : alive[0];
    if (!target) return { ok: false, reason: "no-target" };
  }
  combat.energy -= card.cost;
  combat.hand.splice(handIdx, 1);
  const { ops, matched } = seasonBonusOps(card, currentSeason(combat).id);
  applyOps(run, combat, card, ops, target);
  if (matched) gainBloom(run, combat, 1);
  if (card.exhaust || card.type === "power") combat.exhaust.push(inst);
  else combat.discard.push(inst);
  combat.cardsPlayed += 1;
  run.stats.cardsPlayed += 1;
  logLine(combat, "Played " + card.name + (matched ? " in season 🌸" : "") + ".");
  checkCombatEnd(run, combat);
  return { ok: true, matched, card };
}

export function checkCombatEnd(run, combat) {
  if (combat.over) return;
  if (run.hp <= 0) {
    run.hp = 0;
    combat.over = true;
    combat.won = false;
  } else if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true;
    combat.won = true;
  }
}

function enemyAct(run, combat, enemy) {
  const intent = enemy.intent;
  if (!intent || enemy.hp <= 0) return;
  switch (intent.kind) {
    case "attack":
      logLine(combat, enemy.name + " attacks for " + (intent.v + enemy.str) + ".");
      damagePlayer(run, combat, intent.v, enemy);
      break;
    case "multi":
      logLine(combat, enemy.name + " strikes " + intent.hits + " times.");
      for (let i = 0; i < intent.hits && run.hp > 0 && enemy.hp > 0; i++) {
        damagePlayer(run, combat, intent.v, enemy);
      }
      break;
    case "block":
      enemy.block += intent.v;
      pushFx(combat, "block", "+" + intent.v + " 🛡", "enemy:" + enemy.uid);
      logLine(combat, enemy.name + " hunkers down (+" + intent.v + " Block).");
      break;
    case "buff":
      enemy.str += intent.v;
      pushFx(combat, "status", "+" + intent.v + " ☀", "enemy:" + enemy.uid);
      logLine(combat, enemy.name + " soaks up sunshine (+" + intent.v + ").");
      break;
    case "weak":
      combat.playerWeak += intent.v;
      pushFx(combat, "status", "Weak " + intent.v, "player");
      logLine(combat, enemy.name + " wilts your arms (Weak " + intent.v + ").");
      break;
    case "vuln":
      combat.playerVuln += intent.v;
      pushFx(combat, "status", "Exposed " + intent.v, "player");
      logLine(combat, enemy.name + " marks you (Exposed " + intent.v + ").");
      break;
    case "summon": {
      if (combat.enemies.filter((e) => e.hp > 0).length < 3) {
        const sprout = spawnEnemy(run.rng, run.rng.pick(["aphid", "bee"]), run.floor);
        chooseIntent(run.rng, sprout);
        combat.enemies.push(sprout);
        logLine(combat, enemy.name + " summons a " + sprout.name + "!");
        pushFx(combat, "status", "🌱 Summoned", "enemy:" + enemy.uid);
      } else {
        enemy.block += 12;
        logLine(combat, enemy.name + " thickens its brambles (+12 Block).");
      }
      break;
    }
  }
}

// End the player turn: discard hand, enemies act on their intents, statuses
// tick down, new intents are chosen, and the Season Wheel turns.
export function endTurn(run, combat) {
  if (combat.over) return;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  for (const enemy of combat.enemies) {
    if (run.hp <= 0) break;
    enemy.block = 0; // enemy block expires as it acts
    enemyAct(run, combat, enemy);
  }
  // Tick statuses.
  for (const e of combat.enemies) {
    if (e.weak > 0) e.weak -= 1;
    if (e.vuln > 0) e.vuln -= 1;
  }
  if (combat.playerWeak > 0) combat.playerWeak -= 1;
  if (combat.playerVuln > 0) combat.playerVuln -= 1;
  checkCombatEnd(run, combat);
  if (combat.over) return;
  for (const e of combat.enemies) if (e.hp > 0) chooseIntent(run.rng, e);
  run.stats.turns += 1;
  startPlayerTurn(run, combat, false);
}
