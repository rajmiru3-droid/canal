import React, { useMemo, useRef, useState } from 'react';
import { Eye, Grid, Maximize2, Ruler } from 'lucide-react';
import { CanalInputs, HydraulicResults } from '../types/canal';
import { computeGeometry, getConstants } from '../utils/hydraulics';

interface CrossSectionCanvasProps {
  inputs: CanalInputs;
  results: HydraulicResults;
}

export const CrossSectionCanvas: React.FC<CrossSectionCanvasProps> = ({
  inputs,
  results,
}) => {
  const consts = getConstants(inputs.unitSystem);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [showGrid, setShowGrid] = useState(true);
  const [showCritical, setShowCritical] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [zoomScale, setZoomScale] = useState(1);
  const [probe, setProbe] = useState<{ x: number; y: number } | null>(null);

  const yN = results.solvedDepth;
  const b = results.solvedBedWidth;
  const z =
    inputs.mode === 'optimal' && inputs.shape === 'triangular' ? 1.0 : inputs.sideSlope;
  const yTotal = results.totalDepth;
  const yC = results.criticalDepth;
  const berm = Math.max(0.4 * consts.lengthFactorFromM, inputs.bankTopWidth);

  const viewBoxW = 760;
  const viewBoxH = 400;

  // World-to-SVG coordinate mapper
  const mapping = useMemo(() => {
    const totalW = Math.max(results.totalTopWidth, results.topWidth, b, 0.5) + 2 * berm;
    const totalH = Math.max(yTotal, yN, yC, 0.5) * 1.28;

    const padX = 90;
    const padTop = 58;
    const padBottom = 64;
    const availW = viewBoxW - 2 * padX;
    const availH = viewBoxH - padTop - padBottom;

    const baseScale = Math.min(availW / totalW, availH / totalH) * zoomScale;
    const originX = viewBoxW / 2;
    const originY = viewBoxH - padBottom; // Invert (y = 0) baseline

    const toSvgX = (wx: number) => originX + wx * baseScale;
    const toSvgY = (wy: number) => originY - wy * baseScale;
    const toWorldX = (sx: number) => (sx - originX) / baseScale;
    const toWorldY = (sy: number) => (originY - sy) / baseScale;

    return { baseScale, originX, originY, toSvgX, toSvgY, toWorldX, toWorldY, totalW, totalH };
  }, [results.totalTopWidth, results.topWidth, b, berm, yTotal, yN, yC, zoomScale]);

  // Build SVG channel boundary and water body paths
  const paths = useMemo(() => {
    const { toSvgX, toSvgY, baseScale } = mapping;
    const halfCrest = results.totalTopWidth / 2 + berm;

    if (inputs.shape === 'circular') {
      const D = Math.max(0.1, b);
      const R = D / 2;
      const cy = toSvgY(R);
      const rPx = R * baseScale;
      const waterY = Math.min(D, Math.max(0, yN));
      const waterSvgY = toSvgY(waterY);

      // Soil envelope around lower pipe
      const envTopY = toSvgY(D * 0.72);
      const envLeftX = toSvgX(-R - berm);
      const envRightX = toSvgX(R + berm);
      const envBotY = toSvgY(-D * 0.18);

      return {
        isCircular: true,
        circleCx: toSvgX(0),
        circleCy: cy,
        circleR: rPx,
        waterSvgY,
        soilPath: `M ${envLeftX} ${envTopY} L ${envRightX} ${envTopY} L ${envRightX} ${envBotY} L ${envLeftX} ${envBotY} Z`,
        channelPts: '',
        waterPts: '',
      };
    }

    // Open channels: sample points for smooth parabolic or straight vertices
    const sampleChannelPoints = (maxY: number): [number, number][] => {
      if (inputs.shape === 'parabolic') {
        const pts: [number, number][] = [];
        const steps = 28;
        for (let i = -steps; i <= steps; i++) {
          const frac = i / steps;
          const wy = maxY * frac * frac;
          const tAtMax = 2 * Math.sqrt(Math.max(0.01, b) * maxY);
          const wx = (tAtMax / 2) * frac;
          pts.push([wx, wy]);
        }
        return pts;
      }
      if (inputs.shape === 'triangular') {
        return [
          [-z * maxY, maxY],
          [0, 0],
          [z * maxY, maxY],
        ];
      }
      if (inputs.shape === 'rectangular') {
        return [
          [-b / 2, maxY],
          [-b / 2, 0],
          [b / 2, 0],
          [b / 2, maxY],
        ];
      }
      // trapezoidal
      return [
        [-(b / 2 + z * maxY), maxY],
        [-b / 2, 0],
        [b / 2, 0],
        [b / 2 + z * maxY, maxY],
      ];
    };

    const bankPts = sampleChannelPoints(yTotal);
    const waterPtsArr = sampleChannelPoints(yN);

    const leftWallTop = bankPts[0];
    const rightWallTop = bankPts[bankPts.length - 1];
    const soilDepth = Math.max(0.25 * yTotal, 0.25 * consts.lengthFactorFromM);

    // Outer ground polygon under channel + berms
    const groundPolygon: [number, number][] = [
      [-halfCrest, yTotal],
      ...bankPts,
      [halfCrest, yTotal],
      [halfCrest, -soilDepth],
      [-halfCrest, -soilDepth],
    ];

    const toPolyStr = (pts: [number, number][]) =>
      pts.map(([wx, wy], idx) => `${idx === 0 ? 'M' : 'L'} ${toSvgX(wx).toFixed(2)} ${toSvgY(wy).toFixed(2)}`).join(' ');

    const channelLineStr = bankPts
      .map(([wx, wy], idx) => `${idx === 0 ? 'M' : 'L'} ${toSvgX(wx).toFixed(2)} ${toSvgY(wy).toFixed(2)}`)
      .join(' ');

    const waterPolyStr = `${toPolyStr(waterPtsArr)} Z`;

    return {
      isCircular: false,
      groundPath: `${toPolyStr(groundPolygon)} Z`,
      channelPath: channelLineStr,
      waterPath: waterPolyStr,
      leftBermPath: `M ${toSvgX(-halfCrest)} ${toSvgY(yTotal)} L ${toSvgX(leftWallTop[0])} ${toSvgY(leftWallTop[1])}`,
      rightBermPath: `M ${toSvgX(rightWallTop[0])} ${toSvgY(rightWallTop[1])} L ${toSvgX(halfCrest)} ${toSvgY(yTotal)}`,
    };
  }, [mapping, inputs.shape, b, z, yN, yTotal, results.totalTopWidth, berm, consts.lengthFactorFromM]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * viewBoxW;
    const sy = ((e.clientY - rect.top) / rect.height) * viewBoxH;
    setProbe({
      x: mapping.toWorldX(sx),
      y: mapping.toWorldY(sy),
    });
  };

  // Critical depth width for dashed line
  const critGeom = computeGeometry(inputs.shape, yC, b, z);
  const halfCritT = critGeom.topWidth / 2;
  const halfWaterT = results.topWidth / 2;

  return (
    <section
      id="cross-section"
      className="bg-white dark:bg-[#0C131D] border border-sky-200/80 dark:border-sky-950 rounded-xl shadow-[0_2px_12px_-3px_rgba(2,132,199,0.08)] overflow-hidden"
    >
      {/* Blueprint Header & HUD Controls */}
      <div className="px-5 py-3 border-b border-sky-100 dark:border-sky-950 flex flex-wrap items-center justify-between gap-3 bg-[#F4F9FF] dark:bg-[#0F1824]">
        <div className="flex items-center gap-3 min-w-0">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white whitespace-nowrap">
            Scaled Cross-Section Blueprint
          </h3>
          <span className="text-xs text-slate-600 dark:text-slate-400 truncate">
            {inputs.shape.charAt(0).toUpperCase() + inputs.shape.slice(1)} · S₀ ={' '}
            <span className="font-mono">{(inputs.bedSlope * 100).toFixed(3)}%</span> · n ={' '}
            <span className="font-mono">{inputs.manningN.toFixed(3)}</span>
          </span>
        </div>

        <div className="no-print flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
              showGrid
                ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-300 dark:border-sky-800'
                : 'bg-white dark:bg-[#070C13] text-slate-600 dark:text-slate-400 border-sky-200 dark:border-sky-900'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setShowCritical((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
              showCritical
                ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                : 'bg-white dark:bg-[#070C13] text-slate-600 dark:text-slate-400 border-sky-200 dark:border-sky-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Critical y_c
          </button>
          <button
            type="button"
            onClick={() => setShowDimensions((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
              showDimensions
                ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-300 dark:border-sky-800'
                : 'bg-white dark:bg-[#070C13] text-slate-600 dark:text-slate-400 border-sky-200 dark:border-sky-900'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            Dimensions
          </button>
          <button
            type="button"
            onClick={() => setZoomScale((zVal) => (zVal === 1 ? 1.25 : zVal === 1.25 ? 0.85 : 1))}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border bg-white dark:bg-[#070C13] text-slate-600 dark:text-slate-300 border-sky-200 dark:border-sky-900 hover:bg-sky-50 dark:hover:bg-[#132030] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            {Math.round(zoomScale * 100)}%
          </button>
        </div>
      </div>

      {/* Main Blueprint Viewport */}
      <div className="relative bg-[#F0F9FF] dark:bg-[#05090F]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${viewBoxW} ${viewBoxH}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setProbe(null)}
          className="w-full h-[320px] sm:h-[380px] select-none cursor-crosshair block"
          role="img"
          aria-label={`Scaled ${inputs.shape} canal cross-section diagram`}
        >
          <defs>
            <pattern
              id="earth-hatch"
              width="10"
              height="10"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <rect width="10" height="10" className="fill-amber-50/70 dark:fill-amber-950/20" />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="10"
                className="stroke-amber-700/25 dark:stroke-amber-500/25"
                strokeWidth="1.3"
              />
            </pattern>
            <linearGradient id="water-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity="0.72" />
            </linearGradient>
            {paths.isCircular && (
              <clipPath id="pipe-clip">
                <circle
                  cx={paths.circleCx}
                  cy={paths.circleCy}
                  r={paths.circleR}
                />
              </clipPath>
            )}
          </defs>

          {/* Coordinate Grid */}
          {showGrid && (
            <g className="stroke-sky-200/80 dark:stroke-sky-950/60" strokeWidth="0.75">
              {Array.from({ length: 17 }).map((_, idx) => {
                const x = (viewBoxW / 16) * idx;
                return <line key={`gx-${idx}`} x1={x} y1={0} x2={x} y2={viewBoxH} />;
              })}
              {Array.from({ length: 11 }).map((_, idx) => {
                const y = (viewBoxH / 10) * idx;
                return <line key={`gy-${idx}`} x1={0} y1={y} x2={viewBoxW} y2={y} />;
              })}
            </g>
          )}

          {/* Centerline Datum Axis */}
          <line
            x1={mapping.toSvgX(0)}
            y1={20}
            x2={mapping.toSvgX(0)}
            y2={viewBoxH - 24}
            strokeDasharray="6 4"
            className="stroke-slate-300 dark:stroke-slate-700"
            strokeWidth="1"
          />

          {/* Geometry Rendering */}
          {paths.isCircular ? (
            <g>
              {/* Trench Backfill / Soil Bedding */}
              <path
                d={paths.soilPath}
                fill="url(#earth-hatch)"
                className="stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1"
              />
              {/* Inner Pipe Cavity */}
              <circle
                cx={paths.circleCx}
                cy={paths.circleCy}
                r={paths.circleR}
                className="fill-white dark:fill-[#0C131D]"
              />
              {/* Water Fill clipped inside circular conduit */}
              <g clipPath="url(#pipe-clip)">
                <rect
                  x={paths.circleCx! - paths.circleR!}
                  y={paths.waterSvgY}
                  width={paths.circleR! * 2}
                  height={paths.circleCy! + paths.circleR! - paths.waterSvgY!}
                  fill="url(#water-grad)"
                />
                <line
                  x1={paths.circleCx! - paths.circleR!}
                  y1={paths.waterSvgY}
                  x2={paths.circleCx! + paths.circleR!}
                  y2={paths.waterSvgY}
                  stroke="#0284C7"
                  strokeWidth="2"
                />
              </g>
              {/* Pipe Wall Shell */}
              <circle
                cx={paths.circleCx}
                cy={paths.circleCy}
                r={paths.circleR}
                fill="none"
                className="stroke-slate-700 dark:stroke-slate-300"
                strokeWidth={inputs.liningThickness > 0 ? 4 : 2.5}
              />
            </g>
          ) : (
            <g>
              {/* Embankment Earth Fill */}
              <path
                d={paths.groundPath}
                fill="url(#earth-hatch)"
                className="stroke-none"
              />
              {/* Berm Crest Lines */}
              <path
                d={paths.leftBermPath}
                fill="none"
                className="stroke-emerald-600 dark:stroke-emerald-500"
                strokeWidth="2.5"
              />
              <path
                d={paths.rightBermPath}
                fill="none"
                className="stroke-emerald-600 dark:stroke-emerald-500"
                strokeWidth="2.5"
              />
              {/* Water Body */}
              <path d={paths.waterPath} fill="url(#water-grad)" />
              {/* Water Surface Meniscus */}
              <line
                x1={mapping.toSvgX(-halfWaterT)}
                y1={mapping.toSvgY(yN)}
                x2={mapping.toSvgX(halfWaterT)}
                y2={mapping.toSvgY(yN)}
                stroke="#0284C7"
                strokeWidth="2"
              />
              {/* Channel Lining / Bed Wall */}
              <path
                d={paths.channelPath}
                fill="none"
                className="stroke-slate-800 dark:stroke-slate-200"
                strokeWidth={inputs.liningThickness > 0 ? 4 : 2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Water Surface Triangle Marker */}
          {halfWaterT > 0 && (
            <g transform={`translate(${mapping.toSvgX(0)}, ${mapping.toSvgY(yN)})`}>
              <polygon points="0,0 -6,-8 6,-8" className="fill-sky-600 dark:fill-sky-400" />
              <line x1="-10" y1="3" x2="10" y2="3" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="1.2" />
            </g>
          )}

          {/* Critical Depth Dashed Reference Line */}
          {showCritical && yC > 0 && halfCritT > 0 && (
            <g>
              <line
                x1={mapping.toSvgX(-halfCritT)}
                y1={mapping.toSvgY(yC)}
                x2={mapping.toSvgX(halfCritT)}
                y2={mapping.toSvgY(yC)}
                stroke="#D97706"
                strokeWidth="1.5"
                strokeDasharray="5 3"
              />
              <text
                x={mapping.toSvgX(halfCritT) + 8}
                y={mapping.toSvgY(yC) + 3.5}
                className="fill-amber-700 dark:fill-amber-400 font-mono text-[11px] font-medium"
              >
                y_c = {yC.toFixed(2)} {consts.lengthUnit}
              </text>
            </g>
          )}

          {/* Engineering Dimension Callouts */}
          {showDimensions && (
            <g className="font-mono text-[11px]">
              {/* Top Water Width (T) */}
              {results.topWidth > 0 && (
                <g>
                  <line
                    x1={mapping.toSvgX(-halfWaterT)}
                    y1={mapping.toSvgY(yN) - 18}
                    x2={mapping.toSvgX(halfWaterT)}
                    y2={mapping.toSvgY(yN) - 18}
                    className="stroke-sky-700 dark:stroke-sky-400"
                    strokeWidth="1"
                  />
                  <line
                    x1={mapping.toSvgX(-halfWaterT)}
                    y1={mapping.toSvgY(yN) - 23}
                    x2={mapping.toSvgX(-halfWaterT)}
                    y2={mapping.toSvgY(yN) - 13}
                    className="stroke-sky-700 dark:stroke-sky-400"
                    strokeWidth="1"
                  />
                  <line
                    x1={mapping.toSvgX(halfWaterT)}
                    y1={mapping.toSvgY(yN) - 23}
                    x2={mapping.toSvgX(halfWaterT)}
                    y2={mapping.toSvgY(yN) - 13}
                    className="stroke-sky-700 dark:stroke-sky-400"
                    strokeWidth="1"
                  />
                  <rect
                    x={mapping.toSvgX(0) - 44}
                    y={mapping.toSvgY(yN) - 27}
                    width="88"
                    height="16"
                    rx="2"
                    className="fill-[#F0F9FF] dark:fill-[#05090F]"
                  />
                  <text
                    x={mapping.toSvgX(0)}
                    y={mapping.toSvgY(yN) - 15}
                    textAnchor="middle"
                    className="fill-sky-700 dark:fill-sky-300 font-medium"
                  >
                    T = {results.topWidth.toFixed(2)} {consts.lengthUnit}
                  </text>
                </g>
              )}

              {/* Normal Flow Depth (y) */}
              {(() => {
                const dimX =
                  mapping.toSvgX(-Math.max(results.totalTopWidth / 2, halfWaterT)) - 26;
                const yBot = mapping.toSvgY(0);
                const yWater = mapping.toSvgY(yN);
                return (
                  <g>
                    <line
                      x1={dimX}
                      y1={yBot}
                      x2={dimX}
                      y2={yWater}
                      className="stroke-blue-700 dark:stroke-sky-400"
                      strokeWidth="1.2"
                    />
                    <line x1={dimX - 4} y1={yBot} x2={dimX + 4} y2={yBot} className="stroke-blue-700 dark:stroke-sky-400" strokeWidth="1.2" />
                    <line x1={dimX - 4} y1={yWater} x2={dimX + 4} y2={yWater} className="stroke-blue-700 dark:stroke-sky-400" strokeWidth="1.2" />
                    <text
                      x={dimX - 8}
                      y={(yBot + yWater) / 2 + 4}
                      textAnchor="end"
                      className="fill-blue-700 dark:fill-sky-300 font-semibold"
                    >
                      FSD = {yN.toFixed(2)} {consts.lengthUnit}
                    </text>

                    {/* Freeboard Dimension */}
                    {inputs.shape !== 'circular' && results.effectiveFreeboard > 0 && (
                      <>
                        <line
                          x1={dimX}
                          y1={yWater}
                          x2={dimX}
                          y2={mapping.toSvgY(yTotal)}
                          className="stroke-slate-500 dark:stroke-slate-400"
                          strokeWidth="1"
                          strokeDasharray="3 2"
                        />
                        <line
                          x1={dimX - 4}
                          y1={mapping.toSvgY(yTotal)}
                          x2={dimX + 4}
                          y2={mapping.toSvgY(yTotal)}
                          className="stroke-slate-500 dark:stroke-slate-400"
                          strokeWidth="1"
                        />
                        <text
                          x={dimX - 8}
                          y={(yWater + mapping.toSvgY(yTotal)) / 2 + 4}
                          textAnchor="end"
                          className="fill-slate-600 dark:fill-slate-400"
                        >
                          FB = {results.effectiveFreeboard.toFixed(2)}
                        </text>
                      </>
                    )}
                  </g>
                );
              })()}

              {/* Bed Width (b) or Pipe Diameter (D) below invert */}
              {(inputs.shape === 'trapezoidal' ||
                inputs.shape === 'rectangular' ||
                inputs.shape === 'circular') && (
                <g>
                  <line
                    x1={mapping.toSvgX(-b / 2)}
                    y1={mapping.toSvgY(0) + 22}
                    x2={mapping.toSvgX(b / 2)}
                    y2={mapping.toSvgY(0) + 22}
                    className="stroke-slate-700 dark:stroke-slate-300"
                    strokeWidth="1.2"
                  />
                  <line x1={mapping.toSvgX(-b / 2)} y1={mapping.toSvgY(0) + 17} x2={mapping.toSvgX(-b / 2)} y2={mapping.toSvgY(0) + 27} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.2" />
                  <line x1={mapping.toSvgX(b / 2)} y1={mapping.toSvgY(0) + 17} x2={mapping.toSvgX(b / 2)} y2={mapping.toSvgY(0) + 27} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.2" />
                  <rect
                    x={mapping.toSvgX(0) - 46}
                    y={mapping.toSvgY(0) + 13}
                    width="92"
                    height="18"
                    rx="2"
                    className="fill-[#F0F9FF] dark:fill-[#05090F]"
                  />
                  <text
                    x={mapping.toSvgX(0)}
                    y={mapping.toSvgY(0) + 26}
                    textAnchor="middle"
                    className="fill-slate-800 dark:fill-slate-200 font-semibold"
                  >
                    {inputs.shape === 'circular' ? 'D' : 'b'} = {b.toFixed(2)} {consts.lengthUnit}
                  </text>
                </g>
              )}

              {/* Side Slope Triangle Callout */}
              {(inputs.shape === 'trapezoidal' || inputs.shape === 'triangular') && z > 0 && (
                <g>
                  <text
                    x={mapping.toSvgX(results.totalTopWidth / 2) + 10}
                    y={mapping.toSvgY(yTotal * 0.5)}
                    className="fill-slate-600 dark:fill-slate-400"
                  >
                    Slope {z.toFixed(2)}H : 1V
                  </text>
                </g>
              )}
            </g>
          )}
        </svg>

        {/* Corner Coordinate Crosshair HUD */}
        <div className="px-4 py-2 border-t border-sky-200 dark:border-sky-950 flex flex-wrap items-center justify-between gap-4 text-xs bg-white dark:bg-[#0C131D]">
          <div className="flex items-center gap-4 text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-3 h-0.5 bg-sky-600" />
              Normal Water Surface (yₙ)
            </span>
            {showCritical && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-0.5 border-t-2 border-dashed border-amber-600" />
                Critical Depth (y_c)
              </span>
            )}
          </div>
          <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {probe
              ? `Station X: ${probe.x >= 0 ? '+' : ''}${probe.x.toFixed(2)} ${consts.lengthUnit}  ·  Elev Y: ${probe.y.toFixed(2)} ${consts.lengthUnit}`
              : 'Hover blueprint for (X, Y) coordinates from invert'}
          </div>
        </div>
      </div>
    </section>
  );
};
