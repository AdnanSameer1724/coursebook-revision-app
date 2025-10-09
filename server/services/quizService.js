const { OpenAI } = require('openai');
const PDFExtractionService = require('./pdfExtractionService');

// Initialize OpenAI
let openai;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
} else {
  console.log('⚠️ OPENAI_API_KEY not set, using mock question generation');
}

class QuizService {
  static async generateQuestionsFromPDF(pdfPath, questionTypes = ['mcq', 'saq', 'laq'], count = 5) {
    try {
      // Extract text from PDF
      const extractionResult = await PDFExtractionService.extractTextFromPDF(pdfPath);
      
      if (!extractionResult.success) {
        throw new Error(`PDF extraction failed: ${extractionResult.error}`);
      }

      const cleanedText = PDFExtractionService.cleanText(extractionResult.text);
      
      if (cleanedText.length < 100) {
        console.log('⚠️ PDF text extraction yielded insufficient content, using mock questions');
        return this.generateMockQuestions(questionTypes, count);
      }

      console.log(`📝 Using ${cleanedText.length} characters from PDF for quiz generation`);

      // Generate questions using AI
      if (openai) {
        console.log('🤖 Using AI for question generation');
        return await this.generateQuestionsWithAI(cleanedText, questionTypes, count);
      } else {
        // Fallback to mock questions based on PDF content
        console.log('🔄 Using PDF-based mock questions (AI not available)');
        return this.generateMockQuestionsFromText(cleanedText, questionTypes, count);
      }
    } catch (error) {
      console.error('Quiz generation from PDF error:', error);
      // Fallback to generic mock questions
      return this.generateMockQuestions(questionTypes, count);
    }
  }

  static async generateQuestionsWithAI(pdfText, questionTypes, count) {
    try {
      const prompt = this.buildQuizPrompt(pdfText, questionTypes, count);
      
      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: "You are an expert educational assistant. Create quiz questions strictly based on the provided textbook content. Make questions educational and relevant to the content."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      });

      return this.parseQuizResponse(response.choices[0].message.content);
    } catch (error) {
      console.error('AI question generation failed:', error);
      return this.generateMockQuestionsFromText(pdfText, questionTypes, count);
    }
  }

  static buildQuizPrompt(pdfText, questionTypes, count) {
    const typeDescriptions = {
      'mcq': 'Multiple Choice Questions with 4 options and one correct answer',
      'saq': 'Short Answer Questions requiring 2-3 sentence answers',
      'laq': 'Long Answer Questions requiring paragraph-length answers'
    };

    const selectedTypes = questionTypes.map(type => typeDescriptions[type] || type);

    return `
Generate educational quiz questions from the following textbook content:

TEXTBOOK CONTENT:
${pdfText}

REQUIREMENTS:
- Generate ${count} questions total distributed among: ${selectedTypes.join(', ')}
- For MCQs: Provide 4 plausible options, mark correct answer with index (0-3), include educational explanation
- For SAQs: Provide expected short answer (2-3 sentences)
- For LAQs: Provide expected long answer (paragraph)
- Base questions STRICTLY on the provided content
- Make questions educational and test understanding
- Include relevant page references as "Page X" based on content context
- Format response as valid JSON only

OUTPUT FORMAT:
{
  "questions": [
    {
      "type": "mcq",
      "question": "question text",
      "options": ["option1", "option2", "option3", "option4"],
      "correctAnswer": 0,
      "explanation": "educational explanation",
      "pageReference": "Page 45"
    },
    {
      "type": "saq",
      "question": "question text",
      "correctAnswer": "expected short answer",
      "explanation": "additional context",
      "pageReference": "Page 78"
    }
  ]
}

Respond with JSON only:
    `;
  }

  static generateMockQuestionsFromText(text, questionTypes, count) {
    // Generate context-aware mock questions based on extracted text
    const sentences = text.split('.');
    const keySentences = sentences.filter(s => s.length > 20).slice(0, 10);
    
    const questions = [];
    
    for (let i = 0; i < count; i++) {
      const type = questionTypes[i % questionTypes.length];
      const contextSentence = keySentences[i % keySentences.length] || 'Educational concept from the textbook';
      
      if (type === 'mcq') {
        questions.push({
          type: 'mcq',
          question: `Based on the textbook content, what is described by: "${contextSentence.substring(0, 100)}..."?`,
          options: [
            'A fundamental principle discussed in the text',
            'A key concept explained in the material', 
            'An important definition provided',
            'A core topic covered'
          ],
          correctAnswer: 0,
          explanation: 'This question tests understanding of the core concepts presented in the PDF content.',
          pageReference: `Page ${Math.floor(i/2) + 1}`
        });
      } else if (type === 'saq') {
        questions.push({
          type: 'saq',
          question: `Explain the concept mentioned in the text: "${contextSentence.substring(0, 80)}..."`,
          correctAnswer: 'This concept relates to fundamental principles discussed in the textbook material and requires understanding of the definitions and applications presented in the content.',
          explanation: 'This question tests comprehension of key concepts extracted from the PDF.',
          pageReference: `Page ${Math.floor(i/2) + 1}`
        });
      } else {
        questions.push({
          type: 'laq',
          question: `Discuss in detail the principles and concepts related to: "${contextSentence.substring(0, 60)}..." as presented in the textbook`,
          correctAnswer: 'This topic covers important fundamental concepts that are essential for understanding the broader subject matter discussed in the textbook. The principles involve key definitions, practical applications, and the relationships between different elements presented throughout the material.',
          explanation: 'This long answer question evaluates deep understanding of the PDF textbook content.',
          pageReference: `Page ${Math.floor(i/2) + 1}`
        });
      }
    }

    return { questions };
  }

  static parseQuizResponse(response) {
    try {
      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const jsonMatch = cleanResponse.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        console.log(`✅ Successfully parsed ${parsed.questions?.length || 0} AI-generated questions`);
        return parsed;
      }
      throw new Error('No valid JSON found in response');
    } catch (error) {
      console.error('Failed to parse quiz response:', error);
      return this.generateMockQuestions(['mcq', 'saq', 'laq'], 3);
    }
  }

  static generateMockQuestions(questionTypes, count) {
    // Fallback mock questions
    const mockQuestions = {
      questions: []
    };

    const questionTemplates = {
      mcq: {
        type: 'mcq',
        question: 'What is the SI unit of force?',
        options: ['Joule', 'Newton', 'Watt', 'Pascal'],
        correctAnswer: 1,
        explanation: 'Force is measured in Newtons (N) in the SI system.',
        pageReference: 'Page 45'
      },
      saq: {
        type: 'saq',
        question: 'Explain Newton\'s First Law of Motion.',
        correctAnswer: 'An object at rest stays at rest and an object in motion stays in motion with the same speed and in the same direction unless acted upon by an unbalanced force.',
        explanation: 'This is also known as the law of inertia.',
        pageReference: 'Page 78'
      },
      laq: {
        type: 'laq',
        question: 'Describe the conservation of mechanical energy with examples.',
        correctAnswer: 'Mechanical energy is conserved in isolated systems where only conservative forces act. The sum of kinetic and potential energy remains constant. Examples include a pendulum swinging or a ball falling under gravity (ignoring air resistance).',
        explanation: 'The principle states that energy cannot be created or destroyed, only transformed.',
        pageReference: 'Page 112'
      }
    };

    for (let i = 0; i < count; i++) {
      const type = questionTypes[i % questionTypes.length];
      if (questionTemplates[type]) {
        mockQuestions.questions.push({
          ...questionTemplates[type],
          question: `[Sample] ${questionTemplates[type].question} (Q${i + 1})`
        });
      }
    }

    return mockQuestions;
  }

  static calculateScore(questions, userAnswers) {
    let score = 0;
    const results = questions.map((question, index) => {
      const userAnswer = userAnswers[index];
      let isCorrect = false;
      let feedback = '';
      
      if (question.type === 'mcq') {
        isCorrect = parseInt(userAnswer) === question.correctAnswer;
        feedback = isCorrect ? 'Correct!' : `Incorrect. The right answer is: ${question.options[question.correctAnswer]}`;
      } else {
        // For SAQ and LAQ, consider them correct if not empty (for demo)
        isCorrect = userAnswer && userAnswer.trim().length > 10;
        feedback = isCorrect ? 'Good answer!' : 'Review the explanation for better understanding.';
      }
      
      if (isCorrect) score++;
      
      return {
        question: question.question,
        userAnswer,
        correctAnswer: question.type === 'mcq' ? question.options[question.correctAnswer] : question.correctAnswer,
        isCorrect,
        feedback,
        explanation: question.explanation,
        pageReference: question.pageReference
      };
    });

    return {
      score,
      total: questions.length,
      percentage: Math.round((score / questions.length) * 100),
      results
    };
  }
}

module.exports = QuizService;