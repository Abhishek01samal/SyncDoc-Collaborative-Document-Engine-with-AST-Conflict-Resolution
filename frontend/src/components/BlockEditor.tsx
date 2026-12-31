import { AstNode, BlockType } from '../lib/api';

type Props = {
  node: AstNode;
  index: number;
  total: number;
  activeUsers: { name: string; color: string }[];
  onChange: (text: string) => void;
  onTypeChange: (type: BlockType) => void;
  onAddBelow: () => void;
  onRemove: () => void;
  onFocus: () => void;
};

export function BlockEditor({ node, index, total, activeUsers, onChange, onTypeChange, onAddBelow, onRemove, onFocus }: Props) {
  const border = activeUsers[0]?.color;
  return (
    <div className={`block ${activeUsers.length ? 'block-active' : ''}`} style={border ? { boxShadow: `inset 3px 0 0 ${border}` } : undefined}>
      <div className="block-meta">
        <select className="select" value={node.type} onChange={(e) => onTypeChange(e.target.value as BlockType)}>
          <option value="heading">Heading</option>
          <option value="paragraph">Paragraph</option>
          <option value="code">Code</option>
        </select>
        <div className="block-indicators">
          {activeUsers.map((u) => (
            <span key={u.name + u.color} className="mini-pill" style={{ background: `${u.color}20`, color: u.color, borderColor: u.color }}>
              {u.name} editing
            </span>
          ))}
        </div>
        <div className="block-actions">
          <button className="btn small" onClick={onAddBelow} type="button">+ Block</button>
          <button className="btn small danger" onClick={onRemove} type="button" disabled={total <= 1}>Remove</button>
        </div>
      </div>

      {node.type === 'code' ? (
        <textarea
          className="block-input code"
          value={node.text}
          placeholder="Code block..."
          onFocus={onFocus}
          onChange={(e) => onChange(e.target.value)}
          rows={Math.max(3, node.text.split('\n').length)}
        />
      ) : node.type === 'heading' ? (
        <input
          className="block-input heading"
          value={node.text}
          placeholder={`Heading ${index + 1}`}
          onFocus={onFocus}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <textarea
          className="block-input"
          value={node.text}
          placeholder="Write something..."
          onFocus={onFocus}
          onChange={(e) => onChange(e.target.value)}
          rows={Math.max(2, node.text.split('\n').length)}
        />
      )}
    </div>
  );
}
