@echo off
REM Setup Git Repository and Push to GitHub

echo Setting up Git repository...
cd /d "c:\Users\KARTHICK\OneDrive\Desktop\design\agriculture-platform"

REM Initialize git if not already done
if not exist .git (
    echo Initializing new git repository...
    git init
    git config user.email "you@example.com"
    git config user.name "Your Name"
)

REM Add all files
echo Adding all files...
git add .

REM Create initial commit
echo Creating commit...
git commit -m "Initial commit: Agriculture Platform with UPI payment integration, Vercel deployment, and MongoDB setup"

REM Display current status
echo.
echo ========== GIT STATUS ==========
git status
echo.

REM Display instructions
echo ========== NEXT STEPS ==========
echo.
echo 1. Create a repository on GitHub:
echo    - Go to https://github.com/new
echo    - Name: agriculture-platform
echo    - Click "Create repository"
echo.
echo 2. Then run these commands:
echo.
echo    git remote add origin https://github.com/YOUR_USERNAME/agriculture-platform.git
echo    git branch -M main
echo    git push -u origin main
echo.
echo 3. Replace YOUR_USERNAME with your actual GitHub username
echo.
pause
