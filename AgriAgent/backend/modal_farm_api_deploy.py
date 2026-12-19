import modal

app = modal.App("agrisethu-farm-api")

image = (
    modal.Image.debian_slim(python_version="3.12")
    .uv_pip_install(
        "Flask==3.0.3",
        "requests==2.32.3",
        "python-dotenv==1.0.1",
        "google-genai",
        "pydantic",
        "fastapi",
    )
    .add_local_python_source(
        "agents",
        "services",
    )
    .add_local_file(
        "backend/modal_farm_api.py",
        "/root/modal_farm_api.py",
    )
)

@app.function(
    image=image,
    timeout=120,
    memory=1024,
    secrets=[
        modal.Secret.from_name("openweather"),
        modal.Secret.from_name("gemini-api-key"),
    ],
)
@modal.asgi_app()
def api():
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.middleware.wsgi import WSGIMiddleware
    from modal_farm_api import app as flask_app

    web_app = FastAPI(title="AgriSethu Farm API")

    web_app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "https://agri-sethu.vercel.app",
            "http://localhost:5173",
            "http://localhost:5174",
            "http://localhost:5176",
            "http://127.0.0.1:5173",
            "http://127.0.0.1:5174",
            "http://127.0.0.1:5176",
        ],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @web_app.get("/health")
    def health():
        return {"status": "ok", "service": "AgriSethu Weather + Market"}

    web_app.mount("/", WSGIMiddleware(flask_app))
    return web_app
