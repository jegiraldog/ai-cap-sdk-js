const fs = require('fs-extra');
const path = require('path');
const pdfParse = require('pdf-parse');

/**
 * PDF Processor Module
 * Handles PDF text extraction and processing
 */
class PDFProcessor {
  constructor() {
    this.uploadsDir = path.join(__dirname, 'uploads');
    this.ensureUploadsDir();
  }

  /**
   * Ensure uploads directory exists
   */
  async ensureUploadsDir() {
    try {
      await fs.ensureDir(this.uploadsDir);
    } catch (error) {
      console.error('Error creating uploads directory:', error);
    }
  }

  /**
   * Extract text from PDF file
   * @param {string} filePath - Path to the PDF file
   * @returns {Promise<Object>} Extracted text and metadata
   */
  async extractTextFromPDF(filePath) {
    try {
      const dataBuffer = await fs.readFile(filePath);
      const data = await pdfParse(dataBuffer);
      
      return {
        success: true,
        text: data.text,
        pages: data.numpages,
        info: data.info,
        wordCount: this.countWords(data.text),
        metadata: {
          title: data.info?.Title || 'Unknown',
          author: data.info?.Author || 'Unknown',
          subject: data.info?.Subject || '',
          creator: data.info?.Creator || 'Unknown'
        }
      };
    } catch (error) {
      console.error('Error extracting text from PDF:', error);
      return {
        success: false,
        error: error.message,
        text: '',
        pages: 0,
        wordCount: 0
      };
    }
  }

  /**
   * Extract text from PDF base64 string
   * @param {string} base64String - Base64 encoded PDF content
   * @returns {Promise<Object>} Extracted text and metadata
   */
  async extractTextFromBase64(base64String) {
    try {
      // Validate base64 string
      if (!base64String || typeof base64String !== 'string') {
        throw new Error('Invalid base64 string provided');
      }

      // Remove data URL prefix if present (e.g., "data:application/pdf;base64,")
      const cleanBase64 = base64String.replace(/^data:application\/pdf;base64,/, '');
      
      // Validate base64 format
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleanBase64)) {
        throw new Error('Invalid base64 format');
      }

      // Convert base64 to buffer
      const dataBuffer = Buffer.from(cleanBase64, 'base64');
      
      // Validate minimum PDF size (PDF header is typically at least 100 bytes)
      if (dataBuffer.length < 100) {
        throw new Error('PDF data too small to be valid');
      }

      // Validate PDF header
      const pdfHeader = dataBuffer.toString('ascii', 0, 4);
      if (pdfHeader !== '%PDF') {
        throw new Error('Invalid PDF format - missing PDF header');
      }

      // Extract text using pdf-parse
      const data = await pdfParse(dataBuffer);
      
      return {
        success: true,
        text: data.text,
        pages: data.numpages,
        info: data.info,
        wordCount: this.countWords(data.text),
        metadata: {
          title: data.info?.Title || 'Unknown',
          author: data.info?.Author || 'Unknown',
          subject: data.info?.Subject || '',
          creator: data.info?.Creator || 'Unknown'
        },
        source: 'base64'
      };
    } catch (error) {
      console.error('Error extracting text from PDF base64:', error);
      return {
        success: false,
        error: error.message,
        text: '',
        pages: 0,
        wordCount: 0,
        source: 'base64'
      };
    }
  }

  /**
   * Count words in text
   * @param {string} text - Text to count words in
   * @returns {number} Word count
   */
  countWords(text) {
    if (!text || typeof text !== 'string') return 0;
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Generate summary of text using simple extraction
   * @param {string} text - Text to summarize
   * @param {number} maxSentences - Maximum sentences in summary
   * @returns {string} Summary
   */
  generateSimpleSummary(text, maxSentences = 3) {
    if (!text || typeof text !== 'string') return '';
    
    // Split into sentences
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
    
    if (sentences.length <= maxSentences) {
      return sentences.join('. ').trim() + '.';
    }
    
    // Take first, middle, and last sentences for a basic summary
    const summary = [
      sentences[0],
      sentences[Math.floor(sentences.length / 2)],
      sentences[sentences.length - 1]
    ].join('. ').trim() + '.';
    
    return summary;
  }

  /**
   * Validate PDF file
   * @param {Object} file - Multer file object
   * @returns {Object} Validation result
   */
  validatePDFFile(file) {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedMimeTypes = ['application/pdf'];
    
    if (!file) {
      return { valid: false, error: 'No file provided' };
    }
    
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return { valid: false, error: 'File must be a PDF' };
    }
    
    if (file.size > maxSize) {
      return { valid: false, error: 'File size must be less than 10MB' };
    }
    
    return { valid: true };
  }

  /**
   * Get file path for uploaded PDF
   * @param {string} fileName - Name of the file
   * @returns {string} Full file path
   */
  getFilePath(fileName) {
    return path.join(this.uploadsDir, fileName);
  }

  /**
   * Check if file exists
   * @param {string} fileName - Name of the file
   * @returns {Promise<boolean>} Whether file exists
   */
  async fileExists(fileName) {
    try {
      const filePath = this.getFilePath(fileName);
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Delete PDF file
   * @param {string} fileName - Name of the file to delete
   * @returns {Promise<boolean>} Success status
   */
  async deletePDF(fileName) {
    try {
      const filePath = this.getFilePath(fileName);
      await fs.remove(filePath);
      return true;
    } catch (error) {
      console.error('Error deleting PDF:', error);
      return false;
    }
  }

  /**
   * Get file stats
   * @param {string} fileName - Name of the file
   * @returns {Promise<Object>} File statistics
   */
  async getFileStats(fileName) {
    try {
      const filePath = this.getFilePath(fileName);
      const stats = await fs.stat(filePath);
      return {
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime
      };
    } catch (error) {
      console.error('Error getting file stats:', error);
      return null;
    }
  }
}

module.exports = PDFProcessor;
