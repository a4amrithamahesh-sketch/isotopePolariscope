/* G12288 ISOTOPE POLARISCOPE — Phase 4 Game Entity Factories */
(function (root) {
  "use strict";

  function degToRad(deg) {
    return (deg * Math.PI) / 180;
  }

  function createPlayer(config) {
    const p = config.PLAYER;
    return {
      x: p.startX,
      y: p.groundY,
      prevX: p.startX,
      prevY: p.groundY,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      onPlatformId: "floor-main",
      walkCycle: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDir: 1,
      dashAfterimages: [],
      energy: 40,
      maxEnergy: 100,
      tokensCollected: 0,
      aimX: config.BRIDGE.startX + 78,
      aimY: config.BRIDGE.deckY + 34,
      activeUnitId: 0
    };
  }

  function createPolariscopeUnits(config, bridgeSegments) {
    const pc = config.POLARISCOPES;
    const units = [];

    for (let i = 0; i < bridgeSegments.length; i += 1) {
      const seg = bridgeSegments[i];
      const angle = degToRad(pc.initialAnglesDeg[i % pc.initialAnglesDeg.length]);
      const targetAngle = degToRad(pc.targetAnglesDeg[i % pc.targetAnglesDeg.length]);
      const analyzerOffset = degToRad(pc.analyzerOffsetsDeg[i % pc.analyzerOffsetsDeg.length]);
      const analyzerAngle = angle + analyzerOffset;
      const tiltDeg = pc.initialTiltsDeg[i % pc.initialTiltsDeg.length];
      const targetTiltDeg = pc.targetTiltsDeg[i % pc.targetTiltsDeg.length];
      const specimen = pc.specimens[i % pc.specimens.length];

      units.push({
        id: i,
        code: "PU-0" + (i + 1),
        bayCode: seg.code,
        x: seg.centerX,
        y: seg.y + pc.unitYOffset,
        radius: pc.radius,
        angle: angle,
        prevAngle: angle,
        analyzerAngle: analyzerAngle,
        prevAnalyzerAngle: analyzerAngle,
        targetAngle: targetAngle,
        tiltDeg: tiltDeg,
        prevTiltDeg: tiltDeg,
        targetTiltDeg: targetTiltDeg,
        tiltVel: 0,
        analyzerVel: 0,
        pathFactor: 1,
        tiltScore: 0,
        specimen: specimen,
        fieldMode: "DARK",
        quarterWaveActive: false,
        transmission: 0,
        crossAngleDeg: 90,
        fringeClarity: 0,
        retardationNm: 0,
        polScore: 0,
        crossScore: 0,
        isoclinicAngle: 0,
        angularVel: 0,
        alignment: 0,
        aligned: false,
        justAlignedTimer: 0,
        hovered: false,
        selected: i === 0,
        inspected: i === 0,
        stressHint: 0.25 + ((i * 19) % 45) / 100
      });
    }

    return units;
  }

  function createEnergyTokens(config) {
    const b = config.BRIDGE;
    const total = config.TOKENS.count;
    const span = b.endX - b.startX;
    const floorY = config.LAB.floorY;
    const tokens = [];
    const palette = ["cyan", "emerald", "amber"];

    for (let i = 0; i < total; i += 1) {
      const norm = i / (total - 1);
      const x = Math.round(b.startX - 55 + norm * (span + 110));
      const elevated = i % 3 === 1;
      const baseY = elevated ? floorY - 82 : floorY - 36;

      tokens.push({
        id: i,
        code: "E-" + String(i + 1).padStart(2, "0"),
        x: x,
        y: baseY,
        baseX: x,
        baseY: baseY,
        radius: config.TOKENS.radius,
        energyValue: config.TOKENS.energyValue,
        hue: palette[i % palette.length],
        bobPhase: i * 0.85,
        spin: i * 0.6,
        collected: false,
        magnetized: false
      });
    }

    return tokens;
  }

  function createObjectives(tokenCount, unitCount) {
    return [
      {
        id: "OBJ-01",
        label: "COLLECT ISOTOPE TOKENS",
        current: 0,
        target: Math.min(5, tokenCount),
        complete: false
      },
      {
        id: "OBJ-02",
        label: "INSPECT POLARISCOPE UNITS",
        current: 1,
        target: Math.min(3, unitCount),
        complete: false
      },
      {
        id: "OBJ-03",
        label: "ALIGN CROSS-FILTERS",
        current: 0,
        target: unitCount,
        complete: false
      },
      {
        id: "OBJ-04",
        label: "STABILIZE GLASS BRIDGE",
        current: 0,
        target: 1,
        complete: false
      }
    ];
  }

  root.G12288 = root.G12288 || {};
  root.G12288.Entities = {
    createPlayer: createPlayer,
    createPolariscopeUnits: createPolariscopeUnits,
    createEnergyTokens: createEnergyTokens,
    createObjectives: createObjectives
  };
})(window);
