const cds = require('@sap/cds');
const dotenv = require('dotenv');
const multer = require('multer');
const path = require('path');
const PDFProcessor = require('./pdf-processor');
const PDFStorage = require('./pdf-storage');

dotenv.config();

// Initialize PDF processing modules
const pdfProcessor = new PDFProcessor();
const pdfStorage = new PDFStorage();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, 'uploads'));
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const originalName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${timestamp}_${originalName}`);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

// Add custom middleware before CDS
cds.on('bootstrap', (app) => {
  // File upload route
  app.post('/upload-pdf', upload.single('pdf'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No PDF file provided'
        });
      }

      // Basic file validation
      if (req.file.mimetype !== 'application/pdf') {
        return res.status(400).json({
          success: false,
          message: 'File must be a PDF'
        });
      }

      if (req.file.size > 10 * 1024 * 1024) {
        return res.status(400).json({
          success: false,
          message: 'File size must be less than 10MB'
        });
      }

      console.log(`PDF uploaded: ${req.file.filename}`);

      // Automatically process the PDF after upload
      try {
        const filePath = req.file.path;
        const extractedData = await pdfProcessor.extractTextFromPDF(filePath);

        if (extractedData.success) {
          // Store extracted content in metadata
          await pdfStorage.storePDFContent(req.file.filename, extractedData);
          console.log(`PDF processed successfully: ${req.file.filename}`);
          
          res.json({
            success: true,
            fileName: req.file.filename,
            message: `PDF uploaded and processed successfully. ${extractedData.wordCount} words extracted.`,
            wordCount: extractedData.wordCount,
            timestamp: new Date().toISOString()
          });
        } else {
          // Store error in metadata
          await pdfStorage.storePDFContent(req.file.filename, extractedData);
          console.error(`PDF processing failed: ${extractedData.error}`);
          
          res.json({
            success: true,
            fileName: req.file.filename,
            message: `PDF uploaded but processing failed: ${extractedData.error}`,
            timestamp: new Date().toISOString()
          });
        }
      } catch (processingError) {
        console.error('PDF processing error:', processingError);
        
        // Store basic metadata even if processing fails
        await pdfStorage.storePDFContent(req.file.filename, {
          success: false,
          error: processingError.message,
          text: '',
          wordCount: 0,
          pages: 0
        });
        
        res.json({
          success: true,
          fileName: req.file.filename,
          message: `PDF uploaded but processing failed: ${processingError.message}`,
          timestamp: new Date().toISOString()
        });
      }

    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({
        success: false,
        message: `Upload failed: ${error.message}`
      });
    }
  });
});
