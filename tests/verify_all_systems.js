/* G12288 ISOTOPE POLARISCOPE — Phase 18 Automated Gameplay & Physics Verification */
"use strict";

const assert = require("assert");
const path = require("path");

// Minimal browser global shim for pure-logic modules
global.window = global;
global.performance = { now: () => Date.now() };

const rootDir = path.resolve(__dirname, "..");
const modules = [
  "js/config.js",
  "js/physics/OpticalPhysics.js",
  "js/physics/VectorOptics.js",
  "js/physics/IsotopeDecaySystem.js",
  "js/physics/BridgeStressSystem.js",
  "js/physics/RayOptics.js",
  "js/physics/CollisionSystem.js",
  "js/physics/BatterySystem.js",
  "js/entities/Entities.js",
  "js/systems/LevelSystem.js",
  "js/systems/GameStateManager.js",
  "js/engine/StateStore.js",
  "js/engine/UpdateSystem.js",
  "js/systems/EntityUpdateTasks.js"
];

for (const mod of modules) {
  require(path.join(rootDir, mod));
}

const ns = global.G12288;
const config = ns.Config;
const state = new ns.StateStore(config);
const updateSystem = new ns.UpdateSystem(config);
const mockInput = {
  keys: {
    left: false, right: false, up: false,
    rotateCCW: false, rotateCW: false,
    analyzerCCW: false, analyzerCW: false,
    tiltUp: false, tiltDown: false, fine: false
  },
  drag: { active: false, unitId: -1 }
};

ns.registerEntityTasks(updateSystem, mockInput);

// 1. Start -> Playing transition
assert.strictEqual(state.gameState, "START");
ns.GameStateManager.startSimulation(state);
assert.strictEqual(state.gameState, "PLAYING");

// 2. Player movement & boundary clamping
mockInput.keys.right = true;
for (let i = 0; i < 20; i += 1) updateSystem.update(1 / 60, state);
assert(state.player.x > config.PLAYER.startX, "Player should move right");
mockInput.keys.right = false;

// 3. Dash mechanics, cooldown & battery consumption
const busBBeforeDash = state.batteries.core.charge;
const dashed = ns.CollisionSystem.triggerPlayerDash(state, config, 1);
assert.strictEqual(dashed, true, "Dash should succeed when Bus-B has sufficient charge");
assert(state.batteries.core.charge < busBBeforeDash, "Dash must consume Bus-B charge");
assert.strictEqual(ns.CollisionSystem.triggerPlayerDash(state, config, 1), false, "Dash must respect cooldown");

// 4. Optical filter rotation, RayOptics & BridgeStressSystem
const u0 = state.polariscopes[0];
u0.angle = u0.targetAngle;
u0.analyzerAngle = u0.targetAngle + Math.PI * 0.5;
u0.tiltDeg = u0.targetTiltDeg;
updateSystem.update(1 / 60, state);
assert.strictEqual(u0.aligned, true, "PU-01 should align when polarizer, analyzer & tilt match");
assert(state.lightPath.horizontalRays.length > 0, "Horizontal polarized rays should be generated");
assert(state.stressDetection.bays[0].faultRevealed, "Bridge stress fault should be revealed on alignment");

// 5. Level 1 Completion -> Level 2 Progression
assert.strictEqual(state.gameState, "LEVEL_COMPLETE", "Level 1 should transition to LEVEL_COMPLETE");
ns.GameStateManager.advanceToNextLevel(state);
assert.strictEqual(state.currentLevelId, 2);
assert.strictEqual(state.polariscopes.length, 5, "Level 2 should have 5 polariscope rigs");

// 6. Isotope decay & Core Pulse in Level 2
const isoBefore = state.isotope.activityRatio;
for (let i = 0; i < 60; i += 1) updateSystem.update(1 / 60, state);
assert(state.isotope.activityRatio < isoBefore, "Isotope should decay in Level 2");
assert.strictEqual(ns.IsotopeDecaySystem.triggerCorePulse(state, config), true, "Core pulse should trigger");

// 7. Dual Battery Shunt
state.batteries.optics.charge = 80;
state.batteries.core.charge = 20;
assert.strictEqual(ns.BatterySystem.shuntBetweenBuses(state, config), true, "Power shunt should succeed");
assert(state.batteries.core.charge > 20, "Bus-B should receive shunted power");

// 8. Victory condition in Level 2
for (const u of state.polariscopes) {
  u.angle = u.targetAngle;
  u.analyzerAngle = u.targetAngle + Math.PI * 0.5;
  u.tiltDeg = u.targetTiltDeg;
}
updateSystem.update(1 / 60, state);
assert.strictEqual(state.gameState, "VICTORY", "Level 2 should transition to VICTORY when all 5 rigs align");

// 9. Game Over condition on Isotope Depletion
ns.GameStateManager.restartCurrentLevel(state);
state.isotope.activityRatio = 0.01;
state.isotope.status = "DEPLETED";
ns.GameStateManager.evaluateGameState(1 / 60, state);
assert.strictEqual(state.gameState, "GAME_OVER", "Depleted isotope should trigger GAME_OVER");

console.log("ALL_PHASE_18_CHECKS_PASSED");
