const { OrchestrationClient } = require('@sap-ai-sdk/orchestration');
const multer = require('multer');
const path = require('path');
const PDFProcessor = require('./pdf-processor');
const PDFStorage = require('./pdf-storage');

/**
 * AI Service using SAP AI SDK for Orchestration with PDF Processing
 * Based on: https://sap.github.io/ai-sdk/docs/js/getting-started
 */
module.exports = async (srv) => {
  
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
  
  // Initialize orchestration client with GPT-4o model and advanced parameters
  const orchestrationClient = new OrchestrationClient({
    llm: {
      model_name: 'gpt-4o',
      model_params: {
        temperature: 0.7,        // Controla creatividad (0-2): 0=determinístico, 2=muy creativo
        max_tokens: 1000,        // Límite máximo de tokens en la respuesta
        top_p: 0.9,             // Nucleus sampling: controla diversidad de vocabulario
        frequency_penalty: 0.0,  // Penaliza repetición de tokens (-2 a 2)
        presence_penalty: 0.0    // Penaliza repetición de temas (-2 a 2)
      }
    },
    templating: {
      template: [
        { 
          role: 'system', 
          content: 'You are a helpful AI assistant specialized in providing clear, accurate, and helpful responses. You have expertise in technology, business, and general knowledge.' 
        },
        { 
          role: 'user', 
          content: '{{?question}}' 
        }
      ]
    }
  });

  // Define AI chat completion endpoint
  srv.on('askQuestion', async (req) => {
    try {
      const { question } = req.data;
      
      if (!question) {
        req.error(400, 'Question parameter is required');
        return;
      }

      console.log(`Processing AI request: ${question}`);

      // Send request to AI Core via Orchestration
      const response = await orchestrationClient.chatCompletion({
        inputParams: {
          question: question
        }
      });

      const aiResponse = response.getContent();
      console.log(`AI Response: ${aiResponse}`);

      return {
        question: question,
        answer: aiResponse,
        model: 'gpt-4o',
        model_params: {
          temperature: 0.7,
          max_tokens: 1000,
          top_p: 0.9
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('AI Service Error:', error);
      req.error(500, `AI processing failed: ${error.message}`);
    }
  });

  // Health check endpoint
  srv.on('healthCheck', async (req) => {
    return {
      status: 'healthy',
      service: 'AI Orchestration Service',
      timestamp: new Date().toISOString()
    };
  });

  // PDF Processing Endpoints
  
  // Upload PDF endpoint
  srv.on('uploadPDF', async (req) => {
    try {
      // This endpoint will be handled by Express middleware
      // The actual upload logic will be in the Express route
      return {
        success: false,
        fileName: '',
        message: 'Use POST /upload-pdf endpoint for file uploads',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Upload PDF Error:', error);
      req.error(500, `Upload failed: ${error.message}`);
    }
  });

  // Process PDF endpoint
  srv.on('processPDF', async (req) => {
    try {
      const { fileName } = req.data;
      
      if (!fileName) {
        req.error(400, 'fileName parameter is required');
        return;
      }

      console.log(`Processing PDF: ${fileName}`);

      // Check if file exists
      if (!await pdfProcessor.fileExists(fileName)) {
        req.error(404, 'PDF file not found');
        return;
      }

      // Extract text from PDF
      const filePath = pdfProcessor.getFilePath(fileName);
      const extractedData = await pdfProcessor.extractTextFromPDF(filePath);

      if (!extractedData.success) {
        req.error(500, `PDF processing failed: ${extractedData.error}`);
        return;
      }

      // Store extracted content
      await pdfStorage.storePDFContent(fileName, extractedData);

      // Generate simple summary
      const summary = pdfProcessor.generateSimpleSummary(extractedData.text);

      return {
        fileName: fileName,
        extractedText: extractedData.text.substring(0, 1000) + '...', // Truncate for response
        wordCount: extractedData.wordCount,
        summary: summary,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Process PDF Error:', error);
      req.error(500, `PDF processing failed: ${error.message}`);
    }
  });

  // Ask about PDF endpoint
  srv.on('askAboutPDF', async (req) => {
    try {
      const { question, fileName } = req.data;
      
      if (!question || !fileName) {
        req.error(400, 'question and fileName parameters are required');
        return;
      }

      console.log(`Processing PDF question: ${question} for file: ${fileName}`);

      // Get PDF content from storage
      const pdfContent = pdfStorage.getPDFContent(fileName);
      if (!pdfContent) {
        req.error(404, 'PDF content not found. Please process the PDF first.');
        return;
      }

      // Create specialized orchestration client for PDF analysis
      const pdfOrchestrationClient = new OrchestrationClient({
        llm: {
          model_name: 'gpt-4o',
          model_params: {
            temperature: 0.1,        // Low temperature for precise answers
            max_tokens: 1500,        // More tokens for detailed responses
            top_p: 0.8,             // Focused responses
            frequency_penalty: 0.0,
            presence_penalty: 0.0
          }
        },
        templating: {
          template: [
            { 
              role: 'system', 
              content: `Eres un experto analista de documentos. Tu tarea es responder preguntas basándote únicamente en el contenido del PDF proporcionado.

Reglas importantes:
- Solo usa información del documento proporcionado
- Si la información no está en el PDF, indica claramente que no se encuentra
- Proporciona respuestas precisas y estructuradas
- Cita partes relevantes del documento cuando sea posible
- Responde en español` 
            },
            { 
              role: 'user', 
              content: `Contenido del PDF "${fileName}":

{{?pdfContent}}

Pregunta: {{?question}}` 
            }
          ]
        }
      });

      // Send request to AI Core with PDF context
      const response = await pdfOrchestrationClient.chatCompletion({
        inputParams: {
          pdfContent: pdfContent.text,
          question: question
        }
      });

      const aiResponse = response.getContent();
      console.log(`PDF AI Response: ${aiResponse}`);

      return {
        question: question,
        answer: aiResponse,
        sourceDocument: fileName,
        model: 'gpt-4o',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Ask About PDF Error:', error);
      req.error(500, `PDF question processing failed: ${error.message}`);
    }
  });

  // List uploaded PDFs endpoint
  srv.on('listUploadedPDFs', async (req) => {
    try {
      const pdfs = pdfStorage.getAllPDFs();
      return pdfs;
    } catch (error) {
      console.error('List PDFs Error:', error);
      req.error(500, `Failed to list PDFs: ${error.message}`);
    }
  });

  // Add Express middleware for file upload
  const express = require('express');
  const app = express();
  
  // File upload route
  app.post('/upload-pdf', upload.single('pdf'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No PDF file provided'
        });
      }

      const validation = pdfProcessor.validatePDFFile(req.file);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          message: validation.error
        });
      }

      console.log(`PDF uploaded: ${req.file.filename}`);

      res.json({
        success: true,
        fileName: req.file.filename,
        message: 'PDF uploaded successfully. Use processPDF to extract content.',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({
        success: false,
        message: `Upload failed: ${error.message}`
      });
    }
  });

  // Mount Express app
  srv.app = app;

};
