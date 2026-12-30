import React, { useState } from 'react';

const YOGINI_COLORS = {
  Mangala: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', planet: 'Mo' },
  Pingala: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', planet: 'Su' },
  Dhanya: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', planet: 'Ju' },
  Bhramari: { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200', planet: 'Ma' },
  Bhadrika: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', planet: 'Me' },
  Ulka: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', planet: 'Sa' },
  Siddha: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', planet: 'Ve' },
  Sankata: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', planet: 'Ra' },
};

const jdToDateString = (jd) => {
  if (!jd) return '';
  const millis = (jd - 2440587.5) * 86400000;
  const d = new Date(millis);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
};

const getAgeString = (jd, birthJd) => {
  if (!jd || !birthJd) return '';
  const diffDays = jd - birthJd;
  if (diffDays < 0) return '0 yrs';

  const totalMonths = Math.round(diffDays / 30.436875);
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  if (years === 0 && months === 0) return '0 yrs';
  if (years === 0) return `${months}m`;
  if (months === 0) return `${years}y`;
  return `${years}y ${months}m`;
};

const YoginiTable = ({ data }) => {
  const [activeCycle, setActiveCycle] = useState(0);

  if (!data || !data.yogini || !Array.isArray(data.yogini) || data.yogini.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500 flex flex-col items-center justify-center h-full">
        <div className="animate-pulse">Calculating Yogini Dasha...</div>
      </div>
    );
  }

  // Group into 36-year cycles (8 Mahadashas per cycle)
  const cycles = [];
  for (let i = 0; i < data.yogini.length; i += 8) {
    cycles.push(data.yogini.slice(i, i + 8));
  }

  const todayJd = (Date.now() / 86400000) + 2440587.5;
  const activeMaha = data.yogini.find(m => todayJd >= m.start_jd && todayJd <= m.end_jd);
  const activeAntar = activeMaha?.antardashas?.find(a => todayJd >= a.start_jd && todayJd <= a.end_jd);

  const currentCycle = cycles[activeCycle] || cycles[0] || [];

  return (
    <div className="h-screen max-h-full w-full overflow-hidden bg-slate-50 p-2.5 font-sans flex flex-col gap-2">
      {/* Compact Header & Cycle Switcher */}
      <header className="shrink-0 bg-white rounded-xl border border-slate-200 shadow-xs px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-base md:text-lg font-black text-slate-900 flex items-center gap-2 leading-tight">
            <span className="w-7 h-7 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-sm border border-red-200">ॐ</span>
            Yogini Mahadasha
          </h2>
          {activeMaha && (
            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Active: <strong>{activeMaha.lord}{activeAntar ? ` → ${activeAntar.lord}` : ''}</strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {cycles.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveCycle(idx)}
              className={`px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wide transition-all cursor-pointer ${activeCycle === idx
                ? 'bg-indigo-900 !text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 border border-slate-200'
                }`}
            >
              Cycle {idx + 1} ({idx * 36}–{(idx + 1) * 36}y)
            </button>
          ))}
        </div>
      </header>

      {/* Full-Height 4x2 Grid of 8 Yogini Mahadashas */}
      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2 gap-2 overflow-hidden">
        {currentCycle.map((maha, idx) => {
          const colors = YOGINI_COLORS[maha.lord] || { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200', planet: '' };
          const isCurrent = todayJd >= maha.start_jd && todayJd <= maha.end_jd;

          return (
            <div
              key={`maha-${activeCycle}-${idx}`}
              className={`min-h-0 h-full rounded-xl border ${isCurrent ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-slate-200'} overflow-hidden shadow-xs bg-white flex flex-col`}
            >
              {/* Card Header */}
              <div className={`shrink-0 ${colors.bg} px-2.5 py-1.5 border-b border-slate-200/80`}>
                <div className="flex items-center justify-between gap-1">
                  <h3 className={`text-[14px] font-black ${colors.text} leading-tight`}>
                    {maha.lord} <span className="font-semibold opacity-75">({colors.planet})</span>
                  </h3>
                  <span className="text-[14px] font-black bg-white/80 text-slate-900 px-1.5 py-0.2 rounded border border-slate-200">
                    {maha.duration_years}y
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px] text-slate-700 font-semibold mt-0.5">
                  <span>Age {getAgeString(maha.start_jd, data.jd_ut)}–{getAgeString(maha.end_jd, data.jd_ut)}</span>
                  <span className="font-mono text-[12px] text-slate-600">{jdToDateString(maha.start_jd)} → {jdToDateString(maha.end_jd)}</span>
                </div>
              </div>

              {/* Antardasha Table */}
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
                <table className="w-full text-[12px] border-collapse">
                  <thead className="bg-slate-50 text-slate-500 sticky top-0">
                    <tr className="border-b border-slate-100">
                      <th className="px-2 py-0.5 text-left font-bold uppercase text-[12px]">Antar</th>
                      <th className="px-1.5 py-0.5 text-left font-bold uppercase text-[12px]">Start</th>
                      <th className="px-1.5 py-0.5 text-left font-bold uppercase text-[12px]">End</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {maha.antardashas?.map((antar, aidx) => {
                      const antarColors = YOGINI_COLORS[antar.lord] || { text: 'text-slate-900', planet: '' };
                      const isCurrentAntar = isCurrent && todayJd >= antar.start_jd && todayJd <= antar.end_jd;
                      return (
                        <tr key={`antar-${activeCycle}-${aidx}`} className={isCurrentAntar ? 'bg-emerald-50 font-bold' : 'hover:bg-slate-50'}>
                          <td className="px-2 py-0.5 whitespace-nowrap">
                            <span className="text-slate-900 font-semibold mr-1">{antar.lord.substring(0, 4)}</span>
                            <span className={`${antarColors.text} font-bold text-[12px]`}>{antarColors.planet}</span>
                          </td>
                          <td className="px-1.5 py-0.5 text-slate-900 font-mono text-[12px]">{jdToDateString(antar.start_jd)}</td>
                          <td className="px-1.5 py-0.5 text-slate-900 font-mono text-[12px]">{jdToDateString(antar.end_jd)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default YoginiTable;
