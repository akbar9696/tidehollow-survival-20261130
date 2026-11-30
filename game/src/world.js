// world.js — the tidal island: a seeded disc of grass ringed by sand and sea.
// Nodes (pines, rocks, berry bushes) are placed once from the seed; the same
// seed always grows the same island, which is what makes screenshots stable.
import { CONFIG } from './config.js';
import { dist } from './random.js';

const W = CONFIG.world;

function scatter(rng, count, minR, maxR, keepAway, placed) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard++;
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(minR, maxR);
    const x = W.cx + Math.cos(a) * r;
    const y = W.cy + Math.sin(a) * r;
    if (dist(x, y, W.cx, W.cy) < keepAway) continue;
    let ok = true;
    for (const p of placed) {
      if (dist(x, y, p.x, p.y) < 74) { ok = false; break; }
    }
    if (!ok) continue;
    out.push({ x, y });
    placed.push({ x, y });
  }
  return out;
}

export function makeWorld(rng) {
  const placed = [{ x: W.cx, y: W.cy }];
  const nodes = [];
  let id = 0;
  for (const p of scatter(rng, 14, 90, 470, 130, placed)) {
    nodes.push({ id: id++, kind: 'tree', x: p.x, y: p.y, hits: 3, maxHits: 3, regrow: 0 });
  }
  for (const p of scatter(rng, 10, 90, 470, 130, placed)) {
    nodes.push({ id: id++, kind: 'rock', x: p.x, y: p.y, hits: 3, maxHits: 3, regrow: 0 });
  }
  for (const p of scatter(rng, 8, 120, 460, 130, placed)) {
    nodes.push({ id: id++, kind: 'bush', x: p.x, y: p.y, hits: 2, maxHits: 2, regrow: 0 });
  }

  const tufts = [];
  for (let i = 0; i < 130; i++) {
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(40, 495);
    tufts.push({ x: W.cx + Math.cos(a) * r, y: W.cy + Math.sin(a) * r, s: rng.range(0.6, 1.3) });
  }
  const pools = [];
  for (let i = 0; i < 5; i++) {
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(420, 495);
    pools.push({ x: W.cx + Math.cos(a) * r, y: W.cy + Math.sin(a) * r, rx: rng.range(26, 44), ry: rng.range(14, 22) });
  }
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng.range(0, CONFIG.view.w), y: rng.range(0, 200), r: rng.range(0.6, 1.8), tw: rng.range(0, Math.PI * 2) });
  }

  return {
    nodes,
    tufts,
    pools,
    stars,
    isWater(x, y) {
      return dist(x, y, W.cx, W.cy) > W.radius;
    },
    isLand(x, y) {
      return dist(x, y, W.cx, W.cy) <= W.radius;
    },
    clampToLand(x, y, margin) {
      const m = margin === undefined ? 14 : margin;
      const d = dist(x, y, W.cx, W.cy);
      const max = W.radius - m;
      if (d <= max) return { x, y };
      const s = max / d;
      return { x: W.cx + (x - W.cx) * s, y: W.cy + (y - W.cy) * s };
    },
    shorePoint(angle, inset) {
      const r = W.radius - (inset === undefined ? 22 : inset);
      return { x: W.cx + Math.cos(angle) * r, y: W.cy + Math.sin(angle) * r };
    },
    nearestNode(x, y, range) {
      let best = null;
      let bestD = range;
      for (const n of nodes) {
        if (n.hits <= 0) continue;
        const d = dist(x, y, n.x, n.y);
        if (d < bestD) { best = n; bestD = d; }
      }
      return best;
    },
    update(dt) {
      for (const n of nodes) {
        if (n.kind === 'bush' && n.hits < n.maxHits && n.regrow > 0) {
          n.regrow -= dt;
          if (n.regrow <= 0) n.hits = n.maxHits;
        }
      }
    },
  };
}
