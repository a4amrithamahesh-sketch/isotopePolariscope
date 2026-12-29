/* G12288 ISOTOPE POLARISCOPE — Central Simulation State Container */
(function (root) {
  "use strict";

  class StateStore {
    constructor(config) {
      this.config = config;
      this.reset();
    }

    reset() {
      this.mode = "CONTAINMENT";
      this.phase = this.config.CURRENT_PHASE;
      this.elapsedTime = 0;
      this.tickCount = 0;
      this.fps = 0;
      this.isPaused = false;

      this.viewport = {
        width: this.config.WORLD_WIDTH,
        height: this.config.WORLD_HEIGHT,
        cssWidth: this.config.WORLD_WIDTH,
        cssHeight: this.config.WORLD_HEIGHT,
        dpr: 1,
        scale: 1
      };

      this.pointer = {
        x: this.config.WORLD_WIDTH * 0.5,
        y: this.config.WORLD_HEIGHT * 0.5,
        inside: false
      };

      this.cyclotron = {
        ringAngleA: 0,
        ringAngleB: 0,
        pulsePhase: 0,
        energyLevel: 0.78,
        fluxWave: 0
      };

      this.bridge = this._createBridgeSegments();
      this.ambientParticles = this._createAmbientParticles();

      // Subsystem readiness flags (updated progressively Phases 1–20)
      this.subsystems = {
        cyclotronScene: true,
        glassBridge: true,
        stressField: false,
        polariscopeUnits: false,
        crossFilters: false,
        isotopeDecay: false,
        audioEngine: false
      };
    }

    _createBridgeSegments() {
      const b = this.config.BRIDGE;
      const totalWidth = b.endX - b.startX;
      const segW = totalWidth / b.bayCount;
      const segments = [];

      for (let i = 0; i < b.bayCount; i += 1) {
        const x = b.startX + i * segW;
        segments.push({
          id: i,
          code: "BG-0" + (i + 1),
          x: x,
          y: b.deckY,
          width: segW,
          height: b.deckHeight,
          centerX: x + segW * 0.5,
          centerY: b.deckY + b.deckHeight * 0.5,
          nominalLoad: 0.2 + ((i * 37) % 50) / 100
        });
      }

      return {
        startX: b.startX,
        endX: b.endX,
        deckY: b.deckY,
        deckHeight: b.deckHeight,
        segments: segments
      };
    }

    _createAmbientParticles() {
      const count = this.config.LAB.ambientParticleCount;
      const cx = this.config.LAB.ringCenterX;
      const cy = this.config.LAB.ringCenterY;
      const particles = [];

      // Deterministic pseudo-random seeding for consistent initial framing
      let seed = 12288;
      const rand = function () {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      for (let i = 0; i < count; i += 1) {
        const insideField = i < Math.floor(count * 0.55);
        if (insideField) {
          const angle = rand() * Math.PI * 2;
          const dist = 55 + rand() * 195;
          particles.push({
            x: cx + Math.cos(angle) * dist,
            y: cy + Math.sin(angle) * dist,
            vx: (rand() - 0.5) * 14,
            vy: -4 - rand() * 12,
            radius: 1 + rand() * 1.9,
            alpha: 0.16 + rand() * 0.42,
            hue: rand() > 0.3 ? "cyan" : "amber",
            life: rand() * Math.PI * 2
          });
        } else {
          particles.push({
            x: 80 + rand() * (this.config.WORLD_WIDTH - 160),
            y: 120 + rand() * (this.config.LAB.floorY - 140),
            vx: (rand() - 0.5) * 9,
            vy: -3 - rand() * 8,
            radius: 0.9 + rand() * 1.4,
            alpha: 0.1 + rand() * 0.28,
            hue: rand() > 0.5 ? "cyan" : "emerald",
            life: rand() * Math.PI * 2
          });
        }
      }
      return particles;
    }

    setViewport(metrics) {
      this.viewport.cssWidth = metrics.cssWidth;
      this.viewport.cssHeight = metrics.cssHeight;
      this.viewport.dpr = metrics.dpr;
      this.viewport.scale = metrics.scale;
    }

    setPointer(x, y, inside) {
      this.pointer.x = x;
      this.pointer.y = y;
      this.pointer.inside = inside;
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.StateStore = StateStore;
})(window);
