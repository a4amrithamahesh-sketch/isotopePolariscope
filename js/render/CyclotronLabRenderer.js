/* G12288 ISOTOPE POLARISCOPE — Phase 2 Cyclotron Containment Lab Renderer */
(function (root) {
  "use strict";

  class CyclotronLabRenderer {
    constructor(config) {
      this.config = config;
    }

    render(ctx, state) {
      const p = this.config.PALETTE;
      const t = state.elapsedTime;

      this._drawChamberArchitecture(ctx, p);
      this._drawVolumetricLightCones(ctx, t, p);
      this._drawOverheadGantry(ctx, t, p);
      this._drawPowerConduits(ctx, t, p);
      this._drawCyclotronContainmentRings(ctx, state, p);
      this._drawEquipmentLeftBay(ctx, t, p);
      this._drawEquipmentRightBay(ctx, t, p);
      this._drawLowerPlatform(ctx, t, p);
      this._drawBridgeSupportStructure(ctx, p);
      this._drawTransparentGlassBridge(ctx, state, p);
      this._drawBridgeAbutments(ctx, t, p);
      this._drawOpticalBeamPreview(ctx, state, p);
      this._drawAmbientParticles(ctx, state, p);
      this._drawChamberVignette(ctx);
    }

    _drawChamberArchitecture(ctx, p) {
      const w = this.config.WORLD_WIDTH;
      const h = this.config.WORLD_HEIGHT;
      const floorY = this.config.LAB.floorY;

      // Recessed rear bulkhead panels
      ctx.save();
      ctx.fillStyle = "rgba(8, 18, 28, 0.72)";
      ctx.fillRect(0, 62, w, floorY - 62);

      // Angled chamber side walls (subtle perspective depth)
      ctx.fillStyle = p.wallBase;
      ctx.beginPath();
      ctx.moveTo(0, 62);
      ctx.lineTo(148, 118);
      ctx.lineTo(148, floorY);
      ctx.lineTo(0, floorY + 26);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w, 62);
      ctx.lineTo(w - 148, 118);
      ctx.lineTo(w - 148, floorY);
      ctx.lineTo(w, floorY + 26);
      ctx.closePath();
      ctx.fill();

      // Rear structural vault ribs
      const ribPositions = [180, 295, 410, 870, 985, 1100];
      for (let i = 0; i < ribPositions.length; i += 1) {
        const rx = ribPositions[i];
        const grad = ctx.createLinearGradient(rx - 14, 0, rx + 14, 0);
        grad.addColorStop(0, "rgba(6, 14, 22, 0.9)");
        grad.addColorStop(0.5, "rgba(24, 48, 70, 0.65)");
        grad.addColorStop(1, "rgba(6, 14, 22, 0.9)");
        ctx.fillStyle = grad;
        ctx.fillRect(rx - 12, 86, 24, floorY - 86);

        ctx.strokeStyle = "rgba(56, 214, 245, 0.08)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx - 12, 86);
        ctx.lineTo(rx - 12, floorY);
        ctx.moveTo(rx + 12, 86);
        ctx.lineTo(rx + 12, floorY);
        ctx.stroke();
      }

      // Upper acoustic / radiation shielding soffit
      const topGrad = ctx.createLinearGradient(0, 0, 0, 98);
      topGrad.addColorStop(0, "#050b12");
      topGrad.addColorStop(1, "#0d1b29");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, w, 86);

      ctx.strokeStyle = "rgba(56, 214, 245, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 86.5);
      ctx.lineTo(w, 86.5);
      ctx.stroke();

      // Rear observation window bands (dark armored glass)
      ctx.fillStyle = "rgba(18, 42, 62, 0.28)";
      ctx.strokeStyle = "rgba(72, 185, 224, 0.14)";
      const windows = [
        [204, 152, 168, 56],
        [908, 152, 168, 56]
      ];
      for (let i = 0; i < windows.length; i += 1) {
        const [wx, wy, ww, wh] = windows[i];
        ctx.fillRect(wx, wy, ww, wh);
        ctx.strokeRect(wx, wy, ww, wh);

        // Diagonal mullion & subtle reflection
        ctx.beginPath();
        ctx.moveTo(wx + ww * 0.5, wy);
        ctx.lineTo(wx + ww * 0.5, wy + wh);
        ctx.moveTo(wx + 12, wy + wh);
        ctx.lineTo(wx + 42, wy);
        ctx.strokeStyle = "rgba(120, 220, 250, 0.08)";
        ctx.stroke();
        ctx.strokeStyle = "rgba(72, 185, 224, 0.14)";
      }

      // Lower pit darkness below deck
      const pitGrad = ctx.createLinearGradient(0, floorY, 0, h);
      pitGrad.addColorStop(0, "#0b1824");
      pitGrad.addColorStop(0.45, "#071019");
      pitGrad.addColorStop(1, "#04080e");
      ctx.fillStyle = pitGrad;
      ctx.fillRect(0, floorY, w, h - floorY);

      ctx.restore();
    }

    _drawVolumetricLightCones(ctx, t, p) {
      const lamps = [340, 640, 940];
      ctx.save();
      for (let i = 0; i < lamps.length; i += 1) {
        const lx = lamps[i];
        const flicker = 0.94 + Math.sin(t * 1.4 + i * 2.1) * 0.06;
        const spreadTop = i === 1 ? 36 : 22;
        const spreadBottom = i === 1 ? 260 : 175;
        const coneGrad = ctx.createLinearGradient(lx, 108, lx, 520);
        coneGrad.addColorStop(0, "rgba(56, 214, 245, " + (0.095 * flicker).toFixed(3) + ")");
        coneGrad.addColorStop(0.55, "rgba(56, 214, 245, " + (0.032 * flicker).toFixed(3) + ")");
        coneGrad.addColorStop(1, "rgba(56, 214, 245, 0)");

        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(lx - spreadTop, 112);
        ctx.lineTo(lx + spreadTop, 112);
        ctx.lineTo(lx + spreadBottom, 520);
        ctx.lineTo(lx - spreadBottom, 520);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawOverheadGantry(ctx, t, p) {
      const y = this.config.LAB.gantryY;
      const w = this.config.WORLD_WIDTH;

      ctx.save();
      // Main overhead rail truss
      ctx.fillStyle = "#112131";
      ctx.fillRect(110, y - 10, w - 220, 16);
      ctx.strokeStyle = "rgba(84, 178, 214, 0.28)";
      ctx.lineWidth = 1;
      ctx.strokeRect(110, y - 10, w - 220, 16);

      // Diagonal truss webbing
      ctx.strokeStyle = "rgba(56, 214, 245, 0.14)";
      ctx.beginPath();
      for (let x = 122; x < w - 132; x += 28) {
        ctx.moveTo(x, y + 6);
        ctx.lineTo(x + 14, y - 10);
        ctx.lineTo(x + 28, y + 6);
      }
      ctx.stroke();

      // Suspended optical lamp pods & telemetry sensors
      const pods = [340, 490, 640, 790, 940];
      for (let i = 0; i < pods.length; i += 1) {
        const px = pods[i];
        const isMain = i === 0 || i === 2 || i === 4;
        ctx.fillStyle = "#182c40";
        ctx.fillRect(px - (isMain ? 28 : 16), y + 6, isMain ? 56 : 32, 10);
        ctx.strokeStyle = "rgba(120, 215, 245, 0.35)";
        ctx.strokeRect(px - (isMain ? 28 : 16), y + 6, isMain ? 56 : 32, 10);

        if (isMain) {
          ctx.fillStyle = "rgba(145, 238, 255, 0.85)";
          ctx.fillRect(px - 22, y + 14, 44, 3);
        } else {
          const blink = Math.sin(t * 2.5 + i * 1.9) > 0.2;
          ctx.fillStyle = blink ? p.amber : "rgba(245, 180, 73, 0.25)";
          ctx.beginPath();
          ctx.arc(px, y + 12, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Support hanger rods from ceiling
      ctx.fillStyle = "#142638";
      const hangers = [190, 430, 850, 1090];
      for (let i = 0; i < hangers.length; i += 1) {
        ctx.fillRect(hangers[i] - 4, 86, 8, y - 96);
      }
      ctx.restore();
    }

    _drawPowerConduits(ctx, t, p) {
      const flowOffset = -(t * 48) % 32;
      ctx.save();

      // Rear horizontal cryogenic & high-voltage manifolds feeding the cyclotron
      const pipes = [
        { y: 246, color: "rgba(56, 214, 245, 0.35)", width: 4 },
        { y: 262, color: "rgba(245, 180, 73, 0.28)", width: 3 },
        { y: 468, color: "rgba(31, 168, 158, 0.38)", width: 4 },
        { y: 482, color: "rgba(56, 214, 245, 0.25)", width: 3 }
      ];

      for (let i = 0; i < pipes.length; i += 1) {
        const pipe = pipes[i];
        ctx.strokeStyle = "#17293b";
        ctx.lineWidth = pipe.width + 4;
        ctx.beginPath();
        ctx.moveTo(148, pipe.y);
        ctx.lineTo(1132, pipe.y);
        ctx.stroke();

        ctx.strokeStyle = pipe.color;
        ctx.lineWidth = pipe.width * 0.65;
        ctx.setLineDash([12, 20]);
        ctx.lineDashOffset = i % 2 === 0 ? flowOffset : -flowOffset;
        ctx.beginPath();
        ctx.moveTo(148, pipe.y);
        ctx.lineTo(1132, pipe.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
    }

    _drawCyclotronContainmentRings(ctx, state, p) {
      const cx = this.config.LAB.ringCenterX;
      const cy = this.config.LAB.ringCenterY;
      const r = this.config.LAB.ringRadii;
      const t = state.elapsedTime;
      const pulse = 0.72 + Math.sin(t * 2.2) * 0.2;

      ctx.save();
      ctx.translate(cx, cy);

      // Deep core chamber halo
      const halo = ctx.createRadialGradient(0, 0, r.coreAperture * 0.2, 0, 0, r.casingOuter + 52);
      halo.addColorStop(0, "rgba(28, 130, 170, 0.24)");
      halo.addColorStop(0.55, "rgba(18, 86, 124, 0.14)");
      halo.addColorStop(0.85, "rgba(56, 214, 245, 0.08)");
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r.casingOuter + 52, 0, Math.PI * 2);
      ctx.fill();

      // Massive outer containment mounting brackets (4 cardinal struts)
      ctx.fillStyle = "#122232";
      ctx.strokeStyle = "rgba(86, 175, 210, 0.26)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i += 1) {
        ctx.save();
        ctx.rotate(i * (Math.PI * 0.5) + Math.PI * 0.25);
        ctx.beginPath();
        ctx.roundRect(-24, r.casingInner - 4, 48, 56, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Outer heavy steel torus casing
      ctx.beginPath();
      ctx.arc(0, 0, (r.casingOuter + r.casingInner) * 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = "#182c3f";
      ctx.lineWidth = r.casingOuter - r.casingInner;
      ctx.stroke();

      // Beveled steel casing rims
      ctx.beginPath();
      ctx.arc(0, 0, r.casingOuter, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(95, 185, 220, 0.34)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r.casingInner, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(56, 214, 245, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Segmented superconducting copper/gold magnet coils (12 radial packs)
      const coilCount = 12;
      for (let i = 0; i < coilCount; i += 1) {
        const angle = (i / coilCount) * Math.PI * 2;
        ctx.save();
        ctx.rotate(angle);

        ctx.fillStyle = "#2b1f16";
        ctx.strokeStyle = "rgba(245, 180, 73, 0.45)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-14, r.casingInner - 18, 28, 34, 3);
        ctx.fill();
        ctx.stroke();

        // Copper winding bands
        ctx.fillStyle = "rgba(184, 116, 57, 0.85)";
        ctx.fillRect(-10, r.casingInner - 13, 20, 4);
        ctx.fillRect(-10, r.casingInner - 5, 20, 4);
        ctx.fillRect(-10, r.casingInner + 3, 20, 4);

        // Status diode per coil
        const active = Math.sin(t * 2.8 - i * 0.52) > -0.15;
        ctx.fillStyle = active ? p.cyan : "rgba(56, 214, 245, 0.2)";
        ctx.beginPath();
        ctx.arc(0, r.casingInner + 21, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Rotating outer plasma containment field ring
      ctx.save();
      ctx.rotate(state.cyclotron.ringAngleA);
      ctx.strokeStyle = "rgba(56, 214, 245, " + (0.48 * pulse).toFixed(3) + ")";
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i += 1) {
        const start = i * ((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.arc(0, 0, r.plasmaOuter, start, start + Math.PI * 0.46);
        ctx.stroke();
      }

      // Thin secondary tick ring
      ctx.strokeStyle = "rgba(56, 214, 245, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 72; i += 1) {
        const a = (i / 72) * Math.PI * 2;
        const major = i % 6 === 0;
        const r0 = r.plasmaOuter + (major ? 6 : 3);
        const r1 = r.plasmaOuter + 12;
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      }
      ctx.stroke();
      ctx.restore();

      // Counter-rotating inner magnetic confinement ring (isotope amber/cyan duality)
      ctx.save();
      ctx.rotate(state.cyclotron.ringAngleB);
      ctx.setLineDash([26, 14, 8, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, r.plasmaInner, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(245, 180, 73, " + (0.42 * pulse).toFixed(3) + ")";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner orbital nodes
      for (let i = 0; i < 4; i += 1) {
        const a = i * (Math.PI * 0.5);
        const nx = Math.cos(a) * r.plasmaInner;
        const ny = Math.sin(a) * r.plasmaInner;
        ctx.fillStyle = p.amber;
        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Inner containment aperture frame (circular optical tunnel behind bridge)
      ctx.beginPath();
      ctx.arc(0, 0, r.coreAperture, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(4, 12, 20, 0.55)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 214, 245, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Subtle cyclotron iris vane lines inside core
      ctx.strokeStyle = "rgba(56, 214, 245, 0.11)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 + state.cyclotron.ringAngleA * 0.35;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
        ctx.lineTo(Math.cos(a + 0.18) * r.coreAperture, Math.sin(a + 0.18) * r.coreAperture);
        ctx.stroke();
      }

      // Faint inner concentric target
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(157, 126, 255, " + (0.25 * pulse).toFixed(3) + ")";
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.restore();
    }

    _drawEquipmentLeftBay(ctx, t, p) {
      ctx.save();

      // Dual Cryogenic Isotope Coolant Cylinders
      const tanks = [36, 82];
      for (let i = 0; i < tanks.length; i += 1) {
        const tx = tanks[i];
        const ty = 224;
        const tw = 34;
        const th = 220;

        const bodyGrad = ctx.createLinearGradient(tx, 0, tx + tw, 0);
        bodyGrad.addColorStop(0, "#102130");
        bodyGrad.addColorStop(0.35, "#233f57");
        bodyGrad.addColorStop(0.75, "#142738");
        bodyGrad.addColorStop(1, "#0a1520");
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(tx, ty, tw, th, 14);
        ctx.fill();
        ctx.strokeStyle = "rgba(92, 185, 220, 0.32)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Coolant sight-glass strip with animated level
        const level = 0.62 + Math.sin(t * 0.9 + i * 1.4) * 0.08;
        const glassH = th - 60;
        ctx.fillStyle = "rgba(5, 16, 26, 0.9)";
        ctx.fillRect(tx + 12, ty + 30, 10, glassH);

        const fillH = Math.round(glassH * level);
        const liqGrad = ctx.createLinearGradient(0, ty + 30 + (glassH - fillH), 0, ty + 30 + glassH);
        liqGrad.addColorStop(0, i === 0 ? "#38d6f5" : "#39e6a8");
        liqGrad.addColorStop(1, i === 0 ? "rgba(25, 118, 160, 0.85)" : "rgba(20, 120, 98, 0.85)");
        ctx.fillStyle = liqGrad;
        ctx.fillRect(tx + 13, ty + 30 + (glassH - fillH), 8, fillH);

        // Metal clamp bands
        ctx.fillStyle = "#1a2f44";
        ctx.fillRect(tx - 2, ty + 52, tw + 4, 8);
        ctx.fillRect(tx - 2, ty + 148, tw + 4, 8);
      }

      // High-Voltage Oscilloscope Rack
      ctx.fillStyle = "#0e1b28";
      ctx.strokeStyle = "rgba(72, 185, 224, 0.28)";
      ctx.beginPath();
      ctx.roundRect(128, 250, 94, 106, 4);
      ctx.fill();
      ctx.stroke();

      // Screen bezel
      ctx.fillStyle = "#040c14";
      ctx.fillRect(137, 262, 76, 46);
      ctx.strokeStyle = "rgba(56, 214, 245, 0.35)";
      ctx.strokeRect(137, 262, 76, 46);

      // Animated oscilloscope sine/beat wave
      ctx.beginPath();
      for (let sx = 0; sx <= 72; sx += 2) {
        const norm = sx / 72;
        const wy =
          285 +
          Math.sin(norm * Math.PI * 4 - t * 4.5) * 11 * Math.sin(norm * Math.PI) +
          Math.cos(norm * Math.PI * 8 + t * 2.1) * 3;
        if (sx === 0) ctx.moveTo(139 + sx, wy);
        else ctx.lineTo(139 + sx, wy);
      }
      ctx.strokeStyle = p.emerald;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Rack micro readouts & indicator LEDs
      ctx.fillStyle = p.textMuted;
      ctx.font = '600 8px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "left";
      ctx.fillText("HV-SRC 14.2kV", 137, 324);
      ctx.fillText("COLLIMATOR ON", 137, 336);
      for (let i = 0; i < 5; i += 1) {
        const on = Math.sin(t * 3 + i * 1.1) > -0.25;
        ctx.fillStyle = i === 0 ? p.amber : on ? p.cyan : "#193044";
        ctx.fillRect(138 + i * 15, 343, 9, 4);
      }

      // Vertical feed conduit down to platform
      ctx.fillStyle = "#172a3c";
      ctx.fillRect(166, 356, 18, 192);
      ctx.fillStyle = "rgba(56, 214, 245, 0.25)";
      ctx.fillRect(173, 356, 4, 192);

      ctx.restore();
    }

    _drawEquipmentRightBay(ctx, t, p) {
      ctx.save();

      // Spectrograph Receiver Console & Telemetry Stack
      ctx.fillStyle = "#0e1b28";
      ctx.strokeStyle = "rgba(72, 185, 224, 0.28)";
      ctx.beginPath();
      ctx.roundRect(1058, 222, 108, 134, 4);
      ctx.fill();
      ctx.stroke();

      // Top analyzer screen (harmonic polarization spectrum bars)
      ctx.fillStyle = "#040c14";
      ctx.fillRect(1068, 234, 88, 52);
      ctx.strokeStyle = "rgba(56, 214, 245, 0.35)";
      ctx.strokeRect(1068, 234, 88, 52);

      const barCount = 12;
      for (let i = 0; i < barCount; i += 1) {
        const amp = 0.22 + 0.68 * Math.abs(Math.sin(t * 2.1 + i * 0.65));
        const bh = Math.round(amp * 40);
        const bx = 1072 + i * 7;
        ctx.fillStyle = i > 8 ? p.amber : i > 4 ? p.cyan : p.emerald;
        ctx.fillRect(bx, 282 - bh, 4, bh);
      }

      // Middle telemetry strip
      ctx.fillStyle = p.textMuted;
      ctx.font = '600 8px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "left";
      ctx.fillText("SPEC-DETECTOR B", 1068, 302);
      ctx.fillText("ISOTOPE: G-12288", 1068, 314);
      ctx.fillText("POLARIZATION: --°", 1068, 326);

      // Status bars
      for (let row = 0; row < 2; row += 1) {
        const pct = 0.45 + 0.4 * Math.sin(t * 1.4 + row * 2.2);
        ctx.fillStyle = "#162a3d";
        ctx.fillRect(1068, 333 + row * 9, 88, 5);
        ctx.fillStyle = row === 0 ? p.cyan : p.amber;
        ctx.fillRect(1068, 333 + row * 9, Math.round(88 * pct), 5);
      }

      // Far-right vertical cooling manifold tower
      const rx = 1184;
      const grad = ctx.createLinearGradient(rx, 0, rx + 58, 0);
      grad.addColorStop(0, "#0b1724");
      grad.addColorStop(0.5, "#1a3044");
      grad.addColorStop(1, "#09121d");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(rx, 196, 58, 352, 6);
      ctx.fill();
      ctx.strokeStyle = "rgba(86, 178, 214, 0.25)";
      ctx.stroke();

      // Cooling louver vents
      for (let vy = 220; vy < 480; vy += 14) {
        ctx.fillStyle = "#08121c";
        ctx.fillRect(rx + 10, vy, 38, 6);
        ctx.fillStyle = "rgba(56, 214, 245, 0.14)";
        ctx.fillRect(rx + 10, vy + 5, 38, 1);
      }

      // Support feed column beneath console
      ctx.fillStyle = "#172a3c";
      ctx.fillRect(1100, 356, 22, 192);
      ctx.fillStyle = "rgba(245, 180, 73, 0.28)";
      ctx.fillRect(1109, 356, 4, 192);

      ctx.restore();
    }

    _drawLowerPlatform(ctx, t, p) {
      const w = this.config.WORLD_WIDTH;
      const floorY = this.config.LAB.floorY;

      ctx.save();
      // Main metallic walkway deck edge
      const deckGrad = ctx.createLinearGradient(0, floorY, 0, floorY + 34);
      deckGrad.addColorStop(0, "#233c52");
      deckGrad.addColorStop(0.4, "#152637");
      deckGrad.addColorStop(1, "#0c1722");
      ctx.fillStyle = deckGrad;
      ctx.fillRect(0, floorY, w, 34);

      // Perspective deck plate seams
      ctx.strokeStyle = "rgba(72, 185, 224, 0.18)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, floorY);
        ctx.lineTo(x + (x - w * 0.5) * 0.08, floorY + 34);
        ctx.stroke();
      }

      // Caution hazard stripe accent along inner service pit lip
      ctx.save();
      ctx.beginPath();
      ctx.rect(250, floorY + 26, 780, 8);
      ctx.clip();
      ctx.fillStyle = "#1a2026";
      ctx.fillRect(250, floorY + 26, 780, 8);
      ctx.fillStyle = "rgba(245, 180, 73, 0.48)";
      for (let sx = 240; sx < 1045; sx += 24) {
        ctx.beginPath();
        ctx.moveTo(sx, floorY + 34);
        ctx.lineTo(sx + 10, floorY + 26);
        ctx.lineTo(sx + 20, floorY + 26);
        ctx.lineTo(sx + 10, floorY + 34);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Recessed LED floor strip lights
      const pulse = 0.55 + Math.sin(t * 1.8) * 0.2;
      ctx.fillStyle = "rgba(56, 214, 245, " + (0.45 * pulse).toFixed(3) + ")";
      ctx.fillRect(0, floorY + 1, w, 2);

      // Lower pit floor grid lines
      ctx.strokeStyle = "rgba(56, 214, 245, 0.08)";
      for (let y = floorY + 56; y < 710; y += 34) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
        ctx.stroke();
      }

      // Guardrail stanchions on flanking service platforms
      ctx.strokeStyle = "rgba(116, 178, 206, 0.35)";
      ctx.lineWidth = 2;
      const drawRail = function (x0, x1) {
        ctx.beginPath();
        ctx.moveTo(x0, floorY - 22);
        ctx.lineTo(x1, floorY - 22);
        ctx.moveTo(x0, floorY - 11);
        ctx.lineTo(x1, floorY - 11);
        for (let x = x0; x <= x1; x += 46) {
          ctx.moveTo(x, floorY);
          ctx.lineTo(x, floorY - 24);
        }
        ctx.stroke();
      };
      drawRail(26, 212);
      drawRail(1068, 1254);

      ctx.restore();
    }

    _drawBridgeSupportStructure(ctx, p) {
      const b = this.config.BRIDGE;
      const floorY = this.config.LAB.floorY;
      const spanW = b.endX - b.startX;
      const segW = spanW / b.bayCount;
      const trussTop = b.deckY + b.deckHeight + b.thickness - 2;
      const trussBottom = trussTop + 26;

      ctx.save();

      // Under-deck structural steel truss beam
      ctx.fillStyle = "#112131";
      ctx.fillRect(b.startX, trussTop, spanW, 6);
      ctx.fillRect(b.startX, trussBottom, spanW, 6);

      ctx.strokeStyle = "rgba(92, 185, 220, 0.3)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < b.bayCount; i += 1) {
        const x0 = b.startX + i * segW;
        const x1 = x0 + segW;
        const xm = x0 + segW * 0.5;
        ctx.moveTo(x0, trussBottom);
        ctx.lineTo(xm, trussTop + 3);
        ctx.lineTo(x1, trussBottom);
      }
      ctx.stroke();

      // Vertical hydraulic support pylons at segment junctions
      for (let i = 0; i <= b.bayCount; i += 1) {
        const px = b.startX + i * segW;
        const isEdge = i === 0 || i === b.bayCount;
        const pw = isEdge ? 20 : 12;

        const pylonGrad = ctx.createLinearGradient(px - pw * 0.5, 0, px + pw * 0.5, 0);
        pylonGrad.addColorStop(0, "#0b1622");
        pylonGrad.addColorStop(0.5, "#233d54");
        pylonGrad.addColorStop(1, "#0b1622");
        ctx.fillStyle = pylonGrad;
        ctx.fillRect(px - pw * 0.5, trussBottom, pw, floorY - trussBottom);

        ctx.strokeStyle = "rgba(86, 185, 222, 0.25)";
        ctx.lineWidth = 1;
        ctx.strokeRect(px - pw * 0.5, trussBottom, pw, floorY - trussBottom);

        // Floor anchor collar
        ctx.fillStyle = "#1d3247";
        ctx.fillRect(px - pw * 0.9, floorY - 12, pw * 1.8, 12);
        ctx.fillStyle = isEdge ? p.amber : p.cyan;
        ctx.fillRect(px - 3, floorY - 7, 6, 3);
      }

      ctx.restore();
    }

    _drawTransparentGlassBridge(ctx, state, p) {
      const b = this.config.BRIDGE;
      const spanW = b.endX - b.startX;
      const segs = state.bridge.segments;
      const t = state.elapsedTime;

      ctx.save();

      // Ambient underglow cast by the illuminated glass span
      const underGlow = ctx.createLinearGradient(0, b.deckY, 0, b.deckY + b.deckHeight + 52);
      underGlow.addColorStop(0, "rgba(56, 214, 245, 0.06)");
      underGlow.addColorStop(0.5, "rgba(56, 214, 245, 0.14)");
      underGlow.addColorStop(1, "rgba(56, 214, 245, 0)");
      ctx.fillStyle = underGlow;
      ctx.fillRect(b.startX, b.deckY, spanW, b.deckHeight + 52);

      // Render each transparent borosilicate glass deck segment
      for (let i = 0; i < segs.length; i += 1) {
        const seg = segs[i];
        const pad = 4;
        const gx = seg.x + pad;
        const gy = seg.y;
        const gw = seg.width - pad * 2;
        const gh = seg.height;

        // Translucent optical glass body gradient
        const glassGrad = ctx.createLinearGradient(gx, gy, gx, gy + gh);
        glassGrad.addColorStop(0, "rgba(130, 232, 255, 0.18)");
        glassGrad.addColorStop(0.32, "rgba(52, 168, 206, 0.11)");
        glassGrad.addColorStop(0.7, "rgba(24, 96, 134, 0.18)");
        glassGrad.addColorStop(1, "rgba(120, 232, 255, 0.24)");
        ctx.fillStyle = glassGrad;
        ctx.fillRect(gx, gy, gw, gh);

        // Clip internal reflections & subtle latent stress shimmer
        ctx.save();
        ctx.beginPath();
        ctx.rect(gx, gy, gw, gh);
        ctx.clip();

        // Faint latent birefringence hint inside glass (unaligned baseline — full reveal in later phases)
        const shimmerX = gx + gw * (0.5 + 0.22 * Math.sin(t * 0.45 + i * 1.3));
        const latent = ctx.createRadialGradient(shimmerX, gy + gh * 0.5, 4, shimmerX, gy + gh * 0.5, gw * 0.45);
        latent.addColorStop(0, "rgba(157, 126, 255, 0.12)");
        latent.addColorStop(0.55, "rgba(56, 214, 245, 0.08)");
        latent.addColorStop(1, "rgba(56, 214, 245, 0)");
        ctx.fillStyle = latent;
        ctx.fillRect(gx, gy, gw, gh);

        // Diagonal specular light-catch sheen across glass face
        ctx.fillStyle = "rgba(215, 248, 255, 0.09)";
        ctx.beginPath();
        ctx.moveTo(gx + gw * 0.14, gy + gh);
        ctx.lineTo(gx + gw * 0.36, gy);
        ctx.lineTo(gx + gw * 0.5, gy);
        ctx.lineTo(gx + gw * 0.28, gy + gh);
        ctx.closePath();
        ctx.fill();

        // Subtle second thinner sheen
        ctx.fillStyle = "rgba(215, 248, 255, 0.05)";
        ctx.beginPath();
        ctx.moveTo(gx + gw * 0.58, gy + gh);
        ctx.lineTo(gx + gw * 0.72, gy);
        ctx.lineTo(gx + gw * 0.76, gy);
        ctx.lineTo(gx + gw * 0.62, gy + gh);
        ctx.closePath();
        ctx.fill();

        // Polariscope mount node reticle placeholder per bay
        ctx.strokeStyle = "rgba(130, 232, 255, 0.22)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(seg.centerX, seg.centerY, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.restore();

        // Glass perimeter optical bevel highlight
        ctx.strokeStyle = p.glassEdge;
        ctx.lineWidth = 1.25;
        ctx.strokeRect(gx, gy, gw, gh);

        // Inner refractive rim
        ctx.strokeStyle = "rgba(56, 214, 245, 0.24)";
        ctx.lineWidth = 1;
        ctx.strokeRect(gx + 3, gy + 3, gw - 6, gh - 6);

        // Lower laminated glass slab thickness edge
        const edgeGrad = ctx.createLinearGradient(0, gy + gh, 0, gy + gh + b.thickness);
        edgeGrad.addColorStop(0, "rgba(130, 232, 255, 0.38)");
        edgeGrad.addColorStop(0.5, "rgba(38, 138, 178, 0.42)");
        edgeGrad.addColorStop(1, "rgba(14, 52, 74, 0.65)");
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(gx, gy + gh, gw, b.thickness);
        ctx.strokeStyle = "rgba(155, 238, 255, 0.42)";
        ctx.strokeRect(gx, gy + gh, gw, b.thickness);

        // Segment identifier etched onto bottom slab
        ctx.fillStyle = "rgba(217, 241, 248, 0.62)";
        ctx.font = '600 9px "Cascadia Mono", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.fillText(seg.code, seg.centerX, gy + gh + 10);

        // Top calibration tick marks
        ctx.strokeStyle = "rgba(180, 244, 255, 0.38)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let tx = gx + 16; tx < gx + gw - 10; tx += 18) {
          ctx.moveTo(tx, gy);
          ctx.lineTo(tx, gy + 5);
        }
        ctx.stroke();

        // Clamping joint bracket between segments
        if (i < segs.length - 1) {
          const jx = seg.x + seg.width;
          ctx.fillStyle = "#1c3348";
          ctx.fillRect(jx - 5, gy - 4, 10, gh + b.thickness + 8);
          ctx.strokeStyle = "rgba(120, 220, 250, 0.45)";
          ctx.strokeRect(jx - 5, gy - 4, 10, gh + b.thickness + 8);
          ctx.fillStyle = p.cyan;
          ctx.fillRect(jx - 2, gy + gh * 0.5 - 6, 4, 12);
        }
      }

      // Top optical guide rail shadow line
      ctx.fillStyle = "rgba(210, 250, 255, 0.7)";
      ctx.fillRect(b.startX, b.deckY - 1, spanW, 2);

      ctx.restore();
    }

    _drawBridgeAbutments(ctx, t, p) {
      const b = this.config.BRIDGE;
      const pulse = 0.7 + Math.sin(t * 3.1) * 0.3;

      const drawPier = (x, dir) => {
        const aw = b.abutmentWidth;
        const ay = b.deckY - 18;
        const ah = b.deckHeight + b.thickness + 38;

        ctx.save();
        const grad = ctx.createLinearGradient(x, 0, x + aw, 0);
        grad.addColorStop(0, dir > 0 ? "#0f1e2c" : "#223b52");
        grad.addColorStop(0.5, "#192d40");
        grad.addColorStop(1, dir > 0 ? "#223b52" : "#0f1e2c");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, ay, aw, ah, 4);
        ctx.fill();
        ctx.strokeStyle = "rgba(92, 188, 224, 0.38)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Emitter / Receiver optical lens facing the glass bridge
        const lensX = dir > 0 ? x + aw - 8 : x;
        ctx.fillStyle = "#081420";
        ctx.fillRect(lensX, b.deckY + 12, 8, b.deckHeight - 24);
        ctx.fillStyle = dir > 0
          ? "rgba(56, 214, 245, " + (0.65 * pulse).toFixed(3) + ")"
          : "rgba(57, 230, 168, " + (0.58 * pulse).toFixed(3) + ")";
        ctx.fillRect(dir > 0 ? lensX + 4 : lensX, b.deckY + 16, 4, b.deckHeight - 32);

        // Housing label
        ctx.fillStyle = p.textSecondary;
        ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.fillText(dir > 0 ? "TX-EMIT" : "RX-ANAL", x + aw * 0.5, ay + 14);

        // Corner status beacon
        ctx.fillStyle = dir > 0 ? p.cyan : p.emerald;
        ctx.beginPath();
        ctx.arc(x + aw * 0.5, ay + ah - 12, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      };

      drawPier(b.startX - b.abutmentWidth, 1);
      drawPier(b.endX, -1);
    }

    _drawOpticalBeamPreview(ctx, state, p) {
      const b = this.config.BRIDGE;
      const beamY = b.deckY + b.deckHeight * 0.5;
      const t = state.elapsedTime;
      const wave = 0.72 + Math.sin(t * 2.6) * 0.22;

      ctx.save();
      // Faint collimated polarized reference beam traversing the transparent glass bridge
      const beamGrad = ctx.createLinearGradient(b.startX, 0, b.endX, 0);
      beamGrad.addColorStop(0, "rgba(56, 214, 245, " + (0.28 * wave).toFixed(3) + ")");
      beamGrad.addColorStop(0.5, "rgba(56, 214, 245, " + (0.12 * wave).toFixed(3) + ")");
      beamGrad.addColorStop(1, "rgba(57, 230, 168, " + (0.24 * wave).toFixed(3) + ")");

      ctx.fillStyle = beamGrad;
      ctx.fillRect(b.startX, beamY - 9, b.endX - b.startX, 18);

      ctx.strokeStyle = "rgba(180, 244, 255, " + (0.35 * wave).toFixed(3) + ")";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(b.startX, beamY);
      ctx.lineTo(b.endX, beamY);
      ctx.stroke();

      ctx.restore();
    }

    _drawAmbientParticles(ctx, state, p) {
      const list = state.ambientParticles;
      ctx.save();
      for (let i = 0; i < list.length; i += 1) {
        const pt = list[i];
        const flicker = 0.6 + 0.4 * Math.sin(state.elapsedTime * 1.8 + pt.life);
        ctx.globalAlpha = pt.alpha * flicker;
        if (pt.hue === "amber") {
          ctx.fillStyle = p.amber;
        } else if (pt.hue === "emerald") {
          ctx.fillStyle = p.emerald;
        } else {
          ctx.fillStyle = p.cyan;
        }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    _drawChamberVignette(ctx) {
      const w = this.config.WORLD_WIDTH;
      const h = this.config.WORLD_HEIGHT;
      const cx = w * 0.5;
      const cy = h * 0.46;

      ctx.save();
      const vig = ctx.createRadialGradient(cx, cy, h * 0.34, cx, cy, w * 0.68);
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, "rgba(2, 6, 12, 0.54)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.CyclotronLabRenderer = CyclotronLabRenderer;
})(window);
