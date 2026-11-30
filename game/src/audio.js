// Small procedural yard sounds, started after the first click. No audio files.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    master: null,
  };

  const ensure = () => {
    if (audio.ctx || audio.muted) return audio.ctx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.22;
    audio.master.connect(audio.ctx.destination);
    return audio.ctx;
  };

  audio.resume = () => {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  };

  const beep = (freq, dur, type, gain, slide) => {
    const ctx = ensure();
    if (!ctx || audio.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(audio.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };

  const noise = (dur, gain, hp) => {
    const ctx = ensure();
    if (!ctx || audio.muted) return;
    const n = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = n.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = n;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = hp;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(audio.master);
    src.start();
  };

  audio.place = () => beep(220, 0.08, 'triangle', 0.18, 140);
  audio.pin = () => beep(420, 0.1, 'square', 0.1, 280);
  audio.cut = () => beep(160, 0.12, 'sawtooth', 0.12, 70);
  audio.run = () => beep(330, 0.16, 'triangle', 0.16, 520);
  audio.pause = () => beep(520, 0.12, 'sine', 0.12, 200);
  audio.impact = (force) => noise(0.08 + Math.min(0.18, force * 0.02), Math.min(0.28, 0.06 + force * 0.02), 800 + force * 40);
  audio.break = () => { noise(0.2, 0.22, 1800); beep(880, 0.08, 'square', 0.06, 200); };
  audio.boom = () => { noise(0.35, 0.4, 600); beep(80, 0.3, 'sawtooth', 0.2, 40); };
  audio.win = () => { beep(523, 0.15, 'triangle', 0.16, 523); setTimeout(() => beep(659, 0.15, 'triangle', 0.16, 659), 120); setTimeout(() => beep(784, 0.28, 'triangle', 0.18, 784), 240); };
  audio.ignite = () => noise(0.15, 0.14, 1200);

  return audio;
}
