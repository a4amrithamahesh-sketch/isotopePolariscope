/* G12288 ISOTOPE POLARISCOPE — Photoelastic & Polariscope Optical Physics */
(function (root) {
  "use strict";

  const TWO_PI = Math.PI * 2;

  function normalizeAnglePi(rad) {
    let a = rad % Math.PI;
    if (a < 0) a += Math.PI;
    return a;
  }

  function normalizeAngleDeg180(rad) {
    let d = (rad * 180) / Math.PI;
    d = d % 180;
    if (d < 0) d += 180;
    return d;
  }

  function axialDiff(a, b) {
    let d = (a - b) % Math.PI;
    if (d > Math.PI * 0.5) d -= Math.PI;
    if (d < -Math.PI * 0.5) d += Math.PI;
    return d;
  }

  /**
   * Malus's law transmission intensity between polarizer and analyzer axes.
   * Returns 0 (perfectly crossed dark-field) to 1 (parallel bright-field).
   */
  function computeMalusTransmission(polarizerAngle, analyzerAngle) {
    const c = Math.cos(analyzerAngle - polarizerAngle);
    return c * c;
  }

  /**
   * Photoelastic stress-optic intensity equation:
   * Dark-field:   I = sin^2(2 * theta) * sin^2(delta / 2)
   * Bright-field: I = 1 - sin^2(2 * theta) * sin^2(delta / 2)
   * With quarter-wave plate active, isoclinic extinction term sin^2(2*theta) -> 1.
   */
  function computePhotoelasticIntensity(thetaRel, retardation, isDarkField, quarterWaveActive) {
    const isoclinic = quarterWaveActive ? 1.0 : Math.pow(Math.sin(2 * thetaRel), 2);
    const isochromatic = Math.pow(Math.sin(retardation * 0.5), 2);
    const stressSignal = isoclinic * isochromatic;
    return isDarkField ? stressSignal : 1 - stressSignal;
  }

  /**
   * Maps optical path difference (fringe order 0..3.5) to realistic photoelastic
   * Newton/isochromatic interference RGB colors.
   */
  function sampleIsochromaticColor(order, alpha) {
    const stops = [
      [18, 28, 62],     // 0.0: dark indigo (zero-order fringe)
      [56, 214, 245],   // 0.5: optical cyan
      [235, 248, 255],  // 1.0: bright white-blue
      [245, 196, 68],   // 1.5: straw amber
      [226, 92, 168],   // 2.0: first-order magenta
      [57, 230, 168],   // 2.6: second-order emerald
      [245, 142, 66]    // 3.2: second-order amber-orange
    ];

    const scaled = Math.max(0, Math.min(stops.length - 1.001, (order / 3.2) * (stops.length - 1)));
    const idx = Math.floor(scaled);
    const frac = scaled - idx;
    const c0 = stops[idx];
    const c1 = stops[idx + 1];

    const r = Math.round(c0[0] + (c1[0] - c0[0]) * frac);
    const g = Math.round(c0[1] + (c1[1] - c0[1]) * frac);
    const b = Math.round(c0[2] + (c1[2] - c0[2]) * frac);

    return "rgba(" + r + "," + g + "," + b + "," + alpha.toFixed(3) + ")";
  }

  /**
   * Snell's law optical path-length factor for tilted borosilicate plate.
   */
  function computeTiltPathFactor(tiltDeg, refractiveIndex) {
    const n = refractiveIndex || 1.52;
    const rad = (tiltDeg * Math.PI) / 180;
    const sinInternal = Math.max(-0.98, Math.min(0.98, Math.sin(rad) / n));
    const cosInternal = Math.sqrt(Math.max(0.05, 1 - sinInternal * sinInternal));
    return 1 / cosInternal;
  }

  /**
   * Evaluates full optical state for a single Vitic polariscope unit.
   */
  function evaluateUnitOptics(unit, config) {
    const pc = config.POLARISCOPES;
    const tolRad = (pc.alignmentToleranceDeg * Math.PI) / 180;
    const tiltTolDeg = pc.tiltToleranceDeg || 5.5;

    const transmission = computeMalusTransmission(unit.angle, unit.analyzerAngle);
    const crossDelta = Math.abs(axialDiff(unit.analyzerAngle, unit.angle));
    const crossAngleDeg = (crossDelta * 180) / Math.PI;
    const isDarkField = unit.fieldMode === "DARK";

    // Snell refraction optical path amplification from filter tilt
    const pathFactor = computeTiltPathFactor(unit.tiltDeg || 0, pc.glassRefractiveIndex);

    // Distance of polarizer from specimen principal stress target axis
    const polDiff = Math.abs(axialDiff(unit.angle, unit.targetAngle));
    const polScore = Math.max(0, 1 - polDiff / (Math.PI * 0.5));

    // Optimal cross-filter angle: 90 deg for DARK field, 0 deg for BRIGHT field
    const idealCross = isDarkField ? Math.PI * 0.5 : 0;
    const analyzerError = Math.abs(crossDelta - idealCross);
    const crossScore = Math.max(0, 1 - analyzerError / (Math.PI * 0.5));

    // Tilt alignment score relative to specimen target inclination
    const tiltDiffDeg = Math.abs((unit.tiltDeg || 0) - (unit.targetTiltDeg || 0));
    const tiltScore = Math.max(0, 1 - tiltDiffDeg / (pc.maxTiltDeg || 35));

    // Contrast / stress-fringe clarity peaks when crossed, aligned, and tilt-matched
    const fringeClarity = Math.pow(polScore * 0.56 + crossScore * 0.24 + tiltScore * 0.2, 1.3);
    const alignment = polScore * 0.56 + crossScore * 0.24 + tiltScore * 0.2;

    // Effective retardation in nanometers shifted by Snell tilt path factor
    const retardationNm = Math.round(
      unit.specimen.retardation * pathFactor * 240 * (0.25 + 0.75 * fringeClarity)
    );

    const aligned =
      polDiff <= tolRad &&
      analyzerError <= tolRad * 1.45 &&
      tiltDiffDeg <= tiltTolDeg;

    unit.transmission = transmission;
    unit.crossAngleDeg = crossAngleDeg;
    unit.fringeClarity = fringeClarity;
    unit.retardationNm = retardationNm;
    unit.pathFactor = pathFactor;
    unit.alignment = alignment;
    unit.polScore = polScore;
    unit.crossScore = crossScore;
    unit.tiltScore = tiltScore;
    unit.isoclinicAngle = normalizeAnglePi(unit.angle - unit.targetAngle);
    unit.aligned = aligned;
    return unit;
  }

  function computeBenchMetrics(units) {
    if (!units || units.length === 0) {
      return { avgTransmission: 0, avgClarity: 0, alignedCount: 0, crossedCount: 0 };
    }
    let transSum = 0;
    let claritySum = 0;
    let alignedCount = 0;
    let crossedCount = 0;

    for (let i = 0; i < units.length; i += 1) {
      const u = units[i];
      transSum += u.transmission || 0;
      claritySum += u.fringeClarity || 0;
      if (u.aligned) alignedCount += 1;
      if ((u.crossAngleDeg || 0) >= 82) crossedCount += 1;
    }

    return {
      avgTransmission: transSum / units.length,
      avgClarity: claritySum / units.length,
      alignedCount: alignedCount,
      crossedCount: crossedCount
    };
  }

  root.G12288 = root.G12288 || {};
  root.G12288.OpticalPhysics = {
    TWO_PI: TWO_PI,
    normalizeAnglePi: normalizeAnglePi,
    normalizeAngleDeg180: normalizeAngleDeg180,
    axialDiff: axialDiff,
    computeMalusTransmission: computeMalusTransmission,
    computePhotoelasticIntensity: computePhotoelasticIntensity,
    computeTiltPathFactor: computeTiltPathFactor,
    sampleIsochromaticColor: sampleIsochromaticColor,
    evaluateUnitOptics: evaluateUnitOptics,
    computeBenchMetrics: computeBenchMetrics
  };
})(window);
