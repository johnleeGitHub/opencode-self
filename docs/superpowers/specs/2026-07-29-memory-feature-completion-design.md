---
comet_change: memory-feature-completion
role: technical-design
canonical_spec: openspec
---

# Memory Feature Completion — Technical Design

## 1. Background

VectorStore (`packages/opencode/src/memory/vector-store.ts`) is fully implemented with store/search/remove operations, SQLite + FTS5 + Ollama embeddings + TF-IDF fallback. It is registered in AppRuntime (`app-runtime.ts:68`) and consumed by the `/learn` command and an HTTP experimental endpoint. However, it is **never written to** during normal session operation — there is no automatic capture, no LLM-callable tools, and no configuration.

This change completes the memory module by adding lifecycle automation, LLM tools, configuration, and a barrel export.

## 2. Goals

- **Auto-store**: Listen to EventV2 events (Tool.Success / Compaction.Ended / Step.Ended) and store meaningful content to VectorStore
- **Auto-recall**: Inject relevant memories into SystemPrompt.environment() on every prompt
- **LLM tools**: `memory_store` / `memory_search` / `memory_remove` registered in ToolRegistry
- **Config**: `memory` field in opencode.jsonc via ConfigV1.Info extension
- **Barrel**: `index.ts` with `export * as Memory from "."`

## 3. Non-Goals

- No changes to VectorStore's search algorithm or storage backend
- No migration of data from other stores (simple-memory plugin, MCP memory)
- No UI/CLI changes other than tool registration
- No new dependencies

## 4. Current State (Verified)

| Component | Location | Key Interface |
|-----------|----------|---------------|
| VectorStore | `memory/vector-store.ts` | `store(StoreInput)→Effect<string>`, `search(query, limit=10)→Effect<MemoryEntry[]>`, `remove(id)→Effect<void>` |
| EventV2Bridge | `event-v2-bridge.ts` | `listen((event) => Effect)` — event has `type/data/location/durable` |
| SystemPrompt | `session/system.ts` | `environment(model)→Effect<string[]>` — called per prompt (prompt.ts:1282) |
| ToolRegistry | `tool/registry.ts` | `Tool.define(name, Effect.gen(...))` + builtin array (lines 239-261) |
| Config | `config/config.ts` | `Info = ConfigV1.Info` (core schema), multi-sibling pattern |

### EventV2 Event Structures (Verified)

| Event Type String | Published At | Data Fields |
|-------------------|-------------|-------------|
| `session.next.tool.success` | `runner/publish-llm-event.ts:364` | sessionID, timestamp, assistantMessageID, callID, result{title,output,metadata}, outputPaths, provider |
| `session.next.step.ended` | `runner/llm.ts:329` | sessionID, timestamp, assistantMessageID, finish, cost, tokens, snapshot, files |
| `session.next.compaction.ended` | `compaction.ts:215` | sessionID, messageID, timestamp, reason, text(summary), recent |

## 5. Detailed Design

### 5.1 Module Structure

```
packages/opencode/src/memory/
├── vector-store.ts   (existing, unchanged)
├── config.ts          [new] config schema + defaults
├── lifecycle.ts       [new] event-driven auto-store + auto-recall
├── tool.ts            [new] memory_store/search/remove tool definitions
└── index.ts           [new] barrel export + Memory.node
```

### 5.2 config.ts — Configuration Schema

Extends `ConfigV1.Info` with a `memory` field. Defines schema and defaults:

```typescript
import { Schema } from "effect"

export const Config = Schema.Struct({
  enabled: Schema.optionalWith(Schema.Boolean, { default: true }),
  autoStore: Schema.optionalWith(Schema.Boolean, { default: true }),
  autoRecall: Schema.optionalWith(Schema.Boolean, { default: true }),
  recallLimit: Schema.optionalWith(Schema.NumberFromString, { default: 5 }),
  recallMaxChars: Schema.optionalWith(Schema.NumberFromString, { default: 1200 }),
  recallMinScore: Schema.optionalWith(Schema.NumberFromString, { default: 0.3 }),
  storeInterval: Schema.optionalWith(Schema.NumberFromString, { default: 3 }),
})
export type Config = Schema.Schema.Type<typeof Config>

export const defaults = Schema.decodeSync(Config)({})

export * as ConfigMemory from "./config"
```

**Config registration**: Add `memory` optional field to `ConfigV1.Info` in `packages/core/src/v1/config/config.ts`. Wire `export * as ConfigMemory from "./memory"` in `packages/opencode/src/config/config.ts` imports.

**opencode.jsonc usage**:
```jsonc
{
  "memory": {
    "enabled": true,
    "autoStore": true,
    "recallLimit": 5
  }
}
```

### 5.3 lifecycle.ts — Auto-Store + Auto-Recall

#### Auto-Store (Event-Driven)

A Layer that subscribes to EventV2Bridge events and stores meaningful content:

```typescript
import { Context, Effect, Layer } from "effect"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { VectorStore } from "./vector-store"
import { EventV2Bridge } from "@/event-v2-bridge"
import { Config } from "@/config/config"
import { ConfigMemory } from "./config"

// Event type strings to listen for
const STORE_EVENTS = new Set([
  "session.next.tool.success",
  "session.next.compaction.ended",
  "session.next.step.ended",
])

const layer = Layer.effect(
  Service, // or directly in the layer body
  Effect.gen(function* () {
    const events = yield* EventV2Bridge.Service
    const store = yield* VectorStore.Service
    const config = yield* Config.Service

    let stepCounter = 0

    const unsubscribe = yield* events.listen((event) =>
      Effect.gen(function* () {
        if (!STORE_EVENTS.has(event.type)) return
        const cfg = (yield* config.get()).memory ?? ConfigMemory.defaults
        if (!cfg.enabled || !cfg.autoStore) return

        const content = extractContent(event)
        if (!content) return

        // Throttle Step.Ended by storeInterval
        if (event.type === "session.next.step.ended") {
          stepCounter++
          if (stepCounter % cfg.storeInterval !== 0) return
        }

        // fail open — storage failure must not break event flow
        yield* store.store({
          content,
          type: eventTypeToMemoryType(event.type),
          tags: event.type,
          session_id: event.data?.sessionID,
        }).pipe(Effect.catch(() => Effect.void))
      }),
    )
    yield* Effect.addFinalizer(() => unsubscribe)
  }),
)
```

**Content extraction** (`extractContent`):
- `tool.success`: `result.title + result.output` truncated to 500 chars, type="action"
- `compaction.ended`: `data.text` (the summary), type="summary"
- `step.ended`: skip unless throttled; store `finish` reason + file changes summary, type="reasoning"

**Deduplication**: Before storing, search VectorStore with the content as query; if a match with score > 0.95 exists, skip.

#### Auto-Recall (in SystemPrompt.environment())

Modified `session/system.ts` — add a `<memory_context>` block to the environment() return array:

```typescript
// In system.ts environment():
const memory = yield* VectorStore.Service
const config = yield* Config.Service
const cfg = (yield* config.get()).memory ?? ConfigMemory.defaults

if (cfg.enabled && cfg.autoRecall) {
  const query = `${ctx.directory} ${ctx.project.id}`
  const memories = yield* memory.search(query, cfg.recallLimit).pipe(Effect.catch(() => Effect.succeed([])))
  const filtered = memories.filter((m) => m.score >= cfg.recallMinScore)
  if (filtered.length > 0) {
    const text = filtered
      .map((m) => m.content)
      .join("\n")
      .slice(0, cfg.recallMaxChars)
    // push to return array:
    // ["<memory_context>", text, "</memory_context>"].join("\n")
  }
}
```

**SystemPrompt.node deps**: add `VectorStore.node` to `deps: [Skill.node, MCP.node, locationServiceMapNode, VectorStore.node]`.

### 5.4 tool.ts — LLM Tools

Three tools following the `Tool.define` pattern (reference: `tool/todo.ts`):

```typescript
import { Effect, Schema } from "effect"
import * as Tool from "./tool"
import { VectorStore } from "../memory/vector-store"
import { Config } from "@/config/config"
import { ConfigMemory } from "../memory/config"

// memory_store
const StoreParams = Schema.Struct({
  content: Schema.String.annotate({ description: "Content to store" }),
  type: Schema.optional(Schema.String).annotate({ description: "Memory type" }),
  tags: Schema.optional(Schema.String).annotate({ description: "Comma-separated tags" }),
})

export const MemoryStoreTool = Tool.define<typeof StoreParams, {}, VectorStore.Service>(
  "memory_store",
  Effect.gen(function* () {
    const store = yield* VectorStore.Service
    return {
      description: "Store a memory entry for cross-session recall",
      parameters: StoreParams,
      execute: (params, ctx) =>
        Effect.gen(function* () {
          const id = yield* store.store({
            content: params.content,
            type: params.type,
            tags: params.tags,
            session_id: ctx.sessionID,
          })
          return { title: "Stored", output: id, metadata: {} }
        }),
    } satisfies Tool.DefWithoutID<typeof StoreParams, {}>
  }),
)

// memory_search — wraps VectorStore.search
// memory_remove — wraps VectorStore.remove (no-op on invalid ID)
```

**Tool registration** in `tool/registry.ts`:
- Import `MemoryStoreTool`, `MemorySearchTool`, `MemoryRemoveTool` from `@/memory/tool`
- Add to `Effect.all` init block
- Add to `builtin` array (conditionally if `config.memory?.enabled !== false`)

### 5.5 index.ts — Barrel + Memory.node

```typescript
export * from "./vector-store"
export * from "./config"
export * from "./lifecycle"
export * from "./tool"

import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { VectorStore } from "./vector-store"
import { Lifecycle } from "./lifecycle"

export const node = LayerNode.group([VectorStore.node, Lifecycle.node])

export * as Memory from "."
```

### 5.6 File Modifications

| File | Change |
|------|--------|
| `session/system.ts` | environment() adds `<memory_context>` block; deps add VectorStore.node |
| `effect/app-runtime.ts` | Line 68: `VectorStore.node` → `Memory.node` |
| `tool/registry.ts` | Import + init + register 3 memory tools in builtin |
| `config/config.ts` | Import ConfigMemory; pass through `memory` config field |
| `core/src/v1/config/config.ts` | Add `memory` optional field to ConfigV1.Info schema |

## 6. Data Flow

```
┌─────────────┐     listen      ┌──────────────┐    store     ┌────────────┐
│ EventV2Bridge │ ──────────→ │ lifecycle.ts  │ ──────────→ │ VectorStore │
│ (Tool.Success │              │ (auto-store)  │             │  (SQLite)   │
│  Step.Ended   │              └──────────────┘             └────────────┘
│  Compaction)  │                                                │
└─────────────┘                                                 │ search
                                                                  │
┌─────────────┐    environment()   ┌──────────────┐  inject     │
│  prompt.ts   │ ──────────────→ │  system.ts    │ ←───────────┘
│  (per prompt)│                  │ (auto-recall) │
└─────────────┘                  └──────────────┘
                                        │
┌─────────────┐    execute       ┌──────────────┐
│   LLM agent  │ ──────────────→ │   tool.ts     │ ──→ VectorStore
│              │ ←────────────── │ (store/search/│
└─────────────┘    result        │  remove)      │
                                 └──────────────┘
```

## 7. Risks and Trade-offs

1. **Recall query source**: environment() has no user message. Uses `${directory} ${project.id}` as query — coarse but sufficient for project-scoped recall. Future: use last user prompt text.
2. **Event type structure**: Tool.Success data has `result.output` which may be large; truncated to 500 chars. Compaction.Ended has `text` (summary) — ideal for storage.
3. **Performance**: VectorStore.search on every prompt adds SQLite sub-ms query. Acceptable; mitigated by recallLimit cap.
4. **Config in core**: Extending ConfigV1.Info touches core schema. Minimal — one optional field. Alternative (independent module) rejected because config sub-modules are pure-function loaders, not runtime readers.
5. **Tool permission**: Memory tools operate on local SQLite, low risk. No permission check added (simplification). Can add later if needed.

## 8. Testing Strategy

- **Unit**: `extractContent` event filtering, config defaults, tool parameter validation
- **Integration**: event publish → listen → store → search → environment() injection end-to-end
- **Verification**: `bun typecheck` from `packages/opencode`; memory tools appear in registry enumeration; config disable prevents storage

## 9. Implementation Steps

| # | Step | File | Est. Lines |
|---|------|------|-----------|
| 1 | Create `memory/config.ts` | new | ~30 |
| 2 | Add `memory` field to `ConfigV1.Info` | core modify | ~5 |
| 3 | Create `memory/lifecycle.ts` | new | ~100 |
| 4 | Create `memory/tool.ts` | new | ~80 |
| 5 | Create `memory/index.ts` | new | ~20 |
| 6 | Modify `system.ts` — auto-recall in environment() | modify | ~20 |
| 7 | Modify `app-runtime.ts` — VectorStore.node → Memory.node | modify | ~3 |
| 8 | Modify `tool/registry.ts` — register memory tools | modify | ~15 |
| 9 | `bun typecheck` verification | verify | — |

**Total**: ~230 lines new, ~43 lines modified
