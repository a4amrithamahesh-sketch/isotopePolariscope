/* G12288 ISOTOPE POLARISCOPE — Phase 9 Transparent Glass Bridge Stress Detection System */
(function (root) {
  "use strict";

  function buildFaultPolylines(bay, seg) {
    const cx = seg.centerX;
    const cy = seg.centerY;
    const type = bay.type;

    if (type === "notched-beam") {
      return [
        [
          { x: cx - 32, y: seg.y + 8 },
          { x: cx - 8, y: seg.y + 18 },
          { x: cx, y: seg.y + 22 },
          { x: cx + 10, y: seg.y + 16 },
          { x: cx + 32, y: seg.y + 8 }
        ],
        [
          { x: cx - 28, y: seg.y + seg.height - 8 },
          { x: cx, y: seg.y + seg.height - 22 },
          { x: cx + 28, y: seg.y + seg.height - 8 }
        ]
      ];
    }
    if (type === "twin-hole") {
      return [
        [
          { x: cx - 54, y: cy + 16 },
          { x: cx - 34, y: cy - 8 },
          { x: cx, y: cy - 12 },
          { x: cx + 34, y: cy - 8 },
          { x: cx + 54, y: cy + 16 }
        ],
        [
          { x: cx - 52, y: cy - 14 },
          { x: cx - 34, y: cy + 10 },
          { x: cx + 34, y: cy + 10 },
          { x: cx + 52, y: cy - 14 }
        ]
      ];
    }
    if (type === "arch-rib") {
      return [
        [
          { x: seg.x + 16, y: seg.y + seg.height - 10 },
          { x: cx - 36, y: cy - 8 },
          { x: cx, y: seg.y + 14 },
          { x: cx + 36, y: cy - 8 },
          { x: seg.x + seg.width - 16, y: seg.y + seg.height - 10 }
        ]
      ];
    }
    if (type === "center-crack") {
      return [
        [
          { x: cx - 44, y: cy + 12 },
          { x: cx - 22, y: cy + 2 },
          { x: cx - 4, y: cy - 6 },
          { x: cx + 14, y: cy + 4 },
          { x: cx + 38, y: cy - 10 }
        ],
        [
          { x: cx - 18, y: cy - 18 },
          { x: cx, y: cy },
          { x: cx + 16, y: cy + 18 }
        ]
      ];
    }
    return [
      [
        { x: seg.x + 18, y: seg.y + 18 },
        { x: cx - 24, y: cy + 12 },
        { x: cx, y: cy - 10 },
        { x: cx + 26, y: cy + 14 },
        { x: seg.x + seg.width - 18, y: seg.y + 18 }
      ]
    ];
  }

  function updateBridgeStressDetection(state, config) {
    const units = state.polariscopes;
    const segs = state.bridge.segments;
    const cfg = config.STRESS_DETECTION;
    const bays = [];

    let visibilitySum = 0;
    let detectedFaults = 0;
    let criticalIdx = 0;
    let highestHiddenRisk = -1;

    for (let i = 0; i < units.length; i += 1) {
      const u = units[i];
      const seg = segs[i];
      const trueStress = cfg.nominalStressByBay[i % cfg.nominalStressByBay.length];

      // Visibility depends directly on polarizer alignment, analyzer crossing, and tilt path
      const crossFactor = 0.25 + 0.75 * (u.crossScore || 0);
      const tiltFactor = 0.45 + 0.55 * (u.tiltScore || 0);
      const polFactor = 0.2 + 0.8 * (u.polScore || 0);
      const qwpBoost = u.quarterWaveActive ? 1.12 : 1.0;

      const rawVis = Math.min(1, polFactor * crossFactor * tiltFactor * qwpBoost + (u.aligned ? 0.22 : 0));
      const visibility = Math.max(0.05, Math.min(1, rawVis));

      const faultRevealed = visibility >= cfg.faultRevealThreshold;
      if (faultRevealed) {
        detectedFaults += 1;
      }

      const detectedMPa = trueStress * cfg.maxStressMPa * visibility;
      let status = "HIDDEN";
      if (faultRevealed) {
        if (trueStress >= cfg.criticalThreshold) {
          status = "CRITICAL";
        } else if (trueStress >= cfg.elevatedThreshold) {
          status = "ELEVATED";
        } else {
          status = "NOMINAL";
        }
      } else if (visibility >= 0.35) {
        status = "PARTIAL";
      }

      const hiddenRisk = trueStress * (1 - visibility);
      if (hiddenRisk > highestHiddenRisk) {
        highestHiddenRisk = hiddenRisk;
        criticalIdx = i;
      }

      const fringeMismatch = Math.max(0, 1 - (u.alignment || 0));
      const faultLines = buildFaultPolylines({ type: u.specimen.type }, seg);

      bays.push({
        id: i,
        code: seg.code,
        unitCode: u.code,
        trueStress: trueStress,
        peakStressMPa: Math.round(trueStress * cfg.maxStressMPa),
        detectedMPa: Math.round(detectedMPa),
        visibility: visibility,
        faultRevealed: faultRevealed,
        status: status,
        fringeMismatch: fringeMismatch,
        tiltDeg: u.tiltDeg || 0,
        faultLines: faultLines,
        jointLinkedNext: false
      });

      visibilitySum += visibility;
    }

    // Inter-bay structural load-transfer continuity between adjacent revealed bays
    for (let i = 0; i < bays.length - 1; i += 1) {
      bays[i].jointLinkedNext = bays[i].visibility >= 0.5 && bays[i + 1].visibility >= 0.5;
    }

    const coveragePct = Math.round((visibilitySum / Math.max(1, bays.length)) * 100);
    state.stressDetection = {
      bays: bays,
      coveragePct: coveragePct,
      detectedFaults: detectedFaults,
      totalFaults: bays.length,
      criticalBayIndex: criticalIdx
    };
  }

  root.G12288 = root.G12288 || {};
  root.G12288.BridgeStressSystem = {
    updateBridgeStressDetection: updateBridgeStressDetection
  };
})(window);
