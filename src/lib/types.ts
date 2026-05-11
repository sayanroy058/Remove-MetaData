export interface ProcessedFile {
  id: string;
  originalFile: File;
  processedBlob?: Blob;
  status: 'pending' | 'processing' | 'completed' | 'error';
  error?: string;
  originalSize: number;
  processedSize?: number;
  metadataRemoved?: string[];
  outputFormat?: 'html' | 'pdf';
  downloadName?: string;
}

export interface ProcessingResponse {
  success: boolean;
  filename: string;
  data: ArrayBuffer;
  originalSize: number;
  processedSize: number;
  metadataRemoved: string[];
  error?: string;
}

export type SupportedFileType = 'docx' | 'xlsx' | 'pptx' | 'ipynb';

export const SUPPORTED_FILE_TYPES: Record<SupportedFileType, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ipynb: 'application/json'
};

export const MAX_FILE_SIZE = 200 * 1024 * 1024; // 200MB