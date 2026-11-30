// Screen-space HUD: title, challenge plaque, part/tool rail, run badge and help.
import { TITLE, TAGLINE, COLORS, PARTS, TOOLS, HELP, VIEW } from './config.js';
import { RAIL, isOverRail, railMetrics } from './builder.js';
import { rounded } from './render.js';

export function drawUi(ctx, game) {
  const { builder, physics, yard } = game;
  drawTitle(ctx);
  drawChallenge(ctx, yard, physics.goal, physics.running);
  drawRail(ctx, builder);
  drawBadges(ctx, physics, builder);
  drawHelp(ctx);
  if (physics.goal?.done) drawWin(ctx, physics.goal);
  if (game.showHelp) drawHelpCard(ctx);
}

function drawTitle(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,14,22,0.82)';
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 2;
  rounded(ctx, 12, 10, 300, 62, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.cream;
  ctx.font = '700 28px Georgia, "Palatino Linotype", Palatino, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(TITLE, 24, 16);
  ctx.fillStyle = COLORS.brass;
  ctx.font = '16px Georgia, Palatino, serif';
  ctx.fillText(TAGLINE, 24, 46);
  ctx.restore();
}

function drawChallenge(ctx, yard, goal, running) {
  if (!yard) return;
  const text = yard.name + '  —  ' + yard.brief;
  ctx.font = '600 18px system-ui, sans-serif';
  const w = Math.min(640, ctx.measureText(text).width + 36);
  const x = (VIEW.width - w) / 2;
  ctx.fillStyle = 'rgba(28,20,16,0.88)';
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 2;
  rounded(ctx, x, 10, w, 54, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.goal;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('YARD  ' + (running ? 'RUNNING' : 'BUILD'), x + w / 2, 16);
  ctx.fillStyle = COLORS.cream;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(text, x + w / 2, 34);
}

function drawRail(ctx, builder) {
  const { x, y, w, row, cols, toolH, toolGap } = RAIL;
  const m = railMetrics();
  ctx.fillStyle = 'rgba(20,14,16,0.92)';
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 2;
  rounded(ctx, x, y, w, m.height, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.brass;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STOCK', x + w / 2, y + RAIL.header / 2);

  PARTS.forEach((part, i) => {
    const col = i % cols;
    const r = Math.floor(i / cols);
    const px = x + 6 + col * (w / 2);
    const py = m.partsY + r * row;
    const selected = builder.partId === part.id && builder.tool === 'place';
    ctx.fillStyle = selected ? 'rgba(212,160,86,0.28)' : 'rgba(243,230,200,0.05)';
    ctx.strokeStyle = selected ? COLORS.brass : 'rgba(212,160,86,0.35)';
    ctx.lineWidth = selected ? 2 : 1;
    rounded(ctx, px, py, w / 2 - 10, row - 6, 6);
    ctx.fill();
    ctx.stroke();
    drawPartIcon(ctx, part, px + (w / 2 - 10) / 2, py + 13);
    ctx.fillStyle = COLORS.cream;
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(part.name, px + (w / 2 - 10) / 2, py + 24);
  });

  ctx.fillStyle = COLORS.brass;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TOOLS', x + w / 2, m.toolsY - RAIL.toolsHeader / 2);
  TOOLS.forEach((tool, i) => {
    const ty = m.toolsY + i * (toolH + toolGap);
    const selected = builder.tool === tool.id;
    ctx.fillStyle = selected ? 'rgba(212,160,86,0.32)' : 'rgba(243,230,200,0.05)';
    ctx.strokeStyle = selected ? COLORS.brass : 'rgba(212,160,86,0.35)';
    ctx.lineWidth = selected ? 2 : 1;
    rounded(ctx, x + 8, ty, w - 16, toolH, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.cream;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tool.name, x + 18, ty + toolH / 2);
    ctx.fillStyle = COLORS.creamDim;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(tool.key, x + w - 20, ty + toolH / 2);
  });
}

function drawPartIcon(ctx, part, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = COLORS.cream;
  ctx.fillStyle = iconFill(part.material);
  ctx.lineWidth = 1.5;
  if (part.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const w = part.kind === 'spar' ? 22 : 14;
    const h = part.kind === 'spar' ? 5 : 10;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

function iconFill(material) {
  if (material === 'copper') return COLORS.copper;
  if (material === 'gum') return COLORS.gumLite;
  if (material === 'glass') return COLORS.glass;
  if (material === 'iron') return COLORS.ironLite;
  if (material === 'silk') return COLORS.ember;
  return COLORS.woodLite;
}

function drawBadges(ctx, physics, builder) {
  // Run badge, top right
  const running = physics.running;
  const label = running ? 'RUNNING  Space to pause' : 'BUILD  Space to run';
  ctx.font = '700 14px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 28;
  const x = VIEW.width - w - 14;
  ctx.fillStyle = running ? 'rgba(232,90,58,0.9)' : 'rgba(28,20,16,0.9)';
  ctx.strokeStyle = running ? COLORS.ember : COLORS.brass;
  ctx.lineWidth = 2;
  rounded(ctx, x, 10, w, 36, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.cream;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, 28);

  // status line under title, to the right of rail
  ctx.fillStyle = 'rgba(20,14,16,0.75)';
  rounded(ctx, 196, VIEW.height - 64, 720, 24, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.cream;
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(builder.status, 208, VIEW.height - 52);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20,14,16,0.88)';
  ctx.fillRect(0, VIEW.height - 32, VIEW.width, 32);
  ctx.fillStyle = COLORS.creamDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(HELP + '   H help', 16, VIEW.height - 16);
}

function drawWin(ctx, goal) {
  const text = 'YARD DONE  —  ' + (goal.why || 'Goal met.');
  ctx.font = '700 22px Georgia, Palatino, serif';
  const w = ctx.measureText(text).width + 48;
  const x = (VIEW.width - w) / 2;
  const y = 80;
  ctx.fillStyle = 'rgba(28,20,16,0.92)';
  ctx.strokeStyle = COLORS.goal;
  ctx.lineWidth = 3;
  rounded(ctx, x, y, w, 48, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.goal;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.width / 2, y + 24);
}

function drawHelpCard(ctx) {
  const w = 520, h = 340, x = (VIEW.width - w) / 2, y = (VIEW.height - h) / 2;
  ctx.fillStyle = 'rgba(20,14,16,0.96)';
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 2;
  rounded(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.cream;
  ctx.font = '700 24px Georgia, Palatino, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('How the yard works', VIEW.width / 2, y + 18);
  const lines = [
    'Pick stock on the left, click the yard to place it, R to rotate.',
    'Pin rivets two parts (or a part and the floor) so a build holds.',
    'Cord ties a slack line — hang a wreckorb or moor a liftglobe.',
    'Cogwheels spin when you Run. Sparkrockets need Ignite, then Run.',
    'Pane glass shatters under a hard hit. Emberkegs burst after a fuse.',
    'Each yard has a goal; Open Yard is free play. [ and ] change yards.',
    'Z undoes. Grab drags a live part. Cut removes a part or a line.',
  ];
  ctx.fillStyle = COLORS.creamDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  lines.forEach((line, i) => ctx.fillText(line, x + 28, y + 64 + i * 32));
  ctx.fillStyle = COLORS.brass;
  ctx.textAlign = 'center';
  ctx.fillText('Press H or Escape to close', VIEW.width / 2, y + h - 28);
}

export { isOverRail };
