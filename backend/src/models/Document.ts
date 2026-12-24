import mongoose, { Schema, InferSchemaType } from 'mongoose';

const BlockNodeSchema = new Schema(
  {
    id: { type: String, required: true },
    type: { type: String, enum: ['heading', 'paragraph', 'code'], required: true },
    text: { type: String, default: '' },
    children: { type: [Schema.Types.Mixed], default: [] }, // reserved for nested structural nodes
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const DocumentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    nodes: { type: [BlockNodeSchema], default: [] },
    version: { type: Number, default: 1 },
    updatedBy: { type: String, default: 'system' },
  },
  { timestamps: true }
);

function validateNodes(nodes: unknown, path = 'nodes'): void {
  if (!Array.isArray(nodes)) throw new Error(`${path} must be an array`);
  const seen = new Set<string>();
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i] as Record<string, unknown>;
    const p = `${path}[${i}]`;
    if (!node || typeof node !== 'object') throw new Error(`${p} must be an object`);
    if (typeof node.id !== 'string' || !node.id) throw new Error(`${p}.id is required`);
    if (seen.has(node.id)) throw new Error(`Duplicate node id "${node.id}" at ${p}`);
    seen.add(node.id);
    if (!['heading', 'paragraph', 'code'].includes(String(node.type))) {
      throw new Error(`${p}.type is invalid`);
    }
    if (typeof node.text !== 'string') throw new Error(`${p}.text must be a string`);
    if (node.text.length > 20000) throw new Error(`${p}.text exceeds max length`);
    if (node.children !== undefined) {
      validateNodes(node.children, `${p}.children`);
    }
  }
}

DocumentSchema.pre('validate', function validateAst(next) {
  try {
    validateNodes(this.nodes);
    this.version = (this.version || 0) + (this.isNew ? 0 : 1);
    next();
  } catch (err) {
    next(err as Error);
  }
});

export type DocumentRecord = InferSchemaType<typeof DocumentSchema> & { _id: mongoose.Types.ObjectId };
export const DocumentModel = mongoose.model('Document', DocumentSchema);
