'use client';

import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { ProcessedFile, SUPPORTED_FILE_TYPES, MAX_FILE_SIZE } from '@/lib/types';
import { validateFile, generateFileId, formatFileSize } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { Upload, File, AlertCircle, CheckCircle } from 'lucide-react';

interface FileUploadProps {
  onFilesSelected: (files: ProcessedFile[]) => void;
  maxFiles?: number;
  acceptMimeTypes?: string[];
  supportedText?: string;
}

export function FileUpload({ onFilesSelected, maxFiles = 10, acceptMimeTypes, supportedText }: FileUploadProps) {

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const processedFiles: ProcessedFile[] = acceptedFiles.map((file) => ({
        id: generateFileId(),
        originalFile: file,
        status: 'pending',
        originalSize: file.size,
      }));

      onFilesSelected(processedFiles);
    },
    [onFilesSelected]
  );

  const { getRootProps, getInputProps, isDragActive: dragActive, acceptedFiles, fileRejections } = useDropzone({
    onDrop,
    accept: (acceptMimeTypes && acceptMimeTypes.length > 0)
      ? acceptMimeTypes.reduce((acc, mimeType) => ({ ...acc, [mimeType]: [] }), {})
      : Object.values(SUPPORTED_FILE_TYPES).reduce((acc, mimeType) => ({ ...acc, [mimeType]: [] }), {}),
    maxSize: MAX_FILE_SIZE,
    maxFiles,
    validator: (file) => {
      const validation = validateFile(file as File);
      if (!validation.valid) {
        return {
          code: 'validation-error',
          message: validation.error || 'File validation failed',
        };
      }
      return null;
    },
  });

  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        className={cn(
          'relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors',
          dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400',
          'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center space-y-4">
          <Upload className="w-12 h-12 text-gray-400" />
          <div>
            <p className="text-lg font-medium text-gray-900">
              {dragActive ? 'Drop files here' : 'Drag & drop files here'}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              or click to select files
            </p>
          </div>
          <div className="text-xs text-gray-500">
            <p>{supportedText || 'Supported: .docx, .xlsx, .pptx, .ipynb'}</p>
            <p>Max size: {formatFileSize(MAX_FILE_SIZE)} per file</p>
          </div>
        </div>
      </div>

      {fileRejections.length > 0 && (
        <div className="mt-4 space-y-2">
          {fileRejections.map(({ file, errors }) => (
            <div key={file.name} className="flex items-center space-x-2 p-3 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <div className="flex-1">
                <p className="text-sm font-medium text-red-800">{file.name}</p>
                <p className="text-xs text-red-600">{errors[0]?.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {acceptedFiles.length > 0 && (
        <div className="mt-4 space-y-2">
          <h3 className="text-sm font-medium text-gray-900">Selected Files:</h3>
          {acceptedFiles.map((file) => (
            <div key={file.name} className="flex items-center space-x-2 p-3 bg-green-50 border border-green-200 rounded-md">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">{file.name}</p>
                <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}