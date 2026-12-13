/** Tiny synthesized crunch: filtered noise bursts, no audio files. */
let ctx: AudioContext | null = null;
let enabled = false;

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (on && !ctx) ctx = new AudioContext();
  if (on && ctx?.state === "suspended") void ctx.resume();
}

export function crunch(intensity = 1) {
  if (!enabled || !ctx) return;
  const now = ctx.currentTime;
  const bursts = 3 + Math.floor(Math.random() * 3);
  for (let b = 0; b < bursts; b++) {
    const len = 0.03 + Math.random() * 0.05;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800 + Math.random() * 2600;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.value = 0.35 * intensity;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now + b * (0.035 + Math.random() * 0.03));
  }
}
