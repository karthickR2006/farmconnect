const axios = require('axios');

async function seedProducts() {
  try {
    const response = await axios.post('http://localhost:5000/api/products/seed/create-samples');
    const data = response.data;
    
    console.log('\n✅ Database Seeding Successful!\n');
    console.log(`📦 Message: ${data.message}`);
    console.log(`🌾 Farmer: ${data.farmer.name} (${data.farmer.farmName})`);
    console.log(`📊 Products Created: ${data.products.length}`);
    console.log(`\n📋 Sample Products:`);
    
    data.products.slice(0, 5).forEach((p, i) => {
      console.log(`  ${i+1}. ${p.name} - ₹${p.price}/${p.unit}`);
    });
    console.log(`  ... and ${data.products.length - 5} more products\n`);
  } catch (error) {
    console.error('❌ Error seeding products:', error.message);
  }
}

seedProducts();
