import asyncio

import modal
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

app = modal.App("agrisethu-crop-ai")

image = (
    modal.Image.debian_slim(python_version="3.12")
    .uv_pip_install(
        "torch==2.10.0",
        "torchvision==0.25.0",
        "timm",
        "Pillow",
        "safetensors",
        "huggingface-hub",
        "openai",
        "fastapi",
        "python-multipart",
    )
    .add_local_python_source(
        "crop_ai",
        "display_names",
        "language_labels",
        "speech",
    )
)

@app.function(
    image=image,
    timeout=300,
    memory=4096,
    secrets=[
        modal.Secret.from_name("hf-token"),
        modal.Secret.from_name("azure-speech"),
    ],
)
@modal.asgi_app()
def api():
    web_app = FastAPI(title="AgriSethu Crop AI")

    web_app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @web_app.get("/health")
    def health():
        return {
            "status": "ok",
            "service": "AgriSethu Crop AI",
        }

    @web_app.post("/api/crop/analyze")
    async def analyze_crop(
        file: UploadFile = File(...),
        language: str = Form("en"),
    ):
        from crop_ai import analyze_crop_image

        image_bytes = await file.read()

        result = analyze_crop_image(
            image_bytes=image_bytes,
            mime_type=file.content_type or "image/jpeg",
            language=language,
        )

        return {
            "message": "Crop analysis completed",
            "filename": file.filename,
            "language": language,
            "analysis": result,
        }

    @web_app.post("/api/tts/{language}")
    async def text_to_speech(language: str, text: str = Form(...)):
        from speech import (
            SpeechConfigurationError,
            SpeechServiceError,
            synthesize_speech,
        )

        language = language.lower()
        if language not in {"telugu", "hindi"}:
            raise HTTPException(
                status_code=400,
                detail="Language must be telugu or hindi.",
            )
        if not text.strip():
            raise HTTPException(status_code=400, detail="Text is required.")

        try:
            audio = await asyncio.to_thread(synthesize_speech, text, language)
        except SpeechConfigurationError as error:
            raise HTTPException(status_code=503, detail=str(error)) from error
        except SpeechServiceError as error:
            raise HTTPException(status_code=502, detail=str(error)) from error

        return Response(content=audio, media_type="audio/mpeg")

    return web_app


