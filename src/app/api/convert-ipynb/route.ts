import { NextRequest, NextResponse } from 'next/server';
import { parseNotebook, scrubNotebookMetadata, renderNotebookToHtml, OutputFormat } from '@/lib/ipynb';
import puppeteer from 'puppeteer';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const format = (formData.get('format') as string | null)?.toLowerCase() as OutputFormat | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }

    const extension = file.name.split('.').pop()?.toLowerCase();
    if (extension !== 'ipynb') {
      return NextResponse.json({ success: false, error: 'Unsupported file type' }, { status: 400 });
    }

    const targetFormat: OutputFormat = format === 'pdf' ? 'pdf' : 'html';
    const jsonText = await file.text();
    const nb = parseNotebook(jsonText);
    const { notebook: scrubbed, removed } = scrubNotebookMetadata(nb);
    const html = renderNotebookToHtml(scrubbed);

    if (targetFormat === 'html') {
      const headers = new Headers();
      headers.set('Content-Type', 'text/html; charset=utf-8');
      const base = file.name.replace(/\.ipynb$/i, '');
      headers.set('Content-Disposition', `attachment; filename="${base}.html"`);
      headers.set('X-Metadata-Removed', JSON.stringify(removed));
      return new NextResponse(html, { status: 200, headers });
    }

    const browser = await puppeteer.launch({
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      headless: true,
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
    await browser.close();

    const headers = new Headers();
    headers.set('Content-Type', 'application/pdf');
    const base = file.name.replace(/\.ipynb$/i, '');
    headers.set('Content-Disposition', `attachment; filename="${base}.pdf"`);
    headers.set('X-Metadata-Removed', JSON.stringify(removed));
    const body = new Blob([Uint8Array.from(pdfBuffer)], { type: 'application/pdf' });
    return new NextResponse(body, { status: 200, headers });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: 'Conversion failed',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}