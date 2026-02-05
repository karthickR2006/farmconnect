@echo off
REM FarmConnect - Automatic GitHub Push Script
REM This script will automatically push your code to GitHub

SETLOCAL ENABLEDELAYEDEXPANSION

echo ======================================
echo  FarmConnect - Automatic Push to GitHub
echo ======================================
echo.

REM Check if Git is installed
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo [!] Git is not installed. Installing Git...
    powershell -Command "iwr https://github.com/git-for-windows/git/releases/download/v2.53.0.windows.1/Git-2.53.0-64-bit.exe -OutFile git-installer.exe; Start-Process git-installer.exe -ArgumentList '/VERYSILENT /NORESTART' -Wait; Remove-Item git-installer.exe"
    echo [+] Git installed successfully!
    echo.
)

REM Set project directory
cd /d "c:\Users\KARTHICK\OneDrive\Desktop\design\agriculture-platform"

REM Get GitHub username
echo.
echo Enter your GitHub username (or press Enter to skip):
set /p github_username="GitHub Username: "

if "!github_username!"=="" (
    echo.
    echo ERROR: GitHub username is required!
    echo Please enter your GitHub username and try again.
    pause
    exit /b 1
)

REM Set repository name
set repo_name=farmconnect

echo.
echo ============ INSTRUCTIONS ============
echo.
echo Before proceeding:
echo 1. Go to https://github.com/new
echo 2. Create a repository named: %repo_name%
echo 3. Click "Create repository"
echo 4. Do NOT initialize with README, .gitignore, or license
echo 5. Come back here and press Enter
echo.
echo ======================================
pause

REM Initialize git repository
echo.
echo [*] Initializing git repository...
git init

REM Configure git user
echo [*] Configuring git user...
git config user.email "!github_username!@farmconnect.local"
git config user.name "FarmConnect Deploy"

REM Add all files
echo [*] Adding all files...
git add .

REM Create commit
echo [*] Creating commit...
git commit -m "Initial commit: FarmConnect agriculture platform with UPI payments"

REM Add remote
echo [*] Adding GitHub remote...
git remote add origin https://github.com/!github_username!/!repo_name!.git

REM Rename branch
echo [*] Renaming branch to main...
git branch -M main

REM Push to GitHub
echo [*] Pushing to GitHub...
echo.
echo NOTE: You may be prompted for authentication.
echo If so, use your GitHub personal access token as password.
echo Get it here: https://github.com/settings/tokens
echo.
git push -u origin main

echo.
echo ============ SUCCESS! ============
echo.
echo Your code has been pushed to GitHub!
echo.
echo Repository: https://github.com/!github_username!/!repo_name!
echo.
echo Next steps:
echo 1. Deploy frontend to Vercel: https://vercel.com/new
echo 2. Deploy backend to Railway: https://railway.app
echo.
echo ===================================
pause
