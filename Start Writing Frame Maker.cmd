@echo off
cd /d "%~dp0"
if not exist node_modules (
  call npm ci
  if errorlevel 1 goto failure
)
if not exist dist\index.html (
  call npm run build
  if errorlevel 1 goto failure
)
echo Open http://127.0.0.1:4173 in your browser.
echo Keep this window open while you use the app.
call npm start
:failure
pause
