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

// Wait for PDFStorage to initialize
let pdfStorageReady = false;
pdfStorage.initStorage().then(() => {
  pdfStorageReady = true;
  console.log('PDFStorage initialized successfully');
}).catch(error => {
  console.error('Failed to initialize PDFStorage:', error);
});

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, 'uploads'));
  },
  filename: (req, file, cb) => {
    const originalName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    
    // If PDFStorage is not ready, just create new filename
    if (!pdfStorageReady) {
      const timestamp = Date.now();
      cb(null, `${timestamp}_${originalName}`);
      return;
    }
    
    try {
      // Check if file with same original name already exists
      const existingFiles = pdfStorage.getAllPDFs();
      const duplicateFile = existingFiles.find(pdf => 
        pdf.fileName.includes(originalName)
      );
      
      if (duplicateFile) {
        // Use existing filename to avoid duplicates
        cb(null, duplicateFile.fileName);
      } else {
        // Create new filename with timestamp
        const timestamp = Date.now();
        cb(null, `${timestamp}_${originalName}`);
      }
    } catch (error) {
      console.error('Error checking for duplicates:', error);
      // Fallback to creating new filename
      const timestamp = Date.now();
      cb(null, `${timestamp}_${originalName}`);
    }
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

      // Check if this is a duplicate file (already exists in metadata)
      const existingPDF = pdfStorage.getPDFMetadata(req.file.filename);
      
      if (existingPDF) {
        // File already exists, return existing metadata
        console.log(`Duplicate file detected: ${req.file.filename}, returning existing data`);
        
        res.json({
          success: true,
          fileName: req.file.filename,
          message: `PDF already exists and was processed previously. ${existingPDF.wordCount} words available.`,
          wordCount: existingPDF.wordCount,
          timestamp: existingPDF.uploadDate,
          isDuplicate: true
        });
        return;
      }

      // Process PDF asynchronously to avoid blocking the response
      setImmediate(async () => {
        try {
          const filePath = req.file.path;
          const extractedData = await pdfProcessor.extractTextFromPDF(filePath);

          if (extractedData.success) {
            // Store extracted content in metadata
            await pdfStorage.storePDFContent(req.file.filename, extractedData);
            console.log(`PDF processed successfully: ${req.file.filename}`);
          } else {
            // Store error in metadata
            await pdfStorage.storePDFContent(req.file.filename, extractedData);
            console.error(`PDF processing failed: ${extractedData.error}`);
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
        }
      });

      // Send immediate response without waiting for processing
      res.json({
        success: true,
        fileName: req.file.filename,
        message: `PDF uploaded successfully. Processing in background...`,
        timestamp: new Date().toISOString(),
        isDuplicate: false,
        processing: true
      });

    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({
        success: false,
        message: `Upload failed: ${error.message}`
      });
    }
  });
});
