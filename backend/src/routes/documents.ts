import { Router } from 'express';
import { z } from 'zod';
import {
  createDocument,
  getDocument,
  listDocuments,
  updateDocument,
} from '../services/documentService';
import { exportAstToHtml } from '../services/exportService';

const nodeSchema: z.ZodType<any> = z.lazy(() =>
  z.object({
    id: z.string().min(1).max(100),
    type: z.enum(['heading', 'paragraph', 'code']),
    text: z.string().max(20000).default(''),
    children: z.array(nodeSchema).default([]),
    meta: z.record(z.unknown()).optional(),
  })
);

const createSchema = z.object({
  title: z.string().min(1).max(200),
});

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  nodes: z.array(nodeSchema).optional(),
  updatedBy: z.string().max(100).optional(),
});

export const documentsRouter = Router();

documentsRouter.get('/', async (_req, res, next) => {
  try {
    const docs = await listDocuments();
    res.json(docs);
  } catch (err) {
    next(err);
  }
});

documentsRouter.post('/', async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const doc = await createDocument(parsed.data.title);
    res.status(201).json(doc);
  } catch (err) {
    next(err);
  }
});

documentsRouter.get('/:id', async (req, res, next) => {
  try {
    const doc = await getDocument(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

documentsRouter.put('/:id', async (req, res, next) => {
  try {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const doc = await updateDocument(req.params.id, parsed.data);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

documentsRouter.get('/:id/export/html', async (req, res, next) => {
  try {
    const doc = await getDocument(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    const html = exportAstToHtml(doc.title, (doc.nodes || []) as any);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    next(err);
  }
});
