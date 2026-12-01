// Emberfall — the game itself: day/night survival in a forest clearing.
// Gather by day, build a campfire, keep the wolves at bay, survive 3 nights.
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PLAYER_SPEED,
  PLAYER_RADIUS,
  DAY_SECONDS,
  NIGHT_SECONDS,
  CYCLE_SECONDS,
  WIN_DAY,
  START_HEALTH,
  START_HUNGER,
  HUNGER_DRAIN_PER_SECOND,
  STARVE_DPS,
  BERRY_FOOD,
  MEAT_FOOD,
  BACKPACK_CAP,
  GATHER_SECONDS,
  GATHER_YIELD,
  GATHER_RADIUS,
  CAMPFIRE_COST,
  CAMPFIRE_FUEL_SECONDS,
  REFUEL_SECONDS_PER_WOOD,
  WOLF_BITE_DAMAGE,
  WOLF_BITE_RANGE,
  AXE_RANGE,
  AXE_ARC,
  AXE_COOLDOWN_SECONDS,
} from './config.js';
import { World } from './world.js';
import { drawWorld, drawHUD, drawTitle, drawPaused, drawEnd } from './art.js';

const BEST_KEY = 'emberfall-best';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class Game {
  constructor(canvas, input, sound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sound = sound;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem(BEST_KEY)) || 0;
    } catch {
      this.best = 0;
    }
    this.muted = false;
    this.reset(Math.floor(Math.random() * 1e9));
    this.phase = 'title';
    this.raf = 0;
    this.lastTs = 0;
  }

  reset(seed) {
    this.world = new World(seed);
    this.player = {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT / 2 + 40,
      angle: -Math.PI / 2,
      hp: START_HEALTH,
      hunger: START_HUNGER,
      invincible: 0,
      moving: false,
      swingTimer: 0,
      swingCooldown: 0,
    };
    this.inv = { wood: 0, stone: 0, berries: 0, meat: 0 };
    this.elapsed = 0;
    this.day = 1;
    this.timeInCycle = 0;
    this.isNight = false;
    this.daylight = 0.7;
    this.gather = null;
    this.toasts = [];
    this.banner = null;
    this.bannerTimer = 0;
    this.nightSpawned = false;
    this.stats = { gathered: 0, built: 0, wolvesDefeated: 0, eaten: 0 };
    this.score = 0;
    this.time = 0;
    this.chopTimer = 0;
  }

  invTotal() {
    return this.inv.wood + this.inv.stone + this.inv.berries + this.inv.meat;
  }

  toast(text) {
    this.toasts.push({ text, t: 0 });
    if (this.toasts.length > 3) this.toasts.shift();
  }

  setBanner(text, seconds) {
    this.banner = text;
    this.bannerTimer = seconds;
  }

  start() {
    this.sound.unlock();
    this.sound.startMusic();
    const loop = (ts) => {
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000 || 0.016);
      this.lastTs = ts;
      this.update(dt);
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.sound.stopMusic();
  }

  nearestNode() {
    let bestNode = null;
    let bestDist = Infinity;
    for (const node of this.world.nodes) {
      if (node.charges <= 0) continue;
      const d = Math.hypot(node.x - this.player.x, node.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        bestNode = node;
      }
    }
    return bestDist <= GATHER_RADIUS ? { node: bestNode, dist: bestDist } : null;
  }

  nearCampfire() {
    const fire = this.world.campfire;
    if (!fire) return false;
    return Math.hypot(fire.x - this.player.x, fire.y - this.player.y) <= GATHER_RADIUS + 8;
  }

  canBuildCampfire() {
    if (this.world.campfireLit()) return { ok: false, reason: 'Campfire already burning' };
    return {
      ok: this.inv.wood >= CAMPFIRE_COST.wood && this.inv.stone >= CAMPFIRE_COST.stone,
      reason: `Need ${CAMPFIRE_COST.wood} wood and ${CAMPFIRE_COST.stone} stone`,
    };
  }

  contextPrompt() {
    if (this.phase !== 'playing') return '';
    const near = this.nearestNode();
    if (near) {
      if (this.invTotal() >= BACKPACK_CAP) return '🎒 Backpack full! Eat (Q) or build (B)';
      return `Hold E — ${this.world.nodeDef(near.node.kind).verb}`;
    }
    if (this.nearCampfire() && this.world.campfireLit() && this.inv.wood > 0 && this.world.campfire.fuel < CAMPFIRE_FUEL_SECONDS) {
      return 'Hold E — Feed the fire (+30s)';
    }
    const build = this.canBuildCampfire();
    if (build.ok) return `B — Build campfire (${CAMPFIRE_COST.wood}🪵 ${CAMPFIRE_COST.stone}🪨)`;
    if (this.inv.berries > 0 && this.player.hunger < 55) return 'Q — Eat a berry';
    return '';
  }

  playerInPond(x, y) {
    const pond = this.world.pond;
    const dx = (x - pond.x) / (pond.rx + 6);
    const dy = (y - pond.y) / (pond.ry + 6);
    return dx * dx + dy * dy < 1;
  }

  update(dt) {
    // Time always advances: the title screen, the world and the end screens
    // all animate, and staged screenshot scenes step through it too.
    this.time += dt;
    // Toasts and banners always age.
    for (const toast of this.toasts) toast.t += dt;
    this.toasts = this.toasts.filter((t) => t.t < 3);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner = null;
    }

    if (this.input.consumeMute()) {
      this.muted = this.sound.toggleMute();
    }

    if (this.phase === 'title') {
      this.world.update(dt);
      if (this.input.consumeAny()) {
        this.sound.unlock();
        this.sound.click();
        this.reset(Math.floor(Math.random() * 1e9));
        this.phase = 'playing';
        this.toast('Day 1 — gather wood, stone and berries before dark');
        this.input.clearAll();
      }
      return;
    }

    if (this.phase === 'paused') {
      if (this.input.consumePause()) {
        this.phase = 'playing';
        this.input.clearAll();
      } else if (this.input.consumeRestart()) {
        this.reset(Math.floor(Math.random() * 1e9));
        this.phase = 'playing';
        this.input.clearAll();
      }
      return;
    }

    if (this.phase === 'won' || this.phase === 'lost') {
      if (this.input.consumeRestart()) {
        this.reset(Math.floor(Math.random() * 1e9));
        this.phase = 'playing';
        this.input.clearAll();
      }
      return;
    }

    // --- playing ---
    if (this.input.consumePause()) {
      this.phase = 'paused';
      this.input.clearAll();
      return;
    }

    this.elapsed += dt;
    this.timeInCycle = this.elapsed % CYCLE_SECONDS;
    const wasNight = this.isNight;
    this.isNight = this.timeInCycle >= DAY_SECONDS;
    const newDay = Math.floor(this.elapsed / CYCLE_SECONDS) + 1;

    // Daylight: dawn 0.6 → noon 1.0 → dusk 0.6, night dips to 0.08.
    if (!this.isNight) {
      this.daylight = 0.6 + 0.4 * Math.sin((Math.PI * this.timeInCycle) / DAY_SECONDS);
    } else {
      const nt = this.timeInCycle - DAY_SECONDS;
      this.daylight = 0.25 - 0.17 * Math.sin((Math.PI * nt) / NIGHT_SECONDS);
    }
    this.sound.nightMode = this.isNight;

    // Dawn: a new day, fresh nodes, the wolves retreat.
    if (newDay !== this.day) {
      this.day = newDay;
      this.nightSpawned = false;
      this.world.wolves = [];
      this.world.dawnRespawn();
      if (this.day >= WIN_DAY) {
        this.win();
        return;
      }
      this.toast(`☀️ Dawn of Day ${this.day} — the wolves retreat`);
      this.setBanner(`Day ${this.day} — gather and prepare`, 2.5);
      this.sound.dawn();
    }

    // Nightfall: the wolves come out.
    if (this.isNight && !wasNight && !this.nightSpawned) {
      this.nightSpawned = true;
      const count = this.world.spawnWolves(this.day).length;
      this.setBanner(`🌙 Night falls — ${count} ${count === 1 ? 'wolf' : 'wolves'} approach!`, 3.5);
      this.sound.nightfall();
      this.sound.growl();
    }

    // Hunger drains; starving drains health.
    this.player.hunger = Math.max(0, this.player.hunger - HUNGER_DRAIN_PER_SECOND * dt);
    if (this.player.hunger <= 0) {
      this.player.hp -= STARVE_DPS * dt;
      if (this.player.hp <= 0) {
        this.lose('starved');
        return;
      }
    }
    if (this.player.invincible > 0) this.player.invincible -= dt;
    if (this.player.swingCooldown > 0) this.player.swingCooldown -= dt;
    if (this.player.swingTimer > 0) this.player.swingTimer -= dt;

    // Movement.
    const move = this.input.moveVector();
    this.player.moving = move !== null;
    if (move) {
      this.player.angle = Math.atan2(move.y, move.x);
      const nx = clamp(this.player.x + move.x * PLAYER_SPEED * dt, 24, CANVAS_WIDTH - 24);
      const ny = clamp(this.player.y + move.y * PLAYER_SPEED * dt, 56, CANVAS_HEIGHT - 24);
      if (!this.playerInPond(nx, this.player.y)) this.player.x = nx;
      if (!this.playerInPond(this.player.x, ny)) this.player.y = ny;
      // Moving cancels a gather in progress.
      this.gather = null;
    }

    // Pick up meat by walking over it.
    for (const meat of this.world.meats) {
      if (Math.hypot(meat.x - this.player.x, meat.y - this.player.y) < 30) {
        if (this.invTotal() < BACKPACK_CAP) {
          this.inv.meat += 1;
          this.world.meats = this.world.meats.filter((m) => m !== meat);
          this.toast('Picked up 🍖 meat');
          this.sound.pickup();
        }
        break;
      }
    }

    // Hold E: gather a node, or feed the campfire.
    const holdingE = this.input.keys.has('KeyE');
    const near = this.nearestNode();
    if (holdingE && near && this.invTotal() < BACKPACK_CAP) {
      if (!this.gather || this.gather.node !== near.node) {
        this.gather = { node: near.node, progress: 0 };
      }
      this.gather.progress += dt / GATHER_SECONDS;
      this.chopTimer -= dt;
      if (this.chopTimer <= 0) {
        this.sound.chop();
        this.chopTimer = 0.32;
      }
      if (this.gather.progress >= 1) {
        const def = this.world.nodeDef(near.node.kind);
        const room = BACKPACK_CAP - this.invTotal();
        const gained = Math.min(GATHER_YIELD, room);
        this.inv[def.gives] += gained;
        near.node.charges -= 1;
        this.stats.gathered += gained;
        this.toast(`+${gained} ${def.gives === 'wood' ? '🪵 wood' : def.gives === 'stone' ? '🪨 stone' : '🫐 berries'}`);
        this.sound.pickup();
        this.gather = null;
      }
    } else if (holdingE && this.nearCampfire() && this.world.campfireLit() && this.inv.wood > 0 && this.world.campfire.fuel < CAMPFIRE_FUEL_SECONDS) {
      this.gather = null;
      this.inv.wood -= 1;
      this.world.campfire.fuel = Math.min(CAMPFIRE_FUEL_SECONDS, this.world.campfire.fuel + REFUEL_SECONDS_PER_WOOD);
      this.toast('Fed the fire — it burns brighter');
      this.sound.build();
    } else {
      this.gather = null;
    }

    // Build a campfire (B).
    if (this.input.consumeBuild()) {
      const build = this.canBuildCampfire();
      if (build.ok) {
        this.inv.wood -= CAMPFIRE_COST.wood;
        this.inv.stone -= CAMPFIRE_COST.stone;
        let fx = this.player.x + Math.cos(this.player.angle) * 40;
        let fy = this.player.y + Math.sin(this.player.angle) * 40;
        fx = clamp(fx, 40, CANVAS_WIDTH - 40);
        fy = clamp(fy, 76, CANVAS_HEIGHT - 40);
        if (this.playerInPond(fx, fy)) fx = this.world.pond.x + this.world.pond.rx + 40;
        this.world.buildCampfire(fx, fy);
        this.stats.built += 1;
        this.toast('🔥 Campfire built — its light keeps wolves away');
        this.sound.build();
      } else {
        this.toast(build.reason);
        this.sound.denied();
      }
    }

    // Eat (Q): berries first, then meat.
    if (this.input.consumeEat()) {
      if (this.inv.berries > 0) {
        this.inv.berries -= 1;
        this.player.hunger = Math.min(100, this.player.hunger + BERRY_FOOD);
        this.stats.eaten += 1;
        this.toast(`Ate a berry (+${BERRY_FOOD} hunger)`);
        this.sound.eat();
      } else if (this.inv.meat > 0) {
        this.inv.meat -= 1;
        this.player.hunger = Math.min(100, this.player.hunger + MEAT_FOOD);
        this.stats.eaten += 1;
        this.toast(`Ate meat (+${MEAT_FOOD} hunger)`);
        this.sound.eat();
      } else {
        this.toast('Nothing to eat — gather berries');
        this.sound.denied();
      }
    }

    // Swing the axe (Space / click).
    if ((this.input.consumeSwing() || this.input.consumeClick()) && this.player.swingCooldown <= 0) {
      this.player.swingTimer = AXE_COOLDOWN_SECONDS;
      this.player.swingCooldown = AXE_COOLDOWN_SECONDS;
      this.sound.swing();
      for (const wolf of this.world.wolves) {
        const d = Math.hypot(wolf.x - this.player.x, wolf.y - this.player.y);
        if (d > AXE_RANGE + 16) continue;
        const toWolf = Math.atan2(wolf.y - this.player.y, wolf.x - this.player.x);
        if (Math.abs(angleDiff(toWolf, this.player.angle)) > AXE_ARC) continue;
        wolf.hp -= 1;
        wolf.flash = 0.25;
        wolf.fleeTimer = 1.5;
        this.sound.wolfHit();
        if (wolf.hp <= 0) {
          this.world.dropMeat(wolf.x, wolf.y);
          this.stats.wolvesDefeated += 1;
          this.toast('Wolf driven off — it dropped 🍖 meat');
        }
      }
    }

    // Wolves hunt.
    const lightR = this.world.lightRadius();
    const fire = this.world.campfire;
    const playerInLight = fire && this.world.campfireLit()
      && Math.hypot(this.player.x - fire.x, this.player.y - fire.y) < lightR;
    for (const wolf of this.world.wolves) {
      const dx = this.player.x - wolf.x;
      const dy = this.player.y - wolf.y;
      const dist = Math.hypot(dx, dy) || 1;
      wolf.angle = Math.atan2(dy, dx);
      if (wolf.fleeTimer > 0) {
        wolf.x -= (dx / dist) * wolf.speed * 1.3 * dt;
        wolf.y -= (dy / dist) * wolf.speed * 1.3 * dt;
      } else if (playerInLight && fire) {
        // The wolf will not enter the firelight: it circles the edge.
        const fdx = wolf.x - fire.x;
        const fdy = wolf.y - fire.y;
        const fd = Math.hypot(fdx, fdy) || 1;
        const target = lightR + 10;
        const radial = (target - fd) * 0.9;
        const tang = 0.7;
        wolf.x += ((fdx / fd) * radial + (-fdy / fd) * tang) * wolf.speed * dt;
        wolf.y += ((fdy / fd) * radial + (fdx / fd) * tang) * wolf.speed * dt;
      } else {
        wolf.x += (dx / dist) * wolf.speed * dt;
        wolf.y += (dy / dist) * wolf.speed * dt;
      }
      wolf.x = clamp(wolf.x, 16, CANVAS_WIDTH - 16);
      wolf.y = clamp(wolf.y, 48, CANVAS_HEIGHT - 16);
      // Bite. The firelight is a safe zone: a wolf will not bite a player
      // standing inside it (it circles the edge instead).
      const biteDist = Math.hypot(this.player.x - wolf.x, this.player.y - wolf.y);
      if (biteDist < WOLF_BITE_RANGE && wolf.biteCooldown <= 0 && this.player.invincible <= 0 && !playerInLight) {
        this.player.hp -= WOLF_BITE_DAMAGE;
        this.player.invincible = 1.0;
        wolf.biteCooldown = 1.2;
        // Knockback.
        this.player.x = clamp(this.player.x + (dx / dist) * 26, 24, CANVAS_WIDTH - 24);
        this.player.y = clamp(this.player.y + (dy / dist) * 26, 56, CANVAS_HEIGHT - 24);
        this.toast(`🐺 Bitten! -${WOLF_BITE_DAMAGE} health`);
        this.sound.bite();
        if (this.player.hp <= 0) {
          this.lose('wolves');
          return;
        }
      }
    }

    this.world.update(dt);
    this.score = Math.floor(this.elapsed) + this.stats.gathered * 10 + this.stats.wolvesDefeated * 150 + this.stats.built * 100;
    this.input.clearAll();
  }

  win() {
    this.phase = 'won';
    this.score += 1000;
    this.saveBest();
    this.sound.victory();
  }

  lose(reason) {
    this.phase = 'lost';
    this.player.hp = Math.max(0, this.player.hp);
    this.saveBest();
    this.sound.defeat();
    this.loseReason = reason;
  }

  saveBest() {
    if (this.score > this.best) {
      this.best = this.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(this.best));
      } catch {
        // storage unavailable; best score just lives for this session
      }
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (this.phase === 'title') {
      drawTitle(ctx, this);
      return;
    }
    drawWorld(ctx, this);
    drawHUD(ctx, this);
    if (this.phase === 'paused') drawPaused(ctx);
    else if (this.phase === 'won' || this.phase === 'lost') drawEnd(ctx, this);
  }
}
