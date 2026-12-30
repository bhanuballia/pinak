import React, { useState, useEffect } from 'react';

const PLANET_COLORS = {
  Sun: "#dc2626",
  Moon: "#111827",
  Mars: "#ef4444",
  Mercury: "#16a34a",
  Jupiter: "#d97706",
  Venus: "#db2777",
  Saturn: "#2563eb",
  Rahu: "#4b5563",
  Ketu: "#92400e",
  Uranus: "#0891b2",
  Neptune: "#4f46e5",
  Pluto: "#7c3aed"
};

const formatDeg = (deg) => {
  const d = Math.floor(deg);
  const m = Math.floor((deg - d) * 60);
  const s = Math.floor((((deg - d) * 60) - m) * 60);
  return `${d} ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const dToDms = (deg) => {
  const signIdx = Math.floor(deg / 30);
  const signs = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"];
  const sign = signs[signIdx];
  const rem = deg % 30;
  const d = Math.floor(rem);
  const m = Math.floor((rem - d) * 60);
  const s = Math.floor((((rem - d) * 60) - m) * 60);
  return `${sign} ${d}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const formatAyanamsha = (deg) => {
  const d = Math.floor(deg);
  const m = Math.floor((deg - d) * 60);
  const s = Math.floor((((deg - d) * 60) - m) * 60);
  return `-${d}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function KrishanaMurthySignificators({ formData }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (formData) {
      fetchData();
    }
  }, [formData]);

  const fetchData = async () => {
    try {
      let pDate = '2000-01-01';
      let pTime = '12:00:00';
      let pLat = 28.6139;
      let pLon = 77.2090;
      let pTz = 5.5;

      if (formData.basic_details && formData.basic_details.birth_date) {
        pDate = formData.basic_details.birth_date;
        pTime = formData.basic_details.birth_time;
        pLat = formData.basic_details.lat;
        pLon = formData.basic_details.lon;
      } else if (formData.meta) {
        pDate = formData.meta.date || formData.meta.birth_date || pDate;
        pTime = formData.meta.time || formData.meta.birth_time || pTime;
        pLat = formData.meta.lat || pLat;
        pLon = formData.meta.lon || pLon;
        pTz = formData.meta.tz || pTz;
      }

      const payload = {
        birth_date: pDate,
        birth_time: pTime.includes(":") && pTime.split(":").length === 2 ? pTime + ":00" : pTime,
        lat: parseFloat(pLat),
        lon: parseFloat(pLon),
        tz_offset: parseFloat(pTz),
      };

      const response = await fetch('/api/kp/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (response.ok) {
        const result = await response.json();
        setData(result);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-10 flex items-center justify-center text-red-800 font-serif font-bold text-xl">Loading KP Significators...</div>;
  }

  if (!data || !data.significators) return null;

  const ordinals = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth"];

  const renderPlanetList = (list) => {
    if (!list || list.length === 0) return "";
    return list.map(p => p.substring(0,2)).join(",");
  };
  
  const getPlanetColor = (pName) => {
    // If it's a short name, find full name
    const fullPlanet = data.planets.find(x => x.short_name === pName || x.planet === pName);
    return fullPlanet ? PLANET_COLORS[fullPlanet.planet] : "#000";
  };

  const getPlanetShort = (pName) => {
    const fullPlanet = data.planets.find(x => x.planet === pName);
    return fullPlanet ? fullPlanet.short_name : pName.substring(0, 2);
  };

  // Find Balance of Dasha from formData if possible
  let balDasha = "-";
  if (formData?.dasha?.vimshottari) {
      // Very basic extraction of the first period from the dasha report
      // If we don't have it, we'll just show the string
      balDasha = "Available in Dasha section";
  }

  const rulingItems = [
    { label: 'Day Lord', val: data.ruling_planets.day_lord },
    { label: 'Lagna Lord', val: data.ruling_planets.lagna_lord },
    { label: 'Lagna Nak', val: data.ruling_planets.lagna_nak_lord },
    { label: 'Lagna Sub', val: data.ruling_planets.lagna_sub_lord },
    { label: 'Moon Rashi', val: data.ruling_planets.moon_rashi_lord },
    { label: 'Moon Nak', val: data.ruling_planets.moon_nak_lord },
    { label: 'Moon Sub', val: data.ruling_planets.moon_sub_lord },
  ];

  return (
    <div className="h-screen max-h-full w-full overflow-hidden bg-slate-50 p-2.5 md:p-3 font-sans text-slate-900 flex flex-col gap-2.5">
      {/* Compact Header Bar */}
      <header className="shrink-0 bg-white rounded-xl border border-red-200 shadow-xs px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base md:text-lg font-black text-red-800 uppercase tracking-wide leading-tight">
            Krishnamurti Paddhati — KP Significators & Ruling Planets
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 font-mono">
            Fortuna: {dToDms(data.fortuna)}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-900 font-mono">
            KP Ayanamsha: {formatAyanamsha(data.ayanamsha)}
          </span>
        </div>
      </header>

      {/* Main 12-Column Side-by-Side Tables */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5 overflow-hidden">
        {/* Left 6 Cols: Significations of the Houses */}
        <div className="lg:col-span-6 min-h-0 bg-white rounded-xl border border-red-200 shadow-xs flex flex-col overflow-hidden">
          <div className="shrink-0 bg-red-800 text-white px-3 py-1.5 text-xs font-black uppercase tracking-wider text-center">
            Significations of the Houses (12 Bhavas)
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
            <table className="w-full text-xs text-center border-collapse">
              <thead className="sticky top-0 bg-orange-100 text-red-950 border-b border-red-300 z-10">
                <tr>
                  <th className="py-1.5 px-2 text-left font-black">House</th>
                  <th className="py-1.5 px-1.5 font-bold leading-tight">A · Nak. of<br />Occupants</th>
                  <th className="py-1.5 px-1.5 font-bold">B · Occupants</th>
                  <th className="py-1.5 px-1.5 font-bold leading-tight">C · Nak. of<br />Cusp Lord</th>
                  <th className="py-1.5 px-1.5 font-bold leading-tight">D · Cusp<br />Lord</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[1,2,3,4,5,6,7,8,9,10,11,12].map(h => {
                  const sig = data.significators[h] || { A: [], B: [], C: [], D: [] };
                  return (
                    <tr key={h} className="hover:bg-orange-50/50">
                      <td className="py-1 px-2 text-left font-bold text-slate-800 whitespace-nowrap">{h}. {ordinals[h-1]}</td>
                      <td className="py-1 px-1.5 font-bold">{sig.A.map((p,i) => <span key={i} style={{color: getPlanetColor(p)}}>{getPlanetShort(p)}{i < sig.A.length-1 ? ', ' : ''}</span>)}</td>
                      <td className="py-1 px-1.5 font-bold">{sig.B.map((p,i) => <span key={i} style={{color: getPlanetColor(p)}}>{getPlanetShort(p)}{i < sig.B.length-1 ? ', ' : ''}</span>)}</td>
                      <td className="py-1 px-1.5 font-bold">{sig.C.map((p,i) => <span key={i} style={{color: getPlanetColor(p)}}>{getPlanetShort(p)}{i < sig.C.length-1 ? ', ' : ''}</span>)}</td>
                      <td className="py-1 px-1.5 font-bold">{sig.D.map((p,i) => <span key={i} style={{color: getPlanetColor(p)}}>{getPlanetShort(p)}{i < sig.D.length-1 ? ', ' : ''}</span>)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 6 Cols: Houses Signified by Planets */}
        <div className="lg:col-span-6 min-h-0 bg-white rounded-xl border border-red-200 shadow-xs flex flex-col overflow-hidden">
          <div className="shrink-0 bg-red-800 text-white px-3 py-1.5 text-xs font-black uppercase tracking-wider text-center">
            Houses Signified by Planets (9 Grahas)
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
            <table className="w-full text-xs text-center border-collapse">
              <thead className="sticky top-0 bg-orange-100 text-red-950 border-b border-red-300 z-10">
                <tr>
                  <th className="py-1.5 px-2 text-left font-black">Planet</th>
                  <th className="py-1.5 px-1.5 font-bold leading-tight">Very Strong<br />(Level 1)</th>
                  <th className="py-1.5 px-1.5 font-bold leading-tight">Strong<br />(Level 2)</th>
                  <th className="py-1.5 px-1.5 font-bold leading-tight">Normal<br />(Level 3)</th>
                  <th className="py-1.5 px-1.5 font-bold leading-tight">Weak<br />(Level 4)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"].map(p => {
                  const sig = data.planet_significators[p] || { A: [], B: [], C: [], D: [] };
                  return (
                    <tr key={p} className="hover:bg-orange-50/50">
                      <td className="py-1.5 px-2 text-left font-black whitespace-nowrap" style={{color: PLANET_COLORS[p]}}>{p}</td>
                      <td className="py-1.5 px-1.5 font-mono font-bold text-emerald-800">{sig.A.join(" ") || '—'}</td>
                      <td className="py-1.5 px-1.5 font-mono font-semibold text-blue-800">{sig.B.join(" ") || '—'}</td>
                      <td className="py-1.5 px-1.5 font-mono text-slate-700">{sig.C.join(" ") || '—'}</td>
                      <td className="py-1.5 px-1.5 font-mono text-slate-500">{sig.D.join(" ") || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Ruling Planets Strip */}
      <div className="shrink-0 bg-white rounded-xl border border-red-200 shadow-xs px-3 py-2">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-black uppercase tracking-widest text-red-800">Ruling Planets (RP)</span>
          <span className="text-[10px] text-slate-500 font-semibold">Bal. of Dasha: {balDasha}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
          {rulingItems.map((item) => (
            <div key={item.label} className="bg-orange-50/70 border border-orange-200 rounded-lg px-2 py-1.5 text-center">
              <div className="text-[9px] font-bold uppercase text-slate-500 leading-none">{item.label}</div>
              <div className="text-xs font-black mt-1 leading-none" style={{ color: getPlanetColor(item.val) }}>
                {item.val || '—'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
