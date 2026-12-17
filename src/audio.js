// Procedural Web Audio Crystal Music Box + Warm Ambient Pad + Real-Time Energy Analyzer
// Zero external audio assets needed — works 100% locally.

const NOTE_FREQ = {
  D3: 146.83, G3: 196.00, A3: 220.00, Bb3: 233.08, C4: 261.63,
  D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00,
  Bb4: 466.16, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46,
  G5: 783.99, A5: 880.00, Bb5: 932.33, C6: 1046.50, D6: 1174.66
};

// Dreamy celesta arrangement inspired by winter bells & holiday carols
const MELODY_SEQUENCE = [
  // Bar 1-2: Carol of the Bells crystalline motif
  ['F5', 'D3', 'A3'], ['E5'], ['F5'], ['D5', 'F4'],
  ['F5', 'D3', 'A3'], ['E5'], ['F5'], ['D5', 'F4'],
  ['F5', 'C4', 'G4'], ['E5'], ['F5'], ['D5', 'G4'],
  ['F5', 'Bb3', 'F4'], ['E5'], ['F5'], ['D5', 'F4'],
  // Bar 3-4: Ascending starlight arpeggio
  ['A5', 'D3', 'A3'], ['G5'], ['A5'], ['F5', 'D4'],
  ['Bb5', 'Bb3', 'F4'], ['A5'], ['G5'], ['F5', 'D4'],
  ['G5', 'C4', 'E4'], ['F5'], ['E5'], ['D5', 'C4'],
  ['E5', 'A3', 'E4'], ['C5'], ['D5', 'D3', 'A3'], ['A4'],
  // Bar 5-6: High celestial shimmer
  ['D6', 'D3', 'A3'], ['C6'], ['Bb5'], ['A5', 'F4'],
  ['G5', 'G3', 'D4'], ['A5'], ['Bb5'], ['G5', 'D4'],
  ['A5', 'A3', 'E4'], ['G5'], ['F5'], ['E5', 'C4'],
  ['D5', 'D3', 'A3'], ['F5'], ['A5'], ['D6']
];

export class CelestialAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.dataArray = null;
    this.isPlaying = false;
    this.stepIndex = 0;
    this.timerId = null;
    this.beatPulse = 0;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.42;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.82;
    this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);

    // Dreamy stereo shimmer delay network
    const delayL = this.ctx.createDelay(1.0);
    const delayR = this.ctx.createDelay(1.0);
    delayL.delayTime.value = 0.34;
    delayR.delayTime.value = 0.46;

    const fbL = this.ctx.createGain();
    const fbR = this.ctx.createGain();
    fbL.gain.value = 0.38;
    fbR.gain.value = 0.35;

    const dampFilter = this.ctx.createBiquadFilter();
    dampFilter.type = 'lowpass';
    dampFilter.frequency.value = 2900;

    this.wetBus = this.ctx.createGain();
    this.wetBus.gain.value = 0.48;

    delayL.connect(fbL);
    fbL.connect(dampFilter);
    dampFilter.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayL);

    delayL.connect(this.wetBus);
    delayR.connect(this.wetBus);

    this.delayInput = delayL;

    this.masterGain.connect(this.analyser);
    this.wetBus.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  playCelestaNote(freq, time, velocity = 0.22, duration = 1.65) {
    if (!this.ctx || !freq) return;

    // Fundamental sine + glassy 2nd/3rd harmonic overtone
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 2.0, time);

    const harmonicGain = this.ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.24, time);
    harmonicGain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(velocity, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc1.connect(env);
    osc2.connect(harmonicGain);
    harmonicGain.connect(env);

    env.connect(this.masterGain);
    env.connect(this.delayInput);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.05);
    osc2.stop(time + duration + 0.05);
  }

  playWarmPad(freq, time, duration = 1.9) {
    if (!this.ctx || !freq) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, time);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.085, time + 0.25);
    env.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    env.connect(this.delayInput);

    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  playChimeBurst() {
    this.init();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    const chord = [587.33, 880.0, 1174.66, 1396.91, 1760.0];
    chord.forEach((f, idx) => {
      this.playCelestaNote(f, now + idx * 0.055, 0.14, 1.8);
    });
    this.beatPulse = 1.0;
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      this.start();
      return true;
    }
  }

  start() {
    this.init();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.isPlaying) return;
    this.isPlaying = true;

    const tick = () => {
      if (!this.isPlaying) return;
      const chord = MELODY_SEQUENCE[this.stepIndex % MELODY_SEQUENCE.length];
      const now = this.ctx.currentTime + 0.03;

      chord.forEach((noteName, idx) => {
        const freq = NOTE_FREQ[noteName];
        if (!freq) return;
        if (idx === 0) {
          this.playCelestaNote(freq, now, 0.21, 1.7);
        } else {
          this.playWarmPad(freq, now, 1.85);
        }
      });

      if (this.stepIndex % 4 === 0) {
        this.beatPulse = 0.85;
      } else {
        this.beatPulse = Math.max(this.beatPulse, 0.35);
      }

      this.stepIndex++;
      this.timerId = window.setTimeout(tick, 315);
    };

    tick();
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  getEnergy() {
    this.beatPulse *= 0.93;
    if (!this.analyser || !this.isPlaying) {
      return this.beatPulse * 0.5;
    }
    this.analyser.getByteFrequencyData(this.dataArray);
    let sum = 0;
    const len = 36;
    for (let i = 0; i < len; i++) {
      sum += this.dataArray[i];
    }
    const avg = sum / (len * 255);
    return Math.min(1.25, avg * 2.4 + this.beatPulse * 0.45);
  }
}
