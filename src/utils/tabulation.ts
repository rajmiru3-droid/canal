import {
  CanalInputs,
  HydraulicResults,
  TabulationComputedRow,
  TabulationRow,
  TabulationTotals,
} from '../types/canal';

export const D3_CHANNEL_SAMPLE_ROWS: TabulationRow[] = [
  { id: 'd3-0', station: 0, strippingLength: 5.32, cuttingArea: 0.49, fillingArea: 1.49, turfingLength: 1.31 },
  { id: 'd3-50', station: 50, strippingLength: 0.79, cuttingArea: 0.48, fillingArea: 0.46, turfingLength: 0.50 },
  { id: 'd3-100', station: 100, strippingLength: 0.79, cuttingArea: 0.36, fillingArea: 0.47, turfingLength: 0.50 },
  { id: 'd3-150', station: 150, strippingLength: 0.11, cuttingArea: 0.77, fillingArea: 0.05, turfingLength: 0.00 },
  { id: 'd3-200', station: 200, strippingLength: 0.71, cuttingArea: 0.62, fillingArea: 0.31, turfingLength: 0.39 },
  { id: 'd3-250', station: 250, strippingLength: 0.80, cuttingArea: 0.36, fillingArea: 0.36, turfingLength: 0.49 },
  { id: 'd3-300', station: 300, strippingLength: 0.90, cuttingArea: 0.32, fillingArea: 0.49, turfingLength: 0.63 },
  { id: 'd3-350', station: 350, strippingLength: 1.41, cuttingArea: 0.25, fillingArea: 0.73, turfingLength: 1.21 },
  { id: 'd3-400', station: 400, strippingLength: 1.50, cuttingArea: 1.58, fillingArea: 0.77, turfingLength: 1.35 },
  { id: 'd3-450', station: 450, strippingLength: 0.92, cuttingArea: 0.19, fillingArea: 0.56, turfingLength: 0.63 },
  { id: 'd3-500', station: 500, strippingLength: 0.18, cuttingArea: 0.35, fillingArea: 0.35, turfingLength: 0.18 },
  { id: 'd3-550', station: 550, strippingLength: 0.88, cuttingArea: 0.39, fillingArea: 0.43, turfingLength: 0.63 },
  { id: 'd3-600', station: 600, strippingLength: 1.29, cuttingArea: 0.36, fillingArea: 0.52, turfingLength: 1.11 },
  { id: 'd3-650', station: 650, strippingLength: 1.23, cuttingArea: 0.26, fillingArea: 0.60, turfingLength: 0.96 },
  { id: 'd3-700', station: 700, strippingLength: 1.13, cuttingArea: 0.17, fillingArea: 0.54, turfingLength: 0.90 },
  { id: 'd3-750', station: 750, strippingLength: 0.70, cuttingArea: 0.32, fillingArea: 0.38, turfingLength: 0.30 },
];

export const DEFAULT_TABULATION_ROWS: TabulationRow[] = [
  { id: 'st-0', station: 0, strippingLength: 1.2, cuttingArea: 0.45, fillingArea: 0.85, turfingLength: 0.75, bs: 1.45, is: null, fs: null, riseFall: null, gl: 100.0 },
  { id: 'st-50', station: 50, strippingLength: 1.0, cuttingArea: 0.52, fillingArea: 0.62, turfingLength: 0.60, bs: null, is: 1.50, fs: null, riseFall: -0.05, gl: 99.95 },
  { id: 'st-100', station: 100, strippingLength: 1.15, cuttingArea: 0.38, fillingArea: 0.74, turfingLength: 0.70, bs: null, is: null, fs: 1.58, riseFall: -0.08, gl: 99.87 },
];

export function computeTabulation(rows: TabulationRow[]): {
  computedRows: TabulationComputedRow[];
  totals: TabulationTotals;
} {
  let totalDistance = 0;
  let totalStrippingArea = 0;
  let totalCuttingVolume = 0;
  let totalFillingVolume = 0;
  let totalTurfingArea = 0;

  const computedRows: TabulationComputedRow[] = rows.map((row, idx) => {
    if (idx === 0) {
      return {
        ...row,
        distance: null,
        strippingMeanLength: null,
        strippingArea: null,
        cuttingMeanArea: null,
        cuttingVolume: null,
        fillingMeanArea: null,
        fillingVolume: null,
        turfingMeanLength: null,
        turfingArea: null,
      };
    }

    const prev = rows[idx - 1];
    const distance = Math.max(0, row.station - prev.station);

    const strippingMeanLength = (prev.strippingLength + row.strippingLength) / 2;
    const strippingArea = strippingMeanLength * distance;

    const cuttingMeanArea = (prev.cuttingArea + row.cuttingArea) / 2;
    const cuttingVolume = cuttingMeanArea * distance;

    const fillingMeanArea = (prev.fillingArea + row.fillingArea) / 2;
    const fillingVolume = fillingMeanArea * distance;

    const turfingMeanLength = (prev.turfingLength + row.turfingLength) / 2;
    const turfingArea = turfingMeanLength * distance;

    totalDistance += distance;
    totalStrippingArea += strippingArea;
    totalCuttingVolume += cuttingVolume;
    totalFillingVolume += fillingVolume;
    totalTurfingArea += turfingArea;

    return {
      ...row,
      distance,
      strippingMeanLength,
      strippingArea,
      cuttingMeanArea,
      cuttingVolume,
      fillingMeanArea,
      fillingVolume,
      turfingMeanLength,
      turfingArea,
    };
  });

  return {
    computedRows,
    totals: {
      totalDistance,
      totalStrippingArea,
      totalCuttingVolume,
      totalFillingVolume,
      totalTurfingArea,
    },
  };
}

export interface LevelingDerivedStation {
  id: string;
  station: number;
  hi: number | null;
  riseFall: number | null;
  gl: number;
  cbl: number;
  fsl: number;
  tbl: number;
  cutDepth: number;
  fillHeight: number;
  strippingLength: number;
  cuttingArea: number;
  fillingArea: number;
  turfingLength: number;
}

export interface LevelingCrossSectionOptions {
  bundTopWidth?: number;
  bundSideSlope?: number;
  useDirectRiseFall?: boolean;
}

/**
 * Computes Ground Levels (GL) from BS / IS / FS readings or direct Rise/Fall deltas
 * and derives Cut/Fill areas, Stripping Length, and Turfing Length using
 * the active canal's Bedwidth (b), FSD, Freeboard (FB), Side Slope (z),
 * Bank Top Width, Bund Outer Slope, and Bed Slope (S0).
 */
export function computeLevelingToTabulation(
  rows: TabulationRow[],
  benchmarkRl: number,
  startCbl: number,
  inputs: CanalInputs,
  results: HydraulicResults,
  csOptions?: LevelingCrossSectionOptions
): LevelingDerivedStation[] {
  if (rows.length === 0) return [];

  const startStation = rows[0].station;
  const b = Math.max(0, results.solvedBedWidth);
  const fsd = Math.max(0, results.solvedDepth);
  const fb = Math.max(0, results.effectiveFreeboard);
  const zCanal =
    inputs.shape === 'rectangular' || inputs.shape === 'circular'
      ? 0
      : inputs.shape === 'parabolic'
        ? 1.0
        : Math.max(0, inputs.sideSlope);
  const defaultZBund =
    inputs.shape === 'rectangular' || inputs.shape === 'circular'
      ? 1.5
      : Math.max(0.5, inputs.sideSlope);
  const zBund =
    csOptions?.bundSideSlope !== undefined && Number.isFinite(csOptions.bundSideSlope)
      ? Math.max(0, csOptions.bundSideSlope)
      : defaultZBund;
  const berm =
    csOptions?.bundTopWidth !== undefined && Number.isFinite(csOptions.bundTopWidth)
      ? Math.max(0, csOptions.bundTopWidth)
      : Math.max(0, inputs.bankTopWidth);
  const slopeS0 = Math.max(0, inputs.bedSlope);
  const preferDirectRf = Boolean(csOptions?.useDirectRiseFall);

  let currentHi: number | null = null;
  let prevStaff: number | null = null;
  let prevGl = benchmarkRl;

  return rows.map((row, idx) => {
    const bs = row.bs ?? null;
    const is = row.is ?? null;
    const fs = row.fs ?? null;
    const directRf = row.riseFall ?? null;

    let gl = row.gl ?? benchmarkRl;
    let hi: number | null = currentHi;
    let riseFall: number | null = null;

    if (idx === 0) {
      gl = benchmarkRl;
      if (!preferDirectRf && bs !== null && Number.isFinite(bs)) {
        currentHi = benchmarkRl + bs;
        hi = currentHi;
        prevStaff = bs;
      }
      prevGl = gl;
    } else if (preferDirectRf && directRf !== null && Number.isFinite(directRf)) {
      riseFall = directRf;
      gl = prevGl + directRf;
      prevGl = gl;
    } else {
      const reading = fs !== null && Number.isFinite(fs) ? fs : is;
      if (currentHi !== null && reading !== null && Number.isFinite(reading)) {
        gl = currentHi - reading;
        if (prevStaff !== null) {
          riseFall = prevStaff - reading;
        }
        prevStaff = reading;
        // Change point when both FS and BS are entered on the same row
        if (fs !== null && bs !== null && Number.isFinite(bs)) {
          currentHi = gl + bs;
          hi = currentHi;
          prevStaff = bs;
        } else {
          hi = currentHi;
        }
      } else if (directRf !== null && Number.isFinite(directRf)) {
        riseFall = directRf;
        gl = prevGl + directRf;
      } else if (row.gl !== null && row.gl !== undefined && Number.isFinite(row.gl)) {
        gl = row.gl;
        riseFall = gl - prevGl;
      }
      prevGl = gl;
    }

    const distFromStart = Math.max(0, row.station - startStation);
    const cbl = startCbl - slopeS0 * distFromStart;
    const fsl = cbl + fsd;
    const tbl = fsl + fb;

    const cutDepth = Math.max(0, gl - cbl);
    const fillHeight = Math.max(0, tbl - gl);

    // Hydraulic prism below GL + twin bund embankment above GL
    const effectiveCut = Math.min(cutDepth, fsd + fb);
    const extraOverCut = Math.max(0, cutDepth - (fsd + fb));
    const cuttingArea =
      (b + zCanal * effectiveCut) * effectiveCut +
      (b + 2 * zCanal * (fsd + fb) + 2 * berm + zBund * extraOverCut) * extraOverCut;

    const fillingArea =
      fillHeight > 0
        ? (2 * berm + (zCanal + zBund) * fillHeight) * fillHeight +
          Math.max(0, cbl - gl) * b
        : 0;

    // Stripping width under twin bund footprints where filling occurs
    const strippingLength =
      fillHeight > 0 ? 2 * (berm + (zCanal + zBund) * fillHeight) : 0;

    // Turfing slope length along outer faces of twin bunds
    const turfingLength =
      fillHeight > 0 ? 2 * fillHeight * Math.sqrt(1 + zBund * zBund) : 0;

    return {
      id: row.id,
      station: row.station,
      hi,
      riseFall,
      gl: Number(gl.toFixed(3)),
      cbl: Number(cbl.toFixed(3)),
      fsl: Number(fsl.toFixed(3)),
      tbl: Number(tbl.toFixed(3)),
      cutDepth: Number(cutDepth.toFixed(3)),
      fillHeight: Number(fillHeight.toFixed(3)),
      strippingLength: Number(strippingLength.toFixed(2)),
      cuttingArea: Number(cuttingArea.toFixed(2)),
      fillingArea: Number(fillingArea.toFixed(2)),
      turfingLength: Number(turfingLength.toFixed(2)),
    };
  });
}

function csvEscape(val: string | number): string {
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTabulationCsv(
  title: string,
  computedRows: TabulationComputedRow[],
  totals: TabulationTotals,
  lengthUnit: string,
  areaUnit: string,
  volUnit: string
) {
  const header1 = [
    title,
    '',
    'STRIPPING',
    '',
    '',
    'Cutting',
    '',
    '',
    'Filling',
    '',
    '',
    'Turfing',
    '',
    '',
  ];
  const header2 = [
    `Station (${lengthUnit})`,
    `Distance (${lengthUnit})`,
    `Length (${lengthUnit})`,
    `M/Length (${lengthUnit})`,
    `Area (${areaUnit})`,
    `Area (${areaUnit})`,
    `M/Area (${areaUnit})`,
    `Volume (${volUnit})`,
    `Area (${areaUnit})`,
    `M/Area (${areaUnit})`,
    `Volume (${volUnit})`,
    `Length (${lengthUnit})`,
    `M/Length (${lengthUnit})`,
    `Area (${areaUnit})`,
  ];

  const body = computedRows.map((r) => [
    r.station,
    r.distance !== null ? r.distance : '',
    r.strippingLength.toFixed(2),
    r.strippingMeanLength !== null ? r.strippingMeanLength.toFixed(2) : '',
    r.strippingArea !== null ? r.strippingArea.toFixed(2) : '',
    r.cuttingArea.toFixed(2),
    r.cuttingMeanArea !== null ? r.cuttingMeanArea.toFixed(2) : '',
    r.cuttingVolume !== null ? r.cuttingVolume.toFixed(2) : '',
    r.fillingArea.toFixed(2),
    r.fillingMeanArea !== null ? r.fillingMeanArea.toFixed(2) : '',
    r.fillingVolume !== null ? r.fillingVolume.toFixed(2) : '',
    r.turfingLength.toFixed(2),
    r.turfingMeanLength !== null ? r.turfingMeanLength.toFixed(2) : '',
    r.turfingArea !== null ? r.turfingArea.toFixed(2) : '',
  ]);

  const totalRow = [
    'TOTAL',
    totals.totalDistance.toFixed(2),
    '',
    '',
    totals.totalStrippingArea.toFixed(2),
    '',
    '',
    totals.totalCuttingVolume.toFixed(2),
    '',
    '',
    totals.totalFillingVolume.toFixed(2),
    '',
    '',
    totals.totalTurfingArea.toFixed(2),
  ];

  const csv = [header1, header2, ...body, totalRow]
    .map((row) => row.map(csvEscape).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'tabulation_sheet'
  }.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
