// Emberwild — the grey wolves: they come with the dark, circle the firelight,
// and hunt the wanderer (or the nearest wall in their way).
import { WORLD, WOLF } from './config.js';
import { mulberry32, range } from './random.js';

export function createWolfPack(seed) {
  return { rand: mulberry32(seed + 777), wolves: [], spawnedTonight: 0 };
}

/** How many wolves the night should hold on this day. */
export function wolvesForNight(day) {
  return Math.min(1 + day, 5);
}

/** Bring one wolf in from a random edge of the world. */
export function spawnWolf(pack, player) {
  const side = Math.floor(pack.rand() * 4);
  let x;
  let y;
  if (side === 0) { x = range(pack.rand, 60, WORLD.width - 60); y = 60; }
  else if (side === 1) { x = range(pack.rand, 60, WORLD.width - 60); y = WORLD.height - 60; }
  else if (side === 2) { x = 60; y = range(pack.rand, 60, WORLD.height - 60); }
  else { x = WORLD.width - 60; y = range(pack.rand, 60, WORLD.height - 60); }
  // Never drop one on top of the player.
  if (Math.hypot(x - player.x, y - player.y) < 420) {
    x = WORLD.width - x;
    y = WORLD.height - y;
  }
  const wolf = {
    x, y,
    health: WOLF.maxHealth,
    biteTimer: 0,
    bite: 0,
    flash: 0,
    knock: null,
    face: 1,
    phase: pack.rand() * Math.PI * 2, // for the loping bob
    targetWall: null,
  };
  pack.wolves.push(wolf);
  pack.spawnedTonight += 1;
  return wolf;
}

/**
 * Wolves chase the player, keep out of campfire light, chew through a wall that
 * blocks them, and bite when close. Rain muffles the hunt a little: wet wolves
 * run slower. Dead wolves fall and are cleared by the caller.
 */
export function tickWolves(pack, player, fires, walls, dt, raining = false) {
  const speed = WOLF.speed * (raining ? 0.85 : 1);
  for (const w of pack.wolves) {
    if (w.health <= 0) continue;
    if (w.flash > 0) w.flash -= dt;
    if (w.biteTimer > 0) w.biteTimer -= dt;
    if (w.knock) {
      const kl = Math.hypot(w.knock.x, w.knock.y) || 1;
      w.x += (w.knock.x / kl) * 260 * dt;
      w.y += (w.knock.y / kl) * 260 * dt;
      w.knock = null;
    }
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    w.face = dx >= 0 ? 1 : -1;
    const nx = dx / dist;
    const ny = dy / dist;

    // A lit fire holds them at the edge of its light.
    let fireBlock = false;
    for (const f of fires) {
      const fd = Math.hypot(f.x - w.x, f.y - w.y);
      if (fd < WOLF.fireKeepOut) {
        fireBlock = true;
        // Circle the fire instead of walking into it.
        const fx = (w.x - f.x) / (fd || 1);
        const fy = (w.y - f.y) / (fd || 1);
        w.x += fx * speed * 0.55 * dt;
        w.y += fy * speed * 0.55 * dt;
        break;
      }
    }
    if (fireBlock) continue;

    // A wall in the way gets chewed, not walked through.
    let blocked = null;
    for (const wall of walls) {
      if (wall.hp <= 0) continue;
      const wd = Math.hypot(wall.x - w.x, wall.y - w.y);
      if (wd < 44 && dist > 60) { blocked = wall; break; }
    }
    if (blocked) {
      if (w.biteTimer <= 0) {
        blocked.hp -= WOLF.biteDamage;
        w.biteTimer = WOLF.biteCooldown;
        blocked.flash = 0.2;
      }
      continue;
    }

    w.x += nx * speed * dt;
    w.y += ny * speed * dt;
    w.phase += dt * 10;
    if (dist < WOLF.radius + 18 && w.biteTimer <= 0 && player.health > 0) {
      w.biteTimer = WOLF.biteCooldown;
      w.bite = 0.3;
      player.health = Math.max(0, player.health - WOLF.biteDamage);
      player.hurtFlash = 0.35;
    }
    if (w.bite > 0) w.bite -= dt;
  }
  // Clear the fallen.
  for (let i = pack.wolves.length - 1; i >= 0; i -= 1) {
    if (pack.wolves[i].health <= 0) pack.wolves.splice(i, 1);
  }
}
