/* G12288 ISOTOPE POLARISCOPE — Phase 14 Level 1 Guided Instruction HUD Renderer */
(function (root) {
  "use strict";

  class LevelHudRenderer {
    constructor(config) {
      this.config = config;
    }

    render(ctx, state) {
      const lvl = state.level;
      if (!lvl) return;

      const p = this.config.PALETTE;
      const w = this.config.WORLD_WIDTH;
      const cx = w * 0.5;

      // Top-center compact guided instruction & calibration progress card
      const cardW = 472;
      const cardH = 108;
      const x = cx - cardW * 0.5;
      const y = 44;

      const units = state.polariscopes;
      let alignSum = 0;
      for (let i = 0; i < units.length; i += 1) {
        alignSum += units[i].alignment || 0;
      }
      const calibPct = Math.round((alignSum / Math.max(1, units.length)) * 100);
      const activeUnit = units[state.player.activeUnitId];
      const polDeg = activeUnit ? Math.round(((activeUnit.angle * 180) / Math.PI % 180 + 180) % 180) : 0;
      const anaDeg = activeUnit ? Math.round(((activeUnit.analyzerAngle * 180) / Math.PI % 180 + 180) % 180) : 0;
      const tiltDeg = activeUnit ? (activeUnit.tiltDeg || 0).toFixed(0) : "0";

      ctx.save();
      ctx.fillStyle = "rgba(6, 15, 24, 0.86)";
      ctx.strokeStyle = lvl.completed ? p.emerald : "rgba(56, 214, 245, 0.34)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 5);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.font = '700 10px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = lvl.completed ? p.emerald : p.cyan;
      ctx.fillText(
        lvl.code + " • " + lvl.name + (lvl.completed ? " — COMPLETE ✓" : ""),
        x + 12,
        y + 17
      );

      if (lvl.completed) {
        ctx.textAlign = "right";
        ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = p.emerald;
        ctx.fillText(
          lvl.id === 1 ? "COMPLETE • [N] LEVEL 2" : "ARRAY STABILIZED • [R] REPLAY",
          x + cardW - 12,
          y + 17
        );
      } else {
        ctx.textAlign = "right";
        ctx.font = '600 8.5px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = p.textSecondary;
        ctx.fillText(
          (activeUnit ? activeUnit.code : "PU-01") + " P:" + polDeg + "° A:" + anaDeg + "° T:" + tiltDeg + "°  [N] LVL",
          x + cardW - 12,
          y + 17
        );
      }

      ctx.strokeStyle = "rgba(56, 214, 245, 0.16)";
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 23);
      ctx.lineTo(x + cardW - 10, y + 23);
      ctx.stroke();

      const steps = [
        { done: lvl.steps.moved, text: lvl.instructions[0].text },
        { done: lvl.steps.rotated, text: lvl.instructions[1].text },
        { done: lvl.steps.aligned, text: lvl.instructions[2].text }
      ];

      ctx.textAlign = "left";
      ctx.font = '500 9.5px "Cascadia Mono", Consolas, monospace';
      for (let i = 0; i < steps.length; i += 1) {
        const st = steps[i];
        const sy = y + 39 + i * 17;
        ctx.fillStyle = st.done ? p.emerald : "rgba(122, 163, 181, 0.6)";
        ctx.fillText(st.done ? "✓" : "○", x + 12, sy);

        ctx.fillStyle = st.done ? p.textPrimary : p.textSecondary;
        ctx.fillText(st.text, x + 28, sy);
      }

      // Calibration progress bar along bottom of HUD card
      ctx.fillStyle = "#102232";
      ctx.fillRect(x + 12, y + cardH - 14, cardW - 24, 6);
      ctx.fillStyle = lvl.completed ? p.emerald : p.cyan;
      ctx.fillRect(x + 12, y + cardH - 14, Math.round((cardW - 24) * (calibPct / 100)), 6);

      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.LevelHudRenderer = LevelHudRenderer;
})(window);
