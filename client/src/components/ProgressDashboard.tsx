// components/ProgressDashboard.tsx
'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, BookOpen, Target, Award, Calendar, BarChart3, RefreshCw } from 'lucide-react';

interface QuizAttempt {
  id: string;
  pdfName: string;
  score: number;
  totalQuestions: number;
  date: Date;
  timeSpent: number;
  questionTypes: {
    mcq: number;
    saq: number;
    laq: number;
  };
}

interface ProgressStats {
  totalQuizzes: number;
  averageScore: number;
  totalTimeSpent: number;
  streak: number;
  lastActivity: Date | null;
  strengths: string[];
  weaknesses: string[];
}

interface ProgressData {
  progress: ProgressStats;
  recentAttempts: QuizAttempt[];
}

export default function ProgressDashboard() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

  const fetchProgress = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/progress/default-user`); // Use actual user ID
      const result = await response.json();
      
      if (result.success) {
        setData({
          progress: result.progress,
          recentAttempts: result.recentAttempts.map((attempt: any) => ({
            ...attempt,
            date: new Date(attempt.date)
          }))
        });
      }
    } catch (error) {
      console.error('Error fetching progress:', error);
      // Fallback to mock data if API fails
      setData({
        progress: {
          totalQuizzes: 0,
          averageScore: 0,
          totalTimeSpent: 0,
          streak: 0,
          lastActivity: null,
          strengths: [],
          weaknesses: []
        },
        recentAttempts: []
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProgress();
  }, []);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Failed to load progress data</p>
        <button 
          onClick={fetchProgress}
          className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const { progress, recentAttempts } = data;

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-100';
    if (score >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Quizzes</p>
              <p className="text-2xl font-bold text-gray-900">{progress.totalQuizzes}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <BookOpen className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Average Score</p>
              <p className="text-2xl font-bold text-gray-900">{Math.round(progress.averageScore)}%</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Study Time</p>
              <p className="text-2xl font-bold text-gray-900">{progress.totalTimeSpent}m</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <Calendar className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Current Streak</p>
              <p className="text-2xl font-bold text-gray-900">{progress.streak} days</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-lg">
              <Award className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Recent Quiz Attempts</h3>
          <button 
            onClick={fetchProgress}
            className="flex items-center space-x-2 text-sm text-blue-600 hover:text-blue-700"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
        </div>
        
        {recentAttempts.length === 0 ? (
          <div className="text-center py-8">
            <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No quiz attempts yet</p>
            <p className="text-sm text-gray-400 mt-1">Complete your first quiz to see progress here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentAttempts.map((attempt) => (
              <div key={attempt.id} className="border rounded-lg p-4 hover:bg-gray-50">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-medium text-gray-900">{attempt.pdfName}</h4>
                    <p className="text-sm text-gray-500">
                      {attempt.date.toLocaleDateString()} • {attempt.timeSpent} minutes
                    </p>
                  </div>
                  <div className={`px-3 py-1 rounded-full ${getScoreBgColor(attempt.score)}`}>
                    <span className={`font-bold ${getScoreColor(attempt.score)}`}>
                      {Math.round((attempt.score / attempt.totalQuestions) * 100)}%
                    </span>
                  </div>
                </div>
                
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Score: {attempt.score}/{attempt.totalQuestions}</span>
                  <span>
                    MCQ: {attempt.questionTypes.mcq} • 
                    SAQ: {attempt.questionTypes.saq} • 
                    LAQ: {attempt.questionTypes.laq}
                  </span>
                </div>
                
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div 
                    className={`h-2 rounded-full ${
                      (attempt.score/attempt.totalQuestions)*100 >= 80 ? 'bg-green-600' :
                      (attempt.score/attempt.totalQuestions)*100 >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${(attempt.score/attempt.totalQuestions)*100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Study Recommendations - Now based on actual performance */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Study Recommendations</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">Keep Practicing!</h4>
            <p className="text-blue-700 text-sm">
              {progress.totalQuizzes === 0 
                ? 'Start with your first quiz to build your learning profile.'
                : `You've completed ${progress.totalQuizzes} quizzes with ${Math.round(progress.averageScore)}% average score.`}
            </p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg">
            <h4 className="font-medium text-green-900 mb-2">Next Steps</h4>
            <p className="text-green-700 text-sm">
              {progress.averageScore >= 80 
                ? 'Excellent progress! Consider more challenging topics.'
                : 'Focus on reviewing incorrect answers to improve your score.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}