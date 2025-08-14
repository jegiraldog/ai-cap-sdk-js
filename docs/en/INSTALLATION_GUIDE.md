# Installation Guide - PDF Processing with AI

## 📋 Prerequisites

### System Requirements
- **Node.js**: 18.x, 20.x, or 22.x (LTS recommended)
- **npm**: 8.x or higher (included with Node.js)
- **Git**: To clone the repository
- **Operating System**: Windows 10+, macOS 10.15+, or Linux (Ubuntu 18.04+)

### Verify Requirements
```bash
# Check Node.js version
node --version
# Should show v18.x.x, v20.x.x, or v22.x.x

# Check npm version
npm --version
# Should show 8.x.x or higher

# Check Git
git --version
# Should show git version 2.x.x or higher
```

### Required Credentials
- **SAP AI Core**: Service credentials (Client ID, Client Secret, Service URL)
- **Internet Access**: To download dependencies and connect to SAP AI Core

## 🚀 Step-by-Step Installation

### Step 1: Clone the Repository
```bash
# Clone from GitHub
git clone https://github.com/your-user/ai-cap-sdk-js.git

# Navigate to project directory
cd ai-cap-sdk-js

# Verify you're on the correct branch
git branch
```

### Step 2: Install Dependencies
```bash
# Install all dependencies
npm install

# Verify successful installation
npm list --depth=0
```

**Main Dependencies that will be Installed:**
- `@sap/cds`: SAP CAP Framework
- `@sap/ai-sdk`: SAP AI Core SDK
- `pdf-parse`: PDF text extraction
- `multer`: File upload handling
- `fs-extra`: File system operations
- `express`: Web server

### Step 3: Configure Environment Variables
```bash
# Copy example file (if exists)
cp .env.example .env

# Or create .env file manually
touch .env
```

**Edit the .env file with your credentials:**
```bash
# Open with your preferred editor
nano .env
# or
code .env
# or
vim .env
```

**Minimum required content for .env file:**
```bash
# SAP AI Core (REQUIRED)
AICORE_SERVICE_URL=https://api.ai.prod.eu-central-1.aws.ml.hana.ondemand.com
AICORE_CLIENT_ID=your-client-id-here
AICORE_CLIENT_SECRET=your-client-secret-here
AICORE_RESOURCE_GROUP=default

# Basic configuration
NODE_ENV=development
PORT=4004
LOG_LEVEL=info
MAX_FILE_SIZE=10485760
UPLOAD_DIR=srv/uploads
CLEANUP_DAYS=30
AI_TEMPERATURE=0.1
AI_MAX_TOKENS=1500
AI_TIMEOUT=30000
```

### Step 4: Create Uploads Directory
```bash
# Create directory for PDF files
mkdir -p srv/uploads

# Verify directory exists
ls -la srv/uploads/

# Should show the .gitkeep file
```

### Step 5: Verify Configuration
```bash
# Verify environment variables are configured
node -e "require('dotenv').config(); console.log('AICORE_SERVICE_URL:', process.env.AICORE_SERVICE_URL ? 'Configured' : 'Not configured');"

# Verify file structure
ls -la srv/
# Should show: server.js, ai-service.js, pdf-processor.js, pdf-storage.js, uploads/
```

## 🏃‍♂️ Start the Application

### Local Development
```bash
# Start development server
npm start

# Or use development command with auto-reload
npm run dev
```

**Expected output:**
```
[cds] - loaded model from 1 file(s):
  srv/ai-service.cds

[cds] - connect to db > sqlite { url: ':memory:' }
[cds] - serving AIService { path: '/odata/v4/ai' }

[cds] - server listening on { url: 'http://localhost:4004' }
[cds] - launched at 8/14/2025, 1:36:15 PM, version: 8.0.0, in: 1.234s
```

### Verify It Works
```bash
# In another terminal, test health endpoint
curl http://localhost:4004/health

# Expected response:
# {"status":"ok","timestamp":"2025-08-14T13:36:15.000Z"}

# Test AI endpoint
curl -X POST http://localhost:4004/odata/v4/ai/askQuestion \
  -H "Content-Type: application/json" \
  -d '{"question": "Hello, are you working correctly?"}'
```

## 🌐 Access the Application

### Web Interface
1. Open web browser
2. Navigate to: `http://localhost:4004`
3. You should see the interface with two tabs:
   - **General Chat**: For general AI queries
   - **PDF Analysis**: For uploading and querying PDFs

### Test PDF Functionality
1. Go to "PDF Analysis" tab
2. Drag a PDF file to the upload area
3. Wait for processing (it will appear in the list)
4. Ask a question about the PDF
5. Verify you receive a contextualized response

## 🔧 Advanced Configuration

### Production Configuration
```bash
# Additional variables for production
echo "NODE_ENV=production" >> .env
echo "LOG_LEVEL=warn" >> .env
echo "MAX_FILE_SIZE=5242880" >> .env  # 5MB in production
echo "CLEANUP_DAYS=7" >> .env         # More frequent cleanup
```

### Logging Configuration
```bash
# Create logs directory
mkdir -p logs

# Configure advanced logging
echo "LOG_DIR=logs" >> .env
echo "ENABLE_REQUEST_LOGGING=true" >> .env
```

### Security Configuration
```bash
# Additional security headers
echo "FORCE_HTTPS=false" >> .env  # true in production
echo "CORS_ORIGINS=http://localhost:4004" >> .env
echo "RATE_LIMIT_UPLOADS=10" >> .env
echo "RATE_LIMIT_QUERIES=30" >> .env
```

## 🐛 Installation Troubleshooting

### Error: "Cannot find module '@sap/cds'"
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Error: "EACCES: permission denied, mkdir 'srv/uploads'"
```bash
# Check permissions
ls -la srv/
chmod 755 srv/
mkdir -p srv/uploads
chmod 755 srv/uploads
```

### Error: "AI service not responding"
```bash
# Check environment variables
cat .env | grep AICORE

# Test connectivity
curl -I $AICORE_SERVICE_URL

# Verify credentials in SAP BTP
```

### Error: "Port 4004 already in use"
```bash
# Change port
echo "PORT=4005" >> .env

# Or kill process using the port
lsof -ti:4004 | xargs kill -9
```

### Error: "PDF processing failed"
```bash
# Check pdf-parse dependency
npm list pdf-parse

# Reinstall if necessary
npm uninstall pdf-parse
npm install pdf-parse@^1.1.1
```

## 📊 Installation Verification

### Verification Checklist
- [ ] Node.js 18+ installed and working
- [ ] Repository cloned correctly
- [ ] Dependencies installed without errors
- [ ] .env file configured with valid credentials
- [ ] srv/uploads directory created
- [ ] Server starts without errors
- [ ] /health endpoint responds correctly
- [ ] Web interface accessible at http://localhost:4004
- [ ] General chat functionality works
- [ ] PDF upload works
- [ ] PDF queries work

### Automated Verification Script
```bash
# Create verification script
cat > verify-installation.sh << 'EOF'
#!/bin/bash
echo "🔍 Verifying installation..."

# Check Node.js
if command -v node &> /dev/null; then
    echo "✅ Node.js: $(node --version)"
else
    echo "❌ Node.js not found"
    exit 1
fi

# Check npm
if command -v npm &> /dev/null; then
    echo "✅ npm: $(npm --version)"
else
    echo "❌ npm not found"
    exit 1
fi

# Check main files
if [ -f "srv/server.js" ]; then
    echo "✅ server.js file found"
else
    echo "❌ server.js file not found"
fi

if [ -f ".env" ]; then
    echo "✅ .env file found"
else
    echo "❌ .env file not found"
fi

if [ -d "srv/uploads" ]; then
    echo "✅ uploads directory found"
else
    echo "❌ uploads directory not found"
fi

# Check dependencies
if [ -d "node_modules" ]; then
    echo "✅ Dependencies installed"
else
    echo "❌ Dependencies not installed"
fi

echo "🎉 Verification completed"
EOF

# Make executable and run
chmod +x verify-installation.sh
./verify-installation.sh
```

## 📚 Next Steps

### After Installation
1. **Read documentation**: Review `docs/en/PDF_FEATURE_DOCUMENTATION.md`
2. **Test functionalities**: Upload different types of PDFs
3. **Configure for production**: If you plan to deploy
4. **Customize**: Adjust configurations according to your needs

### Additional Resources
- **Technical documentation**: `docs/en/README_PDF_IMPLEMENTATION.md`
- **Architecture diagrams**: `docs/diagrams/architecture-diagram.md`
- **Spanish documentation**: `docs/es/`

### Support
- **Issues**: Report problems in the GitHub repository
- **Logs**: Review files in `logs/` for debugging
- **Community**: Consult SAP CAP and SAP AI Core documentation

---

**Creation Date**: August 14, 2025  
**Version**: 2.0.0  
**Language**: English  
**Maintainer**: Development Team
