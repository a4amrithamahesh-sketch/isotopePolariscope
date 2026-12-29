/* G12288 ISOTOPE POLARISCOPE — Central Simulation State Container */
(function (root) {
  "use strict";

  class StateStore {
    constructor(config) {
      this.config = config;
      this.currentLevelId = 1;
      this.reset(1);
    }

    reset(levelId) {
      const targetLevel = typeof levelId === "number" ? levelId : (this.currentLevelId || 1);
      this.currentLevelId = targetLevel;

      const lvlSys = root.G12288.LevelSystem;
      const lvlCfg = lvlSys ? lvlSys.applyLevelToRuntimeConfig(this.config, targetLevel) : null;
      const entities = root.G12288.Entities;

      this.mode = "START";
      this.gameState = "START";
      this.failureReason = "";
      this.phase = this.config.CURRENT_PHASE;
      this.elapsedTime = 0;
      this.tickCount = 0;
      this.fps = 0;
      this.isPaused = true;
      this.timeScale = 1;

      this.engine = {
        frameTimeMs: 0,
        updateTimeMs: 0,
        renderTimeMs: 0,
        alpha: 0,
        subSteps: 0,
        lastStepDelta: 0
      };

      this.camera = {
        offsetX: 0,
        offsetY: 0,
        shakeIntensity: 0,
        shakeDecay: 6.5,
        zoom: 1
      };

      this.viewport = {
        width: this.config.WORLD_WIDTH,
        height: this.config.WORLD_HEIGHT,
        cssWidth: this.config.WORLD_WIDTH,
        cssHeight: this.config.WORLD_HEIGHT,
        dpr: 1,
        scale: 1
      };

      this.pointer = {
        x: this.config.WORLD_WIDTH * 0.5,
        y: this.config.WORLD_HEIGHT * 0.5,
        inside: false,
        down: false
      };

      this.cyclotron = {
        ringAngleA: 0,
        ringAngleB: 0,
        prevRingAngleA: 0,
        prevRingAngleB: 0,
        pulsePhase: 0,
        energyLevel: 0.78,
        fluxWave: 0,
        activeCoil: 0
      };

      this.bridge = this._createBridgeSegments();
      this.ambientParticles = this._createAmbientParticles();
      this.animation = this._createAnimationState();

      // Phase 4 entities
      this.player = entities.createPlayer(this.config);
      this.polariscopes = entities.createPolariscopeUnits(this.config, this.bridge.segments);
      this.tokens = entities.createEnergyTokens(this.config);
      this.objectives = entities.createObjectives(this.tokens.length, this.polariscopes.length);
      this.fxParticles = [];
      this.allObjectivesComplete = false;

      // Subsystem readiness flags
      this.subsystems = {
        cyclotronScene: true,
        glassBridge: true,
        updateSystem: true,
        renderSystem: true,
        animationSystem: true,
        playerCharacter: true,
        energyTokens: true,
        polariscopeUnits: true,
        scientificObjectives: true,
        viticAssembly: true,
        crossFilters: true,
        stressField: true,
        lightRays: true,
        vectorOptics: true,
        dynamicStressPatterns: true,
        bridgeStressDetection: true,
        isotopeDecay: true,
        collisionPhysics: true,
        dualBatteries: true,
        audioEngine: false
      };

      this.opticsMetrics = {
        avgTransmission: 0,
        avgClarity: 0,
        alignedCount: 0,
        crossedCount: 0
      };

      this.lightPath = {
        visMode: "FULL", // "FULL" | "MINIMAL" | "OFF"
        horizontalRays: [],
        probeRays: [],
        receiverFlux: 0.5,
        birefringenceSplitAvg: 0
      };

      this.stressDetection = {
        bays: [],
        coveragePct: 0,
        detectedFaults: 0,
        totalFaults: 5,
        criticalBayIndex: 0
      };

      this.isotope = {
        activityRatio: 1.0,
        prevActivityRatio: 1.0,
        activityMBq: this.config.ISOTOPE.initialActivityMBq,
        halfLifeTime: 0,
        halfLivesElapsed: 0,
        effectiveLambda: Math.LN2 / this.config.ISOTOPE.halfLifeSec,
        decayDampingPct: 0,
        lastMilestone: 0,
        status: "OPTIMAL",
        history: [{ t: 0, r: 1.0 }],
        historyTimer: 0,
        pulseWaveRadius: 0,
        pulseWaveAlpha: 0
      };

      const bs = root.G12288.BatterySystem;
      this.batteries = bs ? bs.createBatteryState(this.config) : null;
      if (this.batteries) {
        this.player.energy = this.batteries.core.charge;
      }

      this.level = lvlCfg ? {
        id: lvlCfg.id,
        code: lvlCfg.code,
        name: lvlCfg.name,
        calmMode: lvlCfg.calmMode,
        decayEnabled: lvlCfg.decayEnabled,
        batteryDrainScale: lvlCfg.batteryDrainScale || 1,
        instructions: lvlCfg.instructions,
        initialAngleRad: this.polariscopes[0] ? this.polariscopes[0].angle : 0,
        steps: { moved: false, rotated: false, aligned: false },
        completed: false
      } : null;

      this.notifications = [];

      const cs = root.G12288.CollisionSystem;
      this.physics = {
        colliders: cs ? cs.createWorldColliders(this.config) : [],
        equipmentZones: cs ? cs.createEquipmentZones(this.config) : [],
        activeEquipmentId: null,
        lastContact: null,
        showColliders: false,
        emitterFocusTimer: 0
      };
    }

    _createBridgeSegments() {
      const b = this.config.BRIDGE;
      const totalWidth = b.endX - b.startX;
      const segW = totalWidth / b.bayCount;
      const segments = [];

      for (let i = 0; i < b.bayCount; i += 1) {
        const x = b.startX + i * segW;
        segments.push({
          id: i,
          code: "BG-0" + (i + 1),
          x: x,
          y: b.deckY,
          width: segW,
          height: b.deckHeight,
          centerX: x + segW * 0.5,
          centerY: b.deckY + b.deckHeight * 0.5,
          nominalLoad: 0.2 + ((i * 37) % 50) / 100
        });
      }

      return {
        startX: b.startX,
        endX: b.endX,
        deckY: b.deckY,
        deckHeight: b.deckHeight,
        segments: segments
      };
    }

    _createAmbientParticles() {
      const count = this.config.LAB.ambientParticleCount;
      const cx = this.config.LAB.ringCenterX;
      const cy = this.config.LAB.ringCenterY;
      const particles = [];

      let seed = 12288;
      const rand = function () {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      for (let i = 0; i < count; i += 1) {
        const insideField = i < Math.floor(count * 0.55);
        if (insideField) {
          const angle = rand() * Math.PI * 2;
          const dist = 55 + rand() * 195;
          const x = cx + Math.cos(angle) * dist;
          const y = cy + Math.sin(angle) * dist;
          particles.push({
            x: x,
            y: y,
            prevX: x,
            prevY: y,
            vx: (rand() - 0.5) * 14,
            vy: -4 - rand() * 12,
            radius: 1 + rand() * 1.9,
            alpha: 0.16 + rand() * 0.42,
            hue: rand() > 0.3 ? "cyan" : "amber",
            life: rand() * Math.PI * 2,
            swirl: true
          });
        } else {
          const x = 80 + rand() * (this.config.WORLD_WIDTH - 160);
          const y = 120 + rand() * (this.config.LAB.floorY - 140);
          particles.push({
            x: x,
            y: y,
            prevX: x,
            prevY: y,
            vx: (rand() - 0.5) * 9,
            vy: -3 - rand() * 8,
            radius: 0.9 + rand() * 1.4,
            alpha: 0.1 + rand() * 0.28,
            hue: rand() > 0.5 ? "cyan" : "emerald",
            life: rand() * Math.PI * 2,
            swirl: false
          });
        }
      }
      return particles;
    }

    _createAnimationState() {
      const b = this.config.BRIDGE;
      const spanW = b.endX - b.startX;
      const count = this.config.ANIMATION.beamPacketCount;
      const packets = [];

      for (let i = 0; i < count; i += 1) {
        const progress = i / count;
        const x = b.startX + progress * spanW;
        packets.push({
          id: i,
          x: x,
          prevX: x,
          speed: this.config.ANIMATION.beamPacketSpeed * (0.9 + (i % 3) * 0.08),
          phaseOffset: i * ((Math.PI * 2) / count),
          intensity: 0.65 + (i % 2) * 0.25,
          polarized: i % 2 === 0
        });
      }

      return {
        scanX: b.startX,
        prevScanX: b.startX,
        scanDirection: 1,
        gantryLaserX: this.config.LAB.ringCenterX,
        prevGantryLaserX: this.config.LAB.ringCenterX,
        flareAngle: 0,
        prevFlareAngle: 0,
        wavePhase: 0,
        coilTimer: 0,
        beamPackets: packets
      };
    }

    spawnBurst(x, y, color, count) {
      const n = count || 12;
      for (let i = 0; i < n; i += 1) {
        const angle = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const speed = 45 + Math.random() * 115;
        this.fxParticles.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: 1.8 + Math.random() * 2.2,
          color: color
        });
      }
    }

    addCameraShake(amount) {
      this.camera.shakeIntensity = Math.min(18, this.camera.shakeIntensity + amount);
    }

    setViewport(metrics) {
      this.viewport.cssWidth = metrics.cssWidth;
      this.viewport.cssHeight = metrics.cssHeight;
      this.viewport.dpr = metrics.dpr;
      this.viewport.scale = metrics.scale;
    }

    setPointer(x, y, inside) {
      this.pointer.x = x;
      this.pointer.y = y;
      this.pointer.inside = inside;
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.StateStore = StateStore;
})(window);
