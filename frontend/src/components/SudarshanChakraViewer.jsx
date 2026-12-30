import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Loader2, Sun, Moon, Sparkles, Layers } from 'lucide-react';

export default function SudarshanChakraViewer({ birthData: propBirthData }) {
    const [sudarshanData, setSudarshanData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('circular'); // 'circular' | 'synthesis' | 'all_charts'
    const [isAnalysisOpen, setIsAnalysisOpen] = useState(false);

    const getLocalData = () => {
        try {
            return JSON.parse(localStorage.getItem('worksheetData'));
        } catch (e) {
            return null;
        }
    };

    useEffect(() => {
        const localData = getLocalData();
        const birthData = propBirthData || localData;

        const fetchSudarshanData = async () => {
            setLoading(true);
            setError(null);
            try {
                let planetPositions = [];
                let ascDeg = 0.0;

                if (birthData?.chart?.planets) {
                    planetPositions = birthData.chart.planets;
                } else if (birthData?.planet_positions) {
                    planetPositions = birthData.planet_positions;
                }

                const ascPlanet = planetPositions.find(p => p.planet === 'Ascendant' || p.name === 'Ascendant' || p.planet === 'Lagna' || p.name === 'Lagna');
                if (ascPlanet && ascPlanet.fullDegree !== undefined) {
                    ascDeg = ascPlanet.fullDegree;
                } else if (ascPlanet && ascPlanet.degree !== undefined) {
                    ascDeg = ascPlanet.degree;
                } else if (typeof birthData?.chart?.ascendant === 'number') {
                    ascDeg = birthData.chart.ascendant;
                } else if (typeof birthData?.ascendant_deg === 'number') {
                    ascDeg = birthData.ascendant_deg;
                } else if (typeof birthData?.ascendant === 'number') {
                    ascDeg = birthData.ascendant;
                } else if (birthData?.basic_details?.ascendant) {
                    const signs = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
                    const idx = signs.indexOf(birthData.basic_details.ascendant);
                    if (idx >= 0) ascDeg = idx * 30 + 15;
                } else if (typeof birthData?.chart?.ascendant === 'string') {
                    const signs = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
                    const idx = signs.indexOf(birthData.chart.ascendant);
                    if (idx >= 0) ascDeg = idx * 30 + 15;
                }

                const baseUrl = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : '');
                const response = await axios.post(`${baseUrl}/api/sudarshan-chakra`, {
                    planet_positions: planetPositions,
                    ascendant_deg: ascDeg
                });

                setSudarshanData(response.data);
            } catch (err) {
                console.error("Sudarshan Chakra Fetch Error:", err);
                setError("Failed to calculate Sudarshan Chakra.");
            } finally {
                setLoading(false);
            }
        };

        fetchSudarshanData();
    }, [propBirthData]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-[#ffc0cb] min-h-screen text-slate-800">
                <Loader2 className="w-12 h-12 animate-spin text-blue-700 mb-4" />
                <p className="text-lg font-bold text-blue-900">Constructing Circular Sudarshan Chakra...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-8 text-center bg-[#ffc0cb] min-h-screen text-red-700 flex flex-col items-center justify-center">
                <div className="bg-white border border-red-300 p-6 rounded-xl max-w-md shadow-md">
                    <p className="font-bold text-lg mb-2">Error</p>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    if (!sudarshanData) {
        return (
            <div className="p-8 text-center bg-[#ffc0cb] min-h-screen text-slate-700">
                No birth chart data available for Sudarshan Chakra analysis.
            </div>
        );
    }

    const { lagna_reference, chandra_reference, surya_reference, synthesis, report } = sudarshanData;

    // Helper for rendering sign number + planets inside each sector cell matching reference image layout
    const renderSectorCell = (signName, planets, signFontSize = 'text-[12px]') => {
        const signNum = signName ? (ZODIAC_NAMES_INDEX[signName] || '') : '';
        const planetStyles = {
            'Sun': 'text-red-600 font-bold',
            'Moon': 'text-sky-600 font-bold',
            'Mars': 'text-red-500 font-bold',
            'Mercury': 'text-emerald-600 font-bold',
            'Jupiter': 'text-amber-600 font-bold',
            'Venus': 'text-pink-600 font-bold',
            'Saturn': 'text-blue-800 font-bold',
            'Rahu': 'text-slate-700 font-bold',
            'Ketu': 'text-fuchsia-600 font-bold',
            'Ascendant': 'text-slate-900 font-bold'
        };
        const abbrev = {
            'Sun': 'Su', 'Moon': 'Mo', 'Mars': 'Ma', 'Mercury': 'MeR',
            'Jupiter': 'Ju', 'Venus': 'Ve', 'Saturn': 'Sa', 'Rahu': 'Ra', 'Ketu': 'Ke',
            'Ascendant': 'As'
        };

        return (
            <div className="flex items-center justify-center gap-1.5 w-full">
                {/* Sign Number on the left */}
                {signNum && (
                    <span className={`${signFontSize} font-serif text-stone-900 select-none mr-0.5`}>
                        {signNum}
                    </span>
                )}

                {/* Planets stacked vertically with clear spacing when two or more planets exist */}
                {planets && planets.length > 0 && (
                    <div className="flex flex-col items-center justify-center gap-y-1">
                        {planets.map((p, idx) => (
                            <span
                                key={idx}
                                className={`${planetStyles[p] || 'text-slate-900 font-bold'} text-[16px] leading-tight select-none`}
                                style={{ fontFamily: '"Times New Roman", Times, serif' }}
                            >
                                {abbrev[p] || p}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    // Render 3 Concentric Circular Sudarshan Wheel matching reference image design pattern exactly
    const renderCircularChart = () => {
        const getHouseData = (hNo) => synthesis.find(s => s.house === hNo) || {};

        const renderRingSectors = () => {
            const spokes = [];
            const textLabels = [];

            for (let i = 0; i < 12; i++) {
                const houseNo = i + 1;
                const hData = getHouseData(houseNo);

                const startAngleDeg = -105 - (i * 30);
                const midAngleDeg = -90 - (i * 30);

                const midRad = (midAngleDeg * Math.PI) / 180;

                const radStart = (startAngleDeg * Math.PI) / 180;
                const x1 = 300 + 90 * Math.cos(radStart);
                const y1 = 300 + 90 * Math.sin(radStart);
                const x2 = 300 + 270 * Math.cos(radStart);
                const y2 = 300 + 270 * Math.sin(radStart);

                spokes.push(
                    <line key={`spoke-${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1e3a8a" strokeWidth="1.5" />
                );

                const rInner = 120;
                const xInner = 300 + rInner * Math.cos(midRad);
                const yInner = 300 + rInner * Math.sin(midRad);

                const rMid = 180;
                const xMid = 300 + rMid * Math.cos(midRad);
                const yMid = 300 + rMid * Math.sin(midRad);

                const rOuter = 240;
                const xOuter = 300 + rOuter * Math.cos(midRad);
                const yOuter = 300 + rOuter * Math.sin(midRad);

                textLabels.push({
                    house: houseNo,
                    inner: { x: xInner, y: yInner, sign: hData.lagna_sign, planets: hData.lagna_planets },
                    middle: { x: xMid, y: yMid, sign: hData.chandra_sign, planets: hData.chandra_planets },
                    outer: { x: xOuter, y: yOuter, sign: hData.surya_sign, planets: hData.surya_planets }
                });
            }

            return { spokes, textLabels };
        };

        const { spokes, textLabels } = renderRingSectors();

        return (
            <div className="w-full h-full max-w-5xl mx-auto bg-[#ffc0cb] p-1 flex flex-col font-serif overflow-hidden">
                {/* Top Outer Card Container */}
                <div className="flex-1 min-h-0 bg-[#ffffe6] border-2 border-[#3b82f6] rounded-2xl p-2 sm:p-3 shadow-md flex flex-col overflow-hidden">
                    {/* Compact Header Row */}
                    <div className="shrink-0 flex items-center justify-between gap-2 mb-1">
                        <div className="border-2 border-[#1d4ed8] rounded-full px-4 py-0.5 inline-block bg-white shadow-2xs">
                            <h2 className="text-base sm:text-lg font-serif font-black text-slate-900 tracking-wide leading-tight">
                                Sudarshan Chakra
                            </h2>
                        </div>
                        {report && (
                            <button
                                onClick={() => setIsAnalysisOpen(true)}
                                className="bg-amber-600 hover:bg-amber-700 text-xs sm:text-sm text-white font-bold py-1 px-4 rounded-lg shadow-sm transition-colors cursor-pointer"
                            >
                                Analysis
                            </button>
                        )}
                    </div>

                    {/* Responsive Circular Chart Container (1:1 square so HTML planet labels align with SVG rings) */}
                    <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
                        <div className="relative aspect-square h-full max-h-full max-w-full">
                            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 600 600">
                                {/* Inner Ring (Lagna): r = 90 */}
                                <circle cx="300" cy="300" r="90" fill="#ffffe6" stroke="#1e3a8a" strokeWidth="1" />
                                {/* Ring 2 (Chandra): r = 150 */}
                                <circle cx="300" cy="300" r="150" fill="none" stroke="#1e3a8a" strokeWidth="1" />
                                {/* Ring 3 (Surya): r = 210 */}
                                <circle cx="300" cy="300" r="210" fill="none" stroke="#1e3a8a" strokeWidth="1" />
                                {/* Outer Circle: r = 270 */}
                                <circle cx="300" cy="300" r="270" fill="none" stroke="#1e3a8a" strokeWidth="1.5" />

                                {/* 12 Radial Sector Spokes */}
                                {spokes}
                            </svg>

                            {/* Sector Text Overlay Labels */}
                            {textLabels.map((lbl) => (
                                <React.Fragment key={lbl.house}>
                                    {/* Ring 1: Inner (Lagna) */}
                                    <div
                                        className="absolute transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center text-center w-[65px]"
                                        style={{ left: `${(lbl.inner.x / 600) * 100}%`, top: `${(lbl.inner.y / 600) * 100}%` }}
                                    >
                                        {renderSectorCell(lbl.inner.sign, lbl.inner.planets, 'text-[12px]')}
                                    </div>

                                    {/* Ring 2: Middle (Chandra) */}
                                    <div
                                        className="absolute transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center text-center w-[75px]"
                                        style={{ left: `${(lbl.middle.x / 600) * 100}%`, top: `${(lbl.middle.y / 600) * 100}%` }}
                                    >
                                        {renderSectorCell(lbl.middle.sign, lbl.middle.planets, 'text-[13px]')}
                                    </div>

                                    {/* Ring 3: Outer (Surya) */}
                                    <div
                                        className="absolute transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center text-center w-[85px]"
                                        style={{ left: `${(lbl.outer.x / 600) * 100}%`, top: `${(lbl.outer.y / 600) * 100}%` }}
                                    >
                                        {renderSectorCell(lbl.outer.sign, lbl.outer.planets, 'text-[14px]')}
                                    </div>
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Bottom Explanation Footer */}
                <div className="mt-3 flex flex-col items-center gap-4">
                    <div className="text-[18px] sm:text-[18px] text-stone-900 font-sans leading-relaxed px-2 text-center">
                        The Sudarshan Chakra display shows birth chart from the Ascendant, from the Moon and from the Sun.
                    </div>

                </div>
            </div>
        );
    };

    // Sign name to index map (1-12)
    const ZODIAC_NAMES_INDEX = {
        "Aries": 1, "Taurus": 2, "Gemini": 3, "Cancer": 4,
        "Leo": 5, "Virgo": 6, "Libra": 7, "Scorpio": 8,
        "Sagittarius": 9, "Capricorn": 10, "Aquarius": 11, "Pisces": 12
    };

    // Helper for rendering individual North Indian diamond chart boxes
    const renderSingleChart = (title, icon, colorTheme, refData) => {
        const HOUSE_CENTERS = {
            1: { x: 180, y: 92, signX: 180, signY: 162 },
            2: { x: 90, y: 40, signX: 90, signY: 74 },
            3: { x: 40, y: 90, signX: 74, signY: 90 },
            4: { x: 92, y: 180, signX: 162, signY: 180 },
            5: { x: 40, y: 270, signX: 74, signY: 270 },
            6: { x: 90, y: 320, signX: 90, signY: 286 },
            7: { x: 180, y: 268, signX: 180, signY: 198 },
            8: { x: 270, y: 320, signX: 270, signY: 286 },
            9: { x: 320, y: 270, signX: 286, signY: 270 },
            10: { x: 268, y: 180, signX: 198, signY: 180 },
            11: { x: 320, y: 90, signX: 286, signY: 90 },
            12: { x: 270, y: 40, signX: 270, signY: 74 },
        };
        const P_ABBR = {
            Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me',
            Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke',
        };
        const P_COLORS = {
            Sun: '#dc2626', Moon: '#2563eb', Mars: '#b91c1c', Mercury: '#15803d',
            Jupiter: '#b45309', Venus: '#db2777', Saturn: '#1e293b', Rahu: '#6d28d9', Ketu: '#7c2d12',
        };

        return (
            <div className={`h-full min-h-0 p-3 rounded-2xl border-2 ${colorTheme.border} bg-white shadow-md flex flex-col overflow-hidden`}>
                <div className="shrink-0 flex items-center justify-between gap-2 mb-2 border-b border-slate-200 pb-2">
                    <h3 className={`text-sm sm:text-base font-black flex items-center gap-1.5 ${colorTheme.titleText} truncate`}>
                        {icon} {title}
                    </h3>
                    <span className={`px-2.5 py-0.5 text-[11px] font-black rounded-full border shrink-0 ${colorTheme.badge}`}>
                        1st: {refData.sign}
                    </span>
                </div>

                <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden bg-[#ffffe6] rounded-xl border border-amber-300/70 p-1">
                    <svg viewBox="0 0 360 360" className="w-full h-full max-w-full max-h-full">
                        {/* Outer Border & North Indian Diamond Lines */}
                        <rect x="4" y="4" width="352" height="352" fill="#ffffe6" stroke="#1e3a8a" strokeWidth="2.5" />
                        <line x1="4" y1="4" x2="356" y2="356" stroke="#1e3a8a" strokeWidth="1.5" />
                        <line x1="356" y1="4" x2="4" y2="356" stroke="#1e3a8a" strokeWidth="1.5" />
                        <polygon points="180,4 356,180 180,356 4,180" fill="none" stroke="#1e3a8a" strokeWidth="1.8" />

                        {(refData.houses || []).map((h) => {
                            const c = HOUSE_CENTERS[h.house];
                            if (!c) return null;
                            const signNum = ZODIAC_NAMES_INDEX[h.sign_name] || h.house;
                            const plist = h.planets || [];
                            return (
                                <g key={h.house}>
                                    <text
                                        x={c.signX}
                                        y={c.signY}
                                        textAnchor="middle"
                                        dominantBaseline="central"
                                        fill="#92400e"
                                        fontSize="13"
                                        fontWeight="800"
                                    >
                                        {signNum}
                                    </text>
                                    {plist.map((p, pIdx) => {
                                        const row = Math.floor(pIdx / 2);
                                        const col = pIdx % 2;
                                        const countInRow = Math.min(2, plist.length - row * 2);
                                        const dx = countInRow === 2 ? (col === 0 ? -18 : 18) : 0;
                                        const totalRows = Math.ceil(plist.length / 2);
                                        const dy = (row - (totalRows - 1) / 2) * 18;
                                        const abbr = P_ABBR[p.name] || p.name?.slice(0, 2);
                                        return (
                                            <text
                                                key={`${p.name}-${pIdx}`}
                                                x={c.x + dx}
                                                y={c.y + dy}
                                                textAnchor="middle"
                                                dominantBaseline="central"
                                                fill={P_COLORS[p.name] || '#0f172a'}
                                                fontSize="15.5"
                                                fontWeight="900"
                                            >
                                                {abbr}{p.is_retrograde ? '*' : ''}
                                            </text>
                                        );
                                    })}
                                </g>
                            );
                        })}
                    </svg>
                </div>
            </div>
        );
    };

    return (
        <div className="h-screen w-screen overflow-hidden bg-[#ffc0cb] text-slate-900 p-2 font-sans flex flex-col gap-2">
            {/* Compact Header Navigation */}
            <div className="shrink-0 max-w-7xl w-full mx-auto bg-white border border-pink-300 px-4 py-2 rounded-2xl shadow-sm flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <Layers className="w-6 h-6 text-blue-700 shrink-0" />
                    <div>
                        <h1 className="text-lg md:text-xl font-black text-blue-900 leading-none">
                            Sudarshan Chakra (सुदर्शन चक्र)
                        </h1>
                        <p className="text-[11px] text-slate-600 hidden sm:block">
                            3-in-1 Concentric Wheel (Inner: Lagna, Middle: Chandra, Outer: Surya)
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-300">
                    <button
                        onClick={() => setActiveTab('circular')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === 'circular'
                            ? 'bg-gradient-to-r from-blue-700 to-indigo-800 text-white shadow-sm font-black'
                            : 'text-slate-700 hover:text-blue-900 hover:bg-slate-200'
                            }`}
                    >
                        ⭕ Circular Wheel Chart
                    </button>
                    <button
                        onClick={() => setActiveTab('synthesis')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === 'synthesis'
                            ? 'bg-gradient-to-r from-blue-700 to-indigo-800 text-white shadow-sm font-black'
                            : 'text-slate-700 hover:text-blue-900 hover:bg-slate-200'
                            }`}
                    >
                        ⚡ House Synthesis
                    </button>
                    <button
                        onClick={() => setActiveTab('all_charts')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === 'all_charts'
                            ? 'bg-gradient-to-r from-blue-700 to-indigo-800 text-white shadow-sm font-black'
                            : 'text-slate-700 hover:text-blue-900 hover:bg-slate-200'
                            }`}
                    >
                        🏛️ Individual Charts
                    </button>
                    <button
                        type="button"
                        onClick={() => window.close()}
                        className="px-2.5 py-1.5 text-xs font-bold rounded-lg bg-white hover:bg-slate-200 text-slate-800 border border-slate-300 cursor-pointer"
                    >
                        ✕ Close
                    </button>
                </div>
            </div>

            <div className="flex-1 min-h-0 max-w-7xl w-full mx-auto overflow-hidden flex flex-col">
                {activeTab === 'circular' && (
                    <div className="h-full min-h-0 flex flex-col overflow-hidden [&>div]:!h-full [&>div]:!flex [&>div]:!flex-col [&_svg]:!max-h-full">
                        {renderCircularChart()}
                    </div>
                )}

                {activeTab === 'synthesis' && (
                    <div className="h-full min-h-0 bg-white border border-slate-300 rounded-2xl p-3 shadow-sm overflow-auto">
                        <table className="w-full text-left border-collapse min-w-[700px]">
                            <thead>
                                <tr className="border-b border-slate-300 text-slate-700 text-xs uppercase font-bold bg-slate-100">
                                    <th className="py-2 px-3">House</th>
                                    <th className="py-2 px-3 text-emerald-800">Lagna (Inner Ring)</th>
                                    <th className="py-2 px-3 text-sky-800">Chandra (Middle Ring)</th>
                                    <th className="py-2 px-3 text-amber-800">Surya (Outer Ring)</th>
                                    <th className="py-2 px-3 text-center">Combined Focus</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 text-[16px]">
                                {synthesis.map((h) => (
                                    <tr key={h.house} className="hover:bg-slate-50 transition-colors">
                                        <td className="py-1 px-3 font-black text-blue-900 whitespace-nowrap">
                                            House {h.house}
                                        </td>
                                        <td className="py-1 px-3 whitespace-nowrap">
                                            <span className="font-semibold text-slate-800">{h.lagna_sign}</span>
                                            <span className="text-slate-400 mx-1.5">•</span>
                                            <span className="text-emerald-700 font-bold">{h.lagna_planets.join(', ') || '-'}</span>
                                        </td>
                                        <td className="py-1 px-3 whitespace-nowrap">
                                            <span className="font-semibold text-slate-800">{h.chandra_sign}</span>
                                            <span className="text-slate-400 mx-1.5">•</span>
                                            <span className="text-sky-700 font-bold">{h.chandra_planets.join(', ') || '-'}</span>
                                        </td>
                                        <td className="py-1 px-3 whitespace-nowrap">
                                            <span className="font-semibold text-slate-800">{h.surya_sign}</span>
                                            <span className="text-slate-400 mx-1.5">•</span>
                                            <span className="text-amber-700 font-bold">{h.surya_planets.join(', ') || '-'}</span>
                                        </td>
                                        <td className="py-1 px-3 text-center whitespace-nowrap">
                                            <span
                                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${h.impact_score >= 4
                                                    ? 'bg-red-100 text-red-800 border border-red-300'
                                                    : h.impact_score >= 2
                                                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                                        : 'bg-slate-100 text-slate-600'
                                                    }`}
                                            >
                                                {h.impact_score} Planets Active
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {activeTab === 'all_charts' && (
                    <div className="h-full min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-3 overflow-hidden">
                        {renderSingleChart('Lagna Kundali (Inner Ring)', <Sparkles className="w-5 h-5 text-emerald-600" />, {
                            bg: 'bg-emerald-50/50', border: 'border-emerald-300', titleText: 'text-stone-900',
                            badge: 'bg-emerald-100 text-stone-900 border-emerald-400', activeHouseBg: 'bg-emerald-100/10',
                            activeHouseBorder: 'border-emerald-400', planetTag: 'bg-emerald-200 text-stone-900 border border-emerald-400'
                        }, lagna_reference)}

                        {renderSingleChart('Chandra Kundali (Middle Ring)', <Moon className="w-5 h-5 text-sky-600" />, {
                            bg: 'bg-sky-50/50', border: 'border-sky-300', titleText: 'text-stone-900',
                            badge: 'bg-sky-100 text-stone-900 border-sky-400', activeHouseBg: 'bg-sky-100/70',
                            activeHouseBorder: 'border-sky-400', planetTag: 'bg-sky-200 text-stone-900 border border-sky-400'
                        }, chandra_reference)}

                        {renderSingleChart('Surya Kundali (Outer Ring)', <Sun className="w-5 h-5 text-amber-600" />, {
                            bg: 'bg-amber-50/50', border: 'border-amber-300', titleText: 'text-amber-900',
                            badge: 'bg-amber-100 text-amber-900 border-amber-400', activeHouseBg: 'bg-amber-100/70',
                            activeHouseBorder: 'border-amber-400', planetTag: 'bg-amber-200 text-amber-900 border border-amber-400'
                        }, surya_reference)}
                    </div>
                )}
            </div>

            {/* Analysis Modal */}
            {isAnalysisOpen && report && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-rose-50 w-full max-w-2xl rounded-2xl shadow-2xl border border-amber-500/40 flex flex-col max-h-[90vh]">
                        <div className="flex items-center justify-between p-4 border-b border-slate-700/20 bg-white/50 rounded-t-2xl">
                            <h3 className="text-xl font-bold text-amber-900 flex items-center gap-2">
                                <span>✨</span> Sudarshan Chakra Analysis
                            </h3>
                            <button
                                onClick={() => setIsAnalysisOpen(false)}
                                className="text-slate-500 hover:text-rose-600 transition-colors p-1"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto custom-scrollbar text-[16px] whitespace-pre-wrap leading-relaxed text-slate-900 font-sans">
                            {report}
                        </div>
                        <div className="p-4 border-t border-slate-700/20 bg-white/50 rounded-b-2xl flex justify-end">
                            <button
                                onClick={() => setIsAnalysisOpen(false)}
                                className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-2 px-6 rounded-xl transition-colors"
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
