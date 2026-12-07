export const TILE = 32;
export const MAP_W = 240;
export const MAP_H = 240;

export const WORLD_PX = MAP_W * TILE;

export const TILE_HP = 150;

export const NAT = {
  treeR: 10,
  rockR: 12,
  treeHp: 60,
  rockHp: 90,
};

export const CHOP = { range: 58, dmg: 34, cd: 0.35 };

export const REPAIR = { range: 64, hpPerWood: 50 };

export const GUARD = { range: 130, damage: 6, cd: 0.9, speed: 95 };

export const CREW = { range: 260, repairHp: 40, cd: 1.2, speed: 75 };

export const SAVE_KEY = 'zombie-save-v1';
export const AUTOSAVE_EVERY = 25;


export const PLAYER = {
  radius: 10,
  speed: 155,
  maxHp: 100,
  fireCooldown: 0.28,
  pickupRange: 46,
};

export const ZOMBIE = {
  radius: 11,
  hp: 34,
  damage: 9,
  attackCd: 1.0,
  sight: 260,
  daySpeed: 52,
  nightSpeed: 78,
  wallDamage: 12,
};

export const SURVIVOR = {
  radius: 10,
  speed: 115,
  followDist: 44,
  recruitRange: 70,
  bedRange: 70,
};

export const DAY_LENGTH = 150;
export const NIGHT_LENGTH = 80;

export const BULLET = { speed: 620, life: 0.7, damage: 16 };

export const SPAWN = {
  nightInterval: 1.1,
  dayInterval: 11,
  maxZombies: 45,
  despawnDist: 850,
};

export const FARM = {
  growDays: 2,
  harvestFood: 3,
  seedReturnChance: 0.6,
};

export const WELL_WATER = 2;

export const DROP_CHANCES = [
  { res: 'ammo', amount: [4, 8], chance: 0.35 },
  { res: 'food', amount: [1, 2], chance: 0.18 },
  { res: 'scrap', amount: [1, 3], chance: 0.14 },
  { res: 'seeds', amount: [1, 2], chance: 0.1 },
  { res: 'water', amount: [1, 2], chance: 0.1 },
];

export const COLORS = {
  grass: '#4f7f42',
  road: '#8a8578',
  floor: '#8c6f52',
  wall: '#6f655c',
  door: '#a8743d',
  tree: '#2e5a2a',
  rock: '#7d7d76',
};
