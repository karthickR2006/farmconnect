const http = require('http');
const https = require('https');

const testUsers = [
  {
    name: 'John Farmer',
    email: 'farmer@test.com',
    phone: '9876543210',
    password: 'password123',
    role: 'farmer',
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

function makeRequest(method, path, data) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', (err) => {
      console.error('Request error:', err.message);
      reject(err);
    });

    req.setTimeout(10000);
    const jsonData = JSON.stringify(data);
    req.write(jsonData);
    req.end();
  });
}

async function seedUsers() {
  try {
    console.log('🌱 Starting to seed test users...\n');

    for (const user of testUsers) {
      try {
        console.log(`Creating ${user.role}: ${user.email}...`);
        const response = await makeRequest('POST', '/api/auth/register', user);
        console.log(`Response status: ${response.status}`);
        if (response.status === 201) {
          console.log(`✅ Created ${user.role}: ${user.email}`);
          if (response.data.token) {
            console.log(`   Token: ${response.data.token.substring(0, 20)}...`);
          }
          console.log(`   Password: ${user.password}\n`);
        } else if (response.status === 400) {
          console.log(`⚠️  ${user.email} already exists\n`);
        } else {
          console.log(`❌ Error creating ${user.email}`);
          console.log(`   Status: ${response.status}`);
          console.log(`   Message: ${response.data.message || JSON.stringify(response.data)}\n`);
        }
      } catch (error) {
        console.log(`❌ Error creating ${user.email}`);
        console.log(`   Message: ${error.message}\n`);
      }
    }

    console.log('\n✅ Seeding complete!\n');
    console.log('📋 Test User Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    testUsers.forEach((user) => {
      console.log(`\n${user.role.toUpperCase()}:`);
      console.log(`  Email: ${user.email}`);
      console.log(`  Password: ${user.password}`);
    });
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
  }
}

seedUsers();
