import { LINING_MATERIALS } from '../data/liningMaterials';
import {
  CanalInputs,
  HydraulicResults,
  SavedReach,
  TabulationRow,
} from '../types/canal';
import { getConstants } from './hydraulics';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function csvEscape(val: string | number): string {
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'canal_design'
  );
}

export function exportCurrentCalculationCsv(
  inputs: CanalInputs,
  results: HydraulicResults
) {
  const consts = getConstants(inputs.unitSystem);
  const lining =
    LINING_MATERIALS.find((m) => m.id === inputs.liningId)?.name ?? inputs.liningId;
  const canalClassLabel =
    inputs.canalClass === 'main'
      ? 'Main Canal (40 Ac/cusec)'
      : inputs.canalClass === 'distributary'
        ? 'Distributary Canal (35 Ac/cusec)'
        : 'Field Canal (30 Ac/cusec)';

  const qReqCusec =
    inputs.unitSystem === 'us'
      ? results.requiredDischarge
      : results.requiredDischarge / 0.0283168466;
  const qReqCumec =
    inputs.unitSystem === 'si'
      ? results.requiredDischarge
      : results.requiredDischarge * 0.0283168466;
  const qCapCusec =
    inputs.unitSystem === 'us'
      ? results.solvedDischarge
      : results.solvedDischarge / 0.0283168466;

  const rows: [string, string, string][] = [
    ['CanalBench Hydraulic Calculation Report', '', ''],
    ['Generated At', new Date().toISOString(), ''],
    ['Reach / Canal Name', inputs.reachName || 'Untitled Canal', ''],
    ['Canal Type', canalClassLabel, ''],
    ['Cross-Section Shape', inputs.shape, ''],
    ['Lining / Soil Surface', lining, ''],
    ['Unit System', inputs.unitSystem === 'si' ? 'SI Metric' : 'US Customary', ''],
    ['', '', ''],
    ['SECTION 1: IRRIGABLE AREA & WATER DUTY (A.J.P. PONRAJAH)', 'Value', 'Unit'],
    [
      'Irrigable Command Area',
      inputs.useIrrigableArea ? String(inputs.irrigableArea) : 'Manual Q',
      inputs.irrigableAreaUnit === 'acres' ? 'Ac' : 'ha',
    ],
    ['Water Duty Standard', String(inputs.dutyAcresPerCusec), 'Ac/cusec'],
    ['Additional Efficiency Factor', String(inputs.conveyanceEfficiency), '%'],
    ['Operating Hours per Day', String(inputs.operatingHoursPerDay), 'hr/day'],
    ['Required Discharge (Q_r) - Cusec', qReqCusec.toFixed(6), 'cusec'],
    ['Required Discharge (Q_r) - Cumec', qReqCumec.toFixed(6), 'm³/s'],
    ['', '', ''],
    ['SECTION 2: CANAL DIMENSIONS (ENTERED / SOLVED)', 'Value', 'Unit'],
    ['Bedwidth (b)', results.solvedBedWidth.toFixed(3), consts.lengthUnit],
    ['FSD (Full Supply Depth)', results.solvedDepth.toFixed(3), consts.lengthUnit],
    ['Freeboard (FB)', results.effectiveFreeboard.toFixed(3), consts.lengthUnit],
    ['Total Internal Height (H = y + FB)', results.totalDepth.toFixed(3), consts.lengthUnit],
    ['Side Slope (z H : 1 V)', inputs.sideSlope.toFixed(2), 'H:V'],
    ['Longitudinal Bed Slope (S0)', inputs.bedSlope.toFixed(6), 'm/m'],
    ['Manning Roughness (n)', inputs.manningN.toFixed(4), '-'],
    ['', '', ''],
    ['SECTION 3: MANNING HYDRAULIC CALCULATIONS', 'Value', 'Unit'],
    ['Wetted Area (A)', results.area.toFixed(4), consts.areaUnit],
    ['Wetted Perimeter (P)', results.wettedPerimeter.toFixed(4), consts.lengthUnit],
    ['Hydraulic Radius (R = A/P)', results.hydraulicRadius.toFixed(6), consts.lengthUnit],
    ['Top Water Width (T)', results.topWidth.toFixed(4), consts.lengthUnit],
    ['b / FSD Proportion Ratio', results.bByYRatio.toFixed(3), '-'],
    ['Manning Mean Velocity (V)', results.velocity.toFixed(6), consts.velUnit],
    ['Designed Discharge (Q_d)', results.solvedDischarge.toFixed(6), consts.flowUnit],
    ['Designed Discharge (Cusec)', qCapCusec.toFixed(6), 'cusec'],
    ['Capacity Check (Qd >= Qr)', results.solvedDischarge >= results.requiredDischarge * 0.995 ? 'PASS - capacity meets demand' : 'FAIL - insufficient capacity', `${results.capacityMarginPct.toFixed(2)}%`],
    ['Froude Number (Fr)', results.froudeNumber.toFixed(4), results.flowRegime],
    ['Critical Depth (y_c)', results.criticalDepth.toFixed(4), consts.lengthUnit],
    ['Specific Energy (E)', results.specificEnergy.toFixed(4), consts.lengthUnit],
    ['Boundary Shear Stress (tau_0)', results.shearStress.toFixed(3), consts.stressUnit],
    ['', '', ''],
    ['SECTION 4: PONRAJAH DESIGN VERDICT & OPTIMUM NON-OVERDESIGNED SIZE', 'Status', 'Detail'],
    ['Overall Design Verdict', results.overallTitle, results.overallSummary],
    ['Capacity Margin vs. Q_r', `${results.capacityMarginPct.toFixed(2)}%`, 'Target 0% to +25% (+50% small canals)'],
    ['Optimum Non-Overdesigned Bedwidth', results.optimumSection.bedWidth.toFixed(2), consts.lengthUnit],
    ['Optimum Non-Overdesigned FSD', results.optimumSection.fsd.toFixed(2), consts.lengthUnit],
    ['Ponrajah Recommended Freeboard', results.optimumSection.freeboard.toFixed(2), consts.lengthUnit],
    ...results.checks.map((c): [string, string, string] => [
      c.label,
      c.statusText,
      c.detail,
    ]),
    ['', '', ''],
    ['SECTION 5: EARTHWORK & LINING QUANTITIES', 'Value', 'Unit'],
    ['Reach Length (L)', String(inputs.reachLength), consts.lengthUnit],
    ['Longitudinal Bed Fall (S0 * L)', results.earthwork.bedFall.toFixed(3), consts.lengthUnit],
    ['Excavation Volume', results.earthwork.excavationVolume.toFixed(2), consts.volUnit],
    ['Lining Surface Area', results.earthwork.liningSurfaceArea.toFixed(2), consts.areaUnit],
    ['Lining Material Volume', results.earthwork.liningVolume.toFixed(2), consts.volUnit],
  ];

  const csv = rows
    .map((r) => r.map((cell) => csvEscape(cell)).join(','))
    .join('\n');
  triggerDownload(
    `${slugifyName(inputs.reachName)}_calculation_sheet.csv`,
    csv,
    'text/csv;charset=utf-8;'
  );
}

export function exportScheduleCsv(reaches: SavedReach[]) {
  const headers = [
    'Reach Name',
    'Canal Class',
    'Unit System',
    'Shape',
    'Irrigable Area',
    'Duty (Ac/cusec)',
    'Required Q',
    'Canal Capacity Q',
    'Bedwidth / Dia',
    'FSD',
    'Freeboard',
    'Velocity V',
    'Froude Fr',
    'Verdict',
    'Bed Slope S0',
    'Manning n',
    'Excavation Vol',
    'Lining Area',
  ];
  const rows = reaches.map((r) => {
    const c = getConstants(r.inputs.unitSystem);
    return [
      r.inputs.reachName || 'Untitled Reach',
      r.inputs.canalClass,
      r.inputs.unitSystem.toUpperCase(),
      r.inputs.shape,
      r.inputs.useIrrigableArea
        ? `${r.inputs.irrigableArea} ${r.inputs.irrigableAreaUnit === 'acres' ? 'Ac' : 'ha'}`
        : 'Manual Q',
      r.inputs.dutyAcresPerCusec,
      `${r.results.requiredDischarge.toFixed(3)} ${c.flowUnit}`,
      `${r.results.solvedDischarge.toFixed(3)} ${c.flowUnit}`,
      `${r.results.solvedBedWidth.toFixed(3)} ${c.lengthUnit}`,
      `${r.results.solvedDepth.toFixed(3)} ${c.lengthUnit}`,
      `${r.results.effectiveFreeboard.toFixed(3)} ${c.lengthUnit}`,
      `${r.results.velocity.toFixed(3)} ${c.velUnit}`,
      r.results.froudeNumber.toFixed(3),
      r.results.overallTitle,
      r.inputs.bedSlope.toFixed(5),
      r.inputs.manningN.toFixed(3),
      `${r.results.earthwork.excavationVolume.toFixed(1)} ${c.volUnit}`,
      `${r.results.earthwork.liningSurfaceArea.toFixed(1)} ${c.areaUnit}`,
    ]
      .map(csvEscape)
      .join(',');
  });
  const csv = [headers.map(csvEscape).join(','), ...rows].join('\n');
  triggerDownload('canal_reach_schedule.csv', csv, 'text/csv;charset=utf-8;');
}

export interface ProjectBackupPayload {
  version: number;
  exportedAt: string;
  currentInputs: CanalInputs;
  savedReaches: SavedReach[];
  tabulationTitle?: string;
  tabulationRows?: TabulationRow[];
}

export function exportProjectJson(
  currentInputs: CanalInputs,
  savedReaches: SavedReach[],
  tabulationTitle?: string,
  tabulationRows?: TabulationRow[]
) {
  const payload: ProjectBackupPayload = {
    version: 3,
    exportedAt: new Date().toISOString(),
    currentInputs,
    savedReaches,
    tabulationTitle,
    tabulationRows,
  };
  triggerDownload(
    `${slugifyName(currentInputs.reachName)}_project_backup.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8;'
  );
}
