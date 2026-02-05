import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaLeaf, FaShoppingCart, FaChartBar } from 'react-icons/fa';
import useAuthStore from '../store/authStore';

const Home = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();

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
            Connecting Farmers and Customers Directly
          </p>
          <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
            Fresh produce from local farmers delivered to your doorstep. 
            Support sustainable agriculture while enjoying quality products.
          </p>

          {!user ? (
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => navigate('/login')}
                className="btn-primary text-lg"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/register')}
                className="btn-secondary text-lg"
              >
                Register
              </button>
            </div>
          ) : (
            <div className="flex gap-4 justify-center">
              {user.role === 'farmer' && (
                <button
                  onClick={() => navigate('/farmer/dashboard')}
                  className="btn-primary text-lg"
                >
                  Go to Farmer Dashboard
                </button>
              )}
              {user.role === 'customer' && (
                <button
                  onClick={() => navigate('/customer/marketplace')}
                  className="btn-primary text-lg"
                >
                  Go to Marketplace
                </button>
              )}
              {user.role === 'admin' && (
                <button
                  onClick={() => navigate('/admin/dashboard')}
                  className="btn-primary text-lg"
                >
                  Go to Admin Dashboard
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
            How It Works
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card text-center">
              <FaLeaf className="text-5xl text-green-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold mb-4">For Farmers</h3>
              <p className="text-gray-600">
                List your products, manage orders, and reach customers directly.
                Increase your income with transparent pricing.
              </p>
            </div>

            <div className="card text-center">
              <FaShoppingCart className="text-5xl text-green-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold mb-4">For Customers</h3>
              <p className="text-gray-600">
                Browse fresh produce from local farmers, place orders, and get
                delivery tracking. Quality guaranteed!
              </p>
            </div>

            <div className="card text-center">
              <FaChartBar className="text-5xl text-green-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold mb-4">For Admin</h3>
              <p className="text-gray-600">
                Monitor the platform, manage users, view analytics, and ensure
                smooth operations for all users.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features List */}
      <section className="container py-20">
        <h2 className="text-4xl font-bold text-center mb-12 text-green-600">
          Platform Features
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-2xl font-bold mb-4">🔐 Role-Based Access</h3>
            <p className="text-gray-700">
              Separate dashboards for Farmers, Customers, and Admins with secure login.
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-4">📱 Web-Based Platform</h3>
            <p className="text-gray-700">
              Fully responsive design. Access from any device, anywhere.
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-4">💳 Multiple Payment Options</h3>
            <p className="text-gray-700">
              Support for UPI, Card, Wallet, and Cash on Delivery.
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-4">📍 Location Tracking</h3>
            <p className="text-gray-700">
              Real-time delivery tracking and farmer location discovery.
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-4">🛒 Easy Ordering</h3>
            <p className="text-gray-700">
              Browse products, add to cart, and checkout in minutes.
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-4">📊 Analytics & Reports</h3>
            <p className="text-gray-700">
              Dashboard with sales reports, user metrics, and order statistics.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
