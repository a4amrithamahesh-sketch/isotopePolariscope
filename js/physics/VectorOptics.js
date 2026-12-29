/* G12288 ISOTOPE POLARISCOPE — Phase 8 Vector Reflection, Jones Calculus & Stress-Tensor Fields */
(function (root) {
  "use strict";

  const AIR_N = 1.0;

  // --- 2D Vector Helpers ---
  function vecFromAngle(rad) {
    return { x: Math.cos(rad), y: Math.sin(rad) };
  }

  function dot(a, b) {
    return a.x * b.x + a.y * b.y;
  }

  function normalize(v) {
    const len = Math.hypot(v.x, v.y) || 1;
    return { x: v.x / len, y: v.y / len };
  }

  function reflect(incident, normal) {
    const d = dot(incident, normal);
    return {
      x: incident.x - 2 * d * normal.x,
      y: incident.y - 2 * d * normal.y
    };
  }

  // --- Complex 2x2 Jones Calculus Helpers (re/im tuples) ---
  function cMul(a, b) {
    return { r: a.r * b.r - a.i * b.i, i: a.r * b.i + a.i * b.r };
  }

  function cAdd(a, b) {
    return { r: a.r + b.r, i: a.i + b.i };
  }

  function cAbs2(a) {
    return a.r * a.r + a.i * a.i;
  }

  function jonesApplyMat(M, v) {
    return [
      cAdd(cMul(M[0][0], v[0]), cMul(M[0][1], v[1])),
      cAdd(cMul(M[1][0], v[0]), cMul(M[1][1], v[1]))
    ];
  }

  function jonesLinearPolarizer(theta) {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return [
      [{ r: c * c, i: 0 }, { r: c * s, i: 0 }],
      [{ r: c * s, i: 0 }, { r: s * s, i: 0 }]
    ];
  }

  function jonesRetarder(theta, delta) {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const c2 = c * c;
    const s2 = s * s;
    const cs = c * s;
    const half = delta * 0.5;
    const ePos = { r: Math.cos(half), i: Math.sin(half) };
    const eNeg = { r: Math.cos(half), i: -Math.sin(half) };

    const m00 = cAdd({ r: c2 * ePos.r, i: c2 * ePos.i }, { r: s2 * eNeg.r, i: s2 * eNeg.i });
    const m11 = cAdd({ r: s2 * ePos.r, i: s2 * ePos.i }, { r: c2 * eNeg.r, i: c2 * eNeg.i });
    const diff = { r: ePos.r - eNeg.r, i: ePos.i - eNeg.i };
    const m01 = { r: cs * diff.r, i: cs * diff.i };
    return [
      [m00, m01],
      [m01, m11]
    ];
  }

  /**
   * Computes exact Jones-matrix transmission & Stokes ellipticity for the optical train:
   * Input -> Polarizer(polAng) -> Glass Retarder(stressAxis, delta) -> [QWP] -> Analyzer(anaAng)
   */
  function evaluateJonesChain(polAng, stressAxis, delta, anaAng, quarterWaveActive) {
    let e = [{ r: Math.cos(polAng), i: 0 }, { r: Math.sin(polAng), i: 0 }];
    const retMat = jonesRetarder(stressAxis, delta);
    e = jonesApplyMat(retMat, e);

    if (quarterWaveActive) {
      const qwpMat = jonesRetarder(polAng + Math.PI * 0.25, Math.PI * 0.5);
      e = jonesApplyMat(qwpMat, e);
    }

    const s0 = cAbs2(e[0]) + cAbs2(e[1]);
    // Stokes S3 = 2 * Im(Ex* * Ey)
    const exConjEy = cMul({ r: e[0].r, i: -e[0].i }, e[1]);
    const s3 = 2 * exConjEy.i;
    const ellipticity = s0 > 1e-6 ? Math.min(1, Math.abs(s3) / s0) : 0;

    const anaMat = jonesLinearPolarizer(anaAng);
    const out = jonesApplyMat(anaMat, e);
    const intensity = Math.max(0, Math.min(1, cAbs2(out[0]) + cAbs2(out[1])));

    return {
      intensity: intensity,
      ellipticity: ellipticity,
      ex: out[0].r,
      ey: out[1].r
    };
  }

  /**
   * Computes Fresnel reflectance coefficients (Rs, Rp, polarization-weighted R)
   * and exact reflected ray vector using surface normal derived from live tilt.
   */
  function evaluateFresnelReflection(tiltDeg, polAngle, refractiveIndex) {
    const n2 = refractiveIndex || 1.52;
    const tiltRad = (tiltDeg * Math.PI) / 180;
    const normal = normalize({ x: Math.sin(tiltRad), y: -Math.cos(tiltRad) });
    const incident = normalize({ x: 0.28, y: 0.96 }); // Slight angled collimated probe incidence
    const reflected = normalize(reflect(incident, normal));

    const cosI = Math.max(0.01, Math.min(1, Math.abs(dot(incident, normal))));
    const sinI = Math.sqrt(Math.max(0, 1 - cosI * cosI));
    const sinT = Math.min(0.99, (AIR_N / n2) * sinI);
    const cosT = Math.sqrt(Math.max(0.01, 1 - sinT * sinT));

    const rsNum = AIR_N * cosI - n2 * cosT;
    const rsDen = AIR_N * cosI + n2 * cosT;
    const rpNum = AIR_N * cosT - n2 * cosI;
    const rpDen = AIR_N * cosT + n2 * cosI;

    const rs = (rsNum * rsNum) / (rsDen * rsDen);
    const rp = (rpNum * rpNum) / (rpDen * rpDen);
    const sinP = Math.sin(polAngle);
    const cosP = Math.cos(polAngle);
    const weightedR = rs * sinP * sinP + rp * cosP * cosP;
    const brewsterAngleDeg = (Math.atan(n2 / AIR_N) * 180) / Math.PI;

    return {
      normal: normal,
      incident: incident,
      reflected: reflected,
      rs: rs,
      rp: rp,
      weightedR: weightedR,
      brewsterAngleDeg: brewsterAngleDeg,
      incidenceDeg: (Math.acos(cosI) * 180) / Math.PI
    };
  }

  /**
   * Analytic stress-tensor field sampler per specimen geometry.
   * Coordinates u, v are normalized in [-1, 1] x [-1, 1].
   * Returns { magnitude (0..3.6), theta (principal stress direction radians) }.
   */
  function sampleStressTensor(u, v, specimen, pathFactor, timePulse) {
    const type = specimen.type;
    const base = specimen.retardation * pathFactor * (0.94 + 0.06 * timePulse);
    let mag = 0.2;
    let theta = 0;

    if (type === "notched-beam") {
      const topDist = Math.hypot(u * 1.4, (v + 0.85) * 1.15);
      const botDist = Math.hypot(u * 1.4, (v - 0.85) * 1.15);
      const bend = Math.abs(v) * 0.9;
      const notch = Math.exp(-topDist * topDist * 5.2) + Math.exp(-botDist * botDist * 5.2);
      mag = base * (0.28 + 0.65 * notch + 0.35 * bend);
      theta = Math.atan2(v, u) * 0.55;
    } else if (type === "twin-hole") {
      const d1 = Math.hypot((u + 0.42) * 1.6, v * 1.2);
      const d2 = Math.hypot((u - 0.42) * 1.6, v * 1.2);
      const hole1 = Math.exp(-Math.pow(d1 - 0.22, 2) * 14);
      const hole2 = Math.exp(-Math.pow(d2 - 0.22, 2) * 14);
      mag = base * (0.22 + 0.88 * (hole1 + hole2) * 0.65);
      theta = (d1 < d2) ? Math.atan2(v, u + 0.42) : Math.atan2(v, u - 0.42);
    } else if (type === "arch-rib") {
      const archCurve = v - (-0.35 + u * u * 0.85);
      const crown = Math.exp(-archCurve * archCurve * 6.5);
      mag = base * (0.2 + 0.8 * crown * (0.6 + 0.4 * Math.abs(u)));
      theta = Math.atan(1.7 * u);
    } else if (type === "center-crack") {
      const tipL = Math.hypot((u + 0.28) * 1.8, v * 1.35);
      const tipR = Math.hypot((u - 0.28) * 1.8, v * 1.35);
      const singularity = 0.72 / (0.22 + Math.min(tipL, tipR));
      mag = base * Math.min(1.5, 0.16 + singularity * 0.36);
      theta = (tipL < tipR) ? Math.atan2(v, u + 0.28) * 0.5 : Math.atan2(v, u - 0.28) * 0.5;
    } else {
      // stepped-truss
      const stepL = Math.exp(-Math.pow((u + 0.55) * 3.5, 2));
      const stepR = Math.exp(-Math.pow((u - 0.55) * 3.5, 2));
      const shear = Math.abs(Math.sin((u * 2.5 + v * 1.2) * Math.PI));
      mag = base * (0.24 + 0.52 * (stepL + stepR) + 0.32 * shear * Math.abs(v));
      theta = Math.atan2(v * 0.8, u + 0.01) * 0.7 + (stepL - stepR) * 0.5;
    }

    return { magnitude: Math.max(0, Math.min(3.5, mag)), theta: theta };
  }

  /**
   * Computes RGB byte triple [r,g,b] for photoelastic interference order.
   */
  function sampleIsochromaticRGB(order) {
    const stops = [
      [14, 24, 58],
      [52, 210, 245],
      [230, 248, 255],
      [245, 194, 68],
      [226, 88, 166],
      [57, 230, 168],
      [245, 138, 62]
    ];
    const scaled = Math.max(0, Math.min(stops.length - 1.001, (order / 3.2) * (stops.length - 1)));
    const idx = Math.floor(scaled);
    const f = scaled - idx;
    const a = stops[idx];
    const b = stops[idx + 1];
    return [
      Math.round(a[0] + (b[0] - a[0]) * f),
      Math.round(a[1] + (b[1] - a[1]) * f),
      Math.round(a[2] + (b[2] - a[2]) * f)
    ];
  }

  /**
   * Evaluates all vector optics fields for one polariscope unit.
   */
  function updateUnitVectorOptics(unit, config) {
    const nGlass = config.POLARISCOPES.glassRefractiveIndex || 1.52;
    const fresnel = evaluateFresnelReflection(unit.tiltDeg || 0, unit.angle, nGlass);
    const delta = unit.specimen.retardation * (unit.pathFactor || 1) * 1.45;
    const jones = evaluateJonesChain(
      unit.angle,
      unit.targetAngle,
      delta,
      unit.analyzerAngle,
      unit.quarterWaveActive
    );

    unit.vectorOptics = {
      fresnelRs: fresnel.rs,
      fresnelRp: fresnel.rp,
      fresnelR: fresnel.weightedR,
      incidenceDeg: fresnel.incidenceDeg,
      brewsterAngleDeg: fresnel.brewsterAngleDeg,
      normal: fresnel.normal,
      reflected: fresnel.reflected,
      jonesIntensity: jones.intensity,
      ellipticity: jones.ellipticity
    };
  }

  root.G12288 = root.G12288 || {};
  root.G12288.VectorOptics = {
    vecFromAngle: vecFromAngle,
    dot: dot,
    normalize: normalize,
    reflect: reflect,
    evaluateJonesChain: evaluateJonesChain,
    evaluateFresnelReflection: evaluateFresnelReflection,
    sampleStressTensor: sampleStressTensor,
    sampleIsochromaticRGB: sampleIsochromaticRGB,
    updateUnitVectorOptics: updateUnitVectorOptics
  };
})(window);
