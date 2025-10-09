'use client';

import { useState, useEffect } from 'react';
import { Play, RotateCcw, CheckCircle, XCircle } from 'lucide-react';

// More specific type definitions
type QuestionType = 'mcq' | 'saq' | 'laq';

interface QuizQuestion {
  type: QuestionType;
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  pageReference?: string;
}

interface QuizGeneratorProps {
  selectedPDF: any;
  onQuizComplete?: (results: any) => void;
}

// Type guard to validate question types
function isValidQuestionType(type: string): type is QuestionType {
  return type === 'mcq' || type === 'saq' || type === 'laq';
}

// Type guard to validate quiz questions
function isValidQuizQuestion(question: any): question is QuizQuestion {
  return (
    question &&
    typeof question === 'object' &&
    isValidQuestionType(question.type) &&
    typeof question.question === 'string' &&
    typeof question.correctAnswer === 'string' &&
    typeof question.explanation === 'string' &&
    (question.type !== 'mcq' || Array.isArray(question.options))
  );
}

export default function QuizGenerator({ selectedPDF, onQuizComplete }: QuizGeneratorProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [timeStarted, setTimeStarted] = useState<Date | null>(null);
  const [quizVersion, setQuizVersion] = useState(0);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

  // Function to validate and transform API response
  const validateAndTransformQuestions = (apiQuestions: any[]): QuizQuestion[] => {
    return apiQuestions
      .map(question => {
        // Ensure type is valid
        const validType = isValidQuestionType(question.type) ? question.type : 'mcq';
        
        // Ensure options exist for MCQ questions
        const validOptions = validType === 'mcq' 
          ? (Array.isArray(question.options) ? question.options : ['Option A', 'Option B', 'Option C', 'Option D'])
          : undefined;

        return {
          type: validType,
          question: question.question || 'No question text provided',
          options: validOptions,
          correctAnswer: question.correctAnswer?.toString() || '0',
          explanation: question.explanation || 'No explanation provided',
          pageReference: question.pageReference || 'Page 1'
        };
      })
      .filter(isValidQuizQuestion);
  };

  const generateQuizWithSeed = async (seed: number) => {
    if (!selectedPDF) {
      alert('Please select a PDF first');
      return;
    }

    setIsLoading(true);
    setTimeStarted(new Date());
    try {
      console.log(`🎲 Generating new quiz with seed: ${seed}`);
      
      const response = await fetch(`${API_BASE_URL}/quiz/generate-from-pdf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pdfId: selectedPDF.id,
          questionTypes: ['mcq', 'saq', 'laq'],
          count: 5,
          seed: seed // Use the provided seed
        })
      });

      const data = await response.json();
      
      if (data.success && Array.isArray(data.questions)) {
        const validatedQuestions = validateAndTransformQuestions(data.questions);
        setQuestions(validatedQuestions);
        setUserAnswers(new Array(validatedQuestions.length).fill(''));
        setQuizSubmitted(false);
        setScore(null);
        console.log(`✅ Generated ${validatedQuestions.length} UNIQUE questions with seed ${seed}`);
      } else {
        throw new Error(data.error || 'Failed to generate quiz from PDF');
      }
    } catch (error) {
      console.error('Error generating PDF-based quiz:', error);
      // Fallback with seed
      await generateFallbackQuizWithSeed(seed);
    } finally {
      setIsLoading(false);
    }
  };

  // Update fallback to use seed
  const generateFallbackQuizWithSeed = async (seed: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/quiz/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          seed: seed
        })
      });

      const data = await response.json();
      
      if (data.success && Array.isArray(data.questions)) {
        const validatedQuestions = validateAndTransformQuestions(data.questions);
        setQuestions(validatedQuestions);
        setUserAnswers(new Array(validatedQuestions.length).fill(''));
        setQuizSubmitted(false);
        setScore(null);
      } else {
        throw new Error('Failed to generate fallback quiz');
      }
    } catch (fallbackError) {
      console.error('Fallback quiz generation failed:', fallbackError);
      // Use properly typed mock questions as last resort with seed-based variation
      const questionIndex = seed % 3;
      const mockQuestions: QuizQuestion[] = [
        {
          type: 'mcq',
          question: `What is the main concept discussed in the PDF? (Quiz ${seed})`,
          options: ['Fundamental principles', 'Advanced theories', 'Historical context', 'Practical applications'],
          correctAnswer: '0',
          explanation: 'This question tests your understanding of the core concepts in the PDF.',
          pageReference: `Page ${(seed % 50) + 1}`
        },
        {
          type: 'saq',
          question: `Explain one key concept from the PDF material. (Quiz ${seed})`,
          correctAnswer: 'The PDF covers various important concepts that are fundamental to understanding the subject matter discussed throughout the text.',
          explanation: 'This evaluates your comprehension of the PDF content.',
          pageReference: `Page ${((seed + 1) % 50) + 1}`
        },
        {
          type: 'laq',
          question: `Discuss the significance of the topics covered in the PDF. (Quiz ${seed})`,
          correctAnswer: 'The topics in the PDF are significant because they provide foundational knowledge, practical applications, and theoretical frameworks essential for comprehensive understanding of the subject.',
          explanation: 'This long answer question tests your ability to synthesize information from the PDF.',
          pageReference: `Page ${((seed + 2) % 50) + 1}`
        }
      ];
      setQuestions(mockQuestions);
      setUserAnswers(new Array(mockQuestions.length).fill(''));
    }
  };

  // Also update the regular generateQuiz to use a seed
  const generateQuiz = async () => {
    await generateQuizWithSeed(Date.now() + Math.random());
  };

  // Reset and generate new quiz in one function
  const resetAndGenerateNewQuiz = async () => {
    // Clear current state immediately
    setQuestions([]);
    setUserAnswers([]);
    setQuizSubmitted(false);
    setScore(null);
    setTimeStarted(null);
    
    // Create a completely new seed
    const newSeed = Date.now() + Math.random();
    
    // Increment version to force new questions
    setQuizVersion(prev => prev + 1);
    
    // Small delay to ensure state is cleared before generating new quiz
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Generate new quiz automatically with new seed
    await generateQuizWithSeed(newSeed);
  };

  // Auto-generate quiz when component mounts or selectedPDF changes
  useEffect(() => {
    if (selectedPDF && questions.length === 0 && !isLoading) {
      generateQuiz();
    }
  }, [selectedPDF, quizVersion]);

  const handleAnswerChange = (questionIndex: number, answer: string) => {
    const newAnswers = [...userAnswers];
    newAnswers[questionIndex] = answer;
    setUserAnswers(newAnswers);
  };

  const submitQuiz = () => {
    let calculatedScore = 0;
    questions.forEach((question, index) => {
      if (question.type === 'mcq' && userAnswers[index] === question.correctAnswer) {
        calculatedScore++;
      }
      // For SAQ and LAQ, consider them correct if not empty (for demo)
      else if ((question.type === 'saq' || question.type === 'laq') && 
               userAnswers[index] && userAnswers[index].trim().length > 10) {
        calculatedScore++;
      }
    });
    
    const results = {
      score: calculatedScore,
      total: questions.length,
      percentage: Math.round((calculatedScore / questions.length) * 100)
    };
    
    setScore(calculatedScore);
    setQuizSubmitted(true);
    
    // Save the attempt
    saveQuizAttempt(results);
    
    // Notify parent component about quiz completion
    if (onQuizComplete) {
      onQuizComplete(results);
    }
  };

  const saveQuizAttempt = async (results: any) => {
    try {
      const timeSpent = timeStarted ? Math.round((new Date().getTime() - timeStarted.getTime()) / 1000 / 60) : 5;
      
      const questionTypes = {
        mcq: questions.filter(q => q.type === 'mcq').length,
        saq: questions.filter(q => q.type === 'saq').length,
        laq: questions.filter(q => q.type === 'laq').length
      };

      const response = await fetch(`${API_BASE_URL}/quiz/attempt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pdfId: selectedPDF.id,
          questions: questions,
          userAnswers: userAnswers,
          score: results.score,
          totalQuestions: results.total,
          timeSpent: timeSpent,
          questionTypes: questionTypes,
          userId: 'default-user'
        })
      });

      const data = await response.json();
      
      if (data.success && onQuizComplete) {
        onQuizComplete({
          score: results.score,
          total: results.total,
          percentage: results.percentage,
          attemptId: data.attemptId
        });
      }
    } catch (error) {
      console.error('Error saving quiz attempt:', error);
    }
  };

  if (!selectedPDF) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
        <div className="text-gray-400 mb-4">
          <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No PDF Selected</h3>
        <p className="text-gray-500">Please select a PDF to generate quizzes.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Quiz Generator</h2>
        <div className="flex space-x-3">
          {questions.length === 0 ? (
            <button
              onClick={generateQuiz}
              disabled={isLoading}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              <span>{isLoading ? 'Generating...' : 'Generate Quiz'}</span>
            </button>
          ) : (
            <button
              onClick={resetAndGenerateNewQuiz} // Use the new combined function
              disabled={isLoading}
              className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isLoading ? 'Generating...' : 'New Quiz'}</span>
            </button>
          )}
        </div>
      </div>

      {selectedPDF && questions.length === 0 && !isLoading && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="w-24 h-24 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Ready to Test Your Knowledge?</h3>
          <p className="text-gray-500 mb-6">Generate a quiz based on "{selectedPDF.originalName}" to reinforce your learning.</p>
          <button
            onClick={generateQuiz}
            disabled={isLoading}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {isLoading ? 'Generating Quiz...' : 'Generate Your First Quiz'}
          </button>
        </div>
      )}

      {isLoading && (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-500 mt-4">Generating new quiz questions from PDF...</p>
          <p className="text-sm text-gray-400">Creating unique questions for you</p>
        </div>
      )}

      {questions.length > 0 && (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-blue-900">Quiz Active</h3>
                <p className="text-blue-700 text-sm">
                  {questions.length} questions generated from "{selectedPDF.originalName}"
                </p>
              </div>
              <button
                onClick={resetAndGenerateNewQuiz}
                disabled={isLoading}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium disabled:opacity-50"
              >
                {isLoading ? 'Generating...' : 'Get Different Questions'}
              </button>
            </div>
          </div>

          {questions.map((question, index) => (
            <div key={index} className="border rounded-lg p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-medium flex-1">
                  Q{index + 1}: {question.question}
                </h3>
                <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded capitalize">
                  {question.type.toUpperCase()}
                </span>
              </div>

              {question.pageReference && (
                <p className="text-sm text-gray-500 mb-4">Reference: {question.pageReference}</p>
              )}

              {question.type === 'mcq' && question.options && (
                <div className="space-y-2">
                  {question.options.map((option, optionIndex) => (
                    <label key={optionIndex} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded">
                      <input
                        type="radio"
                        name={`question-${index}`}
                        value={optionIndex.toString()}
                        checked={userAnswers[index] === optionIndex.toString()}
                        onChange={(e) => handleAnswerChange(index, e.target.value)}
                        disabled={quizSubmitted}
                        className="w-4 h-4 text-blue-600"
                      />
                      <span className={`
                        flex-1
                        ${quizSubmitted && optionIndex.toString() === question.correctAnswer ? 'text-green-600 font-medium' : ''}
                        ${quizSubmitted && userAnswers[index] === optionIndex.toString() && optionIndex.toString() !== question.correctAnswer ? 'text-red-600' : ''}
                      `}>
                        {option}
                      </span>
                      {quizSubmitted && optionIndex.toString() === question.correctAnswer && (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      )}
                      {quizSubmitted && userAnswers[index] === optionIndex.toString() && optionIndex.toString() !== question.correctAnswer && (
                        <XCircle className="w-5 h-5 text-red-500" />
                      )}
                    </label>
                  ))}
                </div>
              )}

              {(question.type === 'saq' || question.type === 'laq') && (
                <textarea
                  value={userAnswers[index]}
                  onChange={(e) => handleAnswerChange(index, e.target.value)}
                  disabled={quizSubmitted}
                  placeholder={`Type your ${question.type === 'saq' ? 'short' : 'long'} answer here...`}
                  className="w-full h-32 p-3 border rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              )}

              {quizSubmitted && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Explanation:</h4>
                  <p className="text-gray-700">{question.explanation}</p>
                </div>
              )}
            </div>
          ))}

          {!quizSubmitted && (
            <div className="text-center">
              <button
                onClick={submitQuiz}
                className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700"
              >
                Submit Quiz
              </button>
            </div>
          )}

          {quizSubmitted && score !== null && (
            <div className="text-center p-6 bg-gray-50 rounded-lg">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                Quiz Completed!
              </h3>
              <p className="text-lg text-gray-700">
                Your score: <span className="font-bold">{score}</span> out of {questions.length}
                <span className="ml-2">({Math.round((score / questions.length) * 100)}%)</span>
              </p>
              <p className="text-gray-600">
                {score === questions.length ? 'Perfect! Excellent work! 🎉' :
                 score >= questions.length * 0.7 ? 'Great job! Keep it up! 👍' :
                 'Good effort! Review the material and try again. 💪'}
              </p>
              <div className="mt-4">
                <button
                  onClick={resetAndGenerateNewQuiz}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
                >
                  Take Another Quiz
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}