const { OpenAI } = require('openai');
const PDFExtractionService = require('./pdfExtractionService');

// Initialize OpenAI
let openai;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
} else {
  console.log('⚠️ OPENAI_API_KEY not set, using mock responses');
}

class PDFQAService {
  static async answerQuestionFromPDF(pdfPath, question) {
    try {
      // Extract text from PDF with page information
      const extractionResult = await PDFExtractionService.extractTextFromPDF(pdfPath);
      
      if (!extractionResult.success) {
        throw new Error(`PDF extraction failed: ${extractionResult.error}`);
      }

      console.log(`🔍 Searching for answer to: "${question}" in PDF`);

      // First, search for direct matches in the PDF
      const searchResults = PDFExtractionService.searchInPDF(extractionResult.pages, question);
      
      if (openai) {
        // Use AI to generate a comprehensive answer based on PDF content
        return await this.generateAIAnswer(extractionResult, question, searchResults);
      } else {
        // Fallback to simple text matching
        return this.generateSimpleAnswer(extractionResult, question, searchResults);
      }
    } catch (error) {
      console.error('PDF Q&A error:', error);
      return this.generateErrorResponse(question);
    }
  }

  static async generateAIAnswer(extractionResult, question, searchResults) {
    try {
      // Prepare context from search results
      const context = this.buildContextFromSearchResults(searchResults, extractionResult.pages);
      
      const prompt = this.buildQAPrompt(question, context, extractionResult.text);

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: "You are a helpful educational assistant that answers questions based strictly on the provided PDF content. Always cite specific page numbers and be accurate. If the information is not in the PDF, clearly state that."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.3, // Lower temperature for more factual responses
        max_tokens: 500
      });

      const answer = response.choices[0].message.content;
      
      return {
        success: true,
        answer: answer,
        question: question,
        foundInPDF: searchResults.length > 0,
        searchResults: searchResults.slice(0, 3), // Top 3 most relevant results
        source: 'ai-analysis',
        confidence: this.calculateConfidence(searchResults)
      };

    } catch (error) {
      console.error('AI answer generation failed:', error);
      return this.generateSimpleAnswer(extractionResult, question, searchResults);
    }
  }

  static buildQAPrompt(question, context, fullText) {
    return `
Answer the following question based ONLY on the provided PDF content. Be precise and cite specific page numbers.

QUESTION: ${question}

PDF CONTEXT:
${context}

FULL PDF TEXT (for reference):
${fullText.substring(0, 3000)}...

IMPORTANT INSTRUCTIONS:
1. Answer strictly based on the PDF content provided above
2. If the answer is found in the PDF, cite the specific page number(s)
3. If the information is not in the PDF, say "I couldn't find specific information about this in the PDF"
4. Be accurate and don't make up information
5. Keep the answer concise but informative
6. Reference specific concepts, definitions, or explanations from the PDF

Format your response naturally, but include page references like [Page X] where appropriate.
    `;
  }

  static buildContextFromSearchResults(searchResults, pages) {
    if (searchResults.length === 0) {
      return "No specific matches found in the PDF for this question.";
    }

    let context = "Relevant content found in PDF:\n\n";
    
    searchResults.slice(0, 5).forEach(result => {
      context += `[Page ${result.pageNumber}] - Relevance Score: ${result.relevanceScore}\n`;
      context += "Matching lines:\n";
      result.matchingLines.forEach(line => {
        context += `  • Line ${line.lineNumber}: ${line.text}\n`;
      });
      context += `Preview: ${result.pagePreview}\n\n`;
    });

    return context;
  }

  static generateSimpleAnswer(extractionResult, question, searchResults) {
    if (searchResults.length === 0) {
      return {
        success: true,
        answer: `I couldn't find specific information about "${question}" in the PDF. The content appears to focus on other topics.`,
        question: question,
        foundInPDF: false,
        searchResults: [],
        source: 'text-search',
        confidence: 0
      };
    }

    const topResult = searchResults[0];
    const answer = this.buildSimpleAnswerFromResults(question, searchResults);

    return {
      success: true,
      answer: answer,
      question: question,
      foundInPDF: true,
      searchResults: searchResults.slice(0, 3),
      source: 'text-search',
      confidence: this.calculateConfidence(searchResults)
    };
  }

  static buildSimpleAnswerFromResults(question, searchResults) {
    const topResults = searchResults.slice(0, 2);
    let answer = `Based on the PDF content, here's what I found about "${question}":\n\n`;

    topResults.forEach(result => {
      answer += `On Page ${result.pageNumber}, relevant content was found:\n`;
      result.matchingLines.forEach(line => {
        answer += `• ${line.text}\n`;
      });
      answer += '\n';
    });

    answer += "This information was found through text matching. For more detailed analysis, AI-powered processing would be needed.";

    return answer;
  }

  static calculateConfidence(searchResults) {
    if (searchResults.length === 0) return 0;
    
    const maxScore = Math.max(...searchResults.map(r => r.relevanceScore));
    const totalScore = searchResults.reduce((sum, r) => sum + r.relevanceScore, 0);
    
    // Normalize to 0-100 scale
    return Math.min(100, Math.round((totalScore / (searchResults.length * 10)) * 100));
  }

  static generateErrorResponse(question) {
    return {
      success: false,
      answer: `I encountered an error while searching for "${question}" in the PDF. Please try again or check if the PDF contains relevant content.`,
      question: question,
      foundInPDF: false,
      searchResults: [],
      source: 'error',
      confidence: 0
    };
  }
}

module.exports = PDFQAService;