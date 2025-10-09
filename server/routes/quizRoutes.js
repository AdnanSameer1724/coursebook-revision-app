const express = require('express');
const QuizService = require('../services/quizService');

const router = express.Router();

// Store quiz attempts in memory (in production, use a database)
const quizAttempts = new Map();

// Generate quiz questions
router.post('/generate', async (req, res) => {
  try {
    const { pdfText, questionTypes = ['mcq', 'saq', 'laq'], count = 5 } = req.body;

    if (!pdfText || pdfText.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'PDF text is required to generate questions'
      });
    }

    console.log(`Generating quiz with ${count} questions of types: ${questionTypes.join(', ')}`);
    
    const quizData = await QuizService.generateQuestions(pdfText, questionTypes, count);
    
    // Generate a unique quiz ID
    const quizId = Date.now().toString();
    quizAttempts.set(quizId, {
      id: quizId,
      questions: quizData.questions,
      generatedAt: new Date().toISOString(),
      submitted: false
    });

    res.json({
      success: true,
      quizId: quizId,
      questions: quizData.questions,
      count: quizData.questions.length
    });

  } catch (error) {
    console.error('Quiz generation error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Submit quiz answers
router.post('/submit', async (req, res) => {
  try {
    const { quizId, answers } = req.body;

    if (!quizId || !answers) {
      return res.status(400).json({
        success: false,
        error: 'Quiz ID and answers are required'
      });
    }

    const quizAttempt = quizAttempts.get(quizId);
    
    if (!quizAttempt) {
      return res.status(404).json({
        success: false,
        error: 'Quiz not found'
      });
    }

    if (quizAttempt.submitted) {
      return res.status(400).json({
        success: false,
        error: 'Quiz already submitted'
      });
    }

    // Calculate score
    const results = QuizService.calculateScore(quizAttempt.questions, answers);
    
    // Update quiz attempt
    quizAttempt.submitted = true;
    quizAttempt.submittedAt = new Date().toISOString();
    quizAttempt.userAnswers = answers;
    quizAttempt.results = results;

    res.json({
      success: true,
      results: results,
      quizId: quizId
    });

  } catch (error) {
    console.error('Quiz submission error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get quiz results
router.get('/results/:quizId', (req, res) => {
  try {
    const quizId = req.params.quizId;
    const quizAttempt = quizAttempts.get(quizId);
    
    if (!quizAttempt) {
      return res.status(404).json({
        success: false,
        error: 'Quiz results not found'
      });
    }

    if (!quizAttempt.submitted) {
      return res.status(400).json({
        success: false,
        error: 'Quiz not submitted yet'
      });
    }

    res.json({
      success: true,
      results: quizAttempt.results,
      submittedAt: quizAttempt.submittedAt
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get all quiz attempts (for progress tracking)
router.get('/attempts', (req, res) => {
  try {
    const attempts = Array.from(quizAttempts.values())
      .filter(attempt => attempt.submitted)
      .map(attempt => ({
        id: attempt.id,
        generatedAt: attempt.generatedAt,
        submittedAt: attempt.submittedAt,
        score: attempt.results.score,
        total: attempt.results.total,
        percentage: attempt.results.percentage
      }))
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

    res.json({
      success: true,
      attempts: attempts,
      total: attempts.length
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

module.exports = router;