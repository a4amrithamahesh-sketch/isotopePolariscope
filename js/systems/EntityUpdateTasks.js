/* G12288 ISOTOPE POLARISCOPE — Phase 5 Entity & Optical Update Tasks */
(function (root) {
  "use strict";

  function registerEntityTasks(updateSystem, input) {
    // 15 — Isotope half-life exponential decay, damping & thermal drift
    updateSystem.register("isotopeDecay", function (dt, state, config) {
      if (root.G12288.IsotopeDecaySystem) {
        root.G12288.IsotopeDecaySystem.updateIsotopeDecay(dt, state, config);
      }
    }, 15);

    // 25 — Player operator locomotion & calibrator targeting
    updateSystem.register("playerMovement", function (dt, state, config) {
      const pl = state.player;
      const cfg = config.PLAYER;
      const keys = input.keys;

      pl.prevX = pl.x;
      pl.prevY = pl.y;

      let moveDir = 0;
      if (keys.left) moveDir -= 1;
      if (keys.right) moveDir += 1;

      if (moveDir !== 0) {
        pl.vx += moveDir * cfg.accel * dt;
        pl.facing = moveDir;
        pl.walkCycle += dt * 11;
      } else {
        pl.vx *= Math.exp(-cfg.friction * dt);
        if (Math.abs(pl.vx) < 2) pl.vx = 0;
      }

      if (pl.vx > cfg.walkSpeed) pl.vx = cfg.walkSpeed;
      if (pl.vx < -cfg.walkSpeed) pl.vx = -cfg.walkSpeed;

      // Micro-hop boost to collect elevated isotope tokens
      if (keys.up && pl.grounded) {
        pl.vy = cfg.hopVelocity;
        pl.grounded = false;
      }

      pl.vy += cfg.gravity * dt;
      pl.x += pl.vx * dt;
      pl.y += pl.vy * dt;

      if (pl.x < cfg.minX) {
        pl.x = cfg.minX;
        pl.vx = 0;
      } else if (pl.x > cfg.maxX) {
        pl.x = cfg.maxX;
        pl.vx = 0;
      }

      if (pl.y >= cfg.groundY) {
        pl.y = cfg.groundY;
        pl.vy = 0;
        pl.grounded = true;
      }

      // Smoothly auto-aim optical calibrator toward selected unit (or nearest while walking)
      const activeUnit = state.polariscopes[pl.activeUnitId];
      if (activeUnit) {
        pl.aimX += (activeUnit.x - pl.aimX) * Math.min(1, dt * 12);
        pl.aimY += (activeUnit.y - pl.aimY) * Math.min(1, dt * 12);
      }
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
        } else {
          tk.magnetized = false;
          tk.x += (tk.baseX - tk.x) * Math.min(1, dt * 3);
          tk.y += (targetBobY - tk.y) * Math.min(1, dt * 5);
        }

        if (dist < cfg.pickupRadius) {
          tk.collected = true;
          pl.tokensCollected += 1;
          pl.energy = Math.min(pl.maxEnergy, pl.energy + tk.energyValue);
          const color =
            tk.hue === "amber" ? config.PALETTE.amber :
            tk.hue === "emerald" ? config.PALETTE.emerald :
            config.PALETTE.cyan;
          state.spawnBurst(tk.x, tk.y, color, 12);
          if (root.G12288.IsotopeDecaySystem) {
            root.G12288.IsotopeDecaySystem.onTokenCollected(state, config, tk);
          }
        }
      }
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
        }
      }

      if (Math.abs(pl.vx) > 25 && closestDist < 95 && !input.drag.active) {
        for (let i = 0; i < units.length; i += 1) {
          const isSel = units[i].id === closestId;
          units[i].selected = isSel;
          if (isSel) {
            units[i].inspected = true;
            pl.activeUnitId = closestId;
          }
        }
      }

      // Smooth continuous keyboard acceleration + velocity damping on selected unit
      const activeUnit = units[pl.activeUnitId];
      const fineScale = keys.fine ? pc.fineMultiplier : 1;
      const damp = Math.exp(-pc.rotationDamping * dt);

      if (activeUnit) {
        let polRot = 0;
        if (keys.rotateCCW) polRot -= 1;
        if (keys.rotateCW) polRot += 1;
        if (polRot !== 0) {
          activeUnit.angularVel += (polRot * pc.rotateSpeed * fineScale - activeUnit.angularVel) * Math.min(1, dt * 16);
          activeUnit.inspected = true;
        }

        let anaRot = 0;
        if (keys.analyzerCCW) anaRot -= 1;
        if (keys.analyzerCW) anaRot += 1;
        if (anaRot !== 0) {
          activeUnit.analyzerVel += (anaRot * pc.analyzerRotateSpeed * fineScale - activeUnit.analyzerVel) * Math.min(1, dt * 16);
          activeUnit.inspected = true;
        }

        let tiltInput = 0;
        if (keys.tiltUp) tiltInput += 1;
        if (keys.tiltDown) tiltInput -= 1;
        if (tiltInput !== 0) {
          activeUnit.tiltVel += (tiltInput * pc.tiltSpeedDeg * fineScale - activeUnit.tiltVel) * Math.min(1, dt * 15);
          activeUnit.inspected = true;
        }
      }

      // Integrate continuous velocities & evaluate optical state per unit
      for (let i = 0; i < units.length; i += 1) {
        const u = units[i];

        if (Math.abs(u.angularVel) > 0.0005) {
          u.angle += u.angularVel * dt;
          u.angularVel *= damp;
        } else {
          u.angularVel = 0;
        }

        if (Math.abs(u.analyzerVel) > 0.0005) {
          u.analyzerAngle += u.analyzerVel * dt;
          u.analyzerVel *= damp;
        } else {
          u.analyzerVel = 0;
        }

        if (Math.abs(u.tiltVel) > 0.02) {
          u.tiltDeg = Math.max(-pc.maxTiltDeg, Math.min(pc.maxTiltDeg, u.tiltDeg + u.tiltVel * dt));
          u.tiltVel *= damp;
        } else {
          u.tiltVel = 0;
        }

        const wasAligned = u.aligned;
        optics.evaluateUnitOptics(u, config);

        if (u.aligned && !wasAligned) {
          u.justAlignedTimer = 0.7;
          state.spawnBurst(u.x, u.y, config.PALETTE.emerald, 16);
          state.addCameraShake(3.2);
          if (root.G12288.IsotopeDecaySystem) {
            root.G12288.IsotopeDecaySystem.onUnitAligned(state, config, u);
          }
        } else if (u.justAlignedTimer > 0) {
          u.justAlignedTimer = Math.max(0, u.justAlignedTimer - dt);
        }
      }

      state.opticsMetrics = optics.computeBenchMetrics(units);
    }, 35);

    // 36 — Vector Fresnel reflection & Jones-matrix polarization state per unit
    updateSystem.register("vectorOptics", function (dt, state, config) {
      const vo = root.G12288.VectorOptics;
      if (!vo) return;
      const units = state.polariscopes;
      for (let i = 0; i < units.length; i += 1) {
        vo.updateUnitVectorOptics(units[i], config);
      }
    }, 36);

    // 37 — Transparent glass bridge stress detection & fault line evaluation
    updateSystem.register("bridgeStressDetection", function (dt, state, config) {
      const bs = root.G12288.BridgeStressSystem;
      if (bs) {
        bs.updateBridgeStressDetection(state, config);
      }
    }, 37);

    // 38 — Polarized light ray propagation, Snell refraction & birefringence split
    updateSystem.register("rayOptics", function (dt, state, config) {
      if (root.G12288.RayOptics) {
        root.G12288.RayOptics.solveLightPath(state, config);
      }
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
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.vx *= Math.exp(-3.5 * dt);
      }
    }, 45);

    // 55 — Scientific game objectives evaluation
    updateSystem.register("scientificObjectives", function (dt, state) {
      const objs = state.objectives;
      const units = state.polariscopes;
      let alignedCount = 0;
      let inspectedCount = 0;

      for (let i = 0; i < units.length; i += 1) {
        if (units[i].aligned) alignedCount += 1;
        if (units[i].inspected) inspectedCount += 1;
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
    }, 55);
  }

  root.G12288 = root.G12288 || {};
  root.G12288.registerEntityTasks = registerEntityTasks;
})(window);
