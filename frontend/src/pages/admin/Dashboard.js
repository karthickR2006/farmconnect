import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { ToastContainer, toast } from 'react-toastify';
import { FaChartLine, FaUsers, FaShoppingCart, FaDollarSign, FaArrowUp } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import useTranslation from '../../hooks/useTranslation';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, analyticsRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getAnalytics(),
      ]);

      setStats(statsRes.data.stats);
      const live = analyticsRes.data.analytics || {};
      setAnalytics({
        monthlyRevenue: live.monthlyRevenue || [],
        topProducts: live.topProducts || [],
        totalSales: live.totalRevenue || 0,
        totalOrders: live.totalOrders || 0,
        totalCustomers: live.totalCustomers || 0,
        totalFarmers: live.totalFarmers || 0,
        activeProducts: live.activeProducts || 0,
        orderStatus: live.orderStatus || { delivered: 0, inTransit: 0, pending: 0 },
        thisMonthOrders: live.thisMonthOrders || 0,
        growth: live.growth || 0,
      });
    } catch (error) {
      toast.error(t('adminFailedLoadDashboardData'));
      setStats(null);
      setAnalytics(null);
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

  const getSafeProductMetrics = (productRow) => {
    const sales = Number(productRow?.sales ?? productRow?.totalQuantity ?? 0);
    const revenue = Number(productRow?.revenue ?? productRow?.totalRevenue ?? 0);
    const name = productRow?.name || productRow?.product?.name || t('adminUnknownProduct');
    return { sales, revenue, name };
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-2xl text-gray-600">📊 {t('adminLoadingDashboard')}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 p-8">
      <ToastContainer />

      {/* Header */}
      <div className="mb-12">
        <h1 className="text-4xl font-bold text-white mb-2">📊 {t('adminDashboardTitle')}</h1>
        <p className="text-gray-400">{t('adminDashboardSubtitle')}</p>
        <button
          onClick={() => navigate('/admin/manage')}
          className="mt-4 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-semibold"
        >
          {t('adminOpenManagementPanel')}
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={FaShoppingCart}
          label={t('adminTotalOrders')}
          value={stats?.totalOrders || 0}
          color="border-blue-500 text-blue-500"
          bgColor="bg-blue-50"
        />
        <StatCard
          icon={FaDollarSign}
          label={t('adminTotalRevenue')}
          value={`₹${(stats?.totalRevenue || 0).toLocaleString()}`}
          color="border-green-500 text-green-500"
          bgColor="bg-green-50"
        />
        <StatCard
          icon={FaUsers}
          label={t('adminTotalUsers')}
          value={stats?.totalUsers || 0}
          color="border-purple-500 text-purple-500"
          bgColor="bg-purple-50"
        />
        <StatCard
          icon={FaArrowUp}
          label={t('adminThisMonth')}
          value={analytics?.thisMonthOrders || 0}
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
              {t('adminMonthlyRevenue')}
            </h2>
            <div className="space-y-4">
              {(analytics?.monthlyRevenue || []).map((item, idx) => {
                const amount = Number(item?.amount || 0);
                const totalRevenue = Number(stats?.totalRevenue || 0);
                return (
                <div key={idx} className="flex items-center justify-between">
                  <span className="font-semibold text-gray-700 w-12">{item.month}</span>
                  <div className="flex-1 mx-4 bg-gray-200 rounded-full h-8 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-green-500 to-emerald-500 h-full flex items-center justify-end pr-3 text-white font-bold text-sm"
                      style={{ width: `${Math.min(100, (amount / Math.max(1, totalRevenue)) * 100)}%` }}
                    >
                      {amount > 0 && `₹${Math.round(amount / 1000)}k`}
                    </div>
                  </div>
                  <span className="text-gray-700 font-bold w-16 text-right">₹{amount.toLocaleString()}</span>
                </div>
                );
              })}
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">🏆 {t('adminTopProducts')}</h2>
            <div className="space-y-4">
              {(analytics?.topProducts || []).map((product, idx) => {
                const metrics = getSafeProductMetrics(product);
                return (
                <div key={idx} className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4 border-l-4 border-green-600">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-gray-800">{idx + 1}. {metrics.name}</h3>
                    <span className="bg-green-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                      {t('adminTop')} {idx + 1}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <p className="text-gray-600">{t('adminSales')}: <span className="font-bold text-gray-800">{metrics.sales.toLocaleString()} {t('adminUnits')}</span></p>
                    <p className="text-gray-600">{t('adminRevenue')}: <span className="font-bold text-green-600">₹{metrics.revenue.toLocaleString()}</span></p>
                  </div>
                  <div className="w-full bg-gray-300 rounded-full h-2 mt-3">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{ width: `${Math.min(100, (metrics.sales / Math.max(1, getSafeProductMetrics(analytics?.topProducts?.[0]).sales || 1)) * 100)}%` }}
                    ></div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sidebar Stats */}
        <div className="space-y-6">
          {/* Platform Overview */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">{t('adminPlatformOverview')}</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b">
                <span className="text-gray-600">👥 {t('adminTotalCustomers')}</span>
                <span className="text-2xl font-bold text-blue-600">{analytics?.totalCustomers || 0}</span>
              </div>
              <div className="flex items-center justify-between pb-4 border-b">
                <span className="text-gray-600">🚜 {t('adminTotalFarmers')}</span>
                <span className="text-2xl font-bold text-green-600">{analytics?.totalFarmers || 0}</span>
              </div>
              <div className="flex items-center justify-between pb-4 border-b">
                <span className="text-gray-600">📦 {t('adminActiveProducts')}</span>
                <span className="text-2xl font-bold text-purple-600">{analytics?.activeProducts || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">⭐ {t('adminAvgRating')}</span>
                <span className="text-2xl font-bold text-yellow-500">4.6</span>
              </div>
            </div>
          </div>

          {/* Order Status Distribution */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">{t('adminOrderStatus')}</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">✅ {t('adminDelivered')}</span>
                <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-bold">
                  {analytics?.orderStatus?.delivered || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">🚚 {t('adminInTransit')}</span>
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">
                  {analytics?.orderStatus?.inTransit || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">⏳ {t('adminPending')}</span>
                <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-bold">
                  {analytics?.orderStatus?.pending || 0}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-gradient-to-br from-green-600 to-emerald-600 rounded-xl shadow-lg p-6 text-white">
            <h2 className="text-xl font-bold mb-4">⚡ {t('adminQuickActions')}</h2>
            <div className="space-y-3">
              <button className="w-full bg-white text-green-600 font-bold py-2 rounded-lg hover:bg-gray-100 transition">
                📊 {t('adminGenerateReport')}
              </button>
              <button className="w-full bg-white text-green-600 font-bold py-2 rounded-lg hover:bg-gray-100 transition">
                👥 {t('adminManageUsers')}
              </button>
              <button className="w-full bg-white text-green-600 font-bold py-2 rounded-lg hover:bg-gray-100 transition">
                📦 {t('adminViewOrders')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
        <div className="bg-indigo-600 text-white rounded-lg p-4 text-center">
          <p className="text-sm opacity-80">{t('adminTotalSales')}</p>
          <p className="text-2xl font-bold">₹{(analytics?.totalSales || 0).toLocaleString()}</p>
        </div>
        <div className="bg-pink-600 text-white rounded-lg p-4 text-center">
          <p className="text-sm opacity-80">{t('adminTotalOrders')}</p>
          <p className="text-2xl font-bold">{analytics?.totalOrders || 0}</p>
        </div>
        <div className="bg-cyan-600 text-white rounded-lg p-4 text-center">
          <p className="text-sm opacity-80">{t('adminAvgOrderValue')}</p>
          <p className="text-2xl font-bold">₹{Math.round((analytics?.totalSales || 0) / Math.max(1, analytics?.totalOrders || 0))}</p>
        </div>
        <div className="bg-teal-600 text-white rounded-lg p-4 text-center">
          <p className="text-sm opacity-80">{t('growth')}</p>
          <p className="text-2xl font-bold">{analytics?.growth >= 0 ? '↑' : '↓'} {Math.abs(analytics?.growth || 0)}%</p>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
