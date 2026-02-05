# 🚀 Push to GitHub - Quick Guide

## **Easiest Method: GitHub Web Upload** (No Installation Needed)

### **Step 1: Create GitHub Repository**
1. Go to https://github.com/new
2. Enter **Repository name:** `farmconnect`
3. Add **Description:** `Agriculture E-commerce Platform with UPI Payments`
4. Choose **Public** or **Private**
5. Click **"Create repository"**

### **Step 2: Upload Your Files**

After creating the repo, you'll see this page. Click **"uploading an existing file"** link.

**OR** go directly to: https://github.com/YOUR_USERNAME/farmconnect/upload

### **Step 3: Drag & Drop Everything**

Select and drag these items into the upload area:

```
✓ backend/ (folder with all files)
✓ frontend/ (folder with all files)  
✓ docs/ (folder)
✓ package.json
✓ vercel.json
✓ .gitignore
✓ README.md
✓ VERCEL_DEPLOYMENT_GUIDE.md
✓ DEPLOY_TO_VERCEL_QUICK_START.md
✓ All other .md files
```

### **Step 4: Commit**

At the bottom:
- **Commit message:** `Initial commit: FarmConnect agriculture platform with UPI payments`
- Click **"Commit changes"**

**Done!** ✅ Your code is now on GitHub!

---

## **Get Your Repository URL**

After upload, your repo will be at:
```
https://github.com/YOUR_USERNAME/farmconnect
```

---

## **Next: Auto-Deploy to Vercel**

### Deploy Frontend in 3 Clicks:

1. Go to https://vercel.com/new
2. Click **"Import Git Repository"**
3. Paste your repo URL: `https://github.com/YOUR_USERNAME/farmconnect`
4. Vercel automatically detects React
5. Select **Root Directory:** `frontend`
6. Add environment variables:
   ```
   REACT_APP_API_URL=https://farmconnect-backend.up.railway.app
   REACT_APP_RAZORPAY_KEY_ID=rzp_live_xxxxx
   ```
7. Click **"Deploy"**

Your frontend goes live at: `https://farmconnect-xxxx.vercel.app` ✅

---

## **Deploy Backend to Railway**

1. Go to https://railway.app
2. Click **"New Project"** → **"Deploy from GitHub Repo"**
3. Select your `farmconnect` repo
4. Set **Root Directory:** `backend`
5. Add environment variables:
   ```
   MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/farmconnect
   RAZORPAY_KEY_ID=rzp_live_xxxxx
   RAZORPAY_KEY_SECRET=xxxxx
   NODE_ENV=production
   PORT=5000
   ```
6. Click **"Deploy"**

Your backend goes live at: `https://farmconnect-backend.up.railway.app` ✅

---

## **Checklist**

- [ ] Create GitHub repo at https://github.com/new
- [ ] Upload all files via web upload
- [ ] Verify files on GitHub
- [ ] Deploy frontend to Vercel
- [ ] Deploy backend to Railway
- [ ] Get your live URLs
- [ ] Test the application

---

## **Your Final URLs**

After deployment:

```
GitHub Repo:  https://github.com/YOUR_USERNAME/farmconnect
Frontend:     https://farmconnect-xxxx.vercel.app
Backend API:  https://farmconnect-backend.up.railway.app
```

---

**Ready to start?** 👉 https://github.com/new
