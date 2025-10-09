'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Download, FileText } from 'lucide-react';

interface PDFViewerProps {
  pdf: any;
}

export default function PDFViewer({ pdf }: PDFViewerProps) {
  const [scale, setScale] = useState<number>(1.0);

  function zoomIn() {
    setScale(prev => Math.min(prev + 0.2, 2.0));
  }

  function zoomOut() {
    setScale(prev => Math.max(prev - 0.2, 0.5));
  }

  if (!pdf) {
    return (
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-gray-200/60 p-12 text-center">
        <div className="w-20 h-20 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <FileText className="w-10 h-10 text-blue-400" />
        </div>
        <h3 className="text-2xl font-semibold text-gray-900 mb-3">No PDF Selected</h3>
        <p className="text-gray-600 max-w-md mx-auto">
          Choose a PDF from the upload section to start viewing and interacting with your course material.
        </p>
      </div>
    );
  }

  const pdfUrl = pdf?.path ? `http://localhost:5000/${pdf.path}` : null;

  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-gray-200/60 h-full flex flex-col">
      {/* Enhanced PDF Viewer Header */}
      <div className="border-b border-gray-200/60 p-6 bg-white/50 rounded-t-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 truncate max-w-xs">
                {pdf.originalName}
              </h3>
              <p className="text-sm text-gray-600">
                {pdf.numPages || 'Unknown'} pages • {(pdf.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1 bg-gray-100 rounded-lg p-1">
              <button
                onClick={zoomOut}
                disabled={scale <= 0.5}
                className="p-2 rounded-lg hover:bg-white disabled:opacity-50 transition-colors"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4 text-gray-600" />
              </button>
              
              <span className="text-sm font-medium w-12 text-center text-gray-700">
                {Math.round(scale * 100)}%
              </span>
              
              <button
                onClick={zoomIn}
                disabled={scale >= 2.0}
                className="p-2 rounded-lg hover:bg-white disabled:opacity-50 transition-colors"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4 text-gray-600" />
              </button>
            </div>

            {pdfUrl && (
              <a
                href={pdfUrl}
                download={pdf.originalName}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                title="Download PDF"
              >
                <Download className="w-4 h-4" />
                <span className="text-sm font-medium">Download</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* PDF Document */}
      <div className="flex-1 overflow-auto p-6 bg-gray-50/50">
        {pdfUrl ? (
          <div className="flex justify-center">
            <div 
              className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden transition-transform duration-200"
              style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}
            >
              <iframe
                src={pdfUrl}
                width="800"
                height="600"
                className="border-0"
                title={pdf.originalName}
              />
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-red-400" />
            </div>
            <p className="text-red-600 font-medium">Failed to load PDF</p>
            <p className="text-gray-600 mt-1">Please try uploading the PDF again</p>
          </div>
        )}
      </div>

      {/* Enhanced PDF Footer */}
      <div className="border-t border-gray-200/60 p-4 bg-white/50 rounded-b-2xl">
        <div className="flex justify-between items-center text-sm text-gray-600">
          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-1">
              <FileText className="w-4 h-4" />
              <span>PDF Document</span>
            </span>
            <span>•</span>
            <span>Uploaded: {new Date(pdf.uploadDate).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span>Ready for learning</span>
          </div>
        </div>
      </div>
    </div>
  );
}