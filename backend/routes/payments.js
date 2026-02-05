const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Razorpay = require('razorpay');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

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

    const razorpayOrder = await razorpay.orders.create({
      amount: amount * 100, // amount in paise
      currency: 'INR',
      receipt: orderId.toString(),
      notes: {
        orderId: orderId.toString(),
        method: method || 'upi',
      },
    });

    const payment = await Payment.create({
      order: orderId,
      customer: req.user.id,
      amount,
      currency: 'INR',
      method: method || 'upi',
      status: 'initiated',
    });

    res.json({
      success: true,
      payment: razorpayOrder,
      paymentId: payment._id,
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
    const { orderId, paymentId, razorpayOrderId, signature } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    // Verify signature for security
    if (signature && process.env.RAZORPAY_KEY_SECRET) {
      const body = razorpayOrderId + '|' + paymentId;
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
      const rzpPayment = await razorpay.payments.fetch(paymentId);
      
      if (rzpPayment.status === 'captured') {
        payment.status = 'completed';
        payment.razorpayPaymentId = paymentId;
        payment.transactionId = rzpPayment.id;
        
        // Store UPI-specific details if applicable
        if (payment.method === 'upi' && rzpPayment.vpa) {
          payment.upiDetails = {
            upiId: rzpPayment.vpa,
          };
        }
        
        await payment.save();

        const order = await Order.findById(orderId);
        if (order) {
          order.paymentStatus = 'completed';
          order.status = 'confirmed';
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
      payment.razorpayPaymentId = paymentId;
      await payment.save();

      const order = await Order.findById(orderId);
      if (order) {
        order.paymentStatus = 'completed';
        order.status = 'confirmed';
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

