# FarmConnect Architecture

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          USER BROWSERS                                  │
│                    (Desktop / Tablet / Mobile)                          │
└────────────────┬──────────────────────────┬─────────────────────────────┘
                 │                          │
                 │ HTTP/HTTPS              │ HTTP/HTTPS
                 ▼                          ▼
         ┌──────────────────┐      ┌──────────────────┐
         │  REACT FRONTEND  │      │  REACT FRONTEND  │
         │   :3000          │      │   :3000          │
         ├──────────────────┤      ├──────────────────┤
         │ • Home Page      │      │ • Authentication │
         │ • Marketplace    │      │ • Dashboards     │
         │ • Orders         │      │ • Shopping Cart  │
         │ • User Profile   │      │ • Admin Panel    │
         └────────┬─────────┘      └────────┬─────────┘
                  │                         │
                  │      API Calls         │
                  │      (Axios)           │
                  └──────────┬──────────────┘
                             │
                    ┌────────▼────────┐
                    │  NGINX/REVERSE  │
                    │   PROXY         │
                    └────────┬────────┘
                             │
                ┌────────────▼────────────┐
                │  EXPRESS.JS BACKEND    │
                │       :5000            │
                ├────────────────────────┤
                │ Routes:                │
                │  • /api/auth           │
                │  • /api/users          │
                │  • /api/products       │
                │  • /api/orders         │
                │  • /api/payments       │
                │  • /api/location       │
                │  • /api/admin          │
                │                        │
                │ Middleware:            │
                │  • JWT Auth            │
                │  • CORS                │
                │  • Validation          │
                └────────┬───────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
        ▼                ▼                ▼
    ┌────────┐   ┌───────────┐   ┌────────────────┐
    │ MONGODB│   │ PAYMENT   │   │ EXTERNAL APIs  │
    │        │   │ GATEWAY   │   ├────────────────┤
    │┌──────┐│   ├───────────┤   │ • Razorpay     │
    ││Users ││   │ Razorpay  │   │ • Stripe       │
    │├──────┤│   │ Stripe    │   │ • Google Maps  │
    ││Orders││   │ Wallet    │   │ • Cloudinary   │
    │├──────┤│   │           │   └────────────────┘
    ││Prod..││   │ UPI       │
    │├──────┤│   │ Card      │
    ││Pays..││   │ COD       │
    │└──────┘│   └───────────┘
    │        │
    │Cloud  │
    │Hosted │
    └────────┘
```

---

## Data Flow Architecture

```
┌──────────────┐
│  Customer    │
│  (Browser)   │
└──────┬───────┘
       │
       │ 1. Browse Products
       │ GET /api/products
       ▼
┌──────────────────────────┐
│  FRONTEND (React)        │
│  ✓ Search Products       │
│  ✓ Filter by Category    │
│  ✓ View Farmer Details   │
└──────┬───────────────────┘
       │
       │ 2. Add to Cart
       │ (Local State)
       ▼
┌──────────────────────────┐
│  Shopping Cart           │
│  (Zustand Store)         │
└──────┬───────────────────┘
       │
       │ 3. Checkout
       │ POST /api/orders
       ▼
┌──────────────────────────┐
│  BACKEND (Express)       │
│  ✓ Validate Items        │
│  ✓ Check Stock           │
│  ✓ Create Order          │
│  ✓ Calculate Total       │
└──────┬───────────────────┘
       │
       │ 4. Database Write
       │ Save Order
       ▼
┌──────────────────────────┐
│  MongoDB                 │
│  Orders Collection       │
│  (Order Created)         │
└──────┬───────────────────┘
       │
       │ 5. Process Payment
       │ POST /api/payments/razorpay/initiate
       ▼
┌──────────────────────────┐
│  PAYMENT GATEWAY         │
│  (Razorpay / Stripe)     │
│  ✓ Create Payment Intent │
└──────┬───────────────────┘
       │
       │ 6. Customer Pays
       │ (Mobile/Card)
       ▼
┌──────────────────────────┐
│  PAYMENT PROVIDER        │
│  (UPI / Card Network)    │
└──────┬───────────────────┘
       │
       │ 7. Payment Response
       │ (Success/Failure)
       ▼
┌──────────────────────────┐
│  VERIFY PAYMENT          │
│  POST /api/payments/razorpay/verify
└──────┬───────────────────┘
       │
       │ 8. Update Order
       │ Status = Confirmed
       ▼
┌──────────────────────────┐
│  NOTIFICATION            │
│  ✓ Order Confirmation    │
│  ✓ Payment Success       │
└──────┬───────────────────┘
       │
       │ 9. Farmer Notification
       │ New Order Received
       ▼
┌──────────────────────────┐
│  FARMER DASHBOARD        │
│  ✓ View New Orders       │
│  ✓ Update Status         │
│  ✓ Arrange Delivery      │
└──────────────────────────┘
```

---

## User Role Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                       SINGLE WEBSITE                            │
│                   (agriculture-platform)                        │
└─────────────────────────────────────────────────────────────────┘
         │                  │                      │
         │                  │                      │
         ▼                  ▼                      ▼
    ┌────────────┐  ┌────────────┐        ┌────────────┐
    │  FARMER    │  │  CUSTOMER  │        │   ADMIN    │
    │ Dashboard  │  │ Dashboard  │        │  Panel     │
    └────────────┘  └────────────┘        └────────────┘
         │                  │                      │
    ┌────────────┐      ┌────────────┐      ┌────────────┐
    │ Products   │      │ Marketplace│      │ Analytics  │
    │ • Add      │      │ • Search   │      │ • Stats    │
    │ • Edit     │      │ • Filter   │      │ • Reports  │
    │ • Delete   │      │ • Order    │      │ • Users    │
    │            │      │            │      │            │
    │ Orders     │      │ Orders     │      │ Orders     │
    │ • View     │      │ • Track    │      │ • Monitor  │
    │ • Update   │      │ • History  │      │ • Manage   │
    │ • Manage   │      │            │      │            │
    │            │      │ Cart       │      │ Users      │
    │ Analytics  │      │ • Add      │      │ • View     │
    │ • Revenue  │      │ • Remove   │      │ • Activate │
    │ • Sales    │      │ • Checkout │      │ • Suspend  │
    │ • Ratings  │      │            │      │            │
    │            │      │ Profile    │      │ Payments   │
    │ Profile    │      │ • View     │      │ • Verify   │
    │ • Details  │      │ • Update   │      │ • Records  │
    │ • Farm     │      │            │      │            │
    └────────────┘      └────────────┘      └────────────┘
         │                  │                      │
         └──────────────────┼──────────────────────┘
                            │
                    ┌───────▼────────┐
                    │ BACKEND        │
                    │ JWT Auth       │
                    │ Role Check     │
                    └────────────────┘
                            │
                    ┌───────▼────────┐
                    │ MONGODB        │
                    │ DATABASE       │
                    └────────────────┘
```

---

## Payment Gateway Integration

```
┌──────────────────────────────────────────────────────────┐
│               PAYMENT PROCESSING FLOW                    │
└──────────────────────────────────────────────────────────┘

Customer            Frontend          Backend           Payment API
   │                   │                 │                   │
   │ Select Payment    │                 │                   │
   │ Method            │                 │                   │
   ├──────────────────►│                 │                   │
   │                   │ POST            │                   │
   │                   │ /payments/      │                   │
   │                   │ razorpay/       │                   │
   │                   │ initiate        │                   │
   │                   ├────────────────►│                   │
   │                   │                 │ Create Order      │
   │                   │                 ├──────────────────►│
   │                   │                 │◄──────────────────┤
   │                   │                 │ Order Created     │
   │                   │◄────────────────┤                   │
   │                   │ Payment Intent  │                   │
   │                   │ + Client Secret │                   │
   │◄──────────────────┤                 │                   │
   │                   │                 │                   │
   │ Enter Payment     │                 │                   │
   │ Details           │                 │                   │
   │ (UPI/Card)        │                 │                   │
   │                   │                 │                   │
   │ Authorize Payment │                 │                   │
   ├──────────────────►│ Payment Data    │                   │
   │                   ├────────────────►│                   │
   │                   │                 │ Charge Card/UPI   │
   │                   │                 ├──────────────────►│
   │                   │                 │                   │
   │ Payment Result    │                 │ Success/Failure   │
   │                   │                 │◄──────────────────┤
   │                   │                 │                   │
   │ POST Verify       │                 │                   │
   │ /verify           │                 │                   │
   ├──────────────────►│                 │                   │
   │                   ├────────────────►│                   │
   │                   │                 │ Update Order      │
   │                   │                 │ Status = Paid     │
   │                   │ Success         │                   │
   │◄──────────────────┤◄────────────────┤                   │
   │                   │                 │                   │
   │ Order Confirmed   │                 │                   │
   │ Notification      │                 │                   │
   └──────────────────────────────────────────────────────────┘
```

---

## Location Services Flow

```
┌─────────────────────────────────────────────────┐
│         LOCATION SERVICES INTEGRATION          │
└─────────────────────────────────────────────────┘

Customer:                  Backend:              Google Maps:
  "Find Nearby           GET /location/
  Farmers"               nearby-farmers
      │                      │
      │◄─ Query: lat,lng ────┤
      │    radius: 10km      │
      │                      ├──────────────────┐
      │                      │ Query MongoDB    │
      │                      │ Geospatial       │
      │                      │ 2dsphere         │
      │                      │                  │
      │◄─────────────────────┤◄─────────────────┤
      │ List of Nearby   Farmer Locations
      │ Farmers          (lat, lng)

Customer:              Backend:           Google Directions:
  "Get Delivery       GET /location/
  Directions"         directions
      │                    │
      │ Origin, Dest ─────►│
      │                    ├──────────────────┐
      │                    │ Call Google      │
      │                    │ Directions API   │
      │                    │                  │
      │◄───────────────────┤◄─────────────────┤
      │ Route with  Optimized route
      │ Directions  with turn-by-turn
```

---

## Authentication & Authorization Flow

```
┌─────────────────────────────────────────────────┐
│         AUTHENTICATION FLOW                     │
└─────────────────────────────────────────────────┘

User Input:          Frontend:          Backend:
Email, Password      axios request      JWT Verification
   │                    │                   │
   ├─ /auth/login ─────►│                   │
   │                    ├─ POST req ───────►│
   │                    │                   │
   │                    │ - Find User
   │                    │ - Verify Password
   │                    │ - Generate JWT
   │                    │
   │                    │◄─ JWT Token ──────┤
   │◄───────────────────┤
   │ Token Stored       │
   │ localStorage       │
   │                    │
   └─────────────────────────────────────────────


Protected Request:   Frontend:          Backend:
GET /api/users      Authorization:     Middleware:
                    Bearer <token>      ├─ Extract Token
   │                    │              ├─ Verify JWT
   │                    │              ├─ Check Expiry
   ├─ Req + Token ─────►├─ Add Header ─►├─ Get User ID
   │                    │              ├─ Check Role
   │                    │              ├─ Grant/Deny
   │                    │◄─ Response ──┤
   │◄───────────────────┤              │
   │ Protected Data     │              │
   │                    │              │
```

---

## File Organization

```
agriculture-platform/
│
├── 📁 backend/
│   ├── 📄 server.js              ← Main server entry point
│   ├── 📄 package.json           ← Dependencies
│   ├── 📄 .env.example           ← Config template
│   │
│   ├── 📁 config/
│   │   └── 📄 database.js        ← DB connection
│   │
│   ├── 📁 middleware/
│   │   └── 📄 auth.js            ← JWT & Role checking
│   │
│   ├── 📁 models/
│   │   ├── 📄 User.js            ← User schema
│   │   ├── 📄 Product.js         ← Product schema
│   │   ├── 📄 Order.js           ← Order schema
│   │   └── 📄 Payment.js         ← Payment schema
│   │
│   └── 📁 routes/
│       ├── 📄 auth.js            ← Auth endpoints
│       ├── 📄 users.js           ← User endpoints
│       ├── 📄 products.js        ← Product endpoints
│       ├── 📄 orders.js          ← Order endpoints
│       ├── 📄 payments.js        ← Payment endpoints
│       ├── 📄 location.js        ← Location endpoints
│       └── 📄 admin.js           ← Admin endpoints
│
├── 📁 frontend/
│   ├── 📄 package.json           ← Dependencies
│   ├── 📄 .env                   ← Frontend config
│   ├── 📄 tailwind.config.js     ← Tailwind CSS
│   │
│   └── 📁 src/
│       ├── 📄 App.js             ← Main component
│       ├── 📄 index.js           ← React entry
│       ├── 📄 index.css          ← Global styles
│       │
│       ├── 📁 components/
│       │   └── 📄 Header.js      ← Navigation
│       │
│       ├── 📁 pages/
│       │   ├── 📄 Home.js        ← Landing page
│       │   ├── 📄 Login.js       ← Login page
│       │   ├── 📄 Register.js    ← Register page
│       │   ├── 📁 customer/
│       │   │   ├── 📄 Marketplace.js
│       │   │   └── 📄 Orders.js
│       │   ├── 📁 farmer/
│       │   │   └── 📄 Dashboard.js
│       │   └── 📁 admin/
│       │       └── 📄 Dashboard.js
│       │
│       ├── 📁 services/
│       │   └── 📄 api.js         ← API calls
│       │
│       └── 📁 store/
│           └── 📄 authStore.js   ← State management
│
├── 📁 docs/
│   ├── 📄 QUICK_START.md         ← Quick start guide
│   ├── 📄 API_DOCUMENTATION.md   ← API reference
│   ├── 📄 DATABASE_SCHEMA.md     ← DB schema
│   ├── 📄 CONFIGURATION.md       ← Setup guide
│   └── 📄 ARCHITECTURE.md        ← This file
│
├── 📄 README.md                  ← Main documentation
├── 📄 DEVELOPMENT_SUMMARY.md     ← Project summary
└── 📄 .gitignore                 ← Git ignore

```

---

## Technology Stack Summary

```
┌──────────────────────────────────────────────────────────┐
│                  FULL STACK OVERVIEW                    │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  FRONTEND                 BACKEND               DATABASE│
│  ─────────────────────────────────────────────────────  │
│  • React 18.2             • Node.js              • Mongo│
│  • Zustand                • Express.js           • DB   │
│  • React Router           • JWT Auth             • 4   │
│  • Axios                  • Bcrypt              │       │
│  • Tailwind CSS           • Mongoose            │ COLS: │
│  • Leaflet Maps           • Razorpay            │       │
│  • React Icons            • Stripe              │ Users │
│  • React Toastify         • Nodemon             │ Prod. │
│                           • Jest                │ Ord.  │
│                                                  │ Pay.  │
│                                                  │       │
└──────────────────────────────────────────────────────────┘

    EXTERNAL SERVICES
    ─────────────────
    • Razorpay (Payments)
    • Stripe (Payments)
    • Google Maps (Location)
    • Cloudinary (Images)
    • MongoDB Atlas (Cloud DB)
```

---

**Architecture Document Complete ✓**
**Created: January 28, 2026**
