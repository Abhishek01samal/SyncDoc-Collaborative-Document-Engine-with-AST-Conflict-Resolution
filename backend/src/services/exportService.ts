import { sanitizeHtml, sanitizePlainText } from '../utils/sanitize';
import type { AstNode } from './documentService';

function escapeText(text: string): string {
  return sanitizePlainText(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderNode(node: AstNode): string {
  const children = Array.isArray(node.children) && node.children.length
    ? node.children.map(renderNode).join('')
    : '';

  switch (node.type) {
    case 'heading': {
      const levelRaw = typeof node.meta?.level === 'number' ? node.meta.level : 1;
      const level = Math.min(3, Math.max(1, levelRaw));
      const tag = `h${level}`;
      return `<${tag}>${escapeText(node.text)}${children}</${tag}>`;
    }
    case 'code':
      return `<pre><code>${escapeText(node.text)}</code></pre>${children}`;
    case 'paragraph':
    default:
      return `<p>${escapeText(node.text)}${children}</p>`;
  }
}

export function renderAstToHtml(title: string, nodes: AstNode[]): string {
  const safeTitle = escapeText(title || 'Untitled Document');
  const body = (Array.isArray(nodes) ? nodes : []).map(renderNode).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 2rem auto; max-width: 800px; line-height: 1.5; color: #111; }
    pre { background: #f5f5f5; padding: 1rem; overflow-x: auto; border-radius: 6px; }
    code { font-family: Consolas, monospace; }
  </style>
</head>
<body>
  ${body}
</body>
</html>`;

  return sanitizeHtml(html);
}
