import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type { Stance } from '../../types/debate';

export type ArgumentGraphNode = Node<{
  title: string;
  stance?: Stance;
  author?: string;
  replies: number;
  score: number;
  collapsed: boolean;
  onToggle?: () => void;
}, 'argument'>;

export function ArgumentNode({ data, selected }: NodeProps<ArgumentGraphNode>) {
  const isTopic = !data.stance;
  return (
    <div className={`at-node at-node--${data.stance ?? 'topic'}${selected ? ' at-node--selected' : ''}`}>
      {!isTopic && <Handle type="target" position={Position.Top} isConnectable={false} />}
      <div className="at-node-kicker">
        <span>{isTopic ? 'DEBATE PROPOSITION' : data.stance === 'for' ? 'FOR' : 'AGAINST'}</span>
        {!isTopic && <span title="Helpful minus unhelpful votes">{data.score > 0 ? '+' : ''}{data.score}</span>}
      </div>
      <div className="at-node-title" title={data.title}>{data.title}</div>
      <div className="at-node-footer">
        <span className="at-node-author">{isTopic ? `${data.replies} main arguments` : data.author}</span>
        {!isTopic && data.replies > 0 && (
          <button
            type="button"
            className="at-branch-toggle nodrag nopan nowheel"
            aria-expanded={!data.collapsed}
            aria-label={`${data.collapsed ? 'Expand' : 'Collapse'} ${data.replies} replies to ${data.title}`}
            onClick={event => { event.stopPropagation(); data.onToggle?.(); }}
          >
            {data.collapsed ? '+' : '−'} {data.replies}
          </button>
        )}
      </div>
      {(isTopic || data.replies > 0) && <Handle type="source" position={Position.Bottom} isConnectable={false} />}
    </div>
  );
}
