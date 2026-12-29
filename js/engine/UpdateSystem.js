/* G12288 ISOTOPE POLARISCOPE — Priority-Ordered Update System */
(function (root) {
  "use strict";

  class UpdateSystem {
    constructor(config) {
      this.config = config;
      this._tasks = [];
      this._registerCoreTasks();
    }

    register(name, fn, priority) {
      const existing = this._tasks.findIndex(function (t) {
        return t.name === name;
      });
      const entry = {
        name: name,
        fn: fn,
        priority: typeof priority === "number" ? priority : 50,
        enabled: true
      };
      if (existing >= 0) {
        this._tasks[existing] = entry;
      } else {
        this._tasks.push(entry);
      }
      this._tasks.sort(function (a, b) {
        return a.priority - b.priority;
      });
    }

    unregister(name) {
      this._tasks = this._tasks.filter(function (t) {
        return t.name !== name;
      });
    }

    setEnabled(name, enabled) {
      for (let i = 0; i < this._tasks.length; i += 1) {
        if (this._tasks[i].name === name) {
          this._tasks[i].enabled = Boolean(enabled);
          break;
        }
      }
    }

    update(dt, state) {
      state.engine.lastStepDelta = dt;
      for (let i = 0; i < this._tasks.length; i += 1) {
        const task = this._tasks[i];
        if (task.enabled) {
          task.fn(dt, state, this.config);
        }
      }
    }

    _registerCoreTasks() {
      // 10 — Simulation clock
      this.register("clock", function (dt, state) {
        state.elapsedTime += dt;
        state.tickCount += 1;
      }, 10);

      // 20 — Cyclotron containment ring & magnetic coil animation
      this.register("cyclotronAnimation", function (dt, state, config) {
        const anim = config.ANIMATION;
        const cyc = state.cyclotron;

        cyc.prevRingAngleA = cyc.ringAngleA;
        cyc.prevRingAngleB = cyc.ringAngleB;
        cyc.ringAngleA = (cyc.ringAngleA + dt * anim.ringASpeed) % (Math.PI * 2);
        cyc.ringAngleB = (cyc.ringAngleB + dt * anim.ringBSpeed) % (Math.PI * 2);
        cyc.pulsePhase = state.elapsedTime * 2.2;
        cyc.fluxWave = Math.sin(state.elapsedTime * 3.1) * 0.5 + 0.5;
        cyc.energyLevel = 0.78 + Math.sin(state.elapsedTime * 1.15) * 0.045;

        state.animation.coilTimer += dt * anim.coilSequenceSpeed;
        cyc.activeCoil = Math.floor(state.animation.coilTimer) % 12;
      }, 20);

      // 30 — Optical wave packets, bridge refraction scan, and gantry sweep
      this.register("opticalAnimation", function (dt, state, config) {
        const b = config.BRIDGE;
        const animCfg = config.ANIMATION;
        const anim = state.animation;
        const spanW = b.endX - b.startX;

        anim.wavePhase += dt * 7.2;
        anim.prevFlareAngle = anim.flareAngle;
        anim.flareAngle = (anim.flareAngle + dt * animCfg.flareOrbitSpeed) % (Math.PI * 2);

        // Traveling polarized wave packets across the transparent glass bridge
        for (let i = 0; i < anim.beamPackets.length; i += 1) {
          const pkt = anim.beamPackets[i];
          pkt.prevX = pkt.x;
          pkt.x += pkt.speed * dt;
          if (pkt.x > b.endX) {
            pkt.x = b.startX + ((pkt.x - b.endX) % spanW);
            pkt.prevX = pkt.x;
          }
        }

        // Smooth reciprocating optical scanline across bays BG-01..BG-05
        anim.prevScanX = anim.scanX;
        anim.scanX += anim.scanDirection * animCfg.bridgeScanSpeed * dt;
        if (anim.scanX >= b.endX - 6) {
          anim.scanX = b.endX - 6;
          anim.scanDirection = -1;
        } else if (anim.scanX <= b.startX + 6) {
          anim.scanX = b.startX + 6;
          anim.scanDirection = 1;
        }

        // Overhead gantry calibration sensor sweep
        anim.prevGantryLaserX = anim.gantryLaserX;
        anim.gantryLaserX =
          config.LAB.ringCenterX + Math.sin(state.elapsedTime * animCfg.gantrySweepSpeed) * 340;
      }, 30);

      // 40 — Ionized ambient containment particles (buoyancy + cyclotron swirl)
      this.register("ambientParticles", function (dt, state, config) {
        const list = state.ambientParticles;
        const w = config.WORLD_WIDTH;
        const cx = config.LAB.ringCenterX;
        const cy = config.LAB.ringCenterY;
        const floorY = config.LAB.floorY;

        for (let i = 0; i < list.length; i += 1) {
          const pt = list[i];
          pt.prevX = pt.x;
          pt.prevY = pt.y;

          if (pt.swirl) {
            const dx = pt.x - cx;
            const dy = pt.y - cy;
            const dist = Math.hypot(dx, dy) || 1;
            const tangentX = -dy / dist;
            const tangentY = dx / dist;
            const swirlSpeed = dist < 190 ? 18 : 11;
            pt.x += (tangentX * swirlSpeed + pt.vx * 0.35) * dt;
            pt.y += (tangentY * swirlSpeed + pt.vy * 0.25) * dt;
          } else {
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
          }

          if (pt.y < 104) {
            pt.y = floorY - 12;
            pt.prevY = pt.y;
          } else if (pt.y > floorY - 6) {
            pt.y = 112;
            pt.prevY = pt.y;
          }

          if (pt.x < 68) {
            pt.x = w - 68;
            pt.prevX = pt.x;
          } else if (pt.x > w - 68) {
            pt.x = 68;
            pt.prevX = pt.x;
          }
        }
      }, 40);

      // 50 — Camera micro-shake decay hook
      this.register("camera", function (dt, state) {
        const cam = state.camera;
        if (cam.shakeIntensity > 0.01) {
          const angle = Math.sin(state.elapsedTime * 97.3) * Math.PI;
          const mag = cam.shakeIntensity;
          cam.offsetX = Math.cos(angle) * mag;
          cam.offsetY = Math.sin(angle * 1.37) * mag;
          cam.shakeIntensity *= Math.exp(-cam.shakeDecay * dt);
        } else {
          cam.shakeIntensity = 0;
          cam.offsetX = 0;
          cam.offsetY = 0;
        }
      }, 50);
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.UpdateSystem = UpdateSystem;
})(window);
