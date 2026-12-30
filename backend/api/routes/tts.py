"""
100% Free Neural Indian Voice TTS Route (powered by edge-tts).
Returns studio-quality audio/mpeg for English, Hindi, Bengali, Gujarati,
Marathi, Telugu, Kannada, Malayalam, Tamil, Punjabi & Sanskrit.
"""
import io
import re
import edge_tts
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

router = APIRouter(prefix="/api/tts", tags=["Neural TTS"])

LANG_VOICE_MAP = {
    "en": "en-IN-PrabhatNeural",
    "hi": "hi-IN-MadhurNeural",
    "bn": "bn-IN-BashkarNeural",
    "gu": "gu-IN-NiranjanNeural",
    "mr": "mr-IN-ManoharNeural",
    "te": "te-IN-MohanNeural",
    "kn": "kn-IN-GaganNeural",
    "ml": "ml-IN-MidhunNeural",
    "ta": "ta-IN-ValluvarNeural",
    "pa": "hi-IN-MadhurNeural",
    "sa": "hi-IN-MadhurNeural",
}


class TTSRequest(BaseModel):
    text: str
    lang: str = "en"


def clean_for_speech(text: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", text or "")
    txt = re.sub(r"[*#_`~]", "", txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt[:1800]


@router.get("/stream")
async def stream_neural_get(text: str, lang: str = "en"):
    return await speak_neural(TTSRequest(text=text, lang=lang))


@router.post("/speak")
async def speak_neural(req: TTSRequest):
    clean = clean_for_speech(req.text)
    if not clean:
        raise HTTPException(status_code=400, detail="Text is required")

    lang_key = (req.lang or "en").lower().split("-")[0]
    voice = LANG_VOICE_MAP.get(lang_key, "en-IN-PrabhatNeural")

    try:
        comm = edge_tts.Communicate(clean, voice, rate="+5%")

        async def audio_generator():
            async for chunk in comm.stream():
                if chunk["type"] == "audio":
                    yield chunk["data"]

        return StreamingResponse(audio_generator(), media_type="audio/mpeg")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Neural TTS error: {str(e)}")
