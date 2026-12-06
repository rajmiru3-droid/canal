import React, { useEffect, useState } from 'react';
import {
  Download,
  Loader2,
  Minus,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { CANAL_CLASS_DUTIES, LINING_MATERIALS } from '../data/liningMaterials';
import {
  CalculationMode,
  CanalInputs,
  ChannelShape,
  HydraulicResults,
} from '../types/canal';
import { getConstants } from '../utils/hydraulics';

interface CanalInputFormProps {
  inputs: CanalInputs;
  results: HydraulicResults;
  hasRun: boolean;
  isRunning: boolean;
  onChange: (patch: Partial<CanalInputs>) => void;
  onReset: () => void;
  onRun: () => void;
  onSaveReach: () => void;
  onExportCurrentCsv: () => void;
}

type CanalItemId =
  | 'reachName'
  | 'canalClass'
  | 'irrigableArea'
  | 'waterDuty'
  | 'efficiency'
  | 'flowHours';

type CanalDataItemId =
  | 'shape'
  | 'mode'
  | 'bedWidth'
  | 'flowDepth'
  | 'freeboard'
  | 'bedSlope'
  | 'sideSlope'
  | 'lining'
  | 'reachLength'
  | 'liningThickness';

const ALL_CANAL_ITEMS: CanalItemId[] = [
  'reachName',
  'canalClass',
  'irrigableArea',
  'waterDuty',
  'efficiency',
  'flowHours',
];

const DEFAULT_OPEN_CANAL_ITEMS: CanalItemId[] = ['canalClass', 'irrigableArea'];

const ALL_DATA_ITEMS: CanalDataItemId[] = [
  'shape',
  'mode',
  'bedWidth',
  'flowDepth',
  'freeboard',
  'bedSlope',
  'sideSlope',
  'lining',
  'reachLength',
  'liningThickness',
];

const DEFAULT_OPEN_DATA_ITEMS: CanalDataItemId[] = [
  'bedWidth',
  'flowDepth',
  'freeboard',
];

const SHAPES: { id: ChannelShape; label: string }[] = [
  { id: 'trapezoidal', label: 'Trapezoidal' },
  { id: 'rectangular', label: 'Rectangular' },
  { id: 'triangular', label: 'Triangular' },
  { id: 'circular', label: 'Circular' },
  { id: 'parabolic', label: 'Parabolic' },
];

const MODES: { id: CalculationMode; label: string }[] = [
  { id: 'discharge', label: 'Check Entered (b, FSD, FB)' },
  { id: 'normalDepth', label: 'Solve FSD from Area' },
  { id: 'bedWidth', label: 'Solve Bedwidth from Area' },
  { id: 'optimal', label: 'Auto Optimum Section' },
];

interface FieldBoxProps {
  id: string;
  label: string;
  value: number | '';
  placeholder?: string;
  unit?: string;
  step?: number;
  min?: number;
  minCommit?: number;
  disabled?: boolean;
  hint?: string;
  onChange: (val: number) => void;
}

const FieldBox: React.FC<FieldBoxProps> = ({
  id,
  label,
  value,
  placeholder,
  unit,
  step = 0.05,
  min = 0,
  minCommit = 0,
  disabled = false,
  hint,
  onChange,
}) => {
  const formatPropValue = (v: number | '') =>
    v === '' ? '' : Number.isFinite(v) ? String(v) : '0';

  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState<string>(() => formatPropValue(value));

  useEffect(() => {
    if (!isFocused) {
      setDraft(formatPropValue(value));
    }
  }, [value, isFocused]);

  return (
    <div className="space-y-1">
      <label
        htmlFor={id}
        className="text-xs font-semibold text-slate-700 dark:text-slate-200 block"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type="number"
          value={isFocused ? draft : formatPropValue(value)}
          placeholder={placeholder}
          min={min}
          step={step}
          disabled={disabled}
          onFocus={() => {
            setIsFocused(true);
            setDraft(formatPropValue(value));
          }}
          onBlur={() => {
            setIsFocused(false);
            setDraft(formatPropValue(value));
          }}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            if (raw.trim() === '') return;
            const parsed = Number(raw);
            if (Number.isFinite(parsed) && parsed >= minCommit) {
              onChange(parsed);
            }
          }}
          className={`w-full px-3 py-2 text-sm font-mono font-medium tabular-nums rounded-md border transition-colors ${
            unit ? 'pr-16' : 'pr-3'
          } ${
            disabled
              ? 'bg-sky-50/70 dark:bg-[#111A27] text-slate-500 dark:text-slate-400 border-sky-200/70 dark:border-sky-950 cursor-not-allowed'
              : 'bg-white dark:bg-[#070C13] text-slate-900 dark:text-slate-100 border-sky-200 dark:border-sky-900 focus:border-sky-600 dark:focus:border-sky-400 focus:ring-2 focus:ring-sky-500/20 focus:outline-none'
          }`}
        />
        {unit && (
          <span className="absolute right-3 text-xs font-mono text-slate-500 dark:text-slate-400 pointer-events-none">
            {unit}
          </span>
        )}
      </div>
      {hint && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
          {hint}
        </p>
      )}
    </div>
  );
};

interface AddOptionButtonProps {
  label: string;
  preview: string;
  onAdd: () => void;
}

const AddOptionButton: React.FC<AddOptionButtonProps> = ({
  label,
  preview,
  onAdd,
}) => (
  <button
    type="button"
    onClick={onAdd}
    className="flex items-center justify-between gap-2 px-3 py-2 text-left rounded-lg border border-sky-200/90 dark:border-sky-800/80 bg-white dark:bg-[#08101A] hover:bg-sky-50/80 dark:hover:bg-sky-950/40 hover:border-sky-400 dark:hover:border-sky-500 shadow-[0_1px_2px_rgba(2,132,199,0.04)] transition-all cursor-pointer group"
  >
    <span className="inline-flex items-center gap-2 min-w-0">
      <span className="w-5 h-5 rounded bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 group-hover:bg-sky-600 group-hover:text-white inline-flex items-center justify-center shrink-0 transition-colors">
        <Plus className="w-3.5 h-3.5" />
      </span>
      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
        {label}
      </span>
    </span>
    <span className="text-[11px] font-mono text-sky-700 dark:text-sky-300 shrink-0">
      {preview}
    </span>
  </button>
);

interface ActiveItemShellProps {
  title?: string;
  onCollapse: () => void;
  highlight?: boolean;
  children: React.ReactNode;
}

const ActiveItemShell: React.FC<ActiveItemShellProps> = ({
  title,
  onCollapse,
  highlight = false,
  children,
}) => (
  <div
    className={`relative p-3.5 rounded-lg border transition-colors ${
      highlight
        ? 'bg-[#F0F7FF] dark:bg-[#091622] border-sky-300/90 dark:border-sky-800'
        : 'bg-white dark:bg-[#0A111A] border-sky-200/90 dark:border-sky-900'
    }`}
  >
    <div className="flex items-center justify-between gap-2 mb-1.5">
      {title ? (
        <span className="text-xs font-semibold text-slate-800 dark:text-sky-200">
          {title}
        </span>
      ) : (
        <span />
      )}
      <button
        type="button"
        onClick={onCollapse}
        title="Collapse back to + Add option"
        aria-label={`Collapse ${title || 'item'} to add option`}
        className="inline-flex items-center justify-center w-5 h-5 text-slate-400 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-950/60 rounded transition-colors cursor-pointer"
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
    </div>
    {children}
  </div>
);

export const CanalInputForm: React.FC<CanalInputFormProps> = ({
  inputs,
  results,
  hasRun,
  isRunning,
  onChange,
  onReset,
  onRun,
  onSaveReach,
  onExportCurrentCsv,
}) => {
  const consts = getConstants(inputs.unitSystem);
  const selectedLining =
    LINING_MATERIALS.find((m) => m.id === inputs.liningId) ?? LINING_MATERIALS[0];
  const isConcreteGrade20 =
    inputs.liningId === 'concrete-troweled' || inputs.liningId === 'concrete-gunite';

  const [openCanalItems, setOpenCanalItems] = useState<CanalItemId[]>(
    DEFAULT_OPEN_CANAL_ITEMS
  );
  const [openDataItems, setOpenDataItems] = useState<CanalDataItemId[]>(
    DEFAULT_OPEN_DATA_ITEMS
  );

  const openCanalItem = (id: CanalItemId) =>
    setOpenCanalItems((prev) => (prev.includes(id) ? prev : [...prev, id]));
  const closeCanalItem = (id: CanalItemId) =>
    setOpenCanalItems((prev) => prev.filter((item) => item !== id));

  const openDataItem = (id: CanalDataItemId) =>
    setOpenDataItems((prev) => (prev.includes(id) ? prev : [...prev, id]));
  const closeDataItem = (id: CanalDataItemId) =>
    setOpenDataItems((prev) => prev.filter((item) => item !== id));

  const isDepthSolved =
    inputs.mode === 'normalDepth' || inputs.mode === 'optimal';
  const isWidthSolved =
    inputs.mode === 'bedWidth' || inputs.mode === 'optimal';

  const qReqCusec =
    inputs.unitSystem === 'us'
      ? results.requiredDischarge
      : results.requiredDischarge / 0.0283168466;
  const qReqCumec =
    inputs.unitSystem === 'si'
      ? results.requiredDischarge
      : results.requiredDischarge * 0.0283168466;
  const qDesCusec =
    inputs.unitSystem === 'us'
      ? results.solvedDischarge
      : results.solvedDischarge / 0.0283168466;
  const qDesCumec =
    inputs.unitSystem === 'si'
      ? results.solvedDischarge
      : results.solvedDischarge * 0.0283168466;
  const capacityMeetsDemand =
    results.solvedDischarge >= results.requiredDischarge * 0.995;

  const canalClassLabel =
    inputs.canalClass === 'main'
      ? 'Main'
      : inputs.canalClass === 'distributary'
        ? 'Distributary'
        : 'Field';

  const canalOptionMeta: Record<CanalItemId, { label: string; preview: string }> = {
    reachName: {
      label: 'Canal / Reach Name',
      preview: inputs.reachName || 'Untitled',
    },
    canalClass: {
      label: 'Canal Type & Duty',
      preview: `${canalClassLabel} (${inputs.dutyAcresPerCusec} Ac)`,
    },
    irrigableArea: {
      label: 'Irrigable Area',
      preview: inputs.useIrrigableArea
        ? `${inputs.irrigableArea} ${inputs.irrigableAreaUnit === 'acres' ? 'Ac' : 'ha'}`
        : `${inputs.targetDischarge} ${consts.flowUnit}`,
    },
    waterDuty: {
      label: 'Water Duty',
      preview: `${inputs.dutyAcresPerCusec} Ac/cusec`,
    },
    efficiency: {
      label: 'Additional Eff. Factor',
      preview: `${inputs.conveyanceEfficiency}%`,
    },
    flowHours: {
      label: 'Flow Hours / Day',
      preview: `${inputs.operatingHoursPerDay} hrs`,
    },
  };

  const dataOptionMeta: Record<CanalDataItemId, { label: string; preview: string }> = {
    shape: {
      label: 'Channel Shape',
      preview: inputs.shape.charAt(0).toUpperCase() + inputs.shape.slice(1),
    },
    mode: {
      label: 'Solve Mode',
      preview:
        MODES.find((m) => m.id === inputs.mode)?.label.split(' ')[0] ?? 'Check',
    },
    bedWidth: {
      label:
        inputs.shape === 'circular'
          ? 'Pipe Diameter (D)'
          : inputs.shape === 'parabolic'
            ? 'Focal Width (2p)'
            : 'Bedwidth (b)',
      preview:
        inputs.shape === 'triangular'
          ? '0 (V-notch)'
          : isWidthSolved && !hasRun
            ? 'Auto-solved'
            : `${(isWidthSolved ? results.solvedBedWidth : inputs.bedWidth).toFixed(2)} ${consts.lengthUnit}`,
    },
    flowDepth: {
      label: 'FSD (Full Supply Depth)',
      preview:
        isDepthSolved && !hasRun
          ? 'Auto-solved'
          : `${(isDepthSolved ? results.solvedDepth : inputs.flowDepth).toFixed(2)} ${consts.lengthUnit}`,
    },
    freeboard: {
      label: 'Freeboard (FB)',
      preview:
        inputs.shape === 'circular'
          ? 'Pipe'
          : inputs.autoFreeboard && !hasRun
            ? 'Auto Ponrajah'
            : `${(inputs.autoFreeboard ? results.recommendedFreeboard : inputs.freeboard).toFixed(2)} ${consts.lengthUnit}`,
    },
    bedSlope: {
      label: 'Bed Slope (S₀)',
      preview:
        inputs.bedSlope > 0
          ? `1:${Math.round(1 / inputs.bedSlope)}`
          : `${inputs.bedSlope}`,
    },
    sideSlope: {
      label: 'Side Slope (z H:V)',
      preview: `${inputs.sideSlope}:1`,
    },
    lining: {
      label: 'Lining & Manning’s n',
      preview: isConcreteGrade20
        ? `Grade 20 · n=${inputs.manningN.toFixed(3)}`
        : `n = ${inputs.manningN.toFixed(3)}`,
    },
    reachLength: {
      label: 'Reach Length (L)',
      preview: `${inputs.reachLength} ${consts.lengthUnit}`,
    },
    liningThickness: {
      label: 'Lining Thickness',
      preview: `${inputs.liningThickness} ${consts.thickUnit}`,
    },
  };

  const closedCanalItems = ALL_CANAL_ITEMS.filter(
    (id) => !openCanalItems.includes(id)
  );
  const closedDataItems = ALL_DATA_ITEMS.filter((id) => {
    if (openDataItems.includes(id)) return false;
    if (
      id === 'sideSlope' &&
      inputs.shape !== 'trapezoidal' &&
      inputs.shape !== 'triangular'
    ) {
      return false;
    }
    return true;
  });

  return (
    <section
      id="enter-data"
      className="no-print bg-white dark:bg-[#0C131D] border border-sky-200/80 dark:border-sky-950 rounded-xl shadow-[0_4px_20px_-4px_rgba(2,132,199,0.1)] overflow-hidden"
    >
      {/* Signature Ocean-Blue Header Bar */}
      <div className="px-5 py-4 bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#2563EB] dark:from-[#0E1E32] dark:via-[#0F2740] dark:to-[#102A45] text-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-white">
            Canal &amp; Canal Data Builder
          </h2>
          <p className="text-xs text-sky-100/90">
            Click any <span className="font-semibold text-white">+</span> option under Canal or Canal Data to enter data, then click <span className="font-semibold text-white">Run</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={onSaveReach}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Reach to Schedule
          </button>
          <button
            type="button"
            onClick={onExportCurrentCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Sheet (CSV)
          </button>
          <button
            type="button"
            onClick={onRun}
            disabled={isRunning}
            title="Run hydraulic calculations and show output"
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg shadow-xs transition-all whitespace-nowrap ${
              isRunning
                ? 'bg-white/90 text-sky-700 cursor-wait'
                : 'bg-white hover:bg-sky-50 text-sky-800 cursor-pointer'
            }`}
          >
            {isRunning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            {isRunning ? 'Running...' : 'Run'}
          </button>
        </div>
      </div>

      {/* Main 2-Column Add-Option Grid: Canal | Canal Data */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-sky-100 dark:divide-sky-950">
        {/* Left Column (5 cols): Canal */}
        <div className="lg:col-span-5 p-5 bg-[#F8FBFF] dark:bg-sky-950/15 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-sky-950 dark:text-sky-300">
              Canal
            </h3>
            <div className="flex items-center gap-1.5">
              {closedCanalItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setOpenCanalItems(ALL_CANAL_ITEMS)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 bg-white dark:bg-[#070C13] border border-sky-200 dark:border-sky-800 rounded hover:bg-sky-100 dark:hover:bg-sky-950/50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" />
                  Add All
                </button>
              )}
              {openCanalItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setOpenCanalItems([])}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-[#070C13] border border-sky-200 dark:border-sky-900 rounded hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Collapse
                </button>
              )}
            </div>
          </div>

          {/* Active Canal Items */}
          <div className="space-y-2.5">
            {openCanalItems.includes('reachName') && (
              <ActiveItemShell
                title="Canal / Reach Name"
                onCollapse={() => closeCanalItem('reachName')}
              >
                <input
                  id="reach-name-input"
                  type="text"
                  value={inputs.reachName}
                  onChange={(e) => onChange({ reachName: e.target.value })}
                  placeholder="e.g. Main Canal — Reach 01"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#070C13] text-slate-900 dark:text-slate-100 border border-sky-200 dark:border-sky-900 rounded-md focus:border-sky-600 focus:outline-none"
                />
              </ActiveItemShell>
            )}

            {openCanalItems.includes('canalClass') && (
              <ActiveItemShell
                title="Canal Type (Water Duty Standard)"
                onCollapse={() => closeCanalItem('canalClass')}
              >
                <div className="grid grid-cols-3 gap-2">
                  {CANAL_CLASS_DUTIES.map((cls) => {
                    const active = inputs.canalClass === cls.id;
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() =>
                          onChange({
                            canalClass: cls.id,
                            dutyAcresPerCusec: cls.acresPerCusec,
                          })
                        }
                        className={`px-2.5 py-2 text-left rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:border-sky-500'
                            : 'bg-white dark:bg-[#070C13] text-slate-700 dark:text-slate-300 border-sky-200 dark:border-sky-900 hover:bg-sky-50 dark:hover:bg-sky-950/30'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">{cls.label}</div>
                        <div
                          className={`text-[11px] font-mono truncate ${
                            active
                              ? 'text-sky-100 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          1 cusec / {cls.acresPerCusec} Ac
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ActiveItemShell>
            )}

            {openCanalItems.includes('irrigableArea') && (
              <ActiveItemShell
                title={
                  inputs.useIrrigableArea
                    ? 'Irrigable Area'
                    : 'Manual Design Discharge'
                }
                highlight
                onCollapse={() => closeCanalItem('irrigableArea')}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={inputs.useIrrigableArea}
                        onChange={(e) =>
                          onChange({ useIrrigableArea: e.target.checked })
                        }
                        className="w-3.5 h-3.5 rounded border-sky-300 text-sky-600 cursor-pointer"
                      />
                      Calculate from Irrigable Area
                    </label>
                    {inputs.useIrrigableArea && (
                      <div className="inline-flex rounded border border-sky-200 dark:border-sky-900 overflow-hidden text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            if (inputs.irrigableAreaUnit !== 'acres') {
                              onChange({
                                irrigableAreaUnit: 'acres',
                                irrigableArea: Number(
                                  (inputs.irrigableArea * 2.47105).toFixed(1)
                                ),
                              });
                            }
                          }}
                          className={`px-2 py-0.5 cursor-pointer ${
                            inputs.irrigableAreaUnit === 'acres'
                              ? 'bg-sky-600 dark:bg-sky-500 text-white font-semibold'
                              : 'bg-white dark:bg-[#070C13] text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          Ac
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (inputs.irrigableAreaUnit !== 'hectares') {
                              onChange({
                                irrigableAreaUnit: 'hectares',
                                irrigableArea: Number(
                                  (inputs.irrigableArea / 2.47105).toFixed(1)
                                ),
                              });
                            }
                          }}
                          className={`px-2 py-0.5 cursor-pointer ${
                            inputs.irrigableAreaUnit === 'hectares'
                              ? 'bg-sky-600 dark:bg-sky-500 text-white font-semibold'
                              : 'bg-white dark:bg-[#070C13] text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          ha
                        </button>
                      </div>
                    )}
                  </div>

                  {inputs.useIrrigableArea ? (
                    <FieldBox
                      id="irrigable-area-input"
                      label="Command Area"
                      value={inputs.irrigableArea}
                      unit={inputs.irrigableAreaUnit === 'acres' ? 'Ac' : 'ha'}
                      step={5}
                      min={0.5}
                      minCommit={0.01}
                      onChange={(val) => onChange({ irrigableArea: val })}
                    />
                  ) : (
                    <FieldBox
                      id="manual-q-input"
                      label="Required Design Discharge (Q_req)"
                      value={inputs.targetDischarge}
                      unit={consts.flowUnit}
                      step={0.1}
                      min={0.01}
                      onChange={(val) => onChange({ targetDischarge: val })}
                    />
                  )}
                </div>
              </ActiveItemShell>
            )}

            {openCanalItems.includes('waterDuty') && (
              <ActiveItemShell
                onCollapse={() => closeCanalItem('waterDuty')}
              >
                <FieldBox
                  id="duty-ac-input"
                  label="Water Duty"
                  value={inputs.dutyAcresPerCusec}
                  unit="Ac/cusec"
                  step={1}
                  min={5}
                  hint={`1 cusec serves ${inputs.dutyAcresPerCusec} Ac`}
                  onChange={(val) =>
                    onChange({ dutyAcresPerCusec: Math.max(1, val) })
                  }
                />
              </ActiveItemShell>
            )}

            {openCanalItems.includes('efficiency') && (
              <ActiveItemShell
                onCollapse={() => closeCanalItem('efficiency')}
              >
                <FieldBox
                  id="conv-eff-input"
                  label="Additional Eff. Factor"
                  value={inputs.conveyanceEfficiency}
                  unit="%"
                  step={5}
                  min={25}
                  hint="100% if canal duty already includes conveyance losses"
                  onChange={(val) =>
                    onChange({
                      conveyanceEfficiency: Math.min(100, Math.max(0, val)),
                    })
                  }
                />
              </ActiveItemShell>
            )}

            {openCanalItems.includes('flowHours') && (
              <ActiveItemShell
                onCollapse={() => closeCanalItem('flowHours')}
              >
                <FieldBox
                  id="op-hours-input"
                  label="Flow Hours / Day"
                  value={inputs.operatingHoursPerDay}
                  unit="hrs"
                  step={1}
                  min={4}
                  hint="24 hrs = continuous supply"
                  onChange={(val) =>
                    onChange({
                      operatingHoursPerDay: Math.min(24, Math.max(0, val)),
                    })
                  }
                />
              </ActiveItemShell>
            )}
          </div>

          {/* + Add Canal Options Tray */}
          {closedCanalItems.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-semibold text-sky-800 dark:text-sky-300">
                Add under Canal:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {closedCanalItems.map((itemId) => (
                  <AddOptionButton
                    key={itemId}
                    label={canalOptionMeta[itemId].label}
                    preview={canalOptionMeta[itemId].preview}
                    onAdd={() => openCanalItem(itemId)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Required Discharge Summary (only visible after Run completes) */}
          {hasRun && (
            <div className="px-3.5 py-2.5 rounded-md bg-sky-100/90 dark:bg-sky-950/50 border border-sky-300 dark:border-sky-800 space-y-1 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-sky-950 dark:text-sky-200">
                  Required Discharge (Qᵣ)
                </span>
                <span className="font-mono text-sm font-bold tabular-nums text-sky-900 dark:text-sky-300">
                  {qReqCusec.toFixed(4)} cusec ({qReqCumec.toFixed(5)} m³/s)
                </span>
              </div>
              <div className="font-mono text-[11px] text-sky-800/90 dark:text-sky-300/90">
                {inputs.useIrrigableArea
                  ? `Qᵣ = Area (${inputs.irrigableArea} ${inputs.irrigableAreaUnit === 'acres' ? 'Ac' : 'ha'}) / Duty (${inputs.dutyAcresPerCusec} Ac/cusec)`
                  : `Manual Qᵣ = ${results.requiredDischarge.toFixed(4)} ${consts.flowUnit}`}
              </div>
            </div>
          )}
        </div>

        {/* Right Column (7 cols): Canal Data */}
        <div className="lg:col-span-7 p-5 bg-white dark:bg-blue-950/10 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-blue-950 dark:text-sky-300">
              Canal Data
            </h3>
            <div className="flex items-center gap-1.5">
              {closedDataItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setOpenDataItems(ALL_DATA_ITEMS)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 bg-white dark:bg-[#070C13] border border-sky-200 dark:border-sky-800 rounded hover:bg-sky-100 dark:hover:bg-sky-950/50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" />
                  Add All
                </button>
              )}
              {openDataItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setOpenDataItems([])}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-[#070C13] border border-sky-200 dark:border-sky-900 rounded hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Collapse
                </button>
              )}
            </div>
          </div>

          {/* Active Canal Data Items */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {openDataItems.includes('shape') && (
              <div className="sm:col-span-2">
                <ActiveItemShell
                  title="Channel Shape"
                  onCollapse={() => closeDataItem('shape')}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SHAPES.map((shape) => {
                      const active = inputs.shape === shape.id;
                      return (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() => {
                            const patch: Partial<CanalInputs> = {
                              shape: shape.id,
                            };
                            if (
                              shape.id === 'triangular' &&
                              inputs.mode === 'bedWidth'
                            ) {
                              patch.mode = 'normalDepth';
                            }
                            if (
                              shape.id === 'triangular' &&
                              inputs.sideSlope <= 0
                            ) {
                              patch.sideSlope = 1.5;
                            }
                            if (
                              shape.id === 'trapezoidal' &&
                              inputs.sideSlope === 0
                            ) {
                              patch.sideSlope =
                                selectedLining.recommendedZ || 1.25;
                            }
                            onChange(patch);
                          }}
                          className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:border-sky-500 font-semibold'
                              : 'bg-white dark:bg-[#070C13] text-slate-700 dark:text-slate-300 border-sky-200 dark:border-sky-900 hover:bg-sky-50 dark:hover:bg-[#132030]'
                          }`}
                        >
                          {shape.label}
                        </button>
                      );
                    })}
                  </div>
                </ActiveItemShell>
              </div>
            )}

            {openDataItems.includes('mode') && (
              <div className="sm:col-span-2">
                <ActiveItemShell
                  title="Solve Mode"
                  onCollapse={() => closeDataItem('mode')}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    {MODES.map((m) => {
                      const disabled =
                        m.id === 'bedWidth' && inputs.shape === 'triangular';
                      const active = inputs.mode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => onChange({ mode: m.id })}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                            disabled
                              ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-[#0B121B] border-slate-200 dark:border-slate-800 text-slate-400'
                              : active
                                ? 'bg-blue-700 dark:bg-blue-500 text-white border-blue-700 dark:border-blue-500 font-semibold cursor-pointer'
                                : 'bg-white dark:bg-[#070C13] text-slate-700 dark:text-slate-300 border-sky-200 dark:border-sky-900 hover:bg-sky-50 dark:hover:bg-[#132030] cursor-pointer'
                          }`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </ActiveItemShell>
              </div>
            )}

            {openDataItems.includes('bedWidth') && (
              <ActiveItemShell
                highlight
                onCollapse={() => closeDataItem('bedWidth')}
              >
                {inputs.shape !== 'triangular' ? (
                  <FieldBox
                    id="bedwidth-input"
                    label={
                      inputs.shape === 'circular'
                        ? 'Pipe Diameter (D)'
                        : inputs.shape === 'parabolic'
                          ? 'Focal Width (2p)'
                          : isWidthSolved
                            ? 'Solved Bedwidth (b)'
                            : 'Bedwidth (b)'
                    }
                    value={
                      isWidthSolved
                        ? hasRun
                          ? Number(results.solvedBedWidth.toFixed(3))
                          : ''
                        : inputs.bedWidth
                    }
                    placeholder={isWidthSolved && !hasRun ? 'Run to solve' : undefined}
                    unit={consts.lengthUnit}
                    step={0.05}
                    min={0.05}
                    minCommit={0.001}
                    disabled={isWidthSolved}
                    onChange={(val) => onChange({ bedWidth: val })}
                  />
                ) : (
                  <FieldBox
                    id="bedwidth-v"
                    label="Bedwidth (b)"
                    value={0}
                    unit={consts.lengthUnit}
                    disabled
                    hint="V-notch triangular = 0"
                    onChange={() => {}}
                  />
                )}
              </ActiveItemShell>
            )}

            {openDataItems.includes('flowDepth') && (
              <ActiveItemShell
                highlight
                onCollapse={() => closeDataItem('flowDepth')}
              >
                <FieldBox
                  id="fsd-input"
                  label={
                    isDepthSolved
                      ? 'Solved FSD (yₙ)'
                      : 'FSD (Full Supply Depth)'
                  }
                  value={
                    isDepthSolved
                      ? hasRun
                        ? Number(results.solvedDepth.toFixed(3))
                        : ''
                      : inputs.flowDepth
                  }
                  placeholder={isDepthSolved && !hasRun ? 'Run to solve' : undefined}
                  unit={consts.lengthUnit}
                  step={0.05}
                  min={0.05}
                  minCommit={0.001}
                  disabled={isDepthSolved}
                  onChange={(val) => onChange({ flowDepth: val })}
                />
              </ActiveItemShell>
            )}

            {openDataItems.includes('freeboard') && (
              <ActiveItemShell
                highlight
                onCollapse={() => closeDataItem('freeboard')}
              >
                {inputs.shape !== 'circular' ? (
                  <div className="space-y-1">
                    <FieldBox
                      id="freeboard-input"
                      label="Freeboard (FB)"
                      value={
                        inputs.autoFreeboard
                          ? hasRun
                            ? Number(results.recommendedFreeboard.toFixed(3))
                            : ''
                          : inputs.freeboard
                      }
                      placeholder={inputs.autoFreeboard && !hasRun ? 'Auto Ponrajah' : undefined}
                      unit={consts.lengthUnit}
                      step={0.05}
                      min={0.05}
                      minCommit={0.001}
                      disabled={inputs.autoFreeboard}
                      onChange={(val) => onChange({ freeboard: val })}
                    />
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={inputs.autoFreeboard}
                        onChange={(e) =>
                          onChange({ autoFreeboard: e.target.checked })
                        }
                        className="w-3.5 h-3.5 rounded border-slate-300 text-sky-600 cursor-pointer"
                      />
                      {hasRun
                        ? `Auto Ponrajah (${results.recommendedFreeboard.toFixed(2)} ${consts.lengthUnit})`
                        : 'Auto Ponrajah (runs on Run)'}
                    </label>
                  </div>
                ) : (
                  <FieldBox
                    id="freeboard-pipe"
                    label="Crown Clearance"
                    value={
                      hasRun
                        ? Number(
                            Math.max(
                              0,
                              results.solvedBedWidth - results.solvedDepth
                            ).toFixed(2)
                          )
                        : ''
                    }
                    placeholder={!hasRun ? 'Run to calculate' : undefined}
                    unit={consts.lengthUnit}
                    disabled
                    onChange={() => {}}
                  />
                )}
              </ActiveItemShell>
            )}

            {openDataItems.includes('bedSlope') && (
              <ActiveItemShell onCollapse={() => closeDataItem('bedSlope')}>
                <FieldBox
                  id="bedslope-input"
                  label="Bed Slope (S₀)"
                  value={inputs.bedSlope}
                  unit={
                    inputs.bedSlope > 0
                      ? `1:${Math.round(1 / inputs.bedSlope)}`
                      : ''
                  }
                  step={0.0001}
                  min={0.00005}
                  minCommit={0.000001}
                  hint={`${(inputs.bedSlope * 100).toFixed(3)}% gradient`}
                  onChange={(val) => onChange({ bedSlope: val })}
                />
              </ActiveItemShell>
            )}

            {openDataItems.includes('sideSlope') &&
              (inputs.shape === 'trapezoidal' ||
                inputs.shape === 'triangular') && (
                <ActiveItemShell onCollapse={() => closeDataItem('sideSlope')}>
                  <FieldBox
                    id="sideslope-input"
                    label="Side Slope (z H : 1 V)"
                    value={
                      inputs.mode === 'optimal' &&
                      inputs.shape === 'triangular'
                        ? 1.0
                        : inputs.sideSlope
                    }
                    unit="H:V"
                    step={0.25}
                    min={inputs.shape === 'triangular' ? 0.25 : 0}
                    disabled={
                      inputs.mode === 'optimal' && inputs.shape === 'triangular'
                    }
                    hint={`Recommended z ≈ ${selectedLining.recommendedZ}`}
                    onChange={(val) => onChange({ sideSlope: val })}
                  />
                </ActiveItemShell>
              )}

            {openDataItems.includes('lining') && (
              <div className="sm:col-span-2">
                <ActiveItemShell
                  title="Canal Lining / Soil Surface &amp; Manning’s n"
                  onCollapse={() => closeDataItem('lining')}
                >
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-8 space-y-1">
                        <label
                          htmlFor="lining-material-select"
                          className="text-xs font-semibold text-slate-700 dark:text-slate-200 block"
                        >
                          Lining / Surface
                        </label>
                        <select
                          id="lining-material-select"
                          value={inputs.liningId}
                          onChange={(e) => {
                            const mat = LINING_MATERIALS.find(
                              (m) => m.id === e.target.value
                            );
                            if (mat) {
                              onChange({
                                liningId: mat.id,
                                manningN: mat.manningN,
                              });
                            }
                          }}
                          className="w-full px-3 py-2 text-xs bg-white dark:bg-[#070C13] text-slate-900 dark:text-slate-100 border border-sky-200 dark:border-sky-900 rounded-md focus:border-sky-600 focus:outline-none"
                        >
                          {LINING_MATERIALS.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} (n = {m.manningN.toFixed(3)})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-4">
                        <FieldBox
                          id="manning-n-input"
                          label="Manning’s n"
                          value={inputs.manningN}
                          step={0.001}
                          min={0.008}
                          minCommit={0.001}
                          hint={`Range ${selectedLining.nMin.toFixed(3)}–${selectedLining.nMax.toFixed(3)}`}
                          onChange={(val) => onChange({ manningN: val })}
                        />
                      </div>
                    </div>
                    {isConcreteGrade20 && (
                      <div className="px-2.5 py-1.5 rounded bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900 text-[11px] font-medium text-sky-900 dark:text-sky-200">
                        Concrete Grade 20 (M20) · Nominal Mix 1 : 1.5 : 3 · f_ck = 20 N/mm²
                      </div>
                    )}
                  </div>
                </ActiveItemShell>
              </div>
            )}

            {openDataItems.includes('reachLength') && (
              <ActiveItemShell onCollapse={() => closeDataItem('reachLength')}>
                <FieldBox
                  id="reach-length-input"
                  label="Reach Length (L)"
                  value={inputs.reachLength}
                  unit={consts.lengthUnit}
                  step={50}
                  min={10}
                  onChange={(val) => onChange({ reachLength: val })}
                />
              </ActiveItemShell>
            )}

            {openDataItems.includes('liningThickness') && (
              <ActiveItemShell
                onCollapse={() => closeDataItem('liningThickness')}
              >
                <FieldBox
                  id="lining-thick-input"
                  label="Lining Thick."
                  value={inputs.liningThickness}
                  unit={consts.thickUnit}
                  step={5}
                  min={0}
                  onChange={(val) => onChange({ liningThickness: val })}
                />
              </ActiveItemShell>
            )}
          </div>

          {/* + Add Canal Data Options Tray */}
          {closedDataItems.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-semibold text-sky-800 dark:text-sky-300">
                Add under Canal Data:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {closedDataItems.map((itemId) => (
                  <AddOptionButton
                    key={itemId}
                    label={dataOptionMeta[itemId].label}
                    preview={dataOptionMeta[itemId].preview}
                    onAdd={() => openDataItem(itemId)}
                  />
                ))}
              </div>
            </div>
          )}
          {/* Designed Discharge & Capacity Check Summary (only visible after Run completes) */}
          {hasRun && (
            <div className="px-3.5 py-2.5 rounded-md bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 space-y-1 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-blue-950 dark:text-blue-200">
                  Designed Discharge (Q_d — Manning)
                </span>
                <span className="font-mono text-sm font-bold tabular-nums text-blue-900 dark:text-blue-300">
                  {qDesCumec.toFixed(5)} m³/s ({qDesCusec.toFixed(4)} cusec)
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-blue-800/90 dark:text-blue-300/90">
                <span>
                  Q_d = (k_u / n)·A·R^(2/3)·√S₀ = {results.area.toFixed(3)} × {results.velocity.toFixed(3)}
                </span>
                <span
                  className={`font-semibold ${
                    capacityMeetsDemand
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {capacityMeetsDemand ? 'PASS (Q_d ≥ Qᵣ)' : 'FAIL (Q_d < Qᵣ)'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
