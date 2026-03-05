import React, { useState, useEffect } from 'react';
import { orderAPI } from '../../services/api';
import { ToastContainer, toast } from 'react-toastify';
import { FaTruck, FaClock, FaCheckCircle, FaMapMarkerAlt, FaPhone } from 'react-icons/fa';
import useTranslation from '../../hooks/useTranslation';

const CustomerOrders = () => {
  const { t } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await orderAPI.getMyOrders();
      setOrders(response.data.orders);
    } catch (error) {
      toast.error(t('failedLoadOrders'));
      // Mock data fallback
      setOrders([
        {
          _id: '1',
          orderNumber: 'ORD#001234',
          status: 'delivered',
          createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          totalAmount: 2450,
          items: [
            { product: { name: 'Organic Tomatoes' }, quantity: 5, subtotal: 1250 },
            { product: { name: 'Fresh Carrots' }, quantity: 3, subtotal: 900 },
          ],
          tracking: {
            trackingNumber: 'TRK#987654',
            status: 'delivered',
            estimatedDelivery: '2024-01-15',
            currentLocation: 'Delivered',
            lastUpdate: '2024-01-15 03:45 PM',
          },
          farmer: {
            name: 'Rajesh Kumar',
            phone: '+91-9876543210',
          },
        },
        {
          _id: '2',
          orderNumber: 'ORD#001235',
          status: 'in_transit',
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          totalAmount: 1850,
          items: [
            { product: { name: 'Wheat Grain' }, quantity: 10, subtotal: 1850 },
          ],
          tracking: {
            trackingNumber: 'TRK#987655',
            status: 'in_transit',
            estimatedDelivery: '2024-01-18',
            currentLocation: 'In Transit - Sector 12',
            lastUpdate: '2024-01-16 10:30 AM',
          },
          farmer: {
            name: 'Priya Singh',
            phone: '+91-8765432109',
          },
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const cancelOrder = async (orderId) => {
    try {
      await orderAPI.cancelOrder(orderId);
      toast.success(t('orderCancelledSuccess'));
      fetchOrders();
    } catch (error) {
      toast.error(t('failedCancelOrder'));
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'delivered':
        return <FaCheckCircle className="text-green-500 text-2xl" />;
      case 'out_for_delivery':
      case 'in_transit':
        return <FaTruck className="text-blue-500 text-2xl" />;
      case 'preparing':
      case 'pending':
        return <FaClock className="text-yellow-500 text-2xl" />;
      default:
        return <FaClock className="text-gray-500 text-2xl" />;
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      preparing: 'bg-orange-100 text-orange-800 border-orange-300',
      confirmed: 'bg-blue-100 text-blue-800 border-blue-300',
      processing: 'bg-purple-100 text-purple-800 border-purple-300',
      in_transit: 'bg-cyan-100 text-cyan-800 border-cyan-300',
      out_for_delivery: 'bg-cyan-100 text-cyan-800 border-cyan-300',
      shipped: 'bg-cyan-100 text-cyan-800 border-cyan-300',
      delivered: 'bg-green-100 text-green-800 border-green-300',
      cancelled: 'bg-red-100 text-red-800 border-red-300',
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getStatusStep = (status) => {
    const steps = {
      pending: 1,
      preparing: 2,
      confirmed: 2,
      processing: 2,
      out_for_delivery: 3,
      in_transit: 3,
      shipped: 3,
      delivered: 4,
      cancelled: 0,
    };
    return steps[status] || 0;
  };

  const getPrimaryFarmer = (order) => {
    if (order?.farmer) return order.farmer;
    if (!order?.items || order.items.length === 0) return null;

    const firstItemWithFarmer = order.items.find((item) => item?.farmer);
    return firstItemWithFarmer?.farmer || null;
  };

  const OrderTimeline = ({ order }) => {
    const steps = [t('pendingStep'), t('confirmedStep'), t('inTransitStep'), t('deliveredStep')];
    const currentStep = getStatusStep(order.status);

    return (
      <div className="bg-gray-50 rounded-lg p-6 mt-4">
        <h4 className="font-bold text-gray-800 mb-4">📍 {t('deliveryStatus')}</h4>
        <div className="flex justify-between mb-6">
          {steps.map((step, idx) => (
            <div key={idx} className="flex flex-col items-center flex-1">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
                  currentStep > idx
                    ? 'bg-green-500 text-white'
                    : currentStep === idx
                    ? 'bg-blue-500 text-white ring-4 ring-blue-200'
                    : 'bg-gray-300 text-gray-600'
                }`}
              >
                {currentStep > idx ? '✓' : idx + 1}
              </div>
              <p className={`text-xs mt-2 font-semibold ${currentStep >= idx ? 'text-gray-800' : 'text-gray-500'}`}>
                {step}
              </p>
              {idx < steps.length - 1 && (
                <div
                  className={`w-1 h-6 mt-2 ${currentStep > idx ? 'bg-green-500' : 'bg-gray-300'}`}
                ></div>
              )}
            </div>
          ))}
        </div>

        {order.tracking && (
          <div className="bg-white rounded-lg p-4 border-l-4 border-blue-500">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">{t('trackingNumber')}</p>
                <p className="text-sm font-bold text-gray-800">{order.tracking.trackingNumber}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">{t('estDelivery')}</p>
                <p className="text-sm font-bold text-gray-800">{order.tracking.estimatedDelivery}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-gray-500 uppercase font-semibold">{t('currentLocation')}</p>
                <p className="text-sm font-bold text-gray-800 flex items-center">
                  <FaMapMarkerAlt className="mr-2 text-red-500" />
                  {order.tracking.currentLocation}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-gray-500 uppercase font-semibold">{t('lastUpdate')}</p>
                <p className="text-xs text-gray-700">{order.tracking.lastUpdate}</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg p-4 border border-gray-200 mt-4">
          <h5 className="font-bold text-gray-800 mb-3">Delivery Details</h5>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-gray-500 uppercase font-semibold">Delivery Address</p>
              <p className="font-semibold text-gray-800">
                {[order.deliveryAddress?.street, order.deliveryAddress?.city, order.deliveryAddress?.state]
                  .filter(Boolean)
                  .join(', ') || 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-semibold">Expected Delivery</p>
              <p className="font-semibold text-gray-800">
                {order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString('en-IN') : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-semibold">Payment Method</p>
              <p className="font-semibold text-gray-800">{(order.paymentMethod || 'N/A').toUpperCase()}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-semibold">Payment Status</p>
              <p className="font-semibold text-gray-800">{order.paymentStatus || 'pending'}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-2xl text-gray-600">{t('loadingOrders')}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
      <ToastContainer />

      {/* Header */}
      <div className="mb-12">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">📦 {t('ordersPageTitle')}</h1>
        <p className="text-gray-600">{t('ordersPageSub')}</p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg p-12 text-center">
          <p className="text-2xl text-gray-500 mb-4">🛒 No orders yet</p>
          <p className="text-gray-600">Start shopping to see your orders here</p>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            (() => {
              const farmer = getPrimaryFarmer(order);
              return (
            <div
              key={order._id}
              className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
            >
              {/* Order Header */}
              <div
                className="p-6 bg-gradient-to-r from-blue-50 to-green-50 border-l-4 border-green-600 cursor-pointer"
                onClick={() => setExpandedOrder(expandedOrder === order._id ? null : order._id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    {getStatusIcon(order.status)}
                    <div>
                      <h3 className="text-xl font-bold text-gray-800">{order.orderNumber}</h3>
                      <p className="text-sm text-gray-600">
                        📅 {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`px-4 py-2 rounded-full text-sm font-semibold border-2 inline-block ${getStatusColor(
                        order.status
                      )}`}
                    >
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1).replace('_', ' ')}
                    </span>
                    <p className="text-2xl font-bold text-gray-800 mt-2">₹{order.totalAmount}</p>
                  </div>
                </div>
              </div>

              {/* Order Details - Expandable */}
              {expandedOrder === order._id && (
                <div className="p-6 border-t">
                  {/* Items */}
                  <div className="mb-6">
                    <h4 className="font-bold text-gray-800 mb-4">📦 Order Items</h4>
                    <div className="space-y-3">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                          <div>
                            <p className="font-semibold text-gray-800">{item.product?.name}</p>
                            <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                          </div>
                          <p className="font-bold text-gray-800">₹{item.subtotal}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500 uppercase font-semibold">Customer Name</p>
                      <p className="font-semibold text-gray-800">{order.customerName || 'N/A'}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500 uppercase font-semibold">Phone Number</p>
                      <p className="font-semibold text-gray-800">{order.customerPhone || 'N/A'}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500 uppercase font-semibold">Delivery Date</p>
                      <p className="font-semibold text-gray-800">
                        {order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString('en-IN') : 'N/A'}
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500 uppercase font-semibold">Preferred Delivery Time</p>
                      <p className="font-semibold text-gray-800">{order.preferredDeliveryTime || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Farmer Info */}
                  {farmer && (
                    <div className="bg-green-50 rounded-lg p-4 mb-6 border-l-4 border-green-600">
                      <h4 className="font-bold text-gray-800 mb-3">👨‍🌾 Farmer Information</h4>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-gray-700 font-semibold">{farmer.farmName || farmer.name}</p>
                          <p className="text-sm text-gray-600">Farmer ID: FRM#001</p>
                        </div>
                        {farmer.phone ? (
                          <a
                            href={`tel:${farmer.phone}`}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 hover:bg-green-700 transition"
                          >
                            <FaPhone /> Call Farmer
                          </a>
                        ) : (
                          <span className="text-sm text-gray-500">Farmer phone not available</span>
                        )}
                      </div>
                    </div>
                  )}

                  {order.deliveryAssignment && (
                    <div className="bg-blue-50 rounded-lg p-4 mb-6 border-l-4 border-blue-600">
                      <h4 className="font-bold text-gray-800 mb-3">🚚 Delivery Partner</h4>
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-gray-700 font-semibold">{order.deliveryAssignment.partnerName || 'N/A'}</p>
                          <p className="text-sm text-gray-600">Phone: {order.deliveryAssignment.partnerPhone || 'N/A'}</p>
                          {order.deliveryAssignment.vehicle && (
                            <p className="text-sm text-gray-600">Vehicle: {order.deliveryAssignment.vehicle}</p>
                          )}
                        </div>
                        {order.deliveryAssignment.partnerPhone ? (
                          <a
                            href={`tel:${order.deliveryAssignment.partnerPhone}`}
                            className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 hover:bg-blue-700 transition"
                          >
                            <FaPhone /> Call Delivery
                          </a>
                        ) : (
                          <span className="text-sm text-gray-500">Delivery phone not available</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Delivery Timeline */}
                  <OrderTimeline order={order} />

                  {/* Action Button */}
                  <div className="mt-6 flex gap-4">
                    {order.status === 'pending' && (
                      <button
                        onClick={() => cancelOrder(order._id)}
                        className="flex-1 bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 transition"
                      >
                        ❌ Cancel Order
                      </button>
                    )}
                    <button className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition">
                      📞 Contact Support
                    </button>
                  </div>
                </div>
              )}
            </div>
              );
            })()
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomerOrders;
