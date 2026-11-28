// All sound in Gobble Dash is synthesised live with WebAudio — no audio
// files, no network. A tiny banjo-ish music loop plus one-shot effects.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicRoot = 220.0;
    this.musicTempo = 132;
  }

  // Browsers only allow audio after a user gesture; call from input handlers.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
      return true;
    } catch (err) {
      return false;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol, when = 0, lowpass = 1200) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  gobble() {
    // Two quick descending clucks, the turkey's signature.
    this.tone(320, 0.09, 'square', 0.22, 0, 180);
    this.tone(280, 0.09, 'square', 0.22, 0.1, 150);
    this.tone(360, 0.12, 'square', 0.2, 0.2, 200);
  }

  jump() {
    this.tone(300, 0.16, 'sine', 0.3, 0, 620);
    this.noise(0.08, 0.08, 0, 2400);
  }

  doubleJump() {
    this.tone(420, 0.14, 'sine', 0.28, 0, 840);
  }

  slide() {
    this.noise(0.22, 0.16, 0, 900);
  }

  pickup(golden) {
    if (golden) {
      this.tone(880, 0.1, 'triangle', 0.3);
      this.tone(1174, 0.14, 'triangle', 0.3, 0.08);
      this.tone(1568, 0.2, 'triangle', 0.28, 0.16);
    } else {
      this.tone(660, 0.09, 'triangle', 0.28);
      this.tone(990, 0.12, 'triangle', 0.26, 0.07);
    }
  }

  thud() {
    this.noise(0.25, 0.4, 0, 500);
    this.tone(120, 0.22, 'sine', 0.4, 0, 55);
  }

  alarm() {
    // Farmer Gus is closing in: two urgent blasts.
    this.tone(520, 0.14, 'sawtooth', 0.2, 0, 700);
    this.tone(520, 0.14, 'sawtooth', 0.2, 0.18, 700);
  }

  caughtSting() {
    this.tone(392, 0.3, 'sawtooth', 0.25, 0, 370);
    this.tone(311, 0.3, 'sawtooth', 0.25, 0.28, 294);
    this.tone(233, 0.6, 'sawtooth', 0.28, 0.56, 220);
  }

  fanfare() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.3, i * 0.13));
    this.noise(0.4, 0.1, 0.1, 6000);
  }

  stageClear() {
    this.tone(523, 0.12, 'triangle', 0.28);
    this.tone(784, 0.18, 'triangle', 0.28, 0.11);
    this.tone(1046, 0.24, 'triangle', 0.26, 0.22);
  }

  click() {
    this.tone(700, 0.05, 'square', 0.16);
  }

  // A cheerful plucked loop: root-fifth arpeggio over a walking bass.
  // The root and tempo follow the current stage.
  startMusic(root, tempo) {
    if (!this.ctx || this.musicTimer) return;
    this.musicRoot = root;
    this.musicTempo = tempo;
    const stepDur = 60 / tempo / 2;
    const scale = [1, 1.189, 1.335, 1.498, 1.782, 2];
    const bassNotes = [1, 0.75, 1.335, 1.498];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const step = this.musicStep % 16;
      const chord = Math.floor(this.musicStep / 16) % 4;
      const degree = scale[(step * 2 + chord) % scale.length];
      this.musicNote(this.musicRoot * degree * 2, now, stepDur * 0.9, 0.1);
      if (step % 4 === 0) {
        this.musicNote(this.musicRoot * bassNotes[chord] * 0.5, now, stepDur * 1.8, 0.16);
      }
      this.musicStep++;
    }, stepDur * 1000);
  }

  musicNote(freq, when, dur, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(vol, when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  retuneMusic(root, tempo) {
    this.musicRoot = root;
    this.musicTempo = tempo;
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
