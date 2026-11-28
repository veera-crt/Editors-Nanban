@echo off
setlocal enabledelayedexpansion
echo =========================================
echo   Editors Nanban - Windows Auto Setup
echo =========================================

call :RefreshPath

set "NEED_TOOLS=0"
where python >nul 2>&1 || set "NEED_TOOLS=1"
where node >nul 2>&1 || set "NEED_TOOLS=1"
where ffmpeg >nul 2>&1 || set "NEED_TOOLS=1"

if "%NEED_TOOLS%"=="1" call :InstallMissingTools

where python >nul 2>&1
if errorlevel 1 (
    echo Error: Python is still not found in PATH. Please close and re-run start.bat.
    if /i not "%~1"=="--no-pause" pause
    exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
    echo Error: Node.js is still not found in PATH. Please close and re-run start.bat.
    if /i not "%~1"=="--no-pause" pause
    exit /b 1
)

where ffmpeg >nul 2>&1
if errorlevel 1 (
    echo Warning: FFmpeg not found in PATH yet. MP3 conversion and clip trimming need FFmpeg.
)

if not exist "%~dp0backend\venv" (
    echo -^> Creating Python virtual environment...
    cd /d "%~dp0backend"
    python -m venv venv
)

echo -^> Installing/updating Python packages...
cd /d "%~dp0backend"
call venv\Scripts\activate.bat
python -m pip install --upgrade pip --quiet
pip install -r requirements.txt --quiet

if not exist "%~dp0frontend\node_modules" (
    echo -^> Installing frontend packages...
    cd /d "%~dp0frontend"
    call npm install --loglevel=error
)

echo.
echo Setup complete!
if /i not "%~1"=="--no-pause" pause
exit /b 0

:InstallMissingTools
where winget >nul 2>&1
if not errorlevel 1 goto :UseWinget

where choco >nul 2>&1
if not errorlevel 1 goto :UseChoco

echo -^> winget not found. Installing App Installer ^(winget^) automatically...
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $p = Join-Path $env:TEMP 'winget.msixbundle'; Invoke-WebRequest -Uri 'https://aka.ms/getwinget' -OutFile $p -UseBasicParsing; Add-AppxPackage -Path $p -ErrorAction Stop; Remove-Item $p -Force } catch { exit 1 }"
call :RefreshPath

where winget >nul 2>&1
if not errorlevel 1 goto :UseWinget

echo -^> winget unavailable. Installing Chocolatey package manager...
echo    May prompt for Administrator permission.
powershell -NoProfile -ExecutionPolicy Bypass -Command "Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))"
call :RefreshPath

where choco >nul 2>&1
if not errorlevel 1 goto :UseChoco

echo Error: Could not install winget or Chocolatey automatically.
echo Please install Python, Node.js, and FFmpeg manually. See windows\README.md.
exit /b 1

:UseWinget
where python >nul 2>&1 || (
    echo -^> Installing Python 3.12 via winget...
    winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
)
where node >nul 2>&1 || (
    echo -^> Installing Node.js LTS via winget...
    winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
)
where ffmpeg >nul 2>&1 || (
    echo -^> Installing FFmpeg via winget...
    winget install -e --id Gyan.FFmpeg --accept-package-agreements --accept-source-agreements
)
call :RefreshPath
exit /b 0

:UseChoco
where python >nul 2>&1 || choco install -y python
where node >nul 2>&1 || choco install -y nodejs-lts
where ffmpeg >nul 2>&1 || choco install -y ffmpeg
call :RefreshPath
exit /b 0

:RefreshPath
for /f "delims=" %%P in ('powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')" 2^>nul') do set "PATH=%%P"
exit /b 0
