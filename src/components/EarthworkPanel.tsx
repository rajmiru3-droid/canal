import React from 'react';
import { CanalInputs, HydraulicResults } from '../types/canal';
import { getConstants } from '../utils/hydraulics';

interface EarthworkPanelProps {
  inputs: CanalInputs;
  results: HydraulicResults;
}

export const EarthworkPanel: React.FC<EarthworkPanelProps> = ({
  inputs,
  results,
}) => {
  const consts = getConstants(inputs.unitSystem);
  const { earthwork } = results;
  const isConcreteGrade20 =
    inputs.liningId === 'concrete-troweled' || inputs.liningId === 'concrete-gunite';

  // Convert lining volume to m³ for standard M20 (1:1.5:3) mix batch estimation
  const liningVolCubicM =
    inputs.unitSystem === 'si'
      ? earthwork.liningVolume
      : earthwork.liningVolume / 35.3146667;
  // Standard civil factor for M20 (1:1.5:3): dry vol = 1.54 * wet vol; sum of parts = 5.5
  const dryVolCubicM = liningVolCubicM * 1.54;
  const cementBags50Kg = Math.ceil((dryVolCubicM * (1 / 5.5)) / 0.0347);
  const sandCubicM = dryVolCubicM * (1.5 / 5.5);
  const aggregateCubicM = dryVolCubicM * (3 / 5.5);

  const items = [
    {
      label: 'Cross-Section Cut Area',
      value: earthwork.excavationArea.toFixed(2),
      unit: consts.areaUnit,
      note: 'Including freeboard height',
    },
    {
      label: 'Reach Excavation Volume',
      value: earthwork.excavationVolume.toLocaleString(undefined, {
        maximumFractionDigits: 1,
      }),
      unit: consts.volUnit,
      note: `Over ${inputs.reachLength} ${consts.lengthUnit} length`,
    },
    {
      label: 'Lining Surface Area',
      value: earthwork.liningSurfaceArea.toLocaleString(undefined, {
        maximumFractionDigits: 1,
      }),
      unit: consts.areaUnit,
      note: 'Bed + side slope walls',
    },
    {
      label: isConcreteGrade20
        ? 'Concrete Grade 20 Vol.'
        : 'Lining Material Vol.',
      value: earthwork.liningVolume.toLocaleString(undefined, {
        maximumFractionDigits: 1,
      }),
      unit: consts.volUnit,
      note: isConcreteGrade20
        ? `Grade 20 (1:1.5:3) at ${inputs.liningThickness} ${consts.thickUnit}`
        : `At ${inputs.liningThickness} ${consts.thickUnit} thickness`,
    },
    {
      label: 'Total Corridor Width',
      value: earthwork.crestToCrestWidth.toFixed(2),
      unit: consts.lengthUnit,
      note: `Includes 2× ${inputs.bankTopWidth} ${consts.lengthUnit} berms`,
    },
  ];

  return (
    <section className="bg-white dark:bg-[#0C131D] border border-sky-200/80 dark:border-sky-950 rounded-xl shadow-[0_2px_12px_-3px_rgba(2,132,199,0.08)] overflow-hidden">
      <div className="px-5 py-3 border-b border-sky-100 dark:border-sky-950 bg-[#F4F9FF] dark:bg-[#0F1824] flex items-center justify-between gap-2">
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
          Earthwork &amp; {isConcreteGrade20 ? 'Concrete Grade 20 Lining' : 'Lining Material'} Quantities
        </h3>
        <span className="text-xs font-mono text-sky-700 dark:text-sky-300">
          L = {inputs.reachLength} {consts.lengthUnit}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-x divide-y lg:divide-y-0 divide-sky-200/80 dark:divide-sky-950">
        {items.map((item) => (
          <div key={item.label} className="p-3.5">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              {item.label}
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-lg font-mono font-semibold tabular-nums text-sky-950 dark:text-white">
                {item.value}
              </span>
              <span className="text-[11px] font-mono text-sky-700 dark:text-sky-400">
                {item.unit}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {item.note}
            </div>
          </div>
        ))}
      </div>

      {isConcreteGrade20 && earthwork.liningVolume > 0 && (
        <div className="px-4 py-2.5 border-t border-sky-200 dark:border-sky-950 bg-[#F0F9FF] dark:bg-[#0A131E] flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-sky-950 dark:text-sky-200">
            Concrete Grade 20 (M20 · 1:1.5:3 · 20 N/mm²) Material Estimate:
          </span>
          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
            <span>
              Cement: <strong className="text-sky-900 dark:text-sky-300">{cementBags50Kg.toLocaleString()} bags</strong> (50 kg)
            </span>
            <span>
              Sand: <strong className="text-sky-900 dark:text-sky-300">{sandCubicM.toFixed(1)} m³</strong>
            </span>
            <span>
              Coarse Agg. (20 mm): <strong className="text-sky-900 dark:text-sky-300">{aggregateCubicM.toFixed(1)} m³</strong>
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
