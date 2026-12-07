import { useMemo, useState, type ReactNode } from 'react';
import { Background, Controls, MiniMap, ReactFlow, type Edge } from '@xyflow/react';
import { graphlib, layout } from '@dagrejs/dagre';
import type { Argument, ArgumentNode as TreeArgument, ArgumentVoteCount } from '../../types/debate';
import { ArgumentNode, type ArgumentGraphNode } from './ArgumentNode';
import '@xyflow/react/style.css';
import './ArgumentTree.css';

const TOPIC = 'debate-proposition';
const WIDTH = 236;
const HEIGHT = 116;
const nodeTypes = { argument: ArgumentNode };
const stanceColors = { for: '#29966b', against: '#ce5757' };

interface Props {
  title: string;
  roots: TreeArgument[];
  counts: ArgumentVoteCount[];
  renderDetails: (argument: Argument) => ReactNode;
}

function flatten(roots: TreeArgument[]) {
  const result: TreeArgument[] = [];
  function visit(node: TreeArgument) {
    result.push(node);
    node.children.forEach(visit);
  }
  roots.forEach(visit);
  return result;
}

export function ArgumentTree({ title, roots, counts, renderDetails }: Props) {
  const all = useMemo(() => flatten(roots), [roots]);
  const byId = useMemo(() => new Map(all.map(node => [node._id, node])), [all]);
  const scoreById = useMemo(() => new Map(counts.map(vote => [vote.argumentId, vote.score])), [counts]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Large debates initially show their main branches, not dozens of tiny cards.
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set(
    all.filter(node => node.children.length && (all.length > 30 || node.depth >= 1)).map(node => node._id),
  ));
  const [expandedView, setExpandedView] = useState(false);

  const { nodes, edges } = useMemo(() => {
    const nodes: ArgumentGraphNode[] = [{
      id: TOPIC, type: 'argument', position: { x: 0, y: 0 },
      data: { title, replies: roots.length, score: 0, collapsed: false },
      width: WIDTH, height: HEIGHT,
      selectable: false,
    }];
    const edges: Edge[] = [];
    function visit(argument: TreeArgument, parentId: string) {
      const isCollapsed = collapsed.has(argument._id);
      nodes.push({
        id: argument._id, type: 'argument', position: { x: 0, y: 0 },
        selected: selectedId === argument._id,
        width: WIDTH, height: HEIGHT,
        data: {
          title: argument.title, stance: argument.stance,
          author: argument.author ? `@${argument.author.username}` : 'Unknown user',
          replies: argument.children.length,
          score: scoreById.get(argument._id) ?? 0,
          collapsed: isCollapsed,
          onToggle: () => setCollapsed(previous => {
            const next = new Set(previous);
            if (next.has(argument._id)) next.delete(argument._id);
            else next.add(argument._id);
            return next;
          }),
        },
      });
      const supports = argument.relation === 'support';
      edges.push({
        id: `${parentId}-${argument._id}`, source: parentId, target: argument._id,
        type: 'smoothstep', selectable: false,
        style: { stroke: supports ? stanceColors.for : stanceColors.against, strokeWidth: 2, strokeDasharray: supports ? undefined : '6 4' },
        label: supports ? 'supports' : 'challenges',
        labelStyle: { fontSize: 11, fill: supports ? 'var(--at-for)' : 'var(--at-against)' },
        labelBgStyle: { fill: 'var(--surface)' },
        labelBgPadding: [5, 3],
        labelBgBorderRadius: 4,
      });
      if (!isCollapsed) argument.children.forEach(child => visit(child, argument._id));
    }
    // Group the main branches by stance. Every nested edge still uses the actual relation.
    [...roots].sort((a, b) => Number(a.stance === 'against') - Number(b.stance === 'against'))
      .forEach(root => visit(root, TOPIC));
    const graph = new graphlib.Graph();
    graph.setGraph({ rankdir: 'TB', nodesep: 32, ranksep: 72, marginx: 24, marginy: 24 });
    graph.setDefaultEdgeLabel(() => ({}));
    nodes.forEach(node => graph.setNode(node.id, { width: WIDTH, height: HEIGHT }));
    edges.forEach(edge => graph.setEdge(edge.source, edge.target));
    layout(graph);
    nodes.forEach(node => {
      const point = graph.node(node.id)!;
      node.position = { x: point.x - WIDTH / 2, y: point.y - HEIGHT / 2 };
    });
    return { nodes, edges };
  }, [title, roots, collapsed, scoreById, selectedId]);

  const selected = selectedId && nodes.some(node => node.id === selectedId) ? byId.get(selectedId) : undefined;

  return (
    <section className={`at-workspace${expandedView ? ' at-workspace--expanded' : ''}`} aria-label="Interactive argument tree">
      <div className="at-toolbar">
        <div>
          <strong>Argument map</strong>
          <small>{all.length} arguments · {roots.length} main branches · {nodes.length - 1} visible</small>
        </div>
        <div className="at-toolbar-actions">
          <button type="button" onClick={() => setCollapsed(new Set())}>Expand all</button>
          <button type="button" onClick={() => setCollapsed(new Set(all.filter(a => a.children.length).map(a => a._id)))}>Collapse all</button>
          <button type="button" aria-pressed={expandedView} onClick={() => setExpandedView(value => !value)}>{expandedView ? 'Exit wide view' : 'Wide view'}</button>
        </div>
      </div>
      <div className="at-legend">
        <span><i className="at-legend-node at-for"/> For the proposition</span>
        <span><i className="at-legend-node at-against"/> Against the proposition</span>
        <span><i className="at-legend-line at-for"/> Supports parent</span>
        <span><i className="at-legend-line at-against"/> Challenges parent</span>
      </div>
      <div className={`at-content${selected ? ' at-content--selected' : ''}`}>
        <div className="at-graph">
          <div className="at-canvas">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              onNodeClick={(_, node) => setSelectedId(node.id === TOPIC ? null : node.id)}
              onPaneClick={() => setSelectedId(null)}
              nodesDraggable={false}
              nodesConnectable={false}
              edgesReconnectable={false}
              deleteKeyCode={null}
              minZoom={0.08}
              maxZoom={1.8}
              fitView
              fitViewOptions={{ padding: 36, maxZoom: 1 }}
            >
              <Background gap={20} size={1} color="var(--border)" />
              <Controls showInteractive={false} />
              <MiniMap pannable zoomable nodeColor={node => node.data.stance === 'for' ? stanceColors.for : node.data.stance === 'against' ? stanceColors.against : '#888888'} />
            </ReactFlow>
          </div>
          <div className="at-hint">Drag the canvas to pan. Scroll to zoom. Use + on a node to reveal its replies. Click an argument to read or respond.</div>
        </div>
        {selected ? (
          <div className="at-details" aria-label="Selected argument details">
            <div className="at-details-heading">
              <strong>Selected argument</strong>
              <button type="button" onClick={() => setSelectedId(null)}>Close</button>
            </div>
            {renderDetails(selected)}
          </div>
        ) : <div className="at-hint at-details-empty">Select an argument to see its content, evidence, votes and reply actions.</div>}
      </div>
    </section>
  );
}
