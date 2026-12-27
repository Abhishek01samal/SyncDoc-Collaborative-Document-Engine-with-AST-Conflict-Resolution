import { AstNode } from './documentService';
import { sanitizeHtml, sanitizePlainText } from '../utils/sanitize';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderNode(node: AstNode): string {
  const text = escapeHtml(sanitizePlainText(node.text));
  switch (node.type) {
    case 'heading':
      return `<h2>${text}</h2>`;
    case 'code':
      return `<pre><code>${text}</code></pre>`;
    case 'paragraph':
    default:
      return `<p>${text || '<br/>'}</p>`;
  }
}

export function exportAstToHtml(title: string, nodes: AstNode[]): string {
  const safeTitle = escapeHtml(sanitizePlainText(title) || 'Untitled Document');
  const body = nodes.map(renderNode).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 16px; line-height: 1.5; color: #1f2937; }
    h1,h2 { margin-bottom: 0.5rem; }
    p { margin: 0.75rem 0; }
    pre { background: #111827; color: #e5e7eb; padding: 12px; border-radius: 8px; overflow-x: auto; }
    code { font-family: Consolas, monospace; }
  </style>
</head>
<body>
  <h1>${safeTitle}</h1>
  ${body}
</body>
</html>`;
  return sanitizeHtml(html);
}
