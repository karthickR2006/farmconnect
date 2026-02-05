# FarmConnect - Automatic GitHub Push Script (PowerShell)
# This script automatically pushes your code to GitHub

Write-Host "======================================" -ForegroundColor Cyan
Write-Host " FarmConnect - Automatic Push to GitHub" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# Check if Git is installed
$gitCheck = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitCheck) {
    Write-Host "[!] Git is not installed. Installing Git..." -ForegroundColor Yellow
    Write-Host ""
    
    $gitInstaller = "$env:TEMP\git-installer.exe"
    $gitUrl = "https://github.com/git-for-windows/git/releases/download/v2.53.0.windows.1/Git-2.53.0-64-bit.exe"
    
    try {
        Write-Host "[*] Downloading Git installer..." -ForegroundColor Green
        $ProgressPreference = 'SilentlyContinue'
        Invoke-WebRequest -Uri $gitUrl -OutFile $gitInstaller
        
        Write-Host "[*] Installing Git..." -ForegroundColor Green
        Start-Process -FilePath $gitInstaller -ArgumentList '/VERYSILENT /NORESTART' -Wait
        
        Write-Host "[+] Git installed successfully!" -ForegroundColor Green
        Remove-Item $gitInstaller -Force -ErrorAction SilentlyContinue
    } catch {
        Write-Host "[ERROR] Failed to install Git: $_" -ForegroundColor Red
        Write-Host ""
        Write-Host "Please install Git manually from: https://git-scm.com/download/windows" -ForegroundColor Yellow
        Read-Host "Press Enter to exit"
        exit 1
    }
}

# Refresh environment
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

# Verify git is now available
$gitCheck = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitCheck) {
    Write-Host "[ERROR] Git still not available after installation" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "[+] Git is available!" -ForegroundColor Green
Write-Host ""

# Get GitHub username
$github_username = Read-Host "Enter your GitHub username"
if ([string]::IsNullOrWhiteSpace($github_username)) {
    Write-Host "[ERROR] GitHub username is required!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

$repo_name = "farmconnect"

Write-Host ""
Write-Host "============ IMPORTANT ============" -ForegroundColor Yellow
Write-Host ""
Write-Host "Before proceeding:" -ForegroundColor Yellow
Write-Host "1. Go to https://github.com/new"
Write-Host "2. Create a repository named: $repo_name"
Write-Host "3. Click 'Create repository'"
Write-Host "4. Do NOT initialize with README, .gitignore, or license"
Write-Host "5. Come back here and press Enter to continue"
Write-Host ""
Write-Host "===================================" -ForegroundColor Yellow
Read-Host "Press Enter when ready"

# Navigate to project directory
Set-Location "c:\Users\KARTHICK\OneDrive\Desktop\design\agriculture-platform"

Write-Host ""
Write-Host "[*] Starting GitHub push process..." -ForegroundColor Green
Write-Host ""

# Initialize git repository
try {
    Write-Host "[*] Initializing git repository..." -ForegroundColor Green
    git init
    
    Write-Host "[*] Configuring git user..." -ForegroundColor Green
    git config user.email "$github_username@farmconnect.local"
    git config user.name "FarmConnect Deploy"
    
    Write-Host "[*] Adding all files..." -ForegroundColor Green
    git add .
    
    Write-Host "[*] Creating commit..." -ForegroundColor Green
    git commit -m "Initial commit: FarmConnect agriculture platform with UPI payments"
    
    Write-Host "[*] Adding GitHub remote..." -ForegroundColor Green
    git remote add origin "https://github.com/$github_username/$repo_name.git"
    
    Write-Host "[*] Renaming branch to main..." -ForegroundColor Green
    git branch -M main
    
    Write-Host ""
    Write-Host "[*] Pushing to GitHub..." -ForegroundColor Green
    Write-Host ""
    Write-Host "NOTE: You may be prompted for authentication." -ForegroundColor Yellow
    Write-Host "If so, use your GitHub personal access token as password." -ForegroundColor Yellow
    Write-Host "Get it here: https://github.com/settings/tokens" -ForegroundColor Yellow
    Write-Host ""
    
    git push -u origin main
    
    Write-Host ""
    Write-Host "============ SUCCESS! ============" -ForegroundColor Green
    Write-Host ""
    Write-Host "Your code has been pushed to GitHub!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Repository: https://github.com/$github_username/$repo_name" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Yellow
    Write-Host "1. Deploy frontend to Vercel: https://vercel.com/new" -ForegroundColor Yellow
    Write-Host "2. Deploy backend to Railway: https://railway.app" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "===================================" -ForegroundColor Green
    
} catch {
    Write-Host ""
    Write-Host "[ERROR] Failed to push to GitHub: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "Troubleshooting:" -ForegroundColor Yellow
    Write-Host "1. Make sure you created the repository on GitHub"
    Write-Host "2. Check your GitHub username is correct"
    Write-Host "3. If using HTTPS, use a personal access token as password"
    Write-Host "4. See: https://github.com/settings/tokens" -ForegroundColor Yellow
}

Read-Host "Press Enter to exit"
