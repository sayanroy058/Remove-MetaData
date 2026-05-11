'use client';

import { useState } from 'react';
import { FileUpload } from '@/components/FileUpload';
import { FileProcessor } from '@/components/FileProcessor';
import { ProcessedFile } from '@/lib/types';
import { Book, AlertCircle } from 'lucide-react';

export default function NotebooksPage() {
  const [files, setFiles] = useState<ProcessedFile[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFilesSelected = (newFiles: ProcessedFile[]) => {
    setFiles(prev => [...prev, ...newFiles.map(f => ({ ...f, outputFormat: 'html' as const }))]);
    setError(null);
  };

  const processFile = async (file: ProcessedFile) => {
    setError(null);
    try {
      setFiles(prev => prev.map(f => (f.id === file.id ? { ...f, status: 'processing' } : f)));
      const formData = new FormData();
      formData.append('file', file.originalFile);
      formData.append('format', file.outputFormat || 'html');
      const response = await fetch('/api/convert-ipynb', { method: 'POST', body: formData });
      if (!response.ok) {
        throw new Error(`Conversion failed: ${response.statusText}`);
      }
      const blob = await response.blob();
      const metaHeader = response.headers.get('X-Metadata-Removed');
      const metadataRemoved = metaHeader ? JSON.parse(metaHeader) : [];
      const disposition = response.headers.get('Content-Disposition');
      let downloadName: string | undefined;
      if (disposition) {
        const match = /filename="?([^";]+)"?/i.exec(disposition);
        if (match) downloadName = match[1];
      }
      setFiles(prev => prev.map(f => (
        f.id === file.id
          ? { ...f, status: 'completed', processedBlob: blob, processedSize: blob.size, metadataRemoved, downloadName }
          : f
      )));
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      setFiles(prev => prev.map(f => (f.id === file.id ? { ...f, status: 'error', error: msg } : f)));
      setError(msg);
    }
  };

  const downloadFile = (file: ProcessedFile) => {
    if (!file.processedBlob) return;
    const url = URL.createObjectURL(file.processedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.downloadName || file.originalFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const clearAllFiles = () => {
    setFiles([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <div className="bg-white p-4 rounded-full shadow-lg">
              <Book className="w-12 h-12 text-blue-600" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Notebook Converter</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Convert Jupyter notebooks (.ipynb) to HTML or PDF without executing code and with metadata scrubbed.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              <p className="text-red-800">{error}</p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <FileUpload
            onFilesSelected={handleFilesSelected}
            acceptMimeTypes={[ 'application/json' ]}
            supportedText="Supported: .ipynb"
          />
        </div>

        {files.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Conversion Queue</h2>
              <button onClick={clearAllFiles} className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors">Clear All</button>
            </div>
            <FileProcessor files={files} onProcessFile={processFile} onDownloadFile={downloadFile} />
          </div>
        )}
      </div>
    </div>
  );
}