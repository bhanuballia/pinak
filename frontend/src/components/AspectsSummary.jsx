import React, { useState } from 'react';
import SphutaDrishtiViewer from './SphutaDrishtiViewer';

const PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

const PLANET_COLORS = {
  Sun: "#dc2626",
  Moon: "#111827",
  Mars: "#ef4444",
  Mercury: "#16a34a",
  Jupiter: "#d97706",
  Venus: "#db2777",
  Saturn: "#2563eb",
  Rahu: "#4b5563",
  Ketu: "#92400e"
};

const formatDegree = (lon) => {
  if (typeof lon !== 'number') return "00:00";
  const signDeg = lon % 30;
  const d = Math.floor(signDeg);
  const m = Math.floor((signDeg - d) * 60);
  return `${d.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

// Formats a degree as total degree "XXX:MM" or just XXX:MM
const formatTotalDegree = (lon) => {
  if (typeof lon !== 'number') return "000:00";
  const d = Math.floor(lon);
  const m = Math.floor((lon - d) * 60);
  return `${d.toString().padStart(3, '0')}:${m.toString().padStart(2, '0')}`;
};

export default function AspectsSummary({ data }) {
  const [activeTab, setActiveTab] = useState('tables'); // 'tables' | 'heatmap'
  const aspects = data?.aspects_data;
  if (!data) return null;

  return (
    <div className="h-screen max-h-full w-full overflow-hidden bg-slate-50 p-2.5 md:p-3 font-sans flex flex-col gap-2.5">
      {/* Compact Header & Tab Bar */}
      <header className="shrink-0 bg-white rounded-xl border border-red-200 shadow-xs px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base md:text-lg font-black text-red-900 uppercase tracking-wide leading-tight">
            👁️ Aspects Summary — Planets, Bhavas & Sphuta Drishti
          </h2>
          <p className="text-[16px] text-black">
            Parashari Virupa Aspects on Planets & Houses + Sphuta Drishti Matrix
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: 'tables', label: '📊 Planets & Bhavas Tables' },
            { id: 'heatmap', label: '🔥 Sphuta Drishti Heatmap' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wide transition-all cursor-pointer ${activeTab === tab.id
                ? 'bg-red-800 !text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-red-50 border border-slate-200'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Single-Screen Workspace */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'tables' && aspects && (
          <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-2.5 overflow-hidden">
            {/* Left 6 Cols: Aspects on Planets */}
            <div className="lg:col-span-6 min-h-0 bg-white rounded-xl border border-red-200 shadow-xs flex flex-col overflow-hidden">
              <div className="shrink-0 bg-red-800 text-white px-3 py-1.5 text-xs font-black uppercase tracking-wider text-center">
                Aspects on Planets (9 Grahas)
              </div>
              <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
                <table className="w-full text-[14px] border-collapse text-center">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-[#fef3c7] border-b border-red-800 text-red-950">
                      <th rowSpan="2" className="py-1 px-1.5 text-left border-b-2 border-red-800 font-black">Planet</th>
                      <th rowSpan="2" className="py-1 px-1 border-b-2 border-red-800 font-bold">Deg</th>
                      <th colSpan="9" className="py-1 px-1 border-b border-red-300 font-black uppercase text-[10px]">Aspecting Planets</th>
                    </tr>
                    <tr className="bg-[#fef3c7] border-b-2 border-red-800">
                      {PLANETS.map(p => (
                        <th key={p} className="py-1 px-1 font-black text-[12px]" style={{ color: PLANET_COLORS[p] }}>
                          {p.substring(0, 2)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-red-100">
                    {aspects.planets.map((row) => (
                      <tr key={row.aspected} className="hover:bg-amber-50/60">
                        <td className="py-1.5 px-1.5 text-left font-black whitespace-nowrap" style={{ color: PLANET_COLORS[row.aspected] }}>
                          {row.aspected}
                        </td>
                        <td className="py-1.5 px-1 font-mono text-[14px] text-slate-900">{formatTotalDegree(row.lon)}</td>
                        {PLANETS.map(p => {
                          const aspect = row.aspects[p];
                          if (!aspect || aspect.virupa === 0) {
                            return <td key={p} className="py-1.5 px-1 text-slate-900">-</td>;
                          }
                          return (
                            <td key={p} className="py-1.5 px-1 leading-tight">
                              {aspect.fraction && aspect.fraction !== "-" ? (
                                <div>
                                  <div className="font-bold text-slate-800">{aspect.fraction}</div>
                                  <div className="text-[12px] text-slate-900">({aspect.virupa})</div>
                                </div>
                              ) : (
                                <span className="font-mono font-bold text-slate-800">{aspect.virupa}</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right 6 Cols: Aspects on Bhavas */}
            <div className="lg:col-span-6 min-h-0 bg-white rounded-xl border border-red-200 shadow-xs flex flex-col overflow-hidden">
              <div className="shrink-0 bg-red-800 text-white px-3 py-1.5 text-xs font-black uppercase tracking-wider text-center">
                Aspects on Bhavas (12 Houses)
              </div>
              <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
                <table className="w-full text-[14px] border-collapse text-center">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-[#fef3c7] border-b border-red-800 text-red-950">
                      <th rowSpan="2" className="py-1 px-1.5 text-left border-b-2 border-red-800 font-black">Bhava</th>
                      <th rowSpan="2" className="py-1 px-1 border-b-2 border-red-800 font-bold">Deg</th>
                      <th colSpan="9" className="py-1 px-1 border-b border-red-300 font-black uppercase text-[10px]">Aspecting Planets</th>
                    </tr>
                    <tr className="bg-[#fef3c7] border-b-2 border-red-800">
                      {PLANETS.map(p => (
                        <th key={p} className="py-1 px-1 font-black text-[14px]" style={{ color: PLANET_COLORS[p] }}>
                          {p.substring(0, 2)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {aspects.bhavas.map((row) => (
                      <tr key={row.aspected} className="hover:bg-amber-50/60">
                        <td className="py-1 px-1.5 text-left font-bold text-slate-800 whitespace-nowrap">{row.aspected}</td>
                        <td className="py-1 px-1 font-mono text-[14px] text-slate-900">{formatTotalDegree(row.lon)}</td>
                        {PLANETS.map(p => {
                          const aspect = row.aspects[p];
                          if (!aspect || aspect.virupa === 0) {
                            return <td key={p} className="py-1 px-1 text-slate-900">-</td>;
                          }
                          return (
                            <td key={p} className="py-1 px-1 font-mono font-bold text-slate-900">
                              {aspect.virupa}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'heatmap' && (
          <div className="h-full overflow-y-auto custom-scrollbar bg-white rounded-xl border border-slate-200 p-3">
            <SphutaDrishtiViewer
              sphutaDrishtiData={data?.sphuta_drishti}
              planetPositions={data?.planet_positions || data?.chart?.planet_positions}
            />
          </div>
        )}
      </div>
    </div>
  );
}
