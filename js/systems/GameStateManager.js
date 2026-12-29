/* G12288 ISOTOPE POLARISCOPE — Phase 17 Game State & Progression Manager */
(function (root) {
  "use strict";

  const STATES = Object.freeze({
    START: "START",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    VICTORY: "VICTORY",
    GAME_OVER: "GAME_OVER"
  });

  function startSimulation(state) {
    if (state.gameState === STATES.START) {
      state.gameState = STATES.PLAYING;
      state.isPaused = false;
      state.mode = "RUNNING";
    }
  }

  function advanceToNextLevel(state) {
    const nextId = state.currentLevelId === 1 ? 2 : 1;
    state.reset(nextId);
    state.gameState = STATES.PLAYING;
    state.isPaused = false;
    state.mode = "RUNNING";
  }

  function restartCurrentLevel(state) {
    state.reset(state.currentLevelId || 1);
    state.gameState = STATES.PLAYING;
    state.isPaused = false;
    state.mode = "RUNNING";
  }

  function evaluateGameState(dt, state) {
    if (state.gameState !== STATES.PLAYING) {
      return;
    }

    // Failure condition 1: Isotope G-12288 depleted
    if (state.isotope && state.isotope.status === "DEPLETED") {
      state.gameState = STATES.GAME_OVER;
      state.failureReason = "ISOTOPE G-12288 DEPLETED — POLARISCOPE BEAM LOST";
      state.isPaused = true;
      state.mode = "GAME_OVER";
      return;
    }

    // Failure condition 2: Both Dual Power Buses simultaneously locked out
    if (state.batteries && state.batteries.optics.lockedOut && state.batteries.core.lockedOut) {
      state.gameState = STATES.GAME_OVER;
      state.failureReason = "DUAL POWER BUS TOTAL BLACKOUT (BUS-A & BUS-B)";
      state.isPaused = true;
      state.mode = "GAME_OVER";
      return;
    }

    // Victory / Level Completion condition
    if (state.level && state.level.completed) {
      if (state.currentLevelId === 1) {
        state.gameState = STATES.LEVEL_COMPLETE;
        state.isPaused = true;
        state.mode = "LEVEL_COMPLETE";
      } else {
        state.gameState = STATES.VICTORY;
        state.isPaused = true;
        state.mode = "VICTORY";
      }
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.GameStateManager = {
    STATES: STATES,
    startSimulation: startSimulation,
    advanceToNextLevel: advanceToNextLevel,
    restartCurrentLevel: restartCurrentLevel,
    evaluateGameState: evaluateGameState
  };
})(window);
