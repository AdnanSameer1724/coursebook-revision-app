'use client';

import { useState } from 'react';
import { TrendingUp, BookOpen, Target, Award, Calendar, BarChart3 } from 'lucide-react';

interface QuizAttempt {
  id: string;
  pdfName: string;
  score: number;
  totalQuestions: number;
  date: Date;
  timeSpent: number; // in minutes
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
  strengths: string[];
  weaknesses: string[];
  recentActivity: QuizAttempt[];
}

export default function ProgressDashboard() {
  const [stats, setStats] = useState<ProgressStats>({
    totalQuizzes: 12,
    averageScore: 78,
    totalTimeSpent: 245,
    strengths: ['Newton\'s Laws', 'Kinematics', 'Work and Energy'],
    weaknesses: ['Rotational Motion', 'Thermodynamics', 'Waves'],
    recentActivity: [
      {
        id: '1',
        pdfName: 'NCERT Physics Part 1',
        score: 8,
        totalQuestions: 10,
        date: new Date('2024-01-15'),
        timeSpent: 25,
        questionTypes: { mcq: 6, saq: 3, laq: 1 }
      },
      {
        id: '2',
        pdfName: 'NCERT Physics Part 2',
        score: 7,
        totalQuestions: 10,
        date: new Date('2024-01-14'),
        timeSpent: 30,
        questionTypes: { mcq: 5, saq: 3, laq: 2 }
      },
      {
        id: '3',
        pdfName: 'NCERT Physics Part 1',
        score: 9,
        totalQuestions: 10,
        date: new Date('2024-01-12'),
        timeSpent: 20,
        questionTypes: { mcq: 7, saq: 2, laq: 1 }
      }
    ]
  });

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
              <p className="text-2xl font-bold text-gray-900">{stats.totalQuizzes}</p>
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
              <p className="text-2xl font-bold text-gray-900">{stats.averageScore}%</p>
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
              <p className="text-2xl font-bold text-gray-900">{stats.totalTimeSpent}m</p>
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
              <p className="text-2xl font-bold text-gray-900">5 days</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-lg">
              <Award className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Strengths & Weaknesses */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <Target className="w-5 h-5 mr-2 text-green-600" />
            Your Strengths
          </h3>
          <div className="space-y-3">
            {stats.strengths.map((strength, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <span className="font-medium text-green-800">{strength}</span>
                <div className="text-green-600 font-bold">85%</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <BarChart3 className="w-5 h-5 mr-2 text-red-600" />
            Areas to Improve
          </h3>
          <div className="space-y-3">
            {stats.weaknesses.map((weakness, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                <span className="font-medium text-red-800">{weakness}</span>
                <div className="text-red-600 font-bold">45%</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Recent Quiz Attempts</h3>
        <div className="space-y-4">
          {stats.recentActivity.map((attempt) => (
            <div key={attempt.id} className="border rounded-lg p-4 hover:bg-gray-50">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h4 className="font-medium text-gray-900">{attempt.pdfName}</h4>
                  <p className="text-sm text-gray-500">
                    {attempt.date.toLocaleDateString()} • {attempt.timeSpent} minutes
                  </p>
                </div>
                <div className={`px-3 py-1 rounded-full ${getScoreBgColor((attempt.score/attempt.totalQuestions)*100)}`}>
                  <span className={`font-bold ${getScoreColor((attempt.score/attempt.totalQuestions)*100)}`}>
                    {((attempt.score/attempt.totalQuestions)*100).toFixed(0)}%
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
      </div>

      {/* Study Recommendations */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Study Recommendations</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">Focus on Rotational Motion</h4>
            <p className="text-blue-700 text-sm">
              Based on your quiz performance, consider reviewing chapters 7-9 on rotational dynamics.
            </p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg">
            <h4 className="font-medium text-green-900 mb-2">Practice More LAQs</h4>
            <p className="text-green-700 text-sm">
              Your long answer question scores are lower. Try generating more LAQ practice sets.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}