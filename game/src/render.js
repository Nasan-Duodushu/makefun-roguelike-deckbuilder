// render.js — all DOM rendering: title, route map, combat (hand, energy,
// enemy intents, Season Wheel), draft, seed stall, tea siding, tales, end.

import { GAME_TITLE, GAME_TAGLINE, SEASONS, NODE_TYPES, RARITY_COLORS, HELP_LINES, seasonById } from "./config.js";
import { resolveCard, relicDef } from "./cards.js";
import { intentLabel, intentTitle } from "./enemies.js";
import { currentSeason, nextSeason, bloomThreshold, canPlay, cardNeedsTarget } from "./combat.js";
import { availableNodes, computeScore } from "./run.js";
import { creatureArt, conductorArt, sceneryArt } from "./art.js";

export function esc(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

function hpBar(hp, maxHp, cls = "") {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${hp} / ${maxHp}</span></div>`;
}

export function cardHtml(inst, opts = {}) {
  const card = resolveCard(inst);
  const season = seasonById(card.season);
  const seasonChip = season
    ? `<span class="season-chip" style="background:${season.color}">${season.icon} ${season.name}</span>`
    : `<span class="season-chip any">✦ Any season</span>`;
  const classes = ["card", "type-" + card.type, opts.cls || ""].join(" ");
  const attrs = opts.act ? `data-act="${opts.act}" data-idx="${opts.idx}"` : "";
  const keyHint = opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : "";
  const price = opts.price !== undefined ? `<div class="card-price">${opts.sold ? "SOLD" : "🪙 " + opts.price}</div>` : "";
  return `<button class="${classes}" ${attrs} ${opts.disabled ? "disabled" : ""}
      style="--rarity:${RARITY_COLORS[card.rarity]}" title="${esc(card.name)} — ${esc(card.text)}">
    <span class="card-cost">${card.cost}</span>${keyHint}
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-art">${card.icon}</span>
    ${seasonChip}
    <span class="card-type">${card.type}${card.exhaust ? " · exhaust" : ""}</span>
    <span class="card-text">${esc(card.text)}</span>
    ${price}
  </button>`;
}

function hudHtml(run, ui) {
  const relics = run.relics.map((id) => {
    const r = relicDef(id);
    return r ? `<span class="relic" title="${esc(r.name)}: ${esc(r.text)}">${r.icon}</span>` : "";
  }).join("");
  return `<header class="hud">
    <span class="hud-title">🌸 ${GAME_TITLE}</span>
    <span class="hud-item" title="Health">♥ ${run.hp}/${run.maxHp}</span>
    <span class="hud-item" title="Gold">🪙 ${run.gold}</span>
    <span class="hud-item" title="Station">🚉 ${run.floor}/${run.map.rows + 1}</span>
    <button class="hud-btn" data-act="deck" title="View deck">🂠 Deck ${run.deck.length}</button>
    <span class="hud-relics">${relics}</span>
    <span class="hud-spacer"></span>
    <span class="hud-seed" title="Run seed">seed ${esc(run.seedText)}</span>
    <button class="hud-btn" data-act="help" title="Help (H)">? Help</button>
    <button class="hud-btn" data-act="mute" title="Mute (M)">${ui.muted ? "🔇" : "🔊"}</button>
    <button class="hud-btn" data-act="pause" title="Pause (P)">⏸</button>
  </header>`;
}

function seasonWheelHtml(run, combat) {
  const cur = currentSeason(combat);
  const nxt = nextSeason(combat);
  const threshold = bloomThreshold(run);
  const pips = Array.from({ length: threshold }, (_, i) =>
    `<span class="bloom-pip ${i < combat.bloom ? "on" : ""}">🌸</span>`).join("");
  const chips = SEASONS.map((s) =>
    `<span class="wheel-chip ${s.id === cur.id ? "active" : ""}" style="--c:${s.color}" title="${s.name}">${s.icon}</span>`).join("<span class='wheel-arrow'>→</span>");
  return `<div class="season-wheel" title="Season Wheel: cards played in their own season are stronger and gain Bloom">
    <div class="wheel-row">${chips}</div>
    <div class="wheel-label" style="color:${cur.color}">${cur.icon} ${cur.name} <span class="wheel-next">next: ${nxt.icon} ${nxt.name}</span></div>
    <div class="bloom-row" title="Bloom: fill to gain +1 Energy and draw 1">${pips}<span class="bloom-text">Bloom ${combat.bloom}/${threshold}</span></div>
  </div>`;
}

function statusChips(combat) {
  const chips = [];
  if (combat.playerBlock > 0) chips.push(`<span class="status block">🛡 ${combat.playerBlock}</span>`);
  if (combat.playerStr > 0) chips.push(`<span class="status good">☀ Sunshine ${combat.playerStr}</span>`);
  if (combat.thorns > 0) chips.push(`<span class="status good">🌵 Thorns ${combat.thorns}</span>`);
  if (combat.regen > 0) chips.push(`<span class="status good">🌱 Regen ${combat.regen}</span>`);
  if (combat.playerWeak > 0) chips.push(`<span class="status bad">🍂 Weak ${combat.playerWeak}</span>`);
  if (combat.playerVuln > 0) chips.push(`<span class="status bad">🎯 Exposed ${combat.playerVuln}</span>`);
  return chips.join("");
}

function enemyHtml(run, combat, enemy, idx, ui) {
  const dead = enemy.hp <= 0;
  const targetable = ui.selected !== null && !dead;
  const fx = combat.fx.filter((f) => f.target === "enemy:" + enemy.uid)
    .map((f) => `<span class="float-fx ${f.kind}">${esc(f.text)}</span>`).join("");
  const statuses = [
    enemy.block > 0 ? `<span class="status block">🛡 ${enemy.block}</span>` : "",
    enemy.str > 0 ? `<span class="status good">☀ ${enemy.str}</span>` : "",
    enemy.weak > 0 ? `<span class="status bad">🍂 Weak ${enemy.weak}</span>` : "",
    enemy.vuln > 0 ? `<span class="status bad">🎯 Exposed ${enemy.vuln}</span>` : "",
  ].join("");
  return `<div class="enemy ${dead ? "dead" : ""} ${targetable ? "targetable" : ""} ${enemy.boss ? "boss" : ""}"
      data-act="enemy" data-idx="${idx}" title="${esc(enemy.name)}">
    ${dead ? `<div class="intent gone">pruned!</div>` :
      `<div class="intent" title="${esc(intentTitle(enemy.intent))}">${esc(intentLabel(enemy.intent, enemy))}</div>`}
    <div class="enemy-art">${creatureArt(enemy.art, enemy.color)}${fx}</div>
    <div class="enemy-name">${enemy.elite ? "👑 " : ""}${esc(enemy.name)}</div>
    ${hpBar(enemy.hp, enemy.maxHp, "enemy-hp")}
    <div class="enemy-status">${statuses}</div>
  </div>`;
}

function combatHtml(run, ui) {
  const combat = run.combat;
  const season = currentSeason(combat);
  const playerFx = combat.fx.filter((f) => f.target === "player")
    .map((f) => `<span class="float-fx ${f.kind}">${esc(f.text)}</span>`).join("");
  const hand = combat.hand.map((inst, i) => {
    const card = resolveCard(inst);
    const playable = canPlay(combat, i);
    const matched = card.season === season.id;
    const cls = [playable ? "playable" : "unplayable", matched ? "in-season" : "", ui.selected === i ? "selected" : ""].join(" ");
    return cardHtml(inst, { act: "card", idx: i, cls, keyHint: i + 1 });
  }).join("");
  const hint = ui.selected !== null
    ? `<div class="combat-hint">Choose a target for ${esc(resolveCard(combat.hand[ui.selected]).name)} — or press Esc</div>`
    : `<div class="combat-hint">Click a card (or press 1–${combat.hand.length}) · ${season.icon} ${season.name} cards are stronger now</div>`;
  return `<section class="screen combat-screen" style="--sky:${season.sky}">
    ${sceneryArt(season.id)}
    ${seasonWheelHtml(run, combat)}
    <div class="battlefield">
      <div class="player-side">
        <div class="player-art">${conductorArt()}${playerFx}</div>
        <div class="player-name">You, the Conductor</div>
        ${hpBar(run.hp, run.maxHp, "player-hp")}
        <div class="player-status">${statusChips(combat)}</div>
      </div>
      <div class="enemy-side">${combat.enemies.map((e, i) => enemyHtml(run, combat, e, i, ui)).join("")}</div>
    </div>
    <div class="combat-log">${combat.log.map((l) => `<div>${esc(l)}</div>`).join("")}</div>
    ${hint}
    <div class="hand-row">
      <div class="pile" title="Draw pile">🂠<span>${combat.drawPile.length}</span><label>Deck</label></div>
      <div class="energy-orb" title="Energy">${combat.energy}<span>/${combat.maxEnergy} ⚡</span></div>
      <div class="hand">${hand || `<div class="empty-hand">Hand empty — end the turn (E)</div>`}</div>
      <button class="end-turn" data-act="end-turn" title="End turn (E)">End Turn<br><span>${season.icon}→${nextSeason(combat).icon}</span></button>
      <div class="pile" title="Discard pile">♻<span>${combat.discard.length}</span><label>Discard</label></div>
      <div class="pile small" title="Exhausted cards">🌫<span>${combat.exhaust.length}</span><label>Exhaust</label></div>
    </div>
  </section>`;
}

function mapHtml(run, ui) {
  const map = run.map;
  const avail = new Set(availableNodes(run).map((n) => n.id));
  const W = 920, H = 560;
  const pos = (n) => ({ x: 60 + n.x * (W - 120), y: H - 44 - (n.row / map.rows) * (H - 96) });
  let lines = "";
  for (const n of map.nodes) {
    const a = pos(n);
    for (const toId of n.next) {
      const b = pos(map.nodes.find((m) => m.id === toId));
      const taken = n.visited && map.nodes.find((m) => m.id === toId).visited;
      const open = n.id === run.currentNodeId && avail.has(toId);
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="map-line ${taken ? "taken" : ""} ${open ? "open" : ""}"/>`;
    }
  }
  const nodes = map.nodes.map((n) => {
    const p = pos(n);
    const meta = NODE_TYPES[n.type];
    const isAvail = avail.has(n.id);
    const isCurrent = n.id === run.currentNodeId;
    return `<button class="map-node ${n.type} ${isAvail ? "available" : ""} ${n.visited ? "visited" : ""} ${isCurrent ? "current" : ""}"
        style="left:${p.x}px;top:${p.y}px;--c:${meta.color}" data-act="node" data-idx="${n.id}"
        ${isAvail ? "" : "disabled"} title="${meta.label} — station ${n.row + 1}">
      <span class="node-icon">${meta.icon}</span>
      <span class="node-label">${n.type === "boss" ? "BOSS" : meta.label}</span>
      ${isCurrent ? `<span class="node-train">🚂</span>` : ""}
    </button>`;
  }).join("");
  const legend = Object.entries(NODE_TYPES).map(([k, m]) =>
    `<span class="legend-item" style="--c:${m.color}">${m.icon} ${m.label}</span>`).join("");
  void ui;
  return `<section class="screen map-screen">
    ${sceneryArt("spring")}
    <div class="map-panel">
      <h2>🗺 The Bloomline Route</h2>
      <p class="map-sub">${run.currentNodeId === null ? "Choose your first station." : "Choose the next station."}
        The line ends at the <b>Thistle Terminus</b> — prune the Bramble Baron to finish the run.</p>
      <div class="map-board" style="width:${W}px;height:${H}px">
        <svg class="map-lines" viewBox="0 0 ${W} ${H}">${lines}</svg>${nodes}
      </div>
      <div class="map-legend">${legend}</div>
    </div>
  </section>`;
}

function rewardHtml(run) {
  const r = run.reward;
  const relic = r.relic ? relicDef(r.relic) : null;
  const cards = r.choices.map((id, i) =>
    cardHtml({ uid: 0, id, up: false }, { act: "reward-card", idx: i, cls: "big playable" })).join("");
  return `<section class="screen panel-screen">${sceneryArt("summer")}
    <div class="panel">
      <h2>${r.boss ? "👑 The Baron is pruned!" : "🌸 Station cleared!"}</h2>
      <p class="panel-sub">You collect <b>🪙 ${r.gold} gold</b>${relic ? ` and the relic <b>${relic.icon} ${esc(relic.name)}</b> — ${esc(relic.text)}` : ""}.
      Draft a card for your deck, or skip to keep it lean.</p>
      <div class="draft-row">${cards}</div>
      <button class="big-btn secondary" data-act="reward-skip">Skip — keep the deck lean</button>
    </div></section>`;
}

function shopHtml(run, ui) {
  const shop = run.shop;
  if (ui.shopMode === "remove") {
    const cards = run.deck.map((inst, i) =>
      cardHtml(inst, { act: "shop-remove-card", idx: i, cls: "mini playable" })).join("");
    return `<section class="screen panel-screen">${sceneryArt("autumn")}<div class="panel wide">
      <h2>🛒 Compost a card (🪙 55)</h2><p class="panel-sub">Pick a card to remove from your deck forever.</p>
      <div class="deck-grid">${cards}</div>
      <button class="big-btn secondary" data-act="shop-back">Back to the stall</button></div></section>`;
  }
  const cards = shop.cards.map((item, i) =>
    cardHtml({ uid: 0, id: item.id, up: false },
      { act: "shop-card", idx: i, cls: "big " + (item.sold || run.gold < item.price ? "unplayable" : "playable"), price: item.price, sold: item.sold })).join("");
  const relic = shop.relic ? relicDef(shop.relic.id) : null;
  return `<section class="screen panel-screen">${sceneryArt("autumn")}<div class="panel wide">
    <h2>🛒 Seed Stall</h2>
    <p class="panel-sub">“Fresh packets, conductor! Mind the seasons when you plant them.” You have <b>🪙 ${run.gold}</b>.</p>
    <div class="draft-row">${cards}</div>
    <div class="shop-services">
      ${relic ? `<button class="service" data-act="shop-relic" ${shop.relic.sold || run.gold < shop.relic.price ? "disabled" : ""}>
        <span class="service-icon">${relic.icon}</span><b>${esc(relic.name)}</b><span>${esc(relic.text)}</span>
        <span class="service-price">${shop.relic.sold ? "SOLD" : "🪙 " + shop.relic.price}</span></button>` : ""}
      <button class="service" data-act="shop-heal" ${shop.healed || run.gold < 35 ? "disabled" : ""}>
        <span class="service-icon">🍯</span><b>Honey &amp; Toast</b><span>Heal 18 HP</span>
        <span class="service-price">${shop.healed ? "EATEN" : "🪙 35"}</span></button>
      <button class="service" data-act="shop-remove" ${shop.removed || run.gold < 55 ? "disabled" : ""}>
        <span class="service-icon">♻</span><b>Compost a Card</b><span>Remove 1 card from your deck</span>
        <span class="service-price">${shop.removed ? "DONE" : "🪙 55"}</span></button>
    </div>
    <button class="big-btn" data-act="leave">🚂 Back to the route</button>
  </div></section>`;
}

function restHtml(run, ui) {
  if (ui.restMode === "upgrade") {
    const cards = run.deck.map((inst, i) =>
      cardHtml(inst, { act: "rest-upgrade-card", idx: i, cls: "mini " + (inst.up ? "unplayable" : "playable") })).join("");
    return `<section class="screen panel-screen">${sceneryArt("spring")}<div class="panel wide">
      <h2>🍵 Prune &amp; Polish</h2><p class="panel-sub">Choose a card to upgrade (+damage / +block / +draw…).</p>
      <div class="deck-grid">${cards}</div>
      <button class="big-btn secondary" data-act="rest-back">Back</button></div></section>`;
  }
  const heal = Math.round(run.maxHp * 0.3);
  return `<section class="screen panel-screen">${sceneryArt("spring")}<div class="panel">
    <h2>🍵 Tea Siding</h2>
    <p class="panel-sub">Steam, birdsong, and a bench in the sun. The train can wait a little.</p>
    <div class="choice-row">
      <button class="choice" data-act="rest-heal"><span class="choice-icon">🫖</span><b>Rest &amp; Sip</b><span>Heal ${heal} HP (30%)</span></button>
      <button class="choice" data-act="rest-upgrade"><span class="choice-icon">✂</span><b>Prune &amp; Polish</b><span>Upgrade a card in your deck</span></button>
    </div></div></section>`;
}

function eventHtml(run) {
  const ev = run.event;
  const body = ev.resolved
    ? `<p class="event-result">${esc(ev.resolved)}</p>
       <button class="big-btn" data-act="leave">🚂 Back to the route</button>`
    : `<div class="choice-row">${ev.def.choices.map((c, i) =>
        `<button class="choice" data-act="event-choice" data-idx="${i}"><b>${esc(c.label)}</b><span>${esc(c.detail)}</span></button>`).join("")}</div>`;
  return `<section class="screen panel-screen">${sceneryArt("summer")}<div class="panel">
    <h2>${ev.def.icon} ${esc(ev.def.title)}</h2>
    <p class="panel-sub">${esc(ev.def.text)}</p>${body}</div></section>`;
}

function titleHtml(run) {
  const seasons = SEASONS.map((s) =>
    `<span class="title-season" style="background:${s.soft};color:${s.color};border-color:${s.color}">${s.icon} ${s.name}</span>`).join("<span class='wheel-arrow'>→</span>");
  return `<section class="screen title-screen">${sceneryArt("spring")}
    <div class="title-card">
      <div class="title-conductor">${conductorArt()}</div>
      <h1>🌸 ${GAME_TITLE} 🌸</h1>
      <p class="tagline">${GAME_TAGLINE}</p>
      <p class="title-how">A roguelike deckbuilder on a flower train. Draft cards, read pest
      <b>intents</b>, spend <b>energy</b>, and ride the branching route to the Thistle Terminus.</p>
      <div class="title-seasons">${seasons}</div>
      <p class="title-how">The <b>Season Wheel</b> turns every turn: cards played in their own season
      hit harder and fill <b>Bloom</b> for bonus energy + draw.</p>
      <button class="big-btn start" data-act="start">🚂 Start the Run</button>
      <p class="title-keys">Mouse + keys 1–9 play cards · E end turn · H help · M mute · seed ${esc(run.seedText)}</p>
    </div></section>`;
}

function endHtml(run) {
  const score = computeScore(run);
  const rows = [
    ["Stations reached", score.parts.stations], ["Fights won", score.parts.fights],
    ["Pests pruned", score.parts.kills], ["Deck", score.parts.deck],
    ["Relics", score.parts.relics], ["Gold kept", score.parts.gold],
    ["Health left", score.parts.health], ["Victory bonus", score.parts.victory],
  ].filter(([, v]) => v > 0).map(([k, v]) => `<div class="score-row"><span>${k}</span><b>${v}</b></div>`).join("");
  const deck = run.deck.map((inst) => `<span class="deck-chip">${resolveCard(inst).icon} ${esc(resolveCard(inst).name)}</span>`).join("");
  return `<section class="screen panel-screen">${sceneryArt(run.won ? "summer" : "winter")}<div class="panel wide">
    <h2>${run.won ? "🏆 The Bloomline blooms again!" : "🥀 The train stops here…"}</h2>
    <p class="panel-sub">${run.won
      ? "The Bramble Baron is pruned, the route is clear, and every station throws petals."
      : "The pests win this round. The seeds remember, though — ride again."}</p>
    <div class="end-cols">
      <div class="score-box"><h3>Run score</h3>${rows}
        <div class="score-row total"><span>Total</span><b>${score.total}</b></div>
        <p class="end-stats">🃏 ${run.stats.cardsPlayed} cards played · ⚔ ${run.stats.kills} pests pruned ·
        🚉 station ${run.floor}/${run.map.rows + 1} · seed ${esc(run.seedText)}</p></div>
      <div class="score-box"><h3>Final deck (${run.deck.length})</h3><div class="deck-chips">${deck}</div>
        <h3>Relics</h3><div class="deck-chips">${run.relics.map((id) => { const r = relicDef(id); return `<span class="deck-chip">${r.icon} ${esc(r.name)}</span>`; }).join("")}</div></div>
    </div>
    <button class="big-btn start" data-act="restart">🌱 New Run (R)</button>
  </div></section>`;
}

function overlaysHtml(run, ui) {
  let html = "";
  if (ui.help) {
    html += `<div class="overlay"><div class="overlay-card"><h2>🌸 How to ride the Bloomline</h2>
      ${HELP_LINES.map((l) => `<p>${esc(l)}</p>`).join("")}
      <button class="big-btn" data-act="help">Back to the train</button></div></div>`;
  }
  if (ui.paused) {
    html += `<div class="overlay"><div class="overlay-card"><h2>⏸ Paused at the siding</h2>
      <p>The kettle is on. Nothing moves until you say so.</p>
      <button class="big-btn" data-act="pause">Resume (P)</button>
      <button class="big-btn secondary" data-act="restart">Abandon run &amp; restart</button></div></div>`;
  }
  if (ui.deckView) {
    const cards = run.deck.map((inst) => cardHtml(inst, { cls: "mini" })).join("");
    html += `<div class="overlay"><div class="overlay-card wide"><h2>🂠 Your deck (${run.deck.length} cards)</h2>
      <div class="deck-grid">${cards}</div>
      <button class="big-btn" data-act="deck">Close</button></div></div>`;
  }
  return html;
}

export function renderApp(root, run, ui) {
  let screen = "";
  switch (run.screen) {
    case "title": screen = titleHtml(run); break;
    case "map": screen = mapHtml(run, ui); break;
    case "combat": screen = combatHtml(run, ui); break;
    case "reward": screen = rewardHtml(run); break;
    case "shop": screen = shopHtml(run, ui); break;
    case "rest": screen = restHtml(run, ui); break;
    case "event": screen = eventHtml(run); break;
    case "end": screen = endHtml(run); break;
    default: screen = titleHtml(run);
  }
  root.innerHTML = (run.screen === "title" ? "" : hudHtml(run, ui)) + screen + overlaysHtml(run, ui);
}

export { cardNeedsTarget };
