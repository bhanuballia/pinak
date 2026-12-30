import React, { useState, useEffect } from "react";
import axios from "axios";
import { Loader2, Flame, Droplets, Wind, Mountain, Globe, Activity, Heart, ShieldAlert, Sparkles, BookOpen, Info, X } from "lucide-react";

export default function MedicalAstrologyDashboard() {
    const [medicalData, setMedicalData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState("elements"); // "elements", "body", "diagnostics", "remedies"
    const [selectedBodyPart, setSelectedBodyPart] = useState(null);
    const [activeRemedyTab, setActiveRemedyTab] = useState("herbs"); // "herbs", "mantras", "colors", "lifestyle"
    const [showDisclaimer, setShowDisclaimer] = useState(false);

    useEffect(() => {
        const fetchMedicalData = async () => {
            setLoading(true);
            try {
                const localData = JSON.parse(localStorage.getItem('worksheetData'));
                if (!localData || !localData.planet_positions) {
                    throw new Error("No natal chart data found. Please generate a chart first.");
                }

                // Map natal positions
                const natalPositions = {};
                localData.planet_positions.forEach(p => {
                    natalPositions[p.planet] = p.degree;
                });

                // Try to find Ascendant degree
                let ascDeg = 0;
                if (localData.charts && localData.charts.ascendant_degree !== undefined) {
                    ascDeg = localData.charts.ascendant_degree;
                } else if (localData.planet_positions.find(p => p.planet === 'Ascendant')) {
                    ascDeg = localData.planet_positions.find(p => p.planet === 'Ascendant').degree;
                }
                natalPositions["Ascendant"] = ascDeg;

                const response = await axios.post("/api/medical-analysis", {
                    natal_positions: natalPositions,
                    transit_positions: null
                });

                setMedicalData(response.data);
            } catch (err) {
                console.error("Error fetching medical astrology data:", err);
                setError(err.response?.data?.detail || err.message || "Failed to load Ayur Jyotish data.");
            } finally {
                setLoading(false);
            }
        };

        fetchMedicalData();
    }, []);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-slate-950 text-white flex-col gap-4">
                <Loader2 className="w-12 h-12 animate-spin text-emerald-500" />
                <p className="text-xl font-bold animate-pulse">Calculating Tridosha & Health Vulnerabilities...</p>
                <p className="text-slate-400 text-sm">Parsing Kaal Purusha anatomy and transit alignments...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex h-screen items-center justify-center bg-slate-950 text-white">
                <div className="bg-red-900/30 p-8 rounded-xl border border-red-500 max-w-lg text-center backdrop-blur-md">
                    <h2 className="text-2xl font-bold text-red-200 mb-4 flex items-center justify-center gap-2">
                        <ShieldAlert className="w-8 h-8 text-red-400" /> Ayur Jyotish Error
                    </h2>
                    <p className="text-red-100">{error}</p>
                </div>
            </div>
        );
    }

    const { tridosha, panchamahabhuta, vulnerability_timing, body_parts, diagnostics, remedies } = medicalData;
    const { scores: doshaScores, dominant: dominantDosha, secondary: secondaryDosha, prakriti } = tridosha;
    const vuln = vulnerability_timing;

    const elementIcons = {
        Fire: <Flame className="w-5 h-5 text-orange-500" />,
        Water: <Droplets className="w-5 h-5 text-blue-500" />,
        Air: <Wind className="w-5 h-5 text-sky-400" />,
        Earth: <Mountain className="w-5 h-5 text-amber-600" />,
        Space: <Globe className="w-5 h-5 text-purple-400" />
    };

    const elementColors = {
        Fire: "from-orange-500 to-red-600",
        Water: "from-blue-500 to-indigo-600",
        Air: "from-sky-400 to-teal-500",
        Earth: "from-amber-600 to-amber-800",
        Space: "from-purple-500 to-violet-700"
    };

    return (
        <div className="h-screen w-full overflow-hidden bg-slate-950 text-slate-100 p-3 md:p-4 font-sans flex flex-col gap-3">
            {/* Compact Header Bar */}
            <header className="shrink-0 bg-slate-900 rounded-xl border border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-lg md:text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200 flex items-center gap-2 leading-tight">
                        🌿 Ayur Jyotish (Medical Astrology)
                    </h1>
                    <p className="text-[11px] text-slate-400 truncate">
                        Ayurvedic Tridosha balance, Panchamahabhuta elements, Kaal Purusha anatomy, and Vedic remedies.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-xs font-black text-emerald-300 uppercase tracking-wider">
                        Prakriti: {prakriti}
                    </span>

                    <div className={`px-3 py-1 rounded-lg border flex items-center gap-2 text-xs font-black uppercase tracking-wider ${
                        vuln.risk_level === 'High'
                            ? 'bg-red-950/50 border-red-500/50 text-red-300'
                            : vuln.risk_level === 'Moderate'
                            ? 'bg-amber-950/50 border-amber-500/50 text-amber-300'
                            : 'bg-emerald-950/50 border-emerald-500/50 text-emerald-300'
                    }`}>
                        <Activity className="w-3.5 h-3.5 animate-pulse" />
                        <span>{vuln.risk_level} Risk</span>
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowDisclaimer(true)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                        <Info className="w-3.5 h-3.5 text-amber-400" /> Disclaimer
                    </button>
                </div>
            </header>

            {/* Compact Pill Navigation Bar */}
            <nav className="shrink-0 flex flex-wrap items-center gap-2 bg-slate-900/80 p-1.5 rounded-xl border border-slate-800">
                {[
                    { id: "elements", label: "✨ Elements & Tridoshas" },
                    { id: "body", label: "🧬 Kaal Purusha Body" },
                    { id: "diagnostics", label: `❤️ Organ Diagnostics (${diagnostics.length})` },
                    { id: "remedies", label: "🌿 Vedic Remedies" }
                ].map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wide transition-all cursor-pointer ${
                            activeTab === tab.id
                                ? "bg-emerald-600 text-white shadow-sm"
                                : "bg-slate-950/60 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800"
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </nav>

            {/* Single-Screen Main Content Workspace */}
            <main className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-0.5">
                {/* 1. ELEMENTS & TRIDOSHAS */}
                {activeTab === "elements" && (
                    <div className="h-full grid grid-cols-1 lg:grid-cols-2 gap-3">
                        {/* TRIDOSHA ANALYSIS */}
                        <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between gap-4">
                            <div>
                                <div className="flex items-center justify-between gap-2 mb-4">
                                    <h2 className="text-sm font-black uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                                        <Sparkles className="w-4 h-4" /> Tridosha Prakriti Analysis
                                    </h2>
                                    <span className="text-[11px] font-bold text-slate-400">
                                        Dominant: <strong className="text-emerald-300">{dominantDosha}</strong> • Secondary: <strong className="text-slate-200">{secondaryDosha}</strong>
                                    </span>
                                </div>

                                <div className="mb-5 p-3.5 bg-emerald-950/30 border border-emerald-800/50 rounded-xl text-center">
                                    <p className="text-slate-400 uppercase tracking-widest text-[10px] font-bold">Dominant Prakriti (Constitution)</p>
                                    <h3 className="text-2xl font-black text-emerald-300 mt-0.5">{prakriti.toUpperCase()}</h3>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <div className="flex justify-between text-xs mb-1.5">
                                            <span className="font-bold text-sky-400 flex items-center gap-1.5">
                                                <Wind className="w-3.5 h-3.5" /> VATA (Air & Space)
                                            </span>
                                            <span className="font-black text-sky-300">{doshaScores.Vata}%</span>
                                        </div>
                                        <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                                            <div className="bg-sky-500 h-2.5 rounded-full transition-all duration-700" style={{ width: `${doshaScores.Vata}%` }}></div>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex justify-between text-xs mb-1.5">
                                            <span className="font-bold text-orange-400 flex items-center gap-1.5">
                                                <Flame className="w-3.5 h-3.5" /> PITTA (Fire & Water)
                                            </span>
                                            <span className="font-black text-orange-300">{doshaScores.Pitta}%</span>
                                        </div>
                                        <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                                            <div className="bg-orange-500 h-2.5 rounded-full transition-all duration-700" style={{ width: `${doshaScores.Pitta}%` }}></div>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex justify-between text-xs mb-1.5">
                                            <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                                                <Droplets className="w-3.5 h-3.5" /> KAPHA (Earth & Water)
                                            </span>
                                            <span className="font-black text-emerald-300">{doshaScores.Kapha}%</span>
                                        </div>
                                        <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                                            <div className="bg-emerald-500 h-2.5 rounded-full transition-all duration-700" style={{ width: `${doshaScores.Kapha}%` }}></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* PANCHAMAHABHUTA ANALYSIS */}
                        <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between gap-4">
                            <div>
                                <h2 className="text-sm font-black uppercase tracking-wider text-purple-400 mb-4 flex items-center gap-2">
                                    <Globe className="w-4 h-4" /> Panchamahabhuta (5-Element Balance)
                                </h2>

                                <div className="space-y-4">
                                    {Object.entries(panchamahabhuta).map(([element, pct]) => (
                                        <div key={element}>
                                            <div className="flex justify-between items-center text-xs mb-1.5">
                                                <span className="font-bold flex items-center gap-2 text-slate-200">
                                                    {elementIcons[element]}
                                                    {element.toUpperCase()}
                                                </span>
                                                <span className="font-black text-slate-200">{pct}%</span>
                                            </div>
                                            <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                                                <div className={`bg-gradient-to-r ${elementColors[element]} h-2.5 rounded-full transition-all duration-700`} style={{ width: `${pct}%` }}></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. BODY PART MAPPING */}
                {activeTab === "body" && (
                    <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                            <h2 className="text-sm font-black uppercase tracking-wider text-rose-400 flex items-center gap-2">
                                <Activity className="w-4 h-4" /> Kaal Purusha Anatomical Vulnerabilities
                            </h2>
                            <span className="text-[11px] text-slate-400 italic">Click any region to inspect contributing afflictions</span>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                            {body_parts.map((bp) => (
                                <button
                                    key={bp.organ}
                                    type="button"
                                    onClick={() => setSelectedBodyPart(selectedBodyPart?.organ === bp.organ ? null : bp)}
                                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                                        selectedBodyPart?.organ === bp.organ
                                            ? "bg-slate-800 border-teal-500 shadow-md"
                                            : "bg-slate-950/70 hover:bg-slate-800/80 border-slate-800"
                                    }`}
                                >
                                    <div className="flex justify-between items-start gap-1.5">
                                        <div className="min-w-0">
                                            <span className="text-[10px] font-bold text-orange-400 uppercase tracking-wider">Rashi {bp.sign_num}</span>
                                            <h3 className="text-xs font-black text-amber-200 leading-snug truncate" title={bp.organ}>{bp.organ}</h3>
                                        </div>
                                        <span className={`shrink-0 px-1.5 py-0.5 text-[10px] uppercase font-black rounded ${
                                            bp.risk_level === 'High'
                                                ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                                : bp.risk_level === 'Moderate'
                                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                        }`}>
                                            {bp.risk_level}
                                        </span>
                                    </div>
                                    <div>
                                        <div className="flex items-center justify-between text-[11px] mb-1">
                                            <span className="text-slate-400">Score</span>
                                            <span className="font-bold text-slate-200">{bp.score}/100</span>
                                        </div>
                                        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                            <div className={`h-1.5 rounded-full ${
                                                bp.risk_level === 'High' ? 'bg-red-500' : bp.risk_level === 'Moderate' ? 'bg-amber-500' : 'bg-emerald-500'
                                            }`} style={{ width: `${bp.score}%` }}></div>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {selectedBodyPart && (
                            <div className="p-3.5 bg-slate-950 rounded-xl border border-teal-500/40 flex flex-col gap-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-xs font-black text-teal-400 uppercase tracking-wide">
                                        🔍 {selectedBodyPart.organ} (Rashi {selectedBodyPart.sign_num}) — Score {selectedBodyPart.score}/100
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedBodyPart(null)}
                                        className="text-slate-400 hover:text-white text-xs font-bold cursor-pointer"
                                    >
                                        ✕
                                    </button>
                                </div>
                                {!selectedBodyPart.reasons || selectedBodyPart.reasons.length === 0 ? (
                                    <p className="text-xs text-emerald-400">Stable. No malefic planets in transit or birth chart affecting this region.</p>
                                ) : (
                                    <ul className="space-y-1">
                                        {selectedBodyPart.reasons.map((reason, idx) => (
                                            <li key={idx} className="text-xs text-slate-300 flex items-start gap-1.5">
                                                <span className="text-red-400">⚠️</span> {reason}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* 3. SYMPTOM & ORGAN DIAGNOSTIC TABLE */}
                {activeTab === "diagnostics" && (
                    <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800">
                        <h2 className="text-sm font-black uppercase tracking-wider text-amber-400 mb-3 flex items-center gap-2">
                            <Heart className="w-4 h-4" /> Planet & Organ Diagnostic Analysis
                        </h2>

                        <div className="overflow-x-auto rounded-xl border border-slate-800">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider">
                                        <th className="py-2.5 px-3 font-bold">Planet</th>
                                        <th className="py-2.5 px-3 font-bold">Affliction Detail</th>
                                        <th className="py-2.5 px-3 font-bold">Governed Organs</th>
                                        <th className="py-2.5 px-3 font-bold">Potential Symptoms</th>
                                        <th className="py-2.5 px-3 font-bold text-center">Severity</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                    {diagnostics.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="py-6 text-center text-emerald-400 font-semibold bg-emerald-950/10">
                                                ✅ No significant planetary health afflictions found. Planetary systems show balanced energy.
                                            </td>
                                        </tr>
                                    ) : (
                                        diagnostics.map((diag, index) => (
                                            <tr key={index} className="hover:bg-slate-800/50 transition-colors">
                                                <td className="py-2.5 px-3 font-black text-slate-200 whitespace-nowrap">
                                                    <span className="inline-block w-2 h-2 rounded-full bg-amber-500 mr-2"></span>
                                                    {diag.planet}
                                                </td>
                                                <td className="py-2.5 px-3 text-slate-300 font-medium">{diag.affliction}</td>
                                                <td className="py-2.5 px-3 text-amber-300">{diag.organs}</td>
                                                <td className="py-2.5 px-3 text-orange-300">{diag.symptoms}</td>
                                                <td className="py-2.5 px-3 text-center">
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                                        diag.severity === 'High'
                                                            ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                                    }`}>
                                                        {diag.severity}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* 4. VEDIC REMEDIAL ACTIONS */}
                {activeTab === "remedies" && (
                    <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                            <h2 className="text-sm font-black uppercase tracking-wider text-teal-400 flex items-center gap-2">
                                <BookOpen className="w-4 h-4" /> Vedic & Ayurvedic Health Remedies
                            </h2>
                            <div className="flex flex-wrap gap-1.5">
                                {[
                                    { id: "herbs", label: "🌿 Herbs & Spices" },
                                    { id: "mantras", label: "🕉️ Mantras" },
                                    { id: "colors", label: "🎨 Color Therapy" },
                                    { id: "lifestyle", label: "🧘 Lifestyle" }
                                ].map((subtab) => (
                                    <button
                                        key={subtab.id}
                                        type="button"
                                        onClick={() => setActiveRemedyTab(subtab.id)}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            activeRemedyTab === subtab.id
                                                ? "bg-teal-600 text-white"
                                                : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
                                        }`}
                                    >
                                        {subtab.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {activeRemedyTab === "herbs" && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                {remedies.herbs.map((herb, idx) => (
                                    <div key={idx} className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
                                        <span className="text-emerald-400">🌿</span>
                                        <p>{herb}</p>
                                    </div>
                                ))}
                            </div>
                        )}

                        {activeRemedyTab === "mantras" && (
                            <div className="space-y-2.5">
                                {remedies.mantras.length === 0 ? (
                                    <p className="text-slate-400 italic text-xs">No critical mantras necessary. Standard meditation will suffice.</p>
                                ) : (
                                    remedies.mantras.map((mantra, idx) => (
                                        <div key={idx} className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 flex items-center gap-2.5 text-xs text-slate-200 font-mono italic">
                                            <span className="text-teal-400">🕉️</span>
                                            <p>{mantra}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                        {activeRemedyTab === "colors" && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                {remedies.color_therapy.map((col, idx) => (
                                    <div key={idx} className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
                                        <span className="text-purple-400">🎨</span>
                                        <p>{col}</p>
                                    </div>
                                ))}
                            </div>
                        )}

                        {activeRemedyTab === "lifestyle" && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                {remedies.lifestyle.map((life, idx) => (
                                    <div key={idx} className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
                                        <span className="text-sky-400">🧘</span>
                                        <p>{life}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* Disclaimer Modal */}
            {showDisclaimer && (
                <div
                    className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setShowDisclaimer(false)}
                >
                    <div
                        className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                            <h4 className="font-black text-amber-400 text-xs uppercase tracking-wider flex items-center gap-2">
                                ⚠️ Medical Astrology Disclaimer
                            </h4>
                            <button
                                type="button"
                                onClick={() => setShowDisclaimer(false)}
                                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" /> Close
                            </button>
                        </div>
                        <div className="p-5 text-xs text-slate-300 space-y-3 leading-relaxed max-h-[70vh] overflow-y-auto">
                            <p>The information presented on this page is based on traditional principles of Medical Astrology as described in ancient astrological texts and research studies, provided solely for educational, historical, cultural, and research purposes.</p>
                            <p>Interpretations, indications, and astrological combinations should not be regarded as scientifically established medical facts, diagnoses, or medical advice, and must never be used as a substitute for professional medical evaluation.</p>
                            <p>If you have concerns regarding your health, symptoms, medical treatment, medications, or physical or mental well-being, please consult a qualified physician or licensed healthcare practitioner.</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
