import React, { useState, useEffect, useMemo } from 'react';
import { fetchDailyPanchang } from '../services/api';
import { JANMA_NAKSHATRA_REPORTS } from '../data/janmaNakshatraReports';

const NAKSHATRAS = [
  { index: 0, name: 'Ashwini', hindi: 'अश्विनी', lord: 'Ketu', deity: 'Ashwini Kumaras' },
  { index: 1, name: 'Bharani', hindi: 'भरणी', lord: 'Venus', deity: 'Yama' },
  { index: 2, name: 'Krittika', hindi: 'कृत्तिका', lord: 'Sun', deity: 'Agni' },
  { index: 3, name: 'Rohini', hindi: 'रोहिणी', lord: 'Moon', deity: 'Brahma' },
  { index: 4, name: 'Mrigashira', hindi: 'मृगशिरा', lord: 'Mars', deity: 'Soma' },
  { index: 5, name: 'Ardra', hindi: 'आर्द्रा', lord: 'Rahu', deity: 'Rudra' },
  { index: 6, name: 'Punarvasu', hindi: 'पुनर्वसु', lord: 'Jupiter', deity: 'Aditi' },
  { index: 7, name: 'Pushya', hindi: 'पुष्य', lord: 'Saturn', deity: 'Brihaspati' },
  { index: 8, name: 'Ashlesha', hindi: 'आश्लेषा', lord: 'Mercury', deity: 'Nagas' },
  { index: 9, name: 'Magha', hindi: 'मघा', lord: 'Ketu', deity: 'Pitris' },
  { index: 10, name: 'Purva Phalguni', hindi: 'पूर्वा फाल्गुनी', lord: 'Venus', deity: 'Bhaga' },
  { index: 11, name: 'Uttara Phalguni', hindi: 'उत्तरा फाल्गुनी', lord: 'Sun', deity: 'Aryaman' },
  { index: 12, name: 'Hasta', hindi: 'हस्त', lord: 'Moon', deity: 'Savitar' },
  { index: 13, name: 'Chitra', hindi: 'चित्रा', lord: 'Mars', deity: 'Tvashtar' },
  { index: 14, name: 'Swati', hindi: 'स्वाती', lord: 'Rahu', deity: 'Vayu' },
  { index: 15, name: 'Vishakha', hindi: 'विशाखा', lord: 'Jupiter', deity: 'Indra-Agni' },
  { index: 16, name: 'Anuradha', hindi: 'अनुराधा', lord: 'Saturn', deity: 'Mitra' },
  { index: 17, name: 'Jyeshtha', hindi: 'ज्येष्ठा', lord: 'Mercury', deity: 'Indra' },
  { index: 18, name: 'Mula', hindi: 'मूल', lord: 'Ketu', deity: 'Nirriti' },
  { index: 19, name: 'Purva Ashadha', hindi: 'पूर्वाषाढ़ा', lord: 'Venus', deity: 'Apas' },
  { index: 20, name: 'Uttara Ashadha', hindi: 'उत्तराषाढ़ा', lord: 'Sun', deity: 'Vishwadevas' },
  { index: 21, name: 'Shravana', hindi: 'श्रवण', lord: 'Moon', deity: 'Vishnu' },
  { index: 22, name: 'Dhanishta', hindi: 'धनिष्ठा', lord: 'Mars', deity: 'Vasus' },
  { index: 23, name: 'Shatabhisha', hindi: 'शतभिषा', lord: 'Rahu', deity: 'Varuna' },
  { index: 24, name: 'Purva Bhadrapada', hindi: 'पूर्व भाद्रपद', lord: 'Jupiter', deity: 'Aja Ekapada' },
  { index: 25, name: 'Uttara Bhadrapada', hindi: 'उत्तर भाद्रपद', lord: 'Saturn', deity: 'Ahir Budhnya' },
  { index: 26, name: 'Revati', hindi: 'रेवती', lord: 'Mercury', deity: 'Pushan' },
];

const TARAS = [
  {
    id: 1,
    name: 'JANMA',
    subtitle: 'Birth / Self',
    hindi: 'जन्म तारा',
    badge: 'MIXED / SELF',
    badgeColor: '#2563eb',
    fill: '#1e5db8',
    fillLight: '#2b74de',
    icon: '👤',
    favorable: 'mixed',
    summary: 'Focuses on personal identity, vitality, and self-reflection. Transits here can feel intense or bring minor health/emotional sensitivity.',
    dos: ['Self-care, meditation, and spiritual reflection', 'Personal planning and reviewing goals', 'Routine familiar work'],
    donts: ['Starting high-risk ventures or major travel', 'Making impulsive emotional decisions', 'Ignoring physical fatigue'],
    remedy: 'Chant "Om Namah Shivaya" 11 times and offer water to the Sun.',
  },
  {
    id: 2,
    name: 'SAMPAT',
    subtitle: 'Wealth / Success',
    hindi: 'संपत तारा',
    badge: 'FAVORABLE',
    badgeColor: '#15803d',
    fill: '#1f9d55',
    fillLight: '#28bd68',
    icon: '🪙',
    favorable: 'good',
    summary: 'Brings prosperity, financial gains, material growth, and smooth progress in business or career initiatives.',
    dos: ['Financial investments, deals, and business launches', 'Job interviews, salary negotiations, and client pitches', 'Buying valuable assets or gold'],
    donts: ['Wasting productive momentum on procrastination', 'Overlooking good opportunities'],
    remedy: 'Express gratitude for abundance; donate a small portion to charity.',
  },
  {
    id: 3,
    name: 'VIPAT',
    subtitle: 'Danger / Obstacles',
    hindi: 'विपत तारा',
    badge: 'AVOID',
    badgeColor: '#b91c1c',
    fill: '#c82333',
    fillLight: '#e03142',
    icon: '🛡️',
    favorable: 'bad',
    summary: 'Indicates sudden hurdles, delays, misunderstandings, or avoidable mishaps. Best for caution, patience, and defensive planning.',
    dos: ['Routine administrative tasks and double-checking details', 'Spiritual practice, mantra, and quiet reflection', 'Defensive driving and extra care'],
    donts: ['Signing major contracts or launching new ventures', 'Arguments, confrontations, or risky travel', 'Speculative financial bets'],
    remedy: 'Recite Ganesha Stotra or "Om Gam Ganapataye Namah" before stepping out.',
  },
  {
    id: 4,
    name: 'KSHEMA',
    subtitle: 'Well-being / Healing',
    hindi: 'क्षेम तारा',
    badge: 'FAVORABLE',
    badgeColor: '#15803d',
    fill: '#1f9d55',
    fillLight: '#28bd68',
    icon: '🌿',
    favorable: 'good',
    summary: 'Promotes peace, comfort, healing, family harmony, and steady protection. Excellent for wellness and auspicious beginnings.',
    dos: ['Medical treatments, healing, and wellness routines', 'Family gatherings, home improvements, and ceremonies', 'Long-term stable commitments'],
    donts: ['Engaging in unnecessary conflict or stress'],
    remedy: 'Light a ghee lamp at home and share kindness with family.',
  },
  {
    id: 5,
    name: 'PRATYARI',
    subtitle: 'Obstacles / Challenges',
    hindi: 'प्रत्यरि तारा',
    badge: 'AVOID',
    badgeColor: '#b91c1c',
    fill: '#c82333',
    fillLight: '#e03142',
    icon: '🚧',
    favorable: 'bad',
    summary: 'Signals opposition, resistance from others, or friction in ongoing plans. Patience and diplomacy prevent escalation.',
    dos: ['Quiet research, inner work, and resolving pending tasks', 'Practicing diplomacy and listening carefully', 'Reviewing agreements before signing'],
    donts: ['Starting new partnerships or legal disputes', 'Confronting superiors or colleagues', 'Important auspicious ceremonies'],
    remedy: 'Offer prayers to Lord Hanuman or recite Hanuman Chalisa.',
  },
  {
    id: 6,
    name: 'SADHAKA',
    subtitle: 'Achievement / Success',
    hindi: 'साधक तारा',
    badge: 'FAVORABLE',
    badgeColor: '#15803d',
    fill: '#1f9d55',
    fillLight: '#28bd68',
    icon: '🏆',
    favorable: 'good',
    summary: 'One of the strongest Taras for accomplishment, skill mastery, and realizing goals through focused effort.',
    dos: ['Launching key projects, exams, and competitions', 'Creative work, learning, and spiritual sadhana', 'Completing ambitious milestones'],
    donts: ['Doubting your abilities or scattering focus'],
    remedy: 'Focus deeply on your highest priority task today.',
  },
  {
    id: 7,
    name: 'NAIDHANA',
    subtitle: 'Destruction / Worst',
    hindi: 'नैधन (वध) तारा',
    badge: 'HIGHLY UNFAVORABLE',
    badgeColor: '#7f1d1d',
    fill: '#7f111a',
    fillLight: '#9e1924',
    icon: '⚠️',
    favorable: 'very_bad',
    summary: 'The most sensitive Tara, signifying endings, severe blocks, or exhaustion. Ideal for letting go of old habits rather than starting anew.',
    dos: ['Rest, solitude, meditation, and decluttering', 'Letting go of outdated habits or closing old chapters', 'Chanting Maha Mrityunjaya Mantra'],
    donts: ['Major investments, travel, or medical electives', 'Starting any new venture or marriage/muhurta', 'Taking physical or financial risks'],
    remedy: 'Chant Maha Mrityunjaya Mantra 11 times and donate food or black sesame.',
  },
  {
    id: 8,
    name: 'MITRA',
    subtitle: 'Friend / Support',
    hindi: 'मित्र तारा',
    badge: 'FAVORABLE',
    badgeColor: '#0284c7',
    fill: '#3898d4',
    fillLight: '#52afe8',
    icon: '🤝',
    favorable: 'good',
    summary: 'Brings helpful alliances, friendly support, networking success, and warm social or professional cooperation.',
    dos: ['Networking, meetings, and collaborative projects', 'Reconnecting with friends, mentors, and partners', 'Negotiations and relationship milestones'],
    donts: ['Isolating yourself when help is readily available'],
    remedy: 'Reach out to a mentor, friend, or well-wisher with gratitude.',
  },
  {
    id: 9,
    name: 'ATI-MITRA',
    subtitle: 'Best Friend / Great Support',
    hindi: 'अति-मित्र (परम मित्र) तारा',
    badge: 'VERY FAVORABLE',
    badgeColor: '#b45309',
    fill: '#d4a234',
    fillLight: '#eab949',
    icon: '🌟',
    favorable: 'best',
    summary: 'The most auspicious Tara of the entire Navtara Chakra! Brings divine grace, effortless progress, and strong support from all sides.',
    dos: ['Most important life decisions, launches, and Muhurtas', 'Signing contracts, travel, investments, and celebrations', 'Seeking blessings and initiating spiritual vows'],
    donts: ['Missing the opportunity to act on your biggest goals'],
    remedy: 'Begin your most cherished work today with a grateful heart.',
  },
];

function normalizeNakshatraIndex(rawName) {
  if (!rawName || typeof rawName !== 'string') return null;
  const cleaned = rawName.toLowerCase().replace(/[^a-z]/g, '');
  const aliases = {
    aswini: 0, ashwini: 0,
    bharani: 1,
    krittika: 2, krithika: 2, kritika: 2,
    rohini: 3,
    mrigashira: 4, mrigashirsha: 4, mrigasira: 4, mrigasirsha: 4,
    ardra: 5, aridra: 5, thiruvathirai: 5,
    punarvasu: 6,
    pushya: 7, pushyami: 7, poosam: 7,
    ashlesha: 8, aslesha: 8, ayilyam: 8,
    magha: 9, makha: 9,
    purvaphalguni: 10, poorvaphalguni: 10, pubba: 10,
    uttaraphalguni: 11, uttara: 11,
    hasta: 12, hastha: 12,
    chitra: 13, chitha: 13, chithirai: 13,
    swati: 14, swathi: 14,
    vishakha: 15, visakha: 15,
    anuradha: 16, anusham: 16,
    jyeshtha: 17, jyeshta: 17, kettai: 17,
    mula: 18, moola: 18, moolam: 18,
    purvaashadha: 19, poorvaashadha: 19, purvashada: 19, poorvashada: 19,
    uttaraashadha: 20, uttarashada: 20,
    shravana: 21, sravana: 21, thiruvonam: 21,
    dhanishta: 22, dhanishtha: 22, avittam: 22,
    shatabhisha: 23, satabhisha: 23, shatabhisham: 23, sadayam: 23,
    purvabhadrapada: 24, poorvabhadrapada: 24, purvabhadra: 24,
    uttarabhadrapada: 25, uttarabhadra: 25,
    revati: 26, revathi: 26,
  };
  if (cleaned in aliases) return aliases[cleaned];
  const found = NAKSHATRAS.findIndex((n) =>
    cleaned.includes(n.name.toLowerCase().replace(/[^a-z]/g, ''))
  );
  return found >= 0 ? found : null;
}

function extractJanmaFromWorksheet() {
  try {
    const raw = localStorage.getItem('worksheetData');
    const formRaw = localStorage.getItem('kundaliFormData');
    const data = raw ? JSON.parse(raw) : null;
    const formData = formRaw ? JSON.parse(formRaw) : null;

    if (!data && !formData) return null;

    let moonNak = null;
    let moonPada = null;
    // 1. Primary: planet_positions array (used by GenerateReport / InteractiveWorksheet)
    if (Array.isArray(data?.planet_positions)) {
      const m = data.planet_positions.find(
        (p) => (p.planet || p.name || '').toLowerCase() === 'moon'
      );
      moonNak = m?.nakshatra || m?.nakshatra_name;
      if (m?.pada) moonPada = Number(m.pada);
    }
    // 2. Panchang nakshatra from worksheetData
    if (!moonNak) {
      moonNak =
        data?.panchang?.nakshatra?.nakshatra_name ||
        data?.panchang?.nakshatra?.name ||
        (typeof data?.panchang?.nakshatra === 'string' ? data.panchang.nakshatra : null);
    }
    // 3. Fallback: planets object or array
    if (!moonNak && data?.planets) {
      if (!Array.isArray(data.planets)) {
        moonNak = data.planets.Moon?.nakshatra || data.planets.moon?.nakshatra;
      } else {
        const m = data.planets.find((p) => (p.name || p.planet || '').toLowerCase() === 'moon');
        moonNak = m?.nakshatra;
      }
    }
    if (!moonNak) {
      moonNak =
        data?.birth_details?.nakshatra ||
        data?.basic_details?.nakshatra ||
        data?.avakahada?.nakshatra;
    }

    const idx = normalizeNakshatraIndex(
      typeof moonNak === 'object' ? moonNak?.nakshatra_name || moonNak?.name : moonNak
    );
    const meta = data?.meta || {};
    const basic = data?.basic_details || data?.birth_details || {};
    const name = meta.name || basic.name || data?.name || formData?.name || '';
    const location = meta.location || basic.place || formData?.place || formData?.location || '';
    const lat = Number(meta.lat ?? basic.lat ?? basic.latitude ?? data?.lat ?? formData?.lat ?? 28.6139);
    const lon = Number(meta.lon ?? basic.lon ?? basic.longitude ?? data?.lon ?? formData?.lon ?? 77.209);
    const tz = Number(meta.tz ?? basic.tz ?? basic.timezone ?? data?.tz ?? formData?.tz ?? 5.5);

    if (!moonPada) {
      moonPada = Number(data?.panchang?.nakshatra?.pada ?? 1);
    }
    const validPada = moonPada >= 1 && moonPada <= 4 ? moonPada : 1;

    return { index: idx, pada: validPada, nativeName: name, location, lat, lon, tz };
  } catch {
    return null;
  }
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(cx, cy, innerR, outerR, startAngle, endAngle) {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}

const NavtaraWheelViewer = () => {
  const wsInfo = useMemo(() => extractJanmaFromWorksheet(), []);

  const [janmaIndex, setJanmaIndex] = useState(wsInfo?.index ?? 0);
  const [janmaPada, setJanmaPada] = useState(wsInfo?.pada ?? 1);
  const [showNakshatraReport, setShowNakshatraReport] = useState(false);
  const [transitIndex, setTransitIndex] = useState(1);
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    return now.toISOString().split('T')[0];
  });
  const [loadingTransit, setLoadingTransit] = useState(false);
  const [transitSource, setTransitSource] = useState('live');
  const [transitMeta, setTransitMeta] = useState(null); // { pada, sign, timestamp }
  const [selectedTaraIdx, setSelectedTaraIdx] = useState(null); // 0..8

  // Fetch live Daily Moon Transit Nakshatra (/api/nakshatra_advanced/live) + exact start/end date & time (/api/panchang/daily)
  useEffect(() => {
    let cancelled = false;
    const loadLiveMoonTransit = async () => {
      setLoadingTransit(true);
      try {
        const todayStr = new Date().toISOString().split('T')[0];
        const lat = wsInfo?.lat ?? 28.6139;
        const lon = wsInfo?.lon ?? 77.209;
        const tz = wsInfo?.tz ?? 5.5;

        let liveUrl = `/api/nakshatra_advanced/live?tz=${encodeURIComponent(tz)}`;
        if (selectedDate && selectedDate !== todayStr) {
          const targetDt = new Date(`${selectedDate}T12:00:00`);
          liveUrl += `&target_datetime=${encodeURIComponent(targetDt.toISOString())}`;
        }

        const [liveRes, panchangRes] = await Promise.allSettled([
          fetch(liveUrl).then((r) => (r.ok ? r.json() : null)),
          fetchDailyPanchang(lat, lon, tz, selectedDate),
        ]);

        const liveData = liveRes.status === 'fulfilled' ? liveRes.value : null;
        const panchangData = panchangRes.status === 'fulfilled' ? panchangRes.value : null;

        const moonItem = (liveData?.data || []).find(
          (item) => (item.planet || '').toLowerCase().includes('moon')
        );
        const nakObj = panchangData?.nakshatra || panchangData?.panchang?.nakshatra;

        let idx = normalizeNakshatraIndex(moonItem?.nakshatra);
        const panchangNakIdx = normalizeNakshatraIndex(
          nakObj?.nakshatra_name ||
          nakObj?.name ||
          (typeof nakObj === 'string' ? nakObj : null) ||
          panchangData?.moon_nakshatra
        );
        if (idx === null) {
          idx = panchangNakIdx;
        }
        if (idx === null && typeof nakObj?.nakshatra_index === 'number') {
          idx = nakObj.nakshatra_index >= 0 && nakObj.nakshatra_index < 27 ? nakObj.nakshatra_index : null;
        }

        const liveEnter = moonItem?.enter_time || liveData?.moon_nakshatra_timing?.enter_time || null;
        const liveExit = moonItem?.exit_time || liveData?.moon_nakshatra_timing?.exit_time || null;
        const sameAsPanchang = idx !== null && panchangNakIdx === idx;

        if (!cancelled) {
          if (idx !== null) {
            setTransitIndex(idx);
            setTransitSource('live');
          } else {
            setTransitSource('manual');
          }
          setTransitMeta({
            pada: moonItem?.pada ?? nakObj?.pada,
            sign: moonItem?.sign,
            timestamp: liveData?.timestamp,
            start: liveEnter || (sameAsPanchang ? nakObj?.start_time : null),
            end: liveExit || (sameAsPanchang ? nakObj?.end_time : null),
          });
        }
      } catch {
        if (!cancelled) setTransitSource('manual');
      } finally {
        if (!cancelled) setLoadingTransit(false);
      }
    };
    loadLiveMoonTransit();
    return () => {
      cancelled = true;
    };
  }, [selectedDate, wsInfo]);

  // Calculate Navtara count (0..26), Tara index (0..8), and Cycle (1..3)
  const diff = (transitIndex - janmaIndex + 27) % 27;
  const activeTaraIdx = diff % 9;
  const activeCycle = Math.floor(diff / 9) + 1;
  const displayTaraIdx = selectedTaraIdx !== null ? selectedTaraIdx : activeTaraIdx;

  const activeTara = TARAS[activeTaraIdx];
  const displayTara = TARAS[displayTaraIdx];

  // 3 Nakshatras belonging to each Tara (0..8)
  const taraNakshatrasMap = useMemo(() => {
    return TARAS.map((_, tIdx) => [
      NAKSHATRAS[(janmaIndex + tIdx) % 27],
      NAKSHATRAS[(janmaIndex + tIdx + 9) % 27],
      NAKSHATRAS[(janmaIndex + tIdx + 18) % 27],
    ]);
  }, [janmaIndex]);

  // Wheel geometry
  const cx = 260;
  const cy = 260;
  const innerR = 64;
  const outerR = 195;
  const badgeR = 216;
  const ringR = 236;
  const sliceAngle = 360 / 9; // 40 deg

  // Moon marker angle on outer ring pointing to activeTaraIdx
  const moonAngle = activeTaraIdx * sliceAngle + sliceAngle / 2;
  const moonPos = polarToCartesian(cx, cy, ringR, moonAngle);

  return (
    <div className="min-h-screen bg-white text-slate-900 relative overflow-x-hidden">
      <div className="relative z-10 max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 border-b border-slate-600 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold tracking-widest uppercase mb-2">
              ✨ Vedic Jyotish • Daily Tara Bala
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
              NAVTARA CHAKRA WHEEL
            </h1>
            <p className="text-slate-900 text-[16px] mt-1">
              Predict Your Day • Unlock the Navtara Technique • Know Your Tara, Avoid Obstacles Daily
              {wsInfo?.nativeName ? (
                <span className="ml-2 text-indigo-900 font-bold">
                  ({wsInfo.nativeName})
                </span>
              ) : null}
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-center">
            <button
              type="button"
              onClick={() => setShowNakshatraReport(true)}
              className="px-4 py-2 rounded-lg bg-[#112d6b] hover:bg-[#1a3f8f] text-white text-xs font-bold uppercase tracking-wider shadow-sm transition cursor-pointer"
            >
              📜 Nakshatra Report
            </button>
            <button
              onClick={() => window.close()}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 text-xs font-bold uppercase tracking-wider transition cursor-pointer"
            >
              ✕ Close Window
            </button>
          </div>
        </div>

        {/* Interactive Controls Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 bg-slate-50 border border-slate-600 rounded-2xl p-4 shadow-sm">
          {/* Janma Nakshatra Selector */}
          <div>
            <label className="block text-[14px] font-bold uppercase tracking-wider text-black mb-1.5">
              1. Your Janma Nakshatra (Birth Star){' '}
              {wsInfo?.index !== null && wsInfo?.index !== undefined ? (
                <span className="text-[13px] text-emerald-700 font-bold normal-case">
                  (From Kundali)
                </span>
              ) : null}
            </label>
            <select
              value={janmaIndex}
              onChange={(e) => {
                setJanmaIndex(Number(e.target.value));
                setSelectedTaraIdx(null);
              }}
              className="w-full bg-white border border-slate-900 rounded-xl px-3 py-2.5 text-[14px] font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {NAKSHATRAS.map((n) => (
                <option key={n.index} value={n.index}>
                  {n.index + 1}. {n.name} ({n.hindi}) — {n.lord}
                </option>
              ))}
            </select>
          </div>

          {/* Transit Date Picker */}
          <div>
            <label className="block text-[14px] font-bold uppercase tracking-wider text-slate-800 mb-1.5">
              2. Transit Date {loadingTransit ? '(Fetching Live Moon...)' : ''}
            </label>
            <div className="flex gap-2">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="flex-1 bg-white border border-slate-900 rounded-xl px-3 py-2.5 text-[14px] font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
                className="px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-900 text-amber-950 text-xs font-bold uppercase cursor-pointer"
              >
                Today
              </button>
            </div>
          </div>

          {/* Daily Moon Transit Nakshatra */}
          <div>
            <label className="block text-[14px] font-bold uppercase tracking-wider text-slate-800 mb-1.5">
              3. Daily Moon Transit Nakshatra{' '}
              <span className="text-[13px] text-emerald-700 font-bold normal-case">
                ({transitSource === 'live' ? 'Live Moon Transit' : 'Manual'})
              </span>
            </label>
            <select
              value={transitIndex}
              onChange={(e) => {
                setTransitIndex(Number(e.target.value));
                setTransitSource('manual');
                setSelectedTaraIdx(null);
              }}
              className="w-full bg-white border border-slate-900 rounded-xl px-3 py-2.5 text-[14px] font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {NAKSHATRAS.map((n) => (
                <option key={n.index} value={n.index}>
                  {n.index + 1}. {n.name} ({n.hindi}) — {n.lord}
                </option>
              ))}
            </select>
            {transitMeta && (transitMeta.start || transitMeta.end) && (
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[14px] text-black bg-white border border-slate-900 rounded-lg px-2.5 py-1.5">
                {transitMeta.start && (
                  <span>
                    <strong className="text-emerald-800">Enter:</strong> {transitMeta.start}
                  </span>
                )}
                {transitMeta.end && (
                  <span>
                    <strong className="text-rose-800">Exit:</strong> {transitMeta.end}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Main Content: Wheel + Insight Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Interactive SVG Navtara Wheel */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-50 border border-slate-900 rounded-3xl p-4 sm:p-6 shadow-sm">
            <div className="w-full max-w-[540px] relative">
              <svg
                viewBox="0 0 520 520"
                className="w-full h-auto drop-shadow-md"
              >
                <defs>
                  <radialGradient id="centerGradLight" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#fef3c7" />
                  </radialGradient>
                </defs>

                {/* Outer Transit Ring */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={ringR}
                  fill="none"
                  stroke="#d97706"
                  strokeWidth="2.5"
                  strokeOpacity="0.85"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={ringR + 8}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="1"
                  strokeOpacity="0.45"
                  strokeDasharray="4 6"
                />

                {/* 9 Tara Segments */}
                {TARAS.map((tara, idx) => {
                  const startAngle = idx * sliceAngle;
                  const endAngle = (idx + 1) * sliceAngle;
                  const midAngle = startAngle + sliceAngle / 2;
                  const isTransitActive = idx === activeTaraIdx;
                  const isSelected = idx === displayTaraIdx;

                  const pathD = describeSlice(cx, cy, innerR, outerR, startAngle, endAngle);
                  const iconPos = polarToCartesian(cx, cy, 152, midAngle);
                  const titlePos = polarToCartesian(cx, cy, 118, midAngle);
                  const badgePos = polarToCartesian(cx, cy, badgeR, midAngle);

                  return (
                    <g
                      key={tara.id}
                      onClick={() => setSelectedTaraIdx(idx)}
                      className="cursor-pointer transition-all duration-200"
                    >
                      <path
                        d={pathD}
                        fill={isSelected || isTransitActive ? tara.fillLight : tara.fill}
                        stroke={isTransitActive ? '#0f172a' : '#ffffff'}
                        strokeWidth={isTransitActive ? 4 : isSelected ? 3 : 2}
                        fillOpacity={isSelected || isTransitActive ? 1 : 0.9}
                      />

                      {/* Icon */}
                      <text
                        x={iconPos.x}
                        y={iconPos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="20"
                      >
                        {tara.icon}
                      </text>

                      {/* Tara Name */}
                      <text
                        x={titlePos.x}
                        y={titlePos.y - 5}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="rgba(12, 2, 2, 1)"
                        fontSize="13"
                        fontWeight="900"
                        letterSpacing="0.5"
                      >
                        {tara.name}
                      </text>
                      <text
                        x={titlePos.x}
                        y={titlePos.y + 9}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#07010cff"
                        fontSize="13"
                        fontWeight="600"
                      >
                        {tara.subtitle.split('/')[0].trim()}
                      </text>

                      {/* Outer Favorable/Avoid Pill Badge */}
                      <g
                        transform={`translate(${badgePos.x}, ${badgePos.y}) rotate(${midAngle > 90 && midAngle < 270 ? midAngle + 180 : midAngle
                          })`}
                      >
                        <rect
                          x="-44"
                          y="-9"
                          width="88"
                          height="18"
                          rx="9"
                          fill={tara.badgeColor}
                          stroke="#ffffff"
                          strokeWidth="1.2"
                        />
                        <text
                          x="0"
                          y="0.5"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="rgba(8, 2, 2, 1)"
                          fontSize="14"
                          fontWeight="600"
                          letterSpacing="0.4"
                        >
                          {tara.badge}
                        </text>
                      </g>
                    </g>
                  );
                })}

                {/* Pointer Arrow from Center to JANMA (Slice 0) */}
                {(() => {
                  const janmaMid = sliceAngle / 2;
                  const tip = polarToCartesian(cx, cy, innerR + 14, janmaMid);
                  const baseL = polarToCartesian(cx, cy, innerR - 4, janmaMid - 7);
                  const baseR = polarToCartesian(cx, cy, innerR - 4, janmaMid + 7);
                  return (
                    <polygon
                      points={`${tip.x},${tip.y} ${baseL.x},${baseL.y} ${baseR.x},${baseR.y}`}
                      fill="#d97706"
                      stroke="#0f172a"
                      strokeWidth="1"
                    />
                  );
                })()}

                {/* Center Medallion: Your Janma Nakshatra */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={innerR}
                  fill="url(#centerGradLight)"
                  stroke="#d97706"
                  strokeWidth="3"
                />
                <text
                  x={cx}
                  y={cy - 18}
                  textAnchor="middle"
                  fill="#92400e"
                  fontSize="12"
                  fontWeight="800"
                  letterSpacing="0.8"
                >
                  YOUR JANMA
                </text>
                <text
                  x={cx}
                  y={cy - 6}
                  textAnchor="middle"
                  fill="#92400e"
                  fontSize="10"
                  fontWeight="800"
                  letterSpacing="0.8"
                >
                  NAKSHATRA
                </text>
                <text
                  x={cx}
                  y={cy + 12}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontSize="16"
                  fontWeight="900"
                >
                  {NAKSHATRAS[janmaIndex].name}
                </text>
                <text
                  x={cx}
                  y={cy + 27}
                  textAnchor="middle"
                  fill="rgba(3, 28, 65, 1)"
                  fontSize="13"
                  fontWeight="600"
                >
                  (Start Here)
                </text>

                {/* Live Daily Moon Transit Crescent Marker on Outer Ring */}
                <g transform={`translate(${moonPos.x}, ${moonPos.y})`}>
                  <circle r="16" fill="#ffffff" stroke="#d97706" strokeWidth="2.5" />
                  <text
                    x="0"
                    y="1"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="16"
                  >
                    🌙
                  </text>
                </g>
              </svg>
            </div>

            <div className="mt-2 text-center text-xs text-slate-700 font-semibold">
              🌙 Moon marker highlights today&apos;s active transit Tara • Click any slice to inspect its Nakshatras &amp; guidance
            </div>
          </div>

          {/* Right: Active Transit Banner + Selected Tara Details */}
          <div className="lg:col-span-5 space-y-5">
            {/* Active Daily Moon Transit Card */}
            <div
              className="rounded-2xl p-5 border shadow-sm bg-white"
              style={{
                borderColor: `${activeTara.fill}88`,
                borderLeftWidth: '6px',
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[14px] font-bold uppercase tracking-widest text-slate-700">
                  🌙 Active Daily Moon Transit ({selectedDate})
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[14px] font-black uppercase text-white"
                  style={{ backgroundColor: activeTara.badgeColor }}
                >
                  {activeTara.badge}
                </span>
              </div>

              <div className="flex items-center gap-3 mt-2">
                <span className="text-3xl">{activeTara.icon}</span>
                <div>
                  <h2 className="text-2xl font-black text-slate-900">
                    {activeTara.id}. {activeTara.name} TARA{' '}
                    <span className="text-[14px] font-semibold text-slate-600">
                      ({activeTara.hindi})
                    </span>
                  </h2>
                  <p className="text-[14px] text-slate-900 mt-0.5">
                    Janma: <strong className="text-slate-900">{NAKSHATRAS[janmaIndex].name}</strong> →
                    Transit: <strong className="text-indigo-900">{NAKSHATRAS[transitIndex].name}</strong> •{' '}
                    Cycle {activeCycle} (Count #{diff + 1} of 27)
                  </p>
                  {transitMeta && (transitMeta.sign || transitMeta.pada || transitMeta.start || transitMeta.end) && (
                    <div className="text-[14px] text-slate-800 mt-1.5 space-y-0.5">
                      {(transitMeta.sign || transitMeta.pada) && (
                        <p className="font-semibold">
                          {transitMeta.sign ? `🌙 Moon in ${transitMeta.sign}` : ''}
                          {transitMeta.pada ? ` • Pada ${transitMeta.pada}` : ''}
                        </p>
                      )}
                      {(transitMeta.start || transitMeta.end) && (
                        <p className="text-black">
                          ⏱ {transitMeta.start ? `Enter: ${transitMeta.start}` : ''}
                          {transitMeta.start && transitMeta.end ? '  •  ' : ''}
                          {transitMeta.end ? `Exit: ${transitMeta.end}` : ''}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Selected Tara Detailed Guidance Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{displayTara.icon}</span>
                  <div>
                    <h3 className="text-lg font-black text-slate-900">
                      {displayTara.name} — {displayTara.subtitle}
                    </h3>
                    <p className="text-[16px] text-slate-900 font-medium">{displayTara.hindi}</p>
                  </div>
                </div>
                {selectedTaraIdx !== null && selectedTaraIdx !== activeTaraIdx && (
                  <button
                    onClick={() => setSelectedTaraIdx(null)}
                    className="text-[14px] px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold cursor-pointer"
                  >
                    Back to Today
                  </button>
                )}
              </div>

              <p className="text-[16px] text-slate-900 leading-relaxed">{displayTara.summary}</p>

              {/* 3 Nakshatras in this Tara */}
              <div>
                <h4 className="text-[14px] font-bold uppercase tracking-wider text-slate-700 mb-2">
                  3 Nakshatras in Your {displayTara.name} Tara
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {taraNakshatrasMap[displayTaraIdx].map((nak, cycleIdx) => {
                    const isCurrentTransit = nak.index === transitIndex;
                    return (
                      <button
                        key={nak.index}
                        onClick={() => {
                          setTransitIndex(nak.index);
                          setTransitSource('manual');
                        }}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${isCurrentTransit
                          ? 'bg-amber-100 border-amber-500 shadow-sm'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                          }`}
                      >
                        <div className="text-[14px] font-bold text-amber-900 uppercase">
                          Cycle {cycleIdx + 1}
                        </div>
                        <div className="text-[14px] font-bold text-slate-900 mt-0.5">{nak.name}</div>
                        <div className="text-[14px] text-slate-900">Lord: {nak.lord}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Do's & Don'ts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  <h4 className="text-[14px] font-black uppercase text-emerald-900 mb-1.5">
                    ✓ Recommended (Do&apos;s)
                  </h4>
                  <ul className="space-y-1 text-[16px] text-slate-900 list-disc list-inside">
                    {displayTara.dos.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-rose-50 border border-rose-200 rounded-xl p-3">
                  <h4 className="text-[14px] font-black uppercase text-rose-900 mb-1.5">
                    ✕ Caution (Don&apos;ts)
                  </h4>
                  <ul className="space-y-1 text-[16px] text-slate-800 list-disc list-inside">
                    {displayTara.donts.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Remedy */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <div className="text-[14px] font-black uppercase text-amber-900 mb-0.5">
                  🕉️ Vedic Guidance / Remedy
                </div>
                <p className="text-[16px] text-slate-900">{displayTara.remedy}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Complete 9 × 3 Navtara Table */}
        <div className="mt-8 bg-white border border-slate-900 rounded-2xl p-5 shadow-sm overflow-x-auto">
          <h3 className="text-[14px] font-black uppercase tracking-wider text-slate-900 mb-3">
            Complete 27-Nakshatra Navtara Table (From Your Birth Nakshatra{' '}
            <span className="text-indigo-800  text-[18px] bg-indigo-100 px-2 py-0.5 rounded">
              {NAKSHATRAS[janmaIndex].name}
            </span>)
          </h3>
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-800 uppercase text-[14px]">
                <th className="py-2.5 px-3">Tara</th>
                <th className="py-2.5 px-3">Nature</th>
                <th className="py-2.5 px-3">1st Cycle (1–9)</th>
                <th className="py-2.5 px-3">2nd Cycle (10–18)</th>
                <th className="py-2.5 px-3">3rd Cycle (19–27)</th>
              </tr>
            </thead>
            <tbody>
              {TARAS.map((tara, tIdx) => {
                const naks = taraNakshatrasMap[tIdx];
                const isRowActive = tIdx === activeTaraIdx;
                return (
                  <tr
                    key={tara.id}
                    onClick={() => setSelectedTaraIdx(tIdx)}
                    className={`border-b border-slate-100 cursor-pointer transition ${isRowActive
                      ? 'bg-amber-50'
                      : 'hover:bg-slate-50'
                      }`}
                  >
                    <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                      {tara.icon} {tara.id}. {tara.name}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className="px-2 py-0.5 rounded-full text-[14px] font-bold text-white"
                        style={{ backgroundColor: tara.badgeColor }}
                      >
                        {tara.badge}
                      </span>
                    </td>
                    {naks.map((nak) => (
                      <td
                        key={nak.index}
                        className={`py-2.5 px-3 whitespace-nowrap ${nak.index === transitIndex
                          ? 'text-indigo-900 font-black'
                          : 'text-slate-800'
                          }`}
                      >
                        {nak.index === transitIndex ? '🌙 ' : ''}
                        {nak.name}{' '}
                        <span className="text-black text-[14px]">({nak.lord})</span>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Janma Nakshatra Finder Report Popup Modal */}
      {showNakshatraReport && (() => {
        const report = JANMA_NAKSHATRA_REPORTS[janmaIndex] || JANMA_NAKSHATRA_REPORTS[0];
        const rows = [
          { label: 'Your Birth Star', value: report.name },
          { label: 'Ruling Planet', value: report.rulingPlanet },
          { label: 'Presiding Deity', value: report.deity },
          { label: 'General Characteristics', value: report.characteristics },
          { label: 'Symbol', value: report.symbol },
          { label: 'Animal Symbol', value: report.animalSymbol },
          { label: 'Nature', value: report.nature },
          { label: 'Strengths', value: report.strengths },
          { label: 'Weakness', value: report.weakness },
          { label: 'Padam', value: report.padas[janmaPada] || report.padas[1] },
        ];
        return (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShowNakshatraReport(false)}
          >
            <div
              className="bg-white w-full max-w-4xl max-h-[90vh] rounded-xl shadow-2xl overflow-hidden flex flex-col border border-slate-300"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Navy Header Bar */}
              <div className="bg-[#112d6b] text-white px-5 py-3.5 flex items-center justify-between">
                <h2 className="text-lg sm:text-xl font-bold tracking-wide mx-auto pl-6">
                  Janma Nakshatra Finder Report
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNakshatraReport(false)}
                  className="px-3 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-bold uppercase cursor-pointer"
                >
                  ✕ Close
                </button>
              </div>

              {/* Pada Quick Switcher */}
              <div className="bg-slate-50 border-b border-slate-200 px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[14px]">
                <span className="text-slate-700 font-semibold">
                  Birth Star: <strong className="text-slate-900">{report.name}</strong>
                  {wsInfo?.nativeName ? ` • ${wsInfo.nativeName}` : ''}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-900 font-semibold">Padam:</span>
                  {[1, 2, 3, 4].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setJanmaPada(p)}
                      className={`px-2.5 py-1 rounded text-xs font-bold border cursor-pointer transition ${janmaPada === p
                        ? 'bg-[#112d6b] text-white border-[#112d6b]'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                        }`}
                    >
                      Pada {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2-Column Bordered Report Table */}
              <div className="overflow-y-auto p-4 sm:p-5">
                <table className="w-full border-collapse border border-slate-300 text-[16px]">
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.label} className="border-b border-slate-300">
                        <td className="w-1/4 min-w-[160px] bg-slate-100 text-slate-800 font-semibold text-center px-4 py-3 border-r border-slate-300 align-middle">
                          {row.label}
                        </td>
                        <td className="bg-white text-black px-5 py-3 leading-relaxed">
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default NavtaraWheelViewer;
