import React, { useEffect, useState } from 'react';
import { orderAPI, paymentAPI } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import useAuthStore from '../../store/authStore';

const Checkout = () => {
  const [cart, setCart] = useState([]);
  const [total, setTotal] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [deliveryAddress, setDeliveryAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'India',
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuthStore();

  useEffect(() => {
    const saved = localStorage.getItem('cart');
    const savedTotal = localStorage.getItem('cartTotal');
    if (saved) setCart(JSON.parse(saved));
    if (savedTotal) setTotal(Number(savedTotal));
    
    // Pre-fill with user's address if available
    if (user?.address) {
      setDeliveryAddress(user.address);
    }
  }, [user]);

  const handlePaymentInitiation = async () => {
    try {
      setLoading(true);
      
      // Validate delivery address
      if (!deliveryAddress.street || !deliveryAddress.city || !deliveryAddress.state || !deliveryAddress.zipCode) {
        toast.error('Please fill all delivery address fields');
        setLoading(false);
        return;
      }
      
      // Create order first
      const orderPayload = {
        items: cart.map((c) => ({ 
          productId: c.id || c._id, 
          quantity: c.quantity, 
          price: c.price || c.unitPrice || 0 
        })),
        totalAmount: total,
        deliveryAddress,
        paymentMethod,
      };

      const orderRes = await orderAPI.createOrder(orderPayload);
      const orderData = orderRes?.data || orderRes;
      
      if (!orderData || !orderData.order) {
        toast.error('Failed to create order');
        setLoading(false);
        return;
      }

      const orderId = orderData.order._id || orderData.order.id;

      // Handle different payment methods
      if (paymentMethod === 'cod') {
        // Initiate COD payment
        const payRes = await paymentAPI.post('/api/payments/cod/initiate', {
          orderId,
          amount: total,
        });
        const payData = payRes?.data || payRes;
        
        if (payData.success) {
          toast.success('Order placed successfully with Cash on Delivery');
          localStorage.removeItem('cart');
          localStorage.removeItem('cartTotal');
          setTimeout(() => navigate('/orders'), 1000);
        }
      } else if (paymentMethod === 'wallet') {
        // Initiate wallet payment
        const payRes = await paymentAPI.post('/api/payments/wallet/pay', {
          orderId,
          amount: total,
          walletProvider: 'paytm',
        });
        const payData = payRes?.data || payRes;
        
        if (payData.success) {
          // Redirect to wallet (mock)
          toast.info('Redirecting to wallet provider...');
          window.location.href = payData.redirectUrl;
        }
      } else if (paymentMethod === 'upi' || paymentMethod === 'card') {
        // Initiate Razorpay payment
        const payRes = await paymentAPI.post('/api/payments/razorpay/initiate', {
          orderId,
          amount: total,
          method: paymentMethod,
        });
        const payData = payRes?.data || payRes;
        
        if (payData.success) {
          // Load Razorpay script and open payment dialog
          loadRazorpay(payData, orderId);
        }
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast.error(error.response?.data?.message || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  const loadRazorpay = async (paymentData, orderId) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => {
      const options = {
        key: process.env.REACT_APP_RAZORPAY_KEY_ID || 'rzp_test_placeholder',
        amount: paymentData.payment.amount * 100,
        currency: 'INR',
        name: 'Agriculture Platform',
        description: `Order #${orderId}`,
        order_id: paymentData.payment.id,
        // Set method restrictions for UPI vs Card
        method: paymentMethod === 'upi' ? { upi: true } : undefined,
        handler: async (response) => {
          try {
            setLoading(true);
            
            // Verify payment
            const verifyRes = await paymentAPI.post('/api/payments/razorpay/verify', {
              orderId,
              paymentId: response.razorpay_payment_id,
              razorpayOrderId: paymentData.payment.id,
              signature: response.razorpay_signature,
            });
            
            if (verifyRes.data.success) {
              toast.success('🎉 Payment successful! Order placed.');
              localStorage.removeItem('cart');
              localStorage.removeItem('cartTotal');
              setTimeout(() => navigate('/orders'), 1500);
            } else {
              toast.error(verifyRes.data.message || 'Payment verification failed');
            }
          } catch (error) {
            console.error('Verification error:', error);
            toast.error('Payment verification failed. Please contact support.');
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            toast.info('Payment cancelled. You can try again.');
            setLoading(false);
          },
        },
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        notes: {
          orderId: orderId,
          paymentMethod: paymentMethod,
        },
        timeout: 900, // 15 minutes timeout for UPI
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    };
    script.onerror = () => {
      toast.error('Failed to load payment gateway. Please refresh and try again.');
      setLoading(false);
    };
    document.body.appendChild(script);
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-4xl mx-auto p-6 text-center">
        <h2 className="text-2xl font-bold mb-4">🛒 Your Cart is Empty</h2>
        <button
          onClick={() => navigate('/marketplace')}
          className="bg-green-600 text-white px-6 py-3 rounded font-semibold hover:bg-green-700"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">🛒 Checkout</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Order Summary and Delivery Address */}
          <div className="md:col-span-2">
            {/* Delivery Address */}
            <div className="bg-white shadow-md rounded-lg p-6 mb-6">
              <h3 className="text-xl font-bold mb-4 flex items-center">
                📍 Delivery Address
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Street Address"
                  value={deliveryAddress.street}
                  onChange={(e) => setDeliveryAddress({ ...deliveryAddress, street: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 col-span-2"
                />
                <input
                  type="text"
                  placeholder="City"
                  value={deliveryAddress.city}
                  onChange={(e) => setDeliveryAddress({ ...deliveryAddress, city: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <input
                  type="text"
                  placeholder="State"
                  value={deliveryAddress.state}
                  onChange={(e) => setDeliveryAddress({ ...deliveryAddress, state: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <input
                  type="text"
                  placeholder="ZIP Code"
                  value={deliveryAddress.zipCode}
                  onChange={(e) => setDeliveryAddress({ ...deliveryAddress, zipCode: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>

            {/* Order Items */}
            <div className="bg-white shadow-md rounded-lg p-6 mb-6">
              <h3 className="text-xl font-bold mb-4 flex items-center">
                📦 Order Items
              </h3>
              {cart.map((item) => (
                <div key={item.id || item._id} className="flex justify-between py-3 border-b last:border-b-0">
                  <div>
                    <p className="font-semibold text-gray-900">{item.name || item.title}</p>
                    <p className="text-sm text-gray-600">Qty: {item.quantity} × ₹{item.price || item.unitPrice || 0}</p>
                  </div>
                  <p className="font-bold text-gray-900">₹{((item.price || item.unitPrice || 0) * item.quantity).toFixed(2)}</p>
                </div>
              ))}
            </div>

            {/* Payment Method */}
            <div className="bg-white shadow-md rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4 flex items-center">
                💳 Payment Method
              </h3>
              <div className="space-y-3">
                <label className="flex items-center p-4 border-2 rounded-lg cursor-pointer" style={{ borderColor: paymentMethod === 'cod' ? '#16a34a' : '#d1d5db' }}>
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4"
                  />
                  <span className="ml-3">
                    <span className="font-semibold text-gray-900">💵 Cash on Delivery</span>
                    <p className="text-sm text-gray-600">Pay when you receive your order</p>
                  </span>
                </label>

                <label className="flex items-center p-4 border-2 rounded-lg cursor-pointer" style={{ borderColor: paymentMethod === 'upi' ? '#16a34a' : '#d1d5db' }}>
                  <input
                    type="radio"
                    name="payment"
                    value="upi"
                    checked={paymentMethod === 'upi'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4"
                  />
                  <span className="ml-3">
                    <span className="font-semibold text-gray-900">📱 UPI Payment</span>
                    <p className="text-sm text-gray-600">Pay using UPI (Google Pay, PhonePe, etc.)</p>
                  </span>
                </label>

                <label className="flex items-center p-4 border-2 rounded-lg cursor-pointer" style={{ borderColor: paymentMethod === 'card' ? '#16a34a' : '#d1d5db' }}>
                  <input
                    type="radio"
                    name="payment"
                    value="card"
                    checked={paymentMethod === 'card'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4"
                  />
                  <span className="ml-3">
                    <span className="font-semibold text-gray-900">💳 Credit/Debit Card</span>
                    <p className="text-sm text-gray-600">Pay securely with your card</p>
                  </span>
                </label>

                <label className="flex items-center p-4 border-2 rounded-lg cursor-pointer" style={{ borderColor: paymentMethod === 'wallet' ? '#16a34a' : '#d1d5db' }}>
                  <input
                    type="radio"
                    name="payment"
                    value="wallet"
                    checked={paymentMethod === 'wallet'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4"
                  />
                  <span className="ml-3">
                    <span className="font-semibold text-gray-900">🎯 Digital Wallet</span>
                    <p className="text-sm text-gray-600">Pay using Paytm or other wallets</p>
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Price Summary */}
          <div className="md:col-span-1">
            <div className="bg-white shadow-md rounded-lg p-6 sticky top-4">
              <h3 className="text-lg font-bold mb-4">💰 Price Summary</h3>
              
              <div className="space-y-3 mb-4 pb-4 border-b">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-semibold">₹{total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Delivery</span>
                  <span className="font-semibold text-green-600">Free</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax</span>
                  <span className="font-semibold">₹{(total * 0.05).toFixed(2)}</span>
                </div>
              </div>

              <div className="flex justify-between mb-6">
                <span className="text-lg font-bold">Total</span>
                <span className="text-2xl font-bold text-green-600">₹{(total * 1.05).toFixed(2)}</span>
              </div>

              <button
                onClick={handlePaymentInitiation}
                disabled={loading || !deliveryAddress.street}
                className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-bold transition disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? '🔄 Processing...' : '✓ Place Order'}
              </button>

              <p className="text-xs text-gray-600 text-center mt-4">
                ✓ Secure & encrypted payment
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
