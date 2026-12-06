@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (echo Installe Node.js 24 LTS puis relance ce fichier.& pause & exit /b 1)
if not exist node_modules\socket.io-client (call npm install --omit=dev)
if errorlevel 1 (pause & exit /b 1)
start "" "https://tommyaudetcontact-wq.github.io/LiveStreamMetaverse/"
node server.cjs
pause
