import { Global } from "@opencode-ai/core/global"
import { Database as BunDatabase } from "bun:sqlite"
import { Effect, Context, Layer, Schema } from "effect"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { FSUtil } from "@opencode-ai/core/fs-util"
import path from "path"

export const MemoryEntry = Schema.Struct({
  id: Schema.String,
  content: Schema.String,
  type: Schema.optional(Schema.String),
  tags: Schema.optional(Schema.String),
  session_id: Schema.optional(Schema.String),
  score: Schema.Number,
  time_created: Schema.Number,
})
export type MemoryEntry = Schema.Schema.Type<typeof MemoryEntry>

export const StoreInput = Schema.Struct({
  content: Schema.String,
  type: Schema.optional(Schema.String),
  tags: Schema.optional(Schema.String),
  session_id: Schema.optional(Schema.String),
})
export type StoreInput = Schema.Schema.Type<typeof StoreInput>

export interface Interface {
  readonly store: (input: StoreInput) => Effect.Effect<string>
  readonly search: (query: string, limit?: number) => Effect.Effect<MemoryEntry[]>
  readonly remove: (id: string) => Effect.Effect<void>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/VectorStore") {}

function createDb(dir: string) {
  const db = new BunDatabase(path.join(dir, "vectors.db"), { create: true })
  db.run("PRAGMA journal_mode = WAL")
  db.run("PRAGMA synchronous = NORMAL")
  db.run("CREATE TABLE IF NOT EXISTS memory_entries (" +
    "id TEXT PRIMARY KEY, " +
    "content TEXT NOT NULL, " +
    "type TEXT DEFAULT '', " +
    "tags TEXT DEFAULT '', " +
    "session_id TEXT DEFAULT '', " +
    "embedding TEXT DEFAULT '', " +
    "time_created INTEGER NOT NULL" +
  ")")
  db.run("CREATE VIRTUAL TABLE IF NOT EXISTS memory_fts USING fts5(" +
    "content, type, tags, content=memory_entries, content_rowid=rowid" +
  ")")
  db.run("CREATE TRIGGER IF NOT EXISTS memory_fts_insert AFTER INSERT ON memory_entries BEGIN " +
    "INSERT INTO memory_fts(rowid, content, type, tags) VALUES (new.rowid, new.content, new.type, new.tags); END")
  db.run("CREATE TRIGGER IF NOT EXISTS memory_fts_delete AFTER DELETE ON memory_entries BEGIN " +
    "INSERT INTO memory_fts(memory_fts, rowid, content, type, tags) VALUES('delete', old.rowid, old.content, old.type, old.tags); END")
  db.run("CREATE TRIGGER IF NOT EXISTS memory_fts_update AFTER UPDATE ON memory_entries BEGIN " +
    "INSERT INTO memory_fts(memory_fts, rowid, content, type, tags) VALUES('delete', old.rowid, old.content, old.type, old.tags); " +
    "INSERT INTO memory_fts(rowid, content, type, tags) VALUES (new.rowid, new.content, new.type, new.tags); END")
  return db
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    magA += a[i] * a[i]
    magB += b[i] * b[i]
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB)
  return denom === 0 ? 0 : dot / denom
}

function tokenize(text: string): Map<string, number> {
  const tokens = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
  const freq = new Map<string, number>()
  for (const t of tokens) freq.set(t, (freq.get(t) ?? 0) + 1)
  return freq
}

function tfidfVectorize(text: string, _docFreq?: Map<string, number>, _totalDocs?: number): number[] {
  const tokens = tokenize(text)
  const vocab = Array.from(new Set([...tokens.keys()]))
  const vec = new Array(vocab.length).fill(0)
  const maxFreq = Math.max(...tokens.values(), 1)
  for (let i = 0; i < vocab.length; i++) {
    const tf = 0.5 + (0.5 * (tokens.get(vocab[i]) ?? 0)) / maxFreq
    const idf = _docFreq ? Math.log((_totalDocs ?? 1) / ((_docFreq.get(vocab[i]) ?? 0) + 1)) : 1
    vec[i] = tf * idf
  }
  return vec
}

function tryOllamaEmbed(text: string) {
  return Effect.gen(function* () {
    const res = yield* Effect.tryPromise({
      try: () =>
        fetch("http://localhost:11434/api/embeddings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: "nomic-embed-text", prompt: text }),
          signal: AbortSignal.timeout(5000),
        }),
      catch: () => undefined as Response | undefined,
    })
    if (!res || !res.ok) return undefined
    const data = yield* Effect.promise<{ embedding?: number[] }>(() => res.json())
    return data.embedding
  }).pipe(
    Effect.catch(() => Effect.succeed(undefined)),
  )
}

const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    const fs = yield* FSUtil.Service
    const dir = path.join(Global.Path.data, "memory")
    yield* fs.ensureDir(dir)
    const db = createDb(dir)

    const store = Effect.fn("VectorStore.store")(function* (input: StoreInput) {
      const id = crypto.randomUUID()
      const embedding = yield* tryOllamaEmbed(input.content)
      db.run(
        "INSERT INTO memory_entries (id, content, type, tags, session_id, embedding, time_created) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [id, input.content, input.type ?? "", input.tags ?? "", input.session_id ?? "", embedding ? JSON.stringify(embedding) : "", Date.now()],
      )
      return id
    })

    const search = Effect.fn("VectorStore.search")(function* (query: string, limit = 10) {
      const queryEmbedding = yield* tryOllamaEmbed(query)

      if (queryEmbedding) {
        const rows = db.query("SELECT id, content, type, tags, session_id, embedding, time_created FROM memory_entries WHERE embedding != ''").all() as Array<{
          id: string; content: string; type: string; tags: string; session_id: string; embedding: string; time_created: number
        }>
        const scored = rows.map((row) => {
          const emb = JSON.parse(row.embedding) as number[]
          return {
            id: row.id, content: row.content, type: row.type, tags: row.tags,
            session_id: row.session_id, time_created: row.time_created,
            score: cosineSimilarity(queryEmbedding, emb),
          }
        })
        scored.sort((a, b) => b.score - a.score)
        return scored.slice(0, limit).map((r) => ({ ...r, score: Math.round(r.score * 10000) / 10000 }))
      }

      let ftsRows: MemoryEntry[]
      try {
        ftsRows = db.query(
          "SELECT e.id, e.content, e.type, e.tags, e.session_id, e.time_created, " +
          "rank AS score FROM memory_entries e " +
          "JOIN memory_fts f ON e.rowid = f.rowid " +
          "WHERE memory_fts MATCH ? " +
          "ORDER BY rank LIMIT ?",
        ).all(query, limit) as MemoryEntry[]
      } catch {
        ftsRows = []
      }

      if (ftsRows.length > 0) return ftsRows

      const allRows = db.query("SELECT id, content, type, tags, session_id, time_created FROM memory_entries").all() as MemoryEntry[]
      if (allRows.length === 0) return []

      const queryVec = tfidfVectorize(query)
      const scored = allRows.map((row) => ({
        ...row,
        score: cosineSimilarity(queryVec, tfidfVectorize(row.content)),
      }))
      scored.sort((a, b) => b.score - a.score)
      return scored.slice(0, limit).map((r) => ({ ...r, score: Math.round(r.score * 10000) / 10000 }))
    })

    const remove = Effect.fn("VectorStore.remove")(function* (id: string) {
      db.run("DELETE FROM memory_entries WHERE id = ?", [id])
    })

    return Service.of({ store, search, remove })
  }),
)

export const node = LayerNode.make({ service: Service, layer, deps: [FSUtil.node] })

export * as VectorStore from "./vector-store"