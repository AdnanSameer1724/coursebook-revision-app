const { OpenAI } = require('openai');

// Initialize OpenAI
let openai;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

class QuizService {
  static async generateQuestions(pdfText, questionTypes = ['mcq', 'saq', 'laq'], count = 5) {
    try {
      // If OpenAI is not available, return mock questions
      if (!openai) {
        return this.generateMockQuestions(questionTypes, count);
      }

      const prompt = this.buildQuizPrompt(pdfText, questionTypes, count);
      
      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo", // Using 3.5 for cost efficiency
        messages: [
          {
            role: "system",
            content: "You are a helpful educational assistant that creates high-quality quiz questions from textbook content. Always respond with valid JSON."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      });

      const quizData = this.parseQuizResponse(response.choices[0].message.content);
      return quizData;
    } catch (error) {
      console.error('Quiz generation error:', error);
      // Fallback to mock questions
      return this.generateMockQuestions(questionTypes, count);
    }
  }

  static buildQuizPrompt(pdfText, questionTypes, count) {
    const truncatedText = pdfText.substring(0, 3000); // Limit context length
    
    const typeDescriptions = {
      'mcq': 'Multiple Choice Questions with 4 options and one correct answer',
      'saq': 'Short Answer Questions requiring 2-3 sentence answers',
      'laq': 'Long Answer Questions requiring paragraph-length answers'
    };

    const selectedTypes = questionTypes.map(type => typeDescriptions[type] || type);

    return `
Generate educational quiz questions from the following textbook content:

TEXTBOOK CONTENT:
${truncatedText}

REQUIREMENTS:
- Generate ${count} questions total distributed among: ${selectedTypes.join(', ')}
- For MCQs: Provide 4 options, mark correct answer with index (0-3), include explanation
- For SAQs: Provide expected short answer (2-3 sentences)
- For LAQs: Provide expected long answer (paragraph)
- Base questions strictly on the provided content
- Include page references as "Page X" based on content location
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

  static parseQuizResponse(response) {
    try {
      // Clean the response and extract JSON
      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const jsonMatch = cleanResponse.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('No valid JSON found in response');
    } catch (error) {
      console.error('Failed to parse quiz response:', error);
      return this.generateMockQuestions(['mcq', 'saq', 'laq'], 3);
    }
  }

  static generateMockQuestions(questionTypes, count) {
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

    // Distribute questions among types
    for (let i = 0; i < count; i++) {
      const type = questionTypes[i % questionTypes.length];
      if (questionTemplates[type]) {
        mockQuestions.questions.push({
          ...questionTemplates[type],
          question: `[Mock] ${questionTemplates[type].question} (Q${i + 1})`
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
        // For SAQ and LAQ, we can't auto-grade without AI
        // For demo purposes, we'll consider them correct if not empty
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