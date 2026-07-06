interface MemoryItem {
  id: string
  type: "trace" | "policy" | "world_model" | "skill"
  content: string
  timestamp: number
}

interface MemoryPanelProps {
  memories: MemoryItem[]
  onDelete?: (id: string) => void
}

export function MemoryPanel({ memories, onDelete }: MemoryPanelProps) {
  return (
    <div className="memory-panel">
      <h3>Memories ({memories.length})</h3>
      <div className="memory-list">
        {memories.map(m => (
          <div key={m.id} className="memory-item">
            <span className={`memory-type memory-type-${m.type}`}>{m.type}</span>
            <span className="memory-preview">{m.content.slice(0, 80)}</span>
            <span className="memory-time">{new Date(m.timestamp).toLocaleDateString()}</span>
            {onDelete && <button onClick={() => onDelete(m.id)}>✕</button>}
          </div>
        ))}
      </div>
    </div>
  )
}