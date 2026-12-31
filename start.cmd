@echo off
rem Opens the app in the default browser and this folder in VS Code.
cd /d "%~dp0"
start "" "%~dp0index.html"
where code >nul 2>nul
if not errorlevel 1 (
  call code .
  exit /b
)
if exist "%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe" (
  start "" "%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe" .
  exit /b
)
if exist "%ProgramFiles%\Microsoft VS Code\Code.exe" (
  start "" "%ProgramFiles%\Microsoft VS Code\Code.exe" .
  exit /b
)
echo VS Code was not found. Open VS Code and choose File, Open Folder: %~dp0
pause
