const { OpenAI } = require('openai');
const PDFExtractionService = require('./pdfExtractionService');

// Initialize OpenAI
let openai;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
} else {
  console.log('⚠️ OPENAI_API_KEY not set, using dynamic mock question generation');
}

class QuizService {
  static async generateQuestionsFromPDF(pdfPath, questionTypes = ['mcq', 'saq', 'laq'], count = 5, seed = null) {
    try {
      // Extract text from PDF
      const extractionResult = await PDFExtractionService.extractTextFromPDF(pdfPath);
      
      if (!extractionResult.success) {
        throw new Error(`PDF extraction failed: ${extractionResult.error}`);
      }

      const cleanedText = PDFExtractionService.cleanText(extractionResult.text);
      
      if (cleanedText.length < 100) {
        console.log('⚠️ PDF text extraction yielded insufficient content, using dynamic mock questions');
        return this.generateDynamicMockQuestions(cleanedText, questionTypes, count, seed);
      }

      console.log(`📝 Using ${cleanedText.length} characters from PDF for quiz generation`);

      // Generate questions using AI
      if (openai) {
        console.log('🤖 Using AI for question generation');
        return await this.generateQuestionsWithAI(cleanedText, questionTypes, count, seed);
      } else {
        // Fallback to dynamic mock questions based on PDF content
        console.log('🔄 Using PDF-based dynamic mock questions (AI not available)');
        return this.generateDynamicMockQuestions(cleanedText, questionTypes, count, seed);
      }
    } catch (error) {
      console.error('Quiz generation from PDF error:', error);
      // Fallback to dynamic mock questions
      return this.generateDynamicMockQuestions('', questionTypes, count, seed);
    }
  }

  static async generateQuestionsWithAI(pdfText, questionTypes, count, seed = null) {
    try {
      const prompt = this.buildQuizPrompt(pdfText, questionTypes, count, seed);
      
      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: "You are an expert educational assistant. Create unique quiz questions strictly based on the provided textbook content. Make questions educational and relevant to the content. Ensure each question is different from previous ones."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.9, // Higher temperature for more variety
        max_tokens: 3000 // Increased token limit
      });

      return this.parseQuizResponse(response.choices[0].message.content);
    } catch (error) {
      console.error('AI question generation failed:', error);
      return this.generateDynamicMockQuestions(pdfText, questionTypes, count, seed);
    }
  }

  static buildQuizPrompt(pdfText, questionTypes, count, seed) {
    const typeDescriptions = {
      'mcq': 'Multiple Choice Questions with 4 options and one correct answer',
      'saq': 'Short Answer Questions requiring 2-3 sentence answers',
      'laq': 'Long Answer Questions requiring paragraph-length answers'
    };

    const selectedTypes = questionTypes.map(type => typeDescriptions[type] || type);

    return `
Generate ${count} UNIQUE educational quiz questions from the following textbook content. Make each question different and cover various aspects of the content.

TEXTBOOK CONTENT:
${pdfText}

IMPORTANT REQUIREMENTS:
- Generate EXACTLY ${count} questions total distributed among: ${selectedTypes.join(', ')}
- For MCQs: Provide 4 plausible options, mark correct answer with index (0-3), include educational explanation
- For SAQs: Provide expected short answer (2-3 sentences)
- For LAQs: Provide expected long answer (paragraph)
- Base questions STRICTLY on the provided content
- Make each question UNIQUE and cover different topics from the text
- Include relevant page references as "Page X" based on content context
- Ensure questions are COMPLETE and not cut off
- Format response as valid JSON only

OUTPUT FORMAT:
{
  "questions": [
    {
      "type": "mcq",
      "question": "complete question text here...",
      "options": ["option1", "option2", "option3", "option4"],
      "correctAnswer": 0,
      "explanation": "educational explanation here...",
      "pageReference": "Page 45"
    }
  ]
}

Respond with JSON only:
    `;
  }

  static generateDynamicMockQuestions(text, questionTypes, count, seed = null) {
    // Use seed to create predictable randomness
    const random = this.createSeededRandom(seed);
    
    // Extract unique sentences from the text for variety
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
    const uniqueSentences = [...new Set(sentences)].slice(0, 20);
    
    // Expanded topics for more variety
    const physicsTopics = [
      'force and motion', 'energy conservation', 'thermodynamics', 'electromagnetism',
      'wave phenomena', 'quantum mechanics', 'relativity', 'optics', 'fluid dynamics',
      'atomic structure', 'nuclear physics', 'particle physics', 'astrophysics',
      'kinematics', 'dynamics', 'statics', 'circuits', 'magnetism', 'thermodynamics laws',
      'entropy', 'capacitance', 'induction', 'refraction', 'diffraction', 'quantum states'
    ];
    
    const educationalConcepts = [
      'fundamental principles', 'key definitions', 'practical applications',
      'theoretical frameworks', 'experimental methods', 'historical context',
      'mathematical formulations', 'scientific methodology', 'research implications',
      'empirical evidence', 'theoretical predictions', 'experimental verification',
      'conceptual understanding', 'problem-solving approaches', 'analytical techniques'
    ];

    const questions = [];
    
    for (let i = 0; i < count; i++) {
      const type = questionTypes[i % questionTypes.length];
      
      // Use seed-based random selection
      const topicIndex = Math.floor(random() * physicsTopics.length);
      const conceptIndex = Math.floor(random() * educationalConcepts.length);
      const topic = physicsTopics[topicIndex];
      const concept = educationalConcepts[conceptIndex];
      
      // Use actual text content if available, otherwise use generic topics
      const sentenceIndex = uniqueSentences.length > 0 ? Math.floor(random() * uniqueSentences.length) : i;
      const contextSentence = uniqueSentences[sentenceIndex] || 
                            `The ${topic} involves ${concept} as discussed in the textbook`;

      if (type === 'mcq') {
        const questionVariations = [
          `Based on the textbook content, what is the primary concept described by: "${this.truncateText(contextSentence, 80)}..."?`,
          `According to the material, which statement best explains: "${this.truncateText(contextSentence, 70)}..."?`,
          `What is the main significance of: "${this.truncateText(contextSentence, 75)}..." as presented in the text?`,
          `Which option correctly describes the principle related to: "${this.truncateText(contextSentence, 65)}..."?`,
          `What key concept is illustrated by: "${this.truncateText(contextSentence, 60)}..." in the textbook?`,
          `Based on the passage, which description best matches: "${this.truncateText(contextSentence, 55)}..."?`
        ];
        
        const optionSets = [
          ['A fundamental principle discussed in depth', 'A secondary concept briefly mentioned', 'An unrelated topic from another chapter', 'A common misconception addressed'],
          ['The core theoretical framework', 'An experimental observation', 'A mathematical derivation', 'A historical anecdote'],
          ['Key terminology and definitions', 'Practical applications', 'Theoretical implications', 'Future research directions'],
          ['Primary physical laws involved', 'Supporting evidence provided', 'Counterarguments presented', 'Alternative explanations'],
          ['Main scientific principles', 'Supporting experimental data', 'Theoretical assumptions', 'Practical limitations'],
          ['Central concepts and relationships', 'Supporting examples', 'Contradictory evidence', 'Alternative theories']
        ];

        const qIndex = Math.floor(random() * questionVariations.length);
        const oIndex = Math.floor(random() * optionSets.length);

        questions.push({
          type: 'mcq',
          question: questionVariations[qIndex],
          options: optionSets[oIndex],
          correctAnswer: 0, // First option is always correct in mock
          explanation: `This question tests understanding of ${topic} and ${concept} as covered in the textbook material. The correct answer represents the main concept discussed in relation to this topic.`,
          pageReference: `Page ${Math.floor(random() * 50) + 1}`
        });
      } else if (type === 'saq') {
        const questionVariations = [
          `Explain the significance of: "${this.truncateText(contextSentence, 60)}..." in the context of ${topic}.`,
          `Describe how the concept of ${concept} relates to: "${this.truncateText(contextSentence, 55)}..."`,
          `What are the key aspects of: "${this.truncateText(contextSentence, 50)}..." as presented in the textbook?`,
          `How does the text explain the relationship between ${topic} and ${concept}?`,
          `Summarize the main points about: "${this.truncateText(contextSentence, 45)}..." from the textbook.`,
          `What is the textbook's perspective on: "${this.truncateText(contextSentence, 40)}..."?`
        ];

        const qIndex = Math.floor(random() * questionVariations.length);

        questions.push({
          type: 'saq',
          question: questionVariations[qIndex],
          correctAnswer: `The textbook discusses how ${topic} involves ${concept} through various principles and applications. ${contextSentence.substring(0, 100)}... This demonstrates the fundamental relationships and practical implications covered in the material.`,
          explanation: `This question evaluates comprehension of ${topic} and its connection to ${concept} within the broader context of the subject matter.`,
          pageReference: `Page ${Math.floor(random() * 50) + 1}`
        });
      } else {
        const questionVariations = [
          `Discuss in detail the principles and applications of ${topic} as presented in the textbook, with specific reference to concepts like ${concept}.`,
          `Analyze how the textbook approaches the study of ${topic}, including the key theories, experimental evidence, and practical implications discussed.`,
          `Comprehensively explain the relationship between ${topic} and ${concept}, drawing upon specific examples and principles from the textbook content.`,
          `Evaluate the significance of ${topic} in the broader context of physics education, based on the material covered in the textbook.`,
          `Examine the various aspects of ${topic} covered in the textbook, including theoretical foundations, experimental verification, and real-world applications.`,
          `Critically assess how the textbook presents ${topic} and its relationship to ${concept}, considering both strengths and limitations of the approach.`
        ];

        const qIndex = Math.floor(random() * questionVariations.length);

        questions.push({
          type: 'laq',
          question: questionVariations[qIndex],
          correctAnswer: `The textbook provides a comprehensive examination of ${topic}, covering fundamental principles, theoretical frameworks, and practical applications. Key aspects include the relationship with ${concept}, experimental verification methods, mathematical formulations, and real-world implications. The material emphasizes understanding through detailed explanations, illustrative examples, and contextual analysis that connects various concepts within the broader field of study.`,
          explanation: `This long-form question assesses deep understanding and synthesis of multiple concepts related to ${topic} and ${concept}, requiring integration of knowledge from different sections of the textbook.`,
          pageReference: `Page ${Math.floor(random() * 50) + 1}`
        });
      }
    }

    console.log(`🎯 Generated ${questions.length} dynamic mock questions with seed: ${seed}`);
    return { questions };
  }

  // Create a seeded random number generator
  static createSeededRandom(seed) {
    if (!seed) return Math.random;
    
    // Simple seeded random function
    let currentSeed = seed;
    return function() {
      currentSeed = (currentSeed * 9301 + 49297) % 233280;
      return currentSeed / 233280;
    };
  }

  // Helper function to safely truncate text
  static truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + '...';
  }

  static parseQuizResponse(response) {
    try {
      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const jsonMatch = cleanResponse.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        
        // Validate that we have the right number of questions
        if (parsed.questions && Array.isArray(parsed.questions)) {
          console.log(`✅ Successfully parsed ${parsed.questions.length} AI-generated questions`);
          
          // Ensure questions are complete
          parsed.questions = parsed.questions.map((q, index) => ({
            ...q,
            question: this.ensureCompleteQuestion(q.question, q.type),
            explanation: q.explanation || `Explanation for question ${index + 1}`
          }));
          
          return parsed;
        }
      }
      throw new Error('No valid questions found in response');
    } catch (error) {
      console.error('Failed to parse quiz response:', error);
      return this.generateDynamicMockQuestions('', ['mcq', 'saq', 'laq'], 5);
    }
  }

  static ensureCompleteQuestion(question, type) {
    if (!question || question.length < 10) {
      const base = `Question about ${type.toUpperCase()} concept`;
      switch (type) {
        case 'mcq': return `${base}: Which statement best describes the main principle?`;
        case 'saq': return `${base}: Explain the key aspects of this topic.`;
        case 'laq': return `${base}: Discuss in detail the significance and applications.`;
        default: return 'Please answer this question based on the textbook content.';
      }
    }
    return question;
  }

  static generateMockQuestions(questionTypes, count) {
    return this.generateDynamicMockQuestions('', questionTypes, count);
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