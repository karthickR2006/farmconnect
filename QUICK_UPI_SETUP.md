# UPI Payment Quick Setup

## 5-Minute Setup Guide

### Step 1: Get Razorpay Credentials
1. Sign up at https://razorpay.com (free account)
2. Go to Dashboard → Settings → API Keys
3. Copy both **Key ID** and **Key Secret**

### Step 2: Update Environment Variables

#### Backend (.env)
```bash
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
```

#### Frontend (.env)
```bash
REACT_APP_RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxxxx
```

### Step 3: Restart Servers
```bash
# Terminal 1 - Backend
cd backend
npm start

# Terminal 2 - Frontend  
cd frontend
npm start
```

### Step 4: Test UPI Payment

1. Go to http://localhost:3000
2. Add items to cart
3. Go to Checkout
4. Select "📱 UPI Payment"
5. Click "Place Order"
6. Use test UPI ID: `success@razorpay`
7. Complete payment

### That's It! 🎉

UPI payments are now live on your platform!

---

## What's New?

### ✅ Implemented Features
- **UPI Payment Method** - Full integration with Razorpay
- **Payment Verification** - Secure signature verification
- **Order Status Updates** - Automatic status updates after payment
- **Transaction Tracking** - Store UPI IDs and transaction details
- **Error Handling** - Retry mechanism for failed payments
- **Real-time Status** - Check payment status on demand

### 📱 UPI Apps Supported
- Google Pay
- PhonePe
- WhatsApp Pay
- BHIM
- Paytm
- Amazon Pay
- And 50+ other UPI apps

### 🔒 Security Features
- HMAC-SHA256 signature verification
- PCI DSS compliant payment processing
- End-to-end encryption
- No sensitive data logging
- RBI compliant

---

## API Endpoints Summary

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/payments/razorpay/initiate` | POST | Start UPI payment |
| `/api/payments/razorpay/verify` | POST | Verify payment completion |
| `/api/payments/upi/initiate` | POST | Direct UPI initiation |
| `/api/payments/upi/status/:id` | GET | Check payment status |

---

## Testing Checklist

- [ ] Environment variables configured
- [ ] Backend server running
- [ ] Frontend server running
- [ ] Razorpay script loading
- [ ] UPI payment option visible in checkout
- [ ] Test payment completes successfully
- [ ] Order marked as "confirmed" after payment
- [ ] Payment details stored in database
- [ ] User redirected to orders page

---

## Next: Enable in Production

When ready for production:

1. Go to Razorpay Dashboard → Settings
2. Switch from Test Mode to Live Mode
3. Update environment variables with Live Keys
4. Your platform is now accepting real payments!

---

## Support Resources

- 📖 [Razorpay Docs](https://razorpay.com/docs/)
- 🎓 [UPI Integration Guide](./UPI_PAYMENT_GUIDE.md)
- 💬 Razorpay Support Chat (24/7)
- 📧 Email: support@razorpay.com

---

## Common Issues & Solutions

### Issue: Payment button not responding
**Solution:** 
- Check browser console for errors
- Verify Razorpay script is loaded
- Clear browser cache

### Issue: "Invalid signature"
**Solution:**
- Verify Key Secret in environment
- Check order ID format
- Ensure no special characters in IDs

### Issue: UPI app not opening
**Solution:**
- Check if UPI app is installed
- Try different UPI app
- Refresh page and retry

---

## Performance Tips

1. **Use Test Keys Initially**
   - Test with Razorpay sandbox first
   - No real transactions occur

2. **Monitor Payment Success Rate**
   - Track via Razorpay Dashboard
   - Identify any UPI app issues

3. **Implement Webhooks** (Optional)
   - Get real-time payment notifications
   - Update order status automatically

---

## Going Live Checklist

- [ ] Razorpay live keys configured
- [ ] SSL certificate installed
- [ ] Payment verification working
- [ ] Error handling in place
- [ ] User notifications configured
- [ ] Order emails working
- [ ] Refund process ready
- [ ] Support team trained

---

*Last Updated: February 5, 2026*
