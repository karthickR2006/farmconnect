# 🔌 Complete API Reference

## Base URL
```
http://localhost:5000/api
```

---

## 🔐 Authentication Endpoints

### Register User
```
POST /auth/register
Content-Type: application/json

{
  "name": "John Farmer",
  "email": "john@example.com",
  "phone": "9876543210",
  "password": "SecurePass123",
  "role": "farmer" | "customer" | "admin"
}

Response: 
{
  "success": true,
  "token": "jwt_token_here",
  "user": { ... }
}
```

### Login User
```
POST /auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123"
}

Response:
{
  "success": true,
  "token": "jwt_token_here",
  "user": { ... }
}
```

### Get Current User
```
GET /auth/me
Authorization: Bearer {token}

Response:
{
  "success": true,
  "user": { ... }
}
```

---

## 📦 Product Endpoints

### Get All Products
```
GET /products?category=vegetables&search=tomato&page=1&limit=10

Response:
{
  "success": true,
  "products": [ { ... } ],
  "pagination": { ... }
}
```

### Get Product Details
```
GET /products/:productId

Response:
{
  "success": true,
  "product": { ... }
}
```

### Create Product (Farmer Only)
```
POST /products
Authorization: Bearer {farmer_token}
Content-Type: application/json

{
  "name": "Organic Tomatoes",
  "description": "Fresh, pesticide-free tomatoes",
  "category": "vegetables",
  "price": 60,
  "stock": 100,
  "unit": "kg",
  "image": "https://...",
  "certification": "organic"
}

Response:
{
  "success": true,
  "product": { ... }
}
```

### Update Product (Farmer Only)
```
PUT /products/:productId
Authorization: Bearer {farmer_token}
Content-Type: application/json

{
  "price": 65,
  "stock": 80
}

Response:
{
  "success": true,
  "product": { ... }
}
```

### Delete Product (Farmer Only)
```
DELETE /products/:productId
Authorization: Bearer {farmer_token}

Response:
{
  "success": true,
  "message": "Product deleted"
}
```

---

## 🛒 Order Endpoints

### Create Order (Customer Only)
```
POST /orders
Authorization: Bearer {customer_token}
Content-Type: application/json

{
  "items": [
    {
      "productId": "product_id",
      "quantity": 2,
      "price": 60
    }
  ],
  "deliveryAddress": {
    "street": "123 Main St",
    "city": "Delhi",
    "state": "Delhi",
    "zipCode": "110001",
    "country": "India"
  },
  "totalAmount": 120
}

Response:
{
  "success": true,
  "order": {
    "_id": "order_id",
    "orderNumber": "ORD#001234",
    "status": "pending",
    ...
  }
}
```

### Get My Orders (Customer) / Orders to Deliver (Farmer)
```
GET /orders
Authorization: Bearer {token}

Response:
{
  "success": true,
  "orders": [ { ... } ]
}
```

### Get Order Details
```
GET /orders/:orderId
Authorization: Bearer {token}

Response:
{
  "success": true,
  "order": { ... }
}
```

### Update Order Status (Farmer/Admin)
```
PUT /orders/:orderId/status
Authorization: Bearer {token}
Content-Type: application/json

{
  "status": "confirmed" | "processing" | "shipped" | "delivered" | "cancelled"
}

Response:
{
  "success": true,
  "order": { ... }
}
```

### Cancel Order (Customer)
```
POST /orders/:orderId/cancel
Authorization: Bearer {customer_token}

Response:
{
  "success": true,
  "message": "Order cancelled"
}
```

---

## 💳 Payment Endpoints

### Initiate Razorpay Payment (UPI/Card)
```
POST /payments/razorpay/initiate
Authorization: Bearer {token}
Content-Type: application/json

{
  "orderId": "order_id",
  "amount": 1250,
  "method": "upi" | "card"
}

Response:
{
  "success": true,
  "payment": { ... },
  "paymentId": "payment_id"
}
```

### Verify Razorpay Payment
```
POST /payments/razorpay/verify
Authorization: Bearer {token}
Content-Type: application/json

{
  "orderId": "order_id",
  "paymentId": "razorpay_payment_id",
  "signature": "razorpay_signature"
}

Response:
{
  "success": true,
  "message": "Payment verified successfully"
}
```

### Initiate Wallet Payment
```
POST /payments/wallet/pay
Authorization: Bearer {token}
Content-Type: application/json

{
  "orderId": "order_id",
  "amount": 1250,
  "walletProvider": "paytm" | "phonepe"
}

Response:
{
  "success": true,
  "paymentId": "payment_id",
  "redirectUrl": "https://wallet.example.com/pay?..."
}
```

### Verify Wallet Payment
```
POST /payments/wallet/verify
Authorization: Bearer {token}
Content-Type: application/json

{
  "paymentId": "payment_id",
  "transactionRef": "transaction_ref",
  "status": "success" | "failed"
}

Response:
{
  "success": true,
  "message": "Wallet payment completed successfully"
}
```

### Initiate Cash on Delivery
```
POST /payments/cod/initiate
Authorization: Bearer {token}
Content-Type: application/json

{
  "orderId": "order_id",
  "amount": 1250
}

Response:
{
  "success": true,
  "paymentId": "payment_id",
  "expectedDeliveryDate": "2024-01-20T00:00:00.000Z"
}
```

### Verify COD Payment (After Delivery)
```
POST /payments/cod/verify
Authorization: Bearer {token}
Content-Type: application/json

{
  "paymentId": "payment_id"
}

Response:
{
  "success": true,
  "message": "COD payment confirmed"
}
```

### Get Payment History
```
GET /payments/history
Authorization: Bearer {token}

Response:
{
  "success": true,
  "payments": [ { ... } ]
}
```

---

## 📍 Location Endpoints

### Find Nearby Farmers
```
GET /location/nearby-farmers?lat=28.6139&lng=77.2090&radius=10
Authorization: Bearer {token}

Query Parameters:
- lat: latitude (required)
- lng: longitude (required)
- radius: search radius in km (default: 10)

Response:
{
  "success": true,
  "message": "Found 5 farmers nearby",
  "farmers": [ { ... } ],
  "searchRadius": 10
}
```

### Update Location
```
POST /location/update-location
Authorization: Bearer {token}
Content-Type: application/json

{
  "latitude": 28.6139,
  "longitude": 77.2090
}

Response:
{
  "success": true,
  "message": "Location updated successfully",
  "location": { ... }
}
```

### Get Delivery Tracking
```
GET /location/delivery-tracking/:orderId
Authorization: Bearer {token}

Response:
{
  "success": true,
  "trackingNumber": "order_id",
  "orderStatus": "shipped",
  "paymentStatus": "completed",
  "customer": { ... },
  "farmers": [ { ... } ],
  "estimatedDelivery": "2024-01-18T00:00:00.000Z",
  "progressSteps": [
    { "step": "Order Placed", "completed": true },
    { "step": "Confirmed", "completed": true },
    { "step": "Processing", "completed": false },
    { "step": "Shipped", "completed": false },
    { "step": "Delivered", "completed": false }
  ]
}
```

### Get Directions
```
GET /location/directions?originLat=28.6139&originLng=77.2090&destLat=28.7041&destLng=77.1025

Query Parameters:
- originLat: origin latitude (required)
- originLng: origin longitude (required)
- destLat: destination latitude (required)
- destLng: destination longitude (required)

Response:
{
  "success": true,
  "distance": "12.5 km",
  "duration": "25 minutes",
  "routes": [
    {
      "instruction": "Turn right on Main Road",
      "distance": "2.3 km",
      "duration": "5 minutes"
    }
  ]
}
```

### Get Farmer Profile
```
GET /location/farmer/:farmerId

Response:
{
  "success": true,
  "farmer": {
    "_id": "farmer_id",
    "name": "Rajesh Kumar",
    "email": "rajesh@example.com",
    "phone": "9876543210",
    "address": { ... },
    "location": { ... },
    "products": 15,
    "productsDetails": [ { ... } ]
  }
}
```

---

## 👥 User Endpoints

### Get All Users (Admin Only)
```
GET /users?role=customer&page=1&limit=10
Authorization: Bearer {admin_token}

Query Parameters:
- role: filter by role (farmer/customer)
- page: pagination (default: 1)
- limit: items per page (default: 10)

Response:
{
  "success": true,
  "users": [ { ... } ],
  "pagination": { ... }
}
```

### Get User Profile
```
GET /users/profile
Authorization: Bearer {token}

Response:
{
  "success": true,
  "user": { ... }
}
```

### Update User Profile
```
PUT /users/profile
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "New Name",
  "phone": "9876543210",
  "address": { ... }
}

Response:
{
  "success": true,
  "user": { ... }
}
```

---

## 📊 Admin Endpoints

### Get Dashboard Statistics
```
GET /admin/stats
Authorization: Bearer {admin_token}

Response:
{
  "success": true,
  "stats": {
    "totalUsers": 42,
    "totalFarmers": 8,
    "totalCustomers": 34,
    "totalProducts": 245,
    "totalOrders": 156,
    "completedOrders": 98,
    "totalRevenue": 45230
  }
}
```

### Get All Users
```
GET /admin/users?role=customer&page=1&limit=10
Authorization: Bearer {admin_token}

Response:
{
  "success": true,
  "users": [ { ... } ],
  "pagination": { ... }
}
```

### Get All Orders
```
GET /admin/orders?status=pending&page=1&limit=10
Authorization: Bearer {admin_token}

Response:
{
  "success": true,
  "orders": [ { ... } ],
  "pagination": { ... }
}
```

### Update User Status
```
PUT /admin/users/:userId/status
Authorization: Bearer {admin_token}
Content-Type: application/json

{
  "isActive": true | false
}

Response:
{
  "success": true,
  "message": "User status updated",
  "user": { ... }
}
```

### Get Sales Report
```
GET /admin/reports/sales?startDate=2024-01-01&endDate=2024-01-31&period=month
Authorization: Bearer {admin_token}

Query Parameters:
- startDate: report start date
- endDate: report end date
- period: period type (day/week/month/year)

Response:
{
  "success": true,
  "report": {
    "totalSales": 45230,
    "totalOrders": 156,
    "averageOrderValue": 290,
    "paymentMethodBreakdown": {
      "upi": 20000,
      "card": 15000,
      "wallet": 5000,
      "cod": 5230
    },
    "salestrendByDate": {
      "2024-01-01": 1500,
      "2024-01-02": 2000,
      ...
    },
    "period": "month"
  }
}
```

### Get User Metrics
```
GET /admin/reports/users
Authorization: Bearer {admin_token}

Response:
{
  "success": true,
  "metrics": {
    "totalUsers": 42,
    "totalFarmers": 8,
    "totalCustomers": 34,
    "activeUsers30Days": 28,
    "usersByDate": [ { ... } ],
    "userDistribution": {
      "farmers": 8,
      "customers": 34
    }
  }
}
```

### Get Order Metrics
```
GET /admin/reports/orders
Authorization: Bearer {admin_token}

Response:
{
  "success": true,
  "metrics": {
    "totalOrders": 156,
    "pendingOrders": 12,
    "confirmedOrders": 24,
    "processingOrders": 18,
    "shippedOrders": 34,
    "deliveredOrders": 98,
    "cancelledOrders": 0,
    "averageDeliveryTime": "2.5"
  }
}
```

### Get Product Performance
```
GET /admin/reports/products
Authorization: Bearer {admin_token}

Response:
{
  "success": true,
  "metrics": {
    "topProducts": [
      {
        "product": { ... },
        "totalQuantity": 250,
        "totalRevenue": 15000
      }
    ],
    "productsByCategory": [
      {
        "_id": "vegetables",
        "count": 45,
        "avgPrice": 60
      }
    ]
  }
}
```

---

## ⚠️ Error Responses

All endpoints return error responses in this format:

```json
{
  "success": false,
  "message": "Error description"
}
```

### Common Status Codes
- `200` - Success
- `400` - Bad request
- `401` - Unauthorized
- `403` - Forbidden (wrong role)
- `404` - Not found
- `500` - Server error

---

## 🔑 Authentication

All protected endpoints require:
```
Authorization: Bearer {jwt_token}
```

Token obtained from login/register endpoints.

---

## 📝 Notes

- All timestamps are in ISO 8601 format
- Prices are in INR
- Pagination is 1-indexed
- Coordinates are in [longitude, latitude] format (GeoJSON)
- All endpoints validate input and return meaningful error messages

