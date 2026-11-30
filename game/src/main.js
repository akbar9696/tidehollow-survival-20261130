// main.js — boots Tidehollow: builds the seeded world, runs the loop, owns the
// state machine (title / playing / won / lost), the camera with its mouse
// lookahead, and the particles and floating text. ?shot=<name>&seed=1 stages
// a screenshot and freezes the frame so it renders byte-identical every time.
import { CONFIG } from './config.js';
import { makeRng, clamp, dist } from './random.js';
import { makeWorld } from './world.js';
import { makeDayNight } from './daynight.js';
import { makePlayer } from './player.js';
import { makeCreatures } from './creatures.js';
import { makeStructures } from './craft.js';
import { makeInput } from './input.js';
import { makeSfx } from './audio.js';
import { createRenderer } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot') || '';

const rng = makeRng(seed);
const game = {
  seed,
  rng,
  world: makeWorld(rng),
  day: makeDayNight(),
  player: null,
  creatures: makeCreatures(rng),
  structs: makeStructures(),
  input: makeInput(canvas),
  sfx: makeSfx(),
  renderer: null,
  state: 'title',
  paused: false,
  craftOpen: false,
  frozen: false,
  cam: { x: 160, y: 360 },
  mouseWorld: { x: 800, y: 600 },
  stats: { fish: 0, foes: 0, gathered: 0 },
  fx: {
    parts: [],
    texts: [],
    burst(x, y, color, n) {
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, Math.PI * 2);
        const sp = rng.range(30, 110);
        this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0.6, max: 0.6, r: rng.range(1.5, 3.5), color });
      }
    },
    text(x, y, text, color) {
      this.texts.push({ x, y, text, color, life: 1.2, max: 1.2 });
    },
  },
};
game.player = makePlayer();
game.renderer = createRenderer(canvas);

game.updateCamera = function updateCamera(snap) {
  const p = game.player;
  const mw = game.mouseWorld;
  const lx = clamp(mw.x - p.x, -60, 60);
  const ly = clamp(mw.y - p.y, -60, 60);
  const tx = clamp(p.x + lx - 640, -60, 380);
  const ty = clamp(p.y + ly - 240, -40, 760);
  if (snap) {
    game.cam.x = tx;
    game.cam.y = ty;
  } else {
    game.cam.x += (tx - game.cam.x) * 0.12;
    game.cam.y += (ty - game.cam.y) * 0.12;
  }
};

game.step = function step(dt, fixed) {
  if (game.state !== 'playing' || game.paused) return;
  game.day.update(dt, rng);
  game.world.update(dt);
  game.player.update(dt, game);
  game.creatures.update(dt, game);
  game.structs.update(dt, game);
  for (const pt of game.fx.parts) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 160 * dt;
  }
  game.fx.parts = game.fx.parts.filter((pt) => pt.life > 0);
  for (const t of game.fx.texts) {
    t.life -= dt;
    t.y -= 26 * dt;
  }
  game.fx.texts = game.fx.texts.filter((t) => t.life > 0);
  if (game.player.hp <= 0) {
    game.state = 'lost';
  } else if (game.day.won()) {
    game.state = 'won';
  }
  if (!fixed) game.updateCamera(false);
};

function handleInput() {
  const input = game.input;
  const p = game.player;
  if (input.consumePressed('KeyP') || input.consumePressed('Escape')) {
    if (game.state === 'playing') game.paused = !game.paused;
  }
  if (input.consumePressed('KeyR') && (game.state === 'won' || game.state === 'lost')) {
    restart();
    return;
  }
  if (game.state === 'title') {
    if (input.consumeClick()) {
      game.state = 'playing';
      game.sfx.unlock();
      game.sfx.click();
    }
    return;
  }
  if (game.state !== 'playing' || game.paused) return;
  if (input.consumePressed('KeyC')) game.craftOpen = !game.craftOpen;
  if (input.consumePressed('KeyE')) p.eat('berry', game);
  if (input.consumePressed('KeyF')) p.eat('cooked', game);
  if (input.consumePressed('Digit1')) game.structs.craft('campfire', p, game);
  if (input.consumePressed('Digit2')) game.structs.craft('torch', p, game);
  if (input.consumePressed('Digit3')) game.structs.craft('spear', p, game);
  if (input.consumePressed('Digit4')) game.structs.craft('shelter', p, game);
  // A click is an edge (seen even if down+up fall between frames); a hold
  // keeps the fishing line in the water while mouse.down stays true.
  if ((input.mouse.clicked || input.mouse.down) && !input.mouse.acted) {
    input.mouse.acted = true;
    game.sfx.unlock();
    if (!p.startFishing(game)) p.act(game);
  }
  if (!input.mouse.down) input.mouse.acted = false;
}

function restart() {
  const fresh = makeRng(seed);
  game.rng = fresh;
  game.world = makeWorld(fresh);
  game.day = makeDayNight();
  game.player = makePlayer();
  game.creatures = makeCreatures(fresh);
  game.structs = makeStructures();
  game.stats = { fish: 0, foes: 0, gathered: 0 };
  game.fx.parts = [];
  game.fx.texts = [];
  game.state = 'playing';
  game.paused = false;
  game.craftOpen = false;
  game.updateCamera(true);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const rect = canvas.getBoundingClientRect();
  void rect;
  game.mouseWorld = {
    x: game.cam.x + game.input.mouse.x,
    y: game.cam.y + game.input.mouse.y,
  };
  if (!game.frozen) {
    handleInput();
    game.step(dt, false);
  }
  game.renderer.draw(game);
  game.input.endFrame();
  requestAnimationFrame(frame);
}

if (shotName) {
  applyShot(game, shotName);
  game.renderer.draw(game);
  game.updateCamera(true);
  game.renderer.draw(game);
}
requestAnimationFrame(frame);

window.__tidehollow = game;
