import { Router, type Request, type Response, type NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import {
  createDocument,
  getDocument,
  listDocuments,
  updateDocument,
  type AstNode,
} from '../services/documentService';
import { renderAstToHtml } from '../services/exportService';

const nodeSchema: z.ZodType<AstNode> = z.lazy(() =>
  z.object({
    id: z.string().min(1).max(100),
    type: z.enum(['heading', 'paragraph', 'code']),
    text: z.string().max(20000),
    children: z.array(nodeSchema).optional(),
    meta: z.record(z.unknown()).optional(),
  })
);

const createSchema = z.object({ title: z.string().min(1).max(200) });
const updateSchema = z.object({
  title: z.string().max(200).optional(),
  nodes: z.array(nodeSchema).optional(),
  updatedBy: z.string().max(100).optional(),
});

function asyncHandler(fn: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
}

function getId(req: Request): string | null {
  const id = req.params.id;
  if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) return null;
  return id;
}

export const documentsRouter = Router();

documentsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const documents = await listDocuments();
    res.json(documents);
  })
);

documentsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid document title', details: parsed.error.flatten() });
      return;
    }
    const doc = await createDocument(parsed.data.title);
    res.status(201).json(doc);
  })
);

documentsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = getId(req);
    if (!id) {
      res.status(400).json({ error: 'Invalid document id' });
      return;
    }
    const doc = await getDocument(id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json(doc);
  })
);

documentsRouter.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = getId(req);
    if (!id) {
      res.status(400).json({ error: 'Invalid document id' });
      return;
    }
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid document payload', details: parsed.error.flatten() });
      return;
    }
    const doc = await updateDocument(id, parsed.data);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json(doc);
  })
);

documentsRouter.get(
  '/:id/export/html',
  asyncHandler(async (req, res) => {
    const id = getId(req);
    if (!id) {
      res.status(400).json({ error: 'Invalid document id' });
      return;
    }
    const doc = await getDocument(id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    const html = renderAstToHtml(String(doc.title || ''), (doc.nodes || []) as AstNode[]);
    res.status(200).type('html').send(html);
  })
);
