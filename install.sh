#!/bin/bash

echo "🚀 WhatsApp Manager Installation Script"
echo "========================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    echo "Visit: https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version 16+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Check if MongoDB is installed
if ! command -v mongod &> /dev/null; then
    echo "⚠️  MongoDB is not installed. Please install MongoDB first."
    echo "Visit: https://www.mongodb.com/try/download/community"
    echo "Or use Docker: docker run -d -p 27017:27017 --name mongodb mongo:latest"
fi

echo "📦 Installing dependencies..."

# Install root dependencies
echo "Installing root dependencies..."
npm install

# Install backend dependencies
echo "Installing backend dependencies..."
cd backend
npm install
cd ..

# Install frontend dependencies
echo "Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo "✅ All dependencies installed successfully!"

# Create environment files
echo "📝 Creating environment files..."

# Backend .env
if [ ! -f backend/.env ]; then
    cat > backend/.env << EOF
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/whatsapp-manager

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-$(date +%s)

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# File Upload
MAX_FILE_SIZE=10485760

# WhatsApp Configuration
WHATSAPP_BROWSER_NAME=WhatsApp Manager
WHATSAPP_BROWSER_VERSION=1.0.0
EOF
    echo "✅ Created backend/.env"
else
    echo "⚠️  backend/.env already exists"
fi

# Frontend .env
if [ ! -f frontend/.env ]; then
    cat > frontend/.env << EOF
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
EOF
    echo "✅ Created frontend/.env"
else
    echo "⚠️  frontend/.env already exists"
fi

# Create auth directory
mkdir -p backend/auth
echo "✅ Created auth directory"

echo ""
echo "🎉 Installation completed successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Start MongoDB (if not running):"
echo "   - Local: mongod"
echo "   - Docker: docker start mongodb"
echo ""
echo "2. Start the application:"
echo "   npm run dev"
echo ""
echo "3. Access the application:"
echo "   - Frontend: http://localhost:3000"
echo "   - Backend API: http://localhost:5000/api"
echo ""
echo "📚 Documentation:"
echo "   - README.md for detailed setup instructions"
echo "   - Check backend/.env and frontend/.env for configuration"
echo ""
echo "🔧 Troubleshooting:"
echo "   - Make sure MongoDB is running"
echo "   - Check firewall settings for ports 3000 and 5000"
echo "   - Verify Node.js version is 16+"
echo ""
echo "Happy coding! 🚀"

