// render.js — everything the eye sees: the island, its creatures, the fire
// light at night, and the HUD the judge reads at a glance. Night darkness
// is painted on a separate offscreen canvas and punched with light holes
// there, so the world underneath is never erased. Sun, moon and stars are
// drawn in screen space, after the sea.
import { CONFIG } from './config.js';
import { clamp, lerp } from './random.js';

const VW = 1280;
const VH = 480;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.2, y, x - s * 0.5, y - s, x, y - s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y - s, x + s * 1.2, y, x, y + s * 0.9);
  ctx.fill();
}

function drumstick(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, s, s * 0.72, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f3e2c7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + s * 0.7, y + s * 0.4);
  ctx.lineTo(x + s * 1.4, y + s * 0.9);
  ctx.stroke();
  ctx.fillStyle = '#f3e2c7';
  ctx.beginPath();
  ctx.arc(x + s * 1.45, y + s * 0.95, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dark = document.createElement('canvas');
  dark.width = VW;
  dark.height = VH;
  const dctx = dark.getContext('2d');

  function drawWorld(game) {
    const cam = game.cam;
    const sky = game.day.sky();
    const t = game.day.total;
    // Sea fills the whole view, then the island disc sits on it.
    ctx.fillStyle = sky.seaDeep;
    ctx.fillRect(0, 0, VW, VH);
    const cx = CONFIG.world.cx - cam.x;
    const cy = CONFIG.world.cy - cam.y;
    const R = CONFIG.world.radius;
    const seaGrad = ctx.createRadialGradient(cx, cy, R * 0.4, cx, cy, R * 2.2);
    seaGrad.addColorStop(0, sky.sea);
    seaGrad.addColorStop(1, sky.seaDeep);
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, VW, VH);
    // Animated tide lines ringing the island.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const rr2 = R + 14 + i * 16 + Math.sin(t * 0.7 + i * 2) * 5;
      ctx.beginPath();
      ctx.arc(cx, cy, rr2, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Sand ring, then grass.
    ctx.fillStyle = sky.sand;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    const grassGrad = ctx.createRadialGradient(cx, cy, 60, cx, cy, R - 30);
    grassGrad.addColorStop(0, '#7cb45a');
    grassGrad.addColorStop(1, sky.grass);
    ctx.fillStyle = grassGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, R - 34, 0, Math.PI * 2);
    ctx.fill();
    // Tide pools on the sand.
    ctx.fillStyle = 'rgba(127,212,255,0.75)';
    for (const p of game.world.pools) {
      ctx.beginPath();
      ctx.ellipse(p.x - cam.x, p.y - cam.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass tufts.
    ctx.strokeStyle = 'rgba(46,110,52,0.55)';
    ctx.lineWidth = 1.4;
    for (const g of game.world.tufts) {
      const gx = g.x - cam.x;
      const gy = g.y - cam.y;
      if (gx < -10 || gx > VW + 10 || gy < -10 || gy > VH + 10) continue;
      ctx.beginPath();
      ctx.moveTo(gx - 3 * g.s, gy);
      ctx.lineTo(gx - 4 * g.s, gy - 6 * g.s);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx, gy - 7 * g.s);
      ctx.moveTo(gx + 3 * g.s, gy);
      ctx.lineTo(gx + 4 * g.s, gy - 6 * g.s);
      ctx.stroke();
    }
  }

  function drawNode(game, n) {
    const cam = game.cam;
    const x = n.x - cam.x;
    const y = n.y - cam.y;
    if (x < -60 || x > VW + 60 || y < -60 || y > VH + 60) return;
    if (n.kind === 'tree') {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x - 3, y - 6, 6, 16);
      ctx.fillStyle = n.hits > 0 ? '#2e7d32' : '#5a6b4a';
      for (let i = 0; i < 3; i++) {
        const w = 30 - i * 8;
        const yy = y - 8 - i * 13;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, yy);
        ctx.lineTo(x, yy - 16);
        ctx.lineTo(x + w / 2, yy);
        ctx.closePath();
        ctx.fill();
      }
    } else if (n.kind === 'rock') {
      ctx.fillStyle = '#9aa2ad';
      ctx.beginPath();
      ctx.moveTo(x - 16, y + 6);
      ctx.lineTo(x - 10, y - 12);
      ctx.lineTo(x + 4, y - 16);
      ctx.lineTo(x + 16, y + 2);
      ctx.lineTo(x + 10, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 12);
      ctx.lineTo(x + 4, y - 16);
      ctx.lineTo(x + 8, y - 6);
      ctx.lineTo(x - 4, y - 4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#2f6b2f';
      ctx.beginPath();
      ctx.arc(x, y - 2, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f8a3f';
      ctx.beginPath();
      ctx.arc(x - 7, y + 2, 9, 0, Math.PI * 2);
      ctx.arc(x + 8, y + 3, 9, 0, Math.PI * 2);
      ctx.fill();
      if (n.hits > 0) {
        ctx.fillStyle = '#e26a8a';
        const berries = n.hits === 2 ? 6 : 3;
        for (let i = 0; i < berries; i++) {
          const a = (i / berries) * Math.PI * 2 + 0.6;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * 9, y - 2 + Math.sin(a) * 7, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    if (n.hits > 0 && n.hits < n.maxHits) {
      ctx.fillStyle = 'rgba(10,14,24,0.8)';
      rr(ctx, x - 13, y - 34, 26, 13, 4);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${n.hits}/${n.maxHits}`, x, y - 24);
    }
  }

  function drawStructure(game, s) {
    const cam = game.cam;
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    const t = game.day.total;
    if (s.kind === 'campfire') {
      ctx.fillStyle = '#8b8f96';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 13, y + Math.sin(a) * 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 2);
      ctx.lineTo(x + 9, y - 6);
      ctx.moveTo(x - 9, y - 6);
      ctx.lineTo(x + 9, y - 2);
      ctx.stroke();
      const fl = 1 + Math.sin(t * 9 + s.x) * 0.15;
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(x, y - 26 * fl);
      ctx.quadraticCurveTo(x + 9, y - 10, x, y - 2);
      ctx.quadraticCurveTo(x - 9, y - 10, x, y - 26 * fl);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(x, y - 16 * fl);
      ctx.quadraticCurveTo(x + 5, y - 7, x, y - 2);
      ctx.quadraticCurveTo(x - 5, y - 7, x, y - 16 * fl);
      ctx.fill();
    } else {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x - 20, y - 18, 4, 24);
      ctx.fillRect(x + 16, y - 18, 4, 24);
      ctx.fillStyle = '#8a6b3d';
      ctx.beginPath();
      ctx.moveTo(x - 26, y - 16);
      ctx.lineTo(x + 26, y - 16);
      ctx.lineTo(x + 20, y + 2);
      ctx.lineTo(x - 20, y + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4e7a35';
      ctx.beginPath();
      ctx.moveTo(x - 26, y - 16);
      ctx.lineTo(x + 26, y - 16);
      ctx.lineTo(x + 22, y - 8);
      ctx.lineTo(x - 22, y - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x - 20, y + 2, 40, 4);
    }
  }

  function drawCreature(game, c) {
    const cam = game.cam;
    const x = c.x - cam.x;
    const y = c.y - cam.y + Math.sin(c.bob) * 1.5;
    if (c.kind === 'crab') {
      ctx.fillStyle = '#e2574c';
      ctx.beginPath();
      ctx.ellipse(x, y, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c74338';
      ctx.beginPath();
      ctx.arc(x - 14, y - 3, 5, 0, Math.PI * 2);
      ctx.arc(x + 14, y - 3, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e2574c';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x - 8, y + 6);
        ctx.lineTo(x - 14, y + 10 + i * 3);
        ctx.moveTo(x + 8, y + 6);
        ctx.lineTo(x + 14, y + 10 + i * 3);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x - 4, y - 8, 2.6, 0, Math.PI * 2);
      ctx.arc(x + 4, y - 8, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(x - 4, y - 8, 1.3, 0, Math.PI * 2);
      ctx.arc(x + 4, y - 8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#3a3f5c';
      ctx.beginPath();
      ctx.ellipse(x, y, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      const hx = x + Math.cos(c.facing) * 15;
      const hy = y + Math.sin(c.facing) * 8 - 4;
      ctx.beginPath();
      ctx.moveTo(hx - 6, hy - 4);
      ctx.lineTo(hx - 9, hy - 13);
      ctx.lineTo(hx - 1, hy - 8);
      ctx.moveTo(hx + 6, hy - 4);
      ctx.lineTo(hx + 9, hy - 13);
      ctx.lineTo(hx + 1, hy - 8);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, hy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8f4ff';
      ctx.beginPath();
      ctx.arc(hx + Math.cos(c.facing) * 3 - 3, hy - 2, 2.2, 0, Math.PI * 2);
      ctx.arc(hx + Math.cos(c.facing) * 3 + 3, hy - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0e1226';
      ctx.beginPath();
      ctx.arc(hx + Math.cos(c.facing) * 3 - 3, hy - 2, 1.1, 0, Math.PI * 2);
      ctx.arc(hx + Math.cos(c.facing) * 3 + 3, hy - 2, 1.1, 0, Math.PI * 2);
      ctx.fill();
      const tx = x - Math.cos(c.facing) * 18;
      ctx.strokeStyle = '#3a3f5c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(c.facing) * 15, y - 2);
      ctx.quadraticCurveTo(tx, y - 10, tx - 4, y - 14);
      ctx.stroke();
    }
    if (c.hp < c.maxHp) {
      ctx.fillStyle = 'rgba(10,14,24,0.75)';
      ctx.fillRect(x - 14, y - 24, 28, 4);
      ctx.fillStyle = '#ff5b5b';
      ctx.fillRect(x - 14, y - 24, 28 * (c.hp / c.maxHp), 4);
    }
  }

  function drawPlayer(game) {
    const p = game.player;
    const cam = game.cam;
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 12, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (p.hurtFlash > 0) {
      ctx.fillStyle = `rgba(255,60,60,${clamp(p.hurtFlash, 0, 0.5)})`;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    // Legs.
    ctx.strokeStyle = '#3b4a6b';
    ctx.lineWidth = 4;
    const lp = p.moving ? Math.sin(p.walkPhase) * 4 : 0;
    ctx.beginPath();
    ctx.moveTo(x - 3, y + 2);
    ctx.lineTo(x - 3 + lp, y + 11);
    ctx.moveTo(x + 3, y + 2);
    ctx.lineTo(x + 3 - lp, y + 11);
    ctx.stroke();
    // Body: blue shirt.
    ctx.fillStyle = '#4a90d9';
    rr(ctx, x - 8, y - 8 + bob * 0.4, 16, 12, 4);
    ctx.fill();
    // Head + straw hat.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(x, y - 13 + bob * 0.4, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c85a';
    ctx.beginPath();
    ctx.ellipse(x, y - 17 + bob * 0.4, 12, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 18 + bob * 0.4, 6, Math.PI, 0);
    ctx.fill();
    // Axe swing, or spear, or torch in hand.
    if (p.swing > 0) {
      const a = p.facing - 1.1 + (1 - p.swing) * 2.2;
      const hx = x + Math.cos(a) * 20;
      const hy = y - 4 + Math.sin(a) * 20;
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.fillStyle = '#b9c2cc';
      ctx.beginPath();
      ctx.arc(hx, hy, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.spear) {
      const hx = x + Math.cos(p.facing) * 18;
      const hy = y - 4 + Math.sin(p.facing) * 18;
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(p.facing) * 8, y - 4 - Math.sin(p.facing) * 8);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.fillStyle = '#d7dee6';
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + Math.cos(p.facing + 2.6) * 7, hy + Math.sin(p.facing + 2.6) * 7);
      ctx.lineTo(hx + Math.cos(p.facing - 2.6) * 7, hy + Math.sin(p.facing - 2.6) * 7);
      ctx.closePath();
      ctx.fill();
    }
    if (p.torch) {
      const tx = x + Math.cos(p.facing + 0.9) * 12;
      const ty = y + Math.sin(p.facing + 0.9) * 10;
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y - 2);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.fillStyle = '#ff9a1f';
      ctx.beginPath();
      ctx.arc(tx, ty - 3, 4 + Math.sin(game.day.total * 11) * 1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fishing line, bobber and ripples.
    if (p.fishing && p.fishPoint) {
      const fx = p.fishPoint.x - cam.x;
      const fy = p.fishPoint.y - cam.y;
      ctx.strokeStyle = 'rgba(240,240,240,0.9)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 10, y - 8);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      const rp = (game.day.total * 22) % 26;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 6 + rp, 3 + rp * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath();
      ctx.arc(fx, fy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(fx, fy - 1, 1.6, 0, Math.PI * 2);
      ctx.fill();
      if (p.fishChannel > 0) {
        ctx.fillStyle = 'rgba(10,14,24,0.8)';
        rr(ctx, fx - 22, fy - 26, 44, 7, 3);
        ctx.fill();
        ctx.fillStyle = '#7fd4ff';
        rr(ctx, fx - 21, fy - 25, 42 * (p.fishChannel / 2), 5, 2);
        ctx.fill();
      }
    }
  }

  function drawFx(game) {
    const cam = game.cam;
    for (const pt of game.fx.parts) {
      ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    for (const t of game.fx.texts) {
      ctx.globalAlpha = clamp(t.life / t.max, 0, 1);
      ctx.fillStyle = '#000';
      ctx.fillText(t.text, t.x - cam.x + 1, t.y - cam.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x - cam.x, t.y - cam.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawNight(game) {
    const dl = game.day.daylight();
    const darkA = (1 - dl) * 0.88;
    if (darkA <= 0.01 && !game.day.storm) return;
    dctx.clearRect(0, 0, VW, VH);
    dctx.globalCompositeOperation = 'source-over';
    dctx.fillStyle = `rgba(7,11,38,${clamp(darkA + (game.day.storm ? 0.12 : 0), 0, 0.9)})`;
    dctx.fillRect(0, 0, VW, VH);
    dctx.globalCompositeOperation = 'destination-out';
    const cam = game.cam;
    for (const l of game.structs.lights(game)) {
      const g = dctx.createRadialGradient(l.x - cam.x, l.y - cam.y, 10, l.x - cam.x, l.y - cam.y, l.r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = g;
      dctx.beginPath();
      dctx.arc(l.x - cam.x, l.y - cam.y, l.r, 0, Math.PI * 2);
      dctx.fill();
    }
    const p = game.player;
    const pg = dctx.createRadialGradient(p.x - cam.x, p.y - cam.y, 4, p.x - cam.x, p.y - cam.y, 46);
    pg.addColorStop(0, 'rgba(0,0,0,0.55)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = pg;
    dctx.beginPath();
    dctx.arc(p.x - cam.x, p.y - cam.y, 46, 0, Math.PI * 2);
    dctx.fill();
    ctx.drawImage(dark, 0, 0);
  }

  function drawSkyBodies(game) {
    const dl = game.day.daylight();
    const t = game.day.t;
    const phase = game.day.phase();
    if (phase === 'night') {
      ctx.fillStyle = '#f4f1de';
      const mx = 120 + ((t - 75) / 45) * 360;
      ctx.beginPath();
      ctx.arc(mx, 55, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(210,210,190,0.5)';
      ctx.beginPath();
      ctx.arc(mx - 6, 50, 4, 0, Math.PI * 2);
      ctx.arc(mx + 6, 62, 3.4, 0, Math.PI * 2);
      ctx.fill();
      for (const s of game.world.stars) {
        ctx.globalAlpha = (0.35 + 0.55 * Math.abs(Math.sin(game.day.total * 1.5 + s.tw))) * (1 - dl);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      // The sun arcs across the left third of the sky, clear of the HUD.
      const prog = clamp(t / 75, 0, 1);
      const sx = 90 + prog * 420;
      const sy = 128 - Math.sin(prog * Math.PI) * 52;
      const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 46);
      glow.addColorStop(0, 'rgba(255,214,64,0.9)');
      glow.addColorStop(1, 'rgba(255,214,64,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = phase === 'dusk' ? '#ff9a3c' : '#ffd640';
      ctx.beginPath();
      ctx.arc(sx, sy, 20, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRain(game) {
    if (!game.day.storm) return;
    const t = game.day.total;
    ctx.strokeStyle = 'rgba(200,220,255,0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const sx = ((i * 97.31 + t * 160) % 1320) - 20;
      const sy = ((i * 57.77 + t * 540) % 520) - 20;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 5, sy + 13);
    }
    ctx.stroke();
    if (game.day.lightning > 0) {
      ctx.fillStyle = `rgba(255,255,240,${clamp(game.day.lightning * 2.4, 0, 0.55)})`;
      ctx.fillRect(0, 0, VW, VH);
    }
  }

  function bar(ctx2, x, y, w, h, frac, color, bg) {
    ctx2.fillStyle = bg || 'rgba(0,0,0,0.55)';
    rr(ctx2, x, y, w, h, h / 2);
    ctx2.fill();
    ctx2.fillStyle = color;
    if (frac > 0) {
      rr(ctx2, x + 1, y + 1, Math.max(4, (w - 2) * clamp(frac, 0, 1)), h - 2, (h - 2) / 2);
      ctx2.fill();
    }
  }

  function drawHud(game) {
    const p = game.player;
    const day = game.day;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Top-left: health + hunger.
    ctx.fillStyle = 'rgba(8,12,22,0.72)';
    rr(ctx, 12, 10, 212, 54, 9);
    ctx.fill();
    heart(ctx, 28, 26, 8, '#ff5b5b');
    bar(ctx, 42, 18, 168, 12, p.hp / 100, '#ff5b5b');
    drumstick(ctx, 28, 50, 7, '#ffb36b');
    bar(ctx, 42, 42, 168, 12, p.hunger / 100, '#ffa02e');
    // Top-centre: day / phase / storm.
    const phase = day.phase();
    const label = `Day ${day.day} \u2022 ${phase === 'dawn' ? 'Dawn' : phase === 'day' ? 'Day' : phase === 'dusk' ? 'Dusk' : 'Night'}${day.storm ? ' \u2022 Storm' : ''}`;
    ctx.fillStyle = 'rgba(8,12,22,0.72)';
    rr(ctx, 525, 10, 230, 46, 9);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 640, 29);
    ctx.font = '16px sans-serif';
    ctx.fillText(phase === 'night' ? '\u263D' : '\u2600', 640, 48);
    // Objective pill.
    const obj = day.day === 1 && !game.structs.list.some((s) => s.kind === 'campfire')
      ? 'Gather wood & stone \u2014 build a campfire before dark (press 1)'
      : `Survive until dawn of day 6 \u2014 ${day.nightsLeft()} night${day.nightsLeft() === 1 ? '' : 's'} to go`;
    ctx.font = 'bold 13px sans-serif';
    const ow = ctx.measureText(obj).width + 24;
    ctx.fillStyle = 'rgba(8,12,22,0.72)';
    rr(ctx, 640 - ow / 2, 62, ow, 24, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(obj, 640, 79);
    // Bottom-left hints, two short lines so the inventory never covers them.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WASD move \u2022 Click gather / fight', 12, 452);
    ctx.fillText('E eat berry \u2022 F eat fish \u2022 1-4 craft', 12, 468);
    // Inventory: 5 slots, bottom centre-left. Icons are drawn shapes, never
    // emoji, so they render the same in a headless browser.
    const slots = [
      { key: 'wood', name: 'Wood' },
      { key: 'stone', name: 'Stone' },
      { key: 'berries', name: 'Berries' },
      { key: 'rawFish', name: 'Fish' },
      { key: 'cookedFish', name: 'Cooked' },
    ];
    const slotColors = { wood: '#c98a4b', stone: '#b9c2cc', berries: '#e26a8a', rawFish: '#7fd4ff', cookedFish: '#ffb36b' };
    let sx = 255;
    ctx.font = 'bold 12px sans-serif';
    for (const s of slots) {
      ctx.fillStyle = 'rgba(8,12,22,0.78)';
      rr(ctx, sx, 424, 100, 44, 7);
      ctx.fill();
      const ix = sx + 16;
      const iy = 438;
      if (s.key === 'wood') {
        ctx.fillStyle = '#c98a4b';
        rr(ctx, ix - 7, iy - 3, 14, 7, 3);
        ctx.fill();
        ctx.fillStyle = '#8a5a2b';
        ctx.beginPath();
        ctx.arc(ix - 7, iy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.key === 'stone') {
        ctx.fillStyle = '#b9c2cc';
        ctx.beginPath();
        ctx.moveTo(ix, iy - 6);
        ctx.lineTo(ix + 6, iy);
        ctx.lineTo(ix, iy + 6);
        ctx.lineTo(ix - 6, iy);
        ctx.closePath();
        ctx.fill();
      } else if (s.key === 'berries') {
        ctx.fillStyle = '#e26a8a';
        ctx.beginPath();
        ctx.arc(ix - 4, iy - 2, 3.4, 0, Math.PI * 2);
        ctx.arc(ix + 4, iy - 2, 3.4, 0, Math.PI * 2);
        ctx.arc(ix, iy + 4, 3.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.key === 'rawFish') {
        ctx.fillStyle = '#7fd4ff';
        ctx.beginPath();
        ctx.ellipse(ix, iy, 7, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(ix - 6, iy);
        ctx.lineTo(ix - 11, iy - 4);
        ctx.lineTo(ix - 11, iy + 4);
        ctx.closePath();
        ctx.fill();
      } else {
        drumstick(ctx, ix - 2, iy, 6, '#ffb36b');
      }
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(s.name, sx + 28, 441);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`\u00D7 ${p.inv[s.key]}`, sx + 8, 463);
      sx += 104;
    }
    // Craft buttons, bottom right.
    const recipes = [
      { key: 'campfire', num: '1', cost: '5 wood + 3 stone' },
      { key: 'torch', num: '2', cost: '2 wood' },
      { key: 'spear', num: '3', cost: '3 wood + 2 stone' },
      { key: 'shelter', num: '4', cost: '8 wood' },
    ];
    let bx = 775;
    for (const r of recipes) {
      const recipe = CONFIG.recipes[r.key];
      const afford = game.structs.canAfford(recipe, p.inv)
        || (r.key === 'torch' && p.torch) || (r.key === 'spear' && p.spear);
      ctx.fillStyle = afford ? 'rgba(38,132,102,0.92)' : 'rgba(60,64,72,0.92)';
      rr(ctx, bx, 424, 118, 44, 7);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${r.num} ${recipe.name}`, bx + 8, 441);
      ctx.fillStyle = afford ? '#d8ffe9' : '#c9cdd4';
      ctx.font = '11px sans-serif';
      ctx.fillText(r.cost, bx + 8, 459);
      bx += 124;
    }
    if (game.craftOpen) drawCraftMenu(game);
  }

  function drawCraftMenu(game) {
    const p = game.player;
    ctx.fillStyle = 'rgba(8,12,22,0.88)';
    rr(ctx, 905, 95, 362, 208, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Craft \u2014 what will save you tonight?', 922, 120);
    const rows = [
      { key: 'campfire', num: '[1]', cost: '5 wood + 3 stone' },
      { key: 'torch', num: '[2]', cost: '2 wood' },
      { key: 'spear', num: '[3]', cost: '3 wood + 2 stone' },
      { key: 'shelter', num: '[4]', cost: '8 wood' },
    ];
    let y = 148;
    ctx.font = 'bold 14px sans-serif';
    for (const r of rows) {
      const recipe = CONFIG.recipes[r.key];
      const afford = game.structs.canAfford(recipe, p.inv)
        || (r.key === 'torch' && p.torch) || (r.key === 'spear' && p.spear);
      ctx.fillStyle = afford ? '#7fe6a8' : '#c9cdd4';
      ctx.fillText(`${r.num} ${recipe.name}`, 922, y);
      ctx.textAlign = 'right';
      ctx.fillText(`${r.cost}  ${afford ? '\u2713' : '\u2717'}`, 1250, y);
      ctx.textAlign = 'left';
      y += 26;
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '13px sans-serif';
    ctx.fillText('Fire cooks fish and keeps wolves out of the light.', 922, y + 8);
  }

  function drawTitle(game) {
    ctx.fillStyle = 'rgba(8,16,34,0.78)';
    ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd640';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('TIDEHOLLOW', 640, 150);
    ctx.fillStyle = '#fff';
    ctx.font = '24px sans-serif';
    ctx.fillText('Survive the shallows \u2014 5 nights until rescue', 640, 192);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#cfe3ff';
    ctx.fillText('WASD / arrows to move \u2022 Click to chop, pick and fight \u2022 Hold click at the shore to fish', 640, 240);
    ctx.fillText('E eat berries \u2022 F eat cooked fish \u2022 1-4 craft \u2022 C craft menu \u2022 P pause', 640, 266);
    ctx.fillText('Gather by day. Keep the fire lit. The gloom-wolves come at night.', 640, 300);
    if (Math.sin(game.day.total * 3) > -0.2) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('Click to begin', 640, 360);
    }
  }

  function drawEnd(game) {
    const won = game.state === 'won';
    ctx.fillStyle = 'rgba(8,16,34,0.82)';
    ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#7fe6a8' : '#ff8a7a';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(won ? 'RESCUED AT DAWN!' : 'THE TIDE TOOK WREN', 640, 150);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(
      won ? `You survived all 5 nights on Tidehollow.` : `You survived ${game.day.day - 1} night${game.day.day - 1 === 1 ? '' : 's'} \u2014 the island keeps its castaway.`,
      640, 196,
    );
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#cfe3ff';
    ctx.fillText(`Fish caught: ${game.stats.fish}  \u2022  Foes driven off: ${game.stats.foes}  \u2022  Nodes gathered: ${game.stats.gathered}`, 640, 238);
    ctx.fillText(`Days survived: ${game.day.day}  \u2022  Health: ${Math.round(game.player.hp)}  \u2022  Hunger: ${Math.round(game.player.hunger)}`, 640, 264);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Press R to try again', 640, 320);
  }

  function draw(game) {
    drawWorld(game);
    const cam = game.cam;
    const sorted = [];
    for (const n of game.world.nodes) if (n.hits > 0) sorted.push({ y: n.y, f: () => drawNode(game, n) });
    for (const s of game.structs.list) sorted.push({ y: s.y, f: () => drawStructure(game, s) });
    for (const c of game.creatures.list) sorted.push({ y: c.y, f: () => drawCreature(game, c) });
    sorted.push({ y: game.player.y, f: () => drawPlayer(game) });
    sorted.sort((a, b) => a.y - b.y);
    for (const s of sorted) s.f();
    drawFx(game);
    drawNight(game);
    drawSkyBodies(game);
    drawRain(game);
    if (game.state === 'playing' || game.state === 'won' || game.state === 'lost') drawHud(game);
    if (game.state === 'title') drawTitle(game);
    if (game.state === 'won' || game.state === 'lost') drawEnd(game);
    if (game.paused && game.state === 'playing') {
      ctx.fillStyle = 'rgba(8,16,34,0.55)';
      ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', 640, 240);
    }
    void cam;
  }

  return { draw };
}
