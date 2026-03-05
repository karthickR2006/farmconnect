const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  currency: {
    type: String,
    default: 'INR',
  },
  method: {
    type: String,
    enum: ['upi', 'card', 'wallet', 'cod'],
    required: true,
  },
  status: {
    type: String,
    enum: ['initiated', 'processing', 'completed', 'failed', 'refunded'],
    default: 'initiated',
  },
  commissionRate: {
    type: Number,
    default: 0,
  },
  platformFee: {
    type: Number,
    default: 0,
  },
  farmerPayout: {
    type: Number,
    default: 0,
  },
  payoutStatus: {
    type: String,
    enum: ['pending', 'processed', 'failed'],
    default: 'pending',
  },
  payoutProcessedAt: Date,
  payoutReference: String,
  farmerAllocations: [
    {
      farmer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      grossAmount: {
        type: Number,
        default: 0,
      },
      platformFee: {
        type: Number,
        default: 0,
      },
      payoutAmount: {
        type: Number,
        default: 0,
      },
    },
  ],
  transactionId: String,
  razorpayPaymentId: String,
  stripePaymentId: String,
  
  upiDetails: {
    upiId: String,
  },
  cardDetails: {
    last4: String,
    brand: String,
  },
  
  walletDetails: {
    walletProvider: String, // e.g., 'paytm', 'phonepe', etc.
    transactionRef: String,
  },
  
  codDetails: {
    expectedDeliveryDate: Date,
    paymentDueDate: Date,
  },
  
  failureReason: String,
  refundAmount: {
    type: Number,
    default: 0,
  },
  refundDate: Date,
  
  metadata: mongoose.Schema.Types.Mixed,
  
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Payment', paymentSchema);
