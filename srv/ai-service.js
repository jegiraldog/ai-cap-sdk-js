const { OrchestrationClient } = require('@sap-ai-sdk/orchestration');
const { DeploymentApi, ConfigurationApi } = require('@sap-ai-sdk/ai-api');
const PDFProcessor = require('./pdf-processor');
const PDFStorage = require('./pdf-storage');

/**
 * Configure AI Core credentials from VCAP_SERVICES for Cloud Foundry deployment
 */
function configureCloudFoundryCredentials() {
  if (process.env.VCAP_SERVICES) {
    try {
      const vcapServices = JSON.parse(process.env.VCAP_SERVICES);
      
      if (vcapServices.aicore) {
        const aiCoreService = vcapServices.aicore[0]?.credentials;
        
        if (aiCoreService) {
          // Configure environment variables that the SAP AI SDK expects
          process.env.AICORE_CLIENT_ID = aiCoreService.clientid;
          process.env.AICORE_CLIENT_SECRET = aiCoreService.clientsecret;
          process.env.AICORE_AUTH_URL = aiCoreService.url;
          process.env.AICORE_API_URL = aiCoreService.serviceurls.AI_API_URL;
          
          // Set default resource group if not already configured
          if (!process.env.AICORE_RESOURCE_GROUP) {
            process.env.AICORE_RESOURCE_GROUP = 'default';
          }
          
          console.log('✅ AI Core credentials configured from VCAP_SERVICES');
        } else {
          console.error('❌ AI Core service found but no credentials available');
        }
      } else {
        console.error('❌ No aicore service found in VCAP_SERVICES');
      }
    } catch (error) {
      console.error('❌ Error parsing VCAP_SERVICES JSON:', error.message);
    }
  }
}

// Configure credentials for Cloud Foundry deployment
configureCloudFoundryCredentials();

/**
 * AI Service using SAP AI SDK for Orchestration with PDF Processing
 * Uses real deployments from SAP AI Core - NO hardcoded models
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

  // Get Available Models endpoint
  srv.on('getAvailableModels', async (req) => {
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

  // Ask about PDF endpoint with dynamic model selection
  srv.on('askAboutPDF', async (req) => {
    try {
      const { question, fileName, selectedModel } = req.data;
      
      if (!question || !fileName) {
        req.error(400, 'question and fileName parameters are required');
        return;
      }

      console.log(`Processing PDF question: ${question} for file: ${fileName} with model: ${selectedModel || 'default'}`);

      // Get PDF content from storage
      const pdfContent = pdfStorage.getPDFContent(fileName);
      if (!pdfContent) {
        req.error(404, 'PDF content not found. Please process the PDF first.');
        return;
      }

      let response, aiResponse, modelUsed;

      if (selectedModel) {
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
        // Fallback: use createOrchestrationClient for PDF analysis
        const pdfOrchestrationClient = createOrchestrationClient('gpt-4o', 'pdf');

        response = await pdfOrchestrationClient.chatCompletion({
          inputParams: {
            fileName: fileName,
            pdfContent: pdfContent.text,
            question: question
          }
        });
        
        aiResponse = response.getContent();
        modelUsed = 'gpt-4o';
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
