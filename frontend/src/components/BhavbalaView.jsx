import React from "react";

const bhavaBalaData = {
    rashi: ["Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis", "Ari", "Tau"],
    degree: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    fromLord: [382, 392, 548, 382, 396, 397, 463, 478, 478, 463, 397, 396],
    digBala: [60, 10, 10, 30, 20, 50, 0, 40, 20, 0, 50, 40],
    drishti: [-34, 16, -29, -45, 34, 36, 49, 2, -24, -38, -49, -59],
    planetsIn: [0, 0, 0, 0, 0, -60, -60, -60, 60, 0, 60, 0],
    dayNight: [15, 0, 15, 15, 15, 15, 0, 0, 15, 0, 0, 0],
    total: [7, 7, 9, 6, 8, 7, 8, 8, 9, 7, 8, 6],
};

// Mock data for Samudaya Ashtakavarga based on the image's bar heights
// Let's say max value is 50, Auspicious > 30, Neutral 20-30, Inauspicious < 20
// The bars visually:
// 1(Gem): ~25 (Gray)
// 2(Can): ~35 (Blue)
// 3(Leo): ~25 (Gray)
// 4(Vir): ~25 (Gray)
// 5(Lib): ~24 (Gray)
// 6(Sco): ~37 (Blue)
// 7(Sag): ~23 (Gray)
// 8(Cap): ~23 (Gray)
// 9(Aqu): ~33 (Blue)
// 10(Pis): ~24 (Gray)
// 11(Ari): ~28 (Gray)
// 12(Tau): ~15 (Red)
const ashtakavargaData = [
    { sign: "Gem", house: 1, val: 25 },
    { sign: "Can", house: 2, val: 35 },
    { sign: "Leo", house: 3, val: 25 },
    { sign: "Vir", house: 4, val: 25 },
    { sign: "Lib", house: 5, val: 24 },
    { sign: "Sco", house: 6, val: 37 },
    { sign: "Sag", house: 7, val: 23 },
    { sign: "Cap", house: 8, val: 23 },
    { sign: "Aqu", house: 9, val: 33 },
    { sign: "Pis", house: 10, val: 24 },
    { sign: "Ari", house: 11, val: 28 },
    { sign: "Tau", house: 12, val: 15 },
];

export default function BhavbalaView({ data, onlyTable = false }) {
    const houses = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const maxTotal = Math.max(...bhavaBalaData.total);
    const minTotal = Math.min(...bhavaBalaData.total);
    const strongestHouses = houses.filter((_, i) => bhavaBalaData.total[i] === maxTotal);
    const auspiciousSavCount = ashtakavargaData.filter(d => d.val >= 30).length;

    const renderBhavaBalaTable = () => (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col w-full">
            <div className="px-4 py-2 bg-indigo-950 text-white flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-widest"> Bhava Bala (12-House Strength Matrix)</span>
                <span className="text-[10px] text-indigo-200 font-bold uppercase">Virupas → Total Rupas</span>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-center text-[12px] border-collapse">
                    <thead>
                        <tr className="bg-indigo-50/80 border-b border-indigo-200 text-indigo-950 font-black">
                            <th className="text-left px-3 py-1.5 uppercase text-[10px] tracking-wider">Component</th>
                            {houses.map(h => (
                                <th key={h} className="px-2 py-1.5 font-black">H{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700 font-mono">
                        <tr className="bg-slate-50/70 font-sans font-bold text-slate-900">
                            <td className="text-left px-3 py-1 text-[14px]">Rashi</td>
                            {bhavaBalaData.rashi.map((v, i) => <td key={i} className="px-2 py-1">{v}</td>)}
                        </tr>
                        <tr className="hover:bg-slate-50">
                            <td className="text-left px-3 py-1 font-sans font-semibold text-slate-900 text-[14px]">Degree</td>
                            {bhavaBalaData.degree.map((v, i) => <td key={i} className="px-2 py-1">{v}°</td>)}
                        </tr>
                        <tr className="hover:bg-slate-50">
                            <td className="text-left px-3 py-1 font-sans font-semibold text-slate-900 text-[14px]">Bhavadhipati (Lord)</td>
                            {bhavaBalaData.fromLord.map((v, i) => <td key={i} className="px-2 py-1">{v}</td>)}
                        </tr>
                        <tr className="hover:bg-slate-50">
                            <td className="text-left px-3 py-1 font-sans font-semibold text-slate-900 text-[14px]">Bhava Dig Bala</td>
                            {bhavaBalaData.digBala.map((v, i) => <td key={i} className="px-2 py-1">{v}</td>)}
                        </tr>
                        <tr className="hover:bg-slate-50">
                            <td className="text-left px-3 py-1 font-sans font-semibold text-slate-900 text-[14px]">Bhava Drishti</td>
                            {bhavaBalaData.drishti.map((v, i) => (
                                <td key={i} className={`px-2 py-1 font-bold ${v > 0 ? 'text-emerald-700' : v < 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                                    {v > 0 ? `+${v}` : v}
                                </td>
                            ))}
                        </tr>
                        <tr className="hover:bg-slate-50">
                            <td className="text-left px-3 py-1 font-sans font-semibold text-slate-900 text-[14px]">Planets In</td>
                            {bhavaBalaData.planetsIn.map((v, i) => (
                                <td key={i} className={`px-2 py-1 font-bold ${v > 0 ? 'text-emerald-700' : v < 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                                    {v > 0 ? `+${v}` : v}
                                </td>
                            ))}
                        </tr>
                        <tr className="hover:bg-slate-50">
                            <td className="text-left px-3 py-1 font-sans font-semibold text-slate-900 text-[14px]">Day-Night</td>
                            {bhavaBalaData.dayNight.map((v, i) => <td key={i} className="px-2 py-1">{v}</td>)}
                        </tr>
                        <tr className="bg-amber-50/80 border-t-2 border-indigo-900 font-black text-indigo-950">
                            <td className="text-left px-3 py-1.5 font-sans uppercase text-[14px] tracking-wider">Total (Rupas)</td>
                            {bhavaBalaData.total.map((v, i) => (
                                <td key={i} className="px-1.5 py-1.5">
                                    <span className={`inline-block px-2 py-0.5 rounded-md text-[14px] font-black ${v === maxTotal
                                        ? 'bg-emerald-600 text-white'
                                        : v === minTotal
                                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                            : 'bg-white text-indigo-950 border border-indigo-200'
                                        }`}>
                                        {v}
                                    </span>
                                </td>
                            ))}
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );

    const renderAshtakavargaChart = () => {
        const AUSPICIOUS_LINE = 30;
        const NEUTRAL_LINE = 20;
        const MAX_VAL = 50;

        return (
            <div className="flex-1 min-h-0 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col w-full">
                <div className="px-4 py-2 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <span className="text-xs font-black uppercase tracking-widest"> Samudaya Ashtakavarga (SAV Bindu Distribution)</span>
                    <div className="flex items-center gap-3 text-[10px] font-bold">
                        <span className="flex items-center gap-1 text-indigo-300"><span className="w-2.5 h-2.5 rounded-xs bg-indigo-500 inline-block"></span>Auspicious (≥30)</span>
                        <span className="flex items-center gap-1 text-slate-300"><span className="w-2.5 h-2.5 rounded-xs bg-slate-400 inline-block"></span>Neutral (20–29)</span>
                        <span className="flex items-center gap-1 text-rose-300"><span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block"></span>Inauspicious (&lt;20)</span>
                    </div>
                </div>

                <div className="flex-1 min-h-0 p-2.5 flex flex-col">
                    <div className="flex-1 min-h-0 relative border-l-2 border-b-2 border-slate-300 flex items-end pt-4 px-4 gap-2">
                        {/* Threshold Guide Lines */}
                        <div className="absolute left-0 right-0 border-t border-dashed border-indigo-400/70 z-0" style={{ bottom: `${(AUSPICIOUS_LINE / MAX_VAL) * 100}%` }}>
                            <span className="absolute right-1 -top-4 text-[9px] font-bold text-indigo-600 bg-white/80 px-1 rounded">30 · Auspicious</span>
                        </div>
                        <div className="absolute left-0 right-0 border-t border-dashed border-amber-400/70 z-0" style={{ bottom: `${(NEUTRAL_LINE / MAX_VAL) * 100}%` }}>
                            <span className="absolute right-1 -top-4 text-[9px] font-bold text-amber-700 bg-white/80 px-1 rounded">20 · Neutral</span>
                        </div>

                        {ashtakavargaData.map((d, i) => {
                            const barClass =
                                d.val >= AUSPICIOUS_LINE
                                    ? 'bg-gradient-to-t from-indigo-700 to-indigo-400 border-indigo-800'
                                    : d.val < NEUTRAL_LINE
                                        ? 'bg-gradient-to-t from-rose-700 to-rose-400 border-rose-800'
                                        : 'bg-gradient-to-t from-slate-500 to-slate-300 border-slate-600';

                            return (
                                <div key={i} className="flex-1 h-full flex flex-col items-center justify-end z-10 min-w-0">
                                    <span className="text-[10px] font-mono font-black text-slate-800 mb-0.5">{d.val}</span>
                                    <div
                                        className={`w-full max-w-[44px] rounded-t-md border-t border-l border-r shadow-xs transition-all duration-500 ${barClass}`}
                                        style={{ height: `${(d.val / MAX_VAL) * 100}%` }}
                                        title={`House ${d.house} (${d.sign}): ${d.val} Bindus`}
                                    />
                                </div>
                            );
                        })}
                    </div>

                    {/* X-Axis Labels */}
                    <div className="flex px-4 gap-2 pt-1.5 text-center">
                        {ashtakavargaData.map((d, i) => (
                            <div key={i} className="flex-1 min-w-0">
                                <div className="text-[11px] font-black text-indigo-950 leading-tight">{d.sign}</div>
                                <div className="text-[10px] font-bold text-slate-500 leading-tight">H{d.house}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    };

    if (onlyTable) {
        return <div className="w-full">{renderBhavaBalaTable()}</div>;
    }

    return (
        <div className="h-screen max-h-full w-full overflow-hidden bg-slate-50 p-2.5 font-sans flex flex-col gap-2">
            {/* Compact Header Bar */}
            <header className="shrink-0 bg-white rounded-xl border border-slate-200 shadow-xs px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h1 className="text-base md:text-lg font-black text-slate-900 uppercase tracking-wide leading-tight">
                        🏛️ Bhava Bala & Samudaya Ashtakavarga
                    </h1>
                    <p className="text-[11px] text-slate-500">
                        12-House Strength Breakdown & Sarvashtakavarga Bindu Chart
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800">
                        Strongest: H{strongestHouses.join(', H')} ({maxTotal} Rupa)
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800">
                        Auspicious SAV: {auspiciousSavCount}/12 Houses
                    </span>
                </div>
            </header>

            {/* Top Table + Bottom Chart */}
            <div className="shrink-0">{renderBhavaBalaTable()}</div>
            {renderAshtakavargaChart()}
        </div>
    );
}
