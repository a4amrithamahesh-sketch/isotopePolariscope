/* G12288 ISOTOPE POLARISCOPE — Continuous Filter Rotation, Tilt & Selection Controller (Phase 6) */
(function (root) {
  "use strict";

  class InputController {
    constructor(canvas, canvasManager, state, callbacks) {
      this.canvas = canvas;
      this.canvasManager = canvasManager;
      this.state = state;
      this.callbacks = callbacks || {};

      this.keys = {
        left: false,
        right: false,
        up: false,
        rotateCCW: false,
        rotateCW: false,
        analyzerCCW: false,
        analyzerCW: false,
        tiltUp: false,
        tiltDown: false,
        fine: false
      };

      this.drag = {
        active: false,
        target: "polarizer", // "polarizer" | "analyzer" | "tilt"
        unitId: -1,
        lastAngle: 0,
        lastY: 0
      };

      this._lastTap = { left: 0, right: 0 };

      this._onKeyDown = this._onKeyDown.bind(this);
      this._onKeyUp = this._onKeyUp.bind(this);
      this._onPointerMove = this._onPointerMove.bind(this);
      this._onPointerDown = this._onPointerDown.bind(this);
      this._onPointerUp = this._onPointerUp.bind(this);
      this._onPointerLeave = this._onPointerLeave.bind(this);
      this._onWheel = this._onWheel.bind(this);
      this._onContextMenu = this._onContextMenu.bind(this);

      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);
      canvas.addEventListener("pointermove", this._onPointerMove);
      canvas.addEventListener("pointerdown", this._onPointerDown);
      window.addEventListener("pointerup", this._onPointerUp);
      canvas.addEventListener("pointerleave", this._onPointerLeave);
      canvas.addEventListener("wheel", this._onWheel, { passive: false });
      canvas.addEventListener("contextmenu", this._onContextMenu);
    }

    selectUnit(unitId) {
      const units = this.state.polariscopes;
      const clamped = ((unitId % units.length) + units.length) % units.length;
      for (let i = 0; i < units.length; i += 1) {
        const isTarget = units[i].id === clamped;
        units[i].selected = isTarget;
        if (isTarget) {
          units[i].inspected = true;
          this.state.player.activeUnitId = clamped;
        }
      }
    }

    cycleUnit(dir) {
      this.selectUnit(this.state.player.activeUnitId + dir);
    }

    _findSelectorPillAt(x, y) {
      // Matches the bottom selector bar rendered by ViticAssemblyRenderer
      const count = this.state.polariscopes.length;
      const pillW = 118;
      const pillH = 38;
      const gap = 14;
      const totalW = count * pillW + (count - 1) * gap;
      const startX = (this.state.config.WORLD_WIDTH - totalW) * 0.5;
      const startY = 618;

      if (y < startY || y > startY + pillH) {
        return -1;
      }
      for (let i = 0; i < count; i += 1) {
        const px = startX + i * (pillW + gap);
        if (x >= px && x <= px + pillW) {
          return i;
        }
      }
      return -1;
    }

    _findUnitAt(x, y) {
      const units = this.state.polariscopes;
      for (let i = 0; i < units.length; i += 1) {
        const u = units[i];
        const dist = Math.hypot(x - u.x, y - u.y);
        if (dist <= u.radius + 18) {
          return u;
        }
      }
      return null;
    }

    _toggleFieldMode() {
      const u = this.state.polariscopes[this.state.player.activeUnitId];
      if (!u) return;
      if (u.fieldMode === "DARK") {
        u.fieldMode = "BRIGHT";
        u.analyzerAngle = u.angle;
      } else {
        u.fieldMode = "DARK";
        u.analyzerAngle = u.angle + Math.PI * 0.5;
      }
      u.inspected = true;
    }

    _toggleQuarterWave() {
      const u = this.state.polariscopes[this.state.player.activeUnitId];
      if (!u) return;
      u.quarterWaveActive = !u.quarterWaveActive;
      u.inspected = true;
    }

    _levelTilt() {
      const u = this.state.polariscopes[this.state.player.activeUnitId];
      if (!u) return;
      u.tiltDeg = 0;
      u.tiltVel = 0;
      u.inspected = true;
    }

    _cycleRayMode() {
      const order = ["FULL", "MINIMAL", "OFF"];
      const idx = order.indexOf(this.state.lightPath.visMode);
      this.state.lightPath.visMode = order[(idx + 1) % order.length];
    }

    _onContextMenu(event) {
      event.preventDefault();
    }

    _onKeyDown(event) {
      const k = event.key;
      if (k === "Shift") {
        this.keys.fine = true;
      }

      if (k >= "1" && k <= "5") {
        this.selectUnit(parseInt(k, 10) - 1);
        return;
      }
      if (k === "Tab") {
        event.preventDefault();
        this.cycleUnit(event.shiftKey ? -1 : 1);
        return;
      }

      if (k === "ArrowLeft" || k === "a" || k === "A") {
        if (!event.repeat) {
          const now = performance.now();
          if (now - this._lastTap.left <= this.state.config.PLAYER.doubleTapWindowMs) {
            if (this.callbacks.onDash) this.callbacks.onDash(-1);
          }
          this._lastTap.left = now;
        }
        this.keys.left = true;
      } else if (k === "ArrowRight" || k === "d" || k === "D") {
        if (!event.repeat) {
          const now = performance.now();
          if (now - this._lastTap.right <= this.state.config.PLAYER.doubleTapWindowMs) {
            if (this.callbacks.onDash) this.callbacks.onDash(1);
          }
          this._lastTap.right = now;
        }
        this.keys.right = true;
      } else if (k === "k" || k === "K" || event.code === "ShiftRight") {
        if (!event.repeat && this.callbacks.onDash) {
          this.callbacks.onDash(this.state.player.facing);
        }
      } else if (k === "ArrowUp" || k === "w" || k === "W") {
        this.keys.up = true;
        event.preventDefault();
      } else if (k === "q" || k === "Q") {
        this.keys.rotateCCW = true;
      } else if (k === "e" || k === "E") {
        this.keys.rotateCW = true;
      } else if (k === "z" || k === "Z") {
        this.keys.analyzerCCW = true;
      } else if (k === "c" || k === "C") {
        this.keys.analyzerCW = true;
      } else if (k === "t" || k === "T") {
        this.keys.tiltUp = true;
      } else if (k === "g" || k === "G") {
        this.keys.tiltDown = true;
      } else if (k === "0") {
        this._levelTilt();
      } else if (k === "x" || k === "X") {
        this._toggleFieldMode();
      } else if (k === "v" || k === "V") {
        this._toggleQuarterWave();
      } else if (k === "l" || k === "L") {
        this._cycleRayMode();
      } else if (k === "f" || k === "F") {
        if (this.callbacks.onPulseCore) this.callbacks.onPulseCore();
      } else if (k === "h" || k === "H") {
        if (this.callbacks.onShuntPower) this.callbacks.onShuntPower();
      } else if (k === "i" || k === "I") {
        if (this.callbacks.onInteract) this.callbacks.onInteract();
      } else if (k === "Enter") {
        if (this.callbacks.onConfirm) this.callbacks.onConfirm();
        else if (this.callbacks.onInteract) this.callbacks.onInteract();
      } else if (k === "b" || k === "B") {
        this.state.physics.showColliders = !this.state.physics.showColliders;
      } else if (k === "n" || k === "N") {
        if (this.callbacks.onNextLevel) this.callbacks.onNextLevel();
      } else if (k === "m" || k === "M") {
        if (this.callbacks.onToggleAudio) this.callbacks.onToggleAudio();
      } else if (event.code === "Space" || k === "p" || k === "P") {
        event.preventDefault();
        if (this.callbacks.onTogglePause) this.callbacks.onTogglePause();
      } else if (k === "." && this.state.isPaused) {
        event.preventDefault();
        if (this.callbacks.onStepFrame) this.callbacks.onStepFrame();
      } else if (k === "r" || k === "R") {
        if (this.callbacks.onReset) this.callbacks.onReset();
      }
    }

    _onKeyUp(event) {
      const k = event.key;
      if (k === "Shift") {
        this.keys.fine = false;
      } else if (k === "ArrowLeft" || k === "a" || k === "A") {
        this.keys.left = false;
      } else if (k === "ArrowRight" || k === "d" || k === "D") {
        this.keys.right = false;
      } else if (k === "ArrowUp" || k === "w" || k === "W") {
        this.keys.up = false;
      } else if (k === "q" || k === "Q") {
        this.keys.rotateCCW = false;
      } else if (k === "e" || k === "E") {
        this.keys.rotateCW = false;
      } else if (k === "z" || k === "Z") {
        this.keys.analyzerCCW = false;
      } else if (k === "c" || k === "C") {
        this.keys.analyzerCW = false;
      } else if (k === "t" || k === "T") {
        this.keys.tiltUp = false;
      } else if (k === "g" || k === "G") {
        this.keys.tiltDown = false;
      }
    }

    _onPointerMove(event) {
      const world = this.canvasManager.clientToWorld(event.clientX, event.clientY);
      this.state.setPointer(world.x, world.y, true);

      if (this.drag.active && this.drag.unitId >= 0) {
        const unit = this.state.polariscopes[this.drag.unitId];
        if (unit) {
          const fine = event.shiftKey && this.drag.target === "tilt"
            ? this.state.config.POLARISCOPES.fineMultiplier
            : 1;

          if (this.drag.target === "tilt") {
            const dy = this.drag.lastY - world.y;
            const maxTilt = this.state.config.POLARISCOPES.maxTiltDeg;
            unit.tiltDeg = Math.max(-maxTilt, Math.min(maxTilt, unit.tiltDeg + dy * 0.45 * fine));
            this.drag.lastY = world.y;
          } else {
            const ang = Math.atan2(world.y - unit.y, world.x - unit.x);
            let delta = ang - this.drag.lastAngle;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;

            if (this.drag.target === "analyzer") {
              unit.analyzerAngle += delta;
            } else {
              unit.angle += delta;
            }
            this.drag.lastAngle = ang;
          }
          unit.inspected = true;
        }
      }
    }

    _onPointerDown(event) {
      const world = this.canvasManager.clientToWorld(event.clientX, event.clientY);
      this.state.setPointer(world.x, world.y, true);
      this.state.pointer.down = true;

      // Check bottom individual filter selector bar first
      const pillId = this._findSelectorPillAt(world.x, world.y);
      if (pillId >= 0) {
        this.selectUnit(pillId);
        return;
      }

      const hit = this._findUnitAt(world.x, world.y);
      if (hit) {
        this.selectUnit(hit.id);
        this.drag.active = true;
        this.drag.unitId = hit.id;

        if (event.altKey || event.button === 1) {
          this.drag.target = "tilt";
          this.drag.lastY = world.y;
          event.preventDefault();
        } else if (event.button === 2 || event.shiftKey) {
          this.drag.target = "analyzer";
          this.drag.lastAngle = Math.atan2(world.y - hit.y, world.x - hit.x);
        } else {
          this.drag.target = "polarizer";
          this.drag.lastAngle = Math.atan2(world.y - hit.y, world.x - hit.x);
        }
      }
    }

    _onPointerUp() {
      this.state.pointer.down = false;
      this.drag.active = false;
      this.drag.unitId = -1;
    }

    _onPointerLeave() {
      this.state.setPointer(this.state.pointer.x, this.state.pointer.y, false);
    }

    _onWheel(event) {
      const unit = this.state.polariscopes[this.state.player.activeUnitId];
      if (!unit) {
        return;
      }
      event.preventDefault();
      const dir = Math.sign(event.deltaY);
      const pc = this.state.config.POLARISCOPES;

      if (event.altKey) {
        unit.tiltVel += -dir * 38;
      } else if (event.shiftKey) {
        unit.analyzerVel += dir * 0.9;
      } else {
        unit.angularVel += dir * 0.95;
      }
      unit.inspected = true;
    }

    destroy() {
      window.removeEventListener("keydown", this._onKeyDown);
      window.removeEventListener("keyup", this._onKeyUp);
      this.canvas.removeEventListener("pointermove", this._onPointerMove);
      this.canvas.removeEventListener("pointerdown", this._onPointerDown);
      window.removeEventListener("pointerup", this._onPointerUp);
      this.canvas.removeEventListener("pointerleave", this._onPointerLeave);
      this.canvas.removeEventListener("wheel", this._onWheel);
      this.canvas.removeEventListener("contextmenu", this._onContextMenu);
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.InputController = InputController;
})(window);
