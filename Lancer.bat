@echo off
cd /d "%~dp0"
curl.exe --silent --fail --max-time 2 http://localhost:8765/api/status >nul 2>nul
if not errorlevel 1 (
  start "" "https://tommyaudetcontact-wq.github.io/LiveStreamMetaverse/?game=nova"
  exit /b 0
)
set "LIVE_NODE=node"
where node >nul 2>nul
if errorlevel 1 (
  set "LIVE_NODE="
  for /d %%D in ("C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.*") do if exist "%%~D\dependencies\node\bin\node.exe" set "LIVE_NODE=%%~D\dependencies\node\bin\node.exe"
)
if not defined LIVE_NODE (echo Installe Node.js 24 LTS puis relance ce fichier.& pause & exit /b 1)
if not exist node_modules\socket.io-client (call npm install --omit=dev)
if errorlevel 1 (pause & exit /b 1)
start "" "https://tommyaudetcontact-wq.github.io/LiveStreamMetaverse/?game=nova"
"%LIVE_NODE%" server.cjs
pause
