const pdf = require('pdf-parse');
const fs = require('fs');
const { OpenAI } = require('openai');
const PDFModel = require('../models/PDFModel');

// Initialize OpenAI (will be used when API key is available)
let openai;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

class PDFService {
  static async extractTextFromPDF(filePath) {
    try {
      console.log(`Extracting text from PDF: ${filePath}`);
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdf(dataBuffer);
      
      return {
        text: data.text,
        numPages: data.numpages,
        info: data.info,
        metadata: data.metadata
      };
    } catch (error) {
      console.error('PDF extraction error:', error);
      throw new Error(`PDF extraction failed: ${error.message}`);
    }
  }

  static chunkText(text, chunkSize = 1500, overlap = 200) {
    const chunks = [];
    let start = 0;
    
    // Clean and normalize text
    const cleanText = text.replace(/\s+/g, ' ').trim();
    
    while (start < cleanText.length) {
      let end = start + chunkSize;
      
      // If we're not at the end, try to break at sentence boundary
      if (end < cleanText.length) {
        const chunk = cleanText.slice(start, end);
        const lastPeriod = chunk.lastIndexOf('.');
        const lastNewline = chunk.lastIndexOf('\n');
        
        // Prefer breaking at sentence end
        if (lastPeriod > chunkSize - 200 && lastPeriod !== -1) {
          end = start + lastPeriod + 1;
        }
        // Otherwise break at paragraph
        else if (lastNewline > chunkSize - 100 && lastNewline !== -1) {
          end = start + lastNewline + 1;
        }
      }
      
      const chunkText = cleanText.slice(start, end).trim();
      if (chunkText.length > 50) { // Only include meaningful chunks
        chunks.push({
          text: chunkText,
          start,
          end,
          length: chunkText.length
        });
      }
      
      start = end - overlap;
      if (start >= cleanText.length) break;
    }
    
    console.log(`Created ${chunks.length} text chunks`);
    return chunks;
  }

  static async generateEmbedding(text) {
    if (!openai) {
      // Return mock embedding if OpenAI is not configured
      return Array(1536).fill(0).map(() => Math.random());
    }

    try {
      const response = await openai.embeddings.create({
        model: "text-embedding-ada-002",
        input: text
      });
      
      return response.data[0].embedding;
    } catch (error) {
      console.error('Embedding generation failed:', error);
      // Return mock embedding on error
      return Array(1536).fill(0).map(() => Math.random());
    }
  }

  static async processPDFChunks(chunks) {
    const processedChunks = [];
    
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      console.log(`Processing chunk ${i + 1}/${chunks.length}`);
      
      const embedding = await this.generateEmbedding(chunk.text);
      
      processedChunks.push({
        ...chunk,
        chunkId: i,
        embedding: embedding
      });
    }
    
    return processedChunks;
  }

  static async handleFileStorage(file, text) {
  if (process.env.NODE_ENV === 'production') {
    // For production, you might want to use cloud storage
    // For now, we'll store minimal data and rely on re-upload
    return {
      cloudPath: null, // Implement cloud storage here
      localPath: null
    };
  } else {
    // Local development - use existing file system
    return {
      localPath: file.path
    };
  }
}

  // Database operations
  static async savePDF(pdfData) {
    try {
      const pdfDocument = new PDFModel(pdfData);
      await pdfDocument.save();
      return pdfDocument;
    } catch (error) {
      console.error('Error saving PDF to database:', error);
      throw error;
    }
  }

  static async getPDFById(id) {
    try {
      return await PDFModel.findById(id);
    } catch (error) {
      console.error('Error fetching PDF from database:', error);
      throw error;
    }
  }

  static async getAllPDFs(userId = 'anonymous') {
    try {
      return await PDFModel.find({ userId }).sort({ uploadDate: -1 });
    } catch (error) {
      console.error('Error fetching PDFs from database:', error);
      throw error;
    }
  }

  static async deletePDF(id) {
    try {
      return await PDFModel.findByIdAndDelete(id);
    } catch (error) {
      console.error('Error deleting PDF from database:', error);
      throw error;
    }
  }

  static async searchPDFs(query, userId = 'anonymous') {
    try {
      return await PDFModel.find({
        userId,
        $text: { $search: query }
      });
    } catch (error) {
      console.error('Error searching PDFs:', error);
      throw error;
    }
  }
}

module.exports = PDFService;