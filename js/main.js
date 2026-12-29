/* G12288 ISOTOPE POLARISCOPE — Phase 1 Bootstrap Entry Point */
(function (root) {
  "use strict";

  function formatClock(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const hundredths = Math.floor((seconds % 1) * 100);
    return (
      String(mins).padStart(2, "0") +
      ":" +
      String(secs).padStart(2, "0") +
      "." +
      String(hundredths).padStart(2, "0")
    );
  }

  function init() {
    const ns = root.G12288;
    const config = ns.Config;

    const canvas = document.getElementById("gameCanvas");
    const container = document.getElementById("stageContainer");
    const frame = document.getElementById("canvasFrame");

    const hud = {
      phase: document.getElementById("hudPhase"),
      mode: document.getElementById("hudMode"),
      resolution: document.getElementById("hudResolution"),
      dpr: document.getElementById("hudDpr"),
      fps: document.getElementById("hudFps"),
      clock: document.getElementById("hudClock"),
      status: document.getElementById("hudStatus")
    };

    const state = new ns.StateStore(config);
    const backdropRenderer = new ns.LabBackdropRenderer(config);

    const canvasManager = new ns.CanvasManager(
      canvas,
      container,
      frame,
      config,
      function (metrics) {
        state.setViewport(metrics);
        hud.resolution.textContent = metrics.cssWidth + "×" + metrics.cssHeight;
        hud.dpr.textContent = metrics.dpr.toFixed(1);
      }
    );

    hud.phase.textContent = String(config.CURRENT_PHASE).padStart(2, "0");
    hud.mode.textContent = state.mode;

    // Baseline pointer tracking for subsequent polariscope interaction phases
    canvas.addEventListener("pointermove", function (event) {
      const world = canvasManager.clientToWorld(event.clientX, event.clientY);
      state.setPointer(world.x, world.y, true);
    });

    canvas.addEventListener("pointerleave", function () {
      state.setPointer(state.pointer.x, state.pointer.y, false);
    });

    const loop = new ns.GameLoop({
      maxDt: config.MAX_FRAME_DT,
      fixedStep: config.FIXED_STEP,
      fpsInterval: config.FPS_SAMPLE_INTERVAL,
      onUpdate: function (dt) {
        if (state.isPaused) {
          return;
        }
        state.elapsedTime += dt;
        state.tickCount += 1;
      },
      onRender: function () {
        canvasManager.clear();
        backdropRenderer.render(canvasManager.ctx, state);
        hud.clock.textContent = formatClock(state.elapsedTime);
      },
      onFps: function (fps) {
        state.fps = fps;
        hud.fps.textContent = String(fps);
      }
    });

    loop.start();

    // Shared runtime handle for Phases 2–20
    root.PolariscopeApp = {
      config,
      state,
      canvasManager,
      backdropRenderer,
      loop,
      hud
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
