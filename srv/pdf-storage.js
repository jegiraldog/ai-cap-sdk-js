const fs = require('fs-extra');
const path = require('path');

/**
 * PDF Storage Module
 * Handles temporary storage of PDF content and metadata
 */
class PDFStorage {
  constructor() {
    this.storageDir = path.join(__dirname, 'uploads');
    this.metadataFile = path.join(this.storageDir, 'pdf-metadata.json');
    this.contentCache = new Map(); // In-memory cache for extracted content
    this.initStorage();
  }

  /**
   * Initialize storage system
   */
  async initStorage() {
    try {
      await fs.ensureDir(this.storageDir);
      await this.loadMetadata();
    } catch (error) {
      console.error('Error initializing PDF storage:', error);
    }
  }

  /**
   * Load metadata from file
   */
  async loadMetadata() {
    try {
      if (await fs.pathExists(this.metadataFile)) {
        const data = await fs.readJson(this.metadataFile);
        this.metadata = data || {};
      } else {
        this.metadata = {};
      }
    } catch (error) {
      console.error('Error loading metadata:', error);
      this.metadata = {};
    }
  }

  /**
   * Save metadata to file
   */
  async saveMetadata() {
    try {
      await fs.writeJson(this.metadataFile, this.metadata, { spaces: 2 });
    } catch (error) {
      console.error('Error saving metadata:', error);
    }
  }

  /**
   * Store PDF content and metadata
   * @param {string} fileName - Name of the PDF file
   * @param {Object} extractedData - Extracted PDF data
   * @returns {Promise<boolean>} Success status
   */
  async storePDFContent(fileName, extractedData) {
    try {
      const timestamp = new Date().toISOString();
      
      // Store in memory cache
      this.contentCache.set(fileName, {
        text: extractedData.text,
        extractedAt: timestamp,
        wordCount: extractedData.wordCount
      });

      // Store metadata including text content
      this.metadata[fileName] = {
        fileName: fileName,
        uploadDate: timestamp,
        status: extractedData.success ? 'processed' : 'error',
        wordCount: extractedData.wordCount || 0,
        pages: extractedData.pages || 0,
        metadata: extractedData.metadata || {},
        error: extractedData.error || null,
        text: extractedData.text || '' // Store text content in metadata file
      };

      await this.saveMetadata();
      return true;
    } catch (error) {
      console.error('Error storing PDF content:', error);
      return false;
    }
  }

  /**
   * Get PDF content from cache or metadata
   * @param {string} fileName - Name of the PDF file
   * @returns {Object|null} PDF content or null if not found
   */
  getPDFContent(fileName) {
    // First try to get from memory cache
    let content = this.contentCache.get(fileName);
    
    // If not in cache, try to get from persisted metadata
    if (!content && this.metadata[fileName] && this.metadata[fileName].text) {
      const metadata = this.metadata[fileName];
      content = {
        text: metadata.text,
        extractedAt: metadata.uploadDate,
        wordCount: metadata.wordCount
      };
      
      // Store back in cache for future use
      this.contentCache.set(fileName, content);
    }
    
    return content || null;
  }

  /**
   * Get PDF metadata
   * @param {string} fileName - Name of the PDF file
   * @returns {Object|null} PDF metadata or null if not found
   */
  getPDFMetadata(fileName) {
    return this.metadata[fileName] || null;
  }

  /**
   * Get all uploaded PDFs metadata
   * @returns {Array} Array of PDF metadata
   */
  getAllPDFs() {
    return Object.values(this.metadata).map(pdf => ({
      fileName: pdf.fileName,
      uploadDate: pdf.uploadDate,
      status: pdf.status,
      wordCount: pdf.wordCount,
      pages: pdf.pages
    }));
  }

  /**
   * Check if PDF is stored
   * @param {string} fileName - Name of the PDF file
   * @returns {boolean} Whether PDF is stored
   */
  hasPDF(fileName) {
    return this.contentCache.has(fileName) && this.metadata[fileName];
  }

  /**
   * Remove PDF from storage
   * @param {string} fileName - Name of the PDF file
   * @returns {Promise<boolean>} Success status
   */
  async removePDF(fileName) {
    try {
      // Remove from cache
      this.contentCache.delete(fileName);
      
      // Remove from metadata
      delete this.metadata[fileName];
      
      await this.saveMetadata();
      return true;
    } catch (error) {
      console.error('Error removing PDF from storage:', error);
      return false;
    }
  }

  /**
   * Clear all stored PDFs
   * @returns {Promise<boolean>} Success status
   */
  async clearAll() {
    try {
      this.contentCache.clear();
      this.metadata = {};
      await this.saveMetadata();
      return true;
    } catch (error) {
      console.error('Error clearing all PDFs:', error);
      return false;
    }
  }

  /**
   * Get storage statistics
   * @returns {Object} Storage statistics
   */
  getStorageStats() {
    const pdfs = Object.values(this.metadata);
    return {
      totalPDFs: pdfs.length,
      processedPDFs: pdfs.filter(pdf => pdf.status === 'processed').length,
      errorPDFs: pdfs.filter(pdf => pdf.status === 'error').length,
      totalWords: pdfs.reduce((sum, pdf) => sum + (pdf.wordCount || 0), 0),
      cacheSize: this.contentCache.size
    };
  }

  /**
   * Cleanup old PDFs (older than specified days)
   * @param {number} days - Number of days to keep PDFs
   * @returns {Promise<number>} Number of PDFs cleaned up
   */
  async cleanupOldPDFs(days = 7) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      
      let cleanedCount = 0;
      const toRemove = [];

      for (const [fileName, metadata] of Object.entries(this.metadata)) {
        const uploadDate = new Date(metadata.uploadDate);
        if (uploadDate < cutoffDate) {
          toRemove.push(fileName);
        }
      }

      for (const fileName of toRemove) {
        await this.removePDF(fileName);
        cleanedCount++;
      }

      return cleanedCount;
    } catch (error) {
      console.error('Error cleaning up old PDFs:', error);
      return 0;
    }
  }

  /**
   * Search PDFs by content
   * @param {string} searchTerm - Term to search for
   * @returns {Array} Array of matching PDFs
   */
  searchPDFs(searchTerm) {
    if (!searchTerm || typeof searchTerm !== 'string') return [];
    
    const results = [];
    const lowerSearchTerm = searchTerm.toLowerCase();

    for (const [fileName, content] of this.contentCache.entries()) {
      if (content.text && content.text.toLowerCase().includes(lowerSearchTerm)) {
        const metadata = this.metadata[fileName];
        results.push({
          fileName: fileName,
          uploadDate: metadata?.uploadDate,
          wordCount: metadata?.wordCount,
          excerpt: this.getExcerpt(content.text, searchTerm)
        });
      }
    }

    return results;
  }

  /**
   * Get excerpt around search term
   * @param {string} text - Full text
   * @param {string} searchTerm - Search term
   * @param {number} contextLength - Length of context around term
   * @returns {string} Excerpt with context
   */
  getExcerpt(text, searchTerm, contextLength = 100) {
    const lowerText = text.toLowerCase();
    const lowerSearchTerm = searchTerm.toLowerCase();
    const index = lowerText.indexOf(lowerSearchTerm);
    
    if (index === -1) return '';
    
    const start = Math.max(0, index - contextLength);
    const end = Math.min(text.length, index + searchTerm.length + contextLength);
    
    let excerpt = text.substring(start, end);
    
    if (start > 0) excerpt = '...' + excerpt;
    if (end < text.length) excerpt = excerpt + '...';
    
    return excerpt;
  }
}

module.exports = PDFStorage;
