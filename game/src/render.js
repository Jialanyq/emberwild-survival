// Emberwild — everything the eye sees: the clearing, its creatures, the day-night
// light, rain and fireflies, and the HUD in the same hand-drawn art as the world.
import { VIEW, WORLD, DAY_LENGTH, DAY_PARTS, PLAYER, RECIPES, COLORS } from './config.js';

// Craft buttons, bottom-right, in screen space. main.js asks which one a click hit.
export const CRAFT_BUTTONS = [
  { kind: 'campfire', x: VIEW.width - 196, y: VIEW.height - 176, w: 180, h: 48 },
  { kind: 'wall', x: VIEW.width - 196, y: VIEW.height - 116, w: 180, h: 48 },
  { kind: 'spear', x: VIEW.width - 196, y: VIEW.height - 56, w: 180, h: 48 },
];

export function craftButtonAt(x, y) {
  for (const b of CRAFT_BUTTONS) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.kind;
  }
  return null;
}

/** Which part of the day the clock is in, and how dark it is (0 = noon, 1 = midnight). */
export function dayPhase(time) {
  const { day, dusk, night } = DAY_PARTS;
  if (time < day) return { name: 'day', dark: 0 };
  if (time < day + dusk) {
    const k = (time - day) / dusk;
    return { name: 'dusk', dark: 0.32 * k, warm: 1 - k };
  }
  if (time < day + dusk + night) {
    const k = (time - day - dusk) / night;
    return { name: 'night', dark: 0.32 + 0.5 * Math.min(1, k * 3) };
  }
  const k = (time - day - dusk - night) / DAY_PARTS.dawn;
  return { name: 'dawn', dark: Math.max(0, 0.82 * (1 - k)) };
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPine(ctx, x, y, s, sway) {
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(x - 3 * s, y - 6 * s, 6 * s, 14 * s);
  ctx.fillStyle = COLORS.pine;
  for (let i = 0; i < 3; i += 1) {
    const w = (30 - i * 8) * s;
    const ty = y - (6 + i * 16) * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + sway * i, ty);
    ctx.lineTo(x + w / 2 + sway * i, ty);
    ctx.lineTo(x + sway * (i + 1), ty - 22 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = COLORS.pineDark;
  ctx.beginPath();
  ctx.moveTo(x - 11 * s, y - 20 * s);
  ctx.lineTo(x + 11 * s, y - 20 * s);
  ctx.lineTo(x, y - 42 * s);
  ctx.closePath();
  ctx.fill();
}

function drawOak(ctx, x, y, s, sway) {
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(x - 4 * s, y - 10 * s, 8 * s, 18 * s);
  ctx.fillStyle = COLORS.oakLeaf;
  circle(ctx, x - 14 * s + sway, y - 26 * s, 16 * s);
  circle(ctx, x + 14 * s - sway, y - 24 * s, 15 * s);
  circle(ctx, x + sway, y - 38 * s, 18 * s);
  ctx.fillStyle = COLORS.oak;
  circle(ctx, x - 8 * s, y - 30 * s, 6 * s);
  circle(ctx, x + 10 * s, y - 34 * s, 5 * s);
}

function drawWolf(ctx, w, time) {
  const bob = Math.sin(w.phase) * 2;
  ctx.save();
  ctx.translate(w.x, w.y + bob * 0.4);
  const dir = w.face && w.face < 0 ? -1 : 1;
  ctx.fillStyle = w.flash > 0 ? '#e8e8e8' : COLORS.wolf;
  ellipse(ctx, 0, 0, 20, 11); // body
  ellipse(ctx, -16 * dir, -3, 9, 5); // tail
  circle(ctx, 16 * dir, -8, 10); // head
  ctx.beginPath(); // ears
  ctx.moveTo(10 * dir, -16); ctx.lineTo(14 * dir, -26); ctx.lineTo(18 * dir, -15);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18 * dir, -16); ctx.lineTo(22 * dir, -26); ctx.lineTo(24 * dir, -14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23e'; // eyes
  circle(ctx, 19 * dir, -10, 2.2);
  circle(ctx, 15 * dir, -10, 2.2);
  ctx.restore();
}

function drawPlayer(ctx, p, time) {
  const bob = p.moving ? Math.sin(p.steps) * 2.5 : Math.sin(time * 2) * 0.8;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.3);
  // Lantern glow in the hand.
  ctx.fillStyle = 'rgba(255, 210, 62, 0.25)';
  circle(ctx, Math.cos(p.face) * 20, Math.sin(p.face) * 20, 14);
  // Cloak.
  ctx.fillStyle = p.hurtFlash > 0 ? '#d94a3a' : COLORS.player;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.quadraticCurveTo(15, -8, 13, 8);
  ctx.quadraticCurveTo(0, 16, -13, 8);
  ctx.quadraticCurveTo(-15, -8, 0, -20);
  ctx.fill();
  ctx.fillStyle = COLORS.playerDark;
  circle(ctx, 0, -14, 8); // hood
  ctx.fillStyle = '#f5e8c8';
  circle(ctx, 0, -13, 4.5); // face
  // Spear in hand, when crafted.
  if (p.hasSpear) {
    ctx.strokeStyle = '#7a5a22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(p.face) * 10, Math.sin(p.face) * 10);
    ctx.lineTo(Math.cos(p.face) * 34, Math.sin(p.face) * 34);
    ctx.stroke();
    ctx.fillStyle = '#cfd6dd';
    circle(ctx, Math.cos(p.face) * 36, Math.sin(p.face) * 36, 4);
  }
  // The swing: a pale arc sweeping where the player faces.
  if (p.swing > 0) {
    const a = p.face + (1 - p.swing) * 1.6 - 0.8;
    ctx.strokeStyle = 'rgba(245, 232, 200, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 44, a - 0.7, a + 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFire(ctx, f, time) {
  const flick = 1 + Math.sin(time * 9 + f.flicker) * 0.12 + Math.sin(time * 23 + f.flicker * 2) * 0.06;
  ctx.fillStyle = '#5a5a5e';
  circle(ctx, f.x - 12, f.y + 6, 7);
  circle(ctx, f.x + 12, f.y + 7, 6);
  circle(ctx, f.x, f.y + 9, 8);
  ctx.fillStyle = '#7a5a22';
  ctx.save();
  ctx.translate(f.x, f.y + 4);
  ctx.rotate(0.5); ctx.fillRect(-14, -3, 28, 6);
  ctx.rotate(-1.0); ctx.fillRect(-14, -3, 28, 6);
  ctx.restore();
  ctx.fillStyle = COLORS.fire;
  ctx.beginPath();
  ctx.moveTo(f.x, f.y - 30 * flick);
  ctx.quadraticCurveTo(f.x + 12 * flick, f.y - 8, f.x, f.y + 6);
  ctx.quadraticCurveTo(f.x - 12 * flick, f.y - 8, f.x, f.y - 30 * flick);
  ctx.fill();
  ctx.fillStyle = COLORS.fireCore;
  ctx.beginPath();
  ctx.moveTo(f.x, f.y - 18 * flick);
  ctx.quadraticCurveTo(f.x + 7 * flick, f.y - 2, f.x, f.y + 6);
  ctx.quadraticCurveTo(f.x - 7 * flick, f.y - 2, f.x, f.y - 18 * flick);
  ctx.fill();
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawHUD(ctx, game) {
  const p = game.player;
  const phase = dayPhase(game.time);
  ctx.save();
  // Top-left: day and the sun/moon dial.
  ctx.fillStyle = COLORS.hudPanel;
  ctx.beginPath();
  ctx.roundRect(14, 12, 250, 64, 12);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Day ${game.day}`, 28, 32);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#d8c9a0';
  const phaseName = phase.name === 'day' ? 'Daylight' : phase.name === 'dusk' ? 'Dusk — night soon' : phase.name === 'night' ? 'Night — wolves out' : 'Dawn';
  ctx.fillText(phaseName, 28, 58);
  // Dial: a sun or moon travelling an arc.
  const frac = game.time / DAY_LENGTH;
  const ax = 226;
  const ay = 48;
  ctx.strokeStyle = 'rgba(245,232,200,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ax, ay, 18, Math.PI, 0);
  ctx.stroke();
  const ang = Math.PI + frac * Math.PI;
  const sx = ax + Math.cos(ang) * 18;
  const sy = ay + Math.sin(ang) * 18;
  ctx.fillStyle = phase.name === 'night' ? '#e8e4d0' : '#ffd23e';
  circle(ctx, sx, sy, phase.name === 'night' ? 7 : 9);

  // Objective, top-centre.
  ctx.fillStyle = COLORS.hudPanel;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 260, 12, 520, 40, 12);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.objective, VIEW.width / 2, 33);

  // Bottom-left: health and hunger.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudPanel;
  ctx.beginPath();
  ctx.roundRect(14, VIEW.height - 78, 250, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#ff6b5e';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('♥', 28, VIEW.height - 56);
  bar(ctx, 52, VIEW.height - 66, 196, 18, p.health / PLAYER.maxHealth, '#d94a3a', 'rgba(0,0,0,0.55)');
  ctx.fillStyle = '#ffb347';
  ctx.fillText('🍗', 28, VIEW.height - 30);
  bar(ctx, 52, VIEW.height - 40, 196, 18, p.hunger / PLAYER.maxHunger, '#e8912e', 'rgba(0,0,0,0.55)');

  // Bottom-centre: the pack — wood, stone, berries, meat, spear.
  const slots = [
    { icon: '🪵', n: p.inv.wood, label: 'Wood' },
    { icon: '🪨', n: p.inv.stone, label: 'Stone' },
    { icon: '🫐', n: p.inv.berries, label: 'Berries' },
    { icon: '🍖', n: p.inv.meat, label: 'Meat' },
    { icon: '🔱', n: p.hasSpear ? 1 : 0, label: 'Spear' },
  ];
  const bw = 62;
  const bx = VIEW.width / 2 - (slots.length * bw) / 2;
  const by = VIEW.height - 66;
  slots.forEach((s, i) => {
    const x = bx + i * bw;
    ctx.fillStyle = 'rgba(28, 20, 12, 0.78)';
    ctx.beginPath();
    ctx.roundRect(x, by, bw - 6, 52, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245,232,200,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.icon, x + (bw - 6) / 2, by + 24);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(String(s.n), x + (bw - 6) / 2, by + 44);
  });

  // Bottom-right: craft buttons with their costs.
  for (const b of CRAFT_BUTTONS) {
    const r = RECIPES[b.kind];
    const afford = b.kind === 'spear'
      ? !p.hasSpear && p.inv.wood >= r.wood && p.inv.stone >= r.stone
      : p.inv.wood >= (r.wood || 0) && p.inv.stone >= (r.stone || 0);
    ctx.fillStyle = afford ? 'rgba(122, 90, 34, 0.92)' : 'rgba(28, 20, 12, 0.78)';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245,232,200,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    const cost = b.kind === 'spear' ? '2🪵 1🪨' : b.kind === 'campfire' ? '5🪵 3🪨' : '4🪵';
    ctx.fillText(`${r.key}  ${r.name}`, b.x + 12, b.y + 19);
    ctx.fillStyle = '#d8c9a0';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(cost, b.x + 12, b.y + 37);
  }

  // Toast message.
  if (game.message && game.message.t > 0) {
    ctx.globalAlpha = Math.min(1, game.message.t);
    ctx.fillStyle = COLORS.hudPanel;
    const w = ctx.measureText(game.message.text).width + 40;
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - w / 2, 64, w, 34, 10);
    ctx.fill();
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.message.text, VIEW.width / 2, 82);
    ctx.globalAlpha = 1;
  }

  // Hint line, top-right where nothing else sits.
  ctx.fillStyle = 'rgba(245,232,200,0.75)';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · Click gather / fight · 1/2/3 craft · F eat · R restart', VIEW.width - 16, 96);
  ctx.restore();
}

function drawOverlay(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 8, 4, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (game.screen === 'title') {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillText('EMBERWILD', VIEW.width / 2, 240);
    ctx.fillStyle = '#f5e8c8';
    ctx.font = '24px Georgia, serif';
    ctx.fillText('Survive three nights in the clearing.', VIEW.width / 2, 300);
    ctx.font = '19px Georgia, serif';
    ctx.fillStyle = '#d8c9a0';
    ctx.fillText('Gather wood, stone and berries by day. Raise a campfire before dark.', VIEW.width / 2, 350);
    ctx.fillText('The grey wolves come with the night — and fire holds them back.', VIEW.width / 2, 382);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('Click anywhere to begin', VIEW.width / 2, 470);
    ctx.fillStyle = '#d8c9a0';
    ctx.font = '17px Georgia, serif';
    ctx.fillText('WASD / arrows to move · Click to gather and fight · 1 / 2 / 3 to craft · F to eat', VIEW.width / 2, 516);
  } else if (game.screen === 'over') {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('THE WILD CLAIMS YOU', VIEW.width / 2, 300);
    ctx.fillStyle = '#f5e8c8';
    ctx.font = '22px Georgia, serif';
    ctx.fillText(`You survived ${game.day - 1} night${game.day - 1 === 1 ? '' : 's'} · gathered ${game.stats.gathered} things · drove off ${game.stats.kills} wolves`, VIEW.width / 2, 360);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('Press R to try again', VIEW.width / 2, 440);
  } else if (game.screen === 'win') {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('YOU SURVIVED', VIEW.width / 2, 290);
    ctx.fillStyle = '#f5e8c8';
    ctx.font = '22px Georgia, serif';
    ctx.fillText(`Three nights in Emberwild, and dawn still finds you by the fire.`, VIEW.width / 2, 350);
    ctx.fillText(`Gathered ${game.stats.gathered} things · drove off ${game.stats.kills} wolves`, VIEW.width / 2, 386);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('Press R to play again — or keep wandering', VIEW.width / 2, 460);
  }
  ctx.restore();
}

/** Draw one frame. `game` is the whole state object main.js owns. */
export function render(ctx, game) {
  const p = game.player;
  const phase = dayPhase(game.time);
  const cam = game.cam;

  // --- Ground ---
  ctx.fillStyle = COLORS.grassA;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Two-tone grass patches, in world space.
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ctx.fillStyle = COLORS.grassB;
  for (let i = 0; i < 46; i += 1) {
    const gx = (i * 397) % WORLD.width;
    const gy = (i * 251) % WORLD.height;
    ellipse(ctx, gx, gy, 150, 90);
  }
  // The old stone circle at the camp.
  ctx.fillStyle = COLORS.dirt;
  ellipse(ctx, game.world.camp.x, game.world.camp.y, 130, 90);
  ctx.fillStyle = '#9a9aa2';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    circle(ctx, game.world.camp.x + Math.cos(a) * 108, game.world.camp.y + Math.sin(a) * 72, 9);
  }
  // Pond.
  ctx.fillStyle = COLORS.pondDeep;
  ellipse(ctx, game.world.pond.x, game.world.pond.y, game.world.pond.rx, game.world.pond.ry);
  ctx.fillStyle = COLORS.pond;
  ellipse(ctx, game.world.pond.x, game.world.pond.y, game.world.pond.rx - 16, game.world.pond.ry - 12);
  ctx.strokeStyle = 'rgba(245, 240, 230, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(game.world.pond.x - 40, game.world.pond.y - 20, 70, 22, -0.3, 0.4, 2.2);
  ctx.stroke();

  // Grass tufts and flowers.
  ctx.strokeStyle = '#4c7a35';
  ctx.lineWidth = 2;
  for (const t of game.world.tufts) {
    if (t.x < cam.x - 20 || t.x > cam.x + VIEW.width + 20 || t.y < cam.y - 20 || t.y > cam.y + VIEW.height + 20) continue;
    ctx.beginPath();
    ctx.moveTo(t.x - 4, t.y); ctx.lineTo(t.x - 6, t.y - 8);
    ctx.moveTo(t.x, t.y); ctx.lineTo(t.x, t.y - 10);
    ctx.moveTo(t.x + 4, t.y); ctx.lineTo(t.x + 6, t.y - 8);
    ctx.stroke();
  }
  for (const f of game.world.flowers) {
    if (f.x < cam.x - 20 || f.x > cam.x + VIEW.width + 20 || f.y < cam.y - 20 || f.y > cam.y + VIEW.height + 20) continue;
    ctx.fillStyle = f.color;
    circle(ctx, f.x, f.y, 3.5);
  }

  // --- Everything standing, sorted by y so near things overlap far ones ---
  const drawables = [];
  for (const m of game.world.mushrooms) if (!m.taken) drawables.push({ y: m.y, draw: () => {
    ctx.fillStyle = '#f5f0e6'; ctx.fillRect(m.x - 2, m.y - 6, 4, 8);
    ctx.fillStyle = '#c23b4e';
    ctx.beginPath(); ctx.arc(m.x, m.y - 6, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f5f0e6'; circle(ctx, m.x - 2, m.y - 9, 1.5); circle(ctx, m.x + 3, m.y - 8, 1.2);
  } });
  for (const b of game.world.bushes) drawables.push({ y: b.y, draw: () => {
    ctx.fillStyle = '#3f7a2e';
    circle(ctx, b.x - 10, b.y - 6, 12 * b.size);
    circle(ctx, b.x + 10, b.y - 6, 12 * b.size);
    circle(ctx, b.x, b.y - 14, 14 * b.size);
    if (b.berries) {
      ctx.fillStyle = COLORS.berry;
      circle(ctx, b.x - 8, b.y - 10, 3.5);
      circle(ctx, b.x + 6, b.y - 16, 3.5);
      circle(ctx, b.x + 10, b.y - 6, 3);
      circle(ctx, b.x - 2, b.y - 4, 3);
    }
  } });
  for (const r of game.world.rocks) {
    if (r.gone) continue;
    drawables.push({ y: r.y, draw: () => {
      ctx.fillStyle = COLORS.rockDark;
      ellipse(ctx, r.x, r.y + 4, 26 * r.size, 16 * r.size);
      ctx.fillStyle = COLORS.rock;
      ellipse(ctx, r.x, r.y, 24 * r.size, 18 * r.size);
      ctx.fillStyle = '#a9a9b0';
      ellipse(ctx, r.x - 6 * r.size, r.y - 6 * r.size, 9 * r.size, 6 * r.size);
      if (r.hits > 0) {
        ctx.strokeStyle = 'rgba(40,30,20,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.x - 8, r.y - 10); ctx.lineTo(r.x + 2, r.y + 2); ctx.lineTo(r.x + 10, r.y - 8);
        ctx.stroke();
      }
    } });
  }
  for (const t of game.world.trees) {
    if (t.gone) continue;
    drawables.push({ y: t.y, draw: () => {
      const sway = Math.sin(game.time * 1.4 + t.sway) * 2;
      if (t.kind === 'pine') drawPine(ctx, t.x, t.y, t.size, sway);
      else drawOak(ctx, t.x, t.y, t.size, sway);
      if (t.hits > 0) {
        ctx.strokeStyle = 'rgba(40,30,20,0.7)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(t.x - 6, t.y - 22); ctx.lineTo(t.x + 4, t.y - 10);
        ctx.stroke();
      }
    } });
  }
  for (const w of game.walls) {
    if (w.hp <= 0) continue;
    drawables.push({ y: w.y, draw: () => {
      ctx.fillStyle = w.flash > 0 ? '#e8c890' : COLORS.wall;
      ctx.fillRect(w.x - 22, w.y - 26, 44, 30);
      ctx.fillStyle = '#8a6534';
      ctx.fillRect(w.x - 22, w.y - 26, 44, 6);
      ctx.fillRect(w.x - 2, w.y - 26, 4, 30);
      if (w.hp < w.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(w.x - 22, w.y - 34, 44, 5);
        ctx.fillStyle = '#e8912e';
        ctx.fillRect(w.x - 21, w.y - 33, 42 * (w.hp / w.maxHp), 3);
      }
    } });
  }
  for (const f of game.fires) drawables.push({ y: f.y, draw: () => drawFire(ctx, f, game.time) });
  for (const w of game.pack.wolves) {
    if (w.health <= 0) continue;
    drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, game.time) });
  }
  drawables.push({ y: p.y, draw: () => drawPlayer(ctx, p, game.time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Floaters: "+2 Wood" rising from where it was gathered.
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  for (const fl of game.floaters) {
    ctx.globalAlpha = Math.max(0, fl.t);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y - (1 - fl.t) * 34);
  }
  ctx.globalAlpha = 1;

  // --- Weather: rain streaks, drifting cloud shade, night fireflies ---
  if (game.raining) {
    ctx.strokeStyle = 'rgba(180, 200, 230, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 90; i += 1) {
      const rx = ((i * 137 + game.time * 420) % (VIEW.width + 60)) - 30;
      const ry = ((i * 89 + game.time * 640) % (VIEW.height + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 18);
      ctx.stroke();
    }
  }
  if (phase.name === 'day' || phase.name === 'dusk') {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 520 + game.time * 6) % (VIEW.width + 300)) - 150;
      ellipse(ctx, cx, 90 + i * 46, 130, 26);
    }
  }
  if (phase.name === 'night') {
    for (let i = 0; i < 22; i += 1) {
      const fx = p.x + Math.sin(game.time * 0.7 + i * 2.4) * 160 + Math.cos(i * 7.3) * 60 - cam.x;
      const fy = p.y + Math.cos(game.time * 0.5 + i * 1.7) * 120 + Math.sin(i * 5.1) * 50 - cam.y;
      const glow = 0.4 + 0.4 * Math.sin(game.time * 3 + i);
      ctx.fillStyle = `rgba(210, 255, 140, ${Math.max(0.1, glow)})`;
      circle(ctx, fx, fy, 2.2);
    }
  }
  ctx.restore();

  // --- Day / night light: a dark veil with holes punched for lantern and fire ---
  if (phase.dark > 0.02) {
    const light = document.createElement('canvas');
    light.width = VIEW.width;
    light.height = VIEW.height;
    const lctx = light.getContext('2d');
    lctx.fillStyle = phase.name === 'dusk'
      ? `rgba(24, 16, 60, ${phase.dark})`
      : `rgba(8, 10, 40, ${phase.dark})`;
    lctx.fillRect(0, 0, VIEW.width, VIEW.height);
    lctx.globalCompositeOperation = 'destination-out';
    const punch = (x, y, r) => {
      const g = lctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(x, y, r, 0, Math.PI * 2);
      lctx.fill();
    };
    punch(p.x - cam.x, p.y - cam.y, 210);
    for (const f of game.fires) punch(f.x - cam.x, f.y - cam.y, f.light);
    ctx.drawImage(light, 0, 0);
  }
  if (phase.name === 'dusk' && phase.warm > 0) {
    ctx.fillStyle = `rgba(255, 120, 40, ${0.10 * phase.warm})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  // Hurt vignette.
  if (p.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200, 30, 20, ${p.hurtFlash * 0.35})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  drawHUD(ctx, game);
  if (game.screen !== 'play') drawOverlay(ctx, game);
}
