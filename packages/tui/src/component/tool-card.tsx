import { styled } from "../../theme"

interface ToolCardProps {
  tool: string
  duration?: number
  status?: "running" | "success" | "error"
  children: React.ReactNode
}

const icons: Record<string, string> = {
  "apply-patch": "📝",
  edit: "✏️",
  bash: "💻",
  read: "📖",
  write: "📄",
  search: "🔍",
  grep: "🔍",
  glob: "📁",
}

export function ToolCard({ tool, duration, status = "success", children }: ToolCardProps) {
  const icon = icons[tool] || "🔧"
  return (
    <div className="tool-card">
      <div className="tool-card-header">
        <span>{icon} {tool}</span>
        {duration !== undefined && <span className="tool-card-duration">{(duration * 1000).toFixed(0)}ms</span>}
        <span className={`tool-card-status tool-card-status-${status}`}>
          {status === "success" ? "✓" : status === "error" ? "✗" : "⋯"}
        </span>
      </div>
      <div className="tool-card-body">
        {children}
      </div>
    </div>
  )
}