@echo off
title CASE 24 - GitHub Repo Uploader
cd /d "%~dp0"

echo ============================================================
echo   CASE 24 — The Daily Detective ^| GitHub Upload Helper
echo ============================================================
echo.
echo Choose how you want to upload to GitHub:
echo   [1] Paste a repository URL you created at https://github.com/new
echo   [2] Sign in with GitHub CLI and create 'case24-detective' automatically
echo.
set /p CHOICE="Enter 1 or 2: "

if "%CHOICE%"=="2" goto GH_AUTO

echo.
echo 1. Open https://github.com/new in your browser
echo 2. Name it: case24-detective (leave README unchecked) and click Create repository
echo 3. Copy the HTTPS URL (example: https://github.com/YOUR_USERNAME/case24-detective.git)
echo.
set /p REPO_URL="Paste your GitHub repository URL here: "

if "%REPO_URL%"=="" (
  echo No URL entered. Exiting.
  pause
  exit /b 1
)

git remote remove origin 2>nul
git remote add origin "%REPO_URL%"
git branch -M main
git push -u origin main
echo.
echo Done! Your repository is now live at: %REPO_URL%
pause
exit /b 0

:GH_AUTO
set "GH_EXE=C:\Program Files\GitHub CLI\gh.exe"
if not exist "%GH_EXE%" set "GH_EXE=gh"
"%GH_EXE%" auth status >nul 2>&1
if errorlevel 1 (
  "%GH_EXE%" auth login --hostname github.com --git-protocol https --web
)
"%GH_EXE%" repo create case24-detective --public --source=. --remote=origin --push
echo.
echo Done!
pause
