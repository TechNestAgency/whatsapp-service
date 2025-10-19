repo # Digital Ocean Deployment Guide

## Quick Setup (15 minutes)

### 1. Create Digital Ocean Droplet
- **Image**: Ubuntu 22.04 LTS
- **Size**: Basic $6/month (1GB RAM, 1 CPU)
- **Region**: New York or San Francisco (best for WhatsApp)
- **Authentication**: SSH Key (recommended)

### 2. Connect to Droplet
```bash
ssh root@YOUR_DROPLET_IP
```

### 3. Install Dependencies
```bash
# Update system
apt update && apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# Install MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/6.0 multiverse" | tee /etc/apt/sources.list.d/mongodb-org-6.0.list
apt-get update
apt-get install -y mongodb-org
systemctl start mongod
systemctl enable mongod

# Install PM2 for process management
npm install -g pm2

# Install Git
apt install git -y
```

### 4. Deploy Your Code
```bash
# Clone your repository
git clone YOUR_REPOSITORY_URL
cd NewWatsappService

# Install dependencies
cd backend && npm install
cd ../frontend && npm install

# Build frontend
npm run build
```

### 5. Configure Environment
```bash
# Create backend .env
cd backend
cat > .env << EOF
PORT=5001
MONGODB_URI=mongodb://localhost:27017/whatsapp-manager
NODE_ENV=production
USE_MOCK_SERVICE=false
EOF
```

### 6. Start Services
```bash
# Start backend with PM2
cd backend
pm2 start src/server.js --name "whatsapp-backend"

# Start frontend with PM2
cd ../frontend
pm2 start "npm start" --name "whatsapp-frontend"

# Save PM2 configuration
pm2 save
pm2 startup
```

### 7. Configure Nginx (Optional)
```bash
# Install Nginx
apt install nginx -y

# Create configuration
cat > /etc/nginx/sites-available/whatsapp << EOF
server {
    listen 80;
    server_name YOUR_DOMAIN_OR_IP;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }

    location /api {
        proxy_pass http://localhost:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

# Enable site
ln -s /etc/nginx/sites-available/whatsapp /etc/nginx/sites-enabled/
rm /etc/nginx/sites-enabled/default
systemctl restart nginx
```

### 8. Test WhatsApp Connection
```bash
# Check if services are running
pm2 status

# Test API
curl http://localhost:5001/api/health

# Create test device
curl -X POST http://localhost:5001/api/devices/create \
  -H "Content-Type: application/json" \
  -d '{"deviceId":"digital-ocean-test","deviceName":"Digital Ocean Test"}'

# Wait 30 seconds and check QR code
sleep 30
curl http://localhost:5001/api/devices/digital-ocean-test/qr-code
```

## Expected Results
- ✅ Fresh IP address (no rate limiting)
- ✅ QR code should generate within 30 seconds
- ✅ WhatsApp connection should work immediately
- ✅ System ready for production use

## Cost
- **Digital Ocean Droplet**: $6/month
- **Domain (optional)**: $12/year
- **Total**: ~$7/month

## Benefits
- ✅ Bypasses local IP blocking
- ✅ Better network performance
- ✅ Production-ready environment
- ✅ Easy scaling
- ✅ Professional deployment
