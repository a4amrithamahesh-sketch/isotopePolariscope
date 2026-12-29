/* G12288 ISOTOPE POLARISCOPE — Fixed-Timestep Simulation Loop */
(function (root) {
  "use strict";

  class GameLoop {
    constructor(options) {
      this.maxDt = options.maxDt || 0.05;
      this.fixedStep = options.fixedStep || 1 / 60;
      this.fpsInterval = options.fpsInterval || 0.4;
      this.onUpdate = options.onUpdate || function () {};
      this.onRender = options.onRender || function () {};
      this.onFps = options.onFps || function () {};

      this._rafId = null;
      this._running = false;
      this._lastTimestamp = 0;
      this._accumulator = 0;
      this._fpsTimer = 0;
      this._frameCount = 0;
      this._tick = this._tick.bind(this);
    }

    start() {
      if (this._running) {
        return;
      }
      this._running = true;
      this._lastTimestamp = performance.now();
      this._accumulator = 0;
      this._rafId = window.requestAnimationFrame(this._tick);
    }

    stop() {
      if (!this._running) {
        return;
      }
      this._running = false;
      if (this._rafId !== null) {
        window.cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    }

    _tick(timestamp) {
      if (!this._running) {
        return;
      }

      const rawDt = (timestamp - this._lastTimestamp) / 1000;
      this._lastTimestamp = timestamp;
      const clampedDt = Math.max(0, Math.min(rawDt, this.maxDt));

      this._accumulator += clampedDt;
      while (this._accumulator >= this.fixedStep) {
        this.onUpdate(this.fixedStep);
        this._accumulator -= this.fixedStep;
      }

      this.onRender(this._accumulator / this.fixedStep);

      this._frameCount += 1;
      this._fpsTimer += rawDt;
      if (this._fpsTimer >= this.fpsInterval) {
        const fps = Math.round(this._frameCount / this._fpsTimer);
        this.onFps(fps);
        this._frameCount = 0;
        this._fpsTimer = 0;
      }

      this._rafId = window.requestAnimationFrame(this._tick);
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.GameLoop = GameLoop;
})(window);
