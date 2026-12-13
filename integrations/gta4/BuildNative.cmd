@echo off
call "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars32.bat" >nul
if errorlevel 1 exit /b 1
cl.exe /nologo /LD /MT /O2 /EHsc /Fo"%~dp0build\GtaLiveFootRoute.Native.obj" "%~dp0src\GtaLiveFootRoute.Native.cpp" /link /DEF:"%~dp0src\GtaLiveFootRoute.Native.def" /OUT:"%~dp0build\GtaLiveFootRoute.Native.dll" /IMPLIB:"%~dp0build\GtaLiveFootRoute.Native.lib"
