// random.js — small seeded RNG (mulberry32) so ?seed= runs are reproducible.

export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seed) {
  let state = (typeof seed === "number" ? seed : hashSeed(seed)) >>> 0;
  if (state === 0) state = 0x9e3779b9;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    int(lo, hi) {
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    chance(p) {
      return next() < p;
    },
    pick(arr) {
      return arr[Math.floor(next() * arr.length)];
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
      }
      return a;
    },
    // Pick n distinct items, optionally weighted by weightFn(item).
    sample(arr, n, weightFn) {
      const pool = arr.slice();
      const out = [];
      while (out.length < n && pool.length > 0) {
        let idx = 0;
        if (weightFn) {
          let total = 0;
          for (const item of pool) total += weightFn(item);
          let roll = next() * total;
          for (let i = 0; i < pool.length; i++) {
            roll -= weightFn(pool[i]);
            if (roll <= 0) {
              idx = i;
              break;
            }
          }
        } else {
          idx = Math.floor(next() * pool.length);
        }
        out.push(pool.splice(idx, 1)[0]);
      }
      return out;
    },
  };
}
