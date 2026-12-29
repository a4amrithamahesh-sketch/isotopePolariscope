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
      level: document.getElementById("hudLevel"),
      timer: document.getElementById("hudTimer"),
      iso: document.getElementById("hudIso"),
      batA: document.getElementById("hudBatA"),
      batB: document.getElementById("hudBatB"),
      calib: document.getElementById("hudCalib"),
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
    const lightRayRenderer = new ns.LightRayRenderer(config, ns.OpticalPhysics);
    const stressPatternRenderer = new ns.StressPatternRenderer(config, ns.VectorOptics);
    const bridgeStressRenderer = new ns.BridgeStressRenderer(config, ns.OpticalPhysics);
    const viticRenderer = new ns.ViticAssemblyRenderer(config, ns.OpticalPhysics);
    const entitiesRenderer = new ns.EntitiesRenderer(config);
    const physicsDebugRenderer = new ns.PhysicsDebugRenderer(config, ns.CollisionSystem);
    const isotopeHudRenderer = new ns.IsotopeHudRenderer(config);
    const batteryHudRenderer = new ns.BatteryHudRenderer(config);
    const levelHudRenderer = new ns.LevelHudRenderer(config);
    const screenOverlayRenderer = new ns.ScreenOverlayRenderer(config);
    const audioEngine = new ns.AudioEngine();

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
        if (state.gameState !== "PLAYING") return;
        updateSystem.update(dt, state);
      },
      onRender: function (alpha) {
        canvasManager.clear();
        renderSystem.render(canvasManager.ctx, state, alpha);
        hud.clock.textContent = formatClock(state.elapsedTime);

        let alignSum = 0;
        for (let i = 0; i < state.polariscopes.length; i += 1) {
          alignSum += state.polariscopes[i].alignment || 0;
        }
        const calibPct = Math.round((alignSum / Math.max(1, state.polariscopes.length)) * 100);
        if (state.level) {
          hud.level.textContent = state.level.code;
        }
        hud.timer.textContent = formatClock(state.elapsedTime).slice(0, 5);
        hud.iso.textContent = Math.round((state.isotope.activityRatio || 0) * 100) + "%";
        if (state.batteries) {
          hud.batA.textContent = Math.round(state.batteries.optics.charge) + "%";
          hud.batB.textContent = Math.round(state.batteries.core.charge) + "%";
        }
        hud.calib.textContent = calibPct + "%";

        if (!state.isPaused && state.allObjectivesComplete) {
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
        hud.status.textContent = paused
          ? "PAUSED — [P/SPACE] RESUME | [.] STEP"
          : "[A/D] MOVE • [K / 2×A/D] DASH • [H] SHUNT • [F] PULSE";
      }
    });

    const inputController = new ns.InputController(canvas, canvasManager, state, {
      onTogglePause: function () {
        if (state.gameState === "START") {
          ns.GameStateManager.startSimulation(state);
          return;
        }
        if (state.gameState === "PLAYING" || state.gameState === "PAUSED") {
          const paused = loop.togglePause();
          state.gameState = paused ? "PAUSED" : "PLAYING";
        }
      },
      onConfirm: function () {
        if (state.gameState === "START") {
          ns.GameStateManager.startSimulation(state);
        } else if (state.gameState === "LEVEL_COMPLETE") {
          ns.GameStateManager.advanceToNextLevel(state);
        } else if (state.gameState === "GAME_OVER" || state.gameState === "VICTORY") {
          ns.GameStateManager.restartCurrentLevel(state);
        } else {
          ns.CollisionSystem.interactWithActiveEquipment(state, config);
        }
      },
      onStepFrame: function () {
        loop.stepOnce();
      },
      onPulseCore: function () {
        if (ns.IsotopeDecaySystem.triggerCorePulse(state, config)) {
          audioEngine.playPulse();
        }
      },
      onShuntPower: function () {
        ns.BatterySystem.shuntBetweenBuses(state, config);
      },
      onDash: function (dir) {
        if (ns.CollisionSystem.triggerPlayerDash(state, config, dir)) {
          audioEngine.playDash();
        }
      },
      onToggleAudio: function () {
        const on = audioEngine.toggle();
        ns.IsotopeDecaySystem.pushFeedback(state, on ? "AUDIO: ONLINE" : "AUDIO: MUTED", config.PALETTE.cyan, 1.4);
      },
      onInteract: function () {
        ns.CollisionSystem.interactWithActiveEquipment(state, config);
      },
      onNextLevel: function () {
        const nextId = state.currentLevelId === 1 ? 2 : 1;
        state.reset(nextId);
        state.gameState = "PLAYING";
        state.isPaused = false;
        hud.status.textContent = "LOADED LVL-0" + nextId + " • [N] SWITCH LEVEL • [R] RESET";
      },
      onReset: function () {
        ns.GameStateManager.restartCurrentLevel(state);
        hud.status.textContent = "[N] LEVEL 1/2 • [1-5] RIG • [Q/E] POL • [Z/C] ANA • [T/G] TILT";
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

    renderSystem.registerLayer("viticBase", 23, function (ctx, st, alpha) {
      viticRenderer.renderBase(ctx, st, alpha);
    }, { worldSpace: true });

    renderSystem.registerLayer("lightRays", 24, function (ctx, st) {
      lightRayRenderer.render(ctx, st);
    }, { worldSpace: true });

    renderSystem.registerLayer("stressPatterns", 25, function (ctx, st) {
      stressPatternRenderer.render(ctx, st);
    }, { worldSpace: true });

    renderSystem.registerLayer("bridgeStress", 25.5, function (ctx, st) {
      bridgeStressRenderer.render(ctx, st);
    }, { worldSpace: true });

    renderSystem.registerLayer("viticAssembly", 26, function (ctx, st, alpha) {
      viticRenderer.render(ctx, st, alpha);
    }, { worldSpace: true });

    renderSystem.registerLayer("entities", 30, function (ctx, st, alpha) {
      entitiesRenderer.render(ctx, st, alpha);
    }, { worldSpace: true });

    renderSystem.registerLayer("physicsOverlay", 32, function (ctx, st) {
      physicsDebugRenderer.render(ctx, st);
    }, { worldSpace: true });

    renderSystem.registerLayer("isotopeHud", 82, function (ctx, st) {
      isotopeHudRenderer.render(ctx, st);
    }, { worldSpace: false });

    renderSystem.registerLayer("batteryHud", 83, function (ctx, st) {
      batteryHudRenderer.render(ctx, st);
    }, { worldSpace: false });

    renderSystem.registerLayer("levelHud", 84, function (ctx, st) {
      levelHudRenderer.render(ctx, st);
    }, { worldSpace: false });

    renderSystem.registerLayer("screenOverlay", 95, function (ctx, st) {
      screenOverlayRenderer.render(ctx, st);
    }, { worldSpace: false });

    renderSystem.registerLayer("overlay", 90, function (ctx, st) {
      if (st.isPaused) {
        animationRenderer.renderPauseOverlay(ctx);
      }
      backdropRenderer.renderOverlay(ctx, st);
    }, { worldSpace: false });

    hud.phase.textContent = String(config.CURRENT_PHASE).padStart(2, "0");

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
      lightRayRenderer,
      stressPatternRenderer,
      bridgeStressRenderer,
      viticRenderer,
      entitiesRenderer,
      physicsDebugRenderer,
      isotopeHudRenderer,
      batteryHudRenderer,
      levelHudRenderer,
      screenOverlayRenderer,
      audioEngine,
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
