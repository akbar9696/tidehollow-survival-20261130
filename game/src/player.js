// player.js — Wren, the castaway. Walks the island, chops and picks with a
// click, fishes by holding the line at the water's edge, and eats what the
// island gives. Hunger is the slow clock; an empty belly eats health.
import { CONFIG } from './config.js';
import { clamp, dist } from './random.js';

const P = CONFIG.player;

export function makePlayer() {
  return {
    x: CONFIG.world.cx,
    y: CONFIG.world.cy + 40,
    facing: -Math.PI / 2,
    hp: P.maxHp,
    hunger: P.maxHunger,
    inv: { wood: 0, stone: 0, berries: 0, rawFish: 0, cookedFish: 0 },
    torch: 0,
    spear: false,
    swing: 0,
    swingTarget: null,
    fishing: false,
    fishChannel: 0,
    fishPoint: null,
    attackCd: 0,
    hurtFlash: 0,
    moving: false,
    walkPhase: 0,

    reach() {
      return this.spear ? P.spearReach : P.reach;
    },
    damage() {
      return this.spear ? P.spearDamage : P.damage;
    },

    update(dt, game) {
      const input = game.input;
      let mx = 0;
      let my = 0;
      if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) mx -= 1;
      if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) mx += 1;
      if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) my -= 1;
      if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) my += 1;
      this.moving = mx !== 0 || my !== 0;
      if (this.moving) {
        const len = Math.hypot(mx, my);
        this.x += (mx / len) * P.speed * dt;
        this.y += (my / len) * P.speed * dt;
        const c = game.world.clampToLand(this.x, this.y, 16);
        this.x = c.x;
        this.y = c.y;
        this.walkPhase += dt * 9;
        const mw = game.mouseWorld;
        this.facing = Math.atan2(mw.y - this.y, mw.x - this.x);
      }
      if (this.swing > 0) this.swing = Math.max(0, this.swing - dt * 2.2);
      if (this.attackCd > 0) this.attackCd -= dt;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;

      // Hunger: a full belly lasts about four minutes; night and storm burn faster.
      let drain = P.maxHunger / P.hungerSeconds;
      if (game.day.isNight() || game.day.storm) drain *= 1.5;
      this.hunger = Math.max(0, this.hunger - drain * dt);
      if (this.hunger <= 0) this.hp = Math.max(0, this.hp - P.starveHpPerSec * dt);
      if (game.structs.inShelter(this.x, this.y) && this.hp > 0) {
        this.hp = Math.min(P.maxHp, this.hp + P.shelterRegenPerSec * dt);
      }

      // Fishing: hold the mouse down with the line in the water at the shore.
      if (this.fishing && input.mouse.down) {
        const mw = game.mouseWorld;
        const shoreDist = dist(this.x, this.y, CONFIG.world.cx, CONFIG.world.cy);
        if (game.world.isWater(mw.x, mw.y) && shoreDist > CONFIG.world.radius - 90) {
          this.fishChannel += dt;
          this.fishPoint = { x: mw.x, y: mw.y };
          if (this.fishChannel >= P.fishChannelSeconds) {
            this.fishChannel = 0;
            this.inv.rawFish += 1;
            game.stats.fish += 1;
            game.fx.text(this.x, this.y - 26, '+1 Fish', '#7fd4ff');
            game.fx.burst(mw.x, mw.y, '#7fd4ff', 8);
            game.sfx.pickup();
          }
        } else {
          this.fishing = false;
          this.fishChannel = 0;
        }
      } else if (!input.mouse.down) {
        this.fishing = false;
        this.fishChannel = 0;
      }
    },

    startFishing(game) {
      const mw = game.mouseWorld;
      const shoreDist = dist(this.x, this.y, CONFIG.world.cx, CONFIG.world.cy);
      if (game.world.isWater(mw.x, mw.y) && shoreDist > CONFIG.world.radius - 90) {
        this.fishing = true;
        this.fishChannel = 0;
        this.fishPoint = { x: mw.x, y: mw.y };
        return true;
      }
      return false;
    },

    act(game) {
      if (this.attackCd > 0) return;
      const reach = this.reach();
      const mw = game.mouseWorld;
      // A creature under the cursor (or very close) is fought first.
      let foe = null;
      let foeD = reach + 14;
      for (const c of game.creatures.list) {
        if (c.hp <= 0) continue;
        const d = Math.min(dist(this.x, this.y, c.x, c.y), dist(mw.x, mw.y, c.x, c.y));
        if (d < foeD) { foe = c; foeD = d; }
      }
      this.attackCd = P.attackCooldown;
      this.swing = 1;
      if (foe) {
        this.facing = Math.atan2(foe.y - this.y, foe.x - this.x);
        game.creatures.hurt(foe, this.damage(), this.x, this.y, game);
        game.sfx.hit();
        return;
      }
      const node = game.world.nearestNode(mw.x, mw.y, reach + 26)
        || game.world.nearestNode(this.x, this.y, reach);
      if (!node) return;
      this.facing = Math.atan2(node.y - this.y, node.x - this.x);
      this.swingTarget = { x: node.x, y: node.y };
      node.hits -= 1;
      game.fx.burst(node.x, node.y - 8, node.kind === 'tree' ? '#8a6b3d' : node.kind === 'rock' ? '#9aa2ad' : '#e26a8a', 7);
      game.sfx.chop();
      if (node.hits <= 0) {
        const spec = CONFIG.nodes[node.kind];
        for (const [k, v] of Object.entries(spec.yield)) {
          this.inv[k] += v;
          game.fx.text(node.x, node.y - 22, `+${v} ${spec.label}`, '#ffe9a8');
        }
        game.stats.gathered += 1;
        game.sfx.pickup();
        if (node.kind === 'bush') node.regrow = spec.regrowSeconds;
      } else {
        game.fx.text(node.x, node.y - 22, `${node.hits} left`, '#ffffff');
      }
    },

    eat(kind, game) {
      if (kind === 'berry' && this.inv.berries > 0) {
        this.inv.berries -= 1;
        this.hunger = clamp(this.hunger + CONFIG.food.berryHunger, 0, P.maxHunger);
        game.fx.text(this.x, this.y - 26, `+${CONFIG.food.berryHunger} hunger`, '#ffb36b');
        game.sfx.pickup();
      } else if (kind === 'cooked' && this.inv.cookedFish > 0) {
        this.inv.cookedFish -= 1;
        this.hunger = clamp(this.hunger + CONFIG.food.cookedHunger, 0, P.maxHunger);
        this.hp = clamp(this.hp + CONFIG.food.cookedHeal, 0, P.maxHp);
        game.fx.text(this.x, this.y - 26, `+${CONFIG.food.cookedHunger} hunger +${CONFIG.food.cookedHeal} HP`, '#ffd27f');
        game.sfx.pickup();
      }
    },

    hurt(dmg, game) {
      this.hp = Math.max(0, this.hp - dmg);
      this.hurtFlash = 0.35;
      game.fx.text(this.x, this.y - 30, `-${dmg}`, '#ff6b6b');
      game.fx.burst(this.x, this.y, '#ff6b6b', 6);
      game.sfx.hurt();
    },
  };
}
