// Matter.js world, part factory, pins, cords, motors, lift, thrust and blasts.
import { MATERIALS, PARTS, WORLD, partById } from './config.js';

const { Engine, World, Bodies, Body, Composite, Constraint, Events, Query, Vertices } = window.Matter;

let nextId = 1;

export function createPhysics() {
  const engine = Engine.create({
    gravity: { x: 0, y: 1.05 },
    enableSleeping: true,
  });
  engine.positionIterations = 12;
  engine.velocityIterations = 10;
  engine.constraintIterations = 6;
  const world = engine.world;
  const physics = {
    engine,
    world,
    playerBodies: [],
    scenery: [],
    joints: [],
    grab: null,
    running: false,
    listenersBound: false,
  };
  return physics;
}

export function bindPhysicsEvents(physics, hooks) {
  if (physics.listenersBound) return;
  physics.listenersBound = true;
  Events.on(physics.engine, 'collisionStart', (event) => {
    for (const pair of event.pairs) {
      const force = pair.collision.depth * 8 + Math.hypot(
        pair.bodyA.velocity.x - pair.bodyB.velocity.x,
        pair.bodyA.velocity.y - pair.bodyB.velocity.y,
      );
      hooks.onImpact?.(pair, force);
      maybeBreak(physics, pair.bodyA, force, hooks);
      maybeBreak(physics, pair.bodyB, force, hooks);
    }
  });
}

function maybeBreak(physics, body, force, hooks) {
  const tag = body.yard;
  if (!tag || !tag.breakable || body.isStatic) return;
  tag.stress = (tag.stress ?? 0) + force;
  if (force > 11 || tag.stress > 28) {
    hooks.onBreak?.(body);
    removeBody(physics, body);
  }
}

export function clearDynamics(physics) {
  for (const body of [...physics.playerBodies]) removeBody(physics, body);
  physics.playerBodies.length = 0;
  physics.joints.length = 0;
  physics.grab = null;
}

export function resetWorld(physics) {
  Composite.clear(physics.world, false, true);
  physics.playerBodies = [];
  physics.scenery = [];
  physics.joints = [];
  physics.grab = null;
}

export function addStaticBox(physics, x, y, w, h, tag = 'scenery') {
  const body = Bodies.rectangle(x, y, w, h, {
    isStatic: true,
    friction: 0.8,
    frictionStatic: 1,
    restitution: 0.05,
    label: tag,
  });
  body.yard = { kind: tag, scenery: true, material: 'wood' };
  Composite.add(physics.world, body);
  physics.scenery.push(body);
  return body;
}

export function addStaticPoly(physics, verts, tag = 'scenery') {
  const body = Bodies.fromVertices(0, 0, [verts], {
    isStatic: true,
    friction: 0.8,
    label: tag,
  }, true);
  if (!body) return null;
  body.yard = { kind: tag, scenery: true, material: 'wood' };
  Composite.add(physics.world, body);
  physics.scenery.push(body);
  return body;
}

export function addWallsAndFloor(physics, floorY = WORLD.floorY) {
  const thick = 120;
  addStaticBox(physics, WORLD.width / 2, floorY + thick / 2, WORLD.width + 800, thick, 'floor');
  addStaticBox(physics, -thick / 2, WORLD.height / 2, thick, WORLD.height + 400, 'wall');
  addStaticBox(physics, WORLD.width + thick / 2, WORLD.height / 2, thick, WORLD.height + 400, 'wall');
}

export function spawnPart(physics, partOrId, x, y, angle = 0, extra = {}) {
  const spec = typeof partOrId === 'string' ? partById(partOrId) : partOrId;
  const mat = MATERIALS[spec.material] ?? MATERIALS.wood;
  const options = {
    density: mat.density,
    friction: mat.friction,
    frictionStatic: mat.frictionStatic,
    restitution: mat.restitution,
    frictionAir: mat.air,
    angle,
    label: spec.id,
    sleepThreshold: 60,
  };
  let body;
  if (spec.kind === 'circle') {
    body = Bodies.circle(x, y, spec.r, options);
  } else if (spec.kind === 'rocket') {
    const w = spec.w, h = spec.h;
    body = Bodies.fromVertices(x, y, [[
      { x: 0, y: -h / 2 },
      { x: w / 2, y: -h / 6 },
      { x: w / 2, y: h / 2 },
      { x: -w / 2, y: h / 2 },
      { x: -w / 2, y: -h / 6 },
    ]], options, true) ?? Bodies.rectangle(x, y, w, h, options);
  } else if (spec.kind === 'lantern') {
    body = Bodies.rectangle(x, y, spec.w, spec.h, options);
  } else if (spec.kind === 'keg') {
    body = Bodies.rectangle(x, y, spec.w, spec.h, { ...options, chamfer: { radius: 8 } });
  } else if (spec.kind === 'heart') {
    body = Bodies.rectangle(x, y, spec.w, spec.h, { ...options, chamfer: { radius: 8 } });
  } else {
    body = Bodies.rectangle(x, y, spec.w, spec.h, options);
  }
  body.yard = {
    id: nextId++,
    part: spec.id,
    name: spec.name,
    material: spec.material,
    kind: spec.kind,
    breakable: !!spec.breakable,
    powered: !!spec.powered,
    lift: spec.lift || 0,
    thrust: spec.thrust || 0,
    lantern: !!spec.lantern,
    explosive: !!spec.explosive,
    motor: !!spec.motor,
    ignited: false,
    fuse: 0,
    player: extra.player !== false,
    stress: 0,
    w: spec.w,
    h: spec.h,
    r: spec.r,
  };
  if (extra.static) Body.setStatic(body, true);
  Composite.add(physics.world, body);
  if (body.yard.player) physics.playerBodies.push(body);
  return body;
}

export function addPin(physics, bodyA, bodyB, wx, wy, stiff = true) {
  const pointA = { x: wx - bodyA.position.x, y: wy - bodyA.position.y };
  // rotate into local space
  const localA = worldToLocal(bodyA, wx, wy);
  const localB = worldToLocal(bodyB, wx, wy);
  const joint = Constraint.create({
    bodyA,
    bodyB,
    pointA: localA,
    pointB: localB,
    length: stiff ? 0 : 2,
    stiffness: stiff ? 0.95 : 0.2,
    damping: stiff ? 0.15 : 0.05,
    label: stiff ? 'pin' : 'hinge',
  });
  joint.yard = { kind: stiff ? 'pin' : 'hinge', player: true };
  Composite.add(physics.world, joint);
  physics.joints.push(joint);
  return joint;
}

export function addCord(physics, bodyA, bodyB, ax, ay, bx, by) {
  const localA = worldToLocal(bodyA, ax, ay);
  const localB = worldToLocal(bodyB, bx, by);
  const length = Math.max(16, Math.hypot(bx - ax, by - ay));
  const joint = Constraint.create({
    bodyA,
    bodyB,
    pointA: localA,
    pointB: localB,
    length,
    stiffness: 0.2,
    damping: 0.08,
    label: 'cord',
  });
  joint.yard = { kind: 'cord', player: true };
  Composite.add(physics.world, joint);
  physics.joints.push(joint);
  return joint;
}

export function worldToLocal(body, wx, wy) {
  const dx = wx - body.position.x;
  const dy = wy - body.position.y;
  const c = Math.cos(-body.angle);
  const s = Math.sin(-body.angle);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

export function localToWorld(body, lx, ly) {
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  return {
    x: body.position.x + lx * c - ly * s,
    y: body.position.y + lx * s + ly * c,
  };
}

export function jointWorldEnds(joint) {
  const a = joint.bodyA
    ? localToWorld(joint.bodyA, joint.pointA.x, joint.pointA.y)
    : { x: joint.pointA.x, y: joint.pointA.y };
  const b = joint.bodyB
    ? localToWorld(joint.bodyB, joint.pointB.x, joint.pointB.y)
    : { x: joint.pointB.x, y: joint.pointB.y };
  return { a, b };
}

export function bodyAt(physics, x, y, ignoreStatic = false) {
  const hits = Query.point(Composite.allBodies(physics.world), { x, y });
  for (let i = hits.length - 1; i >= 0; i--) {
    const body = hits[i];
    if (body.label === 'floor' || body.label === 'wall') continue;
    if (ignoreStatic && body.isStatic && body.yard?.scenery) continue;
    return body;
  }
  return null;
}

export function jointNear(physics, x, y, slop = 10) {
  let best = null;
  let bestD = slop;
  for (const joint of physics.joints) {
    const { a, b } = jointWorldEnds(joint);
    const d = distToSegment(x, y, a.x, a.y, b.x, b.y);
    if (d < bestD) {
      bestD = d;
      best = joint;
    }
  }
  return best;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const len = abx * abx + aby * aby || 1;
  let t = ((px - ax) * abx + (py - ay) * aby) / len;
  t = Math.max(0, Math.min(1, t));
  const x = ax + abx * t, y = ay + aby * t;
  return Math.hypot(px - x, py - y);
}

export function startGrab(physics, body, x, y) {
  if (!body || body.isStatic) return;
  const local = worldToLocal(body, x, y);
  const joint = Constraint.create({
    bodyA: body,
    pointA: local,
    pointB: { x, y },
    stiffness: 0.2,
    damping: 0.1,
    length: 0,
    label: 'grab',
  });
  joint.yard = { kind: 'grab' };
  Composite.add(physics.world, joint);
  physics.grab = joint;
  Body.set(body, { sleepThreshold: Infinity });
  if (body.isSleeping) Body.set(body, { isSleeping: false });
}

export function moveGrab(physics, x, y) {
  if (!physics.grab) return;
  physics.grab.pointB = { x, y };
}

export function endGrab(physics) {
  if (!physics.grab) return;
  const body = physics.grab.bodyA;
  Composite.remove(physics.world, physics.grab);
  physics.grab = null;
  if (body) Body.set(body, { sleepThreshold: 60 });
}

export function removeBody(physics, body) {
  if (!body) return;
  const doomed = physics.joints.filter((j) => j.bodyA === body || j.bodyB === body);
  for (const joint of doomed) {
    Composite.remove(physics.world, joint);
    const i = physics.joints.indexOf(joint);
    if (i >= 0) physics.joints.splice(i, 1);
  }
  if (physics.grab && physics.grab.bodyA === body) endGrab(physics);
  Composite.remove(physics.world, body);
  const i = physics.playerBodies.indexOf(body);
  if (i >= 0) physics.playerBodies.splice(i, 1);
}

export function removeJoint(physics, joint) {
  if (!joint) return;
  Composite.remove(physics.world, joint);
  const i = physics.joints.indexOf(joint);
  if (i >= 0) physics.joints.splice(i, 1);
}

export function igniteBody(physics, body, hooks) {
  const tag = body?.yard;
  if (!tag) return false;
  if (tag.explosive) {
    tag.ignited = true;
    tag.fuse = tag.fuse > 0 ? tag.fuse : 0.55;
    hooks?.onIgnite?.(body);
    return true;
  }
  if (tag.thrust) {
    tag.ignited = true;
    hooks?.onIgnite?.(body);
    return true;
  }
  return false;
}

export function explodeAt(physics, x, y, power = 0.18, radius = 220, hooks) {
  hooks?.onBoom?.(x, y, radius);
  const bodies = Composite.allBodies(physics.world);
  for (const body of bodies) {
    if (body.isStatic) continue;
    const dx = body.position.x - x;
    const dy = body.position.y - y;
    const d = Math.max(16, Math.hypot(dx, dy));
    if (d > radius) continue;
    const fall = 1 - d / radius;
    const mag = power * fall * body.mass * 2200;
    Body.applyForce(body, body.position, { x: (dx / d) * mag, y: (dy / d) * mag - mag * 0.25 });
    Body.set(body, { isSleeping: false });
    if (body.yard?.breakable && fall > 0.35) {
      hooks?.onBreak?.(body);
      removeBody(physics, body);
    }
  }
}

export function stepForces(physics, dt, hooks) {
  for (const body of physics.playerBodies) {
    const tag = body.yard;
    if (!tag) continue;
    if (tag.lift && !body.isStatic) {
      Body.applyForce(body, body.position, { x: 0, y: -tag.lift * body.mass * 1.15 });
    }
    if (tag.thrust && tag.ignited && !body.isStatic) {
      const fx = Math.sin(body.angle) * tag.thrust * body.mass;
      const fy = -Math.cos(body.angle) * tag.thrust * body.mass;
      Body.applyForce(body, body.position, { x: fx, y: fy });
      hooks?.onThrust?.(body, fx, fy);
    }
    if (tag.powered && !body.isStatic && physics.running) {
      const target = 7.2;
      const delta = target - body.angularVelocity;
      Body.setAngularVelocity(body, body.angularVelocity + delta * 0.08);
    }
    if (tag.motor && physics.running) {
      for (const joint of physics.joints) {
        if (joint.yard?.kind === 'cord') continue;
        const other = joint.bodyA === body ? joint.bodyB : joint.bodyB === body ? joint.bodyA : null;
        if (!other || other.isStatic) continue;
        const target = 6.5;
        const delta = target - other.angularVelocity;
        Body.setAngularVelocity(other, other.angularVelocity + delta * 0.12);
      }
    }
    if (tag.explosive && tag.ignited) {
      tag.fuse -= dt;
      if (tag.fuse <= 0) {
        const px = body.position.x, py = body.position.y;
        removeBody(physics, body);
        explodeAt(physics, px, py, 0.2, 240, hooks);
      }
    }
  }
}

export function stepPhysics(physics, dt, hooks) {
  if (!physics.running) return;
  stepForces(physics, dt, hooks);
  Engine.update(physics.engine, dt * 1000, 1);
}

export function snapshotBodies(physics) {
  return physics.playerBodies.map((body) => ({
    part: body.yard.part,
    x: body.position.x,
    y: body.position.y,
    angle: body.angle,
    vx: body.velocity.x,
    vy: body.velocity.y,
    va: body.angularVelocity,
    ignited: !!body.yard.ignited,
    id: body.yard.id,
  }));
}

export function snapshotJoints(physics) {
  return physics.joints.filter((j) => j.yard?.player).map((j) => {
    const { a, b } = jointWorldEnds(j);
    return {
      kind: j.yard.kind,
      aId: j.bodyA?.yard?.id,
      bId: j.bodyB?.yard?.id,
      ax: a.x, ay: a.y, bx: b.x, by: b.y,
    };
  });
}

export { Body, Composite, Query, Vertices };


export function restoreSnapshot(physics, snap) {
  clearDynamics(physics);
  const map = new Map();
  for (const item of snap.bodies) {
    const body = spawnPart(physics, item.part, item.x, item.y, item.angle);
    body.yard.ignited = !!item.ignited;
    map.set(item.id, body);
  }
  for (const j of snap.joints) {
    const a = map.get(j.aId);
    const b = map.get(j.bId);
    if (!a || !b) continue;
    if (j.kind === 'cord') addCord(physics, a, b, j.ax, j.ay, j.bx, j.by);
    else addPin(physics, a, b, (j.ax + j.bx) / 2, (j.ay + j.by) / 2);
  }
}
