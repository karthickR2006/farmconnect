import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { paymentAPI } from '../services/api';

const UPIPayment = ({ orderId, amount, onSuccess, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [transactionId, setTransactionId] = useState(null);
  const [showQR, setShowQR] = useState(false);

  const initiateUPIPayment = async () => {
    try {
      setLoading(true);

      // Initiate UPI payment
      const response = await paymentAPI.post('/api/payments/upi/initiate', {
        orderId,
        amount,
      });

      if (response.data.success) {
        const paymentId = response.data.paymentId;
        setTransactionId(paymentId);

        // Load Razorpay for UPI
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => {
          const options = {
            key: process.env.REACT_APP_RAZORPAY_KEY_ID || 'rzp_test_placeholder',
            amount: amount * 100,
            currency: 'INR',
            order_id: response.data.razorpayOrder.id,
            name: 'Agriculture Platform',
            description: `UPI Payment for Order #${orderId}`,
            method: {
              upi: true, // Only UPI method
            },
            handler: async (response) => {
              try {
                // Verify UPI payment
                const verifyRes = await paymentAPI.post('/api/payments/razorpay/verify', {
                  orderId,
                  paymentId: response.razorpay_payment_id,
                  razorpayOrderId: response.razorpay_order_id,
                  signature: response.razorpay_signature,
                });

                if (verifyRes.data.success) {
                  setPaymentStatus('completed');
                  toast.success('UPI Payment Successful! 🎉');
                  onSuccess(response.razorpay_payment_id);
                } else {
                  toast.error('Payment verification failed');
                  setPaymentStatus('failed');
                }
              } catch (error) {
                console.error('Verification error:', error);
                toast.error('Payment verification failed');
                setPaymentStatus('failed');
              } finally {
                setLoading(false);
              }
            },
            modal: {
              ondismiss: () => {
                toast.warn('UPI payment cancelled');
                setPaymentStatus('cancelled');
                setLoading(false);
              },
            },
            timeout: 900, // 15 minutes
          };

          const rzp = new window.Razorpay(options);
          rzp.open();
        };

        script.onerror = () => {
          toast.error('Failed to load payment gateway');
          setLoading(false);
        };

        document.body.appendChild(script);
      }
    } catch (error) {
      console.error('UPI payment error:', error);
      toast.error(error.response?.data?.message || 'Failed to initiate UPI payment');
      setLoading(false);
    }
  };

  const checkPaymentStatus = async () => {
    if (!transactionId) return;

    try {
      const response = await paymentAPI.get(`/api/payments/upi/status/${transactionId}`);
      setPaymentStatus(response.data.paymentStatus);

      if (response.data.paymentStatus === 'completed') {
        toast.success('Payment confirmed!');
        onSuccess(response.data.transactionId);
      }
    } catch (error) {
      console.error('Status check error:', error);
    }
  };

  useEffect(() => {
    if (paymentStatus === 'initiated') {
      const interval = setInterval(checkPaymentStatus, 3000);
      return () => clearInterval(interval);
    }
  }, [paymentStatus, transactionId]);

  return (
    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-8 max-w-md mx-auto">
      <div className="text-center">
        <div className="text-5xl mb-4">📱</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">UPI Payment</h2>
        <p className="text-gray-600 mb-6">
          Pay using Google Pay, PhonePe, BHIM, or other UPI apps
        </p>

        <div className="bg-white rounded-lg p-6 mb-6">
          <p className="text-gray-600 mb-2">Amount to Pay</p>
          <p className="text-4xl font-bold text-green-600">₹{amount.toFixed(2)}</p>
          <p className="text-sm text-gray-500 mt-2">Order ID: {orderId}</p>
        </div>

        {paymentStatus === 'pending' && (
          <button
            onClick={initiateUPIPayment}
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-lg font-bold hover:from-blue-700 hover:to-blue-800 transition disabled:opacity-50 disabled:cursor-not-allowed mb-4"
          >
            {loading ? '⏳ Processing...' : '💳 Pay with UPI'}
          </button>
        )}

        {paymentStatus === 'initiated' && (
          <div className="text-center py-6">
            <div className="inline-block">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
            <p className="text-gray-600 mt-4">Waiting for payment confirmation...</p>
            <p className="text-sm text-gray-500 mt-2">Complete payment in your UPI app</p>
          </div>
        )}

        {paymentStatus === 'completed' && (
          <div className="bg-green-100 rounded-lg p-6">
            <p className="text-3xl mb-2">✅</p>
            <p className="text-green-700 font-semibold">Payment Successful!</p>
            <p className="text-sm text-green-600 mt-2">Your order has been confirmed</p>
          </div>
        )}

        {paymentStatus === 'failed' && (
          <div className="bg-red-100 rounded-lg p-6">
            <p className="text-3xl mb-2">❌</p>
            <p className="text-red-700 font-semibold">Payment Failed</p>
            <p className="text-sm text-red-600 mt-2">Please try again</p>
            <button
              onClick={initiateUPIPayment}
              className="w-full bg-red-600 text-white py-2 rounded mt-4 hover:bg-red-700 transition"
            >
              Retry Payment
            </button>
          </div>
        )}

        {paymentStatus === 'cancelled' && (
          <div className="space-y-4">
            <button
              onClick={initiateUPIPayment}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition"
            >
              Retry UPI Payment
            </button>
            <button
              onClick={onCancel}
              className="w-full bg-gray-300 text-gray-800 py-2 rounded-lg font-semibold hover:bg-gray-400 transition"
            >
              Cancel Order
            </button>
          </div>
        )}
      </div>

      {/* Information section */}
      <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h3 className="font-semibold text-gray-800 mb-3">💡 UPI Payment Tips</h3>
        <ul className="text-sm text-gray-700 space-y-2">
          <li>✓ Keep your UPI app open for quick payment</li>
          <li>✓ Complete payment within 15 minutes</li>
          <li>✓ Use OTP or Biometric for secure payment</li>
          <li>✓ Your payment is 100% secure & encrypted</li>
        </ul>
      </div>
    </div>
  );
};

export default UPIPayment;
