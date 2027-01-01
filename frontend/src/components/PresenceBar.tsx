type Peer = { id: number; name: string; color: string; isLocal?: boolean };

export function PresenceBar({ peers }: { peers: Peer[] }) {
  return (
    <div className="presence">
      <span className="muted">Active:</span>
      <div className="presence-list">
        {peers.map((p) => (
          <span key={p.id} className="presence-pill" style={{ borderColor: p.color, color: p.color }}>
            <span className="dot" style={{ background: p.color }} />
            {p.name}{p.isLocal ? ' (you)' : ''}
          </span>
        ))}
      </div>
    </div>
  );
}
