@echo off
cd /d "%~dp0"
curl.exe --silent --fail --max-time 2 http://localhost:8765/api/status >nul 2>nul
if errorlevel 1 (
  where node >nul 2>nul
  if errorlevel 1 (echo Node.js est requis. & pause & exit /b 1)
  if not exist node_modules\socket.io-client (call npm install --omit=dev)
  if errorlevel 1 (pause & exit /b 1)
  start "Metaverse - Passerelle GTA" /min cmd /c node server.cjs
)
start "" "http://localhost:8765/"
tasklist /FI "IMAGENAME eq GTAIV.exe" | find /I "GTAIV.exe" >nul
if errorlevel 1 start "" /D "%ProgramFiles(x86)%\Steam\steamapps\common\Grand Theft Auto IV\GTAIV" "%ProgramFiles(x86)%\Steam\steamapps\common\Grand Theft Auto IV\GTAIV\PlayGTAIV.exe"
echo Connecte TikFinity et Streamlabs dans la regie. Dans GTA : telephone + L ou F10.
