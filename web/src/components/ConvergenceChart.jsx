import React, { useState } from "react";

export default function ConvergenceChart({ data, floorTotal }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-56 flex flex-col items-center justify-center border border-slate-800/80 rounded-lg bg-[#0A0F1C] text-xs font-mono text-slate-500 gap-1.5">
        <span className="w-2 h-2 rounded-full bg-slate-700 animate-pulse" />
        <span>AWAITING ROUND EXECUTION TO PLOT CONVERGENCE</span>
      </div>
    );
  }

  const width = 560;
  const height = 230;
  const pad = { top: 22, right: 24, bottom: 30, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const prices = [];
  data.forEach((d) => {
    if (d.sellerTotal != null) prices.push(d.sellerTotal);
    if (d.buyerTotal != null) prices.push(d.buyerTotal);
  });
  if (floorTotal != null) prices.push(floorTotal);

  const minVal = Math.min(...prices) * 0.95;
  const maxVal = Math.max(...prices) * 1.03;
  const span = Math.max(1, maxVal - minVal);

  const xPos = (idx) => {
    if (data.length === 1) return pad.left + plotW / 2;
    return pad.left + (idx / (data.length - 1)) * plotW;
  };
  const yPos = (val) => pad.top + plotH - ((val - minVal) / span) * plotH;

  const buildPath = (key) => {
    const pts = data
      .map((d, i) => (d[key] != null ? `${xPos(i)},${yPos(d[key])}` : null))
      .filter(Boolean);
    return pts.length ? `M ${pts.join(" L ")}` : "";
  };

  const buildArea = (key) => {
    const valid = data
      .map((d, i) => (d[key] != null ? { x: xPos(i), y: yPos(d[key]) } : null))
      .filter(Boolean);
    if (valid.length < 2) return "";
    const bottom = pad.top + plotH;
    return `M ${valid[0].x},${bottom} L ${valid.map((p) => `${p.x},${p.y}`).join(" L ")} L ${valid[valid.length - 1].x},${bottom} Z`;
  };

  const sellerPath = buildPath("sellerTotal");
  const sellerArea = buildArea("sellerTotal");
  const buyerPath = buildPath("buyerTotal");
  const floorY = floorTotal != null ? yPos(floorTotal) : null;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minVal + t * span);

  return (
    <div className="relative border border-slate-800/90 rounded-lg bg-[#0A0F1C] p-3.5 shadow-inner">
      <div className="flex items-center justify-between mb-2.5 text-[11px] font-mono text-slate-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-blue-400 inline-block rounded" /> Seller Quote
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-amber-400 inline-block rounded" /> Buyer Offer
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 border-t border-dashed border-rose-500 inline-block" /> Policy Floor
          </span>
        </div>
        {hoverIdx !== null && data[hoverIdx] && (
          <span className="text-slate-100 bg-slate-900/90 border border-slate-700 px-2 py-0.5 rounded">
            R{String(data[hoverIdx].round).padStart(2, "0")} · Seller ${data[hoverIdx].sellerTotal?.toFixed(2) ?? "—"} · Buyer $
            {data[hoverIdx].buyerTotal?.toFixed(2) ?? "—"}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible">
        <defs>
          <linearGradient id="sellerGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {yTicks.map((val, i) => {
          const y = yPos(val);
          return (
            <g key={i}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#1E293B" strokeDasharray="2 3" strokeWidth="1" />
              <text
                x={pad.left - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 text-[10px] font-mono"
              >
                ${Math.round(val)}
              </text>
            </g>
          );
        })}

        {floorY !== null && (
          <g>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={floorY}
              y2={floorY}
              stroke="#F43F5E"
              strokeWidth="1.25"
              strokeDasharray="5 4"
            />
            <rect x={width - pad.right - 74} y={floorY - 15} width="74" height="14" rx="3" fill="#4C0519" stroke="#9F1239" strokeWidth="0.75" />
            <text x={width - pad.right - 37} y={floorY - 5} textAnchor="middle" className="fill-rose-300 text-[9px] font-mono font-bold">
              FLOOR ${floorTotal.toFixed(0)}
            </text>
          </g>
        )}

        {sellerArea && <path d={sellerArea} fill="url(#sellerGrad)" />}
        {buyerPath && <path d={buyerPath} fill="none" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
        {sellerPath && <path d={sellerPath} fill="none" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}

        {hoverIdx !== null && data[hoverIdx] && (
          <line
            x1={xPos(hoverIdx)}
            x2={xPos(hoverIdx)}
            y1={pad.top}
            y2={pad.top + plotH}
            stroke="#475569"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}

        {data.map((d, i) => {
          const cx = xPos(i);
          const isHover = hoverIdx === i;
          return (
            <g
              key={d.round}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-crosshair"
            >
              <rect x={cx - 16} y={pad.top} width="32" height={plotH} fill="transparent" />
              {d.buyerTotal != null && (
                <circle
                  cx={cx}
                  cy={yPos(d.buyerTotal)}
                  r={isHover ? 5 : 3.5}
                  fill="#FBBF24"
                  stroke="#060911"
                  strokeWidth="1.5"
                />
              )}
              {d.sellerTotal != null && (
                <circle
                  cx={cx}
                  cy={yPos(d.sellerTotal)}
                  r={isHover ? 5.5 : 4}
                  fill="#60A5FA"
                  stroke="#060911"
                  strokeWidth="1.5"
                />
              )}
              <text
                x={cx}
                y={height - 6}
                textAnchor="middle"
                className={`text-[10px] font-mono ${isHover ? "fill-slate-200 font-bold" : "fill-slate-500"}`}
              >
                R{d.round}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
