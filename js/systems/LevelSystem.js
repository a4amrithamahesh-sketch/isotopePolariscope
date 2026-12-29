/* G12288 ISOTOPE POLARISCOPE — Phase 14 Level Definition & Guided Instruction System */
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
      targetAnglesDeg: [35],
      initialAnglesDeg: [112],
      analyzerOffsetsDeg: [90],
      targetTiltsDeg: [0],
      initialTiltsDeg: [0],
      tokenCount: 4,
      decayEnabled: false,
      instructions: [
        { id: "move", text: "APPROACH RIG: [A/D] OR [←/→] TO MOVE" },
        { id: "rotate", text: "ROTATE FILTER: [Q/E], DRAG, OR SCROLL WHEEL" },
        { id: "align", text: "ALIGN POLARIZER TO TARGET AXIS (035°) TO REVEAL STRESS" }
      ]
    }
  ]);

  function getLevelConfig(levelId) {
    for (let i = 0; i < LEVELS.length; i += 1) {
      if (LEVELS[i].id === levelId) return LEVELS[i];
    }
    return LEVELS[0];
  }

  function applyLevelToConfig(baseConfig, levelId) {
    const lvl = getLevelConfig(levelId);
    return {
      level: lvl,
      bridgeStartX: lvl.bridgeStartX,
      bridgeEndX: lvl.bridgeEndX,
      bayCount: lvl.bayCount
    };
  }

  function updateLevelGuidance(dt, state) {
    const lvlState = state.level;
    if (!lvlState) return;

    const pl = state.player;
    const unit = state.polariscopes[0];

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
  }

  root.G12288 = root.G12288 || {};
  root.G12288.LevelSystem = {
    LEVELS: LEVELS,
    getLevelConfig: getLevelConfig,
    applyLevelToConfig: applyLevelToConfig,
    updateLevelGuidance: updateLevelGuidance
  };
})(window);
