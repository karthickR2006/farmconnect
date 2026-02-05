# Server.js Integration Code

## Adding UPI Payment Support to Your Server

This file shows exactly what code to add to your `backend/server.js` to enable UPI payments with webhook support.

---

## Option 1: Minimal Setup (Only UPI Payments)

Add these lines to your existing server.js:

```javascript
// ... your existing imports ...

const paymentRoutes = require('./routes/payments');  // Already exists
const webhookRoutes = require('./routes/webhooks');   // ADD THIS NEW LINE

// ... your existing middleware ...

app.use(express.json());

// Register routes - ADD WEBHOOK ROUTE
app.use('/api/payments', paymentRoutes);
app.use('/api/webhooks', webhookRoutes);  // ADD THIS LINE

// ... rest of your server code ...
```

---

## Option 2: Complete Server Template

Here's a complete `server.js` with UPI and webhooks fully configured:

```javascript
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// =============================================
// MIDDLEWARE CONFIGURATION
// =============================================

// IMPORTANT: Configure webhook with raw body FIRST
// Webhooks need raw JSON body for signature verification
app.use('/api/webhooks', express.raw({ type: 'application/json' }));

// Then configure JSON parser for regular requests
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS Configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(cors(corsOptions));

// =============================================
// ROUTE IMPORTS
// =============================================

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const paymentRoutes = require('./routes/payments');
const adminRoutes = require('./routes/admin');
const userRoutes = require('./routes/users');
const locationRoutes = require('./routes/location');
const webhookRoutes = require('./routes/webhooks');  // NEW!

// =============================================
// REGISTER ROUTES
// =============================================

// Webhooks FIRST (with raw body parser)
app.use('/api/webhooks', webhookRoutes);

// Regular API routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/location', locationRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'Server is running',
    timestamp: new Date().toISOString(),
    features: {
      payments: 'enabled',
      upi: 'enabled',
      webhooks: 'enabled',
    },
  });
});

// =============================================
// DATABASE CONNECTION
// =============================================

mongoose.connect(
  process.env.MONGODB_URI || 'mongodb://localhost:27017/agriculture',
  {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  }
)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

// =============================================
// ERROR HANDLING MIDDLEWARE
// =============================================

// 404 Not Found Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl,
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Error:', err);

  // Don't expose error details in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  const errorMessage = isDevelopment ? err.message : 'Internal server error';

  res.status(err.status || 500).json({
    success: false,
    message: errorMessage,
    ...(isDevelopment && { stack: err.stack }),
  });
});

// =============================================
// SERVER STARTUP
// =============================================

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || 'localhost';

app.listen(PORT, HOST, () => {
  console.log(`
╔════════════════════════════════════════════════════════╗
║     Agriculture Platform Server Started!              ║
╠════════════════════════════════════════════════════════╣
║ 🚀 Server: http://${HOST}:${PORT}
║ 📱 UPI Payments: Enabled
║ 🔔 Webhooks: Enabled at /api/webhooks/razorpay
║ 💾 Database: ${mongoose.connection.readyState === 1 ? '✅ Connected' : '⚠️ Connecting...'}
║ 🔐 CORS: Enabled for ${process.env.FRONTEND_URL || 'http://localhost:3000'}
╠════════════════════════════════════════════════════════╣
║ Features:
║ ✅ UPI Payments (Google Pay, PhonePe, BHIM, etc)
║ ✅ Card Payments (Razorpay)
║ ✅ Wallet Payments
║ ✅ Cash on Delivery (COD)
║ ✅ Real-time Webhooks
║ ✅ Order Management
║ ✅ User Authentication
╚════════════════════════════════════════════════════════╝
  `);
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  process.exit(0);
});

module.exports = app;
```

---

## Option 3: Minimal Changes Only

If you already have a working server, just add these lines:

```javascript
// Add to imports section
const webhookRoutes = require('./routes/webhooks');

// Add to middleware (BEFORE express.json())
app.use('/api/webhooks', express.raw({ type: 'application/json' }));

// Add to routes section
app.use('/api/webhooks', webhookRoutes);
```

---

## Important Notes

### ⚠️ Critical: Raw Body Parser Position

The webhook route MUST use raw body parser and be registered BEFORE the JSON parser:

```javascript
// ❌ WRONG - Will fail
app.use(express.json());
app.use('/api/webhooks', webhookRoutes);

// ✅ CORRECT - Webhooks first with raw body
app.use('/api/webhooks', express.raw({ type: 'application/json' }));
app.use(express.json());
app.use('/api/webhooks', webhookRoutes);
```

### Why This Matters
- Webhooks need the raw request body to verify signature
- JSON parser parses the body, making signature verification impossible
- That's why webhooks must be configured first

---

## Environment Variables Required

Add these to your `.env` file:

```bash
# Razorpay Configuration
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
RAZORPAY_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxx

# Server Configuration
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/agriculture
```

---

## File Structure After Integration

```
backend/
├── server.js                    ← Updated with webhook routes
├── .env                         ← Updated with Razorpay keys
├── routes/
│   ├── auth.js
│   ├── products.js
│   ├── orders.js
│   ├── payments.js             ← Enhanced
│   ├── webhooks.js             ← NEW!
│   ├── users.js
│   ├── admin.js
│   └── location.js
├── models/
│   ├── User.js
│   ├── Product.js
│   ├── Order.js
│   ├── Payment.js              ← Already has UPI support
│   └── ...
├── middleware/
│   └── auth.js
├── tests/
│   └── upi-payment.test.js     ← NEW!
├── config/
│   └── database.js
└── package.json
```

---

## Testing the Integration

### 1. Start Server
```bash
cd backend
npm start
```

You should see:
```
╔════════════════════════════════════════════════════════╗
║     Agriculture Platform Server Started!              ║
╠════════════════════════════════════════════════════════╣
║ 🚀 Server: http://localhost:5000
║ 📱 UPI Payments: Enabled
║ 🔔 Webhooks: Enabled at /api/webhooks/razorpay
║ 💾 Database: ✅ Connected
```

### 2. Test Health Endpoint
```bash
curl http://localhost:5000/api/health
```

Expected response:
```json
{
  "status": "Server is running",
  "timestamp": "2026-02-05T10:30:00.000Z",
  "features": {
    "payments": "enabled",
    "upi": "enabled",
    "webhooks": "enabled"
  }
}
```

### 3. Test Payment Endpoint
```bash
curl -X POST http://localhost:5000/api/payments/razorpay/initiate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "orderId": "order_id_here",
    "amount": 1000,
    "method": "upi"
  }'
```

---

## Troubleshooting

### Issue: "Cannot find module 'webhooks.js'"
**Solution:** Make sure `backend/routes/webhooks.js` exists

### Issue: Webhooks not receiving payloads
**Solution:** Check the order of middleware in server.js

### Issue: "Invalid signature" errors
**Solution:** Verify `RAZORPAY_WEBHOOK_SECRET` in .env matches Razorpay dashboard

### Issue: Port already in use
**Solution:** Change PORT in .env or kill process using the port

---

## Next Steps

1. ✅ Update server.js with webhook routes
2. ✅ Create/verify `.env` has Razorpay keys
3. ✅ Test health endpoint
4. ✅ Test payment flow
5. ✅ Setup webhook in Razorpay dashboard
6. ✅ Test webhook delivery
7. ✅ Go to production!

---

## Complete Checklist

- [ ] Webhook route imported and registered
- [ ] Raw body parser configured BEFORE JSON parser
- [ ] Environment variables updated
- [ ] Server starts without errors
- [ ] Health endpoint returns correct response
- [ ] Payment endpoint accessible
- [ ] Webhook endpoint accessible
- [ ] Tests pass
- [ ] Ready for production

---

For detailed webhook setup, see: [WEBHOOK_INTEGRATION_GUIDE.md](./WEBHOOK_INTEGRATION_GUIDE.md)

For complete guide, see: [UPI_PAYMENT_GUIDE.md](./UPI_PAYMENT_GUIDE.md)
