// All art is drawn in canvas paths — no image files, no network.
// The world is a top-down forest clearing; day and night are a lighting
// overlay plus the campfire's warm glow.
import { CANVAS_WIDTH, CANVAS_HEIGHT, CAMPFIRE_FUEL_SECONDS } from './config.js';
import { makeRng } from './random.js';

// Fixed decoration: grass speckles, flowers and stars, seeded once so the
// clearing looks the same every run.
const decoRng = makeRng(20261130);
const speckles = [];
for (let i = 0; i < 260; i += 1) {
  speckles.push({ x: decoRng() * CANVAS_WIDTH, y: 60 + decoRng() * (CANVAS_HEIGHT - 80), r: 1 + decoRng() * 2.2, shade: decoRng() });
}
const flowers = [];
for (let i = 0; i < 40; i += 1) {
  flowers.push({ x: 40 + decoRng() * (CANVAS_WIDTH - 80), y: 90 + decoRng() * (CANVAS_HEIGHT - 120), color: ['#e8e4f2', '#f2d06b', '#e58aa8'][i % 3] });
}
// Grass tufts: little clusters that fill the open middle of the clearing.
const tufts = [];
for (let i = 0; i < 60; i += 1) {
  tufts.push({ x: 30 + decoRng() * (CANVAS_WIDTH - 60), y: 70 + decoRng() * (CANVAS_HEIGHT - 100), a: decoRng() * Math.PI });
}
const stars = [];
for (let i = 0; i < 90; i += 1) {
  stars.push({ x: decoRng() * CANVAS_WIDTH, y: decoRng() * CANVAS_HEIGHT, r: 0.6 + decoRng() * 1.4, tw: decoRng() * Math.PI * 2 });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTree(ctx, x, y, wobble, time) {
  const sway = Math.sin(time * 0.9 + wobble) * 2;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 14, 20, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Trunk.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 4, y + 2, 8, 16);
  // Three layered pine triangles.
  const layers = [
    { top: -34, half: 14, color: '#2e6b34' },
    { top: -20, half: 19, color: '#357a3b' },
    { top: -6, half: 24, color: '#3f8a44' },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(x + sway * 0.4, y + layer.top);
    ctx.lineTo(x - layer.half + sway * 0.4, y + layer.top + 22);
    ctx.lineTo(x + layer.half + sway * 0.4, y + layer.top + 22);
    ctx.closePath();
    ctx.fill();
  }
  // Pine cones.
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.arc(x - 8 + sway * 0.4, y - 8, 2.4, 0, Math.PI * 2);
  ctx.arc(x + 9 + sway * 0.4, y - 2, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBush(ctx, x, y, charges, time) {
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 10, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7d3a';
  ctx.beginPath();
  ctx.arc(x - 10, y + 2, 11, 0, Math.PI * 2);
  ctx.arc(x + 10, y + 2, 11, 0, Math.PI * 2);
  ctx.arc(x, y - 7, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c5c2a';
  ctx.beginPath();
  ctx.arc(x - 6, y + 6, 7, 0, Math.PI * 2);
  ctx.arc(x + 7, y + 5, 7, 0, Math.PI * 2);
  ctx.fill();
  // Berries fade as the bush is picked bare.
  if (charges > 0) {
    ctx.fillStyle = '#d23b4e';
    const berries = [[-11, -4], [2, -10], [11, 0], [-2, 4], [7, -7]];
    for (let i = 0; i < Math.min(charges, 3) + 2; i += 1) {
      const [bx, by] = berries[i % berries.length];
      ctx.beginPath();
      ctx.arc(x + bx, y + by, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRock(ctx, x, y, charges) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 8, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const size = charges > 0 ? 1 : 0.72;
  ctx.fillStyle = '#9aa0a8';
  ctx.beginPath();
  ctx.moveTo(x - 18 * size, y + 8);
  ctx.lineTo(x - 12 * size, y - 12 * size);
  ctx.lineTo(x + 6 * size, y - 16 * size);
  ctx.lineTo(x + 18 * size, y + 2);
  ctx.lineTo(x + 10 * size, y + 10);
  ctx.lineTo(x - 8 * size, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c3c8cf';
  ctx.beginPath();
  ctx.moveTo(x - 12 * size, y - 12 * size);
  ctx.lineTo(x + 6 * size, y - 16 * size);
  ctx.lineTo(x + 2 * size, y - 2);
  ctx.lineTo(x - 8 * size, y - 2);
  ctx.closePath();
  ctx.fill();
  // Sparkle: fresh stone glints.
  if (charges > 0) {
    ctx.fillStyle = '#e8ecf2';
    ctx.beginPath();
    ctx.arc(x + 2, y - 6, 2, 0, Math.PI * 2);
    ctx.arc(x - 6, y + 2, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCampfire(ctx, fire, time) {
  const { x, y } = fire;
  // Stone ring.
  ctx.fillStyle = '#7d838c';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 14, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Logs.
  ctx.strokeStyle = '#5d3a22';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 6);
  ctx.lineTo(x + 12, y + 6);
  ctx.moveTo(x + 12, y - 6);
  ctx.lineTo(x - 12, y + 6);
  ctx.stroke();
  // Flames, flickering with time.
  const f1 = Math.sin(time * 11) * 2;
  const f2 = Math.sin(time * 17 + 1.3) * 1.6;
  const flame = (scale, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - 9 * scale, y + 4);
    ctx.quadraticCurveTo(x - 10 * scale, y - 16 * scale, x + f1 * 0.4, y - 26 * scale + f2);
    ctx.quadraticCurveTo(x + 10 * scale, y - 16 * scale, x + 9 * scale, y + 4);
    ctx.closePath();
    ctx.fill();
  };
  flame(1, '#e8641f');
  flame(0.62, '#f2a541');
  flame(0.34, '#f7dc6f');
  // Embers drifting up.
  ctx.fillStyle = 'rgba(242,165,65,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const p = ((time * 0.7 + i * 0.27) % 1);
    ctx.beginPath();
    ctx.arc(x + Math.sin(i * 7 + time * 2) * 8, y - 8 - p * 34, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fuel gauge under the fire.
  const frac = fire.fuel / CAMPFIRE_FUEL_SECONDS;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, x - 22, y + 22, 44, 6, 3);
  ctx.fill();
  ctx.fillStyle = frac > 0.3 ? '#f2a541' : '#d23b4e';
  roundRect(ctx, x - 21, y + 23, 42 * frac, 4, 2);
  ctx.fill();
}

function drawWolf(ctx, wolf, time) {
  const { x, y } = wolf;
  const bob = Math.sin(wolf.stepPhase) * 2;
  const ang = wolf.angle;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  if (wolf.flash > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 40);
  // Tail.
  ctx.strokeStyle = '#6d737d';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-26, -4 + bob, -30, -8 + bob);
  ctx.stroke();
  // Body. Moonlight-grey so the wolf reads against the dark ground.
  ctx.fillStyle = '#8a919c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#aab0ba';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#7d838d';
  ctx.beginPath();
  ctx.ellipse(18, 0, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears.
  ctx.fillStyle = '#6d737d';
  ctx.beginPath();
  ctx.moveTo(12, -6);
  ctx.lineTo(16, -14);
  ctx.lineTo(20, -5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.lineTo(22, -14);
  ctx.lineTo(26, -5);
  ctx.closePath();
  ctx.fill();
  // Snout.
  ctx.fillStyle = '#5d636d';
  ctx.beginPath();
  ctx.ellipse(28, 0, 6, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#6d737d';
  ctx.lineWidth = 4;
  const legSwing = Math.sin(wolf.stepPhase) * 4;
  ctx.beginPath();
  ctx.moveTo(-10, 6);
  ctx.lineTo(-10 + legSwing, 13);
  ctx.moveTo(10, 6);
  ctx.lineTo(10 - legSwing, 13);
  ctx.moveTo(-10, -6);
  ctx.lineTo(-10 - legSwing, -13);
  ctx.moveTo(10, -6);
  ctx.lineTo(10 + legSwing, -13);
  ctx.stroke();
  // Eyes glow red — the warning you see first at night.
  const eyeGlow = ctx.createRadialGradient(20, 0, 1, 20, 0, 12);
  eyeGlow.addColorStop(0, 'rgba(255,60,40,0.85)');
  eyeGlow.addColorStop(1, 'rgba(255,60,40,0)');
  ctx.fillStyle = eyeGlow;
  ctx.beginPath();
  ctx.arc(20, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff2d1a';
  ctx.beginPath();
  ctx.arc(20, -3.5, 3, 0, Math.PI * 2);
  ctx.arc(20, 3.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd9d0';
  ctx.beginPath();
  ctx.arc(21, -3.5, 1.2, 0, Math.PI * 2);
  ctx.arc(21, 3.5, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Health pips above a hurt wolf.
  if (wolf.hp < 2) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, x - 14, y - 30, 28, 5, 2);
    ctx.fill();
    ctx.fillStyle = '#d23b4e';
    roundRect(ctx, x - 13, y - 29, 26 * (wolf.hp / 2), 3, 1);
    ctx.fill();
  }
}

function drawPlayer(ctx, player, time) {
  const { x, y } = player;
  const walking = player.moving ? Math.sin(time * 14) * 3 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 15, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Flicker while invincible after a bite.
  if (player.invincible > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Legs.
  ctx.strokeStyle = '#3d2b1f';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 6);
  ctx.lineTo(x - 4 + walking, y + 15);
  ctx.moveTo(x + 4, y + 6);
  ctx.lineTo(x + 4 - walking, y + 15);
  ctx.stroke();
  // Cloak (the survivor's green hooded cloak).
  ctx.fillStyle = '#3e6b4f';
  ctx.beginPath();
  ctx.moveTo(x, y - 20);
  ctx.quadraticCurveTo(x - 14, y - 12, x - 12, y + 8);
  ctx.lineTo(x + 12, y + 8);
  ctx.quadraticCurveTo(x + 14, y - 12, x, y - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f5440';
  ctx.beginPath();
  ctx.moveTo(x, y - 20);
  ctx.quadraticCurveTo(x - 14, y - 12, x - 12, y + 8);
  ctx.lineTo(x - 4, y + 8);
  ctx.quadraticCurveTo(x - 6, y - 10, x, y - 18);
  ctx.closePath();
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#35604a';
  ctx.beginPath();
  ctx.arc(x, y - 16, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(x + Math.cos(player.angle) * 3, y - 15 + Math.sin(player.angle) * 3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Backpack.
  ctx.fillStyle = '#7a5230';
  const bx = x - Math.cos(player.angle) * 11;
  const by = y - Math.sin(player.angle) * 11;
  roundRect(ctx, bx - 6, by - 7, 12, 14, 3);
  ctx.fill();
  ctx.fillStyle = '#5d3a22';
  ctx.fillRect(bx - 6, by - 2, 12, 3);
  // Axe in hand, raised while swinging.
  const swing = player.swingTimer > 0 ? (0.38 - player.swingTimer) / 0.38 : 0;
  const axeAngle = player.angle + (player.swingTimer > 0 ? -1.1 + swing * 2.2 : -0.5);
  const ax = x + Math.cos(axeAngle) * 18;
  const ay = y + Math.sin(axeAngle) * 18;
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(player.angle) * 10, y + Math.sin(player.angle) * 10);
  ctx.lineTo(ax, ay);
  ctx.stroke();
  ctx.fillStyle = '#b9c1cc';
  ctx.beginPath();
  ctx.arc(ax, ay, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a939e';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ax + Math.cos(axeAngle + 0.9) * 9, ay + Math.sin(axeAngle + 0.9) * 9);
  ctx.lineTo(ax + Math.cos(axeAngle - 0.9) * 9, ay + Math.sin(axeAngle - 0.9) * 9);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // Swing arc flash.
  if (player.swingTimer > 0.2) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 46, player.angle - 1.1, player.angle + 1.1);
    ctx.stroke();
  }
}

function drawMeat(ctx, meat, time) {
  const bob = Math.sin(time * 3 + meat.x) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(meat.x, meat.y + 6, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c65b4e';
  ctx.beginPath();
  ctx.ellipse(meat.x, meat.y + bob, 10, 7, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8ecf2';
  ctx.beginPath();
  ctx.arc(meat.x + 9, meat.y - 3 + bob, 3, 0, Math.PI * 2);
  ctx.arc(meat.x + 11, meat.y + 2 + bob, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWorld(ctx, game) {
  const time = game.time;
  const daylight = game.daylight;
  // Ground: meadow green, warmer at dusk.
  const ground = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  ground.addColorStop(0, '#6fae4e');
  ground.addColorStop(1, '#5d9c42');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Grass speckles.
  for (const s of speckles) {
    ctx.fillStyle = s.shade > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wildflowers.
  for (const f of flowers) {
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass tufts.
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1.6;
  for (const t of tufts) {
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x + Math.cos(t.a) * 5, t.y - 7);
    ctx.moveTo(t.x + 3, t.y);
    ctx.lineTo(t.x + 3 + Math.cos(t.a + 0.6) * 5, t.y - 6);
    ctx.moveTo(t.x - 3, t.y);
    ctx.lineTo(t.x - 3 + Math.cos(t.a - 0.6) * 5, t.y - 6);
    ctx.stroke();
  }
  // The pond, top-left.
  const pond = game.world.pond;
  ctx.fillStyle = '#5b9bc4';
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6fb0d6';
  ctx.beginPath();
  ctx.ellipse(pond.x - 8, pond.y - 6, pond.rx - 16, pond.ry - 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pond.x - 10 + Math.sin(time * 0.8) * 6, pond.y, 30, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Nodes, sorted so lower ones draw over higher ones.
  const drawables = [];
  for (const node of game.world.nodes) drawables.push({ y: node.y, draw: () => {
    if (node.kind === 'tree') drawTree(ctx, node.x, node.y, node.wobble, time);
    else if (node.kind === 'bush') drawBush(ctx, node.x, node.y, node.charges, time);
    else drawRock(ctx, node.x, node.y, node.charges);
    if (node.charges <= 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.font = '11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(node.kind === 'tree' ? 'stump' : node.kind === 'bush' ? 'picked bare' : 'spent', node.x, node.y + 30);
    }
  } });
  for (const meat of game.world.meats) drawables.push({ y: meat.y, draw: () => drawMeat(ctx, meat, time) });
  if (game.world.campfire) {
    drawables.push({ y: game.world.campfire.y, draw: () => drawCampfire(ctx, game.world.campfire, time) });
  }
  for (const wolf of game.world.wolves) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, time) });
  drawables.push({ y: game.player.y, draw: () => drawPlayer(ctx, game.player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Gather progress ring over the node being worked.
  if (game.gather) {
    const { node, progress } = game.gather;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(node.x, node.y - 34, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(node.x, node.y - 34, 14, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();
  }

  // Stars at night.
  if (daylight < 0.7) {
    const alpha = Math.min(1, (0.7 - daylight) * 2.4);
    for (const s of stars) {
      ctx.fillStyle = `rgba(255,255,255,${(0.35 + 0.3 * Math.sin(time * 2 + s.tw)) * alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Night darkness, then the campfire's warm light punched back in.
  const darkness = Math.max(0, (1 - daylight) * 0.62);
  if (darkness > 0.01) {
    ctx.fillStyle = `rgba(8,12,38,${darkness.toFixed(3)})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    const radius = game.world.lightRadius();
    if (radius > 0 && game.world.campfire) {
      const fire = game.world.campfire;
      const glow = ctx.createRadialGradient(fire.x, fire.y, 10, fire.x, fire.y, radius * 1.5);
      glow.addColorStop(0, 'rgba(255,190,90,0.55)');
      glow.addColorStop(0.5, 'rgba(255,150,60,0.22)');
      glow.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fire.x, fire.y, radius * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      // Light circle edge, so the safe zone reads at a glance.
      ctx.strokeStyle = 'rgba(255,200,110,0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(fire.x, fire.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Wolf eyes shine through the dark: the threat you see first at night.
  // (The wolves themselves are under the darkness overlay; their eyes are
  // drawn back over it, so the danger always reads.)
  if (darkness > 0.01) {
    for (const wolf of game.world.wolves) {
      const a = wolf.angle;
      for (const s of [-1, 1]) {
        const ex = wolf.x + Math.cos(a) * 20 - Math.sin(a) * 3.5 * s;
        const ey = wolf.y + Math.sin(a) * 20 + Math.cos(a) * 3.5 * s;
        const glow = ctx.createRadialGradient(ex, ey, 1, ex, ey, 11);
        glow.addColorStop(0, 'rgba(255,60,40,0.9)');
        glow.addColorStop(1, 'rgba(255,60,40,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ex, ey, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff2d1a';
        ctx.beginPath();
        ctx.arc(ex, ey, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd9d0';
        ctx.beginPath();
        ctx.arc(ex + 1, ey, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Moonlight pass: redraw the wolves over the darkness so the threat
  // stays readable at night (they are the thing the player must watch).
  if (darkness > 0.01) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    for (const wolf of game.world.wolves) drawWolf(ctx, wolf, time);
    ctx.restore();
  }

  // Vignette.
  const vig = ctx.createRadialGradient(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_HEIGHT * 0.45, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_HEIGHT * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, Math.max(4, (w - 4) * frac), h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = `bold 12px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
}

export function drawHUD(ctx, game) {
  const pad = 14;
  // Top-left panel: day + cycle, health, hunger.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, pad, pad, 268, 92, 10);
  ctx.fill();
  const phaseName = game.isNight ? 'Night' : game.timeInCycle < 12 ? 'Dawn' : game.timeInCycle > 48 ? 'Dusk' : 'Day';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`Day ${game.day} — ${phaseName}`, pad + 12, pad + 22);
  // Day/night cycle bar with a sun/moon marker.
  const barX = pad + 12;
  const barY = pad + 32;
  const barW = 244;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX, barY, barW, 8, 4);
  ctx.fill();
  const cycleFrac = game.timeInCycle / 100;
  ctx.fillStyle = game.isNight ? '#8fa3d9' : '#f2c14e';
  roundRect(ctx, barX, barY, barW * cycleFrac, 8, 4);
  ctx.fill();
  const mx = barX + barW * cycleFrac;
  ctx.fillStyle = game.isNight ? '#e8ecf2' : '#f7dc6f';
  ctx.beginPath();
  ctx.arc(mx, barY + 4, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = game.isNight ? '#8fa3d9' : '#b8860b';
  ctx.beginPath();
  ctx.arc(mx - 2, barY + 3, 5, 0, Math.PI * 2);
  ctx.fill();
  bar(ctx, pad + 12, pad + 48, 244, 18, game.player.hp / 100, game.player.hp > 30 ? '#d23b4e' : '#ff5a3c', `♥ ${Math.ceil(game.player.hp)}`);
  bar(ctx, pad + 12, pad + 70, 244, 18, game.player.hunger / 100, '#e8912d', `🍖 ${Math.ceil(game.player.hunger)}`);

  // Top-right: score + wolves.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, CANVAS_WIDTH - pad - 190, pad, 190, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${game.score}`, CANVAS_WIDTH - pad - 12, pad + 22);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = game.world.wolves.length > 0 ? '#ff8a7a' : 'rgba(255,255,255,0.8)';
  ctx.fillText(game.world.wolves.length > 0 ? `🐺 ${game.world.wolves.length} ${game.world.wolves.length === 1 ? 'wolf' : 'wolves'} near` : 'No wolves near', CANVAS_WIDTH - pad - 12, pad + 44);

  // Bottom: the small backpack.
  const inv = game.inv;
  const total = game.invTotal();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, pad, CANVAS_HEIGHT - pad - 52, 330, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🎒 Backpack ${total}/${24}`, pad + 12, CANVAS_HEIGHT - pad - 32);
  ctx.fillStyle = '#fff';
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillText(`🪵 ${inv.wood}   🪨 ${inv.stone}   🫐 ${inv.berries}   🍖 ${inv.meat}`, pad + 12, CANVAS_HEIGHT - pad - 12);

  // Context prompt, bottom-right.
  const prompt = game.contextPrompt();
  if (prompt) {
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(prompt).width + 24;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, CANVAS_WIDTH - pad - w, CANVAS_HEIGHT - pad - 34, w, 34, 9);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'right';
    ctx.fillText(prompt, CANVAS_WIDTH - pad - 12, CANVAS_HEIGHT - pad - 12);
  }

  // Toasts, centre-top.
  ctx.textAlign = 'center';
  game.toasts.forEach((toast, i) => {
    const alpha = toast.t > 2.4 ? Math.max(0, 1 - (toast.t - 2.4) / 0.6) : 1;
    ctx.fillStyle = `rgba(0,0,0,${0.55 * alpha})`;
    const w = ctx.measureText(toast.text).width + 28;
    roundRect(ctx, CANVAS_WIDTH / 2 - w / 2, 112 + i * 34, w, 28, 8);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText(toast.text, CANVAS_WIDTH / 2, 112 + i * 34 + 19);
  });

  // Night warning banner.
  if (game.banner) {
    ctx.fillStyle = 'rgba(20,8,30,0.72)';
    roundRect(ctx, CANVAS_WIDTH / 2 - 260, 168, 520, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ffb3a7';
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.banner, CANVAS_WIDTH / 2, 168 + 26);
  }

  if (game.muted) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('🔇 muted (M)', CANVAS_WIDTH - pad, pad + 74);
  }
}

function overlay(ctx, title, lines, accent, bg) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, CANVAS_WIDTH / 2, 168);
  ctx.fillStyle = '#fff';
  ctx.font = '17px "Trebuchet MS", sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, CANVAS_WIDTH / 2, 216 + i * 28);
  });
}

export function drawTitle(ctx, game) {
  drawWorld(ctx, game);
  ctx.fillStyle = 'rgba(10,16,10,0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERFALL', CANVAS_WIDTH / 2, 150);
  ctx.fillStyle = '#fff';
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillText('Survive the Long Night', CANVAS_WIDTH / 2, 188);
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText('Gather by day. Build a campfire. Keep the wolves at bay.', CANVAS_WIDTH / 2, 228);
  ctx.fillText('Survive 3 nights — dawn of Day 4 is yours.', CANVAS_WIDTH / 2, 254);
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('WASD / arrows — move      E — gather / pick up      B — build campfire', CANVAS_WIDTH / 2, 312);
  ctx.fillText('Q — eat      Space / click — swing axe      P — pause      M — mute', CANVAS_WIDTH / 2, 338);
  if (game.best > 0) {
    ctx.fillStyle = '#fff';
    ctx.fillText(`Best score: ${game.best}`, CANVAS_WIDTH / 2, 380);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  const blink = Math.floor(game.time * 1.6) % 2 === 0;
  if (blink) ctx.fillText('Press Enter to begin', CANVAS_WIDTH / 2, 436);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,14,10,0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused', CANVAS_WIDTH / 2, 250);
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText('P — resume      R — restart      M — mute', CANVAS_WIDTH / 2, 292);
}

export function drawEnd(ctx, game) {
  const won = game.phase === 'won';
  drawWorld(ctx, game);
  overlay(
    ctx,
    won ? '☀️ You Survived!' : '🌙 The Night Took You',
    won
      ? [
          `Dawn of Day 4 — three nights behind you.`,
          `Score ${game.score}   ·   Wolves defeated ${game.stats.wolvesDefeated}   ·   Gathered ${game.stats.gathered}   ·   Campfires built ${game.stats.built}`,
          game.score >= game.best && game.score > 0 ? 'A new best score!' : `Best score: ${game.best}`,
          'Press R to play again',
        ]
      : [
          `You fell on Day ${game.day}, ${game.isNight ? 'at night' : 'in the day'}.`,
          `Score ${game.score}   ·   Wolves defeated ${game.stats.wolvesDefeated}   ·   Gathered ${game.stats.gathered}`,
          `Best score: ${game.best}`,
          'Press R to try again',
        ],
    won ? '#f2c14e' : '#ff8a7a',
    // Dawn breaks for a win: a lighter, warm veil so the clearing shows
    // through. A loss stays dark.
    won ? 'rgba(32,34,14,0.5)' : 'rgba(10,14,10,0.72)',
  );
}
