export class AudioManager {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = 0.34;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') {
      this.context.resume().catch(() => {});
    }
    return this.context;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.34, this.context.currentTime, 0.02);
    }
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    if (!this.muted) this.click();
    return this.muted;
  }

  setVolume(value) {
    if (!this.master) return;
    this.master.gain.setTargetAtTime(value, this.context.currentTime, 0.02);
  }

  tone({ frequency = 440, duration = 0.08, type = 'sine', gain = 0.06, delay = 0, slideTo }) {
    const ctx = this.ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    }
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  noise({ duration = 0.2, gain = 0.08, filterFrequency = 1200, type = 'bandpass', delay = 0 }) {
    const ctx = this.ensure();
    if (!ctx) return;
    if (!this.noiseBuffer) {
      const length = Math.floor(ctx.sampleRate * 1.2);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let index = 0; index < length; index += 1) {
        channel[index] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    const start = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFrequency;
    filter.Q.value = 1.4;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.015);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.master);
    source.start(start);
    source.stop(start + duration + 0.03);
  }

  click() {
    this.tone({ frequency: 720, duration: 0.035, type: 'triangle', gain: 0.035 });
  }

  typeBlip(index = 0) {
    const frequency = 520 + (index % 4) * 34 + Math.random() * 20;
    this.tone({ frequency, duration: 0.025, type: 'square', gain: 0.012 });
  }

  swap() {
    this.tone({ frequency: 320, duration: 0.07, type: 'triangle', gain: 0.05, slideTo: 520 });
    this.noise({ duration: 0.06, gain: 0.025, filterFrequency: 2200 });
  }

  select() {
    this.tone({ frequency: 620, duration: 0.045, type: 'sine', gain: 0.04 });
  }

  strip() {
    this.noise({ duration: 0.55, gain: 0.13, filterFrequency: 780 });
    this.tone({ frequency: 160, duration: 0.5, type: 'sawtooth', gain: 0.025, slideTo: 240 });
  }

  crimp() {
    this.noise({ duration: 0.08, gain: 0.13, filterFrequency: 900 });
    this.tone({ frequency: 120, duration: 0.14, type: 'square', gain: 0.08, slideTo: 62 });
  }

  beep(frequency = 880) {
    this.tone({ frequency, duration: 0.085, type: 'sine', gain: 0.055 });
  }

  ledBeep(index) {
    const sequence = [740, 790, 840, 890, 940, 990, 1040, 1090];
    this.tone({
      frequency: sequence[index % sequence.length],
      duration: 0.08,
      type: 'sine',
      gain: 0.05
    });
  }

  success() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((frequency, index) => {
      this.tone({
        frequency,
        duration: 0.28,
        type: 'triangle',
        gain: 0.06,
        delay: index * 0.11
      });
    });
  }

  error() {
    this.tone({ frequency: 190, duration: 0.34, type: 'sawtooth', gain: 0.06, slideTo: 92 });
    this.tone({ frequency: 142, duration: 0.34, type: 'square', gain: 0.035, delay: 0.08, slideTo: 76 });
  }

  clickCable() {
    this.tone({ frequency: 460, duration: 0.04, type: 'triangle', gain: 0.03 });
  }
}
