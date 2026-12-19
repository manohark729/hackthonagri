# AgriSethu Project Flow Guide

**Reviewed:** 19 December 2026  
**Purpose:** Explain the active application, its service boundaries, local run
steps, and where each feature gets its data.

## 1. Project at a glance

AgriSethu is a multilingual React application backed by several services rather
than one all-in-one server. The browser hosts the dashboard. Crop analysis,
weather, and the chatbot use hosted services; local FastAPI serves market prices
and local Flask serves Gemini crop diagnosis during development.

The active frontend is `backend/frontend`. The active local API entry point is
`backend/main.py`. There are also older backups, duplicated nested agent/service
folders, a bundled 2024 market CSV, and alternate chatbot handlers; they are
not the main paths used by the current dashboard.

## 2. System architecture

![AgriSethu system architecture](images/system-architecture.svg)

The important development/production difference is market routing:

| Feature | Local development | Deployed site |
|---|---|---|
| Market prices | Vite frontend -> local FastAPI `127.0.0.1:8000/api/market` -> Agmarknet 2.0 | Frontend -> hosted Modal Farm API `/market` -> Agmarknet 2.0 |
| Weather | Frontend -> hosted Modal Farm API `/weather` | Frontend -> hosted Modal Farm API `/weather` |
| Crop diagnosis | Vite `/farm-api/diagnose` proxy -> local Flask `127.0.0.1:5001/diagnose` -> Gemini; uploaded photos also get an optional hosted Hugging Face cross-check | Frontend -> hosted Modal Farm API `/diagnose` -> Gemini; uploaded photos also get an optional hosted Hugging Face cross-check |
| Crop image cross-check | Frontend -> hosted Modal Crop API `/api/crop/analyze` -> AgroMind NFNet + Qwen3-VL | Same hosted Modal Crop API |
| Crop-result speech | Frontend -> hosted Modal Crop API `/api/tts/{language}` | Same hosted Modal Crop API |
| Farmer chatbot | Embedded hosted Vercel chatbot page | Same hosted Vercel chatbot page |

Running the local commands below does **not** start the hosted Modal or chatbot
services. The relevant external services must be reachable.

## 3. End-to-end feature flows

![AgriSethu feature request flows](images/feature-flow.svg)

### Weather

1. The user selects **Weather**.
2. The browser asks for location permission and obtains latitude/longitude.
3. `backend/frontend/src/services/farmApi.js` calls the hosted farm API at
   `/weather?lat=...&lon=...`.
4. The farm service calls `agents.weather_agent.get_weather`.
5. The weather agent requests current conditions and a forecast from OpenWeather.
   The forecast contains up to eight returned intervals.
6. If OpenWeather fails and coordinates are available, the agent falls back to
   NASA POWER. The dashboard renders the returned location and weather metrics.

If location permission is denied or unavailable, the UI shows an error rather
than silently substituting a fixed city. The NASA fallback currently requests a
fixed date range in `services/weather_api.py`, so it should not be treated as
real-time data.

### Market prices

1. The user selects **Market Prices**. The default crop/state are Tomato and
   Telangana; crop analysis can update the crop, including mapping
   `Pepper_bell` to Agmarknet's `Capsicum`.
2. In Vite development, `farmApi.js` sends the request to local FastAPI
   `/api/market`. In production, it sends the request to the hosted Modal Farm
   API `/market`.
3. `agents/market_agent.py` calls `services/mandi_api.py`.
4. The service queries Agmarknet 2.0's public last-week price endpoint for
   Gudimalkapur APMC (Hyderabad, Telangana), skips non-numeric `NR` values, and
   normalizes the date/price rows.
5. The summary uses the latest date actually reported by the source, then
   calculates the returned average, minimum, maximum, and trend. The UI shows
   the market, values per quintal, report date, and source.

The current market configuration is for **Gudimalkapur APMC, Hyderabad,
Telangana**. Commodity IDs supported by the service are Tomato, Potato,
Capsicum, and Maize; a supported commodity may still have no report for a given
week. The bundled
[`telangana_mandi_prices_2024-09-30.csv`](../backend/data/telangana_mandi_prices_2024-09-30.csv)
is legacy data and is not used as a fallback by the current service.

The date displayed is the latest **source-reported market date**, not the
computer's calendar date. Reports can arrive after the trading day or be absent
for a day. For example, on 14 December 2026 the app had a report dated
12 December 2026. Do not replace it with today's date unless the source returns
data for today.

### Structured crop diagnosis

The diagnosis form sends crop, growth stage, symptoms, recent weather,
recent sprays, and an optional photo/audio report to `/diagnose`. Gemini returns
ranked `top_hypotheses`, qualitative `confidence_notes`, low-risk
`cultural_actions`, `label_verification_questions`, and
`escalate_to_ext_officer`, along with photo-quality and follow-up fields. When
the farmer leaves the crop name blank, Gemini also attempts photo-based crop
identification and returns `crop_identification_confidence`. Low, medium, or
unclear identification pauses crop-specific hypotheses and asks the farmer to
confirm the crop or provide a whole-plant photo.
the crop field is free text rather than a fixed menu, so farmers can provide
less-common crop names. Gemini may offer a tentative crop guess from a detached
leaf only when its features are distinctive; it must ask the farmer to confirm.
This guess is not treated as confirmed for pesticide matching. Gemini assesses
the supplied crop, symptoms, and image; this is not a guarantee of correct
identification for every variety or photo.

The vision instructions require blur/lighting issues to be reported and prevent
a single-leaf close-up from being used to guess a systemic or field-wide cause
without broader context. For a clear photo, confirmed crop, and high-confidence
specific top cause, the backend can return up to three exact crop-and-target
active-ingredient/formulation entries from its curated subset of the CIBRC
[Major Uses of Pesticides](https://ppqs.gov.in/divisions/cib-rc/major-uses-of-pesticides)
tables dated 30 September 2026. The initial lookup covers selected pest and
disease targets for rice/paddy, cotton, maize, chilli, red gram/pigeon pea,
soybean, groundnut, and tomato. It is not complete coverage for every target
or crop. A missing exact match means no product is suggested; the model cannot
fill gaps by guessing. For rice brown planthopper, the shortlist includes three
exact registered uses and marks the option with the shortest listed pre-harvest
interval first. This is a harvest-timing criterion, not evidence that the option
is more effective. Other crop-target pairs may have only one curated match and
are not efficacy-ranked. The interface displays each available CIBRC waiting
period; farmers must not use a product if its waiting period exceeds the time
remaining before harvest. Doses, brands, and mixing instructions are not returned.
Rice false-smut matches include three CIBRC uses with listed pre-harvest
intervals of 10, 21, and 22 days (fungicide-table pages 89, 9, and 63,
respectively). A distinctive visible sign may be shown as a tentative
hypothesis when broader field context is missing, but no pesticide matches are
shown until the crop, diagnosis, photo, and context gates pass. If a separate
expert-review flag is raised after those gates pass, the exact matches may be
shown as reference only, with an explicit instruction to confirm need and
timing with an agriculture officer before spraying. The expandable
fertilizer-versus-crop-protection text is general reference material, not a
personalized pesticide result.

The CIBRC table is guidance, not a substitute for the product's current local
label. Farmers must verify that the label names the exact crop and target and
confirm harvest and re-entry intervals with an agriculture officer. Results
also link to the [PPQS registered-products page](https://ppqs.gov.in/divisions/cib-rc/registered-products)
and [PPQS IPM crop packages](https://ppqs.gov.in/ipm-package). Nearby retailer
stock is **not integrated**: this project currently has no pesticide-shop
inventory API, and it does not request GPS for stock lookup. The retailer API
URL, response format, and authentication details are needed before that
feature can be connected. The separate Qwen image-explanation prompt uses the
same photo and label-safety guardrails.

### Supplemental crop-image endpoint

The active diagnosis form in `backend/frontend/src/App.jsx` sends the report,
crop details, and optional photo to the farm API `/diagnose` endpoint. When a
photo is selected, it also starts an optional request to hosted
`/api/crop/analyze`. The response is passed to Gemini as a weak classifier hint;
the form still uses Gemini's contextual, structured diagnosis as the primary
answer. If the Hugging Face service is unavailable or takes longer than 45
seconds, Gemini proceeds without that hint. The page tells farmers when the
cross-check was included or unavailable and discloses that the photo is sent to
both model services.

The Hugging Face cross-check runs AgroMind NFNet and Qwen3-VL. AgroMind has a
fixed list of 88 classes covering about 20 crop types, not every crop, and its
softmax scores are uncalibrated. Gemini is instructed to treat all of this
output as fallible, never override the farmer's stated crop, and ask for
confirmation when evidence conflicts. The cross-check does not replace the
farmer's context or the photo-quality, whole-plant, and pesticide-safety gates.
The endpoint does **not** use PlantVillage ViT. The `/diagnose` path uses
Gemini 3.5 Flash Lite, with Gemini 3.1 Flash Lite as fallback for an
unavailable, overloaded, timed-out, or rate-limited primary model.

`backend/main.py` also contains a local `/api/crop/analyze` route, with the
model import delayed until that route is called. The local form's primary
diagnosis remains `/diagnose`; its optional cross-check uses the hosted Modal
Crop API.

### Speech

- Voice input uses the browser's Web Speech API (browser support required).
- English crop-result speech uses the browser's Web Speech API.
- Telugu and Hindi speech requests go to Modal `/api/tts/telugu` or
  `/api/tts/hindi`; the speech service uses Azure neural voices and returns
  MP3 audio.
- If hosted speech fails, the frontend attempts browser speech synthesis as a
  fallback.

The local FastAPI app also defines `/api/tts/{language}`, but the current
frontend's `CROP_AI_API_URL` points to Modal rather than localhost.

### Farmer chatbot

The dashboard opens a hosted page in an iframe:
`https://agri-agent-chatbot-api.vercel.app/?lang=en|te|hi`. The selected
language is passed as a query parameter. The current dashboard does not call
the local chatbot Python files directly. The repository has alternate Vercel
chatbot handlers that use `GEMINI_API_KEY`; treat them as separate deployment
sources unless the iframe URL is changed.

## 4. Main entry points and routes

| Path | Role |
|---|---|
| `backend/frontend/src/main.jsx` | Mounts the React application. |
| `backend/frontend/src/App.jsx` | Dashboard state, feature actions, crop flow, speech controls, and rendering. |
| `backend/frontend/src/services/farmApi.js` | Chooses local-vs-hosted market URL and calls hosted weather API. |
| `backend/main.py` | Local FastAPI app: `/`, `/api/market`, `/api/crop/analyze`, `/api/tts/{language}`. |
| `backend/modal_farm_api_deploy.py` | Deploys the hosted weather/market service. |
| `backend/modal_crop_api.py` | Deploys crop analysis and crop-result TTS routes. |
| `backend/agents/weather_agent.py` | OpenWeather-first / NASA POWER fallback orchestration. |
| `backend/agents/market_agent.py` | Market service adapter and source metadata. |
| `backend/services/weather_api.py` | OpenWeather and NASA POWER HTTP calls. |
| `backend/services/mandi_api.py` | Agmarknet query, normalization, date selection, and price summary. |
| `backend/crop_ai.py` | Plant-image check, AgroMind prediction, explanation, and formatting. |
| `backend/speech.py` | Azure Speech request and error handling. |

The Vite config also contains a `/farm-api` proxy to port 5001, and
`modal_farm_api.py` can run as a Flask service on that port. The current
`farmApi.js` market development path instead uses the FastAPI route on port
8000.

## 5. Configuration and secret boundaries

Never put secret values in frontend source, documentation, or `.env.example`.
Use local `backend/.env` for supported local settings and Modal/Vercel secrets
for hosted deployments.

| Secret name | Used by | Purpose |
|---|---|---|
| `OPENWEATHER_API_KEY` | Farm service; Modal Secret named `openweather` | OpenWeather current conditions and forecast. |
| `HF_TOKEN` | Crop service; Modal Secret named `hf-token` | Hugging Face model access and Qwen inference. |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Speech service; Modal Secret named `azure-speech` | Telugu/Hindi neural speech. |
| `GEMINI_API_KEY` | Local `backend/.env`; hosted farm service uses Modal Secret `gemini-api-key` | `/diagnose` ranked crop diagnosis; also used by alternate Vercel chatbot handlers. |

The current Agmarknet endpoint does not require `DATA_GOV_API_KEY`. The local
`.env.example` documents Gemini and Azure Speech settings; weather credentials
belong in the farm service's secret configuration. Keep secrets out of frontend
environment files and source control. No secret values are included in this
guide.

## 6. Run locally (PowerShell)

Open three terminals from the repository root and leave them running.

**Terminal 1 — backend**

```powershell
Set-Location '.\backend'
& '.\indicf5-venv\Scripts\python.exe' -m uvicorn main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — Gemini diagnosis API**

Copy `backend\.env.example` to `backend\.env`, set a real `GEMINI_API_KEY`,
then start Flask:

```powershell
Set-Location '.\backend'
& '.\indicf5-venv\Scripts\python.exe' -m flask --app modal_farm_api run --host 127.0.0.1 --port 5001
```

Keep the key only in `backend\.env`; restart this process after changing it.
For production, configure the Modal Secret `gemini-api-key` instead.

**Terminal 3 — frontend**

```powershell
Set-Location '.\backend\frontend'
npm.cmd run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173/`. The backend health/root endpoint is
`http://127.0.0.1:8000/`. The `indicf5-venv` interpreter is the working
environment in this checkout; the convenience `start_project.bat` currently
points to `backend\venv`, which may be stale on this machine.

**Focused checks**

```powershell
Set-Location '.\backend'
& '.\indicf5-venv\Scripts\python.exe' -m unittest discover -s tests -p test_mandi_api.py

Set-Location '.\frontend'
npm.cmd run build
```

Run the backend test command from `backend`; run the frontend build command
from `backend\frontend`.

## 7. Deployment topology and status

- The frontend is a Vite/React build (`npm run build`, output `dist`) deployed
  separately from the service backends.
- The farm API and crop API are separate Modal apps with separate secrets and
  deployment definitions.
- The chatbot is a separately hosted Vercel iframe.
- Local development uses the updated Agmarknet market service. As of this
  review, the currently hosted farm endpoint still returned the old 2024 CSV
  response, so production needs the farm API redeployed before it uses the new
  market feed.

Changing local files does not update Modal or Vercel deployments automatically.

## 8. Legacy and troubleshooting notes

- Follow `backend/frontend/src/App.jsx`, not the `App_backup_*.jsx` files.
- The root `backend/agents` and `backend/services` modules are the active imports;
  nested duplicate `agents/agents` and `services/services` copies are not used
  by the current app entry points.
- `backend/IndicF5` is a vendored speech-model project. The current crop-result
  speech path uses Azure Speech or browser speech synthesis instead.
- If market data is empty, the source may have no numeric report for that
  commodity/week; `NR` is intentionally not displayed as a price.
- If a local market request fails, check that both local terminals are running
  and that the machine can reach `api.agmarknet.gov.in`.
- If weather fails, check browser location permission and the hosted farm API.
  If crop analysis or hosted speech fails, check the Modal service and its
  configured Hugging Face/Azure secrets.
- A prior Vite log contained a React render exception for an object child. It
  was not reproduced during the final market-flow check; if it recurs, capture
  the exact interaction and response data to trace it separately.
