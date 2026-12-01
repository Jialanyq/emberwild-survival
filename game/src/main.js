// Emberwild — the loop: the clock, the wolves' night, the camera, and every input.
import { VIEW, WORLD, DAY_LENGTH, DAY_PARTS, PLAYER, WIN_NIGHTS } from './config.js';
import { createWorld, tickWorld } from './world.js';
import { createPlayer, tickPlayer, swingAt, eatFood } from './player.js';
import { createWolfPack, wolvesForNight, spawnWolf, tickWolves } from './wolves.js';
import { craftAt } from './craft.js';
import { createInput, attachInput, takeClick } from './input.js';
import { render, craftButtonAt } from './render.js';
import { stageShot } from './shots.js';
import { sfx, unlockAudio } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function phaseOf(time) {
  const { day, dusk, night } = DAY_PARTS;
  if (time < day) return 'day';
  if (time < day + dusk) return 'dusk';
  if (time < day + dusk + night) return 'night';
  return 'dawn';
}

/** A fresh game, ready to play or to stage. */
export function createGame(seed = 1) {
  const world = createWorld(seed);
  const game = {
    world,
    player: createPlayer(world.camp.x, world.camp.y + 60),
    pack: createWolfPack(seed),
    fires: [],
    walls: [],
    floaters: [],
    day: 1,
    time: 8, // morning
    phase: 'day',
    screen: 'title',
    raining: false,
    rainT: 0,
    spawnedTonight: 0,
    spawnTimer: 0,
    won: false,
    message: null,
    objective: 'Gather wood, stone and berries — build a campfire before dark',
    stats: { gathered: 0, kills: 0 },
    cam: { x: 0, y: 0 },
  };
  // The shot stager and the loop both call these; they close over the game.
  game.swingAt = (wx, wy) => {
    const result = swingAt(game.player, game.world, game.pack.wolves, wx, wy);
    if (!result) return;
    if (result.kind === 'gather') {
      game.stats.gathered += 1;
      addFloater(game, result.x, result.y, `+${result.amount} ${labelOf(result.what)}`, '#ffd23e');
      sfx.chop();
    } else if (result.kind === 'hit') {
      sfx.hit();
      if (result.wolf.health <= 0) {
        game.stats.kills += 1;
        game.player.inv.meat += 1;
        addFloater(game, result.wolf.x, result.wolf.y, '+1 Meat', '#ff9a7a');
      }
    }
  };
  game.craft = (kind, x, y) => {
    const report = craftAt(game.player, kind, x, y, game.fires, game.walls);
    if (report.ok) {
      const names = { campfire: 'Campfire lit — the dark keeps its distance', wall: 'Wall raised', spear: 'Spear crafted — swings hit harder' };
      showMessage(game, names[kind]);
      if (kind === 'campfire') addFloater(game, x, y, '🔥 Campfire', '#ff9a2e');
      sfx.craft();
    } else {
      showMessage(game, report.reason);
    }
    return report.ok;
  };
  game.reset = (seed2) => {
    const fresh = createGame(seed2);
    for (const key of Object.keys(fresh)) {
      if (key === 'swingAt' || key === 'craft' || key === 'reset') continue;
      game[key] = fresh[key];
    }
    game.screen = 'play';
  };
  return game;
}

function labelOf(type) {
  return { wood: 'Wood', stone: 'Stone', berries: 'Berries', mushroom: 'Mushroom' }[type] || type;
}

function addFloater(game, x, y, text, color) {
  game.floaters.push({ x, y, text, color, t: 1 });
  if (game.floaters.length > 12) game.floaters.shift();
}

function showMessage(game, text) {
  game.message = { text, t: 3 };
}

/** One fixed step of the world. The loop and the shot stager both use it. */
export function stepGame(game, input, dt) {
  const p = game.player;
  if (game.screen !== 'play') return;

  // The clock.
  const prevPhase = game.phase;
  game.time += dt;
  if (game.time >= DAY_LENGTH) {
    game.time -= DAY_LENGTH;
    game.day += 1;
    game.spawnedTonight = 0;
    game.raining = Math.random() < 0.25;
    game.rainT = game.raining ? 25 : 0;
    sfx.dawn();
  }
  game.phase = phaseOf(game.time);
  if (prevPhase !== game.phase) {
    if (game.phase === 'dusk') showMessage(game, 'Dusk — get to your fire');
    if (game.phase === 'night') {
      showMessage(game, 'Night — the wolves are out');
      sfx.wolf();
    }
    if (game.phase === 'dawn') showMessage(game, `Dawn of day ${game.day} — you made it`);
  }
  if (game.rainT > 0) {
    game.rainT -= dt;
    if (game.rainT <= 0) game.raining = false;
  }

  // Wolves arrive through the night.
  if (game.phase === 'night' && p.health > 0) {
    const quota = wolvesForNight(game.day);
    game.spawnTimer -= dt;
    if (game.spawnedTonight < quota && game.spawnTimer <= 0) {
      spawnWolf(game.pack, p);
      game.spawnTimer = 6;
    }
  }

  tickPlayer(p, input, game.world, game.fires, dt);
  tickWolves(game.pack, p, game.fires, game.walls, dt, game.raining);
  tickWorld(game.world, dt);

  // Floaters rise and fade; the toast counts down.
  for (let i = game.floaters.length - 1; i >= 0; i -= 1) {
    game.floaters[i].t -= dt * 0.9;
    if (game.floaters[i].t <= 0) game.floaters.splice(i, 1);
  }
  if (game.message && game.message.t > 0) game.message.t -= dt;
  for (const w of game.walls) if (w.flash > 0) w.flash -= dt;

  // The objective line follows the day.
  if (game.phase === 'night') game.objective = 'Night — hold the fire. Wolves fear the light';
  else if (game.phase === 'dusk') game.objective = 'Dusk — get to your fire before dark';
  else if (game.day === 1) game.objective = 'Gather wood, stone and berries — build a campfire before dark';
  else game.objective = `Day ${game.day} — gather, build, and be ready for night`;

  // Camera follows the wanderer.
  game.cam.x = Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2));
  game.cam.y = Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2));

  // The end of a run, either way.
  if (p.health <= 0) {
    game.screen = 'over';
  } else if (!game.won && game.day > WIN_NIGHTS) {
    game.won = true;
    game.screen = 'win';
  }
}

// Attach the step to the game object so shots.js can drive it.
const game = createGame(1);
game.step = (input, dt) => stepGame(game, input, dt);

const input = createInput();
attachInput(input, canvas, (code) => {
  unlockAudio();
  if (code === 'KeyR') {
    game.reset(1);
    return;
  }
  if (game.screen === 'title') return;
  if (code === 'KeyF') {
    const ate = eatFood(game.player);
    if (ate) {
      sfx.eat();
      addFloater(game, game.player.x, game.player.y - 30, ate === 'berries' ? '+25 Hunger' : '+30 Hunger', '#ffb347');
    } else {
      showMessage(game, 'Nothing to eat — gather berries or hunt');
    }
    return;
  }
  if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
    const kind = code === 'Digit1' ? 'campfire' : code === 'Digit2' ? 'wall' : 'spear';
    const p = game.player;
    const x = kind === 'spear' ? p.x : p.x + Math.cos(p.face) * 52;
    const y = kind === 'spear' ? p.y : p.y + Math.sin(p.face) * 52;
    game.craft(kind, x, y);
  }
});

/** Handle a click: buttons first, then the world. */
function handleClick(cx, cy) {
  if (game.screen === 'title') {
    game.screen = 'play';
    unlockAudio();
    return;
  }
  if (game.screen === 'win') {
    game.screen = 'play'; // keep wandering after the win
    return;
  }
  if (game.screen !== 'play') return;
  const button = craftButtonAt(cx, cy);
  if (button) {
    const p = game.player;
    const x = button === 'spear' ? p.x : p.x + Math.cos(p.face) * 52;
    const y = button === 'spear' ? p.y : p.y + Math.sin(p.face) * 52;
    game.craft(button, x, y);
    return;
  }
  const wx = cx + game.cam.x;
  const wy = cy + game.cam.y;
  game.swingAt(wx, wy);
}

// --- Boot: a screenshot scene stages itself and freezes; otherwise the loop runs. ---
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot, game);
  game.cam.x = Math.max(0, Math.min(WORLD.width - VIEW.width, game.player.x - VIEW.width / 2));
  game.cam.y = Math.max(0, Math.min(WORLD.height - VIEW.height, game.player.y - VIEW.height / 2));
  render(ctx, game);
  document.title = `Emberwild — shot ${shot}`;
} else {
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const click = takeClick(input);
    if (click) handleClick(click.x, click.y);
    stepGame(game, input, dt);
    render(ctx, game);
    requestAnimationFrame(loop);
  };
  render(ctx, game);
  requestAnimationFrame(loop);
}

// For play-testing from a console or a script: a small read-only summary.
window.__game = {
  state: () => ({
    screen: game.screen,
    day: game.day,
    time: Math.round(game.time),
    phase: game.phase,
    health: Math.round(game.player.health),
    hunger: Math.round(game.player.hunger),
    x: Math.round(game.player.x),
    y: Math.round(game.player.y),
    inv: { ...game.player.inv },
    fires: game.fires.length,
    walls: game.walls.length,
    wolves: game.pack.wolves.length,
    hasSpear: game.player.hasSpear,
  }),
};
