/* G12288 ISOTOPE POLARISCOPE — Phase 2 Bootstrap Entry Point */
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

  function updateSimulation(state, config, dt) {
    state.elapsedTime += dt;
    state.tickCount += 1;

    // Cyclotron containment ring rotation & harmonic field pulse
    state.cyclotron.ringAngleA += dt * 0.18;
    state.cyclotron.ringAngleB -= dt * 0.31;
    state.cyclotron.pulsePhase = state.elapsedTime * 2.2;
    state.cyclotron.energyLevel = 0.78 + Math.sin(state.elapsedTime * 1.1) * 0.04;

    // Drift ionized containment dust motes gently inside chamber
    const particles = state.ambientParticles;
    const w = config.WORLD_WIDTH;
    const floorY = config.LAB.floorY;

    for (let i = 0; i < particles.length; i += 1) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;

      if (pt.y < 108) {
        pt.y = floorY - 12;
      }
      if (pt.x < 70) {
        pt.x = w - 70;
      } else if (pt.x > w - 70) {
        pt.x = 70;
      }
    }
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
    const cyclotronRenderer = new ns.CyclotronLabRenderer(config);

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

    // Baseline pointer tracking for polariscope interaction phases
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
        updateSimulation(state, config, dt);
      },
      onRender: function () {
        const ctx = canvasManager.ctx;
        canvasManager.clear();
        backdropRenderer.renderBase(ctx, state);
        cyclotronRenderer.render(ctx, state);
        backdropRenderer.renderOverlay(ctx, state);
        hud.clock.textContent = formatClock(state.elapsedTime);
      },
      onFps: function (fps) {
        state.fps = fps;
        hud.fps.textContent = String(fps);
      }
    });

    loop.start();

    // Shared runtime handle for Phases 3–20
    root.PolariscopeApp = {
      config,
      state,
      canvasManager,
      backdropRenderer,
      cyclotronRenderer,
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
