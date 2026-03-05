# API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

All protected endpoints require a JWT token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

---

## Endpoints

### 1. Authentication

#### Register User
```
POST /auth/register
Content-Type: application/json

{
  "name": "John Farmer",
  "email": "farmer@example.com",
  "phone": "+91 9999999999",
  "password": "SecurePassword123",
  "role": "farmer"  // or "customer"
}

Response:
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "...",
    "name": "John Farmer",
    "email": "farmer@example.com",
    "role": "farmer"
  }
}
```

#### Login
```
POST /auth/login
Content-Type: application/json

{
  "email": "farmer@example.com",
  "password": "SecurePassword123"
}

Response: Same as Register
```

---

### 2. Users

#### Get User Profile
```
GET /users/profile
Authorization: Bearer <token>

Response:
{
  "success": true,
  "user": {
    "_id": "...",
    "name": "John Farmer",
    "email": "farmer@example.com",
    "role": "farmer",
    "avatar": "...",
    "address": { ... },
    "farmName": "Green Valley Farm",
    "cropsGrown": ["tomato", "potato"]
  }
}
```

#### Update Profile
```
PUT /users/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "John Updated",
  "phone": "+91 9888888888",
  "address": {
    "street": "123 Farm Road",
    "city": "Delhi",
    "state": "Delhi",
    "zipCode": "110001"
  },
  "bankDetails": {
    "accountNumber": "1234567890",
    "ifsc": "SBIN0001234",
    "bankName": "State Bank",
    "holderName": "John Updated"
  }
}
```

#### Get All Farmers
```
GET /users/farmers

Response:
{
  "success": true,
  "farmers": [...]
}
```

---

### 3. Products

#### Get All Products
```
GET /products?category=vegetables&search=tomato&farmerId=<farmer_id>

Query Parameters:
- category: vegetables, fruits, grains, dairy, organic
- search: product name search term
- farmerId: filter by specific farmer

Response:
{
  "success": true,
  "products": [...]
}
```

#### Get Single Product
```
GET /products/<product_id>

Response:
{
  "success": true,
  "product": {
    "_id": "...",
    "name": "Organic Tomatoes",
    "description": "Fresh red tomatoes from our farm",
    "category": "vegetables",
    "price": 45,
    "stock": 100,
    "unit": "kg",
    "image": "url...",
    "farmer": { ... }
  }
}
```

#### Create Product (Farmer Only)
```
POST /products
Authorization: Bearer <farmer_token>
Content-Type: application/json

{
  "name": "Organic Tomatoes",
  "description": "Fresh red tomatoes",
  "category": "vegetables",
  "price": 45,
  "stock": 100,
  "unit": "kg",
  "image": "https://...",
  "certification": "organic"
}
```

#### Update Product (Farmer Only)
```
PUT /products/<product_id>
Authorization: Bearer <farmer_token>
Content-Type: application/json

{
  "price": 50,
  "stock": 80
}
```

#### Delete Product (Farmer Only)
```
DELETE /products/<product_id>
Authorization: Bearer <farmer_token>
```

---

### 4. Orders

#### Create Order (Customer Only)
```
POST /orders
Authorization: Bearer <customer_token>
Content-Type: application/json

{
  "items": [
    {
      "productId": "...",
      "quantity": 2
    }
  ],
  "deliveryAddress": {
    "street": "123 Main St",
    "city": "Delhi",
    "state": "Delhi",
    "zipCode": "110001",
    "country": "India"
  },
  "paymentMethod": "upi"
}

Response:
{
  "success": true,
  "order": {
    "_id": "...",
    "orderNumber": "ORD-1234567890-1",
    "totalAmount": 100,
    "status": "pending",
    "items": [...]
  }
}
```

#### Get My Orders (Customer)
```
GET /orders/customer/my-orders
Authorization: Bearer <customer_token>

Response:
{
  "success": true,
  "orders": [...]
}
```

#### Get My Orders (Farmer)
```
GET /orders/farmer/my-orders
Authorization: Bearer <farmer_token>

Response: Orders where farmer's products are included
```

#### Get Single Order
```
GET /orders/<order_id>
Authorization: Bearer <token>
```

#### Update Order Status (Farmer/Admin)
```
PUT /orders/<order_id>/status
Authorization: Bearer <farmer_token>
Content-Type: application/json

{
  "status": "processing"  // pending, confirmed, processing, shipped, delivered
}
```

#### Cancel Order
```
PUT /orders/<order_id>/cancel
Authorization: Bearer <token>
```

---

### 5. Payments

#### Initiate Razorpay Payment
```
POST /payments/razorpay/initiate
Authorization: Bearer <customer_token>
Content-Type: application/json

{
  "orderId": "...",
  "amount": 100,
  "method": "upi"
}

Response:
{
  "success": true,
  "payment": { ... },
  "paymentId": "..."
}
```

#### Verify Razorpay Payment
```
POST /payments/razorpay/verify
Authorization: Bearer <customer_token>
Content-Type: application/json

{
  "orderId": "...",
  "paymentId": "...",
  "signature": "..."
}
```

#### Get Payment History
```
GET /payments/history
Authorization: Bearer <customer_token>

Response:
{
  "success": true,
  "payments": [...]
}
```

---

### 6. Location

#### Get Nearby Farmers
```
GET /location/nearby-farmers?lat=28.6139&lng=77.2090&radius=10

Query Parameters:
- lat: latitude
- lng: longitude
- radius: search radius in km (default: 10)

Response:
{
  "success": true,
  "farmers": [...]
}
```

#### Get Delivery Tracking
```
GET /location/delivery-tracking/<tracking_number>

Response:
{
  "success": true,
  "trackingNumber": "...",
  "status": "in_transit",
  "location": {
    "lat": 28.6139,
    "lng": 77.2090
  },
  "estimatedDelivery": "2024-02-01"
}
```



---

### 7. Support

#### Submit Support Ticket
```
POST /support
Content-Type: application/json

{
  "name": "Your Name",
  "email": "you@example.com",
  "subject": "Brief subject",
  "message": "Detailed message about your issue"
}
```

Response:
```
{
  "success": true,
  "message": "Support ticket submitted successfully",
  "ticket": { ... }
}
```

This endpoint is public; authentication is not required. Tickets are saved in the database and can be reviewed by admins later.

---

### 7. Admin

#### Get Dashboard Stats
```
GET /admin/stats
Authorization: Bearer <admin_token>

Response:
{
  "success": true,
  "stats": {
    "totalUsers": 150,
    "totalFarmers": 45,
    "totalCustomers": 100,
    "totalProducts": 500,
    "totalOrders": 1000,
    "completedOrders": 950,
    "totalRevenue": 50000
  }
}
```

#### Get All Users
```
GET /admin/users?role=farmer&page=1&limit=10
Authorization: Bearer <admin_token>

Query Parameters:
- role: farmer, customer
- page: page number
- limit: items per page

Response:
{
  "success": true,
  "users": [...],
  "pagination": { ... }
}
```

#### Get All Orders
```
GET /admin/orders?status=pending&page=1&limit=10
Authorization: Bearer <admin_token>

Response: Paginated orders
```

#### Update User Status
```
PUT /admin/users/<user_id>/status
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "isActive": false
}
```

#### Get Sales Report
```
GET /admin/reports/sales?startDate=2024-01-01&endDate=2024-01-31
Authorization: Bearer <admin_token>

Response:
{
  "success": true,
  "report": {
    "totalSales": 50000,
    "totalOrders": 200,
    "averageOrderValue": 250
  }
}
```

---

## Error Responses

All errors follow this format:

```
{
  "success": false,
  "message": "Error description"
}
```

Common HTTP Status Codes:
- 200: Success
- 201: Created
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 500: Server Error

---

## Rate Limiting

Currently no rate limiting is implemented. Consider adding it for production.

## CORS

CORS is enabled for all origins. Update this in production.

---

**Last Updated:** January 2024
