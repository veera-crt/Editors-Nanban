@echo off
title Editors Nanban
echo =========================================
echo         Starting Editors Nanban
echo =========================================

:: Refresh PATH from Registry so any recently installed tools are available
for /f "delims=" %%P in ('powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')" 2^>nul') do set "PATH=%%P"

if not exist "%~dp0backend\venv" (
    echo First-time launch detected. Running automatic setup...
    call "%~dp0setup.bat" --no-pause
    if errorlevel 1 (
        echo Setup failed. Check the messages above.
        pause
        exit /b 1
    )
)

if not exist "%~dp0frontend\node_modules" (
    echo Installing frontend packages...
    call "%~dp0setup.bat" --no-pause
    if errorlevel 1 (
        echo Setup failed. Check the messages above.
        pause
        exit /b 1
    )
)

:: Re-refresh PATH in case setup.bat just installed Python/Node/FFmpeg
for /f "delims=" %%P in ('powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')" 2^>nul') do set "PATH=%%P"

:: Free leftover processes on ports 8000 / 5173 if any
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":8000 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":5173 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1

echo -^> Starting Editors Nanban backend...
pushd "%~dp0backend"
start /min "Editors Nanban - Backend" cmd /c "call venv\Scripts\activate.bat && uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"
popd

echo -^> Starting Editors Nanban frontend...
pushd "%~dp0frontend"
start /min "Editors Nanban - Frontend" cmd /c "npm run dev -- --port 5173"
popd

echo -^> Waiting for app to start...
powershell -NoProfile -Command "for ($i=0; $i -lt 30; $i++) { try { $r = Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 1; if ($r.StatusCode -eq 200) { break } } catch {}; Start-Sleep -Milliseconds 500 }"

start http://localhost:5173

echo.
echo [OK] Editors Nanban is running at: http://localhost:5173
echo      Keep this window open while using the app.
echo      Press any key here to stop Editors Nanban...
pause >nul

echo.
echo Stopping Editors Nanban...
taskkill /FI "WINDOWTITLE eq Editors Nanban - Backend*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Editors Nanban - Frontend*" /T /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":8000 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":5173 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
echo Stopped.
