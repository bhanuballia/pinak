import React, { useEffect, useState } from 'react';

export default function AyurdayaViewer({ data }) {
    const [ayurdayaData, setAyurdayaData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function fetchAyurdayaData() {
            if (!data?.chart?.jd_ut) {
                setError("Incomplete chart data. Cannot calculate Ayurdaya.");
                setLoading(false);
                return;
            }
            try {
                const response = await fetch("/api/ayurdaya/calculate", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        jd_ut: data.chart.jd_ut,
                        lat: 28.6, // Fallback if missing
                        lon: 77.2
                    })
                });

                const result = await response.json();
                if (response.ok) {
                    setAyurdayaData(result);
                } else {
                    setError(result.detail || "Failed to fetch Ayurdaya data");
                }
            } catch (err) {
                setError("Server error.");
            } finally {
                setLoading(false);
            }
        }
        fetchAyurdayaData();
    }, [data]);

    if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-900 text-teal-400 font-bold animate-pulse text-2xl">Calculating Prana (Life Force)...</div>;
    if (error) return <div className="p-8 text-center text-red-500 bg-slate-900 min-h-screen">{error}</div>;

    const score = ayurdayaData.composite_score ?? 0;
    const scoreColor = score < 40 ? 'text-rose-400' : score < 75 ? 'text-amber-400' : 'text-emerald-400';
    const ringStroke = score < 40 ? '#fb7185' : score < 75 ? '#fbbf24' : '#34d399';
    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

    const j = ayurdayaData.jaimini_pairs || {};
    const p = ayurdayaData.pindayu || {};

    const getBadgeStyle = (val) => {
        if (val === 'Long') return 'bg-emerald-900/50 text-emerald-300 border-emerald-500/40';
        if (val === 'Short') return 'bg-rose-900/50 text-rose-300 border-rose-500/40';
        return 'bg-amber-900/50 text-amber-300 border-amber-500/40';
    };

    return (
        <div className="h-screen w-full overflow-hidden bg-slate-950 text-slate-200 p-3 md:p-4 font-sans flex flex-col gap-3">
            {/* Compact Header Bar */}
            <div className="shrink-0 bg-slate-900 rounded-xl border border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-lg md:text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-cyan-400 leading-tight">
                        🧬 Ayurdaya (Life Force & Vitality)
                    </h1>
                    <p className="text-[11px] text-slate-400 truncate">
                        Mathematical vitality reserves combining Pindayu, Nisargayu, and Jaimini Three-Pair methodologies.
                    </p>
                </div>
                <div className="shrink-0 flex items-center gap-2">
                    <span className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300">
                        Score: <strong className={scoreColor}>{score}/100</strong>
                    </span>
                    <span className="px-3 py-1 rounded-lg bg-teal-950/70 border border-teal-500/40 text-xs font-black text-teal-300 uppercase tracking-wider">
                        {ayurdayaData.vitality_band} Capacity
                    </span>
                </div>
            </div>

            {/* Slim Ethical Disclaimer Strip */}
            <div className="shrink-0 bg-amber-950/30 border-l-4 border-amber-500 px-3.5 py-2 rounded-r-lg flex items-center gap-2.5">
                <span className="text-amber-400 text-base shrink-0">⚠️</span>
                <p className="text-[11px] text-amber-200/85 leading-snug">
                    <strong className="text-amber-300 uppercase tracking-wider text-[10px] mr-1">Ethical Disclaimer:</strong>
                    Astrological longevity calculations measure <em>mathematical vitality reserves</em>, not a fatalistic lifespan. Medical science, lifestyle, and environment supersede these calculations.
                </p>
            </div>

            {/* Main 12-Column Single-Screen Body */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
                {/* Left 4 Cols: SVG Composite Vitality Gauge */}
                <div className="lg:col-span-4 min-h-0 bg-slate-900 rounded-2xl border border-slate-800 p-4 flex flex-col items-center justify-between relative overflow-hidden">
                    <div className="absolute top-2 right-3 opacity-10 text-5xl select-none">🧬</div>
                    <div className="w-full text-center">
                        <h2 className="text-sm font-black uppercase tracking-wider text-teal-400">Composite Vitality Gauge</h2>
                        <p className="text-[11px] text-slate-400 mt-0.5">Weighted Prana Index</p>
                    </div>

                    <div className="relative w-44 h-44 flex items-center justify-center my-2">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
                            <circle cx="80" cy="80" r={radius} fill="none" stroke="#1e293b" strokeWidth="12" />
                            <circle
                                cx="80"
                                cy="80"
                                r={radius}
                                fill="none"
                                stroke={ringStroke}
                                strokeWidth="12"
                                strokeLinecap="round"
                                strokeDasharray={circumference}
                                strokeDashoffset={dashOffset}
                                style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
                            />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                            <div className={`text-4xl font-black leading-none ${scoreColor}`}>{score}</div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">out of 100</div>
                        </div>
                    </div>

                    <div className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2.5 text-center">
                        <div className="text-[10px] text-slate-400 uppercase tracking-widest">Vitality Band</div>
                        <div className={`text-lg font-black mt-0.5 ${scoreColor}`}>{ayurdayaData.vitality_band} Capacity</div>
                    </div>
                </div>

                {/* Right 8 Cols: Jaimini Three-Pair + Pindayu Contributions */}
                <div className="lg:col-span-8 min-h-0 flex flex-col gap-3 overflow-hidden">
                    {/* Top Card: Jaimini Three-Pair Method */}
                    <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-black uppercase tracking-wider text-teal-400 flex items-center gap-1.5">
                                    <span>⚖️</span> Jaimini Three-Pair Method
                                </h3>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                    Evaluates longevity from the elemental nature (Movable, Fixed, Dual) of three classical pairs.
                                </p>
                            </div>
                            <div className="px-3 py-1 rounded-lg bg-slate-950 border border-teal-500/40 text-xs">
                                <span className="text-slate-400 mr-1.5">Consensus:</span>
                                <strong className="text-white">{j.final_consensus} Vitality</strong>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            {[
                                { label: 'Lagna & Hora Lagna', value: j.lagna_and_hora },
                                { label: 'Lagna Lord & 8th Lord', value: j.lords_1_and_8 },
                                { label: 'Moon & Saturn', value: j.moon_and_saturn },
                            ].map((pair) => (
                                <div key={pair.label} className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 flex flex-col justify-between gap-2">
                                    <span className="text-xs font-semibold text-slate-300">{pair.label}</span>
                                    <span className={`self-start px-2.5 py-0.5 rounded-md border text-xs font-black uppercase tracking-wide ${getBadgeStyle(pair.value)}`}>
                                        {pair.value || '—'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Bottom Card: Pindayu Contributions (Sri Pati Method) */}
                    <div className="flex-1 min-h-0 bg-slate-900 rounded-2xl border border-slate-800 p-4 flex flex-col justify-between gap-3 overflow-y-auto">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-black uppercase tracking-wider text-teal-400">
                                    Pindayu Contributions (Sri Pati Method)
                                </h3>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                    Life-force points granted by planets based on distance from deep debilitation (exaltation yields maximum vitality).
                                </p>
                            </div>
                            <div className="px-3 py-1 rounded-lg bg-teal-950/60 border border-teal-500/40 text-xs font-bold text-teal-200">
                                Total Base: <strong className="text-teal-300 text-sm ml-1">{p.total_pindayu_years}</strong>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                            {Object.entries(p.planet_contributions || {}).map(([planet, years]) => (
                                <div key={planet} className="bg-slate-950/80 p-3 rounded-xl text-center border border-slate-800 hover:border-teal-500/50 transition-colors flex flex-col justify-center">
                                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{planet}</div>
                                    <div className="text-lg font-black text-slate-100 leading-tight">
                                        {years} <span className="text-[10px] text-slate-500 font-normal">pts</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
