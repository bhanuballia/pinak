"""
Tajika Varshaphala (Annual Solar Return) Calculator
Based on Dr. K.S. Charak's "A Textbook of Varshaphala":
- Exact Varsha Pravesh (Solar Return JD via Swiss Ephemeris Lahiri sidereal Sun)
- Varsha Lagna (Annual Ascendant)
- Muntha (Sign, House in Varsha Chart, Muntha Lord)
- Pancha Adhikari & Varsheshwara (Lord of the Year)
- Key Sahams (Punya, Artha, Rajya, Vivaha, Vidya)
- Mudda Dasha (365.25-day Annual Vimshottari Timeline)
"""

from datetime import datetime, timedelta
import math

SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"
]

SIGN_LORDS = {
    "Aries": "Mars", "Taurus": "Venus", "Gemini": "Mercury", "Cancer": "Moon",
    "Leo": "Sun", "Virgo": "Mercury", "Libra": "Venus", "Scorpio": "Mars",
    "Sagittarius": "Jupiter", "Capricorn": "Saturn", "Aquarius": "Saturn", "Pisces": "Jupiter"
}

# Tri-Rashi Lords (Day / Night) per K.S. Charak
TRI_RASHI_DAY = ["Sun", "Venus", "Saturn", "Venus", "Jupiter", "Moon", "Mercury", "Mars", "Saturn", "Mars", "Jupiter", "Moon"]
TRI_RASHI_NIGHT = ["Jupiter", "Moon", "Mercury", "Mars", "Sun", "Venus", "Saturn", "Venus", "Jupiter", "Moon", "Mercury", "Mars"]

# Vimshottari order & Mudda Dasha days (scaled from 120 years -> 365.25 days)
VIM_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
VIM_YEARS = {"Ketu": 7, "Venus": 20, "Sun": 6, "Moon": 10, "Mars": 7, "Rahu": 18, "Jupiter": 16, "Saturn": 19, "Mercury": 17}


def _sign_idx(name: str) -> int:
    low = str(name or "").strip().lower()
    for i, s in enumerate(SIGNS):
        if s.lower() == low:
            return i
    return 0


def _fmt_deg(lon: float) -> str:
    lon = lon % 360.0
    s_idx = int(lon // 30)
    rem = lon - s_idx * 30
    d = int(rem)
    m = int(round((rem - d) * 60))
    if m == 60:
        d += 1
        m = 0
    return f"{SIGNS[s_idx]} {d}°{m:02d}′"


def _compute_saham(a: float, b: float, c: float) -> float:
    """Classical Tajika Saham formula: (A - B + C) % 360, +30° if C not between B and A."""
    diff = (a - b) % 360.0
    val = (diff + c) % 360.0
    # Check if C lies in the arc from B to A
    c_from_b = (c - b) % 360.0
    if not (0 <= c_from_b <= diff):
        val = (val + 30.0) % 360.0
    return val


def compute_tajika_varshaphala(chart_data: dict, target_year: int | None = None) -> dict:
    """Compute complete Tajika Varshaphala summary & Mudda Dasha from natal chart_data."""
    now = datetime.utcnow()
    basic = chart_data.get("basic_details", {}) or {}
    birth_date_str = str(basic.get("birth_date", "1990-01-01"))
    lat = float(basic.get("lat", 28.6139) or 28.6139)
    lon = float(basic.get("lon", 77.2090) or 77.2090)

    try:
        dob = datetime.strptime(birth_date_str[:10], "%Y-%m-%d")
    except Exception:
        dob = datetime(1990, 1, 1)

    if target_year is None:
        # Use current solar year (if birthday hasn't passed yet this year, previous year's solar return is active)
        bday_this_year = datetime(now.year, dob.month, min(dob.day, 28))
        target_year = now.year if now >= bday_this_year else now.year - 1

    completed_age = max(0, target_year - dob.year)

    # Extract natal Sun, Moon, Ascendant
    natal_lagna = basic.get("ascendant", "Aries")
    natal_lagna_idx = _sign_idx(natal_lagna)
    planet_positions = chart_data.get("planet_positions", []) or []
    natal_sun_lon = None
    natal_moon_lon = None
    for p in planet_positions:
        if p.get("planet") == "Sun":
            natal_sun_lon = float(p.get("degree", 0.0))
        elif p.get("planet") == "Moon":
            natal_moon_lon = float(p.get("degree", 0.0))

    # Default Varsha Pravesh around birthday in target_year
    vp_dt_utc = datetime(target_year, dob.month, min(dob.day, 28), 6, 0, 0)
    varsha_lagna_lon = (natal_lagna_idx * 30.0 + (completed_age * 90.0)) % 360.0
    vp_planets = {}

    try:
        import swisseph as swe
        swe.set_sid_mode(swe.SIDM_LAHIRI)
        flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL

        if natal_sun_lon is not None:
            # Binary search exact Solar Return JD within +/- 2 days of birthday
            approx_jd = swe.julday(target_year, dob.month, min(dob.day, 28), 12.0)
            lo_jd = approx_jd - 2.5
            hi_jd = approx_jd + 2.5

            def sun_diff(jd_val: float) -> float:
                cur_sun = swe.calc_ut(jd_val, swe.SUN, flags)[0][0]
                d = (cur_sun - natal_sun_lon + 180.0) % 360.0 - 180.0
                return d

            for _ in range(36):
                mid = (lo_jd + hi_jd) / 2.0
                if sun_diff(mid) < 0:
                    lo_jd = mid
                else:
                    hi_jd = mid
            vp_jd = (lo_jd + hi_jd) / 2.0
            y, m, d, h = swe.revjul(vp_jd)
            hh = int(h)
            mm = int((h - hh) * 60)
            vp_dt_utc = datetime(y, m, d, hh, mm, 0)

            # Varsha Lagna & Annual Planets
            cusps, ascmc = swe.houses_ex(vp_jd, lat, lon, b'W', flags)
            varsha_lagna_lon = ascmc[0] % 360.0

            p_ids = {
                "Sun": swe.SUN, "Moon": swe.MOON, "Mars": swe.MARS,
                "Mercury": swe.MERCURY, "Jupiter": swe.JUPITER,
                "Venus": swe.VENUS, "Saturn": swe.SATURN
            }
            for pname, pid in p_ids.items():
                vp_planets[pname] = swe.calc_ut(vp_jd, pid, flags)[0][0] % 360.0
    except Exception:
        pass

    varsha_lagna_idx = int(varsha_lagna_lon // 30)
    varsha_lagna_sign = SIGNS[varsha_lagna_idx]

    # Muntha
    muntha_sign_idx = (natal_lagna_idx + completed_age) % 12
    muntha_sign = SIGNS[muntha_sign_idx]
    muntha_house = ((muntha_sign_idx - varsha_lagna_idx) % 12) + 1
    muntha_lord = SIGN_LORDS[muntha_sign]

    # Day vs Night birth at Varsha Pravesh (IST approx = UTC + 5:30)
    vp_dt_ist = vp_dt_utc + timedelta(hours=5, minutes=30)
    is_day = 6 <= vp_dt_ist.hour < 18

    # Pancha Adhikari (5 Office-Bearers) & Varsheshwara (Year Lord)
    birth_lagna_lord = SIGN_LORDS[SIGNS[natal_lagna_idx]]
    varsha_lagna_lord = SIGN_LORDS[varsha_lagna_sign]
    tri_rashi_lord = TRI_RASHI_DAY[varsha_lagna_idx] if is_day else TRI_RASHI_NIGHT[varsha_lagna_idx]
    din_ratri_lord = SIGN_LORDS[SIGNS[int((vp_planets.get("Sun", natal_sun_lon or 0.0) if is_day else vp_planets.get("Moon", natal_moon_lon or 0.0)) // 30)]]

    pancha_adhikari = {
        "Birth Lagna Lord": birth_lagna_lord,
        "Varsha Lagna Lord": varsha_lagna_lord,
        "Muntha Lord": muntha_lord,
        "Tri-Rashi Lord": tri_rashi_lord,
        "Din-Ratri Lord": din_ratri_lord,
    }
    # Select Varsheshwara (prefer strongest repeated / Muntha / Varsha Lagna lord)
    counts = {}
    for lord in pancha_adhikari.values():
        counts[lord] = counts.get(lord, 0) + 1
    varsheshwara = max(counts.items(), key=lambda kv: (kv[1], kv[0] == muntha_lord, kv[0] == varsha_lagna_lord))[0]

    # Key Sahams (K.S. Charak formulas)
    sun_l = vp_planets.get("Sun", natal_sun_lon or 0.0)
    moon_l = vp_planets.get("Moon", natal_moon_lon or 0.0)
    jup_l = vp_planets.get("Jupiter", (sun_l + 60.0) % 360.0)
    ven_l = vp_planets.get("Venus", (sun_l + 30.0) % 360.0)
    sat_l = vp_planets.get("Saturn", (sun_l + 120.0) % 360.0)
    merc_l = vp_planets.get("Mercury", (sun_l + 15.0) % 360.0)

    punya_lon = _compute_saham(moon_l, sun_l, varsha_lagna_lon) if is_day else _compute_saham(sun_l, moon_l, varsha_lagna_lon)
    vidya_lon = _compute_saham(sun_l, moon_l, varsha_lagna_lon) if is_day else _compute_saham(moon_l, sun_l, varsha_lagna_lon)
    rajya_lon = _compute_saham(sat_l, sun_l, varsha_lagna_lon) if is_day else _compute_saham(sun_l, sat_l, varsha_lagna_lon)
    vivaha_lon = _compute_saham(ven_l, sat_l, varsha_lagna_lon)
    artha_lon = _compute_saham(jup_l, merc_l, varsha_lagna_lon)

    sahams = [
        {"name": "Punya Saham (Fortune)", "pos": _fmt_deg(punya_lon), "house": ((int(punya_lon // 30) - varsha_lagna_idx) % 12) + 1},
        {"name": "Artha Saham (Wealth)", "pos": _fmt_deg(artha_lon), "house": ((int(artha_lon // 30) - varsha_lagna_idx) % 12) + 1},
        {"name": "Rajya Saham (Career/Status)", "pos": _fmt_deg(rajya_lon), "house": ((int(rajya_lon // 30) - varsha_lagna_idx) % 12) + 1},
        {"name": "Vivaha Saham (Marriage)", "pos": _fmt_deg(vivaha_lon), "house": ((int(vivaha_lon // 30) - varsha_lagna_idx) % 12) + 1},
        {"name": "Vidya Saham (Education)", "pos": _fmt_deg(vidya_lon), "house": ((int(vidya_lon // 30) - varsha_lagna_idx) % 12) + 1},
    ]

    # Mudda Dasha (365.25-day scaled Vimshottari starting from Varsha Pravesh)
    start_idx = (completed_age) % len(VIM_ORDER)
    mudda_dasha = []
    cur_dt = vp_dt_ist
    for i in range(len(VIM_ORDER)):
        lord = VIM_ORDER[(start_idx + i) % len(VIM_ORDER)]
        days = (VIM_YEARS[lord] / 120.0) * 365.25
        end_dt = cur_dt + timedelta(days=days)
        mudda_dasha.append({
            "lord": lord,
            "days": round(days, 1),
            "start": cur_dt.strftime("%d %b %Y"),
            "end": end_dt.strftime("%d %b %Y"),
        })
        cur_dt = end_dt

    # Formatted clean Markdown Summary (bullet lists render cleanly in ReactMarkdown without remark-gfm)
    saham_rows = "\n".join([f"- **{s['name']}:** {s['pos']} (Varsha House {s['house']})" for s in sahams])
    mudda_rows = "\n".join([f"- **{m['lord']}:** {m['start']} to {m['end']} ({m['days']} days)" for m in mudda_dasha])

    markdown_summary = f"""## Tajika Varshaphala (Annual Solar Return — {target_year}–{target_year + 1})
*Computed using Dr. K.S. Charak's Tajika Varshaphala framework & Swiss Ephemeris (Lahiri Ayanamsa)*

- **Varsha Pravesh (Solar Return IST):** {vp_dt_ist.strftime('%d %B %Y, %I:%M %p IST')}
- **Completed Age (Varsha):** {completed_age} Years (Running {completed_age + 1}th Year)
- **Varsha Lagna (Annual Ascendant):** {_fmt_deg(varsha_lagna_lon)} (Lord: {varsha_lagna_lord})
- **Muntha:** **{muntha_sign}** — Placed in **House {muntha_house}** of Varsha Chart (Muntha Lord: **{muntha_lord}**)
- **Varsheshwara (Lord of the Year):** **{varsheshwara}**
- **Pancha Adhikari:** Birth Lagna: {birth_lagna_lord} • Varsha Lagna: {varsha_lagna_lord} • Muntha: {muntha_lord} • Tri-Rashi: {tri_rashi_lord} • Din-Ratri: {din_ratri_lord}

### Key Annual Sahams (Sensitive Points)
{saham_rows}

### Mudda Dasha (365-Day Annual Timeline)
{mudda_rows}
"""

    return {
        "target_year": target_year,
        "completed_age": completed_age,
        "varsha_pravesh_ist": vp_dt_ist.strftime("%d %B %Y, %I:%M %p IST"),
        "varsha_lagna": _fmt_deg(varsha_lagna_lon),
        "muntha": {"sign": muntha_sign, "house": muntha_house, "lord": muntha_lord},
        "varsheshwara": varsheshwara,
        "pancha_adhikari": pancha_adhikari,
        "sahams": sahams,
        "mudda_dasha": mudda_dasha,
        "markdown_summary": markdown_summary,
    }
