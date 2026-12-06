import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  Download,
  FileSpreadsheet,
  Loader2,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { CanalInputs, HydraulicResults, TabulationRow } from '../types/canal';
import { getConstants } from '../utils/hydraulics';
import {
  computeLevelingToTabulation,
  computeTabulation,
  D3_CHANNEL_SAMPLE_ROWS,
  DEFAULT_TABULATION_ROWS,
  exportTabulationCsv,
} from '../utils/tabulation';

interface TabulationSheetPanelProps {
  inputs: CanalInputs;
  results: HydraulicResults;
  title: string;
  rows: TabulationRow[];
  onTitleChange: (nextTitle: string) => void;
  onRowsChange: (nextRows: TabulationRow[]) => void;
}

export const TabulationSheetPanel: React.FC<TabulationSheetPanelProps> = ({
  inputs,
  results,
  title,
  rows,
  onTitleChange,
  onRowsChange,
}) => {
  const consts = getConstants(inputs.unitSystem);
  const [tabHasRun, setTabHasRun] = useState<boolean>(false);
  const [tabIsRunning, setTabIsRunning] = useState<boolean>(false);
  const tabTimerRef = useRef<number | null>(null);
  const [showLevelingHelper, setShowLevelingHelper] = useState<boolean>(false);
  const [benchmarkRl, setBenchmarkRl] = useState<number>(100.0);
  const [startCbl, setStartCbl] = useState<number>(99.2);
  const [bundTopWidth, setBundTopWidth] = useState<number>(inputs.bankTopWidth);
  const [bundSideSlope, setBundSideSlope] = useState<number>(
    inputs.shape === 'rectangular' || inputs.shape === 'circular'
      ? 1.5
      : Math.max(0.5, inputs.sideSlope)
  );
  const [levelingMethod, setLevelingMethod] = useState<
    'hi' | 'riseFall' | 'directRf'
  >('hi');

  useEffect(() => {
    setBundTopWidth(inputs.bankTopWidth);
  }, [inputs.bankTopWidth]);

  useEffect(() => {
    setBundSideSlope(
      inputs.shape === 'rectangular' || inputs.shape === 'circular'
        ? 1.5
        : Math.max(0.5, inputs.sideSlope)
    );
  }, [inputs.shape, inputs.sideSlope]);

  useEffect(() => {
    return () => {
      if (tabTimerRef.current !== null) {
        window.clearTimeout(tabTimerRef.current);
      }
    };
  }, []);

  const resetTabRunState = () => {
    if (tabTimerRef.current !== null) {
      window.clearTimeout(tabTimerRef.current);
      tabTimerRef.current = null;
    }
    setTabIsRunning(false);
    setTabHasRun(false);
  };

  const handleRunTabulation = () => {
    if (tabIsRunning) return;
    if (tabTimerRef.current !== null) {
      window.clearTimeout(tabTimerRef.current);
    }
    setTabHasRun(false);
    setTabIsRunning(true);
    tabTimerRef.current = window.setTimeout(() => {
      tabTimerRef.current = null;
      setTabIsRunning(false);
      setTabHasRun(true);
    }, 2400);
  };

  const { computedRows, totals } = useMemo(() => computeTabulation(rows), [rows]);

  const levelingDerived = useMemo(
    () =>
      computeLevelingToTabulation(rows, benchmarkRl, startCbl, inputs, results, {
        bundTopWidth,
        bundSideSlope,
        useDirectRiseFall: levelingMethod === 'directRf',
      }),
    [
      rows,
      benchmarkRl,
      startCbl,
      inputs,
      results,
      bundTopWidth,
      bundSideSlope,
      levelingMethod,
    ]
  );

  const handleUpdateRow = (
    id: string,
    field: keyof TabulationRow,
    val: number | null
  ) => {
    resetTabRunState();
    onRowsChange(
      rows.map((r) => (r.id === id ? { ...r, [field]: val } : r))
    );
  };

  const handleAddStation = () => {
    resetTabRunState();
    const last = rows[rows.length - 1];
    const prev = rows[rows.length - 2];
    const step =
      last && prev && last.station > prev.station
        ? last.station - prev.station
        : 50;
    const nextStation = last ? Number((last.station + step).toFixed(2)) : 0;
    onRowsChange([
      ...rows,
      {
        id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        station: nextStation,
        strippingLength: 0,
        cuttingArea: 0,
        fillingArea: 0,
        turfingLength: 0,
        bs: null,
        is: null,
        fs: null,
        riseFall: null,
        gl: last?.gl ?? benchmarkRl,
      },
    ]);
  };

  const handleDeleteRow = (id: string) => {
    if (rows.length <= 1) return;
    resetTabRunState();
    onRowsChange(rows.filter((r) => r.id !== id));
  };

  const handleApplyLevelingToSheet = () => {
    resetTabRunState();
    const updated = rows.map((row, idx) => {
      const d = levelingDerived[idx];
      if (!d) return row;
      return {
        ...row,
        gl: d.gl,
        strippingLength: d.strippingLength,
        cuttingArea: d.cuttingArea,
        fillingArea: d.fillingArea,
        turfingLength: d.turfingLength,
      };
    });
    onRowsChange(updated);
  };

  const parseNullableFloat = (raw: string): number | null => {
    if (raw.trim() === '') return null;
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : null;
  };

  return (
    <section
      id="tabulation"
      className="bg-white dark:bg-[#0C131D] border border-sky-200/80 dark:border-sky-950 rounded-xl shadow-[0_2px_12px_-3px_rgba(2,132,199,0.08)] overflow-hidden"
    >
      {/* Header Bar */}
      <div className="no-print px-5 py-3.5 border-b border-sky-100 dark:border-sky-950 bg-[#F4F9FF] dark:bg-[#0E1B2B] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            Canal &amp; Bund Tabulation Sheet (Stripping · Cutting · Filling · Turfing)
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Enter Station data or derive Cut/Fill areas from Bund Leveling (BS / IS / FS), then click <span className="font-semibold text-sky-800 dark:text-sky-300">Run</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLevelingHelper((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              showLevelingHelper
                ? 'bg-sky-700 dark:bg-sky-600 text-white border-sky-700 dark:border-sky-600'
                : 'bg-white dark:bg-[#070C13] text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-800 hover:bg-sky-50 dark:hover:bg-sky-950/50'
            }`}
          >
            {showLevelingHelper ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            Bund Leveling Sheet
          </button>

          <button
            type="button"
            onClick={() => {
              resetTabRunState();
              onTitleChange('TABULATION SHEET FOR D3 CHANNEL OF NEELAPANIKAN KULAM UNDER IRDCRP-2026');
              onRowsChange(D3_CHANNEL_SAMPLE_ROWS);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#070C13] border border-sky-200 dark:border-sky-900 rounded-lg hover:bg-sky-50 dark:hover:bg-[#111C2B] transition-colors cursor-pointer whitespace-nowrap"
          >
            Load D3 Sample
          </button>

          <button
            type="button"
            onClick={() => {
              resetTabRunState();
              onTitleChange(
                `TABULATION SHEET FOR ${(inputs.reachName || 'CANAL REACH').toUpperCase()}`
              );
              onRowsChange(DEFAULT_TABULATION_ROWS);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#070C13] border border-sky-200 dark:border-sky-900 rounded-lg hover:bg-sky-50 dark:hover:bg-[#111C2B] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={handleAddStation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-800 dark:text-sky-200 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Station
          </button>

          <button
            type="button"
            onClick={() =>
              exportTabulationCsv(
                title,
                computedRows,
                totals,
                consts.lengthUnit,
                consts.areaUnit,
                consts.volUnit
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#070C13] border border-sky-200 dark:border-sky-900 rounded-lg hover:bg-sky-50 dark:hover:bg-[#111C2B] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Tabulation CSV
          </button>

          <button
            type="button"
            onClick={handleRunTabulation}
            disabled={tabIsRunning}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg shadow-2xs transition-all whitespace-nowrap ${
              tabIsRunning
                ? 'bg-sky-700/85 text-white cursor-wait'
                : 'bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 dark:from-sky-500 dark:to-blue-500 text-white cursor-pointer'
            }`}
          >
            {tabIsRunning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            {tabIsRunning ? 'Running...' : 'Run'}
          </button>
        </div>
      </div>

      {/* Optional Bund Leveling Sheet (BS / IS / FS -> GL -> CBL / FSL / TBL -> Cut & Fill) */}
      {showLevelingHelper && (
        <div className="no-print p-4 border-b border-sky-200 dark:border-sky-950 bg-[#F0F9FF] dark:bg-[#08121E] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-bold text-sky-950 dark:text-sky-200">
                Bund Leveling Sheet (Field Survey → Cut &amp; Fill Areas)
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Uses your active canal section (b = {results.solvedBedWidth.toFixed(2)} {consts.lengthUnit}, FSD = {results.solvedDepth.toFixed(2)} {consts.lengthUnit}, FB = {results.effectiveFreeboard.toFixed(2)} {consts.lengthUnit}, S₀ = {(inputs.bedSlope * 100).toFixed(3)}%).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded border border-sky-200 dark:border-sky-900 overflow-hidden text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    resetTabRunState();
                    setLevelingMethod('hi');
                  }}
                  className={`px-2.5 py-1 cursor-pointer ${
                    levelingMethod === 'hi'
                      ? 'bg-sky-600 text-white font-semibold'
                      : 'bg-white dark:bg-[#070C13] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  HI (BS/IS/FS)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetTabRunState();
                    setLevelingMethod('riseFall');
                  }}
                  className={`px-2.5 py-1 cursor-pointer ${
                    levelingMethod === 'riseFall'
                      ? 'bg-sky-600 text-white font-semibold'
                      : 'bg-white dark:bg-[#070C13] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Rise &amp; Fall (BS/IS/FS)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetTabRunState();
                    setLevelingMethod('directRf');
                  }}
                  className={`px-2.5 py-1 cursor-pointer ${
                    levelingMethod === 'directRf'
                      ? 'bg-sky-600 text-white font-semibold'
                      : 'bg-white dark:bg-[#070C13] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Direct Rise (+) / Fall (−)
                </button>
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                BM RL:
                <input
                  type="number"
                  step={0.01}
                  value={benchmarkRl}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) {
                      resetTabRunState();
                      setBenchmarkRl(v);
                    }
                  }}
                  className="w-20 px-2 py-1 text-xs font-mono tabular-nums bg-white dark:bg-[#070C13] border border-sky-200 dark:border-sky-900 rounded"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                Start CBL:
                <input
                  type="number"
                  step={0.01}
                  value={startCbl}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) {
                      resetTabRunState();
                      setStartCbl(v);
                    }
                  }}
                  className="w-20 px-2 py-1 text-xs font-mono tabular-nums bg-white dark:bg-[#070C13] border border-sky-200 dark:border-sky-900 rounded"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                Berm ({consts.lengthUnit}):
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  value={bundTopWidth}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) {
                      resetTabRunState();
                      setBundTopWidth(Math.max(0, v));
                    }
                  }}
                  className="w-16 px-2 py-1 text-xs font-mono tabular-nums bg-white dark:bg-[#070C13] border border-sky-200 dark:border-sky-900 rounded"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                Bund z:
                <input
                  type="number"
                  step={0.25}
                  min={0}
                  value={bundSideSlope}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) {
                      resetTabRunState();
                      setBundSideSlope(Math.max(0, v));
                    }
                  }}
                  className="w-16 px-2 py-1 text-xs font-mono tabular-nums bg-white dark:bg-[#070C13] border border-sky-200 dark:border-sky-900 rounded"
                />
              </label>

              <button
                type="button"
                onClick={handleApplyLevelingToSheet}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded transition-colors cursor-pointer"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                Apply to Tabulation Sheet
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-sky-200 dark:border-sky-900 rounded-md bg-white dark:bg-[#070C13]">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-sky-50 dark:bg-[#0D1928] border-b border-sky-200 dark:border-sky-900 text-sky-950 dark:text-sky-200">
                  <th className="py-2 px-2.5 text-left font-semibold">Station ({consts.lengthUnit})</th>
                  {levelingMethod === 'directRf' ? (
                    <th className="py-2 px-2.5 text-right font-semibold">Rise (+) / Fall (−)</th>
                  ) : (
                    <>
                      <th className="py-2 px-2.5 text-right font-semibold">BS</th>
                      <th className="py-2 px-2.5 text-right font-semibold">IS</th>
                      <th className="py-2 px-2.5 text-right font-semibold">FS</th>
                      <th className="py-2 px-2.5 text-right font-semibold">
                        {levelingMethod === 'hi' ? 'HI' : 'Rise / Fall'}
                      </th>
                    </>
                  )}
                  <th className="py-2 px-2.5 text-right font-semibold">Ground GL</th>
                  <th className="py-2 px-2.5 text-right font-semibold">CBL</th>
                  <th className="py-2 px-2.5 text-right font-semibold">FSL</th>
                  <th className="py-2 px-2.5 text-right font-semibold">TBL</th>
                  <th className="py-2 px-2.5 text-right font-semibold">Cut / Fill Depth</th>
                  <th className="py-2 px-2.5 text-right font-semibold">Cut Area ({consts.areaUnit})</th>
                  <th className="py-2 px-2.5 text-right font-semibold">Fill Area ({consts.areaUnit})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100 dark:divide-sky-950">
                {rows.map((row, idx) => {
                  const d = levelingDerived[idx];
                  return (
                    <tr key={`lvl-${row.id}`} className="hover:bg-sky-50/50 dark:hover:bg-sky-950/20">
                      <td className="py-1.5 px-2.5 font-mono tabular-nums font-medium">
                        {row.station}
                      </td>
                      {levelingMethod === 'directRf' ? (
                        <td className="py-1 px-1.5 text-right">
                          {idx === 0 ? (
                            <span className="text-[11px] font-mono text-slate-400">BM</span>
                          ) : (
                            <input
                              type="number"
                              step={0.005}
                              placeholder="+0.00 / -0.00"
                              value={row.riseFall ?? ''}
                              onChange={(e) =>
                                handleUpdateRow(row.id, 'riseFall', parseNullableFloat(e.target.value))
                              }
                              className="w-24 px-1.5 py-1 text-right font-mono tabular-nums bg-sky-50/60 dark:bg-[#0C1520] border border-sky-200 dark:border-sky-900 rounded"
                            />
                          )}
                        </td>
                      ) : (
                        <>
                          <td className="py-1 px-1.5 text-right">
                            <input
                              type="number"
                              step={0.005}
                              placeholder="—"
                              value={row.bs ?? ''}
                              onChange={(e) =>
                                handleUpdateRow(row.id, 'bs', parseNullableFloat(e.target.value))
                              }
                              className="w-16 px-1.5 py-1 text-right font-mono tabular-nums bg-sky-50/60 dark:bg-[#0C1520] border border-sky-200 dark:border-sky-900 rounded"
                            />
                          </td>
                          <td className="py-1 px-1.5 text-right">
                            <input
                              type="number"
                              step={0.005}
                              placeholder="—"
                              value={row.is ?? ''}
                              onChange={(e) =>
                                handleUpdateRow(row.id, 'is', parseNullableFloat(e.target.value))
                              }
                              className="w-16 px-1.5 py-1 text-right font-mono tabular-nums bg-sky-50/60 dark:bg-[#0C1520] border border-sky-200 dark:border-sky-900 rounded"
                            />
                          </td>
                          <td className="py-1 px-1.5 text-right">
                            <input
                              type="number"
                              step={0.005}
                              placeholder="—"
                              value={row.fs ?? ''}
                              onChange={(e) =>
                                handleUpdateRow(row.id, 'fs', parseNullableFloat(e.target.value))
                              }
                              className="w-16 px-1.5 py-1 text-right font-mono tabular-nums bg-sky-50/60 dark:bg-[#0C1520] border border-sky-200 dark:border-sky-900 rounded"
                            />
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                            {!tabHasRun
                              ? '—'
                              : levelingMethod === 'hi'
                                ? d?.hi !== null && d?.hi !== undefined
                                  ? d.hi.toFixed(3)
                                  : '—'
                                : d?.riseFall !== null && d?.riseFall !== undefined
                                  ? `${d.riseFall >= 0 ? '+' : ''}${d.riseFall.toFixed(3)}`
                                  : '—'}
                          </td>
                        </>
                      )}
                      <td className="py-1.5 px-2.5 text-right font-mono tabular-nums font-semibold text-sky-900 dark:text-sky-300">
                        {d ? d.gl.toFixed(3) : '—'}
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {d ? d.cbl.toFixed(3) : '—'}
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-mono tabular-nums text-blue-700 dark:text-blue-300">
                        {d ? d.fsl.toFixed(3) : '—'}
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                        {d ? d.tbl.toFixed(3) : '—'}
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {d ? `${d.cutDepth.toFixed(2)} / ${d.fillHeight.toFixed(2)}` : '—'}
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-mono tabular-nums font-semibold text-blue-800 dark:text-blue-300">
                        {d ? d.cuttingArea.toFixed(2) : '—'}
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-mono tabular-nums font-semibold text-cyan-800 dark:text-cyan-300">
                        {d ? d.fillingArea.toFixed(2) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sheet Title Row (Matches Sri Lankan Irrigation Dept. Tabulation Sheet Header) */}
      <div className="px-4 py-2.5 border-b border-sky-200 dark:border-sky-950 bg-white dark:bg-[#0A111A] flex items-center justify-center">
        <input
          type="text"
          aria-label="Tabulation sheet title"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          className="w-full text-center font-display text-sm sm:text-base font-bold uppercase tracking-wide text-sky-950 dark:text-white bg-transparent border border-transparent hover:border-sky-200 focus:border-sky-500 rounded px-2 py-1 focus:outline-none"
        />
      </div>

      {/* Main Grouped Tabulation Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            {/* Group Header Row */}
            <tr className="bg-[#EAF3FF] dark:bg-[#0F1B29] border-b border-sky-200 dark:border-sky-900 text-sky-950 dark:text-sky-100">
              <th
                rowSpan={2}
                className="py-2.5 px-2.5 text-center font-bold border-r border-sky-200 dark:border-sky-900 whitespace-nowrap"
              >
                Station
                <div className="text-[11px] font-medium text-sky-800/80 dark:text-sky-300">({consts.lengthUnit})</div>
              </th>
              <th
                rowSpan={2}
                className="py-2.5 px-2.5 text-center font-bold border-r border-sky-200 dark:border-sky-900 whitespace-nowrap"
              >
                Distance
                <div className="text-[11px] font-medium text-sky-800/80 dark:text-sky-300">({consts.lengthUnit})</div>
              </th>
              <th
                colSpan={3}
                className="py-2 px-2 text-center font-bold border-r border-sky-200 dark:border-sky-800 bg-[#E0EFFE] dark:bg-sky-950/50"
              >
                STRIPPING
              </th>
              <th
                colSpan={3}
                className="py-2 px-2 text-center font-bold border-r border-sky-200 dark:border-sky-800 bg-[#EAF3FF] dark:bg-blue-950/40"
              >
                Cutting
              </th>
              <th
                colSpan={3}
                className="py-2 px-2 text-center font-bold border-r border-sky-200 dark:border-sky-800 bg-[#E0EFFE] dark:bg-cyan-950/40"
              >
                Filling
              </th>
              <th
                colSpan={3}
                className="py-2 px-2 text-center font-bold bg-[#EAF3FF] dark:bg-indigo-950/40"
              >
                Turfing
              </th>
              <th
                rowSpan={2}
                className="no-print py-2 px-2 text-center font-medium w-9"
                aria-label="Remove row"
              />
            </tr>

            {/* Sub-header Row */}
            <tr className="bg-[#F6FAFF] dark:bg-[#0B1420] border-b border-sky-200 dark:border-sky-900 text-[11px] font-semibold text-slate-700 dark:text-sky-200">
              <th className="py-1.5 px-2 text-center border-r border-sky-200 dark:border-sky-900">
                Length ({consts.lengthUnit})
              </th>
              <th className="py-1.5 px-2 text-center border-r border-sky-200 dark:border-sky-900">
                M/Length ({consts.lengthUnit})
              </th>
              <th className="py-1.5 px-2 text-center border-r border-sky-300 dark:border-sky-800">
                Area ({consts.areaUnit})
              </th>

              <th className="py-1.5 px-2 text-center border-r border-sky-200 dark:border-sky-900">
                Area ({consts.areaUnit})
              </th>
              <th className="py-1.5 px-2 text-center border-r border-sky-200 dark:border-sky-900">
                M/Area ({consts.areaUnit})
              </th>
              <th className="py-1.5 px-2 text-center border-r border-sky-300 dark:border-sky-800">
                Volume ({consts.volUnit})
              </th>

              <th className="py-1.5 px-2 text-center border-r border-sky-200 dark:border-sky-900">
                Area ({consts.areaUnit})
              </th>
              <th className="py-1.5 px-2 text-center border-r border-sky-200 dark:border-sky-900">
                M/Area ({consts.areaUnit})
              </th>
              <th className="py-1.5 px-2 text-center border-r border-sky-300 dark:border-sky-800">
                Volume ({consts.volUnit})
              </th>

              <th className="py-1.5 px-2 text-center border-r border-sky-200 dark:border-sky-900">
                Length ({consts.lengthUnit})
              </th>
              <th className="py-1.5 px-2 text-center border-r border-sky-200 dark:border-sky-900">
                M/Length ({consts.lengthUnit})
              </th>
              <th className="py-1.5 px-2 text-center">
                Area ({consts.areaUnit})
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-sky-200/80 dark:divide-sky-950 font-mono tabular-nums">
            {computedRows.map((row) => (
              <tr
                key={row.id}
                className="hover:bg-sky-50/60 dark:hover:bg-[#122030]/60 transition-colors"
              >
                {/* Station Input */}
                <td className="p-1 border-r border-sky-200 dark:border-sky-900 text-center">
                  <input
                    type="number"
                    step={5}
                    value={row.station}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v)) handleUpdateRow(row.id, 'station', v);
                    }}
                    className="w-16 px-1.5 py-1 text-center bg-sky-50/70 dark:bg-[#08101A] text-slate-900 dark:text-slate-100 border border-sky-200/80 dark:border-sky-900 rounded focus:border-sky-600 focus:outline-none"
                  />
                </td>

                {/* Distance (Calculated) */}
                <td className="py-1.5 px-2 border-r border-sky-200 dark:border-sky-900 text-center text-slate-700 dark:text-slate-300">
                  {tabHasRun && row.distance !== null ? row.distance : ''}
                </td>

                {/* STRIPPING: Length (Input), M/Length (Calc), Area (Calc) */}
                <td className="p-1 border-r border-sky-200 dark:border-sky-900 text-center">
                  <input
                    type="number"
                    step={0.01}
                    min={0}
                    value={row.strippingLength}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v))
                        handleUpdateRow(row.id, 'strippingLength', Math.max(0, v));
                    }}
                    className="w-16 px-1.5 py-1 text-right bg-white dark:bg-[#070C13] text-slate-900 dark:text-slate-100 border border-sky-200/80 dark:border-sky-900 rounded focus:border-sky-600 focus:outline-none"
                  />
                </td>
                <td className="py-1.5 px-2 border-r border-sky-200 dark:border-sky-900 text-right text-slate-600 dark:text-slate-300">
                  {tabHasRun && row.strippingMeanLength !== null
                    ? row.strippingMeanLength.toFixed(2)
                    : ''}
                </td>
                <td className="py-1.5 px-2 border-r border-sky-300 dark:border-sky-800 text-right font-semibold text-sky-900 dark:text-sky-300">
                  {tabHasRun && row.strippingArea !== null
                    ? row.strippingArea.toFixed(2)
                    : ''}
                </td>

                {/* CUTTING: Area (Input), M/Area (Calc), Volume (Calc) */}
                <td className="p-1 border-r border-sky-200 dark:border-sky-900 text-center">
                  <input
                    type="number"
                    step={0.01}
                    min={0}
                    value={row.cuttingArea}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v))
                        handleUpdateRow(row.id, 'cuttingArea', Math.max(0, v));
                    }}
                    className="w-16 px-1.5 py-1 text-right bg-white dark:bg-[#070C13] text-slate-900 dark:text-slate-100 border border-sky-200/80 dark:border-sky-900 rounded focus:border-sky-600 focus:outline-none"
                  />
                </td>
                <td className="py-1.5 px-2 border-r border-sky-200 dark:border-sky-900 text-right text-slate-600 dark:text-slate-300">
                  {tabHasRun && row.cuttingMeanArea !== null
                    ? row.cuttingMeanArea.toFixed(2)
                    : ''}
                </td>
                <td className="py-1.5 px-2 border-r border-sky-300 dark:border-sky-800 text-right font-semibold text-blue-900 dark:text-blue-300">
                  {tabHasRun && row.cuttingVolume !== null
                    ? row.cuttingVolume.toFixed(2)
                    : ''}
                </td>

                {/* FILLING: Area (Input), M/Area (Calc), Volume (Calc) */}
                <td className="p-1 border-r border-sky-200 dark:border-sky-900 text-center">
                  <input
                    type="number"
                    step={0.01}
                    min={0}
                    value={row.fillingArea}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v))
                        handleUpdateRow(row.id, 'fillingArea', Math.max(0, v));
                    }}
                    className="w-16 px-1.5 py-1 text-right bg-white dark:bg-[#070C13] text-slate-900 dark:text-slate-100 border border-sky-200/80 dark:border-sky-900 rounded focus:border-sky-600 focus:outline-none"
                  />
                </td>
                <td className="py-1.5 px-2 border-r border-sky-200 dark:border-sky-900 text-right text-slate-600 dark:text-slate-300">
                  {tabHasRun && row.fillingMeanArea !== null
                    ? row.fillingMeanArea.toFixed(2)
                    : ''}
                </td>
                <td className="py-1.5 px-2 border-r border-sky-300 dark:border-sky-800 text-right font-semibold text-cyan-900 dark:text-cyan-300">
                  {tabHasRun && row.fillingVolume !== null
                    ? row.fillingVolume.toFixed(2)
                    : ''}
                </td>

                {/* TURFING: Length (Input), M/Length (Calc), Area (Calc) */}
                <td className="p-1 border-r border-sky-200 dark:border-sky-900 text-center">
                  <input
                    type="number"
                    step={0.01}
                    min={0}
                    value={row.turfingLength}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v))
                        handleUpdateRow(row.id, 'turfingLength', Math.max(0, v));
                    }}
                    className="w-16 px-1.5 py-1 text-right bg-white dark:bg-[#070C13] text-slate-900 dark:text-slate-100 border border-sky-200/80 dark:border-sky-900 rounded focus:border-sky-600 focus:outline-none"
                  />
                </td>
                <td className="py-1.5 px-2 border-r border-sky-200 dark:border-sky-900 text-right text-slate-600 dark:text-slate-300">
                  {tabHasRun && row.turfingMeanLength !== null
                    ? row.turfingMeanLength.toFixed(2)
                    : ''}
                </td>
                <td className="py-1.5 px-2 text-right font-semibold text-indigo-900 dark:text-indigo-300">
                  {tabHasRun && row.turfingArea !== null
                    ? row.turfingArea.toFixed(2)
                    : ''}
                </td>

                <td className="no-print py-1 px-1.5 text-center">
                  <button
                    type="button"
                    onClick={() => handleDeleteRow(row.id)}
                    disabled={rows.length <= 1}
                    title="Delete station row"
                    className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>

          {/* Totals Footer Row (Visible after Run completes) */}
          {tabHasRun && (
            <tfoot>
              <tr className="bg-[#E0F2FE] dark:bg-[#0D1A29] border-t-2 border-sky-300 dark:border-sky-800 font-mono tabular-nums font-bold text-sky-950 dark:text-white">
                <td className="py-2 px-2.5 border-r border-sky-200 dark:border-sky-900 text-center">
                  TOTAL
                </td>
                <td className="py-2 px-2 border-r border-sky-200 dark:border-sky-900 text-center">
                  {totals.totalDistance}
                </td>
                <td className="py-2 px-2 border-r border-sky-200 dark:border-sky-900" />
                <td className="py-2 px-2 border-r border-sky-200 dark:border-sky-900" />
                <td className="py-2 px-2 border-r border-sky-300 dark:border-sky-800 text-right text-sky-900 dark:text-sky-300">
                  {totals.totalStrippingArea.toFixed(2)}
                </td>
                <td className="py-2 px-2 border-r border-sky-200 dark:border-sky-900" />
                <td className="py-2 px-2 border-r border-sky-200 dark:border-sky-900" />
                <td className="py-2 px-2 border-r border-sky-300 dark:border-sky-800 text-right text-blue-900 dark:text-blue-300">
                  {totals.totalCuttingVolume.toFixed(2)}
                </td>
                <td className="py-2 px-2 border-r border-sky-200 dark:border-sky-900" />
                <td className="py-2 px-2 border-r border-sky-200 dark:border-sky-900" />
                <td className="py-2 px-2 border-r border-sky-300 dark:border-sky-800 text-right text-cyan-900 dark:text-cyan-300">
                  {totals.totalFillingVolume.toFixed(2)}
                </td>
                <td className="py-2 px-2 border-r border-sky-200 dark:border-sky-900" />
                <td className="py-2 px-2 border-r border-sky-200 dark:border-sky-900" />
                <td className="py-2 px-2 text-right text-indigo-900 dark:text-indigo-300">
                  {totals.totalTurfingArea.toFixed(2)}
                </td>
                <td className="no-print" />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {tabIsRunning && (
        <div
          role="status"
          aria-live="polite"
          className="no-print px-5 py-3.5 border-t border-sky-200 dark:border-sky-950 bg-[#F0F9FF] dark:bg-[#08121E] space-y-2"
        >
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-sky-900 dark:text-sky-200">
              <Loader2 className="w-4 h-4 animate-spin text-sky-600 dark:text-sky-400" />
              Calculating station distances, mean lengths/areas, cut/fill volumes, and totals...
            </span>
            <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">
              Running
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-sky-100 dark:bg-sky-950 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-sky-400 animate-run-progress" />
          </div>
        </div>
      )}

      {!tabHasRun && !tabIsRunning && (
        <div className="no-print px-4 py-2.5 border-t border-sky-200 dark:border-sky-950 bg-[#F0F9FF]/70 dark:bg-[#08101A] flex items-center justify-between gap-3 text-xs">
          <span className="text-slate-600 dark:text-slate-400">
            Click Run to compute station distances, mean lengths/areas, cut/fill volumes, and totals.
          </span>
          <button
            type="button"
            onClick={handleRunTabulation}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 dark:from-sky-500 dark:to-blue-500 rounded-md transition-all cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Run
          </button>
        </div>
      )}
    </section>
  );
};
