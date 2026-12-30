import React, { useState, useEffect } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import ZodiacChart from "./ZodiacChart";
import VimshottariTable from "./VimshottariTable";
import { fetchReportData } from "../services/api";

const PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
const ABBREV = { Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke" };
const PLANET_COLORS_CLASSIC = { Sun: "#cc0000", Moon: "#000000", Mars: "#cc0000", Mercury: "#008000", Jupiter: "#ff8c00", Venus: "#ff00ff", Saturn: "#0000ff", Rahu: "#888888", Ketu: "#888888" };

const ShadbalaRatioChart = ({ title, data }) => {
    return (
        <div className="flex flex-col h-full bg-white border border-[#8ec5e6] overflow-hidden">
            <div className="bg-[#f0f8fc] border-b border-[#8ec5e6] px-2 py-1 text-[11px] font-bold tracking-tight text-[#0a4d7a] flex justify-between items-center">
                <span>{title}</span>
            </div>
            <div className="flex-1 relative border-x border-b border-black overflow-hidden m-2 shadow-sm">
                <div className="absolute inset-0 top-0 h-1/2 bg-[#009900]"></div>
                <div className="absolute inset-0 top-1/2 h-1/2 bg-[#ff0000]"></div>
                <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-black z-10"></div>
                <div className="absolute inset-0 flex flex-row items-end gap-1 px-1">
                    {data.slice(0, 7).map(s => {
                        const ratio = s.shadbala;
                        const clampedRatio = Math.min(Math.max(ratio, 0), 2.0);
                        const barHeightPct = (clampedRatio / 2.0) * 100;
                        return (
                            <div key={s.name} className="relative flex-1 border-r border-black last:border-r-0 flex flex-col justify-end items-center" style={{ height: `${barHeightPct}%`, backgroundColor: "#fffff0", borderTop: "1px solid #000", borderLeft: "1px solid #000" }}>
                                <span className="text-[12px] font-bold font-serif leading-none mb-0.5" style={{ color: PLANET_COLORS_CLASSIC[s.name] }}>{ABBREV[s.name]}</span>
                                <span className="text-[10px] font-serif leading-none mb-2 text-black">{ratio.toFixed(2)}</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

const NAKSHATRA_NAMES = [
    "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
    "Punarvasu", "Pushya", "Ashlesha", "Magha", "P.Phalguni", "U.Phalguni",
    "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshta",
    "Moola", "P.Ashadha", "U.Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
    "P.Bhadrapada", "U.Bhadrapada", "Revati"
];

const NAKSHATRA_LORDS_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];

const NAKSHATRA_NAMA_AKSHARAS = [
    ["Chu", "Che", "Cho", "La"],      // Ashwini
    ["Lee", "Loo", "Lay", "Lo"],      // Bharani
    ["A", "Ee", "Oo", "Ea"],          // Krittika
    ["O", "Va", "Vi", "Vu"],          // Rohini
    ["Ve", "Vo", "Ka", "Ki"],         // Mrigashira
    ["Ku", "Gha", "Ng", "Chha"],      // Ardra
    ["Ke", "Ko", "Ha", "Hi"],         // Punarvasu
    ["Hu", "He", "Ho", "Da"],         // Pushya
    ["De", "Do", "De", "Do"],         // Ashlesha
    ["Ma", "Mi", "Mu", "Me"],         // Magha
    ["Mo", "Ta", "Ti", "Tu"],         // Purva Phalguni
    ["Te", "To", "Pa", "Pee"],        // Uttara Phalguni
    ["Pu", "Sha", "Na", "Tha"],       // Hasta
    ["Pe", "Po", "Ra", "Re"],         // Chitra
    ["Ru", "Re", "Ro", "Ta"],         // Swati
    ["Ti", "Tu", "Te", "To"],         // Vishakha
    ["Na", "Ni", "Nu", "Ne"],         // Anuradha
    ["No", "Ya", "Yi", "Yu"],         // Jyeshta
    ["Ye", "Yo", "Bha", "Bhi"],       // Moola
    ["Bhu", "Dha", "Pha", "Dha"],     // Purva Ashadha
    ["Bhe", "Bho", "Ja", "Ji"],       // Uttara Ashadha
    ["Ju", "Khe", "Kho", "Ga"],       // Shravana
    ["Ga", "Gi", "Gu", "Ge"],         // Dhanishta
    ["Go", "Sa", "Si", "Su"],         // Shatabhisha
    ["Se", "So", "Da", "Di"],         // Purva Bhadrapada
    ["Du", "Tha", "Jha", "Da"],       // Uttara Bhadrapada
    ["De", "Do", "Cha", "Chi"]        // Revati
];

const formatDegInSign = (absDeg) => {
    if (typeof absDeg !== 'number') return '00°00\'00"';
    const degInSign = (absDeg % 30 + 30) % 30;
    const d = Math.floor(degInSign);
    const m = Math.floor((degInSign - d) * 60);
    const s = Math.floor(((degInSign - d) * 60 - m) * 60);
    return `${d.toString().padStart(2, '0')}°${m.toString().padStart(2, '0')}'${s.toString().padStart(2, '0')}"`;
};

const DegreeTable = ({ pPos, worksheetData }) => {
    const lagnaSignIndex = getLagnaSignIndex(worksheetData || {});
    const ascendantDeg = worksheetData?.charts?.houses?.[1]?.cusp_deg ?? worksheetData?.charts?.houses?.["1"]?.cusp_deg ?? pPos.find(x => x.is_ascendant || x.planet === "Ascendant" || x.name === "Ascendant")?.degree ?? 0;

    const rows = [
        { id: "As", name: "Ascendant", isLagna: true, color: "#ff8c00" },
        ...PLANETS.map(p => ({ id: p, name: p, color: PLANET_COLORS_CLASSIC[p] }))
    ];

    return (
        <div className="flex-1 overflow-auto custom-scrollbar bg-[#ffffe0]">
            <table className="w-full text-[11px] font-serif text-left border-collapse">
                <thead className="bg-[#f0f0f0] border-b border-[#cccccc] shadow-sm sticky top-0 z-10">
                    <tr>
                        <th className="font-normal text-black px-2 py-1 border-r border-[#cccccc]"></th>
                        <th className="font-normal text-black px-2 py-1 border-r border-[#cccccc]">Degree</th>
                        <th className="font-normal text-black px-2 py-1 border-r border-[#cccccc]">RC</th>
                        <th className="font-normal text-black px-2 py-1 border-r border-[#cccccc]">Nakshatra</th>
                        <th className="font-normal text-black px-2 py-1 border-r border-[#cccccc]">Nama</th>
                        <th className="font-normal text-black px-2 py-1 border-r border-[#cccccc]">p#,lrd/sb/ssb</th>
                        <th className="font-normal text-black px-2 py-1">Func.</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map(r => {
                        let absDeg = 0;
                        let found = null;
                        let isRetro = false;
                        let isCombust = false;

                        if (r.isLagna) {
                            absDeg = ascendantDeg;
                        } else {
                            found = pPos.find(x => x.name === r.id || x.planet === r.id);
                            absDeg = found?.degree ?? found?.normDegree ?? 0;
                            isRetro = !!(found?.is_retrograde || found?.retrograde);
                            isCombust = !!(found?.is_combust || found?.combust);
                        }

                        let rc = "";
                        if (isRetro && isCombust) rc = "RC";
                        else if (isRetro) rc = "R";
                        else if (isCombust) rc = "C";

                        const nakIdx = Math.floor(((absDeg % 360 + 360) % 360) / (360 / 27));
                        const degInNak = ((absDeg % 360 + 360) % 360) % (360 / 27);
                        const pada = Math.floor(degInNak / ((360 / 27) / 4)) + 1;

                        const nakName = NAKSHATRA_NAMES[nakIdx] || found?.nakshatra || "Ashwini";
                        const namaAkshara = found?.nama_akshara || found?.nama || NAKSHATRA_NAMA_AKSHARAS[nakIdx]?.[pada - 1] || "-";

                        const starLord = found?.nakshatra_lord || found?.star_lord || NAKSHATRA_LORDS_ORDER[nakIdx % 9];
                        const starLordAbbrev = ABBREV[starLord] || starLord.substring(0, 2);

                        const subLord = found?.sub_lord || found?.sub || NAKSHATRA_LORDS_ORDER[(nakIdx + pada) % 9];
                        const subLordAbbrev = ABBREV[subLord] || subLord.substring(0, 2);

                        const ssb = found?.sub_sub_lord || found?.ssb || NAKSHATRA_LORDS_ORDER[(nakIdx + pada + 1) % 9];
                        const ssbAbbrev = ABBREV[ssb] || ssb.substring(0, 2);

                        const pLrdStr = `${pada},${starLordAbbrev}/${subLordAbbrev}/${ssbAbbrev}`;
                        const funcStr = getFunctionalNature(lagnaSignIndex, r.id);
                        const funcColor = funcStr === "Benefic" ? "text-emerald-700 font-semibold" : funcStr === "Malefic" ? "text-red-700 font-semibold" : "text-amber-700 font-semibold";

                        return (
                            <tr key={r.id} className="border-b border-[#eeeeee] last:border-0 hover:bg-[#fffacd] transition-colors">
                                <td className="px-1 py-0.5 font-bold border-r border-[#eeeeee]" style={{ color: r.color }}>{r.name}</td>
                                <td className="px-1 py-0.5 text-black border-r border-[#eeeeee] font-mono">{formatDegInSign(absDeg)}</td>
                                <td className="px-1 py-0.5 text-red-700 font-bold border-r border-[#eeeeee]">{rc}</td>
                                <td className="px-1 py-0.5 text-black border-r border-[#eeeeee]">{nakName}</td>
                                <td className="px-1 py-0.5 text-indigo-900 font-bold border-r border-[#eeeeee]">{namaAkshara}</td>
                                <td className="px-1 py-0.5 text-black border-r border-[#eeeeee] font-mono">{pLrdStr}</td>
                                <td className={`px-2 py-0.5 ${funcColor}`}>{funcStr}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

const getLagnaSignIndex = (data) => {
    const lagnaHouse = data?.charts?.houses?.[1] || data?.charts?.houses?.["1"] || {};
    let idx = lagnaHouse.sign_index;
    if (idx === undefined && lagnaHouse.cusp_deg !== undefined) {
        idx = Math.floor(lagnaHouse.cusp_deg / 30);
    }
    if (idx === undefined) {
        idx = data?.charts?.ascendant_sign_index || 0;
    }
    return idx;
};

const getFunctionalNature = (lagnaIdx, planetName) => {
    const lagnaMap = {
        0: { benefic: ["Sun", "Moon", "Mars", "Jupiter"], malefic: ["Mercury", "Venus", "Saturn"] },
        1: { benefic: ["Sun", "Mercury", "Saturn", "Mars"], malefic: ["Moon", "Jupiter", "Venus"] },
        2: { benefic: ["Venus"], malefic: ["Sun", "Mars", "Jupiter"] },
        3: { benefic: ["Moon", "Mars", "Jupiter"], malefic: ["Mercury", "Venus", "Saturn"] },
        4: { benefic: ["Sun", "Mars", "Jupiter"], malefic: ["Moon", "Mercury", "Venus", "Saturn"] },
        5: { benefic: ["Venus"], malefic: ["Moon", "Mars", "Jupiter"] },
        6: { benefic: ["Mercury", "Saturn", "Venus"], malefic: ["Sun", "Moon", "Mars", "Jupiter"] },
        7: { benefic: ["Moon", "Sun", "Jupiter"], malefic: ["Mercury", "Venus", "Saturn"] },
        8: { benefic: ["Sun", "Mars"], malefic: ["Venus", "Saturn", "Mercury"] },
        9: { benefic: ["Mercury", "Venus", "Saturn"], malefic: ["Moon", "Mars", "Jupiter"] },
        10: { benefic: ["Venus", "Saturn", "Mars"], malefic: ["Moon", "Jupiter"] },
        11: { benefic: ["Moon", "Mars", "Jupiter"], malefic: ["Sun", "Venus", "Saturn"] }
    };
    const lagnaData = lagnaMap[lagnaIdx] || { benefic: [], malefic: [] };
    if (planetName === "Rahu" || planetName === "Ketu") return "Malefic";
    if (lagnaData.benefic.includes(planetName)) return "Benefic";
    if (lagnaData.malefic.includes(planetName)) return "Malefic";
    return "Neutral";
};

const calculateJaiminiKarakas = (planetPositions) => {
    if (!planetPositions || !Array.isArray(planetPositions)) return {};
    const planetsFor7 = planetPositions.filter(p => !["Rahu", "Ketu", "Ascendant", "Lagna", "Uranus", "Neptune", "Pluto"].includes(p.planet || p.name));
    const sorted7 = [...planetsFor7].sort((a, b) => ((b.degree || b.normDegree || 0) % 30) - ((a.degree || a.normDegree || 0) % 30));
    const k7Names = ["AK", "AmK", "BK", "MK", "PiK", "GK", "DK"];
    const k7 = {};
    sorted7.forEach((p, idx) => {
        if (idx < 7) k7[p.planet || p.name] = k7Names[idx];
    });
    return k7;
};

const getSBRanks = (strengthPlanets) => {
    if (!strengthPlanets) return {};
    const validPlanets = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
    const sbList = validPlanets.map(p => ({
        planet: p,
        sb: strengthPlanets[p]?.total || strengthPlanets[p]?.ratio_data?.ratio || 0
    }));
    sbList.sort((a, b) => b.sb - a.sb);
    const ranks = {};
    sbList.forEach((item, idx) => {
        if (item.sb > 0) ranks[item.planet] = idx + 1;
    });
    return ranks;
};

const getBaladiAge = (deg, signIdx) => {
    const degInSign = (deg || 0) % 30;
    const isOddSign = (signIdx || 0) % 2 === 0;
    if (isOddSign) {
        if (degInSign < 6) return "Infant";
        if (degInSign < 12) return "Youth";
        if (degInSign < 18) return "Adult";
        if (degInSign < 24) return "Old";
        return "Dead";
    } else {
        if (degInSign < 6) return "Dead";
        if (degInSign < 12) return "Old";
        if (degInSign < 18) return "Adult";
        if (degInSign < 24) return "Youth";
        return "Infant";
    }
};

const DignityTable = ({ shadbalaData, worksheetData, pPos }) => {
    const rows = PLANETS.map(p => ({ id: p, name: p, color: PLANET_COLORS_CLASSIC[p] }));
    const sourcePositions = pPos || worksheetData?.planet_positions || {};
    const positionArray = Array.isArray(sourcePositions) ? sourcePositions : Object.values(sourcePositions);
    const lagnaSignIndex = getLagnaSignIndex(worksheetData || {});
    const k7 = calculateJaiminiKarakas(positionArray);
    const sbRanks = getSBRanks(worksheetData?.strength?.planets);
    const avasthas = worksheetData?.planetary_avasthas || {};

    return (
        <div className="flex-1 overflow-auto custom-scrollbar bg-[#ffffe0]">
            <table className="w-full text-[11px] font-serif text-left border-collapse">
                <thead className="bg-[#f0f0f0] border-b border-[#cccccc] shadow-sm sticky top-0 z-10">
                    <tr>
                        <th className="font-normal text-black px-1 py-0.5 border-r border-[#cccccc]"></th>
                        <th className="font-normal text-black px-1 py-0.5 border-r border-[#cccccc]">Dignity</th>
                        <th className="font-normal text-black px-1 py-0.5 border-r border-[#cccccc]">SB%</th>
                        <th className="font-normal text-black px-1 py-0.5 border-r border-[#cccccc]">SB#</th>
                        <th className="font-normal text-black px-1 py-0.5 border-r border-[#cccccc]">VB</th>
                        <th className="font-normal text-black px-1 py-0.5 border-r border-[#cccccc]">AV</th>
                        <th className="font-normal text-black px-1 py-0.5 border-r border-[#cccccc]">Av3</th>
                        <th className="font-normal text-black px-1 py-0.5 border-r border-[#cccccc]">Av5</th>
                        <th className="font-normal text-black px-1 py-0.5 border-r border-[#cccccc]">K7</th>
                        <th className="font-normal text-black px-1 py-0.5">Func.</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map(r => {
                        const pName = r.id;
                        const p = positionArray.find(pos => pos.planet === pName || pos.name === pName) || {};
                        const pStrength = worksheetData?.strength?.planets?.[pName];
                        let dignity = p.dignity || pStrength?.dignity || "Neutral";
                        if (["Rahu", "Ketu"].includes(pName) && (dignity === "Unknown" || !dignity)) {
                            dignity = "Neutral";
                        }
                        dignity = dignity.replace(/[★↓◆♥✕]/g, '').trim();

                        const sbTotal = pStrength?.total || pStrength?.ratio_data?.ratio || p.shadbala_pct || p.shadbala || 1.0;
                        const sbPct = typeof sbTotal === 'number' ? sbTotal.toFixed(2) : "1.00";
                        const sbRank = ["Rahu", "Ketu"].includes(pName) ? "-" : (sbRanks[pName] || "-");

                        const vbScore = worksheetData?.vimsopaka_bala?.shodashvarga?.[pName] ??
                            worksheetData?.vimsopaka_assessment?.vimsopaka_bala?.dasavarga?.[pName] ??
                            worksheetData?.vimsopaka_assessment?.vimsopaka_bala?.shodashvarga?.[pName] ??
                            (worksheetData?.vimsopaka?.[pName] !== undefined ? worksheetData.vimsopaka[pName] : 15);
                        const vbDisplay = typeof vbScore === 'number' ? vbScore.toFixed(1) : (vbScore || "15");

                        const av = p.ashtakavarga || worksheetData?.ashtakavarga?.binnashtakavarga?.[pName]?.total || worksheetData?.ashtakavarga?.[pName] || "4";

                        const pAv = avasthas[pName] || {};
                        const shyanadiParts = pAv.shyanadi ? pAv.shyanadi.split('\n') : [];
                        const avasthaFullName = shyanadiParts[1] ? shyanadiParts[1].replace(/[()]/g, '').trim() : (shyanadiParts[0] || p.avastha || "Awake");
                        const avasthaStr = avasthaFullName.substring(0, 3);

                        const baladiParts = pAv.baladi ? pAv.baladi.split('\n') : [];
                        const ageStr = getBaladiAge(p.degree || p.normDegree, Math.floor((p.degree || p.normDegree || 0) / 30));

                        const karakStr = ["Rahu", "Ketu"].includes(pName) ? "-" : (k7[pName] || "-");
                        const natureStr = getFunctionalNature(lagnaSignIndex, pName);
                        const natureColor = natureStr === "Benefic" ? "text-emerald-700 font-semibold" : natureStr === "Malefic" ? "text-red-700 font-semibold" : "text-amber-700 font-semibold";

                        return (
                            <tr key={r.id} className="border-b border-[#eeeeee] last:border-0 hover:bg-[#fffacd] transition-colors">
                                <td className="px-2 py-1 font-bold border-r border-[#eeeeee]" style={{ color: r.color }}>{r.name}</td>
                                <td className="px-2 py-1 text-black border-r border-[#eeeeee] truncate max-w-[55px]">{dignity}</td>
                                <td className="px-2 py-1 text-black border-r border-[#eeeeee] font-mono">{sbPct}</td>
                                <td className="px-2 py-1 text-black border-r border-[#eeeeee] font-mono">{sbRank}</td>
                                <td className="px-2 py-1 text-black border-r border-[#eeeeee] font-mono">{vbDisplay}</td>
                                <td className="px-2 py-1 text-black font-bold border-r border-[#eeeeee] font-mono">{av}</td>
                                <td className="px-2 py-1 text-black border-r border-[#eeeeee] cursor-help" title={avasthaFullName}>{avasthaStr}</td>
                                <td className="px-2 py-1 text-black border-r border-[#eeeeee]">{ageStr}</td>
                                <td className="px-2 py-1 text-black border-r border-[#eeeeee]">{karakStr}</td>
                                <td className={`px-2 py-1 ${natureColor}`}>{natureStr}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

const VIM_ORDER = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
const VIM_YEARS = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };
const VIM_ABBR = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };
const VIM_ABBR_HI = { Sun: 'सू', Moon: 'चं', Mars: 'मं', Mercury: 'बु', Jupiter: 'गु', Venus: 'शु', Saturn: 'श', Rahu: 'रा', Ketu: 'के' };
const VIM_COLORS = {
    Sun: '#dc2626',
    Moon: '#0f172a',
    Mars: '#e11d48',
    Mercury: '#15803d',
    Jupiter: '#ea580c',
    Venus: '#db2777',
    Saturn: '#1d4ed8',
    Rahu: '#475569',
    Ketu: '#7c2d12',
};
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_SHORT_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];

export const ClassicVimshottariBox = ({ worksheetData, rowCount = 12 }) => {
    const [dashaLevel, setDashaLevel] = useState(5); // 1=MD, 2=AD, 3=PD, 4=SD, 5=PrD
    const [dayShift, setDayShift] = useState(0); // days offset from today
    const [lang, setLang] = useState('en'); // 'en' | 'hi'

    const LEVEL_NAMES = {
        en: { 1: 'MD', 2: 'AD', 3: 'PD', 4: 'SD', 5: 'PrD' },
        hi: { 1: 'महा', 2: 'अंतर', 3: 'प्रत्यं', 4: 'सूक्ष्म', 5: 'प्राण' },
    };

    const rows = React.useMemo(() => {
        try {
            let ws = worksheetData;
            if (!ws || !ws.planet_positions) {
                const savedWs = localStorage.getItem('worksheetData');
                if (savedWs) ws = JSON.parse(savedWs);
            }
            const formRaw = localStorage.getItem('kundaliFormData');
            const formData = formRaw ? JSON.parse(formRaw) : null;

            const basic = ws?.basic_details || ws?.birth_details || {};
            const meta = ws?.meta || {};

            // Parse birth date reliably (supports YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, and kundaliFormData)
            let birthDate = null;
            if (basic.year && basic.month && basic.day) {
                birthDate = new Date(
                    Number(basic.year),
                    Number(basic.month) - 1,
                    Number(basic.day),
                    Number(basic.hour || 0),
                    Number(basic.minute || 0)
                );
            }
            if ((!birthDate || Number.isNaN(birthDate.getTime())) && formData?.date) {
                const [y, m, d] = String(formData.date).split(/[-/]/).map(Number);
                const [hh, mm] = String(formData.time || '12:00').split(':').map(Number);
                if (y > 1900 && m >= 1 && d >= 1) {
                    birthDate = new Date(y, m - 1, d, hh || 0, mm || 0);
                }
            }
            if (!birthDate || Number.isNaN(birthDate.getTime())) {
                const rawStr = String(basic.birth_datetime || meta.date || basic.date || '').trim();
                const dmy = rawStr.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
                const ymd = rawStr.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2}))?/);
                if (ymd) {
                    birthDate = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]), Number(ymd[4] || 0), Number(ymd[5] || 0));
                } else if (dmy) {
                    birthDate = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]), Number(dmy[4] || 0), Number(dmy[5] || 0));
                } else if (rawStr) {
                    const parsed = new Date(rawStr);
                    if (!Number.isNaN(parsed.getTime())) birthDate = parsed;
                }
            }
            if (!birthDate || Number.isNaN(birthDate.getTime())) birthDate = new Date();

            const SIGN_MAP = {
                aries: 0, mesha: 0, taurus: 1, vrishabha: 1, gemini: 2, mithuna: 2,
                cancer: 3, karkata: 3, karka: 3, leo: 4, simha: 4, virgo: 5, kanya: 5,
                libra: 6, tula: 6, scorpio: 7, vrishchika: 7, sagittarius: 8, dhanus: 8,
                capricorn: 9, makara: 9, aquarius: 10, kumbha: 10, pisces: 11, meena: 11,
            };

            const pPos = Array.isArray(ws?.planet_positions) ? ws.planet_positions : [];
            const moonObj = pPos.find((p) => (p.planet || p.name || '').toLowerCase() === 'moon');
            let moonLon = 0;
            if (moonObj) {
                if (typeof moonObj.longitude === 'number') moonLon = moonObj.longitude;
                else if (typeof moonObj.abs_deg === 'number') moonLon = moonObj.abs_deg;
                else if (typeof moonObj.lon === 'number') moonLon = moonObj.lon;
                else if (typeof moonObj.degree === 'number') {
                    const sIdx = moonObj.sign ? SIGN_MAP[moonObj.sign.toLowerCase().trim()] : undefined;
                    moonLon = (moonObj.degree >= 30 || sIdx === undefined || sIdx === 0)
                        ? moonObj.degree
                        : sIdx * 30 + moonObj.degree;
                }
            }
            const normLon = ((moonLon % 360) + 360) % 360;
            const nakSpan = 360 / 27;
            const nakIdx = Math.floor(normLon / nakSpan);
            const fracElapsed = (normLon - nakIdx * nakSpan) / nakSpan;
            const startLordIdx = nakIdx % 9;

            const addYrs = (dt, yrs) => new Date(dt.getTime() + yrs * 365.2425 * 24 * 3600 * 1000);
            const buildSub = (pLord, sDt, eDt) => {
                const sMs = sDt.getTime();
                const span = eDt.getTime() - sMs;
                const pIdx = VIM_ORDER.indexOf(pLord);
                const out = [];
                let c = sMs;
                for (let i = 0; i < 9; i++) {
                    const lord = VIM_ORDER[(pIdx + i) % 9];
                    const dur = (span * VIM_YEARS[lord]) / 120;
                    out.push({ lord, start: new Date(c), end: new Date(c + dur) });
                    c += dur;
                }
                return out;
            };

            const mds = [];
            let cur = new Date(birthDate.getTime());
            for (let i = 0; i < 18; i++) {
                const lord = VIM_ORDER[(startLordIdx + i) % 9];
                const yrs = VIM_YEARS[lord];
                const tStart = i === 0 ? addYrs(cur, -fracElapsed * yrs) : new Date(cur.getTime());
                const end = addYrs(tStart, yrs);
                mds.push({ lord, trueStart: tStart, start: i === 0 ? new Date(birthDate.getTime()) : tStart, end });
                cur = end;
            }

            const refDate = new Date(Date.now() + dayShift * 24 * 3600 * 1000);
            const refMs = refDate.getTime();
            const findAct = (arr) => arr.find((x) => refMs >= x.start.getTime() && refMs <= x.end.getTime()) || arr[0];

            const activeMD = findAct(mds);
            const adList = buildSub(activeMD.lord, activeMD.trueStart, activeMD.end);
            const activeAD = findAct(adList);
            const pdList = buildSub(activeAD.lord, activeAD.start, activeAD.end);
            const activePD = findAct(pdList);
            const sdList = buildSub(activePD.lord, activePD.start, activePD.end);

            let allItems = [];
            if (dashaLevel === 1) {
                allItems = mds.map((m) => ({
                    lords: [m.lord],
                    start: m.start,
                    isCurrent: refMs >= m.start.getTime() && refMs <= m.end.getTime(),
                }));
            } else if (dashaLevel === 2) {
                allItems = adList.map((a) => ({
                    lords: [activeMD.lord, a.lord],
                    start: a.start,
                    isCurrent: refMs >= a.start.getTime() && refMs <= a.end.getTime(),
                }));
            } else if (dashaLevel === 3) {
                allItems = pdList.map((p) => ({
                    lords: [activeMD.lord, activeAD.lord, p.lord],
                    start: p.start,
                    isCurrent: refMs >= p.start.getTime() && refMs <= p.end.getTime(),
                }));
            } else if (dashaLevel === 4) {
                allItems = sdList.map((s) => ({
                    lords: [activeMD.lord, activeAD.lord, activePD.lord, s.lord],
                    start: s.start,
                    isCurrent: refMs >= s.start.getTime() && refMs <= s.end.getTime(),
                }));
            } else {
                sdList.forEach((sd) => {
                    buildSub(sd.lord, sd.start, sd.end).forEach((prd) => {
                        allItems.push({
                            lords: [activeMD.lord, activeAD.lord, activePD.lord, sd.lord, prd.lord],
                            start: prd.start,
                            isCurrent: refMs >= prd.start.getTime() && refMs <= prd.end.getTime(),
                        });
                    });
                });
            }

            const curIdx = Math.max(0, allItems.findIndex((r) => r.isCurrent));
            const startIdx = Math.max(0, Math.min(Math.max(0, allItems.length - rowCount), curIdx - 1));
            return allItems.slice(startIdx, startIdx + rowCount);
        } catch {
            return [];
        }
    }, [worksheetData, dashaLevel, dayShift, rowCount]);

    const fmtDate = (d) => {
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        return `${dd}-${mm}-${yyyy}`;
    };

    return (
        <div className="flex flex-col h-full w-full bg-[#ffffe0] border border-[#1d4ed8] overflow-hidden" style={{ fontFamily: "'Times New Roman', Times, serif" }}>
            {/* Rounded Blue-Bordered Header matching Reference Image */}
            <div className="bg-white border-b-2 border-[#1d4ed8] rounded-b-lg px-2.5 py-0.5 flex items-center justify-between shrink-0">
                <span className="text-[14px] font-bold text-black leading-tight">
                    {lang === 'hi' ? 'विंशोत्तरी दशा' : 'Vimshottari'}{' '}
                    <span className="text-[11px] text-blue-800">
                        ({LEVEL_NAMES[lang][dashaLevel]}
                        {dayShift !== 0 ? `, ${dayShift > 0 ? `+${dayShift}d` : `${dayShift}d`}` : ''})
                    </span>
                </span>
                <div className="flex items-center gap-0.5 text-black text-[12px]">
                    <button
                        type="button"
                        onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
                        className="px-1.5 py-0.5 mr-1 rounded bg-blue-100 hover:bg-blue-200 text-blue-900 font-bold text-[10px] cursor-pointer"
                        title="Switch between English & Hindi"
                    >
                        {lang === 'en' ? 'हिंदी' : 'EN'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setDashaLevel((lvl) => Math.max(1, lvl - 1))}
                        disabled={dashaLevel <= 1}
                        title="Decrease Dasha Level (MD ← AD ← PD ← SD ← PrD)"
                        className="px-1 hover:bg-blue-100 rounded cursor-pointer disabled:opacity-35"
                    >
                        ◀
                    </button>
                    <button
                        type="button"
                        onClick={() => setDashaLevel((lvl) => Math.min(5, lvl + 1))}
                        disabled={dashaLevel >= 5}
                        title="Increase Dasha Level (MD → AD → PD → SD → PrD)"
                        className="px-1 hover:bg-blue-100 rounded cursor-pointer disabled:opacity-35"
                    >
                        ▶
                    </button>
                    <button
                        type="button"
                        onClick={() => setDayShift((d) => d - 1)}
                        title="Decrease Day (-1 day from current Dasha)"
                        className="px-1 hover:bg-blue-100 rounded cursor-pointer"
                    >
                        ▲
                    </button>
                    <button
                        type="button"
                        onClick={() => setDayShift((d) => d + 1)}
                        title="Increase Day (+1 day from current Dasha)"
                        className="px-1 hover:bg-blue-100 rounded cursor-pointer"
                    >
                        ▼
                    </button>
                </div>
            </div>

            {/* Compact Row 5-Level Dasha List */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-2.5 py-1 bg-[#ffffe0]">
                {rows.map((r, idx) => (
                    <div
                        key={idx}
                        className={`flex items-center gap-4 ${rowCount >= 15 ? 'text-[12.5px] leading-[1.22]' : 'text-[13.5px] leading-[1.32]'} whitespace-nowrap ${r.isCurrent ? 'bg-blue-100/80 font-bold rounded px-1 -mx-1' : ''}`}
                    >
                        <span className="w-[128px] shrink-0 font-semibold">
                            {r.lords.map((lord, li) => (
                                <React.Fragment key={li}>
                                    <span style={{ color: VIM_COLORS[lord] || '#000' }}>
                                        {lang === 'hi' ? (VIM_ABBR_HI[lord] || lord) : (VIM_ABBR[lord] || lord.slice(0, 2))}
                                    </span>
                                    {li < r.lords.length - 1 ? <span className="text-slate-600">-</span> : null}
                                </React.Fragment>
                            ))}
                        </span>
                        <span className="w-[38px] shrink-0 text-black">
                            {lang === 'hi' ? DAYS_SHORT_HI[r.start.getDay()] : DAYS_SHORT[r.start.getDay()]}
                        </span>
                        <span className="text-black">{fmtDate(r.start)}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default function ClassicLayoutViewer3({ data: worksheetData }) {
    if (!worksheetData) return null;

    const d1Houses = worksheetData.charts?.houses || worksheetData.charts?.D1?.houses || [];
    const d9Houses = worksheetData.charts?.D9?.houses || [];

    const planetPositions = Array.isArray(worksheetData.planet_positions) ? worksheetData.planet_positions : Object.values(worksheetData.planet_positions || {});

    const shadbalaData = PLANETS.slice(0, 7).map(pName => {
        const p = planetPositions.find(pos => pos.name === pName || pos.planet === pName);
        return {
            name: pName,
            shadbala: worksheetData.strength?.planets?.[pName]?.ratio_data?.ratio || p?.shadbala_pct || 1.0,
            vimshopaka: worksheetData.vimsopaka_assessment?.vimsopaka_bala?.dasavarga?.[pName] || 10
        };
    });


    const [transitHouses, setTransitHouses] = useState(null);
    const [transitPositions, setTransitPositions] = useState(null);

    useEffect(() => {
        const handleDashaChange = async (e) => {
            const dasha = e.detail;
            if (!dasha || !dasha.start_date || !worksheetData) return;
            const dateStr = dasha.start_date;
            let formattedDate = dateStr;
            if (dateStr && typeof dateStr === 'string') {
                const parts = dateStr.split('-');
                if (parts.length === 3 && parts[2].length === 4) {
                    formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
                }
            }

            const basic = worksheetData.basic_details || {};
            const meta = worksheetData.meta || {};
            const lat = parseFloat(basic.lat ?? meta.lat ?? 28.6);
            const lon = parseFloat(basic.lon ?? meta.lon ?? 77.2);
            const tz = parseFloat(basic.tz_offset ?? meta.tz_offset ?? 5.5);

            try {
                const data = await fetchReportData({
                    name: "Transit",
                    date: formattedDate,
                    time: "12:00:00",
                    lat,
                    lon,
                    tz_offset: tz
                });

                if (data && data.planet_positions) {
                    const transitPlanetsList = Array.isArray(data.planet_positions) ? data.planet_positions : Object.values(data.planet_positions);
                    setTransitPositions(transitPlanetsList);

                    const newTransitHouses = {};
                    const signToNatalHouse = {};
                    for (let h = 1; h <= 12; h++) {
                        const hData = d1Houses[h] || d1Houses[String(h)];
                        if (hData && hData.sign_index !== undefined) {
                            signToNatalHouse[hData.sign_index] = h;
                        } else if (hData && hData.cusp_deg !== undefined) {
                            signToNatalHouse[Math.floor(hData.cusp_deg / 30)] = h;
                        }
                    }



                    transitPlanetsList.forEach(tp => {
                        const signIdx = tp.sign_index !== undefined ? tp.sign_index : Math.floor((tp.normDegree || tp.degree || 0) / 30);
                        const natalHouse = signToNatalHouse[signIdx];
                        if (natalHouse) {
                            if (!newTransitHouses[natalHouse]) {
                                newTransitHouses[natalHouse] = { planets: [] };
                            }
                            newTransitHouses[natalHouse].planets.push(tp);
                        }
                    });

                    for (let h = 1; h <= 12; h++) {
                        if (!newTransitHouses[h]) newTransitHouses[h] = { planets: [] };
                        const hData = d1Houses[h] || d1Houses[String(h)];
                        const natalSign = hData?.sign_index !== undefined ? hData.sign_index : Math.floor((hData?.cusp_deg || 0) / 30);
                        newTransitHouses[h].sign_index = natalSign;
                    }

                    setTransitHouses(newTransitHouses);
                }
            } catch (err) {
                console.error("Failed to fetch transit data for dasha", err);
            }
        };

        window.addEventListener('activeDashaChanged', handleDashaChange);
        return () => window.removeEventListener('activeDashaChanged', handleDashaChange);
    }, [worksheetData, d1Houses]);

    const handleExportPDF = async () => {
        const element = document.getElementById('pdf-classic-content');
        if (!element) return;
        try {
            const canvas = await html2canvas(element, { scale: 1.5, useCORS: true, logging: false });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('l', 'mm', 'a4'); // landscape
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save('ClassicLayoutViewer3.pdf');
        } catch (error) {
            console.error("PDF Export failed:", error);
            alert("Failed to export PDF.");
        }
    };

    return (
        <div id="pdf-classic-content" className="h-screen w-screen bg-[#f0f0f0] font-sans flex flex-col overflow-hidden text-[#333]">
            {/* Compact Top Toolbar */}
            <div className="h-9 bg-[#112d6b] text-white px-3 flex items-center justify-between shrink-0 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300">
                    <span>☸️ Classic Vedic Layout 3</span>
                    {worksheetData?.meta?.name && (
                        <span className="text-white font-bold normal-case">— {worksheetData.meta.name}</span>
                    )}
                </div>
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={handleExportPDF}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded text-[11px] font-black uppercase shadow-xs cursor-pointer transition"
                    >
                        Export PDF
                    </button>
                    <button
                        type="button"
                        onClick={() => window.close()}
                        className="bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 rounded text-[11px] font-bold uppercase cursor-pointer transition"
                    >
                        ✕ Close
                    </button>
                </div>
            </div>

            {/* Single-Screen Non-Scrolling Main Container */}
            <div className="flex-1 min-h-0 grid grid-cols-12 gap-1.5 bg-[#f0f0f0] p-1 overflow-hidden">

                {/* Left Block (6 cols): Birth Chart on top, Vimshottari Dasha & Shadbala below */}
                <div className="col-span-6 min-h-0 flex flex-col gap-1 overflow-hidden">

                    {/* Top Row: D1 Birth Chart (55%) */}
                    <div className="flex-[55] flex min-h-0 w-full overflow-hidden">
                        <div className="flex-1 bg-[#ffffe0] border border-[#8ec5e6] shadow-sm flex flex-col overflow-hidden rounded-sm min-h-0">
                            <div className="flex-1 p-0 flex items-center justify-center bg-white/50 min-h-0">
                                <ZodiacChart houses={transitHouses || d1Houses} variant="legacy" title="Birth Chart" defaultRect={true} hideOuterRect={true} hideLegend={true} scaleText={1.5} />
                            </div>
                        </div>
                    </div>

                    {/* Bottom Row: Vimshottari Dasha & Shadbala (45%) */}
                    <div className="flex-[45] flex gap-1 min-h-0 w-full overflow-hidden">
                        <div className="flex-[45] shadow-sm flex flex-col overflow-hidden rounded-sm min-w-0 min-h-0">
                            <ClassicVimshottariBox worksheetData={worksheetData} rowCount={12} />
                        </div>
                        <div className="flex-[55] flex flex-col overflow-hidden shadow-sm rounded-sm min-w-0 min-h-0">
                            <ShadbalaRatioChart title="Shad Bala" data={shadbalaData} />
                        </div>
                    </div>

                </div>

                {/* Right Block (6 cols): D9 Navamsha on top, Birth Chart (Degrees) & Birth Chart (Dignity) below */}
                <div className="col-span-6 min-h-0 flex flex-col gap-1 min-w-0 overflow-hidden">
                    <div className="flex-[48] bg-[#ffffe0] border border-[#8ec5e6] shadow-sm flex flex-col overflow-hidden rounded-sm min-h-0">
                        <div className="flex-1 p-0 flex items-center justify-center bg-white/50 min-h-0">
                            <ZodiacChart houses={d9Houses.length > 0 ? d9Houses : d1Houses} variant="legacy" title="D9 Navamsha (spouse)" defaultRect={true} hideOuterRect={true} hideLegend={true} scaleText={2.0} />
                        </div>
                    </div>
                    <div className="flex-[52] flex gap-1 min-h-0 w-full overflow-hidden">
                        <div className="flex-1 border border-[#8ec5e6] shadow-sm flex flex-col overflow-hidden rounded-sm bg-white min-w-0 min-h-0">
                            <div className="bg-[#e6f3f7] border-b border-[#8ec5e6] px-2.5 py-0.5 text-[11px] text-[#0a4d7a] font-bold tracking-tight shrink-0">Birth Chart (Degrees)</div>
                            <DegreeTable pPos={transitPositions || planetPositions} worksheetData={worksheetData} />
                        </div>
                        <div className="flex-1 border border-[#8ec5e6] shadow-sm flex flex-col overflow-hidden rounded-sm bg-white min-w-0 min-h-0">
                            <div className="bg-[#e6f3f7] border-b border-[#8ec5e6] px-2.5 py-0.5 text-[11px] text-[#0a4d7a] font-bold tracking-tight shrink-0">Birth Chart (Dignity)</div>
                            <DignityTable shadbalaData={shadbalaData} worksheetData={worksheetData} pPos={transitPositions || planetPositions} />
                        </div>
                    </div>
                </div>

            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0, 0, 0, 0.2); border-radius: 4px; }
            `}} />
        </div>
    );
}
