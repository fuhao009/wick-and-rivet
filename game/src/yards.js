// Five yards with goals beyond free play, plus showcase rigs used by screenshot mode.
import { WORLD } from './config.js';
import {
  addStaticBox, addWallsAndFloor, spawnPart, addPin, addCord, resetWorld, Body,
} from './physics.js';

export const YARDS = [
  {
    id: 'lamp-rise',
    name: 'Lift the Wick',
    brief: 'Raise any lantern above the gilt rail.',
    hint: 'Stack spars, pin a lantern at the top, or float it with liftglobes.',
  },
  {
    id: 'the-cut',
    name: 'Span the Cut',
    brief: 'Get a cogwheel onto the far lamp dock.',
    hint: 'Bridge the canal, pin wheels under a spar, then press Run.',
  },
  {
    id: 'hoop-run',
    name: 'Sky Wagon',
    brief: 'Fly a built rig through the copper hoop.',
    hint: 'Pin liftglobes and a sparkrocket to a chassis, ignite, then Run.',
  },
  {
    id: 'crate-fall',
    name: 'Yard Tumble',
    brief: 'Knock every crate off the high shelf.',
    hint: 'Hang a wreckorb on a cord, or ram the stack with a rocket cart.',
  },
  {
    id: 'open-yard',
    name: 'Open Yard',
    brief: 'Free play. Build, break, improve.',
    hint: 'All stock is unlocked. No goal but the one you set.',
  },
];

export function yardById(id) {
  return YARDS.find((y) => y.id === id) ?? YARDS[0];
}

export function setupYard(physics, yardId, fxHooks) {
  resetWorld(physics);
  addWallsAndFloor(physics);
  const yard = yardById(yardId);
  const goal = { kind: yard.id, done: false, detail: {}, props: {} };

  if (yard.id === 'lamp-rise') {
    // A raised gilt rail the lantern must pass.
    goal.railY = WORLD.floorY - 460;
    goal.railX0 = 620;
    goal.railX1 = 1500;
    // low workbench
    addStaticBox(physics, 900, WORLD.floorY - 18, 640, 36, 'bench');
  }

  if (yard.id === 'the-cut') {
    const waterY = WORLD.floorY;
    const left = 520, gap = 520, right = left + 420 + gap;
    addStaticBox(physics, left, waterY - 30, 840, 60, 'dock');
    addStaticBox(physics, right + 200, waterY - 30, 640, 60, 'dock');
    goal.water = { x0: left + 420, x1: right - 120, y: waterY - 8 };
    goal.dock = { x0: right - 40, x1: right + 420, y0: waterY - 110, y1: waterY - 8 };
  }

  if (yard.id === 'hoop-run') {
    addStaticBox(physics, 560, WORLD.floorY - 20, 560, 40, 'ramp-base');
    goal.hoop = { x: 1680, y: WORLD.floorY - 420, r: 90 };
  }

  if (yard.id === 'crate-fall') {
    addStaticBox(physics, 1500, WORLD.floorY - 260, 420, 28, 'shelf');
    addStaticBox(physics, 1500, WORLD.floorY - 140, 36, 240, 'upright');
    const crates = [];
    const baseY = WORLD.floorY - 260 - 30;
    const cols = 4, rows = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const box = spawnPart(
          physics,
          r % 2 ? 'block' : 'plate',
          1380 + c * 62 + (r % 2) * 8,
          baseY - r * 58,
          0,
          { player: false },
        );
        box.yard.crate = true;
        box.yard.player = false;
        crates.push(box);
      }
    }
    goal.crates = crates;
    goal.shelfY = WORLD.floorY - 240;
  }

  if (yard.id === 'open-yard') {
    addStaticBox(physics, 700, WORLD.floorY - 16, 900, 32, 'bench');
    addStaticBox(physics, 1900, WORLD.floorY - 110, 80, 220, 'post');
  }

  physics.goal = goal;
  physics.yardId = yard.id;
  return { yard, goal };
}

export function checkGoal(physics) {
  const goal = physics.goal;
  if (!goal || goal.done) return goal;
  if (goal.kind === 'lamp-rise') {
    for (const body of physics.playerBodies) {
      if (body.yard?.lantern && body.position.y < goal.railY && body.position.x > goal.railX0 && body.position.x < goal.railX1) {
        goal.done = true;
        goal.why = 'The lantern cleared the gilt rail.';
      }
    }
  }
  if (goal.kind === 'the-cut') {
    const dock = goal.dock;
    for (const body of physics.playerBodies) {
      if (body.yard?.part !== 'wheel') continue;
      const onDeck = body.position.x > dock.x0 && body.position.x < dock.x1
        && body.position.y < dock.y1 && body.position.y > dock.y0;
      if (onDeck) {
        goal.done = true;
        goal.why = 'A cogwheel reached the far dock.';
      }
    }
  }
  if (goal.kind === 'hoop-run') {
    const h = goal.hoop;
    for (const body of physics.playerBodies) {
      if (body.yard?.scenery) continue;
      const d = Math.hypot(body.position.x - h.x, body.position.y - h.y);
      if (d < h.r - 8) {
        goal.done = true;
        goal.why = 'A built part flew through the hoop.';
      }
    }
  }
  if (goal.kind === 'crate-fall') {
    const alive = (goal.crates || []).filter((b) => b.yard && b.position.y < goal.shelfY);
    // still on or above the shelf
    const remaining = (goal.crates || []).filter((b) => {
      if (!b.position) return false;
      // removed bodies are gone from world; treat missing plugin player list
      return physics.engine && b.position.y < goal.shelfY && Math.abs(b.position.x - 1500) < 280;
    }).filter((b) => stillInWorld(physics, b));
    goal.left = remaining.length;
    if (remaining.length === 0 && (goal.crates || []).length > 0) {
      goal.done = true;
      goal.why = 'The shelf is clear.';
    }
  }
  return goal;
}

function stillInWorld(physics, body) {
  return physics.engine.world.bodies.includes(body) || (window.Matter.Composite.allBodies(physics.world).includes(body));
}

// Pre-built contraptions for the four official screenshot scenes.
export function buildShowcase(physics, shot) {
  const floor = WORLD.floorY;
  if (shot === 'cover' || shot === 'construction') {
    setupYard(physics, 'open-yard');
    // A mixed lantern tower the player "finished": timber, copper, pins, a hanging lamp.
    const blocks = [];
    const baseY = floor - 16 - 28;
    for (let r = 0; r < 5; r++) {
      const left = spawnPart(physics, r % 2 ? 'plate' : 'block', 820, baseY - r * 58, 0);
      const right = spawnPart(physics, r % 2 ? 'block' : 'plate', 886, baseY - r * 58, 0);
      blocks.push(left, right);
      addPin(physics, left, right, 853, baseY - r * 58);
      if (r > 0) {
        addPin(physics, blocks[(r - 1) * 2], left, 820, baseY - r * 58 + 29);
        addPin(physics, blocks[(r - 1) * 2 + 1], right, 886, baseY - r * 58 + 29);
      }
    }
    const cap = spawnPart(physics, 'spar', 853, baseY - 5 * 58 + 10, 0);
    addPin(physics, blocks[8], cap, 820, cap.position.y);
    addPin(physics, blocks[9], cap, 886, cap.position.y);
    const lamp = spawnPart(physics, 'lantern', 853, cap.position.y - 50, 0);
    addCord(physics, cap, lamp, cap.position.x, cap.position.y, lamp.position.x, lamp.position.y);
    // A small cart beside the tower
    const chassis = spawnPart(physics, 'spar', 1180, floor - 70, 0);
    const w1 = spawnPart(physics, 'wheel', 1118, floor - 40, 0);
    const w2 = spawnPart(physics, 'wheel', 1242, floor - 40, 0);
    addPin(physics, chassis, w1, w1.position.x, w1.position.y);
    addPin(physics, chassis, w2, w2.position.x, w2.position.y);
    const seat = spawnPart(physics, 'plate', 1180, floor - 96, 0);
    addPin(physics, chassis, seat, 1180, floor - 82);
    const globe = spawnPart(physics, 'globe', 1180, floor - 170, 0);
    addCord(physics, seat, globe, seat.position.x, seat.position.y, globe.position.x, globe.position.y);
    return { focus: { x: 1000, y: floor - 220, zoom: 1.05 }, run: false, tick: 8 };
  }

  if (shot === 'motion') {
    setupYard(physics, 'the-cut');
    // Bridge pinned to both docks, cart seated on the left span with no overlaps.
    const plankY = floor - 72;
    const docks = physics.scenery.filter((b) => b.label === 'dock');
    const planks = [];
    for (let i = 0; i < 6; i++) {
      const px = 720 + i * 148;
      const plank = spawnPart(physics, 'spar', px, plankY, 0);
      planks.push(plank);
      if (i > 0) addPin(physics, planks[i - 1], plank, px - 74, plankY);
    }
    if (docks[0]) addPin(physics, planks[0], docks[0], planks[0].position.x - 50, plankY);
    if (docks[1]) addPin(physics, planks[5], docks[1], planks[5].position.x + 50, plankY);
    const mid = 820;
    const wheelY = plankY - 11 - 28 - 3;
    const chassisY = wheelY - 6;
    const chassis = spawnPart(physics, 'spar', mid, chassisY, 0);
    const plate = spawnPart(physics, 'plate', mid, chassisY - 26, 0);
    const w1 = spawnPart(physics, 'wheel', mid - 62, wheelY, 0);
    const w2 = spawnPart(physics, 'wheel', mid + 62, wheelY, 0);
    addPin(physics, chassis, plate, mid, chassisY - 8);
    addPin(physics, chassis, w1, w1.position.x, w1.position.y);
    addPin(physics, chassis, w2, w2.position.x, w2.position.y);
    const lamp = spawnPart(physics, 'lantern', mid + 8, chassisY - 66, 0);
    addPin(physics, plate, lamp, lamp.position.x, chassisY - 44);
    const globe = spawnPart(physics, 'globe', mid - 16, chassisY - 150, 0);
    addCord(physics, plate, globe, plate.position.x, plate.position.y, globe.position.x, globe.position.y);
    for (const b of [chassis, plate, w1, w2, lamp, globe]) {
      Body.setVelocity(b, { x: 2.4, y: 0.2 });
    }
    Body.setAngularVelocity(w1, 6);
    Body.setAngularVelocity(w2, 6);
    return { focus: { x: 1040, y: floor - 240, zoom: 1.0 }, run: true, tick: 16, freeze: true };
  }

  if (shot === 'collapse') {
    setupYard(physics, 'crate-fall');
    // A player-built wrecking rig mid-swing, crates already starting to tumble.
    const post = spawnPart(physics, 'block', 1120, floor - 40, 0);
    const post2 = spawnPart(physics, 'block', 1120, floor - 98, 0);
    const boom = spawnPart(physics, 'spar', 1220, floor - 130, 0.15);
    addPin(physics, post, post2, 1120, floor - 70);
    addPin(physics, post2, boom, 1140, floor - 120);
    const orb = spawnPart(physics, 'orb', 1380, floor - 200, 0);
    addCord(physics, boom, orb, boom.position.x + 70, boom.position.y, orb.position.x, orb.position.y);
    const rocket = spawnPart(physics, 'rocket', 1080, floor - 70, 1.2);
    rocket.yard.ignited = true;
    addPin(physics, post, rocket, 1100, floor - 60);
    return { focus: { x: 1320, y: floor - 280, zoom: 0.95 }, run: true, tick: 58, freeze: true };
  }

  if (shot === 'flight') {
    setupYard(physics, 'hoop-run');
    // A tidy sky wagon already airborne, heading for the copper hoop.
    const x = 1380, y = floor - 400;
    const chassis = spawnPart(physics, 'spar', x, y, -0.18);
    const plate = spawnPart(physics, 'plate', x, y - 24, -0.18);
    const w1 = spawnPart(physics, 'wheel', x - 58, y + 28, -0.18);
    const w2 = spawnPart(physics, 'wheel', x + 58, y + 24, -0.18);
    addPin(physics, chassis, plate, x, y - 8);
    addPin(physics, chassis, w1, w1.position.x, w1.position.y);
    addPin(physics, chassis, w2, w2.position.x, w2.position.y);
    const g1 = spawnPart(physics, 'globe', x - 36, y - 100, 0);
    const g2 = spawnPart(physics, 'globe', x + 44, y - 108, 0);
    addCord(physics, plate, g1, plate.position.x - 16, plate.position.y, g1.position.x, g1.position.y);
    addCord(physics, plate, g2, plate.position.x + 16, plate.position.y, g2.position.x, g2.position.y);
    const r1 = spawnPart(physics, 'rocket', x + 4, y + 8, -0.18);
    r1.yard.ignited = true;
    addPin(physics, chassis, r1, x + 4, y + 6);
    const lamp = spawnPart(physics, 'lantern', x - 6, y - 56, -0.18);
    addPin(physics, plate, lamp, x - 6, y - 40);
    for (const b of [chassis, plate, w1, w2, g1, g2, r1, lamp]) {
      Body.setVelocity(b, { x: 4.4, y: -1.1 });
    }
    return { focus: { x: 1520, y: floor - 430, zoom: 1.0 }, run: true, tick: 20, freeze: true };
  }

  setupYard(physics, 'open-yard');
  return { focus: { x: 1000, y: floor - 220, zoom: 1 }, run: false, tick: 1 };
}
