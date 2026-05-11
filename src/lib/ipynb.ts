export type OutputFormat = 'html' | 'pdf';

interface NotebookCell {
  cell_type: 'markdown' | 'code' | string;
  source?: string[] | string;
  outputs?: Array<any>;
  execution_count?: number | null;
  metadata?: Record<string, any>;
  id?: string;
}

interface Notebook {
  cells: NotebookCell[];
  metadata?: Record<string, any>;
  nbformat?: number;
  nbformat_minor?: number;
}

export function parseNotebook(json: string): Notebook {
  const nb = JSON.parse(json);
  if (!nb || !Array.isArray(nb.cells)) {
    throw new Error('Invalid notebook structure');
  }
  return nb as Notebook;
}

export function scrubNotebookMetadata(nb: Notebook): { notebook: Notebook; removed: string[] } {
  const removed: string[] = [];

  if (nb.metadata && Object.keys(nb.metadata).length > 0) {
    removed.push('Notebook Metadata');
    nb.metadata = {};
  }

  nb.cells = nb.cells.map((cell) => {
    const updated: NotebookCell = { ...cell };

    if (updated.metadata && Object.keys(updated.metadata).length > 0) {
      removed.push('Cell Metadata');
      updated.metadata = {};
    }

    if (typeof updated.execution_count !== 'undefined') {
      removed.push('Execution Count');
      updated.execution_count = null;
    }

    if ('id' in updated) {
      removed.push('Cell ID');
      delete (updated as any).id;
    }

    return updated;
  });

  return { notebook: nb, removed };
}

function normalizeSource(src?: string[] | string): string {
  if (!src) return '';
  return Array.isArray(src) ? src.join('') : src;
}

export function renderNotebookToHtml(nb: Notebook): string {
  const head = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Notebook</title>
    <style>
      body{font-family:ui-sans-serif,system-ui,Segoe UI,Roboto,Helvetica,Arial;line-height:1.6;padding:24px;background:#fafafa;color:#111}
      .cell{background:#fff;border:1px solid #e5e7eb;border-radius:8px;margin:12px 0;padding:16px;box-shadow:0 1px 2px rgba(0,0,0,0.04)}
      .code pre{background:#0b1021;color:#e6e6e6;padding:12px;border-radius:6px;overflow:auto}
      .outputs{margin-top:8px}
      .output{background:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;padding:8px;margin-top:6px;white-space:pre-wrap}
      h1,h2,h3{margin-top:0}
    </style>
  </head><body>`;

  const parts: string[] = [head];

  for (const cell of nb.cells) {
    if (cell.cell_type === 'markdown') {
      const src = normalizeSource(cell.source);
      const html = renderMarkdown(src);
      parts.push(`<div class="cell markdown">${html}</div>`);
    } else if (cell.cell_type === 'code') {
      const src = normalizeSource(cell.source);
      parts.push(`<div class="cell code"><pre><code>${escapeHtml(src)}</code></pre>`);
      if (cell.outputs && cell.outputs.length > 0) {
        parts.push(`<div class="outputs">`);
        for (const out of cell.outputs) {
          const text = extractOutputText(out);
          if (text) parts.push(`<div class="output">${escapeHtml(text)}</div>`);
        }
        parts.push(`</div>`);
      }
      parts.push(`</div>`);
    } else {
      const src = normalizeSource(cell.source);
      if (src) parts.push(`<div class="cell"><pre>${escapeHtml(src)}</pre></div>`);
    }
  }

  parts.push(`</body></html>`);
  return parts.join('');
}

function renderMarkdown(md: string): string {
  // lightweight markdown: headers, bold/italic, links, code
  let html = md;
  html = html.replace(/^### (.*)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.*)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.*)$/gm, '<h1>$1</h1>');
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2">$1</a>');
  html = html.replace(/\n{2,}/g, '</p><p>');
  html = `<p>${html}</p>`;
  return html;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function extractOutputText(out: any): string | null {
  if (!out) return null;
  if (typeof out.text === 'string') return out.text;
  if (Array.isArray(out.text)) return out.text.join('');
  if (out.data) {
    if (typeof out.data['text/plain'] === 'string') return out.data['text/plain'];
    if (Array.isArray(out.data['text/plain'])) return out.data['text/plain'].join('');
  }
  if (out.name === 'stdout' && out.text) {
    return Array.isArray(out.text) ? out.text.join('') : out.text;
  }
  return null;
}