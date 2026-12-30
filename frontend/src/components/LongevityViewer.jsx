import React, { useState, useEffect } from 'react';

const LongevityViewer = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const storedData = localStorage.getItem('worksheetData');
        if (!storedData) throw new Error("No worksheet data found.");

        const parsedData = JSON.parse(storedData);
        let pDate = '2000-01-01';
        let pTime = '12:00:00';
        let pLat = 28.6139;
        let pLon = 77.2090;
        let pTz = 5.5;

        if (parsedData.basic_details && parsedData.basic_details.birth_date) {
          pDate = parsedData.basic_details.birth_date;
          pTime = parsedData.basic_details.birth_time;
          pLat = parsedData.basic_details.lat;
          pLon = parsedData.basic_details.lon;
        } else if (parsedData.meta) {
          pDate = parsedData.meta.date || '2000-01-01';
          pTime = parsedData.meta.time || '12:00:00';
          pLat = parsedData.meta.lat || 28.6139;
          pLon = parsedData.meta.lon || 77.2090;
          pTz = parsedData.meta.tz || 5.5;
        }

        const payload = {
          date: pDate,
          time: pTime,
          lat: parseFloat(pLat),
          lon: parseFloat(pLon),
          tz_offset: parseFloat(pTz),
        };

        const response = await fetch('/api/longevity/analysis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error("Failed to fetch Longevity data.");

        const result = await response.json();
        setData(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-800 text-lg font-serif">Analyzing Longevity Factors...</div>;
  if (error) return <div className="min-h-screen flex items-center justify-center text-red-600 text-lg font-serif">Error: {error}</div>;
  if (!data) return null;

  const getBracketDescription = (bracket) => {
    if (bracket === "Alpayu") return "Short Life (Typically 0-32 years). Indicates weaker longevity factors in the Jaimini or Parashari systems.";
    if (bracket === "Madhyayu") return "Medium Life (Typically 32-70 years). Indicates a mix of benefic and malefic influences on longevity.";
    if (bracket === "Purnayu") return "Long Life (Typically 70+ years). Indicates strong longevity factors and robust health indicators.";
    return "Unknown Bracket";
  };

  const getBracketColor = (bracket) => {
    if (bracket === "Alpayu") return "text-red-700 bg-red-50 border-red-200";
    if (bracket === "Madhyayu") return "text-yellow-700 bg-yellow-50 border-yellow-200";
    if (bracket === "Purnayu") return "text-green-700 bg-green-50 border-green-200";
    return "text-gray-700 bg-gray-50 border-gray-200";
  };

  return (
    <div className="h-screen w-full overflow-hidden bg-slate-50 p-3 md:p-4 font-sans flex flex-col gap-3">
      {/* Compact Header Row */}
      <div className="shrink-0 bg-white rounded-xl border border-slate-200 shadow-sm px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg md:text-xl font-black text-slate-900 leading-tight truncate">
            Longevity Analysis (Aayu Nirnaya)
          </h1>
          <p className="text-[18px] text-slate-900 truncate">
            Classical Vedic Astrology evaluation using the Jaimini Three-Pair method and Parashari Balarishta checks.
          </p>
        </div>
        <div className={`shrink-0 px-3 py-1 rounded-lg border-2 font-black text-[14px] uppercase tracking-wider ${getBracketColor(data.final_bracket)}`}>
          Final: {data.final_bracket}
        </div>
      </div>

      {/* Top Status Strip: Note + Balarishta */}
      <div className="shrink-0 grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 bg-yellow-50 border-l-4 border-yellow-500 px-3.5 py-2.5 rounded-lg shadow-sm flex items-center">
          <p className="text-yellow-900 text-[14px] leading-snug font-medium">
            <span className="font-bold uppercase tracking-wider text-[14px] mr-1">Note:</span>
            This analysis is for astrologers' reference and serves as basic data for detailed calculations. Several other astrological factors can override these results; preliminary indicators like "Alpayu" require comprehensive analysis by a qualified astrologer.
          </p>
        </div>

        <div className="lg:col-span-5">
          {data.balarishta ? (
            <div className="h-full bg-red-50 border-l-4 border-red-600 px-3.5 py-2.5 rounded-lg shadow-sm overflow-y-auto max-h-24">
              <h2 className="text-red-800 font-bold text-[14px] mb-1 flex items-center">
                <span className="text-[14px] mr-1.5">⚠️</span> Balarishta Warning (Infant Mortality Risk)
              </h2>
              <ul className="list-disc pl-5 text-red-700 text-[14px] space-y-0.5">
                {data.balarishta_warnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </div>
          ) : (
            <div className="h-full bg-emerald-50 border-l-4 border-emerald-500 px-3.5 py-2.5 rounded-lg shadow-sm flex items-center">
              <h2 className="text-emerald-800 font-bold text-xs flex items-center">
                <span className="text-base mr-2">✅</span> No prominent Balarishta (infant mortality) yogas detected.
              </h2>
            </div>
          )}
        </div>
      </div>

      {/* Main 12-Column Split Body */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
        {/* Left 7 Cols: Jaimini Three-Pair Method */}
        <div className="lg:col-span-7 min-h-0 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
          <div className="shrink-0 bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-800 uppercase tracking-wide">Jaimini Three-Pair Method</h2>
            <span className="text-[16px] font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
              Base: {data.base_bracket}
            </span>
          </div>
          <div className="flex-1 min-h-0 p-3.5 flex flex-col justify-between gap-3 overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 flex-1">
              {data.jaimini_pairs.map((pair, idx) => (
                <div key={idx} className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex flex-col justify-between">
                  <div>
                    <p className="text-[14px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">Pair {idx + 1}</p>
                    <p className="font-bold text-slate-900 text-[16px] mb-1.5">{pair.name}</p>
                    <p className="text-[16px] text-slate-600 leading-snug mb-3">{pair.entities}</p>
                  </div>
                  <div className={`px-2.5 py-1.5 rounded font-black text-[14px] text-center border ${getBracketColor(pair.result)}`}>
                    {pair.result}
                  </div>
                </div>
              ))}
            </div>

            <div className="shrink-0 px-3.5 py-2.5 bg-blue-50 border border-blue-100 rounded-lg text-[16px] text-blue-900">
              <span className="font-bold">Base Assessment:</span> By majority rule of the 3 pairs above, the base Jaimini longevity bracket is <strong>{data.base_bracket}</strong>.
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Kakshya Adjustments + Final Verdict */}
        <div className="lg:col-span-5 min-h-0 flex flex-col gap-3 overflow-hidden">
          {/* Kakshya Adjustments */}
          <div className="flex-1 min-h-0 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
            <div className="shrink-0 bg-slate-100 px-4 py-2.5 border-b border-slate-200">
              <h2 className="text-[16px] font-black text-slate-800 uppercase tracking-wide">Kakshya Adjustments (Modifications)</h2>
            </div>
            <div className="flex-1 min-h-0 p-3.5 overflow-y-auto text-[14px] space-y-3">
              {data.kakshya_vriddhi && (
                <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200">
                  <h3 className="font-bold text-emerald-800 flex items-center mb-1"><span className="mr-1.5">⬆️</span> Kakshya Vriddhi (Increase)</h3>
                  <ul className="list-disc pl-5 text-slate-700 space-y-0.5 text-[14px]">
                    {data.vriddhi_reasons.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                  <p className="text-[14px] text-slate-600 mt-1.5 italic">Strong benefics in Kendra push the longevity bracket up by one level.</p>
                </div>
              )}
              {data.kakshya_hrasa && (
                <div className="p-2.5 rounded-lg bg-orange-50/70 border border-orange-200">
                  <h3 className="font-bold text-orange-800 flex items-center mb-1"><span className="mr-1.5">⬇️</span> Kakshya Hrasa (Decrease)</h3>
                  <ul className="list-disc pl-5 text-slate-700 space-y-0.5 text-[14px]">
                    {data.hrasa_reasons.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                  <p className="text-[14px] text-slate-600 mt-1.5 italic">Strong malefics in Lagna or 7th push the longevity bracket down by one level.</p>
                </div>
              )}
              {!data.kakshya_vriddhi && !data.kakshya_hrasa && (
                <div className="h-full flex items-center justify-center text-center p-4 bg-slate-50 rounded-lg border border-dashed border-slate-200 text-slate-600 text-xs">
                  No Kakshya Vriddhi (increase) or Kakshya Hrasa (decrease) modifications triggered; the base Jaimini bracket stands unmodified.
                </div>
              )}
            </div>
          </div>

          {/* Final Verdict Section */}
          <div className={`shrink-0 rounded-xl shadow-md border-2 overflow-hidden ${getBracketColor(data.final_bracket)}`}>
            <div className="px-4 py-3.5 flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[16px] font-bold uppercase tracking-widest opacity-80">Final Estimated Longevity</p>
                <h2 className="text-2xl font-black leading-none">{data.final_bracket}</h2>
              </div>
              <p className="text-[16px] font-medium opacity-90 leading-snug">
                {getBracketDescription(data.final_bracket)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LongevityViewer;
