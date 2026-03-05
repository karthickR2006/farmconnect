import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import useAuthStore from '../store/authStore';
import { authAPI } from '../services/api';
import useTranslation from '../hooks/useTranslation';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'customer',
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser, setToken } = useAuthStore();
  const { t } = useTranslation();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await authAPI.register(formData);
      setToken(response.data.token);
      setUser(response.data.user);
      toast.success(t('registrationSuccess'));

      if (formData.role === 'farmer') {
        navigate('/farmer/dashboard');
      } else if (formData.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/customer/marketplace');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || t('registrationFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <ToastContainer />
      <div className="card w-full max-w-md">
        <h2 className="text-3xl font-bold mb-6 text-center text-green-600">{t('registerHeading')}</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-2">{t('fullName')}</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="input-field"
              placeholder={t('placeholderFullName')}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">{t('emailAddress')}</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="input-field"
              placeholder={t('placeholderEmail')}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">{t('phone')}</label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className="input-field"
              placeholder={t('placeholderPhone')}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">{t('imA')}</label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="input-field"
            >
              <option value="customer">{t('roleCustomer')}</option>
              <option value="farmer">{t('roleFarmer')}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">{t('password')}</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="input-field"
              placeholder={t('placeholderPassword')}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? t('registering') : t('register')}
          </button>
        </form>

        <p className="text-center mt-4">
          {t('alreadyAccount')}{' '}
          <a href="/login" className="text-green-600 font-semibold hover:underline">
            {t('loginHere')}
          </a>
        </p>
      </div>
    </div>
  );
};

export default Register;
