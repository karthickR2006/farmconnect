# 🎨 UPI Payment Flow - Visual Guide

## 1. CHECKOUT FLOW

```
┌─────────────────────────────────────────────────────────────┐
│                    AGRICULTURE PLATFORM                      │
│                        🛒 CHECKOUT                           │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │  Add Items Cart  │
                    └────────┬─────────┘
                             │
                    ┌────────▼────────┐
                    │  Fill Address   │
                    └────────┬────────┘
                             │
        ┌────────────────────┴────────────────────┐
        │                                         │
        ▼                                         ▼
   📱 UPI Payment              💳 Card Payment
        │                                         │
        ▼                                         ▼
  ✓ Google Pay            ✓ Credit/Debit
  ✓ PhonePe               ✓ Razorpay
  ✓ BHIM                  ✓ Verified
  ✓ WhatsApp Pay
        │                                         │
        └────────────────────┬────────────────────┘
                             │
                    ┌────────▼────────┐
                    │  Place Order    │
                    │  Button Click   │
                    └────────┬────────┘
```

---

## 2. ORDER CREATION FLOW

```
┌──────────────────────────────────────────────────────────┐
│                   PLACE ORDER BUTTON                     │
└─────────────────────────────┬──────────────────────────┘
                              │
                    ┌─────────▼────────┐
                    │ VALIDATE ADDRESS │
                    └────────┬─────────┘
                             │
                      ✓ Not empty
                      ✓ Valid format
                             │
                    ┌─────────▼──────────┐
                    │ CREATE ORDER       │
                    │ Status: pending    │
                    │ Payment: pending   │
                    └────────┬──────────┘
                             │
                    ┌─────────▼───────────┐
                    │ ORDER CREATED       │
                    │ ✓ Order ID: xxxxx   │
                    │ ✓ Amount: ₹5000     │
                    │ ✓ Items: 3 products │
                    └─────────┬───────────┘
                              │
                    Return to Frontend
```

---

## 3. PAYMENT INITIATION FLOW

```
┌────────────────────────────────────────────────────────────┐
│                 RAZORPAY PAYMENT INIT                      │
│           (Called from Checkout Component)                 │
└──────────────────┬───────────────────────────────────────┘
                   │
        ┌──────────▼──────────┐
        │  Backend Receives   │
        │  - orderId          │
        │  - amount (₹5000)   │
        │  - method: "upi"    │
        └──────────┬──────────┘
                   │
        ┌──────────▼───────────┐
        │ Validate Order Exists│
        └──────────┬───────────┘
                   │
          ✓ Order found
          ✓ Not cancelled
                   │
        ┌──────────▼──────────────┐
        │ Create Razorpay Order   │
        │ Amount: 500000 (paise)  │
        └──────────┬──────────────┘
                   │
        ┌──────────▼──────────────┐
        │ Save Payment Record     │
        │ Status: "initiated"     │
        │ Method: "upi"           │
        └──────────┬──────────────┘
                   │
        ┌──────────▼──────────────┐
        │ Return to Frontend      │
        │ ✓ paymentId            │
        │ ✓ razorpayOrder        │
        └──────────┬──────────────┘
                   │
              Frontend:
              Display Razorpay Dialog
```

---

## 4. RAZORPAY DIALOG FLOW

```
┌────────────────────────────────────────────────────┐
│              RAZORPAY PAYMENT DIALOG               │
│                 (Hosted Checkout)                  │
└──────────────────────┬──────────────────────────┘
                       │
        ┌──────────────▼─────────────┐
        │   Select Payment Method    │
        │   (Razorpay handles this)  │
        │                            │
        │  ✓ Google Pay              │
        │  ✓ PhonePe                 │
        │  ✓ BHIM                    │
        │  ✓ WhatsApp Pay            │
        │  ✓ Other UPI apps          │
        └──────────┬─────────────────┘
                   │
        ┌──────────▼────────────┐
        │   User Selects UPI    │
        │      (e.g., Google    │
        │         Pay)          │
        └──────────┬────────────┘
                   │
        ┌──────────▼────────────┐
        │  Enter UPI ID or use  │
        │  saved UPI profile    │
        └──────────┬────────────┘
                   │
        ┌──────────▼────────────┐
        │  Authenticate with    │
        │  PIN/Biometric/OTP    │
        └──────────┬────────────┘
                   │
        ┌──────────▼────────────┐
        │  Bank Processes       │
        │  Payment              │
        └──────────┬────────────┘
                   │
        ┌──────────▼────────────┐
        │  Razorpay Confirms    │
        │  Payment              │
        └──────────┬────────────┘
                   │
        Handler Callback
        {
          razorpay_order_id,
          razorpay_payment_id,
          razorpay_signature
        }
```

---

## 5. PAYMENT VERIFICATION FLOW

```
┌────────────────────────────────────────────────────────────┐
│              PAYMENT VERIFICATION (BACKEND)                │
│          (Called from Razorpay Success Handler)           │
└──────────────────┬───────────────────────────────────────┘
                   │
        ┌──────────▼──────────┐
        │ Receive Parameters  │
        │ - orderId           │
        │ - paymentId         │
        │ - razorpayOrderId   │
        │ - signature         │
        └──────────┬──────────┘
                   │
        ┌──────────▼──────────────────┐
        │ VERIFY SIGNATURE             │
        │ HMAC-SHA256                  │
        │                              │
        │ body = rzOrder + "|" + rPayId│
        │ hash = HMAC(secret, body)    │
        │ Verify: hash === signature   │
        └──────────┬──────────────────┘
                   │
          ✓ Signature Valid
                   │
        ┌──────────▼─────────────────┐
        │ Find Payment Record         │
        │ Update Status: "completed"  │
        │ Save Transaction ID         │
        │ Save UPI ID (if available)  │
        └──────────┬─────────────────┘
                   │
        ┌──────────▼─────────────────┐
        │ Find Order Record           │
        │ Update paymentStatus: "done"│
        │ Update status: "confirmed"  │
        │ Save Payment Reference      │
        └──────────┬─────────────────┘
                   │
        ┌──────────▼─────────────────┐
        │ Return Success Response     │
        │ {                           │
        │   success: true,            │
        │   message: "Payment OK"     │
        │ }                           │
        └──────────┬─────────────────┘
                   │
              Frontend:
              - Show success message
              - Clear cart
              - Redirect to /orders
```

---

## 6. WEBHOOK FLOW (OPTIONAL)

```
┌────────────────────────────────────────────────────────────┐
│                    RAZORPAY WEBHOOK                        │
│         (Real-time notification from Razorpay)             │
└──────────────────┬───────────────────────────────────────┘
                   │
        ┌──────────▼────────────────┐
        │ Payment Captured by        │
        │ Razorpay                   │
        └──────────┬─────────────────┘
                   │
        ┌──────────▼────────────────┐
        │ Razorpay Sends Webhook     │
        │ Event: "payment.captured"  │
        │ To: /api/webhooks/razorpay │
        └──────────┬─────────────────┘
                   │
        ┌──────────▼──────────────────┐
        │ VERIFY WEBHOOK SIGNATURE    │
        │ HMAC-SHA256 (webhook secret)│
        └──────────┬──────────────────┘
                   │
          ✓ Signature Valid
                   │
        ┌──────────▼──────────────────┐
        │ Process Webhook Event       │
        │                             │
        │ - Find Payment Record       │
        │ - Update: status = completed│
        │ - Save transaction details  │
        │ - Store UPI ID              │
        └──────────┬──────────────────┘
                   │
        ┌──────────▼──────────────────┐
        │ Update Order               │
        │ - status = confirmed        │
        │ - paymentStatus = completed │
        │ - notification sent         │
        └──────────┬──────────────────┘
                   │
        ┌──────────▼──────────────────┐
        │ Return 200 to Razorpay      │
        │ (Acknowledge receipt)       │
        └──────────┬──────────────────┘
                   │
              Database Updated
              Order Confirmed
              (Even if client disconnects)
```

---

## 7. ERROR HANDLING FLOWS

### Payment Cancelled by User
```
User closes Razorpay dialog
         │
         ▼
Modal dismissal event
         │
         ▼
Toast message: "Payment cancelled"
         │
         ▼
User can retry
         │
         ▼
Order remains: pending
Payment remains: initiated
```

### Payment Failed
```
Razorpay detects payment failure
(uses wrong UPI ID, insufficient balance, etc.)
         │
         ▼
Razorpay dialog shows error
         │
         ▼
User closes dialog
         │
         ▼
Frontend receives error response
         │
         ▼
Toast message: "Payment failed"
         │
         ▼
Show retry button
         │
         ▼
User clicks retry
         │
         ▼
Payment flow restarts
```

### Signature Verification Failed
```
Payment received
         │
         ▼
Signature verification fails
         │
         ▼
Log security event
         │
         ▼
Return error response
         │
         ▼
Order remains: pending
Payment marked: failed
         │
         ▼
User can retry payment
```

---

## 8. DATABASE STATE CHANGES

### Payment Record State Transitions
```
Created
  {
    status: "initiated",
    method: "upi",
    amount: 5000
  }
         │
         ▼
Processing
  {
    status: "processing",
    razorpayPaymentId: "pay_xxxxx",
    transactionId: "pay_xxxxx"
  }
         │
         ▼
Completed ✅
  {
    status: "completed",
    upiDetails: { upiId: "user@bankname" },
    transactionId: "pay_xxxxx",
    razorpayPaymentId: "pay_xxxxx"
  }
         OR
Completed ❌
  {
    status: "failed",
    failureReason: "User cancelled"
  }
```

### Order Record State Transitions
```
Created
  {
    status: "pending",
    paymentStatus: "pending"
  }
         │
         ▼
Confirmed ✅
  {
    status: "confirmed",
    paymentStatus: "completed",
    payment: ObjectId
  }
         │
         ▼
Processing
  {
    status: "processing",
    trackingNumber: "TRACK_xxxxx"
  }
         │
         ▼
Shipped
  {
    status: "shipped"
  }
         │
         ▼
Delivered
  {
    status: "delivered"
  }
```

---

## 9. COMMUNICATION BETWEEN SYSTEMS

```
┌─────────────┐
│  FRONTEND   │
│ (React App) │
└──────┬──────┘
       │
       │ POST /api/payments/razorpay/initiate
       │ { orderId, amount, method: "upi" }
       │
       ▼
┌─────────────┐
│  BACKEND    │
│ (Node.js)   │
└──────┬──────┘
       │
       │ Calls Razorpay API
       │ Creates order in DB
       │
       ├─────► Razorpay Gateway
       │       Creates virtual order
       │
       ▼
┌─────────────┐
│  DATABASE   │
│ (MongoDB)   │
└─────────────┘
       ▲
       │
       │ Stores:
       │ - Payment record
       │ - Order updates
```

---

## 10. PAYMENT TIMELINE

```
T0 (User clicks "Place Order")
   └─► Order Created in DB
   └─► Payment Initiated

T1 (Razorpay dialog opens)
   └─► User selects UPI app

T2 (User completes in UPI app)
   └─► Bank processes payment
   └─► UPI app confirms

T3 (Razorpay captures payment)
   └─► Webhook sent (async)

T4 (Frontend receives handler callback)
   └─► Verification starts

T5 (Backend verifies signature)
   └─► Database updated
   └─► Order confirmed

T6 (Frontend redirected)
   └─► Shows success message
   └─► Redirects to /orders

Timeline: T0 → T6 = ~2-5 seconds (typical)
```

---

## 11. USER EXPERIENCE FLOW

```
Customer Journey
│
├─ Views Product
│  └─ Adds to Cart
│     └─ Goes to Checkout
│        └─ Sees payment options:
│           ├─ 💵 Cash on Delivery
│           ├─ 📱 UPI Payment ✨
│           ├─ 💳 Card Payment
│           └─ 🎯 Wallet Payment
│
├─ Selects UPI Payment
│  └─ Enters delivery address
│     └─ Reviews order
│        └─ Clicks "Place Order"
│
├─ Payment Processing
│  └─ Razorpay dialog appears
│     └─ Selects UPI app (Google Pay, etc)
│        └─ Opens UPI app
│           └─ Enters PIN/OTP/Biometric
│              └─ Completes payment
│
├─ Confirmation
│  └─ Sees success message
│     └─ Redirected to orders page
│        └─ Sees order with status: confirmed
│           └─ Receives confirmation email
│
└─ Order Fulfillment
   └─ Farmer receives order
      └─ Prepares shipment
         └─ Marks as shipped
            └─ Customer tracks order
               └─ Receives delivery
```

---

## 12. SECURITY CHECKS AT EACH STAGE

```
Payment Initiation
├─ ✓ User authenticated
├─ ✓ Order exists
├─ ✓ Order not cancelled
└─ ✓ Amount matches

Payment Verification
├─ ✓ Signature verified (HMAC-SHA256)
├─ ✓ Order ID matches
├─ ✓ Amount matches
├─ ✓ Payment ID from Razorpay
└─ ✓ Timestamp valid

Webhook Processing
├─ ✓ Webhook signature verified
├─ ✓ Event source is Razorpay
├─ ✓ Idempotent processing
└─ ✓ Async & safe

Database Updates
├─ ✓ Payment record found
├─ ✓ Order found
├─ ✓ Status transitions valid
└─ ✓ No duplicate processing
```

---

## Summary

This visual guide shows:
✅ Complete payment flow from checkout to confirmation  
✅ System interactions and data flow  
✅ Database state transitions  
✅ Error handling scenarios  
✅ Security checks at each stage  
✅ Timeline of payment processing  
✅ User experience journey  

All integrated into your Agriculture Platform! 🚀
