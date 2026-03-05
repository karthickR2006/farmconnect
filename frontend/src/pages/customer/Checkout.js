import React, { useEffect, useState } from 'react';
import { orderAPI, paymentAPI } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import useAuthStore from '../../store/authStore';
import useTranslation from '../../hooks/useTranslation';
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';

const stripePublicKey = process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripePublicKey ? loadStripe(stripePublicKey) : null;

const StripeCardSection = ({ onConfirm, loading, t }) => {
  const stripe = useStripe();
  const elements = useElements();

  return (
    <div className="mt-4 border rounded-lg p-4 bg-gray-50">
      <p className="text-sm font-semibold text-gray-700 mb-3">{t('enterCardDetails')}</p>
      <div className="border border-gray-300 rounded-lg px-3 py-3 bg-white">
        <CardElement options={{ hidePostalCode: true }} />
      </div>
      <button
        type="button"
        onClick={() => onConfirm(stripe, elements)}
        disabled={loading || !stripe || !elements}
        className="mt-3 w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {loading ? t('processing') : t('payWithCardNow')}
      </button>
    </div>
  );
};

const Checkout = () => {
  const [cart, setCart] = useState([]);
  const [total, setTotal] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [deliveryAddress, setDeliveryAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'India',
  });
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [preferredDeliveryTime, setPreferredDeliveryTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [stripeSession, setStripeSession] = useState(null);
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { t } = useTranslation();

  useEffect(() => {
    const saved = localStorage.getItem('cart');
    const savedTotal = localStorage.getItem('cartTotal');
    if (saved) setCart(JSON.parse(saved));
    if (savedTotal) setTotal(Number(savedTotal));
    
    // if not logged in redirect to login before proceeding
    if (!user) {
      toast.info(t('loginToPlaceOrder'));
      navigate('/login');
      return;
    }

    // Pre-fill with user's address if available
    if (user.address) {
      setDeliveryAddress(user.address);
    }

    setCustomerName(user.name || '');
    setCustomerPhone(user.phone || '');
  }, [user]);

  const handleDetectLocation = async () => {
    if (!navigator.geolocation) {
      toast.error(t('geoNotSupported'));
      return;
    }

    setDetectingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`;

          const response = await fetch(url, {
            headers: {
              Accept: 'application/json',
            },
          });

          const data = await response.json();
          const addr = data?.address || {};

          const streetParts = [addr.road, addr.suburb, addr.neighbourhood].filter(Boolean);
          const city = addr.city || addr.town || addr.village || addr.county || '';

          setDeliveryAddress((prev) => ({
            ...prev,
            street: streetParts.join(', ') || prev.street,
            city: city || prev.city,
            state: addr.state || prev.state,
            zipCode: addr.postcode || prev.zipCode,
            country: addr.country || prev.country || 'India',
          }));

          toast.success(t('locationDetectedFilled'));
        } catch (error) {
          toast.error(t('unableFetchAddress'));
        } finally {
          setDetectingLocation(false);
        }
      },
      (error) => {
        let message = t('unableDetectLocation');

        if (error.code === 1) {
          message = t('locationPermissionDenied');
        } else if (error.code === 2) {
          message = t('locationUnavailable');
        } else if (error.code === 3) {
          message = t('locationTimedOut');
        }

        toast.error(message);
        setDetectingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  };

  const handlePaymentInitiation = async () => {
    try {
      setLoading(true);
      
      // Validate delivery address
      if (!deliveryAddress.street || !deliveryAddress.city || !deliveryAddress.state || !deliveryAddress.zipCode) {
        toast.error(t('pleaseFillAddress'));
        setLoading(false);
        return;
      }

      if (!customerName || !customerPhone || !deliveryDate || !preferredDeliveryTime) {
        toast.error(t('fillCustomerDeliveryDetails'));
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
        customerName,
        customerPhone,
        deliveryDate,
        preferredDeliveryTime,
        paymentMethod,
      };

      const orderRes = await orderAPI.createOrder(orderPayload);
      const orderData = orderRes?.data || orderRes;
      
      if (!orderData || !orderData.order) {
        toast.error(t('failedCreateOrder'));
        setLoading(false);
        return;
      }

      const orderId = orderData.order._id || orderData.order.id;

      if (paymentMethod === 'cod') {
        const codRes = await paymentAPI.initiateCod({
          orderId,
          amount: total,
        });

        const codData = codRes?.data || codRes;
        if (codData.success) {
          toast.success(t('orderPlacedCOD'));
          localStorage.removeItem('cart');
          localStorage.removeItem('cartTotal');
          setTimeout(() => navigate('/orders'), 1200);
        } else {
          toast.error(codData.message || t('failedPlaceCODOrder'));
        }
        return;
      }

      if (paymentMethod === 'card') {
        const stripeRes = await paymentAPI.initiateStripe({
          orderId,
          amount: total,
        });
        const stripeData = stripeRes?.data || stripeRes;

        if (!stripeData?.success) {
          toast.error(stripeData?.message || t('paymentFailure'));
          return;
        }

        if (stripeData.isMock) {
          const verifyMockRes = await paymentAPI.verifyStripe({
            orderId,
            paymentId: stripeData.paymentId,
            paymentIntentId: `pi_mock_${Date.now()}`,
          });

          if (verifyMockRes?.data?.success) {
            toast.success(t('paymentSuccess'));
            localStorage.removeItem('cart');
            localStorage.removeItem('cartTotal');
            setTimeout(() => navigate('/orders'), 1200);
          } else {
            toast.error(verifyMockRes?.data?.message || t('paymentVerificationFailed'));
          }
          return;
        }

        if (!stripePromise) {
          toast.error(t('stripeNotConfigured'));
          return;
        }

        setStripeSession({
          clientSecret: stripeData.clientSecret,
          paymentId: stripeData.paymentId,
          orderId,
        });
        toast.info(t('enterCardDetails'));
        return;
      }

      const selectedMethod = paymentMethod === 'card' ? 'card' : 'upi';

      const payRes = await paymentAPI.initiateRazorpay({
        orderId,
        amount: total,
        method: selectedMethod,
      });
      const payData = payRes?.data || payRes;

      if (payData.success) {
        const razorpayKey = process.env.REACT_APP_RAZORPAY_KEY_ID || 'rzp_test_placeholder';
        const isMockGateway = payData.isMock || razorpayKey === 'rzp_test_placeholder';

        if (isMockGateway) {
          const verifyRes = await paymentAPI.verifyRazorpay({
            orderId,
            paymentId: payData.paymentId,
            razorpayPaymentId: `mock_pay_${Date.now()}`,
            razorpayOrderId: payData.payment?.id,
          });

          if (verifyRes?.data?.success) {
            toast.success(t('orderPlacedTestMode'));
            localStorage.removeItem('cart');
            localStorage.removeItem('cartTotal');
            setTimeout(() => navigate('/orders'), 1200);
          } else {
            toast.error(verifyRes?.data?.message || t('paymentVerificationFailed'));
          }
          return;
        }

        // Load Razorpay script and open payment dialog
        loadRazorpay(payData, orderId);
      } else {
        toast.error(payData.message || t('paymentFailure'));
      }
    } catch (error) {
      console.error('Payment error:', error.message || error);
      {
        const msg = error.response?.data?.message || t('paymentFailure');
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStripeCardConfirm = async (stripe, elements) => {
    if (!stripe || !elements || !stripeSession?.clientSecret) {
      toast.error(t('failedLoadPaymentGateway'));
      return;
    }

    try {
      setLoading(true);

      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        toast.error(t('enterCardDetails'));
        return;
      }

      const result = await stripe.confirmCardPayment(stripeSession.clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: customerName,
            phone: customerPhone,
            email: user?.email || '',
          },
        },
      });

      if (result.error) {
        toast.error(result.error.message || t('paymentFailure'));
        return;
      }

      const verifyRes = await paymentAPI.verifyStripe({
        orderId: stripeSession.orderId,
        paymentId: stripeSession.paymentId,
        paymentIntentId: result.paymentIntent?.id,
      });

      if (verifyRes?.data?.success) {
        toast.success(t('paymentSuccess'));
        localStorage.removeItem('cart');
        localStorage.removeItem('cartTotal');
        setStripeSession(null);
        setTimeout(() => navigate('/orders'), 1200);
      } else {
        toast.error(verifyRes?.data?.message || t('paymentVerificationFailed'));
      }
    } catch (error) {
      toast.error(error.response?.data?.message || t('paymentFailure'));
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
        amount: paymentData.payment.amount,
        currency: 'INR',
        name: t('appName'),
        description: `Order #${orderId}`,
        order_id: paymentData.payment.id,
        // Set method restrictions for UPI vs Card
        method: paymentMethod === 'upi' ? { upi: true } : undefined,
        handler: async (response) => {
          try {
            setLoading(true);
            
            // Verify payment
            const verifyRes = await paymentAPI.verifyRazorpay({
              orderId,
              paymentId: paymentData.paymentId,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpayOrderId: paymentData.payment.id,
              signature: response.razorpay_signature,
            });
            
            if (verifyRes.data.success) {
              toast.success(t('paymentSuccess'));
              localStorage.removeItem('cart');
              localStorage.removeItem('cartTotal');
              setTimeout(() => navigate('/orders'), 1500);
            } else {
              toast.error(verifyRes.data.message || t('paymentVerificationFailed'));
            }
          } catch (error) {
            console.error('Verification error:', error.message || error);
            toast.error(t('contactSupport'));
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            toast.info(t('paymentCancelledTryAgain'));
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
      toast.error(t('failedLoadGateway'));
      setLoading(false);
    };
    document.body.appendChild(script);
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-4xl mx-auto p-6 text-center">
        <h2 className="text-2xl font-bold mb-4">🛒 {t('cartEmptyTitle')}</h2>
        <button
          onClick={() => navigate('/marketplace')}
          className="bg-green-600 text-white px-6 py-3 rounded font-semibold hover:bg-green-700"
        >
          {t('continueShopping')}
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">🛒 {t('checkoutTitle')}</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Order Summary and Delivery Address */}
          <div className="md:col-span-2">
            {/* Delivery Address */}
            <div className="bg-white shadow-md rounded-lg p-6 mb-6">
              <div className="flex items-center justify-between mb-4 gap-3">
                <h3 className="text-xl font-bold flex items-center">
                  📍 {t('deliveryAddressLabel')}
                </h3>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={detectingLocation}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {detectingLocation ? t('detecting') : t('autoDetectLocation')}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder={t('customerName')}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <input
                  type="tel"
                  placeholder={t('phoneNumber')}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <input
                  type="text"
                  placeholder={t('streetPlaceholder')}
                  value={deliveryAddress.street}
                  onChange={(e) => setDeliveryAddress({ ...deliveryAddress, street: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 col-span-2"
                />
                <input
                  type="text"
                  placeholder={t('cityPlaceholder')}
                  value={deliveryAddress.city}
                  onChange={(e) => setDeliveryAddress({ ...deliveryAddress, city: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <input
                  type="text"
                  placeholder={t('statePlaceholder')}
                  value={deliveryAddress.state}
                  onChange={(e) => setDeliveryAddress({ ...deliveryAddress, state: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <input
                  type="text"
                  placeholder={t('zipPlaceholder')}
                  value={deliveryAddress.zipCode}
                  onChange={(e) => setDeliveryAddress({ ...deliveryAddress, zipCode: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <input
                  type="date"
                  value={deliveryDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <input
                  type="text"
                  placeholder={t('preferredDeliveryTimePlaceholder')}
                  value={preferredDeliveryTime}
                  onChange={(e) => setPreferredDeliveryTime(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>

            {/* Order Items */}
            <div className="bg-white shadow-md rounded-lg p-6 mb-6">
              <h3 className="text-xl font-bold mb-4 flex items-center">
                📦 {t('orderItemsLabel')}
              </h3>
              {cart.map((item) => (
                <div key={item.id || item._id} className="flex justify-between py-3 border-b last:border-b-0">
                  <div>
                    <p className="font-semibold text-gray-900">{item.name || item.title}</p>
                    <p className="text-sm text-gray-600">{t('quantity')}: {item.quantity} × ₹{item.price || item.unitPrice || 0}</p>
                  </div>
                  <p className="font-bold text-gray-900">₹{((item.price || item.unitPrice || 0) * item.quantity).toFixed(2)}</p>
                </div>
              ))}
            </div>

            {/* Payment Method */}
            <div className="bg-white shadow-md rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4 flex items-center">
                💳 {t('paymentMethodLabel')}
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
                    <span className="font-semibold text-gray-900">{t('cashOnDeliveryLabel')}</span>
                    <p className="text-sm text-gray-600">{t('cashOnDeliveryDesc')}</p>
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
                    <span className="font-semibold text-gray-900">{t('upiPaymentLabel')}</span>
                    <p className="text-sm text-gray-600">{t('upiPaymentDesc')}</p>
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
                    <span className="font-semibold text-gray-900">{t('cardPaymentLabel')}</span>
                    <p className="text-sm text-gray-600">{t('cardPaymentDesc')}</p>
                  </span>
                </label>

                {paymentMethod === 'card' && stripeSession?.clientSecret && stripePromise && (
                  <Elements stripe={stripePromise} options={{ clientSecret: stripeSession.clientSecret }}>
                    <StripeCardSection onConfirm={handleStripeCardConfirm} loading={loading} t={t} />
                  </Elements>
                )}
              </div>
            </div>
          </div>

          {/* Price Summary */}
          <div className="md:col-span-1">
            <div className="bg-white shadow-md rounded-lg p-6 sticky top-4">
              <h3 className="text-lg font-bold mb-4">💰 {t('priceSummary')}</h3>
              
              <div className="space-y-3 mb-4 pb-4 border-b">
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('subtotal')}</span>
                  <span className="font-semibold">₹{total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('deliveryCost')}</span>
                  <span className="font-semibold text-green-600">{t('free')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('tax')}</span>
                  <span className="font-semibold">₹{(total * 0.05).toFixed(2)}</span>
                </div>
              </div>

              <div className="flex justify-between mb-6">
                <span className="text-lg font-bold">{t('totalLabel')}</span>
                <span className="text-2xl font-bold text-green-600">₹{(total * 1.05).toFixed(2)}</span>
              </div>

              <button
                onClick={handlePaymentInitiation}
                disabled={loading || !deliveryAddress.street || !customerName || !customerPhone}
                className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-bold transition disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? t('processing') : t('placeOrder')}
              </button>

              <p className="text-xs text-gray-600 text-center mt-4">
                {t('secureEncrypted')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
