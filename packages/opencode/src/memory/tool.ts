import { Effect, Schema } from "effect"
import * as Tool from "../tool/tool"
import { VectorStore } from "./vector-store"

export const StoreParams = Schema.Struct({
  content: Schema.String.annotate({ description: "Content to store as a memory entry" }),
  type: Schema.optional(Schema.String).annotate({ description: "Memory type (e.g. action, summary, reasoning)" }),
  tags: Schema.optional(Schema.String).annotate({ description: "Comma-separated tags for categorization" }),
})

export const MemoryStoreTool = Tool.define(
  "memory_store",
  Effect.gen(function* () {
    const store = yield* VectorStore.Service
    return {
      description: "Store a memory entry for cross-session recall. Use this to persist user preferences, decisions, or important context.",
      parameters: StoreParams,
      execute: (params: Schema.Schema.Type<typeof StoreParams>, ctx: Tool.Context) =>
        Effect.gen(function* () {
          const id = yield* store.store({
            content: params.content,
            type: params.type,
            tags: params.tags,
            session_id: ctx.sessionID,
          })
          return { title: "Memory stored", output: id, metadata: {} }
        }),
    }
  }),
)

export const SearchParams = Schema.Struct({
  query: Schema.String.annotate({ description: "Search query to find relevant memories" }),
  limit: Schema.optional(Schema.Number).annotate({ description: "Maximum number of results (default: 10)" }),
})

export const MemorySearchTool = Tool.define(
  "memory_search",
  Effect.gen(function* () {
    const store = yield* VectorStore.Service
    return {
      description: "Search historical memories by semantic similarity. Returns ranked results with relevance scores.",
      parameters: SearchParams,
      execute: (params: Schema.Schema.Type<typeof SearchParams>) =>
        Effect.gen(function* () {
          const results = yield* store.search(params.query, params.limit ?? 10)
          const formatted = results.length === 0
            ? "No memories found."
            : results.map((r) => `[${r.score.toFixed(2)}] ${r.content}`).join("\n")
          return { title: `${results.length} memories found`, output: formatted, metadata: {} }
        }),
    }
  }),
)

export const RemoveParams = Schema.Struct({
  id: Schema.String.annotate({ description: "ID of the memory entry to remove" }),
})

export const MemoryRemoveTool = Tool.define(
  "memory_remove",
  Effect.gen(function* () {
    const store = yield* VectorStore.Service
    return {
      description: "Remove a memory entry by ID. No-op if the ID does not exist.",
      parameters: RemoveParams,
      execute: (params: Schema.Schema.Type<typeof RemoveParams>) =>
        Effect.gen(function* () {
          yield* store.remove(params.id)
          return { title: "Memory removed", output: params.id, metadata: {} }
        }),
    }
  }),
)

export * as MemoryTool from "./tool"
