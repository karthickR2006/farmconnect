# 🔌 HOW TO SEE BACKEND CONNECTION - COMPLETE GUIDE

## 1. METHOD 1: Check Running Processes

### View all Node processes
```powershell
Get-Process node | Select-Object Name, Id, ProcessName
```

**Output:**
```
Name    Id ProcessName
----    -- -----------
node 68232 node
node 45123 node
```

This shows:
- Backend server process (port 5000)
- Frontend server process (port 3000)

---

## 2. METHOD 2: Check Open Ports

### See what ports are listening
```powershell
netstat -ano -p tcp | Select-String "LISTENING"
```

**Output:**
```
TCP    0.0.0.0:3000           0.0.0.0:0              LISTENING       45123
TCP    0.0.0.0:5000           0.0.0.0:0              LISTENING       68232
```

**Meaning:**
- `5000` = Backend API listening ✅
- `3000` = Frontend server listening ✅
- If port is NOT here, server is NOT running

---

## 3. METHOD 3: Test Backend API Directly

### Using PowerShell
```powershell
# Test if backend is responding
Invoke-RestMethod -Uri 'http://localhost:5000/api/products' -Method GET
```

**Success Response (Products List):**
```json
{
  "success": true,
  "products": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Tomato",
      "price": 50,
      "stock": 100,
      "category": "Vegetables"
    },
    ...
  ]
}
```

**Error Response (Backend NOT running):**
```
Invoke-RestMethod : Unable to connect to the remote server
```

---

## 4. METHOD 4: Test Backend Login

### Send login request
```powershell
$loginData = @{
    email = "farmer@test.com"
    password = "password123"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri 'http://localhost:5000/api/auth/login' `
  -Method POST `
  -Body $loginData `
  -ContentType 'application/json'

$response | ConvertTo-Json
```

**Success Response (Login Successful):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "123abc",
    "email": "farmer@test.com",
    "role": "farmer"
  }
}
```

---

## 5. METHOD 5: Use Browser Developer Tools

### Open Frontend at http://localhost:3000

**Step 1:** Open browser
```
http://localhost:3000
```

**Step 2:** Press F12 to open Developer Tools

**Step 3:** Go to Network Tab

**Step 4:** Open the browser console and login

**What You'll See:**
```
Request URL: http://localhost:5000/api/auth/login
Request Method: POST
Status: 200 ✅ (Backend connected!)
Response: {success: true, token: "...", user: {...}}
```

**If Backend is NOT Running:**
```
Status: Error / Failed to fetch
Message: "Failed to connect to server"
```

---

## 6. METHOD 6: Monitor Live Requests

### Watch backend logs in real-time

**Terminal 1 - Backend Server Output:**
```
🚀 Enhanced Mock Server running on port 5000
✅ All features loaded

When frontend makes requests, you'll see:
POST /api/auth/login - 200 OK
GET /api/products - 200 OK
GET /api/orders - 200 OK
```

**Terminal 2 - Frontend Server Output:**
```
Serving on: http://0.0.0.0:3000

When user visits page:
GET / - 200 OK (HTML page)
GET /static/js/main.a19bbea9.js - 200 OK (JavaScript)
GET /static/css/main.035dbb7c.css - 200 OK (CSS)
```

---

## 7. METHOD 7: API Testing Tools

### Using cURL
```bash
# Get all products
curl http://localhost:5000/api/products

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"farmer@test.com","password":"password123"}'
```

### Using Postman
1. Download Postman: https://www.postman.com/downloads/
2. Create new request
3. Set method to POST
4. Enter URL: `http://localhost:5000/api/auth/login`
5. Go to Body tab, select JSON
6. Enter:
```json
{
  "email": "farmer@test.com",
  "password": "password123"
}
```
7. Click Send

**You'll see the response directly!**

---

## 8. CONNECTION FLOW DIAGRAM

```
┌─────────────┐
│   Browser   │
│ :3000       │
└──────┬──────┘
       │
       │ (1) User opens app
       │ GET http://localhost:3000
       │ Response: HTML/JS/CSS ✅
       │
       ├─────────────────────────────────┐
       │                                 │
   ┌───▼────────────────────────┐       │
   │   Frontend React App        │       │
   │ (Runs in browser)           │       │
   └────────────┬────────────────┘       │
                │                       │
                │ (2) User clicks Login │
                │ POST /api/auth/login  │
                │                       │
   ┌────────────▼────────────────┐     │
   │  Backend API Server         │     │
   │ http://localhost:5000       │     │
   │                             │     │
   │ - Processes login request   │     │
   │ - Validates credentials     │     │
   │ - Generates JWT token       │     │
   │ - Returns response          │     │
   └────────────┬────────────────┘     │
                │                       │
                │ Response with token   │
                │                       │
   ┌────────────▼────────────────┐     │
   │ Frontend stores token       │     │
   │ in localStorage             │     │
   └─────────────────────────────┘     │
                                       │
                                       │
   ┌────────────────────────────────────┘
   │
   │ (3) Future requests include token
   │ Authorization: Bearer <token>
   │
   └───► Backend API processes requests
```

---

## 9. WHAT EACH API ENDPOINT DOES

| Endpoint | Method | Purpose | Connected? |
|----------|--------|---------|-----------|
| `/api/auth/login` | POST | User login | ✅ Test it |
| `/api/auth/register` | POST | New user signup | ✅ Test it |
| `/api/products` | GET | Get all products | ✅ Test it |
| `/api/orders` | POST | Create order | ✅ After login |
| `/api/orders/customer/my-orders` | GET | Get my orders | ✅ After login |
| `/api/payments/upi` | POST | UPI payment | ✅ Test it |

---

## 10. TROUBLESHOOTING CONNECTION ISSUES

### ❌ "Backend not responding"
```powershell
# Check if port 5000 is listening
netstat -ano -p tcp | Select-String ":5000"

# If NOT found, restart backend:
cd backend
node server-mock-v2.js
```

### ❌ "Connection refused"
```powershell
# Kill process on port 5000
Get-Process -Id <PID> | Stop-Process -Force

# Restart backend
node server-mock-v2.js
```

### ❌ "Frontend can't reach backend"
```
Check REACT_APP_API_URL in frontend/.env
Should be: http://localhost:5000/api
```

### ✅ Everything connected?
```
1. Frontend loads at http://localhost:3000
2. Can login with: farmer@test.com / password123
3. Dashboard shows products from backend
4. Orders are fetched from backend
```

---

## 11. REAL-TIME CONNECTION MONITOR

### PowerShell Script to Monitor Connection
```powershell
# Save as monitor.ps1
while($true) {
    Clear-Host
    Write-Host "=== AGRICULTURE PLATFORM STATUS ===" -ForegroundColor Cyan
    
    # Check processes
    $nodes = Get-Process node -ErrorAction SilentlyContinue
    Write-Host "Node Processes: $($nodes.Count)" -ForegroundColor Yellow
    
    # Check ports
    $port5000 = netstat -ano -p tcp 2>$null | Select-String ":5000.*LISTENING"
    $port3000 = netstat -ano -p tcp 2>$null | Select-String ":3000.*LISTENING"
    
    Write-Host "Backend (5000): $(if($port5000){'✅ Running'}else{'❌ Stopped'})" -ForegroundColor $(if($port5000){'Green'}else{'Red'})
    Write-Host "Frontend (3000): $(if($port3000){'✅ Running'}else{'❌ Stopped'})" -ForegroundColor $(if($port3000){'Green'}else{'Red'})
    
    # Test API
    try {
        $api = Invoke-RestMethod 'http://localhost:5000/api/products' -TimeoutSec 2 -ErrorAction Stop
        Write-Host "API Response: ✅ Connected ($($api.products.Count) products)" -ForegroundColor Green
    } catch {
        Write-Host "API Response: ❌ Not responding" -ForegroundColor Red
    }
    
    Write-Host ""
    Write-Host "Last updated: $(Get-Date)"
    Start-Sleep -Seconds 5
}

# Run it:
# powershell -ExecutionPolicy Bypass -File monitor.ps1
```

---

## QUICK VERIFICATION CHECKLIST

- [ ] **Backend Running**: `Get-Process node` shows backend process
- [ ] **Port 5000 Listening**: `netstat` shows port 5000 LISTENING
- [ ] **API Responds**: `Invoke-RestMethod 'http://localhost:5000/api/products'` returns products
- [ ] **Frontend Running**: `Get-Process node` shows frontend process
- [ ] **Port 3000 Listening**: `netstat` shows port 3000 LISTENING
- [ ] **Can Login**: Test login with farmer@test.com in browser
- [ ] **Dashboard Shows Data**: Farmer dashboard displays products from backend
- [ ] **Network Connection**: Can access from 169.254.147.157:3000

---

**If all checks pass ✅, your backend connection is working perfectly!**
