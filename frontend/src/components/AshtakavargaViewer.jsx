import React, { useState, useEffect } from 'react';
import AshtakavargaChart from './AshtakavargaChart';
import BhinnaTable from './BhinnaTable';
import SarvaChanchaChakra from './SarvaChanchaChakra';

const AshtakavargaViewer = ({ data: worksheetData, initialMode = 'summary', hideTabs = false, scaleText = 1.0 }) => {
  const [avData, setAvData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState(initialMode);
  const [selectedTablePlanet, setSelectedTablePlanet] = useState('Sun');
  const [zoomedChart, setZoomedChart] = useState(null);

  useEffect(() => {
    // Try to get birth details from the passed worksheetData prop first,
    // then fall back to localStorage (same pattern as other worksheet cells)
    let birthDetails = null;

    if (worksheetData && worksheetData.basic_details) {
      const bd = worksheetData.basic_details;
      birthDetails = {
        date: bd.birth_date,
        time: bd.birth_time,
        lat: bd.lat,
        lon: bd.lon,
        tz_offset: (bd.tz_offset !== undefined && bd.tz_offset !== null && bd.tz_offset !== "") ? parseFloat(bd.tz_offset) : 5.5,
      };
    } else {
      // Fallback: read from localStorage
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
      } catch (e) { /* ignore */ }
    }

    if (!birthDetails || !birthDetails.date || !birthDetails.lat) {
      setError('No birth data found. Please generate a report first.');
      return;
    }

    const fetchAshtakavarga = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/ashtakavarga', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(birthDetails),
        });

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`API error: ${errText}`);
        }

        const result = await res.json();
        setAvData(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAshtakavarga();
  }, [worksheetData]);

  if (loading) return <div className="p-10 flex items-center justify-center text-indigo-500 font-medium">Calculating Ashtakavarga...</div>;
  if (error) return <div className="p-10 text-red-500 font-medium">Error: {error}</div>;
  if (!avData) return <div className="p-10 text-gray-500">Loading...</div>;

  const TABLE_PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Ascendant'];

  return (
    <div className="flex flex-col h-full max-h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Compact Pinned Tab Bar */}
      {!hideTabs && (
        <div className="shrink-0 bg-white border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 shadow-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'summary', label: '📊 Summary & Analysis' },
              { id: 'charts', label: '💠 Bhinnashtakavarga Charts' },
              { id: 'tables', label: '📋 Detailed Tables' },
              { id: 'chakra', label: '☸️ Sarva Chancha Chakra' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wide transition-all cursor-pointer ${
                  viewMode === tab.id
                    ? 'bg-indigo-900 !text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-900">
            Sodhya Pinda: <strong className="font-black text-indigo-700">{avData.sodhya_pinda}</strong>
          </div>
        </div>
      )}

      {/* Single-Screen Main Content */}
      <div className="flex-1 min-h-0 overflow-hidden p-3">
        {viewMode === 'summary' && (
          <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
            {/* Left 4 Cols: Samudaya Bindus Heatmap + Sodhya Pinda */}
            <div className="lg:col-span-4 min-h-0 bg-white rounded-2xl border border-slate-200 shadow-xs p-3 flex flex-col justify-between gap-2.5 overflow-hidden">
              <div className="flex-1 min-h-0 flex flex-col">
                <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 shrink-0">
                  Samudaya Bindus (12 Signs)
                </h3>
                <div className="flex-1 min-h-0 grid grid-cols-3 grid-rows-4 gap-2">
                  {avData.visual_data.map((signData, idx) => {
                    const points = signData.points;
                    const colorClass =
                      points >= 30
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : points >= 25
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : 'bg-rose-50 border-rose-200 text-rose-700';

                    return (
                      <div key={idx} className={`p-1.5 rounded-xl border ${colorClass} flex flex-col items-center justify-center`}>
                        <div className="text-[9px] font-black uppercase tracking-wider opacity-80 leading-none mb-0.5">{signData.sign}</div>
                        <div className="text-lg font-black leading-none">{points}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="shrink-0 bg-indigo-50 border border-indigo-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-indigo-950 uppercase">Sodhya Pinda</h4>
                  <p className="text-[10px] text-indigo-700 font-medium">Average zodiac bindu strength</p>
                </div>
                <div className="text-xl font-black text-indigo-800">{avData.sodhya_pinda}</div>
              </div>
            </div>

            {/* Right 8 Cols: 12 House Activation Grid */}
            <div className="lg:col-span-8 min-h-0 bg-white rounded-2xl border border-slate-200 shadow-xs p-3 flex flex-col overflow-hidden">
              <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 shrink-0">
                House Activation (12 Bhavas)
              </h3>
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar grid grid-cols-1 md:grid-cols-2 gap-2 pr-0.5">
                {avData.house_analytics.map((house, idx) => {
                  let strengthBadge = 'bg-slate-100 text-slate-700 border-slate-200';
                  if (house.strength === 'Powerful') strengthBadge = 'bg-indigo-100 text-indigo-800 border-indigo-200';
                  if (house.strength === 'Strong') strengthBadge = 'bg-emerald-100 text-emerald-800 border-emerald-200';
                  if (house.strength === 'Weak') strengthBadge = 'bg-rose-100 text-rose-800 border-rose-200';

                  return (
                    <div key={idx} className="bg-slate-50/70 rounded-xl p-2.5 border border-slate-200/80 flex items-start gap-2.5">
                      <div className="w-9 h-9 shrink-0 bg-white rounded-lg flex flex-col items-center justify-center border border-slate-200">
                        <span className="text-[8px] font-bold text-slate-400 uppercase leading-none">H</span>
                        <span className="text-sm font-black text-slate-800 leading-none">{house.house}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center gap-1 mb-0.5">
                          <div className="font-black text-slate-800 text-xs truncate">
                            {house.sign} <span className="text-slate-500 font-semibold">({house.points})</span>
                          </div>
                          <span className={`shrink-0 text-[9px] uppercase font-black px-1.5 py-0.2 rounded border ${strengthBadge}`}>
                            {house.strength}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-snug line-clamp-2" title={house.interpretation}>
                          {house.interpretation}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {viewMode === 'charts' && (
          <div className="h-full grid grid-cols-3 grid-rows-3 gap-2 overflow-hidden">
            {['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].map(planet => {
              if (!avData.bhinna[planet]) return null;
              const housesData = avData.house_analytics.map(ha => ({
                house: ha.house,
                signIndex: ha.sign_index,
                points: avData.bhinna[planet][ha.sign_index] || 0
              }));
              const chartTitle = `BAV — ${planet}`;
              return (
                <div
                  key={planet}
                  onClick={() => setZoomedChart({ title: chartTitle, housesData })}
                  className="min-h-0 h-full overflow-hidden rounded-md cursor-pointer hover:ring-2 hover:ring-indigo-500 transition-all"
                  title="Click to zoom chart"
                >
                  <AshtakavargaChart
                    title={chartTitle}
                    housesData={housesData}
                    defaultRect={true}
                    scaleText={scaleText}
                  />
                </div>
              );
            })}

            <div
              onClick={() => {
                if (!avData.bhinna["Ascendant"]) return;
                setZoomedChart({
                  title: "Lagna Ashtakavarga",
                  housesData: avData.house_analytics.map(ha => ({
                    house: ha.house,
                    signIndex: ha.sign_index,
                    points: avData.bhinna["Ascendant"][ha.sign_index] || 0
                  }))
                });
              }}
              className="min-h-0 h-full overflow-hidden rounded-md cursor-pointer hover:ring-2 hover:ring-indigo-500 transition-all"
              title="Click to zoom chart"
            >
              {avData.bhinna["Ascendant"] ? (
                <AshtakavargaChart
                  title="Lagna Ashtakavarga"
                  housesData={avData.house_analytics.map(ha => ({
                    house: ha.house,
                    signIndex: ha.sign_index,
                    points: avData.bhinna["Ascendant"][ha.sign_index] || 0
                  }))}
                  defaultRect={true}
                  scaleText={scaleText}
                />
              ) : (
                <div className="h-full flex flex-col bg-slate-50 border-2 border-dashed border-slate-200 rounded-md items-center justify-center text-slate-400 p-2">
                  <span className="text-xs font-bold uppercase tracking-widest">Lagna BAV</span>
                </div>
              )}
            </div>

            <div
              onClick={() =>
                setZoomedChart({
                  title: "Samudaya Ashtakavarga",
                  housesData: avData.house_analytics.map(ha => ({
                    house: ha.house,
                    signIndex: ha.sign_index,
                    points: ha.points
                  }))
                })
              }
              className="min-h-0 h-full overflow-hidden rounded-md cursor-pointer hover:ring-2 hover:ring-indigo-500 transition-all"
              title="Click to zoom chart"
            >
              <AshtakavargaChart
                title="Samudaya Ashtakavarga"
                housesData={avData.house_analytics.map(ha => ({
                  house: ha.house,
                  signIndex: ha.sign_index,
                  points: ha.points
                }))}
                defaultRect={true}
                scaleText={scaleText}
              />
            </div>
          </div>
        )}

        {viewMode === 'tables' && (() => {
          const planet = avData.bhinna_breakdown?.[selectedTablePlanet] ? selectedTablePlanet : 'Sun';
          const housesData = avData.house_analytics.map(ha => ({
            house: ha.house,
            signIndex: ha.sign_index,
            points: avData.bhinna?.[planet]?.[ha.sign_index] || 0
          }));

          let startSign = 1;
          if (planet === 'Ascendant') {
            startSign = avData.house_strengths?.[1]?.sign_index !== undefined ? avData.house_strengths[1].sign_index + 1 : 1;
          } else if (avData.planet_positions?.[planet]?.sidereal?.lon !== undefined) {
            startSign = Math.floor(avData.planet_positions[planet].sidereal.lon / 30) + 1;
          }

          return (
            <div className="h-full flex flex-col gap-2.5 overflow-hidden">
              {/* Planet Selector Pills */}
              <div className="shrink-0 flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-xl border border-slate-200">
                <span className="text-[10px] font-black uppercase text-slate-500 px-1.5">Select Planet:</span>
                {TABLE_PLANETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedTablePlanet(p)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      planet === p
                        ? 'bg-indigo-900 !text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Single-Screen Table + Chart Side-by-Side */}
              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
                <div className="lg:col-span-7 min-h-0 bg-white rounded-2xl border border-slate-200 p-3 overflow-auto custom-scrollbar flex items-start justify-center">
                  {avData.bhinna_breakdown?.[planet] && (
                    <BhinnaTable
                      planet={planet}
                      breakdown={avData.bhinna_breakdown[planet]}
                      startSign={startSign}
                    />
                  )}
                </div>
                <div className="lg:col-span-5 min-h-0 bg-white rounded-2xl border border-slate-200 p-3 flex flex-col overflow-hidden">
                  <AshtakavargaChart
                    title={`${planet} Chart`}
                    housesData={housesData}
                    scaleText={scaleText}
                  />
                </div>
              </div>
            </div>
          );
        })()}

        {viewMode === 'chakra' && (
          <div className="h-full w-full overflow-auto custom-scrollbar flex items-center justify-center">
            <SarvaChanchaChakra avData={avData} />
          </div>
        )}
      </div>

      {/* Click-to-Zoom Chart Modal */}
      {zoomedChart && (
        <div
          className="fixed inset-0 z-[150] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomedChart(null)}
        >
          <div
            className="bg-white rounded-2xl border-2 border-indigo-900 shadow-2xl w-full max-w-2xl h-[75vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 bg-indigo-900 text-white px-4 py-2.5 flex items-center justify-between">
              <span className="text-sm font-black uppercase tracking-wider">
                🔍 {zoomedChart.title}
              </span>
              <button
                type="button"
                onClick={() => setZoomedChart(null)}
                className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 !text-white text-xs font-bold uppercase cursor-pointer"
              >
                ✕ Close
              </button>
            </div>
            <div className="flex-1 min-h-0 p-3 bg-slate-50">
              <AshtakavargaChart
                title={zoomedChart.title}
                housesData={zoomedChart.housesData}
                hideHeader={true}
                scaleText={1.2}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AshtakavargaViewer;
