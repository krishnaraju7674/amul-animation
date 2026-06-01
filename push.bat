@echo off
echo ========================================================
echo   Pushing Amul Kool Scroll Animation to GitHub
echo ========================================================
echo.
cd /d "%~dp0"

echo [1/4] Initializing Git repository...
git init

echo [2/4] Adding files...
git add .

echo [3/4] Committing changes...
git commit -m "feat: Add premium glassmorphic navbar and layout reveal animations for Vercel deployment"

echo [4/4] Setting remote and pushing to GitHub...
git remote add origin https://github.com/krishnaraju7674/amul-animation 2>nul
if %errorlevel% neq 0 (
    git remote set-url origin https://github.com/krishnaraju7674/amul-animation
)

git branch -M main
git push -u origin main -f


