// All sound is synthesised live with the Web Audio API — no audio files,
// no network. Chops, pickups, fire, growls and a quiet night-time loop.
export class SoundSynth {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicOn = false;
  }

  unlock() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone({ frequency, endFrequency = null, duration = 0.15, type = 'sine', volume = 0.18, when = 0 }) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.context.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  noise({ duration = 0.15, volume = 0.2, when = 0, lowpass = 1200 }) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime + when;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter).connect(gain).connect(this.context.destination);
    source.start(now);
  }

  chop() {
    this.noise({ duration: 0.09, volume: 0.2, lowpass: 1800 });
    this.tone({ frequency: 180, endFrequency: 90, duration: 0.09, type: 'triangle', volume: 0.14 });
  }

  pickup() {
    this.tone({ frequency: 880, duration: 0.08, type: 'sine', volume: 0.16 });
    this.tone({ frequency: 1318, duration: 0.12, type: 'sine', volume: 0.14, when: 0.07 });
  }

  eat() {
    this.tone({ frequency: 420, endFrequency: 300, duration: 0.1, type: 'sine', volume: 0.15 });
    this.tone({ frequency: 520, endFrequency: 380, duration: 0.1, type: 'sine', volume: 0.13, when: 0.12 });
  }

  build() {
    this.noise({ duration: 0.5, volume: 0.16, lowpass: 900 });
    [392, 523, 659].forEach((f, i) => {
      this.tone({ frequency: f, duration: 0.14, type: 'triangle', volume: 0.13, when: 0.1 + i * 0.09 });
    });
  }

  swing() {
    this.noise({ duration: 0.14, volume: 0.16, lowpass: 2600 });
  }

  wolfHit() {
    this.tone({ frequency: 300, endFrequency: 140, duration: 0.12, type: 'square', volume: 0.12 });
  }

  growl() {
    this.tone({ frequency: 90, endFrequency: 60, duration: 0.7, type: 'sawtooth', volume: 0.1 });
    this.tone({ frequency: 130, endFrequency: 85, duration: 0.6, type: 'sawtooth', volume: 0.07, when: 0.08 });
  }

  bite() {
    this.noise({ duration: 0.22, volume: 0.28, lowpass: 700 });
    this.tone({ frequency: 160, endFrequency: 55, duration: 0.3, type: 'sawtooth', volume: 0.18 });
  }

  dawn() {
    [523, 659, 784, 1046].forEach((f, i) => {
      this.tone({ frequency: f, duration: 0.18, type: 'triangle', volume: 0.14, when: i * 0.11 });
    });
  }

  nightfall() {
    [392, 330, 262].forEach((f, i) => {
      this.tone({ frequency: f, duration: 0.3, type: 'triangle', volume: 0.12, when: i * 0.16 });
    });
  }

  victory() {
    [523, 659, 784, 1046, 784, 1046, 1318, 1568].forEach((f, i) => {
      this.tone({ frequency: f, duration: 0.22, type: 'triangle', volume: 0.15, when: i * 0.13 });
    });
  }

  defeat() {
    [392, 330, 262, 196, 131].forEach((f, i) => {
      this.tone({ frequency: f, duration: 0.32, type: 'sawtooth', volume: 0.11, when: i * 0.24 });
    });
    this.noise({ duration: 0.5, volume: 0.14, lowpass: 500, when: 1.1 });
  }

  click() {
    this.tone({ frequency: 700, duration: 0.05, type: 'sine', volume: 0.1 });
  }

  denied() {
    this.tone({ frequency: 220, endFrequency: 180, duration: 0.12, type: 'square', volume: 0.1 });
  }

  // A slow, quiet loop: a low drone by day, a sparse minor figure at night.
  startMusic() {
    if (!this.context || this.musicOn) return;
    this.musicOn = true;
    const dayMelody = [392, 0, 440, 0, 523, 0, 440, 0, 392, 0, 330, 0, 392, 0, 0, 0];
    const nightMelody = [330, 0, 0, 311, 0, 0, 262, 0, 0, 311, 0, 0, 294, 0, 0, 0];
    const stepMs = 320;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const night = this.nightMode === true;
      const melody = night ? nightMelody : dayMelody;
      const i = this.musicStep % 16;
      const m = melody[i];
      if (m) this.tone({ frequency: m, duration: 0.5, type: 'sine', volume: 0.045 });
      if (i === 0) this.tone({ frequency: night ? 98 : 131, duration: 1.8, type: 'sine', volume: 0.05 });
      this.musicStep += 1;
    }, stepMs);
  }

  stopMusic() {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.musicOn = false;
  }
}
