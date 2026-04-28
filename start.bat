@echo off
setlocal
cd /d "%~dp0"
title Claude Warmup Scheduler

if not exist "node_modules" (
  echo Installing server dependencies...
  call npm install
  if errorlevel 1 goto :fail
)

if not exist "web\node_modules" (
  echo Installing web dependencies...
  call npm --prefix web install
  if errorlevel 1 goto :fail
)

echo Building web app...
call npm --prefix web run build
if errorlevel 1 goto :fail

start "" http://127.0.0.1:4317
echo.
echo ================================================
echo   Claude Warmup Scheduler running
echo   http://127.0.0.1:4317
echo   Close this window to stop the server.
echo ================================================
echo.
node server/index.js
goto :end

:fail
echo.
echo Something went wrong. Press any key to close.
pause >nul
exit /b 1

:end
endlocal
