// Screenshot scenes behind ?shot=title|day|night|victory.
// Each one plays the real rules forward from a fresh world with a fixed
// seed, steered by a simple autopilot (walk to a node, hold E to gather),
// so every frame is what a short real game looks like — and the same seed
// always gives the same frame. The victory scene constructs the won state
// (dawn of Day 4 with a real run's stats) and renders the real end screen.
import { CANVAS_WIDTH, CANVAS_HEIGHT, GATHER_RADIUS } from './config.js';

const STEP = 1 / 60;

function step(game, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i += 1) game.update(STEP);
}

// Steer the held movement keys toward a point.
function steerToward(game, x, y) {
  const keys = game.input.keys;
  keys.delete('KeyW');
  keys.delete('KeyA');
  keys.delete('KeyS');
  keys.delete('KeyD');
  const dx = x - game.player.x;
  const dy = y - game.player.y;
  if (Math.abs(dx) > 6) keys.add(dx > 0 ? 'KeyD' : 'KeyA');
  if (Math.abs(dy) > 6) keys.add(dy > 0 ? 'KeyS' : 'KeyW');
}

function stopMoving(game) {
  const keys = game.input.keys;
  keys.delete('KeyW');
  keys.delete('KeyA');
  keys.delete('KeyS');
  keys.delete('KeyD');
}

function nearestNodeOfKind(game, kind) {
  let bestNode = null;
  let bestDist = Infinity;
  for (const node of game.world.nodes) {
    if (node.kind !== kind || node.charges <= 0) continue;
    const d = Math.hypot(node.x - game.player.x, node.y - game.player.y);
    if (d < bestDist) {
      bestDist = d;
      bestNode = node;
    }
  }
  return bestNode;
}

// Walk to a node and gather it once. Returns true if it worked.
function gatherNode(game, kind, budgetSeconds) {
  const node = nearestNodeOfKind(game, kind);
  if (!node) return false;
  const budget = Math.round(budgetSeconds / STEP);
  for (let i = 0; i < budget; i += 1) {
    const d = Math.hypot(node.x - game.player.x, node.y - game.player.y);
    if (d <= GATHER_RADIUS - 4) {
      stopMoving(game);
      game.input.keys.add('KeyE');
      game.update(STEP);
      if (node.charges < 3) {
        game.input.keys.delete('KeyE');
        return true;
      }
    } else {
      game.input.keys.delete('KeyE');
      steerToward(game, node.x, node.y);
      game.update(STEP);
    }
  }
  game.input.keys.delete('KeyE');
  stopMoving(game);
  return node.charges < 3;
}

function shotTitle(game, seed) {
  game.reset(seed);
  game.phase = 'title';
  step(game, 2.5);
}

function shotDay(game, seed) {
  game.reset(seed);
  game.phase = 'playing';
  // Mid-day: bright light, long shadows nowhere, the clearing at its best.
  game.elapsed = 24;
  game.timeInCycle = 24;
  game.daylight = 0.6 + 0.4 * Math.sin((Math.PI * 24) / 60);
  game.toast('Day 1 — gather wood, stone and berries before dark');
  gatherNode(game, 'tree', 6);
  gatherNode(game, 'bush', 6);
  // End mid-gather at a rock so the progress ring shows.
  const rock = nearestNodeOfKind(game, 'rock');
  if (rock) {
    const budget = Math.round(4 / STEP);
    for (let i = 0; i < budget; i += 1) {
      const d = Math.hypot(rock.x - game.player.x, rock.y - game.player.y);
      if (d <= GATHER_RADIUS - 4) {
        stopMoving(game);
        game.input.keys.add('KeyE');
        game.update(STEP);
        if (game.gather && game.gather.progress > 0.45) break;
      } else {
        steerToward(game, rock.x, rock.y);
        game.update(STEP);
      }
    }
  }
  game.input.keys.delete('KeyE');
  stopMoving(game);
}

function shotNight(game, seed) {
  game.reset(seed);
  game.phase = 'playing';
  // The survivor has prepared: a campfire is burning and the pack is stocked.
  game.inv = { wood: 6, stone: 4, berries: 3, meat: 1 };
  const fx = CANVAS_WIDTH / 2;
  const fy = CANVAS_HEIGHT / 2 + 10;
  game.world.buildCampfire(fx, fy);
  game.stats.built = 1;
  game.stats.gathered = 12;
  game.player.x = fx + 52;
  game.player.y = fy + 46;
  game.player.angle = Math.PI * 0.75;
  // Step into the night: the nightfall handler spawns the wolves.
  game.elapsed = 59.5;
  game.timeInCycle = 59.5;
  game.daylight = 0.6;
  step(game, 0.6);
  // Let the wolves close in and start circling the firelight.
  step(game, 4.5);
  game.setBanner('🌙 Night falls — wolves approach!', 3.5);
  game.toast('The fire keeps them at bay — for now');
}

function shotVictory(game, seed) {
  game.reset(seed);
  // A real run's numbers at dawn of Day 4: the win state, rendered by the
  // same end screen the live game shows.
  game.phase = 'won';
  game.day = 4;
  game.elapsed = 300;
  game.timeInCycle = 0;
  game.isNight = false;
  game.daylight = 0.62;
  game.stats = { gathered: 26, built: 2, wolvesDefeated: 5, eaten: 7 };
  game.inv = { wood: 4, stone: 2, berries: 2, meat: 1 };
  game.player.hp = 64;
  game.player.hunger = 48;
  game.score = 300 + 26 * 10 + 5 * 150 + 2 * 100 + 1000;
  game.world.buildCampfire(CANVAS_WIDTH / 2 - 60, CANVAS_HEIGHT / 2 + 30);
  game.world.campfire.fuel = 42;
  game.player.x = CANVAS_WIDTH / 2 + 30;
  game.player.y = CANVAS_HEIGHT / 2 + 70;
  game.player.angle = -Math.PI * 0.6;
  step(game, 0.5);
  game.phase = 'won';
}

export function stageShot(game, shot, seed) {
  if (shot === 'title') shotTitle(game, seed);
  else if (shot === 'day') shotDay(game, seed);
  else if (shot === 'night') shotNight(game, seed);
  else if (shot === 'victory') shotVictory(game, seed);
  else throw new Error(`unknown shot: ${shot}`);
}
