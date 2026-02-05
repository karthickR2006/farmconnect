# Configuration & Setup Examples

## Environment Setup

### MongoDB Setup

#### Option 1: Local Installation (Windows)

1. Download MongoDB Community Server from [mongodb.com](https://mongodb.com)
2. Run installer
3. MongoDB service runs automatically
4. Connection string: `mongodb://localhost:27017/agriculture_platform`

#### Option 2: MongoDB Atlas (Cloud)

1. Create account at [mongodb.com/cloud/atlas](https://mongodb.com/cloud/atlas)
2. Create cluster
3. Get connection string:
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/agriculture_platform?retryWrites=true&w=majority
   ```
4. Add to `.env`

#### Option 3: Docker

```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

---

## Payment Gateway Setup

### Razorpay Integration

1. Create account at [razorpay.com](https://razorpay.com)
2. Go to Dashboard → Settings → API Keys
3. Copy **Key ID** and **Key Secret**
4. Add to `.env`:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxx
   RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxx
   ```

### Stripe Integration

1. Create account at [stripe.com](https://stripe.com)
2. Go to Developers → API Keys
3. Copy **Secret Key**
4. Add to `.env`:
   ```
   STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxxxxxxxx
   ```

---

## Google Maps API

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create new project
3. Enable APIs:
   - Maps JavaScript API
   - Places API
   - Directions API
4. Create API Key
5. Add to `.env`:
   ```
   GOOGLE_MAPS_API_KEY=AIzaxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

---

## JWT Secret Generation

Generate a secure JWT secret:

```bash
# Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Using OpenSSL
openssl rand -hex 32
```

Add to `.env`:
```
JWT_SECRET=your_generated_hex_string
```

---

## Running Backend Only

If you want just the backend:

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your keys
npm start
```

API available at: `http://localhost:5000/api`

Test with Postman or cURL:

```bash
curl http://localhost:5000/api/health
```

Expected response:
```json
{"status":"Backend server running successfully"}
```

---

## Running Frontend Only

If you want just the frontend:

```bash
cd frontend
npm install
npm start
```

Make sure backend API URL is correct in `.env`:
```
REACT_APP_API_URL=http://your-backend-url/api
```

---

## Database Initialization

### Create Indexes

Connect to MongoDB and run:

```javascript
// In MongoDB shell or MongoDB Compass

// Users indexes
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ role: 1 });
db.users.createIndex({ location: "2dsphere" });

// Products indexes
db.products.createIndex({ farmer: 1 });
db.products.createIndex({ category: 1 });

// Orders indexes
db.orders.createIndex({ customer: 1 });
db.orders.createIndex({ "items.farmer": 1 });
db.orders.createIndex({ status: 1 });

// Payments indexes
db.payments.createIndex({ order: 1 });
db.payments.createIndex({ customer: 1 });
db.payments.createIndex({ status: 1 });
```

### Sample Test Data

```javascript
// Create test farmer
db.users.insertOne({
  name: "Raj Kumar Farmer",
  email: "farmer@test.com",
  phone: "+91 9999999999",
  password: "$2a$10$...", // hashed password
  role: "farmer",
  farmName: "Green Valley Farm",
  cropsGrown: ["tomato", "potato"],
  isActive: true,
  createdAt: new Date()
});

// Create test customer
db.users.insertOne({
  name: "Priya Customer",
  email: "customer@test.com",
  phone: "+91 8888888888",
  password: "$2a$10$...", // hashed password
  role: "customer",
  isActive: true,
  createdAt: new Date()
});
```

---

## Deployment Configuration

### Backend Deployment (Heroku)

1. Create `Procfile`:
```
web: npm start
```

2. Deploy:
```bash
git push heroku main
```

3. Set environment variables:
```bash
heroku config:set MONGODB_URI=your_mongodb_url
heroku config:set JWT_SECRET=your_secret
heroku config:set RAZORPAY_KEY_ID=your_key
heroku config:set RAZORPAY_KEY_SECRET=your_secret
```

### Frontend Deployment (Netlify)

1. Build:
```bash
npm run build
```

2. Deploy build folder to Netlify
3. Set environment variables in Netlify dashboard

---

## Testing API Endpoints

### Using Postman

#### Create Environment Variables
```
base_url: http://localhost:5000/api
token: (paste jwt token here)
```

#### Test Registration
```
POST {{base_url}}/auth/register
Body (raw JSON):
{
  "name": "Test Farmer",
  "email": "farmer@test.com",
  "phone": "+91 9999999999",
  "password": "Test@123",
  "role": "farmer"
}
```

#### Test Login
```
POST {{base_url}}/auth/login
Body (raw JSON):
{
  "email": "farmer@test.com",
  "password": "Test@123"
}
```

Save token from response to `{{token}}`

#### Test Protected Route
```
GET {{base_url}}/users/profile
Headers:
Authorization: Bearer {{token}}
```

---

## Performance Optimization

### Frontend
- Use React.lazy() for code splitting
- Implement pagination
- Cache API responses
- Optimize images

### Backend
- Use database indexes
- Implement caching (Redis)
- Use pagination in list endpoints
- Optimize queries

### Database
- Create appropriate indexes
- Use compound indexes for common queries
- Archive old data
- Regular backups

---

## Monitoring & Logging

### Backend Logging

Add Winston logger:

```bash
npm install winston
```

Configure in server.js:

```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

logger.info('Server started');
```

### Frontend Error Tracking

Use Sentry:

```bash
npm install @sentry/react
```

---

## CI/CD Pipeline

### GitHub Actions Workflow

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '14'
      - run: cd backend && npm install && npm test
      - run: git push heroku main

  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: cd frontend && npm install && npm run build
      - uses: netlify/actions/cli@master
        with:
          args: deploy --prod
```

---

## Security Checklist

- [ ] Change JWT_SECRET in production
- [ ] Use HTTPS in production
- [ ] Enable CORS for specific domains only
- [ ] Validate all inputs
- [ ] Use environment variables for secrets
- [ ] Enable MongoDB authentication
- [ ] Setup rate limiting
- [ ] Regular security updates
- [ ] Database backups
- [ ] Encrypt sensitive data

---

## Scaling Considerations

### Horizontal Scaling
- Use load balancer (Nginx, HAProxy)
- Run multiple backend instances
- Use cloud CDN for static files

### Vertical Scaling
- Increase server resources
- Optimize database queries
- Implement caching layers

### Database Scaling
- MongoDB sharding
- Read replicas
- Archive old data

---

## Backup & Recovery

### Daily Backup

```bash
# MongoDB local backup
mongodump --db agriculture_platform --out ./backups/$(date +%Y%m%d_%H%M%S)

# MongoDB Atlas automated backups (handled by platform)

# Database restore
mongorestore --db agriculture_platform ./backups/backup_path
```

### Automated Backups

Use AWS S3, Google Cloud Storage, or MongoDB Atlas automated backups

---

## Support Contact

For issues:
1. Check [QUICK_START.md](./docs/QUICK_START.md)
2. Review [API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md)
3. Check logs for errors
4. Debug using browser DevTools (F12)

---

**Created:** January 28, 2026
**Last Updated:** January 28, 2026
