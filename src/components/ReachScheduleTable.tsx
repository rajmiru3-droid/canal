import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileJson,
  FolderUp,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { CanalInputs, SavedReach, TabulationRow } from '../types/canal';
import {
  exportProjectJson,
  exportScheduleCsv,
  ProjectBackupPayload,
} from '../utils/exportReport';
import { getConstants } from '../utils/hydraulics';

interface ReachScheduleTableProps {
  currentInputs: CanalInputs;
  reaches: SavedReach[];
  tabulationTitle?: string;
  tabulationRows?: TabulationRow[];
  onLoadReach: (reach: SavedReach) => void;
  onDeleteReach: (id: string) => void;
  onSaveCurrent: () => void;
  onImportProject: (payload: ProjectBackupPayload) => void;
}

export const ReachScheduleTable: React.FC<ReachScheduleTableProps> = ({
  currentInputs,
  reaches,
  tabulationTitle,
  tabulationRows,
  onLoadReach,
  onDeleteReach,
  onSaveCurrent,
  onImportProject,
}) => {
  const [query, setQuery] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return reaches;
    return reaches.filter(
      (r) =>
        r.inputs.reachName.toLowerCase().includes(q) ||
        r.inputs.shape.toLowerCase().includes(q) ||
        r.results.flowRegime.toLowerCase().includes(q)
    );
  }, [reaches, query]);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProjectBackupPayload;
        if (!parsed || !parsed.currentInputs || !Array.isArray(parsed.savedReaches)) {
          setImportError('Invalid CanalBench JSON backup file.');
          return;
        }
        setImportError(null);
        onImportProject(parsed);
      } catch {
        setImportError('Could not read JSON file. Please select a valid CanalBench backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <section
      id="schedule"
      className="bg-white dark:bg-[#0C131D] border border-sky-200/80 dark:border-sky-950 rounded-xl shadow-[0_2px_12px_-3px_rgba(2,132,199,0.08)] overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-sky-100 dark:border-sky-950 bg-[#F4F9FF] dark:bg-[#0F1824] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Saved Canal Reaches &amp; Export
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Save reaches to browser storage, export schedules to CSV/Excel, or save/load JSON project backups
          </p>
        </div>

        <div className="no-print flex items-center gap-2 flex-wrap">
          {reaches.length > 0 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter reaches..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-[#070C13] text-slate-900 dark:text-slate-100 border border-sky-200 dark:border-sky-900 rounded focus:border-sky-600 focus:outline-none w-40"
              />
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-sky-200 dark:border-sky-900 bg-white dark:bg-[#070C13] text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-[#132030] cursor-pointer whitespace-nowrap"
          >
            <FolderUp className="w-3.5 h-3.5" />
            Import JSON
          </button>

          <button
            type="button"
            onClick={() =>
              exportProjectJson(
                currentInputs,
                reaches,
                tabulationTitle,
                tabulationRows
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-sky-200 dark:border-sky-900 bg-white dark:bg-[#070C13] text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-[#132030] cursor-pointer whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5" />
            Save Project Backup
          </button>

          <button
            type="button"
            onClick={() => exportScheduleCsv(reaches)}
            disabled={reaches.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-sky-600 dark:border-sky-500 bg-sky-600 dark:bg-sky-500 text-white hover:bg-sky-700 dark:hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Schedule CSV
          </button>
        </div>
      </div>

      {importError && (
        <div className="px-4 py-2 text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-900">
          {importError}
        </div>
      )}

      {reaches.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-sky-950 dark:text-slate-200">
            No canal reaches saved in schedule yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click Save Reach above to store your current reach, or Import JSON to load a saved project file.
          </p>
          <button
            type="button"
            onClick={onSaveCurrent}
            className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 rounded-md transition-colors cursor-pointer"
          >
            Save Current Reach Data
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-sky-200 dark:border-sky-950 bg-[#F0F9FF] dark:bg-[#070C13] text-sky-900/75 dark:text-slate-400">
                <th className="py-2.5 px-4 font-medium">Reach Name</th>
                <th className="py-2.5 px-3 font-medium text-right">Irrig. Area</th>
                <th className="py-2.5 px-3 font-medium text-right">Q_cap / Q_req</th>
                <th className="py-2.5 px-3 font-medium text-right">Bedwidth</th>
                <th className="py-2.5 px-3 font-medium text-right">FSD</th>
                <th className="py-2.5 px-3 font-medium text-right">Freeboard</th>
                <th className="py-2.5 px-3 font-medium text-right">V</th>
                <th className="py-2.5 px-3 font-medium">Design Verdict</th>
                <th className="no-print py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-200/80 dark:divide-sky-950">
              {filtered.map((reach) => {
                const c = getConstants(reach.inputs.unitSystem);
                return (
                  <tr
                    key={reach.id}
                    className="hover:bg-sky-50/70 dark:hover:bg-[#132030]/60 transition-colors"
                  >
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {reach.inputs.reachName || 'Untitled Reach'}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {reach.inputs.useIrrigableArea
                        ? `${reach.inputs.irrigableArea} ${reach.inputs.irrigableAreaUnit === 'acres' ? 'Ac' : 'ha'}`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {reach.results.solvedDischarge.toFixed(2)} /{' '}
                      {reach.results.requiredDischarge.toFixed(2)} {c.flowUnit}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {reach.inputs.shape === 'triangular'
                        ? '—'
                        : `${reach.results.solvedBedWidth.toFixed(2)} ${c.lengthUnit}`}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {reach.results.solvedDepth.toFixed(2)} {c.lengthUnit}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {reach.inputs.shape === 'circular'
                        ? '—'
                        : `${reach.results.effectiveFreeboard.toFixed(2)} ${c.lengthUnit}`}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {reach.results.velocity.toFixed(2)} {c.velUnit}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          reach.results.overallStatus === 'satisfied'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : reach.results.overallStatus === 'overdesigned'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {reach.results.overallStatus === 'satisfied'
                          ? 'Satisfied & Optimum'
                          : reach.results.overallStatus === 'overdesigned'
                            ? 'Over-Designed'
                            : 'Not Satisfied'}
                      </span>
                    </td>
                    <td className="no-print py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLoadReach(reach)}
                          title="Load reach parameters into workbench"
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-sky-700 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/50 rounded transition-colors cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteReach(reach.id)}
                          title="Remove reach from schedule"
                          className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
