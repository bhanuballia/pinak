import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Calendar, Clock, Plus, Trash2, List, Layout, Target, HelpCircle, X } from 'lucide-react';

const PLANET_COLORS = {
  Sun: 'bg-orange-500 hover:bg-orange-400',
  Moon: 'bg-slate-300 hover:bg-slate-200 text-slate-800',
  Mars: 'bg-red-600 hover:bg-red-500',
  Rahu: 'bg-gray-800 hover:bg-gray-700',
  Jupiter: 'bg-yellow-500 hover:bg-yellow-400',
  Saturn: 'bg-blue-900 hover:bg-blue-800',
  Mercury: 'bg-emerald-500 hover:bg-emerald-400',
  Ketu: 'bg-stone-600 hover:bg-stone-500',
  Venus: 'bg-pink-400 hover:bg-pink-300',
};

const TEXT_COLORS = {
  Moon: 'text-slate-800',
  default: 'text-white'
};

const TOTAL_YEARS = 120;

// Helper to format Julian Date to short date string
const jdToDateString = (jd) => {
  if (!jd) return "";
  const ts = (jd - 2440587.5) * 86400000;
  const d = new Date(ts);
  return d.toLocaleDateString("en-GB", { day: '2-digit', month: 'short', year: 'numeric' });
};

// Helper to convert standard date string YYYY-MM-DD to Julian Date
const dateToJD = (dateStr) => {
  const d = new Date(dateStr);
  return (d.getTime() / 86400000) + 2440587.5;
};

export default function DasaTimeline({ data }) {
  const [dasaData, setDasaData] = useState([]);
  const [birthJD, setBirthJD] = useState(null);
  const [selectedMahaDasa, setSelectedMahaDasa] = useState(null);
  const [hoveredBlock, setHoveredBlock] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Dynamic Events State
  const [events, setEvents] = useState([]);
  const [newEventName, setNewEventName] = useState("");
  const [newEventDate, setNewEventDate] = useState("");

  // View State
  const [viewMode, setViewMode] = useState('timeline');
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const timelineRef = useRef(null);

  const getDasaForJD = (jd) => {
    const maha = dasaData.find(d => jd >= d.start_jd && jd <= d.end_jd);
    if (!maha) return { maha: null, antar: null };
    const antar = maha.antardashas?.find(a => jd >= a.start_jd && jd <= a.end_jd);
    return { maha, antar };
  };

  const handleJumpToToday = () => {
    if (!birthJD) return;
    const todayStr = new Date().toISOString().split('T')[0];
    const todayJD = dateToJD(todayStr);

    const { maha } = getDasaForJD(todayJD);
    if (maha) {
      setSelectedMahaDasa(maha);
      if (viewMode !== 'timeline') setViewMode('timeline');

      setTimeout(() => {
        if (timelineRef.current) {
          const totalDays = 120 * 365.2425;
          const daysSinceBirth = todayJD - birthJD;
          const positionPercent = (daysSinceBirth / totalDays);
          const scrollAmount = (timelineRef.current.scrollWidth * positionPercent) - (timelineRef.current.clientWidth / 2);
          timelineRef.current.scrollTo({ left: scrollAmount, behavior: 'smooth' });
        }
      }, 100); // small delay to ensure DOM is updated
    } else {
      alert("Today's date is outside the 120-year timeline.");
    }
  };

  useEffect(() => {
    if (!data) {
      setIsLoading(false);
      return;
    }

    // Fast path: reuse Vimshottari Dasha already pre-computed inside worksheetData (0 ms, zero network call!)
    const existingVim =
      (Array.isArray(data.vimshottari) && data.vimshottari.length > 0 && data.vimshottari) ||
      (Array.isArray(data.dasha?.vimshottari) && data.dasha.vimshottari.length > 0 && data.dasha.vimshottari) ||
      (Array.isArray(data.dasha) && data.dasha.length > 0 && data.dasha);
    const existingJd = data.chart?.jd_ut || data.jd_ut || data.meta?.jd_ut || (existingVim?.[0]?.start_jd);

    if (existingVim && existingJd) {
      setDasaData(existingVim);
      setBirthJD(existingJd);
      setSelectedMahaDasa(existingVim[0]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const basic = data.basic_details || {};
    const meta = data.meta || {};

    const dateStr = basic.birth_date || meta.date || '1990-10-01';
    let timeStr = basic.birth_time || meta.time || '12:00:00';
    if (timeStr && timeStr.split(':').length === 2) timeStr = timeStr + ':00';
    const tz = parseFloat(basic.tz_offset ?? meta.tz_offset ?? 5.5);

    fetch("/api/dasha/timeline", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: dateStr, time: timeStr, tz_offset: tz })
    })
      .then(res => res.json())
      .then(res => {
        if (res.vimshottari) {
          setDasaData(res.vimshottari);
          setBirthJD(res.jd_ut);
          setSelectedMahaDasa(res.vimshottari[0]); // Select first automatically
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch timeline data:", err);
        setIsLoading(false);
      });
  }, [data]);

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newEventName || !newEventDate || !birthJD) return;

    const eventJD = dateToJD(newEventDate);
    // Calculate percentage across the 120 year timeline
    // 120 years = 120 * 365.2425 days
    const totalDays = 120 * 365.2425;
    const daysSinceBirth = eventJD - birthJD;
    const positionPercent = (daysSinceBirth / totalDays) * 100;

    if (positionPercent >= 0 && positionPercent <= 100) {
      setEvents([...events, {
        id: Date.now(),
        name: newEventName,
        date: newEventDate,
        positionPercent,
        jd: eventJD
      }]);
      setNewEventName("");
      setNewEventDate("");

      // Automatically select the corresponding Maha Dasa for this event
      const { maha } = getDasaForJD(eventJD);
      if (maha && maha.antardashas?.length > 0) {
        setSelectedMahaDasa(maha);
      }
    } else {
      alert("Event date falls outside the 120-year lifespan of this chart.");
    }
  };

  const removeEvent = (id) => {
    setEvents(events.filter(ev => ev.id !== id));
  };

  const getClampedDuration = (startJd, endJd, birthJd) => {
    const minJd = birthJd;
    const maxJd = birthJd + (TOTAL_YEARS * 365.2425);
    const actualStart = Math.max(startJd, minJd);
    const actualEnd = Math.min(endJd, maxJd);
    if (actualStart >= actualEnd) return 0;
    return (actualEnd - actualStart) / 365.2425;
  };

  const getWidthPercent = (durationYears) => (durationYears / TOTAL_YEARS) * 100;

  if (isLoading) {
    return (
      <div className="p-10 flex justify-center items-center text-slate-500 animate-pulse font-serif">
        Calculating 120-Year Vimshottari Timeline...
      </div>
    );
  }

  if (!dasaData.length) {
    return (
      <div className="p-10 text-center text-slate-500 italic border border-dashed border-slate-300 rounded-lg">
        Please generate a report first to view your interactive timeline.
      </div>
    );
  }

  const todayJD = dateToJD(new Date().toISOString().split('T')[0]);
  const todayDasa = birthJD ? getDasaForJD(todayJD) : { maha: null, antar: null };

  return (
    <div className="p-3 md:p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col gap-3">
      {/* Compact Header Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-slate-100 flex items-center gap-2 leading-tight">
              <Clock className="w-5 h-5 text-indigo-600" />
              Interactive Dasa Timeline
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              120-Year Vimshottari Mahadasha & Antardasha Cockpit
            </p>
          </div>

          {todayDasa.maha && (
            <div className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Active Today:</span>
              <span className="font-black">
                {todayDasa.maha.lord}
                {todayDasa.antar ? ` → ${todayDasa.antar.lord}` : ''}
              </span>
            </div>
          )}
        </div>

        {/* Action Controls + Hover Info */}
        <div className="flex flex-wrap items-center gap-2">
          {hoveredBlock && (
            <div className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[11px] flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${PLANET_COLORS[hoveredBlock.lord]?.split(' ')[0] || 'bg-slate-400'}`}></span>
              <span className="font-bold text-slate-800 dark:text-slate-100">
                {hoveredBlock.lord} {hoveredBlock.type}
              </span>
              <span className="text-slate-500 dark:text-slate-300 font-mono text-[10px]">
                {jdToDateString(hoveredBlock.start_jd)} – {jdToDateString(hoveredBlock.end_jd)}
              </span>
            </div>
          )}

          <button
            onClick={handleJumpToToday}
            className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 !text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
          >
            <Target className="w-3.5 h-3.5" /> Today
          </button>

          <div className="flex bg-slate-200 dark:bg-slate-700 p-0.5 rounded-lg">
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${viewMode === 'timeline' ? 'bg-white dark:bg-slate-800 shadow-xs text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400 hover:text-slate-800'}`}
            >
              <Layout className="w-3.5 h-3.5" /> Timeline
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${viewMode === 'list' ? 'bg-white dark:bg-slate-800 shadow-xs text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400 hover:text-slate-800'}`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowHowItWorks(true)}
            className="px-2.5 py-1.5 bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/70 border border-amber-300 dark:border-amber-700 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" /> How It Works
          </button>
        </div>
      </div>

      {viewMode === 'timeline' ? (
        <>
          {/* Visual Timeline Card */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 shadow-xs">
            <div className="relative w-full overflow-x-auto pb-2 custom-scrollbar" ref={timelineRef}>
              <div className="min-w-[1100px]">
                {/* --- EVENT TRACK --- */}
                <div className="relative h-8 w-full mb-1 border-b border-dashed border-slate-200 dark:border-slate-700">
                  {events.map((event) => (
                    <div
                      key={event.id}
                      className="absolute flex flex-col items-center group -translate-x-1/2 cursor-pointer z-10 hover:z-20"
                      style={{ left: `${event.positionPercent}%`, bottom: 0 }}
                    >
                      <div className="absolute bottom-full mb-1 px-2.5 py-1.5 bg-indigo-600 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-md pointer-events-none flex flex-col gap-0.5 items-center">
                        <p className="font-bold text-xs">{event.name}</p>
                        <p className="text-[10px] text-indigo-200 font-mono">{jdToDateString(event.jd)}</p>
                        {(() => {
                          const { maha, antar } = getDasaForJD(event.jd);
                          if (maha) {
                            return (
                              <p className="text-[10px] text-indigo-100 bg-indigo-800/60 px-1.5 py-0.5 rounded">
                                {maha.lord} {antar ? `→ ${antar.lord}` : ''}
                              </p>
                            );
                          }
                          return null;
                        })()}
                      </div>
                      <MapPin className="w-4 h-4 text-indigo-600 drop-shadow-sm group-hover:scale-125 transition-transform" />
                      <div className="w-0.5 h-2.5 bg-indigo-300"></div>
                    </div>
                  ))}
                  {events.length === 0 && (
                    <div className="absolute w-full h-full flex items-end justify-center text-[11px] text-slate-400 italic pb-1">
                      Plot life events below to pin them onto your 120-year timeline
                    </div>
                  )}
                </div>

                {/* --- MAHA DASA TRACK --- */}
                <div className="flex h-12 w-full rounded-lg shadow-inner overflow-hidden border border-slate-300 dark:border-slate-700">
                  {dasaData.map((dasa, idx) => {
                    const clampedYears = getClampedDuration(dasa.start_jd, dasa.end_jd, birthJD);
                    if (clampedYears <= 0) return null;

                    const isActive = selectedMahaDasa?.lord === dasa.lord;
                    const bgColor = PLANET_COLORS[dasa.lord] || 'bg-slate-500';
                    const textColor = TEXT_COLORS[dasa.lord] || TEXT_COLORS.default;

                    return (
                      <div
                        key={idx}
                        onClick={() => dasa.antardashas?.length > 0 && setSelectedMahaDasa(dasa)}
                        onMouseEnter={() => setHoveredBlock({ ...dasa, type: 'Maha Dasa' })}
                        onMouseLeave={() => setHoveredBlock(null)}
                        className={`
                          ${bgColor} ${textColor}
                          h-full flex items-center justify-center relative cursor-pointer
                          transition-all duration-200 border-r border-black/20 last:border-0
                          ${isActive ? 'ring-2 ring-indigo-500 ring-inset opacity-100 z-10 font-black' : 'opacity-90 hover:opacity-100'}
                        `}
                        style={{ width: `${getWidthPercent(clampedYears)}%` }}
                      >
                        {dasa.duration_years > 7 ? (
                          <span className="text-xs font-bold truncate px-1 drop-shadow-sm">{dasa.lord}</span>
                        ) : (
                          <span className="text-[10px] font-bold truncate px-1 hidden md:block drop-shadow-sm">
                            {dasa.lord.substring(0, 2)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* --- ANTAR DASA TRACK --- */}
                <div className="mt-2.5 h-9 w-full rounded-md overflow-hidden relative">
                  {selectedMahaDasa && selectedMahaDasa.antardashas?.length > 0 ? (
                    <div className="flex h-full w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md shadow-inner">
                      {selectedMahaDasa.antardashas.map((antar, idx) => {
                        const bgColor = PLANET_COLORS[antar.lord] || 'bg-slate-500';
                        const textColor = TEXT_COLORS[antar.lord] || TEXT_COLORS.default;
                        const relativeWidthPercent = (antar.duration_years / selectedMahaDasa.duration_years) * 100;

                        return (
                          <div
                            key={idx}
                            onMouseEnter={() => setHoveredBlock({ ...antar, type: 'Antar Dasa' })}
                            onMouseLeave={() => setHoveredBlock(null)}
                            className={`
                              ${bgColor} ${textColor}
                              h-full flex items-center justify-center border-r border-black/10 last:border-0
                              cursor-help transition-opacity hover:opacity-90
                            `}
                            style={{ width: `${relativeWidthPercent}%` }}
                          >
                            <span className="text-[10px] font-bold truncate px-1 drop-shadow-sm">
                              {antar.lord.substring(0, 3)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-slate-400 text-xs italic border border-dashed border-slate-300 dark:border-slate-700 rounded-md">
                      Click any Mahadasha above to inspect its Antardasha sub-periods.
                    </div>
                  )}
                </div>

                {/* Timeline Axis Labels */}
                <div className="flex justify-between mt-1.5 text-[10px] font-mono text-slate-400 px-1">
                  {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120].map(age => (
                    <span key={age}>Age {age}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom 2-Column Cockpit: Selected Mahadasha Breakdown + Plot Life Events */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Left 7 Cols: Antardasha Breakdown Grid */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  {selectedMahaDasa && (
                    <span className={`w-2.5 h-2.5 rounded-full ${PLANET_COLORS[selectedMahaDasa.lord]?.split(' ')[0] || 'bg-slate-400'}`}></span>
                  )}
                  {selectedMahaDasa
                    ? `${selectedMahaDasa.lord} Mahadasha — Antardashas (${selectedMahaDasa.duration_years.toFixed(1)} yrs)`
                    : 'Antardasha Breakdown'}
                </h3>
                {selectedMahaDasa && (
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    {jdToDateString(selectedMahaDasa.start_jd)} → {jdToDateString(selectedMahaDasa.end_jd)}
                  </span>
                )}
              </div>

              {selectedMahaDasa?.antardashas?.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {selectedMahaDasa.antardashas.map((antar, idx) => (
                    <div
                      key={idx}
                      onMouseEnter={() => setHoveredBlock({ ...antar, type: 'Antar Dasa' })}
                      onMouseLeave={() => setHoveredBlock(null)}
                      className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${PLANET_COLORS[antar.lord]?.split(' ')[0] || 'bg-slate-400'}`}></span>
                          {antar.lord}
                        </span>
                        <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                          {(antar.duration_years * 12).toFixed(1)}m
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {jdToDateString(antar.start_jd)} – {jdToDateString(antar.end_jd)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-slate-400 italic">
                  Select a Mahadasha block on the timeline to view its Antardashas.
                </div>
              )}
            </div>

            {/* Right 5 Cols: Plot Life Events */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 shadow-xs flex flex-col justify-between gap-3">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-2.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  Plot Life Events
                </h3>

                <form onSubmit={handleAddEvent} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Event Name</label>
                    <input
                      type="text"
                      value={newEventName}
                      onChange={(e) => setNewEventName(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                      placeholder="Marriage, Job..."
                      required
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Date</label>
                    <input
                      type="date"
                      value={newEventDate}
                      onChange={(e) => setNewEventDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="sm:col-span-3 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 !text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </form>
              </div>

              {/* Plotted Events List */}
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2.5 max-h-36 overflow-y-auto space-y-1.5">
                {events.length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic text-center py-2">
                    No life events plotted yet.
                  </p>
                ) : (
                  events.map((ev) => {
                    const { maha, antar } = getDasaForJD(ev.jd);
                    return (
                      <div key={ev.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-xs">
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 dark:text-slate-100">{ev.name}</span>
                          <span className="text-[10px] font-mono text-slate-500 ml-1.5">{jdToDateString(ev.jd)}</span>
                          {maha && (
                            <span className="ml-1.5 px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 text-[10px] font-bold">
                              {maha.lord}{antar ? ` → ${antar.lord}` : ''}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeEvent(ev.id)}
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                          title="Remove event"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xs custom-scrollbar max-h-[520px]">
          <table className="w-full text-xs text-left text-slate-600 dark:text-slate-300">
            <thead className="text-[11px] text-slate-700 uppercase bg-slate-100 dark:bg-slate-700/70 dark:text-slate-200 sticky top-0 z-10 shadow-xs">
              <tr>
                <th className="px-4 py-2.5">Maha Dasa</th>
                <th className="px-4 py-2.5">Antar Dasa</th>
                <th className="px-4 py-2.5">Start Date</th>
                <th className="px-4 py-2.5">End Date</th>
                <th className="px-4 py-2.5">Duration</th>
              </tr>
            </thead>
            <tbody>
              {dasaData.map((maha, i) => (
                <React.Fragment key={i}>
                  <tr className="border-b dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 font-bold text-slate-900 dark:text-slate-100">
                    <td className="px-4 py-2 flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${PLANET_COLORS[maha.lord]?.split(' ')[0] || 'bg-slate-400'}`}></span>
                      {maha.lord}
                    </td>
                    <td className="px-4 py-2">All</td>
                    <td className="px-4 py-2 font-mono">{jdToDateString(maha.start_jd)}</td>
                    <td className="px-4 py-2 font-mono">{jdToDateString(maha.end_jd)}</td>
                    <td className="px-4 py-2">{maha.duration_years.toFixed(1)} yrs</td>
                  </tr>
                  {maha.antardashas?.map((antar, j) => (
                    <tr key={`${i}-${j}`} className="border-b dark:border-slate-700 last:border-0 hover:bg-indigo-50/40 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="px-4 py-1.5 border-r border-slate-100 dark:border-slate-800"></td>
                      <td className="px-4 py-1.5 font-semibold text-slate-700 dark:text-slate-300">{antar.lord}</td>
                      <td className="px-4 py-1.5 font-mono text-[11px]">{jdToDateString(antar.start_jd)}</td>
                      <td className="px-4 py-1.5 font-mono text-[11px]">{jdToDateString(antar.end_jd)}</td>
                      <td className="px-4 py-1.5 text-[11px]">{(antar.duration_years * 12).toFixed(1)} months</td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* How the Dasa Timeline Works Popup Modal */}
      {showHowItWorks && (
        <div
          className="fixed inset-0 z-[150] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowHowItWorks(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-indigo-900 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                How the Dasa Timeline Works
              </h3>
              <button
                type="button"
                onClick={() => setShowHowItWorks(false)}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 !text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Close
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed max-h-[75vh] overflow-y-auto">
              <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                <h4 className="font-bold text-indigo-900 dark:text-indigo-200 mb-1">1. 120-Year Vimshottari Mahadasha Bar</h4>
                <p>
                  The main color-coded horizontal bar maps your entire 120-year Vimshottari Dasa cycle from birth. Each planet's block width is proportional to its classical duration (e.g., Venus 20 yrs, Saturn 19 yrs, Sun 6 yrs).
                </p>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <h4 className="font-bold text-emerald-900 dark:text-emerald-200 mb-1">2. Click Any Mahadasha for Antardashas</h4>
                <p>
                  Click any Mahadasha block on the timeline to expand its 9 <strong>Antardasha (Bhukti)</strong> sub-periods underneath. Hover over any Mahadasha or Antardasha block to see exact start and end dates in the top-right info panel.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                <h4 className="font-bold text-amber-900 dark:text-amber-200 mb-1">3. Jump to Today & List View</h4>
                <p>
                  Click <strong>Jump to Today</strong> to automatically select your current Mahadasha and scroll directly to today's date. Switch to <strong>List</strong> view anytime for a complete tabular schedule of all Mahadashas and Antardashas.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 mb-1">4. Plot Life Events</h4>
                <p>
                  Use the <strong>Plot Life Events</strong> form at the bottom to pin major milestones (e.g., marriage, career change, relocation) onto the timeline track and instantly see which Mahadasha and Antardasha were active on that date.
                </p>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-700 flex justify-end">
              <button
                type="button"
                onClick={() => setShowHowItWorks(false)}
                className="px-4 py-1.5 rounded-lg bg-indigo-900 hover:bg-indigo-800 !text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}