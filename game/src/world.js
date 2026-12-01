// The world: a forest clearing with gatherable nodes, a pond, and the
// campfire the player builds. Wolves spawn at night and hunt the player.
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  NODE_START,
  NODE_CAP,
  DAWN_RESPAWN,
  CAMPFIRE_FUEL_SECONDS,
  CAMPFIRE_LIGHT_RADIUS,
  WOLF_HP,
  WOLF_SPEED,
  wolvesForNight,
} from './config.js';
import { makeRng, range } from './random.js';

const NODE_DEFS = {
  tree: { label: 'Pine tree', gives: 'wood', verb: 'Chop wood', color: '#2e6b34' },
  bush: { label: 'Berry bush', gives: 'berries', verb: 'Pick berries', color: '#3f7d3a' },
  rock: { label: 'Stone', gives: 'stone', verb: 'Mine stone', color: '#8a8d94' },
};

export class World {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.nodes = [];
    this.campfire = null; // {x, y, fuel} or null
    this.wolves = [];
    this.meats = []; // dropped meat pickups {x, y}
    this.pond = { x: 92, y: 330, rx: 86, ry: 46 };
    this.spawnNodes(NODE_START.tree, NODE_START.bush, NODE_START.rock);
  }

  freeSpot(margin) {
    // A spot clear of the pond, the centre spawn, and other nodes.
    for (let tries = 0; tries < 60; tries += 1) {
      const x = range(this.rng, 60, CANVAS_WIDTH - 60);
      const y = range(this.rng, 90, CANVAS_HEIGHT - 60);
      if (Math.hypot(x - CANVAS_WIDTH / 2, y - CANVAS_HEIGHT / 2) < 90) continue;
      const dx = (x - this.pond.x) / (this.pond.rx + margin);
      const dy = (y - this.pond.y) / (this.pond.ry + margin);
      if (dx * dx + dy * dy < 1) continue;
      if (this.nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 64)) continue;
      return { x, y };
    }
    return { x: range(this.rng, 80, CANVAS_WIDTH - 80), y: range(this.rng, 120, CANVAS_HEIGHT - 80) };
  }

  addNode(kind) {
    const spot = this.freeSpot(30);
    this.nodes.push({ kind, x: spot.x, y: spot.y, charges: 3, wobble: this.rng() * Math.PI * 2 });
    return this.nodes[this.nodes.length - 1];
  }

  spawnNodes(trees, bushes, rocks) {
    for (let i = 0; i < trees; i += 1) this.addNode('tree');
    for (let i = 0; i < bushes; i += 1) this.addNode('bush');
    for (let i = 0; i < rocks; i += 1) this.addNode('rock');
  }

  // Each dawn a few fresh nodes grow back, up to the cap.
  dawnRespawn() {
    const counts = { tree: 0, bush: 0, rock: 0 };
    for (const node of this.nodes) counts[node.kind] += 1;
    if (counts.tree < NODE_CAP.tree) {
      for (let i = 0; i < DAWN_RESPAWN.tree && counts.tree < NODE_CAP.tree; i += 1) {
        this.addNode('tree');
        counts.tree += 1;
      }
    }
    if (counts.bush < NODE_CAP.bush) {
      for (let i = 0; i < DAWN_RESPAWN.bush && counts.bush < NODE_CAP.bush; i += 1) {
        this.addNode('bush');
        counts.bush += 1;
      }
    }
    if (counts.rock < NODE_CAP.rock) {
      for (let i = 0; i < DAWN_RESPAWN.rock && counts.rock < NODE_CAP.rock; i += 1) {
        this.addNode('rock');
        counts.rock += 1;
      }
    }
  }

  nodeDef(kind) {
    return NODE_DEFS[kind];
  }

  buildCampfire(x, y) {
    this.campfire = { x, y, fuel: CAMPFIRE_FUEL_SECONDS };
    return this.campfire;
  }

  campfireLit() {
    return this.campfire !== null && this.campfire.fuel > 0;
  }

  lightRadius() {
    if (!this.campfireLit()) return 0;
    // The light shrinks as the fuel runs low.
    const frac = this.campfire.fuel / CAMPFIRE_FUEL_SECONDS;
    return CAMPFIRE_LIGHT_RADIUS * (0.55 + 0.45 * frac);
  }

  spawnWolves(day) {
    const count = wolvesForNight(day);
    const spawned = [];
    for (let i = 0; i < count; i += 1) {
      // Wolves come out of the dark at the screen edges.
      const edge = Math.floor(this.rng() * 4);
      let x;
      let y;
      if (edge === 0) { x = range(this.rng, 40, CANVAS_WIDTH - 40); y = 24; }
      else if (edge === 1) { x = range(this.rng, 40, CANVAS_WIDTH - 40); y = CANVAS_HEIGHT - 24; }
      else if (edge === 2) { x = 24; y = range(this.rng, 60, CANVAS_HEIGHT - 40); }
      else { x = CANVAS_WIDTH - 24; y = range(this.rng, 60, CANVAS_HEIGHT - 40); }
      const wolf = {
        x, y, hp: WOLF_HP, speed: WOLF_SPEED * range(this.rng, 0.9, 1.1),
        angle: 0, biteCooldown: 0, fleeTimer: 0, flash: 0, stepPhase: this.rng() * Math.PI * 2,
      };
      this.wolves.push(wolf);
      spawned.push(wolf);
    }
    return spawned;
  }

  dropMeat(x, y) {
    this.meats.push({ x, y });
  }

  update(dt) {
    if (this.campfire && this.campfire.fuel > 0) {
      this.campfire.fuel = Math.max(0, this.campfire.fuel - dt);
    }
    for (const wolf of this.wolves) {
      if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;
      if (wolf.fleeTimer > 0) wolf.fleeTimer -= dt;
      if (wolf.flash > 0) wolf.flash -= dt;
      wolf.stepPhase += dt * 9;
    }
    this.wolves = this.wolves.filter((w) => w.hp > 0);
  }
}
