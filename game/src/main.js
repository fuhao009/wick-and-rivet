// Boot, game loop, keyboard, camera and screenshot-mode handoff for Wick & Rivet.
import { PARTS, VIEW } from './config.js';
import { YARDS, setupYard, checkGoal, yardById } from './yards.js';
import { createPhysics, bindPhysicsEvents, stepPhysics, clearDynamics, restoreSnapshot } from './physics.js';
import { createCamera, panCamera, zoomCamera, screenToWorld, focusCamera } from './camera.js';
import { createInput, endInputFrame, keyHeld, keyDown, mouseHeld } from './input.js';
import { createBuilder, applyPointer, cyclePart, selectPart, selectTool, rotateGhost, pushUndo } from './builder.js';
import { createAudio } from './audio.js';
import { createFx, burst, trail, stepFx } from './fx.js';
import { drawWorld } from './render.js';
import { drawUi } from './ui.js';
import { parseShotQuery, applyShotMode } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
}

const physics = createPhysics();
const camera = createCamera();
const input = createInput(canvas);
const builder = createBuilder();
const audio = createAudio();
const fx = createFx();

const game = {
  canvas, ctx, physics, camera, input, builder, audio, fx,
  view: VIEW,
  yard: YARDS[0],
  yardIndex: 0,
  showHelp: false,
  pointerWorld: { x: 0, y: 0 },
  hooks: {},
  shotMode: null,
};

game.hooks = {
  onImpact(pair, force) {
    if (force < 3.5) return;
    const p = pair.collision?.supports?.[0] || pair.bodyA.position;
    burst(fx, p.x, p.y, { count: Math.min(18, 6 + force), color: '#cbb892', speed: 80 + force * 8, size: 2.8, life: 0.4 });
    if (force > 6) audio.impact(force);
  },
  onBreak(body) {
    burst(fx, body.position.x, body.position.y, { count: 22, color: '#9ad4d4', speed: 220, size: 3, life: 0.5, spark: true });
    audio.break();
  },
  onBoom(x, y) {
    burst(fx, x, y, { count: 40, color: '#ff6a2a', speed: 380, size: 5, life: 0.7, lift: 80 });
    burst(fx, x, y, { count: 18, color: '#ffd080', speed: 260, size: 3, life: 0.45, spark: true, gravity: 200 });
    audio.boom();
  },
  onThrust(body) {
    const tx = body.position.x - Math.sin(body.angle) * 36;
    const ty = body.position.y + Math.cos(body.angle) * 36;
    trail(fx, tx, ty, -Math.sin(body.angle) * 40, Math.cos(body.angle) * 40, '#ffb040', 5);
  },
  onIgnite(body) {
    burst(fx, body.position.x, body.position.y, { count: 10, color: '#ffb040', speed: 120, size: 2.5, life: 0.3, spark: true });
  },
  onPlace() {},
};

bindPhysicsEvents(physics, game.hooks);

function loadYard(index, clearOnly = false) {
  game.yardIndex = (index + YARDS.length) % YARDS.length;
  game.yard = YARDS[game.yardIndex];
  setupYard(physics, game.yard.id);
  physics.running = false;
  builder.undo = [];
  builder.pinFrom = null;
  builder.status = game.yard.brief + '  ' + game.yard.hint;
  focusCamera(camera, 1000, 900, 0.95);
  statusEl.textContent = `${game.yard.name}: ${game.yard.brief}`;
}

const shot = parseShotQuery();
if (shot) {
  applyShotMode(game, shot);
  game.yard = yardById(physics.yardId);
  game.yardIndex = YARDS.findIndex((y) => y.id === physics.yardId);
  statusEl.textContent = builder.status;
} else {
  loadYard(0);
}

fitCanvas();

function toggleRun() {
  physics.running = !physics.running;
  if (physics.running) {
    audio.run();
    builder.status = 'Yard running. Space pauses. Grab, cut or ignite while it moves.';
  } else {
    audio.pause();
    builder.status = 'Paused. Build, pin, or press Space to run again.';
  }
}

function undo() {
  const snap = builder.undo.pop();
  if (!snap) {
    builder.status = 'Nothing to undo.';
    return;
  }
  restoreSnapshot(physics, snap);
  builder.pinFrom = null;
  builder.status = 'Undid the last change.';
}

function handleKeys() {
  if (keyDown(input, ' ') || keyDown(input, 'Spacebar')) toggleRun();
  if (keyDown(input, 'h') || keyDown(input, 'H') || keyDown(input, '?')) game.showHelp = !game.showHelp;
  if (keyDown(input, 'Escape')) game.showHelp = false;
  if (keyDown(input, 'r')) rotateGhost(builder, 1);
  if (keyDown(input, 'q')) cyclePart(builder, -1);
  if (keyDown(input, 'e')) cyclePart(builder, 1);
  if (keyDown(input, 'p')) selectTool(builder, 'pin');
  if (keyDown(input, 'c')) selectTool(builder, 'cord');
  if (keyDown(input, 'g')) selectTool(builder, 'grab');
  if (keyDown(input, 'x') || keyDown(input, 'Backspace')) selectTool(builder, 'cut');
  if (keyDown(input, 'f')) selectTool(builder, 'ignite');
  if (keyDown(input, 'Tab')) selectTool(builder, 'place');
  if (keyDown(input, 'z') && (keyHeld(input, 'Control') || keyHeld(input, 'Meta') || true)) {
    // Z always undoes in this yard (Ctrl+Z also).
    if (keyDown(input, 'z')) undo();
  }
  if (keyDown(input, '[')) loadYard(game.yardIndex - 1);
  if (keyDown(input, ']')) loadYard(game.yardIndex + 1);
  for (const part of PARTS) {
    if (part.key && keyDown(input, part.key)) selectPart(builder, part.id);
  }
  if (keyHeld(input, 'a') || keyHeld(input, 'ArrowLeft')) panCamera(camera, -14, 0);
  if (keyHeld(input, 'd') || keyHeld(input, 'ArrowRight')) panCamera(camera, 14, 0);
  if (keyHeld(input, 'w') || keyHeld(input, 'ArrowUp')) panCamera(camera, 0, -14);
  if (keyHeld(input, 's') || keyHeld(input, 'ArrowDown')) panCamera(camera, 0, 14);
}

function handleCameraMouse() {
  if (mouseHeld(input, 2) || mouseHeld(input, 1) || (mouseHeld(input, 0) && keyHeld(input, ' '))) {
    // right or middle drag pans; avoid fighting placement — only button 1/2
  }
  if (mouseHeld(input, 2) || mouseHeld(input, 1)) {
    panCamera(camera, -input.mouse.dx, -input.mouse.dy);
  }
  if (input.wheel) {
    const factor = input.wheel > 0 ? 0.92 : 1.08;
    zoomCamera(camera, factor, input.mouse.x, input.mouse.y, VIEW);
  }
}

let acc = 0;
let last = performance.now();
const STEP = 1 / 60;

function frame(now) {
  const raw = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.pointerWorld = screenToWorld(camera, input.mouse.x, input.mouse.y, VIEW);

  if (!game.showHelp) {
    handleKeys();
    handleCameraMouse();
    applyPointer(game, input);
  } else if (keyDown(input, 'h') || keyDown(input, 'Escape') || keyDown(input, '?')) {
    game.showHelp = false;
  }

  if (keyDown(input, 'm')) audio.muted = !audio.muted;
  if (input.pressed) audio.resume();

  if (!game.shotFrozen && (physics.running || physics.grab)) {
    const wasRunning = physics.running;
    physics.running = true; // forces and motors apply while a grab is held
    acc += raw;
    while (acc >= STEP) {
      stepPhysics(physics, STEP, game.hooks);
      stepFx(fx, STEP);
      acc -= STEP;
    }
    physics.running = wasRunning;
    const goal = checkGoal(physics);
    if (goal?.done && !goal.announced) {
      goal.announced = true;
      audio.win();
      builder.status = goal.why;
      statusEl.textContent = `${game.yard.name} done: ${goal.why}`;
    }
  } else {
    acc = 0;
    stepFx(fx, raw * 0.4);
  }

  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawWorld(ctx, game);
  drawUi(ctx, game);

  endInputFrame(input);
  requestAnimationFrame(frame);
}

window.addEventListener('resize', fitCanvas);
requestAnimationFrame(frame);
window.__wickRivet = game;
