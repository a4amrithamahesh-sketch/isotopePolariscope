/* G12288 ISOTOPE POLARISCOPE — Phase 7 Polarized Light Ray Renderer */
(function (root) {
  "use strict";

  class LightRayRenderer {
    constructor(config, optics) {
      this.config = config;
      this.optics = optics;
    }

    render(ctx, state) {
      const mode = state.lightPath.visMode || "FULL";
      if (mode === "OFF") {
        return;
      }

      const p = this.config.PALETTE;
      const t = state.elapsedTime;
      const isFull = mode === "FULL";

      ctx.save();
      this._drawEmitterArcSource(ctx, state, t, p);
      if (isFull) {
        this._drawVerticalProbeRays(ctx, state, t, p);
      }
      this._drawHorizontalMainRays(ctx, state, t, isFull, p);
      this._drawReceiverFluxGlow(ctx, state, t, p);
      ctx.restore();
    }

    _drawEmitterArcSource(ctx, state, t, p) {
      const b = this.config.BRIDGE;
      const sy = b.deckY + b.deckHeight * 0.5;
      const sx = b.startX;
      const pulse = 0.8 + Math.sin(t * 5.2) * 0.2;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const flare = ctx.createRadialGradient(sx, sy, 2, sx, sy, 48);
      flare.addColorStop(0, "rgba(220, 252, 255, " + (0.65 * pulse).toFixed(3) + ")");
      flare.addColorStop(0.35, "rgba(56, 214, 245, " + (0.3 * pulse).toFixed(3) + ")");
      flare.addColorStop(1, "rgba(56, 214, 245, 0)");
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(sx, sy, 48, 0, Math.PI * 2);
      ctx.fill();

      // Unpolarized isotope collimation slit rays fanning tightly into BG-01
      for (let i = -2; i <= 2; i += 1) {
        ctx.strokeStyle = "rgba(180, 245, 255, " + (0.28 * pulse).toFixed(3) + ")";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(sx - 4, sy + i * 6);
        ctx.lineTo(sx + 10, sy + i * 10);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawVerticalProbeRays(ctx, state, t, p) {
      const probes = state.lightPath.probeRays;
      if (!probes || probes.length === 0) return;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < probes.length; i += 1) {
        const pr = probes[i];
        const a = Math.min(0.68, pr.intensity * 0.56);
        const col = pr.aligned
          ? "rgba(57, 230, 168, " + a.toFixed(3) + ")"
          : this.optics.sampleIsochromaticColor(pr.order, a);

        // Hood -> glass specimen top (incident polarized ray)
        ctx.strokeStyle = "rgba(110, 232, 255, " + (a * 0.65).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pr.x0, pr.hoodY);
        ctx.lineTo(pr.x0, pr.specTopY);
        ctx.stroke();

        // Inside glass specimen: refracted ordinary (o) & extraordinary (e) split rays
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(pr.x0, pr.specTopY);
        ctx.lineTo(pr.exitX - pr.split * 0.5, pr.specBotY);
        ctx.stroke();

        ctx.strokeStyle = "rgba(245, 180, 73, " + (a * 0.52).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pr.x0, pr.specTopY);
        ctx.lineTo(pr.exitX + pr.split * 0.5, pr.specBotY);
        ctx.stroke();

        // Specimen bottom -> photodiode detector bar
        ctx.strokeStyle = col;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pr.exitX, pr.specBotY);
        ctx.lineTo(pr.exitX, pr.sensorY);
        ctx.stroke();

        // Tiny glowing photodiode impact dot beneath bridge slab
        const pulse = 0.7 + 0.3 * Math.sin(t * 4 + i * 0.9);
        ctx.fillStyle = pr.aligned ? p.emerald : p.cyan;
        ctx.globalAlpha = a * pulse * 1.1;
        ctx.beginPath();
        ctx.arc(pr.exitX, pr.sensorY, pr.aligned ? 2.4 : 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    _drawHorizontalMainRays(ctx, state, t, isFull, p) {
      const rays = state.lightPath.horizontalRays;
      if (!rays || rays.length === 0) return;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (let ri = 0; ri < rays.length; ri += 1) {
        const ray = rays[ri];
        const isCenter = ri === Math.floor(rays.length / 2);
        const segs = ray.segments;

        for (let si = 0; si < segs.length; si += 1) {
          const s = segs[si];
          const baseAlpha = s.intensity * (isCenter ? 0.65 : 0.38);

          if (s.kind === "specimen" && isFull) {
            // Ordinary (o-ray) refracted path colored by photoelastic interference order
            ctx.strokeStyle = this.optics.sampleIsochromaticColor(s.order, baseAlpha * 0.55);
            ctx.lineWidth = isCenter ? 4.4 : 2.6;
            ctx.beginPath();
            ctx.moveTo(s.x0, s.y0 - s.split * 0.35);
            ctx.lineTo(s.x1, s.y1 - s.split * 0.35);
            ctx.stroke();

            ctx.strokeStyle = s.aligned
              ? "rgba(180, 255, 224, " + Math.min(0.95, baseAlpha * 1.15).toFixed(3) + ")"
              : "rgba(165, 238, 255, " + Math.min(0.9, baseAlpha).toFixed(3) + ")";
            ctx.lineWidth = isCenter ? 1.6 : 1.05;
            ctx.beginPath();
            ctx.moveTo(s.x0, s.y0 - s.split * 0.35);
            ctx.lineTo(s.x1, s.y1 - s.split * 0.35);
            ctx.stroke();

            // Extraordinary (e-ray) shifted birefringent companion ray (amber/violet)
            ctx.strokeStyle = "rgba(245, 180, 73, " + (baseAlpha * 0.62).toFixed(3) + ")";
            ctx.lineWidth = isCenter ? 1.4 : 0.9;
            ctx.beginPath();
            ctx.moveTo(s.x0, s.y0 + s.split * 0.35);
            ctx.lineTo(s.x1, s.y1 + s.split * 0.35);
            ctx.stroke();

            // Polarization vector oscillation ticks along center ray
            if (isCenter) {
              const tickCount = 4;
              for (let k = 1; k <= tickCount; k += 1) {
                const frac = k / (tickCount + 1);
                const tx = s.x0 + (s.x1 - s.x0) * frac;
                const ty = s.y0 + (s.y1 - s.y0) * frac;
                const osc = Math.sin(t * 9 - k * 1.3 - si) * 5.5;
                const dx = Math.sin(s.polAngle) * osc;
                const dy = Math.cos(s.polAngle) * osc;

                ctx.strokeStyle = "rgba(220, 252, 255, " + (baseAlpha * 0.5).toFixed(3) + ")";
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(tx - dx, ty - dy);
                ctx.lineTo(tx + dx, ty + dy);
                ctx.stroke();
              }
            }
          } else {
            // Free-space air or receiver segment
            const rayColor = s.kind === "receiver"
              ? "rgba(57, 230, 168, " + (baseAlpha * 0.85).toFixed(3) + ")"
              : "rgba(56, 214, 245, " + (baseAlpha * 0.52).toFixed(3) + ")";

            // Soft bloom halo
            ctx.strokeStyle = rayColor;
            ctx.lineWidth = isCenter ? 3.8 : 2.1;
            ctx.beginPath();
            ctx.moveTo(s.x0, s.y0);
            ctx.lineTo(s.x1, s.y1);
            ctx.stroke();

            // Crisp optical core
            ctx.strokeStyle = "rgba(225, 252, 255, " + (baseAlpha * 0.78).toFixed(3) + ")";
            ctx.lineWidth = isCenter ? 1.25 : 0.85;
            ctx.beginPath();
            ctx.moveTo(s.x0, s.y0);
            ctx.lineTo(s.x1, s.y1);
            ctx.stroke();
          }
        }
      }

      ctx.restore();
    }

    _drawReceiverFluxGlow(ctx, state, t, p) {
      const b = this.config.BRIDGE;
      const rx = b.endX;
      const ry = b.deckY + b.deckHeight * 0.5;
      const flux = Math.max(0.15, Math.min(1, state.lightPath.receiverFlux || 0));
      const pulse = 0.85 + Math.sin(t * 4.2) * 0.15;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const glowR = 26 + flux * 34;
      const grad = ctx.createRadialGradient(rx, ry, 2, rx, ry, glowR);
      grad.addColorStop(0, "rgba(180, 255, 224, " + (0.68 * flux * pulse).toFixed(3) + ")");
      grad.addColorStop(0.45, "rgba(57, 230, 168, " + (0.34 * flux * pulse).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(57, 230, 168, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(rx, ry, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Tiny receiver flux readout etched beside RX-ANAL pier
      ctx.save();
      ctx.textAlign = "left";
      ctx.font = '700 8.5px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = flux > 0.65 ? p.emerald : p.cyan;
      ctx.fillText("RX " + Math.round(flux * 100) + "%", rx + 10, b.deckY + b.deckHeight + 34);
      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.LightRayRenderer = LightRayRenderer;
})(window);
