/* G12288 ISOTOPE POLARISCOPE — Central Simulation State Container */
(function (root) {
  "use strict";

  class StateStore {
    constructor(config) {
      this.config = config;
      this.reset();
    }

    reset() {
      this.mode = "INITIALIZED";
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

      // Reserved namespaces for Phases 2–20
      this.subsystems = {
        cyclotronScene: false,
        glassBridge: false,
        stressField: false,
        polariscopeUnits: false,
        crossFilters: false,
        isotopeDecay: false,
        audioEngine: false
      };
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
