const pdf = require('pdf-parse');
const fs = require('fs');

class PDFExtractionService {
  static async extractTextFromPDF(filePath) {
    try {
      console.log(`📄 Extracting text from PDF: ${filePath}`);
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdf(dataBuffer);
      
      console.log(`✅ Successfully extracted text from ${data.numpages} pages`);
      
      // Extract text with page information
      const pages = this.extractTextWithPages(data);
      
      return {
        success: true,
        text: data.text,
        numPages: data.numpages,
        pages: pages,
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

  static extractTextWithPages(data) {
    const pages = [];
    
    // This is a simplified approach - in a real implementation, 
    // you might want to use a more sophisticated PDF parsing library
    // that provides per-page text extraction
    
    // Split text by pages (approximate)
    const textPerPage = this.splitTextByPages(data.text, data.numpages);
    
    for (let i = 0; i < data.numpages; i++) {
      pages.push({
        pageNumber: i + 1,
        text: textPerPage[i] || '',
        lines: this.splitTextIntoLines(textPerPage[i] || '')
      });
    }
    
    return pages;
  }

  static splitTextByPages(text, numPages) {
    // This is an approximation - real PDF parsing would be more accurate
    const words = text.split(/\s+/);
    const wordsPerPage = Math.ceil(words.length / numPages);
    const pages = [];
    
    for (let i = 0; i < numPages; i++) {
      const start = i * wordsPerPage;
      const end = Math.min(start + wordsPerPage, words.length);
      pages.push(words.slice(start, end).join(' '));
    }
    
    return pages;
  }

  static splitTextIntoLines(text) {
    return text.split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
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

  // New method to search for text in PDF with page context
  static searchInPDF(pages, query) {
    const results = [];
    const queryWords = query.toLowerCase().split(/\s+/).filter(word => word.length > 2);
    
    pages.forEach(page => {
      const pageText = page.text.toLowerCase();
      let relevanceScore = 0;
      let foundLines = [];
      
      // Check each line for matches
      page.lines.forEach((line, lineIndex) => {
        const lineLower = line.toLowerCase();
        let lineScore = 0;
        
        queryWords.forEach(word => {
          if (lineLower.includes(word)) {
            lineScore += word.length; // Longer words get more weight
          }
        });
        
        if (lineScore > 0) {
          foundLines.push({
            lineNumber: lineIndex + 1,
            text: line,
            score: lineScore
          });
          relevanceScore += lineScore;
        }
      });
      
      if (relevanceScore > 0) {
        results.push({
          pageNumber: page.pageNumber,
          relevanceScore: relevanceScore,
          matchingLines: foundLines.sort((a, b) => b.score - a.score).slice(0, 3), // Top 3 matching lines
          pagePreview: page.text.substring(0, 200) + '...'
        });
      }
    });
    
    // Sort by relevance score
    return results.sort((a, b) => b.relevanceScore - a.relevanceScore);
  }
}

module.exports = PDFExtractionService;