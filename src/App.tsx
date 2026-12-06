import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Moon, Play, Printer, Sun } from 'lucide-react';
import { CanalInputForm } from './components/CanalInputForm';
import { CrossSectionCanvas } from './components/CrossSectionCanvas';
import { DesignVerdictPanel } from './components/DesignVerdictPanel';
import { EarthworkPanel } from './components/EarthworkPanel';
import { HydraulicCurves } from './components/HydraulicCurves';
import { HydraulicResultsGrid } from './components/HydraulicResultsGrid';
import { ReachScheduleTable } from './components/ReachScheduleTable';
import { TabulationSheetPanel } from './components/TabulationSheetPanel';
import { TopBar } from './components/TopBar';
import { CANAL_PRESETS, LINING_MATERIALS } from './data/liningMaterials';
import {
  CanalInputs,
  SavedReach,
  TabulationRow,
  UnitSystem,
} from './types/canal';
import {
  calculateCanalHydraulics,
  convertInputsUnitSystem,
} from './utils/hydraulics';
import {
  exportCurrentCalculationCsv,
  ProjectBackupPayload,
} from './utils/exportReport';
import { DEFAULT_TABULATION_ROWS } from './utils/tabulation';

const DEFAULT_INPUTS: CanalInputs = {
  unitSystem: 'si',
  ...CANAL_PRESETS[0].inputs,
};

const STORAGE_KEY_REACHES = 'canalbench_saved_reaches_v2';
const STORAGE_KEY_THEME = 'canalbench_theme_v3';
const STORAGE_KEY_TABULATION = 'canalbench_tabulation_v1';

export default function App() {
  const [inputs, setInputs] = useState<CanalInputs>(DEFAULT_INPUTS);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      return saved ? saved === 'dark' : false;
    } catch {
      return false;
    }
  });

  const [savedReaches, setSavedReaches] = useState<SavedReach[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_REACHES);
      return raw ? (JSON.parse(raw) as SavedReach[]) : [];
    } catch {
      return [];
    }
  });

  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [hasRun, setHasRun] = useState<boolean>(false);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const runTimerRef = useRef<number | null>(null);

  const [tabulationTitle, setTabulationTitle] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_TABULATION);
      if (raw) {
        const parsed = JSON.parse(raw) as { title?: string };
        if (parsed.title) return parsed.title;
      }
    } catch {
      // ignore
    }
    return `TABULATION SHEET FOR ${(DEFAULT_INPUTS.reachName || 'CANAL REACH').toUpperCase()}`;
  });

  const [tabulationRows, setTabulationRows] = useState<TabulationRow[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_TABULATION);
      if (raw) {
        const parsed = JSON.parse(raw) as { rows?: TabulationRow[] };
        if (Array.isArray(parsed.rows) && parsed.rows.length > 0) {
          return parsed.rows;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_TABULATION_ROWS;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_REACHES, JSON.stringify(savedReaches));
    } catch {
      // ignore storage errors
    }
  }, [savedReaches]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_TABULATION,
        JSON.stringify({ title: tabulationTitle, rows: tabulationRows })
      );
    } catch {
      // ignore storage errors
    }
  }, [tabulationTitle, tabulationRows]);

  useEffect(() => {
    return () => {
      if (runTimerRef.current !== null) {
        window.clearTimeout(runTimerRef.current);
      }
    };
  }, []);

  const results = useMemo(() => calculateCanalHydraulics(inputs), [inputs]);

  const resetRunState = () => {
    if (runTimerRef.current !== null) {
      window.clearTimeout(runTimerRef.current);
      runTimerRef.current = null;
    }
    setIsRunning(false);
    setHasRun(false);
  };

  const handlePatchInputs = (patch: Partial<CanalInputs>) => {
    resetRunState();
    setInputs((prev) => ({ ...prev, ...patch }));
  };

  const handleUnitChange = (nextSystem: UnitSystem) => {
    resetRunState();
    setInputs((prev) => convertInputsUnitSystem(prev, nextSystem));
  };

  const handleLoadPreset = (presetId: string) => {
    const preset = CANAL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    resetRunState();
    const base: CanalInputs = {
      unitSystem: 'si',
      ...preset.inputs,
    };
    setInputs(
      inputs.unitSystem === 'us' ? convertInputsUnitSystem(base, 'us') : base
    );
  };

  const handleApplyOptimum = () => {
    const opt = results.optimumSection;
    setInputs((prev) => ({
      ...prev,
      mode: 'discharge',
      bedWidth: opt.bedWidth,
      flowDepth: opt.fsd,
      freeboard: opt.freeboard,
      sideSlope: opt.sideSlope,
      autoFreeboard: false,
    }));
    setSaveNotice(
      'Applied optimum non-overdesigned dimensions (Bedwidth, FSD & Freeboard) to match Irrigable Area.'
    );
    window.setTimeout(() => setSaveNotice(null), 3200);
  };

  const handleRun = () => {
    if (isRunning) return;
    if (runTimerRef.current !== null) {
      window.clearTimeout(runTimerRef.current);
    }
    setHasRun(false);
    setIsRunning(true);
    window.setTimeout(() => {
      document
        .getElementById('verdict-stage')
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
    runTimerRef.current = window.setTimeout(() => {
      runTimerRef.current = null;
      setIsRunning(false);
      setHasRun(true);
      window.setTimeout(() => {
        document
          .getElementById('verdict')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }, 2400);
  };

  const handleNavToVerdict = () => {
    if (hasRun) {
      document
        .getElementById('verdict')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (isRunning) {
      document
        .getElementById('verdict-stage')
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    handleRun();
  };

  const handleSaveReach = () => {
    const entry: SavedReach = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      inputs: { ...inputs },
      results,
    };
    setSavedReaches((prev) => [entry, ...prev]);
    setSaveNotice(`Saved "${inputs.reachName || 'Untitled Reach'}" to schedule`);
    window.setTimeout(() => setSaveNotice(null), 2800);
  };

  const handleLoadSavedReach = (reach: SavedReach) => {
    resetRunState();
    setInputs({ ...reach.inputs });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSavedReach = (id: string) => {
    setSavedReaches((prev) => prev.filter((r) => r.id !== id));
  };

  const handleImportProject = (payload: ProjectBackupPayload) => {
    resetRunState();
    setInputs(payload.currentInputs);
    setSavedReaches(payload.savedReaches);
    if (payload.tabulationTitle) {
      setTabulationTitle(payload.tabulationTitle);
    }
    if (Array.isArray(payload.tabulationRows) && payload.tabulationRows.length > 0) {
      setTabulationRows(payload.tabulationRows);
    }
    setSaveNotice(
      `Imported project backup (${payload.savedReaches.length} saved reach${
        payload.savedReaches.length === 1 ? '' : 'es'
      })`
    );
    window.setTimeout(() => setSaveNotice(null), 3200);
  };

  const handleReset = () => {
    resetRunState();
    setInputs(
      inputs.unitSystem === 'us'
        ? convertInputsUnitSystem(DEFAULT_INPUTS, 'us')
        : DEFAULT_INPUTS
    );
  };

  const selectedLining =
    LINING_MATERIALS.find((m) => m.id === inputs.liningId) ?? LINING_MATERIALS[0];

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-[#F1F7FE] bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.16),_transparent_55%)] dark:bg-[#070B12] dark:bg-none text-slate-900 dark:text-slate-100"
    >
      <TopBar
        onSaveReach={handleSaveReach}
        onRunDesign={handleNavToVerdict}
        reachCount={savedReaches.length}
      />

      <main className="flex-1 w-full max-w-[1360px] mx-auto p-4 sm:p-6 space-y-6">
        {/* Workspace Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-sky-200/80 dark:border-sky-950">
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {inputs.reachName || 'Irrigation Canal Design'}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="capitalize font-semibold text-sky-700 dark:text-sky-300">
                {inputs.canalClass === 'main'
                  ? 'Main Canal'
                  : inputs.canalClass === 'distributary'
                    ? 'Distributary Canal'
                    : 'Field Canal'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{inputs.shape} Section</span>
              <span aria-hidden="true">·</span>
              <span>{selectedLining.name}</span>
              <span aria-hidden="true">·</span>
              <span>
                {inputs.useIrrigableArea
                  ? `Irrigable Area: ${inputs.irrigableArea.toLocaleString()} ${
                      inputs.irrigableAreaUnit === 'acres' ? 'Ac' : 'ha'
                    } (${inputs.dutyAcresPerCusec} Ac/cusec)`
                  : 'Manual Discharge'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Preset Selector */}
            <select
              aria-label="Load canal design preset"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  handleLoadPreset(e.target.value);
                  e.target.value = '';
                }
              }}
              className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-[#0C131D] text-slate-700 dark:text-slate-200 border border-sky-200/90 dark:border-sky-900 rounded-lg shadow-2xs focus:border-sky-600 focus:outline-none cursor-pointer"
            >
              <option value="" disabled>
                Load Design Preset...
              </option>
              {CANAL_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>

            {/* Unit System Segmented Control */}
            <div
              role="group"
              aria-label="Unit system"
              className="inline-flex items-center p-0.5 bg-white dark:bg-[#0C131D] border border-sky-200/90 dark:border-sky-900 rounded-lg shadow-2xs"
            >
              <button
                type="button"
                onClick={() => handleUnitChange('si')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  inputs.unitSystem === 'si'
                    ? 'bg-sky-600 dark:bg-sky-500 text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-sky-800 dark:hover:text-slate-200'
                }`}
              >
                SI Metric
              </button>
              <button
                type="button"
                onClick={() => handleUnitChange('us')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  inputs.unitSystem === 'us'
                    ? 'bg-sky-600 dark:bg-sky-500 text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-sky-800 dark:hover:text-slate-200'
                }`}
              >
                US / Acres
              </button>
            </div>

            {/* Print Report */}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white dark:bg-[#0C131D] text-slate-700 dark:text-slate-200 border border-sky-200/90 dark:border-sky-900 rounded-lg shadow-2xs hover:bg-sky-50 dark:hover:bg-[#111C2B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              Print
            </button>

            {/* Light / Dark Drafting Mode Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              aria-label={darkMode ? 'Switch to light blue mode' : 'Switch to dark mode'}
              className="p-1.5 bg-white dark:bg-[#0C131D] text-sky-700 dark:text-sky-300 border border-sky-200/90 dark:border-sky-900 rounded-lg shadow-2xs hover:bg-sky-50 dark:hover:bg-[#111C2B] transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {saveNotice && (
          <div
            role="status"
            className="no-print px-4 py-2 text-xs font-medium text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-md"
          >
            {saveNotice}
          </div>
        )}

        {/* Prominent Top Data Entry Card */}
        <CanalInputForm
          inputs={inputs}
          results={results}
          hasRun={hasRun}
          isRunning={isRunning}
          onChange={handlePatchInputs}
          onReset={handleReset}
          onRun={handleRun}
          onSaveReach={handleSaveReach}
          onExportCurrentCsv={() => exportCurrentCalculationCsv(inputs, results)}
        />

        <div id="verdict-stage">
          {isRunning ? (
            <div
              role="status"
              aria-live="polite"
              className="no-print px-5 py-5 rounded-xl bg-white dark:bg-[#0C131D] border border-sky-200/90 dark:border-sky-900 shadow-[0_4px_20px_-4px_rgba(2,132,199,0.12)] space-y-3"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      Running Hydraulic Design Analysis...
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Computing Manning’s velocity, Ponrajah section verdict, rating curves, and Concrete Grade 20 quantities.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-semibold text-sky-700 dark:text-sky-300 shrink-0">
                  Processing
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-sky-100 dark:bg-sky-950 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-sky-400 animate-run-progress" />
              </div>
            </div>
          ) : !hasRun ? (
            <div className="no-print flex flex-wrap items-center justify-between gap-4 px-5 py-4 rounded-xl bg-white dark:bg-[#0C131D] border border-sky-200/80 dark:border-sky-950 shadow-[0_2px_10px_-3px_rgba(14,116,144,0.08)]">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Hydraulic Design Verdict &amp; Calculation Sheets
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Enter your Canal and Canal Data parameters above, then click Run to calculate and display the output.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRun}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 dark:from-sky-500 dark:to-blue-500 rounded-lg shadow-xs transition-all cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Run
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Instant Design Verdict (Satisfied / Over-Designed / Not Satisfied) + Full Manning & Ponrajah Calculations */}
              <DesignVerdictPanel
                inputs={inputs}
                results={results}
                onApplyOptimum={handleApplyOptimum}
              />

              {/* Primary Cross-Section Blueprint */}
              <CrossSectionCanvas inputs={inputs} results={results} />

              {/* Hydraulic KPIs, Stability Verification, and Detailed Section Properties */}
              <HydraulicResultsGrid inputs={inputs} results={results} />

              {/* Specific Energy & Rating Curves */}
              <HydraulicCurves inputs={inputs} results={results} />

              {/* Reach Earthwork & Material Quantities */}
              <EarthworkPanel inputs={inputs} results={results} />
            </div>
          )}
        </div>

        {/* Canal & Bund Tabulation Sheet (Stripping, Cutting, Filling, Turfing + Bund Leveling) */}
        <TabulationSheetPanel
          inputs={inputs}
          results={results}
          title={tabulationTitle}
          rows={tabulationRows}
          onTitleChange={setTabulationTitle}
          onRowsChange={setTabulationRows}
        />

        {/* Saved Canal Reach Schedule */}
        <ReachScheduleTable
          currentInputs={inputs}
          reaches={savedReaches}
          tabulationTitle={tabulationTitle}
          tabulationRows={tabulationRows}
          onLoadReach={handleLoadSavedReach}
          onDeleteReach={handleDeleteSavedReach}
          onSaveCurrent={handleSaveReach}
          onImportProject={handleImportProject}
        />

        <footer className="pt-4 border-t border-sky-200 dark:border-sky-950 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>
            CanalBench Hydraulic Design System · Manning’s Equation &amp; A.J.P. Ponrajah Open-Channel Analysis
          </span>
          <span>
            Reference: A.J.P. Ponrajah — Design of Irrigation Headworks for Small Catchments (Irrigation Dept., Sri Lanka)
          </span>
        </footer>
      </main>
    </div>
  );
}
