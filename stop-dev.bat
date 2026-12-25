@echo off
setlocal EnableDelayedExpansion

echo Stopping QuizQuest dev server (port 5173)...
echo.

set "_pids="
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":5173" ^| findstr "LISTENING"') do (
  set "_pids=!_pids! %%p"
)

if "!_pids!"=="" (
  echo No server found listening on port 5173.
) else (
  for %%i in (!_pids!) do (
    echo   stopping PID %%i
    taskkill /f /pid %%i >nul 2>&1
  )
  echo Done - the dev server has been stopped.
)

echo.
pause
