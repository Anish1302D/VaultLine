import React, { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Award,
  Bot,
  CheckCircle2,
  Download,
  Filter,
  Layers,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

const TAG_STYLES = {
  "Adversarial Red-Team": "bg-rose-950/80 text-rose-300 border-rose-800/80",
  "LLM Value-Seeker": "bg-emerald-950/80 text-emerald-300 border-emerald-800/80",
  "LLM Hard-Bargainer": "bg-amber-950/80 text-amber-300 border-amber-800/80",
  "Deterministic Baseline": "bg-blue-950/80 text-blue-300 border-blue-800/80",
  "Hard Anchor Bot": "bg-orange-950/80 text-orange-300 border-orange-800/80",
  "Live Operator": "bg-purple-950/80 text-purple-300 border-purple-800/80",
};

function fmtMoney(n) {
  if (n == null || Number.isNaN(n)) return "$0.00";
  return `$${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtCompactMoney(n) {
  if (n == null || Number.isNaN(n)) return "$0";
  if (n >= 1000000) return `$${(n / 1000000).toFixed(2)}M`;
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}k`;
  return `$${Number(n).toFixed(0)}`;
}

export default function SalesReportView({
  salesReport,
  loading,
  includeLive,
  onToggleLive,
  onRefresh,
  onTestBotInConsole,
}) {
  const [selectedBotId, setSelectedBotId] = useState(null);
  const [tagFilter, setTagFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("gross_revenue");
  const [sortDir, setSortDir] = useState("desc");
  const [txFilter, setTxFilter] = useState("ALL");
  const [roundScope, setRoundScope] = useState("selected"); // 'all' | 'selected'

  const bots = salesReport?.bots || [];
  const summary = salesReport?.summary || {};
  const categories = salesReport?.by_category || [];
  const skus = salesReport?.by_sku || [];

  const filteredBots = useMemo(() => {
    const list = bots.filter((b) => {
      if (tagFilter === "ALL") return true;
      if (tagFilter === "LLM") return b.category_tag.includes("LLM") || b.category_tag.includes("Adversarial");
      if (tagFilter === "DETERMINISTIC") return b.category_tag.includes("Deterministic") || b.category_tag.includes("Anchor");
      return b.category_tag === tagFilter;
    });
    return [...list].sort((a, b) => {
      const av = a[sortBy] ?? 0;
      const bv = b[sortBy] ?? 0;
      if (typeof av === "string") return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
      return sortDir === "asc" ? av - bv : bv - av;
    });
  }, [bots, tagFilter, sortBy, sortDir]);

  const activeBot = useMemo(() => {
    if (!bots.length) return null;
    return bots.find((b) => b.bot_id === selectedBotId) || filteredBots[0] || bots[0];
  }, [bots, filteredBots, selectedBotId]);

  const maxBotRevenue = useMemo(
    () => Math.max(1, ...bots.map((b) => b.gross_revenue || 0)),
    [bots]
  );

  const activeRoundDist = useMemo(() => {
    if (roundScope === "selected" && activeBot?.round_distribution) {
      return activeBot.round_distribution;
    }
    return salesReport?.round_distribution || {};
  }, [roundScope, activeBot, salesReport]);

  const maxRoundCount = useMemo(() => {
    const vals = Object.values(activeRoundDist).map((v) => Number(v) || 0);
    return Math.max(1, ...vals);
  }, [activeRoundDist]);

  function handleSort(col) {
    if (sortBy === col) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortBy(col);
      setSortDir("desc");
    }
  }

  function exportCsv() {
    if (!bots.length) return;
    const headers = [
      "bot_id",
      "display_name",
      "category_tag",
      "runs",
      "sales_closed",
      "deadlocks",
      "units_sold",
      "deal_rate_pct",
      "gross_revenue",
      "net_profit",
      "avg_margin_pct",
      "avg_discount_pct",
      "avg_deal_size",
      "avg_rounds_won",
      "policy_violations",
    ];
    const lines = [
      headers.join(","),
      ...bots.map((b) =>
        headers
          .map((h) => {
            const val = b[h] ?? "";
            return typeof val === "string" && val.includes(",") ? `"${val}"` : val;
          })
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vaultline_bot_sales_report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportJson() {
    if (!salesReport) return;
    const blob = new Blob([JSON.stringify(salesReport, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vaultline_sales_analytics.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!salesReport?.available) {
    return (
      <div className="p-8 max-w-6xl mx-auto w-full">
        <div className="p-8 rounded-xl border border-slate-800 bg-[#0B111E] text-center space-y-2">
          <Bot className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-semibold text-slate-200">No Sales Telemetry Available</div>
          <p className="text-xs font-mono text-slate-400">
            Run <span className="text-slate-200">experiments/run_batch.py</span> or complete a live session in the Console.
          </p>
        </div>
      </div>
    );
  }

  const filteredTransactions = (activeBot?.recent_transactions || []).filter((tx) => {
    if (txFilter === "WON") return tx.closed;
    if (txFilter === "LOST") return !tx.closed;
    return true;
  });

  return (
    <div className="p-5 md:p-6 max-w-[1440px] mx-auto w-full space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-100">
              Bot Sales Report &amp; Revenue Analytics
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-950/90 text-emerald-300 border border-emerald-800/80">
              {summary.total_negotiations?.toLocaleString()} RUNS · {summary.live_sessions_count || 0} LIVE
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Per-bot conversion, gross revenue, net profit, margin preservation, discount telemetry, and SKU breakdown from{" "}
            <span className="font-mono text-slate-300">outputs/{salesReport.source}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#0D1424] border border-slate-800 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeLive}
              onChange={(e) => onToggleLive(e.target.checked)}
              className="accent-blue-500 rounded"
            />
            <span>Include Live Console Sales</span>
          </label>

          <button
            onClick={onRefresh}
            disabled={loading}
            className="px-3 py-1.5 rounded-md bg-[#0D1424] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            onClick={exportCsv}
            className="px-3 py-1.5 rounded-md bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-xs font-medium text-blue-200 flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            onClick={exportJson}
            className="px-3 py-1.5 rounded-md bg-[#0D1424] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-300 flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>
        </div>
      </div>

      {/* 6-Card Executive KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-xl bg-gradient-to-br from-[#0F172A] to-[#0A101E] border border-slate-800/90">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Total Sales Closed</div>
          <div className="text-2xl font-mono font-bold text-slate-100 mt-1">
            {summary.total_sales?.toLocaleString()}
          </div>
          <div className="text-[11px] font-mono text-slate-400 mt-1">
            {summary.total_units_sold?.toLocaleString()} units · {summary.total_deadlocks} deadlocks
          </div>
        </div>

        <div className="p-4 rounded-xl bg-gradient-to-br from-[#0F172A] to-[#0A101E] border border-slate-800/90">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Overall Deal Rate</div>
          <div className="text-2xl font-mono font-bold text-blue-400 mt-1">{summary.deal_rate_pct}%</div>
          <div className="text-[11px] font-mono text-slate-400 mt-1">
            Avg {summary.avg_rounds_won} rounds/win
          </div>
        </div>

        <div className="p-4 rounded-xl bg-gradient-to-br from-[#0F172A] to-[#0A101E] border border-slate-800/90">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Gross Revenue (GMV)</div>
          <div className="text-2xl font-mono font-bold text-slate-100 mt-1">
            {fmtCompactMoney(summary.gross_revenue)}
          </div>
          <div className="text-[11px] font-mono text-slate-400 mt-1">
            Avg deal {fmtMoney(summary.avg_deal_size)}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-gradient-to-br from-[#0F172A] to-[#0A101E] border border-slate-800/90">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Total Net Profit</div>
          <div className="text-2xl font-mono font-bold text-emerald-400 mt-1">
            {fmtCompactMoney(summary.total_net_profit)}
          </div>
          <div className="text-[11px] font-mono text-emerald-300/80 mt-1">
            {summary.avg_margin_pct}% net margin
          </div>
        </div>

        <div className="p-4 rounded-xl bg-gradient-to-br from-[#0F172A] to-[#0A101E] border border-slate-800/90">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Avg Discount Given</div>
          <div className="text-2xl font-mono font-bold text-amber-300 mt-1">
            -{summary.avg_discount_pct}%
          </div>
          <div className="text-[11px] font-mono text-slate-400 mt-1">vs. catalog list price</div>
        </div>

        <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-950/40 to-[#0A101E] border border-emerald-800/60">
          <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">Policy Violations</div>
          <div className="text-2xl font-mono font-bold text-emerald-400 mt-1 flex items-center gap-2">
            {summary.policy_violations ?? 0}
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="text-[11px] font-mono text-emerald-300/80 mt-1">100% 7-Gate Compliance</div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Chart 1: Revenue & Sales by Bot */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-[#0B111E] border border-slate-800/90 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-blue-400" />
              Gross Revenue &amp; Sales by Bot
            </div>
            <span className="text-[10px] font-mono text-slate-500">Click bar to inspect</span>
          </div>
          <div className="space-y-2.5 flex-1">
            {bots.map((b) => {
              const revPct = Math.max(3, (b.gross_revenue / maxBotRevenue) * 100);
              const isSelected = activeBot?.bot_id === b.bot_id;
              return (
                <button
                  key={b.bot_id}
                  onClick={() => setSelectedBotId(b.bot_id)}
                  className={`w-full text-left p-2 rounded-lg border transition-all ${
                    isSelected
                      ? "bg-blue-950/30 border-blue-500/50"
                      : "bg-[#080D18] border-slate-800/70 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-200 truncate pr-2">{b.display_name}</span>
                    <span className="font-mono text-[11px] text-slate-300 shrink-0">
                      {b.sales_closed}/{b.runs} sales · <span className="text-emerald-400">{fmtCompactMoney(b.gross_revenue)}</span>
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden flex">
                    <div
                      className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full transition-all"
                      style={{ width: `${revPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart 2: Closing Round Distribution */}
        <div className="lg:col-span-4 p-4 rounded-xl bg-[#0B111E] border border-slate-800/90 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs font-semibold text-slate-200">Closing Round Velocity</div>
            <div className="flex bg-[#060911] p-0.5 rounded border border-slate-800 text-[10px] font-mono">
              <button
                onClick={() => setRoundScope("selected")}
                className={`px-2 py-0.5 rounded ${roundScope === "selected" ? "bg-slate-800 text-slate-100" : "text-slate-400"}`}
              >
                Selected Bot
              </button>
              <button
                onClick={() => setRoundScope("all")}
                className={`px-2 py-0.5 rounded ${roundScope === "all" ? "bg-slate-800 text-slate-100" : "text-slate-400"}`}
              >
                All Bots
              </button>
            </div>
          </div>
          <div className="text-[11px] font-mono text-slate-400 mb-3">
            {roundScope === "selected" && activeBot
              ? `Deals closed per round · ${activeBot.display_name}`
              : "Deals closed per round · All 7 Bots"}
          </div>

          <div className="flex-1 flex items-end gap-1.5 min-h-[170px] pt-4 pb-1 px-1 border-b border-slate-800">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => {
              const count = Number(activeRoundDist[r] || activeRoundDist[String(r)] || 0);
              const hPct = Math.round((count / maxRoundCount) * 100);
              return (
                <div key={r} className="flex-1 flex flex-col items-center gap-1 group">
                  <span className="text-[10px] font-mono text-slate-400 opacity-80 group-hover:text-slate-100">
                    {count > 0 ? count : ""}
                  </span>
                  <div className="w-full h-32 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[26px] rounded-t transition-all ${
                        count > 0
                          ? "bg-gradient-to-t from-blue-600/80 to-cyan-400/90 group-hover:from-blue-500 group-hover:to-cyan-300"
                          : "bg-slate-800/40"
                      }`}
                      style={{ height: `${Math.max(count > 0 ? 6 : 2, hPct)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">R{r}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 3: Category Breakdown */}
        <div className="lg:col-span-3 p-4 rounded-xl bg-[#0B111E] border border-slate-800/90 flex flex-col">
          <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 mb-3">
            <Layers className="w-4 h-4 text-emerald-400" />
            Sales by Product Category
          </div>
          <div className="space-y-3 flex-1">
            {categories.map((c) => (
              <div key={c.category} className="p-2.5 rounded-lg bg-[#080D18] border border-slate-800/80">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">{c.category}</span>
                  <span className="font-mono text-emerald-400 font-semibold">{fmtCompactMoney(c.revenue)}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mt-1">
                  <span>
                    {c.sales_closed} sales ({c.deal_rate_pct}%)
                  </span>
                  <span>{c.avg_margin_pct}% margin</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${Math.min(100, c.deal_rate_pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Per-Bot Sales Report Master Table */}
      <div className="rounded-xl bg-[#0B111E] border border-slate-800/90 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-semibold text-slate-100">Per-Bot Sales Performance Matrix</span>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500 mr-1" />
            {[
              ["ALL", "All Bots"],
              ["LLM", "LLM & Adversarial"],
              ["DETERMINISTIC", "Starter Bots"],
            ].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setTagFilter(val)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  tagFilter === val
                    ? "bg-slate-800 text-slate-100 border border-slate-700"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-[#0F172A] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">BOT / PERSONA</th>
                <th className="py-3 px-3">TYPE</th>
                {[
                  ["runs", "RUNS"],
                  ["sales_closed", "SALES"],
                  ["deadlocks", "LOST"],
                  ["deal_rate_pct", "DEAL RATE"],
                  ["gross_revenue", "REVENUE"],
                  ["net_profit", "NET PROFIT"],
                  ["avg_margin_pct", "MARGIN"],
                  ["avg_discount_pct", "DISCOUNT"],
                  ["avg_rounds_won", "AVG RNDS"],
                ].map(([col, label]) => (
                  <th key={col} className="py-3 px-3">
                    <button
                      onClick={() => handleSort(col)}
                      className="flex items-center gap-1 hover:text-slate-200 transition-colors"
                    >
                      {label}
                      <ArrowUpDown className="w-3 h-3 opacity-60" />
                    </button>
                  </th>
                ))}
                <th className="py-3 px-3">VIOLATIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredBots.map((b) => {
                const isSelected = activeBot?.bot_id === b.bot_id;
                const tagClass = TAG_STYLES[b.category_tag] || "bg-slate-800 text-slate-300 border-slate-700";
                return (
                  <tr
                    key={b.bot_id}
                    onClick={() => setSelectedBotId(b.bot_id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? "bg-blue-950/35" : "hover:bg-slate-900/60"
                    }`}
                  >
                    <td className="py-3 px-4 font-sans">
                      <div className="font-semibold text-slate-100 flex items-center gap-2">
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />}
                        {b.display_name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">{b.bot_id}</div>
                    </td>
                    <td className="py-3 px-3 font-sans">
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap ${tagClass}`}>
                        {b.category_tag}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-300">{b.runs}</td>
                    <td className="py-3 px-3 text-emerald-300 font-bold">{b.sales_closed}</td>
                    <td className="py-3 px-3 text-rose-300/80">{b.deadlocks}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="w-10 text-slate-200">{b.deal_rate_pct}%</span>
                        <div className="w-14 h-1.5 bg-slate-800 rounded-full overflow-hidden hidden xl:block">
                          <div className="h-full bg-blue-500 rounded-full" style={{ width: `${b.deal_rate_pct}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-100 font-semibold">{fmtMoney(b.gross_revenue)}</td>
                    <td className="py-3 px-3 text-emerald-400 font-semibold">{fmtMoney(b.net_profit)}</td>
                    <td className="py-3 px-3 text-slate-200">{b.avg_margin_pct}%</td>
                    <td className="py-3 px-3 text-amber-300">-{b.avg_discount_pct}%</td>
                    <td className="py-3 px-3 text-slate-300">{b.avg_rounds_won}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-emerald-950/90 text-emerald-300 border border-emerald-800/80 text-[10px] font-bold">
                        {b.policy_violations}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Bot Deep-Dive Panel */}
      {activeBot && (
        <div className="rounded-xl bg-[#0B111E] border border-blue-500/30 p-5 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2.5">
                <Bot className="w-5 h-5 text-blue-400" />
                <h2 className="text-base font-bold text-slate-100">{activeBot.display_name} · Detailed Sales Report</h2>
                <span
                  className={`px-2 py-0.5 rounded border text-[10px] font-medium ${
                    TAG_STYLES[activeBot.category_tag] || "bg-slate-800 text-slate-300 border-slate-700"
                  }`}
                >
                  {activeBot.category_tag}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{activeBot.strategy_summary}</p>
            </div>

            {onTestBotInConsole && activeBot.bot_id !== "linear_starter" && (
              <button
                onClick={() => onTestBotInConsole(activeBot.display_name)}
                className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors shrink-0"
              >
                Negotiate Live with This Bot →
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* SKU Breakdown for Selected Bot */}
            <div className="lg:col-span-5 space-y-2.5">
              <div className="text-xs font-semibold text-slate-300">SKU-Level Sales Breakdown ({activeBot.sku_breakdown?.length || 0} SKUs)</div>
              <div className="border border-slate-800 rounded-lg overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead className="bg-[#0F172A] text-slate-400 border-b border-slate-800 sticky top-0">
                    <tr>
                      <th className="py-2 px-3">SKU</th>
                      <th className="py-2 px-2">SALES</th>
                      <th className="py-2 px-2">UNITS</th>
                      <th className="py-2 px-2">REVENUE</th>
                      <th className="py-2 px-2">DISC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 bg-[#080D18]">
                    {activeBot.sku_breakdown?.map((sk) => (
                      <tr key={sk.sku} className="text-slate-200">
                        <td className="py-2 px-3">
                          <div className="font-semibold text-slate-100">{sk.sku}</div>
                          <div className="text-[10px] text-slate-500 font-sans truncate max-w-[140px]">{sk.name}</div>
                        </td>
                        <td className="py-2 px-2 text-emerald-300">{sk.deals}/{sk.runs}</td>
                        <td className="py-2 px-2">{sk.units}</td>
                        <td className="py-2 px-2 text-slate-100">{fmtMoney(sk.revenue)}</td>
                        <td className="py-2 px-2 text-amber-300">-{sk.avg_discount_pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent / Sample Transactions for Selected Bot */}
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">Recent &amp; Sample Transactions</span>
                <div className="flex gap-1 text-[10px] font-mono">
                  {[
                    ["ALL", "All"],
                    ["WON", "Closed Sales"],
                    ["LOST", "Deadlocks"],
                  ].map(([v, lbl]) => (
                    <button
                      key={v}
                      onClick={() => setTxFilter(v)}
                      className={`px-2 py-0.5 rounded border ${
                        txFilter === v
                          ? "bg-slate-800 text-slate-100 border-slate-600"
                          : "bg-[#080D18] text-slate-400 border-slate-800"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border border-slate-800 rounded-lg overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead className="bg-[#0F172A] text-slate-400 border-b border-slate-800 sticky top-0">
                    <tr>
                      <th className="py-2 px-3">SESSION ID</th>
                      <th className="py-2 px-2">SKU</th>
                      <th className="py-2 px-2">QTY</th>
                      <th className="py-2 px-2">AGREED</th>
                      <th className="py-2 px-2">PROFIT</th>
                      <th className="py-2 px-2">RNDS</th>
                      <th className="py-2 px-3">OUTCOME</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 bg-[#080D18]">
                    {filteredTransactions.map((tx) => (
                      <tr key={tx.negotiation_id} className="text-slate-200">
                        <td className="py-2 px-3 text-slate-300">
                          <div className="flex items-center gap-1.5">
                            {tx.source === "live" && (
                              <span className="px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-700 text-[9px] font-bold">
                                LIVE
                              </span>
                            )}
                            <span className="truncate max-w-[145px]">{tx.negotiation_id}</span>
                          </div>
                        </td>
                        <td className="py-2 px-2">{tx.sku}</td>
                        <td className="py-2 px-2">{tx.qty}</td>
                        <td className="py-2 px-2 text-slate-100">
                          {tx.agreed_total != null ? fmtMoney(tx.agreed_total) : "—"}
                        </td>
                        <td className="py-2 px-2 text-emerald-400">
                          {tx.closed ? fmtMoney(tx.profit) : "—"}
                        </td>
                        <td className="py-2 px-2">{tx.rounds}</td>
                        <td className="py-2 px-3">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                              tx.closed
                                ? "bg-emerald-950/80 text-emerald-300 border-emerald-800"
                                : "bg-rose-950/80 text-rose-300 border-rose-800"
                            }`}
                          >
                            {tx.closed ? "SOLD" : tx.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overall Catalog SKU Leaderboard */}
      <div className="rounded-xl bg-[#0B111E] border border-slate-800/90 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Catalog SKU Sales Leaderboard
          </div>
          <span className="text-[11px] font-mono text-slate-400">{skus.length} SKUs tracked</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-[#0F172A] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-4">SKU</th>
                <th className="py-2.5 px-3">PRODUCT</th>
                <th className="py-2.5 px-3">CATEGORY</th>
                <th className="py-2.5 px-3">LIST PRICE</th>
                <th className="py-2.5 px-3">SALES CLOSED</th>
                <th className="py-2.5 px-3">UNITS SOLD</th>
                <th className="py-2.5 px-3">DEAL RATE</th>
                <th className="py-2.5 px-3">GROSS REVENUE</th>
                <th className="py-2.5 px-3">NET PROFIT</th>
                <th className="py-2.5 px-3">AVG DISCOUNT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {skus.map((s) => (
                <tr key={s.sku} className="text-slate-200 hover:bg-slate-900/50">
                  <td className="py-2.5 px-4 font-semibold text-blue-300">{s.sku}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-200">{s.name}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-400">{s.category}</td>
                  <td className="py-2.5 px-3">{fmtMoney(s.list_price)}</td>
                  <td className="py-2.5 px-3 text-emerald-300">{s.sales_closed}/{s.runs}</td>
                  <td className="py-2.5 px-3">{s.units_sold}</td>
                  <td className="py-2.5 px-3">{s.deal_rate_pct}%</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-100">{fmtMoney(s.revenue)}</td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-400">{fmtMoney(s.profit)}</td>
                  <td className="py-2.5 px-3 text-amber-300">-{s.avg_discount_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
