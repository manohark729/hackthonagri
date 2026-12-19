import os
import urllib.error
import urllib.request
from xml.sax.saxutils import escape


class SpeechConfigurationError(RuntimeError):
    pass


class SpeechServiceError(RuntimeError):
    pass


def synthesize_speech(text: str, language: str) -> bytes:
    key = os.getenv("AZURE_SPEECH_KEY")
    region = os.getenv("AZURE_SPEECH_REGION")
    if not key or not region:
        raise SpeechConfigurationError(
            "AZURE_SPEECH_KEY and AZURE_SPEECH_REGION are not configured."
        )

    voices = {
        "telugu": ("te-IN", "te-IN-ShrutiNeural"),
        "hindi": ("hi-IN", "hi-IN-SwaraNeural"),
    }
    if language not in voices:
        raise ValueError("Language must be telugu or hindi.")

    locale, voice = voices[language]
    ssml = (
        f'<speak version="1.0" xml:lang="{locale}" '
        'xmlns="http://www.w3.org/2001/10/synthesis">'
        f'<voice name="{voice}">{escape(text)}</voice>'
        "</speak>"
    )
    request = urllib.request.Request(
        f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1",
        data=ssml.encode("utf-8"),
        headers={
            "Ocp-Apim-Subscription-Key": key,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            audio = response.read()
    except urllib.error.HTTPError as error:
        provider_message = error.read().decode("utf-8", errors="replace")
        print(f"Azure Speech error {error.code}: {provider_message}")
        raise SpeechServiceError(
            f"Azure Speech returned HTTP {error.code}. Check the key, region, and quota."
        ) from error
    except urllib.error.URLError as error:
        raise SpeechServiceError(
            f"Could not connect to Azure Speech: {error.reason}"
        ) from error

    if not audio:
        raise SpeechServiceError("Azure Speech returned empty audio.")
    return audio
