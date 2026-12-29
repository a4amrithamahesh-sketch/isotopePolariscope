/* G12288 ISOTOPE POLARISCOPE — Phase 5 Vitic Polariscope Assembly Renderer */
(function (root) {
  "use strict";

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class ViticAssemblyRenderer {
    constructor(config, optics) {
      this.config = config;
      this.optics = optics;
    }

    render(ctx, state, alpha) {
      const p = this.config.PALETTE;
      const interp = Math.max(0, Math.min(1, alpha));
      const units = state.polariscopes;
      const segs = state.bridge.segments;

      // 1. Optical bench illuminator hoods & analyzer stanchions mounted per bay
      this._drawOpticalMountStacks(ctx, units, segs, p);

      // 2. Transparent glass specimens with live photoelastic stress fringes
      for (let i = 0; i < units.length; i += 1) {
        this._drawGlassSpecimen(ctx, units[i], segs[i], state.elapsedTime, interp, p);
      }

      // 3. Interactive dual-ring Polarizer + Analyzer cross-filter assemblies
      for (let i = 0; i < units.length; i += 1) {
        this._drawPolariscopeAssembly(ctx, units[i], interp, p);
      }

      // 4. Right-side live Optical Bench Inspector telemetry panel
      this._drawOpticalInspectorPanel(ctx, state, interp, p);

      // 5. Clickable bottom unit selector bar [1-5]
      this._drawUnitSelectorBar(ctx, state, interp, p);
    }

    _drawOpticalMountStacks(ctx, units, segs, p) {
      ctx.save();
      for (let i = 0; i < units.length; i += 1) {
        const u = units[i];
        const seg = segs[i];
        const railTop = seg.y - 46;
        const railBottom = seg.y + seg.height + 28;

        // Twin vertical stainless optical carrier posts flanking each glass specimen
        ctx.fillStyle = "#162839";
        ctx.fillRect(u.x - u.radius - 12, railTop, 5, railBottom - railTop);
        ctx.fillRect(u.x + u.radius + 7, railTop, 5, railBottom - railTop);

        ctx.strokeStyle = "rgba(95, 195, 230, 0.25)";
        ctx.lineWidth = 1;
        ctx.strokeRect(u.x - u.radius - 12, railTop, 5, railBottom - railTop);
        ctx.strokeRect(u.x + u.radius + 7, railTop, 5, railBottom - railTop);

        // Top collimated polarizer illuminator hood
        ctx.fillStyle = "#102030";
        ctx.strokeStyle = u.aligned ? p.emerald : "rgba(72, 185, 224, 0.38)";
        ctx.beginPath();
        ctx.roundRect(u.x - 28, railTop - 8, 56, 12, 3);
        ctx.fill();
        ctx.stroke();

        // Emitter LED slit
        ctx.fillStyle = u.quarterWaveActive ? p.violet : u.fieldMode === "DARK" ? p.cyan : p.amber;
        ctx.fillRect(u.x - 18, railTop + 2, 36, 2.5);

        // Subtle collimated downward light cone illuminating glass specimen
        const cone = ctx.createLinearGradient(0, railTop + 4, 0, seg.y + seg.height);
        const coneAlpha = 0.06 + (u.fringeClarity || 0) * 0.1;
        cone.addColorStop(0, "rgba(56, 214, 245, " + coneAlpha.toFixed(3) + ")");
        cone.addColorStop(1, "rgba(56, 214, 245, 0)");
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(u.x - 20, railTop + 4);
        ctx.lineTo(u.x + 20, railTop + 4);
        ctx.lineTo(u.x + u.radius + 4, seg.y + seg.height);
        ctx.lineTo(u.x - u.radius - 4, seg.y + seg.height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawGlassSpecimen(ctx, u, seg, t, alpha, p) {
      const gx = seg.x + 8;
      const gy = seg.y + 6;
      const gw = seg.width - 16;
      const gh = seg.height - 12;
      const cx = seg.centerX;
      const cy = seg.centerY;

      const polAng = lerp(u.prevAngle, u.angle, alpha);
      const isDark = u.fieldMode === "DARK";
      const clarity = u.fringeClarity || 0;
      const thetaRel = polAng - u.targetAngle;

      ctx.save();
      this._traceSpecimenPath(ctx, u.specimen.type, gx, gy, gw, gh, cx, cy);

      // Base borosilicate specimen optical fill (darker in dark-field crossed mode)
      const bgAlpha = isDark ? 0.58 - (u.transmission || 0) * 0.34 : 0.22 + (u.transmission || 0) * 0.24;
      ctx.fillStyle = isDark
        ? "rgba(8, 22, 36, " + bgAlpha.toFixed(3) + ")"
        : "rgba(130, 225, 250, " + bgAlpha.toFixed(3) + ")";
      ctx.fill();

      // Clip photoelastic stress fringe field inside the exact glass specimen geometry
      ctx.save();
      ctx.clip();

      const fringePower = isDark ? Math.max(0.12, clarity) : 0.28 + clarity * 0.62;
      const bandCount = 5;
      const isoclinicStrength = u.quarterWaveActive
        ? 1.0
        : 0.25 + 0.75 * Math.pow(Math.sin(2 * thetaRel + Math.PI * 0.5), 2);

      // Dual-lobe stress concentration fringes around specimen geometry features
      const lobes = this._getSpecimenStressLobes(u.specimen.type, cx, cy, gw, gh);
      for (let li = 0; li < lobes.length; li += 1) {
        const lobe = lobes[li];
        for (let b = bandCount; b >= 1; b -= 1) {
          const order = (b / bandCount) * u.specimen.retardation * (0.75 + 0.25 * Math.sin(t * 1.4 + u.id));
          const radX = (lobe.rx * b) / bandCount;
          const radY = (lobe.ry * b) / bandCount;
          const alphaBand = (0.14 + 0.36 * fringePower) * isoclinicStrength * (1 - (b - 1) * 0.14);

          ctx.strokeStyle = this.optics.sampleIsochromaticColor(order, Math.min(0.85, alphaBand));
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.ellipse(lobe.x, lobe.y, radX, radY, lobe.rot + thetaRel * 0.22, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Isoclinic dark extinction brushes (suppressed when Quarter-Wave λ/4 plate is active!)
      if (!u.quarterWaveActive && isDark) {
        const brushAlpha = 0.28 * (1 - Math.abs(Math.sin(2 * thetaRel)));
        if (brushAlpha > 0.03) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(u.isoclinicAngle || 0);
          ctx.fillStyle = "rgba(3, 8, 16, " + brushAlpha.toFixed(3) + ")";
          ctx.fillRect(-gw, -5, gw * 2, 10);
          ctx.fillRect(-5, -gh, 10, gh * 2);
          ctx.restore();
        }
      }

      ctx.restore();

      // Specimen chamfer outline
      ctx.strokeStyle = u.aligned ? p.emerald : "rgba(170, 238, 255, 0.5)";
      ctx.lineWidth = 1.2;
      this._traceSpecimenPath(ctx, u.specimen.type, gx, gy, gw, gh, cx, cy);
      ctx.stroke();

      // Corner micro-stress-hole detail for gusset & crack plates
      if (u.specimen.type === "twin-hole") {
        this._drawSpecimenHole(ctx, cx - 34, cy, 7, p);
        this._drawSpecimenHole(ctx, cx + 34, cy, 7, p);
      } else if (u.specimen.type === "center-crack") {
        ctx.strokeStyle = "rgba(255, 93, 115, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy - 2);
        ctx.lineTo(cx - 4, cy + 3);
        ctx.lineTo(cx + 8, cy - 3);
        ctx.lineTo(cx + 18, cy + 1);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawSpecimenHole(ctx, x, y, r, p) {
      ctx.fillStyle = "#06101a";
      ctx.strokeStyle = "rgba(180, 240, 255, 0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    _traceSpecimenPath(ctx, type, gx, gy, gw, gh, cx, cy) {
      ctx.beginPath();
      if (type === "notched-beam") {
        ctx.moveTo(gx, gy);
        ctx.lineTo(cx - 10, gy);
        ctx.lineTo(cx, gy + 10);
        ctx.lineTo(cx + 10, gy);
        ctx.lineTo(gx + gw, gy);
        ctx.lineTo(gx + gw, gy + gh);
        ctx.lineTo(cx + 10, gy + gh);
        ctx.lineTo(cx, gy + gh - 10);
        ctx.lineTo(cx - 10, gy + gh);
        ctx.lineTo(gx, gy + gh);
        ctx.closePath();
      } else if (type === "arch-rib") {
        ctx.moveTo(gx, gy + gh);
        ctx.lineTo(gx, gy + 10);
        ctx.quadraticCurveTo(cx, gy - 8, gx + gw, gy + 10);
        ctx.lineTo(gx + gw, gy + gh);
        ctx.lineTo(cx + 34, gy + gh);
        ctx.quadraticCurveTo(cx, gy + gh - 20, cx - 34, gy + gh);
        ctx.closePath();
      } else if (type === "stepped-truss") {
        ctx.moveTo(gx, gy + 8);
        ctx.lineTo(gx + 22, gy + 8);
        ctx.lineTo(gx + 26, gy);
        ctx.lineTo(gx + gw - 26, gy);
        ctx.lineTo(gx + gw - 22, gy + 8);
        ctx.lineTo(gx + gw, gy + 8);
        ctx.lineTo(gx + gw, gy + gh - 8);
        ctx.lineTo(gx + gw - 22, gy + gh - 8);
        ctx.lineTo(gx + gw - 26, gy + gh);
        ctx.lineTo(gx + 26, gy + gh);
        ctx.lineTo(gx + 22, gy + gh - 8);
        ctx.lineTo(gx, gy + gh - 8);
        ctx.closePath();
      } else {
        ctx.roundRect(gx, gy, gw, gh, 4);
      }
    }

    _getSpecimenStressLobes(type, cx, cy, gw, gh) {
      if (type === "twin-hole") {
        return [
          { x: cx - 34, y: cy, rx: 32, ry: 22, rot: 0.2 },
          { x: cx + 34, y: cy, rx: 32, ry: 22, rot: -0.2 }
        ];
      }
      if (type === "notched-beam") {
        return [
          { x: cx, y: cy - gh * 0.34, rx: 46, ry: 20, rot: 0 },
          { x: cx, y: cy + gh * 0.34, rx: 46, ry: 20, rot: 0 }
        ];
      }
      if (type === "center-crack") {
        return [
          { x: cx - 18, y: cy, rx: 34, ry: 24, rot: 0.35 },
          { x: cx + 18, y: cy, rx: 34, ry: 24, rot: -0.35 }
        ];
      }
      return [
        { x: cx, y: cy, rx: gw * 0.42, ry: gh * 0.44, rot: 0 }
      ];
    }

    _drawPolariscopeAssembly(ctx, u, alpha, p) {
      const polAng = lerp(u.prevAngle, u.angle, alpha);
      const anaAng = lerp(u.prevAnalyzerAngle, u.analyzerAngle, alpha);
      const tiltDeg = lerp(u.prevTiltDeg || 0, u.tiltDeg || 0, alpha);
      const tiltRad = (tiltDeg * Math.PI) / 180;
      const tiltScaleY = Math.max(0.66, Math.cos(tiltRad * 1.15));
      const r = u.radius;
      const outerR = r + 6;
      const primaryColor = u.aligned ? p.emerald : u.selected ? p.cyan : u.hovered ? p.amber : "rgba(120, 210, 240, 0.72)";

      ctx.save();
      ctx.translate(u.x, u.y);

      // Selection / alignment aura
      if (u.selected || u.aligned || u.justAlignedTimer > 0) {
        const glowR = outerR + (u.justAlignedTimer > 0 ? 18 : 9);
        const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, glowR);
        glow.addColorStop(0, u.aligned ? "rgba(57, 230, 168, 0.25)" : "rgba(56, 214, 245, 0.22)");
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Apply 3D-foreshortened elliptical gimbal tilt perspective
      ctx.save();
      ctx.scale(1, tiltScaleY);

      // 1. Outer ANALYZER stage ring (brass/amber vernier ticks)
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.strokeStyle = u.aligned ? "rgba(57, 230, 168, 0.8)" : "rgba(245, 180, 73, 0.55)";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Rotating analyzer axis lugs
      ctx.save();
      ctx.rotate(anaAng);
      ctx.strokeStyle = p.amber;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(outerR - 3, 0);
      ctx.lineTo(outerR + 6, 0);
      ctx.moveTo(-outerR + 3, 0);
      ctx.lineTo(-outerR - 6, 0);
      ctx.stroke();

      ctx.fillStyle = p.amber;
      ctx.beginPath();
      ctx.arc(outerR + 6, 0, 2.2, 0, Math.PI * 2);
      ctx.arc(-outerR - 6, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dashed analyzer cross-axis line across lens rim
      ctx.strokeStyle = "rgba(245, 180, 73, 0.42)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(-r + 4, 0);
      ctx.lineTo(r - 4, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 2. Main POLARIZER gimbal ring
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(5, 16, 26, 0.45)";
      ctx.fill();
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = u.selected || u.aligned ? 2.2 : 1.4;
      ctx.stroke();

      // Vernier degree tick ring
      ctx.strokeStyle = "rgba(180, 240, 255, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 24; i += 1) {
        const a = (i / 24) * Math.PI * 2;
        const major = i % 6 === 0;
        const r0 = r - (major ? 6 : 3);
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.stroke();

      // Target principal stress axis chevron markers
      ctx.save();
      ctx.rotate(u.targetAngle);
      ctx.fillStyle = p.emerald;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(r - 1, 0);
      ctx.lineTo(r - 6, -3.5);
      ctx.lineTo(r - 6, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r + 1, 0);
      ctx.lineTo(-r + 6, -3.5);
      ctx.lineTo(-r + 6, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 3. Rotatable POLARIZER optical cross-filter grating
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
      ctx.clip();
      ctx.rotate(polAng);

      // Parallel polarizing grating lines (semi-transparent so stress fringes shine through!)
      ctx.strokeStyle = u.aligned ? "rgba(130, 255, 212, 0.34)" : "rgba(165, 238, 255, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gy = -r; gy <= r; gy += 7) {
        ctx.moveTo(-r, gy);
        ctx.lineTo(r, gy);
      }
      ctx.stroke();

      // Principal polarizer optical axis bar
      ctx.strokeStyle = u.aligned ? p.emerald : p.cyan;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r + 7, 0);
      ctx.lineTo(r - 7, 0);
      ctx.stroke();

      // Orthogonal cross tick
      ctx.strokeStyle = "rgba(217, 241, 248, 0.48)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(0, 9);
      ctx.stroke();

      ctx.restore();

      // Quarter-wave λ/4 violet ring accent when engaged
      if (u.quarterWaveActive) {
        ctx.beginPath();
        ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(157, 126, 255, 0.75)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // End tilted gimbal perspective transform
      ctx.restore();

      // Side tilt arc indicator showing current pitch vs target inclination
      const arcX = outerR + 14;
      const maxT = this.config.POLARISCOPES.maxTiltDeg || 35;
      ctx.strokeStyle = "rgba(120, 180, 210, 0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(arcX, -18);
      ctx.lineTo(arcX, 18);
      ctx.stroke();

      const targetY = -(u.targetTiltDeg / maxT) * 16;
      const currentY = -(tiltDeg / maxT) * 16;
      ctx.fillStyle = p.emerald;
      ctx.fillRect(arcX - 3, targetY - 1, 6, 2);
      ctx.fillStyle = Math.abs(tiltDeg - u.targetTiltDeg) <= 5.5 ? p.emerald : p.amber;
      ctx.beginPath();
      ctx.arc(arcX, currentY, 3, 0, Math.PI * 2);
      ctx.fill();

      // Labels above hood & below deck slab
      ctx.textAlign = "center";
      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = u.aligned ? p.emerald : p.textPrimary;
      const modeTag = u.fieldMode === "DARK" ? "DF" : "BF";
      const qwpTag = u.quarterWaveActive ? " λ/4" : "";
      ctx.fillText(u.code + " [" + modeTag + qwpTag + "]" + (u.aligned ? " ✓" : ""), 0, -outerR - 18);

      const pDeg = String(Math.round(this.optics.normalizeAngleDeg180(polAng))).padStart(3, "0");
      const aDeg = String(Math.round(this.optics.normalizeAngleDeg180(anaAng))).padStart(3, "0");
      const tStr = (tiltDeg >= 0 ? "+" : "") + tiltDeg.toFixed(0) + "°";
      ctx.font = '600 8.5px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = u.aligned ? p.emerald : p.textSecondary;
      ctx.fillText("P:" + pDeg + " A:" + aDeg + " T:" + tStr, 0, outerR + 26);

      ctx.restore();
    }

    _drawOpticalInspectorPanel(ctx, state, alpha, p) {
      const u = state.polariscopes[state.player.activeUnitId];
      if (!u) return;

      const x = this.config.WORLD_WIDTH - 284;
      const y = 44;
      const w = 258;
      const h = 148;

      const polAng = lerp(u.prevAngle, u.angle, alpha);
      const anaAng = lerp(u.prevAnalyzerAngle, u.analyzerAngle, alpha);
      const tiltDeg = lerp(u.prevTiltDeg || 0, u.tiltDeg || 0, alpha);
      const pDeg = Math.round(this.optics.normalizeAngleDeg180(polAng));
      const aDeg = Math.round(this.optics.normalizeAngleDeg180(anaAng));
      const crossDeg = Math.round(u.crossAngleDeg || 0);
      const transPct = Math.round((u.transmission || 0) * 100);
      const clarityPct = Math.round((u.fringeClarity || 0) * 100);
      const fineActive = root.PolariscopeApp && root.PolariscopeApp.inputController && root.PolariscopeApp.inputController.keys.fine;

      ctx.save();
      ctx.fillStyle = "rgba(6, 15, 24, 0.84)";
      ctx.strokeStyle = u.aligned ? p.emerald : "rgba(56, 214, 245, 0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 4);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 10px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = u.aligned ? p.emerald : p.cyan;
      ctx.textAlign = "left";
      ctx.fillText(
        "VITIC OPTICS • " + u.code + (fineActive ? " [FINE]" : ""),
        x + 12,
        y + 18
      );

      ctx.strokeStyle = "rgba(56, 214, 245, 0.16)";
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 25);
      ctx.lineTo(x + w - 10, y + 25);
      ctx.stroke();

      // Left column telemetry lines
      const tStr = (tiltDeg >= 0 ? "+" : "") + tiltDeg.toFixed(1) + "°";
      const targetTStr = (u.targetTiltDeg >= 0 ? "+" : "") + u.targetTiltDeg + "°";
      ctx.font = '500 9.5px "Cascadia Mono", Consolas, monospace';
      const rows = [
        ["SPECIMEN", u.specimen.label, p.textPrimary],
        ["POL / ANA", pDeg + "° / " + aDeg + "°", p.cyan],
        ["TILT / TGT", tStr + " / " + targetTStr, Math.abs(tiltDeg - u.targetTiltDeg) <= 5.5 ? p.emerald : p.amber],
        ["CROSS Δθ", crossDeg + "° (" + u.fieldMode + ")", p.amber],
        ["PATH / T", (u.pathFactor || 1).toFixed(2) + "× | " + transPct + "%", p.textPrimary],
        ["RETARD.", (u.retardationNm || 0) + " nm", u.aligned ? p.emerald : p.violet]
      ];

      for (let i = 0; i < rows.length; i += 1) {
        const ry = y + 41 + i * 16;
        ctx.fillStyle = p.textMuted;
        ctx.textAlign = "left";
        ctx.fillText(rows[i][0], x + 12, ry);
        ctx.fillStyle = rows[i][2];
        ctx.fillText(rows[i][1], x + 78, ry);
      }

      // Live mini polarization cross-filter vector scope on the right
      const sx = x + w - 42;
      const sy = y + 72;
      const sr = 28;
      ctx.fillStyle = "rgba(3, 10, 18, 0.9)";
      ctx.strokeStyle = "rgba(120, 210, 240, 0.3)";
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Target axis
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(u.targetAngle);
      ctx.strokeStyle = "rgba(57, 230, 168, 0.45)";
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(-sr + 4, 0);
      ctx.lineTo(sr - 4, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Polarizer vector (cyan)
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(polAng);
      ctx.strokeStyle = p.cyan;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-sr + 5, 0);
      ctx.lineTo(sr - 5, 0);
      ctx.stroke();
      ctx.restore();

      // Analyzer vector (amber)
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(anaAng);
      ctx.strokeStyle = p.amber;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-sr + 5, 0);
      ctx.lineTo(sr - 5, 0);
      ctx.stroke();
      ctx.restore();

      // Contrast clarity micro-bar across panel bottom
      ctx.fillStyle = "#122638";
      ctx.fillRect(x + 12, y + h - 13, w - 24, 5);
      ctx.fillStyle = u.aligned ? p.emerald : p.cyan;
      ctx.fillRect(x + 12, y + h - 13, Math.round((w - 24) * (clarityPct / 100)), 5);

      ctx.restore();
    }

    _drawUnitSelectorBar(ctx, state, alpha, p) {
      const units = state.polariscopes;
      const count = units.length;
      const pillW = 118;
      const pillH = 38;
      const gap = 14;
      const totalW = count * pillW + (count - 1) * gap;
      const startX = (this.config.WORLD_WIDTH - totalW) * 0.5;
      const startY = 618;

      ctx.save();
      for (let i = 0; i < count; i += 1) {
        const u = units[i];
        const px = startX + i * (pillW + gap);
        const polDeg = Math.round(this.optics.normalizeAngleDeg180(lerp(u.prevAngle, u.angle, alpha)));
        const anaDeg = Math.round(this.optics.normalizeAngleDeg180(lerp(u.prevAnalyzerAngle, u.analyzerAngle, alpha)));
        const tiltDeg = lerp(u.prevTiltDeg || 0, u.tiltDeg || 0, alpha);
        const border = u.aligned ? p.emerald : u.selected ? p.cyan : "rgba(72, 185, 224, 0.25)";

        ctx.fillStyle = u.selected ? "rgba(14, 38, 56, 0.92)" : "rgba(6, 15, 24, 0.82)";
        ctx.strokeStyle = border;
        ctx.lineWidth = u.selected ? 1.8 : 1;
        ctx.beginPath();
        ctx.roundRect(px, startY, pillW, pillH, 4);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.font = '700 9.5px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = u.aligned ? p.emerald : u.selected ? p.cyan : p.textPrimary;
        ctx.fillText("[" + (i + 1) + "] " + u.code + (u.aligned ? " ✓" : ""), px + 9, startY + 14);

        ctx.font = '500 8.5px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = p.textSecondary;
        const tStr = (tiltDeg >= 0 ? "+" : "") + Math.round(tiltDeg) + "°";
        ctx.fillText("P" + polDeg + "° A" + anaDeg + "° T" + tStr, px + 9, startY + 29);

        // Mini alignment fill strip along pill bottom
        ctx.fillStyle = "#102436";
        ctx.fillRect(px + 2, startY + pillH - 3, pillW - 4, 2);
        ctx.fillStyle = u.aligned ? p.emerald : p.cyan;
        ctx.fillRect(px + 2, startY + pillH - 3, Math.round((pillW - 4) * (u.alignment || 0)), 2);
      }
      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.ViticAssemblyRenderer = ViticAssemblyRenderer;
})(window);
