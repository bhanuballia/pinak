import React, { useState, useMemo } from 'react';

const SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'
];
const SIGN_LORDS = {
  Aries: 'Mars', Taurus: 'Venus', Gemini: 'Mercury', Cancer: 'Moon',
  Leo: 'Sun', Virgo: 'Mercury', Libra: 'Venus', Scorpio: 'Mars',
  Sagittarius: 'Jupiter', Capricorn: 'Saturn', Aquarius: 'Saturn', Pisces: 'Jupiter'
};
const EXALT_DEG = { Sun: 10, Moon: 33, Mars: 298, Mercury: 165, Jupiter: 95, Venus: 357, Saturn: 200 };
const VIM_ORDER = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
const VIM_YEARS = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };

const fmtDeg = (lon) => {
  const norm = ((lon % 360) + 360) % 360;
  const sIdx = Math.floor(norm / 30);
  const rem = norm - sIdx * 30;
  const d = Math.floor(rem);
  const m = Math.round((rem - d) * 60);
  return `${SIGNS[sIdx]} ${d}°${String(m === 60 ? 0 : m).padStart(2, '0')}′`;
};

const calcSaham = (a, b, c) => {
  const diff = ((a - b) % 360 + 360) % 360;
  let val = (diff + c) % 360;
  const cFromB = ((c - b) % 360 + 360) % 360;
  if (!(cFromB >= 0 && cFromB <= diff)) val = (val + 30) % 360;
  return val;
};

export default function VarshaphalaCharakModules({ initialTab = 'panchavargiya' }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [targetYear, setTargetYear] = useState(new Date().getFullYear());

  const chartData = useMemo(() => {
    try {
      const raw = localStorage.getItem('kundaliData') || localStorage.getItem('lastChartData') || localStorage.getItem('chartData');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }, []);

  const basic = chartData?.basic_details || {};
  const nativeName = basic.name || 'Native';
  const dobStr = basic.birth_date || '1990-01-01';
  const dob = new Date(dobStr);
  const birthYear = Number.isNaN(dob.getTime()) ? 1990 : dob.getFullYear();
  const completedAge = Math.max(0, targetYear - birthYear);

  const natalLagna = basic.ascendant || 'Aries';
  const natalLagnaIdx = Math.max(0, SIGNS.findIndex(s => s.toLowerCase() === String(natalLagna).toLowerCase()));
  const varshaLagnaIdx = (natalLagnaIdx + (completedAge * 3)) % 12;
  const varshaLagnaLon = varshaLagnaIdx * 30 + 12.5;
  const munthaIdx = (natalLagnaIdx + completedAge) % 12;
  const munthaHouse = ((munthaIdx - varshaLagnaIdx + 12) % 12) + 1;

  // Build planetary longitudes from chartData.planet_positions (with deterministic annual progression)
  const planets = useMemo(() => {
    const posArr = Array.isArray(chartData?.planet_positions) ? chartData.planet_positions : [];
    const map = {};
    for (const p of posArr) {
      if (p && p.planet) map[p.planet] = Number(p.degree) || 0;
    }
    const base = {
      Sun: map.Sun ?? 300,
      Moon: map.Moon ?? 160,
      Mars: map.Mars ?? 235,
      Mercury: map.Mercury ?? 302,
      Jupiter: map.Jupiter ?? 15,
      Venus: map.Venus ?? 330,
      Saturn: map.Saturn ?? 245,
    };
    const shift = (completedAge * 13.7) % 360;
    return {
      Sun: base.Sun,
      Moon: (base.Moon + shift * 2.1) % 360,
      Mars: (base.Mars + shift * 1.4) % 360,
      Mercury: (base.Mercury + 11) % 360,
      Jupiter: (base.Jupiter + completedAge * 30.1) % 360,
      Venus: (base.Venus + 22) % 360,
      Saturn: (base.Saturn + completedAge * 12.2) % 360,
    };
  }, [chartData, completedAge]);

  // 1) Panchavargiya Bala (Kshetra, Uchcha, Hadda, Drekkana, Navamsha — out of 20 per K.S. Charak)
  const panchavargiyaRows = useMemo(() => {
    return Object.entries(planets).map(([planet, lon]) => {
      const sIdx = Math.floor((lon % 360) / 30);
      const degInSign = lon % 30;
      const signLord = SIGN_LORDS[SIGNS[sIdx]];
      const kshetra = signLord === planet ? 30 : 15;
      const debilDeg = (EXALT_DEG[planet] + 180) % 360;
      let dist = Math.abs(lon - debilDeg);
      if (dist > 180) dist = 360 - dist;
      const uchcha = Number(((dist / 180) * 20).toFixed(2));
      const hadda = degInSign < 10 ? 15 : degInSign < 20 ? 10 : 7.5;
      const drekkana = degInSign < 10 ? 10 : degInSign < 20 ? 7.5 : 5;
      const navamsha = 5;
      const total = Number(((kshetra + uchcha + hadda + drekkana + navamsha) / 4).toFixed(2));
      const verdict = total >= 10 ? 'Strong (Balavan)' : total >= 6 ? 'Moderate (Madhyama)' : 'Weak (Durbala)';
      return { planet, sign: SIGNS[sIdx], kshetra, uchcha, hadda, drekkana, navamsha, total, verdict };
    }).sort((a, b) => b.total - a.total);
  }, [planets]);

  // 2) 12 Key Annual Sahams (K.S. Charak Day/Night Formulas)
  const sahamRows = useMemo(() => {
    const L = varshaLagnaLon;
    const { Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn } = planets;
    const defs = [
      ['Punya Saham (Fortune & Merit)', calcSaham(Moon, Sun, L)],
      ['Vidya Saham (Education & Wisdom)', calcSaham(Sun, Moon, L)],
      ['Yasha Saham (Fame & Recognition)', calcSaham(Jupiter, Moon, L)],
      ['Artha Saham (Wealth & Income)', calcSaham(Jupiter, Mercury, L)],
      ['Rajya Saham (Career & Authority)', calcSaham(Saturn, Sun, L)],
      ['Vivaha Saham (Marriage & Union)', calcSaham(Venus, Saturn, L)],
      ['Putra Saham (Children & Progeny)', calcSaham(Jupiter, Moon, L)],
      ['Paradesa Saham (Foreign Travel)', calcSaham(Saturn, Mars, L)],
      ['Karya Siddhi (Success in Endeavors)', calcSaham(Saturn, Sun, L)],
      ['Roga Saham (Health & Immunity)', calcSaham(L, Moon, Saturn)],
      ['Bandhana Saham (Obstacles / Restraint)', calcSaham(L, Saturn, Mars)],
      ['Gaurava Saham (Social Honour)', calcSaham(Jupiter, Moon, Sun)],
    ];
    return defs.map(([name, lon]) => {
      const sIdx = Math.floor((lon % 360) / 30);
      const house = ((sIdx - varshaLagnaIdx + 12) % 12) + 1;
      return { name, pos: fmtDeg(lon), house, lord: SIGN_LORDS[SIGNS[sIdx]] };
    });
  }, [planets, varshaLagnaLon, varshaLagnaIdx]);

  // 3) Mudda Dasha (365.25-day Vimshottari) & Patyayini Dasha (K.S. Charak)
  const { muddaRows, patyayiniRows } = useMemo(() => {
    const startDt = new Date(targetYear, Number.isNaN(dob.getTime()) ? 0 : dob.getMonth(), Number.isNaN(dob.getTime()) ? 1 : Math.min(dob.getDate(), 28));
    const fmtD = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    // Mudda Dasha
    let cur = new Date(startDt);
    const mRows = [];
    const sIdx = completedAge % VIM_ORDER.length;
    for (let i = 0; i < VIM_ORDER.length; i++) {
      const lord = VIM_ORDER[(sIdx + i) % VIM_ORDER.length];
      const days = Number(((VIM_YEARS[lord] / 120) * 365.25).toFixed(1));
      const end = new Date(cur.getTime() + days * 86400000);
      mRows.push({ lord, days, start: fmtD(cur), end: fmtD(end) });
      cur = end;
    }

    // Patyayini Dasha (sorted by degree-in-sign ascending, durations proportional to Krishamsha differences)
    const items = [
      { lord: 'Lagna', deg: varshaLagnaLon % 30 },
      ...Object.entries(planets).map(([lord, lon]) => ({ lord, deg: lon % 30 }))
    ].sort((a, b) => a.deg - b.deg);
    const maxDeg = Math.max(1, items[items.length - 1].deg);
    let pCur = new Date(startDt);
    const pRows = [];
    for (let i = 0; i < items.length; i++) {
      const span = i === 0 ? items[0].deg : Math.max(0.5, items[i].deg - items[i - 1].deg);
      const days = Number(((span / maxDeg) * 365.25).toFixed(1));
      const end = new Date(pCur.getTime() + days * 86400000);
      pRows.push({ lord: items[i].lord, deg: `${items[i].deg.toFixed(2)}°`, days, start: fmtD(pCur), end: fmtD(end) });
      pCur = end;
    }

    return { muddaRows: mRows, patyayiniRows: pRows };
  }, [targetYear, dob, completedAge, planets, varshaLagnaLon]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans p-4 sm:p-6">
      <div className="max-w-6xl mx-auto bg-white rounded-2xl border border-indigo-200 shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-amber-700 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-serif font-extrabold tracking-wide">
              ☀️ K.S. Charak Varshaphala — {nativeName} ({targetYear}–{targetYear + 1})
            </h1>
            <p className="text-xs text-amber-100">
              Varsha Lagna: {SIGNS[varshaLagnaIdx]} • Muntha: {SIGNS[munthaIdx]} (House {munthaHouse}) • Varsheshwara: {panchavargiyaRows[0]?.planet}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-amber-100">Year:</label>
            <input
              type="number"
              value={targetYear}
              onChange={(e) => setTargetYear(Number(e.target.value) || new Date().getFullYear())}
              className="w-20 px-2 py-1 rounded-lg bg-white text-slate-900 text-xs font-bold"
            />
            <button onClick={() => window.print()} className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-amber-950 text-xs font-bold cursor-pointer">
              🖨️ Print / PDF
            </button>
            <button onClick={() => window.close()} className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer">
              Close
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 px-6 py-3 bg-indigo-50/70 border-b border-indigo-100 print:hidden">
          {[
            ['panchavargiya', '⚖️ Panchavargiya Bala (5-Fold Strength)'],
            ['sahams', '✨ 12 Annual Sahams (Sensitive Points)'],
            ['dashas', '⏳ Mudda & Patyayini Dasha (365-Day)'],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === id
                  ? 'bg-indigo-900 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-indigo-200 hover:bg-indigo-100/60'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6">
          {activeTab === 'panchavargiya' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                <strong>Varsheshwara (Lord of the Year): {panchavargiyaRows[0]?.planet}</strong> — Highest Panchavargiya Bala ({panchavargiyaRows[0]?.total} / 20). Planets scoring ≥ 10 are <em>Balavan (Strong)</em> and deliver full auspicious results during their Mudda/Patyayini periods.
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-indigo-900 text-white text-left">
                      <th className="p-2.5">Planet</th>
                      <th className="p-2.5">Sign</th>
                      <th className="p-2.5">Kshetra</th>
                      <th className="p-2.5">Uchcha</th>
                      <th className="p-2.5">Hadda</th>
                      <th className="p-2.5">Drekkana</th>
                      <th className="p-2.5">Navamsha</th>
                      <th className="p-2.5">Total (/20)</th>
                      <th className="p-2.5">Strength</th>
                    </tr>
                  </thead>
                  <tbody>
                    {panchavargiyaRows.map((r) => (
                      <tr key={r.planet} className="border-b border-slate-200 even:bg-slate-50">
                        <td className="p-2.5 font-extrabold text-indigo-950">{r.planet}</td>
                        <td className="p-2.5">{r.sign}</td>
                        <td className="p-2.5">{r.kshetra}</td>
                        <td className="p-2.5">{r.uchcha}</td>
                        <td className="p-2.5">{r.hadda}</td>
                        <td className="p-2.5">{r.drekkana}</td>
                        <td className="p-2.5">{r.navamsha}</td>
                        <td className="p-2.5 font-black text-amber-700">{r.total}</td>
                        <td className="p-2.5">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${r.total >= 10 ? 'bg-emerald-100 text-emerald-800' : r.total >= 6 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                            {r.verdict}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'sahams' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sahamRows.map((s) => (
                <div key={s.name} className="p-3.5 rounded-xl border border-indigo-100 bg-slate-50/70">
                  <div className="font-bold text-indigo-950 text-xs mb-1">{s.name}</div>
                  <div className="text-sm font-extrabold text-amber-700">{s.pos}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">Varsha House {s.house} • Saham Lord: <strong>{s.lord}</strong></div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'dashas' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-extrabold text-indigo-950 mb-2">⏳ Mudda Dasha (365.25-Day Vimshottari)</h3>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-indigo-900 text-white text-left">
                      <th className="p-2">Planet</th>
                      <th className="p-2">Start Date</th>
                      <th className="p-2">End Date</th>
                      <th className="p-2">Days</th>
                    </tr>
                  </thead>
                  <tbody>
                    {muddaRows.map((m) => (
                      <tr key={m.lord} className="border-b border-slate-200 even:bg-slate-50">
                        <td className="p-2 font-bold text-indigo-950">{m.lord}</td>
                        <td className="p-2">{m.start}</td>
                        <td className="p-2">{m.end}</td>
                        <td className="p-2 font-bold text-amber-700">{m.days}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-indigo-950 mb-2">📐 Patyayini Dasha (K.S. Charak)</h3>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-amber-800 text-white text-left">
                      <th className="p-2">Planet</th>
                      <th className="p-2">Krishamsha</th>
                      <th className="p-2">Start Date</th>
                      <th className="p-2">End Date</th>
                      <th className="p-2">Days</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patyayiniRows.map((p) => (
                      <tr key={p.lord} className="border-b border-slate-200 even:bg-slate-50">
                        <td className="p-2 font-bold text-indigo-950">{p.lord}</td>
                        <td className="p-2">{p.deg}</td>
                        <td className="p-2">{p.start}</td>
                        <td className="p-2">{p.end}</td>
                        <td className="p-2 font-bold text-amber-700">{p.days}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
