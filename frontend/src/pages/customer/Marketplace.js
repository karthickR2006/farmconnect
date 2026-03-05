import React, { useState, useEffect } from 'react';
import { productAPI } from '../../services/api';
import { ToastContainer, toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { FaShoppingCart, FaSearch, FaStar, FaMapMarkerAlt, FaTruck, FaCreditCard } from 'react-icons/fa';
import useTranslation from '../../hooks/useTranslation';

const CustomerMarketplace = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showCart, setShowCart] = useState(false);
  const { t } = useTranslation();

  // categories have an underlying english value for filtering, but localized labels
  const categories = [
    { value: 'All', label: t('categoryAll') },
    { value: 'Vegetables', label: t('categoryVegetables') },
    { value: 'Grains', label: t('categoryGrains') },
    { value: 'Fruits', label: t('categoryFruits') },
    { value: 'Dairy', label: t('categoryDairy') },
  ];

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, selectedCategory]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = {};
      if (searchTerm) params.search = searchTerm;
        // Convert category to lowercase for API query
        if (selectedCategory !== 'All') {
          params.category = selectedCategory.toLowerCase();
        }

      const response = await productAPI.getAllProducts(params);
      let products = response.data.products || [];
      
      // If no products from API, use mock products
      if (products.length === 0) {
        products = getMockProducts();
      }
      
      setProducts(products);
    } catch (error) {
      // On error, use mock products
      console.log('Using mock products due to API error:', error.message || error);
      setProducts(getMockProducts());
    } finally {
      setLoading(false);
    }
  };

  const getMockProducts = () => {
    const mockProducts = [
      {
        _id: 'mock1',
        name: 'Fresh Tomatoes',
        description: 'Organic red tomatoes, fresh from the farm',
        category: 'vegetables',
        price: 40,
        stock: 100,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1546470427-e93b2c9b8053?w=300',
        certification: 'organic',
        rating: 4.5,
        reviews: 12,
        farmerName: 'Green Valley Farm',
      },
      {
        _id: 'mock2',
        name: 'Fresh Potatoes',
        description: 'High quality potatoes, perfect for cooking',
        category: 'vegetables',
        price: 25,
        stock: 200,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=300',
        certification: 'pesticide-free',
        rating: 4.2,
        reviews: 8,
        farmerName: 'Green Valley Farm',
      },
      {
        _id: 'mock3',
        name: 'Organic Apples',
        description: 'Sweet and crunchy organic apples',
        category: 'fruits',
        price: 120,
        stock: 50,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=300',
        certification: 'organic',
        rating: 4.8,
        reviews: 25,
        farmerName: 'Hillside Orchards',
      },
      {
        _id: 'mock4',
        name: 'Fresh Milk',
        description: 'Pure farm-fresh cow milk',
        category: 'dairy',
        price: 50,
        stock: 30,
        unit: 'liter',
        image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=300',
        certification: 'organic',
        rating: 4.6,
        reviews: 15,
        farmerName: 'Happy Cows Dairy',
      },
      {
        _id: 'mock5',
        name: 'Basmati Rice',
        description: 'Premium quality basmati rice',
        category: 'grains',
        price: 80,
        stock: 150,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=300',
        certification: 'organic',
        rating: 4.4,
        reviews: 18,
        farmerName: 'Golden Fields Farm',
      }
    ];

    // Filter by search term
    if (searchTerm) {
      return mockProducts.filter(product => 
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by category
    if (selectedCategory !== 'All') {
      return mockProducts.filter(product => 
        product.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    return mockProducts;
  };

  const addToCart = (product) => {
    const existingItem = cart.find((item) => item._id === product._id);
    if (existingItem) {
      setCart(
        cart.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
    toast.success(`${product.name} ${t('addedToCart')}`);
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter((item) => item._id !== productId));
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
    } else {
      setCart(
        cart.map((item) =>
          item._id === productId ? { ...item, quantity } : item
        )
      );
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const navigate = useNavigate();

  const handleProceedToCheckout = () => {
    if (cart.length === 0) {
      toast.info(t('cartEmpty'));
      return;
    }
    // Persist cart to localStorage for the checkout page
    localStorage.setItem('cart', JSON.stringify(cart));
    // Optionally persist subtotal/total
    localStorage.setItem('cartTotal', String(cartTotal));
    navigate('/checkout');
  };

  return (
    <div className="bg-gradient-to-br from-green-50 to-emerald-50 min-h-screen pb-8">
      <ToastContainer />

      {/* Header */}
      <div className="sticky top-0 z-50 bg-white shadow-md">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-green-600">🌾 {t('farmToDoor')}</h1>
            <p className="text-sm text-gray-600">{t('freshDirect')}</p>
          </div>
          <button
            onClick={() => setShowCart(!showCart)}
            className="relative bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition flex items-center font-semibold"
          >
            <FaShoppingCart className="mr-2" />
            {t('cartText')} ({cartCount})
            {cartCount > 0 && (
              <span className="ml-2 bg-red-500 rounded-full w-6 h-6 flex items-center justify-center text-sm">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Features Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white p-4 rounded-lg shadow flex items-center gap-3">
            <FaTruck className="text-green-600 text-2xl" />
            <div>
              <p className="font-semibold">{t('freeDelivery')}</p>
              <p className="text-sm text-gray-600">{t('onAllOrders')}</p>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow flex items-center gap-3">
            <FaCreditCard className="text-blue-600 text-2xl" />
            <div>
              <p className="font-semibold">{t('multiplePayments')}</p>
              <p className="text-sm text-gray-600">{t('upiCardWallet')}</p>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow flex items-center gap-3">
            <FaStar className="text-yellow-500 text-2xl" />
            <div>
              <p className="font-semibold">{t('qualityGuaranteed')}</p>
              <p className="text-sm text-gray-600">{t('hundredFresh')}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main Content */}
          <div className={`${showCart ? 'lg:col-span-2' : 'lg:col-span-4'}`}>
            {/* Search & Filters */}
            <div className="mb-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="flex-1 relative">
                  <FaSearch className="absolute left-4 top-4 text-gray-400 text-lg" />
                  <input
                    type="text"
                    placeholder={t('searchPlaceholder')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-green-600 text-lg"
                  />
                </div>
              </div>

              {/* Category Filter */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {categories.map(category => (
                  <button
                    key={category.value}
                    onClick={() => setSelectedCategory(category.value)}
                    className={`px-5 py-2 rounded-full whitespace-nowrap transition font-semibold ${
                      selectedCategory === category.value
                        ? 'bg-green-600 text-white shadow-lg'
                        : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-green-600'
                    }`}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Products Grid */}
            {loading ? (
              <div className="text-center py-16">
                <p className="text-gray-600 text-lg">{t('loadingProducts')}</p>
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-lg">
                <p className="text-gray-600 text-lg">{t('noProducts')}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map(product => (
                  <div
                    key={product._id}
                    className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition overflow-hidden transform hover:-translate-y-1"
                  >
                    {/* Product Image */}
                    <div className="relative h-56 bg-gray-200 overflow-hidden">
                      <img
                        src={product.imageUrl || product.image}
                      />
                      <div className="absolute top-3 right-3 bg-green-600 text-white px-3 py-1 rounded-full text-sm font-bold">
                        Fresh
                      </div>
                      {product.stock > 50 && (
                        <div className="absolute bottom-3 left-3 bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-bold">
                          In Stock
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="p-5">
                      <h3 className="text-lg font-bold text-gray-800 mb-2">{product.name}</h3>
                      <p className="text-sm text-gray-600 mb-4 line-clamp-2">{product.description}</p>

                      {/* Rating */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className="flex items-center text-yellow-400">
                          {[...Array(5)].map((_, i) => (
                            <FaStar
                              key={i}
                              className={i < Math.floor(product.rating || 4) ? 'text-yellow-400' : 'text-gray-300'}
                            />
                          ))}
                        </div>
                        <span className="text-sm text-gray-600">
                          {product.rating?.toFixed(1) || 4.5} ({product.reviews || 50} reviews)
                        </span>
                      </div>

                      {/* Farmer Info */}
                      <div className="flex items-center text-sm text-green-700 mb-4 bg-green-50 p-2 rounded">
                        <FaMapMarkerAlt className="mr-2" />
                        <span className="font-semibold">
                          {product.farmer?.farmName || product.farmer?.name || product.farmerName || 'Local Farmer'}
                        </span>
                      </div>

                      {/* Price and Stock */}
                      <div className="flex justify-between items-end mb-5">
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Price per {product.unit}</p>
                          <p className="text-3xl font-bold text-green-600">₹{product.price}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-600 mb-1">Available</p>
                          <p className="text-2xl font-bold text-blue-600">{product.stock}</p>
                        </div>
                      </div>

                      {/* Add to Cart Button */}
                      <button
                        onClick={() => addToCart(product)}
                        disabled={product.stock === 0}
                        className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 rounded-lg hover:from-green-700 hover:to-emerald-700 transition disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed font-bold text-lg"
                      >
                        {product.stock === 0 ? '❌ Out of Stock' : '🛒 Add to Cart'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart Sidebar */}
          {showCart && (
            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl shadow-2xl p-6 sticky top-24 h-fit">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">🛒 Shopping Cart</h2>

                {cart.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500 text-lg">Your cart is empty</p>
                    <p className="text-gray-400 text-sm mt-2">Start adding fresh produce!</p>
                  </div>
                ) : (
                  <>
                    {/* Cart Items */}
                    <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
                      {cart.map(item => (
                        <div key={item._id} className="border-b border-gray-200 pb-4">
                          <div className="flex gap-3 mb-3">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-16 h-16 object-cover rounded-lg"
                              onError={(e) => e.target.src = 'https://via.placeholder.com/100?text=Product'}
                            />
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-800">{item.name}</h4>
                              <p className="text-xs text-gray-600">₹{item.price}/{item.unit}</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                              <button
                                onClick={() => updateQuantity(item._id, item.quantity - 1)}
                                className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded"
                              >
                                −
                              </button>
                              <span className="w-8 text-center font-semibold">{item.quantity}</span>
                              <button
                                onClick={() => updateQuantity(item._id, item.quantity + 1)}
                                className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded"
                              >
                                +
                              </button>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-green-600">₹{item.price * item.quantity}</p>
                              <button
                                onClick={() => removeFromCart(item._id)}
                                className="text-red-600 text-xs hover:text-red-800 font-semibold"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Cart Summary */}
                    <div className="border-t-2 border-gray-200 pt-4 space-y-3">
                      <div className="flex justify-between text-gray-700">
                        <span>Subtotal:</span>
                        <span className="font-semibold">₹{cartTotal}</span>
                      </div>
                      <div className="flex justify-between text-gray-700">
                        <span>Delivery:</span>
                        <span className="text-green-600 font-bold">FREE 🎉</span>
                      </div>
                      <div className="flex justify-between text-xl font-bold text-gray-900 bg-gradient-to-r from-green-100 to-emerald-100 p-3 rounded-lg">
                        <span>Total:</span>
                        <span className="text-green-600">₹{cartTotal}</span>
                      </div>

                      {/* Payment Options */}
                      <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 mb-4">
                        <p className="text-sm font-bold text-blue-900 mb-3">💳 Payment Options:</p>
                        <div className="space-y-2 text-xs">
                          <p>✓ UPI / QR Code</p>
                          <p>✓ Credit / Debit Card</p>
                          <p>✓ Digital Wallet</p>
                          <p>✓ Cash on Delivery</p>
                        </div>
                      </div>

                      {/* Checkout Button */}
                      <button onClick={handleProceedToCheckout} className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white py-4 rounded-lg hover:from-green-700 hover:to-emerald-700 transition font-bold text-lg">
                        💚 Proceed to Checkout
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerMarketplace;
