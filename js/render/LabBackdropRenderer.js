/* G12288 ISOTOPE POLARISCOPE — Phase 1 Lab Bench Canvas Renderer */
(function (root) {
  "use strict";

  class LabBackdropRenderer {
    constructor(config) {
      this.config = config;
    }

    render(ctx, state) {
      const w = this.config.WORLD_WIDTH;
      const h = this.config.WORLD_HEIGHT;
      const cx = this.config.BENCH.centerX;
      const cy = this.config.BENCH.centerY;
      const p = this.config.PALETTE;

      this._drawBackground(ctx, w, h, cx, cy, p);
      this._drawCalibrationGrid(ctx, w, h, p);
      this._drawCyclotronReticle(ctx, cx, cy, state.elapsedTime, p);
      this._drawAxisLines(ctx, w, h, cx, cy, p);
      this._drawFiducialMarkers(ctx, w, h, p);
      this._drawPointerReadout(ctx, state, p);
      this._drawPhaseWatermark(ctx, cx, cy, state, p);
    }

    _drawBackground(ctx, w, h, cx, cy, p) {
      const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(w, h) * 0.65);
      grad.addColorStop(0, p.labBgInner);
      grad.addColorStop(0.55, "#07121e");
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

    _drawCyclotronReticle(ctx, cx, cy, t, p) {
      const { outerRingRadius, midRingRadius, innerRingRadius, reticleTickCount } = this.config.BENCH;

      ctx.save();
      ctx.translate(cx, cy);

      // Outer static containment circle
      ctx.beginPath();
      ctx.arc(0, 0, outerRingRadius, 0, Math.PI * 2);
      ctx.strokeStyle = p.ringPrimary;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Slowly rotating dashed calibration arc
      ctx.save();
      ctx.rotate(t * 0.06);
      ctx.beginPath();
      ctx.setLineDash([18, 12]);
      ctx.arc(0, 0, outerRingRadius + 16, 0, Math.PI * 2);
      ctx.strokeStyle = p.ringSecondary;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Degree tick marks along outer ring
      ctx.beginPath();
      for (let i = 0; i < reticleTickCount; i += 1) {
        const angle = (i / reticleTickCount) * Math.PI * 2;
        const isMajor = i % 6 === 0;
        const r0 = outerRingRadius - (isMajor ? 10 : 5);
        const r1 = outerRingRadius;
        ctx.moveTo(Math.cos(angle) * r0, Math.sin(angle) * r0);
        ctx.lineTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
      }
      ctx.strokeStyle = "rgba(56, 214, 245, 0.32)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Middle reference ring
      ctx.beginPath();
      ctx.arc(0, 0, midRingRadius, 0, Math.PI * 2);
      ctx.strokeStyle = p.ringSubtle;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Counter-rotating inner aperture guide
      ctx.save();
      ctx.rotate(-t * 0.14);
      ctx.beginPath();
      ctx.arc(0, 0, innerRingRadius, 0, Math.PI * 0.42);
      ctx.strokeStyle = "rgba(56, 214, 245, 0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, innerRingRadius, Math.PI, Math.PI * 1.42);
      ctx.stroke();
      ctx.restore();

      // Center optical crosshair
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.lineTo(20, 0);
      ctx.moveTo(0, -20);
      ctx.lineTo(0, 20);
      ctx.strokeStyle = p.cyan;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = p.cyan;
      ctx.fill();

      ctx.restore();
    }

    _drawAxisLines(ctx, w, h, cx, cy, p) {
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = p.axis;
      ctx.lineWidth = 1;

      ctx.beginPath();
      ctx.moveTo(40, cy + 0.5);
      ctx.lineTo(cx - 28, cy + 0.5);
      ctx.moveTo(cx + 28, cy + 0.5);
      ctx.lineTo(w - 40, cy + 0.5);

      ctx.moveTo(cx + 0.5, 36);
      ctx.lineTo(cx + 0.5, cy - 28);
      ctx.moveTo(cx + 0.5, cy + 28);
      ctx.lineTo(cx + 0.5, h - 36);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawFiducialMarkers(ctx, w, h, p) {
      const m = 24;
      const len = 18;
      ctx.strokeStyle = "rgba(56, 214, 245, 0.38)";
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      // Top-left
      ctx.moveTo(m, m + len);
      ctx.lineTo(m, m);
      ctx.lineTo(m + len, m);
      // Top-right
      ctx.moveTo(w - m - len, m);
      ctx.lineTo(w - m, m);
      ctx.lineTo(w - m, m + len);
      // Bottom-left
      ctx.moveTo(m, h - m - len);
      ctx.lineTo(m, h - m);
      ctx.lineTo(m + len, h - m);
      // Bottom-right
      ctx.moveTo(w - m - len, h - m);
      ctx.lineTo(w - m, h - m);
      ctx.lineTo(w - m, h - m - len);
      ctx.stroke();

      ctx.fillStyle = p.textMuted;
      ctx.font = '600 11px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "left";
      ctx.fillText("BENCH_ORIGIN [0,0]", m + 8, m + 16);
      ctx.textAlign = "right";
      ctx.fillText("CAL_EXTENT [" + w + "," + h + "]", w - m - 8, m + 16);
      ctx.textAlign = "left";
      ctx.fillText("SECTOR: CYCLOTRON-BAY-G12288", m + 8, h - m - 8);
      ctx.textAlign = "right";
      ctx.fillText("SIM_CANVAS: 2D_CONTEXT_ACTIVE", w - m - 8, h - m - 8);
    }

    _drawPointerReadout(ctx, state, p) {
      if (!state.pointer.inside) {
        return;
      }
      const px = Math.round(state.pointer.x);
      const py = Math.round(state.pointer.y);

      ctx.save();
      ctx.strokeStyle = "rgba(57, 230, 168, 0.22)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(state.pointer.x, 0);
      ctx.lineTo(state.pointer.x, this.config.WORLD_HEIGHT);
      ctx.moveTo(0, state.pointer.y);
      ctx.lineTo(this.config.WORLD_WIDTH, state.pointer.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = p.emerald;
      ctx.font = '500 11px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "left";
      const labelX = Math.min(this.config.WORLD_WIDTH - 120, state.pointer.x + 12);
      const labelY = Math.max(20, state.pointer.y - 10);
      ctx.fillText("X:" + String(px).padStart(4, "0") + "  Y:" + String(py).padStart(4, "0"), labelX, labelY);
      ctx.restore();
    }

    _drawPhaseWatermark(ctx, cx, cy, state, p) {
      const pulse = 0.72 + Math.sin(state.elapsedTime * 2.1) * 0.16;

      ctx.save();
      ctx.textAlign = "center";

      ctx.fillStyle = p.textPrimary;
      ctx.font = '700 22px "Cascadia Mono", Consolas, monospace';
      ctx.fillText("G12288 ISOTOPE POLARISCOPE", cx, cy - 42);

      ctx.fillStyle = p.cyan;
      ctx.globalAlpha = pulse;
      ctx.font = '600 12px "Cascadia Mono", Consolas, monospace';
      ctx.fillText(
        "PHASE " + String(state.phase).padStart(2, "0") + " / " + this.config.TOTAL_PHASES + "  —  CANVAS INITIALIZED",
        cx,
        cy + 52
      );
      ctx.globalAlpha = 1;

      ctx.fillStyle = p.textSecondary;
      ctx.font = '400 11px "Cascadia Mono", Consolas, monospace';
      ctx.fillText(
        "LOGICAL " +
          this.config.WORLD_WIDTH +
          "×" +
          this.config.WORLD_HEIGHT +
          "  |  DPR " +
          state.viewport.dpr.toFixed(1) +
          "  |  HALF-LIFE OPTICAL BENCH READY",
        cx,
        cy + 74
      );
      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.LabBackdropRenderer = LabBackdropRenderer;
})(window);
