/* G12288 ISOTOPE POLARISCOPE — Polarized Light Generation & Ray Optics Solver */
(function (root) {
  "use strict";

  /**
   * Computes refracted vertical shift inside a glass specimen using Snell's law.
   */
  function computeSnellShift(tiltDeg, thicknessPx, refractiveIndex) {
    const n = refractiveIndex || 1.52;
    const rad = (tiltDeg * Math.PI) / 180;
    const sinT = Math.max(-0.98, Math.min(0.98, Math.sin(rad) / n));
    const tanT = sinT / Math.sqrt(Math.max(0.05, 1 - sinT * sinT));
    return tanT * thicknessPx;
  }

  /**
   * Evaluates full horizontal multi-ray beam & vertical bay probe rays interacting
   * with polarizers, tilted glass specimens, birefringence split, and analyzers.
   */
  function solveLightPath(state, config) {
    const optics = root.G12288.OpticalPhysics;
    const b = config.BRIDGE;
    const rayCfg = config.RAYS;
    const units = state.polariscopes;
    const segs = state.bridge.segments;
    const beamCenterY = b.deckY + b.deckHeight * 0.5;
    const nGlass = config.POLARISCOPES.glassRefractiveIndex || 1.52;

    const horizontalRays = [];
    const probeRays = [];
    let fluxSum = 0;
    let splitSum = 0;

    // 1. Horizontal collimated main beam passing sequentially TX-EMIT -> BG-01..05 -> RX-ANAL
    const rayOffsets = rayCfg.horizontalOffsets;
    for (let ri = 0; ri < rayOffsets.length; ri += 1) {
      const yOffset = rayOffsets[ri];
      const baseY = beamCenterY + yOffset;
      const segments = [];

      let curX = b.startX;
      let curY = baseY;
      const focusBoost = (state.physics && state.physics.emitterFocusTimer > 0) ? 1.24 : 1.0;
      const isoFactor = state.isotope ? (0.48 + 0.52 * state.isotope.activityRatio) : 1.0;
      let intensity = Math.min(1, 0.92 * isoFactor * focusBoost);
      let polAngle = 0; // Starts unpolarized / reference horizontal

      for (let i = 0; i < units.length; i += 1) {
        const u = units[i];
        const seg = segs[i];
        const bayEntryX = seg.x + 8;
        const bayExitX = seg.x + seg.width - 8;

        // Free-space segment entering bay polarizer
        segments.push({
          kind: "air",
          x0: curX,
          y0: curY,
          x1: bayEntryX,
          y1: curY,
          intensity: Math.max(rayCfg.minVisibleIntensity, intensity),
          polAngle: polAngle,
          order: 0.45,
          isPolarized: i > 0,
          split: 0
        });

        // Malus transmission modulation at polarizer
        const trans = optics.computeMalusTransmission(u.angle, u.analyzerAngle);
        const polFactor = i === 0
          ? 0.85
          : (0.28 + 0.72 * optics.computeMalusTransmission(polAngle, u.angle));
        const tiltShift = computeSnellShift(u.tiltDeg || 0, (rayCfg.refractionScale * 0.45), nGlass);
        const specExitY = Math.max(
          b.deckY + 8,
          Math.min(b.deckY + b.deckHeight - 8, curY + tiltShift)
        );

        // Birefringent o-ray / e-ray separation inside glass specimen
        const split = (u.specimen.retardation * (u.pathFactor || 1) * rayCfg.birefringenceSplitScale) *
          (0.3 + 0.7 * (u.fringeClarity || 0));
        splitSum += split;

        const order = u.specimen.retardation * (u.pathFactor || 1) * (0.4 + 0.6 * (u.fringeClarity || 0));
        const specimenIntensity = Math.max(
          rayCfg.minVisibleIntensity,
          intensity * polFactor * (0.42 + 0.58 * (u.fieldMode === "DARK" ? (u.fringeClarity || 0.25) : trans))
        );

        // Specimen birefringent segment (ordinary + extraordinary ray pair)
        segments.push({
          kind: "specimen",
          unitId: u.id,
          x0: bayEntryX,
          y0: curY,
          x1: bayExitX,
          y1: specExitY,
          intensity: specimenIntensity,
          polAngle: u.angle,
          order: order,
          isPolarized: true,
          split: split,
          aligned: u.aligned
        });

        // Exit analyzer stage
        polAngle = u.analyzerAngle;
        intensity = Math.max(
          rayCfg.minVisibleIntensity,
          specimenIntensity * (0.68 + 0.32 * (u.aligned ? 1 : (u.alignment || 0.3)))
        );
        curX = bayExitX;
        curY = specExitY;
      }

      // Final segment entering RX-ANAL receiver pier
      segments.push({
        kind: "receiver",
        x0: curX,
        y0: curY,
        x1: b.endX,
        y1: beamCenterY + (curY - beamCenterY) * 0.6,
        intensity: intensity,
        polAngle: polAngle,
        order: units.length > 0 ? (units[units.length - 1].aligned ? 2.5 : 0.7) : 0.5,
        isPolarized: true,
        split: 0
      });

      fluxSum += intensity;
      horizontalRays.push({
        index: ri,
        yOffset: yOffset,
        segments: segments
      });
    }

    // 2. Vertical polarized probe rays dropping through each Vitic unit hood -> glass -> photodiode
    const probeOffsets = rayCfg.probeOffsets;
    for (let i = 0; i < units.length; i += 1) {
      const u = units[i];
      const seg = segs[i];
      const hoodY = seg.y - 42;
      const specTopY = seg.y + 6;
      const specBotY = seg.y + seg.height - 6;
      const sensorY = seg.y + seg.height + b.thickness + 10;
      const tiltShift = computeSnellShift(u.tiltDeg || 0, seg.height - 12, nGlass);
      const split = u.specimen.retardation * (u.pathFactor || 1) * rayCfg.probeSplitScale;
      const intensity = Math.max(
        rayCfg.minVisibleIntensity,
        0.28 + 0.72 * (u.fieldMode === "DARK" ? (u.fringeClarity || 0) : (u.transmission || 0))
      );

      for (let pi = 0; pi < probeOffsets.length; pi += 1) {
        const px = u.x + probeOffsets[pi];
        probeRays.push({
          unitId: u.id,
          x0: px,
          hoodY: hoodY,
          specTopY: specTopY,
          specBotY: specBotY,
          sensorY: sensorY,
          exitX: px + tiltShift,
          split: split,
          intensity: intensity,
          polAngle: u.angle,
          order: u.specimen.retardation * (u.pathFactor || 1) * (0.45 + 0.55 * (u.fringeClarity || 0)),
          aligned: u.aligned
        });
      }
    }

    const totalBays = Math.max(1, rayOffsets.length * Math.max(1, units.length));
    state.lightPath.horizontalRays = horizontalRays;
    state.lightPath.probeRays = probeRays;
    state.lightPath.receiverFlux = fluxSum / rayOffsets.length;
    state.lightPath.birefringenceSplitAvg = splitSum / totalBays;
  }

  root.G12288 = root.G12288 || {};
  root.G12288.RayOptics = {
    computeSnellShift: computeSnellShift,
    solveLightPath: solveLightPath
  };
})(window);
