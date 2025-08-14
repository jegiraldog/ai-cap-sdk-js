# SAP CAP AI SDK with PDF Processing

A comprehensive SAP Cloud Application Programming Model (CAP) application with AI-powered PDF processing capabilities using SAP AI Core and GPT-4o.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your SAP AI Core credentials

# Start the application
npm start

# Navigate to http://localhost:4004
```

## ✨ Features

- **AI-Powered Chat**: General AI conversations using GPT-4o
- **PDF Processing**: Upload, extract text, and query PDF documents
- **Bilingual Support**: Spanish and English interfaces
- **Persistent Storage**: Hybrid memory cache + JSON persistence
- **Drag & Drop UI**: Modern web interface for file uploads
- **SAP AI Core Integration**: Enterprise-grade AI services

## 📚 Documentation

Complete documentation is available in both Spanish and English:

### 🇪🇸 Español
- **[Documentación Principal](docs/es/DOCUMENTACION_PDF_FEATURE.md)** - Documentación completa del sistema
- **[Guía Técnica](docs/es/README_PDF_IMPLEMENTATION.md)** - Implementación técnica y APIs
- **[Guía de Instalación](docs/es/GUIA_INSTALACION.md)** - Instalación paso a paso

### 🇺🇸 English
- **[Main Documentation](docs/en/PDF_FEATURE_DOCUMENTATION.md)** - Complete system documentation
- **[Technical Guide](docs/en/README_PDF_IMPLEMENTATION.md)** - Technical implementation and APIs
- **[Installation Guide](docs/en/INSTALLATION_GUIDE.md)** - Step-by-step installation

### 🏗️ Architecture
- **[System Architecture](docs/diagrams/architecture-diagram.md)** - Visual system diagrams and component flows

## 🔧 Prerequisites

- **Node.js**: 18.x, 20.x, or 22.x (LTS recommended)
- **SAP AI Core**: Valid service credentials
- **npm**: 8.x or higher

## ⚡ Key Technologies

- **SAP CAP**: Cloud Application Programming Model
- **SAP AI Core**: Enterprise AI services
- **GPT-4o**: Advanced language model
- **Express.js**: Web server framework
- **Multer**: File upload handling
- **pdf-parse**: PDF text extraction

## 📊 API Endpoints

### General AI Chat
```http
POST /odata/v4/ai/askQuestion
Content-Type: application/json

{
  "question": "Your question here"
}
```

### PDF Upload
```http
POST /upload-pdf
Content-Type: multipart/form-data

Form data: pdf=@your-document.pdf
```

### PDF Query
```http
POST /odata/v4/ai/askAboutPDF
Content-Type: application/json

{
  "question": "What is this document about?",
  "fileName": "your-document.pdf"
}
```

## 🔒 Environment Variables

Required environment variables (see documentation for complete list):

```bash
# SAP AI Core (Required)
AICORE_SERVICE_URL=your-ai-core-url
AICORE_CLIENT_ID=your-client-id
AICORE_CLIENT_SECRET=your-client-secret
AICORE_RESOURCE_GROUP=default

# Application Configuration
NODE_ENV=development
PORT=4004
MAX_FILE_SIZE=10485760
```

## 🧪 Testing

The application has been tested with:
- ✅ PDF upload and processing
- ✅ AI-powered document queries
- ✅ Bilingual responses (Spanish/English)
- ✅ Persistent storage across restarts
- ✅ Error handling and validation

## 📈 Performance

- **PDF Processing**: < 5 seconds for files < 10MB
- **AI Responses**: 5-15 seconds depending on complexity
- **Storage**: Hybrid memory cache + JSON persistence
- **Concurrent Uploads**: Up to 10 simultaneous files

## 🛡️ Security

- File type validation (PDF only)
- Size limits (10MB maximum)
- Input sanitization
- Rate limiting
- Secure credential storage

## 🚀 Deployment

### Development
```bash
npm install
npm start
```

### Production
```bash
NODE_ENV=production npm start
```

See the [Installation Guides](docs/) for detailed deployment instructions.

## 📞 Support

- **Documentation**: Check the comprehensive guides in `/docs`
- **Issues**: Report problems in the GitHub repository
- **Community**: SAP Community forums for SAP CAP and AI Core questions

## 📄 License

This project is licensed under the terms specified in the package.json file.

## 🤝 Contributing

1. Read the documentation in `/docs`
2. Follow the coding standards
3. Test your changes thoroughly
4. Update documentation as needed

---

**Version**: 2.0.0  
**Last Updated**: August 14, 2025  
**Languages**: Spanish (Español) | English  
**Status**: ✅ Production Ready
