'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, FileText, Search, BookOpen, Plus, MessageSquare, Trash2, Clock, Menu } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  confidence?: number;
  foundInPDF?: boolean;
}

interface ChatSession {
  id: string;
  title: string;
  pdfId: string;
  pdfName: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

interface ChatInterfaceProps {
  selectedPDF: any;
}

export default function ChatInterface({ selectedPDF }: ChatInterfaceProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

  // Initialize or load sessions from localStorage
  useEffect(() => {
    const savedSessions = localStorage.getItem('pdf-chat-sessions');
    if (savedSessions) {
      const parsedSessions = JSON.parse(savedSessions).map((session: any) => ({
        ...session,
        createdAt: new Date(session.createdAt),
        updatedAt: new Date(session.updatedAt),
        messages: session.messages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }))
      }));
      setSessions(parsedSessions);
      
      // Set the most recent session as current if no current session
      if (parsedSessions.length > 0 && !currentSession) {
        setCurrentSession(parsedSessions[parsedSessions.length - 1]);
      }
    }
  }, []);

  // Save sessions to localStorage whenever they change
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('pdf-chat-sessions', JSON.stringify(sessions));
    }
  }, [sessions]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentSession?.messages]);

  const createNewSession = () => {
    if (!selectedPDF) {
      alert('Please select a PDF first');
      return;
    }

    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: 'New Chat',
      pdfId: selectedPDF.id,
      pdfName: selectedPDF.originalName,
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    setSessions(prev => [...prev, newSession]);
    setCurrentSession(newSession);
    setInputMessage('');
  };

  const selectSession = (session: ChatSession) => {
    setCurrentSession(session);
    // Close sidebar on mobile after selection
    if (window.innerWidth < 1024) {
      setIsSidebarOpen(false);
    }
  };

  const deleteSession = (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessions(prev => prev.filter(session => session.id !== sessionId));
    if (currentSession?.id === sessionId) {
      setCurrentSession(sessions.length > 1 ? sessions.find(s => s.id !== sessionId) || null : null);
    }
  };

  const updateSessionTitle = (sessionId: string, newTitle: string) => {
    setSessions(prev => prev.map(session => 
      session.id === sessionId 
        ? { ...session, title: newTitle, updatedAt: new Date() }
        : session
    ));
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading || !selectedPDF || !currentSession) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    // Update current session with user message
    const updatedSession = {
      ...currentSession,
      messages: [...currentSession.messages, userMessage],
      updatedAt: new Date()
    };

    // Update session title based on first message
    if (currentSession.messages.length === 0) {
      const title = inputMessage.length > 30 ? inputMessage.substring(0, 30) + '...' : inputMessage;
      updatedSession.title = title;
    }

    setCurrentSession(updatedSession);
    setSessions(prev => prev.map(session => 
      session.id === currentSession.id ? updatedSession : session
    ));

    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/chat/pdf-answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pdfId: selectedPDF.id,
          question: inputMessage
        })
      });

      const data = await response.json();
      
      if (data.success) {
        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.answer,
          timestamp: new Date(),
          confidence: data.confidence,
          foundInPDF: data.foundInPDF
        };

        // Update session with assistant response
        const completedSession = {
          ...updatedSession,
          messages: [...updatedSession.messages, assistantMessage],
          updatedAt: new Date()
        };

        setCurrentSession(completedSession);
        setSessions(prev => prev.map(session => 
          session.id === currentSession.id ? completedSession : session
        ));
      } else {
        throw new Error(data.error || 'Failed to get answer');
      }
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error while searching the PDF. Please try again.',
        timestamp: new Date()
      };

      const errorSession = {
        ...updatedSession,
        messages: [...updatedSession.messages, errorMessage],
        updatedAt: new Date()
      };

      setCurrentSession(errorSession);
      setSessions(prev => prev.map(session => 
        session.id === currentSession.id ? errorSession : session
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 168) { // 7 days
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  // Calculate available height for messages container
  const calculateMessagesHeight = () => {
    const headerHeight = 80; // Approximate header height
    const inputHeight = 140; // Approximate input area height
    return `calc(100vh - ${headerHeight + inputHeight}px)`;
  };

  return (
    <div className="flex h-full bg-white rounded-2xl shadow-sm border border-gray-200/60 overflow-hidden">
      {/* Sidebar - Chat History */}
      <div className={`
        flex flex-col w-80 bg-gray-50 border-r border-gray-200/60 transition-all duration-300
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full absolute left-0 z-20 h-full'}
        lg:relative lg:translate-x-0
      `}>
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-200/60">
          <button
            onClick={createNewSession}
            disabled={!selectedPDF}
            className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="font-medium">New Chat</span>
          </button>
        </div>

        {/* Chat Sessions List */}
        <div className="flex-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
          {sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
                <MessageSquare className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="font-medium text-gray-900 mb-2">No chats yet</h3>
              <p className="text-gray-500 text-sm">
                Start a new chat to ask questions about your PDF
              </p>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {sessions
                .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
                .map((session) => (
                  <div
                    key={session.id}
                    onClick={() => selectSession(session)}
                    className={`
                      flex items-center justify-between p-3 rounded-lg cursor-pointer group transition-colors
                      ${currentSession?.id === session.id
                        ? 'bg-blue-50 border border-blue-200'
                        : 'hover:bg-gray-100'
                      }
                    `}
                  >
                    <div className="flex items-center space-x-3 min-w-0 flex-1">
                      <MessageSquare className={`w-4 h-4 flex-shrink-0 ${
                        currentSession?.id === session.id ? 'text-blue-600' : 'text-gray-400'
                      }`} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {session.title}
                        </p>
                        <div className="flex items-center space-x-2 text-xs text-gray-500">
                          <span className="truncate">{session.pdfName}</span>
                          <span>•</span>
                          <span>{formatTime(session.updatedAt)}</span>
                        </div>
                      </div>
                    </div>
                    
                    <button
                      onClick={(e) => deleteSession(session.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 rounded transition-all"
                    >
                      <Trash2 className="w-3 h-3 text-gray-400" />
                    </button>
                  </div>
                ))
              }
            </div>
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-gray-200/60">
          <div className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-gray-200">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">PDF AI Assistant</p>
              <p className="text-xs text-gray-500 truncate">
                {selectedPDF ? `Using: ${selectedPDF.originalName}` : 'No PDF selected'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-h-0"> {/* Added min-h-0 for proper flex sizing */}
        {/* Chat Header */}
        <div className="border-b border-gray-200/60 p-4 bg-white/50 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Menu className="w-5 h-5 text-gray-600" />
              </button>
              
              <div>
                <h3 className="font-semibold text-gray-900">
                  {currentSession?.title || 'PDF AI Assistant'}
                </h3>
                <p className="text-sm text-gray-600">
                  {currentSession 
                    ? `Chat about ${currentSession.pdfName}`
                    : selectedPDF 
                      ? `Ready to chat about ${selectedPDF.originalName}`
                      : 'Select a PDF to start chatting'
                  }
                </p>
              </div>
            </div>
            
            {currentSession && (
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <div className="flex items-center space-x-1">
                  <Clock className="w-4 h-4" />
                  <span>{formatTime(currentSession.updatedAt)}</span>
                </div>
                <span>{currentSession.messages.length} messages</span>
              </div>
            )}
          </div>
        </div>

        {/* Chat Messages - Fixed height container */}
        <div 
          ref={messagesContainerRef}
          className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/30"
          style={{ maxHeight: 'calc(100vh - 240px)' }} // Fixed height calculation
        >
          {!currentSession ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-8">
              <div className="w-20 h-20 bg-gradient-to-r from-purple-100 to-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-purple-500" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Ask Questions About Your PDF</h3>
              <p className="text-gray-600 max-w-md mx-auto mb-6">
                {selectedPDF 
                  ? `Start a conversation about "${selectedPDF.originalName}"`
                  : 'Select a PDF from the PDF Viewer tab to begin'
                }
              </p>
              
              {selectedPDF && (
                <div className="grid grid-cols-1 gap-4 max-w-2xl mx-auto">
                  <div className="p-4 bg-blue-50 rounded-lg text-left border border-blue-200">
                    <div className="flex items-center space-x-2 mb-3">
                      <FileText className="w-4 h-4 text-blue-600" />
                      <span className="text-sm font-medium text-blue-800">Example Questions</span>
                    </div>
                    <ul className="text-sm text-blue-700 space-y-2">
                      <li className="flex items-start space-x-2">
                        <span className="text-blue-500 mt-1">•</span>
                        <span>"What is the main topic of this PDF?"</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-blue-500 mt-1">•</span>
                        <span>"Explain the key concepts discussed"</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-blue-500 mt-1">•</span>
                        <span>"Find information about thermodynamics"</span>
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          ) : currentSession.messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-8">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Bot className="w-6 h-6 text-blue-500" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Start a Conversation</h3>
              <p className="text-gray-600 max-w-md mx-auto text-sm">
                Ask your first question about "{currentSession.pdfName}" and I'll search through the PDF to find the answer.
              </p>
            </div>
          ) : (
            currentSession.messages.map((message) => (
              <div
                key={message.id}
                className={`flex space-x-3 ${
                  message.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    message.role === 'user'
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-purple-100 text-purple-600'
                  }`}
                >
                  {message.role === 'user' ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>
                
                <div
                  className={`flex-1 max-w-[80%] ${
                    message.role === 'user' ? 'text-right' : ''
                  }`}
                >
                  <div
                    className={`inline-block rounded-2xl px-4 py-3 ${
                      message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-gray-200 text-gray-900 shadow-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed text-sm">{message.content}</p>
                    
                    {/* Additional info for assistant messages */}
                    {message.role === 'assistant' && (
                      <div className="mt-2 pt-2 border-t border-gray-200/50">
                        <div className="flex items-center justify-between text-xs">
                          <span className={`inline-flex items-center space-x-1 ${
                            message.foundInPDF ? 'text-green-600' : 'text-yellow-600'
                          }`}>
                            <FileText className="w-3 h-3" />
                            <span>
                              {message.foundInPDF 
                                ? `Found in PDF ${message.confidence ? ` • ${message.confidence}% confidence` : ''}`
                                : 'Information not found in PDF'
                              }
                            </span>
                          </span>
                          <span className="text-gray-500">
                            {message.timestamp.toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          
          {isLoading && (
            <div className="flex space-x-3">
              <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                <Bot className="w-4 h-4 text-purple-600" />
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3">
                <div className="flex space-x-2 mb-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <p className="text-xs text-gray-500">Searching PDF for answers...</p>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input - Fixed height area */}
        <div className="border-t border-gray-200/60 p-4 bg-white/50 flex-shrink-0">
          <div className="flex space-x-3">
            <div className="flex-1">
              <textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={
                  currentSession
                    ? `Ask a question about "${currentSession.pdfName}"...`
                    : 'Start a new chat to ask questions...'
                }
                disabled={!selectedPDF || isLoading || !currentSession}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                rows={2}
                style={{ maxHeight: '80px' }}
              />
            </div>
            <button
              onClick={sendMessage}
              disabled={!inputMessage.trim() || !selectedPDF || isLoading || !currentSession}
              className="self-end px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2 h-fit"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          
          {selectedPDF && (
            <div className="mt-2 text-center">
              <p className="text-xs text-gray-500">
                PDF AI Assistant • Ask specific questions about "{selectedPDF.originalName}"
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-10 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
}