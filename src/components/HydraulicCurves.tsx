import React, { useMemo, useState } from 'react';
import { CanalInputs, CurvePoint, HydraulicResults } from '../types/canal';
import { generateHydraulicCurves, getConstants } from '../utils/hydraulics';

interface HydraulicCurvesProps {
  inputs: CanalInputs;
  results: HydraulicResults;
}

export const HydraulicCurves: React.FC<HydraulicCurvesProps> = ({
  inputs,
  results,
}) => {
  const consts = getConstants(inputs.unitSystem);
  const points = useMemo(
    () => generateHydraulicCurves(inputs, results, 72),
    [inputs, results]
  );

  const [hoveredEnergyIdx, setHoveredEnergyIdx] = useState<number | null>(null);
  const [hoveredRatingIdx, setHoveredRatingIdx] = useState<number | null>(null);

  const chartW = 460;
  const chartH = 260;
  const pad = { left: 52, right: 20, top: 20, bottom: 38 };
  const plotW = chartW - pad.left - pad.right;
  const plotH = chartH - pad.top - pad.bottom;

  // Depth Y-Axis bounds shared across both charts
  const yMax = useMemo(() => {
    const maxCurveY = points.length > 0 ? points[points.length - 1].depth : 2;
    return Math.max(maxCurveY, results.totalDepth, 0.5);
  }, [points, results.totalDepth]);

  const toPlotY = (depth: number) =>
    pad.top + plotH - (Math.min(yMax, Math.max(0, depth)) / yMax) * plotH;

  // Energy X-Axis bounds (clip extreme low-depth kinetic spikes for clean readable curve)
  const eMax = useMemo(() => {
    const cap = Math.max(results.specificEnergy * 2.1, yMax * 1.35, results.minSpecificEnergy * 2.2);
    return Math.max(cap, 0.5);
  }, [results.specificEnergy, results.minSpecificEnergy, yMax]);

  const toEnergyX = (e: number) =>
    pad.left + (Math.min(eMax, Math.max(0, e)) / eMax) * plotW;

  const energyPath = useMemo(() => {
    const valid = points.filter((p) => p.energy <= eMax * 1.15);
    return valid
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'} ${toEnergyX(p.energy).toFixed(2)} ${toPlotY(p.depth).toFixed(2)}`
      )
      .join(' ');
  }, [points, eMax, yMax]);

  // Rating Curve X-Axis bounds
  const qMax = useMemo(() => {
    const peakQ = points.reduce((acc, p) => Math.max(acc, p.discharge), 0);
    return Math.max(peakQ, results.bankfullDischarge, results.solvedDischarge, 0.5) * 1.08;
  }, [points, results.bankfullDischarge, results.solvedDischarge]);

  const toRatingX = (q: number) =>
    pad.left + (Math.min(qMax, Math.max(0, q)) / qMax) * plotW;

  const ratingPath = useMemo(() => {
    return points
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'} ${toRatingX(p.discharge).toFixed(2)} ${toPlotY(p.depth).toFixed(2)}`
      )
      .join(' ');
  }, [points, qMax, yMax]);

  const findClosestPointByMouseY = (
    e: React.MouseEvent<SVGSVGElement>,
    setter: (idx: number | null) => void
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sy = ((e.clientY - rect.top) / rect.height) * chartH;
    const normY = 1 - (sy - pad.top) / plotH;
    const targetDepth = normY * yMax;
    let bestIdx = 0;
    let bestDist = Infinity;
    points.forEach((pt, idx) => {
      const d = Math.abs(pt.depth - targetDepth);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    setter(bestIdx);
  };

  const activeEnergyPt: CurvePoint | null =
    hoveredEnergyIdx !== null ? points[hoveredEnergyIdx] ?? null : null;
  const activeRatingPt: CurvePoint | null =
    hoveredRatingIdx !== null ? points[hoveredRatingIdx] ?? null : null;

  return (
    <section id="curves" className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      {/* Chart 1: Specific Energy Diagram */}
      <div className="bg-white dark:bg-[#0C131D] border border-sky-200/80 dark:border-sky-950 rounded-xl shadow-[0_2px_12px_-3px_rgba(2,132,199,0.08)] overflow-hidden">
        <div className="px-5 py-3 border-b border-sky-100 dark:border-sky-950 bg-[#F4F9FF] dark:bg-[#0F1824] flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Specific Energy Curve (E vs. y)
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Constant Q = {results.solvedDischarge.toFixed(2)} {consts.flowUnit} · Eₘᵢₙ ={' '}
              {results.minSpecificEnergy.toFixed(2)} {consts.lengthUnit}
            </p>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-sky-800 dark:text-sky-300 whitespace-nowrap">
            {activeEnergyPt
              ? `y=${activeEnergyPt.depth.toFixed(2)} · E=${activeEnergyPt.energy.toFixed(2)} ${consts.lengthUnit}`
              : `Eₙ=${results.specificEnergy.toFixed(2)} ${consts.lengthUnit}`}
          </span>
        </div>

        <div className="p-3 bg-[#F0F9FF] dark:bg-[#05090F]">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            onMouseMove={(e) => findClosestPointByMouseY(e, setHoveredEnergyIdx)}
            onMouseLeave={() => setHoveredEnergyIdx(null)}
            className="w-full h-[240px] cursor-crosshair select-none block"
          >
            {/* Grid Lines */}
            {[0.25, 0.5, 0.75, 1].map((frac) => {
              const gy = pad.top + plotH * (1 - frac);
              const gx = pad.left + plotW * frac;
              return (
                <g key={`eg-${frac}`} className="stroke-sky-200/80 dark:stroke-sky-950/70" strokeWidth="0.75">
                  <line x1={pad.left} y1={gy} x2={pad.left + plotW} y2={gy} />
                  <line x1={gx} y1={pad.top} x2={gx} y2={pad.top + plotH} />
                </g>
              );
            })}

            {/* Axes */}
            <line
              x1={pad.left}
              y1={pad.top}
              x2={pad.left}
              y2={pad.top + plotH}
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="1.2"
            />
            <line
              x1={pad.left}
              y1={pad.top + plotH}
              x2={pad.left + plotW}
              y2={pad.top + plotH}
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="1.2"
            />

            {/* 45-deg Hydrostatic Line E = y */}
            <line
              x1={toEnergyX(0)}
              y1={toPlotY(0)}
              x2={toEnergyX(Math.min(yMax, eMax))}
              y2={toPlotY(Math.min(yMax, eMax))}
              strokeDasharray="4 4"
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="1"
            />

            {/* Critical Depth Horizontal Line */}
            <line
              x1={pad.left}
              y1={toPlotY(results.criticalDepth)}
              x2={pad.left + plotW}
              y2={toPlotY(results.criticalDepth)}
              stroke="#D97706"
              strokeDasharray="4 3"
              strokeWidth="1"
            />

            {/* Specific Energy Curve */}
            <path
              d={energyPath}
              fill="none"
              stroke="#0284C7"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* Critical Point (E_min, y_c) */}
            <circle
              cx={toEnergyX(results.minSpecificEnergy)}
              cy={toPlotY(results.criticalDepth)}
              r="4.5"
              fill="#F59E0B"
              className="stroke-white dark:stroke-[#05090F]"
              strokeWidth="1.5"
            />

            {/* Design Operating Point (E, y_n) */}
            <circle
              cx={toEnergyX(results.specificEnergy)}
              cy={toPlotY(results.solvedDepth)}
              r="5"
              fill="#2563EB"
              className="stroke-white dark:stroke-[#05090F]"
              strokeWidth="1.5"
            />

            {/* Hover Crosshair */}
            {activeEnergyPt && activeEnergyPt.energy <= eMax * 1.15 && (
              <g>
                <line
                  x1={pad.left}
                  y1={toPlotY(activeEnergyPt.depth)}
                  x2={pad.left + plotW}
                  y2={toPlotY(activeEnergyPt.depth)}
                  className="stroke-slate-500/70"
                  strokeWidth="0.9"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={toEnergyX(activeEnergyPt.energy)}
                  cy={toPlotY(activeEnergyPt.depth)}
                  r="4"
                  className="fill-slate-900 dark:fill-white"
                />
              </g>
            )}

            {/* Tick Labels */}
            {[0, 0.5, 1].map((frac) => (
              <g key={`et-${frac}`} className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]">
                <text x={pad.left - 6} y={pad.top + plotH * (1 - frac) + 3} textAnchor="end">
                  {(yMax * frac).toFixed(2)}
                </text>
                <text x={pad.left + plotW * frac} y={pad.top + plotH + 15} textAnchor="middle">
                  {(eMax * frac).toFixed(2)}
                </text>
              </g>
            ))}

            <text
              x={pad.left + plotW / 2}
              y={chartH - 5}
              textAnchor="middle"
              className="fill-slate-600 dark:fill-slate-400 text-[11px] font-medium"
            >
              Specific Energy E ({consts.lengthUnit})
            </text>
            <text
              x={14}
              y={pad.top + plotH / 2}
              textAnchor="middle"
              transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
              className="fill-slate-600 dark:fill-slate-400 text-[11px] font-medium"
            >
              Depth y ({consts.lengthUnit})
            </text>
          </svg>
        </div>
      </div>

      {/* Chart 2: Stage-Discharge Rating Curve */}
      <div className="bg-white dark:bg-[#0C131D] border border-sky-200/80 dark:border-sky-950 rounded-xl shadow-[0_2px_12px_-3px_rgba(2,132,199,0.08)] overflow-hidden">
        <div className="px-5 py-3 border-b border-sky-100 dark:border-sky-950 bg-[#F4F9FF] dark:bg-[#0F1824] flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Stage-Discharge Rating Curve (Q vs. y)
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Bankfull Qₘₐₓ = {results.bankfullDischarge.toFixed(2)} {consts.flowUnit}
            </p>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-sky-800 dark:text-sky-300 whitespace-nowrap">
            {activeRatingPt
              ? `y=${activeRatingPt.depth.toFixed(2)} · Q=${activeRatingPt.discharge.toFixed(2)} ${consts.flowUnit} · V=${activeRatingPt.velocity.toFixed(2)}`
              : `Qₙ=${results.solvedDischarge.toFixed(2)} ${consts.flowUnit}`}
          </span>
        </div>

        <div className="p-3 bg-[#F0F9FF] dark:bg-[#05090F]">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            onMouseMove={(e) => findClosestPointByMouseY(e, setHoveredRatingIdx)}
            onMouseLeave={() => setHoveredRatingIdx(null)}
            className="w-full h-[240px] cursor-crosshair select-none block"
          >
            {[0.25, 0.5, 0.75, 1].map((frac) => {
              const gy = pad.top + plotH * (1 - frac);
              const gx = pad.left + plotW * frac;
              return (
                <g key={`rg-${frac}`} className="stroke-sky-200/80 dark:stroke-sky-950/70" strokeWidth="0.75">
                  <line x1={pad.left} y1={gy} x2={pad.left + plotW} y2={gy} />
                  <line x1={gx} y1={pad.top} x2={gx} y2={pad.top + plotH} />
                </g>
              );
            })}

            <line
              x1={pad.left}
              y1={pad.top}
              x2={pad.left}
              y2={pad.top + plotH}
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="1.2"
            />
            <line
              x1={pad.left}
              y1={pad.top + plotH}
              x2={pad.left + plotW}
              y2={pad.top + plotH}
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="1.2"
            />

            {/* Bankfull Depth Line */}
            {inputs.shape !== 'circular' && (
              <line
                x1={pad.left}
                y1={toPlotY(results.totalDepth)}
                x2={pad.left + plotW}
                y2={toPlotY(results.totalDepth)}
                stroke="#64748B"
                strokeDasharray="4 3"
                strokeWidth="1"
              />
            )}

            {/* Rating Curve */}
            <path
              d={ratingPath}
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* Design Operating Point */}
            <circle
              cx={toRatingX(results.solvedDischarge)}
              cy={toPlotY(results.solvedDepth)}
              r="5"
              fill="#2563EB"
              className="stroke-white dark:stroke-[#05090F]"
              strokeWidth="1.5"
            />

            {activeRatingPt && (
              <g>
                <line
                  x1={pad.left}
                  y1={toPlotY(activeRatingPt.depth)}
                  x2={pad.left + plotW}
                  y2={toPlotY(activeRatingPt.depth)}
                  className="stroke-slate-500/70"
                  strokeWidth="0.9"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={toRatingX(activeRatingPt.discharge)}
                  cy={toPlotY(activeRatingPt.depth)}
                  r="4"
                  className="fill-slate-900 dark:fill-white"
                />
              </g>
            )}

            {[0, 0.5, 1].map((frac) => (
              <g key={`rt-${frac}`} className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]">
                <text x={pad.left - 6} y={pad.top + plotH * (1 - frac) + 3} textAnchor="end">
                  {(yMax * frac).toFixed(2)}
                </text>
                <text x={pad.left + plotW * frac} y={pad.top + plotH + 15} textAnchor="middle">
                  {(qMax * frac).toFixed(1)}
                </text>
              </g>
            ))}

            <text
              x={pad.left + plotW / 2}
              y={chartH - 5}
              textAnchor="middle"
              className="fill-slate-600 dark:fill-slate-400 text-[11px] font-medium"
            >
              Discharge Q ({consts.flowUnit})
            </text>
            <text
              x={14}
              y={pad.top + plotH / 2}
              textAnchor="middle"
              transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
              className="fill-slate-600 dark:fill-slate-400 text-[11px] font-medium"
            >
              Depth y ({consts.lengthUnit})
            </text>
          </svg>
        </div>
      </div>
    </section>
  );
};
