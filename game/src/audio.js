// Langit Fajar sound: everything is synthesised with WebAudio, no audio files.
// Engine hum follows the throttle, wind follows the speed; events are short chimes.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.engine = null;
    this.engineGain = null;
    this.wind = null;
    this.windGain = null;
    this.muted = false;
    this.unlocked = false;
  }

  /** Start the audio graph on the first user gesture (browsers require one). */
  unlock() {
    if (this.unlocked) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.unlocked = true;
      const engine = this.ctx.createOscillator();
      engine.type = 'sawtooth';
      engine.frequency.value = 70;
      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 320;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;
      engine.connect(engineFilter).connect(this.engineGain).connect(this.ctx.destination);
      engine.start();
      this.engine = engine;
      const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 480;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0;
      noise.connect(windFilter).connect(this.windGain).connect(this.ctx.destination);
      noise.start();
      this.wind = noise;
    } catch {
      this.ctx = null;
    }
  }

  /** Continuous engine and wind levels from the plane's throttle and speed. */
  update(throttle, speed, playing) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const engineLevel = playing ? 0.045 + throttle * 0.05 : 0.0;
    this.engineGain.gain.setTargetAtTime(engineLevel, t, 0.1);
    this.engine.frequency.setTargetAtTime(58 + throttle * 70 + speed * 0.12, t, 0.1);
    this.windGain.gain.setTargetAtTime(playing ? 0.012 + speed * 0.00035 : 0.0, t, 0.2);
  }

  tone(freq, dur, type, level, when) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + (when || 0);
    const osc = this.ctx.createOscillator();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level || 0.12, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  ring() {
    this.tone(880, 0.35, 'sine', 0.14);
    this.tone(1318, 0.4, 'sine', 0.1, 0.07);
  }

  crateHit() {
    this.tone(523, 0.25, 'triangle', 0.14);
    this.tone(784, 0.35, 'triangle', 0.12, 0.08);
  }

  thud() {
    this.tone(90, 0.3, 'sine', 0.22);
  }

  alarm() {
    this.tone(440, 0.16, 'square', 0.05);
    this.tone(440, 0.16, 'square', 0.05, 0.22);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) {
      this.engineGain.gain.value = 0;
      this.windGain.gain.value = 0;
    }
    return this.muted;
  }
}
