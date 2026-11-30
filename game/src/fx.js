// Dust, sparks, embers and motion puffs. Drawn in world space by the renderer.
export function createFx() {
  return { bits: [] };
}

export function burst(fx, x, y, opts = {}) {
  const count = opts.count ?? 12;
  const color = opts.color ?? '#cbb892';
  const speed = opts.speed ?? 180;
  const life = opts.life ?? 0.55;
  const size = opts.size ?? 3.5;
  const gravity = opts.gravity ?? 520;
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const s = speed * (0.4 + Math.random() * 0.8);
    fx.bits.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - (opts.lift ?? 0),
      life,
      age: 0,
      size: size * (0.6 + Math.random() * 0.8),
      color,
      gravity,
      fade: opts.fade ?? 1,
      spark: !!opts.spark,
    });
  }
}

export function trail(fx, x, y, vx, vy, color, size = 4) {
  fx.bits.push({
    x, y,
    vx: vx * 0.15,
    vy: vy * 0.15,
    life: 0.28,
    age: 0,
    size,
    color,
    gravity: 40,
    fade: 1,
    spark: false,
  });
}

export function stepFx(fx, dt) {
  const bits = fx.bits;
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.age += dt;
    if (b.age >= b.life) {
      bits.splice(i, 1);
      continue;
    }
    b.vy += b.gravity * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
}

export function drawFx(ctx, fx) {
  for (const b of fx.bits) {
    const t = 1 - b.age / b.life;
    ctx.globalAlpha = Math.max(0, t * b.fade);
    ctx.fillStyle = b.color;
    if (b.spark) {
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.size;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size * (0.6 + 0.4 * t), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
