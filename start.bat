@echo off
title PandaSpeak AI - AI-Powered English Learning
echo ========================================================
echo    PandaSpeak AI - Duolingo-Inspired English Learning
echo    Mascot: Bao the Panda ^| AI Coach ^& Writing Assistant
echo ========================================================
echo.

set "PATH=%~dp0.tools\node-v20.18.1-win-x64;%PATH%"

REM Terminate any stale node processes on port 3001 to ensure clean startup
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3001 ^| findstr LISTENING') do taskkill /F /PID %%a >nul 2>&1

echo Starting PandaSpeak AI server...
start http://localhost:3001
node node_modules\tsx\dist\cli.mjs server\index.ts
pause
