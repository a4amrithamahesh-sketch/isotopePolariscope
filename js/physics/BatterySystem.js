/* G12288 ISOTOPE POLARISCOPE — Phase 12 Dual Battery Energy Management System */
(function (root) {
  "use strict";

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function createBatteryState(config) {
    const b = config.BATTERIES;
    return {
      optics: {
        id: "A",
        label: "OPTICS BUS",
        charge: b.initialOptics,
        max: 100,
        netRate: 0,
        status: "OK",
        lockedOut: false,
        warned: false
      },
      core: {
        id: "B",
        label: "SUIT / CORE",
        charge: b.initialCore,
        max: 100,
        netRate: 0,
        status: "OK",
        lockedOut: false,
        warned: false
      },
      shuntCooldown: 0,
      anyLow: false,
      anyCritical: false
    };
  }

  function consumeOptics(state, amount) {
    const bat = state.batteries.optics;
    if (bat.lockedOut || bat.charge < amount) {
      return false;
    }
    bat.charge = Math.max(0, bat.charge - amount);
    return true;
  }

  function consumeCore(state, amount) {
    const bat = state.batteries.core;
    if (bat.lockedOut || bat.charge < amount) {
      return false;
    }
    bat.charge = Math.max(0, bat.charge - amount);
    // Keep player.energy mirrored cleanly for compatibility with earlier HUD checks
    state.player.energy = bat.charge;
    return true;
  }

  function recharge(state, opticsAmt, coreAmt) {
    const bs = state.batteries;
    bs.optics.charge = clamp(bs.optics.charge + (opticsAmt || 0), 0, bs.optics.max);
    bs.core.charge = clamp(bs.core.charge + (coreAmt || 0), 0, bs.core.max);
    state.player.energy = bs.core.charge;
  }

  function shuntBetweenBuses(state, config) {
    const bs = state.batteries;
    const cfg = config.BATTERIES;
    const isoSys = root.G12288.IsotopeDecaySystem;

    if (bs.shuntCooldown > 0) {
      if (isoSys) {
        isoSys.pushFeedback(state, "BUS SHUNT COOLING (" + Math.ceil(bs.shuntCooldown) + "s)", config.PALETTE.amber, 1.4);
      }
      return false;
    }

    const opt = bs.optics;
    const cor = bs.core;
    const diff = opt.charge - cor.charge;

    if (Math.abs(diff) < 8) {
      if (isoSys) {
        isoSys.pushFeedback(state, "BUSES BALANCED — SHUNT SKIPPED", config.PALETTE.textSecondary, 1.5);
      }
      return false;
    }

    const transfer = Math.min(cfg.shuntAmount, Math.abs(diff) * 0.55);
    const received = transfer * (1 - cfg.shuntLossRatio);

    if (diff > 0) {
      opt.charge = clamp(opt.charge - transfer, 0, opt.max);
      cor.charge = clamp(cor.charge + received, 0, cor.max);
      if (isoSys) isoSys.pushFeedback(state, "SHUNT A→B: +" + Math.round(received) + "% SUIT/CORE", config.PALETTE.cyan, 1.9);
    } else {
      cor.charge = clamp(cor.charge - transfer, 0, cor.max);
      opt.charge = clamp(opt.charge + received, 0, opt.max);
      if (isoSys) isoSys.pushFeedback(state, "SHUNT B→A: +" + Math.round(received) + "% OPTICS", config.PALETTE.emerald, 1.9);
    }

    state.player.energy = cor.charge;
    bs.shuntCooldown = cfg.shuntCooldownSec;
    state.addCameraShake(1.8);
    return true;
  }

  function updateBatteries(dt, state, config, input) {
    const bs = state.batteries;
    const cfg = config.BATTERIES;
    const isoSys = root.G12288.IsotopeDecaySystem;

    if (bs.shuntCooldown > 0) {
      bs.shuntCooldown = Math.max(0, bs.shuntCooldown - dt);
    }

    const opt = bs.optics;
    const cor = bs.core;
    const startOpt = opt.charge;
    const startCor = cor.charge;

    // --- Optics Bus (Cell-A) Load & Regeneration ---
    const keys = input.keys;
    const rotatingActive = keys.rotateCCW || keys.rotateCW || keys.analyzerCCW || keys.analyzerCW || keys.tiltUp || keys.tiltDown || input.drag.active;
    let qwpCount = 0;
    for (let i = 0; i < state.polariscopes.length; i += 1) {
      if (state.polariscopes[i].quarterWaveActive) qwpCount += 1;
    }

    const drainScale = (state.level && state.level.batteryDrainScale) ? state.level.batteryDrainScale : 1;

    let optDrain = (qwpCount * cfg.qwpDrainPerSec + (state.lightPath.visMode === "FULL" ? cfg.rayBaseDrainPerSec : 0.25)) * drainScale;
    if (rotatingActive) {
      optDrain += cfg.filterMotorDrainPerSec * drainScale;
    }
    if (state.physics && state.physics.emitterFocusTimer > 0) {
      optDrain += 2.2 * drainScale;
    }

    const atCharger = state.physics && state.physics.activeEquipmentId === "hv-collimator";
    const optRegen = (rotatingActive ? 0 : cfg.opticsIdleRegenPerSec) + (atCharger ? cfg.chargerPadRegenPerSec : 0);

    opt.charge = clamp(opt.charge + (optRegen - optDrain) * dt, 0, opt.max);

    // --- Suit / Core Bus (Cell-B) Load & Regeneration ---
    const moving = Math.abs(state.player.vx) > 20 || !state.player.grounded;
    let corDrain = moving ? cfg.moveDrainPerSec * drainScale : 0;
    if (!state.player.grounded) {
      corDrain += cfg.hopDrainPerSec * drainScale;
    }
    const corRegen = (moving ? cfg.coreMovingRegenPerSec : cfg.coreIdleRegenPerSec) + (atCharger ? cfg.chargerPadRegenPerSec : 0);

    cor.charge = clamp(cor.charge + (corRegen - corDrain) * dt, 0, cor.max);
    state.player.energy = cor.charge;

    // Track net rates for live gauge readouts
    opt.netRate = (opt.charge - startOpt) / Math.max(0.0001, dt);
    cor.netRate = (cor.charge - startCor) / Math.max(0.0001, dt);

    // Hysteresis lockout & status classification
    [opt, cor].forEach(function (bat) {
      if (bat.charge <= 0.4) {
        bat.lockedOut = true;
      } else if (bat.lockedOut && bat.charge >= cfg.recoveryThreshold) {
        bat.lockedOut = false;
      }

      if (bat.lockedOut) {
        bat.status = "DEPLETED";
      } else if (bat.charge < cfg.criticalThreshold) {
        bat.status = "CRITICAL";
      } else if (bat.charge < cfg.lowThreshold) {
        bat.status = "LOW";
      } else if (bat.netRate > 0.35) {
        bat.status = "REGEN";
      } else {
        bat.status = "OK";
      }

      if ((bat.status === "LOW" || bat.status === "CRITICAL") && !bat.warned) {
        bat.warned = true;
        if (isoSys) {
          isoSys.pushFeedback(state, "LOW BATTERY: " + bat.label + " (" + Math.round(bat.charge) + "%)", config.PALETTE.danger, 2.4);
        }
      } else if (bat.charge >= cfg.lowThreshold + 6) {
        bat.warned = false;
      }
    });

    bs.anyLow = opt.charge < cfg.lowThreshold || cor.charge < cfg.lowThreshold;
    bs.anyCritical = opt.lockedOut || cor.lockedOut || opt.charge < cfg.criticalThreshold || cor.charge < cfg.criticalThreshold;
  }

  root.G12288 = root.G12288 || {};
  root.G12288.BatterySystem = {
    createBatteryState: createBatteryState,
    consumeOptics: consumeOptics,
    consumeCore: consumeCore,
    recharge: recharge,
    shuntBetweenBuses: shuntBetweenBuses,
    updateBatteries: updateBatteries
  };
})(window);
