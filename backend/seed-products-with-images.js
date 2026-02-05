const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Product = require('./models/Product');
const { MongoMemoryServer } = require('mongodb-memory-server');

dotenv.config();

async function seedProducts() {
  try {
    // Connect to MongoDB
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('✅ Connected to MongoDB');
    } catch (error) {
      console.log('⚠️ Using in-memory MongoDB for testing');
      const mongoServer = await MongoMemoryServer.create();
      await mongoose.connect(mongoServer.getUri());
    }

    // Get farmer users
    const farmers = await User.find({ role: 'farmer' });
    if (farmers.length === 0) {
      console.log('❌ No farmers found. Please seed users first by running: node quick-seed.js');
      process.exit(1);
    }

    console.log(`✅ Found ${farmers.length} farmer(s)`);
    const farmerId = farmers[0]._id;

    // Clear existing products
    await Product.deleteMany({});
    console.log('🗑️  Cleared existing products');

    // Product data with real Unsplash image URLs
    const productsData = [
      // VEGETABLES
      {
        name: 'Tomato',
        description: 'Fresh red tomatoes grown organically, perfect for salads and cooking',
        category: 'vegetables',
        price: 40,
        stock: 500,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1592841494763-7627c7d76e6d?w=400',
        certification: 'Organic',
        rating: 4.5,
        reviews: 120,
      },
      {
        name: 'Onion',
        description: 'Golden onions with excellent shelf life, ideal for daily use',
        category: 'vegetables',
        price: 30,
        stock: 800,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1506347701486-749a82e45aff?w=400',
        certification: 'Non-GMO',
        rating: 4.3,
        reviews: 95,
      },
      {
        name: 'Potato',
        description: 'Starchy potatoes perfect for cooking, frying, and boiling',
        category: 'vegetables',
        price: 25,
        stock: 1000,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400',
        rating: 4.4,
        reviews: 150,
      },
      {
        name: 'Carrot',
        description: 'Crunchy orange carrots rich in beta-carotene',
        category: 'vegetables',
        price: 35,
        stock: 600,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1566871109705-f5a20cabc0ad?w=400',
        certification: 'Organic',
        rating: 4.6,
        reviews: 85,
      },
      {
        name: 'Spinach',
        description: 'Fresh leafy spinach packed with nutrients and iron',
        category: 'vegetables',
        price: 50,
        stock: 300,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1616486763641-c9e96caacd8b?w=400',
        certification: 'Organic',
        rating: 4.7,
        reviews: 65,
      },
      {
        name: 'Broccoli',
        description: 'Fresh green broccoli florets, perfect for healthy meals',
        category: 'vegetables',
        price: 60,
        stock: 250,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=400',
        certification: 'Organic',
        rating: 4.5,
        reviews: 45,
      },

      // FRUITS
      {
        name: 'Mango',
        description: 'Sweet and juicy mangoes, the king of fruits',
        category: 'fruits',
        price: 80,
        stock: 400,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1553067443-c09e17dbbf6d?w=400',
        certification: 'Organic',
        rating: 4.8,
        reviews: 200,
      },
      {
        name: 'Apple',
        description: 'Crispy red apples rich in fiber and vitamin C',
        category: 'fruits',
        price: 100,
        stock: 350,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1560806887-1295db8ffc41?w=400',
        rating: 4.6,
        reviews: 130,
      },
      {
        name: 'Banana',
        description: 'Yellow bananas rich in potassium and energy',
        category: 'fruits',
        price: 40,
        stock: 600,
        unit: 'dozen',
        image: 'https://images.unsplash.com/photo-1599599810694-b5ac4dd93b55?w=400',
        rating: 4.4,
        reviews: 180,
      },
      {
        name: 'Grape',
        description: 'Sweet seedless grapes perfect for snacking',
        category: 'fruits',
        price: 120,
        stock: 200,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1537047902294-5cafff5cc63c?w=400',
        certification: 'Organic',
        rating: 4.7,
        reviews: 75,
      },
      {
        name: 'Watermelon',
        description: 'Refreshing watermelons perfect for summer',
        category: 'fruits',
        price: 25,
        stock: 150,
        unit: 'piece',
        image: 'https://images.unsplash.com/photo-1557189352-7c446e44d240?w=400',
        rating: 4.5,
        reviews: 60,
      },
      {
        name: 'Orange',
        description: 'Juicy oranges loaded with vitamin C',
        category: 'fruits',
        price: 70,
        stock: 450,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1570913149827-d2ac84ab3f9d?w=400',
        rating: 4.6,
        reviews: 110,
      },

      // GRAINS
      {
        name: 'Rice',
        description: 'High-quality Basmati rice with excellent aroma and taste',
        category: 'grains',
        price: 80,
        stock: 1000,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1586080872581-8c32be0d7ba5?w=400',
        certification: 'Non-GMO',
        rating: 4.7,
        reviews: 250,
      },
      {
        name: 'Wheat',
        description: 'Premium wheat flour for making bread and rotis',
        category: 'grains',
        price: 30,
        stock: 800,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1585701032775-c5c3f1b8e5f0?w=400',
        rating: 4.5,
        reviews: 140,
      },
      {
        name: 'Corn',
        description: 'Fresh corn kernels perfect for cooking and snacking',
        category: 'grains',
        price: 50,
        stock: 600,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1595214783372-6d852b71ad1c?w=400',
        certification: 'Organic',
        rating: 4.4,
        reviews: 85,
      },
      {
        name: 'Lentil',
        description: 'Red lentils rich in protein and fiber',
        category: 'grains',
        price: 120,
        stock: 500,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1605626060424-a68e46c11a3b?w=400',
        certification: 'Organic',
        rating: 4.6,
        reviews: 95,
      },
      {
        name: 'Chickpea',
        description: 'High-protein chickpeas for hummus and curries',
        category: 'grains',
        price: 100,
        stock: 400,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1585518419759-f5a0c9a4e4ff?w=400',
        rating: 4.5,
        reviews: 70,
      },

      // DAIRY
      {
        name: 'Milk',
        description: 'Fresh farm milk, pure and unadulterated',
        category: 'dairy',
        price: 50,
        stock: 200,
        unit: 'liter',
        image: 'https://images.unsplash.com/photo-1563636619-19f9e79e5437?w=400',
        certification: 'Non-GMO',
        rating: 4.8,
        reviews: 300,
      },
      {
        name: 'Ghee',
        description: 'Pure cultured ghee with rich aroma and flavor',
        category: 'dairy',
        price: 600,
        stock: 50,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1618164436241-4473940571db?w=400',
        certification: 'Organic',
        rating: 4.9,
        reviews: 180,
      },
      {
        name: 'Yogurt',
        description: 'Fresh homemade yogurt with live cultures',
        category: 'dairy',
        price: 80,
        stock: 100,
        unit: 'liter',
        image: 'https://images.unsplash.com/photo-1488477181946-6428a0291840?w=400',
        rating: 4.7,
        reviews: 120,
      },

      // ORGANIC
      {
        name: 'Honey',
        description: 'Pure raw honey from organic beehives',
        category: 'organic',
        price: 400,
        stock: 80,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1587049322053-efd48f42005e?w=400',
        certification: 'Organic',
        rating: 4.9,
        reviews: 200,
      },
      {
        name: 'Herbal Tea',
        description: 'Organic herbal tea blend with natural ingredients',
        category: 'organic',
        price: 150,
        stock: 120,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1597318133907-fe1ba79f4c59?w=400',
        certification: 'Organic',
        rating: 4.6,
        reviews: 85,
      },
      {
        name: 'Jaggery',
        description: 'Traditional jaggery made from sugarcane juice',
        category: 'organic',
        price: 80,
        stock: 200,
        unit: 'kg',
        image: 'https://images.unsplash.com/photo-1599599810694-5b5f4cf9f8ab?w=400',
        certification: 'Organic',
        rating: 4.5,
        reviews: 95,
      },
    ];

    // Add farmer ID to each product
    const productsWithFarmer = productsData.map(product => ({
      ...product,
      farmer: farmerId,
    }));

    // Create products
    const createdProducts = await Product.insertMany(productsWithFarmer);
    console.log(`\n✅ Created ${createdProducts.length} products with real images`);

    // Display summary by category
    const categories = {};
    createdProducts.forEach(product => {
      if (!categories[product.category]) {
        categories[product.category] = [];
      }
      categories[product.category].push(product.name);
    });

    console.log('\n📦 Products by Category:');
    Object.entries(categories).forEach(([category, products]) => {
      console.log(`\n  ${category.toUpperCase()}: ${products.length} products`);
      products.forEach(name => console.log(`    • ${name}`));
    });

    console.log('\n✅ All products with real Unsplash images seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding products:', error.message);
    process.exit(1);
  }
}

seedProducts();
