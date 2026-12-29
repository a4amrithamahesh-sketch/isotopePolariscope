/* G12288 ISOTOPE POLARISCOPE — Fixed-Timestep Game Loop */
(function (root) {
  "use strict";

  class GameLoop {
    constructor(options) {
      this.maxDt = options.maxDt || 0.05;
      this.fixedStep = options.fixedStep || 1 / 60;
      this.maxSubSteps = options.maxSubSteps || 5;
      this.fpsInterval = options.fpsInterval || 0.35;

      this.onUpdate = options.onUpdate || function () {};
      this.onRender = options.onRender || function () {};
      this.onMetrics = options.onMetrics || function () {};
      this.onPauseChange = options.onPauseChange || function () {};

      this._rafId = null;
      this._running = false;
      this._paused = false;
      this._timeScale = 1;
      this._lastTimestamp = 0;
      this._accumulator = 0;

      this._fpsTimer = 0;
      this._frameCount = 0;
      this._frameTimeSum = 0;
      this._updateTimeMs = 0;
      this._renderTimeMs = 0;

      this._tick = this._tick.bind(this);
      this._handleVisibility = this._handleVisibility.bind(this);
      document.addEventListener("visibilitychange", this._handleVisibility);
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

    pause() {
      if (this._paused) {
        return;
      }
      this._paused = true;
      this._accumulator = 0;
      this.onPauseChange(true);
    }

    resume() {
      if (!this._paused) {
        return;
      }
      this._paused = false;
      this._lastTimestamp = performance.now();
      this._accumulator = 0;
      this.onPauseChange(false);
    }

    togglePause() {
      if (this._paused) {
        this.resume();
      } else {
        this.pause();
      }
      return this._paused;
    }

    isPaused() {
      return this._paused;
    }

    setTimeScale(scale) {
      this._timeScale = Math.max(0.1, Math.min(4, scale));
    }

    getTimeScale() {
      return this._timeScale;
    }

    stepOnce() {
      const updateStart = performance.now();
      this.onUpdate(this.fixedStep);
      this._updateTimeMs = performance.now() - updateStart;
      const renderStart = performance.now();
      this.onRender(1);
      this._renderTimeMs = performance.now() - renderStart;
    }

    _handleVisibility() {
      if (document.hidden) {
        this._accumulator = 0;
      } else {
        this._lastTimestamp = performance.now();
      }
    }

    _tick(timestamp) {
      if (!this._running) {
        return;
      }

      const rawDt = Math.max(0, (timestamp - this._lastTimestamp) / 1000);
      this._lastTimestamp = timestamp;
      const clampedDt = Math.min(rawDt, this.maxDt);

      const updateStart = performance.now();
      let subSteps = 0;

      if (!this._paused) {
        this._accumulator += clampedDt * this._timeScale;
        while (this._accumulator >= this.fixedStep && subSteps < this.maxSubSteps) {
          this.onUpdate(this.fixedStep);
          this._accumulator -= this.fixedStep;
          subSteps += 1;
        }
        // Prevent spiral-of-death lag carry-over
        if (subSteps === this.maxSubSteps) {
          this._accumulator = 0;
        }
      }
      this._updateTimeMs = performance.now() - updateStart;

      const alpha = this._paused ? 1 : this._accumulator / this.fixedStep;
      const renderStart = performance.now();
      this.onRender(alpha);
      this._renderTimeMs = performance.now() - renderStart;

      this._frameCount += 1;
      this._fpsTimer += rawDt;
      this._frameTimeSum += rawDt * 1000;

      if (this._fpsTimer >= this.fpsInterval) {
        const fps = Math.round(this._frameCount / this._fpsTimer);
        const avgFrameMs = this._frameTimeSum / this._frameCount;
        this.onMetrics({
          fps: fps,
          frameTimeMs: avgFrameMs,
          updateTimeMs: this._updateTimeMs,
          renderTimeMs: this._renderTimeMs,
          alpha: alpha,
          subSteps: subSteps
        });
        this._frameCount = 0;
        this._fpsTimer = 0;
        this._frameTimeSum = 0;
      }

      this._rafId = window.requestAnimationFrame(this._tick);
    }

    destroy() {
      this.stop();
      document.removeEventListener("visibilitychange", this._handleVisibility);
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.GameLoop = GameLoop;
})(window);
