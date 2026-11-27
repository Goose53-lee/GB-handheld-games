// GB·BOY Acoustic & 4-Channel Chiptune Engine
// Combines realistic mechanical plastic/silicone foley sounds with a true 8-bit PSG synthesizer.

const NOTE_FREQS = {};
(() => {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  for (let oct = 1; oct <= 8; oct++) {
    names.forEach((n, idx) => {
      const midi = (oct + 1) * 12 + idx;
      NOTE_FREQS[`${n}${oct}`] = 440 * Math.pow(2, (midi - 69) / 12);
    });
  }
})();

export function noteFreq(note) {
  if (!note || note === '-' || note === 'R') return 0;
  return NOTE_FREQS[note] || 0;
}

// Songs: step-sequenced 8-bit loops (bpm, steps array of [lead, harmony, bass, drum])
// Drum codes: 'K' kick, 'S' snare, 'H' closed hat, 'O' open hat, '' none
export const SONGS = {
  tetris: {
    bpm: 146,
    stepDiv: 2, // eighth notes
    loop: [
      ['E5', 'B3', 'E2', 'K'], ['-', '-', 'E3', 'H'], ['B4', 'G#3', 'E2', 'S'], ['C5', 'A3', 'E3', 'H'],
      ['D5', 'B3', 'G#2', 'K'], ['-', '-', 'E3', 'H'], ['C5', 'A3', 'G#2', 'S'], ['B4', 'G#3', 'E3', 'H'],
      ['A4', 'E3', 'A2', 'K'], ['-', '-', 'E3', 'H'], ['A4', 'E3', 'A2', 'S'], ['C5', 'A3', 'E3', 'H'],
      ['E5', 'C4', 'A2', 'K'], ['-', '-', 'E3', 'H'], ['D5', 'B3', 'C3', 'S'], ['C5', 'A3', 'B2', 'H'],
      ['B4', 'G#3', 'G#2', 'K'], ['-', '-', 'E3', 'H'], ['B4', 'G#3', 'E2', 'S'], ['C5', 'A3', 'E3', 'H'],
      ['D5', 'B3', 'G#2', 'K'], ['-', '-', 'E3', 'H'], ['E5', 'B3', 'E2', 'S'], ['-', '-', 'E3', 'H'],
      ['C5', 'A3', 'A2', 'K'], ['-', '-', 'E3', 'H'], ['A4', 'E3', 'A2', 'S'], ['-', '-', 'E3', 'H'],
      ['A4', 'E3', 'A2', 'K'], ['-', '-', 'A2', 'S'], ['-', '-', 'B2', 'H'], ['-', '-', 'C3', 'S'],

      ['D5', 'F4', 'D3', 'K'], ['-', '-', 'A2', 'H'], ['F5', 'A4', 'D3', 'S'], ['A5', 'C5', 'D3', 'H'],
      ['G5', 'B4', 'G2', 'K'], ['-', '-', 'D3', 'H'], ['F5', 'A4', 'G2', 'S'], ['E5', 'G4', 'B2', 'H'],
      ['C5', 'E4', 'C3', 'K'], ['-', '-', 'G2', 'H'], ['E5', 'G4', 'C3', 'S'], ['D5', 'F4', 'C3', 'H'],
      ['C5', 'E4', 'A2', 'K'], ['-', '-', 'E3', 'H'], ['B4', 'G#3', 'E2', 'S'], ['B4', 'G#3', 'E3', 'H'],
      ['C5', 'A3', 'G#2', 'K'], ['D5', 'B3', 'E3', 'H'], ['E5', 'C4', 'A2', 'S'], ['-', '-', 'E3', 'H'],
      ['C5', 'A3', 'A2', 'K'], ['-', '-', 'E3', 'H'], ['A4', 'E3', 'A2', 'S'], ['-', '-', 'E3', 'H'],
      ['A4', 'E3', 'A2', 'K'], ['-', '-', 'E2', 'S'], ['-', '-', 'A2', 'K'], ['-', '-', '-', 'H'],
      ['-', '-', '-', ''], ['-', '-', '-', ''], ['-', '-', '-', ''], ['-', '-', '-', '']
    ]
  },
  shooter: {
    bpm: 158,
    stepDiv: 2,
    loop: [
      ['E5', 'B3', 'E2', 'K'], ['E5', '-', 'E2', 'H'], ['G5', 'B3', 'E3', 'S'], ['E5', '-', 'E2', 'H'],
      ['A5', 'C4', 'E2', 'K'], ['G5', '-', 'E3', 'H'], ['F#5', 'B3', 'D2', 'S'], ['D5', '-', 'D3', 'H'],
      ['E5', 'B3', 'C2', 'K'], ['-', '-', 'C3', 'H'], ['B4', 'G3', 'C2', 'S'], ['C5', 'A3', 'C3', 'H'],
      ['D5', 'B3', 'B1', 'K'], ['E5', 'C4', 'B2', 'H'], ['B4', 'F#3', 'B1', 'S'], ['-', '-', 'B2', 'O'],
      ['E5', 'B3', 'E2', 'K'], ['E5', '-', 'E2', 'H'], ['B5', 'E4', 'E3', 'S'], ['A5', '-', 'E2', 'H'],
      ['G5', 'D4', 'G2', 'K'], ['F#5', '-', 'G3', 'H'], ['E5', 'C4', 'A2', 'S'], ['D5', '-', 'A3', 'H'],
      ['C5', 'G3', 'C2', 'K'], ['D5', 'A3', 'C3', 'H'], ['E5', 'B3', 'D2', 'S'], ['F#5', 'D4', 'D3', 'H'],
      ['E5', 'B3', 'E2', 'K'], ['-', '-', 'E3', 'S'], ['E5', 'B3', 'E2', 'K'], ['-', '-', 'B2', 'S']
    ]
  },
  platformer: {
    bpm: 140,
    stepDiv: 2,
    loop: [
      ['C5', 'E4', 'C3', 'K'], ['G4', '-', 'G2', 'H'], ['E4', 'C4', 'C3', 'S'], ['A4', 'F4', 'F2', 'H'],
      ['B4', 'G4', 'G2', 'K'], ['A#4', '-', 'G2', 'H'], ['A4', 'F4', 'C3', 'S'], ['-', '-', 'G2', 'H'],
      ['G4', 'E4', 'C3', 'K'], ['E5', 'G4', 'E3', 'H'], ['G5', 'C5', 'G3', 'S'], ['A5', 'C5', 'F2', 'H'],
      ['F5', 'A4', 'F3', 'K'], ['G5', 'B4', 'G2', 'H'], ['E5', 'G4', 'C3', 'S'], ['C5', 'E4', 'G2', 'H'],
      ['D5', 'F4', 'D3', 'K'], ['B4', 'D4', 'G2', 'H'], ['-', '-', 'B2', 'S'], ['G4', '-', 'G2', 'H'],
      ['C5', 'E4', 'C3', 'K'], ['G4', 'C4', 'E2', 'H'], ['E4', '-', 'G2', 'S'], ['A4', 'C4', 'A2', 'H'],
      ['F4', 'A3', 'F2', 'K'], ['G4', 'B3', 'G2', 'H'], ['C5', 'E4', 'C3', 'S'], ['-', '-', 'G2', 'K'],
      ['C5', 'E4', 'C2', 'S'], ['-', '-', '-', 'H'], ['-', '-', '-', ''], ['-', '-', '-', '']
    ]
  },
  snake: {
    bpm: 136,
    stepDiv: 2,
    loop: [
      ['A4', 'E4', 'A2', 'K'], ['C5', '-', 'A2', 'H'], ['E5', 'A4', 'E3', 'S'], ['A4', '-', 'A2', 'H'],
      ['G4', 'D4', 'G2', 'K'], ['B4', '-', 'G2', 'H'], ['D5', 'G4', 'D3', 'S'], ['G4', '-', 'G2', 'H'],
      ['F4', 'C4', 'F2', 'K'], ['A4', '-', 'F2', 'H'], ['C5', 'F4', 'C3', 'S'], ['E5', '-', 'F2', 'H'],
      ['D5', 'B4', 'E2', 'K'], ['C5', 'A4', 'E3', 'H'], ['B4', 'G#4', 'E2', 'S'], ['E5', 'B4', 'G#2', 'O'],
      ['A4', 'E4', 'A2', 'K'], ['E5', '-', 'A3', 'H'], ['D5', 'A4', 'G2', 'S'], ['C5', '-', 'G3', 'H'],
      ['B4', 'G4', 'F2', 'K'], ['C5', '-', 'F3', 'H'], ['D5', 'G#4', 'E2', 'S'], ['E5', '-', 'E3', 'H'],
      ['A5', 'C5', 'A2', 'K'], ['G5', 'B4', 'E3', 'H'], ['E5', 'A4', 'C3', 'S'], ['C5', 'E4', 'B2', 'H'],
      ['A4', 'C4', 'A2', 'K'], ['-', '-', 'E2', 'S'], ['A4', 'E4', 'A2', 'K'], ['-', '-', '-', 'H']
    ]
  }
};

export class GBBAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.foleyGain = null;
    this.volume = 0.72;
    this.muted = false;
    this.noiseBuffer = null;

    this.currentSongKey = null;
    this.songStep = 0;
    this.seqTimer = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.foleyGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      // Mechanical foley stays audible (softly) even if game speaker volume is turned down!
      this.foleyGain.gain.value = 0.55;
      this.foleyGain.connect(this.ctx.destination);

      this._buildNoiseBuffer();
      this._applyVolume();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _buildNoiseBuffer() {
    const sr = this.ctx.sampleRate;
    const len = sr * 1.5;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    // 15-bit LFSR style crunchy retro noise
    let lfsr = 0x7fff;
    for (let i = 0; i < len; i++) {
      if (i % 6 === 0) {
        const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
        lfsr = (lfsr >> 1) | (bit << 14);
      }
      data[i] = (lfsr & 1) ? 0.85 : -0.85;
    }
    this.noiseBuffer = buf;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    this._applyVolume();
  }

  toggleMute() {
    this.muted = !this.muted;
    this._applyVolume();
    return this.muted;
  }

  _applyVolume() {
    if (!this.ctx) return;
    const effective = this.muted ? 0 : this.volume;
    this.musicGain.gain.setTargetAtTime(effective * 0.22, this.ctx.currentTime, 0.015);
    this.sfxGain.gain.setTargetAtTime(effective * 0.36, this.ctx.currentTime, 0.015);
  }

  // ==================== MECHANICAL FOLEY SOUNDS ====================

  playButtonDown(kind = 'ab') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Short filtered noise burst + subtle body thock
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = kind === 'start' ? 140 : kind === 'dpad' ? 195 : 235;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(62, t + 0.026);

    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.028);
    osc.connect(g).connect(this.foleyGain);
    osc.start(t);
    osc.stop(t + 0.03);

    this._foleyNoise(t, 0.014, kind === 'start' ? 950 : 2100, 0.14);
  }

  playButtonUp(kind = 'ab') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._foleyNoise(t, 0.01, kind === 'start' ? 800 : 1650, 0.06);
  }

  playPowerSwitch(on = true) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Two-stage plastic snap
    this._foleyNoise(t, 0.018, on ? 2800 : 1900, 0.35);
    this._foleyNoise(t + 0.024, 0.022, on ? 3600 : 1400, 0.42);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(on ? 420 : 300, t + 0.02);
    osc.frequency.exponentialRampToValueAtTime(on ? 160 : 95, t + 0.055);
    g.gain.setValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(g).connect(this.foleyGain);
    osc.start(t + 0.02);
    osc.stop(t + 0.065);
  }

  playCartEject() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Plastic rail friction slide + release clack
    this._foleyNoise(t, 0.14, 1300, 0.22);
    this._foleyNoise(t + 0.12, 0.03, 2900, 0.36);
  }

  playCartInsert() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Guide rail slide + heavy edge-connector ker-CHUNK
    this._foleyNoise(t, 0.11, 1150, 0.20);
    this._foleyNoise(t + 0.11, 0.045, 2400, 0.48);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(185, t + 0.11);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.19);
    g.gain.setValueAtTime(0.45, t + 0.11);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.20);
    osc.connect(g).connect(this.foleyGain);
    osc.start(t + 0.11);
    osc.stop(t + 0.21);
  }

  playWheelTick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._foleyNoise(ctx.currentTime, 0.009, 3200, 0.16);
  }

  _foleyNoise(startTime, duration, centerFreq, peakGain) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerFreq, startTime);
    filter.Q.value = 2.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peakGain, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter).connect(g).connect(this.foleyGain);
    src.start(startTime, Math.random() * 0.4, duration);
  }

  // ==================== CLASSIC GB BOOT & 8-BIT SFX ====================

  playBootChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Iconic DMG two-tone square chime: C6 (1046.5 Hz) -> C7 (2093 Hz)
    this._tone(1046.5, t, 0.085, 'square', 0.55, this.sfxGain);
    this._tone(2093.0, t + 0.085, 0.48, 'square', 0.52, this.sfxGain);
  }

  playBootCorrupt() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._tone(311.1, t, 0.12, 'sawtooth', 0.35, this.sfxGain);
    this._tone(233.1, t + 0.12, 0.26, 'square', 0.3, this.sfxGain);
  }

  playSFX(name) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    switch (name) {
      case 'move':
        this._tone(440, t, 0.03, 'square', 0.22, this.sfxGain);
        break;
      case 'rotate':
        this._sweep(520, 880, t, 0.055, 'square', 0.3, this.sfxGain);
        break;
      case 'lock':
        this._sweep(190, 95, t, 0.06, 'triangle', 0.45, this.sfxGain);
        this._chipNoise(t, 0.04, 0.22, this.sfxGain);
        break;
      case 'line':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this._tone(f, t + i * 0.055, 0.09, 'square', 0.4, this.sfxGain);
        });
        break;
      case 'tetris':
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0].forEach((f, i) => {
          this._tone(f, t + i * 0.05, 0.12, 'square', 0.48, this.sfxGain);
        });
        break;
      case 'laser':
        this._sweep(1180, 260, t, 0.075, 'square', 0.32, this.sfxGain);
        break;
      case 'hit':
        this._chipNoise(t, 0.07, 0.36, this.sfxGain);
        this._sweep(260, 90, t, 0.07, 'square', 0.28, this.sfxGain);
        break;
      case 'explode':
        this._chipNoise(t, 0.32, 0.55, this.sfxGain);
        this._sweep(180, 42, t, 0.28, 'sawtooth', 0.42, this.sfxGain);
        break;
      case 'bomb':
        this._chipNoise(t, 0.52, 0.65, this.sfxGain);
        this._sweep(420, 38, t, 0.48, 'square', 0.5, this.sfxGain);
        break;
      case 'jump':
        this._sweep(240, 660, t, 0.12, 'square', 0.34, this.sfxGain);
        break;
      case 'stomp':
        this._sweep(360, 720, t, 0.09, 'square', 0.4, this.sfxGain);
        this._chipNoise(t, 0.04, 0.25, this.sfxGain);
        break;
      case 'coin':
        this._tone(987.77, t, 0.065, 'square', 0.42, this.sfxGain);
        this._tone(1318.5, t + 0.065, 0.22, 'square', 0.42, this.sfxGain);
        break;
      case 'powerup':
        [440, 554.37, 659.25, 880, 1108.7, 1318.5].forEach((f, i) => {
          this._tone(f, t + i * 0.045, 0.075, 'square', 0.38, this.sfxGain);
        });
        break;
      case 'eat':
        this._tone(587.33, t, 0.045, 'square', 0.36, this.sfxGain);
        this._tone(880.0, t + 0.045, 0.08, 'square', 0.38, this.sfxGain);
        break;
      case 'hurt':
        this._sweep(380, 110, t, 0.22, 'sawtooth', 0.45, this.sfxGain);
        this._chipNoise(t, 0.18, 0.35, this.sfxGain);
        break;
      case 'gameover':
        [493.88, 466.16, 440.0, 392.0, 329.63].forEach((f, i) => {
          this._tone(f, t + i * 0.14, i === 4 ? 0.42 : 0.13, 'square', 0.42, this.sfxGain);
        });
        break;
      case 'stageclear':
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => {
          const dur = i === 5 ? 0.36 : 0.095;
          this._tone(f, t + i * 0.1, dur, 'square', 0.46, this.sfxGain);
        });
        break;
      case 'pause':
        this._tone(880, t, 0.05, 'square', 0.35, this.sfxGain);
        this._tone(659.25, t + 0.055, 0.05, 'square', 0.35, this.sfxGain);
        this._tone(880, t + 0.11, 0.09, 'square', 0.35, this.sfxGain);
        break;
    }
  }

  // ==================== 4-CHANNEL PSG SEQUENCER ====================

  startMusic(songKey) {
    this.stopMusic();
    const song = SONGS[songKey];
    if (!song) return;
    this.ensureContext();
    this.currentSongKey = songKey;
    this.songStep = 0;

    const stepMs = (60 / song.bpm / song.stepDiv) * 1000;
    const tick = () => {
      if (this.currentSongKey !== songKey) return;
      if (this.ctx && this.ctx.state === 'running' && !this.muted && this.volume > 0.01) {
        const row = song.loop[this.songStep % song.loop.length];
        const dur = (stepMs / 1000) * 0.92;
        const now = this.ctx.currentTime + 0.01;
        const [lead, harm, bass, drum] = row;

        const fLead = noteFreq(lead);
        if (fLead > 0) this._tone(fLead, now, dur, 'square', 0.42, this.musicGain);

        const fHarm = noteFreq(harm);
        if (fHarm > 0) this._tone(fHarm, now, dur * 0.85, 'square', 0.20, this.musicGain);

        const fBass = noteFreq(bass);
        if (fBass > 0) this._tone(fBass, now, dur * 0.95, 'triangle', 0.55, this.musicGain);

        if (drum === 'K') {
          this._sweep(150, 42, now, 0.065, 'triangle', 0.55, this.musicGain);
        } else if (drum === 'S') {
          this._chipNoise(now, 0.075, 0.28, this.musicGain);
        } else if (drum === 'H') {
          this._chipNoise(now, 0.025, 0.11, this.musicGain);
        } else if (drum === 'O') {
          this._chipNoise(now, 0.11, 0.18, this.musicGain);
        }
      }
      this.songStep = (this.songStep + 1) % song.loop.length;
      this.seqTimer = setTimeout(tick, stepMs);
    };
    tick();
  }

  stopMusic() {
    this.currentSongKey = null;
    if (this.seqTimer) {
      clearTimeout(this.seqTimer);
      this.seqTimer = null;
    }
  }

  _tone(freq, start, dur, type, amp, dest) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(amp, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(g).connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  }

  _sweep(f0, f1, start, dur, type, amp, dest) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dur);
    g.gain.setValueAtTime(amp, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(g).connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  }

  _chipNoise(start, dur, amp, dest) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(amp, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    src.connect(g).connect(dest);
    src.start(start, Math.random() * 0.5, dur);
  }
}
