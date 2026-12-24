@echo off
setlocal EnableExtensions
title BriefReady launcher
cd /d "%~dp0"

echo.
echo   BriefReady - starting up
echo   ------------------------

rem ---------- Install Node.js and Python automatically if missing ----------
call :ensure_node || (pause & exit /b 1)
call :ensure_python || (pause & exit /b 1)
echo [ok] Node.js and Python found.

rem ---------- API (FastAPI + Gemini) ----------
if not exist "services\api\.env" (
  copy /y "services\api\.env.example" "services\api\.env" >nul
  echo [i] Created services\api\.env
  echo     Open it, paste your Gemini key after GEMINI_API_KEY=, save and close Notepad to continue.
  echo     ^(Without a key the app still works using its built-in rules.^)
  notepad "services\api\.env"
)

set "PY=services\api\.venv\Scripts\python.exe"
rem A .venv copied from another PC (or left by an uninstalled Python) cannot run: rebuild it.
if exist "%PY%" (
  "%PY%" -c "import sys" >nul 2>nul || (
    echo [i] The Python environment is from another PC. Rebuilding it...
    rmdir /s /q "services\api\.venv"
  )
)
if not exist "%PY%" (
  echo [1/3] Creating the Python environment ^(first run only^)...
  "%PYEXE%" -m venv "services\api\.venv" || (echo [!] Could not create the Python environment. & pause & exit /b 1)
)
rem Install packages whenever any of them is missing, not only on the first run.
"%PY%" -c "import fastapi, uvicorn, httpx, importlib.util as u; assert u.find_spec('multipart') or u.find_spec('python_multipart')" >nul 2>nul
if errorlevel 1 (
  echo [1/3] Installing API packages ^(about a minute^)...
  "%PY%" -m pip install --disable-pip-version-check -r "services\api\requirements.txt" || (echo [!] Python packages failed to install. Check your internet and run start.bat again. & pause & exit /b 1)
) else (
  echo [1/3] API packages ready.
)

rem ---------- Web app (React + Vite) ----------
echo [2/3] Checking website packages ^(first run takes a minute^)...
pushd "apps\web" & call npm install --no-audit --no-fund --loglevel=error || (popd & echo [!] npm install failed. & pause & exit /b 1)
popd
> "apps\web\.env" echo VITE_API_URL=http://localhost:8787

rem ---------- Start both ----------
echo [3/3] Starting API and website in two new windows...
start "BriefReady API (close to stop)" /d "%~dp0services\api" cmd /k ".venv\Scripts\python.exe run.py"
start "BriefReady website (close to stop)" /d "%~dp0apps\web" cmd /k "npm run dev -- --port 5173 --strictPort"

timeout /t 6 /nobreak >nul
start "" http://localhost:5173

echo.
echo   Done. BriefReady is open at http://localhost:5173
echo   API health check:        http://localhost:8787/health
echo   To stop: close the two black windows.
echo.
pause
exit /b 0

rem ======================================================================
:ensure_node
node --version >nul 2>nul && exit /b 0
call :need_winget || exit /b 1
echo [..] Node.js not found. Installing it now ^(a few minutes^)...
winget install -e --id OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements
set "PATH=%ProgramFiles%\nodejs;%PATH%"
node --version >nul 2>nul && exit /b 0
echo [!] Node.js was installed but this window cannot see it yet. Close this window and double-click start.bat again.
exit /b 1

:ensure_python
call :find_python && exit /b 0
call :need_winget || exit /b 1
echo [..] Python not found. Installing Python 3.12 now ^(a few minutes^)...
winget install -e --id Python.Python.3.12 --silent --scope user --accept-package-agreements --accept-source-agreements
set "PATH=%LOCALAPPDATA%\Programs\Python\Python312;%LOCALAPPDATA%\Programs\Python\Python312\Scripts;%PATH%"
call :find_python && exit /b 0
echo [!] Python was installed but this window cannot see it yet. Close this window and double-click start.bat again.
exit /b 1

:find_python
rem The Microsoft Store "python" shortcut is not real Python, so test that it actually runs.
for %%P in (py python) do (
  %%P -c "import sys; assert sys.version_info >= (3,10)" >nul 2>nul && (
    for /f "delims=" %%X in ('%%P -c "import sys; print(sys.executable)"') do set "PYEXE=%%X"
    exit /b 0
  )
)
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" (
  set "PYEXE=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
  exit /b 0
)
exit /b 1

:need_winget
where winget >nul 2>nul && exit /b 0
echo [!] Cannot install automatically on this PC ^(winget is missing^).
echo     Install Node.js from https://nodejs.org and Python from https://python.org, then run start.bat again.
start "" https://nodejs.org
start "" https://www.python.org/downloads/
exit /b 1
