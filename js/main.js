/* G12288 ISOTOPE POLARISCOPE — Phase 4 Bootstrap Entry Point */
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
      trans: document.getElementById("hudTrans"),
      tokens: document.getElementById("hudTokens"),
      aligned: document.getElementById("hudAligned"),
      fps: document.getElementById("hudFps"),
      clock: document.getElementById("hudClock"),
      status: document.getElementById("hudStatus")
    };

    const state = new ns.StateStore(config);
    const updateSystem = new ns.UpdateSystem(config);
    const renderSystem = new ns.RenderSystem(config);

    const backdropRenderer = new ns.LabBackdropRenderer(config);
    const cyclotronRenderer = new ns.CyclotronLabRenderer(config);
    const animationRenderer = new ns.AnimationRenderer(config);
    const viticRenderer = new ns.ViticAssemblyRenderer(config, ns.OpticalPhysics);
    const entitiesRenderer = new ns.EntitiesRenderer(config);

    const canvasManager = new ns.CanvasManager(
      canvas,
      container,
      frame,
      config,
      function (metrics) {
        state.setViewport(metrics);
      }
    );

    const loop = new ns.GameLoop({
      maxDt: config.MAX_FRAME_DT,
      fixedStep: config.FIXED_STEP,
      maxSubSteps: config.MAX_SUB_STEPS,
      fpsInterval: config.FPS_SAMPLE_INTERVAL,
      onUpdate: function (dt) {
        updateSystem.update(dt, state);
      },
      onRender: function (alpha) {
        canvasManager.clear();
        renderSystem.render(canvasManager.ctx, state, alpha);
        hud.clock.textContent = formatClock(state.elapsedTime);

        const aligned = state.polariscopes.reduce(function (acc, u) {
          return acc + (u.aligned ? 1 : 0);
        }, 0);
        hud.tokens.textContent = state.player.tokensCollected + "/" + state.tokens.length;
        hud.aligned.textContent = aligned + "/" + state.polariscopes.length;
        hud.trans.textContent = Math.round((state.opticsMetrics.avgTransmission || 0) * 100) + "%";

        if (!state.isPaused && state.allObjectivesComplete) {
          hud.mode.textContent = "STABILIZED";
          hud.status.textContent = "ALL OBJECTIVES COMPLETE — [R] RESET";
        }
      },
      onMetrics: function (metrics) {
        state.fps = metrics.fps;
        state.engine.frameTimeMs = metrics.frameTimeMs;
        state.engine.updateTimeMs = metrics.updateTimeMs;
        state.engine.renderTimeMs = metrics.renderTimeMs;
        state.engine.subSteps = metrics.subSteps;
        hud.fps.textContent = String(metrics.fps);
      },
      onPauseChange: function (paused) {
        state.isPaused = paused;
        state.mode = paused ? "PAUSED" : "RUNNING";
        hud.mode.textContent = state.mode;
        hud.status.textContent = paused
          ? "PAUSED — [P/SPACE] RESUME | [.] STEP"
          : "[A/D] MOVE • [Q/E] POL • [Z/C] ANA • [X] DF/BF • [V] λ/4";
      }
    });

    const inputController = new ns.InputController(canvas, canvasManager, state, {
      onTogglePause: function () {
        loop.togglePause();
      },
      onStepFrame: function () {
        loop.stepOnce();
      },
      onReset: function () {
        state.reset();
        hud.mode.textContent = "RUNNING";
        hud.status.textContent = "[A/D] MOVE • [Q/E] POL • [Z/C] ANA • [X] DF/BF • [V] λ/4";
      }
    });

    ns.registerEntityTasks(updateSystem, inputController);

    // Ordered render layers
    renderSystem.registerLayer("backdrop", 0, function (ctx, st) {
      backdropRenderer.renderBase(ctx, st);
    }, { worldSpace: false });

    renderSystem.registerLayer("cyclotronLab", 10, function (ctx, st) {
      cyclotronRenderer.render(ctx, st);
    }, { worldSpace: true });

    renderSystem.registerLayer("animations", 20, function (ctx, st, alpha) {
      animationRenderer.render(ctx, st, alpha);
    }, { worldSpace: true });

    renderSystem.registerLayer("viticAssembly", 26, function (ctx, st, alpha) {
      viticRenderer.render(ctx, st, alpha);
    }, { worldSpace: true });

    renderSystem.registerLayer("entities", 30, function (ctx, st, alpha) {
      entitiesRenderer.render(ctx, st, alpha);
    }, { worldSpace: true });

    renderSystem.registerLayer("overlay", 90, function (ctx, st) {
      if (st.isPaused) {
        animationRenderer.renderPauseOverlay(ctx);
      }
      backdropRenderer.renderOverlay(ctx, st);
    }, { worldSpace: false });

    hud.phase.textContent = String(config.CURRENT_PHASE).padStart(2, "0");
    hud.mode.textContent = state.mode;

    loop.start();

    // Shared runtime handle for Phases 5–20
    root.PolariscopeApp = {
      config,
      state,
      canvasManager,
      inputController,
      updateSystem,
      renderSystem,
      backdropRenderer,
      cyclotronRenderer,
      animationRenderer,
      entitiesRenderer,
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
