// Screenshot and demo scenes. Real yard renders, driven by ?shot= on the URL.
import { buildShowcase } from './yards.js';
import { focusCamera } from './camera.js';
import { stepPhysics } from './physics.js';
import { stepFx } from './fx.js';

export const SHOTS = {
  cover: 'cover',
  construction: 'cover',
  motion: 'motion',
  collapse: 'collapse',
  flight: 'flight',
};

export function parseShotQuery() {
  const params = new URLSearchParams(location.search);
  const raw = params.get('shot');
  if (!raw) return null;
  return SHOTS[raw] || raw;
}

export function applyShotMode(game, shot) {
  const plan = buildShowcase(game.physics, shot);
  focusCamera(game.camera, plan.focus.x, plan.focus.y, plan.focus.zoom);
  const muted = game.audio.muted;
  game.audio.muted = true;
  game.physics.running = plan.run;
  game.builder.status = shotStatus(shot);
  const ticks = Number(new URLSearchParams(location.search).get('ticks')) || plan.tick;
  const dt = 1 / 60;
  for (let i = 0; i < ticks; i++) {
    stepPhysics(game.physics, dt, game.hooks);
    stepFx(game.fx, dt);
  }
  if (plan.freeze) {
    // Keep the Running badge, but hold the tableau so the screenshot stays mid-action.
    game.physics.running = true;
    game.shotFrozen = true;
  }
  game.audio.muted = muted;
  game.shotMode = shot;
  window.__wickRivetShot = shot;
  window.__wickRivetReady = true;
}

function shotStatus(shot) {
  if (shot === 'motion') return 'Built parts in motion: cogwheels, a liftglobe and a lantern cart.';
  if (shot === 'collapse') return 'A wreckorb and rocket mid-swing — the shelf stack is coming down.';
  if (shot === 'flight') return 'A sky wagon mid-flight, liftglobes and a sparkrocket heading for the hoop.';
  return 'A finished lantern tower and a balloon cart in the open yard.';
}
