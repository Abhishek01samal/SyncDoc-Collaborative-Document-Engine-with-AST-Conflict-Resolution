import type { Server } from 'http';
import WebSocket, { WebSocketServer } from 'ws';
import * as Y from 'yjs';
// y-websocket exposes a server-side setup helper in dist; use require for CJS interop.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { setupWSConnection, setPersistence } = require('y-websocket/bin/utils');
import { DocumentModel } from '../models/Document';
import { sanitizePlainText } from '../utils/sanitize';

type YDoc = Y.Doc;

const saveTimers = new Map<string, NodeJS.Timeout>();

function readNode(value: any, index: number) {
  const get = (k: string) => (value instanceof Y.Map ? value.get(k) : value?.[k]);
  const type = get('type');
  return {
    id: sanitizePlainText(String(get('id') || `n${index + 1}`)).slice(0, 100) || `n${index + 1}`,
    type: ['heading', 'paragraph', 'code'].includes(type) ? type : 'paragraph',
    text: sanitizePlainText(String(get('text') || '')),
    children: [],
  };
}

async function loadFromMongo(docName: string, ydoc: YDoc) {
  const record = await DocumentModel.findById(docName).lean();
  if (!record || !Array.isArray(record.nodes)) return;
  const yNodes = ydoc.getArray<any>('nodes');
  if (yNodes.length > 0) return;
  ydoc.transact(() => {
    for (const node of record.nodes as any[]) {
      const m = new Y.Map<any>();
      m.set('id', String(node.id || `n_${Math.random().toString(36).slice(2, 8)}`));
      m.set('type', node.type || 'paragraph');
      m.set('text', sanitizePlainText(String(node.text || '')));
      yNodes.push([m]);
    }
  });
}

function scheduleSave(docName: string, ydoc: YDoc) {
  const prev = saveTimers.get(docName);
  if (prev) clearTimeout(prev);
  const timer = setTimeout(async () => {
    try {
      const yNodes = ydoc.getArray<any>('nodes').toArray();
      const nodes = yNodes.map((n: any, i: number) => readNode(n, i));
      await DocumentModel.findByIdAndUpdate(docName, { $set: { nodes, updatedBy: 'collab' } });
    } catch (err) {
      console.error('Failed to persist Yjs snapshot', err);
    }
  }, 1000);
  saveTimers.set(docName, timer);
}

export function attachYjsServer(server: Server) {
  const wss = new WebSocketServer({ noServer: true });

  setPersistence({
    bindState: async (docName: string, ydoc: YDoc) => {
      await loadFromMongo(docName, ydoc);
      ydoc.on('update', () => scheduleSave(docName, ydoc));
    },
    writeState: async (docName: string, ydoc: YDoc) => {
      scheduleSave(docName, ydoc);
    },
  });

  wss.on('connection', (ws: WebSocket, req: any, { docName }: { docName: string }) => {
    setupWSConnection(ws, req, { docName, gc: true });
  });

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '/', 'http://localhost');
    if (!url.pathname.startsWith('/collab')) return;
    const docName = url.pathname.replace('/collab', '').replace(/^\//, '') || 'default';
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request, { docName });
    });
  });

  return wss;
}
