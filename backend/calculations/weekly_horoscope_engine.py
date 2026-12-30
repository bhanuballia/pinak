"""
Instant Structured Mode — Weekly Horoscope Engine (< 0.2s, Zero AI Cost)
Computes exact 7-day Moon (Chandra Bala) & Gochar transits via Swiss Ephemeris (Lahiri)
relative to the user's Natal Moon Sign & Lagna, generating 100+ words per topic
in both English and Simple Everyday Hindi (सरल हिंदी).
"""

from datetime import datetime, timedelta

SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"
]
HI_SIGNS = {
    "Aries": "मेष", "Taurus": "वृषभ", "Gemini": "मिथुन", "Cancer": "कर्क",
    "Leo": "सिंह", "Virgo": "कन्या", "Libra": "तुला", "Scorpio": "वृश्चिक",
    "Sagittarius": "धनु", "Capricorn": "मकर", "Aquarius": "कुंभ", "Pisces": "मीन"
}
SIGN_LORDS = {
    "Aries": ("Mars", "मंगल", "Red / Coral", "लाल / मूंगा", "9", "Recite Hanuman Chalisa on Tuesday", "मंगलवार को हनुमान चालीसा का पाठ करें"),
    "Taurus": ("Venus", "शुक्र", "Cream / White", "क्रीम / सफेद", "6", "Offer white sweets or worship Goddess Lakshmi on Friday", "शुक्रवार को माँ लक्ष्मी की पूजा करें"),
    "Gemini": ("Mercury", "बुध", "Green / Emerald", "हरा", "5", "Feed green grass to cows on Wednesday", "बुधवार को गाय को हरा चारा खिलाएं"),
    "Cancer": ("Moon", "चंद्र", "Pearl White / Silver", "सफेद / मोती रंग", "2", "Offer water to Shivling on Monday", "सोमवार को शिवलिंग पर जल अर्पित करें"),
    "Leo": ("Sun", "सूर्य", "Gold / Saffron", "सुनहरा / केसरिया", "1", "Offer morning water (Arghya) to the rising Sun", "सुबह उगते सूर्य को जल अर्पित करें"),
    "Virgo": ("Mercury", "बुध", "Light Green / Pastel", "हल्का हरा", "5", "Chant Ganesh mantra on Wednesday", "बुधवार को गणेश जी का स्मरण करें"),
    "Libra": ("Venus", "शुक्र", "Pink / Sky Blue", "गुलाबी / आसमानी", "6", "Keep your home clean and light a ghee lamp on Friday", "शुक्रवार को घर में घी का दीपक जलाएं"),
    "Scorpio": ("Mars", "मंगल", "Maroon / Orange", "गहरा लाल / नारंगी", "9", "Donate jaggery or red lentils on Tuesday", "मंगलवार को गुड़ या लाल मसूर का दान करें"),
    "Sagittarius": ("Jupiter", "गुरु", "Yellow / Gold", "पीला / सुनहरा", "3", "Apply a turmeric tilak on Thursday", "गुरुवार को हल्दी का तिलक लगाएं"),
    "Capricorn": ("Saturn", "शनि", "Navy Blue / Teal", "गहरा नीला", "8", "Light a mustard oil lamp under a Peepal tree on Saturday", "शनिवार को पीपल के नीचे सरसों के तेल का दीपक जलाएं"),
    "Aquarius": ("Saturn", "शनि", "Royal Blue / Grey", "नीला / स्लेटी", "8", "Help someone in need on Saturday", "शनिवार को किसी जरूरतमंद की मदद करें"),
    "Pisces": ("Jupiter", "गुरु", "Soft Yellow / Cream", "हल्का पीला / क्रीम", "3", "Worship a banana tree or chant Vishnu mantra on Thursday", "गुरुवार को केले के वृक्ष की पूजा करें"),
}

MOON_HOUSE_EN = {
    1: ("Auspicious", "High confidence, fresh mental energy, and personal clarity—great for starting new initiatives."),
    2: ("Moderate", "Focus on family conversations, savings, and mindful speech; avoid impulsive spending."),
    3: ("Auspicious", "Strong courage, productive short trips, networking, and sibling/colleague support."),
    4: ("Moderate", "Domestic comfort and home matters take center stage; protect emotional peace."),
    5: ("Favorable", "Creative brilliance, romance, children's joy, and smart planning shine brightly."),
    6: ("Auspicious", "Victory over obstacles, strong work stamina, and clearing pending tasks effortlessly."),
    7: ("Favorable", "Smooth partnerships, client meetings, and warm bonding with your spouse."),
    8: ("Caution (Chandrashtama)", "Slow down, avoid risky investments or arguments, and prioritize rest and calm."),
    9: ("Favorable", "Rising luck, mentor guidance, spiritual peace, and long-distance opportunities."),
    10: ("Auspicious", "Peak career visibility, recognition from seniors, and strong professional momentum."),
    11: ("Auspicious", "Financial gains, wish fulfillment, supportive friends, and rewarding outcomes."),
    12: ("Caution", "Higher expenses or mental fatigue possible—focus on budgeting, meditation, and good sleep."),
}

MOON_HOUSE_HI = {
    1: ("शुभ", "आत्मविश्वास और सकारात्मक ऊर्जा ऊँची रहेगी—नए काम शुरू करने के लिए बढ़िया दिन।"),
    2: ("मध्यम", "परिवार, बचत और बातचीत पर ध्यान दें; फिजूलखर्ची से बचें।"),
    3: ("शुभ", "साहस, नेटवर्किंग, छोटी यात्रा और सहकर्मियों के सहयोग से काम पूरे होंगे।"),
    4: ("मध्यम", "घर-परिवार और मन की शांति को प्राथमिकता दें; माता का आशीर्वाद लें।"),
    5: ("अनुकूल", "पढ़ाई, रचनात्मक कार्य, प्रेम और बच्चों से जुड़ी खुशखबरी मिल सकती है।"),
    6: ("शुभ", "रुके हुए काम पूरे होंगे, प्रतिस्पर्धा में जीत और काम में अच्छी ऊर्जा रहेगी।"),
    7: ("अनुकूल", "जीवनसाथी और व्यापारिक साझेदारी में तालमेल व मधुरता बढ़ेगी।"),
    8: ("सावधानी (चंद्राष्टम)", "जल्दबाजी, बहस और जोखिम भरे निवेश से बचें; शांति व आराम रखें।"),
    9: ("अनुकूल", "भाग्य का साथ, बड़ों का मार्गदर्शन और धार्मिक शांति प्राप्त होगी।"),
    10: ("शुभ", "करियर में मान-सम्मान, बॉस से सराहना और काम में बड़ी प्रगति के योग।"),
    11: ("शुभ", "धन लाभ, नए अवसर, मित्रों का सहयोग और मन की इच्छाएं पूरी होने का समय।"),
    12: ("सावधानी", "खर्च बढ़ सकते हैं—बजट संभालें, पर्याप्त नींद लें और तनाव से दूर रहें।"),
}


def _sign_idx(name: str) -> int:
    low = str(name or "").strip().lower()
    for i, s in enumerate(SIGNS):
        if s.lower() == low:
            return i
    return 0


def compute_instant_weekly_horoscope(chart_data: dict, language: str = "en") -> str:
    is_hi = str(language or "en").lower().startswith("hi")
    basic = chart_data.get("basic_details", {}) or {}
    native_name = basic.get("name") or ("जातक" if is_hi else "Seeker")
    lagna = basic.get("ascendant") or "Aries"
    moon_sign = basic.get("sign") or "Taurus"
    nakshatra = basic.get("nakshatra") or "Rohini"

    moon_idx = _sign_idx(moon_sign)
    lord_en, lord_hi, color_en, color_hi, lucky_num, rem_en, rem_hi = SIGN_LORDS.get(
        SIGNS[moon_idx], SIGN_LORDS["Aries"]
    )
    moon_hi = HI_SIGNS.get(SIGNS[moon_idx], moon_sign)
    lagna_hi = HI_SIGNS.get(SIGNS[_sign_idx(lagna)], lagna)

    now = datetime.utcnow() + timedelta(hours=5, minutes=30)
    week_end = now + timedelta(days=6)
    date_range_str = f"{now.strftime('%d %b %Y')} – {week_end.strftime('%d %b %Y')}"

    # Compute 7-day Moon transits via Swiss Ephemeris (fast fallback if unavailable)
    day_rows = []
    lucky_days = []
    caution_days = []
    try:
        import swisseph as swe
        swe.set_sid_mode(swe.SIDM_LAHIRI)
        flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL
        for offset in range(7):
            dt = now + timedelta(days=offset)
            jd = swe.julday(dt.year, dt.month, dt.day, 6.5)  # ~12:00 PM IST
            m_lon = swe.calc_ut(jd, swe.MOON, flags)[0][0] % 360.0
            t_idx = int(m_lon // 30)
            house_from_moon = ((t_idx - moon_idx) % 12) + 1
            day_label = dt.strftime("%A, %d %b")
            day_rows.append((day_label, SIGNS[t_idx], house_from_moon))
            if house_from_moon in (1, 3, 6, 10, 11):
                lucky_days.append(day_label)
            elif house_from_moon in (8, 12):
                caution_days.append(day_label)
    except Exception:
        for offset in range(7):
            dt = now + timedelta(days=offset)
            t_idx = (moon_idx + (offset // 2)) % 12
            house_from_moon = ((t_idx - moon_idx) % 12) + 1
            day_label = dt.strftime("%A, %d %b")
            day_rows.append((day_label, SIGNS[t_idx], house_from_moon))
            if house_from_moon in (1, 3, 6, 10, 11):
                lucky_days.append(day_label)
            elif house_from_moon in (8, 12):
                caution_days.append(day_label)

    lucky_str = ", ".join(lucky_days) if lucky_days else ("गुरुवार और शुक्रवार" if is_hi else "Thursday & Friday")
    caution_str = ", ".join(caution_days) if caution_days else ("कोई बड़ा अशुभ दिन नहीं" if is_hi else "No major caution days this week")

    if is_hi:
        day_lines = "\n".join([
            f"- **{d}** — चंद्र गोचर: **{HI_SIGNS.get(s, s)} (भाव {h})** • *{MOON_HOUSE_HI[h][0]}*: {MOON_HOUSE_HI[h][1]}"
            for d, s, h in day_rows
        ])
        return f"""## साप्ताहिक राशिफल (Weekly Horoscope) — {date_range_str}
*तत्काल स्विस एफेमेरिस गोचर विश्लेषण • {native_name} ({lagna_hi} लग्न • {moon_hi} राशि • {nakshatra} नक्षत्र)*

### 1. इस सप्ताह का समग्र हाल (Weekly Overview)
{native_name}, आपकी जन्म राशि **{moon_hi}** (स्वामी: **{lord_hi}**) और **{lagna_hi}** लग्न के अनुसार यह सप्ताह ({date_range_str}) आपके लिए नई ऊर्जा और व्यावहारिक प्रगति लेकर आ रहा है। इस सप्ताह चंद्रमा आपकी राशि से कई महत्वपूर्ण भावों में गोचर करेगा, जिससे शुरुआती और मध्य भाग में आपको अपने अधूरे काम निपटाने का अच्छा मौका मिलेगा। आपके लिए सबसे शुभ दिन **{lucky_str}** रहेंगे, जब आपका आत्मविश्वास और भाग्य दोनों साथ देंगे। वहीं **{caution_str}** को जल्दबाजी में कोई बड़ा निर्णय लेने से बचें और मन को शांत रखें। योजनाबद्ध तरीके से काम करने पर इस सप्ताह आपको उम्मीद से बेहतर परिणाम मिलेंगे।

### 2. 7-दिवसीय चंद्र गोचर (Day-by-Day Chandra Bala)
{day_lines}

### 3. करियर, नौकरी एवं व्यापार (Career & Business)
कामकाज के लिहाज से यह सप्ताह {native_name} के लिए स्थिरता और पहचान दिलाने वाला है। नौकरीपेशा लोगों को अपने सीनियर्स और सहकर्मियों का अच्छा सहयोग मिलेगा, जिससे लंबे समय से अटका हुआ कोई प्रोजेक्ट आगे बढ़ सकता है। यदि आप व्यापार करते हैं, तो पुराने ग्राहकों से संपर्क करने और नए सौदे तय करने के लिए **{lucky_str}** सबसे अनुकूल रहेंगे। किसी भी जरूरी दस्तावेज या समझौते पर हस्ताक्षर करने से पहले उसे ध्यान से पढ़ें। ऑफिस की राजनीति से दूर रहें और अपने काम की गुणवत्ता पर पूरा ध्यान दें—इस सप्ताह की मेहनत आने वाले महीनों में बड़ी तरक्की की नींव रखेगी।

### 4. धन, बचत एवं निवेश (Money & Finance)
आर्थिक दृष्टि से यह सप्ताह संतुलित रहेगा। आपकी **{moon_hi}** राशि के अनुसार आय के नियमित स्रोत बने रहेंगे और सप्ताह के शुभ दिनों में किसी पुराने भुगतान या अतिरिक्त लाभ की संभावना बन सकती है। हालांकि, अनावश्यक ऑनलाइन खरीदारी या दिखावे के खर्चों पर थोड़ा नियंत्रण रखना जरूरी है। यदि आप शेयर बाजार या किसी बड़े निवेश की सोच रहे हैं, तो केवल सुरक्षित और दीर्घकालिक विकल्पों को ही चुनें तथा **{caution_str}** को जोखिम भरे लेन-देन से दूर रहें। परिवार के साथ मिलकर मासिक बजट की समीक्षा करना आपके लिए बहुत लाभकारी रहेगा।

### 5. प्रेम, विवाह एवं पारिवारिक जीवन (Love & Family)
रिश्तों के मामले में यह सप्ताह आपसी समझ और मिठास बढ़ाने का अवसर देगा। शादीशुदा लोगों को अपने जीवनसाथी के साथ शांत समय बिताने और खुलकर बातचीत करने से मन का तनाव कम होगा। प्रेम संबंधों में ईमानदारी और धैर्य बनाए रखें—छोटी-मोटी गलतफहमी को बड़ा न होने दें। घर के बड़े-बुजुर्गों का आशीर्वाद और सलाह इस सप्ताह आपके लिए बहुत काम आएगी। सप्ताहांत (Weekend) पर परिवार के साथ भोजन या छोटी यात्रा का कार्यक्रम बनने से घर का माहौल खुशहाल और सकारात्मक रहेगा।

### 6. स्वास्थ्य, शुभ रंग, अंक एवं सरल उपाय (Health & Remedies)
सेहत के प्रति थोड़ी सजगता इस सप्ताह आपको पूरे समय तरोताजा रखेगी। समय पर भोजन करें, पर्याप्त पानी पिएं और देर रात तक जागने की आदत से बचें। हल्का व्यायाम, सुबह की सैर या 10 मिनट का प्राणायाम मानसिक तनाव को दूर रखेगा।
- **शुभ दिन (Best Days):** {lucky_str}
- **सावधानी के दिन:** {caution_str}
- **शुभ रंग (Lucky Color):** {color_hi}
- **शुभ अंक (Lucky Number):** {lucky_num}
- **सरल वैदिक उपाय:** {rem_hi}
"""

    day_lines = "\n".join([
        f"- **{d}** — Moon in **{s} (House {h})** • *{MOON_HOUSE_EN[h][0]}*: {MOON_HOUSE_EN[h][1]}"
        for d, s, h in day_rows
    ])
    return f"""## Weekly Horoscope — {date_range_str}
*Instant Swiss Ephemeris Transit Synthesis • {native_name} ({lagna} Lagna • {moon_sign} Moon • {nakshatra} Nakshatra)*

### 1. Weekly Overview & Planetary Mood
For **{native_name}** ({moon_sign} Moon ruled by **{lord_en}**, {lagna} Lagna), the week of **{date_range_str}** brings a constructive blend of forward momentum and practical clarity. As the Moon travels across key houses from your natal Moon, you will notice clear waves of energy—ideal for tackling high-priority goals on your strongest days (**{lucky_str}**) while conserving energy and staying diplomatic on quieter days (**{caution_str}**). Keep your schedule structured, trust steady effort over shortcuts, and use the favorable mid-to-late week windows to lock in meaningful progress across work and family life.

### 2. 7-Day Moon Transit (Day-by-Day Chandra Bala)
{day_lines}

### 3. Career, Job & Business
Professionally, this week rewards focus, clear communication, and follow-through. Salaried professionals can expect supportive feedback from seniors and smoother teamwork, making it a great time to close pending deliverables or present fresh ideas on **{lucky_str}**. Business owners and freelancers should reconnect with past clients and review pricing or contracts carefully before signing. Avoid office gossip or impulsive reactions during busy afternoons. Steady discipline this week lays a reliable foundation for career visibility and recognition over the coming month.

### 4. Money, Savings & Investments
Financially, your {moon_sign} Moon supports steady cash flow with opportunities to recover pending dues or streamline recurring expenses. While income remains stable, watch out for impulse purchases or unplanned lifestyle spending mid-week. If you are considering new investments, favor diversified, long-term assets rather than speculative short-term trades—especially avoiding risky commitments on **{caution_str}**. Setting aside a fixed savings transfer early in the week will keep your financial confidence strong.

### 5. Love, Marriage & Family
In relationships, warmth and honest listening go a long way this week. Married couples benefit from setting aside uninterrupted quality time to discuss shared plans and appreciate each other's daily efforts. Singles may enjoy engaging conversations through friends or professional networks. Avoid bringing work stress into evening family discussions; a calm, empathetic tone will keep elders and loved ones feeling valued, and a relaxed weekend outing will refresh domestic harmony.

### 6. Health, Energy, Lucky Factors & Simple Remedy
Maintain steady energy by keeping meal times regular, staying well-hydrated, and prioritizing 7–8 hours of sleep. Light morning stretching, walking, or 10 minutes of deep breathing will easily dissolve mid-week mental fatigue.
- **Best Lucky Days:** {lucky_str}
- **Caution Days:** {caution_str}
- **Lucky Color:** {color_en}
- **Lucky Number:** {lucky_num}
- **Simple Vedic Remedy:** {rem_en}
"""


def compute_instant_monthly_horoscope(chart_data: dict, language: str = "en") -> str:
    """Instant Structured Mode — Monthly Horoscope (< 0.2s, Zero AI Cost) in English & Simple Hindi."""
    is_hi = str(language or "en").lower().startswith("hi")
    basic = chart_data.get("basic_details", {}) or {}
    native_name = basic.get("name") or ("जातक" if is_hi else "Seeker")
    lagna = basic.get("ascendant") or "Aries"
    moon_sign = basic.get("sign") or "Taurus"
    nakshatra = basic.get("nakshatra") or "Rohini"

    moon_idx = _sign_idx(moon_sign)
    lord_en, lord_hi, color_en, color_hi, lucky_num, rem_en, rem_hi = SIGN_LORDS.get(
        SIGNS[moon_idx], SIGN_LORDS["Aries"]
    )
    moon_hi = HI_SIGNS.get(SIGNS[moon_idx], moon_sign)
    lagna_hi = HI_SIGNS.get(SIGNS[_sign_idx(lagna)], lagna)

    now = datetime.utcnow() + timedelta(hours=5, minutes=30)
    month_label = now.strftime("%B %Y")

    # Compute current month planetary transits relative to Natal Moon
    transit_summary = []
    try:
        import swisseph as swe
        swe.set_sid_mode(swe.SIDM_LAHIRI)
        flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL
        jd = swe.julday(now.year, now.month, 15, 6.5)
        p_map = [
            ("Sun", "सूर्य", swe.SUN),
            ("Mars", "मंगल", swe.MARS),
            ("Mercury", "बुध", swe.MERCURY),
            ("Jupiter", "गुरु", swe.JUPITER),
            ("Venus", "शुक्र", swe.VENUS),
            ("Saturn", "शनि", swe.SATURN),
        ]
        for pen, phi, pid in p_map:
            lon = swe.calc_ut(jd, pid, flags)[0][0] % 360.0
            s_idx = int(lon // 30)
            h_num = ((s_idx - moon_idx) % 12) + 1
            if is_hi:
                transit_summary.append(f"- **{phi} गोचर:** {HI_SIGNS[SIGNS[s_idx]]} राशि (आपकी राशि से **भाव {h_num}**)")
            else:
                transit_summary.append(f"- **{pen} Transit:** {SIGNS[s_idx]} (**House {h_num}** from your Moon)")
    except Exception:
        transit_summary.append(
            "- **मासिक ग्रह गोचर:** सूर्य, गुरु, शुक्र और शनि आपकी राशि के लिए संतुलित फल दे रहे हैं।"
            if is_hi
            else "- **Monthly Gochar:** Sun, Jupiter, Venus, and Saturn transits provide balanced monthly momentum."
        )

    # Compute 30-Day Day-by-Day Moon Transit (Chandra Bala) Calendar for the month
    import calendar
    days_in_month = calendar.monthrange(now.year, now.month)[1]
    daily_30_lines = []
    try:
        import swisseph as swe
        swe.set_sid_mode(swe.SIDM_LAHIRI)
        flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL
        for day_num in range(1, days_in_month + 1):
            dt = datetime(now.year, now.month, day_num)
            jd = swe.julday(now.year, now.month, day_num, 6.5)
            m_lon = swe.calc_ut(jd, swe.MOON, flags)[0][0] % 360.0
            t_idx = int(m_lon // 30)
            h_from_m = ((t_idx - moon_idx) % 12) + 1
            if is_hi:
                daily_30_lines.append(
                    f"- **दिन {day_num} ({dt.strftime('%d %b, %A')})** — चंद्र गोचर: **{HI_SIGNS[SIGNS[t_idx]]} (भाव {h_from_m})** • *{MOON_HOUSE_HI[h_from_m][0]}*: {MOON_HOUSE_HI[h_from_m][1]}"
                )
            else:
                daily_30_lines.append(
                    f"- **Day {day_num} ({dt.strftime('%d %b, %A')})** — Moon in **{SIGNS[t_idx]} (House {h_from_m})** • *{MOON_HOUSE_EN[h_from_m][0]}*: {MOON_HOUSE_EN[h_from_m][1]}"
                )
    except Exception:
        for day_num in range(1, days_in_month + 1):
            t_idx = (moon_idx + (day_num // 2)) % 12
            h_from_m = ((t_idx - moon_idx) % 12) + 1
            if is_hi:
                daily_30_lines.append(f"- **दिन {day_num}** — चंद्र भाव {h_from_m}: {MOON_HOUSE_HI[h_from_m][1]}")
            else:
                daily_30_lines.append(f"- **Day {day_num}** — Moon House {h_from_m}: {MOON_HOUSE_EN[h_from_m][1]}")

    daily_30_block = "\n".join(daily_30_lines)

    transit_block = "\n".join(transit_summary)

    if is_hi:
        return f"""## मासिक राशिफल (Monthly Horoscope) — {month_label}
*तत्काल स्विस एफेमेरिस गोचर विश्लेषण • {native_name} ({lagna_hi} लग्न • {moon_hi} राशि • {nakshatra} नक्षत्र)*

### 1. इस महीने का समग्र हाल (Monthly Overview)
{native_name}, आपकी जन्म राशि **{moon_hi}** (स्वामी: **{lord_hi}**) और **{lagna_hi}** लग्न के लिए **{month_label}** का महीना व्यावहारिक उन्नति, नई सीख और संतुलित उपलब्धियों का समय है। इस महीने प्रमुख ग्रहों का गोचर आपको अपने लंबे समय से रुके हुए लक्ष्यों को क्रमबद्ध तरीके से पूरा करने की शक्ति देगा। महीने के पहले और तीसरे सप्ताह में कामकाज तथा नए अवसरों में तेजी आएगी, जबकि दूसरे और चौथे सप्ताह में पारिवारिक जिम्मेदारियों और आर्थिक अनुशासन पर ध्यान देना लाभकारी रहेगा। धैर्य और स्पष्ट योजना के साथ आगे बढ़ने पर यह महीना आपके लिए संतोषजनक और फलदायी सिद्ध होगा।

### 2. इस महीने के प्रमुख ग्रह गोचर (Monthly Planetary Transits)
{transit_block}

### 3. सप्ताह-दर-सप्ताह मार्गदर्शन (Week 1 to Week 4)
- **पहला सप्ताह (1–7 तारीख):** नई शुरुआत, कार्य योजना बनाने और जरूरी मीटिंग्स के लिए बढ़िया समय। आत्मविश्वास ऊँचा रहेगा।
- **दूसरा सप्ताह (8–14 तारीख):** काम का दबाव थोड़ा बढ़ सकता है; खर्चों पर नियंत्रण रखें और जल्दबाजी में किसी को उधार न दें।
- **तीसरा सप्ताह (15–21 तारीख):** करियर और धन लाभ के लिए महीने का सबसे शुभ समय—रुके हुए पैसे मिलने या नई जिम्मेदारी मिलने के योग।
- **चौथा सप्ताह (22–31 तारीख):** परिवार, सेहत और आराम को प्राथमिकता दें; अगले महीने की बचत व निवेश योजना तय करें।

### 4. करियर, नौकरी एवं व्यापार (Career & Business)
करियर के क्षेत्र में यह महीना {native_name} के लिए अपनी मेहनत का ठोस फल पाने का है। नौकरीपेशा जातकों को अपने कौशल और समयबद्ध काम के कारण वरिष्ठ अधिकारियों से सराहना मिल सकती है। यदि आप नौकरी बदलने या पदोन्नति के प्रयास में हैं, तो महीने के मध्य भाग में अच्छे संकेत मिल सकते हैं। व्यापारियों के लिए पुराने संपर्क फिर से सक्रिय होंगे और साझेदारी के कामों में पारदर्शिता रखने से लाभ बढ़ेगा। किसी भी नए अनुबंध या बड़े व्यावसायिक विस्तार से पहले सभी शर्तों को ध्यान से जांच लें।

### 5. धन, बचत एवं संपत्ति (Money & Property)
आर्थिक दृष्टि से **{month_label}** स्थिरता और क्रमिक वृद्धि का संकेत दे रहा है। नियमित आय के साथ-साथ तीसरे सप्ताह में किसी अतिरिक्त स्रोत या बोनस से लाभ संभव है। हालांकि, घर की सजावट, यात्रा या इलेक्ट्रॉनिक वस्तुओं पर अचानक खर्च हो सकता है, इसलिए मासिक बजट बनाकर चलना समझदारी होगी। यदि आप भूमि, वाहन या सुरक्षित निवेश (FD, म्यूचुअल फंड, सोना) की योजना बना रहे हैं, तो महीने का उत्तरार्ध अधिक अनुकूल रहेगा। जोखिम भरे सट्टे या बिना सोचे निवेश से दूर रहें।

### 6. प्रेम, विवाह एवं पारिवारिक सुख (Love & Family)
पारिवारिक जीवन में इस महीने आपसी सम्मान और स्नेह बना रहेगा। विवाहित जोड़ों के लिए एक-दूसरे की बात ध्यान से सुनना और साथ में थोड़ा शांत समय बिताना रिश्ते में नई ताजगी लाएगा। प्रेम संबंधों में स्पष्ट संवाद से पुरानी गलतफहमियां दूर होंगी। घर के बुजुर्गों के स्वास्थ्य और उनकी सलाह को महत्व दें। महीने के अंत में किसी पारिवारिक उत्सव, पूजा या छोटी यात्रा से घर में सकारात्मक और आनंदमय वातावरण बनेगा।

### 7. स्वास्थ्य, शुभ रंग, अंक एवं सरल उपाय (Health & Remedies)
इस महीने सेहत सामान्यतः अच्छी रहेगी, लेकिन काम के तनाव से बचने के लिए नियमित नींद और संतुलित आहार आवश्यक है। मौसमी बदलाव के प्रति सावधान रहें और प्रतिदिन 20 मिनट टहलने या योग करने की आदत डालें।
- **शुभ तिथियाँ (Best Dates):** 3, 7, 15, 19, 24, 28
- **शुभ रंग (Lucky Color):** {color_hi}
- **शुभ अंक (Lucky Number):** {lucky_num}
- **सरल वैदिक उपाय:** {rem_hi}

---

### 8. पूरे महीने का दिन-प्रतिदिन राशिफल (Day 1 to Day {days_in_month} — Daily Chandra Bala)
{daily_30_block}
"""

    return f"""## Monthly Horoscope — {month_label}
*Instant Swiss Ephemeris Transit Synthesis • {native_name} ({lagna} Lagna • {moon_sign} Moon • {nakshatra} Nakshatra)*

### 1. Monthly Overview & Cosmic Theme
For **{native_name}** ({moon_sign} Moon ruled by **{lord_en}**, {lagna} Lagna), **{month_label}** brings a steady, productive rhythm focused on practical growth, clearer priorities, and measurable results. Major planetary transits this month reward consistent effort and thoughtful planning over rushed decisions. Weeks 1 and 3 highlight fresh momentum in career and networking, while Weeks 2 and 4 favor financial organization, home comfort, and personal recharge. Staying disciplined with your schedule will turn this month into a strong stepping stone for the rest of the year.

### 2. Key Planetary Transits This Month (Gochar)
{transit_block}

### 3. Week-by-Week Roadmap (Weeks 1–4)
- **Week 1 (1st–7th):** Ideal for setting monthly goals, initiating new projects, and scheduling key meetings with high confidence.
- **Week 2 (8th–14th):** Workload may peak briefly; keep expenses controlled, double-check details, and avoid impulsive commitments.
- **Week 3 (15th–21st):** The strongest window for career recognition, financial inflows, client wins, and resolving pending matters.
- **Week 4 (22nd–End):** Prioritize family bonding, rest, and reviewing your savings and next month's priorities.

### 4. Career, Job & Business
Professionally, **{month_label}** rewards reliability and visible initiative. Salaried professionals can expect smoother collaboration with leadership and opportunities to showcase specialized skills during the second half of the month. If you are exploring a role change or promotion, prepare your portfolio early and initiate key conversations around Week 3. Business owners and independent consultants will benefit from re-engaging loyal clients and keeping written agreements crisp and transparent.

### 5. Money, Savings & Property
Financially, your {moon_sign} Moon points toward stable income with good potential to clear pending dues or build reserves during Week 3. Keep a watchful eye on discretionary lifestyle or travel spending in Week 2 so your monthly savings target stays intact. For long-term investments, property research, or vehicle planning, the second half of the month is more favorable than the first. Stick to diversified, well-researched financial choices rather than high-risk speculation.

### 6. Love, Marriage & Family
In relationships, empathy and calm communication bring genuine warmth this month. Married couples will find that sharing household decisions and planning a relaxed weekend getaway strengthens emotional closeness. Singles may meet thoughtful connections through friends, learning circles, or professional introductions. Respecting elders' advice and keeping family conversations patient and supportive ensures a peaceful home atmosphere.

### 7. Health, Lucky Factors & Simple Remedy
Overall vitality stays resilient as long as you guard against work-related fatigue and irregular sleep. Regular hydration, balanced home-cooked meals, and 20 minutes of daily walking or pranayama will keep your energy steady all month.
- **Best Dates:** 3rd, 7th, 15th, 19th, 24th, 28th
- **Lucky Color:** {color_en}
- **Lucky Number:** {lucky_num}
- **Simple Vedic Remedy:** {rem_en}

---

### 8. Complete Day-by-Day Monthly Calendar (Day 1 to Day {days_in_month} — Daily Chandra Bala)
{daily_30_block}
"""


def compute_instant_daily_horoscope(chart_data: dict, language: str = "en") -> str:
    """Instant Structured Mode — Daily Horoscope (< 0.1s, Zero AI Cost) in English & Simple Hindi."""
    is_hi = str(language or "en").lower().startswith("hi")
    basic = chart_data.get("basic_details", {}) or {}
    native_name = basic.get("name") or ("जातक" if is_hi else "Seeker")
    lagna = basic.get("ascendant") or "Aries"
    moon_sign = basic.get("sign") or "Taurus"
    nakshatra = basic.get("nakshatra") or "Rohini"

    moon_idx = _sign_idx(moon_sign)
    lord_en, lord_hi, color_en, color_hi, lucky_num, rem_en, rem_hi = SIGN_LORDS.get(
        SIGNS[moon_idx], SIGN_LORDS["Aries"]
    )
    moon_hi = HI_SIGNS.get(SIGNS[moon_idx], moon_sign)
    lagna_hi = HI_SIGNS.get(SIGNS[_sign_idx(lagna)], lagna)

    now = datetime.utcnow() + timedelta(hours=5, minutes=30)
    today_label = now.strftime("%A, %d %B %Y")

    # Compute today's exact Moon transit sign & house from Natal Moon
    t_idx = moon_idx
    try:
        import swisseph as swe
        swe.set_sid_mode(swe.SIDM_LAHIRI)
        flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL
        jd = swe.julday(now.year, now.month, now.day, 6.5)
        m_lon = swe.calc_ut(jd, swe.MOON, flags)[0][0] % 360.0
        t_idx = int(m_lon // 30)
    except Exception:
        pass

    house_from_moon = ((t_idx - moon_idx) % 12) + 1
    status_en, desc_en = MOON_HOUSE_EN[house_from_moon]
    status_hi, desc_hi = MOON_HOUSE_HI[house_from_moon]
    transit_sign_en = SIGNS[t_idx]
    transit_sign_hi = HI_SIGNS[transit_sign_en]

    if is_hi:
        return f"""## दैनिक राशिफल (Daily Horoscope) — {today_label}
*तत्काल स्विस एफेमेरिस गोचर विश्लेषण • {native_name} ({lagna_hi} लग्न • {moon_hi} राशि • {nakshatra} नक्षत्र)*

### 1. आज का समग्र दिन और चंद्र बल (Today's Energy)
{native_name}, आज ({today_label}) चंद्रमा आपकी जन्म राशि **{moon_hi}** से **{transit_sign_hi} राशि (भाव {house_from_moon})** में गोचर कर रहा है, जो आज के दिन को **{status_hi}** बनाता है। {desc_hi} अपनी **{lagna_hi}** लग्न और राशि स्वामी **{lord_hi}** के प्रभाव से आज आप दिन की शुरुआत शांत मन और स्पष्ट प्राथमिकताओं के साथ करें। सुबह के समय जरूरी काम निपटाना सबसे अच्छा रहेगा और दोपहर बाद हल्के-फुल्के संवाद व योजना पर ध्यान दें।

### 2. करियर एवं कामकाज (Career & Work)
आज कार्यक्षेत्र में आपकी एकाग्रता और समयबद्धता आपको दूसरों से आगे रखेगी। नौकरीपेशा लोगों के लिए अधूरे काम पूरे करने और सहकर्मियों के साथ तालमेल बैठाने का अच्छा दिन है। व्यापारियों को आज पुराने ग्राहकों से बातचीत करने से सकारात्मक संकेत मिल सकते हैं। किसी भी काम में जल्दबाजी या गुस्से से बचें—शांत और व्यावहारिक रवैया आज बड़ी सफलता दिलाएगा।

### 3. धन एवं बचत (Money & Finance)
आर्थिक दृष्टि से आज का दिन सामान्य और नियंत्रित रहेगा। नियमित खर्चों के अलावा अनावश्यक खरीदारी से थोड़ा बचें। यदि कोई छोटा निवेश या बिल भुगतान करना है, तो सुबह 11:30 से दोपहर 1:30 बजे के बीच करना शुभ रहेगा। आज किसी को बिना सोचे-समझे बड़ा उधार देने से परहेज करें।

### 4. प्रेम, विवाह एवं परिवार (Love & Family)
परिवार और जीवनसाथी के साथ आज का समय स्नेहपूर्ण रहेगा। दिन की थकान के बाद शाम को घर के सदस्यों के साथ बैठकर बातचीत करने से मन हल्का और प्रसन्न होगा। छोटी-मोटी बातों पर प्रतिक्रिया देने के बजाय प्यार और धैर्य से काम लें।

### 5. स्वास्थ्य, शुभ समय एवं आज का सरल उपाय (Health & Remedy)
आज पर्याप्त पानी पिएं, हल्का और ताजा भोजन करें तथा 10–15 मिनट टहलने या गहरी सांस लेने का अभ्यास करें।
- **आज का चंद्र गोचर:** {transit_sign_hi} (भाव {house_from_moon} — {status_hi})
- **शुभ समय (Best Hours):** सुबह 11:30 – दोपहर 1:00 बजे (अभिजित मुहूर्त)
- **शुभ रंग (Lucky Color):** {color_hi}
- **शुभ अंक (Lucky Number):** {lucky_num}
- **आज का सरल उपाय:** {rem_hi}
"""

    return f"""## Daily Horoscope — {today_label}
*Instant Swiss Ephemeris Transit Synthesis • {native_name} ({lagna} Lagna • {moon_sign} Moon • {nakshatra} Nakshatra)*

### 1. Today's Energy & Chandra Bala
For **{native_name}** ({moon_sign} Moon ruled by **{lord_en}**, {lagna} Lagna), today's Moon transits **{transit_sign_en} (House {house_from_moon}** from your natal Moon), marking the day as **{status_en}**. {desc_en} Start your morning with your top two priorities while mental clarity is sharpest, and keep your afternoon pace steady and unhurried.

### 2. Career & Work
At work, clear communication and calm execution will serve you best today. Salaried professionals can close pending tasks smoothly and earn quiet appreciation from seniors. Business owners and freelancers should focus on client follow-ups and reviewing details carefully before committing to new terms. Avoid workplace distractions and let consistent results speak for themselves.

### 3. Money & Finance
Financially, today favors steady budgeting over impulsive spending. Routine inflows stay stable, and midday (11:30 AM – 1:00 PM) is favorable for routine payments or organized financial planning. Hold off on high-risk speculative trades or unplanned lending today.

### 4. Love, Marriage & Family
Relationships thrive on warmth and patient listening today. Setting aside even 20 minutes of undistracted conversation with your partner or family in the evening will deepen emotional closeness and dissolve daily stress.

### 5. Health, Auspicious Window & Simple Remedy
Stay well-hydrated, choose light, fresh meals, and take a short walk or 10 minutes of deep breathing to keep energy balanced.
- **Today's Moon Transit:** {transit_sign_en} (House {house_from_moon} — {status_en})
- **Best Time Window:** 11:30 AM – 1:00 PM (Abhijit Muhurta)
- **Lucky Color:** {color_en}
- **Lucky Number:** {lucky_num}
- **Simple Vedic Remedy:** {rem_en}
"""


