// Yard palette, part catalog and control map for Wick & Rivet.
export const TITLE = 'Wick & Rivet';
export const TAGLINE = 'A lampwright\'s yard';

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2800, height: 1600, floorY: 1180, wallPad: 40 };

export const COLORS = {
  skyTop: '#15101f',
  skyMid: '#4a2a3c',
  skyLow: '#c45c3e',
  skyGlow: '#e8a05a',
  water: '#1c3a4a',
  waterLite: '#2e6a74',
  brick: '#3a241c',
  brickLite: '#5a3828',
  mortar: '#2a1814',
  timber: '#6b4228',
  cream: '#f3e6c8',
  creamDim: '#cbb892',
  ink: '#140e16',
  brass: '#d4a056',
  brassDark: '#8a5a22',
  plaque: '#1c1410',
  wood: '#8a5530',
  woodDark: '#4a2a16',
  woodLite: '#c4894a',
  copper: '#c47a3a',
  copperDark: '#7a3b1e',
  copperLite: '#e8a868',
  gum: '#3c3a3a',
  gumLite: '#6a5a58',
  glass: '#7ec8c8',
  glassDark: '#2a5a5a',
  iron: '#3a3c42',
  ironLite: '#7a7e88',
  wick: '#ffb040',
  ember: '#ff6a2a',
  goal: '#e8c15a',
  danger: '#e85a3a',
};

export const MATERIALS = {
  wood:   { density: 0.00115, friction: 0.48, frictionStatic: 0.7, restitution: 0.12, air: 0.012 },
  copper: { density: 0.0026,  friction: 0.32, frictionStatic: 0.55, restitution: 0.06, air: 0.008 },
  gum:    { density: 0.0007,  friction: 0.85, frictionStatic: 1.1, restitution: 0.78, air: 0.02 },
  glass:  { density: 0.00105, friction: 0.12, frictionStatic: 0.2, restitution: 0.08, air: 0.01 },
  iron:   { density: 0.0042,  friction: 0.28, frictionStatic: 0.5, restitution: 0.04, air: 0.006 },
  silk:   { density: 0.00022, friction: 0.2,  frictionStatic: 0.2, restitution: 0.15, air: 0.04 },
};

export const PARTS = [
  { id: 'block',    name: 'Wickwood',   hint: 'Square timber',     kind: 'box',    material: 'wood',   w: 56,  h: 56,  key: '1' },
  { id: 'spar',     name: 'Spar',       hint: 'Long timber beam',  kind: 'box',    material: 'wood',   w: 168, h: 22,  key: '2' },
  { id: 'plate',    name: 'Rivetplate', hint: 'Heavy copper slab', kind: 'box',    material: 'copper', w: 78,  h: 36,  key: '3' },
  { id: 'gum',      name: 'Softgum',    hint: 'Bouncy pad',        kind: 'box',    material: 'gum',    w: 60,  h: 28,  key: '4' },
  { id: 'pane',     name: 'Pane',       hint: 'Fragile glass',     kind: 'box',    material: 'glass',  w: 64,  h: 48,  key: '5', breakable: true },
  { id: 'wheel',    name: 'Cogwheel',   hint: 'Powered rim',       kind: 'circle', material: 'copper', r: 28,           key: '6', powered: true },
  { id: 'globe',    name: 'Liftglobe',  hint: 'Hot-air lift',      kind: 'circle', material: 'silk',   r: 36,           key: '7', lift: 0.0064 },
  { id: 'rocket',   name: 'Sparkrocket',hint: 'Thrusts on Run',    kind: 'rocket', material: 'copper', w: 28,  h: 70,  key: '8', thrust: 0.012 },
  { id: 'keg',      name: 'Emberkeg',   hint: 'Ignite to burst',   kind: 'keg',    material: 'wood',   w: 40,  h: 50,  key: '9', explosive: true },
  { id: 'lantern',  name: 'Lantern',    hint: 'Signal lamp',       kind: 'lantern',material: 'copper', w: 28,  h: 40,  key: '0', lantern: true },
  { id: 'orb',      name: 'Wreckorb',   hint: 'Heavy iron ball',   kind: 'circle', material: 'iron',   r: 26,           key: '-', dense: true },
  { id: 'heart',    name: 'Steamheart', hint: 'Torque hub',        kind: 'heart',  material: 'copper', w: 44,  h: 44,  key: '=', motor: true },
];

export const TOOLS = [
  { id: 'place',  name: 'Place',  hint: 'Drop a part',           key: 'Tab' },
  { id: 'pin',    name: 'Pin',    hint: 'Rivet two parts',       key: 'P' },
  { id: 'cord',   name: 'Cord',   hint: 'Tie a slack line',      key: 'C' },
  { id: 'grab',   name: 'Grab',   hint: 'Drag with the mouse',   key: 'G' },
  { id: 'cut',    name: 'Cut',    hint: 'Remove a part or line', key: 'X' },
  { id: 'ignite', name: 'Ignite', hint: 'Light a keg or rocket', key: 'F' },
];

export const HELP = 'Space Run/Pause   ·  R rotate   ·  WASD pan   ·  scroll zoom   ·  Q/E parts   ·  P pin   ·  C cord   ·  G grab   ·  X cut   ·  F  ignite  ·  Z undo   ·  [ ] yards';

export function partById(id) {
  return PARTS.find((p) => p.id === id) ?? PARTS[0];
}

export function partByKey(key) {
  return PARTS.find((p) => p.key === key);
}
