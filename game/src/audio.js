// audio.js — procedural WebAudio: engine hum, drift squeal, item jingles and a
// pentatonic tea-house music loop. Everything is synthesised; no audio files.
// Sound stays silent until the first key press or click (browser autoplay rule).

let ctx = null;
let master = null;
let engineOsc = null;
let engineGain = null;
let driftGain = null;
let musicTimer = null;
let noteStep = 0;
export const audioState = { muted: false, started: false };

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
const MELODY = [0, 2, 4, 5, 4, 2, 1, 2, 0, 2, 4, 7, 5, 4, 2, 1, 0, 2, 4, 5, 4, 2, 4, 5, 7, 5, 4, 2, 1, 2, 0, -1];

export function initAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  master = ctx.createGain();
  master.gain.value = audioState.muted ? 0 : 0.5;
  master.connect(ctx.destination);
  audioState.started = true;
  startEngine();
  startMusic();
}

export function toggleMute() {
  audioState.muted = !audioState.muted;
  if (master) master.gain.value = audioState.muted ? 0 : 0.5;
  return audioState.muted;
}

function startEngine() {
  engineOsc = ctx.createOscillator();
  engineOsc.type = "sawtooth";
  engineOsc.frequency.value = 60;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 700;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(filter).connect(engineGain).connect(master);
  engineOsc.start();

  const noise = ctx.createBufferSource();
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noise.buffer = buf;
  noise.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 1400;
  band.Q.value = 6;
  driftGain = ctx.createGain();
  driftGain.gain.value = 0;
  noise.connect(band).connect(driftGain).connect(master);
  noise.start();
}

// Called every frame while racing: pitch follows speed, squeal follows drift.
export function updateEngine(speedRatio, drifting, racing) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, t, 0.05);
  engineGain.gain.setTargetAtTime(racing ? 0.035 + speedRatio * 0.03 : 0, t, 0.1);
  driftGain.gain.setTargetAtTime(drifting && racing ? 0.05 : 0, t, 0.05);
}

function tone(freq, dur, type = "sine", vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  countBeep: () => tone(440, 0.16, "square", 0.12),
  goBeep: () => { tone(880, 0.45, "square", 0.16); tone(1320, 0.45, "sine", 0.1, null, 0.02); },
  coin: () => { tone(1568, 0.09, "sine", 0.14); tone(2093, 0.16, "sine", 0.12, null, 0.06); },
  itemBox: () => { tone(784, 0.1, "triangle", 0.16); tone(1047, 0.12, "triangle", 0.16, null, 0.08); tone(1319, 0.2, "triangle", 0.16, null, 0.16); },
  rouletteTick: () => tone(1175, 0.04, "square", 0.05),
  boost: () => tone(300, 0.5, "sawtooth", 0.1, 1200),
  driftBoost: (tier) => tone(500 + tier * 200, 0.4, "sawtooth", 0.1, 1400 + tier * 300),
  spin: () => tone(900, 0.55, "triangle", 0.16, 180),
  hit: () => { tone(160, 0.2, "square", 0.18, 70); tone(90, 0.3, "sine", 0.2, 45); },
  shieldPop: () => tone(1400, 0.25, "sine", 0.14, 500),
  dart: () => tone(1800, 0.18, "sawtooth", 0.06, 700),
  steam: () => tone(400, 0.6, "sine", 0.08, 900),
  lap: () => { tone(1047, 0.14, "triangle", 0.16); tone(1568, 0.24, "triangle", 0.16, null, 0.12); },
  finalLap: () => { [784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.2, "triangle", 0.16, null, i * 0.11)); },
  finish: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.32, "triangle", 0.17, null, i * 0.13)); },
  positionUp: () => tone(1319, 0.12, "sine", 0.1, 1760),
  click: () => tone(988, 0.06, "triangle", 0.1),
};

function startMusic() {
  if (musicTimer) return;
  musicTimer = setInterval(() => {
    if (!ctx || audioState.muted) return;
    const idx = MELODY[noteStep % MELODY.length];
    if (idx >= 0) tone(PENTA[idx], 0.34, "triangle", 0.055);
    if (noteStep % 4 === 0) tone(PENTA[0] / 2, 0.5, "sine", 0.07);
    if (noteStep % 8 === 4) tone(PENTA[2] / 2, 0.5, "sine", 0.06);
    noteStep++;
  }, 265);
}
