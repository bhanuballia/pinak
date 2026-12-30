import os
import json
import asyncio
from fastapi import APIRouter, HTTPException, Body
from fastapi.responses import StreamingResponse
import google.generativeai as genai
from typing import Dict, Any, AsyncGenerator

router = APIRouter()

TOPICS = [
    "General Reading",
    "Finance",
    "Career",
    "Marriage Life",
    "Love Life",
    "For Students",
    "Dealing in Stocks",
    "Travel",
    "Spirituality",
    "Health",
    "Remedies"
]

def get_gemini_model():
    from dotenv import load_dotenv
    load_dotenv()
    
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is not set.")
    
    genai.configure(api_key=api_key)
    # Using 1.5 Flash for speed and token economy for massive reports
    generation_config = {
      "temperature": 0.7,
      "top_p": 0.95,
      "top_k": 40,
      "max_output_tokens": 8192,
    }
    return genai.GenerativeModel(
      model_name="gemini-3.6-flash",
      generation_config=generation_config,
    )

def _condense_chart_data(data: Dict[str, Any]) -> str:
    """Condense chart data to minimal representation to save input tokens across 11 prompts."""
    try:
        basic = data.get("basic_details", {})
        planets = data.get("planet_positions", [])
        
        context = []
        context.append(f"DOB: {basic.get('day')}/{basic.get('month')}/{basic.get('year')} {basic.get('hour')}:{basic.get('minute')}")
        context.append("Planets:")
        for p in planets:
            p_name = p.get("planet", "")
            sign = p.get("sign", "")
            house = p.get("house", "")
            nak = p.get("nakshatra", "")
            if p_name and sign:
                context.append(f"{p_name}: {sign}(H{house}) in {nak}")
                
        # Include current active dashas if available
        dasha_engine = data.get("dasha_engine", {})
        if dasha_engine:
            md = dasha_engine.get("mahadasha", "Unknown")
            ad = dasha_engine.get("antardasha", "Unknown")
            pd = dasha_engine.get("pratyantar", "Unknown")
            context.append(f"Current Dasha: {md} MD -> {ad} AD -> {pd} PD")
            
        return "\n".join(context)
    except Exception as e:
        return str(data)

async def generate_report_stream(payload: Dict[str, Any]) -> AsyncGenerator[str, None]:
    try:
        model = get_gemini_model()
        chart_data = payload.get("chart_data", {})
        report_type = payload.get("report_type", "daily") # daily, monthly, yearly
        language = str(payload.get("language", "en")).lower()
        is_hi = language.startswith("hi")
        lang_instruction = (
            "IMPORTANT LANGUAGE INSTRUCTION: Write the ENTIRE section in VERY SIMPLE, EASY-TO-READ everyday Hindi (सरल, बोलचाल की आसान हिंदी — Devanagari script) that any ordinary person can understand effortlessly. Avoid heavy Sanskritized words. Use clear, short sentences and explain any astrology term (like मुंथा, वर्षेश, मुद्धा दशा, ताजिक योग) in plain everyday Hindi.\n"
            if is_hi
            else ""
        )
        
        from datetime import datetime
        current_date_str = datetime.now().strftime("%B %d, %Y")
        
        # Calculate true astrological transits
        transit_str = ""
        try:
            from astronomy.julian import datetime_to_julian
            from charts.rashi_chart import build_rashi_chart
            
            basic = chart_data.get("basic_details", {})
            lat = float(basic.get("lat", 28.6139))
            lon = float(basic.get("lon", 77.2090))
            
            t_dt_utc = datetime.utcnow()
            t_jd_ut = datetime_to_julian(t_dt_utc)
            
            transit_chart = build_rashi_chart(t_jd_ut, lat, lon)
            transit_planets = []
            
            for h_num, h_info in transit_chart.get("houses", {}).items():
                for p in h_info.get("planets", []):
                    p_name = p.get("name")
                    sign_name = h_info.get("sign_name", "Unknown")
                    transit_planets.append(f"{p_name} in {sign_name} (House {h_num})")
                    
            if transit_planets:
                transit_str = f"\n\n**TODAY'S TRANSIT POSITIONS (GOCHAR):**\n" + ", ".join(transit_planets)
                transit_str += "\nAnalyze these transits against the natal chart."
        except Exception as e:
            print(f"[AI STREAM] Transit calculation error: {e}")
            transit_str = ""

        condensed_context = _condense_chart_data(chart_data) + transit_str
        
        # Determine prompt structure based on report type
        if report_type == "weekly":
            # Instant Structured Mode (< 0.2s, Zero AI Token Cost)
            from calculations.weekly_horoscope_engine import compute_instant_weekly_horoscope
            weekly_md = compute_instant_weekly_horoscope(chart_data, language=language)
            yield weekly_md
            return

        if report_type == "monthly":
            # Instant Structured Mode (< 0.2s, Zero AI Token Cost)
            from calculations.weekly_horoscope_engine import compute_instant_monthly_horoscope
            monthly_md = compute_instant_monthly_horoscope(chart_data, language=language)
            yield monthly_md
            return

        if report_type == "daily":
            # Instant Structured Mode (< 0.1s, Zero AI Token Cost)
            from calculations.weekly_horoscope_engine import compute_instant_daily_horoscope
            daily_md = compute_instant_daily_horoscope(chart_data, language=language)
            yield daily_md
            return
                    
        else:
            # Monthly and Yearly require massive outputs (30 to 50 pages).
            # We iterate through each topic, yielding the generated text for each.
            
            time_context = "for this Month" if report_type == "monthly" else "for this Year (month-by-month breakdown)"
            depth_instruction = (
                "Write an exhaustive, extremely detailed analysis covering 2-3 pages." 
                if report_type == "monthly" 
                else "Write an exhaustive, extremely detailed analysis spanning 4-5 pages, breaking down the predictions over different parts of the year using Tajika Varshaphala (Varsha Lagna, Muntha, Varsheshwara, Sahams, and Mudda Dasha)."
            )

            # For Yearly Horoscope, compute & stream Tajika Varshaphala (K.S. Charak framework) first
            varshaphala_context = ""
            if report_type == "yearly":
                try:
                    from calculations.varshaphala_engine import compute_tajika_varshaphala
                    vp_data = compute_tajika_varshaphala(chart_data)
                    yield vp_data["markdown_summary"] + "\n\n---\n\n"
                    varshaphala_context = f"\n\nTAJIKA VARSHAPHALA DATA (K.S. Charak System):\n{vp_data['markdown_summary']}"
                except Exception as vp_err:
                    print(f"[AI STREAM] Varshaphala calculation error: {vp_err}")

            # Exact 50-Page Tajika Varshaphala Blueprint for Yearly Horoscope
            YEARLY_50_PAGE_TOPICS = [
                "पृष्ठ 1–5: जन्म विवरण, जन्म कुंडली, लग्न एवं चंद्र नक्षत्र" if is_hi else "Pages 1–5: Birth Details, Natal Chart, Lagna & Moon Nakshatra",
                "पृष्ठ 6–10: वर्षप्रवेश, वर्ष लग्न, मुंथा एवं मुंथेश फल" if is_hi else "Pages 6–10: Varshapravesha, Varsha Lagna, Muntha & Muntha Lord",
                "पृष्ठ 11–15: वर्षेश (Varsheshwara), पंचाधिकारी एवं ग्रह बल" if is_hi else "Pages 11–15: Varsheshwara, Panchadhikari & Planetary Strengths (Panchavargiya Bala)",
                "पृष्ठ 16–20: ताजिक योग, दृष्टि, इत्थशाल एवं ईशराफ योग" if is_hi else "Pages 16–20: Tajika Yogas, Aspects, Ithasala & Ishrafa",
                "पृष्ठ 21–25: विंशोत्तरी दशा एवं वार्षिक मुद्धा दशा" if is_hi else "Pages 21–25: Vimshottari Dasha & Annual Mudda Dasha",
                "पृष्ठ 26–30: करियर, नौकरी एवं व्यापार फल" if is_hi else "Pages 26–30: Career, Employment & Business",
                "पृष्ठ 31–34: धन, आय, बचत एवं संपत्ति योग" if is_hi else "Pages 31–34: Wealth, Income, Savings & Property",
                "पृष्ठ 35–38: विवाह, प्रेम संबंध एवं पारिवारिक सुख" if is_hi else "Pages 35–38: Marriage, Relationships & Family",
                "पृष्ठ 39–41: शिक्षा, यात्रा एवं स्थान परिवर्तन" if is_hi else "Pages 39–41: Education, Travel & Relocation",
                "पृष्ठ 42–44: स्वास्थ्य एवं मानसिक शांति" if is_hi else "Pages 42–44: Health & Wellbeing Tendencies",
                "पृष्ठ 45–48: महीने-दर-महीने वार्षिक भविष्यफल (सभी 12 महीने)" if is_hi else "Pages 45–48: Month-by-Month Annual Predictions (All 12 Months)",
                "पृष्ठ 49–50: सरल उपाय, शुभ समय एवं अंतिम सारांश" if is_hi else "Pages 49–50: Remedies, Favourable Periods & Final Summary",
            ]
            active_topics = YEARLY_50_PAGE_TOPICS if report_type == "yearly" else TOPICS

            # Configure REST transport once (avoids Windows IPv6 gRPC 503 End of TCP stream)
            api_key = os.getenv("GEMINI_API_KEY")
            if api_key:
                genai.configure(api_key=api_key, transport="rest")
            candidate_models = ["gemini-3.1-flash-lite", "gemini-2.5-flash", "gemini-2.5-flash-lite"]

            async def _generate_single_topic(topic: str) -> str:
                topic_prompt = (
                    f"You are an expert Vedic Astrologer writing a comprehensive {report_type.capitalize()} Report.\n"
                    f"{lang_instruction}"
                    f"Today's date is {current_date_str}. Please base your predictions relative to this current date.\n"
                    f"Critically analyze the current transits (Gochar) against the native's birth chart and current Dashas.\n"
                    f"Write the section specifically for: **{topic}** {time_context}.\n"
                    f"{depth_instruction}\n"
                    f"Use Markdown formatting with headings (e.g., `## {topic}`). Include precise astrological reasoning referencing specific transits"
                    f"{' and Tajika Varshaphala factors (Muntha, Varsheshwara, Sahams, Mudda Dasha)' if report_type == 'yearly' else ''}.\n\n"
                    f"Native's condensed chart & Transits:\n{condensed_context}{varshaphala_context}"
                )
                for m_name in candidate_models:
                    for attempt in range(2):
                        try:
                            m_inst = genai.GenerativeModel(m_name)
                            response = await asyncio.to_thread(m_inst.generate_content, topic_prompt, stream=False)
                            txt = getattr(response, "text", None)
                            if txt and txt.strip():
                                return txt
                        except Exception as stream_err:
                            print(f"[AI STREAM] {m_name} attempt {attempt + 1} failed for '{topic}': {stream_err}")
                            await asyncio.sleep(1.2 * (attempt + 1))
                return f"\n\n## {topic}\n*(Section temporarily unavailable due to high AI demand — please retry in a moment.)*\n"

            # Run in parallel batches of 3 (~3x faster than sequential 1-by-1)
            batch_size = 3
            yielded_any = False
            for start_idx in range(0, len(active_topics), batch_size):
                batch = active_topics[start_idx:start_idx + batch_size]
                results = await asyncio.gather(*[_generate_single_topic(t) for t in batch])
                for txt in results:
                    if yielded_any:
                        yield "\n\n---\n\n"
                    yield txt
                    yielded_any = True
                    await asyncio.sleep(0.01)

            yield "\n\n**Report Generation Complete.**"
            
    except Exception as e:
        import traceback
        print(f"[AI STREAM ERROR]: {traceback.format_exc()}")
        yield f"\n\n**Error during generation:** {str(e)}"

@router.post("/stream")
async def stream_horoscope_report(payload: Dict[str, Any] = Body(...)):
    """
    Expects payload: { "chart_data": {...}, "report_type": "daily" | "monthly" | "yearly" }
    """
    return StreamingResponse(generate_report_stream(payload), media_type="text/plain")
