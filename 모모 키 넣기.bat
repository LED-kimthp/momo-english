@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is required: https://nodejs.org & pause & exit /b 1)
if not exist node_modules\@anthropic-ai\sdk call npm install --omit=dev --no-fund --no-audit
powershell -NoProfile -STA -ExecutionPolicy Bypass -File tools\key.ps1 || pause
