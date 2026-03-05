import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaLeaf, FaShoppingCart, FaChartBar } from 'react-icons/fa';
import useAuthStore from '../store/authStore';
import useTranslation from '../hooks/useTranslation';

const Home = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100">
      {/* Hero Section */}
      <section className="container py-20">
        <div className="text-center">
          <h1 className="text-6xl font-bold text-green-600 mb-4">
            <FaLeaf className="inline mr-4" />
            FarmConnect
          </h1>
          <p className="text-2xl text-gray-700 mb-8">
            {t('heroTagline')}
          </p>
          <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
            {t('heroSub')}
          </p>

          {!user ? (
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => navigate('/login')}
                className="btn-primary text-lg"
              >
                {t('login')}
              </button>
              <button
                onClick={() => navigate('/register')}
                className="btn-secondary text-lg"
              >
                {t('register')}
              </button>
            </div>
          ) : (
            <div className="flex gap-4 justify-center">
              {user.role === 'farmer' && (
                <button
                  onClick={() => navigate('/farmer/dashboard')}
                  className="btn-primary text-lg"
                >
                  {t('goToDashboard')}
                </button>
              )}
              {user.role === 'customer' && (
                <button
                  onClick={() => navigate('/customer/marketplace')}
                  className="btn-primary text-lg"
                >
                  {t('goToMarketplace')}
                </button>
              )}
              {user.role === 'admin' && (
                <button
                  onClick={() => navigate('/admin/dashboard')}
                  className="btn-primary text-lg"
                >
                  {t('goToAdmin')}
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-white py-20">
        <div className="container">
          <h2 className="text-4xl font-bold text-center mb-12 text-green-600">
            {t('howItWorks')}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card text-center">
              <FaLeaf className="text-5xl text-green-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold mb-4">{t('forFarmers')}</h3>
              <p className="text-gray-600">
                {t('featureDescFarmers')}
              </p>
            </div>

            <div className="card text-center">
              <FaShoppingCart className="text-5xl text-green-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold mb-4">{t('forCustomers')}</h3>
              <p className="text-gray-600">
                {t('featureDescCustomers')}
              </p>
            </div>

            <div className="card text-center">
              <FaChartBar className="text-5xl text-green-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold mb-4">{t('forAdmin')}</h3>
              <p className="text-gray-600">
                {t('featureDescAdmin')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features List */}
      <section className="container py-20">
        <h2 className="text-4xl font-bold text-center mb-12 text-green-600">
          {t('platformFeatures')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-2xl font-bold mb-4">{t('featureRoleBased')}</h3>
            <p className="text-gray-700">
              {t('featureDescRoleBased')}
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-4">{t('featureWebPlatform')}</h3>
            <p className="text-gray-700">
              {t('featureDescWebPlatform')}
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-4">{t('featurePaymentOptions')}</h3>
            <p className="text-gray-700">
              {t('featureDescPaymentOptions')}
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-4">{t('featureLocationTracking')}</h3>
            <p className="text-gray-700">
              {t('featureDescLocationTracking')}
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-4">{t('featureEasyOrdering')}</h3>
            <p className="text-gray-700">
              {t('featureDescEasyOrdering')}
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-4">{t('featureAnalyticsReports')}</h3>
            <p className="text-gray-700">
              {t('featureDescAnalyticsReports')}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
