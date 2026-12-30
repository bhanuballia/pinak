import React, { useState } from "react";

const PLANET_DATA = {
  "Sun": { color: "#ef4444", hindi: "Surya", min: 5.0, icon: "☀️", bg: "bg-red-50", text: "text-red-800" },
  "Moon": { color: "#475569", hindi: "Chandra", min: 6.0, icon: "🌙", bg: "bg-slate-50", text: "text-slate-800" },
  "Mars": { color: "#dc2626", hindi: "Mangal", min: 5.0, icon: "⚔️", bg: "bg-red-50", text: "text-red-900" },
  "Mercury": { color: "#16a34a", hindi: "Budha", min: 7.0, icon: "🌱", bg: "bg-emerald-50", text: "text-emerald-800" },
  "Jupiter": { color: "#d97706", hindi: "Guru", min: 6.5, icon: "☸️", bg: "bg-amber-50", text: "text-amber-800" },
  "Venus": { color: "#db2777", hindi: "Shukra", min: 5.5, icon: "💎", bg: "bg-pink-50", text: "text-pink-800" },
  "Saturn": { color: "#4338ca", hindi: "Shani", min: 5.0, icon: "🪐", bg: "bg-indigo-50", text: "text-indigo-800" }
};

const ABBREV = { Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa" };

const MiniSvgChart = ({ title, data, dataKey, forceMin, forceMax, step = 10 }) => {
  const chartHeight = 160;
  const chartWidth = 240;
  const margin = { top: 20, right: 10, bottom: 40, left: 35 };
  const innerWidth = chartWidth - margin.left - margin.right;
  const innerHeight = chartHeight - margin.top - margin.bottom;

  let calcMin = Math.min(...data.map(d => d[dataKey] || 0));
  let calcMax = Math.max(...data.map(d => d[dataKey] || 0));

  let yMin = forceMin !== undefined ? forceMin : Math.max(0, Math.floor(calcMin / 10) * 10 - 10);
  let yMax = forceMax !== undefined ? forceMax : Math.ceil(calcMax / 10) * 10 + 10;

  if (forceMin === undefined && forceMax === undefined && (yMax - yMin) > 100) {
    step = 20;
    if ((yMax - yMin) > 200) step = 50;
  }

  const ticks = [];
  for (let i = yMin; i <= yMax; i += step) {
    ticks.push(i);
  }
  if (ticks[ticks.length - 1] < yMax) ticks.push(yMax);

  const getY = (val) => {
    const v = Math.max(yMin, Math.min(yMax, val));
    return innerHeight - ((v - yMin) / (yMax - yMin)) * innerHeight;
  };

  const barWidth = innerWidth / data.length * 0.7;
  const spacing = innerWidth / data.length;

  return (
    <div className="bg-white flex flex-col items-center justify-center pt-2 pb-1 w-full h-full">
      <div className="text-[11px] font-bold text-gray-600 mb-2 font-sans tracking-tight">{title}</div>
      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto overflow-visible">
        <g transform={`translate(${margin.left}, ${margin.top})`}>
          {/* Grid lines and Y-axis labels */}
          {ticks.map((tick, i) => {
            const y = getY(tick);
            return (
              <g key={`y-${i}`}>
                <text x="-6" y={y} dominantBaseline="middle" textAnchor="end" className="text-[9px] fill-gray-500 font-sans">
                  {tick}
                </text>
                <line x1="0" y1={y} x2={innerWidth} y2={y} stroke="#e5e7eb" strokeWidth="1" />
              </g>
            );
          })}

          {/* Axes */}
          <line x1="0" y1="0" x2="0" y2={innerHeight} stroke="#e5e7eb" strokeWidth="1.5" />
          <line x1="0" y1={getY(0)} x2={innerWidth} y2={getY(0)} stroke="#e5e7eb" strokeWidth="1.5" />

          {/* Bars and X-axis labels */}
          {data.map((d, i) => {
            const val = d[dataKey] || 0;
            const x = i * spacing + (spacing - barWidth) / 2;
            const y = val >= 0 ? getY(val) : getY(0);
            const height = Math.abs(getY(val) - getY(0));

            return (
              <g key={`x-${i}`}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(height, 1)}
                  fill="#a7b8ff"
                />
                <text
                  x={i * spacing + spacing / 2}
                  y={innerHeight + 14}
                  textAnchor="end"
                  transform={`rotate(-25, ${i * spacing + spacing / 2}, ${innerHeight + 14})`}
                  className="text-[9px] fill-gray-600 font-sans"
                >
                  {d.name}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};

const ShadbalaChart = ({ data, title, onlyRatio = false }) => {
  const [activeTab, setActiveTab] = useState("overview"); // "overview", "breakdown", "table"

  if (!data || !data.planets) return <div className="p-6 text-center text-xs text-gray-400 italic font-serif">Awaiting Shad Bala Computations...</div>;

  const planets = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
  const scores = planets.map(p => {
    const pData = data.planets[p] || {};
    const config = PLANET_DATA[p];
    let total = pData.total || 0;

    const percent = Math.min((total / 10) * 100, 100);
    const isSufficient = total >= config.min;

    return {
      name: p,
      ...config,
      total,
      percent,
      isSufficient,
      sthana: pData.sthana || 0,
      dig: pData.dig || 0,
      kala: pData.kala || 0,
      cheshta: pData.cheshta || 0,
      naisargika: pData.naisargika || 0,
      drik: pData.drik || 0,
      ratio_data: pData.ratio_data || { actual: 0, required: 1, ratio: 0, percent: 0 }
    };
  });

  const maxVal = Math.max(...scores.map(s => s.total), 10);
  const avgMinFrac = scores.reduce((acc, s) => acc + s.min, 0) / scores.length / maxVal;
  const greenHeightPct = (1 - avgMinFrac) * 100;
  const redHeightPct = avgMinFrac * 100;

  const sufficientCount = scores.filter(s => s.isSufficient).length;
  const strongest = [...scores].sort((a, b) => b.total - a.total)[0];

  if (onlyRatio) {
    return (
      <div className="flex flex-col h-full bg-[#fdfbf7] font-serif overflow-hidden select-none border border-gray-300 shadow-inner">
        <div className="w-full text-center py-2 border-b bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 border-[#94a3b8] text-[#1e293b] font-serif font-black text-[13px] uppercase italic tracking-[0.15em] shadow-sm z-10 shrink-0">
          {title || "Relative Strength Ratio (BPHS)"}
        </div>
        <div className="flex-1 flex flex-col p-3 bg-[#fdfbf7]">
          <div className="relative w-full flex-1 border-2 border-black overflow-hidden shadow-sm">
            <div className="absolute inset-0 top-0 h-1/2 bg-[#009900]"></div>
            <div className="absolute inset-0 top-1/2 h-1/2 bg-[#ff0000]"></div>
            <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-black z-10"></div>
            <div className="absolute inset-0 flex flex-row items-end gap-3 mx-3">
              {scores.map((s) => {
                const ratio = s.ratio_data.ratio;
                const clampedRatio = Math.min(Math.max(ratio, 0), 2.0);
                const barHeightPct = (clampedRatio / 2.0) * 100;
                const PLANET_TEXT_COLORS = {
                  Sun: "#cc0000", Moon: "#333333", Mars: "#cc0000",
                  Mercury: "#006600", Jupiter: "#cc6600", Venus: "#cc00cc", Saturn: "#0000cc",
                };
                return (
                  <div
                    key={s.name}
                    className="relative flex-1 border-r border-black last:border-r-0 flex flex-col justify-end items-center"
                    style={{ height: `${barHeightPct}%`, backgroundColor: "#fffff0", borderTop: "1px solid #000" }}
                  >
                    <span className="text-[13px] font-bold font-serif leading-none mb-0.5" style={{ color: PLANET_TEXT_COLORS[s.name] || "#333" }}>
                      {ABBREV[s.name]}
                    </span>
                    <span className="text-[11px] font-serif leading-none mb-6 text-slate-900">
                      {ratio.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 font-sans overflow-hidden select-none border border-slate-200 rounded-2xl shadow-md">
      {/* Compact Header + Tabs */}
      <div className="shrink-0 bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-sm md:text-base font-black text-slate-900 uppercase tracking-wide">
            ⚡ {title || "Shad Bala Analysis • Power Index"}
          </h2>
          <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-black uppercase">
            Sufficient: {sufficientCount}/7
          </span>
          {strongest && (
            <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-black uppercase">
              Strongest: {strongest.icon} {strongest.name} ({strongest.total.toFixed(2)})
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: "overview", label: "📊 Strength & Ratio" },
            { id: "breakdown", label: "🔬 6-Fold Breakdown" },
            { id: "table", label: "📋 Matrix Table" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wide transition-all cursor-pointer ${
                activeTab === tab.id
                  ? "bg-indigo-900 !text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3">
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 h-full">
            {/* Left 5 Cols: Compact 7-Planet Potency Cards */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-2.5 flex flex-col gap-2">
              {scores.map(s => (
                <div key={s.name} className={`p-2 rounded-lg border border-slate-200/80 ${s.bg}`}>
                  <div className="flex justify-between items-center mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs p-1 bg-white/90 rounded-full border border-slate-200 leading-none">{s.icon}</span>
                      <div>
                        <span className="text-xs font-black text-slate-900 uppercase">{s.name}</span>
                        <span className="text-[10px] text-slate-500 italic ml-1.5">{s.hindi}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-mono font-black ${s.isSufficient ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {s.total.toFixed(2)} <span className="text-[10px] font-sans text-slate-500">/ {s.min}</span>
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${s.isSufficient ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                        {s.isSufficient ? 'Strong' : 'Weak'}
                      </span>
                    </div>
                  </div>
                  <div className="relative h-2 bg-slate-200/70 rounded-full overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 w-[2px] bg-red-500 z-20"
                      style={{ left: `${(s.min / 10) * 100}%` }}
                      title={`Required Minimum: ${s.min} Rupa`}
                    />
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${s.percent}%`, backgroundColor: s.color, opacity: 0.88 }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Right 7 Cols: Strength Bar Chart + BPHS Relative Ratio */}
            <div className="lg:col-span-7 flex flex-col gap-3">
              {/* Strength Chart */}
              <div className="bg-white rounded-xl border border-slate-200 p-3 flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-black text-slate-800 uppercase tracking-wider">Shad Bala • Rupa Strength Chart</span>
                  <div className="flex gap-3">
                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                      <span className="inline-block w-2.5 h-2.5 rounded-xs bg-emerald-500"></span>Sufficient
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-rose-700">
                      <span className="inline-block w-2.5 h-2.5 rounded-xs bg-rose-500"></span>Weak
                    </span>
                  </div>
                </div>
                <div className="relative w-full rounded-lg overflow-hidden border-2 border-indigo-200 flex-1 min-h-[190px]">
                  <div className="absolute left-0 right-0 top-0" style={{ height: `${greenHeightPct}%`, background: "#ecfdf5" }} />
                  <div className="absolute left-0 right-0 bottom-0" style={{ height: `${redHeightPct}%`, background: "#fef2f2" }} />
                  <div className="absolute left-0 right-0 h-[1.5px] bg-slate-400/70 z-10" style={{ top: `${greenHeightPct}%` }} />
                  <div className="absolute inset-0 flex items-end justify-around px-3 z-20">
                    {scores.map((s) => {
                      const barHeightPct = (s.total / maxVal) * 100;
                      const barColor = s.isSufficient
                        ? "linear-gradient(to top, #15803d 0%, #22c55e 65%, #4ade80 100%)"
                        : "linear-gradient(to top, #991b1b 0%, #ef4444 65%, #fca5a5 100%)";
                      return (
                        <div key={s.name} className="flex flex-col items-center justify-end h-full flex-1 min-w-0">
                          <div
                            className="w-full rounded-t-md"
                            style={{ maxWidth: "42px", height: `${barHeightPct}%`, background: barColor, border: `1px solid ${s.isSufficient ? "#16a34a" : "#dc2626"}` }}
                          />
                          <div className="text-center pt-1 pb-0.5">
                            <div className="text-[11px] font-black text-slate-900 leading-none">{ABBREV[s.name]}</div>
                            <div className="text-[10px] font-mono font-bold text-slate-700 leading-tight">{s.total.toFixed(1)}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Relative Strength Ratio (BPHS) */}
              <div className="bg-white rounded-xl border border-slate-200 p-3 flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-black text-slate-800 uppercase tracking-wider">Relative Strength Ratio (BPHS • 1.00 = Threshold)</span>
                </div>
                <div className="relative w-full border-2 border-slate-900 rounded-lg overflow-hidden flex-1 min-h-[180px]">
                  <div className="absolute inset-0 top-0 h-1/2 bg-[#009900]"></div>
                  <div className="absolute inset-0 top-1/2 h-1/2 bg-[#ff0000]"></div>
                  <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-black z-10"></div>
                  <div className="absolute inset-0 flex flex-row items-end gap-3 mx-3">
                    {scores.map((s) => {
                      const ratio = s.ratio_data.ratio;
                      const clampedRatio = Math.min(Math.max(ratio, 0), 2.0);
                      const barHeightPct = (clampedRatio / 2.0) * 100;
                      const PLANET_TEXT_COLORS = {
                        Sun: "#cc0000", Moon: "#333333", Mars: "#cc0000",
                        Mercury: "#006600", Jupiter: "#cc6600", Venus: "#cc00cc", Saturn: "#0000cc",
                      };
                      return (
                        <div
                          key={s.name}
                          className="relative flex-1 border-r border-black last:border-r-0 flex flex-col justify-end items-center"
                          style={{ height: `${barHeightPct}%`, backgroundColor: "#fffff0", borderTop: "1px solid #000" }}
                        >
                          <span className="text-[11px] font-black font-serif leading-none mb-0.5" style={{ color: PLANET_TEXT_COLORS[s.name] || "#333" }}>
                            {ABBREV[s.name]}
                          </span>
                          <span className="text-[10px] font-mono font-bold leading-none mb-2 text-slate-900">
                            {ratio.toFixed(2)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "breakdown" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="bg-white rounded-xl border border-slate-200 p-2"><MiniSvgChart title="Sthaana Bala (Virupas)" data={scores} dataKey="sthana" forceMin={0} forceMax={250} step={50} /></div>
            <div className="bg-white rounded-xl border border-slate-200 p-2"><MiniSvgChart title="Dig Bala (Virupas)" data={scores} dataKey="dig" forceMin={0} forceMax={60} step={10} /></div>
            <div className="bg-white rounded-xl border border-slate-200 p-2"><MiniSvgChart title="Kala Bala (Virupas)" data={scores} dataKey="kala" forceMin={0} forceMax={300} step={50} /></div>
            <div className="bg-white rounded-xl border border-slate-200 p-2"><MiniSvgChart title="Cheshta Bala (Virupas)" data={scores} dataKey="cheshta" forceMin={0} forceMax={60} step={10} /></div>
            <div className="bg-white rounded-xl border border-slate-200 p-2"><MiniSvgChart title="Naisargika Bala (Virupas)" data={scores} dataKey="naisargika" forceMin={0} forceMax={60} step={10} /></div>
            <div className="bg-white rounded-xl border border-slate-200 p-2"><MiniSvgChart title="Drik Bala (Virupas)" data={scores} dataKey="drik" forceMin={-60} forceMax={60} step={20} /></div>
          </div>
        )}

        {activeTab === "table" && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-indigo-950 text-white text-[10px] uppercase tracking-wider">
                  <th className="py-2.5 px-3">Planet</th>
                  <th className="py-2.5 px-2 text-right">Sthaana</th>
                  <th className="py-2.5 px-2 text-right">Dig</th>
                  <th className="py-2.5 px-2 text-right">Kala</th>
                  <th className="py-2.5 px-2 text-right">Cheshta</th>
                  <th className="py-2.5 px-2 text-right">Naisargika</th>
                  <th className="py-2.5 px-2 text-right">Drik</th>
                  <th className="py-2.5 px-3 text-right">Total (Rupa)</th>
                  <th className="py-2.5 px-2 text-right">Req.</th>
                  <th className="py-2.5 px-2 text-right">Ratio</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scores.map((s) => (
                  <tr key={s.name} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-black text-slate-900 whitespace-nowrap">{s.icon} {s.name}</td>
                    <td className="py-2 px-2 text-right font-mono">{s.sthana.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right font-mono">{s.dig.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right font-mono">{s.kala.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right font-mono">{s.cheshta.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right font-mono">{s.naisargika.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right font-mono">{s.drik.toFixed(1)}</td>
                    <td className="py-2 px-3 text-right font-mono font-black text-indigo-900">{s.total.toFixed(2)}</td>
                    <td className="py-2 px-2 text-right font-mono text-slate-500">{s.min.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right font-mono font-bold">{s.ratio_data.ratio.toFixed(2)}</td>
                    <td className="py-2 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${s.isSufficient ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                        {s.isSufficient ? 'Sufficient' : 'Weak'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slim Footer Note */}
      <div className="px-3 py-1.5 bg-white border-t border-slate-200 shrink-0 flex items-center gap-2 text-[10px] text-slate-500">
        <span className="w-1.5 h-1.5 bg-red-500 rounded-full shrink-0"></span>
        <span>
          <strong className="text-slate-700 uppercase">Vedic Threshold:</strong> Planets above their minimum Rupa threshold (Ratio ≥ 1.00) fully manifest their results during Dasha periods.
        </span>
      </div>
    </div>
  );
};

export default ShadbalaChart;

