/* G12288 ISOTOPE POLARISCOPE — Phase 3 Dynamic Animation FX Renderer */
(function (root) {
  "use strict";

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class AnimationRenderer {
    constructor(config) {
      this.config = config;
    }

    render(ctx, state, alpha) {
      const p = this.config.PALETTE;
      const interp = Math.max(0, Math.min(1, alpha));

      this._drawCyclotronFieldFlares(ctx, state, interp, p);
      this._drawActiveCoilPulse(ctx, state, p);
      this._drawGantryCalibrationSweep(ctx, state, interp, p);
      this._drawPolarizedBeamWave(ctx, state, interp, p);
      this._drawBridgeOpticalScan(ctx, state, interp, p);
    }

    renderPauseOverlay(ctx) {
      this._drawPauseOverlay(ctx, this.config.PALETTE);
    }

    _drawCyclotronFieldFlares(ctx, state, alpha, p) {
      const cx = this.config.LAB.ringCenterX;
      const cy = this.config.LAB.ringCenterY;
      const r = this.config.LAB.ringRadii.plasmaOuter;
      const flareAngle = lerp(state.animation.prevFlareAngle, state.animation.flareAngle, alpha);

      ctx.save();
      ctx.translate(cx, cy);

      // Two opposing luminous plasma arc sweeps orbiting containment track
      for (let i = 0; i < 2; i += 1) {
        const base = flareAngle + i * Math.PI;
        const grad = ctx.createRadialGradient(
          Math.cos(base) * r,
          Math.sin(base) * r,
          2,
          Math.cos(base) * r,
          Math.sin(base) * r,
          28
        );
        grad.addColorStop(0, i === 0 ? "rgba(180, 248, 255, 0.85)" : "rgba(245, 180, 73, 0.78)");
        grad.addColorStop(1, "rgba(56, 214, 245, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(Math.cos(base) * r, Math.sin(base) * r, 28, 0, Math.PI * 2);
        ctx.fill();

        // Trailing plasma arc
        ctx.strokeStyle = i === 0 ? "rgba(56, 214, 245, 0.55)" : "rgba(245, 180, 73, 0.45)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, base - 0.5, base);
        ctx.stroke();
      }

      // Soft inner core energy breath ring
      const breath = 54 + state.cyclotron.fluxWave * 10;
      ctx.strokeStyle = "rgba(56, 214, 245, " + (0.14 + state.cyclotron.fluxWave * 0.16).toFixed(3) + ")";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, breath, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    _drawActiveCoilPulse(ctx, state, p) {
      const cx = this.config.LAB.ringCenterX;
      const cy = this.config.LAB.ringCenterY;
      const trackR = this.config.LAB.ringRadii.casingInner;
      const active = state.cyclotron.activeCoil;

      ctx.save();
      ctx.translate(cx, cy);

      // Highlight the currently pulsing superconducting coil pair
      for (let step = 0; step < 2; step += 1) {
        const idx = (active + step * 6) % 12;
        const angle = (idx / 12) * Math.PI * 2;
        ctx.save();
        ctx.rotate(angle);

        const glow = ctx.createRadialGradient(0, trackR, 2, 0, trackR, 28);
        glow.addColorStop(0, "rgba(245, 180, 73, 0.55)");
        glow.addColorStop(1, "rgba(245, 180, 73, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, trackR, 28, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.amber;
        ctx.beginPath();
        ctx.arc(0, trackR + 21, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
      ctx.restore();
    }

    _drawGantryCalibrationSweep(ctx, state, alpha, p) {
      const lx = lerp(state.animation.prevGantryLaserX, state.animation.gantryLaserX, alpha);
      const topY = this.config.LAB.gantryY + 16;
      const bottomY = this.config.BRIDGE.deckY - 2;

      ctx.save();
      const beamGrad = ctx.createLinearGradient(0, topY, 0, bottomY);
      beamGrad.addColorStop(0, "rgba(57, 230, 168, 0.34)");
      beamGrad.addColorStop(0.7, "rgba(57, 230, 168, 0.08)");
      beamGrad.addColorStop(1, "rgba(57, 230, 168, 0.25)");

      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(lx, topY);
      ctx.lineTo(lx, bottomY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Tiny sensor diode at rail
      ctx.fillStyle = p.emerald;
      ctx.beginPath();
      ctx.arc(lx, topY, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawPolarizedBeamWave(ctx, state, alpha, p) {
      const b = this.config.BRIDGE;
      const centerY = b.deckY + b.deckHeight * 0.5;
      const phase = state.animation.wavePhase;
      const freq = this.config.ANIMATION.waveFrequency;
      const amp = this.config.ANIMATION.waveAmplitude;

      ctx.save();
      ctx.beginPath();
      ctx.rect(b.startX + 1, b.deckY + 1, b.endX - b.startX - 2, b.deckHeight - 2);
      ctx.clip();

      // Primary transverse polarized E-field carrier wave across bridge
      ctx.beginPath();
      for (let x = b.startX; x <= b.endX; x += 6) {
        const norm = (x - b.startX) / (b.endX - b.startX);
        const envelope = 0.45 + 0.55 * Math.sin(norm * Math.PI);
        const y = centerY + Math.sin((x - b.startX) * freq - phase) * amp * envelope;
        if (x === b.startX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(110, 236, 255, 0.42)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Secondary orthogonal wave trace (half-life phase offset)
      ctx.beginPath();
      for (let x = b.startX; x <= b.endX; x += 8) {
        const norm = (x - b.startX) / (b.endX - b.startX);
        const envelope = 0.4 + 0.6 * Math.sin(norm * Math.PI);
        const y = centerY + Math.cos((x - b.startX) * freq * 0.85 - phase * 0.85) * (amp * 0.65) * envelope;
        if (x === b.startX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(157, 126, 255, 0.34)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Traveling photon wave packets
      const packets = state.animation.beamPackets;
      for (let i = 0; i < packets.length; i += 1) {
        const pkt = packets[i];
        const px = Math.abs(pkt.x - pkt.prevX) > 200 ? pkt.x : lerp(pkt.prevX, pkt.x, alpha);
        const py = centerY + Math.sin((px - b.startX) * freq - phase + pkt.phaseOffset) * 5;

        const pktGrad = ctx.createRadialGradient(px, py, 1, px, py, 20);
        if (pkt.polarized) {
          pktGrad.addColorStop(0, "rgba(215, 250, 255, 0.9)");
          pktGrad.addColorStop(0.45, "rgba(56, 214, 245, 0.42)");
          pktGrad.addColorStop(1, "rgba(56, 214, 245, 0)");
        } else {
          pktGrad.addColorStop(0, "rgba(220, 255, 238, 0.85)");
          pktGrad.addColorStop(0.45, "rgba(57, 230, 168, 0.38)");
          pktGrad.addColorStop(1, "rgba(57, 230, 168, 0)");
        }

        ctx.fillStyle = pktGrad;
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.fill();

        // Crisp core spark
        ctx.fillStyle = pkt.polarized ? p.cyan : p.emerald;
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawBridgeOpticalScan(ctx, state, alpha, p) {
      const b = this.config.BRIDGE;
      const sx = lerp(state.animation.prevScanX, state.animation.scanX, alpha);
      const dir = state.animation.scanDirection;

      ctx.save();
      const grad = ctx.createLinearGradient(sx - dir * 38, 0, sx + dir * 6, 0);
      grad.addColorStop(0, "rgba(56, 214, 245, 0)");
      grad.addColorStop(0.8, "rgba(56, 214, 245, 0.16)");
      grad.addColorStop(1, "rgba(180, 248, 255, 0.42)");
      ctx.fillStyle = grad;
      ctx.fillRect(
        dir > 0 ? sx - 38 : sx - 6,
        b.deckY + 1,
        44,
        b.deckHeight - 2
      );

      // Leading edge hairline
      ctx.strokeStyle = "rgba(210, 250, 255, 0.72)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, b.deckY);
      ctx.lineTo(sx, b.deckY + b.deckHeight + b.thickness);
      ctx.stroke();

      // Tiny scan chevron above bridge rail
      ctx.fillStyle = p.cyan;
      ctx.beginPath();
      ctx.moveTo(sx, b.deckY - 2);
      ctx.lineTo(sx - 4, b.deckY - 8);
      ctx.lineTo(sx + 4, b.deckY - 8);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    _drawPauseOverlay(ctx, p) {
      const w = this.config.WORLD_WIDTH;
      const h = this.config.WORLD_HEIGHT;

      ctx.save();
      ctx.fillStyle = "rgba(4, 10, 18, 0.48)";
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = "rgba(8, 20, 32, 0.92)";
      ctx.strokeStyle = p.amber;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(w * 0.5 - 150, h * 0.5 - 42, 300, 84, 6);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = p.amber;
      ctx.font = '700 18px "Cascadia Mono", Consolas, monospace';
      ctx.fillText("SIMULATION PAUSED", w * 0.5, h * 0.5 - 6);

      ctx.fillStyle = p.textSecondary;
      ctx.font = '500 11px "Cascadia Mono", Consolas, monospace';
      ctx.fillText("[P / SPACE] RESUME   |   [.] STEP FRAME", w * 0.5, h * 0.5 + 18);
      ctx.restore();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.AnimationRenderer = AnimationRenderer;
})(window);
