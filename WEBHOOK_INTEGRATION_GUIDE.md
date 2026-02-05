# Server Integration - How to Register Webhook Routes

## Adding Webhook Support to Your Server

If you want to enable real-time webhook notifications from Razorpay, follow these steps:

### Step 1: Open Your Server File

Find your main server file (usually `backend/server.js` or `backend/index.js`)

### Step 2: Add the Webhook Route Registration

Add this line **before your server starts listening** (typically near other route registrations):

```javascript
// In your server.js file, add this line with other route imports/uses

// Existing routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const paymentRoutes = require('./routes/payments');
const userRoutes = require('./routes/users');

// ADD THIS NEW LINE:
const webhookRoutes = require('./routes/webhooks');

// ... middleware setup ...

// Register routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/users', userRoutes);

// ADD THIS NEW LINE:
app.use('/api/webhooks', webhookRoutes);

// Start server...
```

### Step 3: Important - Configure Raw Body for Webhooks

**⚠️ IMPORTANT: Razorpay webhooks require raw JSON body, not parsed JSON**

Update your middleware configuration:

```javascript
// BEFORE adding webhook routes, configure middleware like this:

// Parse JSON for regular requests
app.use(express.json());

// OR if using specific routes:

// For webhook - use raw body
app.use('/api/webhooks', express.raw({ type: 'application/json' }));

// For regular requests - use JSON parser  
app.use(express.json());

// Register routes AFTER middleware
app.use('/api/webhooks', webhookRoutes);
app.use('/api/payments', paymentRoutes);
```

### Step 4: Update Environment Variables

Add to your `.env` file:

```bash
# Razorpay Configuration
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
RAZORPAY_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxx
```

### Step 5: Get Webhook Secret from Razorpay

1. Log in to [Razorpay Dashboard](https://dashboard.razorpay.com)
2. Go to Settings → Webhooks
3. Click "Create Webhook"
4. Enter your webhook URL: `https://yourdomain.com/api/webhooks/razorpay`
5. Select events:
   - ✅ payment.authorized
   - ✅ payment.captured
   - ✅ payment.failed
   - ✅ payment.upi.pending
6. Click Create
7. Copy the **Webhook Secret** and add to `.env`

### Step 6: Restart Your Server

```bash
npm start
# or
npm run dev
```

### Step 7: Test the Webhook

Make a test payment in the application using Razorpay test mode:

1. Go to Checkout
2. Select UPI Payment
3. Click "Place Order"
4. Use test UPI ID: `success@razorpay`
5. Complete payment

The webhook should be triggered automatically!

### Step 8: Verify Webhook Delivery

1. Go to Razorpay Dashboard → Webhooks
2. Find your webhook
3. Click on it to see delivery history
4. Check response status

---

## Complete Example Server Setup

Here's a complete example of how your `server.js` should look:

```javascript
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// ============= MIDDLEWARE =============

// IMPORTANT: Configure raw body for webhooks FIRST
app.use('/api/webhooks', express.raw({ type: 'application/json' }));

// Then configure JSON parser for regular requests
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// ============= ROUTES =============

// Import route files
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const paymentRoutes = require('./routes/payments');
const userRoutes = require('./routes/users');
const webhookRoutes = require('./routes/webhooks');  // NEW!

// Register routes (webhooks FIRST)
app.use('/api/webhooks', webhookRoutes);  // Must be before body parser override
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/users', userRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running' });
});

// ============= DATABASE =============

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/agriculture', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

// ============= ERROR HANDLING =============

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// ============= START SERVER =============

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📱 UPI Payments: Enabled`);
  console.log(`🔔 Webhooks: Enabled at /api/webhooks`);
});

module.exports = app;
```

---

## Troubleshooting Webhook Issues

### Issue: Webhook Not Triggering

**Solution:**
1. Check webhook URL is publicly accessible (not localhost)
2. Verify webhook secret in `.env` matches Razorpay dashboard
3. Check firewall/security groups allow incoming requests
4. Enable webhook in Razorpay dashboard

### Issue: Signature Verification Failed

**Solution:**
1. Ensure `RAZORPAY_WEBHOOK_SECRET` is exactly as shown in dashboard
2. Don't add extra spaces or quotes
3. Copy-paste directly from Razorpay dashboard
4. Check webhook is using raw body parsing

### Issue: Server Crashes When Webhook Arrives

**Solution:**
1. Check error logs for specific error
2. Ensure raw body parser is configured
3. Verify `req.body` is not already parsed
4. Check MongoDB connection is active

### Issue: "Invalid Signature" Error

**Solution:**
1. Verify webhook secret again
2. Check secret hasn't changed in dashboard
3. Ensure no special characters in secret
4. Try recreating webhook with same events

---

## Testing Webhooks Locally

### Option 1: Use Ngrok (Recommended)

```bash
# Install ngrok
# From: https://ngrok.com/download

# Run ngrok
ngrok http 5000

# You'll get a URL like: https://xxxx-xx-xxx-xxx.ngrok.io

# Update Razorpay webhook URL to:
# https://xxxx-xx-xxx-xxx.ngrok.io/api/webhooks/razorpay

# Make a test payment - webhook will be delivered!
```

### Option 2: Use Webhook Testing Tools

- [Webhook.site](https://webhook.site/) - Temporary webhook URL
- [RequestBin](https://requestbin.com/) - Test webhook delivery
- Postman - Manual webhook simulation

### Option 3: Manual Testing

```bash
curl -X POST http://localhost:5000/api/webhooks/razorpay \
  -H "Content-Type: application/json" \
  -H "X-Razorpay-Signature: test_signature" \
  -d '{
    "event": "payment.captured",
    "payload": {
      "payment": {
        "id": "pay_test_123",
        "vpa": "test@upi",
        "method": "upi"
      }
    }
  }'
```

---

## Best Practices

✅ **Always verify webhook signature** - Security critical  
✅ **Always return 200 response** - Even if processing fails  
✅ **Log all webhook events** - For debugging  
✅ **Handle duplicate events** - Idempotent operations  
✅ **Process asynchronously** - Don't block response  
✅ **Set request timeout** - Prevent hanging  
✅ **Monitor webhook health** - Check delivery rates  

---

## Monitoring Webhooks

### In Razorpay Dashboard

1. Go to Settings → Webhooks
2. Find your webhook
3. Click to expand
4. View delivery history
5. Check success/failure rates
6. Review response bodies

### In Your Application

Add logging to webhook handler:

```javascript
router.post('/razorpay', async (req, res) => {
  const event = req.body.event;
  const timestamp = new Date().toISOString();
  
  console.log(`[${timestamp}] Webhook received: ${event}`);
  
  try {
    // ... process webhook ...
    console.log(`[${timestamp}] Webhook processed successfully`);
  } catch (error) {
    console.error(`[${timestamp}] Webhook error:`, error.message);
  }
  
  res.json({ success: true });
});
```

---

## Going Live

Before deploying to production:

- [ ] Test webhooks with Razorpay test mode
- [ ] Verify webhook secret is secure
- [ ] Test with real UPI apps
- [ ] Monitor webhook delivery
- [ ] Setup error alerts
- [ ] Document webhook behavior
- [ ] Train support team

---

## Files Modified/Created

- ✅ `backend/routes/webhooks.js` - NEW webhook handler
- ✅ `backend/routes/payments.js` - Enhanced payment routes
- ✅ `frontend/src/components/UPIPayment.js` - NEW UPI component
- ✅ `frontend/src/pages/customer/Checkout.js` - Enhanced checkout

---

*For detailed information, see: [UPI_PAYMENT_GUIDE.md](./UPI_PAYMENT_GUIDE.md)*
