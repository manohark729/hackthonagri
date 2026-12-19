# AgriSethu

AgriSethu is a web-based agriculture platform designed to provide farmers with useful agricultural information and AI-powered assistance through a simple, multilingual interface.

For the full architecture, feature flows, and service boundaries, see the
[Project Flow Guide](./docs/PROJECT_FLOW.md).

## Run Locally

The active React application is in `backend\frontend`. The reliable local
commands for this checkout are:

```powershell
# Terminal 1: backend
Set-Location '.\backend'
& '.\indicf5-venv\Scripts\python.exe' -m uvicorn main:app --host 127.0.0.1 --port 8000
```

```powershell
# Terminal 2: local diagnosis API (requires GEMINI_API_KEY in backend\.env)
Set-Location '.\backend'
& '.\indicf5-venv\Scripts\python.exe' -m flask --app modal_farm_api run --host 127.0.0.1 --port 5001
```

```powershell
# Terminal 3: frontend
Set-Location '.\backend\frontend'
npm.cmd run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173/` and keep all three terminals open. Before
starting the diagnosis API, copy `backend\.env.example` to `backend\.env` and
replace `GEMINI_API_KEY` with a key from Google AI Studio. Restart the diagnosis
API after changing `.env`. Never put this key in frontend code, frontend
`.env.local`, or a chat message.

For the hosted diagnosis API, set the same key in a Modal Secret named
`gemini-api-key` and deploy `backend\modal_farm_api_deploy.py`. The
`start_project.bat` helper is also present, but it expects `backend\venv` to be
usable; this checkout's working Python environment is `backend\indicf5-venv`.

## Normal Updates

Before making changes, inspect the project state:

```bat
git status
```

Do not use `git reset --hard`, `git clean`, or delete the `frontend` directory
unless you have an intentional, backed-up reason. The active React app is in
`backend/frontend`, while older Git-tracked files may still exist in `frontend`.
Because of that layout mismatch, do not stage everything with `git add .`.
Back up the folder and stage only reviewed files until the repository layout is
reconciled.

## External Service Requirements

- Crop analysis uses a hosted Modal API.
- The separate crop-diagnosis form uses Gemini through the local Flask API
  during development and the hosted Modal Farm API in production. It requires
  `GEMINI_API_KEY`.
- Weather and market data use a hosted Modal API.
- Mandi market prices come from the Government of India's Agmarknet 2.0 API and
  show the latest reported arrival date. The current live market feed is for
  Gudimalkapur APMC, Hyderabad, Telangana; supported crops include Tomato,
  Potato, Capsicum, and Maize. Prices are wholesale values per quintal, not
  guaranteed real-time retail prices. No API key is required.
- The chatbot and its speech features use hosted services.
- Hugging Face inference can stop if its provider credits are exhausted.
- Crop result speech in Telugu and Hindi uses Azure Speech.

### Configure Telugu and Hindi Speech

Create an [Azure Speech resource](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-text-to-speech#prerequisites)
and copy its key and region from the Azure portal. Azure Speech usage may be
billable; check the current pricing and quota.

1. Copy `backend\.env.example` to `backend\.env`.
2. Set `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` in `backend\.env`.
3. Restart the backend so it loads the new settings.

Never commit `backend\.env` or paste the key into chat. The backend returns
generated audio directly and does not create empty MP3 cache files.

For production crop-result speech, create a Modal Secret named `azure-speech`
with `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`, then deploy
`backend\modal_crop_api.py`. Redeploy the frontend after changing its source.

Check the direct health endpoints:

```bat
curl.exe http://127.0.0.1:8000/
curl.exe https://musananjireddy--agrisethu-crop-ai-api.modal.run/health
curl.exe https://musananjireddy--agrisethu-farm-api-api.modal.run/health
```

## Features

- AI-powered farmer chatbot
- Crop analysis and agricultural assistance
- Weather information
- Agricultural market information
- Multilingual interface
- Voice-enabled chatbot support
- Responsive web interface

## System Overview

AgriSethu consists of a React-based frontend and separately deployed services for AI-powered functionality.

```text
AgriSethu Frontend
       |
       +---- Crop Analysis Service
       |
       +---- Weather Service
       |
       +---- Market Information
       |
       +---- AI Chatbot Backend
                    |
                    +---- Gemini AI