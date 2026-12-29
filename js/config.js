/* G12288 ISOTOPE POLARISCOPE — Centralized Configuration */
(function (root) {
  "use strict";

  const Config = Object.freeze({
    TITLE: "G12288 ISOTOPE POLARISCOPE",
    GENRE: "SIMULATION",
    DIFFICULTY: "HARD",
    CORE_MECHANIC: "HALF-LIFE POLARISCOPE",
    CURRENT_PHASE: 1,
    TOTAL_PHASES: 20,

    // Logical simulation coordinate space (16:9 precision optical bench)
    WORLD_WIDTH: 1280,
    WORLD_HEIGHT: 720,
    ASPECT_RATIO: 1280 / 720,
    MAX_DPR: 2,

    // Fixed-step loop safeguards
    MAX_FRAME_DT: 0.05,
    FIXED_STEP: 1 / 60,
    FPS_SAMPLE_INTERVAL: 0.4,

    // Scientific cyclotron lab palette
    PALETTE: Object.freeze({
      void: "#04080e",
      labBgInner: "#0c1d2b",
      labBgOuter: "#050b13",
      gridMinor: "rgba(56, 214, 245, 0.045)",
      gridMajor: "rgba(56, 214, 245, 0.11)",
      axis: "rgba(56, 214, 245, 0.24)",
      ringPrimary: "rgba(56, 214, 245, 0.22)",
      ringSecondary: "rgba(31, 168, 158, 0.16)",
      ringSubtle: "rgba(122, 163, 181, 0.09)",
      cyan: "#38d6f5",
      emerald: "#39e6a8",
      amber: "#f5b449",
      textPrimary: "#d9f1f8",
      textSecondary: "#7aa3b5",
      textMuted: "#4b6e7f"
    }),

    // Optical bench geometry markers
    GRID: Object.freeze({
      minorStep: 40,
      majorStep: 160
    }),

    BENCH: Object.freeze({
      centerX: 640,
      centerY: 360,
      outerRingRadius: 278,
      midRingRadius: 210,
      innerRingRadius: 112,
      reticleTickCount: 72
    })
  });

  root.G12288 = root.G12288 || {};
  root.G12288.Config = Config;
})(window);
