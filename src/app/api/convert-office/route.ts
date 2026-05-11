import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import puppeteer from 'puppeteer';

async function docxToHtml(arrayBuffer: ArrayBuffer): Promise<string> {
  const buffer = Buffer.from(new Uint8Array(arrayBuffer));
  const result = await mammoth.convertToHtml({ buffer });
  const content = result.value || '';
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>DOCX</title>
  <style>body{font-family:ui-sans-serif,system-ui,Segoe UI,Roboto,Helvetica,Arial;padding:24px;color:#111;line-height:1.6}</style>
  </head><body>${content}</body></html>`;
}

async function pptxToHtml(arrayBuffer: ArrayBuffer): Promise<string> {
  const zip = await new JSZip().loadAsync(arrayBuffer);
  const slideFiles = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort();
  const parts: string[] = [
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>PPTX</title>',
    '<style>body{font-family:ui-sans-serif,system-ui,Segoe UI,Roboto,Helvetica,Arial;padding:24px;color:#111;line-height:1.6}.slide{border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin:12px 0;background:#fff}</style>',
    '</head><body>'
  ];
  for (let i = 0; i < slideFiles.length; i++) {
    const xml = await zip.file(slideFiles[i])!.async('text');
    const texts = Array.from(xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)).map(m => m[1]);
    const content = texts.length > 0 ? texts.map(t => `<p>${escapeHtml(t)}</p>`).join('') : '<p>(No text content)</p>';
    parts.push(`<div class="slide"><h2>Slide ${i + 1}</h2>${content}</div>`);
  }
  parts.push('</body></html>');
  return parts.join('');
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['docx', 'pptx'].includes(ext || '')) {
      return NextResponse.json({ success: false, error: 'Unsupported file type' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const html = ext === 'docx' ? await docxToHtml(arrayBuffer) : await pptxToHtml(arrayBuffer);

    const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'], headless: true });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
    await browser.close();

    const headers = new Headers();
    headers.set('Content-Type', 'application/pdf');
    const base = file.name.replace(/\.(docx|pptx)$/i, '');
    headers.set('Content-Disposition', `attachment; filename="${base}.pdf"`);
    const body = new Blob([Uint8Array.from(pdfBuffer)], { type: 'application/pdf' });
    return new NextResponse(body, { status: 200, headers });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Conversion failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}