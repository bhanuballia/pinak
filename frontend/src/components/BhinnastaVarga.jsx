import React, { useState, useEffect } from 'react';
import AshtakavargaChart from './AshtakavargaChart';

const PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Ascendant"];
const SOURCES = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon", "Ascendant"];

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

export default function BhinnastaVarga({ data }) {
  const [avData, setAvData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTablePlanet, setActiveTablePlanet] = useState(null);

  useEffect(() => {
    let birthDetails = null;
    if (data && data.basic_details) {
      const bd = data.basic_details;
      birthDetails = {
        date: bd.birth_date,
        time: bd.birth_time,
        lat: bd.lat,
        lon: bd.lon,
        tz_offset: (bd.tz_offset !== undefined && bd.tz_offset !== null && bd.tz_offset !== "") ? parseFloat(bd.tz_offset) : 5.5,
      };
    } else {
      try {
        const stored = localStorage.getItem('worksheetData');
        if (stored) {
          const parsed = JSON.parse(stored);
          const bd = parsed.basic_details;
          if (bd) {
            birthDetails = {
              date: bd.birth_date,
              time: bd.birth_time,
              lat: bd.lat,
              lon: bd.lon,
              tz_offset: (bd.tz_offset !== undefined && bd.tz_offset !== null && bd.tz_offset !== "") ? parseFloat(bd.tz_offset) : 5.5,
            };
          }
        }
      } catch (e) { }
    }

    if (!birthDetails) return;

    const fetchAshtakavarga = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/ashtakavarga', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(birthDetails),
        });
        if (res.ok) {
          const result = await res.json();
          setAvData(result);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAshtakavarga();
  }, [data]);

  if (loading || !avData) return <div className="p-10 flex items-center justify-center text-red-800 font-serif font-bold text-xl">Calculating Bhinnashtakavarga...</div>;

  const getSignIndex = (planet) => {
    if (planet === "Ascendant") {
      return data?.chart?.ascendant_sign_index || 0;
    }
    const lon = data?.chart?.planet_positions?.[planet]?.sidereal?.lon;
    if (typeof lon === 'number') {
      return Math.floor(lon / 30);
    }
    return 0;
  };

  const getPlanetNameDisplay = (p) => {
    if (p === "Ascendant") return "Lagna";
    return p;
  };

  const buildPlanetDetail = (planet) => {
    const breakdown = avData.bhinna_breakdown?.[planet];
    if (!breakdown) return null;
    const planetSignIndex = getSignIndex(planet);
    const signIndices = [];
    for (let i = 0; i < 12; i++) {
      signIndices.push((planetSignIndex + i) % 12);
    }
    const colTotals = signIndices.map((si) => {
      let sum = 0;
      SOURCES.forEach((src) => {
        sum += breakdown[si]?.[src] || 0;
      });
      return sum;
    });
    const rowTotals = {};
    SOURCES.forEach((src) => {
      let sum = 0;
      for (let i = 0; i < 12; i++) {
        sum += breakdown[i]?.[src] || 0;
      }
      rowTotals[src] = sum;
    });
    const grandTotal = Object.values(rowTotals).reduce((a, b) => a + b, 0);
    const housesData = avData.house_analytics.map((ha) => ({
      house: ha.house,
      signIndex: ha.sign_index,
      points: avData.bhinna[planet]?.[ha.sign_index] || 0,
    }));
    return { planet, breakdown, signIndices, colTotals, rowTotals, grandTotal, housesData };
  };

  const activeDetail = activeTablePlanet ? buildPlanetDetail(activeTablePlanet) : null;

  return (
    <div className="h-[calc(100vh-92px)] w-full max-w-full box-border overflow-hidden bg-white px-2 py-1 flex flex-col font-serif">
      {/* Compact Header */}
      <div className="shrink-0 flex items-center justify-between border-b-2 border-red-800 pb-1 mb-1.5 px-1">
        <div className="flex items-center gap-3">
          <h2 className="text-base md:text-lg font-bold text-red-800 leading-none">
            Ashtakavarga System — Bhinnashtakavarga
          </h2>
          <span className="hidden md:inline text-[14px] text-slate-900 font-sans">
            (Click any planet chart to view its  Bindu Table)
          </span>
        </div>
      </div>

      {/* 4 × 2 Single-Screen All-8-Charts Grid */}
      <div className="flex-1 min-h-0 w-full grid grid-cols-2 lg:grid-cols-4 grid-rows-2 gap-1.5 overflow-hidden">
        {PLANETS.map((planet) => {
          const detail = buildPlanetDetail(planet);
          if (!detail) return null;

          return (
            <div
              key={planet}
              onClick={() => setActiveTablePlanet(planet)}
              className="min-h-0 bg-[#fffdf7] border-2 border-blue-800/80 hover:border-red-700 rounded-lg p-1.5 flex flex-col overflow-hidden cursor-pointer shadow-xs transition group"
              title={`Click to view ${getPlanetNameDisplay(planet)} 8×12 Bindu Table`}
            >
              <div className="shrink-0 flex items-center justify-between px-1 pb-1 border-b border-blue-200">
                <h3 className="font-bold text-sm leading-none" style={{ color: PLANET_COLORS[planet] }}>
                  {getPlanetNameDisplay(planet)}
                </h3>
                <span className="text-[14px] font-sans font-bold text-slate-700 bg-amber-100 px-1.5 py-0.5 rounded">
                  Total: {detail.grandTotal} • Table ↗
                </span>
              </div>
              <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden p-0.5 [&_svg]:!max-w-full [&_svg]:!max-h-full">
                <AshtakavargaChart
                  title=""
                  housesData={detail.housesData}
                  defaultRect={true}
                  hideOuterFrame={true}
                  hideHeader={true}
                  scaleText={2.3}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* 8×12 Bindu Table Popup Modal */}
      {activeDetail && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveTablePlanet(null)}
        >
          <div
            className="bg-white border-2 border-red-800 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-red-800 text-white px-4 py-2.5 flex items-center justify-between">
              <h3 className="font-bold text-base">
                {getPlanetNameDisplay(activeDetail.planet)} — Bhinnashtakavarga Bindu Table (Total: {activeDetail.grandTotal})
              </h3>
              <button
                type="button"
                onClick={() => setActiveTablePlanet(null)}
                className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white font-sans text-xs font-bold uppercase cursor-pointer"
              >
                ✕ Close
              </button>
            </div>
            <div className="p-4 overflow-x-auto">
              <table className="w-full text-center text-sm border-2 border-black border-collapse">
                <thead>
                  <tr className="border-b-2 border-black bg-slate-100">
                    <td className="font-bold border-r-2 border-black text-left p-1.5 leading-tight">
                      {getPlanetNameDisplay(activeDetail.planet)} Sign
                    </td>
                    {activeDetail.signIndices.map((si) => (
                      <td key={si} className="p-1.5 font-bold">{si + 1}</td>
                    ))}
                    <td className="border-l-2 border-black p-1.5 font-bold">Tot</td>
                  </tr>
                </thead>
                <tbody>
                  {SOURCES.map((src) => (
                    <tr key={src} className="border-b border-slate-200">
                      <td className="border-r-2 border-black text-left p-1.5 font-semibold" style={{ color: PLANET_COLORS[src] }}>
                        {getPlanetNameDisplay(src)}
                      </td>
                      {activeDetail.signIndices.map((si) => (
                        <td key={si} className="p-1.5">{activeDetail.breakdown[si]?.[src] || 0}</td>
                      ))}
                      <td className="border-l-2 border-black p-1.5 font-bold">{activeDetail.rowTotals[src]}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-black font-bold bg-amber-50">
                    <td className="border-r-2 border-black text-left p-1.5">Totals</td>
                    {activeDetail.colTotals.map((tot, idx) => (
                      <td key={idx} className="p-1.5">{tot}</td>
                    ))}
                    <td className="border-l-2 border-black p-1.5">{activeDetail.grandTotal}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
