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

      // Top-center compact guided instruction card
      const cardW = 460;
      const cardH = lvl.completed ? 98 : 92;
      const x = cx - cardW * 0.5;
      const y = 44;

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
        lvl.code + " • " + lvl.name + (lvl.completed ? " — COMPLETE ✓" : " — GUIDED"),
        x + 12,
        y + 17
      );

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

      ctx.font = '500 9.5px "Cascadia Mono", Consolas, monospace';
      for (let i = 0; i < steps.length; i += 1) {
        const st = steps[i];
        const sy = y + 40 + i * 17;
        ctx.fillStyle = st.done ? p.emerald : "rgba(122, 163, 181, 0.6)";
        ctx.fillText(st.done ? "✓" : "○", x + 12, sy);

        ctx.fillStyle = st.done ? p.textPrimary : p.textSecondary;
        ctx.fillText(st.text, x + 28, sy);
      }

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
        ctx.fillStyle = p.textMuted;
        ctx.fillText("[N] SWITCH LVL", x + cardW - 12, y + 17);
      }

      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.LevelHudRenderer = LevelHudRenderer;
})(window);
