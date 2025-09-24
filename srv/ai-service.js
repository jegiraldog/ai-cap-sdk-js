const { OrchestrationClient } = require('@sap-ai-sdk/orchestration');
const { DeploymentApi, ConfigurationApi } = require('@sap-ai-sdk/ai-api');
const PDFProcessor = require('./pdf-processor');
const PDFStorage = require('./pdf-storage');

/**
 * AI Service using SAP AI SDK for Orchestration with PDF Processing
 * Uses real deployments from SAP AI Core - NO hardcoded models
 * Credentials are automatically loaded from default-env.json by CF
 */
module.exports = async (srv) => {
  
  // Initialize PDF processing modules
  const pdfProcessor = new PDFProcessor();
  const pdfStorage = new PDFStorage();
  
  // Cache for available deployments from SAP AI Core
  let availableDeployments = [];
  let deploymentsCache = null;
  let cacheTimestamp = 0;
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  const RESOURCE_GROUP = process.env.AICORE_RESOURCE_GROUP || 'default';

  // Function to get real available deployments from SAP AI Core
  async function getRealAvailableDeployments() {
    try {
      console.log('🔍 Fetching available deployments from SAP AI Core...');
      
      // Get all RUNNING deployments
      const response = await DeploymentApi.deploymentQuery(
        { status: 'RUNNING' },
        { 'AI-Resource-Group': RESOURCE_GROUP }
      ).execute();
      
      const deployments = response.resources || [];
      console.log(`Found ${deployments.length} RUNNING deployments`);
      
      const availableModels = [];
      
      // Process each deployment to extract model information
      for (const deployment of deployments) {
        try {
          // Get configuration details to extract model name
          const config = await ConfigurationApi.configurationGet(
            deployment.configurationId,
            { 'AI-Resource-Group': RESOURCE_GROUP }
          ).execute();
          
          // Extract scenario ID
          const scenarioId = config.scenarioId || deployment.scenarioId || 'foundation-models';
          
          // Filter: Only include foundation-models scenario
          if (scenarioId !== 'foundation-models') {
            continue;
          }
          
          // Extract model parameters
          const params = Object.fromEntries(
            (config.parameterBindings || []).map(p => [p.key, p.value])
          );
          
          const modelName = params.modelName || config.name || deployment.configurationId;
          const modelVersion = params.modelVersion || 'latest';
          
          availableModels.push({
            id: deployment.id,
            name: modelName,
            modelName: modelName,
            modelVersion: modelVersion,
            status: 'RUNNING',
            deploymentId: deployment.id,
            configName: config.name,
            scenarioId: scenarioId,
            createdAt: deployment.createdAt,
            url: deployment.url
          });
          
        } catch (error) {
          console.log(`❌ Error processing deployment ${deployment.id}: ${error.message}`);
        }
      }
      
      console.log(`🎉 Found ${availableModels.length} available models in SAP AI Core`);
      return availableModels;

    } catch (error) {
      console.error('❌ Error fetching deployments from SAP AI Core:', error.message);
      
      // Check if it's an authentication error
      if (error.status === 401 || error.code === 401 || (error.response && error.response.status === 401)) {
        console.error('🔍 AUTHENTICATION ERROR: AI Core credentials are not working properly');
      }
      
      throw error;
    }
  }

  // Function to create OrchestrationClient dynamically based on deployment
  function createOrchestrationClient(deploymentId, taskType = 'general') {
    if (!deploymentId) {
      throw new Error('Deployment ID is required - no default model available');
    }

    // Find deployment info
    const deployment = availableDeployments.find(d => d.id === deploymentId || d.deploymentId === deploymentId);
    if (!deployment) {
      throw new Error(`Deployment ${deploymentId} not found in available deployments`);
    }

    // Generate model parameters based on task type
    const modelParams = getModelParams(deployment.modelName, taskType);
    
    return new OrchestrationClient({
      llm: {
        model_name: deployment.modelName,
        model_params: modelParams
      },
      templating: {
        template: taskType === 'pdf' ? [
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
            content: `Contenido del PDF "{{?fileName}}":

{{?pdfContent}}

Pregunta: {{?question}}` 
          }
        ] : [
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
  }

  // Get model parameters based on model name and task type
  function getModelParams(modelName, taskType = 'general') {
    const lowerName = modelName.toLowerCase();
    
    // Base parameters by model type
    let baseParams;
    if (lowerName.includes('gpt-4o-mini')) {
      baseParams = { temperature: 0.7, max_tokens: 800, top_p: 0.9, frequency_penalty: 0.0, presence_penalty: 0.0 };
    } else if (lowerName.includes('gpt-4')) {
      baseParams = { temperature: 0.7, max_tokens: 1000, top_p: 0.9, frequency_penalty: 0.0, presence_penalty: 0.0 };
    } else if (lowerName.includes('gpt-5')) {
      baseParams = { temperature: 1, max_completion_tokens: 1000, frequency_penalty: 0.0, presence_penalty: 0.0 };
    } else if (lowerName.includes('gpt-3.5')) {
      baseParams = { temperature: 0.8, max_tokens: 800, top_p: 0.9, frequency_penalty: 0.0, presence_penalty: 0.0 };
    } else if (lowerName.includes('claude')) {
      baseParams = { temperature: 0.7, max_tokens: 1000, top_p: 0.9, frequency_penalty: 0.0, presence_penalty: 0.0 };
    } else if (lowerName.includes('gemini')) {
      baseParams = { temperature: 0.7, max_tokens: 1000, top_p: 0.9, frequency_penalty: 0.0, presence_penalty: 0.0 };
    } else {
      // Default parameters
      baseParams = { temperature: 0.7, max_tokens: 800, top_p: 0.9, frequency_penalty: 0.0, presence_penalty: 0.0 };
    }
    
    // Adjust parameters based on task type
    if (taskType === 'pdf') {
      return {
        ...baseParams,
        temperature: 0.1, // Lower temperature for precise PDF analysis
        max_tokens: Math.min(baseParams.max_tokens * 1.5, 2000), // More tokens for detailed responses
        top_p: 0.8 // More focused responses
      };
    }
    
    return baseParams;
  }

  // Get Available Models entity - READ handler
  srv.on('READ', 'getAvailableModels', async (req) => {
    try {
      console.log('Fetching available AI models from SAP AI Core...');
      
      // Check cache first
      const now = Date.now();
      if (deploymentsCache && (now - cacheTimestamp) < CACHE_DURATION) {
        console.log('Returning cached deployments');
        return deploymentsCache;
      }

      // Fetch real deployments from SAP AI Core
      const deployments = await getRealAvailableDeployments();
      
      // Update cache
      deploymentsCache = deployments;
      availableDeployments = deployments;
      cacheTimestamp = now;

      console.log(`Returning ${deployments.length} available models`);
      return deployments;

    } catch (error) {
      console.error('Get Available Models Error:', error);
      req.error(500, `Failed to fetch available models: ${error.message}`);
    }
  });

  // Define AI chat completion endpoint with dynamic model selection
  srv.on('askQuestion', async (req) => {
    try {
      const { question, selectedModel } = req.data;
      
      if (!question) {
        req.error(400, 'Question parameter is required');
        return;
      }

      console.log(`Processing AI request: ${question} with model: ${selectedModel || 'default'}`);

      let response, aiResponse, modelUsed, modelParams;

      if (selectedModel) {
        // Ensure we have deployments loaded
        if (availableDeployments.length === 0) {
          console.log('Loading deployments for model selection...');
          availableDeployments = await getRealAvailableDeployments();
        }
        
        // Use dynamic model selection
        const dynamicClient = createOrchestrationClient(selectedModel, 'general');
        
        // Get deployment info for response
        const deployment = availableDeployments.find(d => d.id === selectedModel || d.deploymentId === selectedModel);
        
        response = await dynamicClient.chatCompletion({
          inputParams: {
            question: question
          }
        });
        
        aiResponse = response.getContent();
        modelUsed = deployment ? deployment.modelName : selectedModel;
        modelParams = deployment ? getModelParams(deployment.modelName, 'general') : {};
        
      } else {
        // Fallback: create a default client if no model is selected
        const fallbackClient = new OrchestrationClient({
          llm: {
            model_name: 'gpt-4o',
            model_params: {
              temperature: 0.7,
              max_tokens: 1000,
              top_p: 0.9,
              frequency_penalty: 0.0,
              presence_penalty: 0.0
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
        
        response = await fallbackClient.chatCompletion({
          inputParams: {
            question: question
          }
        });
        
        aiResponse = response.getContent();
        modelUsed = 'gpt-4o';
        modelParams = {
          temperature: 0.7,
          max_tokens: 1000,
          top_p: 0.9
        };
      }

      console.log(`AI Response: ${aiResponse}`);

      // Return in OData format expected by frontend
      return {
        value: {
          question: question,
          answer: aiResponse,
          model: modelUsed,
          deploymentId: selectedModel || 'default',
          model_params: modelParams,
          timestamp: new Date().toISOString()
        }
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

  // Ask about PDF endpoint with dynamic model selection and base64 support
  srv.on('askAboutPDF', async (req) => {
    try {
      // Extract parameters with fallback handling
      let question = req.data.question;
      let fileName = req.data.fileName;
      let selectedModel = req.data.selectedModel;
      let pdfBase64 = req.data.pdfBase64;
      
      // Handle potential parameter structure issues
      if (!question && req.data.parameters) {
        question = req.data.parameters.question;
        fileName = req.data.parameters.fileName;
        selectedModel = req.data.parameters.selectedModel;
        pdfBase64 = req.data.parameters.pdfBase64;
      }
      
      // Handle URL parameters if they exist
      if (!question && req.query) {
        question = req.query.question;
        fileName = req.query.fileName;
        selectedModel = req.query.selectedModel;
        pdfBase64 = req.query.pdfBase64;
      }
      
      console.log('DEBUG - Extracted parameters:', {
        question: question ? question.substring(0, 50) + '...' : 'MISSING',
        fileName: fileName || 'MISSING',
        selectedModel: selectedModel || 'not provided',
        hasPdfBase64: !!pdfBase64,
        pdfBase64Length: pdfBase64 ? pdfBase64.length : 0,
        reqDataKeys: Object.keys(req.data || {}),
        reqQueryKeys: Object.keys(req.query || {})
      });
      
      // Validate required parameters with more lenient checking
      if (!question || question === null || question === undefined) {
        console.error('Invalid or missing question parameter:', { question, type: typeof question });
        req.error(400, 'question parameter is required');
        return;
      }
      
      // Convert to strings if they aren't already
      question = String(question || '').trim();
      fileName = String(fileName || '').trim();
      
      // Final validation after conversion
      if (question === '') {
        console.error('Question parameter is empty after trimming');
        req.error(400, 'question parameter cannot be empty');
        return;
      }
      
      // Special handling for fileName - allow empty if pdfBase64 is provided
      if (fileName === '' && !pdfBase64) {
        console.error('FileName parameter is empty and no pdfBase64 provided');
        req.error(400, 'fileName parameter is required when pdfBase64 is not provided');
        return;
      }
      
      // Generate temporary fileName if empty but pdfBase64 is provided
      if (fileName === '' && pdfBase64) {
        fileName = `temp_pdf_${Date.now()}.pdf`;
        console.log('Generated temporary fileName for base64 processing:', fileName);
      }

      console.log(`Processing PDF question: ${question} for file: ${fileName} with model: ${selectedModel || 'default'} ${pdfBase64 ? '(using base64)' : '(using storage)'}`);

      let pdfContent;
      let processingMode;

      // Determine processing mode: base64 or storage
      if (pdfBase64) {
        // Mode 1: Process PDF from base64 string
        console.log('Processing PDF from base64 string...');
        processingMode = 'base64';
        
        const extractedData = await pdfProcessor.extractTextFromBase64(pdfBase64);
        
        if (!extractedData.success) {
          req.error(400, `PDF base64 processing failed: ${extractedData.error}`);
          return;
        }
        
        pdfContent = {
          text: extractedData.text,
          wordCount: extractedData.wordCount,
          pages: extractedData.pages,
          source: 'base64'
        };
        
      } else {
        // Mode 2: Get PDF content from storage (original behavior)
        console.log('Getting PDF content from storage...');
        processingMode = 'storage';
        
        pdfContent = pdfStorage.getPDFContent(fileName);
        if (!pdfContent) {
          req.error(404, 'PDF content not found. Please process the PDF first or provide pdfBase64 parameter.');
          return;
        }
        pdfContent.source = 'storage';
      }

      let response, aiResponse, modelUsed;

      if (selectedModel) {
        // Ensure we have deployments loaded (same as askQuestion endpoint)
        if (availableDeployments.length === 0) {
          console.log('Loading deployments for PDF model selection...');
          availableDeployments = await getRealAvailableDeployments();
        }
        
        // Use dynamic model selection for PDF analysis
        const pdfOrchestrationClient = createOrchestrationClient(selectedModel, 'pdf');
        
        // Get deployment info for response
        const deployment = availableDeployments.find(d => d.id === selectedModel || d.deploymentId === selectedModel);
        
        response = await pdfOrchestrationClient.chatCompletion({
          inputParams: {
            fileName: fileName,
            pdfContent: pdfContent.text,
            question: question
          }
        });
        
        aiResponse = response.getContent();
        modelUsed = deployment ? deployment.modelName : selectedModel;
        
      } else {
        // Fallback: ensure we have deployments loaded and use the first available
        if (availableDeployments.length === 0) {
          console.log('Loading deployments for PDF fallback...');
          availableDeployments = await getRealAvailableDeployments();
        }
        
        if (availableDeployments.length === 0) {
          req.error(500, 'No available AI deployments found');
          return;
        }
        
        // Use the first available deployment as fallback
        const fallbackDeployment = availableDeployments[0];
        const pdfOrchestrationClient = createOrchestrationClient(fallbackDeployment.id, 'pdf');

        response = await pdfOrchestrationClient.chatCompletion({
          inputParams: {
            fileName: fileName,
            pdfContent: pdfContent.text,
            question: question
          }
        });
        
        aiResponse = response.getContent();
        modelUsed = fallbackDeployment.modelName;
      }

      console.log(`PDF AI Response: ${aiResponse}`);

      // Return in OData format expected by frontend
      return {
        value: {
          question: question,
          answer: aiResponse,
          sourceDocument: fileName,
          model: modelUsed,
          deploymentId: selectedModel || 'default',
          processingMode: processingMode,
          wordCount: pdfContent.wordCount,
          timestamp: new Date().toISOString()
        }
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

};
