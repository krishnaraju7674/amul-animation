@echo off
title Push Amul Kool to GitHub
cls
echo ============================================================
echo   AMUL KOOL - GITHUB DEPLOYMENT HELPER
echo ============================================================
echo.
echo  Staging and pushing your project to:
echo  https://github.com/krishnaraju7674/amul-animation
echo.
echo ============================================================
echo.

cd /d "%~dp0"

echo [1/4] Initializing Git repository...
git init

echo.
echo [2/4] Staging files...
git add .

echo.
echo [3/4] Committing changes...
git commit -m "feat: Add premium glassmorphic navbar and dynamic layout animations for Vercel deployment"

echo.
echo [4/4] Setting remote and pushing to main branch...
git remote add origin https://github.com/krishnaraju7674/amul-animation 2>nul
if %errorlevel% neq 0 (
    git remote set-url origin https://github.com/krishnaraju7674/amul-animation
)

git branch -M main

echo.
echo Pushing to GitHub (this may prompt for credentials if not authenticated)...
git push -u origin main -f

echo.
echo ============================================================
echo   Staging and Push Operations Finished!
echo   You can now connect this GitHub repository to Vercel.
echo ============================================================
echo.
pause
