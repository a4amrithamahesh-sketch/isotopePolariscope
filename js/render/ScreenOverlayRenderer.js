/* G12288 ISOTOPE POLARISCOPE — Phase 17 Screen Overlays Renderer */
(function (root) {
  "use strict";

  class ScreenOverlayRenderer {
    constructor(config) {
      this.config = config;
    }

    render(ctx, state) {
      const gs = state.gameState;
      if (gs === "PLAYING") return;

      const p = this.config.PALETTE;
      const w = this.config.WORLD_WIDTH;
      const h = this.config.WORLD_HEIGHT;
      const cx = w * 0.5;
      const cy = h * 0.5;

      ctx.save();
      ctx.fillStyle = "rgba(3, 8, 15, 0.72)";
      ctx.fillRect(0, 0, w, h);

      if (gs === "START") {
        this._drawModal(ctx, cx, cy, 520, 236, p.cyan, [
          { text: "G12288 ISOTOPE POLARISCOPE", font: '700 22px "Cascadia Mono", Consolas, monospace', color: p.cyan, dy: -66 },
          { text: "CYCLOTRON OPTICAL STRESS SIMULATION", font: '600 11px "Cascadia Mono", Consolas, monospace', color: p.textSecondary, dy: -40 },
          { text: "Rotate & tilt cross-filters over transparent glass bridges", font: '400 12px "Segoe UI", sans-serif', color: p.textPrimary, dy: -6 },
          { text: "to reveal hidden photoelastic stress before G-12288 decays.", font: '400 12px "Segoe UI", sans-serif', color: p.textPrimary, dy: 14 },
          { text: "[ENTER / SPACE] INITIALIZE BENCH", font: '700 13px "Cascadia Mono", Consolas, monospace', color: p.emerald, dy: 62 },
          { text: "[A/D] Move  •  [Q/E] Polarizer  •  [Z/C] Analyzer  •  [T/G] Tilt", font: '500 10px "Cascadia Mono", Consolas, monospace', color: p.textMuted, dy: 88 }
        ]);
      } else if (gs === "PAUSED") {
        this._drawModal(ctx, cx, cy, 340, 120, p.amber, [
          { text: "SIMULATION PAUSED", font: '700 18px "Cascadia Mono", Consolas, monospace', color: p.amber, dy: -18 },
          { text: "[P / SPACE] RESUME   |   [.] STEP", font: '600 11px "Cascadia Mono", Consolas, monospace', color: p.textPrimary, dy: 14 },
          { text: "[R] INSTANT RESTART", font: '500 10px "Cascadia Mono", Consolas, monospace', color: p.textSecondary, dy: 38 }
        ]);
      } else if (gs === "LEVEL_COMPLETE") {
        this._drawModal(ctx, cx, cy, 460, 180, p.emerald, [
          { text: "LEVEL 1 CALIBRATION COMPLETE", font: '700 18px "Cascadia Mono", Consolas, monospace', color: p.emerald, dy: -44 },
          { text: "GLASS BRIDGE STRESS PATTERN REVEALED", font: '600 11px "Cascadia Mono", Consolas, monospace', color: p.textPrimary, dy: -16 },
          { text: "TIME: " + state.elapsedTime.toFixed(1) + "s   •   SUIT: " + Math.round(state.player.energy) + "%", font: '500 11px "Cascadia Mono", Consolas, monospace', color: p.cyan, dy: 12 },
          { text: "[ENTER / N] PROCEED TO LEVEL 2", font: '700 13px "Cascadia Mono", Consolas, monospace', color: p.emerald, dy: 48 },
          { text: "[R] REPLAY LEVEL 1", font: '500 10px "Cascadia Mono", Consolas, monospace', color: p.textSecondary, dy: 70 }
        ]);
      } else if (gs === "VICTORY") {
        const isoPct = state.isotope ? Math.round(state.isotope.activityRatio * 100) : 100;
        this._drawModal(ctx, cx, cy, 490, 200, p.emerald, [
          { text: "CYCLOTRON ARRAY STABILIZED", font: '700 20px "Cascadia Mono", Consolas, monospace', color: p.emerald, dy: -54 },
          { text: "ALL 5 POLARISCOPE RIGS LOCKED — VICTORY", font: '600 11px "Cascadia Mono", Consolas, monospace', color: p.textPrimary, dy: -26 },
          { text: "TIME: " + state.elapsedTime.toFixed(1) + "s   •   G-12288: " + isoPct + "%", font: '600 11.5px "Cascadia Mono", Consolas, monospace', color: p.cyan, dy: 6 },
          { text: "TOKENS: " + state.player.tokensCollected + "/" + state.tokens.length, font: '500 11px "Cascadia Mono", Consolas, monospace', color: p.amber, dy: 28 },
          { text: "[R] PLAY AGAIN   |   [N] LEVEL 1", font: '700 12px "Cascadia Mono", Consolas, monospace', color: p.emerald, dy: 64 }
        ]);
      } else if (gs === "GAME_OVER") {
        this._drawModal(ctx, cx, cy, 480, 176, p.danger, [
          { text: "CONTAINMENT FAILURE", font: '700 20px "Cascadia Mono", Consolas, monospace', color: p.danger, dy: -44 },
          { text: state.failureReason || "CRITICAL SYSTEM DEPLETION", font: '600 11px "Cascadia Mono", Consolas, monospace', color: p.textPrimary, dy: -12 },
          { text: "ELAPSED: " + state.elapsedTime.toFixed(1) + "s", font: '500 11px "Cascadia Mono", Consolas, monospace', color: p.textSecondary, dy: 16 },
          { text: "[R / ENTER] INSTANT RESTART", font: '700 13px "Cascadia Mono", Consolas, monospace', color: p.amber, dy: 52 }
        ]);
      }

      ctx.restore();
    }

    _drawModal(ctx, cx, cy, w, h, borderCol, lines) {
      ctx.fillStyle = "rgba(6, 16, 26, 0.94)";
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.5, cy - h * 0.5, w, h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      for (let i = 0; i < lines.length; i += 1) {
        const l = lines[i];
        ctx.font = l.font;
        ctx.fillStyle = l.color;
        ctx.fillText(l.text, cx, cy + l.dy);
      }
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.ScreenOverlayRenderer = ScreenOverlayRenderer;
})(window);
