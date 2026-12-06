import { LINING_MATERIALS } from '../data/liningMaterials';
import {
  CanalInputs,
  ChannelShape,
  CurvePoint,
  EngineeringCheck,
  FlowRegime,
  HydraulicResults,
  OptimumRecommendation,
  OverallDesignStatus,
  UnitSystem,
} from '../types/canal';

interface GeometryProps {
  area: number;
  perimeter: number;
  topWidth: number;
  radius: number;
  hydraulicDepth: number;
}

export function getConstants(unitSystem: UnitSystem) {
  if (unitSystem === 'si') {
    return {
      ku: 1.0,
      g: 9.80665,
      gamma: 9806.65,
      nu: 1.004e-6,
      lengthUnit: 'm',
      areaUnit: 'm²',
      volUnit: 'm³',
      flowUnit: 'm³/s',
      velUnit: 'm/s',
      stressUnit: 'Pa',
      thickUnit: 'mm',
      irrigUnit: 'ha',
      lengthFactorFromM: 1,
      flowFactorFromCms: 1,
      stressFactorFromPa: 1,
      thickFactorToLength: 0.001,
    };
  }
  return {
    ku: 1.4859,
    g: 32.174,
    gamma: 62.4,
    nu: 1.08e-5,
    lengthUnit: 'ft',
    areaUnit: 'ft²',
    volUnit: 'ft³',
    flowUnit: 'cfs',
    velUnit: 'ft/s',
    stressUnit: 'psf',
    thickUnit: 'in',
    irrigUnit: 'ac',
    lengthFactorFromM: 3.2808399,
    flowFactorFromCms: 35.3146667,
    stressFactorFromPa: 0.0208854,
    thickFactorToLength: 1 / 12,
  };
}

export function computeRequiredIrrigableDischarge(inputs: CanalInputs): number {
  if (!inputs.useIrrigableArea) {
    return Math.max(0.001, inputs.targetDischarge);
  }
  const consts = getConstants(inputs.unitSystem);
  // 1 hectare = 2.47105381 acres; 1 cusec = 0.0283168466 m³/s
  const areaAcres =
    inputs.irrigableAreaUnit === 'acres'
      ? Math.max(0, inputs.irrigableArea)
      : Math.max(0, inputs.irrigableArea) * 2.47105381;
  const duty = Math.max(1, inputs.dutyAcresPerCusec);
  const eff = Math.min(1.0, Math.max(0.25, inputs.conveyanceEfficiency / 100));
  const opFactor = 24 / Math.min(24, Math.max(4, inputs.operatingHoursPerDay));

  const qReqCusec = (areaAcres / (duty * eff)) * opFactor;
  if (inputs.unitSystem === 'us') {
    return qReqCusec;
  }
  return qReqCusec * 0.0283168466 * consts.flowFactorFromCms;
}

export function computeGeometry(
  shape: ChannelShape,
  y: number,
  bOrD: number,
  z: number
): GeometryProps {
  if (y <= 0) {
    return { area: 0, perimeter: 0, topWidth: 0, radius: 0, hydraulicDepth: 0 };
  }

  let area = 0;
  let perimeter = 0;
  let topWidth = 0;

  switch (shape) {
    case 'trapezoidal': {
      const b = Math.max(0.0001, bOrD);
      const slope = Math.max(0, z);
      area = (b + slope * y) * y;
      perimeter = b + 2 * y * Math.sqrt(1 + slope * slope);
      topWidth = b + 2 * slope * y;
      break;
    }
    case 'rectangular': {
      const b = Math.max(0.0001, bOrD);
      area = b * y;
      perimeter = b + 2 * y;
      topWidth = b;
      break;
    }
    case 'triangular': {
      const slope = Math.max(0.05, z);
      area = slope * y * y;
      perimeter = 2 * y * Math.sqrt(1 + slope * slope);
      topWidth = 2 * slope * y;
      break;
    }
    case 'circular': {
      const D = Math.max(0.01, bOrD);
      const clampedY = Math.min(Math.max(y, 1e-6), D - 1e-6);
      const cosArg = Math.min(1, Math.max(-1, 1 - (2 * clampedY) / D));
      const theta = 2 * Math.acos(cosArg);
      area = ((D * D) / 8) * (theta - Math.sin(theta));
      perimeter = (D * theta) / 2;
      topWidth = D * Math.sin(theta / 2);
      break;
    }
    case 'parabolic': {
      const bp = Math.max(0.01, bOrD);
      topWidth = 2 * Math.sqrt(bp * y);
      area = (2 / 3) * topWidth * y;
      const x = (4 * y) / Math.max(topWidth, 1e-6);
      if (x < 0.01) {
        perimeter = topWidth * (1 + (x * x) / 6);
      } else {
        const root = Math.sqrt(1 + x * x);
        perimeter = (topWidth / 2) * (root + Math.log(x + root) / x);
      }
      break;
    }
  }

  const radius = perimeter > 0 ? area / perimeter : 0;
  const hydraulicDepth = topWidth > 0 ? area / topWidth : 0;
  return { area, perimeter, topWidth, radius, hydraulicDepth };
}

export function manningDischarge(
  shape: ChannelShape,
  y: number,
  bOrD: number,
  z: number,
  n: number,
  s0: number,
  ku: number
): number {
  const geom = computeGeometry(shape, y, bOrD, z);
  if (geom.area <= 0 || geom.radius <= 0 || n <= 0 || s0 <= 0) return 0;
  return (ku / n) * geom.area * Math.pow(geom.radius, 2 / 3) * Math.sqrt(s0);
}

function solveBisection(
  fn: (x: number) => number,
  low: number,
  high: number,
  tol = 1e-6,
  maxIter = 100
): number {
  let lo = low;
  let hi = high;
  let fLo = fn(lo);
  for (let i = 0; i < maxIter; i++) {
    const mid = 0.5 * (lo + hi);
    const fMid = fn(mid);
    if (Math.abs(fMid) < tol || hi - lo < tol) {
      return mid;
    }
    if ((fLo > 0 && fMid > 0) || (fLo < 0 && fMid < 0)) {
      lo = mid;
      fLo = fMid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

export function solveNormalDepth(
  shape: ChannelShape,
  targetQ: number,
  bOrD: number,
  z: number,
  n: number,
  s0: number,
  ku: number
): { depth: number; error?: string } {
  if (targetQ <= 0 || n <= 0 || s0 <= 0) {
    return { depth: 0, error: 'Discharge, slope, and roughness must be positive.' };
  }

  if (shape === 'circular') {
    const D = bOrD;
    const yPeak = 0.93818 * D;
    const qPeak = manningDischarge('circular', yPeak, D, z, n, s0, ku);
    if (targetQ > qPeak) {
      return {
        depth: yPeak,
        error: `Required discharge exceeds circular conduit capacity (${qPeak.toFixed(3)}). Increase diameter or bed slope.`,
      };
    }
    const depth = solveBisection(
      (y) => manningDischarge('circular', y, D, z, n, s0, ku) - targetQ,
      1e-5,
      yPeak
    );
    return { depth };
  }

  let high = 1.0;
  let iter = 0;
  while (manningDischarge(shape, high, bOrD, z, n, s0, ku) < targetQ && iter < 40) {
    high *= 2;
    iter++;
  }
  const depth = solveBisection(
    (y) => manningDischarge(shape, y, bOrD, z, n, s0, ku) - targetQ,
    1e-5,
    high
  );
  return { depth };
}

export function solveBedWidth(
  shape: ChannelShape,
  targetQ: number,
  y: number,
  z: number,
  n: number,
  s0: number,
  ku: number
): { bedWidth: number; error?: string } {
  if (shape === 'triangular') {
    return {
      bedWidth: 0,
      error: 'Triangular channels have zero bedwidth; switch to Solve FSD or Optimum mode.',
    };
  }
  if (targetQ <= 0 || y <= 0 || n <= 0 || s0 <= 0) {
    return { bedWidth: 0.1, error: 'Inputs must be positive.' };
  }

  if (shape === 'circular') {
    const dMin = y / 0.938;
    const qAtMin = manningDischarge('circular', y, dMin, z, n, s0, ku);
    if (qAtMin >= targetQ) {
      return { bedWidth: dMin };
    }
    let high = Math.max(dMin * 1.5, 1.0);
    let iter = 0;
    while (manningDischarge('circular', y, high, z, n, s0, ku) < targetQ && iter < 40) {
      high *= 2;
      iter++;
    }
    const D = solveBisection(
      (d) => manningDischarge('circular', y, d, z, n, s0, ku) - targetQ,
      dMin,
      high
    );
    return { bedWidth: D };
  }

  const qMin = manningDischarge(shape, y, 0.01, z, n, s0, ku);
  if (qMin > targetQ) {
    return {
      bedWidth: 0.01,
      error: 'Entered FSD alone already passes more than required discharge even at minimal bedwidth.',
    };
  }
  let high = 2.0;
  let iter = 0;
  while (manningDischarge(shape, y, high, z, n, s0, ku) < targetQ && iter < 40) {
    high *= 2;
    iter++;
  }
  const b = solveBisection(
    (w) => manningDischarge(shape, y, w, z, n, s0, ku) - targetQ,
    0.01,
    high
  );
  return { bedWidth: b };
}

export function solveOptimalSection(
  shape: ChannelShape,
  targetQ: number,
  z: number,
  n: number,
  s0: number,
  ku: number
): { depth: number; bedWidth: number; sideSlope: number } {
  switch (shape) {
    case 'trapezoidal': {
      const slope = Math.max(0, z);
      const k = 2 * (Math.sqrt(1 + slope * slope) - slope);
      const factor = (ku / n) * (k + slope) * Math.pow(0.5, 2 / 3) * Math.sqrt(s0);
      const y = Math.pow(targetQ / Math.max(factor, 1e-12), 3 / 8);
      return { depth: y, bedWidth: k * y, sideSlope: slope };
    }
    case 'rectangular': {
      const factor = (ku / n) * 2 * Math.pow(0.5, 2 / 3) * Math.sqrt(s0);
      const y = Math.pow(targetQ / Math.max(factor, 1e-12), 3 / 8);
      return { depth: y, bedWidth: 2 * y, sideSlope: 0 };
    }
    case 'triangular': {
      const optZ = 1.0;
      const factor =
        (ku / n) * optZ * Math.pow(optZ / (2 * Math.sqrt(1 + optZ * optZ)), 2 / 3) * Math.sqrt(s0);
      const y = Math.pow(targetQ / Math.max(factor, 1e-12), 3 / 8);
      return { depth: y, bedWidth: 0, sideSlope: optZ };
    }
    case 'circular': {
      const factor = (ku / n) * (Math.PI / 8) * Math.pow(0.25, 2 / 3) * Math.sqrt(s0);
      const D = Math.pow(targetQ / Math.max(factor, 1e-12), 3 / 8);
      return { depth: 0.5 * D, bedWidth: D, sideSlope: 0 };
    }
    case 'parabolic': {
      let high = 1.0;
      let iter = 0;
      while (manningDischarge('parabolic', high, 2 * high, 0, n, s0, ku) < targetQ && iter < 40) {
        high *= 2;
        iter++;
      }
      const y = solveBisection(
        (val) => manningDischarge('parabolic', val, 2 * val, 0, n, s0, ku) - targetQ,
        1e-5,
        high
      );
      return { depth: y, bedWidth: 2 * y, sideSlope: 0 };
    }
  }
}

export function solveCriticalDepth(
  shape: ChannelShape,
  Q: number,
  bOrD: number,
  z: number,
  g: number
): number {
  if (Q <= 0) return 0;
  const critFn = (y: number) => {
    const geom = computeGeometry(shape, y, bOrD, z);
    if (geom.topWidth <= 0) return -Q * Q;
    return (g * Math.pow(geom.area, 3)) / geom.topWidth - Q * Q;
  };

  if (shape === 'circular') {
    const D = bOrD;
    const maxCrit = critFn(0.99 * D);
    if (maxCrit < 0) return 0.99 * D;
    return solveBisection(critFn, 1e-5, 0.99 * D);
  }

  let high = 1.0;
  let iter = 0;
  while (critFn(high) < 0 && iter < 40) {
    high *= 2;
    iter++;
  }
  return solveBisection(critFn, 1e-5, high);
}

/**
 * A.J.P. Ponrajah / Irrigation Department Sri Lanka & USBR Freeboard Guidelines:
 * - Field channels / small canals (Q <= 0.5 m³/s): 0.30 m min
 * - Distributaries (0.5 < Q <= 2.5 m³/s): 0.45 m
 * - Branch canals (2.5 < Q <= 10 m³/s): 0.60 m
 * - Main canals (Q > 10 m³/s): 0.75 m+ (cross-checked against sqrt(C * y))
 */
export function computePonrajahRecommendedFreeboard(
  y: number,
  Q: number,
  shape: ChannelShape,
  unitSystem: UnitSystem
): number {
  if (shape === 'circular') return 0;
  const consts = getConstants(unitSystem);
  const yM = y / consts.lengthFactorFromM;
  const qCms = Q / consts.flowFactorFromCms;

  let ponrajahFb = 0.3;
  if (qCms > 10) ponrajahFb = 0.75;
  else if (qCms > 2.5) ponrajahFb = 0.6;
  else if (qCms > 0.5) ponrajahFb = 0.45;
  else ponrajahFb = 0.3;

  // Also ensure freeboard scales gently with FSD (0.4 * FSD minimum for deep narrow sections, capped realistically)
  const depthScaled = Math.min(0.9, 0.4 * Math.max(0, yM));
  const fbMeters = Math.max(ponrajahFb, depthScaled);
  return Number((fbMeters * consts.lengthFactorFromM).toFixed(2));
}

export function calculateCanalHydraulics(inputs: CanalInputs): HydraulicResults {
  const consts = getConstants(inputs.unitSystem);
  const lining =
    LINING_MATERIALS.find((m) => m.id === inputs.liningId) ?? LINING_MATERIALS[0];

  const requiredDischarge = computeRequiredIrrigableDischarge(inputs);

  let solvedDepth = inputs.flowDepth;
  let solvedBedWidth = inputs.bedWidth;
  let solvedSideSlope = inputs.sideSlope;
  let solvedDischarge = inputs.targetDischarge;
  let errorMessage: string | undefined;

  if (inputs.mode === 'discharge') {
    if (inputs.shape === 'circular' && inputs.flowDepth >= inputs.bedWidth) {
      errorMessage =
        'Entered water depth meets or exceeds circular pipe diameter (D). Reduce depth or increase diameter for open-channel flow.';
    }
    solvedDischarge = manningDischarge(
      inputs.shape,
      inputs.flowDepth,
      inputs.bedWidth,
      inputs.sideSlope,
      inputs.manningN,
      inputs.bedSlope,
      consts.ku
    );
  } else if (inputs.mode === 'normalDepth') {
    const res = solveNormalDepth(
      inputs.shape,
      requiredDischarge,
      inputs.bedWidth,
      inputs.sideSlope,
      inputs.manningN,
      inputs.bedSlope,
      consts.ku
    );
    solvedDepth = res.depth;
    errorMessage = res.error;
    solvedDischarge = manningDischarge(
      inputs.shape,
      solvedDepth,
      inputs.bedWidth,
      inputs.sideSlope,
      inputs.manningN,
      inputs.bedSlope,
      consts.ku
    );
  } else if (inputs.mode === 'bedWidth') {
    const res = solveBedWidth(
      inputs.shape,
      requiredDischarge,
      inputs.flowDepth,
      inputs.sideSlope,
      inputs.manningN,
      inputs.bedSlope,
      consts.ku
    );
    solvedBedWidth = res.bedWidth;
    errorMessage = res.error;
    solvedDischarge = manningDischarge(
      inputs.shape,
      inputs.flowDepth,
      solvedBedWidth,
      inputs.sideSlope,
      inputs.manningN,
      inputs.bedSlope,
      consts.ku
    );
  } else if (inputs.mode === 'optimal') {
    const opt = solveOptimalSection(
      inputs.shape,
      requiredDischarge * 1.05, // 5% practical tolerance — never over-designed
      inputs.sideSlope,
      inputs.manningN,
      inputs.bedSlope,
      consts.ku
    );
    solvedDepth = opt.depth;
    solvedBedWidth = opt.bedWidth;
    solvedSideSlope = opt.sideSlope;
    solvedDischarge = manningDischarge(
      inputs.shape,
      solvedDepth,
      solvedBedWidth,
      solvedSideSlope,
      inputs.manningN,
      inputs.bedSlope,
      consts.ku
    );
  }

  const geom = computeGeometry(inputs.shape, solvedDepth, solvedBedWidth, solvedSideSlope);
  const velocity = geom.area > 0 ? solvedDischarge / geom.area : 0;
  const bByYRatio = solvedDepth > 0 ? solvedBedWidth / solvedDepth : 0;

  const froudeNumber =
    geom.hydraulicDepth > 0 ? velocity / Math.sqrt(consts.g * geom.hydraulicDepth) : 0;
  const reynoldsNumber = (velocity * geom.radius) / consts.nu;

  let flowRegime: FlowRegime = 'Subcritical';
  if (froudeNumber > 1.05) flowRegime = 'Supercritical';
  else if (froudeNumber >= 0.95) flowRegime = 'Critical';

  const criticalDepth = solveCriticalDepth(
    inputs.shape,
    solvedDischarge,
    solvedBedWidth,
    solvedSideSlope,
    consts.g
  );
  const critGeom = computeGeometry(
    inputs.shape,
    criticalDepth,
    solvedBedWidth,
    solvedSideSlope
  );
  const criticalVelocity = critGeom.area > 0 ? solvedDischarge / critGeom.area : 0;
  const criticalSlope =
    critGeom.area > 0 && critGeom.radius > 0
      ? Math.pow(
          (solvedDischarge * inputs.manningN) /
            (consts.ku * critGeom.area * Math.pow(critGeom.radius, 2 / 3)),
          2
        )
      : 0;

  const specificEnergy = solvedDepth + (velocity * velocity) / (2 * consts.g);
  const minSpecificEnergy =
    criticalDepth + (criticalVelocity * criticalVelocity) / (2 * consts.g);

  let alternateDepth: number | null = null;
  if (solvedDischarge > 0 && criticalDepth > 0 && Math.abs(froudeNumber - 1) > 0.02) {
    const energyFn = (y: number) => {
      const gAtY = computeGeometry(inputs.shape, y, solvedBedWidth, solvedSideSlope);
      if (gAtY.area <= 0) return 1e9;
      const vAtY = solvedDischarge / gAtY.area;
      return y + (vAtY * vAtY) / (2 * consts.g) - specificEnergy;
    };
    if (froudeNumber < 1) {
      const lo = Math.min(1e-4, criticalDepth * 0.1);
      const hi = criticalDepth * 0.999;
      if (hi > lo && energyFn(lo) > 0 && energyFn(hi) < 0) {
        alternateDepth = solveBisection(energyFn, lo, hi);
      }
    } else {
      const lo = criticalDepth * 1.001;
      const upper =
        inputs.shape === 'circular'
          ? solvedBedWidth * 0.99
          : Math.max(criticalDepth * 5, specificEnergy * 1.5);
      if (upper > lo && energyFn(lo) < 0 && energyFn(upper) > 0) {
        alternateDepth = solveBisection(energyFn, lo, upper);
      }
    }
  }

  const shearStress = consts.gamma * geom.radius * inputs.bedSlope;
  const conveyance =
    inputs.bedSlope > 0 ? solvedDischarge / Math.sqrt(inputs.bedSlope) : 0;
  const sectionFactor = geom.area * Math.sqrt(Math.max(0, geom.hydraulicDepth));

  const recommendedFreeboard = computePonrajahRecommendedFreeboard(
    solvedDepth,
    Math.max(solvedDischarge, requiredDischarge),
    inputs.shape,
    inputs.unitSystem
  );
  const effectiveFreeboard =
    inputs.shape === 'circular'
      ? Math.max(0, solvedBedWidth - solvedDepth)
      : inputs.autoFreeboard
        ? recommendedFreeboard
        : inputs.freeboard;

  const totalDepth =
    inputs.shape === 'circular' ? solvedBedWidth : solvedDepth + effectiveFreeboard;
  const totalGeom = computeGeometry(
    inputs.shape,
    inputs.shape === 'circular' ? 0.93818 * solvedBedWidth : totalDepth,
    solvedBedWidth,
    solvedSideSlope
  );
  const totalTopWidth =
    inputs.shape === 'circular' ? solvedBedWidth : totalGeom.topWidth;
  const bankfullDischarge = manningDischarge(
    inputs.shape,
    inputs.shape === 'circular' ? 0.93818 * solvedBedWidth : totalDepth,
    solvedBedWidth,
    solvedSideSlope,
    inputs.manningN,
    inputs.bedSlope,
    consts.ku
  );
  const capacityUtilizationPct =
    bankfullDischarge > 0 ? Math.min(200, (solvedDischarge / bankfullDischarge) * 100) : 0;

  // Compute Optimum Non-Overdesigned Section for the required Irrigable Area discharge
  const optTargetQ = requiredDischarge * 1.05; // 5% practical margin -> never over-designed
  const optRaw = solveOptimalSection(
    inputs.shape,
    optTargetQ,
    inputs.sideSlope,
    inputs.manningN,
    inputs.bedSlope,
    consts.ku
  );
  const roundDim = (val: number) =>
    val < 0.4
      ? Math.max(0.05, Math.round(val * 100) / 100)
      : Math.max(0.1, Math.round(val * 20) / 20);
  const stepIncrement = optRaw.depth < 0.4 ? 0.01 : 0.05;
  let optBedWidth =
    inputs.shape === 'triangular' ? 0 : roundDim(optRaw.bedWidth);
  let optFsd =
    inputs.shape === 'circular' ? Number((0.5 * optBedWidth).toFixed(3)) : roundDim(optRaw.depth);
  let optQ = manningDischarge(
    inputs.shape,
    optFsd,
    optBedWidth,
    optRaw.sideSlope,
    inputs.manningN,
    inputs.bedSlope,
    consts.ku
  );
  // Guarantee rounding never pulls the optimum section below required discharge
  let guardIter = 0;
  while (optQ < requiredDischarge * 1.005 && guardIter < 30) {
    if (inputs.shape === 'circular') {
      optBedWidth = Number((optBedWidth + stepIncrement).toFixed(2));
      optFsd = Number((0.5 * optBedWidth).toFixed(3));
    } else {
      optFsd = Number((optFsd + stepIncrement).toFixed(2));
    }
    optQ = manningDischarge(
      inputs.shape,
      optFsd,
      optBedWidth,
      optRaw.sideSlope,
      inputs.manningN,
      inputs.bedSlope,
      consts.ku
    );
    guardIter++;
  }
  const optGeom = computeGeometry(inputs.shape, optFsd, optBedWidth, optRaw.sideSlope);
  const optVel = optGeom.area > 0 ? optQ / optGeom.area : 0;
  const optFb = computePonrajahRecommendedFreeboard(
    optFsd,
    optQ,
    inputs.shape,
    inputs.unitSystem
  );
  const optTotalGeom = computeGeometry(
    inputs.shape,
    inputs.shape === 'circular' ? 0.93818 * optBedWidth : optFsd + optFb,
    optBedWidth,
    optRaw.sideSlope
  );
  const excavationAreaCurrent =
    inputs.shape === 'circular'
      ? Math.PI * Math.pow(solvedBedWidth / 2, 2) * 1.15
      : totalGeom.area;
  const excavationAreaOpt =
    inputs.shape === 'circular'
      ? Math.PI * Math.pow(optBedWidth / 2, 2) * 1.15
      : optTotalGeom.area;
  const excavationSavingsPct =
    excavationAreaCurrent > 0
      ? ((excavationAreaCurrent - excavationAreaOpt) / excavationAreaCurrent) * 100
      : 0;

  const optimumSection: OptimumRecommendation = {
    bedWidth: optBedWidth,
    fsd: optFsd,
    freeboard: optFb,
    sideSlope: optRaw.sideSlope,
    discharge: optQ,
    velocity: optVel,
    area: optGeom.area,
    excavationSavingsPct,
  };

  // Engineering Checks (Manning + Ponrajah)
  const vInMps = velocity / consts.lengthFactorFromM;
  const tauInPa = shearStress / consts.stressFactorFromPa;
  const capacityRatio = requiredDischarge > 0 ? solvedDischarge / requiredDischarge : 1;
  const capacityMarginPct = (capacityRatio - 1) * 100;

  const checks: EngineeringCheck[] = [];
  const overDesignReasons: string[] = [];

  // 1. Irrigable Area Discharge Adequacy & Over-Design Check
  const qReqCms = requiredDischarge / consts.flowFactorFromCms;
  const maxPracticalRatio = qReqCms < 0.25 ? 1.50 : 1.25;
  const maxPracticalPct = Math.round((maxPracticalRatio - 1) * 100);
  if (capacityRatio < 0.995) {
    checks.push({
      id: 'capacity',
      label: 'Irrigable Area Capacity',
      statusText: 'Insufficient Discharge',
      severity: 'fail',
      detail: `Canal capacity Q = ${solvedDischarge.toFixed(3)} ${consts.flowUnit} is below required Q_req = ${requiredDischarge.toFixed(3)} ${consts.flowUnit} (${capacityMarginPct.toFixed(1)}%). Increase Bedwidth, FSD, or Bed Slope.`,
    });
  } else if (capacityRatio > maxPracticalRatio) {
    overDesignReasons.push(
      `Canal capacity (${solvedDischarge.toFixed(2)} ${consts.flowUnit}) exceeds required irrigable demand (${requiredDischarge.toFixed(2)} ${consts.flowUnit}) by +${capacityMarginPct.toFixed(0)}%.`
    );
    checks.push({
      id: 'capacity',
      label: 'Irrigable Area Capacity',
      statusText: `Over-Designed (+${capacityMarginPct.toFixed(0)}%)`,
      severity: 'warn',
      detail: `Carries required ${requiredDischarge.toFixed(3)} ${consts.flowUnit}, but section is oversized (+${capacityMarginPct.toFixed(1)}% excess; practical limit +${maxPracticalPct}%).`,
    });
  } else {
    checks.push({
      id: 'capacity',
      label: 'Irrigable Area Capacity',
      statusText: 'Satisfied & Practical',
      severity: 'pass',
      detail: `Canal Q = ${solvedDischarge.toFixed(3)} ${consts.flowUnit} satisfies Q_req = ${requiredDischarge.toFixed(3)} ${consts.flowUnit} (+${capacityMarginPct.toFixed(1)}% margin, within practical limit).`,
    });
  }

  // 2. Flow Regime (Ponrajah subcritical preference)
  if (froudeNumber >= 0.90 && froudeNumber <= 1.12) {
    checks.push({
      id: 'regime',
      label: 'Flow Stability (Froude)',
      statusText: 'Near-Critical Undulation',
      severity: 'warn',
      detail: `Fr = ${froudeNumber.toFixed(3)} is in the unstable wave zone (0.90–1.12). Adjust bed slope or bedwidth.`,
    });
  } else if (froudeNumber > 1.12) {
    checks.push({
      id: 'regime',
      label: 'Flow Stability (Froude)',
      statusText: 'Supercritical Flow',
      severity: 'fail',
      detail: `Fr = ${froudeNumber.toFixed(3)} (> 1.0). Irrigation canals per Ponrajah must run subcritical (Fr < 0.90) to avoid standing waves and turnout instability.`,
    });
  } else {
    checks.push({
      id: 'regime',
      label: 'Flow Stability (Froude)',
      statusText: 'Subcritical & Stable',
      severity: 'pass',
      detail: `Fr = ${froudeNumber.toFixed(3)} (< 0.90). Smooth subcritical flow suitable for offtakes and anicuts.`,
    });
  }

  // 3. Non-Scouring Permissible Velocity Check
  const vMaxLocal = lining.vMax * consts.lengthFactorFromM;
  if (vInMps > lining.vMax) {
    checks.push({
      id: 'scour',
      label: 'Permissible Velocity (Scour)',
      statusText: 'Exceeds Safe Velocity',
      severity: 'fail',
      detail: `V = ${velocity.toFixed(2)} ${consts.velUnit} exceeds ${lining.name} limit of ${vMaxLocal.toFixed(2)} ${consts.velUnit} (τ₀ = ${shearStress.toFixed(1)} ${consts.stressUnit}).`,
    });
  } else if (vInMps > lining.vMax * 0.88 || tauInPa > lining.tauMax) {
    checks.push({
      id: 'scour',
      label: 'Permissible Velocity (Scour)',
      statusText: 'Near Scour Limit',
      severity: 'warn',
      detail: `V = ${velocity.toFixed(2)} ${consts.velUnit} approaches ${vMaxLocal.toFixed(2)} ${consts.velUnit} permissible velocity.`,
    });
  } else {
    checks.push({
      id: 'scour',
      label: 'Permissible Velocity (Scour)',
      statusText: 'Non-Scouring OK',
      severity: 'pass',
      detail: `V = ${velocity.toFixed(2)} ${consts.velUnit} is safely within ${lining.name} limit (${vMaxLocal.toFixed(2)} ${consts.velUnit}).`,
    });
  }

  // 4. Non-Silting Velocity Check (Ponrajah)
  const vMinLocal = lining.vMin * consts.lengthFactorFromM;
  if (vInMps < lining.vMin) {
    checks.push({
      id: 'silt',
      label: 'Non-Silting Velocity (Ponrajah)',
      statusText: 'Siltation Risk',
      severity: 'fail',
      detail: `V = ${velocity.toFixed(2)} ${consts.velUnit} is below ${vMinLocal.toFixed(2)} ${consts.velUnit}; sediment and weed growth will choke the canal.`,
    });
  } else {
    checks.push({
      id: 'silt',
      label: 'Non-Silting Velocity (Ponrajah)',
      statusText: 'Self-Cleansing OK',
      severity: 'pass',
      detail: `V = ${velocity.toFixed(2)} ${consts.velUnit} ≥ ${vMinLocal.toFixed(2)} ${consts.velUnit} prevents silt deposition.`,
    });
  }

  // 5. Freeboard Adequacy & Over-Design Check (Ponrajah)
  if (inputs.shape === 'circular') {
    const fillRatio = solvedDepth / Math.max(0.01, solvedBedWidth);
    checks.push({
      id: 'freeboard',
      label: 'Crown Clearance',
      statusText: fillRatio > 0.85 ? 'High Fill (>85%)' : 'Adequate Headspace',
      severity: fillRatio > 0.85 ? 'warn' : 'pass',
      detail: `Fill ratio y/D = ${(fillRatio * 100).toFixed(1)}%.`,
    });
  } else {
    const fbOverLimit = Math.max(
      recommendedFreeboard * 1.75,
      recommendedFreeboard + 0.25 * consts.lengthFactorFromM
    );
    if (effectiveFreeboard < recommendedFreeboard * 0.85) {
      checks.push({
        id: 'freeboard',
        label: 'Freeboard (Ponrajah Standard)',
        statusText: 'Insufficient Freeboard',
        severity: 'fail',
        detail: `Entered FB = ${effectiveFreeboard.toFixed(2)} ${consts.lengthUnit} < recommended ${recommendedFreeboard.toFixed(2)} ${consts.lengthUnit}. Risk of overtopping.`,
      });
    } else if (effectiveFreeboard > fbOverLimit) {
      overDesignReasons.push(
        `Freeboard (${effectiveFreeboard.toFixed(2)} ${consts.lengthUnit}) is significantly higher than Ponrajah recommended ${recommendedFreeboard.toFixed(2)} ${consts.lengthUnit}.`
      );
      checks.push({
        id: 'freeboard',
        label: 'Freeboard (Ponrajah Standard)',
        statusText: 'Over-Designed Freeboard',
        severity: 'warn',
        detail: `Entered FB = ${effectiveFreeboard.toFixed(2)} ${consts.lengthUnit} exceeds practical limit (${fbOverLimit.toFixed(2)} ${consts.lengthUnit}), adding unnecessary earthwork/lining cost.`,
      });
    } else {
      checks.push({
        id: 'freeboard',
        label: 'Freeboard (Ponrajah Standard)',
        statusText: 'Satisfied & Practical',
        severity: 'pass',
        detail: `Entered FB = ${effectiveFreeboard.toFixed(2)} ${consts.lengthUnit} meets Ponrajah minimum (${recommendedFreeboard.toFixed(2)} ${consts.lengthUnit}).`,
      });
    }
  }

  // 6. Ponrajah Economic b/y Ratio Check (for trapezoidal / rectangular)
  if (inputs.shape === 'trapezoidal' || inputs.shape === 'rectangular') {
    const idealBbyY =
      inputs.shape === 'rectangular'
        ? 2.0
        : 2 * (Math.sqrt(1 + solvedSideSlope * solvedSideSlope) - solvedSideSlope);
    if (bByYRatio > Math.max(4.5, idealBbyY * 3.0) || bByYRatio < 0.45) {
      overDesignReasons.push(
        `Width-to-depth ratio (b/FSD = ${bByYRatio.toFixed(2)}) deviates from economic hydraulic proportion (~${idealBbyY.toFixed(2)}).`
      );
      checks.push({
        id: 'proportion',
        label: 'Economic b/FSD Proportion',
        statusText: 'Sub-Optimal Section Ratio',
        severity: 'warn',
        detail: `b/FSD = ${bByYRatio.toFixed(2)} (theoretical minimum-perimeter ratio = ${idealBbyY.toFixed(2)}).`,
      });
    } else {
      checks.push({
        id: 'proportion',
        label: 'Economic b/FSD Proportion',
        statusText: 'Efficient Proportion',
        severity: 'pass',
        detail: `b/FSD = ${bByYRatio.toFixed(2)} is within practical irrigation canal range (hydraulic optimum ≈ ${idealBbyY.toFixed(2)}).`,
      });
    }
  }

  // Determine Overall Design Verdict
  const hasFailures = checks.some((c) => c.severity === 'fail') || Boolean(errorMessage);
  const isOverDesigned = !hasFailures && overDesignReasons.length > 0;

  const areaUnitLabel = inputs.irrigableAreaUnit === 'acres' ? 'Ac' : 'ha';
  const demandText = inputs.useIrrigableArea
    ? `${inputs.irrigableArea.toLocaleString()} ${areaUnitLabel} (${inputs.dutyAcresPerCusec} Ac/cusec)`
    : `manual design Q_req = ${requiredDischarge.toFixed(3)} ${consts.flowUnit}`;
  let overallStatus: OverallDesignStatus = 'satisfied';
  let overallTitle = 'DESIGN SATISFIED & OPTIMUM';
  let overallSummary = `All Manning and A.J.P. Ponrajah irrigation criteria are satisfied for ${demandText} with an effective, non-overdesigned cross-section (+${capacityMarginPct.toFixed(1)}% capacity margin).`;

  if (hasFailures) {
    overallStatus = 'unsatisfied';
    overallTitle = 'DESIGN NOT SATISFIED';
    const failDetails = checks
      .filter((c) => c.severity === 'fail')
      .map((c) => `${c.label}: ${c.detail}`)
      .join(' ');
    overallSummary =
      failDetails ||
      errorMessage ||
      'One or more critical design limits failed. Adjust Bedwidth, FSD, Freeboard, or Slope—or apply the calculated optimum section.';
  } else if (isOverDesigned) {
    overallStatus = 'overdesigned';
    overallTitle = 'OVER-DESIGNED SECTION';
    overallSummary = `The canal satisfies ${demandText}, but the section is over-designed (${overDesignReasons[0]}). Applying the optimum dimensions reduces excavation by ~${Math.max(0, excavationSavingsPct).toFixed(0)}%.`;
  }

  const excavationVolume = excavationAreaCurrent * Math.max(0, inputs.reachLength);
  const liningPerimeter =
    inputs.shape === 'circular'
      ? Math.PI * solvedBedWidth
      : totalGeom.perimeter;
  const liningSurfaceArea = liningPerimeter * Math.max(0, inputs.reachLength);
  const liningVolume =
    liningSurfaceArea * Math.max(0, inputs.liningThickness) * consts.thickFactorToLength;
  const crestToCrestWidth = totalTopWidth + 2 * Math.max(0, inputs.bankTopWidth);
  const bedFall = Math.max(0, inputs.reachLength) * Math.max(0, inputs.bedSlope);

  return {
    valid: !errorMessage && Number.isFinite(solvedDischarge) && solvedDepth > 0,
    errorMessage,
    solvedDepth,
    solvedBedWidth,
    solvedDischarge,
    requiredDischarge,
    area: geom.area,
    wettedPerimeter: geom.perimeter,
    hydraulicRadius: geom.radius,
    topWidth: geom.topWidth,
    hydraulicDepth: geom.hydraulicDepth,
    bByYRatio,
    velocity,
    froudeNumber,
    reynoldsNumber,
    flowRegime,
    criticalDepth,
    criticalVelocity,
    criticalSlope,
    specificEnergy,
    minSpecificEnergy,
    alternateDepth,
    shearStress,
    conveyance,
    sectionFactor,
    recommendedFreeboard,
    effectiveFreeboard,
    totalDepth,
    totalTopWidth,
    bankfullDischarge,
    capacityUtilizationPct,
    overallStatus,
    overallTitle,
    overallSummary,
    capacityRatio,
    capacityMarginPct,
    isOverDesigned,
    overDesignReasons,
    optimumSection,
    checks,
    earthwork: {
      excavationArea: excavationAreaCurrent,
      excavationVolume,
      liningSurfaceArea,
      liningVolume,
      crestToCrestWidth,
      bedFall,
    },
  };
}

export function generateHydraulicCurves(
  inputs: CanalInputs,
  results: HydraulicResults,
  points = 64
): CurvePoint[] {
  const consts = getConstants(inputs.unitSystem);
  const maxDepth =
    inputs.shape === 'circular'
      ? results.solvedBedWidth * 0.96
      : Math.max(results.totalDepth * 1.15, results.criticalDepth * 1.8, results.solvedDepth * 1.8);
  const minDepth =
    results.criticalDepth > 0
      ? Math.min(0.05 * maxDepth, results.criticalDepth * 0.35)
      : 0.05 * maxDepth;

  const data: CurvePoint[] = [];
  for (let i = 0; i <= points; i++) {
    const y = minDepth + ((maxDepth - minDepth) * i) / points;
    const geom = computeGeometry(
      inputs.shape,
      y,
      results.solvedBedWidth,
      inputs.mode === 'optimal' && inputs.shape === 'triangular' ? 1.0 : inputs.sideSlope
    );
    const qAtY = manningDischarge(
      inputs.shape,
      y,
      results.solvedBedWidth,
      inputs.mode === 'optimal' && inputs.shape === 'triangular' ? 1.0 : inputs.sideSlope,
      inputs.manningN,
      inputs.bedSlope,
      consts.ku
    );
    const vDesignAtY = geom.area > 0 ? results.solvedDischarge / geom.area : 0;
    const energy = y + (vDesignAtY * vDesignAtY) / (2 * consts.g);
    const fr =
      geom.hydraulicDepth > 0
        ? (qAtY / Math.max(geom.area, 1e-6)) / Math.sqrt(consts.g * geom.hydraulicDepth)
        : 0;

    data.push({
      depth: y,
      energy,
      discharge: qAtY,
      velocity: geom.area > 0 ? qAtY / geom.area : 0,
      froude: fr,
    });
  }
  return data;
}

export function convertInputsUnitSystem(
  inputs: CanalInputs,
  nextSystem: UnitSystem
): CanalInputs {
  if (inputs.unitSystem === nextSystem) return inputs;
  const toUS = nextSystem === 'us';
  const lenRatio = toUS ? 3.2808399 : 1 / 3.2808399;
  const flowRatio = toUS ? 35.3146667 : 1 / 35.3146667;
  const thickRatio = toUS ? 1 / 25.4 : 25.4;

  const round = (v: number, dp = 3) => Number(v.toFixed(dp));

  return {
    ...inputs,
    unitSystem: nextSystem,
    bedWidth: round(inputs.bedWidth * lenRatio, 3),
    flowDepth: round(inputs.flowDepth * lenRatio, 3),
    targetDischarge: round(inputs.targetDischarge * flowRatio, 3),
    freeboard: round(inputs.freeboard * lenRatio, 3),
    reachLength: round(inputs.reachLength * lenRatio, 1),
    liningThickness: round(inputs.liningThickness * thickRatio, 1),
    bankTopWidth: round(inputs.bankTopWidth * lenRatio, 2),
  };
}
