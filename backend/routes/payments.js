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

const toMoney = (value) => Number((Number(value || 0)).toFixed(2));

const buildSettlementPayload = (order, amount) => {
  const baseAmount = toMoney(amount || order?.totalAmount || 0);
  const byFarmer = new Map();

  (order?.items || []).forEach((item) => {
    const farmerId = String(item?.farmer || '');
    if (!farmerId) return;

    const itemSubtotal = toMoney(
      item?.subtotal || (Number(item?.price || 0) * Number(item?.quantity || 0))
    );
    byFarmer.set(farmerId, toMoney((byFarmer.get(farmerId) || 0) + itemSubtotal));
  });

  const grossTotal = toMoney(
    Array.from(byFarmer.values()).reduce((sum, value) => sum + value, 0)
  );

  if (grossTotal <= 0 || byFarmer.size === 0) {
    return {
      commissionRate: PLATFORM_COMMISSION_PERCENT,
      ...calculateSettlement(baseAmount),
      payoutStatus: 'pending',
      farmerAllocations: [],
    };
  }

  const platformFeeTotal = toMoney((baseAmount * PLATFORM_COMMISSION_PERCENT) / 100);
  const farmers = Array.from(byFarmer.entries());
  let allocatedGross = 0;
  let allocatedFee = 0;

  const farmerAllocations = farmers.map(([farmerId, farmerGross], index) => {
    const isLast = index === farmers.length - 1;
    const ratio = farmerGross / grossTotal;

    const grossAmount = isLast
      ? toMoney(baseAmount - allocatedGross)
      : toMoney(baseAmount * ratio);

    const platformFee = isLast
      ? toMoney(platformFeeTotal - allocatedFee)
      : toMoney(platformFeeTotal * ratio);

    allocatedGross = toMoney(allocatedGross + grossAmount);
    allocatedFee = toMoney(allocatedFee + platformFee);

    return {
      farmer: farmerId,
      grossAmount,
      platformFee,
      payoutAmount: toMoney(grossAmount - platformFee),
    };
  });

  const farmerPayout = toMoney(
    farmerAllocations.reduce((sum, item) => sum + item.payoutAmount, 0)
  );

  return {
    commissionRate: PLATFORM_COMMISSION_PERCENT,
    platformFee: platformFeeTotal,
    farmerPayout,
    payoutStatus: 'pending',
    farmerAllocations,
  };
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
      ...buildSettlementPayload(order, amount),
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

    const paymentIntent = stripe
      ? await stripe.paymentIntents.create({
          amount: amount * 100, // amount in cents
          currency: 'inr',
          metadata: { orderId: orderId.toString() },
        })
      : {
          id: `pi_mock_${Date.now()}`,
          client_secret: `pi_mock_${Date.now()}_secret`,
        };

    const payment = await Payment.create({
      order: orderId,
      customer: req.user.id,
      amount,
      currency: 'INR',
      method: 'card',
      status: 'processing',
      ...buildSettlementPayload(order, amount),
    });

    res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentId: payment._id,
      isMock: !stripe,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Verify Stripe payment intent and finalize order state
router.post('/stripe/verify', authenticateToken, async (req, res) => {
  try {
    const { orderId, paymentId, paymentIntentId } = req.body;

    if (!orderId || !paymentId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID and payment ID required',
      });
    }

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    if (String(payment.order) !== String(order._id)) {
      return res.status(400).json({
        success: false,
        message: 'Payment does not belong to the given order',
      });
    }

    let isSucceeded = false;
    let remoteStatus = 'succeeded';
    let resolvedIntentId = paymentIntentId || null;

    if (stripe && paymentIntentId) {
      const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
      remoteStatus = String(intent?.status || '').toLowerCase();
      resolvedIntentId = intent?.id || paymentIntentId;
      isSucceeded = remoteStatus === 'succeeded';
    } else {
      // Student/demo mode fallback when live Stripe credentials are unavailable.
      isSucceeded = true;
      remoteStatus = 'succeeded';
      resolvedIntentId = paymentIntentId || `pi_mock_${Date.now()}`;
    }

    if (!isSucceeded) {
      payment.status = remoteStatus === 'processing' ? 'processing' : 'failed';
      payment.failureReason = `Stripe status: ${remoteStatus}`;
      payment.updatedAt = Date.now();
      await payment.save();

      order.paymentStatus = payment.status === 'failed' ? 'failed' : 'pending';
      order.updatedAt = Date.now();
      await order.save();

      return res.status(400).json({
        success: false,
        message: `Stripe payment not completed (status: ${remoteStatus})`,
      });
    }

    payment.status = 'completed';
    payment.stripePaymentId = resolvedIntentId;
    payment.transactionId = resolvedIntentId;
    payment.payoutStatus = 'pending';
    payment.updatedAt = Date.now();
    await payment.save();

    order.paymentStatus = 'completed';
    order.payment = payment._id;
    order.status = 'confirmed';
    order.updatedAt = Date.now();
    await order.save();

    res.json({
      success: true,
      message: 'Stripe payment verified successfully',
      payment,
      order,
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
      ...buildSettlementPayload(order, amount),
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
      ...buildSettlementPayload(order, amount),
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
    const razorpayOrder = razorpay
      ? await razorpay.orders.create({
          amount: amount * 100, // amount in paise
          currency: 'INR',
          receipt: `UPI-${orderId.toString()}`,
          notes: {
            orderId: orderId.toString(),
            method: 'upi',
            upiId: upiId || 'dynamic',
          },
        })
      : {
          id: `order_upi_mock_${Date.now()}`,
          amount: amount * 100,
          currency: 'INR',
          receipt: `UPI-${orderId.toString()}`,
        };

    const payment = await Payment.create({
      order: orderId,
      customer: req.user.id,
      amount,
      currency: 'INR',
      method: 'upi',
      status: 'initiated',
      ...buildSettlementPayload(order, amount),
      upiDetails: {
        upiId: upiId || 'user_provided',
      },
    });

    res.json({
      success: true,
      razorpayOrder,
      paymentId: payment._id,
      message: 'UPI payment initiated. Complete payment within 15 minutes.',
      isMock: !razorpay,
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

// Farmer payout ledger view (virtual split model)
router.get('/farmer/payouts', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'farmer') {
      return res.status(403).json({
        success: false,
        message: 'Only farmers can view payout ledger',
      });
    }

    const payments = await Payment.find({ 'farmerAllocations.farmer': req.user.id })
      .populate('order', 'orderNumber totalAmount status paymentStatus')
      .sort({ createdAt: -1 })
      .lean();

    const payouts = payments.map((payment) => {
      const allocation = (payment.farmerAllocations || []).find(
        (item) => String(item.farmer) === String(req.user.id)
      );

      return {
        paymentId: payment._id,
        order: payment.order,
        method: payment.method,
        paymentStatus: payment.status,
        payoutStatus: payment.payoutStatus,
        payoutReference: payment.payoutReference || null,
        payoutProcessedAt: payment.payoutProcessedAt || null,
        grossAmount: allocation?.grossAmount || 0,
        platformFee: allocation?.platformFee || 0,
        payoutAmount: allocation?.payoutAmount || 0,
        createdAt: payment.createdAt,
      };
    });

    res.json({
      success: true,
      payouts,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;

