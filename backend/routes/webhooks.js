const express = require('express');
const crypto = require('crypto');
const Payment = require('../models/Payment');
const Order = require('../models/Order');

const router = express.Router();

/**
 * Razorpay Webhook Handler
 * 
 * This endpoint handles real-time payment notifications from Razorpay.
 * Perfect for handling payments asynchronously and updating order status
 * without waiting for client confirmation.
 * 
 * Setup Instructions:
 * 1. Go to Razorpay Dashboard → Settings → Webhooks
 * 2. Add URL: https://your-domain.com/api/webhooks/razorpay
 * 3. Select events: payment.authorized, payment.failed
 * 4. Copy Webhook Secret and add to .env as RAZORPAY_WEBHOOK_SECRET
 */

router.post('/razorpay', async (req, res) => {
  try {
    const event = req.body.event;
    const payload = req.body.payload;

    // Verify webhook signature
    const signature = req.headers['x-razorpay-signature'];
    if (!verifySignature(req.body, signature)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid webhook signature',
      });
    }

    // Handle different payment events
    switch (event) {
      case 'payment.authorized':
        await handlePaymentAuthorized(payload);
        break;

      case 'payment.captured':
        await handlePaymentCaptured(payload);
        break;

      case 'payment.failed':
        await handlePaymentFailed(payload);
        break;

      case 'payment.upi.pending':
        await handleUPIPending(payload);
        break;

      default:
        console.log('Unhandled webhook event:', event);
    }

    // Always return 200 to acknowledge webhook
    res.json({
      success: true,
      message: 'Webhook processed',
    });
  } catch (error) {
    console.error('Webhook error:', error);
    // Still return 200 to prevent Razorpay retries
    res.json({
      success: false,
      message: error.message,
    });
  }
});

/**
 * Verify Razorpay webhook signature
 * Ensures webhook is actually from Razorpay
 */
function verifySignature(body, signature) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret || !signature) return false;

    const message = JSON.stringify(body);
    const hash = crypto
      .createHmac('sha256', secret)
      .update(message)
      .digest('hex');

    return hash === signature;
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}

/**
 * Handle payment.authorized event
 * Triggered when payment is authorized (not yet captured)
 */
async function handlePaymentAuthorized(payload) {
  try {
    const { id, order_id, amount, receipt, notes } = payload.payment;

    const payment = await Payment.findOne({
      razorpayPaymentId: id,
    });

    if (payment) {
      payment.status = 'processing';
      payment.transactionId = id;
      await payment.save();

      console.log(`Payment authorized: ${id}`);
    }
  } catch (error) {
    console.error('Error handling payment authorized:', error);
  }
}

/**
 * Handle payment.captured event
 * Triggered when payment is successfully captured
 */
async function handlePaymentCaptured(payload) {
  try {
    const { id, vpa, method } = payload.payment;

    const payment = await Payment.findOne({
      razorpayPaymentId: id,
    });

    if (payment) {
      // Update payment status
      payment.status = 'completed';
      payment.transactionId = id;

      // Store UPI ID if this is a UPI transaction
      if (method === 'upi' && vpa) {
        payment.upiDetails = {
          upiId: vpa,
        };
      }

      await payment.save();

      // Update order status
      const order = await Order.findById(payment.order);
      if (order) {
        order.paymentStatus = 'completed';
        order.status = 'confirmed';
        await order.save();

        console.log(
          `Payment captured for order ${order.orderNumber}: ${id}`
        );
      }
    }
  } catch (error) {
    console.error('Error handling payment captured:', error);
  }
}

/**
 * Handle payment.failed event
 * Triggered when payment fails
 */
async function handlePaymentFailed(payload) {
  try {
    const { id, error_code, error_description } = payload.payment;

    const payment = await Payment.findOne({
      razorpayPaymentId: id,
    });

    if (payment) {
      payment.status = 'failed';
      payment.transactionId = id;
      payment.failureReason = error_description;
      await payment.save();

      // Update order status
      const order = await Order.findById(payment.order);
      if (order) {
        order.paymentStatus = 'failed';
        // Keep order in pending state for retry
        await order.save();

        console.log(
          `Payment failed for order ${order.orderNumber}: ${error_description}`
        );
      }
    }
  } catch (error) {
    console.error('Error handling payment failed:', error);
  }
}

/**
 * Handle payment.upi.pending event
 * Triggered when UPI payment is pending (waiting for user authorization)
 */
async function handleUPIPending(payload) {
  try {
    const { id, vpa } = payload.payment;

    const payment = await Payment.findOne({
      razorpayPaymentId: id,
    });

    if (payment) {
      payment.status = 'processing';
      payment.transactionId = id;
      if (vpa) {
        payment.upiDetails = { upiId: vpa };
      }
      await payment.save();

      console.log(`UPI payment pending: ${id}`);
    }
  } catch (error) {
    console.error('Error handling UPI pending:', error);
  }
}

module.exports = router;

/**
 * USAGE GUIDE
 * 
 * 1. Setup Webhook in Razorpay Dashboard:
 *    - Dashboard → Settings → Webhooks
 *    - Add URL: https://yourdomain.com/api/webhooks/razorpay
 *    - Select events you want to receive
 *    - Copy Webhook Secret
 * 
 * 2. Update .env:
 *    RAZORPAY_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxx
 * 
 * 3. Register in server.js:
 *    app.use('/api/webhooks', require('./routes/webhooks'));
 * 
 * 4. Test Webhook:
 *    - Use Razorpay Test Mode
 *    - Make a test payment
 *    - Webhook will be triggered automatically
 * 
 * 5. Monitor Webhooks:
 *    - Check Razorpay Dashboard → Webhooks section
 *    - View delivery status and responses
 * 
 * WEBHOOK EVENTS:
 * - payment.authorized: Payment authorized but not captured
 * - payment.captured: Payment successfully captured
 * - payment.failed: Payment failed
 * - payment.upi.pending: UPI payment waiting for authorization
 * 
 * BENEFITS OF WEBHOOKS:
 * ✓ Real-time order updates
 * ✓ No polling required
 * ✓ Handles async payments
 * ✓ Works offline
 * ✓ Automatic retries
 * ✓ Secure signature verification
 * 
 * SECURITY:
 * - All webhooks are signed with HMAC-SHA256
 * - Signature verified before processing
 * - Only genuine Razorpay events are processed
 * - Secret key never exposed
 */
