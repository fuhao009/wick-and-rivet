// World-space drawing: dusk yard, materials, joints, goals, ghost and motion cues.
import { COLORS, WORLD, partById } from './config.js';
import { cameraToScreen } from './camera.js';
import { jointWorldEnds, localToWorld } from './physics.js';
import { drawFx } from './fx.js';

export function drawWorld(ctx, game) {
  const { camera, physics, fx, view } = game;
  ctx.save();
  ctx.translate(view.width / 2, view.height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  drawSky(ctx);
  drawBackdrop(ctx);
  drawWater(ctx, physics.goal);
  drawGround(ctx);
  drawGoal(ctx, physics);
  drawJoints(ctx, physics);
  const bodies = window.Matter.Composite.allBodies(physics.world);
  bodies.sort((a, b) => (a.yard?.lift ? 1 : 0) - (b.yard?.lift ? 1 : 0));
  for (const body of bodies) {
    if (body.yard?.scenery || body.label === 'floor' || body.label === 'wall' || body.label === 'bench' || body.label === 'dock' || body.label === 'shelf' || body.label === 'upright' || body.label === 'post' || body.label === 'ramp' || body.label === 'ramp-base') {
      drawSceneryBody(ctx, body);
    } else {
      drawPart(ctx, body);
      drawMotionCue(ctx, body);
    }
  }
  drawFx(ctx, fx);
  if (game.pointerWorld) drawGhostAt(ctx, game, game.pointerWorld.x, game.pointerWorld.y);
  drawPinPreview(ctx, game);
  ctx.restore();
}

function drawSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.floorY + 80);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.45, COLORS.skyMid);
  g.addColorStop(0.78, COLORS.skyLow);
  g.addColorStop(1, COLORS.skyGlow);
  ctx.fillStyle = g;
  ctx.fillRect(-400, -400, WORLD.width + 800, WORLD.height + 800);
  // sun disc
  const sg = ctx.createRadialGradient(2100, 380, 10, 2100, 380, 280);
  sg.addColorStop(0, 'rgba(255,210,120,0.95)');
  sg.addColorStop(0.3, 'rgba(232,120,60,0.45)');
  sg.addColorStop(1, 'rgba(232,120,60,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(2100, 380, 280, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackdrop(ctx) {
  // distant workshop sheds
  ctx.fillStyle = 'rgba(20,10,16,0.55)';
  const sheds = [
    [80, 820, 260, 360], [400, 880, 180, 300], [2000, 800, 300, 380], [2360, 860, 220, 320],
  ];
  for (const [x, y, w, h] of sheds) {
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(40,20,24,0.5)';
    ctx.fillRect(x + 20, y + 40, 36, 50);
    ctx.fillRect(x + w - 60, y + 40, 36, 50);
    ctx.fillStyle = 'rgba(20,10,16,0.55)';
  }
  // hanging yard lamps
  for (const x of [240, 560, 1880, 2300]) {
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 200);
    ctx.lineTo(x, 520);
    ctx.stroke();
    const glow = ctx.createRadialGradient(x, 560, 4, x, 560, 90);
    glow.addColorStop(0, 'rgba(255,190,80,0.85)');
    glow.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, 560, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.copper;
    ctx.fillRect(x - 8, 540, 16, 28);
  }
}

function drawWater(ctx, goal) {
  if (!goal?.water) return;
  const { x0, x1, y } = goal.water;
  const g = ctx.createLinearGradient(0, y - 40, 0, y + 80);
  g.addColorStop(0, 'rgba(46,106,116,0.0)');
  g.addColorStop(0.3, 'rgba(28,58,74,0.85)');
  g.addColorStop(1, 'rgba(12,30,40,0.95)');
  ctx.fillStyle = g;
  ctx.fillRect(x0, y - 10, x1 - x0, 200);
  ctx.strokeStyle = 'rgba(180,230,230,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = x0; x < x1; x += 16) {
    const yy = y + Math.sin(x * 0.05) * 3;
    if (x === x0) ctx.moveTo(x, yy);
    else ctx.lineTo(x, yy);
  }
  ctx.stroke();
}

function drawGround(ctx) {
  // brick foundation and timber deck
  ctx.fillStyle = COLORS.brick;
  ctx.fillRect(-400, WORLD.floorY, WORLD.width + 800, 400);
  ctx.fillStyle = COLORS.mortar;
  for (let y = WORLD.floorY + 16; y < WORLD.floorY + 400; y += 18) {
    ctx.fillRect(-400, y, WORLD.width + 800, 2);
  }
  for (let i = 0; i < 80; i++) {
    const x = -400 + i * 48 + ((Math.floor((WORLD.floorY + 16) / 18) + i) % 2) * 24;
    ctx.fillRect(x, WORLD.floorY, 2, 400);
  }
  // deck boards
  ctx.fillStyle = COLORS.timber;
  ctx.fillRect(-400, WORLD.floorY - 18, WORLD.width + 800, 22);
  ctx.fillStyle = COLORS.woodDark;
  for (let x = 0; x < WORLD.width; x += 56) {
    ctx.fillRect(x, WORLD.floorY - 18, 2, 22);
  }
}

function drawSceneryBody(ctx, body) {
  if (body.label === 'wall' || body.label === 'floor') return;
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  const bounds = body.bounds;
  // approximate size from vertices
  const { w, h } = sizeOf(body);
  ctx.fillStyle = body.label === 'upright' || body.label === 'post' ? COLORS.brickLite : COLORS.wood;
  ctx.strokeStyle = COLORS.woodDark;
  ctx.lineWidth = 3;
  rounded(ctx, -w / 2, -h / 2, w, h, 4);
  ctx.fill();
  ctx.stroke();
  // plank lines
  ctx.strokeStyle = 'rgba(40,20,16,0.35)';
  ctx.lineWidth = 1;
  for (let x = -w / 2 + 10; x < w / 2; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, -h / 2 + 2);
    ctx.lineTo(x, h / 2 - 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGoal(ctx, physics) {
  const goal = physics.goal;
  if (!goal) return;
  if (goal.kind === 'lamp-rise') {
    ctx.strokeStyle = COLORS.goal;
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(goal.railX0, goal.railY);
    ctx.lineTo(goal.railX1, goal.railY);
    ctx.stroke();
    ctx.setLineDash([]);
    plaque(ctx, (goal.railX0 + goal.railX1) / 2, goal.railY - 22, 'GILT RAIL');
  }
  if (goal.kind === 'the-cut' && goal.dock) {
    const d = goal.dock;
    const x = (d.x0 + d.x1) / 2;
    lampPost(ctx, x, WORLD.floorY - 30);
    plaque(ctx, x, WORLD.floorY - 210, 'FAR DOCK');
  }
  if (goal.kind === 'hoop-run' && goal.hoop) {
    const h = goal.hoop;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.strokeStyle = COLORS.copper;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(0, 0, h.r, h.r * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = COLORS.copperLite;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    plaque(ctx, h.x, h.y - h.r - 16, 'HOOP');
  }
  if (goal.kind === 'crate-fall') {
    plaque(ctx, 1500, WORLD.floorY - 520, 'CLEAR THE SHELF');
  }
}

function lampPost(ctx, x, y) {
  ctx.fillStyle = COLORS.iron;
  ctx.fillRect(x - 5, y - 160, 10, 160);
  const glow = ctx.createRadialGradient(x, y - 170, 4, x, y - 170, 80);
  glow.addColorStop(0, 'rgba(255,200,80,0.9)');
  glow.addColorStop(1, 'rgba(255,160,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 170, 80, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath();
  ctx.arc(x, y - 170, 10, 0, Math.PI * 2);
  ctx.fill();
}

function plaque(ctx, x, y, text) {
  ctx.font = '700 16px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(28,20,16,0.82)';
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 2;
  rounded(ctx, x - w / 2, y - 12, w, 24, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.goal;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

function drawJoints(ctx, physics) {
  for (const joint of physics.joints) {
    const { a, b } = jointWorldEnds(joint);
    if (joint.yard?.kind === 'cord') {
      ctx.strokeStyle = '#cbb892';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 + 10;
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.stroke();
      ctx.fillStyle = COLORS.brass;
      ctx.beginPath(); ctx.arc(a.x, a.y, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (joint.yard?.kind === 'grab') {
      ctx.strokeStyle = 'rgba(232,193,90,0.7)';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = COLORS.brass;
      ctx.strokeStyle = COLORS.brassDark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc((a.x + b.x) / 2, (a.y + b.y) / 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

function drawPart(ctx, body) {
  const tag = body.yard;
  if (!tag) return;
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  if (tag.kind === 'circle' && tag.lift) drawGlobe(ctx, tag);
  else if (tag.kind === 'circle') drawWheelOrOrb(ctx, tag, body);
  else if (tag.kind === 'rocket') drawRocket(ctx, tag);
  else if (tag.kind === 'keg') drawKeg(ctx, tag);
  else if (tag.kind === 'lantern') drawLantern(ctx, tag);
  else if (tag.kind === 'heart') drawHeart(ctx, tag);
  else drawBox(ctx, tag, body);
  ctx.restore();
}

function sizeOf(body) {
  const tag = body.yard;
  if (tag?.w && tag?.h) return { w: tag.w, h: tag.h };
  const xs = body.vertices.map((v) => v.x - body.position.x);
  const ys = body.vertices.map((v) => v.y - body.position.y);
  // unrotate roughly by using bounds axis-aligned after rotate inverse is hard; use max extent
  let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
  const c = Math.cos(-body.angle), s = Math.sin(-body.angle);
  for (const v of body.vertices) {
    const dx = v.x - body.position.x, dy = v.y - body.position.y;
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    if (lx < minx) minx = lx; if (lx > maxx) maxx = lx;
    if (ly < miny) miny = ly; if (ly > maxy) maxy = ly;
  }
  return { w: Math.max(8, maxx - minx), h: Math.max(8, maxy - miny) };
}

function drawBox(ctx, tag, body) {
  const { w, h } = sizeOf(body);
  const pal = palette(tag.material);
  ctx.fillStyle = pal.fill;
  ctx.strokeStyle = pal.edge;
  ctx.lineWidth = 3;
  rounded(ctx, -w / 2, -h / 2, w, h, tag.material === 'gum' ? 8 : 4);
  ctx.fill();
  if (tag.material === 'wood') {
    ctx.strokeStyle = 'rgba(50,24,12,0.35)';
    ctx.lineWidth = 1;
    for (let y = -h / 2 + 6; y < h / 2; y += 7) {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 4, y + Math.sin(y) * 1.2);
      ctx.lineTo(w / 2 - 4, y);
      ctx.stroke();
    }
  } else if (tag.material === 'copper') {
    ctx.fillStyle = pal.lite;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w * 0.45, 5);
    ctx.globalAlpha = 1;
    ctx.fillStyle = COLORS.brassDark;
    const step = 18;
    for (let x = -w / 2 + 8; x < w / 2 - 4; x += step) {
      for (let y = -h / 2 + 8; y < h / 2 - 4; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (tag.material === 'glass') {
    ctx.fillStyle = 'rgba(200,255,255,0.35)';
    ctx.fillRect(-w / 2 + 4, -h / 2 + 4, w * 0.35, h * 0.3);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(-w / 4, -h / 2 + 6);
    ctx.lineTo(w / 2 - 6, h / 4);
    ctx.stroke();
    if (tag.stress > 8) {
      ctx.strokeStyle = 'rgba(20,20,30,0.45)';
      ctx.beginPath();
      ctx.moveTo(-w / 4, -h / 4);
      ctx.lineTo(w / 5, h / 3);
      ctx.lineTo(w / 3, -h / 5);
      ctx.stroke();
    }
  } else if (tag.material === 'gum') {
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 4;
    rounded(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 6);
    ctx.stroke();
  }
  ctx.strokeStyle = pal.edge;
  ctx.lineWidth = 3;
  rounded(ctx, -w / 2, -h / 2, w, h, tag.material === 'gum' ? 8 : 4);
  ctx.stroke();
}

function drawWheelOrOrb(ctx, tag, body) {
  const r = tag.r || 26;
  if (tag.part === 'orb') {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r);
    g.addColorStop(0, COLORS.ironLite);
    g.addColorStop(1, COLORS.iron);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a1c20';
    ctx.lineWidth = 3;
    ctx.stroke();
    return;
  }
  ctx.fillStyle = COLORS.copper;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.copperDark;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = COLORS.copperLite;
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5));
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  // motion blur ticks when spinning
  if (Math.abs(body.angularVelocity) > 0.6) {
    ctx.strokeStyle = 'rgba(232,168,104,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = i * 0.3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, a, a + 0.2);
      ctx.stroke();
    }
  }
}

function drawGlobe(ctx, tag) {
  const r = tag.r || 36;
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 4, 0, 0, r);
  g.addColorStop(0, 'rgba(255,230,180,0.95)');
  g.addColorStop(0.55, 'rgba(232,120,60,0.85)');
  g.addColorStop(1, 'rgba(140,40,30,0.9)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,20,16,0.6)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 8 + Math.abs(i) * 2, r - 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.copper;
  ctx.fillRect(-5, r - 2, 10, 10);
  const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.6);
  glow.addColorStop(0, 'rgba(255,160,60,0.0)');
  glow.addColorStop(0.6, 'rgba(255,140,40,0.18)');
  glow.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawRocket(ctx, tag) {
  const w = tag.w || 28, h = tag.h || 70;
  ctx.fillStyle = COLORS.copper;
  ctx.beginPath();
  ctx.moveTo(0, -h / 2);
  ctx.lineTo(w / 2, -h / 6);
  ctx.lineTo(w / 2, h / 2 - 8);
  ctx.lineTo(0, h / 2 - 2);
  ctx.lineTo(-w / 2, h / 2 - 8);
  ctx.lineTo(-w / 2, -h / 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.copperDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.brass;
  ctx.fillRect(-6, -h / 6, 12, h / 3);
  // fins
  ctx.fillStyle = COLORS.copperDark;
  ctx.beginPath(); ctx.moveTo(w / 2, h / 6); ctx.lineTo(w / 2 + 10, h / 2); ctx.lineTo(w / 2, h / 2 - 8); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-w / 2, h / 6); ctx.lineTo(-w / 2 - 10, h / 2); ctx.lineTo(-w / 2, h / 2 - 8); ctx.fill();
  if (tag.ignited) {
    const flame = ctx.createLinearGradient(0, h / 2, 0, h / 2 + 38);
    flame.addColorStop(0, 'rgba(255,240,180,0.95)');
    flame.addColorStop(0.4, 'rgba(255,120,40,0.85)');
    flame.addColorStop(1, 'rgba(255,40,0,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-8, h / 2 - 2);
    ctx.lineTo(0, h / 2 + 28 + Math.random() * 12);
    ctx.lineTo(8, h / 2 - 2);
    ctx.fill();
  }
}

function drawKeg(ctx, tag) {
  const w = tag.w || 40, h = tag.h || 50;
  ctx.fillStyle = COLORS.wood;
  rounded(ctx, -w / 2, -h / 2, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.woodDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = COLORS.ironLite;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-w / 2, -h / 4); ctx.lineTo(w / 2, -h / 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-w / 2, h / 4); ctx.lineTo(w / 2, h / 4); ctx.stroke();
  ctx.fillStyle = COLORS.ember;
  ctx.fillRect(-3, -h / 2 - 8, 6, 10);
  if (tag.ignited) {
    ctx.fillStyle = COLORS.wick;
    ctx.beginPath();
    ctx.arc(0, -h / 2 - 10, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLantern(ctx, tag) {
  const w = tag.w || 28, h = tag.h || 40;
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 70);
  glow.addColorStop(0, 'rgba(255,200,80,0.85)');
  glow.addColorStop(0.4, 'rgba(255,150,40,0.25)');
  glow.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.copper;
  ctx.fillRect(-w / 2, -h / 2, w, 8);
  ctx.fillRect(-w / 2, h / 2 - 8, w, 8);
  ctx.fillRect(-3, -h / 2 - 8, 6, 10);
  ctx.fillStyle = 'rgba(255,210,120,0.75)';
  ctx.fillRect(-w / 2 + 3, -h / 2 + 8, w - 6, h - 16);
  ctx.strokeStyle = COLORS.copperDark;
  ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2 + 3, -h / 2 + 8, w - 6, h - 16);
  ctx.beginPath();
  ctx.moveTo(0, -h / 2 + 8);
  ctx.lineTo(0, h / 2 - 8);
  ctx.stroke();
}

function drawHeart(ctx, tag) {
  const w = tag.w || 44, h = tag.h || 44;
  ctx.fillStyle = COLORS.copper;
  rounded(ctx, -w / 2, -h / 2, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.copperDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.copperLite;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
    ctx.stroke();
  }
}

function drawMotionCue(ctx, body) {
  const spd = Math.hypot(body.velocity.x, body.velocity.y);
  if (spd < 2.2) return;
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.strokeStyle = 'rgba(243,230,200,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-body.velocity.x * 3.2, -body.velocity.y * 3.2);
  ctx.stroke();
  ctx.restore();
}

function drawGhost(ctx, game) {
  const { builder, input, camera } = game;
  if (builder.tool !== 'place' || builder.overUi) return;
  const { x, y } = { x: 0, y: 0 };
  // world coords of pointer already stored? use last world via input + camera in caller
}

export function drawGhostAt(ctx, game, wx, wy) {
  const { builder } = game;
  if (builder.tool !== 'place' || builder.overUi) return;
  const spec = partById(builder.partId);
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(builder.angle);
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = COLORS.cream;
  ctx.fillStyle = 'rgba(243,230,200,0.15)';
  ctx.lineWidth = 2;
  if (spec.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, spec.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const w = spec.w || 40, h = spec.h || 40;
    rounded(ctx, -w / 2, -h / 2, w, h, 4);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPinPreview(ctx, game) {
  const from = game.builder.pinFrom;
  if (!from) return;
  const { input, camera, view } = game;
  // pointer world is computed in ui/main; here use stored lastWorld
  const to = game.pointerWorld;
  if (!to) return;
  ctx.strokeStyle = game.builder.tool === 'cord' ? '#cbb892' : COLORS.brass;
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath();
  ctx.arc(from.x, from.y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function palette(material) {
  if (material === 'copper') return { fill: COLORS.copper, edge: COLORS.copperDark, lite: COLORS.copperLite };
  if (material === 'gum') return { fill: COLORS.gum, edge: '#1c1a1a', lite: COLORS.gumLite };
  if (material === 'glass') return { fill: 'rgba(126,200,200,0.55)', edge: COLORS.glassDark, lite: '#d0ffff' };
  if (material === 'iron') return { fill: COLORS.iron, edge: '#1a1c20', lite: COLORS.ironLite };
  return { fill: COLORS.wood, edge: COLORS.woodDark, lite: COLORS.woodLite };
}

function rounded(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export { rounded, plaque };
