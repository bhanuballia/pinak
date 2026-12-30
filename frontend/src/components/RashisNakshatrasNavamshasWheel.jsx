import React, { useState, useMemo } from 'react';

const RASHIS = [
  { id: 0, glyph: '♈', name: 'Aries', sanskrit: 'Mesha', symbol: 'Ram', lord: 'Mars', signification: 'Action', element: 'Fire', quality: 'Movable', color: '#a7f3d0' },
  { id: 1, glyph: '♉', name: 'Taurus', sanskrit: 'Vrishabha', symbol: 'Bull', lord: 'Venus', signification: 'Pleasure', element: 'Earth', quality: 'Fixed', color: '#6ee7b7' },
  { id: 2, glyph: '♊', name: 'Gemini', sanskrit: 'Mithuna', symbol: 'Twins', lord: 'Mercury', signification: 'Sharing', element: 'Air', quality: 'Dual', color: '#67e8f9' },
  { id: 3, glyph: '♋', name: 'Cancer', sanskrit: 'Karkata', symbol: 'Crab', lord: 'Moon', signification: 'Caring', element: 'Water', quality: 'Movable', color: '#38bdf8' },
  { id: 4, glyph: '♌', name: 'Leo', sanskrit: 'Simha', symbol: 'Lion', lord: 'Sun', signification: 'Power', element: 'Fire', quality: 'Fixed', color: '#7dd3fc' },
  { id: 5, glyph: '♍', name: 'Virgo', sanskrit: 'Kanya', symbol: 'Virgin', lord: 'Mercury', signification: 'Purity', element: 'Earth', quality: 'Dual', color: '#5eead4' },
  { id: 6, glyph: '♎', name: 'Libra', sanskrit: 'Tula', symbol: 'Scale', lord: 'Venus', signification: 'Business', element: 'Air', quality: 'Movable', color: '#99f6e4' },
  { id: 7, glyph: '♏', name: 'Scorpio', sanskrit: 'Vrishchika', symbol: 'Scorpion', lord: 'Mars', signification: 'Privacy', element: 'Water', quality: 'Fixed', color: '#bef264' },
  { id: 8, glyph: '♐', name: 'Sagittarius', sanskrit: 'Dhanus', symbol: 'Bow', lord: 'Jupiter', signification: 'Goals', element: 'Fire', quality: 'Dual', color: '#d9f99d' },
  { id: 9, glyph: '♑', name: 'Capricorn', sanskrit: 'Makara', symbol: 'Crocodile', lord: 'Saturn', signification: 'Work', element: 'Earth', quality: 'Movable', color: '#fef08a' },
  { id: 10, glyph: '♒', name: 'Aquarius', sanskrit: 'Kumbha', symbol: 'Jug', lord: 'Saturn', signification: 'Science', element: 'Air', quality: 'Fixed', color: '#fde047' },
  { id: 11, glyph: '♓', name: 'Pisces', sanskrit: 'Meena', symbol: 'Fishes', lord: 'Jupiter', signification: 'Peace', element: 'Water', quality: 'Dual', color: '#bbf7d0' },
];

const NAKSHATRAS = [
  { num: 1, name: 'Ashwini', lord: 'Ketu', symbol: 'Horse Head', guna: 'Rajas', gana: 'Deva', aim: 'Dharma', varna: 'Vaishya' },
  { num: 2, name: 'Bharani', lord: 'Venus', symbol: 'Yoni', guna: 'Rajas', gana: 'Manushya', aim: 'Artha', varna: 'Outcaste' },
  { num: 3, name: 'Krittika', lord: 'Sun', symbol: 'Razor', guna: 'Rajas', gana: 'Rakshasa', aim: 'Kama', varna: 'Brahmin' },
  { num: 4, name: 'Rohini', lord: 'Moon', symbol: 'Chariot', guna: 'Rajas', gana: 'Manushya', aim: 'Moksha', varna: 'Shudra' },
  { num: 5, name: 'Mrigashira', lord: 'Mars', symbol: 'Deer Head', guna: 'Tamas', gana: 'Deva', aim: 'Moksha', varna: 'Servant' },
  { num: 6, name: 'Ardra', lord: 'Rahu', symbol: 'Teardrop', guna: 'Tamas', gana: 'Manushya', aim: 'Kama', varna: 'Butcher' },
  { num: 7, name: 'Punarvasu', lord: 'Jupiter', symbol: 'Bow', guna: 'Sattva', gana: 'Deva', aim: 'Artha', varna: 'Vaishya' },
  { num: 8, name: 'Pushya', lord: 'Saturn', symbol: 'Flower', guna: 'Tamas', gana: 'Deva', aim: 'Dharma', varna: 'Kshatriya' },
  { num: 9, name: 'Ashlesha', lord: 'Mercury', symbol: 'Serpent', guna: 'Sattva', gana: 'Rakshasa', aim: 'Dharma', varna: 'Outcaste' },
  { num: 10, name: 'Magha', lord: 'Ketu', symbol: 'Throne', guna: 'Tamas', gana: 'Rakshasa', aim: 'Artha', varna: 'Shudra' },
  { num: 11, name: 'Purva Phalguni', lord: 'Venus', symbol: 'Hammock', guna: 'Rajas', gana: 'Manushya', aim: 'Kama', varna: 'Brahmin' },
  { num: 12, name: 'Uttara Phalguni', lord: 'Sun', symbol: 'Bed', guna: 'Rajas', gana: 'Manushya', aim: 'Moksha', varna: 'Kshatriya' },
  { num: 13, name: 'Hasta', lord: 'Moon', symbol: 'Hand', guna: 'Rajas', gana: 'Deva', aim: 'Moksha', varna: 'Vaishya' },
  { num: 14, name: 'Chitra', lord: 'Mars', symbol: 'Pearl', guna: 'Tamas', gana: 'Rakshasa', aim: 'Kama', varna: 'Servant' },
  { num: 15, name: 'Swati', lord: 'Rahu', symbol: 'Coral', guna: 'Tamas', gana: 'Deva', aim: 'Artha', varna: 'Butcher' },
  { num: 16, name: 'Vishakha', lord: 'Jupiter', symbol: 'Archway', guna: 'Sattva', gana: 'Rakshasa', aim: 'Dharma', varna: 'Outcaste' },
  { num: 17, name: 'Anuradha', lord: 'Saturn', symbol: 'Lotus', guna: 'Tamas', gana: 'Deva', aim: 'Dharma', varna: 'Shudra' },
  { num: 18, name: 'Jyeshtha', lord: 'Mercury', symbol: 'Umbrella', guna: 'Sattva', gana: 'Rakshasa', aim: 'Artha', varna: 'Servant' },
  { num: 19, name: 'Mula', lord: 'Ketu', symbol: 'Roots', guna: 'Tamas', gana: 'Rakshasa', aim: 'Kama', varna: 'Butcher' },
  { num: 20, name: 'Purva Ashadha', lord: 'Venus', symbol: 'Fan', guna: 'Rajas', gana: 'Manushya', aim: 'Moksha', varna: 'Brahmin' },
  { num: 21, name: 'Uttara Ashadha', lord: 'Sun', symbol: 'Tusk', guna: 'Rajas', gana: 'Manushya', aim: 'Moksha', varna: 'Kshatriya' },
  { num: 22, name: 'Shravana', lord: 'Moon', symbol: 'Ear', guna: 'Rajas', gana: 'Deva', aim: 'Artha', varna: 'Outcaste' },
  { num: 23, name: 'Dhanishta', lord: 'Mars', symbol: 'Drum', guna: 'Tamas', gana: 'Rakshasa', aim: 'Dharma', varna: 'Servant' },
  { num: 24, name: 'Shatabhisha', lord: 'Rahu', symbol: 'Circle', guna: 'Tamas', gana: 'Rakshasa', aim: 'Dharma', varna: 'Butcher' },
  { num: 25, name: 'Purva Bhadrapada', lord: 'Jupiter', symbol: 'Sword', guna: 'Sattva', gana: 'Manushya', aim: 'Artha', varna: 'Brahmin' },
  { num: 26, name: 'Uttara Bhadrapada', lord: 'Saturn', symbol: 'Twins', guna: 'Tamas', gana: 'Manushya', aim: 'Kama', varna: 'Kshatriya' },
  { num: 27, name: 'Revati', lord: 'Mercury', symbol: 'Fish', guna: 'Sattva', gana: 'Deva', aim: 'Moksha', varna: 'Shudra' },
];

const PLANET_COLORS = {
  Sun: '#dc2626',
  Moon: '#2563eb',
  Mars: '#b91c1c',
  Mercury: '#15803d',
  Jupiter: '#d97706',
  Venus: '#db2777',
  Saturn: '#1e293b',
  Rahu: '#6d28d9',
  Ketu: '#7c2d12',
  Ascendant: '#0f766e',
};

const PLANET_SHORT = {
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
  Ascendant: 'As',
};

const TRANSLATIONS = [
  ['Sattva', 'goodness, purity, clarity'],
  ['Rajas', 'passion, activity, attachment'],
  ['Tamas', 'ignorance, darkness, inertia'],
  ['Deva', 'godly, divine, higher, good'],
  ['Manushya', 'human, normal, middle, decent'],
  ['Rakshasa', 'fierce, strong-willed, independent'],
  ['Dharma', 'religion, ethics, morality, duty'],
  ['Artha', 'necessities, wealth, livelihood'],
  ['Kama', 'desires, pleasures, fulfillment'],
  ['Moksha', 'liberation, spiritual freedom'],
  ['Brahmin', 'priestly, wise, teachers, scholars'],
  ['Kshatriya', 'politicians, warriors, leaders'],
  ['Vaishya', 'business people, merchants, traders'],
  ['Shudra', 'workers, artisans, service'],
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

function extractKundaliPlanets() {
  try {
    const raw = localStorage.getItem('worksheetData');
    if (!raw) return { name: '', planets: [] };
    const data = JSON.parse(raw);
    const meta = data?.meta || {};
    const basic = data?.basic_details || data?.birth_details || {};
    const name = meta.name || basic.name || data?.name || '';

    const list = [];
    const positions = Array.isArray(data?.planet_positions) ? data.planet_positions : [];
    positions.forEach((p) => {
      const pName = (p.planet || p.name || '').trim();
      if (!pName) return;
      let absLon =
        typeof p.longitude === 'number'
          ? p.longitude
          : typeof p.abs_deg === 'number'
            ? p.abs_deg
            : typeof p.lon === 'number'
              ? p.lon
              : null;

      if (absLon === null && typeof p.degree === 'number' && !Number.isNaN(p.degree)) {
        const sIdx = p.sign ? SIGN_NAME_TO_IDX[p.sign.toLowerCase().trim()] : undefined;
        // In worksheetData, p.degree is typically absolute 0-360° sidereal longitude
        if (p.degree >= 30 || sIdx === undefined || sIdx === 0) {
          absLon = p.degree;
        } else {
          absLon = sIdx * 30 + p.degree;
        }
      } else if (absLon === null && p.sign) {
        const sIdx = SIGN_NAME_TO_IDX[p.sign.toLowerCase().trim()];
        const deg = Number(p.deg ?? 15);
        if (sIdx !== undefined && !Number.isNaN(deg)) {
          absLon = sIdx * 30 + (deg % 30);
        }
      }
      if (absLon !== null) {
        const normLon = ((absLon % 360) + 360) % 360;
        const key = Object.keys(PLANET_SHORT).find((k) => pName.toLowerCase().includes(k.toLowerCase())) || pName;
        list.push({
          planet: key,
          short: PLANET_SHORT[key] || pName.slice(0, 2),
          color: PLANET_COLORS[key] || '#334155',
          lon: normLon,
          signIdx: Math.floor(normLon / 30),
          nakIdx: Math.floor(normLon / (360 / 27)),
          navIdx: Math.floor(normLon / (360 / 108)),
          degInSign: normLon % 30,
        });
      }
    });
    return { name, planets: list };
  } catch {
    return { name: '', planets: [] };
  }
}

// Counter-clockwise starting from top (0 deg = 12 o'clock, Aries goes counter-clockwise as in the poster)
function zodiacToAngleDeg(zodiacDeg) {
  return -zodiacDeg;
}

function polarToXY(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

// Arc segment going counter-clockwise from startZodiacDeg to endZodiacDeg
function describeCCWSlice(cx, cy, innerR, outerR, startZodiacDeg, endZodiacDeg) {
  const a1 = zodiacToAngleDeg(startZodiacDeg);
  const a2 = zodiacToAngleDeg(endZodiacDeg);
  const p1 = polarToXY(cx, cy, outerR, a1);
  const p2 = polarToXY(cx, cy, outerR, a2);
  const p3 = polarToXY(cx, cy, innerR, a2);
  const p4 = polarToXY(cx, cy, innerR, a1);
  const largeArc = endZodiacDeg - startZodiacDeg > 180 ? '1' : '0';
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 0 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 1 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

function formatDeg(deg) {
  const d = Math.floor(deg);
  const m = Math.floor((deg - d) * 60);
  return `${d}°${String(m).padStart(2, '0')}'`;
}

const RashisNakshatrasNavamshasWheel = () => {
  const kundali = useMemo(() => extractKundaliPlanets(), []);
  const [showPlanets, setShowPlanets] = useState(true);
  const [selection, setSelection] = useState({ type: 'rashi', index: 0 });

  const cx = 340;
  const cy = 340;
  const rCenter = 56;
  const rRashiOuter = 158;
  const rNakOuter = 278;
  const rNavOuter = 318;

  // Color ramp across the 27 Nakshatras (matching the poster's teal -> cyan -> green -> yellow gradient)
  const getNakFill = (idx) => {
    const hue = 150 + (idx / 27) * 190; // smooth green/cyan/lime/yellow
    const mappedHue = idx < 14 ? 155 + (idx / 14) * 45 : 155 - ((idx - 14) / 13) * 105;
    return `hsl(${mappedHue}, 72%, 82%)`;
  };

  // Build selected detail info
  const detail = useMemo(() => {
    if (selection.type === 'rashi') {
      const r = RASHIS[selection.index];
      const startDeg = r.id * 30;
      const endDeg = startDeg + 30;
      const naksInSign = NAKSHATRAS.filter((_, i) => {
        const nStart = i * (360 / 27);
        const nEnd = (i + 1) * (360 / 27);
        return nEnd > startDeg && nStart < endDeg;
      });
      const planetsHere = kundali.planets.filter((p) => p.signIdx === r.id);
      return { kind: 'Rashi (Sign)', rashi: r, startDeg, endDeg, naksInSign, planetsHere };
    }
    if (selection.type === 'nakshatra') {
      const n = NAKSHATRAS[selection.index];
      const startDeg = selection.index * (360 / 27);
      const endDeg = (selection.index + 1) * (360 / 27);
      const padas = [0, 1, 2, 3].map((p) => {
        const navIdx = selection.index * 4 + p;
        return { pada: p + 1, navRashi: RASHIS[navIdx % 12] };
      });
      const planetsHere = kundali.planets.filter((p) => p.nakIdx === selection.index);
      return { kind: 'Nakshatra (Lunar Mansion)', nakshatra: n, startDeg, endDeg, padas, planetsHere };
    }
    // Navamsha pada (0..107)
    const navIdx = selection.index;
    const navRashi = RASHIS[navIdx % 12];
    const rashi = RASHIS[Math.floor(navIdx / 9)];
    const nakIdx = Math.floor(navIdx / 4);
    const nakshatra = NAKSHATRAS[nakIdx];
    const pada = (navIdx % 4) + 1;
    const startDeg = navIdx * (360 / 108);
    const endDeg = (navIdx + 1) * (360 / 108);
    const planetsHere = kundali.planets.filter((p) => p.navIdx === navIdx);
    return { kind: 'Navamsha (D9 Pada)', navIdx, navRashi, rashi, nakshatra, pada, startDeg, endDeg, planetsHere };
  }, [selection, kundali.planets]);

  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold uppercase tracking-wider mb-1.5">
              ☸️ Jyotish Reference &amp; Interactive Chart
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Rashis, Nakshatras and Navamshas Wheel
            </h1>
            <p className="text-sm text-slate-700 mt-0.5">
              Signs (12), Stars (27) and Ninth Divisions / Padas (108)
              {kundali.name ? (
                <span className="ml-2 font-bold text-indigo-900">• Kundali: {kundali.name}</span>
              ) : null}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {kundali.planets.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPlanets((v) => !v)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase border transition cursor-pointer ${showPlanets
                  ? 'bg-indigo-900 text-white border-indigo-900'
                  : 'bg-slate-100 text-slate-900 border-slate-300 hover:bg-slate-200'
                  }`}
              >
                {showPlanets ? '🪐 Hide Kundali Planets' : '🪐 Show Kundali Planets'}
              </button>
            )}
            <button
              type="button"
              onClick={() => window.close()}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 text-xs font-bold uppercase cursor-pointer"
            >
              ✕ Close Window
            </button>
          </div>
        </div>

        {/* Main Grid: Wheel + Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive 3-Ring SVG Wheel */}
          <div className="lg:col-span-8 bg-amber-50/40 border border-amber-200 rounded-3xl p-3 sm:p-5 flex flex-col items-center shadow-sm">
            <div className="w-full max-w-[680px]">
              <svg viewBox="0 0 680 680" className="w-full h-auto">
                {/* 1. OUTER WHEEL: 108 Navamshas (3°20' each) */}
                {Array.from({ length: 108 }).map((_, navIdx) => {
                  const startDeg = navIdx * (360 / 108);
                  const endDeg = (navIdx + 1) * (360 / 108);
                  const midDeg = (startDeg + endDeg) / 2;
                  const navRashi = RASHIS[navIdx % 12];
                  const isSel = selection.type === 'navamsha' && selection.index === navIdx;
                  const d = describeCCWSlice(cx, cy, rNakOuter, rNavOuter, startDeg, endDeg);
                  const textPos = polarToXY(cx, cy, (rNakOuter + rNavOuter) / 2, zodiacToAngleDeg(midDeg));

                  return (
                    <g
                      key={`nav-${navIdx}`}
                      onClick={() => setSelection({ type: 'navamsha', index: navIdx })}
                      className="cursor-pointer"
                    >
                      <path
                        d={d}
                        fill={isSel ? '#f59e0b' : getNakFill(Math.floor(navIdx / 4))}
                        stroke="#334155"
                        strokeWidth={isSel ? 1.5 : 0.6}
                      />
                      <text
                        x={textPos.x}
                        y={textPos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#0f172a"
                        fontSize="8.5"
                        fontWeight="700"
                      >
                        {navRashi.glyph}
                      </text>
                    </g>
                  );
                })}

                {/* 2. MIDDLE WHEEL: 27 Nakshatras (13°20' each) */}
                {NAKSHATRAS.map((nak, idx) => {
                  const startDeg = idx * (360 / 27);
                  const endDeg = (idx + 1) * (360 / 27);
                  const midDeg = (startDeg + endDeg) / 2;
                  const isSel = selection.type === 'nakshatra' && selection.index === idx;
                  const d = describeCCWSlice(cx, cy, rRashiOuter, rNakOuter, startDeg, endDeg);

                  const angle = zodiacToAngleDeg(midDeg);
                  const labelPos = polarToXY(cx, cy, (rRashiOuter + rNakOuter) / 2, angle);
                  // Keep radial text upright
                  const normAngle = ((angle % 360) + 360) % 360;
                  const rot = normAngle > 180 ? normAngle + 90 : normAngle - 90;

                  return (
                    <g
                      key={`nak-${idx}`}
                      onClick={() => setSelection({ type: 'nakshatra', index: idx })}
                      className="cursor-pointer"
                    >
                      <path
                        d={d}
                        fill={isSel ? '#fde047' : getNakFill(idx)}
                        stroke="#1e293b"
                        strokeWidth={isSel ? 2 : 0.9}
                      />
                      <g transform={`translate(${labelPos.x}, ${labelPos.y}) rotate(${rot})`}>
                        <text
                          x="0"
                          y="-4"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#0f172a"
                          fontSize="14"
                          fontWeight="600"
                        >
                          {nak.num}. {nak.name}
                        </text>
                        <text
                          x="0"
                          y="6"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="rgba(12, 2, 4, 1)"
                          fontSize="10"
                          fontWeight="600"
                        >
                          {nak.lord} • {nak.gana}
                        </text>
                      </g>
                    </g>
                  );
                })}

                {/* 3. INNER WHEEL: 12 Rashis (30° each) */}
                {RASHIS.map((rashi, idx) => {
                  const startDeg = idx * 30;
                  const endDeg = (idx + 1) * 30;
                  const midDeg = (startDeg + endDeg) / 2;
                  const isSel = selection.type === 'rashi' && selection.index === idx;
                  const d = describeCCWSlice(cx, cy, rCenter, rRashiOuter, startDeg, endDeg);

                  const angle = zodiacToAngleDeg(midDeg);
                  const glyphPos = polarToXY(cx, cy, rRashiOuter - 22, angle);
                  const namePos = polarToXY(cx, cy, rRashiOuter - 46, angle);
                  const lordPos = polarToXY(cx, cy, rRashiOuter - 66, angle);

                  return (
                    <g
                      key={`rashi-${idx}`}
                      onClick={() => setSelection({ type: 'rashi', index: idx })}
                      className="cursor-pointer"
                    >
                      <path
                        d={d}
                        fill={isSel ? '#fbbf24' : rashi.color}
                        stroke="#0f172a"
                        strokeWidth={isSel ? 2.5 : 1.1}
                      />
                      <text
                        x={glyphPos.x}
                        y={glyphPos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#0f172a"
                        fontSize="14"
                        fontWeight="900"
                      >
                        {rashi.glyph}
                      </text>
                      <text
                        x={namePos.x}
                        y={namePos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#0f172a"
                        fontSize="12"
                        fontWeight="600"
                      >
                        {rashi.name}
                      </text>
                      <text
                        x={lordPos.x}
                        y={lordPos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#334155"
                        fontSize="1"
                        fontWeight="600"
                      >
                        {rashi.sanskrit}
                      </text>
                    </g>
                  );
                })}

                {/* Kundali Planet Markers (plotted at exact sidereal longitude) */}
                {showPlanets &&
                  kundali.planets.map((p, i) => {
                    const angle = zodiacToAngleDeg(p.lon);
                    const radius = rNakOuter - 12 - (i % 2) * 14;
                    const pos = polarToXY(cx, cy, radius, angle);
                    return (
                      <g
                        key={`pl-${p.planet}-${i}`}
                        transform={`translate(${pos.x}, ${pos.y})`}
                        onClick={() => setSelection({ type: 'navamsha', index: p.navIdx })}
                        className="cursor-pointer"
                      >
                        <circle r="9.5" fill={p.color} stroke="#ffffff" strokeWidth="1.5" />
                        <text
                          x="0"
                          y="0.5"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#ffffff"
                          fontSize="12"
                          fontWeight="900"
                        >
                          {p.short}
                        </text>
                      </g>
                    );
                  })}

                {/* Center Earth Medallion */}
                <circle cx={cx} cy={cy} r={rCenter} fill="#0f172a" stroke="#d97706" strokeWidth="3" />
                <text x={cx} y={cy - 4} textAnchor="middle" dominantBaseline="central" fontSize="34">
                  🌍
                </text>
                <text
                  x={cx}
                  y={cy + 26}
                  textAnchor="middle"
                  fill="#fef3c7"
                  fontSize="8"
                  fontWeight="800"
                  letterSpacing="0.8"
                >
                  ZODIAC 360°
                </text>
              </svg>
            </div>
            <p className="text-[16px] text-slate-900 font-semibold mt-2 text-center">
              Click any Rashi (inner), Nakshatra (middle), Navamsha Pada (outer), or Planet marker to inspect details.
            </p>
          </div>

          {/* Right: Interactive Inspector Panel */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="text-[11px] font-black uppercase tracking-wider text-amber-900 bg-amber-100 inline-block px-2.5 py-0.5 rounded-full mb-2">
                {detail.kind}
              </div>

              {selection.type === 'rashi' && (
                <div className="space-y-3">
                  <h2 className="text-2xl font-black text-slate-900">
                    {detail.rashi.glyph} {detail.rashi.name}{' '}
                    <span className="text-base font-semibold text-slate-600">
                      ({detail.rashi.sanskrit})
                    </span>
                  </h2>
                  <div className="grid grid-cols-2 gap-2 text-[14px]">
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Span</span>
                      <strong className="text-slate-900">
                        {formatDeg(detail.startDeg)} – {formatDeg(detail.endDeg)}
                      </strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Planet Lord</span>
                      <strong className="text-slate-900">{detail.rashi.lord}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Symbol</span>
                      <strong className="text-slate-900">{detail.rashi.symbol}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Signification</span>
                      <strong className="text-slate-900">{detail.rashi.signification}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Element</span>
                      <strong className="text-slate-900">{detail.rashi.element}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Quality</span>
                      <strong className="text-slate-900">{detail.rashi.quality}</strong>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-[14px] font-black uppercase text-slate-700 mb-1.5">
                      Nakshatras in {detail.rashi.name}
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {detail.naksInSign.map((n) => (
                        <button
                          key={n.num}
                          onClick={() => setSelection({ type: 'nakshatra', index: n.num - 1 })}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-100 border border-slate-200 text-[14px] font-bold text-slate-900 cursor-pointer"
                        >
                          {n.num}. {n.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {selection.type === 'nakshatra' && (
                <div className="space-y-3">
                  <h2 className="text-2xl font-black text-slate-900">
                    {detail.nakshatra.num}. {detail.nakshatra.name}
                  </h2>
                  <div className="grid grid-cols-2 gap-2 text-[14px]">
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-500 block">Zodiac Span</span>
                      <strong className="text-slate-900">
                        {formatDeg(detail.startDeg)} – {formatDeg(detail.endDeg)}
                      </strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Vimshottari Lord</span>
                      <strong className="text-slate-900">{detail.nakshatra.lord}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Symbol</span>
                      <strong className="text-slate-900">{detail.nakshatra.symbol}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Mode (Guna)</span>
                      <strong className="text-slate-900">{detail.nakshatra.guna}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Nature (Gana)</span>
                      <strong className="text-slate-900">{detail.nakshatra.gana}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Aim / Varna</span>
                      <strong className="text-slate-900">
                        {detail.nakshatra.aim} / {detail.nakshatra.varna}
                      </strong>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-[14px] font-black uppercase text-slate-700 mb-1.5">
                      4 Navamsha Padas (3°20&apos; each)
                    </h4>
                    <div className="grid grid-cols-2 gap-1.5">
                      {detail.padas.map((p) => (
                        <button
                          key={p.pada}
                          onClick={() =>
                            setSelection({
                              type: 'navamsha',
                              index: (detail.nakshatra.num - 1) * 4 + (p.pada - 1),
                            })
                          }
                          className="p-2 rounded-lg bg-slate-50 hover:bg-amber-100 border border-slate-200 text-left text-xs font-bold text-slate-900 cursor-pointer"
                        >
                          Pada {p.pada}: {p.navRashi.glyph} {p.navRashi.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {selection.type === 'navamsha' && (
                <div className="space-y-3">
                  <h2 className="text-2xl font-black text-slate-900">
                    {detail.navRashi.glyph} {detail.navRashi.name} Navamsha
                  </h2>
                  <p className="text-[14px] text-slate-900">
                    <strong>{detail.nakshatra.name}</strong> — Pada <strong>{detail.pada}</strong> •
                    Rashi: <strong>{detail.rashi.name} ({detail.rashi.sanskrit})</strong>
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-[14px]">
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Zodiac Span</span>
                      <strong className="text-slate-900">
                        {formatDeg(detail.startDeg)} – {formatDeg(detail.endDeg)}
                      </strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-500 block">Navamsha Lord</span>
                      <strong className="text-slate-900">{detail.navRashi.lord}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Nakshatra Lord</span>
                      <strong className="text-slate-900">{detail.nakshatra.lord}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-600">
                      <span className="text-slate-900 block">Division #</span>
                      <strong className="text-slate-900">{detail.navIdx + 1} of 108</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Kundali Planets in Selected Segment */}
              {detail.planetsHere && detail.planetsHere.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-200">
                  <h4 className="text-[16px] font-black uppercase text-indigo-900 mb-1.5">
                    🪐 Kundali Planets Here
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.planetsHere.map((p, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-full text-[16px] font-bold text-white"
                        style={{ backgroundColor: p.color }}
                      >
                        {p.planet} ({formatDeg(p.degInSign)})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Durations Reference Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-[14px] space-y-1.5">
              <h3 className="font-black uppercase tracking-wider text-slate-900 mb-1">
                Durations &amp; Divisions
              </h3>
              <div className="flex justify-between">
                <span className="text-slate-700">Full Zodiac</span>
                <strong className="text-slate-900">360°</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-700">12 Rashis (Signs)</span>
                <strong className="text-slate-900">30° each</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-700">27 Nakshatras (Stars)</span>
                <strong className="text-slate-900">13°20&apos; each</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-700">108 Navamshas (Padas)</span>
                <strong className="text-slate-900">3°20&apos; each</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legend & Sanskrit Translations */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 bg-amber-50/50 border border-amber-200 rounded-2xl p-5 text-[16px]">
          <div>
            <h3 className="font-black uppercase text-slate-900 mb-2">Inner &amp; Outer Wheels</h3>
            <p className="text-slate-800 leading-relaxed">
              <strong>Inner Wheel (12 Signs):</strong> Western glyph, Western name, Sanskrit name,
              symbol, ruling planet, and key signification.
            </p>
            <p className="text-slate-800 leading-relaxed mt-2">
              <strong>Outer Wheel (108 Navamshas):</strong> The 9th divisions (D9) of each sign —
              4 Padas per Nakshatra, 9 Navamshas per Rashi.
            </p>
          </div>
          <div>
            <h3 className="font-black uppercase text-slate-900 mb-2">Middle Wheel (27 Nakshatras)</h3>
            <p className="text-slate-800 leading-relaxed">
              Fixed lunar mansions spanning 13°20&apos; each. Displays Nakshatra number (1–27),
              Sanskrit name, Vimshottari Dasha ruler, symbol, Mode (Guna), Nature (Gana), Aim
              (Purushartha), and Varna.
            </p>
          </div>
          <div>
            <h3 className="font-black uppercase text-slate-900 mb-2">Sanskrit Translations</h3>
            <div className="grid grid-cols-1 gap-0.5 text-[16px]">
              {TRANSLATIONS.map(([term, meaning]) => (
                <div key={term} className="flex justify-between gap-2">
                  <strong className="text-slate-900">{term}</strong>
                  <span className="text-amber-900 text-right">{meaning}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RashisNakshatrasNavamshasWheel;
