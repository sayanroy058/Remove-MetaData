'use client';

import { ProcessedFile } from '@/lib/types';
import { formatFileSize, downloadFile } from '@/lib/utils';
import { FileText, Download, Loader2, AlertCircle, CheckCircle } from 'lucide-react';

interface FileProcessorProps {
  files: ProcessedFile[];
  onProcessFile: (file: ProcessedFile) => Promise<void>;
  onDownloadFile: (file: ProcessedFile) => void;
}

export function FileProcessor({ files, onProcessFile, onDownloadFile }: FileProcessorProps) {
  if (files.length === 0) {
    return null;
  }

  const getFileIcon = (filename: string) => {
    const extension = filename.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'docx':
        return <FileText className="w-5 h-5 text-blue-500" />;
      case 'xlsx':
        return <FileText className="w-5 h-5 text-green-500" />;
      case 'pptx':
        return <FileText className="w-5 h-5 text-orange-500" />;
      default:
        return <FileText className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusIcon = (status: ProcessedFile['status']) => {
    switch (status) {
      case 'pending':
        return <div className="w-5 h-5 bg-gray-200 rounded-full" />;
      case 'processing':
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
    }
  };

  const getStatusText = (status: ProcessedFile['status']) => {
    switch (status) {
      case 'pending':
        return 'Ready to process';
      case 'processing':
        return 'Processing...';
      case 'completed':
        return 'Completed';
      case 'error':
        return 'Processing failed';
    }
  };

  const allCompleted = files.every(file => file.status === 'completed');
  const hasError = files.some(file => file.status === 'error');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Files to Process</h3>
        <div className="flex space-x-2">
          {allCompleted && (
            <button
              onClick={() => {
                files.forEach(file => {
                  if (file.processedBlob) {
                    downloadFile(file.processedBlob, file.originalFile.name);
                  }
                });
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Download className="w-4 h-4" />
              <span>Download All</span>
            </button>
          )}
          {!allCompleted && !hasError && (
            <button
              onClick={() => {
                files.forEach(file => {
                  if (file.status === 'pending') {
                    onProcessFile(file);
                  }
                });
              }}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
            >
              Process All
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {files.map((file) => (
          <div
            key={file.id}
            className="border rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                {getFileIcon(file.originalFile.name)}
              </div>
              
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {file.originalFile.name}
                </p>
                <p className="text-xs text-gray-500">
                  {formatFileSize(file.originalSize)}
                  {file.processedSize && (
                    <span className="ml-2 text-green-600">
                      → {formatFileSize(file.processedSize)}
                    </span>
                  )}
                </p>
                {file.metadataRemoved && file.metadataRemoved.length > 0 && (
                  <p className="text-xs text-gray-600 mt-1">
                    Removed: {file.metadataRemoved.join(', ')}
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                {getStatusIcon(file.status)}
                <span className="text-sm text-gray-600">{getStatusText(file.status)}</span>
              </div>

              <div className="flex space-x-2">
                {file.status === 'pending' && (
                  <button
                    onClick={() => onProcessFile(file)}
                    className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                  >
                    Process
                  </button>
                )}
                {file.status === 'pending' && file.originalFile.name.toLowerCase().endsWith('.ipynb') && (
                  <select
                    defaultValue={file.outputFormat || 'html'}
                    onChange={(e) => { (file as any).outputFormat = e.target.value as 'html' | 'pdf'; }}
                    className="px-2 py-1 border rounded text-sm"
                  >
                    <option value="html">HTML</option>
                    <option value="pdf">PDF</option>
                  </select>
                )}
                {file.status === 'completed' && file.processedBlob && (
                  <button
                    onClick={() => onDownloadFile(file)}
                    className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors flex items-center space-x-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </button>
                )}
                {file.status === 'error' && (
                  <button
                    onClick={() => onProcessFile(file)}
                    className="px-3 py-1 bg-orange-600 text-white text-sm rounded hover:bg-orange-700 transition-colors"
                  >
                    Retry
                  </button>
                )}
              </div>
            </div>

            {file.error && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-800">{file.error}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}