## Why

Currently OpenCode has three independent memory systems (VectorStore, MemOS plugin, `/learn` command) with no shared infrastructure. VectorStore is fully implemented but not wired into the runtime, while `/learn` bypasses it with inline SQLite queries and MemOS duplicates the same capability via an external service. This change consolidates all memory functions into a single VectorStore service, eliminating the MemOS dependency and making `/learn` a proper consumer of the unified store.

## What Changes

- Export `VectorStore` Service / Layer / node from `packages/opencode/src/memory/index.ts`
- Register `VectorStore` node in `app-runtime.ts` AppLayer
- Refactor `/learn` command to call VectorStore instead of inline SQLite
- **BREAKING**: Delete `packages/memos-opencode-plugin/` entirely (replace MemOS with VectorStore)

## Capabilities

### New Capabilities
- `vector-store`: Unified memory service with store/search/remove operations, SQLite+Ollama+TF-IDF search, and Effect-native integration

### Modified Capabilities
- *(none — no existing specs in this repo)*

## Impact

- `packages/opencode/src/memory/index.ts` — add VectorStore export
- `packages/opencode/src/effect/app-runtime.ts` — register VectorStore node in AppLayer
- `packages/opencode/src/command/template/learn.txt` — replace inline SQLite query with VectorStore search
- `packages/opencode/src/command/index.ts` — update `/learn` command template wiring
- `packages/memos-opencode-plugin/` — remove entire directory
- `packages/opencode/package.json` — remove `@memtensor/memos-opencode-plugin` dependency if listed