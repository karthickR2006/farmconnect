const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const { MongoMemoryServer } = require('mongodb-memory-server');

dotenv.config();

async function seedUsers() {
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

    // Clear existing users
    await User.deleteMany({});
    console.log('🗑️  Cleared existing users');

    // Create test users - Use create() instead of insertMany() to trigger password hashing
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
    console.log(`✅ Created ${createdUsers.length} test users with hashed passwords`);
    
    console.log('\n📝 Test Credentials:');
    console.log('1. Farmer - Email: farmer@test.com, Password: password123');
    console.log('2. Customer - Email: customer@test.com, Password: password123');
    console.log('3. Admin - Email: admin@test.com, Password: password123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding users:', error.message);
    process.exit(1);
  }
}

seedUsers();
