import React, { useEffect, useState } from "react";
import ZodiacChart from "./ZodiacChart";

export default function TithiDashboard({ data: inputData }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!inputData) {
      setLoading(false);
      return;
    }

    const b = inputData.basic_details || {};
    let tzOffset = (inputData.tz_offset !== undefined && inputData.tz_offset !== null && inputData.tz_offset !== "") ? parseFloat(inputData.tz_offset) : 5.5;
    if (inputData.meta?.timezone && !inputData.tz_offset) {
      const match = inputData.meta.timezone.match(/UTC([+-])(\d+):(\d+)/);
      if (match) {
        tzOffset = parseFloat(match[2]) + parseFloat(match[3]) / 60.0;
        if (match[1] === '-') tzOffset = -tzOffset;
      }
    }

    const payload = {
      date: b.birth_date || inputData.date,
      time: b.birth_time || inputData.time,
      lat: b.lat || inputData.lat,
      lon: b.lon || inputData.lon,
      tz_offset: tzOffset,
      target_year: new Date().getFullYear() // Or a specific selected year
    };

    fetch("/api/tithi-pravesha", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(res => res.json())
      .then(json => {
        setData(json);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error fetching Tithi Pravesha data:", err);
        setLoading(false);
      });
  }, [inputData]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
        <p className="text-slate-500 font-medium">Calculating exact Tithi Pravesh moment...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 text-center bg-red-50 rounded-2xl border border-red-100">
        <h3 className="text-lg font-bold text-red-700 mb-2">Missing Profile Data</h3>
        <p className="text-red-500">Please provide your birth details to generate the Tithi Pravesha report.</p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-92px)] w-full max-w-full mx-auto bg-white p-3 rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col gap-2 font-sans">

      {/* Compact Header Section */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-orange-50 via-white to-indigo-50 px-4 py-2 rounded-xl border border-orange-200">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 border border-indigo-200 text-indigo-800 text-[11px] font-bold uppercase tracking-wider">
            {data.month_phase}
          </span>
          <h1 className="text-lg md:text-xl font-black text-slate-900 tracking-tight leading-none">
            True Birthday ({new Date().getFullYear()}):{' '}
            <span className="text-orange-600 font-serif italic font-bold">{data.true_birthday_display}</span>
          </h1>
        </div>
        <span className="text-xs font-semibold text-slate-600 hidden lg:inline">
          Tithi Pravesh Annual Return Report
        </span>
      </div>

      {/* Main 2-Column Single-Screen Body */}
      <div className="flex-1 min-h-0 grid grid-cols-12 gap-3 overflow-hidden">
        {/* Left 6 Cols: Annual Tithi Return Chart */}
        <div className="col-span-6 min-h-0 bg-slate-50 rounded-xl p-2 border border-slate-200 flex flex-col overflow-hidden">
          <h3 className="shrink-0 text-sm font-bold text-slate-800 mb-1 text-center">
            Your Annual Tithi Return Chart
          </h3>
          <div className="flex-1 min-h-0 w-full relative overflow-hidden">
            <ZodiacChart houses={data.houses} variant="modern" hideLegend={true} scaleText={1.6} defaultRect={true} defaultLang="hi" />
          </div>
        </div>

        {/* Right 6 Cols: 5 Tithi Pravesh Details */}
        <div className="col-span-6 min-h-0 bg-white rounded-xl border border-slate-200 p-3 flex flex-col justify-between overflow-y-auto divide-y divide-orange-200">
          <DetailRow
            label="Nakshatra"
            value={data.nakshatra}
            subtext="Lunar mansion at the exact moment of your annual return."
          />
          <DetailRow
            label="Vedic Year (Samvatsara)"
            value={data.samvatsara}
            subtext="The cosmic cycle assigned to this particular year."
          />
          <DetailRow
            label="Vaaresh (Lord of the Year)"
            value={data.vaaresh}
            highlight={true}
            subtext="Ruler of the weekday — controls the primary thematic energy of your year."
          />
          <DetailRow
            label="Hora Lord at Tithi Pravesh"
            value={data.hora_lord}
            subtext="Planetary hour lord — indicates where your focus and fortune flow."
          />
          <DetailRow
            label="Your Lagna Sign (This year)"
            value={data.lagna_sign}
            subtext="Your rising sign for the year, defining physical self and new beginnings."
          />
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value, subtext, highlight = false }) {
  return (
    <div className={`py-2 flex items-center justify-between gap-3 transition-colors ${highlight ? 'bg-indigo-50/50 rounded-lg px-2' : 'px-1'}`}>
      <div className="flex-1 min-w-0">
        <h3 className="text-xs font-bold text-orange-600 uppercase tracking-wider">{label}</h3>
        {subtext && <p className="text-xs text-slate-700 mt-0.5 leading-snug">{subtext}</p>}
      </div>
      <div className="text-sm font-bold text-slate-900 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 min-w-[100px] text-center shadow-2xs shrink-0">
        {value}
      </div>
    </div>
  );
}
