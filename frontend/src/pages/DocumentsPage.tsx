import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, DocumentDto } from '../lib/api';

export function DocumentsPage() {
  const [docs, setDocs] = useState<DocumentDto[]>([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  async function load() {
    try {
      setLoading(true);
      setDocs(await api.listDocuments());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const doc = await api.createDocument(title.trim());
      setTitle('');
      navigate(`/docs/${doc._id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create document');
    }
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h1>Documents</h1>
          <p className="muted">Create a document and collaborate in real time.</p>
        </div>
      </div>

      <form className="create-row" onSubmit={onCreate}>
        <input
          className="input"
          placeholder="New document title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button className="btn primary" type="submit">Create</button>
      </form>

      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="muted">Loading...</div>
      ) : docs.length === 0 ? (
        <div className="empty">No documents yet.</div>
      ) : (
        <ul className="doc-list">
          {docs.map((doc) => (
            <li key={doc._id} className="doc-item">
              <Link to={`/docs/${doc._id}`} className="doc-link">
                <span className="doc-title">{doc.title}</span>
                <span className="muted">Updated {new Date(doc.updatedAt).toLocaleString()}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
