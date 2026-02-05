# UPI Payment Integration Guide

## Overview
UPI (Unified Payments Interface) is now fully integrated into the Agriculture Platform. Users can pay for orders using UPI apps like Google Pay, PhonePe, BHIM, WhatsApp Pay, and others.

## Features Implemented

### 1. **Backend Payment Processing**
- **Endpoint**: `POST /api/payments/razorpay/initiate`
- **UPI Support**: Native UPI payment initiation through Razorpay
- **Signature Verification**: Secure payment verification with HMAC-SHA256
- **UPI Details Storage**: Tracks UPI ID for transaction records

### 2. **Payment Verification**
- **Endpoint**: `POST /api/payments/razorpay/verify`
- **Enhanced Validation**: 
  - Signature verification for security
  - Razorpay API verification
  - Order status updates
  - Transaction tracking

### 3. **UPI Status Checking**
- **Endpoint**: `GET /api/payments/upi/status/:paymentId`
- **Real-time Status**: Check payment status without waiting
- **Transaction Details**: View transaction ID and UPI ID

## How to Use

### For Customers

1. **Select UPI Payment Method**
   - Go to Checkout page
   - Choose "📱 UPI Payment" option
   - Confirm delivery address

2. **Complete Payment**
   - Click "Place Order"
   - Razorpay payment dialog opens
   - Select your UPI app (Google Pay, PhonePe, etc.)
   - Enter UPI ID and complete transaction
   - System automatically verifies payment

3. **Order Confirmation**
   - Receive instant confirmation
   - Order automatically marked as "confirmed"
   - Receive order details email

### Configuration Required

#### Environment Variables
Add to your `.env` file:
```
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
REACT_APP_RAZORPAY_KEY_ID=your_razorpay_key_id
```

#### Get Razorpay Credentials
1. Go to [Razorpay Dashboard](https://dashboard.razorpay.com)
2. Navigate to Settings → API Keys
3. Copy Key ID and Key Secret
4. Add to environment variables

## Database Schema

### Payment Model
```javascript
{
  order: ObjectId,           // Reference to Order
  customer: ObjectId,        // Reference to User
  amount: Number,            // Payment amount in INR
  currency: String,          // "INR" (default)
  method: String,            // "upi", "card", "wallet", "cod"
  status: String,            // "initiated", "processing", "completed", "failed"
  transactionId: String,     // Unique transaction ID
  razorpayPaymentId: String, // Razorpay payment reference
  
  upiDetails: {
    upiId: String            // User's UPI ID
  },
  
  createdAt: Date,
  updatedAt: Date
}
```

## API Endpoints

### 1. Initiate UPI Payment
```http
POST /api/payments/razorpay/initiate
Content-Type: application/json
Authorization: Bearer <token>

{
  "orderId": "order_id",
  "amount": 1500,
  "method": "upi"
}
```

**Response:**
```json
{
  "success": true,
  "payment": {
    "id": "order_xxxx",
    "amount": 150000,
    "currency": "INR"
  },
  "paymentId": "payment_id"
}
```

### 2. Verify UPI Payment
```http
POST /api/payments/razorpay/verify
Content-Type: application/json
Authorization: Bearer <token>

{
  "orderId": "order_id",
  "paymentId": "razorpay_payment_id",
  "razorpayOrderId": "razorpay_order_id",
  "signature": "signature_from_razorpay"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Payment verified and completed successfully",
  "paymentDetails": {
    "paymentId": "payment_id",
    "orderId": "order_id",
    "amount": 1500,
    "method": "upi",
    "status": "completed"
  }
}
```

### 3. Check UPI Payment Status
```http
GET /api/payments/upi/status/:paymentId
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "paymentStatus": "completed",
  "transactionId": "pay_xxxxx",
  "upiId": "user@upi",
  "amount": 1500,
  "createdAt": "2026-02-05T10:30:00Z"
}
```

## Payment Flow

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Customer Selects UPI Payment & Fills Address            │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. Order Created (status: pending, paymentStatus: pending)  │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. Payment Initiated (status: initiated)                    │
│    Razorpay Order Created                                   │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. Razorpay Dialog Opens                                    │
│    Customer Opens UPI App (Google Pay, PhonePe, etc)       │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. Payment Processed by Bank                                │
│    UPI App Shows Confirmation                              │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. Backend Verifies Payment                                 │
│    Signature verified with Razorpay secret                 │
│    UPI ID stored in payment record                         │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 7. Order Confirmed (status: confirmed, paymentStatus: done)│
│    Customer Receives Confirmation                          │
│    Farmer Receives Order Notification                      │
└─────────────────────────────────────────────────────────────┘
```

## Security Features

1. **Signature Verification**
   - HMAC-SHA256 signature validation
   - Prevents unauthorized transactions
   - Uses Razorpay secret key

2. **Secure Payment Gateway**
   - PCI DSS compliant
   - End-to-end encryption
   - Hosted on Razorpay servers

3. **Order Validation**
   - Verifies order exists and is valid
   - Prevents double payments
   - Tracks transaction IDs

4. **Data Protection**
   - UPI IDs stored securely
   - Sensitive data not logged
   - Compliant with RBI guidelines

## Troubleshooting

### Payment Not Going Through
1. Check Razorpay API keys in environment
2. Verify order was created successfully
3. Ensure amount is correct (in INR)
4. Check network connectivity

### Signature Verification Failed
1. Verify Razorpay Key Secret is correct
2. Check timestamp hasn't expired
3. Ensure correct order ID is being used

### UPI App Not Opening
1. Ensure Razorpay script loaded successfully
2. Check browser supports cross-site requests
3. Try different UPI app
4. Refresh and retry

## Testing

### Test Mode (Using Razorpay Test Keys)
1. Use any test UPI ID: `success@razorpay`
2. Payment will auto-complete
3. No real money deducted
4. Perfect for development

### Recommended Test UPI IDs
- `success@razorpay` - Auto-complete in 2 seconds
- `failure@razorpay` - Auto-fail payment
- `timeout@razorpay` - Timeout after 15 minutes

## Frontend Components

### UPI Payment Component
Located at: `frontend/src/components/UPIPayment.js`

Features:
- Dedicated UPI payment UI
- Real-time status checking
- Retry mechanism
- Payment confirmation

### Checkout Page Integration
Located at: `frontend/src/pages/customer/Checkout.js`

- UPI payment option selection
- Razorpay dialog integration
- Order creation before payment
- Payment verification

## Next Steps

1. **Add Payment Analytics**
   - Track UPI vs other payment methods
   - Monitor success/failure rates
   - Revenue by payment method

2. **Implement Refunds**
   - Add refund API endpoint
   - Handle refund status tracking
   - Auto-refund for cancelled orders

3. **Add Recurring Payments**
   - Subscription support
   - Auto-renewal for farmers
   - Subscription management

4. **Integrate Additional Methods**
   - Netbanking
   - EMI options
   - International cards

## Support

For issues or questions:
1. Check Razorpay documentation: https://razorpay.com/docs/
2. Review payment logs in MongoDB
3. Contact Razorpay support
4. Check UPI app for specific error codes

## Important Notes

- ✅ UPI payments are real-time
- ✅ No additional transaction fees
- ✅ Works across all major UPI apps
- ✅ Secure and encrypted
- ✅ Instant order confirmation
- ✅ 24/7 availability
- ⚠️ 15-minute payment timeout
- ⚠️ Customer must have UPI app installed
- ⚠️ Requires active internet connection

## Compliance

- Follows NPCI guidelines for UPI
- Compliant with RBI regulations
- PCI DSS Level 1 certified (Razorpay)
- GDPR compliant for EU users
- ISO 27001 certified infrastructure
