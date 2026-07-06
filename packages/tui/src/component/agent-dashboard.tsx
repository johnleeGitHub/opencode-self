import type { BackgroundJob } from "@opencode-ai/core/background-job"

interface AgentDashboardProps {
  jobs: BackgroundJob[]
  onSelect?: (id: string) => void
}

export function AgentDashboard({ jobs, onSelect }: AgentDashboardProps) {
  const active = jobs.filter(j => j.status === "running" || j.status === "pending")
  const completed = jobs.filter(j => j.status === "completed" || j.status === "failed")

  return (
    <div className="agent-dashboard">
      <div className="dashboard-header">
        <h2>Agent Dashboard</h2>
        <span className="dashboard-count">{active.length} active</span>
      </div>
      {active.length > 0 && (
        <div className="dashboard-section">
          <h3>Active Tasks</h3>
          <table className="dashboard-table">
            <thead>
              <tr><th>ID</th><th>Status</th><th>Owner</th><th>Started</th></tr>
            </thead>
            <tbody>
              {active.map(job => (
                <tr key={job.id} onClick={() => onSelect?.(job.id)} className="dashboard-row">
                  <td className="dashboard-id">{job.id.slice(0, 8)}</td>
                  <td><span className={`status-badge status-${job.status}`}>{job.status}</span></td>
                  <td>{job.owner ?? "-"}</td>
                  <td>{job.startedAt ? new Date(job.startedAt).toLocaleTimeString() : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {completed.length > 0 && (
        <div className="dashboard-section">
          <h3>Completed ({completed.length})</h3>
        </div>
      )}
    </div>
  )
}