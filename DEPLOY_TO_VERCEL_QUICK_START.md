# Vercel Deployment Quick Start

## 🚀 Deploy Frontend in 5 Minutes

### 1. **Create Vercel Account**
- Go to https://vercel.com
- Sign up with GitHub
- Authorize Vercel to access your repositories

### 2. **Push Code to GitHub**

Run in your project directory:
```bash
git init
git add .
git commit -m "Deploy to Vercel"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/agriculture-platform.git
git push -u origin main
```

### 3. **Import Project on Vercel**

1. Visit https://vercel.com/dashboard
2. Click **"New Project"** → **"Import Git Repository"**
3. Select your `agriculture-platform` repository
4. Configure:
   - **Framework Preset:** React
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `build`
   - **Environment Variables:**
     ```
     REACT_APP_API_URL=https://agriculture-backend.up.railway.app
     REACT_APP_RAZORPAY_KEY_ID=rzp_live_xxxxx
     ```

5. Click **"Deploy"** → Wait 2-3 minutes ✅

### 4. **Get Your Frontend URL**
- After deployment completes, you'll see:
  - **Production URL:** https://agriculture-platform-xxxx.vercel.app
  - Copy this URL!

---

## 🔧 Deploy Backend to Railway

### 1. **Create Railway Account**
- Go to https://railway.app
- Sign up with GitHub
- Authorize Railway

### 2. **Create New Project**

1. Click **"New Project"** → **"Deploy from GitHub Repo"**
2. Select your `agriculture-platform` repository
3. Click **"Add Service"** → **"GitHub Repo"**
4. Confirm repository selection
5. Click **"Deploy Now"**

### 3. **Configure Backend**

In Railway Dashboard:
1. Select your service
2. Go to **Settings** tab
3. Set **Root Directory:** `backend`
4. Go to **Variables** tab
5. Add environment variables:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/agriculture
   RAZORPAY_KEY_ID=rzp_live_xxxxx
   RAZORPAY_KEY_SECRET=xxxxx
   NODE_ENV=production
   PORT=5000
   ```

### 4. **Get Backend URL**
- Go to **Deployments** tab
- Copy the URL (looks like: `https://agriculture-backend-prod.up.railway.app`)
- Update frontend `.env.production` with this URL

---

## 📊 Setup MongoDB Atlas (Cloud Database)

### 1. **Create Account**
- Go to https://www.mongodb.com/cloud/atlas
- Sign up (free tier available)
- Create organization & project

### 2. **Create Cluster**
1. Click **"Create"** → **"Cluster"**
2. Choose **M0 (Free)** tier
3. Select region closest to you
4. Click **"Create Cluster"** → Wait 2-3 minutes

### 3. **Get Connection String**
1. Click **"Connect"** button
2. Choose **"Drivers"**
3. Copy connection string:
   ```
   mongodb+srv://username:password@cluster.mongodb.net/agriculture
   ```
4. Add to Railway/Render environment variables as `MONGODB_URI`

---

## ✅ Verify Everything Works

### Test Frontend
```bash
curl https://agriculture-platform-xxxx.vercel.app
# Should return React HTML
```

### Test Backend
```bash
curl https://agriculture-backend-prod.up.railway.app/api/health
# Should return: {"status":"OK"}
```

### Test Payment API
```bash
curl https://agriculture-backend-prod.up.railway.app/api/payments/history
# Should require authentication (expected 401)
```

---

## 🔄 Auto-Deploy on Every Push

- **Vercel:** Every push to GitHub → Auto-deploy ✅
- **Railway:** Every push to GitHub → Auto-deploy ✅

No additional setup needed!

---

## 📋 Deployment Checklist

- [ ] GitHub repository created
- [ ] Vercel account created
- [ ] Frontend deployed to Vercel
- [ ] Railway account created  
- [ ] Backend deployed to Railway
- [ ] MongoDB Atlas setup complete
- [ ] Environment variables configured
- [ ] Frontend `.env.production` updated with backend URL
- [ ] Railway variables updated with MongoDB URI
- [ ] Razorpay live keys configured
- [ ] Test payment flow works
- [ ] Share production URL with users

---

## 🎯 Your Production URLs

After deployment, you'll have:

| Component | URL |
|-----------|-----|
| **Frontend** | https://agriculture-platform-xxxx.vercel.app |
| **Backend API** | https://agriculture-backend-prod.up.railway.app |
| **Database** | MongoDB Atlas (Cloud) |

---

## 💡 Pro Tips

1. **Custom Domain:** In Vercel Settings → Domains, add your custom domain
2. **SSL/HTTPS:** Automatic with Vercel & Railway
3. **Logs:** Check Vercel/Railway dashboards for deployment logs
4. **Rollback:** Revert to previous deployment with one click
5. **Environment Variables:** Never commit `.env` files to GitHub!

---

## 🆘 Troubleshooting

| Issue | Solution |
|-------|----------|
| **Frontend won't build** | Check `frontend/package.json` exists, run `npm install` locally first |
| **API calls failing** | Verify `REACT_APP_API_URL` in Vercel environment variables |
| **Database connection error** | Check MongoDB Atlas IP whitelist includes Railway IP |
| **Payment not working** | Use LIVE Razorpay keys (not test), update webhook URL |
| **Can't see logs** | Go to Vercel/Railway dashboard → Deployments → View Logs |

---

**Questions?** Check:
- Vercel Docs: https://vercel.com/docs
- Railway Docs: https://docs.railway.app
- MongoDB Docs: https://docs.mongodb.com

**You're now ready to go live!** 🎉
