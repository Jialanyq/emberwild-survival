// Emberwild — the wanderer: movement, gathering, fighting, hunger and health.
import { WORLD, PLAYER, FOOD, WOLF } from './config.js';
import { inPond, nearestNode, gatherNode } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    face: 0, // facing angle, for the swing and the lantern
    moving: false,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    inv: { wood: 0, stone: 0, berries: 0, meat: 0 },
    hasSpear: false,
    attackTimer: 0,
    attackCooldown: 0,
    swing: 0, // 0..1, the swing animation's progress
    hurtFlash: 0,
    eatFlash: 0,
    steps: 0,
  };
}

/**
 * Move with the input axes, keep the wanderer out of the pond and inside the world,
 * drain hunger, and heal a little beside a lit campfire.
 */
export function tickPlayer(player, input, world, fires, dt) {
  const len = Math.hypot(input.mx, input.my) || 1;
  const nx = input.mx / len;
  const ny = input.my / len;
  player.moving = input.mx !== 0 || input.my !== 0;
  const speed = PLAYER.speed;
  const ox = player.x;
  const oy = player.y;
  player.x += nx * speed * dt * (player.moving ? 1 : 0);
  player.y += ny * speed * dt * (player.moving ? 1 : 0);
  if (player.moving) {
    player.face = Math.atan2(ny, nx);
    player.steps += dt * 9;
  }
  if (inPond(world, player.x, player.y)) {
    player.x = ox;
    player.y = oy;
  }
  player.x = Math.max(24, Math.min(WORLD.width - 24, player.x));
  player.y = Math.max(24, Math.min(WORLD.height - 24, player.y));

  player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrain * dt);
  if (player.hunger <= 0) player.health = Math.max(0, player.health - PLAYER.starveDrain * dt);
  let nearFire = false;
  for (const f of fires) {
    if (Math.hypot(f.x - player.x, f.y - player.y) < 210) { nearFire = true; break; }
  }
  if (nearFire && player.health > 0) {
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.healNearFire * dt);
  }
  if (player.attackCooldown > 0) player.attackCooldown -= dt;
  if (player.swing > 0) player.swing = Math.max(0, player.swing - dt / 0.28);
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.eatFlash > 0) player.eatFlash -= dt;
}

/** Eat one piece of food from the inventory. Returns what was eaten, or null. */
export function eatFood(player) {
  if (player.inv.berries > 0) {
    player.inv.berries -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + FOOD.berryHunger);
    player.eatFlash = 0.6;
    return 'berries';
  }
  if (player.inv.meat > 0) {
    player.inv.meat -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + FOOD.meatHunger);
    player.eatFlash = 0.6;
    return 'meat';
  }
  return null;
}

/**
 * Swing at a point in the world: hit the nearest wolf inside the arc, else gather the
 * nearest node inside range. Returns a small report for floaters and sound.
 */
export function swingAt(player, world, wolves, wx, wy) {
  if (player.attackCooldown > 0 || player.health <= 0) return null;
  player.attackCooldown = PLAYER.attackCooldown;
  player.swing = 1;
  player.face = Math.atan2(wy - player.y, wx - player.x);
  const damage = player.hasSpear ? PLAYER.spearDamage : PLAYER.attackDamage;
  let best = null;
  let bestD = PLAYER.attackRange;
  for (const w of wolves) {
    if (w.health <= 0) continue;
    const d = Math.hypot(w.x - player.x, w.y - player.y);
    const ang = Math.abs(angleDiff(Math.atan2(w.y - player.y, w.x - player.x), player.face));
    if (d < bestD + WOLF.radius && ang < PLAYER.attackArc) { bestD = d; best = w; }
  }
  if (best) {
    best.health -= damage;
    best.flash = 0.25;
    best.knock = { x: best.x - player.x, y: best.y - player.y };
    return { kind: 'hit', wolf: best, damage };
  }
  const node = nearestNode(world, player.x, player.y, PLAYER.gatherRange);
  if (node) {
    const got = gatherNode(world, node);
    if (got) {
      player.inv[got.type] = (player.inv[got.type] || 0) + got.amount;
      return { kind: 'gather', what: got.type, amount: got.amount, x: node.node.x, y: node.node.y };
    }
  }
  return { kind: 'miss' };
}

export function hurtPlayer(player, amount) {
  if (player.health <= 0) return;
  player.health = Math.max(0, player.health - amount);
  player.hurtFlash = 0.35;
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
