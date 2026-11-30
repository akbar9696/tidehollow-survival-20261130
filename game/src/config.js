// config.js — every tunable number for Tidehollow in one place.
// A castaway, Wren, on a small tidal island. Gather by day, build, and hold
// the campfire light through five nights until rescue at dawn of day six.
export const CONFIG = {
  view: { w: 1280, h: 480 },
  world: { w: 1600, h: 1200, cx: 800, cy: 600, radius: 520 },
  cycle: { day: 75, night: 45, dawn: 8, dusk: 10, winDay: 6 },
  player: {
    speed: 175,
    reach: 70,
    spearReach: 112,
    damage: 10,
    spearDamage: 18,
    attackCooldown: 0.35,
    maxHp: 100,
    maxHunger: 100,
    hungerSeconds: 240,
    starveHpPerSec: 2,
    shelterRegenPerSec: 1.2,
    shelterRadius: 95,
    fishChannelSeconds: 2,
  },
  food: {
    berryHunger: 22,
    cookedHunger: 45,
    cookedHeal: 8,
  },
  recipes: {
    campfire: { name: 'Campfire', wood: 5, stone: 3 },
    torch: { name: 'Torch', wood: 2, stone: 0 },
    spear: { name: 'Spear', wood: 3, stone: 2 },
    shelter: { name: 'Shelter', wood: 8, stone: 0 },
  },
  light: { campfire: 150, torch: 110, cookRadius: 130, cookSeconds: 3 },
  nodes: {
    tree: { hits: 3, yield: { wood: 3 }, label: 'Wood' },
    rock: { hits: 3, yield: { stone: 3 }, label: 'Stone' },
    bush: { hits: 2, yield: { berries: 2 }, label: 'Berries', regrowSeconds: 25 },
  },
  creatures: {
    crab: { hp: 20, damage: 6, speed: 62, range: 30, maxDay: 2, aggro: 170 },
    wolf: { hp: 30, damage: 10, speed: 132, range: 30, attackCooldown: 0.9 },
  },
  weather: { checkEvery: 40, chance: 0.25, stormSeconds: 15 },
};
