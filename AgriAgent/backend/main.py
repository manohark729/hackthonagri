import asyncio
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from agents.market_agent import get_market
from speech import SpeechConfigurationError, SpeechServiceError, synthesize_speech

load_dotenv(Path(__file__).with_name(".env"))

app = FastAPI(title="AgriAgent API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5176",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "AgriAgent backend is running"}


@app.get("/api/market")
def market_prices(
    commodity: str,
    state: str | None = None,
    district: str | None = None,
    market: str | None = None,
):
    try:
        return get_market(commodity, state, district, market)
    except RuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error


@app.post("/api/tts/{language}")
async def text_to_speech(language: str, text: str = Form(...)):
    language = language.lower()
    if language not in {"telugu", "hindi"}:
        raise HTTPException(status_code=400, detail="Language must be telugu or hindi.")
    if not text.strip():
        raise HTTPException(status_code=400, detail="Text is required.")

    try:
        audio = await asyncio.to_thread(synthesize_speech, text, language)
    except SpeechConfigurationError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except SpeechServiceError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error

    return Response(content=audio, media_type="audio/mpeg")


@app.post("/api/crop/analyze")
async def analyze_crop(
    file: UploadFile = File(...),
    language: str = Form("en"),
):
    image_bytes = await file.read()

    try:
        from crop_ai import analyze_crop_image
        result = analyze_crop_image(
            image_bytes=image_bytes,
            mime_type=file.content_type or "image/jpeg",
            language=language,
        )
    except (ImportError, OSError) as error:
        raise HTTPException(
            status_code=503,
            detail=f"Crop analysis service is unavailable: {error}",
        ) from error

    return {
        "message": "Crop analysis completed",
        "filename": file.filename,
        "language": language,
        "analysis": result,
    }



