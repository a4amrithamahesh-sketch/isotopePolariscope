/* G12288 ISOTOPE POLARISCOPE — Phase 10 Isotope Decay Curve & Scientific Feedback Renderer */
(function (root) {
  "use strict";

  class IsotopeHudRenderer {
    constructor(config) {
      this.config = config;
    }

    render(ctx, state) {
      const iso = state.isotope;
      if (!iso) return;

      const p = this.config.PALETTE;
      const t = state.elapsedTime;

      this._drawCyclotronPulseWave(ctx, iso, p);
      if (iso.status === "CRITICAL" || iso.status === "DEPLETED") {
        this._drawCriticalVignette(ctx, t, p);
      }
      this._drawDecayCurvePanel(ctx, state, iso, p);
      this._drawNotifications(ctx, state, p);
    }

    _statusColor(status, p) {
      if (status === "CRITICAL" || status === "DEPLETED") return p.danger;
      if (status === "DECLINING") return p.amber;
      return p.emerald;
    }

    _drawCyclotronPulseWave(ctx, iso, p) {
      if (iso.pulseWaveAlpha <= 0.02) return;
      const cx = this.config.LAB.ringCenterX;
      const cy = this.config.LAB.ringCenterY;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(56, 214, 245, " + iso.pulseWaveAlpha.toFixed(3) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, iso.pulseWaveRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(245, 180, 73, " + (iso.pulseWaveAlpha * 0.45).toFixed(3) + ")";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(8, iso.pulseWaveRadius - 14), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _drawCriticalVignette(ctx, t, p) {
      const w = this.config.WORLD_WIDTH;
      const h = this.config.WORLD_HEIGHT;
      const pulse = 0.08 + 0.07 * Math.sin(t * 6.4);

      ctx.save();
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.25, w * 0.5, h * 0.5, w * 0.65);
      grad.addColorStop(0, "rgba(255, 93, 115, 0)");
      grad.addColorStop(1, "rgba(255, 93, 115, " + pulse.toFixed(3) + ")");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    _drawDecayCurvePanel(ctx, state, iso, p) {
      const x = 26;
      const y = 574;
      const w = 248;
      const h = 104;
      const col = this._statusColor(iso.status, p);

      ctx.save();
      ctx.fillStyle = "rgba(6, 15, 24, 0.86)";
      ctx.strokeStyle = iso.status === "CRITICAL" ? p.danger : "rgba(56, 214, 245, 0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 4);
      ctx.fill();
      ctx.stroke();

      // Header row
      ctx.textAlign = "left";
      ctx.font = '700 9.5px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = p.cyan;
      ctx.fillText("G-12288 HALF-LIFE", x + 10, y + 16);

      ctx.textAlign = "right";
      ctx.fillStyle = col;
      ctx.fillText(iso.status + " " + Math.round(iso.activityRatio * 100) + "%", x + w - 10, y + 16);

      // Exponential Decay Chart area
      const gx = x + 10;
      const gy = y + 24;
      const gw = 132;
      const gh = 54;

      ctx.fillStyle = "rgba(3, 10, 18, 0.9)";
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeStyle = "rgba(72, 185, 224, 0.18)";
      ctx.strokeRect(gx, gy, gw, gh);

      // Horizontal 50% (1st half-life) and 25% (critical) reference lines
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = "rgba(245, 180, 73, 0.35)";
      ctx.beginPath();
      ctx.moveTo(gx, gy + gh * 0.5);
      ctx.lineTo(gx + gw, gy + gh * 0.5);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 93, 115, 0.35)";
      ctx.beginPath();
      ctx.moveTo(gx, gy + gh * 0.75);
      ctx.lineTo(gx + gw, gy + gh * 0.75);
      ctx.stroke();
      ctx.setLineDash([]);

      // Theoretical N(t) = N0 * 2^(-t/T1/2) curve
      ctx.strokeStyle = "rgba(120, 210, 240, 0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 24; i += 1) {
        const u = i / 24;
        const r = Math.pow(0.5, u * 3);
        const px = gx + u * gw;
        const py = gy + (1 - r) * gh;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Actual live sampled decay curve
      const hist = iso.history;
      if (hist.length > 1) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < hist.length; i += 1) {
          const px = gx + (i / Math.max(1, hist.length - 1)) * gw;
          const py = gy + (1 - hist[i].r) * gh;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Current live marker dot
        const last = hist[hist.length - 1];
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(gx + gw, gy + (1 - last.r) * gh, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Right-column numeric readouts
      const rx = gx + gw + 10;
      ctx.textAlign = "left";
      ctx.font = '600 8.5px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = p.textMuted;
      ctx.fillText("T½", rx, gy + 11);
      ctx.fillStyle = p.textPrimary;
      ctx.fillText(this.config.ISOTOPE.halfLifeSec + "s", rx + 24, gy + 11);

      ctx.fillStyle = p.textMuted;
      ctx.fillText("n", rx, gy + 25);
      ctx.fillStyle = p.cyan;
      ctx.fillText(iso.halfLivesElapsed.toFixed(2) + " T½", rx + 24, gy + 25);

      ctx.fillStyle = p.textMuted;
      ctx.fillText("MBq", rx, gy + 39);
      ctx.fillStyle = col;
      ctx.fillText(Math.round(iso.activityMBq).toString(), rx + 24, gy + 39);

      ctx.fillStyle = p.textMuted;
      ctx.fillText("DMP", rx, gy + 53);
      ctx.fillStyle = iso.decayDampingPct > 0 ? p.emerald : p.textSecondary;
      ctx.fillText("-" + iso.decayDampingPct + "%", rx + 24, gy + 53);

      // Suit energy / [F] Core Pulse readiness bar along bottom
      const canPulse = state.player.energy >= this.config.ISOTOPE.pulseCostEnergy;
      ctx.fillStyle = "#102232";
      ctx.fillRect(x + 10, y + h - 18, w - 20, 11);
      ctx.fillStyle = canPulse ? "rgba(56, 214, 245, 0.35)" : "rgba(75, 110, 127, 0.2)";
      ctx.fillRect(x + 10, y + h - 18, Math.round((w - 20) * (state.player.energy / state.player.maxEnergy)), 11);

      ctx.textAlign = "center";
      ctx.font = '700 8px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = canPulse ? p.cyan : p.textMuted;
      ctx.fillText(
        "[F] CORE PULSE • SUIT " + Math.round(state.player.energy) + "%",
        x + w * 0.5,
        y + h - 9.5
      );

      ctx.restore();
    }

    _drawNotifications(ctx, state, p) {
      const notes = state.notifications;
      if (!notes || notes.length === 0) return;

      const cx = this.config.WORLD_WIDTH * 0.5;
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = '700 10.5px "Cascadia Mono", Consolas, monospace';

      for (let i = 0; i < notes.length; i += 1) {
        const n = notes[i];
        const progress = 1 - n.life / n.maxLife;
        const alpha = progress < 0.15 ? progress / 0.15 : Math.max(0, 1 - (progress - 0.55) / 0.45);
        const y = 266 - i * 22 - progress * 8;

        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        const textW = ctx.measureText(n.text).width + 22;
        ctx.fillStyle = "rgba(5, 14, 22, 0.86)";
        ctx.strokeStyle = n.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(cx - textW * 0.5, y - 12, textW, 18, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = n.color;
        ctx.fillText(n.text, cx, y + 1);
      }

      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.IsotopeHudRenderer = IsotopeHudRenderer;
})(window);
