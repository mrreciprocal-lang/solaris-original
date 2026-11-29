@echo off
cd /d "%~dp0"
echo Open http://127.0.0.1:8765 in your browser. Ctrl+C stops the local server.
where py >nul 2>nul
if errorlevel 1 (
    python -m http.server 8765 --bind 127.0.0.1
) else (
    py -m http.server 8765 --bind 127.0.0.1
)
