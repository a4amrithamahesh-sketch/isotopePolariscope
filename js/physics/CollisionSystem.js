/* G12288 ISOTOPE POLARISCOPE — Phase 11 Sprite Collision, Boundaries & Equipment Physics */
(function (root) {
  "use strict";

  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function circleIntersectsAABB(cx, cy, r, box) {
    const closestX = Math.max(box.x, Math.min(cx, box.x + box.w));
    const closestY = Math.max(box.y, Math.min(cy, box.y + box.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= r * r;
  }

  function getPlayerAABB(pl, cfg) {
    const hw = cfg.width * 0.5;
    return {
      x: pl.x - hw,
      y: pl.y - cfg.height,
      w: cfg.width,
      h: cfg.height
    };
  }

  function createWorldColliders(config) {
    const floorY = config.LAB.floorY;
    return [
      // Left & right containment bulkhead walls
      { id: "wall-left", kind: "wall", x: 0, y: 0, w: 96, h: config.WORLD_HEIGHT, solid: true },
      { id: "wall-right", kind: "wall", x: config.WORLD_WIDTH - 96, y: 0, w: 96, h: config.WORLD_HEIGHT, solid: true },
      // Main floor deck
      { id: "floor-main", kind: "floor", x: 0, y: floorY, w: config.WORLD_WIDTH, h: 40, solid: true },
      // Ceiling soffit stop
      { id: "ceiling", kind: "wall", x: 0, y: 0, w: config.WORLD_WIDTH, h: 86, solid: true },
      // Left & right interactive equipment step platforms (one-way standable ledges)
      { id: "plat-left-console", kind: "platform", x: 122, y: floorY - 38, w: 102, h: 12, solid: false, oneWay: true },
      { id: "plat-right-console", kind: "platform", x: 1056, y: floorY - 38, w: 102, h: 12, solid: false, oneWay: true },
      // Lower pier maintenance steps flanking glass bridge
      { id: "plat-tx-step", kind: "platform", x: 196, y: floorY - 76, w: 68, h: 12, solid: false, oneWay: true },
      { id: "plat-rx-step", kind: "platform", x: 1016, y: floorY - 76, w: 68, h: 12, solid: false, oneWay: true }
    ];
  }

  function createEquipmentZones(config) {
    const floorY = config.LAB.floorY;
    return [
      {
        id: "hv-collimator",
        label: "HV-SRC CHARGER",
        prompt: "[I] RECHARGE SUIT",
        x: 128,
        y: floorY - 120,
        w: 94,
        h: 120,
        cooldown: 0,
        maxCooldown: 8,
        active: false,
        color: config.PALETTE.cyan
      },
      {
        id: "tx-emitter",
        label: "TX-EMIT FOCUS",
        prompt: "[I] BOOST BEAM",
        x: 204,
        y: floorY - 150,
        w: 58,
        h: 150,
        cooldown: 0,
        maxCooldown: 10,
        active: false,
        color: config.PALETTE.emerald
      },
      {
        id: "rx-analyzer",
        label: "RX-ANAL SYNC",
        prompt: "[I] SYNC ANALYZER",
        x: 1022,
        y: floorY - 150,
        w: 58,
        h: 150,
        cooldown: 0,
        maxCooldown: 6,
        active: false,
        color: config.PALETTE.amber
      },
      {
        id: "spec-receiver",
        label: "SPECTROGRAPH",
        prompt: "[I] SCAN CRITICAL",
        x: 1064,
        y: floorY - 120,
        w: 104,
        h: 120,
        cooldown: 0,
        maxCooldown: 5,
        active: false,
        color: config.PALETTE.violet
      }
    ];
  }

  function triggerPlayerDash(state, config, dir) {
    const pl = state.player;
    const cfg = config.PLAYER;
    const isoSys = root.G12288.IsotopeDecaySystem;
    const batSys = root.G12288.BatterySystem;

    if (pl.dashTimer > 0) return false;
    if (pl.dashCooldown > 0) {
      if (isoSys) isoSys.pushFeedback(state, "DASH COOLING (" + pl.dashCooldown.toFixed(1) + "s)", config.PALETTE.amber, 1.1);
      return false;
    }

    if (state.batteries && (state.batteries.core.lockedOut || state.batteries.core.charge < cfg.dashBatteryCost)) {
      if (isoSys) {
        isoSys.pushFeedback(
          state,
          "DASH RESTRICTED: NEED " + cfg.dashBatteryCost + "% BUS-B",
          config.PALETTE.danger,
          1.7
        );
      }
      return false;
    }

    if (batSys) {
      batSys.consumeCore(state, cfg.dashBatteryCost);
    } else {
      pl.energy = Math.max(0, pl.energy - cfg.dashBatteryCost);
    }

    const dashDir = dir < 0 ? -1 : dir > 0 ? 1 : pl.facing;
    pl.dashDir = dashDir;
    pl.facing = dashDir;
    pl.dashTimer = cfg.dashDuration;
    pl.dashCooldown = cfg.dashCooldown;
    pl.vx = dashDir * cfg.dashSpeed;
    pl.vy = Math.min(pl.vy, 0);

    state.spawnBurst(pl.x - dashDir * 12, pl.y - 26, config.PALETTE.cyan, 14);
    state.addCameraShake(2.8);
    if (isoSys) {
      isoSys.pushFeedback(state, "THRUSTER DASH (-" + cfg.dashBatteryCost + "% BUS-B)", config.PALETTE.cyan, 1.3);
    }
    return true;
  }

  function stepPlayerPhysics(dt, state, config, input) {
    const pl = state.player;
    const cfg = config.PLAYER;
    const keys = input.keys;
    const colliders = state.physics.colliders;

    pl.prevX = pl.x;
    pl.prevY = pl.y;

    // Dash timers & afterimage decay
    if (pl.dashCooldown > 0) {
      pl.dashCooldown = Math.max(0, pl.dashCooldown - dt);
    }
    for (let i = pl.dashAfterimages.length - 1; i >= 0; i -= 1) {
      pl.dashAfterimages[i].life -= dt;
      if (pl.dashAfterimages[i].life <= 0) {
        pl.dashAfterimages.splice(i, 1);
      }
    }

    // Timers for responsive platforming
    if (pl.grounded) {
      pl.coyoteTimer = 0.11;
    } else {
      pl.coyoteTimer = Math.max(0, pl.coyoteTimer - dt);
    }

    if (keys.up) {
      pl.jumpBufferTimer = 0.12;
    } else {
      pl.jumpBufferTimer = Math.max(0, pl.jumpBufferTimer - dt);
    }

    const isDashing = pl.dashTimer > 0;
    if (isDashing) {
      pl.dashTimer = Math.max(0, pl.dashTimer - dt);
      pl.vx = pl.dashDir * cfg.dashSpeed;
      pl.vy *= 0.25; // Low-gravity horizontal dash suspension
      pl.dashAfterimages.push({
        x: pl.x,
        y: pl.y,
        facing: pl.facing,
        life: 0.24,
        maxLife: 0.24
      });
      if (pl.dashAfterimages.length > 8) {
        pl.dashAfterimages.shift();
      }
    } else {
      // Horizontal acceleration & friction
      let moveDir = 0;
      if (keys.left) moveDir -= 1;
      if (keys.right) moveDir += 1;

      const airControl = pl.grounded ? 1.0 : 0.72;
      if (moveDir !== 0) {
        pl.vx += moveDir * cfg.accel * airControl * dt;
        pl.facing = moveDir;
        if (pl.grounded) {
          pl.walkCycle += dt * 11;
        }
      } else {
        const decel = pl.grounded ? cfg.friction : cfg.friction * 0.35;
        pl.vx *= Math.exp(-decel * dt);
        if (Math.abs(pl.vx) < 2) pl.vx = 0;
      }

      if (pl.vx > cfg.walkSpeed) pl.vx = cfg.walkSpeed;
      if (pl.vx < -cfg.walkSpeed) pl.vx = -cfg.walkSpeed;

      // Jump execution with coyote time + jump buffer
      if (pl.jumpBufferTimer > 0 && pl.coyoteTimer > 0) {
        pl.vy = cfg.hopVelocity;
        pl.grounded = false;
        pl.coyoteTimer = 0;
        pl.jumpBufferTimer = 0;
        pl.onPlatformId = null;
        state.spawnBurst(pl.x, pl.y, config.PALETTE.cyan, 6);
      }

      // Gravity
      pl.vy = Math.min(820, pl.vy + cfg.gravity * dt);
    }

    // --- X-Axis movement & solid boundary resolution ---
    pl.x += pl.vx * dt;
    let box = getPlayerAABB(pl, cfg);
    state.physics.lastContact = null;

    for (let i = 0; i < colliders.length; i += 1) {
      const col = colliders[i];
      if (!col.solid || col.kind !== "wall") continue;
      if (aabbOverlap(box, col)) {
        if (pl.vx < 0) {
          pl.x = col.x + col.w + cfg.width * 0.5;
        } else if (pl.vx > 0) {
          pl.x = col.x - cfg.width * 0.5;
        }
        pl.vx = 0;
        state.physics.lastContact = col.id;
        box = getPlayerAABB(pl, cfg);
      }
    }

    // --- Y-Axis movement & floor / one-way platform collision resolution ---
    const prevFootY = pl.y;
    pl.y += pl.vy * dt;
    pl.grounded = false;
    pl.onPlatformId = null;
    box = getPlayerAABB(pl, cfg);

    for (let i = 0; i < colliders.length; i += 1) {
      const col = colliders[i];
      if (col.kind === "wall" && col.id !== "ceiling") continue;

      if (col.oneWay) {
        // Land on top only when descending through platform surface
        const withinX = box.x + box.w > col.x + 2 && box.x < col.x + col.w - 2;
        if (pl.vy >= 0 && withinX && prevFootY <= col.y + 4 && pl.y >= col.y) {
          pl.y = col.y;
          pl.vy = 0;
          pl.grounded = true;
          pl.onPlatformId = col.id;
          state.physics.lastContact = col.id;
        }
      } else if (aabbOverlap(box, col)) {
        if (col.kind === "floor" && pl.vy >= 0) {
          pl.y = col.y;
          pl.vy = 0;
          pl.grounded = true;
          pl.onPlatformId = col.id;
          state.physics.lastContact = col.id;
        } else if (col.id === "ceiling" && pl.vy < 0) {
          pl.y = col.y + col.h + cfg.height;
          pl.vy = 0;
          state.physics.lastContact = col.id;
        }
        box = getPlayerAABB(pl, cfg);
      }
    }

    // Hard safety clamp within chamber interior
    if (pl.x < cfg.minX) { pl.x = cfg.minX; pl.vx = 0; }
    if (pl.x > cfg.maxX) { pl.x = cfg.maxX; pl.vx = 0; }
    if (pl.y > cfg.groundY) { pl.y = cfg.groundY; pl.vy = 0; pl.grounded = true; }

    // Smooth calibrator wand tracking
    const activeUnit = state.polariscopes[pl.activeUnitId];
    if (activeUnit) {
      pl.aimX += (activeUnit.x - pl.aimX) * Math.min(1, dt * 12);
      pl.aimY += (activeUnit.y - pl.aimY) * Math.min(1, dt * 12);
    }

    // --- Interactive Equipment Zone Detection ---
    const zones = state.physics.equipmentZones;
    let activeZoneId = null;
    for (let i = 0; i < zones.length; i += 1) {
      const z = zones[i];
      if (z.cooldown > 0) {
        z.cooldown = Math.max(0, z.cooldown - dt);
      }
      z.active = aabbOverlap(box, z);
      if (z.active) {
        activeZoneId = z.id;
      }
    }
    state.physics.activeEquipmentId = activeZoneId;

    if (state.physics.emitterFocusTimer > 0) {
      state.physics.emitterFocusTimer = Math.max(0, state.physics.emitterFocusTimer - dt);
    }
  }

  function interactWithActiveEquipment(state, config) {
    const id = state.physics.activeEquipmentId;
    if (!id) return false;

    const zones = state.physics.equipmentZones;
    let zone = null;
    for (let i = 0; i < zones.length; i += 1) {
      if (zones[i].id === id) { zone = zones[i]; break; }
    }
    if (!zone) return false;

    const isoSys = root.G12288.IsotopeDecaySystem;
    if (zone.cooldown > 0) {
      if (isoSys) {
        isoSys.pushFeedback(state, zone.label + " COOLING (" + Math.ceil(zone.cooldown) + "s)", config.PALETTE.amber, 1.5);
      }
      return false;
    }

    zone.cooldown = zone.maxCooldown;

    if (zone.id === "hv-collimator") {
      if (root.G12288.BatterySystem) {
        root.G12288.BatterySystem.recharge(state, 32, 35);
      } else {
        state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 35);
      }
      state.spawnBurst(zone.x + zone.w * 0.5, zone.y + 45, config.PALETTE.cyan, 16);
      if (isoSys) isoSys.pushFeedback(state, "HV-SRC: +32% OPTICS / +35% SUIT", config.PALETTE.cyan, 2.0);
    } else if (zone.id === "tx-emitter") {
      if (root.G12288.BatterySystem && !root.G12288.BatterySystem.consumeOptics(state, 10)) {
        zone.cooldown = 0;
        if (isoSys) isoSys.pushFeedback(state, "OPTICS BUS TOO LOW FOR TX BOOST", config.PALETTE.danger, 1.8);
        return false;
      }
      state.physics.emitterFocusTimer = 10;
      state.isotope.activityRatio = Math.min(1, state.isotope.activityRatio + 0.06);
      state.spawnBurst(zone.x + zone.w, config.BRIDGE.deckY + 34, config.PALETTE.emerald, 14);
      if (isoSys) isoSys.pushFeedback(state, "TX-EMIT: COLLIMATED FLUX BOOST (10s)", config.PALETTE.emerald, 2.2);
    } else if (zone.id === "rx-analyzer") {
      const u = state.polariscopes[state.player.activeUnitId];
      if (u) {
        u.analyzerAngle = u.fieldMode === "DARK" ? u.angle + Math.PI * 0.5 : u.angle;
        u.tiltDeg = u.targetTiltDeg;
        state.spawnBurst(u.x, u.y, config.PALETTE.amber, 14);
        if (isoSys) isoSys.pushFeedback(state, "RX-ANAL: SYNCED " + u.code + " ANALYZER & TILT", config.PALETTE.amber, 2.2);
      }
    } else if (zone.id === "spec-receiver") {
      const critIdx = state.stressDetection ? state.stressDetection.criticalBayIndex : 0;
      const units = state.polariscopes;
      for (let i = 0; i < units.length; i += 1) {
        units[i].selected = i === critIdx;
      }
      state.player.activeUnitId = critIdx;
      if (units[critIdx]) {
        units[critIdx].inspected = true;
        const tgtDeg = Math.round(((units[critIdx].targetAngle * 180) / Math.PI + 180) % 180);
        if (isoSys) {
          isoSys.pushFeedback(
            state,
            "SPECTROGRAPH: FOCUS " + units[critIdx].code + " (TGT " + tgtDeg + "°)",
            config.PALETTE.violet,
            2.6
          );
        }
      }
    }

    state.addCameraShake(2.2);
    return true;
  }

  root.G12288 = root.G12288 || {};
  root.G12288.CollisionSystem = {
    aabbOverlap: aabbOverlap,
    circleIntersectsAABB: circleIntersectsAABB,
    getPlayerAABB: getPlayerAABB,
    createWorldColliders: createWorldColliders,
    createEquipmentZones: createEquipmentZones,
    triggerPlayerDash: triggerPlayerDash,
    stepPlayerPhysics: stepPlayerPhysics,
    interactWithActiveEquipment: interactWithActiveEquipment
  };
})(window);
