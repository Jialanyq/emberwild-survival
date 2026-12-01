// Emberwild — screenshot scenes. Each one plays the real game forward from a fresh
// world with a scripted wanderer (the same move / gather / craft calls a player
// makes), then freezes on a frame worth judging. Same seed, same frame, every time.
import { DAY_LENGTH, DAY_PARTS } from './config.js';

const STEP = 1 / 30;

/** Move the player toward a point for one step, returning the input axes. */
function seek(game, tx, ty) {
  const p = game.player;
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy) || 1;
  if (d < 12) return { mx: 0, my: 0 };
  return { mx: dx / d, my: dy / d };
}

/**
 * One autopilot step: head for the nearest useful node and gather it; when the pack
 * holds enough wood and stone, walk home to the stone circle and raise a campfire,
 * then a wall or two; at night, stand by the fire and swing at the nearest wolf.
 */
function autopilot(game, world, dt) {
  const p = game.player;
  const input = { mx: 0, my: 0 };
  // Night: fight what is close, otherwise wait by the fire.
  if (game.phase === 'night') {
    let near = null;
    let nd = 260;
    for (const w of game.pack.wolves) {
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < nd) { nd = d; near = w; }
    }
    if (near && nd < 90) {
      game.swingAt(near.x, near.y);
      return input;
    }
    if (game.fires.length > 0) {
      const f = game.fires[0];
      return seek(game, f.x + 60, f.y + 40);
    }
    return input;
  }
  // Day: build first when the pack allows, then keep gathering.
  if (game.fires.length === 0 && p.inv.wood >= 5 && p.inv.stone >= 3) {
    const c = world.camp;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < 60) {
      game.craft('campfire', c.x + 30, c.y + 20);
      return input;
    }
    return seek(game, c.x, c.y);
  }
  if (game.fires.length > 0 && game.walls.length < 2 && p.inv.wood >= 4) {
    const f = game.fires[0];
    const spot = game.walls.length === 0
      ? { x: f.x - 90, y: f.y - 40 }
      : { x: f.x + 90, y: f.y - 40 };
    const d = Math.hypot(spot.x - p.x, spot.y - p.y);
    if (d < 50) {
      game.craft('wall', spot.x, spot.y);
      return input;
    }
    return seek(game, spot.x, spot.y);
  }
  // Find the nearest thing worth gathering. Once the camp stands, work close to
  // the fire so the frame keeps the campfire, the walls and the wanderer together.
  let best = null;
  let bestD = 1e9;
  const consider = (x, y, score) => {
    if (game.fires.length > 0 && game.walls.length >= 2) {
      const f = game.fires[0];
      if (Math.hypot(x - f.x, y - f.y) > 380) return;
    }
    const d = Math.hypot(x - p.x, y - p.y) + score;
    if (d < bestD) { bestD = d; best = { x, y }; }
  };
  for (const t of world.trees) if (!t.gone) consider(t.x, t.y, 0);
  for (const r of world.rocks) if (!r.gone) consider(r.x, r.y, 40);
  for (const b of world.bushes) if (b.berries) consider(b.x, b.y, 90);
  if (!best) {
    if (game.fires.length > 0) return seek(game, game.fires[0].x + 60, game.fires[0].y + 40);
    return input;
  }
  const d = Math.hypot(best.x - p.x, best.y - p.y);
  if (d < 70) {
    game.swingAt(best.x, best.y);
    return input;
  }
  return seek(game, best.x, best.y);
}

/** Run the game forward `seconds` with the autopilot driving. */
function playForward(game, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = autopilot(game, game.world, STEP);
    game.step(input, STEP);
    if (game.screen !== 'play') break;
  }
}

/**
 * Stage a named scene on a fresh game: 'day' (mid-day, fire built, pack filling),
 * 'night' (wolves at the firelight's edge), 'build' (dusk, walls going up) or
 * 'fight' (night, a wolf in swing range). Returns the screen to show.
 */
export function stageShot(name, game) {
  game.reset(1);
  if (name === 'night' || name === 'fight') {
    // A full day first: gather, raise the campfire and the walls, then night falls.
    game.time = 10;
    playForward(game, 62);
    game.time = DAY_PARTS.day + DAY_PARTS.dusk + 4; // just after dark
    game.phase = 'night';
    game.spawnedTonight = 0;
    playForward(game, name === 'fight' ? 26 : 20);
    return 'play';
  }
  if (name === 'build') {
    game.time = 55; // late afternoon, walls going up as the light turns
    playForward(game, 42);
    return 'play';
  }
  // 'day' (and anything else): a bright morning well into gathering.
  game.time = 10;
  playForward(game, 55);
  return 'play';
}
