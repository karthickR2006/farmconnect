# Quick Start Guide

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)
- Git
- Code Editor (VS Code recommended)

## Step 1: Clone/Download Project

```bash
cd agriculture-platform
```

## Step 2: Backend Setup

### 2.1 Install Dependencies

```bash
cd backend
npm install
```

### 2.2 Configure Environment

Create `.env` file:

```bash
PORT=5000
MONGODB_URI=mongodb://localhost:27017/agriculture_platform
JWT_SECRET=your_super_secret_jwt_key_12345
JWT_EXPIRE=7d

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

STRIPE_SECRET_KEY=your_stripe_secret_key

GOOGLE_MAPS_API_KEY=your_google_maps_api_key

NODE_ENV=development
```

### 2.3 Setup MongoDB

**Option A: Local MongoDB**
```bash
# Install MongoDB Community Edition
# Start MongoDB service
mongod
```

**Option B: MongoDB Atlas (Cloud)**
1. Create account at mongodb.com
2. Create a cluster
3. Get connection string
4. Update MONGODB_URI in .env

### 2.4 Start Backend Server

```bash
npm start
# or for development:
npm run dev
```

Expected output:
```
✅ MongoDB Connected
🚀 Server running on port 5000
```

## Step 3: Frontend Setup

### 3.1 Install Dependencies

```bash
cd ../frontend
npm install
```

### 3.2 Configure Environment

Create `.env` file:

```bash
REACT_APP_API_URL=http://localhost:5000/api
```

### 3.3 Start Frontend

```bash
npm start
```

Expected output:
```
Compiled successfully!

You can now view agriculture-platform-frontend in the browser.

  Local:            http://localhost:3000
```

## Step 4: Test the Application

### 4.1 Access the Application

Open browser: `http://localhost:3000`

### 4.2 Test Registration

1. Click "Register"
2. Fill form:
   - Name: Test Farmer
   - Email: farmer@test.com
   - Phone: +91 9999999999
   - Role: Farmer
   - Password: Test@123
3. Click Register

### 4.3 Test Login

1. Click Login
2. Enter:
   - Email: farmer@test.com
   - Password: Test@123
3. Click Login

### 4.4 Test Features

**As Farmer:**
- View Dashboard
- See products (initially empty)
- Create new product

**As Customer:**
- Go to Marketplace
- Browse products
- Add to cart
- View orders

**As Admin:**
- Go to Admin Dashboard
- View statistics
- Manage users

## Step 5: API Testing (Optional)

### Using Postman

1. Download Postman
2. Create new collection
3. Add requests:

```
POST http://localhost:5000/api/auth/register
Body (JSON):
{
  "name": "Test Farmer",
  "email": "farmer@test.com",
  "phone": "+91 9999999999",
  "password": "Test@123",
  "role": "farmer"
}
```

### Using cURL

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Farmer",
    "email": "farmer@test.com",
    "phone": "+91 9999999999",
    "password": "Test@123",
    "role": "farmer"
  }'
```

## Common Issues & Solutions

### 1. MongoDB Connection Error

**Error:** `MongoNetworkError: connect ECONNREFUSED`

**Solution:**
- Ensure MongoDB is running
- Check connection string in .env
- Verify MongoDB port (default: 27017)

```bash
# Test MongoDB connection
mongo mongodb://localhost:27017/agriculture_platform
```

### 2. Port Already in Use

**Error:** `Error: listen EADDRINUSE: address already in use :::5000`

**Solution:**
- Kill process using port 5000:

```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:5000 | xargs kill -9
```

### 3. CORS Error

**Error:** `Access to XMLHttpRequest blocked by CORS`

**Solution:**
- Ensure backend is running
- Check REACT_APP_API_URL in frontend .env
- Verify backend CORS configuration

### 4. JWT Errors

**Error:** `Invalid or expired token`

**Solution:**
- Clear localStorage: `localStorage.clear()`
- Login again
- Verify JWT_SECRET in backend .env

### 5. Module Not Found

**Error:** `Cannot find module 'express'`

**Solution:**
```bash
npm install
npm install express mongoose bcryptjs jsonwebtoken dotenv cors axios
```

## Development Workflow

### 1. Make Code Changes

**Backend:** Edit files in `backend/` → Server auto-reloads with nodemon

**Frontend:** Edit files in `frontend/src/` → Browser auto-refreshes

### 2. Test Changes

- Test in browser
- Check console for errors
- Use browser DevTools (F12)

### 3. Commit to Git

```bash
git add .
git commit -m "Feature: Add new feature"
```

## Next Steps

1. **Integrate Payment Gateway:**
   - Get Razorpay keys from [razorpay.com](https://razorpay.com)
   - Get Stripe keys from [stripe.com](https://stripe.com)
   - Add to .env

2. **Setup Google Maps:**
   - Get API key from [console.cloud.google.com](https://console.cloud.google.com)
   - Enable Maps API
   - Add to .env

3. **Customize UI:**
   - Modify Tailwind CSS in `frontend/src/index.css`
   - Update colors, fonts
   - Create custom components

4. **Deploy Application:**
   - Deploy backend to Heroku/Railway
   - Deploy frontend to Netlify/Vercel
   - Update REACT_APP_API_URL to deployed backend

## Support

- Check API documentation: [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- Check database schema: [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- Check main README: [../README.md](../README.md)

---

**You're all set! Happy coding! 🚀**
