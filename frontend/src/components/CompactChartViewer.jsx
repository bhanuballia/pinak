import React, { useState, useMemo } from 'react';
import { fetchReportData } from '../services/api';

const SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

const SIGN_NAME_TO_IDX = {
  aries: 0, mesha: 0,
  taurus: 1, vrishabha: 1,
  gemini: 2, mithuna: 2,
  cancer: 3, karkata: 3, karka: 3,
  leo: 4, simha: 4,
  virgo: 5, kanya: 5,
  libra: 6, tula: 6, thula: 6,
  scorpio: 7, vrishchika: 7,
  sagittarius: 8, dhanus: 8, dhanu: 8,
  capricorn: 9, makara: 9,
  aquarius: 10, kumbha: 10,
  pisces: 11, meena: 11,
};

const PLANET_ABBR = {
  Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me',
  Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke',
};

const PLANET_COLORS = {
  Sun: '#dc2626', Moon: '#2563eb', Mars: '#b91c1c', Mercury: '#15803d',
  Jupiter: '#b45309', Venus: '#db2777', Saturn: '#1e293b', Rahu: '#6d28d9', Ketu: '#7c2d12',
};

const DASHA_ORDER = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
const DASHA_YEARS = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7,
  Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};

function parseBirthDate(data) {
  const basic = data?.basic_details || data?.birth_details || {};
  const meta = data?.meta || {};
  if (basic.year && basic.month && basic.day) {
    return new Date(
      Number(basic.year),
      Number(basic.month) - 1,
      Number(basic.day),
      Number(basic.hour || 0),
      Number(basic.minute || 0)
    );
  }
  const str = basic.birth_datetime || meta.date || basic.date || '';
  if (str) {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

function addYears(date, years) {
  return new Date(date.getTime() + years * 365.2425 * 24 * 3600 * 1000);
}

function fmtDate(d) {
  if (!d) return '-';
  const dt = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  const dd = String(dt.getDate()).padStart(2, '0');
  const mon = dt.toLocaleString('en-US', { month: 'short' });
  const yy = String(dt.getFullYear()).slice(-2);
  return `${dd} ${mon} ${yy}`;
}

const PLANET_HI = {
  Sun: 'सू', Moon: 'चं', Mars: 'मं', Mercury: 'बु',
  Jupiter: 'गु', Venus: 'शु', Saturn: 'श', Rahu: 'रा', Ketu: 'के',
};

const TARA_INFO = [
  { num: 1, en: 'Janma', hi: 'जन्म', color: '#2563eb' },
  { num: 2, en: 'Sampat', hi: 'सम्पद', color: '#15803d' },
  { num: 3, en: 'Vipat', hi: 'विपत', color: '#dc2626' },
  { num: 4, en: 'Kshema', hi: 'क्षेम', color: '#0f766e' },
  { num: 5, en: 'Pratyari', hi: 'प्रत्यारि', color: '#c2410c' },
  { num: 6, en: 'Sadhaka', hi: 'साधक', color: '#4f46e5' },
  { num: 7, en: 'Vadha', hi: 'वध', color: '#b91c1c' },
  { num: 8, en: 'Mitra', hi: 'मित्र', color: '#16a34a' },
  { num: 9, en: 'Parama Mitra', hi: 'परम मित्र', color: '#9333ea' },
];

function fmtDDMMYYYY(d) {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function fmtHHMM(d) {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function buildSubPeriods(parentLord, startDate, endDate) {
  const startMs = startDate.getTime();
  const spanMs = endDate.getTime() - startMs;
  const pIdx = DASHA_ORDER.indexOf(parentLord);
  const list = [];
  let cursor = startMs;
  for (let i = 0; i < 9; i++) {
    const lord = DASHA_ORDER[(pIdx + i) % 9];
    const durMs = (spanMs * DASHA_YEARS[lord]) / 120;
    list.push({
      lord,
      start: new Date(cursor),
      end: new Date(cursor + durMs),
    });
    cursor += durMs;
  }
  return list;
}

function computeVimshottari(moonLon, birthDate, targetDate = new Date()) {
  const normLon = ((moonLon % 360) + 360) % 360;
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(normLon / nakSpan);
  const fracElapsed = (normLon - nakIdx * nakSpan) / nakSpan;
  const startLordIdx = nakIdx % 9;

  const mahadashas = [];
  let cursor = new Date(birthDate.getTime());

  // Compute 18 Mahadashas (2 full 120-year cycles) so any age/year works seamlessly
  for (let i = 0; i < 18; i++) {
    const lord = DASHA_ORDER[(startLordIdx + i) % 9];
    const fullYears = DASHA_YEARS[lord];
    const trueStart = i === 0 ? addYears(cursor, -fracElapsed * fullYears) : new Date(cursor.getTime());
    const end = addYears(trueStart, fullYears);

    mahadashas.push({
      lord,
      years: fullYears,
      trueStart,
      start: i === 0 ? new Date(birthDate.getTime()) : trueStart,
      end,
      antardashas: buildSubPeriods(lord, trueStart, end),
    });
    cursor = end;
  }

  const refMs = targetDate.getTime();
  const findActive = (arr) => arr.find((x) => refMs >= x.start.getTime() && refMs <= x.end.getTime()) || arr[0];

  const activeMD = findActive(mahadashas);
  const activeAD = activeMD ? findActive(activeMD.antardashas) : null;
  const activePDList = activeAD ? buildSubPeriods(activeAD.lord, activeAD.start, activeAD.end) : [];
  const activePD = activePDList.length ? findActive(activePDList) : null;
  const activeSDList = activePD ? buildSubPeriods(activePD.lord, activePD.start, activePD.end) : [];
  const activeSD = activeSDList.length ? findActive(activeSDList) : null;

  // Build continuous 5-level Prana Dasha rows across all Sookshma periods of the active PD
  const allPranaRows = [];
  if (activeMD && activeAD && activePD) {
    activeSDList.forEach((sd) => {
      const prdList = buildSubPeriods(sd.lord, sd.start, sd.end);
      prdList.forEach((prd) => {
        const ageYears = Math.max(
          0,
          Math.floor((prd.start.getTime() - birthDate.getTime()) / (365.2425 * 24 * 3600 * 1000))
        );
        const isCurrent = refMs >= prd.start.getTime() && refMs <= prd.end.getTime();
        allPranaRows.push({
          md: activeMD.lord,
          ad: activeAD.lord,
          pd: activePD.lord,
          sd: sd.lord,
          prd: prd.lord,
          start: prd.start,
          end: prd.end,
          age: ageYears,
          isCurrent,
        });
      });
    });
  }

  const curIdx = allPranaRows.findIndex((r) => r.isCurrent);
  const sliceStart = Math.max(0, (curIdx >= 0 ? curIdx : 0) - 3);
  const timelineRows = allPranaRows.slice(sliceStart, sliceStart + 18);

  return { mahadashas, activeMD, activeAD, activePD, activeSD, timelineRows };
}

// North Indian Diamond Chart SVG (Full-container rectangular shape)
const NorthIndianChart = ({ title, subtitle, lagnaSignIdx, housePlanets, accent = '#1e3a8a' }) => {
  // House center coordinates for a rectangular 460x260 North Indian diamond chart
  const HOUSE_CENTERS = {
    1: { x: 230, y: 66, signX: 230, signY: 114 },
    2: { x: 115, y: 30, signX: 115, signY: 54 },
    3: { x: 52, y: 65, signX: 94, signY: 65 },
    4: { x: 118, y: 130, signX: 204, signY: 130 },
    5: { x: 52, y: 195, signX: 94, signY: 195 },
    6: { x: 115, y: 230, signX: 115, signY: 206 },
    7: { x: 230, y: 194, signX: 230, signY: 146 },
    8: { x: 345, y: 230, signX: 345, signY: 206 },
    9: { x: 408, y: 195, signX: 366, signY: 195 },
    10: { x: 342, y: 130, signX: 256, signY: 130 },
    11: { x: 408, y: 65, signX: 366, signY: 65 },
    12: { x: 345, y: 30, signX: 345, signY: 54 },
  };

  return (
    <div className="bg-white border border-slate-300 rounded-xl flex flex-col min-h-0 overflow-hidden shadow-xs">
      <div
        className="px-2.5 py-1 flex items-center justify-between text-white shrink-0"
        style={{ backgroundColor: accent }}
      >
        <span className="text-[11px] font-black uppercase tracking-wider">{title}</span>
        <span className="text-[10px] font-semibold opacity-90">{subtitle}</span>
      </div>
      <div className="flex-1 min-h-0 w-full h-full bg-[#fffdf7]">
        <svg viewBox="0 0 460 260" preserveAspectRatio="none" className="w-full h-full block">
          {/* Outer Rectangular Border & Diamond Lines */}
          <rect x="2" y="2" width="456" height="256" fill="#fffdf7" stroke="#92400e" strokeWidth="2.2" />
          <line x1="2" y1="2" x2="458" y2="258" stroke="#b45309" strokeWidth="1.4" />
          <line x1="458" y1="2" x2="2" y2="258" stroke="#b45309" strokeWidth="1.4" />
          <polygon points="230,2 458,130 230,258 2,130" fill="none" stroke="#b45309" strokeWidth="1.6" />

          {Array.from({ length: 12 }).map((_, idx) => {
            const h = idx + 1;
            const signNum = ((lagnaSignIdx + idx) % 12) + 1;
            const c = HOUSE_CENTERS[h];
            const plist = housePlanets[h] || [];

            return (
              <g key={h}>
                {/* Sign Number */}
                <text
                  x={c.signX}
                  y={c.signY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#92400e"
                  fontSize="13.5"
                  fontWeight="800"
                >
                  {signNum}
                </text>

                {/* Planets in House (wrapped up to 2 per row) */}
                {plist.map((p, pIdx) => {
                  const row = Math.floor(pIdx / 2);
                  const col = pIdx % 2;
                  const countInRow = Math.min(2, plist.length - row * 2);
                  const dx = countInRow === 2 ? (col === 0 ? -22 : 22) : 0;
                  const totalRows = Math.ceil(plist.length / 2);
                  const dy = (row - (totalRows - 1) / 2) * 18;
                  return (
                    <text
                      key={`${p.name}-${pIdx}`}
                      x={c.x + dx}
                      y={c.y + dy}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={PLANET_COLORS[p.name] || '#0f172a'}
                      fontSize="16"
                      fontWeight="600"
                    >
                      {p.abbr}
                      {p.retro ? '*' : ''}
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

const CompactChartViewer = () => {
  const [rawWorksheet, setRawWorksheet] = useState(() => {
    try {
      const raw = localStorage.getItem('worksheetData');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [isRecalculating, setIsRecalculating] = useState(false);

  const parsed = useMemo(() => {
    try {
      const data = rawWorksheet;
      if (!data) return null;

      const meta = data?.meta || {};
      const basic = data?.basic_details || data?.birth_details || {};
      const positions = Array.isArray(data?.planet_positions) ? data.planet_positions : [];

      const getAbsLon = (p) => {
        if (!p) return 0;
        if (typeof p.longitude === 'number') return p.longitude;
        if (typeof p.abs_deg === 'number') return p.abs_deg;
        if (typeof p.lon === 'number') return p.lon;
        if (typeof p.degree === 'number') {
          const sIdx = p.sign ? SIGN_NAME_TO_IDX[p.sign.toLowerCase().trim()] : undefined;
          if (p.degree >= 30 || sIdx === undefined || sIdx === 0) return p.degree;
          return sIdx * 30 + p.degree;
        }
        const sIdx = p.sign ? SIGN_NAME_TO_IDX[p.sign.toLowerCase().trim()] : 0;
        return (sIdx || 0) * 30 + 15;
      };

      // Ascendant sign index & degree
      const ascObj = positions.find((p) => ['ascendant', 'lagna'].includes((p.planet || p.name || '').toLowerCase()));
      let ascLon = ascObj ? getAbsLon(ascObj) : Number(data?.charts?.ascendant_deg ?? 0);
      let ascSignIdx =
        data?.charts?.ascendant_sign_index !== undefined
          ? Number(data.charts.ascendant_sign_index)
          : Math.floor((((ascLon % 360) + 360) % 360) / 30);

      // Extract 9 Vedic planets
      const validNames = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
      const planets = validNames.map((name) => {
        const found = positions.find((p) => (p.planet || p.name || '').toLowerCase() === name.toLowerCase());
        const lon = ((getAbsLon(found) % 360) + 360) % 360;
        return {
          name,
          abbr: PLANET_ABBR[name],
          lon,
          signIdx: Math.floor(lon / 30),
          d9SignIdx: Math.floor(lon / (360 / 108)) % 12,
          retro: Boolean(found?.is_retrograde || found?.retrograde),
          nakshatra: found?.nakshatra || '',
        };
      });

      const moonP = planets.find((p) => p.name === 'Moon');
      const sunP = planets.find((p) => p.name === 'Sun');
      const moonSignIdx = moonP ? moonP.signIdx : 0;
      const sunSignIdx = sunP ? sunP.signIdx : 0;
      const d9AscSignIdx = Math.floor((((ascLon % 360) + 360) % 360) / (360 / 108)) % 12;

      const buildHouseMap = (baseSignIdx, useD9 = false) => {
        const map = {};
        planets.forEach((p) => {
          const s = useD9 ? p.d9SignIdx : p.signIdx;
          const h = ((s - baseSignIdx + 12) % 12) + 1;
          if (!map[h]) map[h] = [];
          map[h].push(p);
        });
        return map;
      };

      const birthDate = parseBirthDate(data);

      const planetSignMap = {};
      const planetNakMap = {};
      planets.forEach((p) => {
        planetSignMap[p.name] = p.signIdx;
        planetNakMap[p.name] = Math.floor(p.lon / (360 / 27));
      });
      const moonNakIdx = planetNakMap.Moon ?? 0;

      const lat = Number(meta.lat ?? basic.lat ?? basic.latitude ?? data?.lat ?? 28.6139);
      const lon = Number(meta.lon ?? basic.lon ?? basic.longitude ?? data?.lon ?? 77.209);
      const tz = Number(meta.tz ?? basic.tz ?? basic.tz_offset ?? data?.tz_offset ?? 5.5);

      return {
        name: meta.name || basic.name || data?.name || 'Astro Native',
        dob: basic.birth_datetime || meta.date || `${basic.day || ''}/${basic.month || ''}/${basic.year || ''}`,
        location: meta.location || basic.place || '',
        lat,
        lon,
        tz,
        birthDate,
        moonLon: moonP ? moonP.lon : 0,
        ascSignIdx,
        d9AscSignIdx,
        moonSignIdx,
        sunSignIdx,
        moonNakIdx,
        planetSignMap,
        planetNakMap,
        nakshatra: moonP?.nakshatra || data?.panchang?.nakshatra?.nakshatra_name || '-',
        lagnaHouses: buildHouseMap(ascSignIdx, false),
        d9Houses: buildHouseMap(d9AscSignIdx, true),
        moonHouses: buildHouseMap(moonSignIdx, false),
        sunHouses: buildHouseMap(sunSignIdx, false),
      };
    } catch {
      return null;
    }
  }, [rawWorksheet]);

  const [dashaLang, setDashaLang] = useState('en'); // 'en' | 'hi'
  const [targetDate, setTargetDate] = useState(() => new Date());
  const [birthDateInput, setBirthDateInput] = useState(() => {
    if (!parsed?.birthDate) return new Date().toISOString().slice(0, 10);
    const d = parsed.birthDate;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [birthTimeInput, setBirthTimeInput] = useState(() => {
    if (!parsed?.birthDate) return '12:00';
    const d = parsed.birthDate;
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });

  const handleRecalculateChart = async () => {
    if (!parsed || !birthDateInput || isRecalculating) return;
    setIsRecalculating(true);
    try {
      const payload = {
        name: parsed.name,
        date: birthDateInput,
        time: `${birthTimeInput || '12:00'}:00`,
        tz_offset: parsed.tz,
        lat: parsed.lat,
        lon: parsed.lon,
        style: 'north',
        language: 'en',
        location_name: parsed.location || 'India',
      };
      const updated = await fetchReportData(payload);
      if (updated) {
        setRawWorksheet(updated);
      }
    } catch (err) {
      alert(err?.message || 'Failed to recalculate chart for the selected date/time.');
    } finally {
      setIsRecalculating(false);
    }
  };

  const dasha = useMemo(() => {
    if (!parsed) return null;
    return computeVimshottari(parsed.moonLon, parsed.birthDate, targetDate);
  }, [parsed, targetDate]);

  if (!parsed || !dasha) {
    return (
      <div className="h-screen bg-white text-slate-900 flex flex-col items-center justify-center p-6">
        <p className="text-lg font-bold">No Kundali data found in workspace.</p>
        <p className="text-sm text-slate-600 mt-1">Please generate a Kundali first from the Dashboard.</p>
      </div>
    );
  }

  const birthYear = parsed.birthDate.getFullYear();
  const targetYear = targetDate.getFullYear();
  const targetAge = Math.max(
    0,
    Math.floor((targetDate.getTime() - parsed.birthDate.getTime()) / (365.2425 * 24 * 3600 * 1000))
  );

  const shiftByYears = (delta) => {
    setTargetDate((prev) => {
      const next = new Date(prev.getTime());
      next.setFullYear(Math.max(birthYear, next.getFullYear() + delta));
      return next;
    });
  };

  const setByAge = (ageVal) => {
    const safeAge = Math.max(0, Math.min(120, Number(ageVal) || 0));
    setTargetDate(addYears(parsed.birthDate, safeAge));
  };

  const setByYear = (yearVal) => {
    const safeYear = Math.max(birthYear, Math.min(birthYear + 120, Number(yearVal) || birthYear));
    setTargetDate((prev) => {
      const next = new Date(prev.getTime());
      next.setFullYear(safeYear);
      return next;
    });
  };

  const getLordLabel = (lord) =>
    dashaLang === 'hi' ? PLANET_HI[lord] || lord : PLANET_ABBR[lord] || lord;

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-100 text-slate-900 flex flex-col">
      {/* Compact Top Header Bar */}
      <div className="h-12 bg-[#112d6b] text-white px-3 flex items-center justify-between gap-2 shrink-0 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0 text-xs">
          <span className="font-black text-amber-300 uppercase tracking-wider whitespace-nowrap">
            ☸️ Compact Chart
          </span>
          <span className="font-bold truncate max-w-[140px]">{parsed.name}</span>
          <span className="hidden xl:inline px-2 py-0.5 rounded bg-white/15 text-amber-200 font-semibold whitespace-nowrap">
            Lagna: {SIGNS[parsed.ascSignIdx]} | Moon: {SIGNS[parsed.moonSignIdx]} | Nak: {parsed.nakshatra}
          </span>
        </div>

        {/* Live Birth Date & Time Switcher */}
        <div className="flex items-center gap-1.5 text-[11px] shrink-0">
          <span className="hidden md:inline text-slate-300 font-semibold">Birth:</span>
          <input
            type="date"
            value={birthDateInput}
            onChange={(e) => setBirthDateInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRecalculateChart()}
            className="bg-white text-slate-900 font-bold rounded px-1.5 py-0.5 text-[11px] border border-slate-300 focus:outline-none"
          />
          <input
            type="time"
            value={birthTimeInput}
            onChange={(e) => setBirthTimeInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRecalculateChart()}
            className="bg-white text-slate-900 font-bold rounded px-1.5 py-0.5 text-[11px] border border-slate-300 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleRecalculateChart}
            disabled={isRecalculating}
            className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold uppercase cursor-pointer disabled:opacity-50"
          >
            {isRecalculating ? '...' : 'Update'}
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold uppercase cursor-pointer"
          >
            🖨️ Print
          </button>
          <button
            type="button"
            onClick={() => window.close()}
            className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold uppercase cursor-pointer"
          >
            ✕ Close
          </button>
        </div>
      </div>

      {/* Main Single-Screen Body (No Page Scrolling) */}
      <div className="flex-1 min-h-0 grid grid-cols-12 gap-2 p-2">
        {/* Left 8 Columns: 2 × 2 Charts Grid */}
        <div className="col-span-8 grid grid-cols-2 grid-rows-2 gap-2 min-h-0">
          <NorthIndianChart
            title="Lagna Kundali (D1)"
            subtitle={`Asc: ${SIGNS[parsed.ascSignIdx]}`}
            lagnaSignIdx={parsed.ascSignIdx}
            housePlanets={parsed.lagnaHouses}
            accent="#1e3a8a"
          />
          <NorthIndianChart
            title="Navamsha Chart (D9)"
            subtitle={`D9 Asc: ${SIGNS[parsed.d9AscSignIdx]}`}
            lagnaSignIdx={parsed.d9AscSignIdx}
            housePlanets={parsed.d9Houses}
            accent="#7c2d12"
          />
          <NorthIndianChart
            title="Moon Kundali (Chandra)"
            subtitle={`Rashi: ${SIGNS[parsed.moonSignIdx]}`}
            lagnaSignIdx={parsed.moonSignIdx}
            housePlanets={parsed.moonHouses}
            accent="#0f766e"
          />
          <NorthIndianChart
            title="Sun Kundali (Surya)"
            subtitle={`Sun: ${SIGNS[parsed.sunSignIdx]}`}
            lagnaSignIdx={parsed.sunSignIdx}
            housePlanets={parsed.sunHouses}
            accent="#b45309"
          />
        </div>

        {/* Right 4 Columns: 5-Level Vimshottari Dasha Table (Classic Jyotish Format) */}
        <div className="col-span-4 bg-white border border-slate-300 rounded-xl flex flex-col min-h-0 overflow-hidden shadow-xs">
          <div className="px-2.5 py-1.5 bg-[#112d6b] text-white flex items-center justify-between shrink-0">
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
              ⏳ 5-Level Vimshottari Dasha
            </span>
            <button
              type="button"
              onClick={() => setDashaLang((l) => (l === 'en' ? 'hi' : 'en'))}
              className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-extrabold cursor-pointer"
            >
              {dashaLang === 'en' ? 'हिंदी' : 'EN'}
            </button>
          </div>

          {/* Age & Year Selector Controls */}
          <div className="px-2 py-1.5 bg-slate-100 border-b border-slate-300 flex flex-wrap items-center justify-between gap-1.5 text-[11px] shrink-0">
            <div className="flex items-center gap-1">
              <span className="font-bold text-slate-700">Age:</span>
              <button
                type="button"
                onClick={() => shiftByYears(-1)}
                className="w-5 h-5 rounded bg-white border border-slate-300 font-black text-slate-900 hover:bg-slate-200 cursor-pointer"
              >
                -
              </button>
              <input
                type="number"
                min={0}
                max={120}
                value={targetAge}
                onChange={(e) => setByAge(e.target.value)}
                className="w-11 text-center bg-white border border-slate-300 rounded py-0.5 font-bold text-slate-900"
              />
              <button
                type="button"
                onClick={() => shiftByYears(1)}
                className="w-5 h-5 rounded bg-white border border-slate-300 font-black text-slate-900 hover:bg-slate-200 cursor-pointer"
              >
                +
              </button>
            </div>

            <div className="flex items-center gap-1">
              <span className="font-bold text-slate-700">Year:</span>
              <button
                type="button"
                onClick={() => shiftByYears(-1)}
                className="w-5 h-5 rounded bg-white border border-slate-300 font-black text-slate-900 hover:bg-slate-200 cursor-pointer"
              >
                -
              </button>
              <input
                type="number"
                min={birthYear}
                max={birthYear + 120}
                value={targetYear}
                onChange={(e) => setByYear(e.target.value)}
                className="w-14 text-center bg-white border border-slate-300 rounded py-0.5 font-bold text-slate-900"
              />
              <button
                type="button"
                onClick={() => shiftByYears(1)}
                className="w-5 h-5 rounded bg-white border border-slate-300 font-black text-slate-900 hover:bg-slate-200 cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTargetDate(new Date())}
              className="px-2 py-0.5 rounded bg-indigo-100 hover:bg-indigo-200 border border-indigo-300 text-indigo-900 font-bold text-[10px] uppercase cursor-pointer"
            >
              Today
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead className="sticky top-0 z-10 bg-[#e6eeff] text-slate-900 border-b border-slate-300">
                <tr>
                  <th className="py-1.5 px-2 text-left font-bold border-r border-slate-300">
                    {dashaLang === 'hi' ? 'दशाएँ' : 'Dashas'}
                  </th>
                  <th className="py-1.5 px-1.5 text-center font-bold border-r border-slate-300">
                    {dashaLang === 'hi' ? 'उम्र' : 'Age'}
                  </th>
                  <th className="py-1.5 px-1.5 text-center font-bold border-r border-slate-300">
                    {dashaLang === 'hi' ? 'आरम्भ दिनांक' : 'Start Date'}
                  </th>
                  <th className="py-1.5 px-1.5 text-center font-bold border-r border-slate-300">
                    {dashaLang === 'hi' ? 'समय' : 'Time'}
                  </th>
                  <th className="py-1.5 px-1.5 text-center font-bold border-r border-slate-300">
                    {dashaLang === 'hi' ? 'नक्षत्र दूरी' : 'Tara'}
                  </th>
                  <th className="py-1.5 px-1.5 text-center font-bold">
                    {dashaLang === 'hi' ? 'राशि' : 'Sign'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {(dasha.timelineRows || []).map((row, idx) => {
                  const prdNak = parsed.planetNakMap[row.prd] ?? 0;
                  const taraIdx = ((prdNak - parsed.moonNakIdx + 27) % 27) % 9;
                  const tara = TARA_INFO[taraIdx];
                  const prdSign = parsed.planetSignMap[row.prd] ?? 0;
                  const rashiDist = ((prdSign - parsed.moonSignIdx + 12) % 12) + 1;
                  const chain = `${getLordLabel(row.md)}-${getLordLabel(row.ad)}-${getLordLabel(row.pd)}-${getLordLabel(row.sd)}-${getLordLabel(row.prd)}`;

                  return (
                    <tr
                      key={idx}
                      className={`border-b border-slate-200 ${row.isCurrent ? 'bg-[#dceeff]' : 'bg-[#fdeaea]/80 hover:bg-[#fbdcdc]'
                        }`}
                    >
                      <td className="py-1.5 px-1.5 font-extrabold text-slate-900 whitespace-nowrap border-r border-slate-200">
                        <div className="flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1">
                            <span className="inline-block w-1 h-3.5 rounded-sm bg-orange-600 shrink-0" />
                            {chain}
                          </span>
                          {row.isCurrent && (
                            <span
                              className="inline-flex items-center justify-center w-3.5 h-3.5 rounded bg-amber-500 text-white text-[8px] font-black"
                              title="Currently Running"
                            >
                              ●
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-1.5 px-1 text-center font-bold text-slate-900 border-r border-slate-200">
                        {row.age}
                      </td>
                      <td className="py-1.5 px-1 text-center font-semibold text-indigo-800 whitespace-nowrap border-r border-slate-200">
                        {fmtDDMMYYYY(row.start)}
                      </td>
                      <td className="py-1.5 px-1 text-center font-mono text-slate-900 whitespace-nowrap border-r border-slate-200">
                        {fmtHHMM(row.start)}
                      </td>
                      <td
                        className="py-1.5 px-1 text-center font-bold whitespace-nowrap border-r border-slate-200"
                        style={{ color: tara.color }}
                      >
                        {tara.num} {dashaLang === 'hi' ? tara.hi : tara.en}
                      </td>
                      <td className="py-1.5 px-1 text-center font-bold text-slate-900">
                        {rashiDist}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompactChartViewer;
