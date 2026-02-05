# 🚀 Vercel Deployment Guide

## Quick Overview

**Vercel** is perfect for hosting the **Frontend (React)**. For the **Backend**, we'll use a different service.

---

## Part 1: Deploy Frontend to Vercel ⚡

### Step 1: Create Vercel Account
1. Go to https://vercel.com
2. Sign up with GitHub / GitLab / Bitbucket
3. Verify email

### Step 2: Prepare Frontend for Vercel

Update `frontend/package.json`:

```json
{
  "name": "agriculture-platform-frontend",
  "version": "1.0.0",
  "private": true,
  "homepage": ".",
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.10.0",
    "axios": "^1.3.0",
    ...
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test",
    "eject": "react-scripts eject"
  }
}
```

### Step 3: Create `.env.production` in Frontend

Create `frontend/.env.production`:
```
REACT_APP_API_URL=https://your-backend-url.com
REACT_APP_RAZORPAY_KEY_ID=rzp_live_xxxxx
```

### Step 4: Create `vercel.json` (Optional)

Create `vercel.json` in root:
```json
{
  "buildCommand": "cd frontend && npm run build",
  "outputDirectory": "frontend/build",
  "env": {
    "REACT_APP_API_URL": "@react_app_api_url"
  }
}
```

### Step 5: Push to GitHub

```bash
git init
git add .
git commit -m "Ready for Vercel deployment"
git remote add origin https://github.com/YOUR_USERNAME/agriculture-platform.git
git push -u origin main
```

### Step 6: Deploy to Vercel

**Option A: Using Vercel Dashboard**
1. Go to https://vercel.com/dashboard
2. Click "New Project"
3. Select your GitHub repository
4. Select `frontend` as root directory
5. Add environment variables
6. Click "Deploy"

**Option B: Using Vercel CLI**
```bash
npm install -g vercel
cd frontend
vercel
# Follow prompts
```

### Step 7: Configure Vercel Settings

In Vercel Dashboard:
1. Go to Settings → Environment Variables
2. Add:
   ```
   REACT_APP_API_URL=https://your-backend-api.com
   REACT_APP_RAZORPAY_KEY_ID=rzp_live_xxxxx
   ```
3. Redeploy

---

## Part 2: Deploy Backend (Choose One) 🔧

### Option A: Railway (⭐ Recommended - Easiest)

1. Go to https://railway.app
2. Sign up with GitHub
3. Create new project
4. Select "Deploy from GitHub repo"
5. Connect your agriculture-platform repo
6. Select `backend` directory
7. Add environment variables:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/agriculture
   RAZORPAY_KEY_ID=rzp_live_xxxxx
   RAZORPAY_KEY_SECRET=xxxxx
   NODE_ENV=production
   PORT=5000
   ```
8. Deploy!
9. Get your backend URL from Railway dashboard

### Option B: Render

1. Go to https://render.com
2. Sign up with GitHub
3. Create "New Web Service"
4. Connect GitHub repo
5. Settings:
   - **Name:** agriculture-backend
   - **Root Directory:** backend
   - **Build Command:** npm install
   - **Start Command:** npm start
6. Add environment variables
7. Deploy!

### Option C: Heroku

1. Go to https://www.heroku.com
2. Create account
3. Create new app
4. Connect GitHub
5. Deploy from GitHub branch
6. Add config variables in settings
7. Deploy!

### Option D: Fly.io

1. Go to https://fly.io
2. Sign up
3. Install `flyctl` CLI
4. Run: `flyctl launch` in backend directory
5. Configure and deploy

---

## Step-by-Step: Railway Deployment (Easiest) 🚂

### 1. Prepare Backend

Update `backend/.env`:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/agriculture
RAZORPAY_KEY_ID=rzp_live_xxxxx
RAZORPAY_KEY_SECRET=xxxxx
STRIPE_SECRET_KEY=sk_live_xxxxx
NODE_ENV=production
PORT=5000
```

Update `backend/server.js` (ensure it listens on PORT env variable):
```javascript
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

### 2. Push to GitHub

```bash
git add .
git commit -m "Production ready"
git push origin main
```

### 3. Deploy on Railway

1. Visit https://railway.app
2. Login with GitHub
3. Click "New Project"
4. Select "Deploy from GitHub repo"
5. Choose your repository
6. Click "Add Service" → "GitHub Repo"
7. Select repository again
8. Configure:
   - Root Directory: `backend`
   - Runtime: Node.js
9. Click "Deploy"

### 4. Set Environment Variables

In Railway Dashboard:
1. Go to your project
2. Select the service
3. Go to "Variables"
4. Add all environment variables:
   - MONGODB_URI
   - RAZORPAY_KEY_ID
   - RAZORPAY_KEY_SECRET
   - NODE_ENV=production
5. Save

### 5. Get Your URLs

After deployment:
- **Frontend URL:** https://agriculture-platform.vercel.app
- **Backend URL:** https://agriculture-backend.up.railway.app

### 6. Update Frontend `.env.production`

```
REACT_APP_API_URL=https://agriculture-backend.up.railway.app
REACT_APP_RAZORPAY_KEY_ID=rzp_live_xxxxx
```

---

## MongoDB Atlas Setup (Cloud Database) 📊

If you don't have a cloud MongoDB:

### 1. Create MongoDB Atlas Account
1. Go to https://www.mongodb.com/cloud/atlas
2. Sign up (free)
3. Create organization
4. Create project
5. Create cluster (M0 = free tier)

### 2. Get Connection String
1. Go to Clusters → Connect
2. Choose "Drivers"
3. Copy connection string
4. Format: `mongodb+srv://username:password@cluster.mongodb.net/agriculture`

### 3. Add to Environment Variables
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/agriculture
```

---

## Final URLs After Deployment

| Service | URL |
|---------|-----|
| **Frontend** | https://agriculture-platform.vercel.app |
| **Backend API** | https://agriculture-backend.up.railway.app |
| **MongoDB** | Cloud database (MongoDB Atlas) |

---

## Verify Deployment

### Check Frontend
```bash
curl https://agriculture-platform.vercel.app
# Should return React app HTML
```

### Check Backend
```bash
curl https://agriculture-backend.up.railway.app/api/health
# Should return: {"status":"OK"}
```

### Check Payment Routes
```bash
curl https://agriculture-backend.up.railway.app/api/payments/history
# Should require auth token
```

---

## Troubleshooting

### Frontend Not Loading
1. Check Vercel build logs
2. Verify environment variables
3. Check CORS settings in backend

### Backend Connection Error
1. Check MongoDB URI is correct
2. Verify IP whitelist in MongoDB Atlas
3. Check environment variables on Railway/Render

### Payment Integration Not Working
1. Use LIVE Razorpay keys (not test)
2. Verify webhook URL is updated
3. Check CORS allows Razorpay domain

### Database Connection Failed
1. Verify MongoDB connection string
2. Check if IP is whitelisted
3. Ensure credentials are correct

---

## Auto-Deploy Setup

### Vercel (Frontend)
- Every push to `main` → Auto-deploy ✅
- No additional setup needed

### Railway (Backend)
- Connect GitHub branch
- Every push → Auto-deploy ✅

---

## Environment Variables Needed

### Frontend (`frontend/.env.production`)
```
REACT_APP_API_URL=https://agriculture-backend.up.railway.app
REACT_APP_RAZORPAY_KEY_ID=rzp_live_xxxxx
```

### Backend (Railway/Render)
```
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/db
RAZORPAY_KEY_ID=rzp_live_xxxxx
RAZORPAY_KEY_SECRET=xxxxx
STRIPE_SECRET_KEY=sk_live_xxxxx
NODE_ENV=production
PORT=5000
```

---

## Estimated Costs

| Service | Cost |
|---------|------|
| Vercel (Frontend) | **Free** for hobby projects |
| Railway (Backend) | **Free** $5/month credit |
| MongoDB Atlas | **Free** 512MB storage |
| **Total** | **Free tier available** |

---

## Going Live Checklist

- [ ] Create GitHub repository
- [ ] Setup Vercel account
- [ ] Deploy frontend to Vercel
- [ ] Setup Railway/Render account
- [ ] Deploy backend
- [ ] Setup MongoDB Atlas
- [ ] Update environment variables
- [ ] Test all endpoints
- [ ] Setup Razorpay live mode
- [ ] Configure webhooks
- [ ] Test payment flow
- [ ] Share live URL

---

## Support

- **Vercel Docs:** https://vercel.com/docs
- **Railway Docs:** https://docs.railway.app
- **MongoDB Docs:** https://docs.mongodb.com/

Your Agriculture Platform will be live! 🎉
