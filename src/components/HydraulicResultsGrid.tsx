import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  XCircle,
} from 'lucide-react';
import { CanalInputs, CheckSeverity, HydraulicResults } from '../types/canal';
import { getConstants } from '../utils/hydraulics';

interface HydraulicResultsGridProps {
  inputs: CanalInputs;
  results: HydraulicResults;
}

const SeverityIcon: React.FC<{ severity: CheckSeverity }> = ({ severity }) => {
  if (severity === 'pass') {
    return (
      <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
    );
  }
  if (severity === 'warn') {
    return (
      <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
    );
  }
  return <XCircle className="w-4 h-4 text-rose-700 dark:text-rose-400 shrink-0" />;
};

export const HydraulicResultsGrid: React.FC<HydraulicResultsGridProps> = ({
  inputs,
  results,
}) => {
  const consts = getConstants(inputs.unitSystem);
  const [showAudit, setShowAudit] = useState(false);

  const qDesignedCusec =
    inputs.unitSystem === 'us'
      ? results.solvedDischarge
      : results.solvedDischarge / 0.0283168466;
  const qRequiredCusec =
    inputs.unitSystem === 'us'
      ? results.requiredDischarge
      : results.requiredDischarge / 0.0283168466;
  const capacityMeetsDemand =
    results.solvedDischarge >= results.requiredDischarge * 0.995;

  const primaryKpis = [
    {
      label: 'Designed Discharge (Q_d)',
      value: results.solvedDischarge.toFixed(4),
      unit: consts.flowUnit,
      sub: `${qDesignedCusec.toFixed(3)} cusec · Manning (${consts.ku.toFixed(2)}/n)·A·R^(2/3)·√S₀`,
    },
    {
      label: 'Required Discharge (Q_r)',
      value: results.requiredDischarge.toFixed(4),
      unit: consts.flowUnit,
      sub: `${qRequiredCusec.toFixed(3)} cusec · ${inputs.useIrrigableArea ? 'Area / Duty' : 'Manual'} · ${capacityMeetsDemand ? 'PASS (Q_d ≥ Q_r)' : 'FAIL (Q_d < Q_r)'}`,
    },
    {
      label: 'Mean Velocity (V)',
      value: results.velocity.toFixed(3),
      unit: consts.velUnit,
      sub: `V_c = ${results.criticalVelocity.toFixed(2)} ${consts.velUnit} · τ₀ = ${results.shearStress.toFixed(1)} ${consts.stressUnit}`,
    },
    {
      label: 'Full Supply Depth (FSD)',
      value: results.solvedDepth.toFixed(3),
      unit: consts.lengthUnit,
      sub:
        inputs.shape === 'circular'
          ? `Fill ratio ${(
              (results.solvedDepth / Math.max(0.01, results.solvedBedWidth)) *
              100
            ).toFixed(1)}%`
          : `FB = ${results.effectiveFreeboard.toFixed(2)} · H = ${results.totalDepth.toFixed(2)} ${consts.lengthUnit} · Fr = ${results.froudeNumber.toFixed(3)}`,
    },
  ];

  const detailedParams = [
    {
      name: 'Total Internal Height (H = y + FB)',
      val: results.totalDepth.toFixed(3),
      unit: consts.lengthUnit,
    },
    {
      name: 'Wetted Area (A)',
      val: results.area.toFixed(4),
      unit: consts.areaUnit,
    },
    {
      name: 'Wetted Perimeter (P)',
      val: results.wettedPerimeter.toFixed(3),
      unit: consts.lengthUnit,
    },
    {
      name: 'Hydraulic Radius (R = A/P)',
      val: results.hydraulicRadius.toFixed(5),
      unit: consts.lengthUnit,
    },
    {
      name: 'Designed Discharge (Q_d)',
      val: results.solvedDischarge.toFixed(6),
      unit: `${consts.flowUnit} (${qDesignedCusec.toFixed(3)} cusec)`,
    },
    {
      name: 'Required Discharge (Q_r)',
      val: results.requiredDischarge.toFixed(6),
      unit: `${consts.flowUnit} (${qRequiredCusec.toFixed(3)} cusec)`,
    },
    {
      name: 'Capacity Check (Q_d vs Q_r)',
      val: capacityMeetsDemand ? 'PASS' : 'FAIL',
      unit: `${results.capacityMarginPct >= 0 ? '+' : ''}${results.capacityMarginPct.toFixed(1)}%`,
    },
    {
      name: 'Mean Velocity (V = Q_d / A)',
      val: results.velocity.toFixed(4),
      unit: consts.velUnit,
    },
    {
      name: 'Longitudinal Bed Fall (S₀·L)',
      val: results.earthwork.bedFall.toFixed(3),
      unit: consts.lengthUnit,
    },
    {
      name: 'Top Water Width (T)',
      val: results.topWidth.toFixed(3),
      unit: consts.lengthUnit,
    },
    {
      name: 'Hydraulic Depth (Dₕ = A/T)',
      val: results.hydraulicDepth.toFixed(3),
      unit: consts.lengthUnit,
    },
    {
      name: 'Froude Number (Fr)',
      val: results.froudeNumber.toFixed(4),
      unit: results.flowRegime,
    },
    {
      name: 'Critical Slope (S_c)',
      val: (results.criticalSlope * 100).toFixed(4),
      unit: '%',
    },
    {
      name: 'Specific Energy (E)',
      val: results.specificEnergy.toFixed(3),
      unit: consts.lengthUnit,
    },
    {
      name: 'Min Specific Energy (Eₘᵢₙ)',
      val: results.minSpecificEnergy.toFixed(3),
      unit: consts.lengthUnit,
    },
    {
      name: 'Alternate Depth (yₐₗₜ)',
      val:
        results.alternateDepth !== null
          ? results.alternateDepth.toFixed(3)
          : '—',
      unit: results.alternateDepth !== null ? consts.lengthUnit : '',
    },
    {
      name: 'Section Factor (Z = A√Dₕ)',
      val: results.sectionFactor.toFixed(3),
      unit: inputs.unitSystem === 'si' ? 'm⁵/²' : 'ft⁵/²',
    },
    {
      name: 'Boundary Shear Stress (τ₀)',
      val: results.shearStress.toFixed(2),
      unit: consts.stressUnit,
    },
    {
      name: 'Section Conveyance (K)',
      val: results.conveyance.toFixed(2),
      unit: consts.flowUnit,
    },
    {
      name: 'Reynolds Number (Re)',
      val:
        results.reynoldsNumber >= 1e5
          ? results.reynoldsNumber.toExponential(2)
          : results.reynoldsNumber.toFixed(0),
      unit:
        results.reynoldsNumber > 2000
          ? 'Turbulent'
          : results.reynoldsNumber >= 500
            ? 'Transitional'
            : 'Laminar',
    },
  ];

  return (
    <section id="hydraulics" className="space-y-4">
      {results.errorMessage && (
        <div
          role="alert"
          className="px-4 py-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200"
        >
          <XCircle className="w-4 h-4 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Solver Notice: </span>
            {results.errorMessage}
          </div>
        </div>
      )}

      {/* 4-Column Primary Hydraulic KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-sky-200/80 dark:border-sky-950 rounded-xl shadow-[0_2px_12px_-3px_rgba(2,132,199,0.08)] bg-white dark:bg-[#0C131D] divide-y sm:divide-y-0 sm:divide-x divide-sky-100 dark:divide-sky-950">
        {primaryKpis.map((kpi) => (
          <div key={kpi.label} className="p-4">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate">
              {kpi.label}
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {kpi.value}
              </span>
              <span className="text-xs font-mono text-sky-700 dark:text-sky-400">
                {kpi.unit}
              </span>
            </div>
            <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
              {kpi.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Engineering Stability & Safety Checks */}
      <div className="bg-white dark:bg-[#0C131D] border border-sky-200/80 dark:border-sky-950 rounded-xl shadow-[0_2px_12px_-3px_rgba(2,132,199,0.08)] overflow-hidden">
        <div className="px-5 py-3 border-b border-sky-100 dark:border-sky-950 bg-[#F4F9FF] dark:bg-[#0F1824] flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Hydraulic Stability &amp; Lining Verification
          </h3>
          <span className="text-xs text-slate-600 dark:text-slate-400">
            {results.checks.filter((c) => c.severity === 'pass').length} of{' '}
            {results.checks.length} checks passed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-sky-200 dark:divide-sky-950">
          {results.checks.map((chk, idx) => (
            <div
              key={chk.id}
              className={`p-3.5 flex items-start gap-3 ${
                idx >= 2 ? 'md:border-t md:border-sky-200 dark:md:border-sky-950' : ''
              } ${
                chk.severity === 'pass'
                  ? 'bg-emerald-50/40 dark:bg-emerald-950/15'
                  : chk.severity === 'warn'
                    ? 'bg-amber-50/45 dark:bg-amber-950/15'
                    : 'bg-rose-50/45 dark:bg-rose-950/15'
              }`}
            >
              <SeverityIcon severity={chk.severity} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {chk.label}
                  </span>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                      chk.severity === 'pass'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : chk.severity === 'warn'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {chk.statusText}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {chk.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Complete Hydraulic Properties Matrix + Equation Audit */}
      <div className="bg-white dark:bg-[#0C131D] border border-sky-200/80 dark:border-sky-950 rounded-xl shadow-[0_2px_12px_-3px_rgba(2,132,199,0.08)] overflow-hidden">
        <div className="px-5 py-3 border-b border-sky-100 dark:border-sky-950 bg-[#F4F9FF] dark:bg-[#0F1824] flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Section Properties &amp; Energy State
          </h3>
          <button
            type="button"
            onClick={() => setShowAudit((v) => !v)}
            className="no-print inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            {showAudit ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
            {showAudit ? 'Hide Formula Audit' : 'Show Formula Audit'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 divide-x divide-y divide-sky-200/80 dark:divide-sky-950">
          {detailedParams.map((item) => (
            <div key={item.name} className="px-3.5 py-2.5">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {item.name}
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-sm font-mono font-semibold tabular-nums text-sky-950 dark:text-white">
                  {item.val}
                </span>
                {item.unit && (
                  <span className="text-[11px] font-mono text-sky-700 dark:text-sky-400">
                    {item.unit}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {showAudit && (
          <div className="px-4 py-3.5 border-t border-sky-200 dark:border-sky-950 bg-[#F0F9FF] dark:bg-[#060A10] font-mono text-xs text-slate-700 dark:text-slate-300 space-y-1.5 overflow-x-auto">
            <div>
              Required Discharge: Q_r ={' '}
              {inputs.useIrrigableArea
                ? `(Area / Duty) × (100 / η) × (24 / hrs) = ${qRequiredCusec.toFixed(6)} cusec = `
                : 'Manual input = '}
              <span className="font-semibold text-sky-700 dark:text-sky-400">
                {results.requiredDischarge.toFixed(6)} {consts.flowUnit}
              </span>
            </div>
            <div>
              Designed Discharge (Manning): Q_d = (k_u / n) · A · R^(2/3) · S₀^(1/2)
            </div>
            <div>
              Substituted: Q_d = ({consts.ku.toFixed(4)} / {inputs.manningN.toFixed(3)}) ·{' '}
              {results.area.toFixed(4)} · ({results.hydraulicRadius.toFixed(5)})^(2/3) · (
              {inputs.bedSlope.toFixed(5)})^(1/2) ={' '}
              <span className="font-semibold text-sky-700 dark:text-sky-400">
                {results.solvedDischarge.toFixed(6)} {consts.flowUnit} ({qDesignedCusec.toFixed(4)} cusec)
              </span>
            </div>
            <div>
              Capacity Check: Q_d ({results.solvedDischarge.toFixed(5)}) {capacityMeetsDemand ? '≥' : '<'} Q_r (
              {results.requiredDischarge.toFixed(5)}) →{' '}
              <span className="font-semibold text-sky-700 dark:text-sky-400">
                {capacityMeetsDemand ? 'PASS – capacity meets demand' : 'FAIL – insufficient capacity'}
              </span>
            </div>
            <div>
              Froude Number: Fr = V / √(g · Dₕ) = {results.velocity.toFixed(3)} / √(
              {consts.g.toFixed(3)} · {results.hydraulicDepth.toFixed(3)}) ={' '}
              <span className="font-semibold text-sky-700 dark:text-sky-400">
                {results.froudeNumber.toFixed(4)}
              </span>{' '}
              ({results.flowRegime})
            </div>
            <div>
              Boundary Shear: τ₀ = γ · R · S₀ = {consts.gamma.toFixed(2)} ·{' '}
              {results.hydraulicRadius.toFixed(4)} · {inputs.bedSlope.toFixed(5)} ={' '}
              <span className="font-semibold text-sky-700 dark:text-sky-400">
                {results.shearStress.toFixed(2)} {consts.stressUnit}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
