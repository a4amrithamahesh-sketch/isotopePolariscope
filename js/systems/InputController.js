/* G12288 ISOTOPE POLARISCOPE — Keyboard & Pointer Input Controller (Phase 5) */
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
        analyzerCW: false
      };

      this.drag = {
        active: false,
        target: "polarizer", // "polarizer" or "analyzer"
        unitId: -1,
        lastAngle: 0
      };

      this._onKeyDown = this._onKeyDown.bind(this);
      this._onKeyUp = this._onKeyUp.bind(this);
      this._onPointerMove = this._onPointerMove.bind(this);
      this._onPointerDown = this._onPointerDown.bind(this);
      this._onPointerUp = this._onPointerUp.bind(this);
      this._onPointerLeave = this._onPointerLeave.bind(this);
      this._onWheel = this._onWheel.bind(this);

      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);
      canvas.addEventListener("pointermove", this._onPointerMove);
      canvas.addEventListener("pointerdown", this._onPointerDown);
      window.addEventListener("pointerup", this._onPointerUp);
      canvas.addEventListener("pointerleave", this._onPointerLeave);
      canvas.addEventListener("wheel", this._onWheel, { passive: false });
    }

    _selectUnit(unitId) {
      const units = this.state.polariscopes;
      for (let i = 0; i < units.length; i += 1) {
        const isTarget = units[i].id === unitId;
        units[i].selected = isTarget;
        if (isTarget) {
          units[i].inspected = true;
          this.state.player.activeUnitId = unitId;
        }
      }
    }

    _findUnitAt(x, y) {
      const units = this.state.polariscopes;
      for (let i = 0; i < units.length; i += 1) {
        const u = units[i];
        const dist = Math.hypot(x - u.x, y - u.y);
        if (dist <= u.radius + 16) {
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

    _onKeyDown(event) {
      const k = event.key;
      if (k === "ArrowLeft" || k === "a" || k === "A") {
        this.keys.left = true;
      } else if (k === "ArrowRight" || k === "d" || k === "D") {
        this.keys.right = true;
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
      } else if (k === "x" || k === "X") {
        this._toggleFieldMode();
      } else if (k === "v" || k === "V") {
        this._toggleQuarterWave();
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
      if (k === "ArrowLeft" || k === "a" || k === "A") {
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
      }
    }

    _onPointerMove(event) {
      const world = this.canvasManager.clientToWorld(event.clientX, event.clientY);
      this.state.setPointer(world.x, world.y, true);

      if (this.drag.active && this.drag.unitId >= 0) {
        const unit = this.state.polariscopes[this.drag.unitId];
        if (unit) {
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
      }
    }

    _onPointerDown(event) {
      const world = this.canvasManager.clientToWorld(event.clientX, event.clientY);
      this.state.setPointer(world.x, world.y, true);
      this.state.pointer.down = true;

      const hit = this._findUnitAt(world.x, world.y);
      if (hit) {
        this._selectUnit(hit.id);
        this.drag.active = true;
        this.drag.unitId = hit.id;
        this.drag.target = event.shiftKey ? "analyzer" : "polarizer";
        this.drag.lastAngle = Math.atan2(world.y - hit.y, world.x - hit.x);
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
      if (event.shiftKey) {
        unit.analyzerAngle += dir * 0.085;
      } else {
        unit.angle += dir * 0.095;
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
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.InputController = InputController;
})(window);
