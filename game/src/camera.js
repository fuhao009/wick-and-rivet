// Pan and zoom. Screen pixels map to yard coordinates through this camera.
import { VIEW, WORLD } from './config.js';

export function createCamera() {
  return {
    x: WORLD.width * 0.42,
    y: WORLD.floorY - 280,
    zoom: 0.95,
    minZoom: 0.45,
    maxZoom: 2.1,
  };
}

export function cameraToScreen(cam, x, y, view = VIEW) {
  return {
    x: (x - cam.x) * cam.zoom + view.width / 2,
    y: (y - cam.y) * cam.zoom + view.height / 2,
  };
}

export function screenToWorld(cam, sx, sy, view = VIEW) {
  return {
    x: cam.x + (sx - view.width / 2) / cam.zoom,
    y: cam.y + (sy - view.height / 2) / cam.zoom,
  };
}

export function panCamera(cam, dx, dy) {
  cam.x += dx / cam.zoom;
  cam.y += dy / cam.zoom;
  clampCamera(cam);
}

export function zoomCamera(cam, factor, sx, sy, view = VIEW) {
  const before = screenToWorld(cam, sx, sy, view);
  cam.zoom = Math.min(cam.maxZoom, Math.max(cam.minZoom, cam.zoom * factor));
  const after = screenToWorld(cam, sx, sy, view);
  cam.x += before.x - after.x;
  cam.y += before.y - after.y;
  clampCamera(cam);
}

export function focusCamera(cam, x, y, zoom) {
  cam.x = x;
  cam.y = y;
  if (zoom != null) cam.zoom = zoom;
  clampCamera(cam);
}

function clampCamera(cam) {
  const margin = 80;
  cam.x = Math.max(margin, Math.min(WORLD.width - margin, cam.x));
  cam.y = Math.max(margin, Math.min(WORLD.height - margin, cam.y));
}
