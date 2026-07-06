import { Database } from "@opencode-ai/core/database/database"
import { desc, eq } from "drizzle-orm"
import { SessionTable, MessageTable } from "@opencode-ai/core/session/sql"
import { Effect } from "effect"
import PROMPT_LEARN from "../command/template/learn.txt"

export const Template = PROMPT_LEARN

export function commandInfo() {
  return {
    name: "learn",
    description: "Analyze recent session history and extract patterns into a SKILL.md file",
    source: "command" as const,
    hints: ["$ARGUMENTS"],
  }
}

export function formatSessionData(sessions: Array<{ title: string; time_created: number; agent: string | null }>) {
  if (sessions.length === 0) return "No recent sessions found."
  return sessions
    .map((s, i) =>
      `Session ${i + 1}: "${s.title}" (${new Date(s.time_created).toLocaleDateString()}, agent: ${s.agent ?? "default"})`,
    )
    .join("\n")
}

export const queryRecentSessions = Effect.fn("Learn.querySessions")(function* (limit = 10) {
  const { db } = yield* Database.Service
  const rows = yield* db
    .select({
      id: SessionTable.id,
      title: SessionTable.title,
      time_created: SessionTable.time_created,
      agent: SessionTable.agent,
    })
    .from(SessionTable)
    .orderBy(desc(SessionTable.time_created))
    .limit(limit)
  return rows
})

export const querySessionMessages = Effect.fn("Learn.queryMessages")(function* (sessionId: string, limit = 20) {
  const { db } = yield* Database.Service
  const rows = yield* db
    .select({
      data: MessageTable.data,
      time_created: MessageTable.time_created,
    })
    .from(MessageTable)
    .where(eq(MessageTable.session_id, sessionId))
    .orderBy(desc(MessageTable.time_created))
    .limit(limit)
  return rows
})

export * as Learn from "./learn"