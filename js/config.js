/* G12288 ISOTOPE POLARISCOPE — Centralized Configuration */
(function (root) {
  "use strict";

  const Config = Object.freeze({
    TITLE: "G12288 ISOTOPE POLARISCOPE",
    GENRE: "SIMULATION",
    DIFFICULTY: "HARD",
    CORE_MECHANIC: "HALF-LIFE POLARISCOPE",
    CURRENT_PHASE: 13,
    TOTAL_PHASES: 20,

    // Logical simulation coordinate space (16:9 precision optical bench)
    WORLD_WIDTH: 1280,
    WORLD_HEIGHT: 720,
    ASPECT_RATIO: 1280 / 720,
    MAX_DPR: 2,

    // Fixed-step loop safeguards
    MAX_FRAME_DT: 0.05,
    FIXED_STEP: 1 / 60,
    MAX_SUB_STEPS: 5,
    FPS_SAMPLE_INTERVAL: 0.35,

    // Phase 3 Animation Pipeline Parameters
    ANIMATION: Object.freeze({
      beamPacketCount: 6,
      beamPacketSpeed: 215,
      bridgeScanSpeed: 138,
      gantrySweepSpeed: 0.42,
      ringASpeed: 0.22,
      ringBSpeed: -0.36,
      coilSequenceSpeed: 4.5,
      flareOrbitSpeed: 0.85,
      waveFrequency: 0.075,
      waveAmplitude: 11
    }),

    // Scientific cyclotron lab palette
    PALETTE: Object.freeze({
      void: "#04080e",
      labBgInner: "#0c2030",
      labBgOuter: "#040a11",
      wallBase: "#0a1520",
      wallRib: "#122436",
      wallHighlight: "#1c3852",
      metalDark: "#0e1925",
      metalMid: "#192b3d",
      metalLight: "#2a455e",
      copperCoil: "#b87439",
      copperGlow: "#f5b449",
      gridMinor: "rgba(56, 214, 245, 0.032)",
      gridMajor: "rgba(56, 214, 245, 0.085)",
      axis: "rgba(56, 214, 245, 0.16)",
      ringPrimary: "rgba(56, 214, 245, 0.3)",
      ringSecondary: "rgba(31, 168, 158, 0.22)",
      ringSubtle: "rgba(122, 163, 181, 0.11)",
      glassTint: "rgba(92, 216, 248, 0.11)",
      glassEdge: "rgba(155, 238, 255, 0.56)",
      glassDeep: "rgba(22, 92, 130, 0.24)",
      cyan: "#38d6f5",
      cyanSoft: "rgba(56, 214, 245, 0.35)",
      emerald: "#39e6a8",
      amber: "#f5b449",
      danger: "#ff5d73",
      violet: "#9d7eff",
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
    }),

    // Phase 2 Cyclotron Containment Chamber Geometry
    LAB: Object.freeze({
      floorY: 548,
      ceilingY: 84,
      gantryY: 112,
      leftBayX: 66,
      rightBayX: 1030,
      ringCenterX: 640,
      ringCenterY: 332,
      ringRadii: Object.freeze({
        casingOuter: 274,
        casingInner: 236,
        coilTrack: 222,
        plasmaOuter: 194,
        plasmaInner: 174,
        coreAperture: 132
      }),
      ambientParticleCount: 44
    }),

    // Transparent Glass Bridge Structural Layout (centerpiece for polariscope units)
    BRIDGE: Object.freeze({
      startX: 250,
      endX: 1030,
      deckY: 378,
      deckHeight: 68,
      thickness: 14,
      bayCount: 5,
      pillarOffsets: Object.freeze([0, 1, 2, 3, 4, 5]),
      abutmentWidth: 66
    }),

    // Phase 4 Player Operator
    PLAYER: Object.freeze({
      startX: 300,
      groundY: 548,
      walkSpeed: 290,
      dashSpeed: 820,
      dashDuration: 0.18,
      dashCooldown: 1.15,
      dashBatteryCost: 14,
      doubleTapWindowMs: 260,
      accel: 1650,
      friction: 11,
      hopVelocity: -360,
      gravity: 980,
      width: 28,
      height: 56,
      minX: 118,
      maxX: 1162,
      pickupRadius: 42,
      magnetRadius: 110,
      interactRadius: 175
    }),

    // Interactive Polariscope Units (mounted over bridge bays BG-01..BG-05)
    POLARISCOPES: Object.freeze({
      unitYOffset: 34,
      radius: 30,
      rotateSpeed: 1.85,
      analyzerRotateSpeed: 1.75,
      tiltSpeedDeg: 46,
      maxTiltDeg: 35,
      tiltToleranceDeg: 5.5,
      fineMultiplier: 0.22,
      rotationDamping: 12,
      glassRefractiveIndex: 1.52,
      alignmentToleranceDeg: 8.0,
      targetAnglesDeg: Object.freeze([25, 118, 62, 154, 90]),
      initialAnglesDeg: Object.freeze([78, 34, 146, 82, 18]),
      analyzerOffsetsDeg: Object.freeze([108, 72, 102, 74, 112]),
      targetTiltsDeg: Object.freeze([0, -10, 12, -8, 6]),
      initialTiltsDeg: Object.freeze([14, 8, -12, 10, -14]),
      specimens: Object.freeze([
        Object.freeze({ type: "notched-beam", label: "NOTCHED BEAM", retardation: 2.2, thicknessMm: 12 }),
        Object.freeze({ type: "twin-hole", label: "TWIN-HOLE GUSSET", retardation: 2.8, thicknessMm: 14 }),
        Object.freeze({ type: "arch-rib", label: "ARCH RIB SPAN", retardation: 2.0, thicknessMm: 10 }),
        Object.freeze({ type: "center-crack", label: "FRACTURE PLATE", retardation: 3.1, thicknessMm: 15 }),
        Object.freeze({ type: "stepped-truss", label: "STEPPED TRUSS", retardation: 2.5, thicknessMm: 12 })
      ])
    }),

    // Lightweight Floating Energy Tokens
    TOKENS: Object.freeze({
      count: 10,
      radius: 10,
      energyValue: 10
    }),

    // Phase 7 Polarized Light Ray Visualization
    RAYS: Object.freeze({
      horizontalOffsets: Object.freeze([-18, -9, 0, 9, 18]),
      probeOffsets: Object.freeze([-22, 0, 22]),
      refractionScale: 24,
      birefringenceSplitScale: 1.9,
      probeSplitScale: 1.5,
      minVisibleIntensity: 0.14
    }),

    // Phase 9 Glass Bridge Stress Detection
    STRESS_DETECTION: Object.freeze({
      maxStressMPa: 120,
      nominalStressByBay: Object.freeze([0.52, 0.78, 0.44, 0.94, 0.66]),
      faultRevealThreshold: 0.56,
      elevatedThreshold: 0.62,
      criticalThreshold: 0.85
    }),

    // Phase 10 Isotope Half-Life Simulation
    ISOTOPE: Object.freeze({
      halfLifeSec: 90,
      initialActivityMBq: 1228.8,
      minActivityFloor: 0.08,
      tokenBoostRatio: 0.07,
      pulseCostEnergy: 25,
      pulseBoostRatio: 0.14,
      lockDecayReduction: 0.11,
      driftRateRadPerSec: 0.022
    }),

    // Phase 12 Dual Battery Energy Management
    BATTERIES: Object.freeze({
      initialOptics: 86,
      initialCore: 74,
      lowThreshold: 25,
      criticalThreshold: 12,
      recoveryThreshold: 14,
      filterMotorDrainPerSec: 4.8,
      qwpDrainPerSec: 1.6,
      rayBaseDrainPerSec: 0.65,
      opticsIdleRegenPerSec: 2.3,
      moveDrainPerSec: 2.4,
      hopDrainPerSec: 6.5,
      coreIdleRegenPerSec: 3.1,
      coreMovingRegenPerSec: 0.6,
      chargerPadRegenPerSec: 12.5,
      shuntAmount: 20,
      shuntLossRatio: 0.12,
      shuntCooldownSec: 3.5
    })
  });

  root.G12288 = root.G12288 || {};
  root.G12288.Config = Config;
})(window);
