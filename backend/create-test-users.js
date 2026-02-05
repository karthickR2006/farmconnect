const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const testUsers = [
  {
    name: 'John Farmer',
    email: 'farmer@test.com',
    phone: '9876543210',
    password: 'password123',
    role: 'farmer',
    farmName: 'Green Fields',
    farmSize: '50',
    cropsGrown: ['wheat', 'rice'],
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

async function seedUsers() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/agriculture-platform');
    console.log('📦 Connected to MongoDB');

    // Clear existing users
    await User.deleteMany({});
    console.log('🗑️  Cleared existing users');

    // Create new users
    const createdUsers = await User.create(testUsers);
    console.log(`✅ Created ${createdUsers.length} test users`);

    console.log('\n📋 Test User Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    createdUsers.forEach(user => {
      console.log(`\n${user.role.toUpperCase()}:`);
      console.log(`  Email: ${user.email}`);
      console.log(`  Password: password123`);
    });
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    await mongoose.connection.close();
    console.log('\n✅ Database seeding complete!');
  } catch (error) {
    console.error('❌ Error seeding users:', error.message);
    process.exit(1);
  }
}

seedUsers();
