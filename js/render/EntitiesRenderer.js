/* G12288 ISOTOPE POLARISCOPE — Phase 4 Entities & Objectives Renderer */
(function (root) {
  "use strict";

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function normDeg(rad) {
    let d = Math.round(((rad * 180) / Math.PI) % 180);
    if (d < 0) d += 180;
    return d;
  }

  class EntitiesRenderer {
    constructor(config) {
      this.config = config;
    }

    render(ctx, state, alpha) {
      const p = this.config.PALETTE;
      const interp = Math.max(0, Math.min(1, alpha));

      this._drawCalibratorLink(ctx, state, interp, p);
      this._drawEnergyTokens(ctx, state, p);
      this._drawPlayer(ctx, state, interp, p);
      this._drawFxBursts(ctx, state);
      this._drawObjectivesPanel(ctx, state, p);
    }

    _drawBridgeStressHints(ctx, state, p) {
      // Reveal subtle isochromatic fringe previews inside each bay as its polariscope aligns
      const units = state.polariscopes;
      const segs = state.bridge.segments;
      const t = state.elapsedTime;

      ctx.save();
      for (let i = 0; i < units.length; i += 1) {
        const u = units[i];
        const seg = segs[i];
        const strength = Math.pow(u.alignment, 2.2);
        if (strength < 0.08) continue;

        ctx.save();
        ctx.beginPath();
        ctx.rect(seg.x + 5, seg.y + 2, seg.width - 10, seg.height - 4);
        ctx.clip();

        const fringeColors = [
          "rgba(56, 214, 245, " + (0.28 * strength).toFixed(3) + ")",
          "rgba(157, 126, 255, " + (0.24 * strength).toFixed(3) + ")",
          "rgba(57, 230, 168, " + (0.22 * strength).toFixed(3) + ")"
        ];

        for (let r = 0; r < 3; r += 1) {
          const rx = 26 + r * 20 + Math.sin(t * 1.6 + i) * 3;
          const ry = 18 + r * 9;
          ctx.strokeStyle = fringeColors[r];
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(seg.centerX, seg.centerY, rx, ry, (u.angle - u.targetAngle) * 0.6, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    _drawPolariscopeUnits(ctx, state, alpha, p) {
      const units = state.polariscopes;

      for (let i = 0; i < units.length; i += 1) {
        const u = units[i];
        const ang = lerp(u.prevAngle, u.angle, alpha);
        const r = u.radius;
        const accent = u.aligned ? p.emerald : u.selected ? p.cyan : u.hovered ? p.amber : "rgba(120, 210, 240, 0.65)";

        ctx.save();
        ctx.translate(u.x, u.y);

        // Soft glow ring when selected or aligned
        if (u.selected || u.aligned || u.justAlignedTimer > 0) {
          const glowR = r + (u.justAlignedTimer > 0 ? 18 : 10);
          const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, glowR);
          glow.addColorStop(0, u.aligned ? "rgba(57, 230, 168, 0.28)" : "rgba(56, 214, 245, 0.24)");
          glow.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        // Outer gimbal housing ring
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(6, 18, 28, 0.78)";
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = u.selected || u.aligned ? 2.4 : 1.5;
        ctx.stroke();

        // Target alignment ghost markers (dashed axial line showing desired cross-filter angle)
        ctx.save();
        ctx.rotate(u.targetAngle);
        ctx.strokeStyle = "rgba(245, 180, 73, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(-r + 4, 0);
        ctx.lineTo(r - 4, 0);
        ctx.stroke();
        ctx.setLineDash([]);

        // Target notch chevrons on outer ring
        ctx.fillStyle = p.amber;
        ctx.beginPath();
        ctx.moveTo(r + 2, 0);
        ctx.lineTo(r + 7, -4);
        ctx.lineTo(r + 7, 4);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-r - 2, 0);
        ctx.lineTo(-r - 7, -4);
        ctx.lineTo(-r - 7, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Rotatable optical cross-filter lens element
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
        ctx.clip();

        ctx.rotate(ang);

        // Translucent optical tint
        ctx.fillStyle = u.aligned ? "rgba(57, 230, 168, 0.16)" : "rgba(56, 214, 245, 0.1)";
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Parallel polarizing grating lines
        ctx.strokeStyle = u.aligned ? "rgba(130, 255, 212, 0.45)" : "rgba(160, 238, 255, 0.28)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gy = -r; gy <= r; gy += 6) {
          ctx.moveTo(-r, gy);
          ctx.lineTo(r, gy);
        }
        ctx.stroke();

        // Principal polarization axis bar
        ctx.strokeStyle = u.aligned ? p.emerald : p.cyan;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-r + 7, 0);
        ctx.lineTo(r - 7, 0);
        ctx.stroke();

        // Cross-reticle tick
        ctx.strokeStyle = "rgba(217, 241, 248, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(0, 10);
        ctx.stroke();

        ctx.restore();

        // Inner aperture ring
        ctx.beginPath();
        ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(160, 235, 255, 0.35)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Alignment progress arc above housing
        ctx.beginPath();
        ctx.arc(0, 0, r + 4, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * u.alignment);
        ctx.strokeStyle = u.aligned ? p.emerald : "rgba(56, 214, 245, 0.65)";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Unit code & live angle readout beneath deck rail
        ctx.textAlign = "center";
        ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = u.aligned ? p.emerald : p.textPrimary;
        ctx.fillText(u.code + (u.aligned ? " LOCK" : ""), 0, -r - 12);

        ctx.font = '600 9px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = u.aligned ? p.emerald : p.textSecondary;
        ctx.fillText(
          String(normDeg(ang)).padStart(3, "0") + "° / " + String(normDeg(u.targetAngle)).padStart(3, "0") + "°",
          0,
          r + 31
        );

        ctx.restore();
      }
    }

    _drawCalibratorLink(ctx, state, alpha, p) {
      const pl = state.player;
      const px = lerp(pl.prevX, pl.x, alpha);
      const py = lerp(pl.prevY, pl.y, alpha) - 34;
      const activeUnit = state.polariscopes[pl.activeUnitId];
      if (!activeUnit) return;

      const tx = pl.aimX;
      const ty = pl.aimY;

      ctx.save();
      ctx.strokeStyle = activeUnit.aligned ? "rgba(57, 230, 168, 0.48)" : "rgba(56, 214, 245, 0.36)";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -(state.elapsedTime * 36);
      ctx.beginPath();
      ctx.moveTo(px + pl.facing * 12, py);
      ctx.lineTo(tx, ty + activeUnit.radius - 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawEnergyTokens(ctx, state, p) {
      const tokens = state.tokens;
      for (let i = 0; i < tokens.length; i += 1) {
        const tk = tokens[i];
        if (tk.collected) continue;

        const color =
          tk.hue === "amber" ? p.amber :
          tk.hue === "emerald" ? p.emerald :
          p.cyan;

        ctx.save();
        ctx.translate(tk.x, tk.y);

        // Ambient glow halo
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
        glow.addColorStop(0, tk.hue === "amber" ? "rgba(245, 180, 73, 0.48)" : tk.hue === "emerald" ? "rgba(57, 230, 168, 0.46)" : "rgba(56, 214, 245, 0.5)");
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();

        // Orbiting micro-ring
        ctx.save();
        ctx.rotate(tk.spin);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 5, 0.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Faceted diamond isotope core
        ctx.rotate(Math.sin(tk.spin * 0.5) * 0.18);
        ctx.fillStyle = color;
        ctx.strokeStyle = "#e8fbff";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 10);
        ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bright center specular dot
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, -2, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    _drawPlayer(ctx, state, alpha, p) {
      const pl = state.player;
      const x = lerp(pl.prevX, pl.x, alpha);
      const y = lerp(pl.prevY, pl.y, alpha);
      const f = pl.facing;
      const isDashing = pl.dashTimer > 0;
      const moving = Math.abs(pl.vx) > 12;
      const stride = moving && pl.grounded && !isDashing ? Math.sin(pl.walkCycle) * 7 : isDashing ? 8 : 0;
      const bob = moving && pl.grounded && !isDashing ? Math.abs(Math.cos(pl.walkCycle)) * 2.5 : Math.sin(state.elapsedTime * 3) * 0.8;
      const chargeRatio = pl.energy / pl.maxEnergy;

      // Render high-speed thruster dash afterimages & speed streaks
      if (pl.dashAfterimages && pl.dashAfterimages.length > 0) {
        ctx.save();
        for (let i = 0; i < pl.dashAfterimages.length; i += 1) {
          const img = pl.dashAfterimages[i];
          const a = Math.max(0, img.life / img.maxLife) * 0.42;
          ctx.globalAlpha = a;
          ctx.fillStyle = p.cyan;
          ctx.beginPath();
          ctx.roundRect(img.x - 10, img.y - 46, 20, 36, 5);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(img.x, img.y - 52, 8.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      if (isDashing) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(180, 248, 255, 0.72)";
        ctx.lineWidth = 2;
        for (let s = 0; s < 3; s += 1) {
          const sy = y - 16 - s * 14;
          ctx.beginPath();
          ctx.moveTo(x - f * 12, sy);
          ctx.lineTo(x - f * (48 + s * 14), sy);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(x, y);

      // Ground contact shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.beginPath();
      ctx.ellipse(0, 1, isDashing ? 22 : 16, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Diegetic dash cooldown micro-bar beneath operator feet when cooling down
      if (pl.dashCooldown > 0) {
        const pct = 1 - pl.dashCooldown / this.config.PLAYER.dashCooldown;
        ctx.fillStyle = "rgba(10, 24, 38, 0.85)";
        ctx.fillRect(-16, 7, 32, 3);
        ctx.fillStyle = pct >= 1 ? p.emerald : p.cyan;
        ctx.fillRect(-16, 7, Math.round(32 * Math.max(0, Math.min(1, pct))), 3);
      }

      // Hover thruster flare when hopping
      if (!pl.grounded) {
        const thrust = ctx.createRadialGradient(0, -2, 2, 0, 6, 16);
        thrust.addColorStop(0, "rgba(180, 248, 255, 0.85)");
        thrust.addColorStop(0.5, "rgba(56, 214, 245, 0.4)");
        thrust.addColorStop(1, "rgba(56, 214, 245, 0)");
        ctx.fillStyle = thrust;
        ctx.beginPath();
        ctx.arc(0, 2, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(0, -bob);
      ctx.scale(f, 1);

      // Articulated legs
      ctx.strokeStyle = "#182b3e";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, -22);
      ctx.lineTo(-4 - stride, -3);
      ctx.moveTo(4, -22);
      ctx.lineTo(4 + stride, -3);
      ctx.stroke();

      // Cyan boot trim
      ctx.fillStyle = p.cyan;
      ctx.fillRect(-7 - stride, -3, 7, 3);
      ctx.fillRect(1 + stride, -3, 7, 3);

      // Backpack isotope energy cell with live fill gauge
      ctx.fillStyle = "#132436";
      ctx.strokeStyle = "rgba(120, 215, 245, 0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-16, -42, 8, 20, 2);
      ctx.fill();
      ctx.stroke();

      const cellH = Math.round(14 * chargeRatio);
      ctx.fillStyle = chargeRatio > 0.7 ? p.emerald : p.cyan;
      ctx.fillRect(-14, -25 - cellH, 4, cellH);

      // Armored lab specialist torso
      ctx.fillStyle = "#d9f1f8";
      ctx.strokeStyle = "#2b4d68";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(-9, -43, 18, 23, 4);
      ctx.fill();
      ctx.stroke();

      // Chest telemetry strip
      ctx.fillStyle = p.cyan;
      ctx.fillRect(-2, -37, 8, 3);
      ctx.fillStyle = p.amber;
      ctx.fillRect(-2, -32, 5, 2);

      // Extended calibrator arm & optical emitter wand
      ctx.strokeStyle = "#254057";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(4, -36);
      ctx.lineTo(15, -34);
      ctx.stroke();
      ctx.fillStyle = p.cyan;
      ctx.beginPath();
      ctx.arc(17, -34, 3, 0, Math.PI * 2);
      ctx.fill();

      // Helmet & glowing polarized visor
      ctx.fillStyle = "#eaf7fb";
      ctx.strokeStyle = "#335c7a";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -52, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#081926";
      ctx.beginPath();
      ctx.roundRect(0, -56, 9, 7, 2);
      ctx.fill();

      ctx.fillStyle = p.cyan;
      ctx.fillRect(2, -54, 6, 2.5);

      ctx.restore();
    }

    _drawFxBursts(ctx, state) {
      const fx = state.fxParticles;
      ctx.save();
      for (let i = 0; i < fx.length; i += 1) {
        const pt = fx[i];
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    _drawObjectivesPanel(ctx, state, p) {
      const x = 26;
      const y = 44;
      const w = 236;
      const h = 112;
      const objs = state.objectives;

      ctx.save();
      ctx.fillStyle = "rgba(6, 15, 24, 0.82)";
      ctx.strokeStyle = state.allObjectivesComplete ? p.emerald : "rgba(56, 214, 245, 0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 4);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 10px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = state.allObjectivesComplete ? p.emerald : p.cyan;
      ctx.textAlign = "left";
      ctx.fillText(
        state.allObjectivesComplete ? "OBJECTIVES COMPLETE ✓" : "SCIENTIFIC OBJECTIVES",
        x + 12,
        y + 18
      );

      ctx.strokeStyle = "rgba(56, 214, 245, 0.16)";
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 25);
      ctx.lineTo(x + w - 10, y + 25);
      ctx.stroke();

      ctx.font = '500 9.5px "Cascadia Mono", Consolas, monospace';
      for (let i = 0; i < objs.length; i += 1) {
        const o = objs[i];
        const oy = y + 42 + i * 19;

        ctx.fillStyle = o.complete ? p.emerald : "rgba(122, 163, 181, 0.55)";
        ctx.fillText(o.complete ? "■" : "□", x + 12, oy);

        ctx.fillStyle = o.complete ? p.textPrimary : p.textSecondary;
        ctx.textAlign = "left";
        ctx.fillText(o.label, x + 26, oy);

        ctx.fillStyle = o.complete ? p.emerald : p.amber;
        ctx.textAlign = "right";
        ctx.fillText(o.current + "/" + o.target, x + w - 12, oy);
        ctx.textAlign = "left";
      }

      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.EntitiesRenderer = EntitiesRenderer;
})(window);
