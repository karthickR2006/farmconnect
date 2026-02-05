import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { ToastContainer, toast } from 'react-toastify';
import { FaChartLine, FaUsers, FaShoppingCart, FaDollarSign, FaArrowUp } from 'react-icons/fa';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const statsRes = await adminAPI.getStats();
      setStats(statsRes.data.stats);
      
      // Set default analytics data
      setAnalytics({
        monthlyRevenue: [
          { month: 'Jan', amount: 15000 },
          { month: 'Feb', amount: 18000 },
          { month: 'Mar', amount: 22000 },
          { month: 'Apr', amount: 19000 },
        ],
        topProducts: [
          { name: 'Organic Tomatoes', sales: 1250, revenue: 62500 },
          { name: 'Fresh Carrots', sales: 980, revenue: 39200 },
          { name: 'Wheat Grain', sales: 750, revenue: 187500 },
        ],
        totalSales: 45230,
        totalOrders: 156,
        totalCustomers: 42,
        totalFarmers: 8,
      });
    } catch (error) {
      toast.error('Failed to load dashboard data');
      // Set default mock data
      setStats({
        totalUsers: 42,
        totalOrders: 156,
        totalRevenue: 45230,
        ordersThisMonth: 34,
        totalFarmers: 8,
      });
      setAnalytics({
        monthlyRevenue: [
          { month: 'Jan', amount: 15000 },
          { month: 'Feb', amount: 18000 },
          { month: 'Mar', amount: 22000 },
          { month: 'Apr', amount: 19000 },
        ],
        topProducts: [
          { name: 'Organic Tomatoes', sales: 1250, revenue: 62500 },
          { name: 'Fresh Carrots', sales: 980, revenue: 39200 },
          { name: 'Wheat Grain', sales: 750, revenue: 187500 },
        ],
        totalSales: 45230,
        totalOrders: 156,
        totalCustomers: 42,
        totalFarmers: 8,
      });
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ icon: Icon, label, value, color, bgColor }) => (
    <div className={`${bgColor} rounded-xl shadow-lg p-6 border-l-4 ${color}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 font-medium text-sm">{label}</p>
          <p className="text-3xl font-bold text-gray-800 mt-2">{value}</p>
        </div>
        <Icon className={`text-5xl ${color.replace('border', 'text')} opacity-20`} />
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-2xl text-gray-600">📊 Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 p-8">
      <ToastContainer />

      {/* Header */}
      <div className="mb-12">
        <h1 className="text-4xl font-bold text-white mb-2">📊 Admin Dashboard</h1>
        <p className="text-gray-400">Agriculture Platform Analytics & Control Center</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={FaShoppingCart}
          label="Total Orders"
          value={stats?.totalOrders || 156}
          color="border-blue-500 text-blue-500"
          bgColor="bg-blue-50"
        />
        <StatCard
          icon={FaDollarSign}
          label="Total Revenue"
          value={`₹${(stats?.totalRevenue || 45230).toLocaleString()}`}
          color="border-green-500 text-green-500"
          bgColor="bg-green-50"
        />
        <StatCard
          icon={FaUsers}
          label="Total Users"
          value={stats?.totalUsers || 42}
          color="border-purple-500 text-purple-500"
          bgColor="bg-purple-50"
        />
        <StatCard
          icon={FaArrowUp}
          label="This Month"
          value={stats?.ordersThisMonth || 34}
          color="border-orange-500 text-orange-500"
          bgColor="bg-orange-50"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Charts and Reports */}
        <div className="lg:col-span-2 space-y-8">
          {/* Monthly Revenue Chart */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
              <FaChartLine className="mr-3 text-green-600" />
              Monthly Revenue
            </h2>
            <div className="space-y-4">
              {(analytics?.monthlyRevenue || []).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="font-semibold text-gray-700 w-12">{item.month}</span>
                  <div className="flex-1 mx-4 bg-gray-200 rounded-full h-8 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-green-500 to-emerald-500 h-full flex items-center justify-end pr-3 text-white font-bold text-sm"
                      style={{ width: `${(item.amount / 25000) * 100}%` }}
                    >
                      {item.amount > 18000 && `₹${item.amount / 1000}k`}
                    </div>
                  </div>
                  <span className="text-gray-700 font-bold w-16 text-right">₹{item.amount.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">🏆 Top Products</h2>
            <div className="space-y-4">
              {(analytics?.topProducts || []).map((product, idx) => (
                <div key={idx} className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4 border-l-4 border-green-600">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-gray-800">{idx + 1}. {product.name}</h3>
                    <span className="bg-green-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                      Top {idx + 1}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <p className="text-gray-600">Sales: <span className="font-bold text-gray-800">{product.sales.toLocaleString()} units</span></p>
                    <p className="text-gray-600">Revenue: <span className="font-bold text-green-600">₹{product.revenue.toLocaleString()}</span></p>
                  </div>
                  <div className="w-full bg-gray-300 rounded-full h-2 mt-3">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{ width: `${(product.sales / 1300) * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar Stats */}
        <div className="space-y-6">
          {/* Platform Overview */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Platform Overview</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b">
                <span className="text-gray-600">👥 Total Customers</span>
                <span className="text-2xl font-bold text-blue-600">{analytics?.totalCustomers || 42}</span>
              </div>
              <div className="flex items-center justify-between pb-4 border-b">
                <span className="text-gray-600">🚜 Total Farmers</span>
                <span className="text-2xl font-bold text-green-600">{analytics?.totalFarmers || 8}</span>
              </div>
              <div className="flex items-center justify-between pb-4 border-b">
                <span className="text-gray-600">📦 Active Products</span>
                <span className="text-2xl font-bold text-purple-600">245</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">⭐ Avg Rating</span>
                <span className="text-2xl font-bold text-yellow-500">4.6</span>
              </div>
            </div>
          </div>

          {/* Order Status Distribution */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Order Status</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">✅ Delivered</span>
                <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-bold">
                  98
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">🚚 In Transit</span>
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">
                  34
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">⏳ Pending</span>
                <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-bold">
                  24
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-gradient-to-br from-green-600 to-emerald-600 rounded-xl shadow-lg p-6 text-white">
            <h2 className="text-xl font-bold mb-4">⚡ Quick Actions</h2>
            <div className="space-y-3">
              <button className="w-full bg-white text-green-600 font-bold py-2 rounded-lg hover:bg-gray-100 transition">
                📊 Generate Report
              </button>
              <button className="w-full bg-white text-green-600 font-bold py-2 rounded-lg hover:bg-gray-100 transition">
                👥 Manage Users
              </button>
              <button className="w-full bg-white text-green-600 font-bold py-2 rounded-lg hover:bg-gray-100 transition">
                📦 View Orders
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
        <div className="bg-indigo-600 text-white rounded-lg p-4 text-center">
          <p className="text-sm opacity-80">Total Sales</p>
          <p className="text-2xl font-bold">₹{(analytics?.totalSales || 45230).toLocaleString()}</p>
        </div>
        <div className="bg-pink-600 text-white rounded-lg p-4 text-center">
          <p className="text-sm opacity-80">Total Orders</p>
          <p className="text-2xl font-bold">{analytics?.totalOrders || 156}</p>
        </div>
        <div className="bg-cyan-600 text-white rounded-lg p-4 text-center">
          <p className="text-sm opacity-80">Avg Order Value</p>
          <p className="text-2xl font-bold">₹{Math.round((analytics?.totalSales || 45230) / (analytics?.totalOrders || 156))}</p>
        </div>
        <div className="bg-teal-600 text-white rounded-lg p-4 text-center">
          <p className="text-sm opacity-80">Growth</p>
          <p className="text-2xl font-bold">↑ 23%</p>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
