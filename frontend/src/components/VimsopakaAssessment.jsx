import React, { useState } from 'react';

const PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

const PLANET_INFO = {
  "Sun": { header: "Sun (सू)", icon: "☀️" },
  "Moon": { header: "Moon (चं)", icon: "🌙" },
  "Mars": { header: "Mars (मं)", icon: "♂️" },
  "Mercury": { header: "Mercury (बु)", icon: "☿" },
  "Jupiter": { header: "Jupiter (गु)", icon: "♃" },
  "Venus": { header: "Venus (शु)", icon: "♀️" },
  "Saturn": { header: "Saturn (शा)", icon: "♄" },
  "Rahu": { header: "Rahu (रा)", icon: "☊" },
  "Ketu": { header: "Ketu (के)", icon: "☋" }
};

const VARGA_COLUMNS = [
  { key: "shadvarga", label: "Shad Varga" },
  { key: "saptavarga", label: "Saptha Varga" },
  { key: "dasavarga", label: "Dasa Varga" },
  { key: "shodashvarga", label: "Shodasa Varga" }
];

const PLANET_COLORS = {
  "Sun": "#ef4444", "Moon": "#000000", "Mars": "#dc2626", "Mercury": "#16a34a",
  "Jupiter": "#d97706", "Venus": "#db2777", "Saturn": "#4338ca", "Rahu": "#000000",
  "Ketu": "#000000"
};

const VimsopakaAssessment = ({ data, onlyMatrix = false }) => {
  const [activeTab, setActiveTab] = useState('matrix'); // 'matrix', 'diagnostics', 'remedies', 'summary'
  const assessment = data?.vimsopaka_assessment || {};
  const vb = assessment.vimsopaka_bala || {};
  const classification = assessment.classification || {};
  const wealthCareer = assessment.wealth_career || {};
  const mental = assessment.mental_pattern || {};
  const relation = assessment.relationship || {};
  const remedies = assessment.remedies || [];
  const summary = assessment.summary || {};

  const getStatusColor = (status) => {
    switch (status) {
      case "Excellent": return "text-emerald-700 bg-emerald-50 border-emerald-200";
      case "Good": return "text-blue-700 bg-blue-50 border-blue-200";
      case "Average": return "text-slate-700 bg-slate-100 border-slate-200";
      case "Inauspicious": return "text-rose-700 bg-rose-50 border-rose-200";
      default: return "text-slate-700 bg-slate-100 border-slate-200";
    }
  };

  const renderMatrixTable = () => (
    <div className="overflow-x-auto border border-indigo-200 rounded-xl shadow-xs">
      <table className="w-full text-left text-xs md:text-sm font-bold text-slate-800 bg-[#FFFFF0]">
        <thead className="border-b border-indigo-900 bg-indigo-50/70">
          <tr>
            <th className="py-2 px-3 font-black text-indigo-950 uppercase text-[11px]">Varga</th>
            {PLANETS.map(p => (
              <th key={p} className="py-2 px-2 font-black text-center text-xs" style={{ color: PLANET_COLORS[p] }}>
                {p}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-amber-100">
          {VARGA_COLUMNS.map((varga) => (
            <tr key={varga.key} className="hover:bg-amber-50/60 transition-colors">
              <td className="py-2 px-3 text-slate-700 whitespace-nowrap text-xs font-bold">
                {varga.label}
              </td>
              {PLANETS.map(p => {
                const score = vb[varga.key]?.[p] || 0;
                const colorClass = score >= 15 ? 'text-emerald-600' : score >= 10 ? 'text-slate-800' : 'text-rose-600';
                return (
                  <td key={p} className={`py-2 px-2 text-center font-mono ${colorClass}`}>
                    {score}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr className="border-t-2 border-indigo-900 bg-white">
            <td className="py-2 px-3 text-indigo-950 whitespace-nowrap font-black uppercase text-[10px] tracking-wider">
              Strength
            </td>
            {PLANETS.map(p => {
              const finalStatus = classification.dasavarga?.[p] || classification.shadvarga?.[p] || "Average";
              return (
                <td key={p} className="py-2 px-1.5 text-center">
                  <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded border inline-block ${getStatusColor(finalStatus)}`}>
                    {finalStatus}
                  </span>
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );

  if (onlyMatrix) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col font-sans">
        <div className="bg-indigo-900 py-1.5 px-3 flex justify-between items-center shrink-0">
          <span className="text-[12px] font-black uppercase text-white tracking-widest">Vimshopaka Bala</span>
        </div>
        <div className="flex-1 overflow-auto p-2 custom-scrollbar">
          {renderMatrixTable()}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 rounded-2xl border border-slate-200 shadow-lg overflow-hidden h-full flex flex-col font-sans">
      {/* Compact Header + Tab Navigation */}
      <div className="bg-slate-900 px-4 py-3 text-white shrink-0 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base md:text-lg font-black tracking-wide uppercase leading-tight flex items-center gap-2">
            <span>⚖️</span> Vimsopaka Bala Assessment
          </h2>
          <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-widest mt-0.5">
            20-Point Divisional Strength Report • Lahiri Ayanamsa
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'matrix', label: '📊 Matrix & Engines' },
            { id: 'diagnostics', label: '🪐 Diagnostics (9)' },
            { id: 'remedies', label: `🛡️ Remedies (${remedies.length})` },
            { id: 'summary', label: '💎 Summary & Ratna' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wide transition-all cursor-pointer ${activeTab === tab.id
                ? 'bg-indigo-600 !text-white shadow-sm'
                : 'bg-slate-100 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Single Clean Scrollable Workspace */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 custom-scrollbar">
        {activeTab === 'matrix' && (
          <div className="space-y-4">
            <section>
              <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-2">
                01. Varga Strength Matrix (Out of 20 Points)
              </h3>
              {renderMatrixTable()}
            </section>

            {/* Life Area Engines */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs">
                <h3 className="text-[11px] font-black uppercase tracking-widest text-indigo-700 mb-3">💼 Wealth & Career Engine</h3>
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">Wealth Potential</span>
                    <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${getStatusColor(wealthCareer.wealth_status)}`}>
                      {wealthCareer.wealth_status} ({wealthCareer.wealth_score})
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">Career Strength</span>
                    <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${getStatusColor(wealthCareer.career_status)}`}>
                      {wealthCareer.career_status} ({wealthCareer.career_score})
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs">
                <h3 className="text-[11px] font-black uppercase tracking-widest text-indigo-700 mb-3">🧠 Psyche & Social Engine</h3>
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">Mental Pattern</span>
                    <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${getStatusColor(mental.status)}`}>
                      {mental.status} ({mental.score})
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">Relationship Quality</span>
                    <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${getStatusColor(relation.status)}`}>
                      {relation.status} ({relation.score})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'diagnostics' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PLANETS.map(p => {
              const interpretation = assessment.interpretations?.[p] || {};
              const status = interpretation.strength || "Average";
              return (
                <div key={p} className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow flex flex-col gap-1.5">
                  <div className="flex justify-between items-center gap-2">
                    <div className="font-black text-sm text-slate-900">{PLANET_INFO[p].icon} {PLANET_INFO[p].header}</div>
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded border ${getStatusColor(status)}`}>
                      {status}
                    </span>
                  </div>
                  <div className="text-[10px] text-indigo-700 font-bold uppercase tracking-wider">
                    House {interpretation.house} • Score: {interpretation.vimsopaka_score}/20
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 italic">
                    "{interpretation.effect}"
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'remedies' && (
          remedies.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {remedies.map((rem, i) => (
                <div key={i} className="p-4 rounded-xl border border-rose-200 bg-rose-50/50 flex flex-col gap-1.5">
                  <div className="font-black text-rose-800 text-xs uppercase">{rem.planet} Remedy</div>
                  <div className="text-xs font-medium text-slate-800 italic">"{rem.remedy}"</div>
                  <div className="mt-auto pt-1 text-[10px] font-bold text-rose-700 uppercase">Benefit: {rem.benefit}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold">
              ✅ No weak-planet Vimsopaka remedies required. All planetary strengths are balanced.
            </div>
          )
        )}

        {activeTab === 'summary' && (
          <section className="bg-slate-900 rounded-2xl p-5 text-white relative overflow-hidden space-y-5">
            <div>
              <h3 className="text-[11px] font-black uppercase tracking-[0.25em] text-indigo-300 mb-3">Final Summary Engine</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  { label: 'Strongest Pillars', val: summary.strongest_planets?.join(", ") },
                  { label: 'Wealth Stability', val: summary.wealth_potential },
                  { label: 'Career Path', val: summary.career_potential },
                  { label: 'Relationships', val: summary.relationship_pattern },
                  { label: 'Mental Health', val: summary.mental_stability },
                ].map((item) => (
                  <div key={item.label} className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/60">
                    <div className="text-[9px] font-black uppercase text-indigo-300 mb-1">{item.label}</div>
                    <div className="text-sm font-bold text-white">{item.val || '—'}</div>
                  </div>
                ))}
              </div>
            </div>

            {((summary.top_gemstones && summary.top_gemstones.length > 0) || summary.top_gemstone) && (
              <div className="border-t border-slate-800 pt-4">
                <div className="text-[11px] font-black uppercase tracking-widest text-amber-400 mb-3">
                  💎 Professional Ratna Suggestions (Auspicious Gemstones)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(summary.top_gemstones || [summary.top_gemstone]).map((gem, gemIdx) => {
                    if (!gem) return null;
                    return (
                      <div key={gemIdx} className="flex gap-3 items-center bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/50">
                        <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-amber-600 rounded-lg flex items-center justify-center shadow-md shrink-0 text-base">
                          💎
                        </div>
                        <div>
                          <div className="text-sm font-black text-white">
                            {gem.stone} <span className="text-xs font-normal text-amber-300">({gem.planet})</span>
                          </div>
                          <div className="text-[11px] text-slate-300 leading-snug mt-0.5">
                            {gem.reason} <span className="text-indigo-300 font-bold">({gem.score}/20)</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};

export default VimsopakaAssessment;
