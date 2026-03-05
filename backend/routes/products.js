const express = require('express');
const Product = require('../models/Product');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// Get all products
router.get('/', async (req, res) => {
  try {
    const { category, search, farmerId } = req.query;
    let query = { isActive: true };

    if (category) query.category = category;
    if (search) query.name = { $regex: search, $options: 'i' };
    if (farmerId) query.farmer = farmerId;

    const products = await Product.find(query)
      .populate('farmer', 'name farmName location')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      products,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get single product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('farmer', 'name farmName email phone location');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    res.json({
      success: true,
      product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Create product (Farmer only)
router.post('/', authenticateToken, authorizeRole('farmer'), async (req, res) => {
  try {
    const { name, description, category, price, stock, unit, image, certification } = req.body;

    if (!name || !description || !category || !price || !stock || !unit || !image) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
      });
    }

    const product = await Product.create({
      name,
      description,
      category,
      price,
      stock,
      unit,
      image,
      certification,
      farmer: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Update product (Farmer only)
router.put('/:id', authenticateToken, authorizeRole('farmer'), async (req, res) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    if (product.farmer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this product',
      });
    }

    product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json({
      success: true,
      message: 'Product updated successfully',
      product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Restock product (Farmer only)
router.patch('/:id/restock', authenticateToken, authorizeRole('farmer'), async (req, res) => {
  try {
    const { quantity } = req.body;
    const restockQty = Number(quantity);

    if (!Number.isFinite(restockQty) || restockQty <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid restock quantity greater than 0',
      });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    if (product.farmer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to restock this product',
      });
    }

    product.stock += restockQty;
    product.updatedAt = Date.now();
    await product.save();

    res.json({
      success: true,
      message: 'Product restocked successfully',
      product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Delete product
router.delete('/:id', authenticateToken, authorizeRole('farmer'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    if (product.farmer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this product',
      });
    }

    await Product.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Seed sample products (development endpoint)
router.post('/seed/create-samples', async (req, res) => {
  try {
    const User = require('../models/User');
    
    // Get or create a sample farmer
    let farmer = await User.findOne({ role: 'farmer', email: 'farmer@example.com' });
    
    if (!farmer) {
      farmer = await User.create({
        name: 'Rajesh Kumar',
        email: 'farmer@example.com',
        phone: '9876543210',
        password: 'password123',
        role: 'farmer',
        farmName: 'Green Valley Farm',
        farmSize: '50',
        location: {
          type: 'Point',
          coordinates: [77.1025, 28.7041], // Delhi coordinates
        },
      });
    }

    const sampleProducts = [
      // Vegetables
      {
        name: 'Fresh Tomatoes',
        description: 'Ripe, juicy tomatoes freshly picked from the farm',
        category: 'vegetables',
        price: 40,
        stock: 500,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Tomatoes',
        certification: 'pesticide-free',
        rating: 4.5,
        reviews: 120,
      },
      {
        name: 'Organic Carrots',
        description: 'Sweet and crunchy organic carrots, perfect for salads',
        category: 'vegetables',
        price: 35,
        stock: 300,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Carrots',
        certification: 'organic',
        rating: 4.7,
        reviews: 95,
      },
      {
        name: 'Brinjal (Eggplant)',
        description: 'Fresh purple brinjal, ideal for curries and grilling',
        category: 'vegetables',
        price: 45,
        stock: 250,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Brinjal',
        certification: 'pesticide-free',
        rating: 4.4,
        reviews: 68,
      },
      {
        name: 'Cabbage',
        description: 'Fresh green cabbage, perfect for salads and cooking',
        category: 'vegetables',
        price: 25,
        stock: 350,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Cabbage',
        rating: 4.3,
        reviews: 75,
      },
      {
        name: 'Bell Peppers (Mixed)',
        description: 'Colorful bell peppers - red, yellow, green',
        category: 'vegetables',
        price: 60,
        stock: 200,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=BellPepper',
        certification: 'organic',
        rating: 4.6,
        reviews: 92,
      },
      {
        name: 'Potatoes',
        description: 'Fresh potatoes, perfect for all dishes',
        category: 'vegetables',
        price: 30,
        stock: 800,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Potatoes',
        rating: 4.4,
        reviews: 140,
      },
      {
        name: 'Cucumber',
        description: 'Fresh, cool cucumber for salads and pickles',
        category: 'vegetables',
        price: 25,
        stock: 400,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Cucumber',
        certification: 'pesticide-free',
        rating: 4.3,
        reviews: 70,
      },
      {
        name: 'Organic Spinach',
        description: 'Fresh leafy spinach, rich in iron and nutrients',
        category: 'organic',
        price: 50,
        stock: 150,
        unit: 'bundle',
        image: 'https://via.placeholder.com/300x300?text=Spinach',
        certification: 'organic',
        rating: 4.6,
        reviews: 85,
      },
      {
        name: 'Onions',
        description: 'Fresh red onions for cooking',
        category: 'vegetables',
        price: 30,
        stock: 600,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Onions',
        rating: 4.2,
        reviews: 60,
      },
      {
        name: 'Garlic',
        description: 'Fresh garlic bulbs, strong aroma and flavor',
        category: 'vegetables',
        price: 80,
        stock: 180,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Garlic',
        certification: 'organic',
        rating: 4.7,
        reviews: 110,
      },
      // Fruits
      {
        name: 'Fresh Apples',
        description: 'Crisp and sweet apples, great for health',
        category: 'fruits',
        price: 80,
        stock: 250,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Apples',
        certification: 'organic',
        rating: 4.6,
        reviews: 150,
      },
      {
        name: 'Bananas - 1 Dozen',
        description: 'Golden ripe bananas, sweet and creamy',
        category: 'fruits',
        price: 60,
        stock: 200,
        unit: 'dozen',
        image: 'https://via.placeholder.com/300x300?text=Bananas',
        rating: 4.5,
        reviews: 110,
      },
      {
        name: 'Fresh Oranges',
        description: 'Juicy and sweet oranges, loaded with Vitamin C',
        category: 'fruits',
        price: 50,
        stock: 300,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Oranges',
        certification: 'pesticide-free',
        rating: 4.7,
        reviews: 130,
      },
      {
        name: 'Grapes',
        description: 'Fresh green and red grapes, sweet and crunchy',
        category: 'fruits',
        price: 120,
        stock: 150,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Grapes',
        certification: 'organic',
        rating: 4.8,
        reviews: 95,
      },
      {
        name: 'Mangoes',
        description: 'King of fruits - sweet and juicy mangoes',
        category: 'fruits',
        price: 100,
        stock: 200,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Mangoes',
        certification: 'pesticide-free',
        rating: 4.9,
        reviews: 180,
      },
      {
        name: 'Pineapple',
        description: 'Fresh sweet pineapple, loaded with enzymes',
        category: 'fruits',
        price: 70,
        stock: 120,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Pineapple',
        rating: 4.6,
        reviews: 85,
      },
      {
        name: 'Guava',
        description: 'Fresh guava, rich in Vitamin C and fiber',
        category: 'fruits',
        price: 60,
        stock: 180,
        unit: 'kg',
        image: 'https://via.placeholder.com/300x300?text=Guava',
        certification: 'organic',
        rating: 4.5,
        reviews: 75,
      },
      // Dairy
      {
        name: 'Milk - 1 Liter',
        description: 'Fresh milk from healthy cows, no preservatives',
        category: 'dairy',
        price: 45,
        stock: 400,
        unit: 'liter',
        image: 'https://via.placeholder.com/300x300?text=Milk',
        rating: 4.8,
        reviews: 200,
      },
      {
        name: 'Ghee - 500ml',
        description: 'Pure cow ghee made with traditional method',
        category: 'dairy',
        price: 350,
        stock: 80,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Ghee',
        certification: 'organic',
        rating: 4.9,
        reviews: 145,
      },
      {
        name: 'Paneer - 500g',
        description: 'Fresh paneer cheese, soft and creamy',
        category: 'dairy',
        price: 180,
        stock: 150,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Paneer',
        rating: 4.7,
        reviews: 120,
      },
      {
        name: 'Yogurt (Curd) - 1kg',
        description: 'Fresh homemade yogurt, thick and tasty',
        category: 'dairy',
        price: 60,
        stock: 200,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Yogurt',
        rating: 4.6,
        reviews: 98,
      },
      // Grains
      {
        name: 'Wheat Flour - 5kg',
        description: 'Pure wheat flour, ground fresh daily',
        category: 'grains',
        price: 250,
        stock: 150,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Flour',
        rating: 4.4,
        reviews: 80,
      },
      {
        name: 'Rice - 5kg (Basmati)',
        description: 'Premium basmati rice, long grain and aromatic',
        category: 'grains',
        price: 400,
        stock: 120,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Basmati',
        rating: 4.7,
        reviews: 110,
      },
      {
        name: 'Moong Dal - 1kg',
        description: 'Fresh moong dal, rich in protein',
        category: 'grains',
        price: 120,
        stock: 200,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=MoongDal',
        rating: 4.5,
        reviews: 85,
      },
      {
        name: 'Chickpeas (Chana) - 1kg',
        description: 'Dried chickpeas, high protein legume',
        category: 'grains',
        price: 110,
        stock: 180,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Chickpeas',
        rating: 4.4,
        reviews: 70,
      },
      // Organic/Specialty
      {
        name: 'Honey - 500ml',
        description: 'Pure raw honey, directly from beehives',
        category: 'organic',
        price: 400,
        stock: 50,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Honey',
        certification: 'organic',
        rating: 4.9,
        reviews: 200,
      },
      {
        name: 'Turmeric Powder - 500g',
        description: 'Pure organic turmeric powder, pesticide-free',
        category: 'organic',
        price: 200,
        stock: 100,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Turmeric',
        certification: 'organic',
        rating: 4.8,
        reviews: 115,
      },
      {
        name: 'Red Chili Powder - 500g',
        description: 'Spicy red chili powder, freshly ground',
        category: 'organic',
        price: 180,
        stock: 120,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=ChiliPowder',
        rating: 4.6,
        reviews: 92,
      },
      {
        name: 'Jaggery (Gur) - 1kg',
        description: 'Pure jaggery, made from sugarcane without chemicals',
        category: 'organic',
        price: 150,
        stock: 200,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Jaggery',
        certification: 'organic',
        rating: 4.5,
        reviews: 88,
      },
      {
        name: 'Sesame Oil - 500ml',
        description: 'Pure cold-pressed sesame oil, aromatic',
        category: 'organic',
        price: 250,
        stock: 80,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=SesameOil',
        certification: 'organic',
        rating: 4.7,
        reviews: 105,
      },
      // Additional farming items, seeds, tools, saplings, feed
      {
        name: 'Wheat Seeds - 2kg',
        description: 'Certified quality wheat seeds for sowing',
        category: 'seeds',
        price: 300,
        stock: 500,
        unit: 'pack',
        image: 'https://via.placeholder.com/300x300?text=Wheat+Seeds',
        rating: 4.5,
        reviews: 40,
      },
      {
        name: 'Rice Seeds - 2kg',
        description: 'High-yield paddy seeds suitable for local climates',
        category: 'seeds',
        price: 320,
        stock: 400,
        unit: 'pack',
        image: 'https://via.placeholder.com/300x300?text=Rice+Seeds',
        rating: 4.6,
        reviews: 35,
      },
      {
        name: 'Maize Seeds - 1kg',
        description: 'Hybrid maize seeds for optimal grain production',
        category: 'seeds',
        price: 180,
        stock: 600,
        unit: 'pack',
        image: 'https://via.placeholder.com/300x300?text=Maize+Seeds',
        rating: 4.4,
        reviews: 28,
      },
      {
        name: 'NPK Fertilizer - 50kg',
        description: 'Balanced NPK fertilizer to boost crop yield',
        category: 'fertilizers',
        price: 1200,
        stock: 80,
        unit: 'bag',
        image: 'https://via.placeholder.com/300x300?text=NPK+Fertilizer',
        rating: 4.2,
        reviews: 22,
      },
      {
        name: 'Organic Compost - 25kg',
        description: 'Rich organic compost to improve soil health',
        category: 'fertilizers',
        price: 350,
        stock: 150,
        unit: 'bag',
        image: 'https://via.placeholder.com/300x300?text=Organic+Compost',
        certification: 'organic',
        rating: 4.7,
        reviews: 55,
      },
      {
        name: 'Hand Sickle',
        description: 'Durable hand sickle for harvesting',
        category: 'tools',
        price: 180,
        stock: 300,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Hand+Sickle',
        rating: 4.3,
        reviews: 18,
      },
      {
        name: 'Spade - Heavy Duty',
        description: 'Heavy duty spade for digging and turning soil',
        category: 'tools',
        price: 650,
        stock: 120,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Spade',
        rating: 4.5,
        reviews: 25,
      },
      {
        name: 'Hand Hoe',
        description: 'Lightweight hoe for weeding and soil preparation',
        category: 'tools',
        price: 220,
        stock: 200,
        unit: 'piece',
        image: 'https://via.placeholder.com/300x300?text=Hand+Hoe',
        rating: 4.2,
        reviews: 12,
      },
      {
        name: 'Drip Irrigation Starter Kit',
        description: 'Basic drip irrigation kit for small farms and gardens',
        category: 'equipment',
        price: 2500,
        stock: 60,
        unit: 'kit',
        image: 'https://via.placeholder.com/300x300?text=Drip+Irrigation+Kit',
        rating: 4.4,
        reviews: 30,
      },
      {
        name: 'Mango Sapling - 1 Year',
        description: 'Healthy mango sapling, grafted variety',
        category: 'saplings',
        price: 300,
        stock: 220,
        unit: 'sapling',
        image: 'https://via.placeholder.com/300x300?text=Mango+Sapling',
        rating: 4.8,
        reviews: 60,
      },
      {
        name: 'Lemon Sapling - 6 Months',
        description: 'Young lemon sapling, disease resistant',
        category: 'saplings',
        price: 220,
        stock: 180,
        unit: 'sapling',
        image: 'https://via.placeholder.com/300x300?text=Lemon+Sapling',
        rating: 4.6,
        reviews: 40,
      },
      {
        name: 'Poultry Feed - 5kg',
        description: 'Balanced feed for grown poultry',
        category: 'animal',
        price: 400,
        stock: 250,
        unit: 'bag',
        image: 'https://via.placeholder.com/300x300?text=Poultry+Feed',
        rating: 4.5,
        reviews: 33,
      },
      {
        name: 'Cow Feed - 10kg',
        description: 'Nutritious feed for cattle and livestock',
        category: 'animal',
        price: 900,
        stock: 150,
        unit: 'bag',
        image: 'https://via.placeholder.com/300x300?text=Cow+Feed',
        rating: 4.6,
        reviews: 28,
      },
      {
        name: 'Vegetable Seedling Pack (50 pcs)',
        description: 'Mixed vegetable seedlings ready for transplant',
        category: 'nursery',
        price: 600,
        stock: 100,
        unit: 'pack',
        image: 'https://via.placeholder.com/300x300?text=Seedlings',
        rating: 4.7,
        reviews: 45,
      },
      {
        name: 'Potato Seed Tubers - 5kg',
        description: 'Certified seed tubers for potato cultivation',
        category: 'seeds',
        price: 350,
        stock: 300,
        unit: 'bag',
        image: 'https://via.placeholder.com/300x300?text=Potato+Seed+Tubers',
        rating: 4.3,
        reviews: 20,
      },
      {
        name: 'Sweet Corn Seeds - 500g',
        description: 'High germination sweet corn seeds',
        category: 'seeds',
        price: 220,
        stock: 260,
        unit: 'pack',
        image: 'https://via.placeholder.com/300x300?text=Sweet+Corn+Seeds',
        rating: 4.4,
        reviews: 19,
      },
      {
        name: 'Flower Bulbs (Mixed) - 20 pcs',
        description: 'Mixed flower bulbs for seasonal blooms',
        category: 'nursery',
        price: 450,
        stock: 90,
        unit: 'pack',
        image: 'https://via.placeholder.com/300x300?text=Flower+Bulbs',
        rating: 4.5,
        reviews: 15,
      },
    ];

    // Add farmer ID to each product
    const productsWithFarmer = sampleProducts.map(product => ({
      ...product,
      farmer: farmer._id,
    }));

    // Delete existing products for this farmer
    await Product.deleteMany({ farmer: farmer._id });

    // Create new products
    const products = await Product.insertMany(productsWithFarmer);

    res.json({
      success: true,
      message: `${products.length} sample products created successfully!`,
      products,
      farmer: {
        id: farmer._id,
        name: farmer.name,
        email: farmer.email,
        farmName: farmer.farmName,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
