// Emberwild — crafting: a campfire, a wooden wall, a spear. Costs come from the
// wanderer's pack; a fire or wall is placed where the player stands or clicks.
import { RECIPES } from './config.js';

export function canAfford(player, recipe) {
  return player.inv.wood >= (recipe.wood || 0) && player.inv.stone >= (recipe.stone || 0);
}

export function payFor(player, recipe) {
  player.inv.wood -= recipe.wood || 0;
  player.inv.stone -= recipe.stone || 0;
}

/** Build a campfire at (x, y). Returns the fire, or null when unaffordable. */
export function buildCampfire(player, x, y) {
  const r = RECIPES.campfire;
  if (!canAfford(player, r)) return null;
  payFor(player, r);
  return { x, y, light: r.light, warmth: r.warmth, flicker: Math.random() * 10 };
}

/** Build a wooden wall at (x, y). Returns the wall, or null when unaffordable. */
export function buildWall(player, x, y) {
  const r = RECIPES.wall;
  if (!canAfford(player, r)) return null;
  payFor(player, r);
  return { x, y, hp: r.hp, maxHp: r.hp, flash: 0 };
}

/** Craft a spear (better damage, longer reach in the hand). */
export function buildSpear(player) {
  const r = RECIPES.spear;
  if (player.hasSpear || !canAfford(player, r)) return false;
  payFor(player, r);
  player.hasSpear = true;
  return true;
}

/** Try to build `kind` at the click point, near the player. Returns a report. */
export function craftAt(player, kind, x, y, fires, walls) {
  if (kind === 'campfire') {
    const fire = buildCampfire(player, x, y);
    if (fire) { fires.push(fire); return { kind, ok: true }; }
    return { kind, ok: false, reason: 'Need 5 wood and 3 stone' };
  }
  if (kind === 'wall') {
    for (const w of walls) {
      if (Math.hypot(w.x - x, w.y - y) < 40) return { kind, ok: false, reason: 'Too close to a wall' };
    }
    const wall = buildWall(player, x, y);
    if (wall) { walls.push(wall); return { kind, ok: true }; }
    return { kind, ok: false, reason: 'Need 4 wood' };
  }
  if (kind === 'spear') {
    if (buildSpear(player)) return { kind, ok: true };
    return { kind, ok: false, reason: player.hasSpear ? 'Already carrying a spear' : 'Need 2 wood and 1 stone' };
  }
  return { kind, ok: false, reason: 'Unknown craft' };
}
