// mapgen.js — branching route map: rows of stations linked to the next row,
// ending at the single boss terminus. Pure and testable.

import { TUNING } from "./config.js";

function pickType(rng, row, rows) {
  if (row === 0) return "combat";
  const roll = rng.next();
  if (row >= 2 && roll < 0.14) return "elite";
  if (roll < 0.26) return "event";
  if (roll < 0.38) return "shop";
  if (roll < 0.50) return "rest";
  return "combat";
}

export function generateMap(rng, rows = TUNING.mapRows) {
  const nodes = [];
  const byRow = [];
  let id = 0;
  for (let row = 0; row < rows; row++) {
    const count = row === 0 ? 3 : rng.int(3, 4);
    const rowNodes = [];
    for (let col = 0; col < count; col++) {
      const node = {
        id: id++,
        row,
        col,
        // x in 0..1 across the map, jittered but kept ordered by column.
        x: (col + 0.5) / count + (rng.next() - 0.5) * 0.06,
        y: row / rows,
        type: pickType(rng, row, rows),
        next: [],
        visited: false,
      };
      nodes.push(node);
      rowNodes.push(node);
    }
    byRow.push(rowNodes);
  }
  // Guarantee at least one rest and one shop in the back half of the route.
  const backHalf = nodes.filter((n) => n.row >= 4 && n.row < rows - 1);
  if (!backHalf.some((n) => n.type === "rest")) rng.pick(backHalf).type = "rest";
  if (!backHalf.some((n) => n.type === "shop")) rng.pick(backHalf).type = "shop";
  // The last row before the boss always offers a tea siding.
  if (!byRow[rows - 1].some((n) => n.type === "rest")) byRow[rows - 1][0].type = "rest";

  // Link each node to 1–2 nearest nodes in the next row.
  for (let row = 0; row < rows - 1; row++) {
    const cur = byRow[row];
    const nxt = byRow[row + 1];
    for (const node of cur) {
      const sorted = nxt.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // Every next-row node needs at least one incoming link.
    for (const target of nxt) {
      const hasIncoming = cur.some((n) => n.next.includes(target.id));
      if (!hasIncoming) {
        const nearest = cur.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }
  // Boss terminus.
  const boss = {
    id: id++, row: rows, col: 0, x: 0.5, y: 1, type: "boss", next: [], visited: false,
  };
  nodes.push(boss);
  byRow.push([boss]);
  for (const node of byRow[rows - 1]) node.next = [boss.id];
  return { nodes, byRow, bossId: boss.id, rows };
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id);
}

// Stations the player may travel to next (start row, or current node's links).
export function availableNodeIds(map, currentNodeId) {
  if (currentNodeId === null || currentNodeId === undefined) {
    return map.byRow[0].map((n) => n.id);
  }
  const cur = nodeById(map, currentNodeId);
  return cur ? cur.next.slice() : [];
}

// Breadth-first reachability check used by tests: can every node reach the boss?
export function allNodesReachBoss(map) {
  const reverse = new Map();
  for (const n of map.nodes) {
    for (const to of n.next) {
      if (!reverse.has(to)) reverse.set(to, []);
      reverse.get(to).push(n.id);
    }
  }
  const seen = new Set([map.bossId]);
  const queue = [map.bossId];
  while (queue.length) {
    const cur = queue.pop();
    for (const from of reverse.get(cur) || []) {
      if (!seen.has(from)) {
        seen.add(from);
        queue.push(from);
      }
    }
  }
  return map.nodes.every((n) => seen.has(n.id));
}
