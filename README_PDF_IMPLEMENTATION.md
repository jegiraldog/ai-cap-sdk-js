# PDF Processing with AI - Technical Implementation

## Quick Start

```bash
npm install
npm start
# Navigate to http://localhost:4004
```

## New Dependencies Added

```json
{
  "pdf-parse": "^1.1.1",
  "multer": "^1.4.5-lts.1", 
  "fs-extra": "^11.1.1"
}
```

## File Structure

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

.gitignore             # Updated to ignore PDF files and metadata
```

## Key Features Implemented

### 1. PDF Upload & Processing
- Drag & drop interface
- Automatic text extraction
- Persistent metadata storage
- 10MB file size limit

### 2. AI-Powered PDF Queries
- Context-aware responses using GPT-4o
- Spanish language support
- Document-specific Q&A

### 3. Storage System
- Hybrid approach: memory cache + JSON persistence
- Survives server restarts
- Automatic cleanup capabilities

## API Endpoints

### Upload PDF
```http
POST /upload-pdf
Content-Type: multipart/form-data
```

### Query PDF Content
```http
POST /odata/v4/ai/askAboutPDF
{
  "question": "What is this document about?",
  "fileName": "document.pdf"
}
```

### List PDFs
```http
POST /odata/v4/ai/listUploadedPDFs
```

## Configuration

### AI Orchestration Settings
```javascript
// For PDF queries - precise responses
{
  temperature: 0.1,
  max_tokens: 1500,
  model: 'gpt-4o'
}
```

### File Upload Settings
```javascript
{
  maxFileSize: 10 * 1024 * 1024, // 10MB
  allowedTypes: ['application/pdf'],
  destination: 'srv/uploads/'
}
```

## Data Flow

1. **Upload**: File → Multer → PDFProcessor → PDFStorage
2. **Query**: Question → AI Service → OrchestrationClient → GPT-4o
3. **Storage**: Memory Cache ↔ JSON File (persistent)

## Error Handling

- File validation (type, size)
- PDF parsing errors
- AI service timeouts
- Storage failures

## Testing

Successful test case:
- Document: SAP Certification PDF
- Query: "¿De qué trata este documento?"
- Response: Detailed analysis in Spanish

## Monitoring

Key logs to watch:
```bash
PDF uploaded: filename.pdf
PDF processed successfully: filename.pdf
Processing PDF question: [question] for file: [filename]
```

## Security

- File type validation
- Size limits
- Filename sanitization
- Input validation on all endpoints

## Performance

- In-memory caching for frequent access
- Lazy loading of PDF content
- Automatic cleanup of old files
- Async processing

---

**Status**: ✅ Fully functional and tested  
**Last Updated**: August 13, 2025
