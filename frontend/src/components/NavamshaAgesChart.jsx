import React from 'react';

const NavamshaAgesChart = ({ gridData }) => {
  if (!gridData) return null;

  // The 12 signs of the South Indian chart layout mapped to their absolute sign index (0-11)
  // Grid is 4x4. We use an array of 16 items. Middle 4 are empty.
  // Layout:
  // 11 (Pis) | 0 (Ari) | 1 (Tau) | 2 (Gem)
  // 10 (Aqu) | empty   | empty   | 3 (Can)
  // 9  (Cap) | empty   | empty   | 4 (Leo)
  // 8  (Sag) | 7 (Sco) | 6 (Lib) | 5 (Vir)

  const layout = [
    11, 0, 1, 2,
    10, null, null, 3,
    9, null, null, 4,
    8, 7, 6, 5
  ];

  const getPlanetColor = (planet) => {
    const colors = {
      "Su": "#cc0000",
      "Mo": "#333333",
      "Ma": "#ff0000",
      "Me": "#009900",
      "Ju": "#ff8c00",
      "Ve": "#cc00cc",
      "Sa": "#0000ff",
      "Ra": "#666666",
      "Ke": "#666666",
      "As": "#b8860b"
    };
    return colors[planet] || "#333";
  };

  const renderCell = (signIdx, i) => {
    if (signIdx === null) {
      return (
        <div key={i} className="bg-[#fdfaf6] border border-[#a2b5cd] relative">
          {i === 5 && (
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <span className="text-[#a2b5cd]/30 text-4xl font-serif text-center" style={{ transform: 'scale(1.5)' }}>
                {/* Decorative empty center */}
              </span>
            </div>
          )}
        </div>
      );
    }

    const signData = gridData[signIdx];
    if (!signData) return <div key={i} className="border border-[#0000aa] bg-white"></div>;

    return (
      <div key={i} className="border border-[#0000aa] bg-white flex flex-col justify-between p-0.5 text-[14px] leading-tight overflow-hidden min-h-0">
        {signData.navamshas.map((nav, nIdx) => (
          <div key={nIdx} className="flex justify-between items-center px-1 py-0 hover:bg-yellow-50 border-b border-transparent hover:border-gray-200 leading-none">
            {/* Left side: Nak, R#, Age */}
            <div className="flex gap-1 items-center">
              <span className="w-5 inline-block font-serif">{nav.nak_abbrev}</span>
              <span className="text-gray-600 font-serif w-3.5">{nav.r_num},</span>
              <span className="font-serif w-4">{nav.age}</span>
            </div>

            {/* Right side: Planets */}
            <div className="flex gap-1 items-center font-bold">
              {nav.planets.map((p, pIdx) => (
                <span key={pIdx} style={{ color: getPlanetColor(p.planet) }}>
                  {p.planet}{p.rc}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="w-full h-[calc(100vh-16px)] max-h-full max-w-[1200px] mx-auto bg-[#f0e6d2] p-1.5 rounded shadow-lg border-2 border-[#8b4513] flex flex-col overflow-hidden">
      <div className="bg-[#fffdf8] p-1 border border-[#cd853f] flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Compact Header Title */}
        <div className="shrink-0 flex justify-between items-center bg-white border-2 border-[#0000aa] rounded-full px-4 py-0.5 mb-1">
          <h2 className="text-[#0000aa] text-base md:text-lg font-serif font-bold leading-tight">Birth Chart — Navamsha Ages</h2>
        </div>

        {/* Full-Height Non-Scrolling 4x4 Grid */}
        <div className="flex-1 min-h-0 grid grid-cols-4 grid-rows-4 w-full border-2 border-[#0000aa] overflow-hidden">
          {layout.map((signIdx, i) => renderCell(signIdx, i))}
        </div>
      </div>
    </div>
  );
};

export default NavamshaAgesChart;
