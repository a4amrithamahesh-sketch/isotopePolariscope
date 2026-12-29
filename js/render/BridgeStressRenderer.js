/* G12288 ISOTOPE POLARISCOPE — Phase 9 Transparent Glass Bridge Stress Overlay Renderer */
(function (root) {
  "use strict";

  class BridgeStressRenderer {
    constructor(config, optics) {
      this.config = config;
      this.optics = optics;
    }

    render(ctx, state) {
      const sd = state.stressDetection;
      if (!sd || !sd.bays || sd.bays.length === 0) return;

      const p = this.config.PALETTE;
      const t = state.elapsedTime;
      const segs = state.bridge.segments;

      this._drawInterferenceLines(ctx, state, sd, segs, t, p);
      this._drawStressFaultLines(ctx, sd, segs, t, p);
      this._drawJointContinuity(ctx, sd, segs, t, p);
      this._drawBottomStressHeatStrip(ctx, sd, segs, p);
      this._drawStressDiagnosticsWidget(ctx, sd, p);
    }

    _statusColor(status, p) {
      if (status === "CRITICAL") return p.danger;
      if (status === "ELEVATED") return p.amber;
      if (status === "NOMINAL") return p.emerald;
      if (status === "PARTIAL") return p.cyan;
      return "rgba(122, 163, 181, 0.45)";
    }

    _drawInterferenceLines(ctx, state, sd, segs, t, p) {
      ctx.save();
      for (let i = 0; i < sd.bays.length; i += 1) {
        const bay = sd.bays[i];
        const seg = segs[i];
        const u = state.polariscopes[i];
        const vis = bay.visibility;
        if (vis < 0.14) continue;

        ctx.save();
        ctx.beginPath();
        ctx.rect(seg.x + 8, seg.y + 6, seg.width - 16, seg.height - 12);
        ctx.clip();

        // Harmonic standing-wave interference lines warping with filter misalignment
        const lineCount = 4;
        const mismatch = bay.fringeMismatch;
        const waveAmp = 2.5 + mismatch * 11;
        const freq = 0.06 + (Math.abs(u.tiltDeg || 0) * 0.0022);
        const speed = 1.4 + mismatch * 3.8;

        for (let k = 0; k < lineCount; k += 1) {
          const baseY = seg.y + 12 + (k / (lineCount - 1)) * (seg.height - 24);
          const alpha = (0.14 + vis * 0.42) * (k % 2 === 0 ? 1 : 0.72);
          ctx.strokeStyle = this.optics.sampleIsochromaticColor(
            0.5 + k * 0.65 + bay.trueStress * 0.85,
            alpha
          );
          ctx.lineWidth = bay.faultRevealed ? 1.4 : 1.0;

          ctx.beginPath();
          for (let x = seg.x + 8; x <= seg.x + seg.width - 8; x += 6) {
            const localX = x - seg.centerX;
            const envelope = Math.cos((localX / (seg.width * 0.5)) * Math.PI * 0.42);
            const y = baseY + Math.sin(localX * freq + t * speed + k * 1.4 + u.angle) * waveAmp * envelope;
            if (x === seg.x + 8) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    _drawStressFaultLines(ctx, sd, segs, t, p) {
      ctx.save();
      for (let i = 0; i < sd.bays.length; i += 1) {
        const bay = sd.bays[i];
        const seg = segs[i];
        const col = this._statusColor(bay.status, p);
        const pulse = 0.72 + 0.28 * Math.sin(t * (bay.status === "CRITICAL" ? 6.5 : 3.2) + i);
        const lineAlpha = Math.min(0.95, 0.08 + bay.visibility * 0.85 * pulse);

        ctx.strokeStyle = col;
        ctx.globalAlpha = lineAlpha;
        ctx.lineWidth = bay.faultRevealed ? 1.8 : 1.1;
        ctx.setLineDash(bay.faultRevealed ? [] : [5, 5]);

        for (let fi = 0; fi < bay.faultLines.length; fi += 1) {
          const poly = bay.faultLines[fi];
          ctx.beginPath();
          for (let pi = 0; pi < poly.length; pi += 1) {
            if (pi === 0) ctx.moveTo(poly[pi].x, poly[pi].y);
            else ctx.lineTo(poly[pi].x, poly[pi].y);
          }
          ctx.stroke();
        }

        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        // Stress peak readout badge etched on lower glass margin when sufficiently revealed
        if (bay.visibility >= 0.45) {
          ctx.textAlign = "center";
          ctx.font = '700 8px "Cascadia Mono", Consolas, monospace';
          ctx.fillStyle = col;
          ctx.fillText(
            bay.detectedMPa + " MPa" + (bay.faultRevealed ? " • " + bay.status : ""),
            seg.centerX,
            seg.y + seg.height + 24
          );
        }
      }
      ctx.restore();
    }

    _drawJointContinuity(ctx, sd, segs, t, p) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < sd.bays.length - 1; i += 1) {
        const bay = sd.bays[i];
        if (!bay.jointLinkedNext) continue;

        const segA = segs[i];
        const jx = segA.x + segA.width;
        const jy = segA.centerY;
        const pulse = 0.65 + 0.35 * Math.sin(t * 4.5 + i);

        ctx.strokeStyle = "rgba(57, 230, 168, " + (0.65 * pulse).toFixed(3) + ")";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(jx - 16, jy);
        ctx.lineTo(jx + 16, jy);
        ctx.stroke();

        ctx.fillStyle = p.emerald;
        ctx.beginPath();
        ctx.arc(jx, jy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawBottomStressHeatStrip(ctx, sd, segs, p) {
      const b = this.config.BRIDGE;
      const sy = b.deckY + b.deckHeight + b.thickness - 3;

      ctx.save();
      for (let i = 0; i < sd.bays.length; i += 1) {
        const bay = sd.bays[i];
        const seg = segs[i];
        const col = this._statusColor(bay.status, p);

        ctx.fillStyle = "rgba(8, 20, 30, 0.8)";
        ctx.fillRect(seg.x + 6, sy, seg.width - 12, 3);

        ctx.fillStyle = col;
        ctx.globalAlpha = 0.3 + bay.visibility * 0.7;
        ctx.fillRect(seg.x + 6, sy, (seg.width - 12) * bay.visibility, 3);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    _drawStressDiagnosticsWidget(ctx, sd, p) {
      const x = 26;
      const y = 166;
      const w = 236;
      const h = 68;

      ctx.save();
      ctx.fillStyle = "rgba(6, 15, 24, 0.82)";
      ctx.strokeStyle = sd.detectedFaults === sd.totalFaults ? p.emerald : "rgba(56, 214, 245, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 4);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.font = '700 9.5px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = p.cyan;
      ctx.fillText("BRIDGE STRESS SCAN", x + 12, y + 17);

      ctx.textAlign = "right";
      ctx.fillStyle = sd.coveragePct >= 80 ? p.emerald : p.amber;
      ctx.fillText(sd.coveragePct + "%  (" + sd.detectedFaults + "/" + sd.totalFaults + ")", x + w - 12, y + 17);

      // Mini 5-bay revealed stress bar graph
      const barStartX = x + 12;
      const barW = 36;
      const barGap = 8;
      const barBaseY = y + h - 14;
      const maxH = 26;

      for (let i = 0; i < sd.bays.length; i += 1) {
        const bay = sd.bays[i];
        const bx = barStartX + i * (barW + barGap);
        const col = this._statusColor(bay.status, p);

        ctx.fillStyle = "#102232";
        ctx.fillRect(bx, barBaseY - maxH, barW, maxH);

        const fillH = Math.max(3, Math.round(maxH * bay.trueStress * bay.visibility));
        ctx.fillStyle = col;
        ctx.fillRect(bx, barBaseY - fillH, barW, fillH);

        ctx.textAlign = "center";
        ctx.font = '600 7.5px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = p.textSecondary;
        ctx.fillText("0" + (i + 1), bx + barW * 0.5, y + h - 4);
      }

      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.BridgeStressRenderer = BridgeStressRenderer;
})(window);
