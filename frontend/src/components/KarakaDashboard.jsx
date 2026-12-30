// frontend/src/components/KarakaDashboard.jsx

import React, { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function KarakaDashboard() {
  const [karakas, setKarakas] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/karakas", { method: 'POST' })
      .then(res => res.json())
      .then(data => {
        setKarakas(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error fetching karakas:", err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading Jaimini Karakas...</div>;
  }

  if (!karakas) {
    return <div className="p-8 text-center text-red-500">Failed to load data.</div>;
  }

  return (
    <div className="h-[calc(100vh-92px)] w-full max-w-full mx-auto bg-white p-3 rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col gap-2">
      <div className="shrink-0 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-1.5">
        <h1 className="text-xl font-serif italic uppercase font-black text-indigo-900 leading-none">
          7 Karaka Report
        </h1>
        <p className="text-xs text-indigo-700 italic">
          Jaimini analysis indicating strong karmic evolution across soul destiny and life path.
        </p>
      </div>

      {/* Chart Section (48% height) */}
      <div className="flex-[48] min-h-0 bg-slate-50/70 px-3 py-2 rounded-xl border border-slate-200 flex flex-col overflow-hidden">
        <h2 className="shrink-0 text-sm font-bold text-slate-800 mb-1">Illustrative 7 Karaka Planetary Ranking</h2>
        <div className="flex-1 min-h-0 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={Object.entries(karakas).map(([karaka, data]) => ({
                planet: data.planet,
                degree: data.degree,
                karaka: karaka
              }))}
              margin={{ top: 5, right: 20, left: 30, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} vertical={true} />
              <XAxis type="number" domain={[0, 32]} ticks={[0, 8, 16, 24, 32]} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="planet" tick={{ fontSize: 11 }} />
              <Tooltip formatter={(value) => `${value}°`} />
              <Bar dataKey="degree" fill="#4dabf5" radius={[0, 4, 4, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 7 Karaka Cards (52% height, 4-column grid -> 2 crisp rows) */}
      <div className="flex-[52] min-h-0 grid grid-cols-2 md:grid-cols-4 gap-2 overflow-hidden">
        {Object.entries(karakas).map(([name, data]) => (
          <div
            key={name}
            className="border border-indigo-200 rounded-xl p-3 bg-gradient-to-br from-indigo-50 to-white shadow-2xs flex flex-col justify-center overflow-hidden"
          >
            <h2 className="text-xs font-black text-indigo-900 mb-1 uppercase tracking-wide truncate">
              {name}
            </h2>
            <div className="text-xs text-slate-700">
              Planet: <span className="font-bold text-slate-900">{data.planet}</span>
            </div>
            <div className="text-xs text-slate-700">
              Degree: <span className="font-bold text-amber-600">{data.degree}°</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
