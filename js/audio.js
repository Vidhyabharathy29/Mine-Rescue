(function (global) {
  'use strict';

  class SoundManager {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.ambienceActive = false;
      this.ambienceGain = null;
      this.ambienceSource = null;
      this.dripTimer = null;
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }

    ensureReady() {
      if (!this.enabled) return false;
      this.init();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
      if (!this.enabled) {
        this.stopAmbience();
      } else if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    playTone(freq, duration, type = 'square', volume = 0.12, slideTo = null, delay = 0) {
      if (!this.ensureReady()) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playNoise(duration, volume = 0.1, filterFreq = 600) {
      if (!this.ensureReady()) return;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;

      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start(now);
      source.stop(now + duration);
    }

    startAmbience() {
      if (!this.ensureReady() || this.ambienceActive) return;
      this.ambienceActive = true;

      // Subtle low cavern air draft loop
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 1.8;
      }

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.08;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start();

      this.ambienceSource = source;
      this.ambienceGain = gain;

      // Occasional subtle cave water droplet
      const scheduleDrip = () => {
        if (!this.ambienceActive || !this.enabled) return;
        const delayMs = 2400 + Math.random() * 4200;
        this.dripTimer = global.setTimeout(() => {
          if (this.ambienceActive && this.enabled) {
            const base = 760 + Math.random() * 420;
            this.playTone(base, 0.09, 'sine', 0.035, base * 1.45, 0);
            scheduleDrip();
          }
        }, delayMs);
      };
      scheduleDrip();
    }

    stopAmbience() {
      this.ambienceActive = false;
      if (this.dripTimer) {
        global.clearTimeout(this.dripTimer);
        this.dripTimer = null;
      }
      if (this.ambienceSource) {
        try {
          this.ambienceSource.stop();
        } catch (_e) {}
        this.ambienceSource = null;
      }
      this.ambienceGain = null;
    }

    playJump() {
      this.playTone(220, 0.14, 'square', 0.08, 490);
    }

    playDiamond() {
      this.playTone(784, 0.09, 'triangle', 0.11, 1046, 0);
      this.playTone(1175, 0.14, 'triangle', 0.11, 1568, 0.06);
    }

    playKey() {
      this.playTone(587, 0.08, 'square', 0.09, null, 0);
      this.playTone(880, 0.09, 'square', 0.09, null, 0.07);
      this.playTone(1175, 0.18, 'triangle', 0.11, null, 0.14);
    }

    playPickup() {
      this.playTone(440, 0.08, 'sine', 0.1, 660, 0);
      this.playTone(660, 0.12, 'sine', 0.1, 880, 0.07);
    }

    playRescue() {
      this.playTone(523, 0.1, 'triangle', 0.12, null, 0);
      this.playTone(659, 0.1, 'triangle', 0.12, null, 0.09);
      this.playTone(784, 0.1, 'triangle', 0.12, null, 0.18);
      this.playTone(1046, 0.24, 'triangle', 0.14, null, 0.27);
    }

    playDamage() {
      this.playNoise(0.18, 0.16, 480);
      this.playTone(190, 0.2, 'sawtooth', 0.12, 72, 0);
    }

    playRockFall() {
      this.playNoise(0.2, 0.12, 260);
      this.playTone(110, 0.16, 'triangle', 0.09, 55, 0);
    }

    playVictory() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      const times = [0, 0.1, 0.2, 0.3, 0.46, 0.58];
      notes.forEach((n, idx) => {
        this.playTone(n, idx === notes.length - 1 ? 0.35 : 0.12, 'triangle', 0.13, null, times[idx]);
      });
    }

    playGameOver() {
      this.playTone(392, 0.18, 'sawtooth', 0.1, 349, 0);
      this.playTone(330, 0.18, 'sawtooth', 0.1, 294, 0.19);
      this.playTone(262, 0.36, 'sawtooth', 0.11, 175, 0.38);
    }

    playClick() {
      this.playTone(620, 0.05, 'triangle', 0.06, 740, 0);
    }
  }

  global.MineRescueAudio = new SoundManager();
})(window);
