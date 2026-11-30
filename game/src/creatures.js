// creatures.js — the island's teeth. Crabs scuttle the beach by day; at
// night the gloom-wolves come in from the treeline. Both fear firelight: a
// wolf caught in the glow at a distance circles the edge instead of charging.
import { CONFIG } from './config.js';
import { dist, angleTo } from './random.js';

const C = CONFIG.creatures;

export function makeCreatures(rng) {
  return {
    list: [],
    spawnT: 0,

    update(dt, game) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = 2;
        this.director(game);
      }
      const p = game.player;
      for (const c of this.list) {
        if (c.hp <= 0) continue;
        if (c.attackCd > 0) c.attackCd -= dt;
        const d = dist(c.x, c.y, p.x, p.y);
        const light = game.structs.lightCovering(c.x, c.y, game);
        let tx = p.x;
        let ty = p.y;
        let speed = c.speed;
        if (c.kind === 'wolf' && light && d > 60) {
          // Afraid of the light: circle its edge instead of attacking.
          const a = angleTo(light.x, light.y, c.x, c.y) + dt * 0.9;
          tx = light.x + Math.cos(a) * (light.r + 12);
          ty = light.y + Math.sin(a) * (light.r + 12);
          speed = c.speed * 0.55;
        } else if (c.kind === 'crab' && d > C.crab.aggro) {
          // Crabs wander until the player comes close.
          c.wanderT -= dt;
          if (c.wanderT <= 0) {
            c.wanderT = rng.range(1.5, 3.5);
            c.wanderA = rng.range(0, Math.PI * 2);
          }
          tx = c.x + Math.cos(c.wanderA) * 40;
          ty = c.y + Math.sin(c.wanderA) * 40;
          speed = c.speed * 0.35;
        }
        const a = angleTo(c.x, c.y, tx, ty);
        const step = Math.min(speed * dt, dist(c.x, c.y, tx, ty));
        c.x += Math.cos(a) * step;
        c.y += Math.sin(a) * step;
        const cl = game.world.clampToLand(c.x, c.y, 10);
        c.x = cl.x;
        c.y = cl.y;
        c.facing = a;
        c.bob += dt * 6;
        if (d < C[c.kind].range + 6 && c.attackCd <= 0) {
          c.attackCd = C.wolf.attackCooldown;
          p.hurt(c.dmg, game);
        }
      }
      this.list = this.list.filter((c) => c.hp > 0);
    },

    director(game) {
      const night = game.day.isNight();
      const day = game.day.day;
      if (!night) {
        const crabs = this.list.filter((c) => c.kind === 'crab').length;
        if (crabs < C.crab.maxDay) {
          const s = game.world.shorePoint(rng.range(0, Math.PI * 2), rng.range(10, 60));
          this.list.push(this.spawn('crab', s.x, s.y));
        }
        return;
      }
      const maxWolves = Math.min(1 + day, 4);
      const wolves = this.list.filter((c) => c.kind === 'wolf').length;
      if (wolves < maxWolves) {
        const s = game.world.shorePoint(rng.range(0, Math.PI * 2), rng.range(4, 30));
        this.list.push(this.spawn('wolf', s.x, s.y));
      }
    },

    spawn(kind, x, y) {
      const spec = C[kind];
      return {
        kind, x, y, hp: spec.hp, maxHp: spec.hp,
        speed: spec.speed, dmg: spec.damage,
        facing: 0, attackCd: 0, wanderT: 0, wanderA: 0, bob: 0,
      };
    },

    hurt(c, dmg, fromX, fromY, game) {
      c.hp -= dmg;
      const a = angleTo(fromX, fromY, c.x, c.y);
      c.x += Math.cos(a) * 14;
      c.y += Math.sin(a) * 14;
      game.fx.text(c.x, c.y - 24, `-${dmg}`, '#ffd27f');
      game.fx.burst(c.x, c.y, '#ffd27f', 6);
      if (c.hp <= 0) {
        game.stats.foes += 1;
        game.fx.text(c.x, c.y - 34, c.kind === 'wolf' ? 'Wolf driven off!' : 'Crab driven off!', '#ffe9a8');
        game.fx.burst(c.x, c.y, '#ffffff', 12);
      }
    },
  };
}
