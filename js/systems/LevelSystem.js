/* G12288 ISOTOPE POLARISCOPE — Phase 15 Multi-Level System (Level 1 & Level 2) */
(function (root) {
  "use strict";

  const LEVELS = Object.freeze([
    {
      id: 1,
      code: "LVL-01",
      name: "CALIBRATION BAY",
      subtitle: "SINGLE POLARISCOPE RIG • GUIDED ALIGNMENT",
      calmMode: true,
      bayCount: 1,
      bridgeStartX: 460,
      bridgeEndX: 820,
      unitRadius: 34,
      targetAnglesDeg: [35],
      initialAnglesDeg: [112],
      analyzerOffsetsDeg: [90],
      targetTiltsDeg: [0],
      initialTiltsDeg: [0],
      specimens: [
        { type: "notched-beam", label: "NOTCHED BEAM", retardation: 2.2, thicknessMm: 12 }
      ],
      tokenCount: 4,
      decayEnabled: false,
      halfLifeSec: 120,
      initialOptics: 90,
      initialCore: 85,
      batteryDrainScale: 0.65,
      instructions: [
        { id: "move", text: "APPROACH RIG: [A/D] OR [←/→] TO MOVE" },
        { id: "rotate", text: "ROTATE FILTER: [Q/E], DRAG, OR SCROLL WHEEL" },
        { id: "align", text: "ALIGN POLARIZER TO TARGET AXIS (035°) TO REVEAL STRESS" }
      ]
    },
    {
      id: 2,
      code: "LVL-02",
      name: "CYCLOTRON STRESS ARRAY",
      subtitle: "5-BAY GLASS BRIDGE • DECAY & DUAL BATTERY",
      calmMode: false,
      bayCount: 5,
      bridgeStartX: 250,
      bridgeEndX: 1030,
      unitRadius: 30,
      targetAnglesDeg: [25, 118, 62, 154, 90],
      initialAnglesDeg: [78, 34, 146, 82, 18],
      analyzerOffsetsDeg: [108, 72, 102, 74, 112],
      targetTiltsDeg: [0, -10, 12, -8, 6],
      initialTiltsDeg: [14, 8, -12, 10, -14],
      specimens: [
        { type: "notched-beam", label: "NOTCHED BEAM", retardation: 2.2, thicknessMm: 12 },
        { type: "twin-hole", label: "TWIN-HOLE GUSSET", retardation: 2.8, thicknessMm: 14 },
        { type: "arch-rib", label: "ARCH RIB SPAN", retardation: 2.0, thicknessMm: 10 },
        { type: "center-crack", label: "FRACTURE PLATE", retardation: 3.1, thicknessMm: 15 },
        { type: "stepped-truss", label: "STEPPED TRUSS", retardation: 2.5, thicknessMm: 12 }
      ],
      tokenCount: 10,
      decayEnabled: true,
      halfLifeSec: 75,
      initialOptics: 68,
      initialCore: 62,
      batteryDrainScale: 1.35,
      instructions: [
        { id: "move", text: "SELECT RIGS [1-5/TAB] • ROTATE [Q/E] POL & [Z/C] ANA" },
        { id: "rotate", text: "MATCH TILT [T/G] • MANAGE BUS-A/B [H] SHUNT & [HV-SRC]" },
        { id: "align", text: "ALIGN ALL 5 RIGS BEFORE G-12288 DECAY DEPLETES" }
      ]
    }
  ]);

  function getLevelConfig(levelId) {
    for (let i = 0; i < LEVELS.length; i += 1) {
      if (LEVELS[i].id === levelId) return LEVELS[i];
    }
    return LEVELS[0];
  }

  function applyLevelToRuntimeConfig(config, levelId) {
    const lvl = getLevelConfig(levelId);
    config.BRIDGE.startX = lvl.bridgeStartX;
    config.BRIDGE.endX = lvl.bridgeEndX;
    config.BRIDGE.bayCount = lvl.bayCount;

    config.POLARISCOPES.radius = lvl.unitRadius;
    config.POLARISCOPES.targetAnglesDeg = lvl.targetAnglesDeg.slice();
    config.POLARISCOPES.initialAnglesDeg = lvl.initialAnglesDeg.slice();
    config.POLARISCOPES.analyzerOffsetsDeg = lvl.analyzerOffsetsDeg.slice();
    config.POLARISCOPES.targetTiltsDeg = lvl.targetTiltsDeg.slice();
    config.POLARISCOPES.initialTiltsDeg = lvl.initialTiltsDeg.slice();
    config.POLARISCOPES.specimens = lvl.specimens.slice();

    config.TOKENS.count = lvl.tokenCount;
    config.ISOTOPE.halfLifeSec = lvl.halfLifeSec;
    config.BATTERIES.initialOptics = lvl.initialOptics;
    config.BATTERIES.initialCore = lvl.initialCore;
    return lvl;
  }

  function updateLevelGuidance(dt, state) {
    const lvlState = state.level;
    if (!lvlState) return;

    const pl = state.player;
    const units = state.polariscopes;

    if (lvlState.id === 1) {
      const unit = units[0];
      if (!lvlState.steps.moved && Math.abs(pl.x - state.config.PLAYER.startX) > 24) {
        lvlState.steps.moved = true;
      }
      if (unit) {
        const angleMoved = Math.abs(unit.angle - lvlState.initialAngleRad) > 0.08;
        if (!lvlState.steps.rotated && angleMoved) {
          lvlState.steps.rotated = true;
        }
        if (!lvlState.steps.aligned && unit.aligned) {
          lvlState.steps.aligned = true;
          lvlState.completed = true;
        }
      }
    } else {
      let alignedCount = 0;
      let inspectedCount = 0;
      for (let i = 0; i < units.length; i += 1) {
        if (units[i].aligned) alignedCount += 1;
        if (units[i].inspected) inspectedCount += 1;
      }
      lvlState.steps.moved = inspectedCount >= 3;
      lvlState.steps.rotated = alignedCount >= 2;
      lvlState.steps.aligned = alignedCount === units.length;
      lvlState.completed = lvlState.steps.aligned;
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.LevelSystem = {
    LEVELS: LEVELS,
    getLevelConfig: getLevelConfig,
    applyLevelToRuntimeConfig: applyLevelToRuntimeConfig,
    updateLevelGuidance: updateLevelGuidance
  };
})(window);
