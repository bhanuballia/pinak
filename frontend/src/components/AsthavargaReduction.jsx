import React, { useState } from 'react';
import AshtakavargaChart from './AshtakavargaChart';

const PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Ascendant"];

const PLANET_COLORS = {
  Sun: "#dc2626",
  Moon: "#111827",
  Mars: "#ef4444",
  Mercury: "#16a34a",
  Jupiter: "#d97706",
  Venus: "#db2777",
  Saturn: "#2563eb",
  Ascendant: "#000000"
};

export default function AsthavargaReduction({ data }) {
  const [selectedPlanet, setSelectedPlanet] = useState("Sun");
  const reductions = data?.av_reductions;
  
  if (!reductions || Object.keys(reductions).length === 0) {
    return <div className="p-10 flex items-center justify-center text-red-800 font-serif font-bold text-xl">Loading or Reductions not available...</div>;
  }

  const getPlanetNameDisplay = (p) => {
    if (p === "Ascendant") return "Lagna";
    return p;
  };

  const getHousesData = (chartDataObj) => {
    if (!data?.av_reductions || !chartDataObj) return [];
    const ascSign = data?.chart?.ascendant_sign_index || 0;
    const housesData = [];
    for (let i = 0; i < 12; i++) {
      const signIndex = (ascSign + i) % 12;
      housesData.push({
        house: i + 1,
        signIndex: signIndex,
        points: chartDataObj[signIndex] || 0
      });
    }
    return housesData;
  };

  const activePlanet = reductions[selectedPlanet] ? selectedPlanet : PLANETS.find(p => reductions[p]) || "Sun";
  const activeRes = reductions[activePlanet];

  return (
    <div className="h-screen max-h-full w-full overflow-hidden bg-slate-50 p-3 font-sans flex flex-col gap-2.5">
      {/* Compact Header & Planet Selector Pills */}
      <header className="shrink-0 bg-white rounded-xl border border-slate-200 shadow-xs px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm md:text-base font-black text-slate-900 uppercase tracking-wide leading-tight">
            🔻 Ashtakavarga Reductions (Trikona & Ekadhipatya)
          </h2>
          <p className="text-[10px] text-slate-500">
            Select any planet to inspect its 3-stage Bindu reduction and Pinda totals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {PLANETS.map((planet) => {
            if (!reductions[planet]) return null;
            const isSelected = activePlanet === planet;
            return (
              <button
                key={planet}
                type="button"
                onClick={() => setSelectedPlanet(planet)}
                className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-900 !text-white border-indigo-900 shadow-xs'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-indigo-50'
                }`}
              >
                {getPlanetNameDisplay(planet)}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main 3-Stage Side-by-Side Reduction Charts */}
      {activeRes && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-3 overflow-hidden">
          <div className="min-h-0 h-full bg-white rounded-2xl border-2 border-indigo-200 shadow-sm p-2.5 flex flex-col overflow-hidden">
            <div className="shrink-0 flex items-center justify-between px-1 mb-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-indigo-950">1. Before Reduction</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200" style={{ color: PLANET_COLORS[activePlanet] }}>
                {getPlanetNameDisplay(activePlanet)}
              </span>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <AshtakavargaChart title="" housesData={getHousesData(activeRes.before)} hideHeader={true} scaleText={1.15} />
            </div>
          </div>

          <div className="min-h-0 h-full bg-white rounded-2xl border-2 border-amber-300 shadow-sm p-2.5 flex flex-col overflow-hidden">
            <div className="shrink-0 flex items-center justify-between px-1 mb-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-amber-950">2. Trikona Reduction</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                Trine Adjusted
              </span>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <AshtakavargaChart title="" housesData={getHousesData(activeRes.trikona)} hideHeader={true} scaleText={1.15} />
            </div>
          </div>

          <div className="min-h-0 h-full bg-white rounded-2xl border-2 border-emerald-300 shadow-sm p-2.5 flex flex-col overflow-hidden">
            <div className="shrink-0 flex items-center justify-between px-1 mb-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-950">3. Ekadhipatya Reduction</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                Final Shodita
              </span>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <AshtakavargaChart title="" housesData={getHousesData(activeRes.ekadhipatya)} hideHeader={true} scaleText={1.15} />
            </div>
          </div>
        </div>
      )}

      {/* Bottom Pinda Summary Strip */}
      <div className="shrink-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5">
        {/* Selected Planet Pinda Cards */}
        {activeRes && (
          <div className="lg:col-span-4 bg-indigo-950 text-white rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-sm">
            <div>
              <div className="text-[9px] uppercase font-bold text-indigo-300 tracking-widest">Selected Planet</div>
              <div className="text-sm font-black uppercase">{getPlanetNameDisplay(activePlanet)}</div>
            </div>
            <div className="flex items-center gap-3 text-center">
              <div>
                <div className="text-[9px] uppercase text-indigo-300 font-bold">Rashi</div>
                <div className="text-sm font-mono font-black">{activeRes.rashi_pinda}</div>
              </div>
              <div className="w-px h-6 bg-indigo-700"></div>
              <div>
                <div className="text-[9px] uppercase text-indigo-300 font-bold">Graha</div>
                <div className="text-sm font-mono font-black">{activeRes.graha_pinda}</div>
              </div>
              <div className="w-px h-6 bg-indigo-700"></div>
              <div>
                <div className="text-[9px] uppercase text-amber-300 font-bold">Sodhya</div>
                <div className="text-base font-mono font-black text-amber-300">{activeRes.sodhya_pinda}</div>
              </div>
            </div>
          </div>
        )}

        {/* All 8 Planets Sodhya Pinda Quick Strip */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 px-3 py-2 grid grid-cols-4 sm:grid-cols-8 gap-1.5">
          {PLANETS.map((planet) => {
            const res = reductions[planet];
            if (!res) return null;
            const isSelected = activePlanet === planet;
            return (
              <button
                key={planet}
                type="button"
                onClick={() => setSelectedPlanet(planet)}
                className={`p-1.5 rounded-lg border text-center transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-[10px] font-black uppercase leading-none" style={{ color: PLANET_COLORS[planet] }}>
                  {getPlanetNameDisplay(planet).substring(0, 3)}
                </div>
                <div className="text-xs font-mono font-black text-slate-900 mt-1 leading-none">
                  {res.sodhya_pinda}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
