// Studio-Grade Web Audio Holiday Music Box Engine
// Features: Algorithmic Stereo Concert-Hall Convolution Reverb, Authentic Celesta Tines,
// Felt Piano Harp Arpeggios, Lush Detuned String Pad, and Real-Time Energy Analyser.
// Suite: "Silent Night (平安夜)" + "We Wish You a Merry Christmas" in warm F Major / C Major.

const NOTE_FREQ = {
  C2: 65.41,  F2: 87.31,  G2: 98.00,  A2: 110.00, Bb2: 116.54,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, Bb5: 932.33, B5: 987.77,
  C6: 1046.50, D6: 1174.66, E6: 1318.51, F6: 1396.91
};

// Each event: { beat, mel, dur, vel, arp?, pad? }
// 3/4 Waltz time, 1 beat = 0.56s (~107 BPM gentle dreamlike music-box waltz)
const HOLIDAY_SUITE = [
  // ================= SECTION 1: SILENT NIGHT (平安夜, F Major, 3/4) =================
  // Bar 1-2: "Si-lent night" (C5. D5 C5 | A4---)
  { beat: 0.0,  mel: 'C5', dur: 1.5, vel: 0.24, arp: ['F3', 'C4', 'F4', 'A4'], pad: ['F3', 'A3', 'C4'] },
  { beat: 1.5,  mel: 'D5', dur: 0.5, vel: 0.19 },
  { beat: 2.0,  mel: 'C5', dur: 1.0, vel: 0.21 },
  { beat: 3.0,  mel: 'A4', dur: 2.8, vel: 0.22, arp: ['F3', 'C4', 'F4', 'A4'] },

  // Bar 3-4: "Ho-ly night" (C5. D5 C5 | A4---)
  { beat: 6.0,  mel: 'C5', dur: 1.5, vel: 0.24, arp: ['F3', 'C4', 'A4', 'C5'], pad: ['F3', 'A3', 'C4'] },
  { beat: 7.5,  mel: 'D5', dur: 0.5, vel: 0.19 },
  { beat: 8.0,  mel: 'C5', dur: 1.0, vel: 0.21 },
  { beat: 9.0,  mel: 'A4', dur: 2.8, vel: 0.22, arp: ['F3', 'C4', 'F4', 'A4'] },

  // Bar 5-6: "All is calm" (G5-- G5 | E5---)
  { beat: 12.0, mel: 'G5', dur: 2.0, vel: 0.25, arp: ['C3', 'G3', 'C4', 'E4'], pad: ['C3', 'G3', 'Bb3'] },
  { beat: 14.0, mel: 'G5', dur: 1.0, vel: 0.22 },
  { beat: 15.0, mel: 'E5', dur: 2.8, vel: 0.23, arp: ['C3', 'G3', 'Bb3', 'E4'] },

  // Bar 7-8: "All is bright" (F5-- F5 | C5---)
  { beat: 18.0, mel: 'F5', dur: 2.0, vel: 0.25, arp: ['F3', 'C4', 'F4', 'A4'], pad: ['F3', 'A3', 'C4'] },
  { beat: 20.0, mel: 'F5', dur: 1.0, vel: 0.22 },
  { beat: 21.0, mel: 'C5', dur: 2.8, vel: 0.22, arp: ['F3', 'C4', 'F4', 'A4'] },

  // Bar 9-10: "Round yon vir-gin" (D5-- D5 | F5. E5 D5)
  { beat: 24.0, mel: 'D5', dur: 2.0, vel: 0.24, arp: ['Bb2', 'F3', 'Bb3', 'D4'], pad: ['Bb2', 'F3', 'D4'] },
  { beat: 26.0, mel: 'D5', dur: 1.0, vel: 0.21 },
  { beat: 27.0, mel: 'F5', dur: 1.5, vel: 0.25, arp: ['Bb2', 'F3', 'D4', 'F4'] },
  { beat: 28.5, mel: 'E5', dur: 0.5, vel: 0.20 },
  { beat: 29.0, mel: 'D5', dur: 1.0, vel: 0.21 },

  // Bar 11-12: "Mo-ther and child" (C5. D5 C5 | A4---)
  { beat: 30.0, mel: 'C5', dur: 1.5, vel: 0.24, arp: ['F3', 'C4', 'F4', 'A4'], pad: ['F3', 'A3', 'C4'] },
  { beat: 31.5, mel: 'D5', dur: 0.5, vel: 0.19 },
  { beat: 32.0, mel: 'C5', dur: 1.0, vel: 0.21 },
  { beat: 33.0, mel: 'A4', dur: 2.8, vel: 0.22, arp: ['F3', 'C4', 'F4', 'A4'] },

  // Bar 13-14: "Sleep in hea-ven-ly" (G5-- G5 | Bb5. G5 E5)
  { beat: 36.0, mel: 'G5', dur: 2.0, vel: 0.25, arp: ['C3', 'G3', 'C4', 'E4'], pad: ['C3', 'G3', 'Bb3'] },
  { beat: 38.0, mel: 'G5', dur: 1.0, vel: 0.22 },
  { beat: 39.0, mel: 'Bb5', dur: 1.5, vel: 0.26, arp: ['C3', 'G3', 'Bb3', 'E4'] },
  { beat: 40.5, mel: 'G5', dur: 0.5, vel: 0.21 },
  { beat: 41.0, mel: 'E5', dur: 1.0, vel: 0.22 },

  // Bar 15-16: "Peace..." (F5--- | A5---)
  { beat: 42.0, mel: 'F5', dur: 2.8, vel: 0.26, arp: ['F3', 'C4', 'F4', 'A4'], pad: ['F3', 'A3', 'C4'] },
  { beat: 45.0, mel: 'A5', dur: 2.8, vel: 0.24, arp: ['D3', 'A3', 'D4', 'F4'] },

  // Bar 17-18: "Sleep in hea-ven-ly peace" (F5 C5 A4 | C5. Bb4 G4 | F4---)
  { beat: 48.0, mel: 'F5', dur: 1.0, vel: 0.23, arp: ['F3', 'C4', 'F4', 'A4'], pad: ['F3', 'C4', 'F4'] },
  { beat: 49.0, mel: 'C5', dur: 1.0, vel: 0.20 },
  { beat: 50.0, mel: 'A4', dur: 1.0, vel: 0.19 },
  { beat: 51.0, mel: 'C5', dur: 1.5, vel: 0.22, arp: ['C3', 'G3', 'Bb3', 'E4'], pad: ['C3', 'G3', 'Bb3'] },
  { beat: 52.5, mel: 'Bb4', dur: 0.5, vel: 0.18 },
  { beat: 53.0, mel: 'G4', dur: 1.0, vel: 0.19 },
  { beat: 54.0, mel: 'F4', dur: 3.5, vel: 0.24, arp: ['F3', 'C4', 'F4', 'A4', 'C5'], pad: ['F3', 'A3', 'C4'] },

  // ================= SECTION 2: WE WISH YOU A MERRY CHRISTMAS (Warm Music-Box Waltz) =================
  // Pickup + Bar 1: "We wish you a Mer-ry" (C5 | F5 F5 G5 F5 E5)
  { beat: 59.0, mel: 'C5', dur: 1.0, vel: 0.21 },
  { beat: 60.0, mel: 'F5', dur: 1.0, vel: 0.25, arp: ['F3', 'C4', 'F4', 'A4'], pad: ['F3', 'A3', 'C4'] },
  { beat: 61.0, mel: 'F5', dur: 0.5, vel: 0.20 },
  { beat: 61.5, mel: 'G5', dur: 0.5, vel: 0.21 },
  { beat: 62.0, mel: 'F5', dur: 0.5, vel: 0.21 },
  { beat: 62.5, mel: 'E5', dur: 0.5, vel: 0.20 },

  // Bar 2: "Christ-mas, we" (D5 D5 D5)
  { beat: 63.0, mel: 'D5', dur: 1.0, vel: 0.24, arp: ['Bb2', 'F3', 'Bb3', 'D4'], pad: ['Bb2', 'F3', 'D4'] },
  { beat: 64.0, mel: 'D5', dur: 1.0, vel: 0.21 },
  { beat: 65.0, mel: 'D5', dur: 1.0, vel: 0.21 },

  // Bar 3: "wish you a Mer-ry" (G5 G5 A5 G5 F5)
  { beat: 66.0, mel: 'G5', dur: 1.0, vel: 0.25, arp: ['G2', 'D3', 'G3', 'Bb3'], pad: ['G3', 'Bb3', 'D4'] },
  { beat: 67.0, mel: 'G5', dur: 0.5, vel: 0.21 },
  { beat: 67.5, mel: 'A5', dur: 0.5, vel: 0.23 },
  { beat: 68.0, mel: 'G5', dur: 0.5, vel: 0.21 },
  { beat: 68.5, mel: 'F5', dur: 0.5, vel: 0.20 },

  // Bar 4: "Christ-mas, we" (E5 C5 C5)
  { beat: 69.0, mel: 'E5', dur: 1.0, vel: 0.24, arp: ['C3', 'G3', 'C4', 'E4'], pad: ['C3', 'G3', 'E4'] },
  { beat: 70.0, mel: 'C5', dur: 1.0, vel: 0.20 },
  { beat: 71.0, mel: 'C5', dur: 1.0, vel: 0.20 },

  // Bar 5: "wish you a Mer-ry" (A5 A5 Bb5 A5 G5)
  { beat: 72.0, mel: 'A5', dur: 1.0, vel: 0.26, arp: ['A2', 'E3', 'A3', 'C4'], pad: ['A3', 'C4', 'E4'] },
  { beat: 73.0, mel: 'A5', dur: 0.5, vel: 0.22 },
  { beat: 73.5, mel: 'Bb5', dur: 0.5, vel: 0.24 },
  { beat: 74.0, mel: 'A5', dur: 0.5, vel: 0.22 },
  { beat: 74.5, mel: 'G5', dur: 0.5, vel: 0.21 },

  // Bar 6: "Christ-mas and a" (F5 D5 C5 C5)
  { beat: 75.0, mel: 'F5', dur: 1.0, vel: 0.24, arp: ['D3', 'A3', 'D4', 'F4'], pad: ['D3', 'A3', 'F4'] },
  { beat: 76.0, mel: 'D5', dur: 1.0, vel: 0.21 },
  { beat: 77.0, mel: 'C5', dur: 0.5, vel: 0.19 },
  { beat: 77.5, mel: 'C5', dur: 0.5, vel: 0.20 },

  // Bar 7-8: "Hap-py New Year!" (D5 G5 E5 | F5---)
  { beat: 78.0, mel: 'D5', dur: 1.0, vel: 0.23, arp: ['G2', 'D3', 'Bb3', 'D4'], pad: ['G3', 'Bb3', 'D4'] },
  { beat: 79.0, mel: 'G5', dur: 1.0, vel: 0.24, arp: ['C3', 'G3', 'C4', 'E4'] },
  { beat: 80.0, mel: 'E5', dur: 1.0, vel: 0.23 },
  { beat: 81.0, mel: 'F5', dur: 4.5, vel: 0.27, arp: ['F3', 'C4', 'F4', 'A4', 'C5', 'F5'], pad: ['F3', 'A3', 'C4'] }
];

const TOTAL_BEATS = 87.0;
const BEAT_SEC = 0.56;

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

  _createHallImpulse(ctx, seconds = 2.8, decay = 2.4) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        // Smooth velvet noise tail
        data[i] = (Math.random() * 2 - 1) * env * 0.55;
      }
    }
    return impulse;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.55;

    // Gentle mastering compressor to keep volume lush & never clipping
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 3.5;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.85;
    this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);

    // Stereo Concert-Hall Convolution Reverb
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this._createHallImpulse(this.ctx, 2.9, 2.5);

    const reverbFilter = this.ctx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 3400;

    this.wetGain = this.ctx.createGain();
    this.wetGain.gain.value = 0.42;

    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 0.82;

    this.dryGain.connect(comp);
    this.reverbNode.connect(reverbFilter);
    reverbFilter.connect(this.wetGain);
    this.wetGain.connect(comp);

    comp.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  // Authentic warm celesta / music-box tine voice (never harsh/beepy)
  playCelestaNote(freq, time, velocity = 0.24, duration = 2.1) {
    if (!this.ctx || !freq) return;

    const oscFund = this.ctx.createOscillator();
    const oscBell = this.ctx.createOscillator();
    const bellGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    oscFund.type = 'sine';
    oscFund.frequency.setValueAtTime(freq, time);

    // Subtle crystalline 2x shimmer harmonic slightly detuned for organic warmth
    oscBell.type = 'sine';
    oscBell.frequency.setValueAtTime(freq * 2.0015, time);

    bellGain.gain.setValueAtTime(0.18, time);
    bellGain.gain.exponentialRampToValueAtTime(0.001, time + Math.min(0.65, duration * 0.4));

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4200, time);
    filter.frequency.exponentialRampToValueAtTime(1400, time + duration);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(velocity, time + 0.014);
    env.gain.exponentialRampToValueAtTime(velocity * 0.32, time + 0.42);
    env.gain.exponentialRampToValueAtTime(0.0006, time + duration);

    oscFund.connect(filter);
    oscBell.connect(bellGain);
    bellGain.connect(filter);
    filter.connect(env);

    env.connect(this.dryGain);
    env.connect(this.reverbNode);

    oscFund.start(time);
    oscBell.start(time);
    oscFund.stop(time + duration + 0.06);
    oscBell.stop(time + duration + 0.06);
  }

  // Soft felt piano / harp arpeggio accompaniment
  playHarpArp(notes, startTime) {
    if (!this.ctx || !notes) return;
    notes.forEach((n, idx) => {
      const freq = NOTE_FREQ[n];
      if (!freq) return;
      const t = startTime + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1150, t);
      filter.frequency.exponentialRampToValueAtTime(480, t + 1.8);

      const v = 0.095 - idx * 0.008;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(Math.max(0.04, v), t + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0005, t + 2.1);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.dryGain);
      env.connect(this.reverbNode);

      osc.start(t);
      osc.stop(t + 2.15);
    });
  }

  // Lush warm string pad swelling softly underneath
  playWarmPadChord(notes, startTime, duration = 3.2) {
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
        filter.frequency.setValueAtTime(520, startTime);

        env.gain.setValueAtTime(0.0001, startTime);
        env.gain.linearRampToValueAtTime(0.018, startTime + 0.75);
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
    // Sparkling Fmaj9 fairy harp glissando
    const chord = [523.25, 659.25, 698.46, 880.0, 1046.5, 1396.91];
    chord.forEach((f, idx) => {
      this.playCelestaNote(f, now + idx * 0.05, 0.13, 2.2);
    });
    this.beatPulse = 0.95;
  }

  _scheduleAhead() {
    if (!this.isPlaying || !this.ctx) return;
    const lookahead = 0.25;
    const now = this.ctx.currentTime;

    while (true) {
      const ev = HOLIDAY_SUITE[this.eventIndex];
      const evTime = this.nextLoopStartTime + ev.beat * BEAT_SEC;
      if (evTime > now + lookahead) break;

      if (ev.mel && NOTE_FREQ[ev.mel]) {
        this.playCelestaNote(NOTE_FREQ[ev.mel], evTime, ev.vel || 0.22, Math.max(1.2, ev.dur * BEAT_SEC * 1.45));
      }
      if (ev.arp) {
        this.playHarpArp(ev.arp, evTime);
        this.beatPulse = Math.max(this.beatPulse, 0.72);
      } else {
        this.beatPulse = Math.max(this.beatPulse, 0.32);
      }
      if (ev.pad) {
        this.playWarmPadChord(ev.pad, evTime, 3.4);
      }

      this.eventIndex++;
      if (this.eventIndex >= HOLIDAY_SUITE.length) {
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
