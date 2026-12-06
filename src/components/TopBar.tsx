import React from 'react';

interface TopBarProps {
  onSaveReach: () => void;
  onRunDesign: () => void;
  reachCount: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  onSaveReach,
  onRunDesign,
  reachCount,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-3.5 bg-white/90 backdrop-blur-md dark:bg-[#0A1019]/95 border-b border-sky-200/80 dark:border-sky-950 shadow-[0_1px_3px_rgba(2,132,199,0.05)]">
      {/* Zone 1: Single text element wordmark */}
      <a
        href="#top"
        className="font-display text-lg font-bold tracking-tight text-sky-800 dark:text-sky-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
      >
        CanalBench
      </a>

      {/* Zone 2: 4 single-line text navigation links */}
      <nav
        aria-label="Primary sections"
        className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
      >
        <a
          href="#enter-data"
          className="hover:text-sky-700 dark:hover:text-sky-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
        >
          Enter Data
        </a>
        <a
          href="#verdict-stage"
          onClick={(e) => {
            e.preventDefault();
            onRunDesign();
          }}
          className="hover:text-sky-700 dark:hover:text-sky-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
        >
          Design Verdict
        </a>
        <a
          href="#tabulation"
          className="hover:text-sky-700 dark:hover:text-sky-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
        >
          Tabulation Sheet
        </a>
        <a
          href="#schedule"
          className="hover:text-sky-700 dark:hover:text-sky-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
        >
          Reach Schedule ({reachCount})
        </a>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onSaveReach}
          className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 dark:from-sky-500 dark:to-blue-500 rounded-lg shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          Save Reach
        </button>
      </div>
    </header>
  );
};
