import React, { useState, useEffect } from 'react';
import { translateSyllable } from '../utils/phoneticMap';

const NamingCalculator = ({ data }) => {
    const [namingData, setNamingData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [lang, setLang] = useState('en');

    useEffect(() => {
        if (!data) return;

        const fetchNamingRecommendations = async () => {
            setLoading(true);
            try {
                // Ensure date and time are strings, lat and lon are strings or floats
                const payload = {
                    date: data.basic_details?.date || data.basic_details?.birth_date || '1990-01-01',
                    time: data.basic_details?.time || data.basic_details?.birth_time || '12:00:00',
                    tz_offset: data.basic_details?.tz_offset || 5.5,
                    lat: data.basic_details?.lat || 28.6139,
                    lon: data.basic_details?.lon || 77.2090
                };

                // if we have 'day', 'month', 'year' in basic_details
                if (data.basic_details?.year && !payload.date.includes('-')) {
                    payload.date = `${data.basic_details.year}-${String(data.basic_details.month).padStart(2, '0')}-${String(data.basic_details.day).padStart(2, '0')}`;
                }
                if (data.basic_details?.hour !== undefined && !payload.time.includes(':')) {
                    payload.time = `${String(data.basic_details.hour).padStart(2, '0')}:${String(data.basic_details.minute).padStart(2, '0')}:00`;
                }

                const response = await fetch('/api/naming/comprehensive', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const result = await response.json();
                setNamingData(result);
            } catch (e) {
                console.error("Error fetching naming recommendations:", e);
                setError(e.message);
            } finally {
                setLoading(false);
            }
        };

        fetchNamingRecommendations();
    }, [data]);

    if (!data) {
        return (
            <div className="min-h-screen bg-slate-900 flex items-center justify-center p-8">
                <div className="text-amber-500 animate-pulse font-serif text-xl tracking-widest">Loading Birth Data...</div>
            </div>
        );
    }

    const nativeName = data.meta?.name || data.basic_details?.name || 'Astro Native';
    const nativeDob = data.basic_details?.day
        ? `${data.basic_details.day}/${data.basic_details.month}/${data.basic_details.year}`
        : (data.basic_details?.date || data.basic_details?.birth_date || data.meta?.date || 'Unknown');
    const nativeTime = data.basic_details?.hour !== undefined
        ? `${data.basic_details.hour}:${data.basic_details.minute}`
        : (data.basic_details?.time || data.basic_details?.birth_time || data.meta?.time || 'Unknown');

    return (
        <div className="h-screen w-full overflow-hidden bg-slate-50 p-3 md:p-4 font-sans flex flex-col gap-3">
            {/* Compact Royal Indigo Header Bar */}
            <header className="shrink-0 bg-gradient-to-r from-indigo-950 via-indigo-900 to-purple-900 rounded-2xl px-5 py-3 text-white shadow-lg border border-indigo-500/30 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-lg md:text-xl font-black tracking-wide leading-tight flex items-center gap-2">
                        <span>🕉️</span> Vedic Naming Guide (Namakarana)
                    </h1>
                    <p className="text-[11px] text-indigo-200 truncate">
                        Phonetic Avakahada Chakra & Elemental Swar Siddhanta Analysis
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-3 text-xs text-indigo-100 bg-black/25 px-3 py-1.5 rounded-xl border border-white/10">
                        <div>
                            <span className="opacity-60 text-[9px] uppercase block leading-none">Native</span>
                            <span className="font-bold">{nativeName}</span>
                        </div>
                        <div className="w-px h-6 bg-indigo-400/30"></div>
                        <div>
                            <span className="opacity-60 text-[9px] uppercase block leading-none">DOB</span>
                            <span className="font-bold font-mono">{nativeDob}</span>
                        </div>
                        <div className="w-px h-6 bg-indigo-400/30"></div>
                        <div>
                            <span className="opacity-60 text-[9px] uppercase block leading-none">Time</span>
                            <span className="font-bold font-mono">{nativeTime}</span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setLang(l => l === 'en' ? 'hi' : 'en')}
                        className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                        title="Toggle English / Hindi script"
                    >
                        🌐 {lang === 'en' ? 'हिंदी / Sanskrit' : 'English'}
                    </button>
                </div>
            </header>

            {/* Main Single-Screen Content */}
            <div className="flex-1 min-h-0 overflow-hidden">
                {loading ? (
                    <div className="h-full flex items-center justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
                    </div>
                ) : error ? (
                    <div className="bg-red-50 text-red-600 p-5 rounded-2xl border border-red-200 shadow-sm text-center">
                        <p className="font-bold text-sm">Failed to load naming recommendations.</p>
                        <p className="text-xs mt-1">{error}</p>
                    </div>
                ) : namingData ? (
                    <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
                        {/* Left 5 Cols: Avakahada Chakra (Nakshatra Method) */}
                        <div className="lg:col-span-5 min-h-0 bg-white rounded-2xl p-5 shadow-md border border-slate-200 flex flex-col justify-between gap-3 overflow-y-auto relative">
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <div>
                                        <h2 className="text-base font-black text-slate-900 uppercase tracking-wide">Avakahada Chakra</h2>
                                        <p className="text-amber-600 text-[10px] font-black tracking-widest uppercase">Standard Nakshatra Method</p>
                                    </div>
                                    <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-xl border border-amber-200">
                                        🌙
                                    </div>
                                </div>

                                <p className="text-slate-600 text-xs leading-relaxed mb-4">
                                    Derived directly from the Moon's exact birth Nakshatra and quarter (Pada), aligning the native's name with their cosmic mind.
                                </p>

                                <div className="grid grid-cols-2 gap-2.5 mb-4">
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                                        <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Birth Nakshatra</span>
                                        <span className="text-slate-900 font-black text-base">{namingData.avakahada?.nakshatra}</span>
                                    </div>
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                                        <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Nakshatra Pada</span>
                                        <span className="text-slate-900 font-black text-base">Pada {namingData.avakahada?.pada}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-gradient-to-br from-amber-50 to-orange-50 p-5 rounded-2xl border-2 border-amber-200 text-center shadow-inner">
                                <span className="block text-amber-800 text-[10px] font-black uppercase tracking-[0.25em] mb-2">
                                    Recommended Starting Syllable
                                </span>
                                <span className="text-5xl font-black text-amber-600 drop-shadow-sm block my-1">
                                    {lang === 'hi' ? translateSyllable(namingData.avakahada?.syllable) : namingData.avakahada?.syllable}
                                </span>
                                <p className="text-amber-800/75 text-[11px] mt-2 italic">
                                    Ideal first sound for Namakarana ceremony & lunar harmony.
                                </p>
                            </div>
                        </div>

                        {/* Right 7 Cols: Swar Siddhanta (Elemental Harmony Method) */}
                        <div className="lg:col-span-7 min-h-0 bg-white rounded-2xl p-5 shadow-md border border-slate-200 flex flex-col gap-3 overflow-y-auto">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-base font-black text-slate-900 uppercase tracking-wide">Swar Siddhanta</h2>
                                    <p className="text-indigo-600 text-[10px] font-black tracking-widest uppercase">Elemental Harmony Method</p>
                                </div>
                                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-xl border border-indigo-200">
                                    🕉️
                                </div>
                            </div>

                            <p className="text-slate-600 text-xs leading-relaxed">
                                Matches phonetics to the five elements (Tattvas) so every time the name is spoken, it resonates with the native's innate life force (Prana).
                            </p>

                            <div className="flex-1 min-h-0 grid grid-cols-1 gap-3">
                                {/* Dominant Element */}
                                <div className="bg-indigo-50/60 p-4 rounded-2xl border border-indigo-200 flex flex-col justify-between gap-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            <span className="block text-sm text-indigo-950 font-black">
                                                Dominant Element: {namingData.swar_siddhanta?.dominant?.tattva}
                                            </span>
                                            <span className="text-[10px] uppercase font-bold text-indigo-500 tracking-wider">
                                                From {namingData.swar_siddhanta?.dominant?.source} • Supports body & constitution
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {namingData.swar_siddhanta?.dominant?.syllables?.map(s => (
                                            <span key={s} className="px-2.5 py-1 bg-white border border-indigo-200 text-indigo-800 font-bold rounded-lg shadow-xs text-xs">
                                                {lang === 'hi' ? translateSyllable(s) : s}
                                            </span>
                                        ))}
                                        {(!namingData.swar_siddhanta?.dominant?.syllables || namingData.swar_siddhanta?.dominant?.syllables.length === 0) && (
                                            <span className="text-xs text-slate-400 italic">No specific syllables found.</span>
                                        )}
                                    </div>
                                </div>

                                {/* Beneficial Element */}
                                <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-200 flex flex-col justify-between gap-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            <span className="block text-sm text-emerald-950 font-black">
                                                Beneficial Element: {namingData.swar_siddhanta?.beneficial?.tattva}
                                            </span>
                                            <span className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider">
                                                From {namingData.swar_siddhanta?.beneficial?.source} • Harnesses strongest planet (Shadbala)
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {namingData.swar_siddhanta?.beneficial?.syllables?.map(s => (
                                            <span key={s} className="px-2.5 py-1 bg-white border border-emerald-200 text-emerald-800 font-bold rounded-lg shadow-xs text-xs">
                                                {lang === 'hi' ? translateSyllable(s) : s}
                                            </span>
                                        ))}
                                        {(!namingData.swar_siddhanta?.beneficial?.syllables || namingData.swar_siddhanta?.beneficial?.syllables.length === 0) && (
                                            <span className="text-xs text-slate-400 italic">No specific syllables found.</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
};

export default NamingCalculator;
