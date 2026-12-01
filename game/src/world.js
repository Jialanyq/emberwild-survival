// Emberwild — the island clearing: trees, rocks, berry bushes, mushrooms and a pond,
// grown once from a seed so every run of the same seed is the same world.
import { WORLD, GATHER } from './config.js';
import { mulberry32, int, range, pick } from './random.js';

export function createWorld(seed) {
  const rand = mulberry32(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    mushrooms: [],
    flowers: [],
    tufts: [],
    pond: { x: 0, y: 0, rx: 0, ry: 0 },
    camp: { x: WORLD.width / 2, y: WORLD.height / 2 }, // the old stone circle, a good first camp
  };

  // A pond in the north-west, ringed by reeds.
  world.pond = { x: 520, y: 420, rx: 220, ry: 150 };

  const clearOfPond = (x, y, pad) => {
    const dx = (x - world.pond.x) / (world.pond.rx + pad);
    const dy = (y - world.pond.y) / (world.pond.ry + pad);
    return dx * dx + dy * dy > 1;
  };
  const clearOfCamp = (x, y, pad) => {
    const dx = x - world.camp.x;
    const dy = y - world.camp.y;
    return dx * dx + dy * dy > pad * pad;
  };

  // Pines and oaks, clustered in loose groves.
  for (let g = 0; g < 14; g += 1) {
    const gx = range(rand, 120, WORLD.width - 120);
    const gy = range(rand, 120, WORLD.height - 120);
    const count = int(rand, 4, 9);
    for (let i = 0; i < count; i += 1) {
      const x = gx + range(rand, -130, 130);
      const y = gy + range(rand, -110, 110);
      if (x < 60 || y < 60 || x > WORLD.width - 60 || y > WORLD.height - 60) continue;
      if (!clearOfPond(x, y, 60) || !clearOfCamp(x, y, 130)) continue;
      world.trees.push({
        x, y,
        kind: pick(rand, ['pine', 'pine', 'oak']),
        size: range(rand, 0.85, 1.25),
        hits: 0,
        sway: range(rand, 0, Math.PI * 2),
      });
    }
  }
  // Boulders, alone and in pairs.
  for (let i = 0; i < 26; i += 1) {
    const x = range(rand, 80, WORLD.width - 80);
    const y = range(rand, 80, WORLD.height - 80);
    if (!clearOfPond(x, y, 50) || !clearOfCamp(x, y, 110)) continue;
    world.rocks.push({ x, y, size: range(rand, 0.8, 1.4), hits: 0 });
  }
  // Berry bushes, often near the pond and the groves.
  for (let i = 0; i < 22; i += 1) {
    const x = range(rand, 80, WORLD.width - 80);
    const y = range(rand, 80, WORLD.height - 80);
    if (!clearOfPond(x, y, 30) || !clearOfCamp(x, y, 90)) continue;
    world.bushes.push({ x, y, size: range(rand, 0.9, 1.2), berries: true, regrow: 0 });
  }
  // Mushrooms in the shade, flowers and grass tufts everywhere.
  for (let i = 0; i < 18; i += 1) {
    const x = range(rand, 80, WORLD.width - 80);
    const y = range(rand, 80, WORLD.height - 80);
    if (!clearOfPond(x, y, 20)) continue;
    world.mushrooms.push({ x, y, taken: false });
  }
  for (let i = 0; i < 90; i += 1) {
    world.flowers.push({
      x: range(rand, 40, WORLD.width - 40),
      y: range(rand, 40, WORLD.height - 40),
      color: pick(rand, ['#e8e36a', '#e8a2c0', '#f5f0e6']),
    });
  }
  for (let i = 0; i < 260; i += 1) {
    world.tufts.push({ x: range(rand, 30, WORLD.width - 30), y: range(rand, 30, WORLD.height - 30) });
  }
  return world;
}

/** Is a point inside the pond (impassable water)? */
export function inPond(world, x, y) {
  const dx = (x - world.pond.x) / world.pond.rx;
  const dy = (y - world.pond.y) / world.pond.ry;
  return dx * dx + dy * dy < 1;
}

/** The nearest gatherable node to (x, y) within range, or null. */
export function nearestNode(world, x, y, rangePx) {
  let best = null;
  let bestD = rangePx;
  const consider = (node, kind, radius) => {
    if (node.gone) return;
    if (kind === 'bush' && !node.berries) return;
    if (kind === 'mushroom' && node.taken) return;
    const d = Math.hypot(node.x - x, node.y - y) - radius;
    if (d < bestD) { bestD = d; best = { node, kind }; }
  };
  for (const t of world.trees) consider(t, 'tree', 26 * t.size);
  for (const r of world.rocks) consider(r, 'rock', 26 * r.size);
  for (const b of world.bushes) consider(b, 'bush', 22 * b.size);
  for (const m of world.mushrooms) consider(m, 'mushroom', 12);
  return best;
}

/**
 * One chop / pick on a node. Returns what it yielded ('wood' | 'stone' | 'berries' |
 * 'mushroom' | null) and how many, or null when the node needs more hits.
 */
export function gatherNode(world, hit) {
  const { node, kind } = hit;
  if (kind === 'tree') {
    node.hits += 1;
    if (node.hits >= GATHER.treeHits) {
      node.gone = true;
      return { type: 'wood', amount: GATHER.treeWood };
    }
    return { type: 'wood', amount: 1 };
  }
  if (kind === 'rock') {
    node.hits += 1;
    if (node.hits >= GATHER.rockHits) {
      node.gone = true;
      return { type: 'stone', amount: GATHER.rockStone };
    }
    return { type: 'stone', amount: 1 };
  }
  if (kind === 'bush') {
    node.berries = false;
    node.regrow = GATHER.bushRegrow;
    return { type: 'berries', amount: GATHER.bushBerries };
  }
  node.taken = true;
  return { type: 'mushroom', amount: GATHER.mushroomFood };
}

/** Bushes fruit again over time. */
export function tickWorld(world, dt) {
  for (const b of world.bushes) {
    if (!b.berries && b.regrow > 0) {
      b.regrow -= dt;
      if (b.regrow <= 0) b.berries = true;
    }
  }
}
