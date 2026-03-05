import React, { useState, useEffect } from 'react';
import { productAPI, orderAPI, userAPI, locationAPI } from '../../services/api';
import { ToastContainer, toast } from 'react-toastify';
import useAuthStore from '../../store/authStore';
import { FaBoxes, FaShoppingCart, FaMoneyBillWave, FaChartLine, FaTags, FaFire, FaPlus, FaSeedling, FaStar, FaTractor, FaCloud, FaLeaf } from 'react-icons/fa';
import useTranslation from '../../hooks/useTranslation';
import LanguageSelector from '../../components/LanguageSelector';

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
  const [bankDetails, setBankDetails] = useState({
    accountNumber: '',
    ifsc: '',
    bankName: '',
    holderName: ''
  });
  const [editingBank, setEditingBank] = useState(false);
  const [weatherData, setWeatherData] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');
  const [updatingLocation, setUpdatingLocation] = useState(false);
  const { user } = useAuthStore();
  const { t, lang } = useTranslation();
  const ordersRef = React.useRef(null);

  // --- Simple add-product form (farmers only) ---
  const [showAddForm, setShowAddForm] = useState(false);
  const [addingProduct, setAddingProduct] = useState(false);
  const [restockQtyByProduct, setRestockQtyByProduct] = useState({});
  const [restockingProductId, setRestockingProductId] = useState(null);
  const [confirmingOrderId, setConfirmingOrderId] = useState(null);
  const [rejectingOrderId, setRejectingOrderId] = useState(null);
  const [recentlyConfirmedOrderId, setRecentlyConfirmedOrderId] = useState(null);
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    stock: '',
    unit: 'kg',
    category: 'vegetables',
    description: 'Fresh from my farm',
    image: '',
  });

  const handleNewProductChange = (e) => {
    const { name, value } = e.target;
    setNewProduct(prev => ({ ...prev, [name]: value }));
  };

  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.price || !newProduct.stock) {
      toast.error(t('pleaseFillFields'));
      return;
    }

    try {
      setAddingProduct(true);
      const payload = {
        ...newProduct,
        price: Number(newProduct.price),
        stock: Number(newProduct.stock),
        image: newProduct.image || 'https://via.placeholder.com/300?text=Product',
        description: newProduct.description || `${newProduct.name} from my farm`,
      };

      await productAPI.createProduct(payload);
      toast.success(t('productAddedSuccess'));
      setShowAddForm(false);
      setNewProduct({ name: '', price: '', stock: '', unit: 'kg', category: 'vegetables', description: 'Fresh from my farm', image: '' });
      fetchDashboardData();
    } catch (err) {
      toast.error(t('failedAddProduct'));
    } finally {
      setAddingProduct(false);
    }
  };

  const handleRestock = async (product) => {
    const productId = product._id;
    const qty = Number(restockQtyByProduct[productId] || 0);

    if (!Number.isFinite(qty) || qty <= 0) {
      toast.error(t('enterValidRestockQty'));
      return;
    }

    try {
      setRestockingProductId(productId);
      try {
        await productAPI.restockProduct(productId, qty);
      } catch (apiError) {
        // Backward-compatible fallback for older backend instances without PATCH /:id/restock
        if (apiError?.response?.status === 404 || apiError?.response?.status === 405) {
          await productAPI.updateProduct(productId, {
            stock: Number(product.stock || 0) + qty,
          });
        } else {
          throw apiError;
        }
      }

      toast.success(t('productRestockedSuccess'));
      setRestockQtyByProduct((prev) => ({ ...prev, [productId]: '' }));
      fetchDashboardData();
    } catch (error) {
      const message = error.response?.data?.message || error.message || t('failedRestockProduct');
      toast.error(message);
    } finally {
      setRestockingProductId(null);
    }
  };

  const handleConfirmOrder = async (orderId) => {
    try {
      setConfirmingOrderId(orderId);
      await orderAPI.updateOrderStatus(orderId, { status: 'confirmed' });
      toast.success(t('orderConfirmedSuccess'));
      setRecentlyConfirmedOrderId(orderId);
      setTimeout(() => setRecentlyConfirmedOrderId(null), 2200);
      fetchDashboardData();
    } catch (error) {
      const message = error.response?.data?.message || error.message || t('failedConfirmOrder');
      toast.error(message);
    } finally {
      setConfirmingOrderId(null);
    }
  };

  const handleRejectOrder = async (orderId) => {
    try {
      setRejectingOrderId(orderId);
      await orderAPI.updateOrderStatus(orderId, { status: 'cancelled' });
      toast.success(t('orderRejectedSuccess'));
      fetchDashboardData();
    } catch (error) {
      const message = error.response?.data?.message || error.message || t('failedRejectOrder');
      toast.error(message);
    } finally {
      setRejectingOrderId(null);
    }
  };

  const getWeatherConditionLabel = (weatherCode) => {
    if (weatherCode === 0) return t('weatherConditionClear');
    if ([1, 2].includes(weatherCode)) return t('weatherConditionPartlyCloudy');
    if (weatherCode === 3) return t('weatherConditionCloudy');
    if ([45, 48].includes(weatherCode)) return t('weatherConditionFog');
    if ([51, 53, 55, 56, 57].includes(weatherCode)) return t('weatherConditionDrizzle');
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(weatherCode)) return t('weatherConditionRain');
    if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) return t('weatherConditionSnow');
    if ([95, 96, 99].includes(weatherCode)) return t('weatherConditionThunderstorm');
    return t('weatherConditionUnknown');
  };

  const fetchWeatherForFarmer = async (profile) => {
    const coordinates = profile?.location?.coordinates;
    const hasCoordinates = Array.isArray(coordinates) && coordinates.length === 2;

    if (!hasCoordinates) {
      setWeatherData(null);
      setWeatherError(t('weatherNoLocation'));
      return;
    }

    const longitude = Number(coordinates[0]);
    const latitude = Number(coordinates[1]);
    const hasValidCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude);
    const hasUnsetCoordinates = Math.abs(latitude) < 0.000001 && Math.abs(longitude) < 0.000001;

    if (!hasValidCoordinates || hasUnsetCoordinates) {
      setWeatherData(null);
      setWeatherError(t('weatherNoLocation'));
      return;
    }

    try {
      setWeatherLoading(true);
      setWeatherError('');

      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`
      );

      if (!weatherRes.ok) {
        throw new Error('Weather API request failed');
      }

      const weatherJson = await weatherRes.json();
      const current = weatherJson?.current;

      if (!current || typeof current.temperature_2m !== 'number') {
        throw new Error('Weather API response missing current weather');
      }

      setWeatherData({
        temperature: Math.round(current.temperature_2m),
        windSpeed: Math.round(Number(current.wind_speed_10m || 0)),
        weatherCode: Number(current.weather_code),
        locationLabel: profile?.address?.city || `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`,
      });
    } catch (error) {
      setWeatherData(null);
      setWeatherError(t('weatherUnavailable'));
    } finally {
      setWeatherLoading(false);
    }
  };

  const handleSyncFarmerLocation = () => {
    if (!navigator.geolocation) {
      toast.error(t('geoNotSupported'));
      return;
    }

    setUpdatingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await locationAPI.updateFarmerLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });

          toast.success(t('farmerLocationUpdated'));
          await fetchDashboardData();
        } catch (error) {
          toast.error(t('failedUpdateFarmerLocation'));
        } finally {
          setUpdatingLocation(false);
        }
      },
      (error) => {
        let message = t('unableDetectLocation');
        if (error.code === error.PERMISSION_DENIED) {
          message = t('locationPermissionDenied');
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          message = t('locationUnavailable');
        } else if (error.code === error.TIMEOUT) {
          message = t('locationTimedOut');
        }
        toast.error(message);
        setUpdatingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const fetchDashboardData = async () => {
    try {
      const productsResponse = await productAPI.getAllProducts({ farmerId: user.id });
      const ordersResponse = await orderAPI.getFarmerOrders();
      const profileRes = await userAPI.getProfile();

      const productsData = productsResponse.data.products;
      const ordersData = ordersResponse.data.orders;
      const profile = profileRes.data.user;

      // populate existing bank details
      if (profile.bankDetails) {
        setBankDetails(profile.bankDetails);
      }

      await fetchWeatherForFarmer(profile);

      const totalStock = productsData.reduce((sum, p) => sum + (p.stock || 0), 0);
      const totalRevenue = ordersData.reduce((sum, order) => sum + order.totalAmount, 0);
      const averagePrice = productsData.length > 0 
        ? Math.round(productsData.reduce((sum, p) => sum + (p.price || 0), 0) / productsData.length)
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
      toast.error(t('failedLoadDashboard'));
    }
  };

  const StatCard = ({ icon: Icon, label, value, color }) => (
    <div className={`bg-white rounded-lg shadow-lg p-6 text-center hover:shadow-xl transition transform hover:scale-105`}>
      <div className={`flex justify-center mb-4 text-4xl ${color}`}>
        <Icon />
      </div>
      <p className="text-lg text-gray-700 font-semibold">{label}</p>
      <p className="text-4xl font-bold text-green-600 mt-2">{value}</p>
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
              <h1 className="text-5xl font-bold mb-4">{t('welcome')} {user?.name || t('yourCrops')}! 👨‍🌾</h1>
              <p className="text-2xl text-green-100 mb-2">{t('sellCrops')}</p>
              <p className="text-green-100">{t('easy')}</p>
            </div>
            <div className="hidden md:flex text-8xl opacity-20">
              <FaSeedling />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        {/* Bank details card */}
        {user?.role === 'farmer' && (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
            <h2 className="text-2xl font-bold mb-4">🏦 {t('bankDetailsHeader')}</h2>
            {editingBank ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <input
                  name="holderName"
                  value={bankDetails.holderName}
                  onChange={(e) => setBankDetails(prev => ({ ...prev, holderName: e.target.value }))}
                  placeholder={t('holderName')}
                  className="p-3 rounded border w-full"
                />
                <input
                  name="bankName"
                  value={bankDetails.bankName}
                  onChange={(e) => setBankDetails(prev => ({ ...prev, bankName: e.target.value }))}
                  placeholder={t('bankName')}
                  className="p-3 rounded border w-full"
                />
                <input
                  name="accountNumber"
                  value={bankDetails.accountNumber}
                  onChange={(e) => setBankDetails(prev => ({ ...prev, accountNumber: e.target.value }))}
                  placeholder={t('accountNumber')}
                  className="p-3 rounded border w-full"
                />
                <input
                  name="ifsc"
                  value={bankDetails.ifsc}
                  onChange={(e) => setBankDetails(prev => ({ ...prev, ifsc: e.target.value }))}
                  placeholder={t('ifsc')}
                  className="p-3 rounded border w-full"
                />
              </div>
            ) : (
              <div className="space-y-2 mb-4">
                {bankDetails.accountNumber ? (
                  <>
                    <p><strong>{t('accountNumber')}:</strong> {bankDetails.accountNumber}</p>
                    <p><strong>{t('ifsc')}:</strong> {bankDetails.ifsc}</p>
                    <p><strong>{t('bankName')}:</strong> {bankDetails.bankName}</p>
                    <p><strong>{t('holderName')}:</strong> {bankDetails.holderName}</p>
                  </>
                ) : (
                  <p className="text-gray-600">{t('noBankDetails')}</p>
                )}
              </div>
            )}
            <div className="flex space-x-2">
              {editingBank ? (
                <>
                  <button
                    onClick={async () => {
                      try {
                        await userAPI.updateProfile({ bankDetails });
                        toast.success(t('bankDetailsSaved'));
                        setEditingBank(false);
                      } catch (err) {
                        toast.error(t('failedSaveBank'));
                      }
                    }}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg font-bold"
                  >
                    {t('save')}
                  </button>
                  <button
                    onClick={() => setEditingBank(false)}
                    className="px-4 py-2 rounded border"
                  >
                    {t('cancel')}
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setEditingBank(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold"
                >
                  {bankDetails.accountNumber ? t('edit') : t('add')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-12">
          <StatCard 
            icon={FaBoxes}
            label={t('products')}
            value={stats.totalProducts}
            color="text-blue-600"
          />
          <StatCard 
            icon={FaShoppingCart}
            label={t('orders')}
            value={stats.totalOrders}
            color="text-green-600"
          />
          <StatCard 
            icon={FaMoneyBillWave}
            label={t('earnings')}
            value={`₹${Math.round(stats.revenue).toLocaleString()}`}
            color="text-yellow-600"
          />
          <StatCard 
            icon={FaChartLine}
            label={t('avgPrice')}
            value={`₹${stats.averagePrice}`}
            color="text-purple-600"
          />
          <StatCard 
            icon={FaTags}
            label={t('stock')}
            value={stats.totalStock}
            color="text-pink-600"
          />
          <StatCard 
            icon={FaFire}
            label={t('growth')}
            value={`${stats.totalOrders > 0 ? ((stats.totalOrders / (stats.totalProducts || 1)) * 100).toFixed(1) : 0}%`}
            color="text-orange-600"
          />
        </div>

        {/* Featured Images Section */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold mb-6 text-gray-800">{t('farmPictures')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Organic Farming */}
            <div className="relative h-64 rounded-lg overflow-hidden shadow-lg hover:shadow-2xl transition transform hover:scale-105">
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black opacity-50"></div>
              <div className="absolute inset-0 bg-green-400 opacity-20"></div>
              <div className="flex items-end justify-start h-full p-6 relative z-10">
                <div>
                  <h3 className="text-white text-2xl font-bold">{t('organicFarming')}</h3>
                  <p className="text-green-100">{t('organicFarmingDesc')}</p>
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
                  <h3 className="text-white text-2xl font-bold">{t('freshProduce')}</h3>
                  <p className="text-green-100">{t('freshProduceDesc')}</p>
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
                  <h3 className="text-white text-2xl font-bold">{t('sustainable')}</h3>
                  <p className="text-green-100">{t('sustainableDesc')}</p>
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
            <div className="flex items-center mb-6 justify-between">
              <div className="flex items-center">
                <FaBoxes className="text-green-600 text-3xl mr-4" />
                <h2 className="text-2xl font-bold text-gray-800">{t('yourCrops')}</h2>
              </div>
              {user?.role === 'farmer' && (
                <button
                  onClick={() => setShowAddForm(s => !s)}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg text-lg font-bold shadow flex items-center gap-2"
                >
                  <FaPlus />
                  {t('addCrop')}
                </button>
              )}
            </div>

            {/* Simple add form for farmers */}
            {showAddForm && user?.role === 'farmer' && (
              <div className="bg-green-50 border-l-4 border-green-600 rounded p-4 mb-4">
                <p className="font-bold text-gray-800 mb-2">{t('addCropInstruction')}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input name="name" value={newProduct.name} onChange={handleNewProductChange} placeholder={t('cropNamePlaceholder')} className="p-3 rounded border w-full text-lg" />
                  <input name="price" value={newProduct.price} onChange={handleNewProductChange} placeholder={t('pricePlaceholder')} className="p-3 rounded border w-full text-lg" />
                  <input name="stock" value={newProduct.stock} onChange={handleNewProductChange} placeholder={t('stockPlaceholder')} className="p-3 rounded border w-full text-lg" />
                  <select name="unit" value={newProduct.unit} onChange={handleNewProductChange} className="p-3 rounded border w-full text-lg">
                    <option value="kg">kg</option>
                    <option value="piece">piece</option>
                    <option value="dozen">dozen</option>
                  </select>
                  <select name="category" value={newProduct.category} onChange={handleNewProductChange} className="p-3 rounded border w-full text-lg">
                    <option value="vegetables">{t('categoryVegetables')}</option>
                    <option value="fruits">{t('categoryFruits')}</option>
                    <option value="grains">{t('categoryGrains')}</option>
                    <option value="other">{t('categoryOther')}</option>
                  </select>
                  <input name="image" value={newProduct.image} onChange={handleNewProductChange} placeholder={t('imageUrlPlaceholder')} className="p-3 rounded border w-full text-lg" />
                </div>
                <div className="mt-3 flex space-x-2">
                  <button onClick={handleAddProduct} disabled={addingProduct} className="bg-green-700 text-white px-4 py-2 rounded font-bold flex items-center gap-2">
                    {addingProduct ? t('saving') : <><FaPlus /> {t('saveCrop')}</>}
                  </button>
                  <button onClick={() => setShowAddForm(false)} className="px-4 py-2 rounded border">{t('cancel')}</button>
                </div>
              </div>
            )}

            {products.length > 0 ? (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {products.map((product) => (
                  <div key={product._id} className="border-l-4 border-green-500 pl-4 py-3 hover:bg-green-50 rounded transition">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-bold text-gray-800">{product.name}</h3>
                        <p className="text-xs text-gray-500">{product.category || t('general')}</p>
                      </div>
                      <span className="bg-green-100 text-green-800 px-3 py-2 rounded-full text-lg font-bold">
                        ₹{Math.round(product.price)}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="bg-blue-50 p-2 rounded">
                        <span className="text-gray-500">{t('stock')}:</span>
                        <p className="font-bold text-blue-600">{product.stock} {product.unit}</p>
                      </div>
                      <div className="bg-purple-50 p-2 rounded">
                        <span className="text-gray-500">{t('status')}:</span>
                        <p className="font-bold text-purple-600">{product.stock > 0 ? t('available') : t('outOfStock')}</p>
                      </div>
                      <div className="bg-orange-50 p-2 rounded">
                        <span className="text-gray-500">{t('salesLabel')}:</span>
                        <p className="font-bold text-orange-600">{product.sales || 0}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        placeholder={t('addStock')}
                        value={restockQtyByProduct[product._id] || ''}
                        onChange={(e) =>
                          setRestockQtyByProduct((prev) => ({
                            ...prev,
                            [product._id]: e.target.value,
                          }))
                        }
                        className="w-28 p-2 rounded border border-gray-300 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => handleRestock(product)}
                        disabled={restockingProductId === product._id}
                        className="bg-green-600 text-white px-3 py-2 rounded text-sm font-semibold hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                      >
                        {restockingProductId === product._id ? t('restocking') : t('restock')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <FaSeedling className="text-6xl text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">{t('noCropsYet')}</p>
              </div>
            )}
          </div>

          {/* Recent Orders */}
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="flex items-center mb-6 justify-between">
              <div className="flex items-center">
                <FaShoppingCart className="text-blue-600 text-3xl mr-4" />
                <h2 className="text-2xl font-bold text-gray-800">{t('recentSales')}</h2>
              </div>
              <button
                onClick={() => ordersRef.current && ordersRef.current.scrollIntoView({ behavior: 'smooth' })}
                className="bg-blue-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 text-sm"
              >
                <FaShoppingCart /> {t('viewOrders')}
              </button>
            </div>
            {orders.length > 0 ? (
              <div ref={ordersRef} className="space-y-4 max-h-96 overflow-y-auto">
                {orders.slice(0, 5).map((order) => (
                  (() => {
                    const status = (order.status || '').toLowerCase();
                    const badgeClass =
                      status === 'delivered'
                        ? 'bg-green-100 text-green-800'
                        : status === 'pending'
                          ? 'bg-yellow-100 text-yellow-800'
                          : status === 'preparing'
                            ? 'bg-orange-100 text-orange-800'
                            : status === 'out_for_delivery' || status === 'shipped'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-red-100 text-red-800';

                    return (
                  <div
                    key={order._id}
                    className={`border-l-4 pl-4 py-3 rounded transition ${
                      recentlyConfirmedOrderId === order._id
                        ? 'border-green-500 bg-green-50 ring-2 ring-green-200 shadow'
                        : 'border-blue-500 hover:bg-blue-50'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-bold text-gray-800">{order.orderNumber}</p>
                        <p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${badgeClass}`}>
                        {status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-gray-500">{t('customer')}</p>
                        <p className="font-semibold">{order.customer?.name || t('adminNA')}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-gray-500">{t('amount')}</p>
                        <p className="font-bold text-green-600">₹{Math.round(order.totalAmount)}</p>
                      </div>
                    </div>
                    {order.items && (
                      <div className="mt-2 text-xs text-gray-600">
                        <p className="text-gray-500">{t('itemsSold')}: {order.items.length}</p>
                      </div>
                    )}
                    {recentlyConfirmedOrderId === order._id && (
                      <div className="mt-2 text-xs font-semibold text-green-700 animate-pulse">
                        {t('orderConfirmedEffect')}
                      </div>
                    )}
                    {status === 'pending' && (
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleConfirmOrder(order._id)}
                          disabled={confirmingOrderId === order._id}
                          className="bg-blue-600 text-white px-3 py-2 rounded text-sm font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                          {confirmingOrderId === order._id ? t('confirming') : t('confirmOrder')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectOrder(order._id)}
                          disabled={rejectingOrderId === order._id}
                          className="bg-red-600 text-white px-3 py-2 rounded text-sm font-semibold hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                          {rejectingOrderId === order._id ? t('processing') : t('rejectOrder')}
                        </button>
                      </div>
                    )}
                  </div>
                    );
                  })()
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <FaShoppingCart className="text-6xl text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">{t('noSalesYet')}</p>
              </div>
            )}
          </div>
        </div>

        {/* Features Section */}
        <div className="mt-12 mb-8">
          <h2 className="text-3xl font-bold mb-6 text-gray-800">{t('simpleInfo')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg shadow p-6 border-l-4 border-green-600 hover:shadow-lg transition">
              <FaStar className="text-4xl text-green-600 mb-4" />
              <h3 className="font-bold text-gray-800 mb-2">{t('bestSeller')}</h3>
              <p className="text-lg text-gray-700 mb-3">
                {stats.topProduct ? stats.topProduct.name : t('adminNA')}
              </p>
              <p className="text-sm text-gray-600">{t('priceColon')} ₹{stats.topProduct ? Math.round(stats.topProduct.price) : '0'}</p>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg shadow p-6 border-l-4 border-blue-600 hover:shadow-lg transition">
              <FaTags className="text-4xl text-blue-600 mb-4" />
              <h3 className="font-bold text-gray-800 mb-2">{t('stockValue')}</h3>
              <p className="text-2xl font-bold text-blue-600 mb-3">
                ₹{Math.round(stats.totalStock * (stats.averagePrice || 0)).toLocaleString()}
              </p>
              <p className="text-sm text-gray-600">{stats.totalStock} {t('unitsInStock')}</p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg shadow p-6 border-l-4 border-purple-600 hover:shadow-lg transition">
              <FaFire className="text-4xl text-purple-600 mb-4" />
              <h3 className="font-bold text-gray-800 mb-2">{t('moneyPerOrder')}</h3>
              <p className="text-2xl font-bold text-purple-600 mb-3">
                ₹{stats.totalOrders > 0 ? Math.round(stats.revenue / stats.totalOrders) : '0'}
              </p>
              <p className="text-sm text-gray-600">{t('moneyEachOrder')}</p>
            </div>
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg shadow p-6 border-l-4 border-orange-600 hover:shadow-lg transition">
              <FaChartLine className="text-4xl text-orange-600 mb-4" />
              <h3 className="font-bold text-gray-800 mb-2">{t('ordersPercent')}</h3>
              <p className="text-2xl font-bold text-orange-600 mb-3">
                {stats.totalProducts > 0 ? ((stats.totalOrders / stats.totalProducts) * 100).toFixed(1) : '0'}%
              </p>
              <p className="text-sm text-gray-600">{t('ordersVsCrops')}</p>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6 text-center hover:shadow-lg transition">
            <FaTractor className="text-4xl text-green-600 mx-auto mb-4" />
            <h3 className="font-bold text-gray-800 mb-2">{t('myFarm')}</h3>
            <p className="text-sm text-gray-600">{t('simpleFarmTools')}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6 text-center hover:shadow-lg transition">
            <FaCloud className="text-4xl text-blue-600 mx-auto mb-4" />
            <h3 className="font-bold text-gray-800 mb-2">{t('weather')}</h3>
            <p className="text-sm text-gray-600">
              {weatherLoading
                ? t('weatherLoading')
                : weatherError
                  ? weatherError
                  : weatherData
                    ? `${weatherData.temperature}°C, ${getWeatherConditionLabel(weatherData.weatherCode)}`
                    : t('seeWeatherForFarming')}
            </p>
            {weatherData && (
              <p className="text-xs text-gray-500 mt-1">
                {weatherData.locationLabel} • {t('weatherWind')}: {weatherData.windSpeed} km/h
              </p>
            )}
            {!weatherData && (
              <button
                type="button"
                onClick={handleSyncFarmerLocation}
                disabled={updatingLocation}
                className="mt-3 text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {updatingLocation ? t('syncingLocation') : t('useCurrentLocation')}
              </button>
            )}
          </div>
          <div className="bg-white rounded-lg shadow p-6 text-center hover:shadow-lg transition">
            <FaChartLine className="text-4xl text-purple-600 mx-auto mb-4" />
            <h3 className="font-bold text-gray-800 mb-2">{t('easyStats')}</h3>
            <p className="text-sm text-gray-600">{t('seeSimpleNumbers')}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6 text-center hover:shadow-lg transition">
            <FaLeaf className="text-4xl text-emerald-600 mx-auto mb-4" />
            <h3 className="font-bold text-gray-800 mb-2">{t('eco')}</h3>
            <p className="text-sm text-gray-600">{t('worksWithNature')}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmerDashboard;
