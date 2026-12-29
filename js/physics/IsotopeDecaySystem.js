/* G12288 ISOTOPE POLARISCOPE — Phase 10 Isotope Half-Life Decay Simulation System */
(function (root) {
  "use strict";

  const LN2 = Math.LN2;

  function pushFeedback(state, text, color, duration) {
    state.notifications.push({
      text: text,
      color: color || state.config.PALETTE.cyan,
      life: duration || 2.1,
      maxLife: duration || 2.1
    });
    if (state.notifications.length > 4) {
      state.notifications.shift();
    }
  }

  function triggerCorePulse(state, config) {
    const iso = state.isotope;
    const cfg = config.ISOTOPE;
    if (state.player.energy < cfg.pulseCostEnergy || (state.batteries && state.batteries.core.lockedOut)) {
      pushFeedback(state, "INSUFFICIENT SUIT/CORE BUS (" + Math.round(state.player.energy) + "/" + cfg.pulseCostEnergy + ")", config.PALETTE.danger, 1.8);
      return false;
    }

    if (state.batteries && root.G12288.BatterySystem) {
      root.G12288.BatterySystem.consumeCore(state, cfg.pulseCostEnergy);
    } else {
      state.player.energy -= cfg.pulseCostEnergy;
    }
    iso.activityRatio = Math.min(1, iso.activityRatio + cfg.pulseBoostRatio);
    iso.pulseWaveRadius = 24;
    iso.pulseWaveAlpha = 0.9;
    state.addCameraShake(3.8);
    state.spawnBurst(config.LAB.ringCenterX, config.LAB.ringCenterY, config.PALETTE.cyan, 18);
    pushFeedback(state, "CYCLOTRON PULSE +" + Math.round(cfg.pulseBoostRatio * 100) + "% ACTIVITY", config.PALETTE.cyan, 2.2);
    return true;
  }

  function onTokenCollected(state, config, token) {
    const iso = state.isotope;
    const boost = config.ISOTOPE.tokenBoostRatio;
    iso.activityRatio = Math.min(1, iso.activityRatio + boost);
    iso.pulseWaveRadius = Math.max(iso.pulseWaveRadius, 18);
    iso.pulseWaveAlpha = Math.max(iso.pulseWaveAlpha, 0.45);
    pushFeedback(
      state,
      token.code + " INJECTED: +" + Math.round(boost * 100) + "% G-12288",
      config.PALETTE.emerald,
      1.8
    );
  }

  function onUnitAligned(state, config, unit) {
    pushFeedback(
      state,
      unit.code + " RESONANCE LOCK — DECAY DAMPED",
      config.PALETTE.emerald,
      2.1
    );
  }

  function updateIsotopeDecay(dt, state, config) {
    const iso = state.isotope;
    const cfg = config.ISOTOPE;

    // Count locked polariscope units to damp effective decay constant lambda
    let alignedCount = 0;
    for (let i = 0; i < state.polariscopes.length; i += 1) {
      if (state.polariscopes[i].aligned) alignedCount += 1;
    }

    const baseLambda = LN2 / cfg.halfLifeSec;
    const damping = Math.max(0.45, 1 - alignedCount * cfg.lockDecayReduction);
    const effectiveLambda = baseLambda * damping;

    // Exponential radioactive decay step: N(t+dt) = N(t) * exp(-lambda * dt)
    iso.prevActivityRatio = iso.activityRatio;
    iso.effectiveLambda = effectiveLambda;
    iso.decayDampingPct = Math.round((1 - damping) * 100);
    iso.halfLifeTime += dt;

    if (!state.allObjectivesComplete && (!state.level || state.level.decayEnabled)) {
      iso.activityRatio = Math.max(cfg.minActivityFloor, iso.activityRatio * Math.exp(-effectiveLambda * dt));
    }

    iso.halfLivesElapsed = iso.halfLifeTime / cfg.halfLifeSec;
    iso.activityMBq = iso.activityRatio * cfg.initialActivityMBq;

    // Half-life integer milestone detection
    const currentMilestone = Math.floor(iso.halfLivesElapsed);
    if (currentMilestone > iso.lastMilestone) {
      iso.lastMilestone = currentMilestone;
      iso.pulseWaveRadius = 20;
      iso.pulseWaveAlpha = 0.72;
      pushFeedback(
        state,
        "HALF-LIFE " + currentMilestone + ".0 T½ ELAPSED",
        config.PALETTE.amber,
        2.5
      );
    }

    // Status classification
    const prevStatus = iso.status;
    if (iso.activityRatio >= 0.5) {
      iso.status = "OPTIMAL";
    } else if (iso.activityRatio >= 0.25) {
      iso.status = "DECLINING";
    } else if (iso.activityRatio > cfg.minActivityFloor + 0.01) {
      iso.status = "CRITICAL";
    } else {
      iso.status = "DEPLETED";
    }

    if (iso.status === "CRITICAL" && prevStatus !== "CRITICAL") {
      state.addCameraShake(4.2);
      pushFeedback(state, "WARNING: ISOTOPE ACTIVITY <25% — PRESS [F]", config.PALETTE.danger, 3.0);
    }

    // Couple cyclotron energy level directly to live isotope activity
    state.cyclotron.energyLevel = Math.max(0.18, Math.min(1, iso.activityRatio * 0.92 + Math.sin(state.elapsedTime * 1.6) * 0.03));

    // Subtle time-based thermal phase drift on unaligned filters as isotope weakens
    const driftScale = (1.15 - iso.activityRatio) * cfg.driftRateRadPerSec;
    if (!state.allObjectivesComplete && driftScale > 0.002) {
      for (let i = 0; i < state.polariscopes.length; i += 1) {
        const u = state.polariscopes[i];
        if (!u.aligned && !u.hovered && Math.abs(u.angularVel) < 0.02) {
          const dir = (i % 2 === 0 ? 1 : -1) * Math.sin(state.elapsedTime * 0.4 + i);
          u.angle += dir * driftScale * dt;
        }
      }
    }

    // Sample live exponential curve history for on-canvas chart
    iso.historyTimer += dt;
    if (iso.historyTimer >= 0.45) {
      iso.historyTimer = 0;
      iso.history.push({ t: iso.halfLifeTime, r: iso.activityRatio });
      if (iso.history.length > 90) {
        iso.history.shift();
      }
    }

    // Expanding cyclotron pulse ring animation
    if (iso.pulseWaveAlpha > 0.01) {
      iso.pulseWaveRadius += dt * 420;
      iso.pulseWaveAlpha *= Math.exp(-2.8 * dt);
    } else {
      iso.pulseWaveAlpha = 0;
    }

    // Age floating feedback notifications
    for (let i = state.notifications.length - 1; i >= 0; i -= 1) {
      const n = state.notifications[i];
      n.life -= dt;
      if (n.life <= 0) {
        state.notifications.splice(i, 1);
      }
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.IsotopeDecaySystem = {
    pushFeedback: pushFeedback,
    triggerCorePulse: triggerCorePulse,
    onTokenCollected: onTokenCollected,
    onUnitAligned: onUnitAligned,
    updateIsotopeDecay: updateIsotopeDecay
  };
})(window);
