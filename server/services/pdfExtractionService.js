const pdf = require('pdf-parse');
const fs = require('fs');

class PDFExtractionService {
  static async extractTextFromPDF(filePath) {
    try {
      console.log(`📄 Extracting text from PDF: ${filePath}`);
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdf(dataBuffer);
      
      console.log(`✅ Successfully extracted ${data.text.length} characters from ${data.numpages} pages`);
      
      return {
        success: true,
        text: data.text,
        numPages: data.numpages,
        metadata: data.info
      };
    } catch (error) {
      console.error('PDF extraction error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  static cleanText(text) {
    // Remove extra whitespace and clean up the text
    return text
      .replace(/\n+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 4000); // Limit context length for AI
  }

  static extractKeyTopics(text) {
    // Simple topic extraction (can be enhanced)
    const sentences = text.split('.');
    const keySentences = sentences
      .filter(sentence => sentence.length > 20 && sentence.length < 200)
      .slice(0, 10);
    
    return keySentences;
  }
}

module.exports = PDFExtractionService;