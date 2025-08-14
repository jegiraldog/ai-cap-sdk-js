# PDF Processing with AI - Technical Implementation Guide

## 🚀 Quick Start

```bash
# Installation and setup
npm install
cp .env.example .env
# Configure environment variables in .env
npm start
# Navigate to http://localhost:4004
```

## 📦 New Dependencies Added

```json
{
  "pdf-parse": "^1.1.1",
  "multer": "^1.4.5-lts.1", 
  "fs-extra": "^11.1.1"
}
```

### Compatibility Matrix

| Dependency | Version | Node.js | SAP CAP | Status |
|------------|---------|---------|---------|--------|
| pdf-parse  | 1.1.1   | 16+     | 7.x+    | ✅ Stable |
| multer     | 1.4.5   | 14+     | 7.x+    | ✅ LTS |
| fs-extra   | 11.1.1  | 14+     | 7.x+    | ✅ Stable |

## 📁 File Structure

```
srv/
├── server.js           # Express middleware for file uploads
├── ai-service.js       # Extended CAP services
├── pdf-processor.js    # PDF text extraction
├── pdf-storage.js      # Persistent storage system
└── uploads/            # PDF files + metadata.json (ignored by git)
    └── .gitkeep       # Maintains directory structure

app/
└── index.html         # Updated UI with PDF tabs

docs/
├── es/                # Spanish documentation
├── en/                # English documentation
└── diagrams/          # System diagrams

.env.example           # Environment variables template
.gitignore             # Updated to ignore PDFs and metadata
```

## ✨ Implemented Features

### 1. PDF Upload & Processing
- **Drag & drop interface**: File drag and drop
- **Automatic text extraction**: Using pdf-parse
- **Metadata storage**: Persistent system
- **Size limit**: 10MB per file
- **Type validation**: PDF files only

### 2. AI-Powered PDF Queries
- **Contextual responses**: Using GPT-4o
- **Multi-language support**: Spanish and English
- **Document-specific Q&A**: Targeted queries
- **Query history**: Interaction tracking

### 3. Storage System
- **Hybrid approach**: Memory cache + JSON persistence
- **Restart survival**: Persistent data
- **Automatic cleanup**: Old file management
- **Content search**: Search capabilities

## 🔧 Technical Configuration

### Required Environment Variables

```bash
# SAP AI Core (REQUIRED)
AICORE_SERVICE_URL=https://api.ai.prod.eu-central-1.aws.ml.hana.ondemand.com
AICORE_CLIENT_ID=your-client-id
AICORE_CLIENT_SECRET=your-client-secret
AICORE_RESOURCE_GROUP=default

# Application Configuration
NODE_ENV=development
PORT=4004
LOG_LEVEL=info

# PDF Configuration
MAX_FILE_SIZE=10485760
UPLOAD_DIR=srv/uploads
CLEANUP_DAYS=30

# AI Configuration
AI_TEMPERATURE=0.1
AI_MAX_TOKENS=1500
AI_TIMEOUT=30000
```

### AI Orchestration Settings

```javascript
// For PDF queries - precise responses
{
  llm: {
    model_name: 'gpt-4o',
    model_params: {
      temperature: 0.1,        // Low for precision
      max_tokens: 1500,        // Detailed responses
      top_p: 0.8,             // Focused responses
      frequency_penalty: 0.0,
      presence_penalty: 0.0
    }
  }
}
```

### File Upload Settings

```javascript
// Multer configuration
{
  maxFileSize: 10 * 1024 * 1024,    // 10MB
  allowedTypes: ['application/pdf'],  // PDFs only
  destination: 'srv/uploads/',        // Destination directory
  filename: (req, file, cb) => {     // Timestamp naming
    const timestamp = new Date().toISOString().split('T')[0];
    cb(null, `${timestamp}_${file.originalname}`);
  }
}
```

## 📊 API Endpoints

### Upload PDF
```http
POST /upload-pdf
Content-Type: multipart/form-data
```

**Example with curl:**
```bash
curl -X POST http://localhost:4004/upload-pdf \
  -F "pdf=@document.pdf"
```

**Response:**
```json
{
  "success": true,
  "message": "PDF uploaded and processed successfully",
  "fileName": "2025-08-14_document.pdf",
  "wordCount": 850,
  "pageCount": 5,
  "processingTime": 3.2
}
```

### Query PDF Content
```http
POST /odata/v4/ai/askAboutPDF
Content-Type: application/json

{
  "question": "What is this document about?",
  "fileName": "document.pdf"
}
```

**Response:**
```json
{
  "question": "What is this document about?",
  "answer": "According to the document, it is about...",
  "sourceDocument": "document.pdf",
  "model": "gpt-4o",
  "timestamp": "2025-08-14T13:30:15.123Z",
  "processingTime": 4.1
}
```

### List PDFs
```http
POST /odata/v4/ai/listUploadedPDFs
Content-Type: application/json

{}
```

**Response:**
```json
{
  "pdfs": [
    {
      "fileName": "2025-08-14_document.pdf",
      "originalName": "document.pdf",
      "uploadDate": "2025-08-14T13:24:37.000Z",
      "status": "processed",
      "wordCount": 850,
      "pageCount": 5
    }
  ],
  "total": 1
}
```

## 🔄 Data Flow

### 1. File Upload
```
File → Multer → PDFProcessor → PDFStorage → Response
```

### 2. AI Query
```
Question → AI Service → OrchestrationClient → GPT-4o → Response
```

### 3. Storage
```
Memory Cache ↔ JSON File (persistent)
```

## 🛡️ Error Handling

### File Validations
- **File type**: MIME type verification
- **Size**: 10MB limit
- **PDF structure**: Header validation
- **Content**: Integrity verification

### Common Error Codes

| Code | Error | Description |
|------|-------|-------------|
| 400 | INVALID_FILE_TYPE | File is not PDF |
| 413 | FILE_TOO_LARGE | File exceeds 10MB |
| 422 | PDF_PROCESSING_ERROR | PDF processing error |
| 500 | AI_SERVICE_ERROR | AI service error |
| 504 | AI_TIMEOUT | AI response timeout |

## 📈 Performance Metrics

### Expected Benchmarks

| Metric | Expected Value | Notes |
|--------|----------------|-------|
| Upload time | < 5 seconds | For files < 10MB |
| Text extraction | < 3 seconds | Depends on size |
| AI response | 5-15 seconds | Based on complexity |
| Memory per PDF | ~50MB | In cache |

### Implemented Optimizations

- **Memory cache**: Fast access to frequent content
- **Lazy loading**: Load only when needed
- **Automatic cleanup**: Old file management
- **Asynchronous processing**: Non-blocking UI

## 🧪 Testing

### Successful Test Case
```javascript
// Test document
const testDocument = {
  name: "SAP Generative AI Developer Certification",
  size: "2.1MB",
  pages: 8,
  wordCount: 1250
};

// Test query
const testQuery = "What is this document about?";

// Expected response
const expectedResponse = {
  success: true,
  answer: "Detailed certification analysis...",
  processingTime: "< 10 seconds"
};
```

### Testing Commands
```bash
# Run unit tests
npm test

# Integration tests
npm run test:integration

# Load tests
npm run test:load
```

## 🔍 Monitoring

### Important Logs
```bash
# Successful processing
PDF uploaded: filename.pdf
PDF processed successfully: filename.pdf
Processing PDF question: [question] for file: [filename]

# Common errors
PDF processing failed: [error]
AI service timeout: [timeout]
Storage error: [error]
```

### Key Metrics
- **PDFs processed per day**
- **Average processing time**
- **AI queries per minute**
- **Error rate**
- **Memory usage**

## 🔒 Security

### Implemented Validations
- **Name sanitization**: Special characters removed
- **Type validation**: Only PDFs allowed
- **Size limits**: DoS attack prevention
- **Input validation**: All endpoints protected

### Security Headers
```javascript
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});
```

## 🚀 Deployment

### Development Environment
```bash
# Local configuration
NODE_ENV=development
LOG_LEVEL=debug
MAX_FILE_SIZE=10485760
```

### Production Environment
```bash
# Optimized configuration
NODE_ENV=production
LOG_LEVEL=warn
MAX_FILE_SIZE=5242880  # 5MB in production
CLEANUP_DAYS=7         # More frequent cleanup
```

### Docker Configuration
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN mkdir -p srv/uploads
EXPOSE 4004
CMD ["npm", "start"]
```

## 📋 Installation Checklist

- [ ] Node.js 18+ installed
- [ ] Environment variables configured
- [ ] srv/uploads directory created
- [ ] Dependencies installed (`npm install`)
- [ ] Server started (`npm start`)
- [ ] Health endpoint verified (`/health`)
- [ ] PDF upload test performed
- [ ] AI query test performed

## 🔧 Quick Troubleshooting

### Issue: "Cannot upload PDF"
```bash
# Check permissions
ls -la srv/uploads/
chmod 755 srv/uploads/

# Check environment variables
echo $MAX_FILE_SIZE
echo $UPLOAD_DIR
```

### Issue: "AI service not responding"
```bash
# Check connectivity
curl -I $AICORE_SERVICE_URL

# Check credentials
echo $AICORE_CLIENT_ID
echo $AICORE_CLIENT_SECRET
```

### Issue: "PDF processing failed"
```bash
# Check logs
tail -f logs/combined.log

# Check dependencies
npm list pdf-parse
```

---

**Status**: ✅ Fully functional and tested  
**Last Updated**: August 14, 2025  
**Version**: 2.0.0  
**Language**: English
