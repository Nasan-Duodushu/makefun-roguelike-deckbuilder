// main.js — boot, URL params (?seed=, ?shot=), and the action dispatcher
// that wires input to the run/combat systems and re-renders.

import { createRun, enterNode, collectVictory, pickRewardCard, buyShopCard,
  buyShopRelic, shopHeal, shopRemoveCard, restHeal, restUpgrade, chooseEvent } from "./run.js";
import { playCard, endTurn, cardNeedsTarget } from "./combat.js";
import { resolveCard } from "./cards.js";
import { renderApp } from "./render.js";
import { attachInput } from "./input.js";
import { sfx, toggleMute, isMuted } from "./audio.js";
import { stageShot } from "./shots.js";

const params = new URLSearchParams(location.search);
const seedParam = params.get("seed") || "bloomline-1";
const shotParam = params.get("shot");

let run = createRun(seedParam);
let runCount = 0;
const ui = { selected: null, help: false, paused: false, deckView: false, muted: false, shopMode: null, restMode: null, busy: false };
const root = document.getElementById("app");

if (shotParam) stageShot(run, shotParam);

function render() {
  ui.muted = isMuted();
  renderApp(root, run, ui);
  if (shotParam) window.__shotReady = true;
}

let fxTimer = null;
function scheduleFxClear() {
  if (fxTimer) clearTimeout(fxTimer);
  fxTimer = setTimeout(() => {
    if (run.combat) run.combat.fx = [];
    render();
  }, 1150);
}

// After a fight ends, let the final blow land before showing the draft.
function settleCombat() {
  const combat = run.combat;
  if (!combat || !combat.over || ui.busy) return false;
  ui.busy = true;
  ui.selected = null;
  if (combat.won) {
    sfx(combat.nodeType === "boss" ? "win" : "whistle");
    setTimeout(() => { collectVictory(run); ui.busy = false; render(); }, 950);
  } else {
    sfx("lose");
    setTimeout(() => { run.won = false; run.screen = "end"; ui.busy = false; render(); }, 950);
  }
  render();
  scheduleFxClear();
  return true;
}

function tryPlayCard(handIdx, targetIdx) {
  const combat = run.combat;
  if (!combat || ui.busy) return;
  const inst = combat.hand[handIdx];
  if (!inst) return;
  const card = resolveCard(inst);
  const alive = combat.enemies.filter((e) => e.hp > 0);
  if (targetIdx === null && cardNeedsTarget(card) && alive.length > 1 && ui.selected !== handIdx) {
    ui.selected = handIdx;
    sfx("click");
    render();
    return;
  }
  const bloomBefore = combat.bloom;
  const result = playCard(run, combat, handIdx, targetIdx);
  ui.selected = null;
  if (!result.ok) {
    sfx("hurt");
    render();
    return;
  }
  sfx(result.matched ? "bloom" : card.type === "attack" ? "hit" : "card");
  if (combat.bloom < bloomBefore) sfx("bloom");
  if (!settleCombat()) {
    render();
    scheduleFxClear();
  }
}

function dispatch(act, idx) {
  if (ui.paused && act !== "pause" && act !== "restart") return;
  switch (act) {
    case "start":
      run.screen = "map";
      sfx("whistle");
      break;
    case "restart": {
      runCount += 1;
      run = createRun(seedParam + "-" + runCount);
      ui.selected = null; ui.paused = false; ui.help = false; ui.deckView = false;
      ui.shopMode = null; ui.restMode = null; ui.busy = false;
      run.screen = "map";
      sfx("whistle");
      break;
    }
    case "confirm":
      if (run.screen === "title") { run.screen = "map"; sfx("whistle"); }
      else if (run.screen === "end") dispatch("restart");
      break;
    case "help": ui.help = !ui.help; sfx("click"); break;
    case "pause": ui.paused = !ui.paused; sfx("click"); break;
    case "mute": toggleMute(); break;
    case "deck": ui.deckView = !ui.deckView; sfx("click"); break;
    case "escape":
      ui.selected = null; ui.help = false; ui.deckView = false;
      ui.shopMode = null; ui.restMode = null;
      break;
    case "node":
      if (run.screen === "map" && enterNode(run, idx)) {
        ui.shopMode = null; ui.restMode = null;
        sfx(run.screen === "combat" ? "turn" : "whistle");
      }
      break;
    case "card":
      if (run.screen === "combat") tryPlayCard(idx, null);
      return; // tryPlayCard renders
    case "key-card":
      if (run.screen === "combat") tryPlayCard(idx, null);
      return;
    case "enemy":
      if (run.screen === "combat" && ui.selected !== null) tryPlayCard(ui.selected, idx);
      return;
    case "end-turn":
      if (run.screen === "combat" && !ui.busy) {
        ui.selected = null;
        endTurn(run, run.combat);
        sfx("turn");
        if (settleCombat()) return;
        scheduleFxClear();
      }
      break;
    case "reward-card":
      pickRewardCard(run, run.reward.choices[idx]);
      sfx("coin");
      break;
    case "reward-skip":
      pickRewardCard(run, null);
      sfx("click");
      break;
    case "shop-card": if (buyShopCard(run, idx)) sfx("coin"); break;
    case "shop-relic": if (buyShopRelic(run)) sfx("bloom"); break;
    case "shop-heal": if (shopHeal(run)) sfx("bloom"); break;
    case "shop-remove": ui.shopMode = "remove"; sfx("click"); break;
    case "shop-remove-card":
      if (shopRemoveCard(run, idx)) { ui.shopMode = null; sfx("coin"); }
      break;
    case "shop-back": ui.shopMode = null; break;
    case "rest-heal": restHeal(run); sfx("bloom"); break;
    case "rest-upgrade": ui.restMode = "upgrade"; sfx("click"); break;
    case "rest-upgrade-card":
      if (restUpgrade(run, idx)) { ui.restMode = null; sfx("bloom"); }
      break;
    case "rest-back": ui.restMode = null; break;
    case "event-choice": chooseEvent(run, idx); sfx("coin"); break;
    case "leave":
      run.screen = "map";
      ui.shopMode = null; ui.restMode = null;
      sfx("whistle");
      break;
    default: break;
  }
  render();
}

attachInput(root, dispatch);
render();
