'use client';

import { useState } from 'react';
import { FileUpload } from '@/components/FileUpload';
import { FileProcessor } from '@/components/FileProcessor';
import { ProcessedFile } from '@/lib/types';
import { Shield, FileText, Download, AlertCircle } from 'lucide-react';

export default function Home() {
  const [files, setFiles] = useState<ProcessedFile[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFilesSelected = (newFiles: ProcessedFile[]) => {
    setFiles(prevFiles => [...prevFiles, ...newFiles]);
    setError(null);
  };

  const processFile = async (file: ProcessedFile) => {
    setError(null);

    try {
      setFiles(prevFiles => prevFiles.map(f => (f.id === file.id ? { ...f, status: 'processing' } : f)));

      const formData = new FormData();
      formData.append('file', file.originalFile);

      const isIpynb = file.originalFile.name.toLowerCase().endsWith('.ipynb');
      if (isIpynb) {
        formData.append('format', (file.outputFormat || 'html'));
      }

      const endpoint = isIpynb ? '/api/convert-ipynb' : '/api/process';
      const response = await fetch(endpoint, { method: 'POST', body: formData });

      if (!response.ok) {
        throw new Error(`Processing failed: ${response.statusText}`);
      }

      const blob = await response.blob();
      const metaHeader = response.headers.get('X-Metadata-Removed');
      const metadataRemoved = metaHeader ? JSON.parse(metaHeader) : [];
      const disposition = response.headers.get('Content-Disposition');
      let downloadName: string | undefined = undefined;
      if (disposition) {
        const match = /filename="?([^";]+)"?/i.exec(disposition);
        if (match) downloadName = match[1];
      }

      setFiles(prevFiles =>
        prevFiles.map(f =>
          f.id === file.id
            ? {
                ...f,
                status: 'completed',
                processedBlob: blob,
                processedSize: blob.size,
                metadataRemoved,
                downloadName,
              }
            : f
        )
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setFiles(prevFiles => prevFiles.map(f => (f.id === file.id ? { ...f, status: 'error', error: errorMessage } : f)));
      setError(errorMessage);
    } finally {
    }
  };

  const downloadFile = (file: ProcessedFile) => {
    if (file.processedBlob) {
      const url = URL.createObjectURL(file.processedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.downloadName || file.originalFile.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const clearAllFiles = () => {
    setFiles([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <div className="bg-white p-4 rounded-full shadow-lg">
              <Shield className="w-12 h-12 text-blue-600" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Metadata Remover
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Securely remove metadata from your Office documents while preserving content and file names.
            Use the navigation to access Notebook conversion and Office to PDF tools.
          </p>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2 text-center">
              Multiple Formats
            </h3>
            <p className="text-gray-600 text-center">
              Support for .docx, .xlsx, and .pptx files with complete metadata removal.
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center justify-center mb-4">
              <Shield className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2 text-center">
              Secure Processing
            </h3>
            <p className="text-gray-600 text-center">
              All processing happens server-side with no permanent file storage.
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center justify-center mb-4">
              <Download className="w-8 h-8 text-purple-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2 text-center">
              Original Names Preserved
            </h3>
            <p className="text-gray-600 text-center">
              Download cleaned files with original names and formatting intact.
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              <p className="text-red-800">{error}</p>
            </div>
          </div>
        )}

        {/* File Upload */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <FileUpload
            onFilesSelected={handleFilesSelected}
            acceptMimeTypes={[
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            ]}
            supportedText="Supported: .docx, .xlsx, .pptx"
          />
        </div>

        {/* File Processor */}
        {files.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Processing Queue</h2>
              <button
                onClick={clearAllFiles}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Clear All
              </button>
            </div>
            <FileProcessor
              files={files}
              onProcessFile={processFile}
              onDownloadFile={downloadFile}
            />
          </div>
        )}

        {/* Instructions */}
        <div className="mt-12 bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">How It Works</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">What We Remove</h3>
              <ul className="space-y-2 text-gray-600">
                <li className="flex items-start">
                  <span className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  Document properties (author, title, subject, keywords)
                </li>
                <li className="flex items-start">
                  <span className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  Creation and modification timestamps
                </li>
                <li className="flex items-start">
                  <span className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  Last modified by information
                </li>
                <li className="flex items-start">
                  <span className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  Comments and revision history
                </li>
                <li className="flex items-start">
                  <span className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  Hidden personal information
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">What We Preserve</h3>
              <ul className="space-y-2 text-gray-600">
                <li className="flex items-start">
                  <span className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  Document content and formatting
                </li>
                <li className="flex items-start">
                  <span className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  Images and embedded objects
                </li>
                <li className="flex items-start">
                  <span className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  Original file name and extension
                </li>
                <li className="flex items-start">
                  <span className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  Document structure and layout
                </li>
                <li className="flex items-start">
                  <span className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  Formulas and data (Excel)
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center text-gray-500">
          <p>&copy; 2024 Metadata Remover. All rights reserved.</p>
          <p className="mt-2">Your privacy is our priority. Files are processed securely and never stored.</p>
        </div>
      </div>
    </div>
  );
}