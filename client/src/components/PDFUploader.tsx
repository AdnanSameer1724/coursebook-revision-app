'use client';

import { useState, useRef } from 'react';
import { Upload, FileText, X, UploadCloud, BookOpen } from 'lucide-react';

interface PDFUploaderProps {
  onPDFSelect: (pdf: any) => void;
}

export default function PDFUploader({ onPDFSelect }: PDFUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedPDFs, setUploadedPDFs] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

  const handleFileSelect = async (file: File) => {
    if (file.type !== 'application/pdf') {
      alert('Please select a PDF file');
      return;
    }

    const formData = new FormData();
    formData.append('pdf', file);

    try {
      const response = await fetch(`${API_BASE_URL}/pdf/upload`, {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        setUploadedPDFs(prev => [...prev, data.pdf]);
        onPDFSelect(data.pdf);
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload PDF');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    const pdfFile = files.find(file => file.type === 'application/pdf');
    
    if (pdfFile) {
      handleFileSelect(pdfFile);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const removePDF = (pdfId: string) => {
    setUploadedPDFs(prev => prev.filter(pdf => pdf.id !== pdfId));
  };

  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-gray-200/60 p-6">
      <div className="flex items-center space-x-3 mb-6">
        <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
          <UploadCloud className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Upload Coursebook</h2>
          <p className="text-sm text-gray-600">Upload your PDF textbooks to get started</p>
        </div>
      </div>
      
      {/* Enhanced Drag and Drop Area */}
      <div
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 ${
          isDragging 
            ? 'border-blue-400 bg-blue-50/50 scale-[1.02]' 
            : 'border-gray-300 hover:border-blue-300 hover:bg-blue-50/30'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="w-16 h-16 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Upload className="w-8 h-8 text-blue-500" />
        </div>
        <p className="text-lg font-medium text-gray-900 mb-2">
          Drop your PDF here
        </p>
        <p className="text-sm text-gray-600 mb-4">
          or click to browse files
        </p>
        <div className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
          <Upload className="w-4 h-4 mr-2" />
          Select PDF File
        </div>
        <p className="text-xs text-gray-500 mt-3">
          Supported format: PDF (max 10MB)
        </p>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInput}
        accept=".pdf"
        className="hidden"
      />

      {/* Uploaded PDFs List */}
      {uploadedPDFs.length > 0 && (
        <div className="mt-8">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
            <FileText className="w-5 h-5 mr-2 text-green-600" />
            Your Uploaded Books
          </h3>
          <div className="space-y-3">
            {uploadedPDFs.map((pdf) => (
              <div
                key={pdf.id}
                className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-200 hover:border-blue-300 transition-colors group"
              >
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5 text-red-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{pdf.originalName}</p>
                    <p className="text-sm text-gray-500">
                      {pdf.numPages} pages • {(pdf.size / (1024 * 1024)).toFixed(1)} MB
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => onPDFSelect(pdf)}
                    className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    View
                  </button>
                  <button
                    onClick={() => removePDF(pdf.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sample PDFs Section */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
          <BookOpen className="w-5 h-5 mr-2 text-purple-600" />
          Sample NCERT Textbooks
        </h3>
        <div className="grid gap-3">
          <button className="w-full text-left p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl border border-purple-200 hover:border-purple-300 transition-colors group">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="font-medium text-gray-900">NCERT Physics Part 1</p>
                <p className="text-sm text-gray-600">Class XI - Motion, Laws, Energy</p>
              </div>
            </div>
          </button>
          <button className="w-full text-left p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-200 hover:border-blue-300 transition-colors group">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="font-medium text-gray-900">NCERT Physics Part 2</p>
                <p className="text-sm text-gray-600">Class XI - Waves, Thermodynamics</p>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}