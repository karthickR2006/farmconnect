import React, { useState, useEffect } from 'react';
import { productAPI, orderAPI } from '../../services/api';
import { ToastContainer, toast } from 'react-toastify';
import useAuthStore from '../../store/authStore';
import { FaLeaf, FaBoxes, FaShoppingCart, FaMoneyBillWave, FaSeedling, FaTractor, FaCloud, FaChartLine, FaTags, FaFire, FaStar } from 'react-icons/fa';

const FarmerDashboard = () => {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    revenue: 0,
    totalStock: 0,
    averagePrice: 0,
    topProduct: null,
  });
  const { user } = useAuthStore();

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const fetchDashboardData = async () => {
    try {
      const productsResponse = await productAPI.getAllProducts({ farmerId: user.id });
      const ordersResponse = await orderAPI.getFarmerOrders();

      const productsData = productsResponse.data.products;
      const ordersData = ordersResponse.data.orders;

      const totalStock = productsData.reduce((sum, p) => sum + (p.stock || 0), 0);
      const totalRevenue = ordersData.reduce((sum, order) => sum + order.totalAmount, 0);
      const averagePrice = productsData.length > 0 
        ? (productsData.reduce((sum, p) => sum + (p.price || 0), 0) / productsData.length).toFixed(2)
        : 0;

      setProducts(productsData);
      setOrders(ordersData);

      setStats({
        totalProducts: productsData.length,
        totalOrders: ordersData.length,
        revenue: totalRevenue,
        totalStock: totalStock,
        averagePrice: averagePrice,
        topProduct: productsData.length > 0 ? productsData.reduce((max, p) => (p.sales || 0) > (max.sales || 0) ? p : max) : null,
      });
    } catch (error) {
      toast.error('Failed to load dashboard');
    }
  };

  const StatCard = ({ icon: Icon, label, value, color }) => (
    <div className={`bg-white rounded-lg shadow-lg p-6 text-center hover:shadow-xl transition transform hover:scale-105`}>
      <div className={`flex justify-center mb-4 text-4xl ${color}`}>
        <Icon />
      </div>
      <p className="text-gray-600 font-medium">{label}</p>
      <p className="text-3xl font-bold text-green-600 mt-2">{value}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50">
      <ToastContainer />
      
      {/* Hero Banner */}
      <div className="relative bg-gradient-to-r from-green-600 to-emerald-600 text-white py-16 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full -mr-48 -mt-48"></div>
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white rounded-full -ml-40 -mb-40"></div>
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-5xl font-bold mb-4">Welcome, {user?.name || 'Farmer'}! 👨‍🌾</h1>
              <p className="text-xl text-green-100 mb-2">Manage your farm and connect with customers</p>
              <p className="text-green-100">Growing fresh produce for a better future</p>
            </div>
            <div className="hidden md:flex text-8xl opacity-20">
              <FaSeedling />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        {/* Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-12">
          <StatCard 
            icon={FaBoxes}
            label="Total Products"
            value={stats.totalProducts}
            color="text-blue-600"
          />
          <StatCard 
            icon={FaShoppingCart}
            label="Total Orders"
            value={stats.totalOrders}
            color="text-green-600"
          />
          <StatCard 
            icon={FaMoneyBillWave}
            label="Total Revenue"
            value={`$${stats.revenue.toFixed(2)}`}
            color="text-yellow-600"
          />
          <StatCard 
            icon={FaChartLine}
            label="Avg Price"
            value={`$${stats.averagePrice}`}
            color="text-purple-600"
          />
          <StatCard 
            icon={FaTags}
            label="Total Stock"
            value={stats.totalStock}
            color="text-pink-600"
          />
          <StatCard 
            icon={FaFire}
            label="Growth Rate"
            value={`${stats.totalOrders > 0 ? ((stats.totalOrders / (stats.totalProducts || 1)) * 100).toFixed(1) : 0}%`}
            color="text-orange-600"
          />
        </div>

        {/* Featured Images Section */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold mb-6 text-gray-800">Farm Highlights</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Organic Farming */}
            <div className="relative h-64 rounded-lg overflow-hidden shadow-lg hover:shadow-2xl transition transform hover:scale-105">
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black opacity-50"></div>
              <div className="absolute inset-0 bg-green-400 opacity-20"></div>
              <div className="flex items-end justify-start h-full p-6 relative z-10">
                <div>
                  <h3 className="text-white text-2xl font-bold">Organic Farming</h3>
                  <p className="text-green-100">100% Chemical Free</p>
                </div>
              </div>
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="skyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" style={{stopColor: '#87CEEB', stopOpacity: 1}} />
                    <stop offset="100%" style={{stopColor: '#90EE90', stopOpacity: 1}} />
                  </linearGradient>
                </defs>
                <rect width="400" height="300" fill="url(#skyGradient)" />
                <ellipse cx="350" cy="50" rx="40" ry="35" fill="#FFD700" opacity="0.8" />
                <path d="M 50 200 Q 100 150 150 200 T 250 200 T 350 200" stroke="#228B22" strokeWidth="4" fill="none" />
              </svg>
            </div>

            {/* Fresh Produce */}
            <div className="relative h-64 rounded-lg overflow-hidden shadow-lg hover:shadow-2xl transition transform hover:scale-105">
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black opacity-50"></div>
              <div className="flex items-end justify-start h-full p-6 relative z-10">
                <div>
                  <h3 className="text-white text-2xl font-bold">Fresh Produce</h3>
                  <p className="text-green-100">Delivered Daily</p>
                </div>
              </div>
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
                <rect width="400" height="300" fill="#D2B48C" />
                <circle cx="100" cy="150" r="30" fill="#FF4500" />
                <circle cx="200" cy="120" r="25" fill="#DC143C" />
                <circle cx="300" cy="150" r="28" fill="#FF6347" />
                <path d="M 100 120 L 110 110 L 100 100 Z" fill="#228B22" />
                <path d="M 200 95 L 210 85 L 200 75 Z" fill="#228B22" />
                <path d="M 300 120 L 310 110 L 300 100 Z" fill="#228B22" />
              </svg>
            </div>

            {/* Sustainable Growth */}
            <div className="relative h-64 rounded-lg overflow-hidden shadow-lg hover:shadow-2xl transition transform hover:scale-105">
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black opacity-50"></div>
              <div className="flex items-end justify-start h-full p-6 relative z-10">
                <div>
                  <h3 className="text-white text-2xl font-bold">Sustainable</h3>
                  <p className="text-green-100">Eco-Friendly Practices</p>
                </div>
              </div>
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
                <rect width="400" height="300" fill="#87CEEB" />
                <rect y="200" width="400" height="100" fill="#8B7355" />
                <path d="M 100 200 L 85 150 L 115 200 Z" fill="#228B22" />
                <path d="M 100 180 L 90 160 L 110 180 Z" fill="#32CD32" />
                <path d="M 200 200 L 185 140 L 215 200 Z" fill="#228B22" />
                <path d="M 200 180 L 190 160 L 210 180 Z" fill="#32CD32" />
                <path d="M 300 200 L 285 150 L 315 200 Z" fill="#228B22" />
                <path d="M 300 180 L 290 160 L 310 180 Z" fill="#32CD32" />
              </svg>
            </div>
          </div>
        </div>

        {/* Products & Orders Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Products */}
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="flex items-center mb-6">
              <FaBoxes className="text-green-600 text-3xl mr-4" />
              <h2 className="text-2xl font-bold text-gray-800">Your Products</h2>
            </div>
            {products.length > 0 ? (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {products.map((product) => (
                  <div key={product._id} className="border-l-4 border-green-500 pl-4 py-3 hover:bg-green-50 rounded transition">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-bold text-gray-800">{product.name}</h3>
                        <p className="text-xs text-gray-500">{product.category || 'General'}</p>
                      </div>
                      <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-semibold">
                        ${product.price}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="bg-blue-50 p-2 rounded">
                        <span className="text-gray-500">Stock:</span>
                        <p className="font-bold text-blue-600">{product.stock} {product.unit}</p>
                      </div>
                      <div className="bg-purple-50 p-2 rounded">
                        <span className="text-gray-500">Status:</span>
                        <p className="font-bold text-purple-600">{product.stock > 0 ? '✓ Active' : '✗ Out'}</p>
                      </div>
                      <div className="bg-orange-50 p-2 rounded">
                        <span className="text-gray-500">Sales:</span>
                        <p className="font-bold text-orange-600">{product.sales || 0}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <FaSeedling className="text-6xl text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No products yet. Start adding your products!</p>
              </div>
            )}
          </div>

          {/* Recent Orders */}
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="flex items-center mb-6">
              <FaShoppingCart className="text-blue-600 text-3xl mr-4" />
              <h2 className="text-2xl font-bold text-gray-800">Recent Orders</h2>
            </div>
            {orders.length > 0 ? (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {orders.slice(0, 5).map((order) => (
                  <div key={order._id} className="border-l-4 border-blue-500 pl-4 py-3 hover:bg-blue-50 rounded transition">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-bold text-gray-800">{order.orderNumber}</p>
                        <p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        order.status === 'Delivered' ? 'bg-green-100 text-green-800' : 
                        order.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                        order.status === 'Processing' ? 'bg-blue-100 text-blue-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-gray-500">Customer</p>
                        <p className="font-semibold">{order.customer?.name || 'N/A'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-gray-500">Amount</p>
                        <p className="font-bold text-green-600">${order.totalAmount.toFixed(2)}</p>
                      </div>
                    </div>
                    {order.items && (
                      <div className="mt-2 text-xs text-gray-600">
                        <p className="text-gray-500">Items: {order.items.length}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <FaShoppingCart className="text-6xl text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No orders yet. Your products will appear here!</p>
              </div>
            )}
          </div>
        </div>

        {/* Features Section */}
        <div className="mt-12 mb-8">
          <h2 className="text-3xl font-bold mb-6 text-gray-800">Quick Insights</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg shadow p-6 border-l-4 border-green-600 hover:shadow-lg transition">
              <FaStar className="text-4xl text-green-600 mb-4" />
              <h3 className="font-bold text-gray-800 mb-2">Top Performer</h3>
              <p className="text-sm text-gray-700 mb-3">
                {stats.topProduct ? stats.topProduct.name : 'N/A'}
              </p>
              <p className="text-xs text-gray-600">Price: ${stats.topProduct ? stats.topProduct.price : '0.00'}</p>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg shadow p-6 border-l-4 border-blue-600 hover:shadow-lg transition">
              <FaTags className="text-4xl text-blue-600 mb-4" />
              <h3 className="font-bold text-gray-800 mb-2">Inventory Value</h3>
              <p className="text-2xl font-bold text-blue-600 mb-3">
                ${(stats.totalStock * (stats.averagePrice || 0)).toFixed(2)}
              </p>
              <p className="text-xs text-gray-600">{stats.totalStock} units in stock</p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg shadow p-6 border-l-4 border-purple-600 hover:shadow-lg transition">
              <FaFire className="text-4xl text-purple-600 mb-4" />
              <h3 className="font-bold text-gray-800 mb-2">Revenue/Order</h3>
              <p className="text-2xl font-bold text-purple-600 mb-3">
                ${stats.totalOrders > 0 ? (stats.revenue / stats.totalOrders).toFixed(2) : '0.00'}
              </p>
              <p className="text-xs text-gray-600">Average per order</p>
            </div>
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg shadow p-6 border-l-4 border-orange-600 hover:shadow-lg transition">
              <FaChartLine className="text-4xl text-orange-600 mb-4" />
              <h3 className="font-bold text-gray-800 mb-2">Conversion Rate</h3>
              <p className="text-2xl font-bold text-orange-600 mb-3">
                {stats.totalProducts > 0 ? ((stats.totalOrders / stats.totalProducts) * 100).toFixed(1) : '0'}%
              </p>
              <p className="text-xs text-gray-600">Orders vs Products</p>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6 text-center hover:shadow-lg transition">
            <FaTractor className="text-4xl text-green-600 mx-auto mb-4" />
            <h3 className="font-bold text-gray-800 mb-2">Farm Management</h3>
            <p className="text-sm text-gray-600">Manage all your farming operations</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6 text-center hover:shadow-lg transition">
            <FaCloud className="text-4xl text-blue-600 mx-auto mb-4" />
            <h3 className="font-bold text-gray-800 mb-2">Weather Tracking</h3>
            <p className="text-sm text-gray-600">Monitor weather conditions</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6 text-center hover:shadow-lg transition">
            <FaChartLine className="text-4xl text-purple-600 mx-auto mb-4" />
            <h3 className="font-bold text-gray-800 mb-2">Analytics</h3>
            <p className="text-sm text-gray-600">Track your farm performance</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6 text-center hover:shadow-lg transition">
            <FaLeaf className="text-4xl text-emerald-600 mx-auto mb-4" />
            <h3 className="font-bold text-gray-800 mb-2">Sustainability</h3>
            <p className="text-sm text-gray-600">Eco-friendly farming methods</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmerDashboard;
