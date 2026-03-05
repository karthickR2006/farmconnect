import React from 'react';
import { FaUser, FaSignOutAlt, FaBars, FaTimes, FaShoppingCart, FaChartBar } from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import LanguageSelector from './LanguageSelector';
import useTranslation from '../hooks/useTranslation';

const Header = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [mobileMenu, setMobileMenu] = React.useState(false);
  const { t } = useTranslation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-lg sticky top-0 z-50">
      <div className="container mx-auto flex justify-between items-center py-4 px-4">
        <Link to="/" className="flex items-center gap-2 text-2xl font-bold hover:opacity-80 transition">
          <img src="/oip.png" alt="FarmConnect" className="h-8 w-8 object-contain" />
          <span>FarmConnect</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex gap-8 items-center">
          <Link to="/" className="hover:text-green-100 transition">🏠 {t('home')}</Link>
          
          {user?.role === 'farmer' && (
            <>
              <Link to="/farmer/dashboard" className="hover:text-green-100 transition flex items-center gap-2">
                <FaChartBar /> {t('dashboard')}
              </Link>
            </>
          )}

          {user?.role === 'customer' && (
            <>
              <Link to="/marketplace" className="hover:text-green-100 transition flex items-center gap-2">
                <FaShoppingCart /> {t('marketplace')}
              </Link>
              <Link to="/orders" className="hover:text-green-100 transition">📦 {t('ordersNav')}</Link>
            </>
          )}

          {user?.role === 'admin' && (
            <Link to="/admin/dashboard" className="hover:text-green-100 transition flex items-center gap-2">
              <FaChartBar /> {t('adminPanel')}
            </Link>
          )}

          <Link to="/support" className="hover:text-green-100 transition">💬 {t('support')}</Link>
          <LanguageSelector />

          {user ? (
            <div className="flex items-center gap-4 border-l pl-8 border-green-400">
              <span className="flex items-center gap-2 text-sm">
                <FaUser className="text-lg" />
                <div className="text-left">
                  <p className="font-semibold">{user.name}</p>
                  <p className="text-xs text-green-100 capitalize">{user.role}</p>
                </div>
              </span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg font-semibold transition transform hover:scale-105"
              >
                <FaSignOutAlt />
                {t('logout')}
              </button>
            </div>
          ) : (
            <Link to="/login" className="bg-white text-green-600 hover:bg-green-50 px-4 py-2 rounded-lg font-semibold transition">
              🔐 {t('login')}
            </Link>
          )}
        </nav>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden text-2xl transition"
          onClick={() => setMobileMenu(!mobileMenu)}
        >
          {mobileMenu ? <FaTimes /> : <FaBars />}
        </button>
      </div>

      {/* Mobile Navigation */}
      {mobileMenu && (
        <nav className="md:hidden bg-green-700 p-4 flex flex-col gap-4 animate-in fade-in">
          <Link to="/" className="hover:text-green-100 py-2">🏠 {t('home')}</Link>
          
          {user?.role === 'farmer' && (
            <Link to="/farmer/dashboard" className="hover:text-green-100 py-2">📊 {t('dashboard')}</Link>
          )}

          {user?.role === 'customer' && (
            <>
              <Link to="/marketplace" className="hover:text-green-100 py-2">🛒 {t('marketplace')}</Link>
              <Link to="/orders" className="hover:text-green-100 py-2">📦 {t('ordersNav')}</Link>
            </>
          )}

          {user?.role === 'admin' && (
            <Link to="/admin/dashboard" className="hover:text-green-100 py-2">📊 {t('adminPanel')}</Link>
          )}

          <Link to="/support" className="hover:text-green-100 py-2">💬 {t('support')}</Link>
          <LanguageSelector />

          {user ? (
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded font-semibold transition w-full"
            >
              🚪 {t('logout')}
            </button>
          ) : (
            <Link to="/login" className="bg-white text-green-600 px-4 py-2 rounded font-semibold text-center transition">
              🔐 {t('login')}
            </Link>
          )}
        </nav>
      )}
    </header>
  );
};

export default Header;
