/* G12288 ISOTOPE POLARISCOPE — Phase 8 Dynamic Photoelastic Stress Pattern Renderer */
(function (root) {
  "use strict";

  class StressPatternRenderer {
    constructor(config, vectorOptics) {
      this.config = config;
      this.vo = vectorOptics;

      // Offscreen pixel buffers per bay for crisp, fast photoelastic field rendering
      this.texW = 72;
      this.texH = 32;
      this._buffers = [];
    }

    _ensureBuffer(index) {
      if (!this._buffers[index]) {
        const c = document.createElement("canvas");
        c.width = this.texW;
        c.height = this.texH;
        const ctx = c.getContext("2d");
        this._buffers[index] = {
          canvas: c,
          ctx: ctx,
          imgData: ctx.createImageData(this.texW, this.texH)
        };
      }
      return this._buffers[index];
    }

    render(ctx, state) {
      const units = state.polariscopes;
      const segs = state.bridge.segments;
      const p = this.config.PALETTE;
      const t = state.elapsedTime;

      for (let i = 0; i < units.length; i += 1) {
        const u = units[i];
        const seg = segs[i];
        this._renderSpecimenField(ctx, u, seg, i, t);
        this._renderFresnelReflection(ctx, u, seg, p);
        if (u.selected) {
          this._renderPrincipalStressTicks(ctx, u, seg, p);
        }
      }
    }

    _renderSpecimenField(ctx, u, seg, index, t) {
      const buf = this._ensureBuffer(index);
      const qTime = Math.floor(t * 15);
      const cacheKey =
        u.specimen.type + "|" +
        u.angle.toFixed(3) + "|" +
        u.analyzerAngle.toFixed(3) + "|" +
        (u.tiltDeg || 0).toFixed(1) + "|" +
        u.fieldMode + "|" +
        (u.quarterWaveActive ? 1 : 0) + "|" +
        qTime;

      if (buf.lastKey !== cacheKey) {
        buf.lastKey = cacheKey;
        const data = buf.imgData.data;
        const w = this.texW;
        const h = this.texH;

        const polAng = u.angle;
        const anaAng = u.analyzerAngle;
        const isDark = u.fieldMode === "DARK";
        const qwp = u.quarterWaveActive;
        const pathFactor = u.pathFactor || 1;
        const timePulse = Math.sin(t * 1.45 + index * 0.9);
        const clarity = 0.25 + 0.75 * (u.fringeClarity || 0);
        const crossDelta = Math.abs((anaAng - polAng) % Math.PI);
        const sinCross = Math.sin(crossDelta);
        const cosCross = Math.cos(crossDelta);

        for (let py = 0; py < h; py += 1) {
          const v = (py / (h - 1)) * 2 - 1;
          for (let px = 0; px < w; px += 1) {
            const uNorm = (px / (w - 1)) * 2 - 1;
            const stress = this.vo.sampleStressTensor(uNorm, v, u.specimen, pathFactor, timePulse);
            const thetaRel = (stress.theta + u.targetAngle) - polAng;

            const isoclinic = qwp ? 1.0 : Math.pow(Math.sin(2 * thetaRel), 2);
            const delta = stress.magnitude * 2.15;
            const isochromatic = Math.pow(Math.sin(delta * 0.5), 2);

            const fieldTerm = isDark
              ? (isoclinic * isochromatic * (0.28 + 0.72 * sinCross * sinCross))
              : (1 - isoclinic * isochromatic * (0.28 + 0.72 * cosCross * cosCross));

            const rgb = this.vo.sampleIsochromaticRGB(stress.magnitude * (0.72 + 0.35 * clarity));
            const intensity = Math.max(0.06, Math.min(1, fieldTerm * (0.45 + 0.55 * clarity)));

            const offset = (py * w + px) * 4;
            data[offset] = Math.round(rgb[0] * intensity);
            data[offset + 1] = Math.round(rgb[1] * intensity);
            data[offset + 2] = Math.round(rgb[2] * intensity);
            data[offset + 3] = Math.round((isDark ? 168 : 132) * (0.35 + 0.65 * intensity));
          }
        }

        buf.ctx.putImageData(buf.imgData, 0, 0);
      }

      const gx = seg.x + 8;
      const gy = seg.y + 6;
      const gw = seg.width - 16;
      const gh = seg.height - 12;

      ctx.save();
      this._clipSpecimen(ctx, u.specimen.type, gx, gy, gw, gh, seg.centerX, seg.centerY);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(buf.canvas, gx, gy, gw, gh);
      ctx.restore();
    }

    _renderFresnelReflection(ctx, u, seg, p) {
      const vo = u.vectorOptics;
      if (!vo) return;

      const hitX = u.x;
      const hitY = seg.y + 6;
      const refl = vo.reflected;
      const rVal = vo.fresnelR || 0.04;
      const len = 34 + Math.min(34, rVal * 260);
      const alpha = Math.min(0.85, 0.22 + rVal * 2.4);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      // Surface normal reference hair-tick (very subtle)
      ctx.strokeStyle = "rgba(180, 235, 255, 0.22)";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(hitX, hitY);
      ctx.lineTo(hitX + vo.normal.x * 26, hitY + vo.normal.y * 26);
      ctx.stroke();
      ctx.setLineDash([]);

      // Exact Fresnel reflected ray bouncing off tilted glass surface
      ctx.strokeStyle = "rgba(245, 196, 98, " + alpha.toFixed(3) + ")";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hitX, hitY);
      ctx.lineTo(hitX + refl.x * len, hitY + refl.y * len);
      ctx.stroke();

      // Specular reflection glint point on top glass chamfer
      ctx.fillStyle = "rgba(255, 240, 200, " + Math.min(0.9, alpha + 0.15).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(hitX, hitY, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _renderPrincipalStressTicks(ctx, u, seg, p) {
      const gx = seg.x + 18;
      const gy = seg.y + 14;
      const gw = seg.width - 36;
      const gh = seg.height - 28;
      const cols = 6;
      const rows = 3;

      ctx.save();
      ctx.strokeStyle = "rgba(220, 250, 255, 0.42)";
      ctx.lineWidth = 1;

      for (let r = 0; r < rows; r += 1) {
        const v = (r / (rows - 1)) * 2 - 1;
        const py = gy + (r / (rows - 1)) * gh;
        for (let c = 0; c < cols; c += 1) {
          const uNorm = (c / (cols - 1)) * 2 - 1;
          const px = gx + (c / (cols - 1)) * gw;
          const stress = this.vo.sampleStressTensor(uNorm, v, u.specimen, u.pathFactor || 1, 0);
          const angle = stress.theta + u.targetAngle;
          const halfLen = 3.5 + Math.min(4, stress.magnitude * 1.1);
          ctx.beginPath();
          ctx.moveTo(px - Math.cos(angle) * halfLen, py - Math.sin(angle) * halfLen);
          ctx.lineTo(px + Math.cos(angle) * halfLen, py + Math.sin(angle) * halfLen);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _clipSpecimen(ctx, type, gx, gy, gw, gh, cx, cy) {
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
      ctx.clip();
    }
  }

  root.G12288 = root.G12288 || {};
  root.G12288.StressPatternRenderer = StressPatternRenderer;
})(window);
