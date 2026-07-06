import { Effect } from "effect"

export type AdvisorSeverity = "aside" | "concern" | "blocker"

export interface AdvisorNote {
  severity: AdvisorSeverity
  content: string
  source?: string
}

export interface AdvisorConfig {
  model: string
  provider: string
  maxTokens?: number
}

const ADVISOR_PROMPT = `You are an advisor reviewing an AI coding agent's work.
Read the agent's response and tool results below.
Provide feedback as one of:
- aside: an observation or suggestion (non-blocking)
- concern: something that might be wrong (needs attention)
- blocker: something definitely wrong (must fix)

Keep feedback concise. If everything looks correct, return empty.`

export class AdvisorService {
  constructor(private config: AdvisorConfig) {}

  run(agentOutput: string): Effect<AdvisorNote[]> {
    return Effect.tryPromise(async () => {
      const resp = await fetch(this.config.provider, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.config.model,
          messages: [
            { role: "system", content: ADVISOR_PROMPT },
            { role: "user", content: `Agent output:\n\n${agentOutput.slice(0, 4000)}` },
          ],
          max_tokens: this.config.maxTokens ?? 256,
        }),
      })
      if (!resp.ok) return []
      const data: any = await resp.json()
      const text = data.choices?.[0]?.message?.content ?? ""
      return this.parseNotes(text)
    })
  }

  private parseNotes(text: string): AdvisorNote[] {
    const notes: AdvisorNote[] = []
    const lines = text.split("\n")
    for (const line of lines) {
      const trimmed = line.trim().toLowerCase()
      if (trimmed.startsWith("aside:")) notes.push({ severity: "aside", content: line.replace(/aside:\s*/i, "") })
      else if (trimmed.startsWith("concern:")) notes.push({ severity: "concern", content: line.replace(/concern:\s*/i, "") })
      else if (trimmed.startsWith("blocker:")) notes.push({ severity: "blocker", content: line.replace(/blocker:\s*/i, "") })
    }
    return notes
  }
}