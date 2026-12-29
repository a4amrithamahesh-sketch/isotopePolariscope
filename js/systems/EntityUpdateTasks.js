/* G12288 ISOTOPE POLARISCOPE — Phase 5 Entity & Optical Update Tasks */
(function (root) {
  "use strict";

  function registerEntityTasks(updateSystem, input) {
    // 15 — Isotope half-life exponential decay, damping & thermal drift
    updateSystem.register("isotopeDecay", function (dt, state, config) {
      if (root.G12288.IsotopeDecaySystem) {
        root.G12288.IsotopeDecaySystem.updateIsotopeDecay(dt, state, config);
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
      // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }, 15);

    // 18 — Dual battery energy consumption, regen & lockout management
    updateSystem.register("dualBatteries", function (dt, state, config) {
      if (root.G12288.BatterySystem) {
        root.G12288.BatterySystem.updateBatteries(dt, state, config, input);
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
      // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }, 18);

    // 25 — Player operator locomotion, AABB collisions & equipment zone detection
    updateSystem.register("playerMovement", function (dt, state, config) {
      if (root.G12288.CollisionSystem) {
        root.G12288.CollisionSystem.stepPlayerPhysics(dt, state, config, input);
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
      // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }, 25);

    // 32 — Lightweight isotope energy tokens (hover, magnetic pull, collection)
    updateSystem.register("energyTokens", function (dt, state, config) {
      const pl = state.player;
      const cfg = config.PLAYER;
      const tokens = state.tokens;

      for (let i = 0; i < tokens.length; i += 1) {
        const tk = tokens[i];
        if (tk.collected) continue;

        tk.bobPhase += dt * 2.6;
        tk.spin += dt * 1.9;

        const targetBobY = tk.baseY + Math.sin(tk.bobPhase) * 6;
        const dx = pl.x - tk.x;
        const dy = pl.y - 30 - tk.y;
        const dist = Math.hypot(dx, dy);

        if (dist < cfg.magnetRadius) {
          tk.magnetized = true;
          const pull = 280 * (1 - dist / cfg.magnetRadius) + 80;
          tk.x += (dx / (dist || 1)) * pull * dt;
          tk.y += (dy / (dist || 1)) * pull * dt;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  } else {
          tk.magnetized = false;
          tk.x += (tk.baseX - tk.x) * Math.min(1, dt * 3);
          tk.y += (targetBobY - tk.y) * Math.min(1, dt * 5);
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

        if (dist < cfg.pickupRadius || (root.G12288.CollisionSystem && root.G12288.CollisionSystem.circleIntersectsAABB(tk.x, tk.y, tk.radius, root.G12288.CollisionSystem.getPlayerAABB(pl, cfg)))) {
          tk.collected = true;
          pl.tokensCollected += 1;
          if (root.G12288.BatterySystem) {
            root.G12288.BatterySystem.recharge(state, tk.energyValue * 0.9, tk.energyValue * 0.9);
            // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  } else {
            pl.energy = Math.min(pl.maxEnergy, pl.energy + tk.energyValue);
            // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
          const color =
            tk.hue === "amber" ? config.PALETTE.amber :
            tk.hue === "emerald" ? config.PALETTE.emerald :
            config.PALETTE.cyan;
          state.spawnBurst(tk.x, tk.y, color, 12);
          if (root.G12288.IsotopeDecaySystem) {
            root.G12288.IsotopeDecaySystem.onTokenCollected(state, config, tk);
            // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
      // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }, 32);

    // 35 — Interactive Vitic polariscope units (polarizer + analyzer + photoelastic optics)
    updateSystem.register("polariscopeUnits", function (dt, state, config) {
      const optics = root.G12288.OpticalPhysics;
      const units = state.polariscopes;
      const pl = state.player;
      const pc = config.POLARISCOPES;
      const keys = input.keys;

      // Nearest unit inspection convenience when player moves closely beneath it
      let closestId = pl.activeUnitId;
      let closestDist = Infinity;
      for (let i = 0; i < units.length; i += 1) {
        const u = units[i];
        u.prevAngle = u.angle;
        u.prevAnalyzerAngle = u.analyzerAngle;
        u.prevTiltDeg = u.tiltDeg;
        const hover = state.pointer.inside && Math.hypot(state.pointer.x - u.x, state.pointer.y - u.y) <= u.radius + 18;
        u.hovered = hover;

        const pDist = Math.abs(pl.x - u.x);
        if (pDist < closestDist) {
          closestDist = pDist;
          closestId = u.id;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

      if (Math.abs(pl.vx) > 25 && closestDist < 95 && !input.drag.active) {
        for (let i = 0; i < units.length; i += 1) {
          const isSel = units[i].id === closestId;
          units[i].selected = isSel;
          if (isSel) {
            units[i].inspected = true;
            pl.activeUnitId = closestId;
            // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

      // Smooth continuous keyboard acceleration + velocity damping on selected unit
      const activeUnit = units[pl.activeUnitId];
      const optBat = state.batteries ? state.batteries.optics : null;
      const motorScale = !optBat ? 1 : optBat.lockedOut ? 0 : optBat.charge < config.BATTERIES.lowThreshold ? 0.58 : 1;
      const fineScale = (keys.fine ? pc.fineMultiplier : 1) * motorScale;
      const damp = Math.exp(-pc.rotationDamping * dt);

      if (activeUnit) {
        let polRot = 0;
        if (keys.rotateCCW) polRot -= 1;
        if (keys.rotateCW) polRot += 1;
        if (polRot !== 0) {
          activeUnit.angularVel += (polRot * pc.rotateSpeed * fineScale - activeUnit.angularVel) * Math.min(1, dt * 16);
          activeUnit.inspected = true;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

        let anaRot = 0;
        if (keys.analyzerCCW) anaRot -= 1;
        if (keys.analyzerCW) anaRot += 1;
        if (anaRot !== 0) {
          activeUnit.analyzerVel += (anaRot * pc.analyzerRotateSpeed * fineScale - activeUnit.analyzerVel) * Math.min(1, dt * 16);
          activeUnit.inspected = true;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

        let tiltInput = 0;
        if (keys.tiltUp) tiltInput += 1;
        if (keys.tiltDown) tiltInput -= 1;
        if (tiltInput !== 0) {
          activeUnit.tiltVel += (tiltInput * pc.tiltSpeedDeg * fineScale - activeUnit.tiltVel) * Math.min(1, dt * 15);
          activeUnit.inspected = true;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

      // Integrate continuous velocities & evaluate optical state per unit
      for (let i = 0; i < units.length; i += 1) {
        const u = units[i];

        if (Math.abs(u.angularVel) > 0.0005) {
          u.angle += u.angularVel * dt;
          u.angularVel *= damp;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  } else {
          u.angularVel = 0;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

        if (Math.abs(u.analyzerVel) > 0.0005) {
          u.analyzerAngle += u.analyzerVel * dt;
          u.analyzerVel *= damp;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  } else {
          u.analyzerVel = 0;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

        if (Math.abs(u.tiltVel) > 0.02) {
          u.tiltDeg = Math.max(-pc.maxTiltDeg, Math.min(pc.maxTiltDeg, u.tiltDeg + u.tiltVel * dt));
          u.tiltVel *= damp;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  } else {
          u.tiltVel = 0;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

        const wasAligned = u.aligned;
        optics.evaluateUnitOptics(u, config);

        if (u.aligned && !wasAligned) {
          u.justAlignedTimer = 0.7;
          state.spawnBurst(u.x, u.y, config.PALETTE.emerald, 16);
          state.addCameraShake(3.2);
          if (root.G12288.IsotopeDecaySystem) {
            root.G12288.IsotopeDecaySystem.onUnitAligned(state, config, u);
            // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  } else if (u.justAlignedTimer > 0) {
          u.justAlignedTimer = Math.max(0, u.justAlignedTimer - dt);
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

      state.opticsMetrics = optics.computeBenchMetrics(units);
      // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }, 35);

    // 36 — Vector Fresnel reflection & Jones-matrix polarization state per unit
    updateSystem.register("vectorOptics", function (dt, state, config) {
      const vo = root.G12288.VectorOptics;
      if (!vo) return;
      const units = state.polariscopes;
      for (let i = 0; i < units.length; i += 1) {
        vo.updateUnitVectorOptics(units[i], config);
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
      // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }, 36);

    // 37 — Transparent glass bridge stress detection & fault line evaluation
    updateSystem.register("bridgeStressDetection", function (dt, state, config) {
      const bs = root.G12288.BridgeStressSystem;
      if (bs) {
        bs.updateBridgeStressDetection(state, config);
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
      // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }, 37);

    // 38 — Polarized light ray propagation, Snell refraction & birefringence split
    updateSystem.register("rayOptics", function (dt, state, config) {
      if (root.G12288.RayOptics) {
        root.G12288.RayOptics.solveLightPath(state, config);
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
      // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }, 38);

    // 45 — Short-lived FX burst particles
    updateSystem.register("fxParticles", function (dt, state) {
      const fx = state.fxParticles;
      for (let i = fx.length - 1; i >= 0; i -= 1) {
        const p = fx[i];
        p.life -= dt;
        if (p.life <= 0) {
          fx.splice(i, 1);
          continue;
          // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.vx *= Math.exp(-3.5 * dt);
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
      // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }, 45);

    // 55 — Scientific game objectives evaluation
    updateSystem.register("scientificObjectives", function (dt, state) {
      if (root.G12288.LevelSystem) {
        root.G12288.LevelSystem.updateLevelGuidance(dt, state);
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }
      const objs = state.objectives;
      const units = state.polariscopes;
      let alignedCount = 0;
      let inspectedCount = 0;

      for (let i = 0; i < units.length; i += 1) {
        if (units[i].aligned) alignedCount += 1;
        if (units[i].inspected) inspectedCount += 1;
        // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

      objs[0].current = Math.min(objs[0].target, state.player.tokensCollected);
      objs[0].complete = objs[0].current >= objs[0].target;

      objs[1].current = Math.min(objs[1].target, inspectedCount);
      objs[1].complete = objs[1].current >= objs[1].target;

      objs[2].current = alignedCount;
      objs[2].complete = alignedCount >= objs[2].target;

      objs[3].current = objs[2].complete ? 1 : 0;
      objs[3].complete = objs[2].complete;

      state.allObjectivesComplete = objs[0].complete && objs[1].complete && objs[2].complete && objs[3].complete;
      // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }, 55);
    // 60 — Game state victory / failure evaluation
    updateSystem.register("gameState", function (dt, state) {
      if (root.G12288.GameStateManager) {
        root.G12288.GameStateManager.evaluateGameState(dt, state);
      }
    }, 60);
  }

  root.G12288 = root.G12288 || {};
  root.G12288.registerEntityTasks = registerEntityTasks;
})(window);
