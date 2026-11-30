// craft.js — what Wren builds from the island: a campfire that cooks fish
// and holds the wolves at the edge of its light, a torch to carry, a spear
// to fight back with, and a lean-to shelter that knits health back together.
import { CONFIG } from './config.js';
import { dist } from './random.js';

const L = CONFIG.light;

export function makeStructures() {
  return {
    list: [],
    cookT: 0,

    canAfford(recipe, inv) {
      return inv.wood >= recipe.wood && inv.stone >= recipe.stone;
    },

    craft(kind, player, game) {
      const recipe = CONFIG.recipes[kind];
      if (!recipe) return false;
      if (!this.canAfford(recipe, player.inv)) return false;
      player.inv.wood -= recipe.wood;
      player.inv.stone -= recipe.stone;
      if (kind === 'torch') {
        player.torch = 1;
      } else if (kind === 'spear') {
        player.spear = true;
      } else {
        const a = player.facing;
        const x = player.x + Math.cos(a) * 34;
        const y = player.y + Math.sin(a) * 34;
        const cl = game.world.clampToLand(x, y, 26);
        this.list.push({ kind, x: cl.x, y: cl.y });
      }
      game.fx.text(player.x, player.y - 30, `${recipe.name} built!`, '#a8e6a1');
      game.fx.burst(player.x, player.y - 6, '#ffb36b', 10);
      game.sfx.craft();
      return true;
    },

    lights(game) {
      const out = [];
      for (const s of this.list) {
        if (s.kind === 'campfire') out.push({ x: s.x, y: s.y, r: L.campfire });
      }
      const p = game.player;
      if (p.torch) out.push({ x: p.x, y: p.y - 6, r: L.torch });
      return out;
    },

    lightCovering(x, y, game) {
      for (const l of this.lights(game)) {
        if (dist(x, y, l.x, l.y) < l.r) return l;
      }
      return null;
    },

    inShelter(x, y) {
      for (const s of this.list) {
        if (s.kind === 'shelter' && dist(x, y, s.x, s.y) < CONFIG.player.shelterRadius) return true;
      }
      return false;
    },

    update(dt, game) {
      const p = game.player;
      let nearFire = false;
      for (const s of this.list) {
        if (s.kind === 'campfire' && dist(p.x, p.y, s.x, s.y) < L.cookRadius) nearFire = true;
      }
      if (nearFire && p.inv.rawFish > 0) {
        this.cookT += dt;
        if (this.cookT >= L.cookSeconds) {
          this.cookT = 0;
          p.inv.rawFish -= 1;
          p.inv.cookedFish += 1;
          game.fx.text(p.x, p.y - 30, '+1 Cooked Fish', '#ffd27f');
          game.sfx.cook();
        }
      } else {
        this.cookT = 0;
      }
    },
  };
}
