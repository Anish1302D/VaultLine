import React, { useState } from "react";

export default function ConvergenceChart({ data, floorTotal }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center border border-slate-800/80 rounded-md bg-[#0B101B] text-xs font-mono text-slate-500">
        AWAITING ROUND EXECUTION TO PLOT CONVERGENCE
      </div>
    );
  }

  const width = 560;
  const height = 220;
  const pad = { top: 20, right: 20, bottom: 28, left: 54 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const prices = [];
  data.forEach((d) => {
    if (d.sellerTotal != null) prices.push(d.sellerTotal);
    if (d.buyerTotal != null) prices.push(d.buyerTotal);
  });
  if (floorTotal != null) prices.push(floorTotal);

  const minVal = Math.min(...prices) * 0.96;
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

  const sellerPath = buildPath("sellerTotal");
  const buyerPath = buildPath("buyerTotal");
  const floorY = floorTotal != null ? yPos(floorTotal) : null;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minVal + t * span);

  return (
    <div className="relative border border-slate-800 rounded-md bg-[#0B101B] p-3">
      <div className="flex items-center justify-between mb-2 text-[11px] font-mono text-slate-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-blue-500 inline-block" /> Seller Quote
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-amber-400 inline-block" /> Buyer Offer
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 border-t border-dashed border-rose-500 inline-block" /> Policy Floor
          </span>
        </div>
        {hoverIdx !== null && data[hoverIdx] && (
          <span className="text-slate-200">
            R{String(data[hoverIdx].round).padStart(2, "0")} · Seller ${data[hoverIdx].sellerTotal?.toFixed(2) ?? "—"} · Buyer $
            {data[hoverIdx].buyerTotal?.toFixed(2) ?? "—"}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52 overflow-visible">
        {/* Horizontal grid lines */}
        {yTicks.map((val, i) => {
          const y = yPos(val);
          return (
            <g key={i}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#1E293B" strokeWidth="1" />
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

        {/* Policy Floor Line */}
        {floorY !== null && (
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={floorY}
            y2={floorY}
            stroke="#F43F5E"
            strokeWidth="1.25"
            strokeDasharray="5 4"
          />
        )}

        {/* Buyer & Seller Lines */}
        {buyerPath && <path d={buyerPath} fill="none" stroke="#FBBF24" strokeWidth="2" />}
        {sellerPath && <path d={sellerPath} fill="none" stroke="#3B82F6" strokeWidth="2.25" />}

        {/* Data Points & X Axis */}
        {data.map((d, i) => {
          const cx = xPos(i);
          return (
            <g
              key={d.round}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-crosshair"
            >
              <rect x={cx - 14} y={pad.top} width="28" height={plotH} fill="transparent" />
              {d.buyerTotal != null && (
                <circle cx={cx} cy={yPos(d.buyerTotal)} r="3.5" fill="#FBBF24" stroke="#090D16" strokeWidth="1.5" />
              )}
              {d.sellerTotal != null && (
                <circle cx={cx} cy={yPos(d.sellerTotal)} r="4" fill="#3B82F6" stroke="#090D16" strokeWidth="1.5" />
              )}
              <text
                x={cx}
                y={height - 6}
                textAnchor="middle"
                className="fill-slate-500 text-[10px] font-mono"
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
