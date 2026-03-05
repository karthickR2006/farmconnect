const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Product = require('./models/Product');
const { MongoMemoryServer } = require('mongodb-memory-server');

dotenv.config();

async function completeSeed() {
  let mongoServer = null;
  
  try {
    // Connect to MongoDB
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('✅ Connected to MongoDB');
    } catch (error) {
      console.log('⚠️ Using in-memory MongoDB for testing');
      mongoServer = await MongoMemoryServer.create();
      await mongoose.connect(mongoServer.getUri());
    }

    // Clear existing data
    await User.deleteMany({});
    await Product.deleteMany({});
    console.log('🗑️  Cleared existing users and products');

    // Create test users
    const users = [
      {
        name: 'John Farmer',
        email: 'farmer@test.com',
        phone: '9876543210',
        password: 'password123',
        role: 'farmer',
        farmName: 'Green Valley Farm',
        farmSize: '50 acres',
        cropsGrown: ['Rice', 'Wheat', 'Corn'],
      },
      {
        name: 'Alice Customer',
        email: 'customer@test.com',
        phone: '9876543211',
        password: 'password123',
        role: 'customer',
      },
      {
        name: 'Admin User',
        email: 'admin@test.com',
        phone: '9876543212',
        password: 'password123',
        role: 'admin',
      },
    ];

    // Create users one by one to ensure password hashing
    const createdUsers = [];
    for (const userData of users) {
      const user = await User.create(userData);
      createdUsers.push(user);
    }
    console.log(`✅ Created ${createdUsers.length} test users`);

    // Get the farmer user ID
    const farmerId = createdUsers[0]._id;

    // Product data organized by category
    const productsData = [
      // VEGETABLES
      {
        name: 'Tomato',
        description: 'Fresh red tomatoes grown organically, perfect for salads and cooking',
        category: 'vegetables',
        price: 40,
        stock: 500,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Tomato',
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
        image: 'https://via.placeholder.com/300?text=Onion',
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
        image: 'https://via.placeholder.com/300?text=Potato',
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
        image: 'https://via.placeholder.com/300?text=Carrot',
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
        image: 'https://via.placeholder.com/300?text=Spinach',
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
        image: 'https://via.placeholder.com/300?text=Broccoli',
        certification: 'Organic',
        rating: 4.6,
        reviews: 70,
      },
      {
        name: 'Capsicum',
        description: 'Colorful bell peppers sweet and crunchy',
        category: 'vegetables',
        price: 45,
        stock: 400,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Capsicum',
        rating: 4.5,
        reviews: 55,
      },
      {
        name: 'Cucumber',
        description: 'Crisp and refreshing cucumbers perfect for salads',
        category: 'vegetables',
        price: 35,
        stock: 350,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Cucumber',
        rating: 4.4,
        reviews: 60,
      },

      // FRUITS
      {
        name: 'Mango',
        description: 'Sweet and juicy mangoes from the orchards',
        category: 'fruits',
        price: 80,
        stock: 300,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Mango',
        certification: 'Organic',
        rating: 4.8,
        reviews: 200,
      },
      {
        name: 'Apple',
        description: 'Crisp and sweet apples perfect for health',
        category: 'fruits',
        price: 100,
        stock: 250,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Apple',
        rating: 4.6,
        reviews: 110,
      },
      {
        name: 'Orange',
        description: 'Juicy citrus oranges rich in vitamin C',
        category: 'fruits',
        price: 50,
        stock: 400,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Orange',
        rating: 4.5,
        reviews: 90,
      },
      {
        name: 'Banana',
        description: 'Fresh yellow bananas packed with potassium',
        category: 'fruits',
        price: 25,
        stock: 600,
        unit: 'dozen',
        image: 'https://via.placeholder.com/300?text=Banana',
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
        image: 'https://via.placeholder.com/300?text=Grape',
        certification: 'Organic',
        rating: 4.7,
        reviews: 75,
      },
      {
        name: 'Watermelon',
        description: 'Refreshing watermelons perfect for summer',
        category: 'fruits',
        price: 60,
        stock: 150,
        unit: 'piece',
        image: 'https://via.placeholder.com/300?text=Watermelon',
        rating: 4.5,
        reviews: 130,
      },

      // GRAINS
      {
        name: 'Rice',
        description: 'Premium basmati rice for everyday cooking',
        category: 'grains',
        price: 80,
        stock: 1000,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Rice',
        certification: 'Organic',
        rating: 4.7,
        reviews: 220,
      },
      {
        name: 'Wheat',
        description: 'Whole wheat grains for flour and bread making',
        category: 'grains',
        price: 40,
        stock: 800,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Wheat',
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
        image: 'https://via.placeholder.com/300?text=Corn',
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
        image: 'https://via.placeholder.com/300?text=Lentil',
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
        image: 'https://via.placeholder.com/300?text=Chickpea',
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
        image: 'https://via.placeholder.com/300?text=Milk',
        certification: 'Non-GMO',
        rating: 4.8,
        reviews: 160,
      },
      {
        name: 'Paneer',
        description: 'Fresh cottage cheese made from pure milk',
        category: 'dairy',
        price: 250,
        stock: 100,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Paneer',
        certification: 'Organic',
        rating: 4.7,
        reviews: 105,
      },
      {
        name: 'Butter',
        description: 'Pure butter made from fresh cream',
        category: 'dairy',
        price: 350,
        stock: 80,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Butter',
        certification: 'Organic',
        rating: 4.8,
        reviews: 90,
      },
      {
        name: 'Ghee',
        description: 'Premium clarified butter for cooking',
        category: 'dairy',
        price: 400,
        stock: 60,
        unit: 'liter',
        image: 'https://via.placeholder.com/300?text=Ghee',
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
        image: 'https://via.placeholder.com/300?text=Yogurt',
        rating: 4.7,
        reviews: 120,
      },

      // ORGANIC
      {
        name: 'Honey',
        description: 'Pure raw honey from organic beehives',
        category: 'organic',
        price: 300,
        stock: 100,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Honey',
        certification: 'Organic',
        rating: 4.9,
        reviews: 175,
      },
      {
        name: 'Almonds',
        description: 'Premium almonds rich in nutrients',
        category: 'organic',
        price: 500,
        stock: 150,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Almonds',
        certification: 'Organic',
        rating: 4.8,
        reviews: 125,
      },
      {
        name: 'Jaggery',
        description: 'Traditional jaggery made from sugarcane juice',
        category: 'organic',
        price: 80,
        stock: 200,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Jaggery',
        certification: 'Organic',
        rating: 4.5,
        reviews: 95,
      },

      // FARMER RELATED PRODUCTS & TOOLS
      {
        name: 'Organic Fertilizer',
        description: 'High-quality compost and organic fertilizer for sustainable farming',
        category: 'other',
        price: 250,
        stock: 150,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Organic+Fertilizer',
        certification: 'Organic',
        rating: 4.6,
        reviews: 45,
      },
      {
        name: 'Agricultural Seeds - Tomato',
        description: 'High-yield hybrid tomato seeds for commercial farming',
        category: 'other',
        price: 150,
        stock: 200,
        unit: 'piece',
        image: 'https://via.placeholder.com/300?text=Tomato+Seeds',
        rating: 4.5,
        reviews: 38,
      },
      {
        name: 'Agricultural Seeds - Wheat',
        description: 'Premium quality wheat seeds for maximum yield',
        category: 'other',
        price: 180,
        stock: 180,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Wheat+Seeds',
        rating: 4.4,
        reviews: 32,
      },
      {
        name: 'Pest Control Solution',
        description: 'Natural pest control spray for organic farming without chemicals',
        category: 'other',
        price: 320,
        stock: 100,
        unit: 'liter',
        image: 'https://via.placeholder.com/300?text=Pest+Control',
        certification: 'Organic',
        rating: 4.7,
        reviews: 52,
      },
      {
        name: 'Farm Equipment - Hoe',
        description: 'Durable steel hoe for land preparation and weeding',
        category: 'other',
        price: 450,
        stock: 75,
        unit: 'piece',
        image: 'https://via.placeholder.com/300?text=Farm+Hoe',
        rating: 4.3,
        reviews: 28,
      },
      {
        name: 'Farm Equipment - Spade',
        description: 'Heavy-duty spade for digging and soil cultivation',
        category: 'other',
        price: 380,
        stock: 85,
        unit: 'piece',
        image: 'https://via.placeholder.com/300?text=Farm+Spade',
        rating: 4.4,
        reviews: 35,
      },
      {
        name: 'Drip Irrigation Kit',
        description: 'Complete drip irrigation system for efficient water management',
        category: 'other',
        price: 1500,
        stock: 40,
        unit: 'piece',
        image: 'https://via.placeholder.com/300?text=Irrigation+Kit',
        rating: 4.8,
        reviews: 68,
      },
      {
        name: 'Soil Testing Kit',
        description: 'Professional soil testing kit to check pH and nutrient levels',
        category: 'other',
        price: 600,
        stock: 50,
        unit: 'piece',
        image: 'https://via.placeholder.com/300?text=Soil+Test+Kit',
        rating: 4.6,
        reviews: 42,
      },
      {
        name: 'Bio Fertilizer',
        description: 'Microbial bio-fertilizer for improved soil health and crop yield',
        category: 'other',
        price: 200,
        stock: 120,
        unit: 'kg',
        image: 'https://via.placeholder.com/300?text=Bio+Fertilizer',
        certification: 'Organic',
        rating: 4.7,
        reviews: 55,
      },
      {
        name: 'Farm Gloves - Cotton',
        description: 'Comfortable cotton work gloves for farm operations',
        category: 'other',
        price: 120,
        stock: 200,
        unit: 'piece',
        image: 'https://via.placeholder.com/300?text=Farm+Gloves',
        rating: 4.2,
        reviews: 30,
      },
    ];

    // Add farmer ID and isActive flag to each product
    const productsWithFarmer = productsData.map(product => ({
      ...product,
      farmer: farmerId,
      isActive: true,
    }));

    // Create products
    const createdProducts = await Product.insertMany(productsWithFarmer);
    console.log(`\n✅ Created ${createdProducts.length} products`);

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

    console.log('\n✅ Complete seed finished successfully!');
    console.log('\n📝 Test Credentials:');
    console.log('1. Farmer - Email: farmer@test.com, Password: password123');
    console.log('2. Customer - Email: customer@test.com, Password: password123');
    console.log('3. Admin - Email: admin@test.com, Password: password123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error during seeding:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

completeSeed();
