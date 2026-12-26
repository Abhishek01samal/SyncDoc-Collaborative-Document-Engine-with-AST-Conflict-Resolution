import { Navigate, Route, Routes } from 'react-router-dom';
import { DocumentsPage } from './pages/DocumentsPage';
import { EditorPage } from './pages/EditorPage';

export function App() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">SyncDoc</div>
        <div className="tag">Collaborative AST Document Engine (MVP)</div>
      </header>
      <main className="main">
        <Routes>
          <Route path="/" element={<DocumentsPage />} />
          <Route path="/docs/:id" element={<EditorPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
