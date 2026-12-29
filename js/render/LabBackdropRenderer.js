/* G12288 ISOTOPE POLARISCOPE — Base Lab Grid & Calibration Overlay Renderer */
(function (root) {
  "use strict";

  class LabBackdropRenderer {
    constructor(config) {
      this.config = config;
    }

    renderBase(ctx, state) {
      const w = this.config.WORLD_WIDTH;
      const h = this.config.WORLD_HEIGHT;
      const cx = this.config.LAB.ringCenterX;
      const cy = this.config.LAB.ringCenterY;
      const p = this.config.PALETTE;

      this._drawBackground(ctx, w, h, cx, cy, p);
      this._drawCalibrationGrid(ctx, w, h, p);
    }

    renderOverlay(ctx, state) {
      const w = this.config.WORLD_WIDTH;
      const h = this.config.WORLD_HEIGHT;
      const p = this.config.PALETTE;

      this._drawFiducialMarkers(ctx, w, h, state, p);
      this._drawPointerReadout(ctx, state, p);
    }

    _drawBackground(ctx, w, h, cx, cy, p) {
      const grad = ctx.createRadialGradient(cx, cy, 45, cx, cy, Math.max(w, h) * 0.68);
      grad.addColorStop(0, p.labBgInner);
      grad.addColorStop(0.52, "#071320");
      grad.addColorStop(1, p.labBgOuter);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    _drawCalibrationGrid(ctx, w, h, p) {
      const minor = this.config.GRID.minorStep;
      const major = this.config.GRID.majorStep;

      ctx.lineWidth = 1;

      ctx.beginPath();
      for (let x = minor; x < w; x += minor) {
        if (x % major === 0) continue;
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = minor; y < h; y += minor) {
        if (y % major === 0) continue;
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.strokeStyle = p.gridMinor;
      ctx.stroke();

      ctx.beginPath();
      for (let x = major; x < w; x += major) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = major; y < h; y += major) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.strokeStyle = p.gridMajor;
      ctx.stroke();
    }

    _drawFiducialMarkers(ctx, w, h, state, p) {
      const m = 18;
      const len = 16;
      ctx.strokeStyle = "rgba(56, 214, 245, 0.34)";
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(m, m + len);
      ctx.lineTo(m, m);
      ctx.lineTo(m + len, m);

      ctx.moveTo(w - m - len, m);
      ctx.lineTo(w - m, m);
      ctx.lineTo(w - m, m + len);

      ctx.moveTo(m, h - m - len);
      ctx.lineTo(m, h - m);
      ctx.lineTo(m + len, h - m);

      ctx.moveTo(w - m - len, h - m);
      ctx.lineTo(w - m, h - m);
      ctx.lineTo(w - m, h - m - len);
      ctx.stroke();

      ctx.fillStyle = p.textMuted;
      ctx.font = '600 10px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "left";
      ctx.fillText("BAY: G12288-CYC-01  |  CONTAINMENT CHAMBER", m + 8, m + 13);
      ctx.textAlign = "right";
      ctx.fillText("PHASE " + String(state.phase).padStart(2, "0") + "/20  |  LAB_ENV_ACTIVE", w - m - 8, m + 13);

      ctx.textAlign = "left";
      ctx.fillText("BRIDGE: 5-BAY BOROSILICATE SPAN", m + 8, h - m - 6);
      ctx.textAlign = "right";
      ctx.fillText("FLUX_FIELD: " + Math.round(state.cyclotron.energyLevel * 100) + "% NOMINAL", w - m - 8, h - m - 6);
    }

    _drawPointerReadout(ctx, state, p) {
      if (!state.pointer.inside) {
        return;
      }
      const px = Math.round(state.pointer.x);
      const py = Math.round(state.pointer.y);

      ctx.save();
      ctx.strokeStyle = "rgba(57, 230, 168, 0.14)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.moveTo(state.pointer.x, 0);
      ctx.lineTo(state.pointer.x, this.config.WORLD_HEIGHT);
      ctx.moveTo(0, state.pointer.y);
      ctx.lineTo(this.config.WORLD_WIDTH, state.pointer.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = p.emerald;
      ctx.font = '500 10px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "left";
      const labelX = Math.min(this.config.WORLD_WIDTH - 118, state.pointer.x + 12);
      const labelY = Math.max(42, state.pointer.y - 10);
      ctx.fillText("X:" + String(px).padStart(4, "0") + " Y:" + String(py).padStart(4, "0"), labelX, labelY);
      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.LabBackdropRenderer = LabBackdropRenderer;
})(window);
