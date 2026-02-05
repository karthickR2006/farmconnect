# FarmConnect - Agriculture E-Commerce Platform

A comprehensive web-based agriculture platform connecting farmers and customers directly for fresh produce delivery.

## Project Architecture

```
agriculture-platform/
├── backend/          # Node.js/Express API server
├── frontend/         # React web application
└── docs/            # Documentation
```

## Key Features

### 1. **Single Web Application**
- Browser-based platform (no app installation needed)
- Fully responsive design
- Works on desktop, tablet, and mobile devices

### 2. **Role-Based Access Control (RBAC)**
- **Farmers Dashboard**: List products, manage orders, view analytics
- **Customer Dashboard**: Browse products, place orders, track deliveries
- **Admin Panel**: Monitor platform, manage users, view reports

### 3. **Backend Server**
- Express.js REST API
- JWT authentication
- MongoDB database integration
- Payment gateway integration (Razorpay, Stripe)
- Google Maps API for location tracking

### 4. **Database** (MongoDB)
- User profiles
- Product catalog
- Orders and transactions
- Payment records
- Farmer locations

### 5. **Payment Gateway**
- UPI payments (Razorpay)
- Card payments (Stripe/Razorpay)
- Digital wallet
- Cash on Delivery (COD)

### 6. **Location & Maps**
- Farmer location discovery
- Delivery tracking
- Geospatial queries
- Route optimization

### 7. **Admin Panel**
- User management
- Order monitoring
- Sales reports
- Platform analytics

## Installation & Setup

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Configure environment variables:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/agriculture_platform
JWT_SECRET=your_secret_key
RAZORPAY_KEY_ID=your_razorpay_key
STRIPE_SECRET_KEY=your_stripe_key
GOOGLE_MAPS_API_KEY=your_maps_key
```

5. Start MongoDB locally or use MongoDB Atlas

6. Run the backend:
```bash
npm start
# or for development with auto-reload:
npm run dev
```

Backend will be available at: `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```bash
REACT_APP_API_URL=http://localhost:5000/api
```

4. Start the frontend:
```bash
npm start
```

Frontend will be available at: `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users/farmers` - List all farmers

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get single product
- `POST /api/products` - Create product (Farmer)
- `PUT /api/products/:id` - Update product (Farmer)
- `DELETE /api/products/:id` - Delete product (Farmer)

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders/customer/my-orders` - Get customer orders
- `GET /api/orders/farmer/my-orders` - Get farmer orders
- `PUT /api/orders/:id/status` - Update order status
- `PUT /api/orders/:id/cancel` - Cancel order

### Payments
- `POST /api/payments/razorpay/initiate` - Start Razorpay payment
- `POST /api/payments/razorpay/verify` - Verify payment
- `GET /api/payments/history` - Payment history

### Location
- `GET /api/location/nearby-farmers` - Find nearby farmers
- `GET /api/location/delivery-tracking/:id` - Track delivery

### Admin
- `GET /api/admin/stats` - Platform statistics
- `GET /api/admin/users` - List all users
- `GET /api/admin/orders` - List all orders
- `GET /api/admin/reports/sales` - Sales reports

## Technologies Used

### Frontend
- React 18.2
- React Router (Navigation)
- Zustand (State Management)
- Axios (HTTP Client)
- Tailwind CSS (Styling)
- React Icons (Icons)
- React Toastify (Notifications)
- Leaflet (Maps)

### Backend
- Node.js & Express.js
- MongoDB & Mongoose
- JWT (Authentication)
- Bcrypt (Password Hashing)
- Stripe (Payment Processing)
- Razorpay (Payment Processing)
- Nodemon (Development)

## User Flows

### Farmer Registration & Order Management
1. Register as Farmer
2. Create/Update Product Listings
3. Receive Orders from Customers
4. Update Order Status (processing, shipped, delivered)
5. View Analytics & Revenue

### Customer Shopping & Checkout
1. Register as Customer
2. Browse Products by Category
3. Search by Farmer Location
4. Add Products to Cart
5. Proceed to Checkout
6. Select Payment Method
7. Track Delivery in Real-time

### Admin Monitoring
1. Login as Admin
2. View Dashboard Statistics
3. Manage Users (Activate/Deactivate)
4. Monitor Orders
5. Generate Sales Reports
6. View Platform Analytics

## Project Structure

```
backend/
├── config/           # Database configuration
├── middleware/       # Auth middleware, validators
├── models/          # Mongoose schemas
├── routes/          # API routes
├── server.js        # Main server file
├── package.json
└── .env.example

frontend/
├── public/          # Static files
├── src/
│   ├── components/  # Reusable components
│   ├── pages/       # Page components
│   │   ├── customer/
│   │   ├── farmer/
│   │   └── admin/
│   ├── services/    # API calls
│   ├── store/       # Zustand store
│   ├── App.js       # Main app
│   └── index.css    # Global styles
└── package.json
```

## Security Features

- ✅ JWT-based authentication
- ✅ Password hashing with bcrypt
- ✅ Role-based access control
- ✅ Input validation
- ✅ CORS protection
- ✅ Environment variables for secrets

## Future Enhancements

- [ ] Real-time notifications (Socket.io)
- [ ] SMS/Email alerts
- [ ] Farmer reviews and ratings
- [ ] Advanced analytics dashboard
- [ ] Bulk ordering for restaurants
- [ ] Inventory forecasting
- [ ] IoT integration for farm data
- [ ] Mobile app (React Native)
- [ ] Multi-language support
- [ ] AI-based product recommendations

## Testing

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## Deployment

### Backend Deployment (Heroku/Railway)
```bash
cd backend
git push heroku main
```

### Frontend Deployment (Netlify/Vercel)
```bash
cd frontend
npm run build
# Deploy build folder
```

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running
- Check connection string in .env
- Verify credentials if using MongoDB Atlas

### Payment Gateway Errors
- Verify API keys in .env
- Check payment test mode settings
- Ensure sandbox/test keys are being used in development

### CORS Errors
- Update frontend API URL in .env
- Verify backend CORS configuration

## License

MIT License

## Support

For issues and questions, please create an issue in the repository.

---

**Happy Farming! 🌾**
