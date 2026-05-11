import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';
import { SUPPORTED_FILE_TYPES } from '@/lib/types';

interface ProcessingResult {
  buffer: ArrayBuffer;
  processedSize: number;
  metadataRemoved: string[];
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }

    const extension = file.name.split('.').pop()?.toLowerCase();
    
    if (!['docx', 'xlsx', 'pptx'].includes(extension || '')) {
      return NextResponse.json(
        { success: false, error: 'Unsupported file type' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    
    let result: ProcessingResult;

    switch (extension) {
      case 'docx':
        result = await processWordDocument(arrayBuffer, file.name);
        break;
      case 'xlsx':
        result = await processExcelDocument(arrayBuffer, file.name);
        break;
      case 'pptx':
        result = await processPowerPointDocument(arrayBuffer, file.name);
        break;
      default:
        throw new Error('Unsupported file type');
    }

    const headers = new Headers();
    const mime = SUPPORTED_FILE_TYPES[extension as keyof typeof SUPPORTED_FILE_TYPES] || 'application/octet-stream';
    headers.set('Content-Type', mime);
    headers.set('Content-Disposition', `attachment; filename="${file.name}"`);
    headers.set('X-Metadata-Removed', JSON.stringify(result.metadataRemoved));

    return new NextResponse(result.buffer, { status: 200, headers });
  } catch (error) {
    console.error('Processing error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to process file',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

async function processWordDocument(arrayBuffer: ArrayBuffer, filename: string): Promise<ProcessingResult> {
  try {
    const zip = new JSZip();
    const zipContent = await zip.loadAsync(arrayBuffer);
    const metadataRemoved: string[] = [];

    // Sanitize core properties (keep file, blank sensitive values)
    const coreXml = zipContent.file('docProps/core.xml');
    if (coreXml) {
      let content = await coreXml.async('text');
      content = content
        .replace(/<dc:creator>[\s\S]*?<\/dc:creator>/g, '<dc:creator/>')
        .replace(/<cp:lastModifiedBy>[\s\S]*?<\/cp:lastModifiedBy>/g, '<cp:lastModifiedBy/>')
        .replace(/<dcterms:created[\s\S]*?<\/dcterms:created>/g, '')
        .replace(/<dcterms:modified[\s\S]*?<\/dcterms:modified>/g, '');
      zipContent.file('docProps/core.xml', content);
      metadataRemoved.push('Core Properties');
    }

    // Sanitize custom properties (remove all properties, keep empty root)
    const customXml = zipContent.file('docProps/custom.xml');
    if (customXml) {
      const emptyCustom = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
        '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" ' +
        'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"></Properties>';
      zipContent.file('docProps/custom.xml', emptyCustom);
      metadataRemoved.push('Custom Properties');
    }

    // Sanitize application properties (blank common fields)
    const appXml = zipContent.file('docProps/app.xml');
    if (appXml) {
      let content = await appXml.async('text');
      content = content
        .replace(/<Company>[\s\S]*?<\/Company>/g, '<Company/>')
        .replace(/<Manager>[\s\S]*?<\/Manager>/g, '<Manager/>')
        .replace(/<HyperlinksChanged>[\s\S]*?<\/HyperlinksChanged>/g, '<HyperlinksChanged>false<\/HyperlinksChanged>');
      zipContent.file('docProps/app.xml', content);
      metadataRemoved.push('Application Properties');
    }

    // Generate new ZIP
    const newZipContent = await zipContent.generateAsync({ type: 'arraybuffer' });
    return {
      buffer: newZipContent,
      processedSize: newZipContent.byteLength,
      metadataRemoved,
    };
  } catch (error) {
    throw new Error(`Word document processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

async function processExcelDocument(arrayBuffer: ArrayBuffer, filename: string): Promise<ProcessingResult> {
  try {
    const zip = new JSZip();
    const zipContent = await zip.loadAsync(arrayBuffer);
    const metadataRemoved: string[] = [];

    // Sanitize core properties
    const coreXml = zipContent.file('docProps/core.xml');
    if (coreXml) {
      let content = await coreXml.async('text');
      content = content
        .replace(/<dc:creator>[\s\S]*?<\/dc:creator>/g, '<dc:creator/>')
        .replace(/<cp:lastModifiedBy>[\s\S]*?<\/cp:lastModifiedBy>/g, '<cp:lastModifiedBy/>')
        .replace(/<dcterms:created[\s\S]*?<\/dcterms:created>/g, '')
        .replace(/<dcterms:modified[\s\S]*?<\/dcterms:modified>/g, '');
      zipContent.file('docProps/core.xml', content);
      metadataRemoved.push('Core Properties');
    }

    // Sanitize custom properties (keep empty root)
    const customXml = zipContent.file('docProps/custom.xml');
    if (customXml) {
      const emptyCustom = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
        '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" ' +
        'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"></Properties>';
      zipContent.file('docProps/custom.xml', emptyCustom);
      metadataRemoved.push('Custom Properties');
    }

    // Sanitize application properties
    const appXml = zipContent.file('docProps/app.xml');
    if (appXml) {
      let content = await appXml.async('text');
      content = content
        .replace(/<Company>[\s\S]*?<\/Company>/g, '<Company/>')
        .replace(/<Manager>[\s\S]*?<\/Manager>/g, '<Manager/>');
      zipContent.file('docProps/app.xml', content);
      metadataRemoved.push('Application Properties');
    }

    // Generate new ZIP
    const newZipContent = await zipContent.generateAsync({ type: 'arraybuffer' });
    return {
      buffer: newZipContent,
      processedSize: newZipContent.byteLength,
      metadataRemoved,
    };
  } catch (error) {
    throw new Error(`Excel document processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

async function processPowerPointDocument(arrayBuffer: ArrayBuffer, filename: string): Promise<ProcessingResult> {
  try {
    const zip = new JSZip();
    const zipContent = await zip.loadAsync(arrayBuffer);
    const metadataRemoved: string[] = [];

    // Sanitize core properties
    const coreXml = zipContent.file('docProps/core.xml');
    if (coreXml) {
      let content = await coreXml.async('text');
      content = content
        .replace(/<dc:creator>[\s\S]*?<\/dc:creator>/g, '<dc:creator/>')
        .replace(/<cp:lastModifiedBy>[\s\S]*?<\/cp:lastModifiedBy>/g, '<cp:lastModifiedBy/>')
        .replace(/<dcterms:created[\s\S]*?<\/dcterms:created>/g, '')
        .replace(/<dcterms:modified[\s\S]*?<\/dcterms:modified>/g, '');
      zipContent.file('docProps/core.xml', content);
      metadataRemoved.push('Core Properties');
    }

    // Sanitize custom properties
    const customXml = zipContent.file('docProps/custom.xml');
    if (customXml) {
      const emptyCustom = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
        '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" ' +
        'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"></Properties>';
      zipContent.file('docProps/custom.xml', emptyCustom);
      metadataRemoved.push('Custom Properties');
    }

    // Sanitize application properties
    const appXml = zipContent.file('docProps/app.xml');
    if (appXml) {
      let content = await appXml.async('text');
      content = content
        .replace(/<Company>[\s\S]*?<\/Company>/g, '<Company/>')
        .replace(/<Manager>[\s\S]*?<\/Manager>/g, '<Manager/>');
      zipContent.file('docProps/app.xml', content);
      metadataRemoved.push('Application Properties');
    }

    // Generate new ZIP
    const newZipContent = await zipContent.generateAsync({ type: 'arraybuffer' });
    return {
      buffer: newZipContent,
      processedSize: newZipContent.byteLength,
      metadataRemoved,
    };
  } catch (error) {
    throw new Error(`PowerPoint document processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}