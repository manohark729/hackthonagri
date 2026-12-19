from pathlib import Path

p = Path("chatbot_endpoint.py")
s = p.read_text(encoding="utf-8")

old = '''        response = client.models.generate_content(

            model=CHAT_MODEL,

            contents=prompt,

            config={
                "system_instruction":
                    SYSTEM_PROMPT,

                "temperature": 0.7
            }
        )

        reply_text = (
            response.text or ""
        ).strip()
'''

new = '''        response = requests.post(
            "https://generativelanguage.googleapis.com/v1beta/models/" + CHAT_MODEL + ":generateContent",
            headers={
                "x-goog-api-key": api_key,
                "Content-Type": "application/json"
            },
            json={
                "systemInstruction": {
                    "parts": [{"text": SYSTEM_PROMPT}]
                },
                "contents": [
                    {"parts": [{"text": prompt}]}
                ],
                "generationConfig": {
                    "temperature": 0.7
                }
            },
            timeout=60
        )

        response.raise_for_status()
        response = response.json()

        reply_text = (
            response.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "")
        ).strip()
'''

if old not in s:
    raise SystemExit("TARGET BLOCK NOT FOUND - FILE NOT CHANGED")

p.write_text(s.replace(old, new, 1), encoding="utf-8")
print("REST PATCH APPLIED")