import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import useAuthStore from '../store/authStore';
import { authAPI } from '../services/api';
import useTranslation from '../hooks/useTranslation';


const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser, setToken } = useAuthStore();
  const { t } = useTranslation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Don't send role to backend - backend will return actual role from DB
      // send the selected role so server can enforce category-specific login
      const response = await authAPI.login({ email, password, role });
      setToken(response.data.token);
      // verify server returned expected role (backend also checks but double-check here)
      if (response.data.user.role !== role) {
        toast.error(t('wrongUserType'));
        setLoading(false);
        return; // do not complete login
      }
      setUser(response.data.user);
      toast.success(t('loginSuccess'));

      // Redirect based on role
      if (response.data.user.role === 'farmer') {
        navigate('/farmer/dashboard');
      } else if (response.data.user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/customer/marketplace');
      }
    } catch (error) {
      // pick the most descriptive message available
      const msg =
        error.response?.data?.message ||
        error.message ||
        t('loginFailed');
      toast.error(msg);
      // log the actual message instead of the whole object
      console.error('Login error:', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 flex items-center justify-center py-12 px-4">
      <ToastContainer />
      
      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left Side - Branding */}
        <div className="hidden md:flex flex-col justify-center items-center bg-gradient-to-br from-green-600 to-emerald-700 rounded-2xl p-8 text-white shadow-2xl">
           <img src="OIP.png" alt="company logo" widht="150" height="100"></img>
          <h1 className="text-4xl font-bold mb-4 text-center">FarmConnect</h1>
          <p className="text-xl text-green-100 text-center mb-6 leading-relaxed">
            "Growing together, thriving together"
          </p>
          <div className="space-y-4 w-full">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🚜</span>
              <span>Direct Farm-to-Table Experience</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-2xl">🥕</span>
              <span>Fresh, Quality Products</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-2xl">💰</span>
              <span>Fair Prices for Farmers</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-2xl">📍</span>
              <span>Local Community Support</span>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-green-400 w-full">
            <p className="text-sm text-green-100 text-center">
              Connecting farmers directly with customers
            </p>
          </div>
        </div>

        {/* Right Side - Login Form */}
        <div className="flex flex-col justify-center">
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            {/* Mobile Logo */}
            <div className="md:hidden text-center mb-6">
              <div className="text-5xl mb-3">🌾</div>
              <h1 className="text-3xl font-bold text-green-600">FarmConnect</h1>
            </div>

            <h2 className="text-3xl font-bold mb-2 text-gray-800 text-center">{t('loginBack')}</h2>
            <p className="text-center text-gray-500 mb-8">{t('loginAccess')}</p>
            
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Role Selection */}
              <div>
                <label className="block text-sm font-semibold mb-3 text-gray-700">
                  {t('imA')}
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'farmer', icon: '🚜', label: t('roleFarmer') },
                    { value: 'customer', icon: '🛒', label: t('roleCustomer') },
                    { value: 'admin', icon: '⚙️', label: t('roleAdmin') },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setRole(option.value)}
                      className={`p-3 rounded-lg font-semibold transition-all border-2 ${
                        role === option.value
                          ? 'bg-green-600 text-white border-green-600 shadow-lg'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-green-300'
                      }`}
                    >
                      <div className="text-2xl mb-1">{option.icon}</div>
                      <div className="text-xs">{option.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">
                  📧 {t('emailAddress')}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200 transition"
                  placeholder={t('placeholderEmail')}
                  required
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">
                  🔐 {t('password')}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200 transition"
                  placeholder={t('placeholderPassword')}
                  required
                />
              </div>

              {/* Login Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed mt-6"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin">⏳</span> Logging in...
                  </span>
                ) : (
                  <span>🚀 Login</span>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200"></div>
              <span className="text-sm text-gray-500">or</span>
              <div className="flex-1 h-px bg-gray-200"></div>
            </div>

            {/* Register Link */}
            <p className="text-center text-gray-600">
              Don't have an account?{' '}
              <a href="/register" className="text-green-600 font-bold hover:text-green-700 hover:underline transition">
                Register here
              </a>
            </p>

            {/* Demo Credentials */}
            <div className="mt-6 p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg border-l-4 border-amber-500">
              <p className="text-xs font-semibold text-amber-900 mb-2">💡 Demo Credentials:</p>
              <p className="text-xs text-amber-800">
                <strong>{t('demoEmailLabel')}</strong> farmer@example.com<br/>
                <strong>{t('demoPasswordLabel')}</strong> Test123!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
