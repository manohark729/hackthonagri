@echo off
setlocal

cd /d "%~dp0"

start "AgriSethu Backend" cmd /k cd /d "%~dp0backend" ^&^& "%~dp0backend\venv\Scripts\python.exe" -m uvicorn main:app --host 127.0.0.1 --port 8000
start "AgriSethu Frontend" cmd /k cd /d "%~dp0backend\frontend" ^&^& npm run dev -- --host 127.0.0.1

timeout /t 4 /nobreak >nul
start "" "http://127.0.0.1:5173/"
