// Emberwild — tuning constants. One place for every number the game balances on.
export const WORLD = { width: 2600, height: 1900 };

export const VIEW = { width: 1280, height: 720 };

// A full day in seconds: bright day, orange dusk, dangerous night, pale dawn.
export const DAY_LENGTH = 150;
export const DAY_PARTS = { day: 92, dusk: 16, night: 34, dawn: 8 };

export const PLAYER = {
  radius: 16,
  speed: 185,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrain: 0.45, // per second
  starveDrain: 2.5, // health per second while hunger is 0
  gatherRange: 78,
  attackRange: 76,
  attackArc: 1.15, // radians, half-angle of the swing
  attackCooldown: 0.45,
  attackDamage: 15,
  spearDamage: 26,
  healNearFire: 1.2, // health per second within a campfire's warmth
};

export const WOLF = {
  radius: 15,
  speed: 148,
  maxHealth: 30,
  biteDamage: 8,
  biteCooldown: 1.0,
  fireKeepOut: 150, // will not step inside a lit campfire's ring
  meatDrop: 1,
};

export const GATHER = {
  treeHits: 3,
  treeWood: 3,
  rockHits: 3,
  rockStone: 2,
  bushBerries: 2,
  bushRegrow: 60, // seconds until a picked bush fruits again
  mushroomFood: 1,
};

// What each craft costs and what it gives. Keys 1/2/3 build them.
export const RECIPES = {
  campfire: { name: 'Campfire', key: '1', wood: 5, stone: 3, light: 235, warmth: 210 },
  wall: { name: 'Wooden Wall', key: '2', wood: 4, stone: 0, hp: 45 },
  spear: { name: 'Spear', key: '3', wood: 2, stone: 1 },
};

export const FOOD = {
  berryHunger: 25,
  meatHunger: 30,
};

// How many nights until the wanderer has survived the wild.
export const WIN_NIGHTS = 3;

export const COLORS = {
  grassA: '#6da24a',
  grassB: '#5d8f40',
  dirt: '#8a6b48',
  pond: '#4f8fb5',
  pondDeep: '#3a7398',
  pine: '#2e6b34',
  pineDark: '#245628',
  oak: '#c97b2e',
  oakLeaf: '#d98a2b',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#c23b4e',
  player: '#e8b34a',
  playerDark: '#7a5a22',
  wolf: '#5a5f6e',
  wolfDark: '#3c404c',
  fire: '#ff9a2e',
  fireCore: '#ffd23e',
  wall: '#a9804e',
  hud: '#2c2118',
  hudPanel: 'rgba(28, 20, 12, 0.78)',
  hudText: '#f5e8c8',
};
