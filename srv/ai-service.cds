using { managed } from '@sap/cds/common';

@requires: 'any'
service AIService {
  
  // Get Available Models from SAP AI Core (Read-only entity)
  @readonly entity getAvailableModels {
    key id: String;
    name: String;
    modelName: String;
    modelVersion: String;
    status: String;
    deploymentId: String;
    configName: String;
    scenarioId: String;
    createdAt: String;
    url: String;
  }

  // AI Question-Answer Action with Dynamic Model Selection
  action askQuestion(question: String(1000), selectedModel: String(255)) returns {
    question: String;
    answer: String;
    model: String;
    deploymentId: String;
    model_params: {
      temperature: Double;
      max_tokens: Integer;
      top_p: Double;
    };
    timestamp: String;
  };
  
  // Health Check Action
  action healthCheck() returns {
    status: String;
    service: String;
    timestamp: String;
  };
  
  // PDF Processing Actions
  action uploadPDF() returns {
    success: Boolean;
    fileName: String;
    message: String;
    timestamp: String;
  };
  
  action processPDF(fileName: String(255)) returns {
    fileName: String;
    extractedText: String;
    wordCount: Integer;
    summary: String;
    timestamp: String;
  };
  
  action askAboutPDF(question: String(1000), fileName: String(255), selectedModel: String(255), pdfBase64: String) returns {
    question: String;
    answer: String;
    sourceDocument: String;
    model: String;
    deploymentId: String;
    timestamp: String;
  };
  
  action listUploadedPDFs() returns array of {
    fileName: String;
    uploadDate: String;
    status: String;
    wordCount: Integer;
  };
  
}
