/* G12288 ISOTOPE POLARISCOPE — Phase 12 Dual Battery Gauge Renderer */
(function (root) {
  "use strict";

  class BatteryHudRenderer {
    constructor(config) {
      this.config = config;
    }

    render(ctx, state) {
      const bs = state.batteries;
      if (!bs) return;

      const p = this.config.PALETTE;
      const t = state.elapsedTime;

      this._drawDualBatteryPanel(ctx, state, bs, t, p);
      if (bs.anyLow) {
        this._drawLowBatteryBanner(ctx, bs, t, p);
      }
    }

    _batteryColor(bat, defaultCol, p) {
      if (bat.lockedOut || bat.status === "CRITICAL") return p.danger;
      if (bat.status === "LOW") return p.amber;
      if (bat.status === "REGEN") return p.emerald;
      return defaultCol;
    }

    _drawDualBatteryPanel(ctx, state, bs, t, p) {
      const x = this.config.WORLD_WIDTH - 274;
      const y = 574;
      const w = 248;
      const h = 104;

      ctx.save();
      ctx.fillStyle = "rgba(6, 15, 24, 0.86)";
      ctx.strokeStyle = bs.anyCritical ? p.danger : bs.anyLow ? p.amber : "rgba(56, 214, 245, 0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 4);
      ctx.fill();
      ctx.stroke();

      // Header
      ctx.textAlign = "left";
      ctx.font = '700 9.5px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = p.cyan;
      ctx.fillText("DUAL POWER BUS", x + 10, y + 16);

      const dashCost = this.config.PLAYER.dashBatteryCost;
      const dashReady = state.player.dashCooldown <= 0 && !bs.core.lockedOut && bs.core.charge >= dashCost;
      ctx.textAlign = "right";
      ctx.fillStyle = dashReady ? p.emerald : p.amber;
      ctx.fillText(
        state.player.dashCooldown > 0
          ? "DASH " + state.player.dashCooldown.toFixed(1) + "s"
          : dashReady ? "DASH RDY" : "DASH LOW",
        x + w - 10,
        y + 16
      );

      this._drawBatteryBar(ctx, x + 10, y + 26, w - 20, bs.optics, p.cyan, t, p);
      this._drawBatteryBar(ctx, x + 10, y + 56, w - 20, bs.core, p.emerald, t, p);

      // Interactive cross-bus shunt footer bar
      const ready = bs.shuntCooldown <= 0;
      ctx.fillStyle = ready ? "rgba(56, 214, 245, 0.14)" : "rgba(75, 110, 127, 0.16)";
      ctx.fillRect(x + 10, y + h - 18, w - 20, 11);

      ctx.textAlign = "center";
      ctx.font = '700 8px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = ready ? p.cyan : p.textMuted;
      ctx.fillText(
        ready ? "[H] SHUNT POWER A⇄B" : "SHUNT COOLDOWN " + Math.ceil(bs.shuntCooldown) + "s",
        x + w * 0.5,
        y + h - 9.5
      );

      ctx.restore();
    }

    _drawBatteryBar(ctx, x, y, w, bat, defaultCol, t, p) {
      const col = this._batteryColor(bat, defaultCol, p);
      const blink = (bat.status === "CRITICAL" || bat.lockedOut) ? (0.55 + 0.45 * Math.sin(t * 9)) : 1;

      ctx.textAlign = "left";
      ctx.font = '700 8.5px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = p.textPrimary;
      ctx.fillText("[" + bat.id + "] " + bat.label, x, y + 7);

      const rateStr = (bat.netRate >= 0 ? "+" : "") + bat.netRate.toFixed(1) + "/s";
      ctx.textAlign = "right";
      ctx.fillStyle = col;
      ctx.fillText(Math.round(bat.charge) + "%  " + rateStr, x + w, y + 7);

      // Segmented scientific LED bar (16 discrete cells)
      const segCount = 16;
      const gap = 2.5;
      const segW = (w - gap * (segCount - 1)) / segCount;
      const segY = y + 11;
      const segH = 11;
      const lit = Math.round((bat.charge / bat.max) * segCount);

      ctx.globalAlpha = blink;
      for (let i = 0; i < segCount; i += 1) {
        const sx = x + i * (segW + gap);
        ctx.fillStyle = i < lit ? col : "rgba(18, 38, 56, 0.9)";
        ctx.fillRect(sx, segY, segW, segH);
      }
      ctx.globalAlpha = 1;
    }

    _drawLowBatteryBanner(ctx, bs, t, p) {
      const pulse = 0.55 + 0.45 * Math.sin(t * 7.2);
      const cx = this.config.WORLD_WIDTH * 0.5;
      const y = 38;
      const text = bs.anyCritical
        ? "⚠ CRITICAL BATTERY — VISIT [HV-SRC] OR PRESS [H]"
        : "⚠ LOW BATTERY WARNING — CONSERVE OR [H] SHUNT";

      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.font = '700 9.5px "Cascadia Mono", Consolas, monospace';
      const tw = ctx.measureText(text).width + 24;

      ctx.fillStyle = "rgba(32, 8, 14, 0.88)";
      ctx.strokeStyle = bs.anyCritical ? p.danger : p.amber;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cx - tw * 0.5, y - 11, tw, 19, 3);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = bs.anyCritical ? p.danger : p.amber;
      ctx.fillText(text, cx, y + 1.5);
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.BatteryHudRenderer = BatteryHudRenderer;
})(window);
