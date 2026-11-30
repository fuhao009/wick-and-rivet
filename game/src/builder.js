// Build tools: place, pin, cord, grab, cut, ignite, undo, and toolbar picking.
import { PARTS, TOOLS, partById, VIEW } from './config.js';
import {
  spawnPart, addPin, addCord, bodyAt, jointNear, startGrab, moveGrab, endGrab,
  removeBody, removeJoint, igniteBody, snapshotBodies, snapshotJoints, worldToLocal,
} from './physics.js';
import { screenToWorld } from './camera.js';

export const RAIL = { x: 12, y: 74, w: 168, row: 50, cols: 2, header: 20, toolsHeader: 18, toolH: 28, toolGap: 4 };

export function createBuilder() {
  return {
    tool: 'place',
    partId: 'block',
    angle: 0,
    pinFrom: null,
    status: 'Choose a part, then click the yard to place it.',
    undo: [],
    overUi: false,
  };
}

export function cyclePart(builder, dir) {
  const i = PARTS.findIndex((p) => p.id === builder.partId);
  const next = PARTS[(i + dir + PARTS.length) % PARTS.length];
  builder.partId = next.id;
  builder.tool = 'place';
  builder.status = `${next.name}: ${next.hint}`;
}

export function selectPart(builder, id) {
  builder.partId = id;
  builder.tool = 'place';
  const spec = partById(id);
  builder.status = `${spec.name}: ${spec.hint}`;
}

export function selectTool(builder, id) {
  builder.tool = id;
  builder.pinFrom = null;
  endGrabIfAny.pending = true;
  const tool = TOOLS.find((t) => t.id === id);
  builder.status = tool ? `${tool.name}: ${tool.hint}` : builder.status;
}

export function railMetrics() {
  const partH = Math.ceil(PARTS.length / RAIL.cols) * RAIL.row;
  const partsY = RAIL.y + RAIL.header;
  const toolsY = partsY + partH + RAIL.toolsHeader;
  const toolsH = TOOLS.length * (RAIL.toolH + RAIL.toolGap);
  const height = RAIL.header + partH + RAIL.toolsHeader + toolsH + 10;
  return { partsY, partH, toolsY, toolsH, height };
}

function hitRail(mx, my) {
  const { x, w, row, cols, toolH, toolGap } = RAIL;
  if (mx < x || mx > x + w) return null;
  const m = railMetrics();
  if (my >= m.partsY && my <= m.partsY + m.partH) {
    const col = mx < x + w / 2 ? 0 : 1;
    const r = Math.floor((my - m.partsY) / row);
    const i = r * cols + col;
    if (i >= 0 && i < PARTS.length) return { kind: 'part', id: PARTS[i].id };
  }
  for (let i = 0; i < TOOLS.length; i++) {
    const ty = m.toolsY + i * (toolH + toolGap);
    if (my >= ty && my <= ty + toolH && mx >= x && mx <= x + w) {
      return { kind: 'tool', id: TOOLS[i].id };
    }
  }
  return null;
}

export function railHit(mx, my) {
  return hitRail(mx, my);
}

export function isOverRail(mx, my) {
  const m = railMetrics();
  return mx >= RAIL.x && mx <= RAIL.x + RAIL.w && my >= RAIL.y - 8 && my <= RAIL.y + m.height + 8;
}

export function applyPointer(game, input) {
  const { builder, physics, camera, audio, hooks } = game;
  const mx = input.mouse.x;
  const my = input.mouse.y;
  const world = screenToWorld(camera, mx, my, VIEW);
  builder.overUi = isOverRail(mx, my) || my < 78 || my > VIEW.height - 36;

  if (input.pressed & 1) {
    const hit = hitRail(mx, my);
    if (hit) {
      if (hit.kind === 'part') selectPart(builder, hit.id);
      else selectTool(builder, hit.id);
      audio.place();
      return;
    }
    if (my < 74) return;
    handleYardDown(game, world.x, world.y);
  }

  if (builder.tool === 'grab' && physics.grab) {
    moveGrab(physics, world.x, world.y);
  }

  if (input.released & 1) {
    if (physics.grab) endGrab(physics);
  }
}

function handleYardDown(game, x, y) {
  const { builder, physics, audio, hooks } = game;
  const tool = builder.tool;
  if (tool === 'place') {
    pushUndo(builder, physics);
    const body = spawnPart(physics, builder.partId, x, y, builder.angle);
    audio.place();
    hooks?.onPlace?.(body);
    builder.status = `Placed ${body.yard.name}. Pin it, or press Space to run.`;
    return;
  }
  if (tool === 'pin' || tool === 'cord') {
    const body = bodyAt(physics, x, y, false) || groundBody(physics, x, y);
    if (!body) {
      builder.status = 'Click a part or the floor.';
      return;
    }
    if (!builder.pinFrom) {
      builder.pinFrom = { body, x, y };
      builder.status = tool === 'pin' ? 'Click a second part to rivet.' : 'Click the other end of the cord.';
      return;
    }
    const a = builder.pinFrom;
    if (a.body === body && tool === 'pin') {
      builder.status = 'Pick two different parts, or a part and the floor.';
      return;
    }
    pushUndo(builder, physics);
    if (tool === 'pin') addPin(physics, a.body, body, (a.x + x) / 2, (a.y + y) / 2);
    else addCord(physics, a.body, body, a.x, a.y, x, y);
    builder.pinFrom = null;
    audio.pin();
    builder.status = tool === 'pin' ? 'Pinned. Structures hold when riveted.' : 'Cord tied.';
    return;
  }
  if (tool === 'grab') {
    const body = bodyAt(physics, x, y, true);
    if (body) startGrab(physics, body, x, y);
    return;
  }
  if (tool === 'cut') {
    const joint = jointNear(physics, x, y, 12);
    const body = bodyAt(physics, x, y, true);
    if (joint || body) {
      pushUndo(builder, physics);
      if (joint && (!body || jointNear(physics, x, y, 8))) removeJoint(physics, joint);
      else removeBody(physics, body);
      audio.cut();
      builder.status = 'Cut away.';
    }
    return;
  }
  if (tool === 'ignite') {
    const body = bodyAt(physics, x, y, true);
    if (body && igniteBody(physics, body, hooks)) {
      audio.ignite();
      builder.status = body.yard.explosive ? 'Fuse lit.' : 'Rocket lit. Press Space to run.';
    } else {
      builder.status = 'Ignite a sparkrocket or emberkeg.';
    }
  }
}

function groundBody(physics, x, y) {
  const body = bodyAt(physics, x, y, false);
  if (body) return body;
  const hits = window.Matter.Query.point(physics.scenery, { x, y });
  if (hits.length) return hits[0];
  // Near the deck or a scenery box: allow an anchor pin.
  let best = null, bestD = 28;
  for (const s of physics.scenery) {
    const b = s.bounds;
    const cx = Math.max(b.min.x, Math.min(b.max.x, x));
    const cy = Math.max(b.min.y, Math.min(b.max.y, y));
    const d = Math.hypot(x - cx, y - cy);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

export function pushUndo(builder, physics) {
  builder.undo.push({
    bodies: snapshotBodies(physics),
    joints: snapshotJoints(physics),
    yardId: physics.yardId,
  });
  if (builder.undo.length > 24) builder.undo.shift();
}

export function rotateGhost(builder, dir) {
  builder.angle += dir * (Math.PI / 12);
}

const endGrabIfAny = { pending: false };

export { worldToLocal };
