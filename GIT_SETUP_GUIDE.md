# 🔧 Git Setup & GitHub Push Guide

## Prerequisites

You need **Git** installed on your machine. If you don't have it:

### Install Git on Windows

**Option 1: Direct Download**
- Go to https://git-scm.com/download/windows
- Download the installer
- Run installer → Accept defaults → Install

**Option 2: Windows Package Manager**
```powershell
winget install Git.Git
```

**Option 3: Chocolatey**
```powershell
choco install git
```

After installation, restart your terminal.

---

## Step 1: Create GitHub Account (If you don't have one)

1. Go to https://github.com
2. Click "Sign up"
3. Enter email, password, username
4. Verify email
5. Done! ✅

---

## Step 2: Create Repository on GitHub

1. Go to https://github.com/new
2. Fill in:
   - **Repository name:** `agriculture-platform`
   - **Description:** Agriculture E-commerce Platform with UPI Payments
   - **Visibility:** Public (or Private if you prefer)
3. **Do NOT** initialize with README, .gitignore, or license
4. Click **"Create repository"**
5. You'll see instructions - copy your repository URL

---

## Step 3: Setup Git Locally

Open PowerShell and run these commands:

### Configure Git User (One-time setup)
```powershell
git config --global user.email "your-email@example.com"
git config --global user.name "Your Name"
```

### Navigate to Project
```powershell
cd "c:\Users\KARTHICK\OneDrive\Desktop\design\agriculture-platform"
```

---

## Step 4: Initialize Repository & Commit

```powershell
# Initialize git repository
git init

# Add all files to staging
git add .

# Create initial commit
git commit -m "Initial commit: Agriculture Platform with UPI payment integration, Vercel deployment, and MongoDB setup"

# Verify status
git status
```

---

## Step 5: Push to GitHub

```powershell
# Add remote repository (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/agriculture-platform.git

# Rename branch to main (if needed)
git branch -M main

# Push to GitHub
git push -u origin main

# Verify (should show your files on GitHub)
git remote -v
```

---

## Complete Commands (Copy & Paste)

```powershell
# 1. Navigate to project
cd "c:\Users\KARTHICK\OneDrive\Desktop\design\agriculture-platform"

# 2. Initialize & commit
git init
git config user.email "your-email@example.com"
git config user.name "Your Name"
git add .
git commit -m "Initial commit: Agriculture Platform with UPI payment integration, Vercel deployment, and MongoDB setup"

# 3. Add GitHub remote (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/agriculture-platform.git
git branch -M main

# 4. Push to GitHub
git push -u origin main
```

---

## Verify on GitHub

1. Go to https://github.com/YOUR_USERNAME/agriculture-platform
2. You should see all your files:
   ```
   agriculture-platform/
   ├── backend/
   ├── frontend/
   ├── docs/
   ├── VERCEL_DEPLOYMENT_GUIDE.md
   ├── DEPLOY_TO_VERCEL_QUICK_START.md
   ├── README.md
   └── ... (other files)
   ```

---

## Future Updates (After Initial Push)

Whenever you make changes:

```powershell
# See what changed
git status

# Add changes
git add .

# Commit with message
git commit -m "Describe your changes"

# Push to GitHub
git push
```

---

## Common Commands Reference

```powershell
# Check status
git status

# See commit history
git log --oneline

# See changes before committing
git diff

# Undo last commit (keep files)
git reset --soft HEAD~1

# See all branches
git branch -a

# See remote info
git remote -v
```

---

## Troubleshooting

### Git command not found
**Solution:** Git not installed. Download from https://git-scm.com

### "fatal: destination path already exists"
**Solution:** Folder already has `.git`. Run `rm -Force -Recurse .git` then try again

### "Please tell me who you are"
**Solution:** Configure git:
```powershell
git config --global user.email "your-email@example.com"
git config --global user.name "Your Name"
```

### "Remote origin already exists"
**Solution:** 
```powershell
# Check remote
git remote -v

# Remove old remote
git remote remove origin

# Add correct remote
git remote add origin https://github.com/YOUR_USERNAME/agriculture-platform.git
```

### "Authentication failed"
**Solution:** 
- Use GitHub personal access token instead of password
- Go to Settings → Developer Settings → Personal Access Tokens
- Create new token with `repo` scope
- Use token as password when pushing

---

## SSH Setup (Optional - More Secure)

If you want to use SSH instead of HTTPS:

```powershell
# Generate SSH key
ssh-keygen -t ed25519 -C "your-email@example.com"

# Add key to GitHub:
# Settings → SSH and GPG Keys → New SSH Key → Paste your key

# Test connection
ssh -T git@github.com

# Use SSH remote
git remote set-url origin git@github.com:YOUR_USERNAME/agriculture-platform.git
```

---

## Next Steps

After pushing to GitHub:

1. ✅ GitHub repository ready
2. Configure Vercel to use this GitHub repo
3. Configure Railway to use this GitHub repo
4. Auto-deploy on every push!

---

**You're all set!** Your code is now on GitHub and ready for deployment. 🎉
