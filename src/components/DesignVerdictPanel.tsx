import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CanalInputs, HydraulicResults } from '../types/canal';
import { getConstants } from '../utils/hydraulics';

interface DesignVerdictPanelProps {
  inputs: CanalInputs;
  results: HydraulicResults;
  onApplyOptimum: () => void;
}

export const DesignVerdictPanel: React.FC<DesignVerdictPanelProps> = ({
  inputs,
  results,
  onApplyOptimum,
}) => {
  const consts = getConstants(inputs.unitSystem);
  const { optimumSection } = results;

  const statusStyles = {
    satisfied: {
      wrapper:
        'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800',
      icon: (
        <CheckCircle2 className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0" />
      ),
      titleText: 'text-emerald-900 dark:text-emerald-200',
      bodyText: 'text-emerald-800 dark:text-emerald-300',
      btn: 'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white',
    },
    overdesigned: {
      wrapper:
        'bg-amber-50/95 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800',
      icon: (
        <AlertTriangle className="w-6 h-6 text-amber-700 dark:text-amber-400 shrink-0" />
      ),
      titleText: 'text-amber-950 dark:text-amber-200',
      bodyText: 'text-amber-900 dark:text-amber-300',
      btn: 'bg-amber-700 hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500 text-white',
    },
    unsatisfied: {
      wrapper:
        'bg-rose-50/95 dark:bg-rose-950/35 border-rose-300 dark:border-rose-800',
      icon: (
        <XCircle className="w-6 h-6 text-rose-700 dark:text-rose-400 shrink-0" />
      ),
      titleText: 'text-rose-950 dark:text-rose-200',
      bodyText: 'text-rose-900 dark:text-rose-300',
      btn: 'bg-rose-700 hover:bg-rose-800 dark:bg-rose-600 dark:hover:bg-rose-500 text-white',
    },
  }[results.overallStatus];

  const canalClassLabel =
    inputs.canalClass === 'main'
      ? 'Main Canal'
      : inputs.canalClass === 'distributary'
        ? 'Distributary Canal'
        : 'Field Canal';
  const areaUnitLabel = inputs.irrigableAreaUnit === 'acres' ? 'Ac' : 'ha';
  const areaInAcres =
    inputs.irrigableAreaUnit === 'acres'
      ? inputs.irrigableArea
      : inputs.irrigableArea * 2.47105381;
  const qReqCusec =
    inputs.unitSystem === 'us'
      ? results.requiredDischarge
      : results.requiredDischarge / 0.0283168466;
  const qReqCumec =
    inputs.unitSystem === 'si'
      ? results.requiredDischarge
      : results.requiredDischarge * 0.0283168466;
  const zEff =
    inputs.mode === 'optimal' && inputs.shape === 'triangular' ? 1.0 : inputs.sideSlope;
  const slopeOneIn =
    inputs.bedSlope > 0 ? Math.round(1 / inputs.bedSlope) : 0;
  const qDesCumec =
    inputs.unitSystem === 'si'
      ? results.solvedDischarge
      : results.solvedDischarge * 0.0283168466;
  const capacityMeetsDemand =
    results.solvedDischarge >= results.requiredDischarge * 0.995;

  return (
    <section id="verdict" className="space-y-4">
      {/* Primary Design Verdict Card */}
      <div
        className={`border rounded-lg p-4 sm:p-5 transition-colors ${statusStyles.wrapper}`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {statusStyles.icon}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2
                  className={`font-display text-base sm:text-lg font-bold tracking-tight ${statusStyles.titleText}`}
                >
                  {results.overallTitle}
                </h2>
                <span className={`text-xs font-mono font-medium ${statusStyles.bodyText}`}>
                  Q_d {results.solvedDischarge.toFixed(4)} {consts.flowUnit} vs. Q_r{' '}
                  {results.requiredDischarge.toFixed(4)} {consts.flowUnit} (
                  {results.capacityMarginPct >= 0 ? '+' : ''}
                  {results.capacityMarginPct.toFixed(1)}%)
                </span>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${statusStyles.bodyText}`}>
                {results.overallSummary}
              </p>
            </div>
          </div>

          <div className="no-print flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onApplyOptimum}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${statusStyles.btn}`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Apply Optimum Non-Overdesigned Size
            </button>
          </div>
        </div>

        {/* Entered vs Optimum Non-Overdesigned Comparison Strip */}
        <div className="mt-4 pt-3.5 border-t border-black/10 dark:border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <div className={`text-[11px] opacity-80 ${statusStyles.bodyText}`}>
              {inputs.shape === 'circular' ? 'Diameter (D)' : 'Bedwidth (b)'}
            </div>
            <div className={`font-mono font-semibold tabular-nums mt-0.5 ${statusStyles.titleText}`}>
              {inputs.shape === 'triangular'
                ? '0.00 (V-notch)'
                : `${results.solvedBedWidth.toFixed(2)} ${consts.lengthUnit}`}
            </div>
            <div className={`text-[11px] font-mono opacity-85 ${statusStyles.bodyText}`}>
              Optimum:{' '}
              {inputs.shape === 'triangular'
                ? '—'
                : `${optimumSection.bedWidth.toFixed(2)} ${consts.lengthUnit}`}
            </div>
          </div>

          <div>
            <div className={`text-[11px] opacity-80 ${statusStyles.bodyText}`}>
              FSD — Full Supply Depth
            </div>
            <div className={`font-mono font-semibold tabular-nums mt-0.5 ${statusStyles.titleText}`}>
              {results.solvedDepth.toFixed(2)} {consts.lengthUnit}
            </div>
            <div className={`text-[11px] font-mono opacity-85 ${statusStyles.bodyText}`}>
              Optimum: {optimumSection.fsd.toFixed(2)} {consts.lengthUnit}
            </div>
          </div>

          <div>
            <div className={`text-[11px] opacity-80 ${statusStyles.bodyText}`}>
              Freeboard (FB)
            </div>
            <div className={`font-mono font-semibold tabular-nums mt-0.5 ${statusStyles.titleText}`}>
              {inputs.shape === 'circular'
                ? '—'
                : `${results.effectiveFreeboard.toFixed(2)} ${consts.lengthUnit}`}
            </div>
            <div className={`text-[11px] font-mono opacity-85 ${statusStyles.bodyText}`}>
              Ponrajah Rec:{' '}
              {inputs.shape === 'circular'
                ? '—'
                : `${optimumSection.freeboard.toFixed(2)} ${consts.lengthUnit}`}
            </div>
          </div>

          <div>
            <div className={`text-[11px] opacity-80 ${statusStyles.bodyText}`}>
              Irrigable Area Served ({canalClassLabel})
            </div>
            <div className={`font-mono font-semibold tabular-nums mt-0.5 ${statusStyles.titleText}`}>
              {inputs.useIrrigableArea
                ? `${inputs.irrigableArea.toLocaleString()} ${areaUnitLabel} (${inputs.dutyAcresPerCusec} Ac/cusec)`
                : 'Manual Q Mode'}
            </div>
            <div className={`text-[11px] font-mono opacity-85 ${statusStyles.bodyText}`}>
              Opt Q: {optimumSection.discharge.toFixed(2)} {consts.flowUnit}
            </div>
          </div>
        </div>
      </div>

      {/* Live Step-by-Step Engineering Calculations: Manning + Ponrajah */}
      <div
        id="calculations"
        className="bg-white dark:bg-[#0C131D] border border-sky-200/80 dark:border-sky-950 rounded-xl shadow-[0_2px_12px_-3px_rgba(2,132,199,0.08)] overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-sky-100 dark:border-sky-950 bg-[#F4F9FF] dark:bg-[#0E1C2B] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Complete Hydraulic Calculation Sheet (Manning’s Equation · A.J.P. Ponrajah)
            </h3>
          </div>
          <span className="text-xs text-slate-600 dark:text-slate-300">
            Ref: A.J.P. Ponrajah — Irrigation Dept. Sri Lanka Canal Guidelines
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-sky-100 dark:divide-sky-950">
          {/* Left Column: Irrigable Area Duty + Section Geometry */}
          <div className="divide-y divide-sky-100 dark:divide-sky-950">
            {/* Step 1: Required Discharge (Irrigable Area & Ponrajah Duty) */}
            <div className="p-4 bg-[#FAFCFF] dark:bg-sky-950/15">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-xs font-semibold text-sky-900 dark:text-sky-300">
                  01. Required Discharge (Q_r) — Irrigable Area &amp; Duty ({canalClassLabel})
                </h4>
                <span className="font-mono text-xs font-semibold text-sky-800 dark:text-sky-300">
                  {qReqCusec.toFixed(3)} cusec ({qReqCumec.toFixed(4)} m³/s)
                </span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-700 dark:text-slate-300 space-y-1">
                {inputs.useIrrigableArea ? (
                  <>
                    <div>
                      Command Area = {inputs.irrigableArea} {areaUnitLabel} ({areaInAcres.toFixed(1)} Ac) · Duty = 1 cusec / {inputs.dutyAcresPerCusec} Ac
                    </div>
                    <div>
                      Eff. Factor (η) = {inputs.conveyanceEfficiency}% · Operating ={' '}
                      {inputs.operatingHoursPerDay} hr/day
                    </div>
                    <div className="text-sky-900 dark:text-sky-200 font-medium">
                      Q_r = {areaInAcres.toFixed(1)} / {inputs.dutyAcresPerCusec}
                      {inputs.conveyanceEfficiency !== 100
                        ? ` ÷ ${(inputs.conveyanceEfficiency / 100).toFixed(2)}`
                        : ''}
                      {inputs.operatingHoursPerDay !== 24
                        ? ` × (24 / ${inputs.operatingHoursPerDay})`
                        : ''}{' '}
                      = {qReqCusec.toFixed(4)} cusec = {qReqCumec.toFixed(5)} m³/s
                    </div>
                  </>
                ) : (
                  <div>
                    Manual Required Discharge Q_r = {results.requiredDischarge.toFixed(5)}{' '}
                    {consts.flowUnit}
                  </div>
                )}
              </div>
            </div>

            {/* Step 2: Cross-Section Geometry */}
            <div className="p-4 bg-blue-50/75 dark:bg-blue-950/15">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-xs font-semibold text-blue-900 dark:text-blue-300">
                  02. Cross-Section Geometry &amp; b/FSD Ratio
                </h4>
                <span className="font-mono text-xs font-semibold text-blue-800 dark:text-blue-300">
                  R = {results.hydraulicRadius.toFixed(3)} {consts.lengthUnit}
                </span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <div>
                  b = {results.solvedBedWidth.toFixed(3)} {consts.lengthUnit} · FSD (y) ={' '}
                  {results.solvedDepth.toFixed(3)} {consts.lengthUnit} · Slope z ={' '}
                  {zEff.toFixed(2)}:1 · S₀ = 1 in {slopeOneIn} ({inputs.bedSlope.toFixed(5)})
                </div>
                <div>
                  Wetted Area A = {results.area.toFixed(3)} {consts.areaUnit} · Wetted Perimeter P ={' '}
                  {results.wettedPerimeter.toFixed(3)} {consts.lengthUnit}
                </div>
                <div className="text-blue-900 dark:text-blue-200 font-medium">
                  Hydraulic Radius R = A / P = {results.area.toFixed(3)} /{' '}
                  {results.wettedPerimeter.toFixed(3)} = {results.hydraulicRadius.toFixed(4)}{' '}
                  {consts.lengthUnit} · b/FSD = {results.bByYRatio.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Manning + Flow Regime, Shear & Ponrajah Freeboard */}
          <div className="divide-y divide-sky-200 dark:divide-sky-950">
            {/* Step 3: Designed Discharge via Manning's Equation */}
            <div className="p-4 bg-cyan-50/70 dark:bg-cyan-950/15">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-xs font-semibold text-cyan-900 dark:text-cyan-300">
                  03. Designed Discharge (Q_d) — Manning’s Formula
                </h4>
                <span className="font-mono text-xs font-semibold text-cyan-800 dark:text-cyan-300">
                  Q_d = {results.solvedDischarge.toFixed(5)} {consts.flowUnit}
                </span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <div>
                  V = ({consts.ku.toFixed(3)} / n) · R^(2/3) · S₀^(1/2)
                </div>
                <div>
                  V = ({consts.ku.toFixed(3)} / {inputs.manningN.toFixed(3)}) · (
                  {results.hydraulicRadius.toFixed(4)})^(2/3) · ({inputs.bedSlope.toFixed(5)}
                  )^(1/2) = {results.velocity.toFixed(4)} {consts.velUnit}
                </div>
                <div className="text-cyan-900 dark:text-cyan-200 font-medium">
                  Q_d = A · V = {results.area.toFixed(4)} × {results.velocity.toFixed(4)} ={' '}
                  {results.solvedDischarge.toFixed(5)} {consts.flowUnit}
                </div>
              </div>
            </div>

            {/* Step 4: Flow Stability, Shear & Freeboard Check */}
            <div className="p-4 bg-indigo-50/65 dark:bg-indigo-950/15">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-xs font-semibold text-indigo-900 dark:text-indigo-300">
                  04. Flow Stability, Shear &amp; Ponrajah Freeboard
                </h4>
                <span className="font-mono text-xs font-semibold text-indigo-800 dark:text-indigo-300">
                  Fr = {results.froudeNumber.toFixed(3)} ({results.flowRegime})
                </span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <div>
                  Froude Fr = V / √(g · Dₕ) = {results.velocity.toFixed(3)} / √(
                  {consts.g.toFixed(3)} × {results.hydraulicDepth.toFixed(3)}) ={' '}
                  {results.froudeNumber.toFixed(4)} · y_c = {results.criticalDepth.toFixed(3)}{' '}
                  {consts.lengthUnit}
                </div>
                <div>
                  Boundary Shear τ₀ = γ · R · S₀ = {consts.gamma.toFixed(2)} ×{' '}
                  {results.hydraulicRadius.toFixed(3)} × {inputs.bedSlope.toFixed(5)} ={' '}
                  {results.shearStress.toFixed(2)} {consts.stressUnit}
                </div>
                <div className="text-indigo-900 dark:text-indigo-200 font-medium">
                  Total Depth = FSD + FB = {results.solvedDepth.toFixed(2)} +{' '}
                  {results.effectiveFreeboard.toFixed(2)} = {results.totalDepth.toFixed(2)}{' '}
                  {consts.lengthUnit} (Bankfull Q = {results.bankfullDischarge.toFixed(3)}{' '}
                  {consts.flowUnit})
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Spreadsheet-Style Hydraulic Output Summary Table */}
        <div className="border-t border-sky-200 dark:border-sky-950 bg-white dark:bg-[#0A111A]">
          <div className="px-4 py-2 bg-[#EAF3FF] dark:bg-[#0E1B2B] border-b border-sky-200 dark:border-sky-900 flex items-center justify-between text-xs font-semibold text-sky-950 dark:text-sky-200">
            <span>Hydraulic Design Output Summary (Manning’s Equation)</span>
            <span
              className={`font-mono font-bold ${
                capacityMeetsDemand
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {capacityMeetsDemand
                ? 'PASS – capacity meets demand'
                : 'FAIL – capacity below demand'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-sky-100 dark:divide-sky-950 text-xs">
            <table className="w-full border-collapse">
              <tbody className="divide-y divide-sky-100 dark:divide-sky-950">
                <tr>
                  <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300">Total internal height, H</td>
                  <td className="py-1.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{results.totalDepth.toFixed(3)}</td>
                  <td className="py-1.5 px-3 text-left font-mono text-slate-500 dark:text-slate-400 w-20">{consts.lengthUnit}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300">Flow area, A</td>
                  <td className="py-1.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{results.area.toFixed(4)}</td>
                  <td className="py-1.5 px-3 text-left font-mono text-slate-500 dark:text-slate-400 w-20">{consts.areaUnit}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300">Wetted perimeter, P</td>
                  <td className="py-1.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{results.wettedPerimeter.toFixed(3)}</td>
                  <td className="py-1.5 px-3 text-left font-mono text-slate-500 dark:text-slate-400 w-20">{consts.lengthUnit}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300">Hydraulic radius, R</td>
                  <td className="py-1.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{results.hydraulicRadius.toFixed(6)}</td>
                  <td className="py-1.5 px-3 text-left font-mono text-slate-500 dark:text-slate-400 w-20">{consts.lengthUnit}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300 font-medium">Design discharge, Qd</td>
                  <td className="py-1.5 px-4 text-right font-mono font-bold tabular-nums text-sky-900 dark:text-sky-300">{qDesCumec.toFixed(6)}</td>
                  <td className="py-1.5 px-3 text-left font-mono text-slate-500 dark:text-slate-400 w-20">m³/s</td>
                </tr>
              </tbody>
            </table>
            <table className="w-full border-collapse">
              <tbody className="divide-y divide-sky-100 dark:divide-sky-950">
                <tr>
                  <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300">Mean velocity, V</td>
                  <td className="py-1.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{results.velocity.toFixed(6)}</td>
                  <td className="py-1.5 px-3 text-left font-mono text-slate-500 dark:text-slate-400 w-20">{consts.velUnit}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300">Longitudinal bed fall (S₀·L)</td>
                  <td className="py-1.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{results.earthwork.bedFall.toFixed(3)}</td>
                  <td className="py-1.5 px-3 text-left font-mono text-slate-500 dark:text-slate-400 w-20">{consts.lengthUnit}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300">Required discharge</td>
                  <td className="py-1.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{qReqCusec.toFixed(6)}</td>
                  <td className="py-1.5 px-3 text-left font-mono text-slate-500 dark:text-slate-400 w-20">cusecs</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300 font-medium">Required discharge, Qr</td>
                  <td className="py-1.5 px-4 text-right font-mono font-bold tabular-nums text-sky-900 dark:text-sky-300">{qReqCumec.toFixed(6)}</td>
                  <td className="py-1.5 px-3 text-left font-mono text-slate-500 dark:text-slate-400 w-20">m³/s</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-4 text-slate-700 dark:text-slate-300 font-medium">Capacity Check</td>
                  <td
                    colSpan={2}
                    className={`py-1.5 px-4 text-right font-mono font-bold ${
                      capacityMeetsDemand
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {capacityMeetsDemand
                      ? 'PASS – capacity meets demand'
                      : 'FAIL – capacity below demand'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Sir / Eng. A.J.P. Ponrajah Reference Strip */}
        <div className="px-4 py-3 border-t border-sky-200 dark:border-sky-950 bg-[#F0F9FF] dark:bg-[#0F1824] text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-sky-950 dark:text-white">
              A.J.P. Ponrajah Canal Design Rule:
            </span>{' '}
            Maintain <span className="font-mono">1.00 ≤ Q_d / Q_r ≤ 1.25</span> (or{' '}
            <span className="font-mono">≤ 1.50</span> for small canals &lt; 0.25 {consts.flowUnit}),
            subcritical <span className="font-mono">Fr &lt; 0.90</span>, non-silting/non-scouring
            velocity, and Irrigation Dept. freeboard ({results.recommendedFreeboard.toFixed(2)}{' '}
            {consts.lengthUnit} min).
          </div>
          <div className="font-mono text-sky-800 dark:text-sky-300 font-medium">
            Optimal Non-Overdesigned: b={optimumSection.bedWidth.toFixed(2)}, FSD=
            {optimumSection.fsd.toFixed(2)}, FB={optimumSection.freeboard.toFixed(2)}{' '}
            {consts.lengthUnit}
          </div>
        </div>
      </div>
    </section>
  );
};
