# 🌐 AGRICULTURE PLATFORM - HOSTING & DEPLOYMENT GUIDE

## Quick Start Hosting Options

### Option 1: Heroku (Easiest for Full Stack)
```bash
# 1. Install Heroku CLI
# Visit: https://devcenter.heroku.com/articles/heroku-cli

# 2. Login to Heroku
heroku login

# 3. Create a new Heroku app
heroku create agriculture-platform

# 4. Set environment variables
heroku config:set PORT=5000
heroku config:set MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/db
heroku config:set JWT_SECRET=your_jwt_secret

# 5. Deploy backend
cd backend
git push heroku main

# 6. Deploy frontend separately to Netlify (see Option 2)
```

---

### Option 2: Netlify (Frontend) + Heroku (Backend)

#### Frontend to Netlify
```bash
# 1. Create account at netlify.com
# 2. Connect GitHub repo or deploy build folder
# 3. Set build command: npm run build
# 4. Set environment variable:
#    REACT_APP_API_URL=https://your-backend.herokuapp.com/api

# Quick deploy from build folder:
npm install -g netlify-cli
netlify deploy --prod --dir=frontend/build
```

#### Backend to Heroku
```bash
heroku create agriculture-api
git subtree push --prefix backend heroku main
```

---

### Option 3: AWS (Full Control, Scalable)

#### EC2 Instance
```bash
# 1. Launch EC2 instance (Ubuntu 20.04 LTS)
# 2. SSH into instance
ssh -i your-key.pem ec2-user@your-instance-ip

# 3. Update system
sudo apt update && sudo apt upgrade -y

# 4. Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 5. Install MongoDB (or use MongoDB Atlas cloud)
# Option: Use MongoDB Atlas (cloud) - easier
# Visit: https://www.mongodb.com/cloud/atlas

# 6. Clone project
git clone <your-repo-url>
cd agriculture-platform

# 7. Install dependencies
cd backend && npm install
cd ../frontend && npm install && npm run build

# 8. Install PM2 (process manager)
sudo npm install -g pm2

# 9. Start backend with PM2
cd backend
pm2 start server.js --name "agriculture-api"
pm2 save
pm2 startup

# 10. Serve frontend with Nginx
sudo apt install nginx
# Copy build folder to /var/www/html/
sudo cp -r frontend/build/* /var/www/html/

# 11. Configure Nginx (reverse proxy for API)
sudo nano /etc/nginx/sites-available/default
```

**Nginx Config Example:**
```nginx
server {
    listen 80 default_server;
    server_name _;

    root /var/www/html;
    index index.html;

    location / {
        try_files $uri /index.html;
    }

    location /api/ {
        proxy_pass http://localhost:5000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

### Option 4: DigitalOcean (Easy, Affordable)

```bash
# 1. Create Droplet (Ubuntu 20.04)
# 2. Follow AWS EC2 steps above (similar process)
# 3. Use DigitalOcean App Platform for easier deployment:
#    - Connect GitHub repo
#    - Set build commands
#    - Configure environment variables
```

---

### Option 5: Docker + Any Cloud (AWS, GCP, Azure)

#### Create Dockerfile
```dockerfile
# Backend Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 5000
CMD ["node", "server.js"]
```

#### Docker Compose
```yaml
version: '3.8'
services:
  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      - MONGO_URI=mongodb://mongo:27017/agriculture
      - JWT_SECRET=your_secret
    depends_on:
      - mongo
  
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - REACT_APP_API_URL=http://backend:5000/api

  mongo:
    image: mongo:5
    volumes:
      - mongo-data:/data/db

volumes:
  mongo-data:
```

#### Deploy to AWS ECS/ECR
```bash
# 1. Build and push Docker images
docker build -t agriculture-backend ./backend
docker tag agriculture-backend:latest <AWS-Account>.dkr.ecr.<region>.amazonaws.com/agriculture-backend:latest
docker push <AWS-Account>.dkr.ecr.<region>.amazonaws.com/agriculture-backend:latest

# 2. Create ECS cluster and deploy
# Follow AWS ECS documentation
```

---

## Production Deployment Checklist

### Backend Preparation
- [ ] Add `.env` file with production credentials
- [ ] Set `NODE_ENV=production`
- [ ] Use real MongoDB (not mock server)
- [ ] Enable CORS for frontend domain
- [ ] Set JWT_SECRET to strong random string
- [ ] Configure payment gateways (Razorpay, Stripe)
- [ ] Setup email notifications (SendGrid, Mailgun)
- [ ] Enable HTTPS/SSL certificate

### Frontend Preparation
- [ ] Build production bundle: `npm run build`
- [ ] Set `REACT_APP_API_URL` to production backend
- [ ] Remove console.log statements
- [ ] Test all features
- [ ] Verify responsive design
- [ ] Enable gzip compression
- [ ] Setup CDN (CloudFront, Cloudflare)

### Security
- [ ] Enable HTTPS/SSL
- [ ] Set CORS headers properly
- [ ] Implement rate limiting
- [ ] Use environment variables (never hardcode secrets)
- [ ] Setup firewall rules
- [ ] Enable DDoS protection
- [ ] Regular security audits

### Monitoring
- [ ] Setup error tracking (Sentry)
- [ ] Enable application monitoring (New Relic, DataDog)
- [ ] Setup uptime monitoring
- [ ] Configure logging (ELK, Splunk)
- [ ] Setup alerts for critical errors

---

## Environment Variables Template

### Backend `.env`
```env
NODE_ENV=production
PORT=5000
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/agriculture
JWT_SECRET=your_super_secret_jwt_key_change_this
RAZORPAY_KEY_ID=your_razorpay_key
RAZORPAY_KEY_SECRET=your_razorpay_secret
STRIPE_SECRET_KEY=your_stripe_secret
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable
CLOUDINARY_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

### Frontend `.env`
```env
REACT_APP_API_URL=https://api.yourdomain.com/api
REACT_APP_STRIPE_PUBLIC_KEY=your_stripe_public_key
```

---

## Domain & SSL Setup

### Domain Registration
1. Register domain at GoDaddy, Namecheap, or Route 53
2. Point nameservers to your hosting provider
3. Create DNS records (A, CNAME, MX)

### SSL Certificate
```bash
# Use Let's Encrypt (Free)
sudo apt install certbot python3-certbot-nginx
sudo certbot certonly --nginx -d yourdomain.com -d www.yourdomain.com
```

---

## Performance Optimization

### Frontend
```bash
# Enable gzip compression in build
npm run build

# Use lighthouse to audit
npm install -g lighthouse
lighthouse https://yourdomain.com
```

### Backend
```bash
# Enable caching headers
app.set('etag', false);
app.use((req, res, next) => {
  res.header('Cache-Control', 'public, max-age=3600');
  next();
});
```

---

## Continuous Deployment (GitHub Actions)

### `.github/workflows/deploy.yml`
```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Deploy Backend
        run: |
          git push heroku main
      
      - name: Deploy Frontend
        run: |
          cd frontend
          npm install
          npm run build
          netlify deploy --prod --dir=build
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_TOKEN }}
```

---

## Recommended Hosting Stack

**For Small to Medium Scale:**
```
Frontend:  Netlify (Free tier available)
Backend:   Heroku or Railway
Database:  MongoDB Atlas (Free tier)
Storage:   Cloudinary (Free tier)
```

**For Enterprise Scale:**
```
Frontend:  AWS CloudFront + S3
Backend:   AWS ECS/Lambda
Database:  AWS RDS/DynamoDB
Storage:   AWS S3
CDN:       CloudFront
```

---

## Cost Estimates (Monthly)

### Option 1: Netlify + Heroku + MongoDB Atlas
- Netlify: Free - $20
- Heroku: $25 - $100+
- MongoDB Atlas: Free - $100+
- **Total: $25 - $220**

### Option 2: DigitalOcean + MongoDB
- Droplet: $5 - $40
- Managed Database: $15 - $100
- **Total: $20 - $140**

### Option 3: AWS Full Stack
- EC2: $10 - $100
- RDS: $20 - $200
- S3/CloudFront: $5 - $50
- **Total: $35 - $350**

---

## Quick Heroku Deployment (Recommended for First Time)

```bash
# 1. Install Heroku CLI
# 2. Login
heroku login

# 3. Create app
heroku create agriculture-api

# 4. Configure backend
cd backend
heroku config:set MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/db
heroku config:set JWT_SECRET=$(openssl rand -base64 32)

# 5. Deploy
git push heroku main

# 6. View logs
heroku logs --tail

# 7. Configure frontend
cd ../frontend
# Update REACT_APP_API_URL in .env
npm run build

# 8. Deploy frontend to Netlify
netlify deploy --prod --dir=build
```

---

## Support & Resources

- **Heroku Docs**: https://devcenter.heroku.com/
- **Netlify Docs**: https://docs.netlify.com/
- **AWS Docs**: https://docs.aws.amazon.com/
- **MongoDB Atlas**: https://docs.atlas.mongodb.com/
- **Let's Encrypt**: https://letsencrypt.org/
- **Docker Docs**: https://docs.docker.com/

---

**Choose Heroku + Netlify for quickest deployment, or AWS for maximum control and scale.**
