// Emberfall — tuning. Every number the game balances on, in one place.
export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;

export const PLAYER_SPEED = 150;
export const PLAYER_RADIUS = 14;

export const DAY_SECONDS = 60;
export const NIGHT_SECONDS = 40;
export const CYCLE_SECONDS = DAY_SECONDS + NIGHT_SECONDS;
export const WIN_DAY = 4; // survive 3 nights; dawn of day 4 is the win

export const START_HEALTH = 100;
export const START_HUNGER = 100;
export const HUNGER_DRAIN_PER_SECOND = 0.7; // a full belly lasts ~143 s
export const STARVE_DPS = 2; // health lost per second while hunger is 0
export const BERRY_FOOD = 30;
export const MEAT_FOOD = 25;

export const BACKPACK_CAP = 24; // a small backpack: total items it holds
export const GATHER_SECONDS = 1.0;
export const GATHER_YIELD = 2; // items per successful gather
export const NODE_CHARGES = 3; // gathers before a node is spent
export const GATHER_RADIUS = 52; // how close the player must stand

export const CAMPFIRE_COST = { wood: 3, stone: 2 };
export const CAMPFIRE_FUEL_SECONDS = 100;
export const CAMPFIRE_LIGHT_RADIUS = 175; // wolves will not enter this
export const REFUEL_SECONDS_PER_WOOD = 30;

export const WOLF_SPEED = 96;
export const WOLF_BITE_DAMAGE = 12;
export const WOLF_BITE_RANGE = 28;
export const WOLF_HP = 2;
export const WOLF_INVINCIBLE_SECONDS = 1.0; // player grace after a bite

export const AXE_RANGE = 74;
export const AXE_ARC = 1.05; // radians, half-angle of the swing cone
export const AXE_COOLDOWN_SECONDS = 0.38;

export const NODE_START = { tree: 6, bush: 5, rock: 5 };
export const NODE_CAP = { tree: 8, bush: 7, rock: 7 };
export const DAWN_RESPAWN = { tree: 2, bush: 2, rock: 2 };

// Wolves per night: night of day 1 has 2, then one more each night.
export function wolvesForNight(day) {
  return Math.min(2 + (day - 1), 5);
}
