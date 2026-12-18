// Studio-Grade Web Audio Holiday Music Box Engine
// Features: Algorithmic Stereo Concert-Hall Convolution Reverb, Authentic Celesta Tines,
// Festive Sleigh-Bell Sparkle, Felt Piano Arpeggios, Warm String Pad, and Energy Analyser.
// Melody: Full "Jingle Bells (铃儿响叮当)" Chorus + Verse in joyful C Major (4/4, ~130 BPM).

const NOTE_FREQ = {
  C2: 65.41,  F2: 87.31,  G2: 98.00,  A2: 110.00,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  C6: 1046.50, D6: 1174.66, E6: 1318.51, G6: 1567.98
};

// Full Jingle Bells in C Major (4/4 time, 1 beat = 0.45s)
const JINGLE_BELLS = [
  // ==================== CHORUS PART 1 ====================
  // Bar 1: Jin-gle bells (E5 E5 E5-)
  { beat: 0.0,  mel: 'E5', dur: 1.0, vel: 0.25, arp: ['C3', 'G3', 'C4', 'E4'], pad: ['C3', 'E3', 'G3'], bell: true },
  { beat: 1.0,  mel: 'E5', dur: 1.0, vel: 0.22 },
  { beat: 2.0,  mel: 'E5', dur: 2.0, vel: 0.24, bell: true },

  // Bar 2: Jin-gle bells (E5 E5 E5-)
  { beat: 4.0,  mel: 'E5', dur: 1.0, vel: 0.25, arp: ['C3', 'G3', 'C4', 'E4'], bell: true },
  { beat: 5.0,  mel: 'E5', dur: 1.0, vel: 0.22 },
  { beat: 6.0,  mel: 'E5', dur: 2.0, vel: 0.24, bell: true },

  // Bar 3: Jin-gle all the (E5 G5 C5. D5)
  { beat: 8.0,  mel: 'E5', dur: 1.0, vel: 0.25, arp: ['C3', 'G3', 'C4', 'E4'], pad: ['C3', 'G3', 'C4'], bell: true },
  { beat: 9.0,  mel: 'G5', dur: 1.0, vel: 0.26 },
  { beat: 10.0, mel: 'C5', dur: 1.5, vel: 0.23, bell: true },
  { beat: 11.5, mel: 'D5', dur: 0.5, vel: 0.21 },

  // Bar 4: way! (E5----)
  { beat: 12.0, mel: 'E5', dur: 3.8, vel: 0.26, arp: ['C3', 'G3', 'E4', 'G4', 'C5'], bell: true },

  // Bar 5: Oh what fun it (F5 F5 F5. F5)
  { beat: 16.0, mel: 'F5', dur: 1.0, vel: 0.25, arp: ['F2', 'C3', 'F3', 'A3'], pad: ['F3', 'A3', 'C4'], bell: true },
  { beat: 17.0, mel: 'F5', dur: 1.0, vel: 0.23 },
  { beat: 18.0, mel: 'F5', dur: 1.5, vel: 0.24, bell: true },
  { beat: 19.5, mel: 'F5', dur: 0.5, vel: 0.21 },

  // Bar 6: is to ride in a (F5 E5 E5 E5 E5)
  { beat: 20.0, mel: 'F5', dur: 1.0, vel: 0.24, arp: ['C3', 'G3', 'C4', 'E4'], pad: ['C3', 'E3', 'G3'], bell: true },
  { beat: 21.0, mel: 'E5', dur: 1.0, vel: 0.23 },
  { beat: 22.0, mel: 'E5', dur: 1.0, vel: 0.22, bell: true },
  { beat: 23.0, mel: 'E5', dur: 0.5, vel: 0.20 },
  { beat: 23.5, mel: 'E5', dur: 0.5, vel: 0.20 },

  // Bar 7: one-horse o-pen (E5 D5 D5 E5)
  { beat: 24.0, mel: 'E5', dur: 1.0, vel: 0.24, arp: ['D3', 'A3', 'D4', 'F4'], pad: ['D3', 'F3', 'A3'], bell: true },
  { beat: 25.0, mel: 'D5', dur: 1.0, vel: 0.22 },
  { beat: 26.0, mel: 'D5', dur: 1.0, vel: 0.22, bell: true },
  { beat: 27.0, mel: 'E5', dur: 1.0, vel: 0.23 },

  // Bar 8: sleigh, hey! (D5-- G5--)
  { beat: 28.0, mel: 'D5', dur: 2.0, vel: 0.24, arp: ['G2', 'D3', 'G3', 'B3'], pad: ['G3', 'B3', 'D4'], bell: true },
  { beat: 30.0, mel: 'G5', dur: 2.0, vel: 0.27, arp: ['G3', 'B3', 'D4', 'G4'], bell: true },

  // ==================== CHORUS PART 2 ====================
  // Bar 9: Jin-gle bells (E5 E5 E5-)
  { beat: 32.0, mel: 'E5', dur: 1.0, vel: 0.26, arp: ['C3', 'G3', 'C4', 'E4'], pad: ['C3', 'E3', 'G3'], bell: true },
  { beat: 33.0, mel: 'E5', dur: 1.0, vel: 0.23 },
  { beat: 34.0, mel: 'E5', dur: 2.0, vel: 0.25, bell: true },

  // Bar 10: Jin-gle bells (E5 E5 E5-)
  { beat: 36.0, mel: 'E5', dur: 1.0, vel: 0.26, arp: ['C3', 'G3', 'C4', 'E4'], bell: true },
  { beat: 37.0, mel: 'E5', dur: 1.0, vel: 0.23 },
  { beat: 38.0, mel: 'E5', dur: 2.0, vel: 0.25, bell: true },

  // Bar 11: Jin-gle all the (E5 G5 C5. D5)
  { beat: 40.0, mel: 'E5', dur: 1.0, vel: 0.26, arp: ['C3', 'G3', 'C4', 'E4'], pad: ['C3', 'G3', 'C4'], bell: true },
  { beat: 41.0, mel: 'G5', dur: 1.0, vel: 0.27 },
  { beat: 42.0, mel: 'C5', dur: 1.5, vel: 0.24, bell: true },
  { beat: 43.5, mel: 'D5', dur: 0.5, vel: 0.22 },

  // Bar 12: way! (E5----)
  { beat: 44.0, mel: 'E5', dur: 3.8, vel: 0.26, arp: ['C3', 'G3', 'E4', 'G4', 'C5'], bell: true },

  // Bar 13: Oh what fun it (F5 F5 F5. F5)
  { beat: 48.0, mel: 'F5', dur: 1.0, vel: 0.26, arp: ['F2', 'C3', 'F3', 'A3'], pad: ['F3', 'A3', 'C4'], bell: true },
  { beat: 49.0, mel: 'F5', dur: 1.0, vel: 0.23 },
  { beat: 50.0, mel: 'F5', dur: 1.5, vel: 0.25, bell: true },
  { beat: 51.5, mel: 'F5', dur: 0.5, vel: 0.21 },

  // Bar 14: is to ride in a (F5 E5 E5 E5 E5)
  { beat: 52.0, mel: 'F5', dur: 1.0, vel: 0.25, arp: ['C3', 'G3', 'C4', 'E4'], pad: ['C3', 'E3', 'G3'], bell: true },
  { beat: 53.0, mel: 'E5', dur: 1.0, vel: 0.23 },
  { beat: 54.0, mel: 'E5', dur: 1.0, vel: 0.22, bell: true },
  { beat: 55.0, mel: 'E5', dur: 0.5, vel: 0.20 },
  { beat: 55.5, mel: 'E5', dur: 0.5, vel: 0.20 },

  // Bar 15: one-horse o-pen (G5 G5 F5 D5)
  { beat: 56.0, mel: 'G5', dur: 1.0, vel: 0.27, arp: ['G2', 'D3', 'G3', 'B3'], pad: ['G3', 'B3', 'F4'], bell: true },
  { beat: 57.0, mel: 'G5', dur: 1.0, vel: 0.25 },
  { beat: 58.0, mel: 'F5', dur: 1.0, vel: 0.24, bell: true },
  { beat: 59.0, mel: 'D5', dur: 1.0, vel: 0.23 },

  // Bar 16: sleigh! (C5----)
  { beat: 60.0, mel: 'C5', dur: 3.8, vel: 0.27, arp: ['C3', 'G3', 'C4', 'E4', 'G4', 'C5'], pad: ['C3', 'E3', 'G3'], bell: true },

  // ==================== VERSE ("Dashing through the snow...") ====================
  // Bar 17: Dash-ing through the (G4 E5 D5 C5)
  { beat: 64.0, mel: 'G4', dur: 1.0, vel: 0.21, arp: ['C3', 'G3', 'C4', 'E4'], pad: ['C3', 'E3', 'G3'] },
  { beat: 65.0, mel: 'E5', dur: 1.0, vel: 0.24 },
  { beat: 66.0, mel: 'D5', dur: 1.0, vel: 0.22 },
  { beat: 67.0, mel: 'C5', dur: 1.0, vel: 0.22 },

  // Bar 18: snow, in a (G4--- G4 G4)
  { beat: 68.0, mel: 'G4', dur: 3.0, vel: 0.21, arp: ['C3', 'G3', 'C4', 'E4'] },
  { beat: 71.0, mel: 'G4', dur: 0.5, vel: 0.19 },
  { beat: 71.5, mel: 'G4', dur: 0.5, vel: 0.19 },

  // Bar 19: one-horse o-pen (G4 E5 D5 C5)
  { beat: 72.0, mel: 'G4', dur: 1.0, vel: 0.22, arp: ['C3', 'G3', 'C4', 'E4'], pad: ['C3', 'E3', 'G3'] },
  { beat: 73.0, mel: 'E5', dur: 1.0, vel: 0.24 },
  { beat: 74.0, mel: 'D5', dur: 1.0, vel: 0.22 },
  { beat: 75.0, mel: 'C5', dur: 1.0, vel: 0.22 },

  // Bar 20: sleigh (A4----)
  { beat: 76.0, mel: 'A4', dur: 3.5, vel: 0.23, arp: ['F2', 'C3', 'F3', 'A3'], pad: ['F3', 'A3', 'C4'] },

  // Bar 21: O'er the fields we (A4 F5 E5 D5)
  { beat: 80.0, mel: 'A4', dur: 1.0, vel: 0.22, arp: ['F2', 'C3', 'F3', 'A3'] },
  { beat: 81.0, mel: 'F5', dur: 1.0, vel: 0.25 },
  { beat: 82.0, mel: 'E5', dur: 1.0, vel: 0.23 },
  { beat: 83.0, mel: 'D5', dur: 1.0, vel: 0.23 },

  // Bar 22: go, laugh-ing all the (G5 G5 G5 G5)
  { beat: 84.0, mel: 'B4', dur: 3.0, vel: 0.22, arp: ['G2', 'D3', 'G3', 'B3'], pad: ['G3', 'B3', 'D4'] },
  { beat: 87.0, mel: 'G5', dur: 1.0, vel: 0.25 },

  // Bar 23: way! (G5 F5 D5)
  { beat: 88.0, mel: 'G5', dur: 1.0, vel: 0.26, arp: ['G2', 'D3', 'G3', 'B3'], bell: true },
  { beat: 89.0, mel: 'G5', dur: 1.0, vel: 0.24 },
  { beat: 90.0, mel: 'F5', dur: 1.0, vel: 0.24, bell: true },
  { beat: 91.0, mel: 'D5', dur: 1.0, vel: 0.23 },

  // Bar 24: (E5----) resolving gently back to Chorus
  { beat: 92.0, mel: 'E5', dur: 3.6, vel: 0.25, arp: ['C3', 'G3', 'C4', 'E4', 'G4'], pad: ['C3', 'E3', 'G3'], bell: true }
];

const TOTAL_BEATS = 96.0;
const BEAT_SEC = 0.45;

export class CelestialAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.dataArray = null;
    this.reverbNode = null;
    this.isPlaying = false;
    this.beatPulse = 0;

    this.schedulerId = null;
    this.nextLoopStartTime = 0;
    this.eventIndex = 0;
  }

  _createHallImpulse(ctx, seconds = 2.6, decay = 2.5) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * 0.52;
      }
    }
    return impulse;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.56;

    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 3.5;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.85;
    this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);

    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this._createHallImpulse(this.ctx, 2.6, 2.5);

    const reverbFilter = this.ctx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 3600;

    this.wetGain = this.ctx.createGain();
    this.wetGain.gain.value = 0.38;

    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 0.85;

    this.dryGain.connect(comp);
    this.reverbNode.connect(reverbFilter);
    reverbFilter.connect(this.wetGain);
    this.wetGain.connect(comp);

    comp.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  playCelestaNote(freq, time, velocity = 0.24, duration = 1.65) {
    if (!this.ctx || !freq) return;

    const oscFund = this.ctx.createOscillator();
    const oscBell = this.ctx.createOscillator();
    const bellGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    oscFund.type = 'sine';
    oscFund.frequency.setValueAtTime(freq, time);

    oscBell.type = 'sine';
    oscBell.frequency.setValueAtTime(freq * 2.0015, time);

    bellGain.gain.setValueAtTime(0.20, time);
    bellGain.gain.exponentialRampToValueAtTime(0.001, time + Math.min(0.55, duration * 0.4));

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4600, time);
    filter.frequency.exponentialRampToValueAtTime(1600, time + duration);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(velocity, time + 0.011);
    env.gain.exponentialRampToValueAtTime(velocity * 0.34, time + 0.32);
    env.gain.exponentialRampToValueAtTime(0.0006, time + duration);

    oscFund.connect(filter);
    oscBell.connect(bellGain);
    bellGain.connect(filter);
    filter.connect(env);

    env.connect(this.dryGain);
    env.connect(this.reverbNode);

    oscFund.start(time);
    oscBell.start(time);
    oscFund.stop(time + duration + 0.05);
    oscBell.stop(time + duration + 0.05);
  }

  // Delicate high-frequency festive sleigh-bell shimmer
  playSleighBellSparkle(time) {
    if (!this.ctx) return;
    const freqs = [2637.02, 3135.96, 4186.01]; // E6, G6, C7 crystalline jingle
    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + i * 11, time);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.018, time + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0002, time + 0.24);
      osc.connect(env);
      env.connect(this.reverbNode);
      osc.start(time);
      osc.stop(time + 0.28);
    });
  }

  playHarpArp(notes, startTime) {
    if (!this.ctx || !notes) return;
    notes.forEach((n, idx) => {
      const freq = NOTE_FREQ[n];
      if (!freq) return;
      const t = startTime + idx * 0.045;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1250, t);
      filter.frequency.exponentialRampToValueAtTime(520, t + 1.5);

      const v = 0.095 - idx * 0.008;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(Math.max(0.04, v), t + 0.016);
      env.gain.exponentialRampToValueAtTime(0.0005, t + 1.75);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.dryGain);
      env.connect(this.reverbNode);

      osc.start(t);
      osc.stop(t + 1.8);
    });
  }

  playWarmPadChord(notes, startTime, duration = 2.6) {
    if (!this.ctx || !notes) return;
    notes.forEach((n) => {
      const freq = NOTE_FREQ[n];
      if (!freq) return;
      [-4, 4].forEach((cents) => {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, startTime);
        osc.detune.setValueAtTime(cents, startTime);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(540, startTime);

        env.gain.setValueAtTime(0.0001, startTime);
        env.gain.linearRampToValueAtTime(0.015, startTime + 0.55);
        env.gain.exponentialRampToValueAtTime(0.0004, startTime + duration);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.reverbNode);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.08);
      });
    });
  }

  playChimeBurst() {
    this.init();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    const now = this.ctx.currentTime + 0.02;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    chord.forEach((f, idx) => {
      this.playCelestaNote(f, now + idx * 0.045, 0.13, 2.0);
    });
    this.beatPulse = 0.95;
  }

  _scheduleAhead() {
    if (!this.isPlaying || !this.ctx) return;
    const lookahead = 0.25;
    const now = this.ctx.currentTime;

    while (true) {
      const ev = JINGLE_BELLS[this.eventIndex];
      const evTime = this.nextLoopStartTime + ev.beat * BEAT_SEC;
      if (evTime > now + lookahead) break;

      if (ev.mel && NOTE_FREQ[ev.mel]) {
        this.playCelestaNote(NOTE_FREQ[ev.mel], evTime, ev.vel || 0.23, Math.max(0.9, ev.dur * BEAT_SEC * 1.4));
      }
      if (ev.bell) {
        this.playSleighBellSparkle(evTime);
      }
      if (ev.arp) {
        this.playHarpArp(ev.arp, evTime);
        this.beatPulse = Math.max(this.beatPulse, 0.78);
      } else {
        this.beatPulse = Math.max(this.beatPulse, 0.36);
      }
      if (ev.pad) {
        this.playWarmPadChord(ev.pad, evTime, 2.6);
      }

      this.eventIndex++;
      if (this.eventIndex >= JINGLE_BELLS.length) {
        this.eventIndex = 0;
        this.nextLoopStartTime += TOTAL_BEATS * BEAT_SEC;
      }
    }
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
    this.eventIndex = 0;
    this.nextLoopStartTime = this.ctx.currentTime + 0.08;
    this._scheduleAhead();
    this.schedulerId = window.setInterval(() => this._scheduleAhead(), 80);
  }

  stop() {
    this.isPlaying = false;
    if (this.schedulerId) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  getEnergy() {
    this.beatPulse *= 0.94;
    if (!this.analyser || !this.isPlaying) {
      return this.beatPulse * 0.45;
    }
    this.analyser.getByteFrequencyData(this.dataArray);
    let sum = 0;
    const len = 36;
    for (let i = 0; i < len; i++) {
      sum += this.dataArray[i];
    }
    const avg = sum / (len * 255);
    return Math.min(1.2, avg * 2.2 + this.beatPulse * 0.4);
  }
}
