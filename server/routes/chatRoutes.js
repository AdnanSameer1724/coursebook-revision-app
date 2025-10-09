const express = require('express');
const { OpenAI } = require('openai');

const router = express.Router();

// Initialize OpenAI
let openai;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

// Store chat sessions in memory (in production, use a database)
const chatSessions = new Map();

// Send message to chat
router.post('/message', async (req, res) => {
  try {
    const { sessionId, message, pdfContext } = req.body;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    // Get or create chat session
    let session = chatSessions.get(sessionId);
    if (!session) {
      session = {
        id: sessionId || Date.now().toString(),
        messages: [],
        createdAt: new Date().toISOString()
      };
      chatSessions.set(session.id, session);
    }

    // Add user message to session
    const userMessage = {
      role: 'user',
      content: message,
      timestamp: new Date().toISOString()
    };
    session.messages.push(userMessage);

    // Generate AI response
    let aiResponse;
    if (openai && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here') {
      aiResponse = await generateAIResponse(message, pdfContext);
    } else {
      // Mock response when OpenAI is not configured
      aiResponse = generateMockResponse(message, pdfContext);
    }

    // Add AI response to session
    const aiMessage = {
      role: 'assistant',
      content: aiResponse.content,
      citations: aiResponse.citations,
      timestamp: new Date().toISOString()
    };
    session.messages.push(aiMessage);

    // Update session
    session.updatedAt = new Date().toISOString();
    chatSessions.set(session.id, session);

    res.json({
      success: true,
      sessionId: session.id,
      response: aiMessage
    });

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get chat session
router.get('/session/:sessionId', (req, res) => {
  try {
    const sessionId = req.params.sessionId;
    const session = chatSessions.get(sessionId);
    
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Chat session not found'
      });
    }

    res.json({
      success: true,
      session: session
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get all chat sessions
router.get('/sessions', (req, res) => {
  try {
    const sessions = Array.from(chatSessions.values())
      .map(session => ({
        id: session.id,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        messageCount: session.messages.length
      }))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    res.json({
      success: true,
      sessions: sessions
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Helper function to generate AI response
async function generateAIResponse(message, pdfContext) {
  try {
    const context = pdfContext ? `
Based on the following textbook content:

${pdfContext.substring(0, 2000)}

Please answer the user's question with citations from the text.
` : 'Please provide a helpful educational response.';

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: `You are a helpful educational assistant. ${context} Always cite page numbers when referring to specific content.`
        },
        {
          role: "user",
          content: message
        }
      ],
      temperature: 0.7,
      max_tokens: 500
    });

    const content = response.choices[0].message.content;
    
    // Extract citations (simplified - in production, use proper RAG)
    const citations = extractCitations(content);

    return {
      content: content,
      citations: citations
    };

  } catch (error) {
    console.error('OpenAI API error:', error);
    return generateMockResponse(message, pdfContext);
  }
}

// Helper function to generate mock response
function generateMockResponse(message, pdfContext) {
  const mockResponses = [
    {
      content: `I understand you're asking about "${message}". Based on the textbook content, this relates to fundamental concepts in physics. According to page 45: "The basic principles govern the behavior of physical systems." Would you like me to explain this in more detail?`,
      citations: ['Page 45: "The basic principles govern the behavior of physical systems."']
    },
    {
      content: `That's an excellent question about "${message}"! The textbook covers this topic extensively. As mentioned on page 78: "Key concepts include fundamental laws and their applications." I can help you understand this better.`,
      citations: ['Page 78: "Key concepts include fundamental laws and their applications."']
    },
    {
      content: `Regarding "${message}", the textbook provides comprehensive coverage. On page 112, it states: "Understanding these principles is crucial for mastering the subject." Let me know what specific aspect you'd like to explore.`,
      citations: ['Page 112: "Understanding these principles is crucial for mastering the subject."']
    }
  ];

  const randomResponse = mockResponses[Math.floor(Math.random() * mockResponses.length)];
  return randomResponse;
}

// Helper function to extract citations (simplified)
function extractCitations(text) {
  const citationRegex = /(?:page|pg|p\.?)\s*(\d+)/gi;
  const matches = [...text.matchAll(citationRegex)];
  
  if (matches.length > 0) {
    return matches.map(match => `Page ${match[1]}: Relevant content from textbook`).slice(0, 2);
  }
  
  return ['Page 45: Sample citation from textbook content'];
}

module.exports = router;