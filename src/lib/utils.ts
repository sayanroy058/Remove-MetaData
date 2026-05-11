import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { SupportedFileType, SUPPORTED_FILE_TYPES, MAX_FILE_SIZE } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() || '';
}

export function isSupportedFileType(file: File): boolean {
  const extension = getFileExtension(file.name) as SupportedFileType;
  if (!(extension in SUPPORTED_FILE_TYPES)) return false;
  if (extension === 'ipynb') {
    return file.type === SUPPORTED_FILE_TYPES[extension] || file.type === '' || file.type === 'text/plain' || file.type === 'application/octet-stream';
  }
  return file.type === SUPPORTED_FILE_TYPES[extension];
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function validateFile(file: File): { valid: boolean; error?: string } {
  if (!isSupportedFileType(file)) {
    return { valid: false, error: 'Unsupported file type. Please upload .docx, .xlsx, .pptx, or .ipynb files.' };
  }
  
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: `File size exceeds ${formatFileSize(MAX_FILE_SIZE)} limit.` };
  }
  
  return { valid: true };
}

export function generateFileId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

export function arrayBufferToBlob(arrayBuffer: ArrayBuffer, mimeType: string): Blob {
  return new Blob([arrayBuffer], { type: mimeType });
}

export function downloadFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}