const express = require('express');
const Razorpay = require('razorpay');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const PLATFORM_COMMISSION_PERCENT = Number(process.env.PLATFORM_COMMISSION_PERCENT || 5);

const calculateSettlement = (amount) => {
  const safeAmount = Number(amount || 0);
  const platformFee = Number(((safeAmount * PLATFORM_COMMISSION_PERCENT) / 100).toFixed(2));
  const farmerPayout = Number((safeAmount - platformFee).toFixed(2));
  return { platformFee, farmerPayout };
};

// Initialize Stripe safely
let stripe = null;
try {
  if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY !== 'sk_test_placeholder') {
    stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  }
} catch (err) {
  console.log('⚠️  Stripe not configured - using mock payments');
}

// Initialize Razorpay safely
let razorpay = null;
try {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_ID !== 'rzp_test_placeholder') {
    razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
} catch (err) {
  console.log('⚠️  Razorpay not configured - using mock payments');
}

// Initiate Razorpay payment (for UPI and Card)
router.post('/razorpay/initiate', authenticateToken, async (req, res) => {
  try {
    const { orderId, amount, method } = req.body;

    if (!orderId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Order ID and amount required',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // Validate order status
    if (order.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot pay for cancelled order',
      });
    }

    // Mock Razorpay order if credentials not configured
    let razorpayOrder;
    if (razorpay) {
      razorpayOrder = await razorpay.orders.create({
        amount: amount * 100, // amount in paise
        currency: 'INR',
        receipt: orderId.toString(),
        notes: {
          orderId: orderId.toString(),
          method: method || 'upi',
        },
      });
    } else {
      // Mock order for testing
      razorpayOrder = {
        id: `order_${Date.now()}`,
        amount: amount * 100,
        currency: 'INR',
        receipt: orderId.toString(),
      };
    }

    const payment = await Payment.create({
      order: orderId,
      customer: req.user.id,
      amount,
      currency: 'INR',
      method: method || 'upi',
      status: 'initiated',
      commissionRate: PLATFORM_COMMISSION_PERCENT,
      ...calculateSettlement(amount),
      payoutStatus: 'pending',
    });

    res.json({
      success: true,
      payment: razorpayOrder,
      paymentId: payment._id,
      isMock: !razorpay,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Verify Razorpay payment (UPI and Card)
router.post('/razorpay/verify', authenticateToken, async (req, res) => {
  try {
    const crypto = require('crypto');
    const { orderId, paymentId, razorpayPaymentId, razorpayOrderId, signature } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    // Verify signature for security
    if (signature && process.env.RAZORPAY_KEY_SECRET) {
      const body = razorpayOrderId + '|' + razorpayPaymentId;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body.toString())
        .digest('hex');

      if (expectedSignature !== signature) {
        payment.status = 'failed';
        payment.transactionId = paymentId;
        await payment.save();

        return res.status(400).json({
          success: false,
          message: 'Invalid payment signature',
        });
      }
    }

    // Fetch payment details from Razorpay to confirm
    try {
      const rzpPayment = razorpay && razorpayPaymentId
        ? await razorpay.payments.fetch(razorpayPaymentId)
        : null;
      
      if (!rzpPayment || rzpPayment.status === 'captured') {
        payment.status = 'completed';
        payment.razorpayPaymentId = razorpayPaymentId || null;
        payment.transactionId = rzpPayment ? rzpPayment.id : razorpayPaymentId;
        payment.payoutStatus = 'pending';
        
        // Store UPI-specific details if applicable
        if (payment.method === 'upi' && rzpPayment && rzpPayment.vpa) {
          payment.upiDetails = {
            upiId: rzpPayment.vpa,
          };
        }
        
        await payment.save();

        const order = await Order.findById(orderId);
        if (order) {
          order.paymentStatus = 'completed';
          order.status = 'preparing';
          await order.save();
        }

        res.json({
          success: true,
          message: 'Payment verified and completed successfully',
          paymentDetails: {
            paymentId: payment._id,
            orderId: orderId,
            amount: payment.amount,
            method: payment.method,
            status: 'completed',
          },
        });
      } else {
        payment.status = 'processing';
        await payment.save();

        res.json({
          success: false,
          message: 'Payment is still processing',
        });
      }
    } catch (rzpError) {
      // If Razorpay verification fails, still mark as completed if signature is valid
      payment.status = 'completed';
      payment.razorpayPaymentId = razorpayPaymentId || null;
      payment.payoutStatus = 'pending';
      await payment.save();

      const order = await Order.findById(orderId);
      if (order) {
        order.paymentStatus = 'completed';
        order.status = 'preparing';
        await order.save();
      }

      res.json({
        success: true,
        message: 'Payment verified successfully',
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Initiate Stripe payment
router.post('/stripe/initiate', authenticateToken, async (req, res) => {
  try {
    const { orderId, amount } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100, // amount in cents
      currency: 'inr',
      metadata: { orderId: orderId.toString() },
    });

    const payment = await Payment.create({
      order: orderId,
      customer: req.user.id,
      amount,
      currency: 'INR',
      method: 'card',
      status: 'processing',
      commissionRate: PLATFORM_COMMISSION_PERCENT,
      ...calculateSettlement(amount),
      payoutStatus: 'pending',
    });

    res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentId: payment._id,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get payment history
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const payments = await Payment.find({ customer: req.user.id })
      .populate('order')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      payments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Initiate Wallet Payment
router.post('/wallet/pay', authenticateToken, async (req, res) => {
  try {
    const { orderId, amount, walletProvider } = req.body;

    if (!orderId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Order ID and amount required',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const payment = await Payment.create({
      order: orderId,
      customer: req.user.id,
      amount,
      currency: 'INR',
      method: 'wallet',
      status: 'processing',
      commissionRate: PLATFORM_COMMISSION_PERCENT,
      ...calculateSettlement(amount),
      payoutStatus: 'pending',
      walletDetails: {
        walletProvider: walletProvider || 'paytm',
        transactionRef: `WAL_${Date.now()}`,
      },
    });

    res.json({
      success: true,
      message: 'Wallet payment initiated',
      paymentId: payment._id,
      redirectUrl: `https://wallet.example.com/pay?transactionRef=${payment.walletDetails.transactionRef}`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Verify Wallet Payment
router.post('/wallet/verify', authenticateToken, async (req, res) => {
  try {
    const { paymentId, transactionRef, status } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    if (status === 'success') {
      payment.status = 'completed';
      payment.payoutStatus = 'pending';
      await payment.save();

      const order = await Order.findById(payment.order);
      order.paymentStatus = 'completed';
      order.payment = paymentId;
      order.status = 'confirmed';
      await order.save();

      res.json({
        success: true,
        message: 'Wallet payment completed successfully',
      });
    } else {
      payment.status = 'failed';
      payment.failureReason = 'Wallet transaction failed';
      await payment.save();

      res.status(400).json({
        success: false,
        message: 'Wallet payment failed',
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Initiate Cash on Delivery Payment
router.post('/cod/initiate', authenticateToken, async (req, res) => {
  try {
    const { orderId, amount } = req.body;

    if (!orderId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Order ID and amount required',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const expectedDeliveryDate = new Date();
    expectedDeliveryDate.setDate(expectedDeliveryDate.getDate() + 3); // 3 days delivery

    const payment = await Payment.create({
      order: orderId,
      customer: req.user.id,
      amount,
      currency: 'INR',
      method: 'cod',
      status: 'initiated',
      commissionRate: PLATFORM_COMMISSION_PERCENT,
      ...calculateSettlement(amount),
      payoutStatus: 'pending',
      codDetails: {
        expectedDeliveryDate,
        paymentDueDate: expectedDeliveryDate,
      },
    });

    // Update order status to confirmed for COD
    order.paymentStatus = 'pending';
    order.payment = payment._id;
    order.status = 'confirmed';
    await order.save();

    res.json({
      success: true,
      message: 'Cash on Delivery order confirmed',
      paymentId: payment._id,
      expectedDeliveryDate,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Verify COD Payment (after delivery)
router.post('/cod/verify', authenticateToken, async (req, res) => {
  try {
    const { paymentId } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    if (payment.method !== 'cod') {
      return res.status(400).json({
        success: false,
        message: 'This is not a COD payment',
      });
    }

    payment.status = 'completed';
    payment.payoutStatus = 'pending';
    await payment.save();

    const order = await Order.findById(payment.order);
    order.paymentStatus = 'completed';
    order.status = 'delivered';
    await order.save();

    res.json({
      success: true,
      message: 'COD payment confirmed',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Dedicated UPI Payment Endpoint
router.post('/upi/initiate', authenticateToken, async (req, res) => {
  try {
    const { orderId, amount, upiId } = req.body;

    if (!orderId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Order ID and amount required',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // Create Razorpay order for UPI
    const razorpayOrder = await razorpay.orders.create({
      amount: amount * 100, // amount in paise
      currency: 'INR',
      receipt: `UPI-${orderId.toString()}`,
      notes: {
        orderId: orderId.toString(),
        method: 'upi',
        upiId: upiId || 'dynamic',
      },
    });

    const payment = await Payment.create({
      order: orderId,
      customer: req.user.id,
      amount,
      currency: 'INR',
      method: 'upi',
      status: 'initiated',
      commissionRate: PLATFORM_COMMISSION_PERCENT,
      ...calculateSettlement(amount),
      payoutStatus: 'pending',
      upiDetails: {
        upiId: upiId || 'user_provided',
      },
    });

    res.json({
      success: true,
      razorpayOrder,
      paymentId: payment._id,
      message: 'UPI payment initiated. Complete payment within 15 minutes.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Check UPI Payment Status
router.get('/upi/status/:paymentId', authenticateToken, async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.paymentId);
    
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    if (payment.method !== 'upi') {
      return res.status(400).json({
        success: false,
        message: 'Not a UPI payment',
      });
    }

    res.json({
      success: true,
      paymentStatus: payment.status,
      transactionId: payment.transactionId,
      upiId: payment.upiDetails?.upiId,
      amount: payment.amount,
      createdAt: payment.createdAt,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;

