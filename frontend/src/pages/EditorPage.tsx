import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { api, AstNode, BlockType } from '../lib/api';
import { getLocalUser } from '../lib/user';

type Peer = { id: number; name: string; color: string; isLocal?: boolean };

function makeId() {
  return `b_${Math.random().toString(36).slice(2, 10)}`;
}

function defaultNodes(): AstNode[] {
  return [
    { id: makeId(), type: 'heading', text: 'Untitled Document' },
    { id: makeId(), type: 'paragraph', text: 'Start typing...' },
  ];
}

function toAstNode(value: unknown, index: number): AstNode {
  if (value instanceof Y.Map) {
    return {
      id: String(value.get('id') || `n${index + 1}`),
      type: (value.get('type') as BlockType) || 'paragraph',
      text: String(value.get('text') || ''),
    };
  }
  const n = (value || {}) as Partial<AstNode>;
  return { id: n.id || `n${index + 1}`, type: (n.type as BlockType) || 'paragraph', text: n.text || '' };
}

function makeYBlock(node: AstNode) {
  const m = new Y.Map<any>();
  m.set('id', node.id);
  m.set('type', node.type);
  m.set('text', node.text);
  return m;
}

export function EditorPage() {
  const { id = '' } = useParams();
  const [title, setTitle] = useState('Loading...');
  const [nodes, setNodes] = useState<AstNode[]>([]);
  const [status, setStatus] = useState('connecting');
  const [peers, setPeers] = useState<Peer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const user = useMemo(() => getLocalUser(), []);

  const ydocRef = useRef<Y.Doc | null>(null);
  const providerRef = useRef<WebsocketProvider | null>(null);
  const yNodesRef = useRef<Y.Array<Y.Map<any>> | null>(null);

  useEffect(() => {
    let mounted = true;
    async function boot() {
      const doc = await api.getDocument(id);
      if (!mounted) return;
      setTitle(doc.title);
      const initialNodes = (doc.nodes && doc.nodes.length ? doc.nodes : defaultNodes()).map((n) => ({
        id: n.id || makeId(),
        type: (n.type as BlockType) || 'paragraph',
        text: n.text || '',
      }));

      const ydoc = new Y.Doc();
      ydocRef.current = ydoc;
      const yNodes = ydoc.getArray<Y.Map<any>>('nodes');
      yNodesRef.current = yNodes;

      const wsBase = import.meta.env.VITE_WS_URL || 'ws://localhost:4000/collab';
      const provider = new WebsocketProvider(wsBase, id, ydoc);
      providerRef.current = provider;

      provider.on('status', (e: { status: string }) => setStatus(e.status));
      provider.awareness.setLocalStateField('user', { id: user.id, name: user.name, color: user.color });

      const syncFromY = () => setNodes(yNodes.toArray().map((v, i) => toAstNode(v, i)));
      yNodes.observeDeep(syncFromY);

      provider.on('sync', (isSynced: boolean) => {
        if (!isSynced) return;
        if (yNodes.length === 0) {
          ydoc.transact(() => {
            initialNodes.forEach((n) => yNodes.push([makeYBlock(n)]));
          });
        } else {
          syncFromY();
        }
      });

      const updatePeers = () => {
        const states = Array.from(provider.awareness.getStates().values()) as {
          user?: { id: string; name: string; color: string };
        }[];
        setPeers(
          states.map((state, index) => ({
            id: index,
            name: state.user?.name || 'Anonymous',
            color: state.user?.color || '#64748b',
            isLocal: state.user?.id === user.id,
          })),
        );
      };
      provider.awareness.on('change', updatePeers);
      updatePeers();
      syncFromY();
    }

    void boot().catch((e) => {
      if (!mounted) return;
      setStatus('error');
      setError(e instanceof Error ? e.message : 'Failed to load document');
    });

    return () => {
      mounted = false;
      providerRef.current?.destroy();
      ydocRef.current?.destroy();
      providerRef.current = null;
      ydocRef.current = null;
      yNodesRef.current = null;
    };
  }, [id, user]);

  function withDoc(mutator: (yNodes: Y.Array<Y.Map<any>>) => void) {
    const ydoc = ydocRef.current;
    const yNodes = yNodesRef.current;
    if (!ydoc || !yNodes) return;
    ydoc.transact(() => mutator(yNodes));
  }

  function updateNode(nodeId: string, patch: Partial<Pick<AstNode, 'text' | 'type'>>) {
    withDoc((yNodes) => {
      for (const item of yNodes.toArray()) {
        if (item instanceof Y.Map && item.get('id') === nodeId) {
          for (const [key, value] of Object.entries(patch)) item.set(key, value);
          return;
        }
      }
    });
  }

  function addBlock(afterIndex: number) {
    withDoc((yNodes) => {
      yNodes.insert(afterIndex + 1, [makeYBlock({ id: makeId(), type: 'paragraph', text: '' })]);
    });
  }

  function removeBlock(index: number) {
    withDoc((yNodes) => {
      if (yNodes.length <= 1) return;
      yNodes.delete(index, 1);
    });
  }

  return (
    <div className="panel editor-panel">
      <div className="editor-top">
        <div className="editor-top-left">
          <Link to="/" className="back-link">← Back</Link>
          <input className="title-input" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="muted small">
            {status === 'connected' ? 'Live sync connected' : status === 'connecting' ? 'Connecting...' : `Status: ${status}`}
          </div>
        </div>
        <div className="editor-top-right">
          <a className="btn" href={api.exportHtmlUrl(id)} target="_blank" rel="noreferrer">Export HTML</a>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="presence">
        <span className="muted small">Online:</span>
        <div className="presence-list">
          {peers.map((p) => (
            <span key={p.id} className="presence-pill" style={{ borderColor: p.color, color: p.color }}>
              <span className="dot" style={{ background: p.color }} />
              {p.name}{p.isLocal ? ' (you)' : ''}
            </span>
          ))}
        </div>
      </div>

      <div className="editor-surface">
        {nodes.map((node, index) => (
          <div key={node.id} className="block">
            <div className="block-meta">
              <span className="muted small">Block {index + 1}</span>
              <div className="block-actions">
                <button className="btn small" type="button" onClick={() => addBlock(index)}>+ Add</button>
                <button className="btn small danger" type="button" onClick={() => removeBlock(index)}>Remove</button>
              </div>
            </div>
            <select
              className="select"
              value={node.type}
              onChange={(e) => updateNode(node.id, { type: e.target.value as BlockType })}
            >
              <option value="paragraph">Paragraph</option>
              <option value="heading">Heading</option>
              <option value="code">Code</option>
            </select>
            <textarea
              className={`block-input ${node.type}`}
              value={node.text}
              onChange={(e) => updateNode(node.id, { text: e.target.value })}
              rows={node.type === 'code' ? 5 : 2}
            />
          </div>
        ))}
      </div>
      <p className="muted small footnote">Conflict-free sync is powered by Yjs CRDT.</p>
    </div>
  );
}
