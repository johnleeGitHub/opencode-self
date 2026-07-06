import { sql } from "drizzle-orm"
import { Effect } from "effect"
import type { EffectDrizzleSqlite } from "@opencode-ai/effect-drizzle-sqlite"

type Row = {
  id: string
  type: string
  title: string | null
  status: string
  started_at: number
  completed_at: number | null
  output: string | null
  error: string | null
  metadata: string | null
}

type Status = "running" | "completed" | "error" | "cancelled" | "interrupted"

export type Info = {
  id: string
  type: string
  title?: string
  status: Status
  started_at: number
  completed_at?: number
  output?: string
  error?: string
  metadata?: Record<string, unknown>
}

function rowToInfo(row: Row): Info {
  return {
    ...row,
    title: row.title ?? undefined,
    output: row.output ?? undefined,
    error: row.error ?? undefined,
    completed_at: row.completed_at ?? undefined,
    metadata: row.metadata ? (JSON.parse(row.metadata) as Record<string, unknown>) : undefined,
    status: row.status as Status,
  }
}

export class BackgroundJobStore {
  constructor(private db: EffectDrizzleSqlite.EffectSQLiteDatabase) {}

  create(job: Info) {
    return this.db.run(sql`
      INSERT INTO background_job (id, type, title, status, started_at, completed_at, output, error, metadata)
      VALUES (${job.id}, ${job.type}, ${job.title ?? null}, ${job.status}, ${job.started_at}, ${job.completed_at ?? null}, ${job.output ?? null}, ${job.error ?? null}, ${job.metadata ? JSON.stringify(job.metadata) : null})
    `)
  }

  update(job: Info) {
    return this.db.run(sql`
      UPDATE background_job SET
        type = ${job.type},
        title = ${job.title ?? null},
        status = ${job.status},
        started_at = ${job.started_at},
        completed_at = ${job.completed_at ?? null},
        output = ${job.output ?? null},
        error = ${job.error ?? null},
        metadata = ${job.metadata ? JSON.stringify(job.metadata) : null}
      WHERE id = ${job.id}
    `)
  }

  get(id: string) {
    return this.db.get<Row>(sql`SELECT * FROM background_job WHERE id = ${id}`).pipe(
      Effect.map((row) => (row ? rowToInfo(row) : undefined)),
    )
  }

  list(filter?: { status?: string }) {
    if (filter?.status) {
      return this.db.all<Row>(sql`SELECT * FROM background_job WHERE status = ${filter.status} ORDER BY started_at`).pipe(
        Effect.map((rows) => rows.map(rowToInfo)),
      )
    }
    return this.db.all<Row>(sql`SELECT * FROM background_job ORDER BY started_at`).pipe(
      Effect.map((rows) => rows.map(rowToInfo)),
    )
  }

  delete(id: string) {
    return this.db.run(sql`DELETE FROM background_job WHERE id = ${id}`)
  }

  listActive() {
    return this.db.all<Row>(sql`SELECT * FROM background_job WHERE status = 'running' ORDER BY started_at`).pipe(
      Effect.map((rows) => rows.map(rowToInfo)),
    )
  }

  recoverInterrupted() {
    return this.db.run(sql`UPDATE background_job SET status = 'interrupted' WHERE status = 'running'`)
  }
}