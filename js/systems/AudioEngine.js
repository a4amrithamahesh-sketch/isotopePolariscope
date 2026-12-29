/* G12288 ISOTOPE POLARISCOPE — Phase 19 Procedural Web Audio Synthesizer */
(function (root) {
  "use strict";

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    _ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(function () {});
      }
      return this.ctx;
    }

    toggle() {
      this.enabled = !this.enabled;
      return this.enabled;
    }

    playTone(freq, duration, type, volume, slideTo) {
      const ctx = this._ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }

      gain.gain.setValueAtTime(volume || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    playSelect() {
      this.playTone(520, 0.06, "triangle", 0.05, 640);
    }

    playAlignLock() {
      this.playTone(587.33, 0.14, "sine", 0.09);
      setTimeout(() => this.playTone(880, 0.22, "sine", 0.08), 70);
    }

    playDash() {
      this.playTone(240, 0.16, "sawtooth", 0.06, 95);
    }

    playToken() {
      this.playTone(740, 0.1, "sine", 0.07, 1080);
    }

    playPulse() {
      this.playTone(130, 0.32, "triangle", 0.11, 55);
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.AudioEngine = AudioEngine;
})(window);
