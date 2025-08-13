using { managed } from '@sap/cds/common';

service AIService {
  
  // AI Question-Answer Action with Advanced LLM Parameters
  action askQuestion(question: String(1000)) returns {
    question: String;
    answer: String;
    model: String;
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
  
  action askAboutPDF(question: String(1000), fileName: String(255)) returns {
    question: String;
    answer: String;
    sourceDocument: String;
    model: String;
    timestamp: String;
  };
  
  action listUploadedPDFs() returns array of {
    fileName: String;
    uploadDate: String;
    status: String;
    wordCount: Integer;
  };
  
}
