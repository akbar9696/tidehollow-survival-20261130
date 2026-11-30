// shots.js — deterministic staging for the four screenshots. Each shot sets
// the clock, the player, the inventory, the built structures and the
// creatures, settles the world for exactly thirty fixed steps, then puts the
// pose back (a mid-swing axe, a fishing line in the water) because the settle
// steps would otherwise clear it. Same seed, same pixels.
import { CONFIG } from './config.js';

const CYCLE = CONFIG.cycle.day + CONFIG.cycle.night;

function placeNearTree(game, px, py) {
  // Find the closest standing tree to the player and leave it one hit from falling.
  let best = null;
  let bestD = 1e9;
  for (const n of game.world.nodes) {
    if (n.kind !== 'tree' || n.hits <= 0) continue;
    const d = Math.hypot(n.x - px, n.y - py);
    if (d < bestD) { best = n; bestD = d; }
  }
  if (best) {
    best.hits = 1;
    game.player.x = best.x - 42;
    game.player.y = best.y + 26;
    game.player.facing = Math.atan2(best.y - game.player.y, best.x - game.player.x);
  }
  return best;
}

function setTime(game, day, t) {
  game.day.total = (day - 1) * CYCLE + t;
  game.day.storm = false;
  game.day.stormT = 0;
  game.day.lightning = 0;
}

function settle(game) {
  for (let i = 0; i < 30; i++) game.step(1 / 60, true);
}

export const SHOTS = {
  day: {
    file: '1-day.jpg',
    query: '?shot=day&seed=1',
    desc: 'Day 2 morning: Wren chops a pine by the campfire and shelter, a crab on the right, sun up.',
  },
  night: {
    file: '2-night.jpg',
    query: '?shot=night&seed=1',
    desc: 'Day 3 night: campfire light holds two gloom-wolves at its edge, moon out, torch in hand.',
  },
  craft: {
    file: '3-craft.jpg',
    query: '?shot=craft&seed=1',
    desc: 'Day 2 dusk in a storm: the craft menu is open, shelter and campfire built, crab on the right.',
  },
  shore: {
    file: '4-shore.jpg',
    query: '?shot=shore&seed=1',
    desc: 'Day 1 morning: Wren fishes at the water edge, berry bush on the left, crab mid-shore, tide pool.',
  },
};

export function applyShot(game, name) {
  const p = game.player;
  game.state = 'playing';
  game.craftOpen = false;
  game.creatures.list = [];
  game.structs.list = [];
  if (name === 'day') {
    setTime(game, 2, 20);
    p.inv = { wood: 8, stone: 5, berries: 3, rawFish: 1, cookedFish: 0 };
    p.hp = 100;
    p.hunger = 88;
    p.torch = 0;
    p.spear = false;
    placeNearTree(game, 800, 600);
    // Fire and shelter sit beside the player, clear of the top HUD panels.
    game.structs.list.push({ kind: 'campfire', x: p.x - 110, y: p.y - 40 });
    game.structs.list.push({ kind: 'shelter', x: p.x + 130, y: p.y - 30 });
    game.creatures.list.push(game.creatures.spawn('crab', 985, 640));
    settle(game);
    p.swing = 0.7;
  } else if (name === 'night') {
    setTime(game, 3, 92);
    p.inv = { wood: 4, stone: 2, berries: 1, rawFish: 0, cookedFish: 2 };
    p.hp = 78;
    p.hunger = 55;
    p.torch = 1;
    p.spear = false;
    p.x = 800;
    p.y = 600;
    p.facing = -Math.PI / 2;
    game.structs.list.push({ kind: 'campfire', x: 772, y: 566 });
    const fire = { x: 772, y: 566 };
    for (const a of [-0.5, 2.4]) {
      game.creatures.list.push(game.creatures.spawn('wolf', fire.x + Math.cos(a) * 158, fire.y + Math.sin(a) * 158));
    }
    settle(game);
  } else if (name === 'craft') {
    setTime(game, 2, 68);
    game.day.storm = true;
    game.day.stormT = 12;
    game.day.lightning = 0;
    p.inv = { wood: 9, stone: 4, berries: 2, rawFish: 2, cookedFish: 0 };
    p.hp = 96;
    p.hunger = 74;
    p.torch = 0;
    p.spear = false;
    p.x = 800;
    p.y = 600;
    p.facing = -Math.PI / 2;
    game.structs.list.push({ kind: 'campfire', x: 762, y: 542 });
    game.structs.list.push({ kind: 'shelter', x: 892, y: 548 });
    game.creatures.list.push(game.creatures.spawn('crab', 985, 645));
    game.craftOpen = true;
    settle(game);
  } else if (name === 'shore') {
    setTime(game, 1, 15);
    p.inv = { wood: 2, stone: 1, berries: 4, rawFish: 0, cookedFish: 0 };
    p.hp = 100;
    p.hunger = 96;
    p.torch = 0;
    p.spear = false;
    const shore = game.world.shorePoint(0.35, 26);
    p.x = shore.x - 46;
    p.y = shore.y + 18;
    p.facing = 0.35;
    let bush = null;
    let best = null;
    let bestD = 1e9;
    for (const n of game.world.nodes) {
      if (n.kind !== 'bush' || n.hits <= 0) continue;
      const d = Math.hypot(n.x - (p.x - 170), n.y - (p.y - 40));
      if (d < bestD) { best = n; bestD = d; }
    }
    bush = best;
    if (bush) { bush.x = p.x - 170; bush.y = p.y - 40; bush.hits = 2; }
    game.creatures.list.push(game.creatures.spawn('crab', p.x - 60, p.y + 55));
    settle(game);
    p.fishing = true;
    p.fishChannel = 1.2;
    const w = game.world.shorePoint(0.35, -6);
    p.fishPoint = { x: w.x, y: w.y };
  }
  game.updateCamera(true);
  game.frozen = true;
}
