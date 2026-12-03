@echo off
chcp 65001 >nul
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo ثبّت Python من python.org وفعّل خيار Add Python to PATH ثم شغّل الملف من جديد
  pause
  exit /b
)
python -m pip install --quiet --disable-pip-version-check playwright
python wafir_pc.py %*
pause
