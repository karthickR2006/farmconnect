# Database Schema Documentation

## MongoDB Collections

### 1. Users Collection

```javascript
{
  _id: ObjectId,
  name: String,           // User's full name
  email: String,          // Unique email (indexed)
  phone: String,          // Phone number
  password: String,       // Hashed password
  role: String,           // 'farmer', 'customer', 'admin'
  avatar: String,         // Profile picture URL
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  location: {             // Geospatial data (indexed)
    type: String,         // 'Point'
    coordinates: [Number] // [longitude, latitude]
  },
  // Farmer specific
  farmName: String,
  farmSize: String,       // in acres
  cropsGrown: [String],
  // Customer specific
  preferredLanguage: String,
  
  isVerified: Boolean,    // Email verification status
  isActive: Boolean,      // Account status
  createdAt: Date,
  updatedAt: Date
}
```

### 2. Products Collection

```javascript
{
  _id: ObjectId,
  name: String,           // Product name
  description: String,
  category: String,       // vegetables, fruits, grains, dairy, organic
  price: Number,          // Price per unit
  currency: String,       // 'INR'
  stock: Number,          // Available quantity
  unit: String,           // 'kg', 'liter', 'piece', 'dozen'
  farmer: ObjectId,       // Reference to User (farmer)
  image: String,          // Product image URL
  certification: String,  // 'organic', 'pesticide-free', etc.
  
  rating: Number,         // 0-5
  reviews: Number,        // Review count
  
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 3. Orders Collection

```javascript
{
  _id: ObjectId,
  orderNumber: String,    // Unique order ID
  customer: ObjectId,     // Reference to Customer User
  items: [
    {
      product: ObjectId,
      farmer: ObjectId,
      quantity: Number,
      price: Number,      // Price at time of order
      subtotal: Number    // quantity * price
    }
  ],
  deliveryAddress: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  totalAmount: Number,
  currency: String,       // 'INR'
  status: String,         // pending, confirmed, processing, shipped, delivered, cancelled
  paymentStatus: String,  // pending, completed, failed, refunded
  paymentMethod: String,  // upi, card, wallet, cod
  payment: ObjectId,      // Reference to Payment
  notes: String,
  trackingNumber: String,
  estimatedDelivery: Date,
  
  createdAt: Date,
  updatedAt: Date
}
```

### 4. Payments Collection

```javascript
{
  _id: ObjectId,
  order: ObjectId,        // Reference to Order
  customer: ObjectId,     // Reference to Customer User
  amount: Number,
  currency: String,       // 'INR'
  method: String,         // upi, card, wallet, cod
  status: String,         // initiated, processing, completed, failed, refunded
  
  transactionId: String,  // Internal transaction ID
  razorpayPaymentId: String,
  stripePaymentId: String,
  
  upiDetails: {
    upiId: String
  },
  cardDetails: {
    last4: String,        // Last 4 digits
    brand: String         // Visa, MasterCard, etc.
  },
  
  failureReason: String,
  refundAmount: Number,
  refundDate: Date,
  
  metadata: Mixed,        // Additional data
  
  createdAt: Date,
  updatedAt: Date
}
```

## Indexes

For optimal performance, create these indexes:

```javascript
// Users
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ role: 1 });
db.users.createIndex({ location: "2dsphere" });

// Products
db.products.createIndex({ farmer: 1 });
db.products.createIndex({ category: 1 });
db.products.createIndex({ name: "text", description: "text" });

// Orders
db.orders.createIndex({ customer: 1 });
db.orders.createIndex({ "items.farmer": 1 });
db.orders.createIndex({ status: 1 });
db.orders.createIndex({ createdAt: -1 });

// Payments
db.payments.createIndex({ order: 1 });
db.payments.createIndex({ customer: 1 });
db.payments.createIndex({ status: 1 });
```

## Relationships

```
User (Farmer) 
  ├── 1 → Many Products
  ├── 1 → Many Orders (through products)
  └── Geolocation data

User (Customer)
  ├── 1 → Many Orders
  └── 1 → Many Payments

Product
  ├── Many → 1 Farmer
  └── 0 → Many Order Items

Order
  ├── 1 → 1 Customer
  ├── 1 → Many Order Items
  ├── 0 → 1 Payment
  └── Many → Many Farmers (through items)

Payment
  ├── 1 → 1 Order
  └── 1 → 1 Customer
```

## Data Integrity Constraints

1. **Referential Integrity**: Use MongoDB transactions for operations involving multiple collections
2. **Cascade Delete**: When a user is deleted, their products and orders should be handled appropriately
3. **Stock Management**: Update product stock atomically during order creation
4. **Payment Verification**: Verify payment before updating order status

## Backup Strategy

```bash
# Backup
mongodump --db agriculture_platform --out ./backup

# Restore
mongorestore --db agriculture_platform ./backup/agriculture_platform
```

## Query Examples

```javascript
// Find all products by farmer
db.products.find({ farmer: ObjectId("...") })

// Find orders by status
db.orders.find({ status: "delivered" })

// Find nearby farmers
db.users.find({
  location: {
    $near: {
      $geometry: {
        type: "Point",
        coordinates: [77.2090, 28.6139]
      },
      $maxDistance: 10000  // 10km
    }
  }
})

// Get farmer's total revenue
db.payments.aggregate([
  { $match: { "order.items.farmer": ObjectId("...") } },
  { $group: { _id: null, totalRevenue: { $sum: "$amount" } } }
])
```

---

**Last Updated:** January 2024
