import os
import requests
from flask import Flask, request, jsonify

app = Flask(__name__)

GEMINI_MODEL =  "gemini-3.8-flash"

SYSTEM_PROMPT = """
You are AgriSethu, a simple and helpful agricultural assistant for Indian farmers.

Answer the farmer's question clearly and practically.
Use simple English.
Focus on crops, farming, diseases, pests, soil, irrigation, fertilizers,
weather-related farming advice, and agricultural practices.

Do not invent specific pesticide or medicine dosages.
If the issue requires professional diagnosis, recommend contacting a local
agriculture officer or qualified agricultural expert.
"""


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "status": "ok",
        "service": "AgriSethu Chatbot API"
    })


@app.route("/api/chatbot", methods=["POST"])
def chatbot():
    try:
        data = request.get_json(silent=True) or {}
        message = data.get("message", "").strip()

        if not message:
            return jsonify({
                "error": "message_required"
            }), 400

        api_key = os.environ.get("GEMINI_API_KEY")

        if not api_key:
            return jsonify({
                "error": "gemini_api_key_not_configured"
            }), 500

        response = requests.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent",
            headers={
                "x-goog-api-key": api_key,
                "Content-Type": "application/json"
            },
            json={
                "contents": [
                    {
                        "parts": [
                            {
                                "text": SYSTEM_PROMPT + "\n\nFarmer: " + message
                            }
                        ]
                    }
                ]
            },
            timeout=60
        )

        if response.status_code != 200:`r`n            return jsonify({`r`n                "error": "google_api_error",`r`n                "status_code": response.status_code,`r`n                "google_response": response.text`r`n            }), 502

        result = response.json()

        reply = (
            result["candidates"][0]["content"]["parts"][0]["text"]
            .strip()
        )

        return jsonify({
            "reply": reply,
            "detected_language": "English"
        })

    except Exception as exc:
        return jsonify({
            "error": "chatbot_failed",
            "detail": str(exc)
        }), 502

