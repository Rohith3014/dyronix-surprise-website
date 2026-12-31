/**
 * =====================================================================
 *  ROMANTIC AUDIO ENGINE
 *  - Mode A: Built-in copyright-safe procedural cinematic piano + pad
 *  - Mode B: User-provided MP3/WAV/M4A file (from assets/audio/ or upload)
 *  - Smooth fade-in & fade-out, volume control, live FFT visualizers
 * =====================================================================
 */

(function () {
  const NOTE_FREQ = {
    C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, Bb5: 932.33,
    C6: 1046.5
  };

  // Dreamy romantic progression in F Major: Fmaj7 -> Dm7 -> Bbmaj7 -> Csus4/C -> Am7 -> Dm7 -> Gm7 -> C7
  const PROGRESSION = [
    { bass: "F3", pad: ["F3", "A3", "C4", "E4"], arp: ["C4", "E4", "A4", "C5", "A4", "G4", "F4", "E4"], melody: "A5" },
    { bass: "D3", pad: ["D3", "F3", "A3", "C4"], arp: ["A3", "C4", "F4", "A4", "C5", "A4", "F4", "D4"], melody: "F5" },
    { bass: "Bb3", pad: ["Bb3", "D4", "F4", "A4"], arp: ["D4", "F4", "A4", "D5", "C5", "A4", "F4", "D4"], melody: "G5" },
    { bass: "C3", pad: ["C3", "G3", "C4", "E4"], arp: ["E4", "G4", "C5", "E5", "D5", "C5", "G4", "E4"], melody: "E5" },
    { bass: "A3", pad: ["A3", "C4", "E4", "G4"], arp: ["C4", "E4", "G4", "C5", "E5", "C5", "G4", "E4"], melody: "G5" },
    { bass: "D3", pad: ["D3", "F3", "A3", "C4"], arp: ["F4", "A4", "C5", "F5", "E5", "C5", "A4", "F4"], melody: "A5" },
    { bass: "G3", pad: ["G3", "Bb3", "D4", "F4"], arp: ["Bb3", "D4", "F4", "Bb4", "D5", "Bb4", "F4", "D4"], melody: "F5" },
    { bass: "C3", pad: ["C3", "G3", "Bb3", "E4"], arp: ["E4", "G4", "Bb4", "C5", "D5", "C5", "Bb4", "G4"], melody: "E5" }
  ];

  class RomanticAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.analyser = null;
      this.reverbSend = null;
      this.isPlaying = false;
      this.mode = "synth"; // "synth" | "file"
      this.volume = 0.65;
      this.trackName = "Midnight Piano Serenade (Built-in)";
      this.audioEl = null;
      this.fileSourceNode = null;
      this.fileObjectUrl = null;
      this.schedulerTimer = null;
      this.chordIndex = 0;
      this.freqData = null;
      this.vizRaf = null;
      this.onStateChange = null;
    }

    ensureContext() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.82;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

      // Soft warm stereo-feeling algorithmic impulse reverb
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this._createReverbImpulse(3.4, 2.5);
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.42;

      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.85;
      this.reverbSend.connect(this.reverb);
      this.reverb.connect(this.reverbGain);
      this.reverbGain.connect(this.masterGain);

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    _createReverbImpulse(seconds, decay) {
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * seconds);
      const impulse = this.ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
        }
      }
      return impulse;
    }

    _playPianoNote(freq, startTime, duration, velocity = 0.14) {
      if (!this.ctx || !freq) return;
      // Layered triangle + gentle sine harmonic for warm upright/grand piano tone
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(freq, startTime);

      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      osc2.detune.value = 3;

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.value = 0.18;

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.min(freq * 5.2, 3400), startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 380), startTime + duration);

      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(velocity, startTime + 0.025);
      env.gain.exponentialRampToValueAtTime(velocity * 0.45, startTime + 0.45);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc1.connect(filter);
      osc2.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);
      env.connect(this.reverbSend);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration + 0.08);
      osc2.stop(startTime + duration + 0.08);
    }

    _playWarmPad(notes, startTime, duration) {
      if (!this.ctx) return;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(620, startTime);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.06, startTime + 1.4);
      env.gain.setValueAtTime(0.055, startTime + duration - 1.4);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      filter.connect(env);
      env.connect(this.masterGain);
      env.connect(this.reverbSend);

      notes.forEach((n, idx) => {
        const freq = NOTE_FREQ[n];
        if (!freq) return;
        const osc = this.ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, startTime);
        osc.detune.value = (idx - 1.5) * 4;
        osc.connect(filter);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.1);
      });
    }

    _scheduleChordBar() {
      if (!this.isPlaying || this.mode !== "synth" || !this.ctx) return;
      const chord = PROGRESSION[this.chordIndex % PROGRESSION.length];
      this.chordIndex++;

      const barDuration = 5.4;
      const step = barDuration / chord.arp.length;
      const now = this.ctx.currentTime + 0.08;

      // Soft warm pad underneath
      this._playWarmPad(chord.pad, now, barDuration + 0.6);

      // Gentle bass anchor
      this._playPianoNote(NOTE_FREQ[chord.bass], now, barDuration * 0.9, 0.14);

      // Expressive arpeggio with subtle human timing & velocity
      chord.arp.forEach((noteName, i) => {
        const jitter = (Math.random() - 0.5) * 0.03;
        const vel = 0.085 + (i === 0 || i === 4 ? 0.035 : 0) + Math.random() * 0.025;
        this._playPianoNote(NOTE_FREQ[noteName], now + i * step + jitter, 2.8, vel);
      });

      // Soaring lyrical sparkle note halfway through bar
      if (chord.melody && Math.random() > 0.18) {
        this._playPianoNote(NOTE_FREQ[chord.melody], now + step * 3.5, 3.6, 0.068);
      }

      this.schedulerTimer = window.setTimeout(() => this._scheduleChordBar(), barDuration * 1000 - 120);
    }

    loadAudioUrl(url, label = "Our Special Song") {
      this.ensureContext();
      if (this.schedulerTimer) {
        clearTimeout(this.schedulerTimer);
        this.schedulerTimer = null;
      }
      if (this.audioEl) {
        this.audioEl.pause();
      } else {
        this.audioEl = new Audio();
        this.audioEl.loop = true;
        this.audioEl.crossOrigin = "anonymous";
        if (this.ctx && !this.fileSourceNode) {
          try {
            this.fileSourceNode = this.ctx.createMediaElementSource(this.audioEl);
            this.fileSourceNode.connect(this.masterGain);
          } catch (_) {
            // If element source fails, fall back gracefully to direct playback
          }
        }
      }
      this.audioEl.src = url;
      this.audioEl.volume = 1;
      this.mode = "file";
      this.trackName = label;
      this._emitState();
    }

    loadUploadedFile(file) {
      if (!file) return;
      if (this.fileObjectUrl) URL.revokeObjectURL(this.fileObjectUrl);
      this.fileObjectUrl = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, "");
      this.loadAudioUrl(this.fileObjectUrl, cleanName);
      this.play();
    }

    async play() {
      this.ensureContext();
      if (!this.ctx) return;
      if (this.ctx.state === "suspended") {
        try { await this.ctx.resume(); } catch (_) {}
      }
      this.isPlaying = true;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(Math.max(this.volume, 0.01), now + 1.4);

      if (this.mode === "file" && this.audioEl) {
        try {
          await this.audioEl.play();
        } catch (_) {
          // Graceful fallback to built-in piano if file path doesn't exist
          this.mode = "synth";
          this.trackName = "Midnight Piano Serenade (Built-in)";
          this._scheduleChordBar();
        }
      } else {
        if (!this.schedulerTimer) this._scheduleChordBar();
      }
      this._startVisualizers();
      this._emitState();
    }

    pause() {
      if (!this.isPlaying) return;
      this.isPlaying = false;
      if (this.schedulerTimer) {
        clearTimeout(this.schedulerTimer);
        this.schedulerTimer = null;
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      }
      if (this.audioEl) {
        window.setTimeout(() => {
          if (!this.isPlaying && this.audioEl) this.audioEl.pause();
        }, 680);
      }
      this._emitState();
    }

    toggle() {
      if (this.isPlaying) this.pause();
      else this.play();
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, Number(val)));
      if (this.ctx && this.masterGain && this.isPlaying) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.linearRampToValueAtTime(Math.max(this.volume, 0.0001), now + 0.12);
      }
    }

    _emitState() {
      if (typeof this.onStateChange === "function") {
        this.onStateChange({ isPlaying: this.isPlaying, trackName: this.trackName, mode: this.mode });
      }
    }

    _startVisualizers() {
      if (this.vizRaf) return;
      const dockCanvas = document.getElementById("dock-visualizer");
      const featCanvas = document.getElementById("feature-visualizer");
      const drawBars = (canvas, barCount, maxH, gap) => {
        if (!canvas) return;
        const c = canvas.getContext("2d");
        const w = canvas.width;
        const h = canvas.height;
        c.clearRect(0, 0, w, h);

        if (this.analyser && this.isPlaying) {
          this.analyser.getByteFrequencyData(this.freqData);
        }

        const totalGap = gap * (barCount - 1);
        const bw = (w - totalGap) / barCount;
        const grad = c.createLinearGradient(0, h, 0, 0);
        grad.addColorStop(0, "#ff8fab");
        grad.addColorStop(0.55, "#f3d58d");
        grad.addColorStop(1, "#c79aff");
        c.fillStyle = grad;

        for (let i = 0; i < barCount; i++) {
          let ratio = 0.08;
          if (this.isPlaying && this.freqData) {
            const idx = Math.floor((i / barCount) * (this.freqData.length * 0.65));
            ratio = Math.max(0.12, this.freqData[idx] / 255);
          } else {
            ratio = 0.08 + Math.sin(Date.now() * 0.002 + i * 0.5) * 0.04;
          }
          const bh = Math.max(3, ratio * maxH);
          const x = i * (bw + gap);
          const y = (h - bh) / 2;
          c.beginPath();
          c.roundRect ? c.roundRect(x, y, bw, bh, 3) : c.rect(x, y, bw, bh);
          c.fill();
        }
      };

      const tick = () => {
        drawBars(dockCanvas, 18, 18, 3);
        drawBars(featCanvas, 28, 56, 4);
        this.vizRaf = requestAnimationFrame(tick);
      };
      tick();
    }
  }

  window.romanticAudio = new RomanticAudioEngine();
})();
