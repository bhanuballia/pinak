"""
50-Page Hybrid 5-Year Vimshottari Dasha PDF Report Generator
===========================================================
Combines:
1. Deterministic Swiss Ephemeris (Lahiri) natal chart + Vimshottari MD/AD/PD engine
2. Classical Parashari (BPHS) rule templates for each planet, house, and life domain
3. Optional Gemini AI narrative synthesis (with seamless deterministic fallback)
4. ReportLab 50-page structured PDF layout
"""

import io
import os
import math
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List, Tuple, Optional

import swisseph as swe
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm, inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY, TA_RIGHT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, HRFlowable
)

from dasha.vimshottari import VIM_ORDER, VIM_DUR, compute_vimshottari_full

# ---------------------------------------------------------------------------
# Constants & Classical Vedic Reference Data
# ---------------------------------------------------------------------------
SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"
]
SIGN_LORDS = {
    "Aries": "Mars", "Taurus": "Venus", "Gemini": "Mercury", "Cancer": "Moon",
    "Leo": "Sun", "Virgo": "Mercury", "Libra": "Venus", "Scorpio": "Mars",
    "Sagittarius": "Jupiter", "Capricorn": "Saturn", "Aquarius": "Saturn", "Pisces": "Jupiter"
}
NAKSHATRAS = [
    "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
    "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
    "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
    "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta",
    "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"
]

EXALTATION = {
    "Sun": "Aries", "Moon": "Taurus", "Mars": "Capricorn", "Mercury": "Virgo",
    "Jupiter": "Cancer", "Venus": "Pisces", "Saturn": "Libra", "Rahu": "Taurus", "Ketu": "Scorpio"
}
DEBILITATION = {
    "Sun": "Libra", "Moon": "Scorpio", "Mars": "Cancer", "Mercury": "Pisces",
    "Jupiter": "Capricorn", "Venus": "Virgo", "Saturn": "Aries", "Rahu": "Scorpio", "Ketu": "Taurus"
}
OWN_SIGNS = {
    "Sun": ["Leo"], "Moon": ["Cancer"], "Mars": ["Aries", "Scorpio"],
    "Mercury": ["Gemini", "Virgo"], "Jupiter": ["Sagittarius", "Pisces"],
    "Venus": ["Taurus", "Libra"], "Saturn": ["Capricorn", "Aquarius"],
    "Rahu": ["Aquarius"], "Ketu": ["Scorpio"]
}

PLANET_THEMES = {
    "Sun": {
        "archetype": "Authority, Soul Purpose, Leadership & Recognition",
        "career": "Elevates visibility, leadership roles, government or institutional recognition, and executive decision-making. Avoid ego clashes with superiors.",
        "finance": "Steady income through authority, status, and disciplined management. Favor blue-chip stability over speculative ventures.",
        "health": "Focus on heart health, eyes, vitality, and circadian rhythm. Morning sunlight and structured routines strengthen immunity.",
        "relationships": "Calls for warmth without dominance. Honor elders and father figures; cultivate generosity in partnerships.",
        "mantra": "Om Hraam Hreem Hraum Sah Suryaya Namah (108x on Sundays)",
        "charity": "Donate wheat, jaggery, copper, or red cloth on Sundays.",
        "gemstone": "Ruby (Manik) — only if Sun is a functional benefic for your Lagna.",
        "day": "Sunday",
    },
    "Moon": {
        "archetype": "Mind, Emotional Fulfillment, Public Connect & Comfort",
        "career": "Strong for public-facing roles, hospitality, counseling, creative arts, and collaborative ventures. Intuition guides key choices.",
        "finance": "Cash flow fluctuates with sentiment; prioritize liquid savings, real estate comfort, and family-backed investments.",
        "health": "Protect sleep quality, hydration, digestion, and emotional calm. Pranayama and moonlit walks restore balance.",
        "relationships": "Deepens nurturing bonds, maternal harmony, and domestic peace. Express feelings openly rather than retreating.",
        "mantra": "Om Shraam Shreem Shraum Sah Chandraya Namah (108x on Mondays)",
        "charity": "Donate white rice, milk, silver, or white clothes on Mondays.",
        "gemstone": "Natural Pearl (Moti) — if Moon is well-placed and unafflicted.",
        "day": "Monday",
    },
    "Mars": {
        "archetype": "Courage, Action, Initiative, Land & Technical Mastery",
        "career": "High-drive phase for engineering, entrepreneurship, real estate, defense, sports, and bold pivots. Channel intensity into execution.",
        "finance": "Potential for property acquisition and aggressive growth, but guard against impulsive spending or disputes.",
        "health": "Monitor blood pressure, inflammation, heat, and minor injuries. Regular physical exercise channels Martian energy constructively.",
        "relationships": "Passionate yet direct; practice patience and soften speech to avoid unnecessary domestic friction.",
        "mantra": "Om Kraam Kreem Kraum Sah Bhaumaya Namah (108x on Tuesdays)",
        "charity": "Donate red lentils (masoor dal), jaggery, or support athletic/blood-donation causes on Tuesdays.",
        "gemstone": "Red Coral (Moonga) — only after verifying Mars is a Yoga Karaka or benefic.",
        "day": "Tuesday",
    },
    "Mercury": {
        "archetype": "Intellect, Commerce, Communication, Skills & Networking",
        "career": "Excellent for analytics, IT, media, writing, trading, consulting, and skill upgrades. Contracts and negotiations thrive.",
        "finance": "Diversified income streams, business turnover, and smart budgeting. Review fine print before signing agreements.",
        "health": "Care for the nervous system, skin, respiratory tract, and mental overwork. Digital detoxes keep focus sharp.",
        "relationships": "Playful, communicative, and intellectually stimulating. Clear dialogue resolves misunderstandings quickly.",
        "mantra": "Om Braam Breem Braum Sah Budhaya Namah (108x on Wednesdays)",
        "charity": "Donate green moong dal, books, stationery, or feed cows green fodder on Wednesdays.",
        "gemstone": "Emerald (Panna) — if Mercury rules auspicious houses.",
        "day": "Wednesday",
    },
    "Jupiter": {
        "archetype": "Wisdom, Expansion, Fortune, Mentorship & Dharma",
        "career": "Expansive period for leadership, advisory, teaching, law, finance, and ethical growth. Mentors and auspicious opportunities appear.",
        "finance": "Wealth accumulation, long-term prosperity, and wise asset allocation. Avoid over-optimism or unchecked generosity.",
        "health": "Generally protective; watch liver, weight, and blood sugar through moderation and sattvic nutrition.",
        "relationships": "Brings grace, family milestones, marriage/children blessings, and spiritual alignment with loved ones.",
        "mantra": "Om Graam Greem Graum Sah Gurave Namah (108x on Thursdays)",
        "charity": "Donate turmeric, yellow lentils (chana dal), saffron, or support education on Thursdays.",
        "gemstone": "Yellow Sapphire (Pukhraj) — if Jupiter is functionally favorable.",
        "day": "Thursday",
    },
    "Venus": {
        "archetype": "Harmony, Luxury, Artistry, Partnerships & Material Grace",
        "career": "Shines in design, luxury, entertainment, diplomacy, finance, beauty, and client-centric businesses. Charisma opens doors.",
        "finance": "Enhanced comforts, vehicles, aesthetics, and partnership revenues. Balance indulgence with disciplined wealth-building.",
        "health": "Attend to reproductive, endocrine, kidney, and sugar balance. Creative joy and self-care boost vitality.",
        "relationships": "Peak period for romance, marriage harmony, social charm, and artistic companionship.",
        "mantra": "Om Draam Dreem Draum Sah Shukraya Namah (108x on Fridays)",
        "charity": "Donate white sweets, curd, fragrant items, or support women's welfare on Fridays.",
        "gemstone": "Diamond or White Sapphire — if Venus is a functional benefic.",
        "day": "Friday",
    },
    "Saturn": {
        "archetype": "Discipline, Karma, Endurance, Structure & Lasting Mastery",
        "career": "Rewards patience, systematic effort, operations, law, infrastructure, and long-term authority. Shortcuts fail; consistency builds empires.",
        "finance": "Slow, durable wealth through savings, real assets, and debt reduction. Avoid high-risk speculation.",
        "health": "Protect joints, bones, teeth, knees, and chronic fatigue. Consistent yoga, oil massage, and sleep discipline are vital.",
        "relationships": "Tests commitment and maturity; deepens loyal bonds while pruning superficial ties.",
        "mantra": "Om Praam Preem Praum Sah Shanaischaraya Namah (108x on Saturdays)",
        "charity": "Donate black sesame, mustard oil, iron, or feed the needy on Saturdays.",
        "gemstone": "Blue Sapphire (Neelam) — strictly after trial and Lagna verification.",
        "day": "Saturday",
    },
    "Rahu": {
        "archetype": "Ambition, Innovation, Foreign Ties & Unconventional Breakthroughs",
        "career": "Catalyzes rapid rises, tech/AI, foreign collaborations, research, and disruptive breakthroughs. Stay grounded and ethical.",
        "finance": "Sudden windfalls possible alongside volatility. Maintain strict risk controls and avoid illusions.",
        "health": "Guard against anxiety, irregular sleep, and hard-to-diagnose sensitivities. Grounding routines and meditation help.",
        "relationships": "Magnetic and unconventional; prioritize transparency to prevent misunderstandings or sudden shifts.",
        "mantra": "Om Bhraam Bhreem Bhraum Sah Rahave Namah (108x on Saturdays/evenings)",
        "charity": "Donate blankets, urad dal, or support underprivileged communities on Saturdays.",
        "gemstone": "Hessonite (Gomed) — only with expert chart verification.",
        "day": "Saturday",
    },
    "Ketu": {
        "archetype": "Detachment, Spiritual Insight, Research & Past-Life Mastery",
        "career": "Favors deep research, spirituality, healing, coding, auditing, and behind-the-scenes mastery. Releases outdated ambitions.",
        "finance": "Encourages minimalism, debt clearance, and prudent detachment from status-driven spending.",
        "health": "Pay attention to subtle nervous or digestive signals; holistic therapies and quietude restore energy.",
        "relationships": "Calls for unconditional understanding rather than attachment. Ideal for spiritual companionship and inner peace.",
        "mantra": "Om Sraam Sreem Sraum Sah Ketave Namah (108x on Tuesdays)",
        "charity": "Feed stray dogs, donate multi-colored blankets, or support spiritual institutions on Tuesdays.",
        "gemstone": "Cat's Eye (Lehsunia) — strictly with expert consultation.",
        "day": "Tuesday",
    },
}

HOUSE_SIGNIFICATIONS = {
    1: "Self, vitality, personality, and overall life direction",
    2: "Wealth, family values, speech, and accumulated resources",
    3: "Courage, communication, siblings, skills, and short travels",
    4: "Home, mother, emotional security, property, and vehicles",
    5: "Intelligence, creativity, children, romance, and speculative fortune",
    6: "Service, daily routine, health resilience, competition, and debts",
    7: "Marriage, business partnerships, contracts, and public dealings",
    8: "Transformation, longevity, research, joint finances, and occult insight",
    9: "Dharma, higher wisdom, mentors, father, and long-distance fortune",
    10: "Career, status, authority, karma, and public reputation",
    11: "Gains, income, social networks, elder siblings, and fulfillment of desires",
    12: "Spirituality, foreign lands, expenses, rest, and subconscious release",
}

# ---------------------------------------------------------------------------
# Deterministic Astronomical & Dasha Helpers
# ---------------------------------------------------------------------------
def _to_jd(dt_utc: datetime) -> float:
    return swe.julday(
        dt_utc.year, dt_utc.month, dt_utc.day,
        dt_utc.hour + dt_utc.minute / 60.0 + dt_utc.second / 3600.0
    )

def _jd_to_dt(jd: float) -> datetime:
    y, m, d, h = swe.revjul(jd)
    hours = int(h)
    rem = (h - hours) * 60.0
    mins = int(rem)
    secs = int((rem - mins) * 60.0)
    return datetime(y, m, d, hours, mins, secs)

def _fmt_date(dt: datetime) -> str:
    return dt.strftime("%d %b %Y")

def _compute_natal_chart(birth_dt_utc: datetime, lat: float, lon: float) -> Dict[str, Any]:
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    jd = _to_jd(birth_dt_utc)

    # Ascendant (Lagna)
    cusps, ascmc = swe.houses_ex(jd, lat, lon, b'P', swe.FLG_SIDEREAL)
    asc_lon = ascmc[0] % 360.0
    asc_sign_idx = int(asc_lon // 30)
    asc_sign = SIGNS[asc_sign_idx]
    asc_nak = NAKSHATRAS[int(asc_lon // (360.0 / 27.0)) % 27]

    planet_ids = {
        "Sun": swe.SUN, "Moon": swe.MOON, "Mars": swe.MARS,
        "Mercury": swe.MERCURY, "Jupiter": swe.JUPITER,
        "Venus": swe.VENUS, "Saturn": swe.SATURN, "Rahu": swe.MEAN_NODE
    }

    planets = {}
    for pname, pid in planet_ids.items():
        res, _ = swe.calc_ut(jd, pid, swe.FLG_SIDEREAL | swe.FLG_SPEED)
        plon = res[0] % 360.0
        speed = res[3]
        sign_idx = int(plon // 30)
        sign_name = SIGNS[sign_idx]
        house = ((sign_idx - asc_sign_idx) % 12) + 1
        nak = NAKSHATRAS[int(plon // (360.0 / 27.0)) % 27]
        deg_in_sign = plon % 30.0

        dignity = "Neutral"
        if EXALTATION.get(pname) == sign_name:
            dignity = "Exalted"
        elif DEBILITATION.get(pname) == sign_name:
            dignity = "Debilitated"
        elif sign_name in OWN_SIGNS.get(pname, []):
            dignity = "Own Sign"

        planets[pname] = {
            "lon": plon,
            "sign": sign_name,
            "sign_idx": sign_idx,
            "deg": deg_in_sign,
            "house": house,
            "nakshatra": nak,
            "retro": speed < 0 and pname not in ("Sun", "Moon", "Rahu"),
            "dignity": dignity,
        }

    # Ketu = Rahu + 180
    klon = (planets["Rahu"]["lon"] + 180.0) % 360.0
    ksign_idx = int(klon // 30)
    ksign = SIGNS[ksign_idx]
    planets["Ketu"] = {
        "lon": klon,
        "sign": ksign,
        "sign_idx": ksign_idx,
        "deg": klon % 30.0,
        "house": ((ksign_idx - asc_sign_idx) % 12) + 1,
        "nakshatra": NAKSHATRAS[int(klon // (360.0 / 27.0)) % 27],
        "retro": True,
        "dignity": "Exalted" if ksign == "Scorpio" else ("Debilitated" if ksign == "Taurus" else "Neutral"),
    }

    # House lordships per planet
    lordships: Dict[str, List[int]] = {p: [] for p in VIM_ORDER}
    for h in range(1, 13):
        s_name = SIGNS[(asc_sign_idx + h - 1) % 12]
        lord = SIGN_LORDS[s_name]
        lordships[lord].append(h)

    return {
        "jd": jd,
        "asc_lon": asc_lon,
        "asc_sign": asc_sign,
        "asc_sign_idx": asc_sign_idx,
        "asc_nakshatra": asc_nak,
        "moon_lon": planets["Moon"]["lon"],
        "moon_sign": planets["Moon"]["sign"],
        "moon_nakshatra": planets["Moon"]["nakshatra"],
        "planets": planets,
        "lordships": lordships,
    }

def _compute_pratyantardashas(antar_lord: str, antar_start_jd: float, antar_dur_years: float) -> List[Dict[str, Any]]:
    start_idx = VIM_ORDER.index(antar_lord)
    cur = antar_start_jd
    pds = []
    for i in range(9):
        lord = VIM_ORDER[(start_idx + i) % 9]
        dur = antar_dur_years * (VIM_DUR[lord] / 120.0)
        end = cur + dur * 365.2425
        pds.append({
            "lord": lord,
            "start_jd": cur,
            "end_jd": end,
            "start_dt": _jd_to_dt(cur),
            "end_dt": _jd_to_dt(end),
            "duration_days": dur * 365.2425,
        })
        cur = end
    return pds

def _extract_5year_dasha_window(natal: Dict[str, Any], start_dt: datetime, years: int = 5) -> Dict[str, Any]:
    start_jd = _to_jd(start_dt)
    end_dt = start_dt + timedelta(days=int(years * 365.2425))
    end_jd = _to_jd(end_dt)

    # Generate 120 years from birth to ensure full coverage regardless of age
    full_vim = compute_vimshottari_full(natal["jd"], natal["moon_lon"], years_ahead=120.0)

    active_mahas = []
    active_antars = []
    active_pds = []

    for m in full_vim:
        if m["end_jd"] < start_jd or m["start_jd"] > end_jd:
            continue
        m_entry = {
            "lord": m["lord"],
            "start_jd": m["start_jd"],
            "end_jd": m["end_jd"],
            "start_dt": _jd_to_dt(m["start_jd"]),
            "end_dt": _jd_to_dt(m["end_jd"]),
            "duration_years": m["duration_years"],
        }
        active_mahas.append(m_entry)

        for a in m["antardashas"]:
            if a["end_jd"] < start_jd or a["start_jd"] > end_jd:
                continue
            a_entry = {
                "maha_lord": m["lord"],
                "lord": a["lord"],
                "start_jd": a["start_jd"],
                "end_jd": a["end_jd"],
                "start_dt": _jd_to_dt(a["start_jd"]),
                "end_dt": _jd_to_dt(a["end_jd"]),
                "duration_years": a["duration_years"],
            }
            active_antars.append(a_entry)

            pds = _compute_pratyantardashas(a["lord"], a["start_jd"], a["duration_years"])
            for pd in pds:
                if pd["end_jd"] < start_jd or pd["start_jd"] > end_jd:
                    continue
                pd["maha_lord"] = m["lord"]
                pd["antar_lord"] = a["lord"]
                active_pds.append(pd)

    return {
        "window_start": start_dt,
        "window_end": end_dt,
        "mahadashas": active_mahas,
        "antardashas": active_antars,
        "pratyantardashas": active_pds,
    }

def _score_period(md: str, ad: str, natal: Dict[str, Any]) -> Tuple[int, str]:
    """Deterministic 1-100 favorability score based on house placement & dignity."""
    score = 62
    for p, weight in ((md, 0.6), (ad, 0.4)):
        pdata = natal["planets"][p]
        h = pdata["house"]
        d = pdata["dignity"]
        if h in (1, 5, 9, 10, 11):
            score += int(16 * weight)
        elif h in (2, 4, 7):
            score += int(10 * weight)
        elif h in (6, 8, 12):
            score -= int(10 * weight)
        if d == "Exalted":
            score += int(14 * weight)
        elif d == "Own Sign":
            score += int(10 * weight)
        elif d == "Debilitated":
            score -= int(12 * weight)
    score = max(35, min(95, score))
    if score >= 80:
        label = "Peak Expansion"
    elif score >= 68:
        label = "Favorable Growth"
    elif score >= 55:
        label = "Balanced / Steady"
    else:
        label = "Karmic Discipline"
    return score, label

def _get_major_transits(start_dt: datetime, years: int = 5) -> List[Dict[str, Any]]:
    """Sample Saturn, Jupiter, Rahu, Ketu sidereal signs at yearly intervals."""
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    rows = []
    for y in range(years + 1):
        dt = start_dt + timedelta(days=int(y * 365.2425))
        jd = _to_jd(dt)
        entry = {"year_label": dt.strftime("%b %Y")}
        for pname, pid in (("Saturn", swe.SATURN), ("Jupiter", swe.JUPITER), ("Rahu", swe.MEAN_NODE)):
            res, _ = swe.calc_ut(jd, pid, swe.FLG_SIDEREAL)
            lon = res[0] % 360.0
            entry[pname] = SIGNS[int(lon // 30)]
            if pname == "Rahu":
                entry["Ketu"] = SIGNS[int(((lon + 180.0) % 360.0) // 30)]
        rows.append(entry)
    return rows

# ---------------------------------------------------------------------------
# Optional AI Narrative Enhancement (Hybrid Layer with Deterministic Fallback)
# ---------------------------------------------------------------------------
def _generate_hybrid_executive_narrative(
    name: str, age_now: int, natal: Dict[str, Any], dasha_win: Dict[str, Any]
) -> str:
    mahas = ", ".join(m["lord"] for m in dasha_win["mahadashas"])
    antars = ", ".join(f"{a['maha_lord']}-{a['lord']}" for a in dasha_win["antardashas"][:6])
    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if api_key:
        try:
            import google.generativeai as genai
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel("gemini-2.0-flash")
            prompt = (
                f"Write a concise, authoritative 220-word Vedic Astrology 5-Year Dasha Executive Overview "
                f"for {name} (Age {age_now} to {age_now + 5}). "
                f"Ascendant: {natal['asc_sign']}, Moon: {natal['moon_sign']} ({natal['moon_nakshatra']}). "
                f"Active Mahadashas: {mahas}. Key Antardashas: {antars}. "
                f"Keep tone dignified, practical, and structured in 3 short paragraphs without markdown bullets."
            )
            resp = model.generate_content(prompt)
            if resp and getattr(resp, "text", None):
                return resp.text.strip().replace("**", "")
        except Exception:
            pass

    # Deterministic classical fallback (always reliable)
    primary_md = dasha_win["mahadashas"][0]["lord"] if dasha_win["mahadashas"] else "Jupiter"
    md_info = PLANET_THEMES[primary_md]
    md_house = natal["planets"][primary_md]["house"]
    return (
        f"Between age {age_now} and age {age_now + 5}, {name}'s life trajectory is primarily governed by "
        f"the {mahas} Mahadasha cycle, unfolding against a {natal['asc_sign']} Ascendant and "
        f"{natal['moon_sign']} Moon ({natal['moon_nakshatra']} Nakshatra). With {primary_md} positioned in "
        f"House {md_house} ({HOUSE_SIGNIFICATIONS[md_house]}), the overarching theme of this five-year chapter "
        f"centers on {md_info['archetype'].lower()}.\n\n"
        f"Across the coming sixty months, sequential Antardasha shifts ({antars}) will activate distinct "
        f"sectors of career, wealth, relationships, and personal wellbeing. Periods led by trine (1st, 5th, 9th) "
        f"and angular (1st, 4th, 7th, 10th) lords open windows of visible expansion, while Dusthana (6th, 8th, 12th) "
        f"activations invite strategic consolidation, health discipline, and inner recalibration.\n\n"
        f"This 50-page Hybrid Dasha Roadmap pairs Swiss Ephemeris Lahiri calculations with classical Parashari "
        f"interpretation to give you exact dates, monthly ratings, transit overlays, and targeted Vedic remedies "
        f"so every major decision over the next five years is aligned with favorable planetary timing."
    )

# ---------------------------------------------------------------------------
# ReportLab Styling & Page Chrome
# ---------------------------------------------------------------------------
NAVY = colors.HexColor("#1B254B")
GOLD = colors.HexColor("#C59B27")
AMBER_BG = colors.HexColor("#FBF7EE")
SLATE = colors.HexColor("#334155")
MUTED = colors.HexColor("#64748B")
BORDER = colors.HexColor("#E2D6B8")
SOFT_BLUE = colors.HexColor("#EEF2FF")

def _build_styles():
    base = getSampleStyleSheet()
    return {
        "cover_title": ParagraphStyle(
            "CoverTitle", parent=base["Title"], fontName="Helvetica-Bold",
            fontSize=26, leading=32, textColor=NAVY, alignment=TA_CENTER, spaceAfter=10
        ),
        "cover_sub": ParagraphStyle(
            "CoverSub", parent=base["Normal"], fontName="Helvetica",
            fontSize=13, leading=18, textColor=GOLD, alignment=TA_CENTER, spaceAfter=18
        ),
        "h1": ParagraphStyle(
            "H1", parent=base["Heading1"], fontName="Helvetica-Bold",
            fontSize=17, leading=22, textColor=NAVY, spaceBefore=4, spaceAfter=8
        ),
        "h2": ParagraphStyle(
            "H2", parent=base["Heading2"], fontName="Helvetica-Bold",
            fontSize=12.5, leading=16, textColor=GOLD, spaceBefore=10, spaceAfter=5
        ),
        "body": ParagraphStyle(
            "Body", parent=base["Normal"], fontName="Helvetica",
            fontSize=9.8, leading=14.8, textColor=SLATE, alignment=TA_JUSTIFY, spaceAfter=7
        ),
        "small": ParagraphStyle(
            "Small", parent=base["Normal"], fontName="Helvetica",
            fontSize=8.5, leading=12, textColor=MUTED, spaceAfter=4
        ),
        "callout": ParagraphStyle(
            "Callout", parent=base["Normal"], fontName="Helvetica-Oblique",
            fontSize=9.5, leading=14, textColor=NAVY, alignment=TA_LEFT
        ),
        "tbl_hdr": ParagraphStyle(
            "TblHdr", parent=base["Normal"], fontName="Helvetica-Bold",
            fontSize=8.5, leading=11, textColor=colors.white
        ),
        "tbl_cell": ParagraphStyle(
            "TblCell", parent=base["Normal"], fontName="Helvetica",
            fontSize=8.2, leading=11, textColor=SLATE
        ),
    }

def _make_callout(text: str, styles: Dict[str, Any]) -> Table:
    t = Table([[Paragraph(text, styles["callout"])]], colWidths=[170 * mm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), AMBER_BG),
        ("BOX", (0, 0), (-1, -1), 0.8, GOLD),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    return t

def _make_table(headers: List[str], rows: List[List[str]], col_widths: List[float], styles: Dict[str, Any]) -> Table:
    data = [[Paragraph(h, styles["tbl_hdr"]) for h in headers]]
    for r in rows:
        data.append([Paragraph(str(c), styles["tbl_cell"]) for c in r])
    t = Table(data, colWidths=col_widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, AMBER_BG]),
        ("GRID", (0, 0), (-1, -1), 0.4, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    return t

def _section_header(title: str, subtitle: str, styles: Dict[str, Any]) -> List[Any]:
    return [
        Paragraph(title, styles["h1"]),
        Paragraph(subtitle, styles["small"]),
        HRFlowable(width="100%", thickness=1.2, color=GOLD, spaceBefore=2, spaceAfter=10),
    ]

# ---------------------------------------------------------------------------
# Main Public Generator -> Returns PDF Bytes (~50 Pages)
# ---------------------------------------------------------------------------
def generate_dasha_5year_pdf_bytes(payload: Dict[str, Any]) -> bytes:
    name = (payload.get("name") or "Valued Native").strip()
    date_str = payload.get("date") or payload.get("dob") or "1995-01-01"
    time_str = payload.get("time") or payload.get("tob") or "12:00"
    lat = float(payload.get("lat", 28.6139))
    lon = float(payload.get("lon", 77.2090))
    tz_offset = float(payload.get("tz_offset", payload.get("tz", 5.5)))
    place = payload.get("place") or payload.get("pob") or f"{lat:.2f}°N, {lon:.2f}°E"

    # Parse birth datetime -> UTC
    time_parts = time_str.split(":")
    hh = int(time_parts[0])
    mm_val = int(time_parts[1]) if len(time_parts) > 1 else 0
    ss_val = int(time_parts[2]) if len(time_parts) > 2 else 0
    birth_local = datetime.strptime(date_str[:10], "%Y-%m-%d").replace(hour=hh, minute=mm_val, second=ss_val)
    birth_utc = birth_local - timedelta(hours=tz_offset)

    now_utc = datetime.now(timezone.utc).replace(tzinfo=None)
    age_years = max(0, int((now_utc - birth_utc).days // 365.2425))

    natal = _compute_natal_chart(birth_utc, lat, lon)
    dasha_win = _extract_5year_dasha_window(natal, now_utc, years=5)
    transits = _get_major_transits(now_utc, years=5)
    exec_narrative = _generate_hybrid_executive_narrative(name, age_years, natal, dasha_win)

    styles = _build_styles()
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=20 * mm, rightMargin=20 * mm,
        topMargin=20 * mm, bottomMargin=18 * mm,
        title=f"5-Year Vimshottari Dasha Report - {name}",
        author="Vedic Astrology Hybrid Engine",
    )

    def _on_page(canvas, doc_obj):
        canvas.saveState()
        w, h = A4
        pnum = canvas.getPageNumber()
        if pnum == 1:
            # Decorative cover frame
            canvas.setStrokeColor(GOLD)
            canvas.setLineWidth(2.2)
            canvas.rect(12 * mm, 12 * mm, w - 24 * mm, h - 24 * mm)
            canvas.setStrokeColor(NAVY)
            canvas.setLineWidth(0.8)
            canvas.rect(15 * mm, 15 * mm, w - 30 * mm, h - 30 * mm)
        else:
            canvas.setStrokeColor(BORDER)
            canvas.setLineWidth(0.6)
            canvas.line(20 * mm, h - 14 * mm, w - 20 * mm, h - 14 * mm)
            canvas.line(20 * mm, 13 * mm, w - 20 * mm, 13 * mm)
            canvas.setFont("Helvetica", 8)
            canvas.setFillColor(MUTED)
            canvas.drawString(20 * mm, h - 12 * mm, f"5-Year Vimshottari Dasha Roadmap  |  {name}")
            canvas.drawRightString(w - 20 * mm, h - 12 * mm, f"Age {age_years} – {age_years + 5}")
            canvas.drawString(20 * mm, 9 * mm, "Hybrid Vedic Engine (Lahiri Ayanamsa • Classical Parashari)")
            canvas.drawRightString(w - 20 * mm, 9 * mm, f"Page {pnum}")
        canvas.restoreState()

    story: List[Any] = []

    # =========================================================================
    # PAGE 1: COVER PAGE
    # =========================================================================
    story.append(Spacer(1, 28 * mm))
    story.append(Paragraph("VEDIC ASTROLOGY • HYBRID DASHA EDITION", styles["cover_sub"]))
    story.append(Paragraph("5-YEAR VIMSHOTTARI DASHA<br/>&amp; KARMA ROADMAP", styles["cover_title"]))
    story.append(Paragraph(
        f"Comprehensive 50-Page Forecast • Age {age_years} to Age {age_years + 5}<br/>"
        f"({_fmt_date(dasha_win['window_start'])} – {_fmt_date(dasha_win['window_end'])})",
        styles["cover_sub"]
    ))
    story.append(Spacer(1, 14 * mm))

    cover_rows = [
        ["Native Name", name],
        ["Date & Time of Birth", f"{birth_local.strftime('%d %B %Y')} at {birth_local.strftime('%H:%M')} (UTC{tz_offset:+.1f})"],
        ["Place of Birth", place],
        ["Ascendant (Lagna)", f"{natal['asc_sign']} ({natal['asc_nakshatra']} Nakshatra)"],
        ["Moon Sign (Rashi)", f"{natal['moon_sign']} ({natal['moon_nakshatra']} Nakshatra)"],
        ["Active Mahadasha(s)", ", ".join(m["lord"] for m in dasha_win["mahadashas"])],
        ["Forecast Window", f"Age {age_years} to Age {age_years + 5} (60 Months)"],
    ]
    story.append(_make_table(["Profile Attribute", "Vedic Calculation"], cover_rows, [60 * mm, 110 * mm], styles))
    story.append(Spacer(1, 18 * mm))
    story.append(_make_callout(
        "<b>Hybrid Methodology:</b> Precision Swiss Ephemeris (Sidereal Lahiri) planetary &amp; Dasha "
        "calculations combined with Brihat Parashara Hora Shastra (BPHS) classical rules and narrative synthesis.",
        styles
    ))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 2: TABLE OF CONTENTS & METHODOLOGY
    # =========================================================================
    story.extend(_section_header("Table of Contents & Hybrid Methodology", "Structure of your 50-page 5-Year Dasha Report", styles))
    toc_rows = [
        ["Page 1", "Cover Page & Birth Profile Summary"],
        ["Page 2", "Table of Contents & Hybrid Methodology"],
        ["Page 3", "Natal Planetary Matrix (D1 Rashi Positions & Dignities)"],
        ["Page 4", "5-Year Executive Summary & Strategic Narrative"],
        ["Page 5", "Master 5-Year Mahadasha & Antardasha Timeline"],
        ["Pages 6–8", "Active Mahadasha Deep-Dive (BPHS & House Activation)"],
        ["Pages 9–15", f"Year 1 Detailed Forecast (Age {age_years}–{age_years + 1})"],
        ["Pages 16–22", f"Year 2 Detailed Forecast (Age {age_years + 1}–{age_years + 2})"],
        ["Pages 23–29", f"Year 3 Detailed Forecast (Age {age_years + 2}–{age_years + 3})"],
        ["Pages 30–36", f"Year 4 Detailed Forecast (Age {age_years + 3}–{age_years + 4})"],
        ["Pages 37–43", f"Year 5 Detailed Forecast (Age {age_years + 4}–{age_years + 5})"],
        ["Pages 44–46", "Major Planetary Transits Overlay (Saturn, Jupiter, Rahu–Ketu)"],
        ["Pages 47–49", "Personalized Vedic Remedies, Mantras & Charity"],
        ["Page 50", "5-Year Golden Windows & Decision Checklist"],
    ]
    story.append(_make_table(["Pages", "Report Section"], toc_rows, [32 * mm, 138 * mm], styles))
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph("How to Read This Report", styles["h2"]))
    story.append(Paragraph(
        "In Vedic Astrology, the Natal Chart (Janma Kundali) reveals your lifelong karmic promise, while the "
        "Vimshottari Dasha system acts as the master clock that unlocks specific promises at exact moments in time. "
        "Each Mahadasha sets the macro chapter, the Antardasha defines the active sub-theme, and the Pratyantardasha "
        "pinpoints monthly triggers. Use the yearly domain pages (Career, Finance, Health, Relationships) alongside "
        "the 12-month action matrices to schedule major initiatives during peak windows and apply remedies during "
        "karmic consolidation phases.",
        styles["body"]
    ))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 3: NATAL PLANETARY MATRIX
    # =========================================================================
    story.extend(_section_header("Natal Planetary Matrix (D1 Rashi Chart)", f"Sidereal Lahiri Ayanamsa • Ascendant: {natal['asc_sign']}", styles))
    p_rows = []
    for pname in ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]:
        pd = natal["planets"][pname]
        lords = ", ".join(f"H{h}" for h in natal["lordships"].get(pname, [])) or "Shadow"
        p_rows.append([
            pname + (" (R)" if pd["retro"] else ""),
            pd["sign"],
            f"{pd['deg']:.2f}°",
            f"House {pd['house']}",
            pd["nakshatra"],
            lords,
            pd["dignity"],
        ])
    story.append(_make_table(
        ["Planet", "Sign", "Degree", "House", "Nakshatra", "Rules", "Dignity"],
        p_rows, [24 * mm, 24 * mm, 18 * mm, 20 * mm, 34 * mm, 22 * mm, 28 * mm], styles
    ))
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph("Key Natal Strengths Governing the Next 5 Years", styles["h2"]))
    for m in dasha_win["mahadashas"]:
        ml = m["lord"]
        mp = natal["planets"][ml]
        lords = ", ".join(f"House {h}" for h in natal["lordships"].get(ml, [])) or "karmic axis"
        story.append(Paragraph(
            f"<b>{ml} Mahadasha Lord:</b> Placed in {mp['sign']} (House {mp['house']}, {mp['dignity']}) in "
            f"{mp['nakshatra']} Nakshatra, governing {lords}. Primary life arena: {HOUSE_SIGNIFICATIONS[mp['house']]}.",
            styles["body"]
        ))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 4: 5-YEAR EXECUTIVE SUMMARY
    # =========================================================================
    story.extend(_section_header("5-Year Executive Summary", f"Strategic Karma Arc: Age {age_years} to Age {age_years + 5}", styles))
    for para in exec_narrative.split("\n\n"):
        if para.strip():
            story.append(Paragraph(para.strip(), styles["body"]))
    story.append(Spacer(1, 6 * mm))
    story.append(_make_callout(
        f"<b>Core Strategic Directive:</b> Align your biggest career and financial commitments with your "
        f"highest-scoring Antardasha windows listed on Page 5, while maintaining consistent remedies for "
        f"your active Mahadasha lord ({dasha_win['mahadashas'][0]['lord']}).",
        styles
    ))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 5: MASTER 5-YEAR DASHA TIMELINE
    # =========================================================================
    story.extend(_section_header("Master 5-Year Dasha Timeline", "All Mahadasha & Antardasha Periods Overlapping the Next 5 Years", styles))
    ad_rows = []
    for a in dasha_win["antardashas"][:18]:
        sc, lbl = _score_period(a["maha_lord"], a["lord"], natal)
        ad_rows.append([
            f"{a['maha_lord']} – {a['lord']}",
            _fmt_date(a["start_dt"]),
            _fmt_date(a["end_dt"]),
            f"{a['duration_years'] * 12:.1f} mos",
            f"{sc}/100 ({lbl})",
        ])
    story.append(_make_table(
        ["MD – AD Period", "Start Date", "End Date", "Duration", "Favorability"],
        ad_rows, [38 * mm, 28 * mm, 28 * mm, 24 * mm, 52 * mm], styles
    ))
    story.append(PageBreak())

    # =========================================================================
    # PAGES 6–8: ACTIVE MAHADASHA DEEP-DIVE (3 PAGES)
    # =========================================================================
    primary_md = dasha_win["mahadashas"][0]["lord"]
    md_data = natal["planets"][primary_md]
    md_theme = PLANET_THEMES[primary_md]
    md_lords = natal["lordships"].get(primary_md, [])

    # Page 6
    story.extend(_section_header(f"Active Mahadasha Deep-Dive: {primary_md}", f"Part 1 of 3 • Planetary Nature & Natal Placement", styles))
    story.append(Paragraph(f"Archetype: {md_theme['archetype']}", styles["h2"]))
    story.append(Paragraph(
        f"During this five-year window, <b>{primary_md}</b> serves as a primary planetary ruler of your life "
        f"chapters. In your natal chart, {primary_md} resides in <b>{md_data['sign']}</b> in <b>House {md_data['house']}</b> "
        f"at {md_data['deg']:.2f}° within <b>{md_data['nakshatra']}</b> Nakshatra with <b>{md_data['dignity']}</b> dignity. "
        f"According to Brihat Parashara Hora Shastra, a Mahadasha lord delivers results first through the house it occupies "
        f"({HOUSE_SIGNIFICATIONS[md_data['house']]}) and second through the houses it rules "
        f"({', '.join(f'House {h}' for h in md_lords) or 'its dispositor'}).",
        styles["body"]
    ))
    story.append(Paragraph("Career & Public Standing under this Mahadasha", styles["h2"]))
    story.append(Paragraph(md_theme["career"], styles["body"]))
    story.append(Paragraph("Financial Signature", styles["h2"]))
    story.append(Paragraph(md_theme["finance"], styles["body"]))
    story.append(PageBreak())

    # Page 7
    story.extend(_section_header(f"Active Mahadasha Deep-Dive: {primary_md}", "Part 2 of 3 • House Lordship Activation & Karmic Lessons", styles))
    h_rows = []
    target_houses = list(dict.fromkeys([md_data["house"]] + md_lords))
    for h in target_houses:
        h_rows.append([f"House {h}", HOUSE_SIGNIFICATIONS[h], "Directly Activated"])
    story.append(_make_table(["House", "Life Domain", "Activation Status"], h_rows, [25 * mm, 110 * mm, 35 * mm], styles))
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph("Health & Relationship Dynamics", styles["h2"]))
    story.append(Paragraph(f"<b>Health:</b> {md_theme['health']}", styles["body"]))
    story.append(Paragraph(f"<b>Relationships:</b> {md_theme['relationships']}", styles["body"]))
    story.append(PageBreak())

    # Page 8
    story.extend(_section_header(f"Active Mahadasha Deep-Dive: {primary_md}", "Part 3 of 3 • Secondary Transitions & Mastery Guide", styles))
    if len(dasha_win["mahadashas"]) > 1:
        sec_md = dasha_win["mahadashas"][1]
        story.append(Paragraph(f"Upcoming Mahadasha Shift: {sec_md['lord']} (Starts {_fmt_date(sec_md['start_dt'])})", styles["h2"]))
        story.append(Paragraph(
            f"A major karmic handover occurs during this 5-year window as you transition into <b>{sec_md['lord']} Mahadasha</b>. "
            f"Its core theme—{PLANET_THEMES[sec_md['lord']]['archetype'].lower()}—will gradually reshape your priorities "
            f"for the next {int(sec_md['duration_years'])} years. Prepare for this shift 6 months in advance by closing "
            f"pending obligations and aligning with {sec_md['lord']}'s discipline.",
            styles["body"]
        ))
    else:
        story.append(Paragraph("Sustained Mahadasha Continuity", styles["h2"]))
        story.append(Paragraph(
            f"Because {primary_md} Mahadasha spans the entire 5-year horizon, your growth compounds steadily without "
            f"an abrupt macro-level reset. Mastery comes from riding each Antardasha wave with clarity and consistency.",
            styles["body"]
        ))
    story.append(_make_callout(
        f"<b>Mahadasha Mastery Key:</b> Honor {md_theme['day']}s, chant <i>{md_theme['mantra']}</i>, and focus "
        f"your energy on {HOUSE_SIGNIFICATIONS[md_data['house']]}.",
        styles
    ))
    story.append(PageBreak())

    # =========================================================================
    # PAGES 9–43: 5 YEARS × 7 PAGES = 35 PAGES
    # =========================================================================
    golden_windows = []

    for y_idx in range(5):
        y_start = now_utc + timedelta(days=int(y_idx * 365.2425))
        y_end = now_utc + timedelta(days=int((y_idx + 1) * 365.2425))
        y_start_jd = _to_jd(y_start)
        y_end_jd = _to_jd(y_end)
        age_start = age_years + y_idx
        age_end = age_start + 1
        yr_title = f"Year {y_idx + 1}: Age {age_start}–{age_end} ({y_start.strftime('%b %Y')} – {y_end.strftime('%b %Y')})"

        # Find Antardashas & PDs overlapping this year
        yr_antars = [
            a for a in dasha_win["antardashas"]
            if a["end_jd"] >= y_start_jd and a["start_jd"] <= y_end_jd
        ] or dasha_win["antardashas"][:1]
        yr_pds = [
            p for p in dasha_win["pratyantardashas"]
            if p["end_jd"] >= y_start_jd and p["start_jd"] <= y_end_jd
        ]

        dom_ad = yr_antars[0]
        md_lord = dom_ad["maha_lord"]
        ad_lord = dom_ad["lord"]
        ad_theme = PLANET_THEMES[ad_lord]
        md_theme_y = PLANET_THEMES[md_lord]
        yr_score, yr_label = _score_period(md_lord, ad_lord, natal)

        if yr_score >= 70:
            golden_windows.append([yr_title, f"{md_lord}–{ad_lord}", f"{yr_score}/100 ({yr_label})"])

        # --- Year Page 1: Annual Overview ---
        story.extend(_section_header(yr_title, f"Annual Overview • Primary Cycle: {md_lord} Mahadasha – {ad_lord} Antardasha", styles))
        story.append(_make_callout(
            f"<b>Annual Rating: {yr_score}/100 ({yr_label})</b>  |  Dominant Sub-Lord: <b>{ad_lord}</b> "
            f"(House {natal['planets'][ad_lord]['house']}, {natal['planets'][ad_lord]['dignity']})",
            styles
        ))
        story.append(Spacer(1, 5 * mm))
        story.append(Paragraph("Yearly Karmic Theme", styles["h2"]))
        story.append(Paragraph(
            f"In Year {y_idx + 1} (Age {age_start}–{age_end}), the interplay between <b>{md_lord}</b> ({md_theme_y['archetype']}) "
            f"and <b>{ad_lord}</b> ({ad_theme['archetype']}) defines your primary momentum. With {ad_lord} placed in "
            f"House {natal['planets'][ad_lord]['house']} ({natal['planets'][ad_lord]['sign']}), attention naturally "
            f"converges on {HOUSE_SIGNIFICATIONS[natal['planets'][ad_lord]['house']]}.",
            styles["body"]
        ))
        story.append(Paragraph("Active Antardasha Windows This Year", styles["h2"]))
        ya_rows = [
            [f"{a['maha_lord']} – {a['lord']}", _fmt_date(a["start_dt"]), _fmt_date(a["end_dt"]),
             f"{_score_period(a['maha_lord'], a['lord'], natal)[0]}/100"]
            for a in yr_antars
        ]
        story.append(_make_table(["MD – AD", "Start", "End", "Score"], ya_rows, [45 * mm, 40 * mm, 40 * mm, 45 * mm], styles))
        story.append(PageBreak())

        # --- Year Page 2: Pratyantardasha Chronology ---
        story.extend(_section_header(yr_title, "Pratyantardasha (Sub-Sub-Period) Chronology", styles))
        pd_rows = []
        for p in yr_pds[:14]:
            sc, lbl = _score_period(p["maha_lord"], p["lord"], natal)
            pd_rows.append([
                f"{p['maha_lord']}–{p['antar_lord']}–{p['lord']}",
                _fmt_date(p["start_dt"]),
                _fmt_date(p["end_dt"]),
                f"{int(p['duration_days'])}d",
                f"{sc} ({lbl})",
            ])
        if not pd_rows:
            pd_rows.append([f"{md_lord}–{ad_lord}", _fmt_date(y_start), _fmt_date(y_end), "365d", f"{yr_score} ({yr_label})"])
        story.append(_make_table(
            ["MD–AD–PD", "Start", "End", "Days", "Intensity"],
            pd_rows, [46 * mm, 28 * mm, 28 * mm, 16 * mm, 52 * mm], styles
        ))
        story.append(PageBreak())

        # --- Year Page 3: Career & Ambition ---
        story.extend(_section_header(yr_title, "Career, Profession & Authority Forecast", styles))
        story.append(Paragraph(f"Primary Career Influence: {md_lord} + {ad_lord}", styles["h2"]))
        story.append(Paragraph(ad_theme["career"], styles["body"]))
        story.append(Paragraph(
            f"Combined with the background {md_lord} Mahadasha, your professional leverage is strongest when you "
            f"channel {ad_lord}'s qualities into structured deliverables. House {natal['planets'][ad_lord]['house']} "
            f"activation highlights {HOUSE_SIGNIFICATIONS[natal['planets'][ad_lord]['house']]}.",
            styles["body"]
        ))
        story.append(_make_callout(
            f"<b>Career Action Plan (Age {age_start}–{age_end}):</b> Prioritize visibility during your highest-rated "
            f"Pratyantardasha windows on the previous page; document achievements and avoid reactive pivots.",
            styles
        ))
        story.append(PageBreak())

        # --- Year Page 4: Finance & Wealth ---
        story.extend(_section_header(yr_title, "Finance, Wealth & Investment Forecast", styles))
        story.append(Paragraph(f"Wealth Dynamics under {ad_lord} Antardasha", styles["h2"]))
        story.append(Paragraph(ad_theme["finance"], styles["body"]))
        story.append(Paragraph(
            f"Evaluate financial commitments through the lens of {md_lord}'s macro discipline: {md_theme_y['finance']} "
            f"Maintain an emergency reserve and align major purchases or contracts with favorable transit months.",
            styles["body"]
        ))
        story.append(PageBreak())

        # --- Year Page 5: Health & Vitality ---
        story.extend(_section_header(yr_title, "Health, Vitality & Mental Wellbeing", styles))
        story.append(Paragraph(f"Preventive Wellness under {ad_lord}", styles["h2"]))
        story.append(Paragraph(ad_theme["health"], styles["body"]))
        story.append(Paragraph(
            f"Because {md_lord} remains your Mahadasha ruler, also respect its baseline constitutional needs: "
            f"{md_theme_y['health']}",
            styles["body"]
        ))
        story.append(PageBreak())

        # --- Year Page 6: Relationships & Family ---
        story.extend(_section_header(yr_title, "Relationships, Marriage & Family Harmony", styles))
        story.append(Paragraph(f"Interpersonal Climate ({md_lord} – {ad_lord})", styles["h2"]))
        story.append(Paragraph(ad_theme["relationships"], styles["body"]))
        story.append(Paragraph(
            f"Long-term relational harmony this year benefits from blending {ad_lord}'s immediate emotional tone "
            f"with {md_lord}'s broader maturity: {md_theme_y['relationships']}",
            styles["body"]
        ))
        story.append(PageBreak())

        # --- Year Page 7: 12-Month Action Matrix ---
        story.extend(_section_header(yr_title, "Month-by-Month Action Matrix (12 Months)", styles))
        m_rows = []
        for m_idx in range(12):
            m_dt = y_start + timedelta(days=int(m_idx * 30.437))
            m_jd = _to_jd(m_dt)
            # Find active PD at this month
            cur_pd = next((p for p in yr_pds if p["start_jd"] <= m_jd <= p["end_jd"]), None)
            if cur_pd:
                tag = f"{cur_pd['maha_lord']}–{cur_pd['antar_lord']}–{cur_pd['lord']}"
                sc, lbl = _score_period(cur_pd["maha_lord"], cur_pd["lord"], natal)
                focus = PLANET_THEMES[cur_pd["lord"]]["archetype"].split(",")[0]
            else:
                tag = f"{md_lord}–{ad_lord}"
                sc, lbl = yr_score, yr_label
                focus = ad_theme["archetype"].split(",")[0]
            m_rows.append([m_dt.strftime("%b %Y"), tag, f"{sc}/100", lbl, focus])
        story.append(_make_table(
            ["Month", "Active Dasha", "Score", "Outlook", "Key Focus"],
            m_rows, [22 * mm, 46 * mm, 18 * mm, 38 * mm, 46 * mm], styles
        ))
        story.append(PageBreak())

    # =========================================================================
    # PAGES 44–46: MAJOR PLANETARY TRANSITS OVERLAY (3 PAGES)
    # =========================================================================
    # Page 44: Transit Table
    story.extend(_section_header("Major Planetary Transits Overlay (Gochar)", "5-Year Slow-Planet Movement (Saturn, Jupiter, Rahu, Ketu)", styles))
    t_rows = [[t["year_label"], t["Saturn"], t["Jupiter"], t["Rahu"], t["Ketu"]] for t in transits]
    story.append(_make_table(
        ["Snapshot", "Saturn (Shani)", "Jupiter (Guru)", "Rahu", "Ketu"],
        t_rows, [30 * mm, 35 * mm, 35 * mm, 35 * mm, 35 * mm], styles
    ))
    story.append(Spacer(1, 6 * mm))
    story.append(Paragraph(
        f"Transits act as the weather system delivering the promises of your Dasha. Evaluated from your Natal Moon "
        f"({natal['moon_sign']}) and Ascendant ({natal['asc_sign']}), Saturn tests structural endurance, Jupiter "
        f"opens doorways of grace, and the Rahu–Ketu axis catalyzes karmic breakthroughs.",
        styles["body"]
    ))
    story.append(PageBreak())

    # Page 45: Saturn & Jupiter Analysis
    story.extend(_section_header("Saturn & Jupiter 5-Year Transit Impact", "Double-Transit (Guru–Shani) Activation Guide", styles))
    story.append(Paragraph("Saturn (Shani) Transit Guidance", styles["h2"]))
    story.append(Paragraph(
        f"Saturn moves slowly through {', '.join(dict.fromkeys(t['Saturn'] for t in transits))} over the next 5 years. "
        f"Wherever Saturn transits relative to your {natal['moon_sign']} Moon, it demands patience, ethical conduct, "
        f"and disciplined systems. Treat Saturnian houses as long-term construction zones.",
        styles["body"]
    ))
    story.append(Paragraph("Jupiter (Guru) Transit Guidance", styles["h2"]))
    story.append(Paragraph(
        f"Jupiter travels across {', '.join(dict.fromkeys(t['Jupiter'] for t in transits))} during this 5-year span, "
        f"spending roughly one year in each sign. Whenever Jupiter aspects the same house as your active Antardasha "
        f"lord, breakthroughs in career, wealth, or family milestones manifest rapidly.",
        styles["body"]
    ))
    story.append(PageBreak())

    # Page 46: Rahu-Ketu Axis
    story.extend(_section_header("Rahu–Ketu Nodal Axis Transits", "Karmic Shifts & Breakthrough Zones", styles))
    story.append(Paragraph(
        f"The lunar nodes shift signs roughly every 18 months, moving through "
        f"{', '.join(dict.fromkeys(t['Rahu'] for t in transits))} (Rahu) and "
        f"{', '.join(dict.fromkeys(t['Ketu'] for t in transits))} (Ketu). Rahu amplifies ambition, foreign links, "
        f"and innovation in its transit house, while Ketu encourages simplification and spiritual mastery opposite it.",
        styles["body"]
    ))
    story.append(PageBreak())

    # =========================================================================
    # PAGES 47–49: PERSONALIZED VEDIC REMEDIES (3 PAGES)
    # =========================================================================
    remedy_planets = list(dict.fromkeys(
        [m["lord"] for m in dasha_win["mahadashas"]] + [a["lord"] for a in dasha_win["antardashas"][:4]]
    ))[:5]

    # Page 47: Mantras
    story.extend(_section_header("Personalized Vedic Remedies: Sacred Mantras", "Tailored to Your Active 5-Year Dasha Lords", styles))
    m_rem_rows = [[p, PLANET_THEMES[p]["day"], PLANET_THEMES[p]["mantra"]] for p in remedy_planets]
    story.append(_make_table(["Planet", "Auspicious Day", "Recommended Beej Mantra"], m_rem_rows, [26 * mm, 28 * mm, 116 * mm], styles))
    story.append(PageBreak())

    # Page 48: Charity & Lifestyle
    story.extend(_section_header("Personalized Vedic Remedies: Charity (Daan)", "Karmic Balancing & Seva Practices", styles))
    c_rem_rows = [[p, PLANET_THEMES[p]["day"], PLANET_THEMES[p]["charity"]] for p in remedy_planets]
    story.append(_make_table(["Planet", "Day", "Recommended Charity / Seva"], c_rem_rows, [26 * mm, 28 * mm, 116 * mm], styles))
    story.append(PageBreak())

    # Page 49: Gemstone & Ritual Cautions
    story.extend(_section_header("Gemstone Guidance & Ritual Protocol", "Safe Application for Your Ascendant", styles))
    g_rem_rows = [[p, natal["planets"][p]["dignity"], PLANET_THEMES[p]["gemstone"]] for p in remedy_planets]
    story.append(_make_table(["Planet", "Natal Dignity", "Gemstone Advisory"], g_rem_rows, [26 * mm, 32 * mm, 112 * mm], styles))
    story.append(Spacer(1, 6 * mm))
    story.append(_make_callout(
        "<b>Important Advisory:</b> Always perform a 3-day trial before permanently wearing any planetary gemstone, "
        "especially Saturn (Blue Sapphire), Rahu (Hessonite), or Ketu (Cat's Eye). Mantras and charity are universally safe.",
        styles
    ))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 50: GOLDEN WINDOWS & CLOSING NOTE
    # =========================================================================
    story.extend(_section_header("5-Year Golden Windows & Decision Checklist", f"Closing Summary for {name} (Age {age_years}–{age_years + 5})", styles))
    if not golden_windows:
        golden_windows = [[f"Age {age_years}–{age_years + 5}", f"{primary_md} Cycle", "Steady Compounding"]]
    story.append(_make_table(["Window", "Dasha Cycle", "Rating"], golden_windows, [68 * mm, 48 * mm, 54 * mm], styles))
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph("Astrologer's Closing Note", styles["h2"]))
    story.append(Paragraph(
        f"Dear {name}, Vedic Astrology is a lamp in the dark—not a rigid sentence. Use this 50-page 5-Year Dasha "
        f"Roadmap to act boldly during your high-momentum cycles, cultivate patience and remedies during karmic "
        f"consolidation, and align every major milestone with dharmic clarity. Wishing you five years of wisdom, "
        f"prosperity, and radiant health.",
        styles["body"]
    ))

    doc.build(story, onFirstPage=_on_page, onLaterPages=_on_page)
    return buf.getvalue()
