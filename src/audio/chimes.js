/**
 * Procedural Conservatory Chimes (Celesta / Glass Harp + Stereo Hall Reverb).
 * Pure Web Audio API with zero external audio files.
 */

const CHORD_PROGRESSION = [
  [349.23, 440.0, 523.25, 659.25, 783.99, 1046.5],
  [293.66, 349.23, 440.0, 523.25, 659.25, 880.0],
  [233.08, 349.23, 440.0, 523.25, 587.33, 932.33],
  [261.63, 329.63, 440.0, 523.25, 587.33, 783.99]
];

const SNOW_SPARKLE_NOTES = [1318.51, 1567.98, 1760.0, 2093.0];

function createConservatoryImpulse(ctx, seconds = 3.2, decay = 2.6) {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i += 1) {
      const env = Math.pow(1 - i / length, decay);
      const white = Math.random() * 2 - 1;
      lp = lp * 0.72 + white * 0.28;
      data[i] = lp * env * 0.48;
    }
  }
  return impulse;
}

export function createChimeEngine() {
  let ctx = null;
  let masterGain = null;
  let dryGain = null;
  let wetGain = null;
  let convolver = null;

  let isPlaying = false;
  let isSnowing = false;
  let disposed = false;
  let chordIdx = 0;
  let noteStep = 0;
  const pendingTimers = new Set();

  function scheduleTimer(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      if (!disposed) fn();
    }, ms);
    pendingTimers.add(id);
    return id;
  }

  function clearAllTimers() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers.clear();
  }

  function ensureAudio() {
    if (ctx || disposed || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);

    dryGain = ctx.createGain();
    dryGain.gain.value = 0.55;
    dryGain.connect(masterGain);

    convolver = ctx.createConvolver();
    convolver.buffer = createConservatoryImpulse(ctx, 3.4, 2.5);

    wetGain = ctx.createGain();
    wetGain.gain.value = 0.72;
    convolver.connect(wetGain);
    wetGain.connect(masterGain);
  }

  function triggerBell(freq, velocity = 0.06, duration = 3.8, panPos = 0) {
    if (!ctx || !isPlaying || disposed) return;
    const now = ctx.currentTime;
    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4800, freq * 5.2), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(700, freq * 1.8), now + duration * 0.7);

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(velocity, now + 0.028);
    voiceGain.gain.exponentialRampToValueAtTime(velocity * 0.36, now + 0.65);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.16, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.48);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3.003, now);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.045, now);
    g3.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.25);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    osc3.connect(g3);
    g3.connect(filter);
    filter.connect(voiceGain);

    if (panner) {
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, panPos)), now);
      voiceGain.connect(panner);
      panner.connect(dryGain);
      panner.connect(convolver);
    } else {
      voiceGain.connect(dryGain);
      voiceGain.connect(convolver);
    }

    const stopAt = now + duration + 0.1;
    osc1.start(now); osc2.start(now); osc3.start(now);
    osc1.stop(stopAt); osc2.stop(stopAt); osc3.stop(stopAt);
  }

  function scheduleNext() {
    if (!isPlaying || disposed) return;
    const chord = CHORD_PROGRESSION[chordIdx];
    if (noteStep === 0) {
      triggerBell(chord[0], 0.055, 5.2, -0.35);
      scheduleTimer(() => { if (isPlaying) triggerBell(chord[2], 0.048, 4.6, 0.30); }, 280);
    } else {
      const poolIdx = 1 + ((noteStep * 2 + Math.floor(Math.random() * 2)) % (chord.length - 1));
      triggerBell(chord[poolIdx], 0.046 + Math.random() * 0.016, 3.8 + Math.random() * 0.9, (Math.random() - 0.5) * 0.85);
      if (isSnowing && Math.random() < 0.55) {
        const spark = SNOW_SPARKLE_NOTES[Math.floor(Math.random() * SNOW_SPARKLE_NOTES.length)];
        scheduleTimer(() => { if (isPlaying) triggerBell(spark, 0.020, 2.8, (Math.random() - 0.5) * 1.1); }, 420);
      }
    }
    noteStep += 1;
    if (noteStep >= 5) {
      noteStep = 0;
      chordIdx = (chordIdx + 1) % CHORD_PROGRESSION.length;
    }
    scheduleTimer(scheduleNext, noteStep === 0 ? 2350 : 1250 + Math.random() * 850);
  }

  function beginPlaybackLoop() {
    if (!isPlaying || !ctx || disposed) return;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(0.85, now, 0.35);
    clearAllTimers();
    noteStep = 0;
    scheduleNext();
  }

  function start() {
    ensureAudio();
    if (!ctx || disposed) return;
    isPlaying = true;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => { if (isPlaying) beginPlaybackLoop(); }).catch(() => { isPlaying = false; });
    } else {
      beginPlaybackLoop();
    }
  }

  function stop() {
    isPlaying = false;
    clearAllTimers();
    if (ctx && masterGain) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  function toggle() {
    if (isPlaying) stop(); else start();
    return isPlaying;
  }

  function playAccentChime() {
    if (!isPlaying || !ctx || disposed) return;
    triggerBell(1046.5, 0.036, 2.6, 0.15);
    scheduleTimer(() => { if (isPlaying) triggerBell(1318.51, 0.026, 2.8, -0.15); }, 160);
  }

  function dispose() {
    disposed = true;
    stop();
    if (ctx && typeof ctx.close === 'function') {
      ctx.close().catch(() => {});
    }
    ctx = null;
  }

  return { toggle, start, stop, setSnowMode: (flag) => { isSnowing = Boolean(flag); }, playAccentChime, dispose };
}
