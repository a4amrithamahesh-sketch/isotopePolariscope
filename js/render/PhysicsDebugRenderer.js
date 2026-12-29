/* G12288 ISOTOPE POLARISCOPE — Phase 11 Equipment Prompts & Collision Bounds Renderer */
(function (root) {
  "use strict";

  class PhysicsDebugRenderer {
    constructor(config, collisionSystem) {
      this.config = config;
      this.cs = collisionSystem;
    }

    render(ctx, state) {
      const p = this.config.PALETTE;
      this._drawEquipmentPrompts(ctx, state, p);
      if (state.physics.showColliders) {
        this._drawDebugBounds(ctx, state, p);
      }
    }

    _drawEquipmentPrompts(ctx, state, p) {
      const zones = state.physics.equipmentZones;
      const t = state.elapsedTime;

      ctx.save();
      for (let i = 0; i < zones.length; i += 1) {
        const z = zones[i];
        const cx = z.x + z.w * 0.5;
        const ready = z.cooldown <= 0;

        // Subtle stand-by zone highlight on floor
        ctx.fillStyle = z.active
          ? (ready ? "rgba(56, 214, 245, 0.14)" : "rgba(245, 180, 73, 0.08)")
          : "rgba(56, 214, 245, 0.03)";
        ctx.fillRect(z.x, z.y, z.w, z.h);

        // Diegetic interactive station prompt when player enters zone
        if (z.active) {
          const pulse = 0.8 + 0.2 * Math.sin(t * 5);
          const py = z.y - 16;
          const label = ready ? z.prompt : z.label + " " + Math.ceil(z.cooldown) + "s";

          ctx.font = '700 9.5px "Cascadia Mono", Consolas, monospace';
          const tw = ctx.measureText(label).width + 18;

          ctx.globalAlpha = pulse;
          ctx.fillStyle = "rgba(5, 14, 24, 0.92)";
          ctx.strokeStyle = ready ? z.color : p.amber;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(cx - tw * 0.5, py - 11, tw, 18, 3);
          ctx.fill();
          ctx.stroke();

          ctx.textAlign = "center";
          ctx.fillStyle = ready ? z.color : p.amber;
          ctx.fillText(label, cx, py + 1.5);
          ctx.globalAlpha = 1;
        }
      }

      // Draw subtle metallic step ledges for interactive platforms
      const colliders = state.physics.colliders;
      for (let i = 0; i < colliders.length; i += 1) {
        const c = colliders[i];
        if (!c.oneWay) continue;
        ctx.fillStyle = "#1d3348";
        ctx.fillRect(c.x, c.y, c.w, c.h);
        ctx.fillStyle = "rgba(56, 214, 245, 0.48)";
        ctx.fillRect(c.x, c.y, c.w, 2);
      }

      ctx.restore();
    }

    _drawDebugBounds(ctx, state, p) {
      const colliders = state.physics.colliders;
      const zones = state.physics.equipmentZones;
      const plBox = this.cs.getPlayerAABB(state.player, this.config.PLAYER);

      ctx.save();
      ctx.lineWidth = 1.2;

      // World boundaries & platform AABBs
      for (let i = 0; i < colliders.length; i += 1) {
        const c = colliders[i];
        ctx.strokeStyle = c.oneWay ? p.amber : "rgba(255, 93, 115, 0.65)";
        ctx.strokeRect(c.x, c.y, c.w, c.h);
        ctx.fillStyle = c.oneWay ? "rgba(245, 180, 73, 0.08)" : "rgba(255, 93, 115, 0.06)";
        ctx.fillRect(c.x, c.y, c.w, c.h);
      }

      // Equipment trigger sensor boxes
      ctx.setLineDash([4, 4]);
      for (let i = 0; i < zones.length; i += 1) {
        const z = zones[i];
        ctx.strokeStyle = z.active ? p.emerald : "rgba(157, 126, 255, 0.55)";
        ctx.strokeRect(z.x, z.y, z.w, z.h);
      }
      ctx.setLineDash([]);

      // Player sprite hitbox & velocity vector
      ctx.strokeStyle = state.player.grounded ? p.emerald : p.cyan;
      ctx.strokeRect(plBox.x, plBox.y, plBox.w, plBox.h);

      ctx.strokeStyle = p.amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(state.player.x, state.player.y - 28);
      ctx.lineTo(state.player.x + state.player.vx * 0.16, state.player.y - 28 + state.player.vy * 0.08);
      ctx.stroke();

      // Token pickup radii
      ctx.strokeStyle = "rgba(56, 214, 245, 0.35)";
      ctx.lineWidth = 1;
      for (let i = 0; i < state.tokens.length; i += 1) {
        const tk = state.tokens[i];
        if (tk.collected) continue;
        ctx.beginPath();
        ctx.arc(tk.x, tk.y, tk.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Debug banner
      ctx.fillStyle = p.amber;
      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(
        "COLLISION DEBUG [B]  |  CONTACT: " + (state.physics.lastContact || "NONE"),
        this.config.WORLD_WIDTH * 0.5,
        36
      );
      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.PhysicsDebugRenderer = PhysicsDebugRenderer;
})(window);
