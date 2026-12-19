import { DocumentModel } from '../models/Document';
import { sanitizePlainText } from '../utils/sanitize';

export type AstNode = {
  id: string;
  type: 'heading' | 'paragraph' | 'code';
  text: string;
  children?: AstNode[];
  meta?: Record<string, unknown>;
};

function normalizeNodes(nodes: AstNode[]): AstNode[] {
  return nodes.map((n) => ({
    id: sanitizePlainText(n.id).slice(0, 100),
    type: n.type,
    text: sanitizePlainText(n.text),
    children: Array.isArray(n.children) ? normalizeNodes(n.children) : [],
    meta: n.meta && typeof n.meta === 'object' ? n.meta : {},
  }));
}

export async function listDocuments() {
  return DocumentModel.find({}, { title: 1, updatedAt: 1, createdAt: 1, version: 1 })
    .sort({ updatedAt: -1 })
    .lean();
}

export async function createDocument(title: string) {
  const doc = await DocumentModel.create({
    title: sanitizePlainText(title).slice(0, 200) || 'Untitled Document',
    nodes: [
      { id: 'h1', type: 'heading', text: sanitizePlainText(title) || 'Untitled Document', children: [] },
      { id: 'p1', type: 'paragraph', text: 'Start collaborating...', children: [] },
    ],
    updatedBy: 'system',
  });
  return doc.toObject();
}

export async function getDocument(id: string) {
  return DocumentModel.findById(id).lean();
}

export async function updateDocument(
  id: string,
  payload: { title?: string; nodes?: AstNode[]; updatedBy?: string }
) {
  const update: Record<string, unknown> = {};
  if (typeof payload.title === 'string') update.title = sanitizePlainText(payload.title).slice(0, 200);
  if (Array.isArray(payload.nodes)) update.nodes = normalizeNodes(payload.nodes);
  if (typeof payload.updatedBy === 'string') update.updatedBy = sanitizePlainText(payload.updatedBy).slice(0, 100);
  const doc = await DocumentModel.findById(id);
  if (!doc) return null;
  Object.assign(doc, update);
  await doc.save();
  return doc.toObject();
}
