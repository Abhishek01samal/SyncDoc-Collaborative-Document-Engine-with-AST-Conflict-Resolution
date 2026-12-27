export type BlockType = 'heading' | 'paragraph' | 'code';

export type AstNode = {
  id: string;
  type: BlockType;
  text: string;
  children?: AstNode[];
  meta?: Record<string, unknown>;
};

export type DocumentDto = {
  _id: string;
  title: string;
  nodes: AstNode[];
  version: number;
  updatedAt: string;
  createdAt: string;
};

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || `Request failed: ${res.status}`);
  }
  return (await res.json()) as T;
}

export const api = {
  listDocuments: () => http<DocumentDto[]>('/api/documents'),
  createDocument: (title: string) =>
    http<DocumentDto>('/api/documents', { method: 'POST', body: JSON.stringify({ title }) }),
  getDocument: (id: string) => http<DocumentDto>(`/api/documents/${id}`),
  saveDocument: (id: string, payload: { title?: string; nodes?: AstNode[] }) =>
    http<DocumentDto>(`/api/documents/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  exportHtmlUrl: (id: string) => `${API_URL}/api/documents/${id}/export/html`,
};
