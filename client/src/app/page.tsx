'use client';

import { useState } from 'react';
import PDFUploader from '@/components/PDFUploader';
import PDFViewer from '@/components/PDFViewer';
import QuizGenerator from '@/components/QuizGenerator';
import ChatInterface from '@/components/ChatInterface';
import ProgressDashboard from '@/components/ProgressDashboard';
import { FileText, MessageSquare, HelpCircle, BarChart3 } from 'lucide-react';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'pdf' | 'quiz' | 'chat' | 'progress'>('pdf');
  const [selectedPDF, setSelectedPDF] = useState<any>(null);
  const [quizResults, setQuizResults] = useState<any[]>([]);
  const [refreshProgress, setRefreshProgress] = useState(0);

  const tabs = [
    { id: 'pdf' as const, name: 'PDF Viewer', icon: FileText },
    { id: 'quiz' as const, name: 'Quiz Generator', icon: HelpCircle },
    { id: 'chat' as const, name: 'AI Assistant', icon: MessageSquare },
    { id: 'progress' as const, name: 'Progress', icon: BarChart3 },
  ];

  const handleQuizComplete = (results: any) => {
    setQuizResults(prev => [...prev, results]);
    // Trigger refresh of progress dashboard
    setRefreshProgress(prev => prev + 1);
    
    // Show success notification
    console.log('Quiz completed!', results);
  };

  const handleTabChange = (tab: 'pdf' | 'quiz' | 'chat' | 'progress') => {
    setActiveTab(tab);
    // Refresh progress data when switching to progress tab
    if (tab === 'progress') {
      setRefreshProgress(prev => prev + 1);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Enhanced Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200/60 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                CourseBook Revision
              </h1>
            </div>
            
            <nav className="flex space-x-1 bg-gray-100/80 rounded-xl p-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.name}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'pdf' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PDFUploader onPDFSelect={setSelectedPDF} />
            <PDFViewer pdf={selectedPDF} />
          </div>
        )}

        {activeTab === 'quiz' && (
          <QuizGenerator 
            selectedPDF={selectedPDF} 
            onQuizComplete={handleQuizComplete}
          />
        )}

        {activeTab === 'chat' && (
          <ChatInterface selectedPDF={selectedPDF} />
        )}

        {activeTab === 'progress' && (
          <ProgressDashboard key={refreshProgress} />
        )}
      </main>

      {/* Quiz Completion Toast Notification */}
      {quizResults.length > 0 && (
        <div className="fixed bottom-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg animate-in slide-in-from-right-5">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center">
              <BarChart3 className="w-3 h-3" />
            </div>
            <span className="font-medium">
              Quiz completed! {quizResults[quizResults.length - 1].percentage}% score
            </span>
          </div>
        </div>
      )}
    </div>
  );
}