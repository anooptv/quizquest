@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo ==========================================
echo    QuizQuest Kids - local test launcher
echo    (frontend + backend API in one server)
echo ==========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not on PATH. Install Node 20+ first.
  pause
  exit /b 1
)

where curl >nul 2>nul
if errorlevel 1 (
  echo [ERROR] curl.exe not found - it is needed to check the server.
  pause
  exit /b 1
)

if exist node_modules (
  echo [1/3] Dependencies found.
) else (
  echo [1/3] Installing dependencies first, please wait...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

if exist .env.local (
  echo [2/3] .env.local found.
) else (
  echo [2/3] Creating .env.local from .env.example...
  copy /y .env.example .env.local >nul
)

REM Reuse a server that is already running on the port?
curl -s -o nul http://localhost:5173/api/health
if not errorlevel 1 (
  echo [3/3] A server is already running on port 5173 - reusing it.
  goto :open
)

echo [3/3] Starting dev server in a new window...
start "QuizQuest Dev Server" cmd /k "npm run dev"

set /a _tries=0
:wait
ping -n 2 127.0.0.1 >nul
set /a _tries+=1
curl -s -o nul http://localhost:5173/api/health
if not errorlevel 1 goto :ready
if %_tries% lss 45 goto :wait

echo.
echo [ERROR] Server did not start within 45 seconds.
echo         Check the "QuizQuest Dev Server" window for errors.
pause
exit /b 1

:ready
echo.
echo Server is ready!

:open
echo.
echo   App:       http://localhost:5173
echo   Login:     http://localhost:5173/login
echo   Register:  http://localhost:5173/register
echo   Admin:     http://localhost:5173/admin
echo.
echo   Superadmin login:  admin@quizquest.dev / Admin123!
echo.
echo   Stop: close the "QuizQuest Dev Server" window
echo         or run stop-dev.bat
echo.
start "" "http://localhost:5173"
exit /b 0
